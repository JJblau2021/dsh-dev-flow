import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';

import { apply } from '../index.js';
import {
  TASK_CARD_COMPONENT,
  parseDevFlowCards,
  devFlowTurnCards,
  devFlowTurnCardsPrompt,
  eventsOfTurn,
} from '../kernel/turn-cards.mjs';

const marker = (payload) => `<!--dev${'-flow '}${JSON.stringify(payload)}-->`;

function taskResult(title, status, taskId) {
  return [
    `开发任务：${title} · ${status}`,
    '分支 df-task/login · 槽位 开发 1',
    marker({ id: taskId, title, kind: 'develop' }),
  ].join('\n');
}

function acceptResult(title, status, batchId, children) {
  return [
    `验收批次：${title} · ${status}`,
    '进度 1/1',
    ...children.map((child) => `› ${child.title} · accepted`),
    marker({ id: batchId, title, kind: 'accept', children }),
  ].join('\n');
}

function event(type, seq, data) {
  return { type, seq, data };
}

function turnStart(seq, turn) {
  return event('turn/start', seq, { turn });
}

function devCall(callId, seq, args, turn = 7, name = 'dev_flow') {
  return event('tool/call', seq, {
    turn,
    step: 1,
    callId,
    name,
    arguments: typeof args === 'string' ? args : JSON.stringify(args),
  });
}

function devResult(callId, seq, content, turn = 7) {
  return event('tool/result', seq, {
    turn,
    step: 1,
    message: { id: `result-${callId}`, source: { kind: 'tool', callId }, content: [{ type: 'text', text: content }] },
  });
}

function assistantText(seq, content, turn = 7) {
  return event('assistant/message', seq, { turn, content: [{ type: 'text', text: content }] });
}

test('turn cards are available immediately after the tool result, without waiting for a reply or turn end', () => {
  const events = [
    turnStart(1, 7),
    devCall('call-1', 2, { action: 'create', title: '登录改造' }),
    devResult('call-1', 3, taskResult('登录改造', 'developing', 'login')),
    devCall('call-2', 4, { action: 'create', title: '登录改造' }),
    devResult('call-2', 5, taskResult('登录改造', 'pending-acceptance', 'login')),
    devCall('other', 6, { action: 'snapshot' }, 7, 'read_file'),
    event('tool/result', 7, {
      turn: 7,
      step: 1,
      message: { source: { kind: 'tool', callId: 'other' }, content: [{ type: 'text', text: '无关工具输出' }] },
    }),
    devCall('plain', 8, { action: 'snapshot' }),
    devResult('plain', 9, '项目 5 · 调度 85'),
  ];
  const result = devFlowTurnCards(events, 7);
  assert.equal(result.turn, 7);
  assert.equal(result.cards.length, 1, 'the latest update for the same task replaces the earlier one');
  assert.equal(result.cards[0].taskId, 'login');
  assert.equal(result.cards[0].title, '登录改造');
  assert.equal(result.cards[0].status, 'pending-acceptance');
  assert.deepEqual(devFlowTurnCards(events), result);
});

test('turn cards hide development cards already covered by an acceptance batch', () => {
  const events = [
    turnStart(1, 7),
    devCall('pay', 2, { action: 'create' }),
    devResult('pay', 3, taskResult('支付改造', 'developing', 'pay')),
    devCall('login', 4, { action: 'create' }),
    devResult('login', 5, taskResult('登录改造', 'developing', 'login')),
    devCall('batch', 6, { action: 'create', title: '批次支付验收' }),
    devResult('batch', 7, acceptResult('批次支付验收', 'accepting', 'batch-pay', [{ id: 'pay', title: '支付改造' }])),
  ];
  const { cards } = devFlowTurnCards(events, 7);
  assert.deepEqual(cards.map((card) => card.taskId), ['login', 'batch-pay']);
  assert.equal(cards.some((card) => card.taskId === 'pay'), false);
  assert.equal(cards[1].isAcceptTask, true);
  assert.deepEqual(cards[1].children[0], { kind: 'task', title: '支付改造', status: 'accepted', taskKey: 'pay' });
});

test('one result containing multiple cards keeps every card separate and hides only covered tasks', () => {
  const backend = { id: 'backend', title: '后端改造' };
  const text = [
    acceptResult('批次支付验收', 'accepted', 'batch-pay', [backend]),
    taskResult('前端改造', 'developing', 'frontend'),
  ].join('\n\n');

  const parsed = parseDevFlowCards(text, 'present', 'result');
  assert.deepEqual(parsed.map((card) => card.taskId), ['batch-pay', 'frontend']);
  assert.deepEqual(parsed[0].children, [{ kind: 'task', title: '后端改造', status: 'accepted', taskKey: 'backend' }]);
  assert.equal(parsed[1].isAcceptTask, false);
  assert.equal(parsed[1].title, '前端改造');
  assert.equal(parsed[1].status, 'developing');
  assert.deepEqual(parsed[1].fields, [
    { label: '分支', value: 'df-task/login' },
    { label: '槽位', value: '开发 1' },
  ]);
  assert.deepEqual(parsed[1].children, []);

  const events = [
    turnStart(1, 7),
    devCall('backend', 2, { action: 'create' }),
    devResult('backend', 3, taskResult('后端改造', 'pending-acceptance', 'backend')),
    devCall('present', 4, { action: 'present', ids: ['backend', 'frontend'] }),
    devResult('present', 5, text),
  ];
  const { cards } = devFlowTurnCards(events, 7);
  assert.deepEqual(cards.map((card) => card.taskId), ['batch-pay', 'frontend']);
  assert.deepEqual(cards[0].children, [{ kind: 'task', title: '后端改造', status: 'accepted', taskKey: 'backend' }]);
  assert.equal(cards[1].title, '前端改造');
  assert.deepEqual(cards[1].children, []);
});

test('only the requested turn is summarized, with turn/start as the boundary', () => {
  const events = [
    turnStart(1, 7),
    devCall('login', 2, { action: 'create' }),
    devResult('login', 3, taskResult('登录改造', 'developing', 'login')),
    assistantText(4, '已处理完'),
    turnStart(10, 8),
    devCall('pay', 11, { action: 'create' }, 8),
    devResult('pay', 12, taskResult('支付改造', 'developing', 'pay'), 8),
  ];
  assert.deepEqual(devFlowTurnCards(events, 7).cards.map((card) => card.taskId), ['login']);
  assert.deepEqual(devFlowTurnCards(events).cards.map((card) => card.taskId), ['pay']);
  const scoped = eventsOfTurn(events, 8);
  assert.equal(scoped.turn, 8);
  assert.equal(scoped.events.length, 3);
  assert.equal(scoped.events[0].type, 'turn/start');
});

test('the system prompt carries one Column of TaskCards with built-in dividers in the reply body', () => {
  const events = [
    turnStart(1, 7),
    devCall('login', 2, { action: 'create' }),
    devResult('login', 3, taskResult('登录改造', 'pending-acceptance', 'login')),
    devCall('batch', 4, { action: 'create', title: '批次支付验收' }),
    devResult('batch', 5, acceptResult('批次支付验收', 'accepting', 'batch-pay', [])),
  ];
  const session = { header: { id: 'session-a' }, snapshotEvents: () => events };
  const prompt = devFlowTurnCardsPrompt(session);
  assert.match(prompt, /第 7 轮/u);
  assert.match(prompt, /登录改造（待验收）/u);
  assert.match(prompt, /批次支付验收（验收中）/u);
  assert.match(prompt, /先用一句自然的话/u);
  assert.match(prompt, /不要固定挪到回复末尾/u);
  assert.match(prompt, /只放一次/u);
  assert.match(prompt, /改动记录/u);
  assert.equal((prompt.match(/```a2ui/gu) ?? []).length, 1);

  const lines = prompt.split('\n');
  const start = lines.indexOf('```a2ui');
  assert.ok(start >= 0, 'the prompt should contain an a2ui fence');
  const end = lines.indexOf('```', start + 1);
  assert.ok(end > start);
  const document = JSON.parse(lines.slice(start + 1, end).join('\n'));
  assert.equal(document.version, '1.0');
  const surface = document.createSurface;
  assert.equal(surface.surfaceId, 'dev-flow-turn-7');
  assert.deepEqual(surface.components.map((component) => component.component), [
    'Column',
    TASK_CARD_COMPONENT,
    'Divider',
    TASK_CARD_COMPONENT,
  ]);
  assert.deepEqual(surface.components[0].children, ['task-0', 'divider-1', 'task-1']);
  assert.deepEqual(surface.components[1], {
    id: 'task-0',
    component: TASK_CARD_COMPONENT,
    card: { '@path': '/cards/0' },
    sessionId: { '@path': '/sessionId' },
  });
  assert.deepEqual(surface.components[2], { id: 'divider-1', component: 'Divider', axis: 'horizontal' });
  assert.deepEqual(surface.components[3].card, { '@path': '/cards/1' });
  assert.equal(surface.dataModel.turn, 7);
  assert.equal(surface.dataModel.sessionId, 'session-a');
  assert.deepEqual(surface.dataModel.cards.map((card) => card.taskId), ['login', 'batch-pay']);
  assert.doesNotMatch(prompt, /dev-flow:TurnCards/u);
  assert.match(prompt, /dev-flow:TaskCard/u);

  const singlePrompt = devFlowTurnCardsPrompt({
    header: { id: 'session-a' },
    snapshotEvents: () => events.slice(0, 3),
  });
  const singleLines = singlePrompt.split('\n');
  const singleStart = singleLines.indexOf('```a2ui');
  const singleEnd = singleLines.indexOf('```', singleStart + 1);
  const single = JSON.parse(singleLines.slice(singleStart + 1, singleEnd).join('\n')).createSurface;
  assert.deepEqual(single.components.map((component) => component.component), ['Column', TASK_CARD_COMPONENT]);
  assert.deepEqual(single.components[0].children, ['task-0']);

  assert.equal(devFlowTurnCardsPrompt({ header: { id: 'child', parentSession: 'session-a' }, snapshotEvents: () => events }), '');
  assert.equal(devFlowTurnCardsPrompt({ header: { id: 'session-b' }, snapshotEvents: () => [] }), '');
  assert.equal(devFlowTurnCardsPrompt(undefined), '');
});

test('the turn-card prompt keeps task text literal instead of treating braces as template variables', () => {
  const title = '修复 {{name}} 与 {{not a variable}} 模板';
  const events = [
    turnStart(1, 7),
    devCall('login', 2, { action: 'create' }),
    devResult('login', 3, taskResult(title, 'developing', 'login')),
  ];
  const prompt = devFlowTurnCardsPrompt({
    header: { id: 'session-a' },
    snapshotEvents: () => events,
  });
  assert.match(prompt, /\{\{name\}\}/u);
  assert.match(prompt, /\{\{not a variable\}\}/u);
});

function readResponse(req, route) {
  return new Promise((resolve, reject) => {
    const res = {
      status: 0,
      body: '',
      writeHead(status) { this.status = status; },
      end(body) { this.body = body ?? ''; resolve(this); },
    };
    route.handler(req, res, {}).catch(reject);
  });
}

test('apply exposes the turn-cards RPC and registers the turn prompt section', async () => {
  const root = mkdtempSync(join(tmpdir(), 'df-turn-cards-'));
  try {
    const events = [
      turnStart(1, 7),
      devCall('login', 2, { action: 'create' }),
      devResult('login', 3, taskResult('登录改造', 'developing', 'login')),
    ];
    const session = { id: 'session-a', header: { id: 'session-a', cwd: root }, snapshotEvents: () => events };
    const sections = [];
    let route;

    const promptScope = {
      systemPrompt: {
        context() { return () => {}; },
        section(definition) { sections.push(definition); return () => {}; },
      },
      workingDirectory: { get: () => root },
      effect(effect) { return effect(); },
    };
    const rpcScope = {
      agents: { get: (id) => (id === 'session-a' ? session : undefined) },
      sessions: { get: () => undefined },
      webServer: { register(definition) { route = definition; return () => {}; } },
      connection: { admit() { return {}; } },
      workingDirectory: { get: () => root },
      fs: {},
      subprocess: {},
      subagents: {},
      llm: {},
      sessionController: {},
      effect(effect) { return effect(); },
    };
    apply({
      skills: { registerProvider() {} },
      on() {},
      get() { return undefined; },
      inject(dependencies, callback) {
        if (dependencies.includes('systemPrompt')) callback(promptScope);
        else if (dependencies.includes('connection')) callback(rpcScope);
      },
    });

    const section = sections.find((item) => item.name === 'dev-flow:turn-cards');
    assert.ok(section, 'the dev-flow:turn-cards prompt section should be registered');
    assert.equal(section.order, 9480);
    assert.equal(section.interpolate, false, 'task text must stay literal in the system prompt');
    assert.match(section.text({ session }), /dev-flow:TaskCard/u);

    assert.ok(route, 'the dev-flow RPC route should be registered');
    const makeRequest = (payload, method = 'turn-cards', rpcId = 'rpc-1') => {
      const req = Readable.from([Buffer.from(JSON.stringify({
        type: 'client-request',
        rpcId,
        method,
        payload,
      }))]);
      req.method = 'POST';
      req.url = `${route.path.replace(/\/$/u, '')}/turn-cards`;
      return req;
    };
    const response = await readResponse(makeRequest({ sessionId: 'session-a', turn: 7 }), route);
    assert.equal(response.status, 200);
    const parsed = JSON.parse(response.body);
    assert.equal(parsed.rpcId, 'rpc-1');
    assert.equal(parsed.result.ok, true);
    assert.equal(parsed.result.value.turn, 7);
    assert.equal(parsed.result.value.cards.length, 1);
    assert.equal(parsed.result.value.cards[0].taskId, 'login');

    const missing = await readResponse(makeRequest({ sessionId: 'missing-session', turn: 7 }, 'turn-cards', 'rpc-2'), route);
    assert.equal(missing.status, 200);
    assert.equal(JSON.parse(missing.body).result.ok, false);
    assert.match(JSON.parse(missing.body).result.error.message, /找不到会话/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
