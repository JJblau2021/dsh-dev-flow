import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import * as esbuild from 'esbuild';

const root = new URL('..', import.meta.url).pathname;

// card-model.ts 只依赖类型；打成 ESM 后直接在 Node 里检查旧标记的解析行为没有变。
const modelBuild = await esbuild.build({
  absWorkingDir: root,
  entryPoints: ['src/client/card-model.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});
const { normalizeCardModel, parseCardModel, parseCardModels } = await import(`data:text/javascript,${encodeURIComponent(modelBuild.outputFiles[0].text)}`);

const marker = (payload) => `<!--dev${'-flow '}${JSON.stringify(payload)}-->`;

const RESULT = [
  '开发任务：登录改造 · developing · 槽位已释放，分支保留',
  '分支 df-task/login · 槽位 开发 1',
  '› 修复登录校验 · pending-acceptance',
  '› 改动 2 个文件',
  '› src/login.ts +8 −1',
  marker({ id: 'login', title: '登录改造', kind: 'develop', children: [{ id: 'child-1', title: '修复登录校验' }, { id: 'child-2', title: '补充测试' }] }),
].join('\n');

test('the marker text parses into the A2UI task-card model', () => {
  const model = parseCardModel(RESULT, 'create', 'result');
  assert.equal(model.kind, 'task');
  assert.equal(model.taskId, 'login');
  assert.equal(model.title, '登录改造');
  assert.equal(model.status, 'developing');
  assert.equal(model.note, '槽位已释放，分支保留');
  assert.deepEqual(model.fields, [
    { label: '分支', value: 'df-task/login' },
    { label: '槽位', value: '开发 1' },
  ]);
  assert.deepEqual(model.children, [
    { kind: 'task', title: '修复登录校验', status: 'pending-acceptance', taskKey: 'child-1' },
    { kind: 'section', title: '改动 2 个文件' },
    { kind: 'file', title: 'src/login.ts', added: '8', deleted: '1' },
  ]);
  assert.deepEqual(normalizeCardModel(JSON.parse(JSON.stringify(model))), model);
});

test('a child row is linked by title instead of drifting to the previous task by position', () => {
  const model = parseCardModel([
    '开发任务：登录改造 · developing',
    '分支 df-task/login · 槽位 开发 1',
    '› 补充测试 · pending-acceptance',
    '› 还有 3 个文件',
    '› 修复登录校验 · pending-acceptance',
    marker({ id: 'login', title: '登录改造', children: [{ id: 'child-1', title: '修复登录校验' }, { id: 'child-2', title: '补充测试' }] }),
  ].join('\n'), 'create', 'result');
  assert.deepEqual(model.children.map((child) => (child.kind === 'task' ? child.taskKey : child.title)), [
    'child-2', '', 'child-1',
  ]);
});

test('multiple marker blocks in one result parse into separate card models', () => {
  const text = [
    RESULT,
    [
      '验收批次：批次登录验收 · pending-acceptance',
      '进度 1/1',
      '› 登录改造 · accepted',
      marker({ id: 'batch-login', title: '批次登录验收', kind: 'accept', children: [{ id: 'login', title: '登录改造' }] }),
    ].join('\n'),
  ].join('\n\n');

  const models = parseCardModels(text, 'present', 'result');
  assert.equal(models.length, 2);
  assert.equal(models[0].taskId, 'login');
  assert.equal(models[0].children.length, 3);
  assert.equal(models[1].taskId, 'batch-login');
  assert.equal(models[1].isAcceptTask, true);
  assert.equal(models[1].title, '批次登录验收');
  assert.deepEqual(models[1].children, [
    { kind: 'task', title: '登录改造', status: 'accepted', taskKey: 'login' },
  ]);
  assert.deepEqual(parseCardModel(text, 'present', 'result'), models[0]);
});

test('unmarked results stay plain unless the task is still running', () => {
  assert.deepEqual(parseCardModel('项目 5 · 调度 85', 'snapshot', 'result'), { kind: 'plain', text: '项目 5 · 调度 85' });
  const running = parseCardModel('', 'create', 'preparing');
  assert.equal(running.kind, 'task');
  assert.equal(running.running, true);
  assert.equal(normalizeCardModel({ kind: 'task', title: 42, fields: 'no', children: [null, { kind: 'bogus' }] }).title, '');
  assert.equal(normalizeCardModel({ kind: 'bogus' }), null);
  assert.equal(normalizeCardModel(null), null);
});

// 带上构建出来的客户端跑一次：伪 React 只提供调用注册/围栏路径所需的 hook 形状，
// 不需要浏览器就能确认 apply 注册了 A2UI 组件，并且旧的自动追加渲染路径已移除。
execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'ignore' });
const bundle = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

function loadClient(call = async () => ({ cards: [] })) {
  let entry;
  const document = {
    getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() {} }; },
    head: { appendChild() {} },
  };
  const window = {
    __ModuleLoader__: { load(value) { entry = value; } },
    localStorage: null,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    setTimeout,
    clearTimeout,
  };
  const sandbox = {
    window,
    document,
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    URL,
    URLSearchParams,
  };
  vm.runInNewContext(bundle, sandbox);

  const hooks = { states: new Map(), cursor: 0, effects: [] };
  const React = {
    Component: class Component {
      constructor(props) { this.props = props; }
      setState(update) { this.state = { ...this.state, ...(typeof update === 'function' ? update(this.state) : update) }; }
    },
    createElement(type, props, ...children) {
      return { type, props: { ...(props ?? {}), children } };
    },
    Fragment: 'Fragment',
    useState(initial) {
      const index = hooks.cursor++;
      if (!hooks.states.has(index)) hooks.states.set(index, typeof initial === 'function' ? initial() : initial);
      return [hooks.states.get(index), (next) => {
        const previous = hooks.states.get(index);
        hooks.states.set(index, typeof next === 'function' ? next(previous) : next);
      }];
    },
    useEffect(effect) { hooks.effects.push(effect); hooks.cursor += 1; },
    useLayoutEffect() {},
    useRef(value) { return { current: value }; },
    useMemo(compute) { return compute(); },
    useCallback(fn) { return fn; },
    useContext() { return undefined; },
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot(); },
    createContext(value) { return { Provider: ({ children }) => children, _currentValue: value }; },
    forwardRef(fn) { return fn; },
    memo(fn) { return fn; },
  };
  const plugin = entry.factory((id) => {
    if (id === 'react') return React;
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return {};
    throw new Error(`unexpected client dependency: ${id}`);
  });

  const components = new Map();
  const a2ui = {
    apiVersion: 3,
    registerComponent(name, definition) {
      components.set(name, definition);
      return () => { components.delete(name); };
    },
    hasComponent: (name) => components.has(name),
    listComponents: () => [...components.keys()],
  };

  const cleanups = [];
  const slots = [];
  const ctx = {
    locale: {
      register() { return () => {}; },
      bind() { return (key) => key; },
    },
    sidebarRightTabs: { register() { return () => {}; } },
    sidebarRight: { openResource() {}, openTab() {} },
    connection: {
      rpc: {
        call: async (_channel, endpoint, payload) => ({ ok: true, value: await call(endpoint, payload) }),
      },
    },
    sessions: { list: { getSnapshot: () => ({ byId: {} }) } },
    slots: {
      inject(_name, factory) {
        const cleanup = factory();
        if (typeof cleanup === 'function') cleanup();
        return () => {};
      },
      register(definition, component) {
        slots.push({ definition, component });
        return () => {};
      },
    },
    effect(effect, label) {
      const cleanup = effect();
      if (typeof cleanup === 'function') cleanups.push({ label, cleanup });
    },
    inject(deps, callback) {
      if (deps.includes('a2ui')) callback({ ...ctx, a2ui });
    },
  };
  plugin.apply(ctx);
  return { components, cleanups, slots, React, hooks };
}

test('apply registers only the namespaced TaskCard A2UI component with a runnable example', () => {
  const client = loadClient();
  assert.deepEqual([...client.components.keys()], ['dev-flow:TaskCard']);
  const taskDefinition = client.components.get('dev-flow:TaskCard');
  assert.ok(taskDefinition, 'dev-flow:TaskCard should be registered');
  assert.equal(taskDefinition.metadata.interactive, true);
  assert.equal(taskDefinition.metadata.supportsChildren, false);
  assert.equal(client.slots.some((item) => item.definition.name === 'conversation.chat.node'), false);
  assert.equal(client.slots.some((item) => item.definition.name === 'conversation.chat.turnTail'), false);
  assert.equal(client.slots.some((item) => item.definition.name === 'tool.call.toolview'), false);
  assert.deepEqual(JSON.parse(JSON.stringify(taskDefinition.metadata.props.map((prop) => [prop.name, prop.type, Boolean(prop.required)]))), [
    ['card', 'object | {"@path": "/..."}', true],
    ['sessionId', 'string | {"@path": "/..."}', false],
  ]);
  assert.equal(taskDefinition.schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(taskDefinition.schema.type, 'object');
  assert.equal(taskDefinition.schema.properties.component.const, 'dev-flow:TaskCard');
  assert.deepEqual(JSON.parse(JSON.stringify(taskDefinition.schema.required)), ['component', 'card']);
  assert.equal(taskDefinition.schema.additionalProperties, false);
  assert.deepEqual(JSON.parse(JSON.stringify(taskDefinition.schema.properties.card.anyOf)), [
    { $ref: '#/$defs/taskCard' },
    { $ref: '#/$defs/plainCard' },
    { $ref: '#/$defs/PathBinding' },
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(taskDefinition.schema.properties.sessionId.anyOf)), [
    { type: 'string' },
    { $ref: '#/$defs/PathBinding' },
  ]);
  assert.equal(taskDefinition.schema.$defs.taskCard.properties.kind.const, 'task');
  assert.equal(taskDefinition.schema.$defs.plainCard.properties.kind.const, 'plain');

  const example = JSON.parse(taskDefinition.metadata.example.code);
  assert.equal(example.version, '1.0');
  assert.equal(example.createSurface.components[0].component, 'dev-flow:TaskCard');

  const taskCleanup = client.cleanups.find((item) => item.label === 'dev-flow: a2ui task card');
  assert.ok(taskCleanup, 'the TaskCard A2UI effect should be registered');
  taskCleanup.cleanup();
  assert.equal(client.components.has('dev-flow:TaskCard'), false);
  assert.equal(client.components.has('dev-flow:TurnCards'), false);
});

test('the registered TaskCard component validates its prop and renders the shared view', () => {
  const client = loadClient();
  const definition = client.components.get('dev-flow:TaskCard');
  const model = parseCardModel(RESULT, 'create', 'result');
  const element = definition.render({
    id: 'task-card-1',
    surfaceId: 'dev-flow-task-card',
    node: { card: { '@path': '/card' }, sessionId: { '@path': '/sessionId' } },
    resolve(value) {
      if (value?.['@path'] === '/card') return model;
      if (value?.['@path'] === '/sessionId') return 'session-a';
      return value;
    },
    renderChild() { return null; },
    renderChildren() { return null; },
  });
  assert.equal(element.type.name, 'DevFlowTaskCardA2UI');
  assert.deepEqual(JSON.parse(JSON.stringify(element.props.model)), model);
  assert.equal(element.props.sessionId, 'session-a');
  const rendered = element.type(element.props);
  assert.equal(rendered.type.name, 'CardView');
  assert.equal(rendered.props.sessionId, 'session-a');
  const tree = rendered.type(rendered.props);
  const alerts = collectElements(tree, (node) => node.type?.name === 'Alert');
  assert.equal(alerts.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(alerts[0].props.items)), ['槽位已释放，分支保留']);

  const invalid = definition.render({
    id: 'task-card-2',
    surfaceId: 'dev-flow-task-card',
    node: { card: 'not-an-object' },
    resolve(value) { return value; },
    renderChild() { return null; },
    renderChildren() { return null; },
  });
  assert.equal(invalid.type, 'div');
  assert.match(invalid.props.className, /df-invalid-[0-9a-f]{6}/u);
  assert.deepEqual(invalid.props.children, ['card.a2uiInvalid']);
});

function collectElements(node, predicate, out = []) {
  if (node === null || node === undefined || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const child of node) collectElements(child, predicate, out);
    return out;
  }
  if (node.type !== undefined && node.props !== undefined) {
    if (predicate(node)) out.push(node);
    collectElements(node.props.children, predicate, out);
  }
  return out;
}
