import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { setSessionEnabled } from '../kernel/flow.mjs';
import { apply, inject, leadGate, name, resolveWorkspace } from '../index.js';

test('registers the dev-flow skill with the installed CLI path', async () => {
  assert.equal(name, 'dev-flow');
  assert.deepEqual(inject, ['skills']);
  const providers = [];
  const tools = [];
  apply({
    skills: {
      registerProvider(create) {
        providers.push(create());
      },
    },
    get() {
      return undefined;
    },
    inject(deps, callback) {
      if (!deps.includes('tools')) return;
      const scoped = {
        tools: {
          register(definition) {
            tools.push(definition);
            return () => {};
          },
        },
        get() {
          return undefined;
        },
        effect() {},
      };
      callback(scoped);
    },
  });
  assert.equal(tools.length, 1);
  assert.equal(tools[0].name, 'dev_flow');
  assert.deepEqual(tools[0].parameters.required, ['action']);
  const provider = providers[0];
  const [candidate] = await provider.list();
  assert.equal(candidate.name, 'dev-flow');
  const skill = await provider.get(candidate);
  assert.match(skill.content, /cli\.mjs/);
  assert.equal(skill.content.includes('{{DEV_FLOW_CLI}}'), false);
  assert.equal(path.isAbsolute(skill.content.match(/'([^']*cli\.mjs)'/u)[1]), true);
});

test('the lead gate applies only to an enabled root session', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dev-flow-gate-'));
  const session = { id: 'session-a', header: { cwd: root } };
  assert.equal(leadGate(session, root), '');
  setSessionEnabled(root, 'session-a', true);
  assert.match(leadGate(session, root), /禁止编辑文件/);
  assert.equal(leadGate({ id: 'child', header: { parentSession: 'session-a' } }, root), '');
  assert.equal(leadGate(session, `${root}/task/kit/01`), '');
  rmSync(root, { recursive: true, force: true });
});

test('reads the workspace from an agent session, not the agent itself', () => {
  const agent = { session: { id: 'session-a', header: { cwd: '/work/plugins' } } };
  const rpc = {
    agents: { get: () => agent },
    workingDirectory: {
      get(session) {
        if (session.header === undefined) throw new Error('not a session');
        return '/work/plugins/current';
      },
    },
  };
  assert.equal(resolveWorkspace(rpc, 'session-a'), '/work/plugins/current');
  assert.equal(resolveWorkspace({ agents: { get: () => agent } }, 'session-a'), '/work/plugins');
});

function captureHandler(admit) {
  let handler;
  const ctx = {
    skills: { registerProvider() {} },
    on() {},
    get() { return undefined; },
    inject(deps, callback) {
      if (!deps.includes('connection')) return;
      callback({
        webServer: {
          register(route) {
            handler = route.handler;
            return () => {};
          },
        },
        connection: { admit },
        agents: { get() { return undefined; } },
        sessions: { get() { return undefined; } },
        effect() {},
      });
    },
  };
  apply(ctx);
  assert.equal(typeof handler, 'function');
  return handler;
}

async function callSnapshot(handler, peer) {
  const req = new EventEmitter();
  req.method = 'POST';
  req.url = '/dev-flow/snapshot';
  req.headers = {};
  const res = {
    status: 0,
    body: '',
    writeHead(status) { this.status = status; },
    end(body) { this.body = String(body ?? ''); },
  };
  const pending = handler(req, res, peer);
  setImmediate(() => {
    req.emit('data', Buffer.from(JSON.stringify({
      type: 'client-request',
      rpcId: 'r1',
      method: 'snapshot',
      payload: {},
    })));
    req.emit('end');
  });
  await pending;
  return res;
}

test('uses the route-admitted peer instead of calling admit without inject', async () => {
  const handler = captureHandler(() => {
    throw new Error('cannot get property "connection.authentication" without inject');
  });
  const res = await callSnapshot(handler, { id: 'peer-1' });
  assert.equal(res.status, 200);
  const parsed = JSON.parse(res.body);
  assert.equal(parsed.result.ok, true);
  assert.equal(parsed.result.value.initialized, false);
});

test('falls back to connection.admit when the host passes no peer', async () => {
  let calls = 0;
  const handler = captureHandler((_req) => {
    calls += 1;
    return { rejection: 401 };
  });
  const res = await callSnapshot(handler, undefined);
  assert.equal(calls, 1);
  assert.equal(res.status, 401);
});
