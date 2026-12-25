import assert from 'node:assert/strict';
import test from 'node:test';

import { acceptanceAgentOptions, launchAcceptance, listSubagentRoutes } from '../index.js';

const deepseek = { provider: 'deepseek-account', model: 'deepseek-flash' };
const grok = { provider: 'work', model: 'grok-4.7' };

function rpcWithRoutes(routes) {
  const read = typeof routes === 'function' ? routes : () => routes;
  return {
    get: (name) => name === 'subagentModelSelection'
      ? {
          allowedRoutes: () => {
            const value = read();
            return value === undefined ? undefined : value.map((route) => ({ ...route }));
          },
        }
      : undefined,
    llm: {
      listProviders: async () => [
        { id: 'deepseek-account', name: 'DeepSeek' },
        { id: 'work', name: 'Work' },
      ],
      resolveModelInfo: async (provider, model) => ({
        id: model,
        provider,
        name: model === 'grok-4.7' ? 'Grok' : 'DeepSeek Flash',
        reasoning: { efforts: [{ id: 'high', name: 'High' }], defaultEffort: 'high' },
      }),
    },
  };
}

test('the settings catalog lists every globally allowed route without consulting sessions', async () => {
  const rpc = rpcWithRoutes([deepseek, grok]);
  rpc.sessions = {
    list: () => { throw new Error('the model catalog must not read sessions'); },
    get: () => { throw new Error('the model catalog must not read sessions'); },
  };
  const catalog = await listSubagentRoutes(rpc);
  assert.equal(catalog.enabled, true);
  assert.equal(catalog.problem, undefined);
  assert.equal(catalog.sessionId, undefined);
  assert.deepEqual(catalog.providers.map((provider) => provider.id), ['deepseek-account', 'work']);
  assert.deepEqual(catalog.providers[0].models.map((model) => model.id), ['deepseek-flash']);
  assert.deepEqual(catalog.providers[1].models.map((model) => model.id), ['grok-4.7']);
  assert.deepEqual(catalog.providers[1].models[0].efforts, [{ id: 'high', name: 'High' }]);
});

test('the settings catalog reflects the live global setting', async () => {
  let routes = [deepseek];
  const rpc = rpcWithRoutes(() => routes);
  const before = await listSubagentRoutes(rpc);
  assert.deepEqual(before.providers.flatMap((provider) => provider.models.map((model) => `${provider.id}/${model.id}`)), ['deepseek-account/deepseek-flash']);
  routes = [deepseek, grok];
  const after = await listSubagentRoutes(rpc);
  assert.deepEqual(after.providers.flatMap((provider) => provider.models.map((model) => `${provider.id}/${model.id}`)), ['deepseek-account/deepseek-flash', 'work/grok-4.7']);
});

test('the settings catalog keeps allowed routes when model details cannot be resolved', async () => {
  const rpc = rpcWithRoutes([deepseek, grok]);
  rpc.llm.resolveModelInfo = async (provider, model) => {
    if (provider === 'deepseek-account') throw new Error('listing temporarily unavailable');
    return { id: model, provider, name: 'Grok', reasoning: { efforts: [], defaultEffort: null } };
  };
  const catalog = await listSubagentRoutes(rpc);
  assert.equal(catalog.enabled, true);
  assert.deepEqual(catalog.providers.map((provider) => provider.id), ['deepseek-account', 'work']);
  assert.deepEqual(catalog.providers[0].models, [{
    id: 'deepseek-flash',
    name: 'deepseek-flash',
    efforts: [],
    defaultEffort: null,
  }]);
  assert.equal(catalog.providers[1].models[0].name, 'Grok');
});

test('the settings catalog keeps allowed routes when the provider list is unavailable', async () => {
  const rpc = rpcWithRoutes([deepseek]);
  rpc.llm.listProviders = async () => { throw new Error('provider directory unavailable'); };
  rpc.llm.resolveModelInfo = async () => { throw new Error('listing temporarily unavailable'); };
  const catalog = await listSubagentRoutes(rpc);
  assert.deepEqual(catalog.providers, [{
    id: 'deepseek-account',
    name: 'deepseek-account',
    models: [{ id: 'deepseek-flash', name: 'deepseek-flash', efforts: [], defaultEffort: null }],
  }]);
});

test('the settings catalog reports a disabled global selection without falling back to a session', async () => {
  const rpc = rpcWithRoutes(undefined);
  rpc.sessions = {
    list: () => [{ header: { id: 's-main', delegationDepth: 0 }, requestHeader: () => ({ config: grok }) }],
  };
  const catalog = await listSubagentRoutes(rpc);
  assert.equal(catalog.enabled, false);
  assert.deepEqual(catalog.providers, []);
  assert.match(catalog.problem, /未启用/);
  assert.doesNotMatch(catalog.problem, /s-main/);
});

test('the settings catalog reports an unavailable global selection', async () => {
  const rpc = { get: () => undefined };
  const catalog = await listSubagentRoutes(rpc);
  assert.equal(catalog.enabled, false);
  assert.deepEqual(catalog.providers, []);
  assert.match(catalog.problem, /没有提供「子代理模型选择」设置/);
});

test('acceptance allows any route in the global allowlist regardless of session', async () => {
  const rpc = rpcWithRoutes([deepseek, grok]);
  rpc.sessions = { get: () => { throw new Error('acceptance must not read sessions'); } };
  assert.deepEqual(
    await acceptanceAgentOptions(rpc, 's-1', {
      provider: 'work',
      model: 'grok-4.7',
      reasoningEffort: 'high',
    }),
    { provider: 'work', model: 'grok-4.7', reasoningEffort: 'high' },
  );
});

test('acceptance rejects a route outside the global allowlist', async () => {
  const rpc = rpcWithRoutes([deepseek]);
  await assert.rejects(
    acceptanceAgentOptions(rpc, 's-1', { provider: 'work', model: 'grok-4.7' }),
    /不在 DSH 全局「子代理模型选择」的允许列表里.*deepseek-account\/deepseek-flash/,
  );
});

test('acceptance rejects a fixed route when the global selection is disabled', async () => {
  const rpc = rpcWithRoutes(undefined);
  await assert.rejects(
    acceptanceAgentOptions(rpc, 's-1', { provider: 'work', model: 'grok-4.7' }),
    /未启用「子代理模型选择」设置.*跟随主会话/,
  );
});

test('acceptance follows the parent when no model is configured', async () => {
  const rpc = rpcWithRoutes([deepseek]);
  assert.equal(await acceptanceAgentOptions(rpc, 's-1', null), undefined);
});

test('acceptance activation carries the configured agentOptions', async () => {
  let spec;
  const rpc = rpcWithRoutes([deepseek, grok]);
  rpc.agents = { get: () => ({ session: {} }) };
  rpc.subagents = {
    startActivation: async (next) => {
      spec = next;
      return { childId: 'c-1', name: 'accept-1', result: new Promise(() => {}) };
    },
  };
  await launchAcceptance(
    rpc,
    's-1',
    '/ws',
    { id: 'b-1', repos: { kit: { path: '/tmp/kit', port: 4100 } } },
    [{ file: 'notes.md', text: 'check it' }],
    { acceptModel: { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' } },
  );
  assert.deepEqual(spec.agentOptions, {
    provider: 'deepseek-account',
    model: 'deepseek-flash',
    reasoningEffort: 'high',
  });
});
