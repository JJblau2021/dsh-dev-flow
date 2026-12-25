import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { attachLiveAgent, finishAcceptance, planDispatch, releaseLiveAgent, sessionEnabled } from './kernel/flow.mjs';
import { handle } from './kernel/service.mjs';
import { createDevFlowTool } from './kernel/tool.mjs';
import { flushStateWrites, loadState, setStateWriter, statePath } from './kernel/state.mjs';
import { loadPluginSettings } from './kernel/plugin-settings.mjs';
import { devFlowTurnCards, devFlowTurnCardsPrompt } from './kernel/turn-cards.mjs';
import { bindChildSession, findUsageTarget, inferActiveTask, normalizeUsage, recordUsage } from './kernel/usage.mjs';
import { verificationNotes } from './kernel/verify.mjs';

export const name = 'dev-flow';
export const inject = ['skills'];

const PROVIDER_NAME = 'dsh-dev-flow';
const SKILL_NAME = 'dev-flow';
const CHANNEL = '/dev-flow';

function pluginRoot() {
  return resolve(fileURLToPath(new URL('.', import.meta.url)));
}

function shellQuote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function readSkill(root) {
  const locator = join(root, SKILL_NAME, 'SKILL.md');
  const raw = readFileSync(locator, 'utf8');
  const fence = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/u.exec(raw);
  if (fence === null) throw new Error(`dev-flow: ${locator} 缺少 frontmatter`);
  const description = /^description:\s*(.*)$/mu.exec(fence[1])?.[1]?.trim();
  if (description === undefined || description === '') throw new Error('dev-flow: 技能缺少 description');
  return { locator, description, body: fence[2] };
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  if (typeof ctx?.skills?.registerProvider !== 'function') {
    throw new Error('dev-flow: 技能注册服务不可用');
  }
  const root = pluginRoot();
  const skillRoot = join(root, 'skills');
  const skill = readSkill(skillRoot);
  const cli = join(root, 'cli.mjs');
  statSync(cli);
  const provider = {
    name: PROVIDER_NAME,
    list() {
      return Promise.resolve([{
        provider: PROVIDER_NAME,
        name: SKILL_NAME,
        description: skill.description,
        source: 'bundled',
        rank: 600,
        invocation: { modelInvocable: true, userInvocable: true },
        resourceBase: { kind: 'directory', path: join(skillRoot, SKILL_NAME) },
      }]);
    },
    async get(candidate, options) {
      if (candidate?.name !== SKILL_NAME) throw new Error(`dev-flow: 未知技能 ${candidate?.name}`);
      const raw = await readFile(skill.locator, { encoding: 'utf8', signal: options?.signal });
      const body = raw.replace(/^---[\s\S]*?---\r?\n/u, '');
      return {
        provider: PROVIDER_NAME,
        name: SKILL_NAME,
        description: skill.description,
        source: 'bundled',
        invocation: { modelInvocable: true, userInvocable: true },
        content: body.replaceAll('{{DEV_FLOW_CLI}}', shellQuote(cli)),
      };
    },
  };
  ctx.skills.registerProvider(() => provider);
  // 工具注册必须走 ctx.inject：apply 阶段 tools 服务可能还没就绪，直接 ctx.get('tools')
  // 会拿到 undefined，于是工具静默不注册（会话里看不到 dev_flow）。
  // inject 只是等待该服务可用，不会阻塞插件其它部分启动。
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (scoped) => {
      const dispose = scoped.tools.register(createDevFlowTool({
        resolveWorkspace: async (exec) => {
          const directories = typeof scoped.get === 'function' ? scoped.get('workingDirectory') : scoped.workingDirectory;
          if (directories === undefined || typeof directories.ensure !== 'function') {
            throw new Error('dev-flow: 当前环境没有工作目录服务');
          }
          if (exec?.agent === undefined) throw new Error('dev-flow: 工具必须在会话里调用');
          return directories.ensure(exec.agent, exec.signal);
        },
        resolveSession: (exec) => String(
          exec?.agent?.session?.header?.id
          ?? exec?.agent?.session?.id
          ?? exec?.agent?.sessionId
          ?? exec?.session?.header?.id
          ?? '',
        ),
        settingsFor: () => loadPluginSettings(),
      }));
      scoped.effect(() => dispose, 'dev-flow: tool');
    });
  }

  if (typeof ctx.on === 'function') {
    ctx.on('session/event', observeUsage);
    ctx.on('session/disposed', (session) => {
      try {
        const cwd = session?.header?.cwd;
        const workspace = workspaceOf(cwd);
        if (workspace === null) return;
        releaseLiveAgent(workspace, session?.header?.id ?? session?.id);
      } catch {
        /* 会话结束时记不上占用，不影响会话关闭。 */
      }
    });
  }
  if (typeof ctx.inject !== 'function') return;

  ctx.inject(['systemPrompt', 'workingDirectory'], (scope) => {
    scope.systemPrompt.context({
      name: 'dev-flow:lead',
      order: 40,
      interpolate: false,
      text: (context) => leadContext(scope, context, cli),
    });
    // 本轮 dev-flow 结果不再由会话扩展在回复后追加。宿主只在这里交出「去重后的
    // 卡片围栏」，由模型在正文里讲到对应事情时插入，保证卡片仍属于正文。
    const section = scope.systemPrompt.section({
      name: 'dev-flow:turn-cards',
      order: 9480,
      interpolate: false,
      text: (context) => devFlowTurnCardsPrompt(context?.agent?.session ?? context?.session),
    });
    scope.effect(() => section, 'dev-flow: turn cards prompt');
  });

  ctx.inject(['sandboxPolicy'], (scoped) => {
    sandboxPolicy = scoped.sandboxPolicy;
  });
  ctx.inject(['connection', 'webServer', 'agents', 'sessions', 'workingDirectory', 'fs', 'subprocess', 'subagents', 'llm', 'sessionController'], (rpc) => {
    setStateWriter((file, body) => writeWorkspaceFile(rpc, file, body));
    const route = rpc.webServer.register({
      kind: 'prefix',
      path: CHANNEL,
      handler: async (req, res, peer) => {
        // 新版宿主在路由层完成准入，并把 Peer 作为末尾参数传入；旧版宿主没有
        // 路由级认证，仍在 handler 内自行 admit。拿不到 Peer 时才回退到 admit。
        if (peer === undefined) {
          let admission;
          try {
            admission = rpc.connection.admit(req);
          } catch {
            reject(res, 401, 'unauthorized');
            return;
          }
          if (admission.rejection !== undefined) {
            reject(res, admission.rejection, admission.rejection === 401 ? 'unauthorized' : 'forbidden');
            return;
          }
        }
        if (req.method !== 'POST') {
          reject(res, 405, 'method not allowed');
          return;
        }
        const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname;
        const endpoint = pathname.slice(CHANNEL.length + 1);
        let body;
        try {
          body = JSON.parse(await readBody(req));
        } catch (error) {
          reject(res, 400, error instanceof Error ? error.message : 'invalid json');
          return;
        }
        if (body === null || typeof body !== 'object' || body.type !== 'client-request' || body.method !== endpoint) {
          reject(res, 400, 'invalid client request');
          return;
        }
        try {
          const payload = body.payload ?? {};
          const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
          const workspace = withState(resolveWorkspace(rpc, sessionId) ?? (typeof payload.workspace === 'string' ? payload.workspace : ''));
          if (workspace === '' && endpoint !== 'settings-get' && endpoint !== 'settings-set' && endpoint !== 'models-list' && endpoint !== 'subagent-routes' && endpoint !== 'turn-cards') {
            const value = endpoint === 'snapshot'
              ? { initialized: false, enabled: false, problem: '找不到工作区', counts: emptyCounts(), projects: [], bases: [], tasks: [], repos: [], agents: [] }
              : null;
            if (value === null) throw new Error('找不到工作区');
            res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
            res.end(JSON.stringify({ type: 'server-response', rpcId: body.rpcId, result: { ok: true, value } }));
            return;
          }
          activeWrite.workspace = workspace;
          activeWrite.session = asSession(rpc.agents?.get?.(sessionId))
            ?? asSession(rpc.sessions?.get?.(sessionId))
            ?? { id: sessionId, header: { cwd: workspace } };
          const value = endpoint === 'models-list'
            ? await listModelCatalog(rpc)
            : endpoint === 'subagent-routes'
              ? await listSubagentRoutes(rpc)
              : endpoint === 'turn-cards'
                ? turnCardsForSession(rpc, sessionId, payload.turn)
                : endpoint === 'open-apps'
                  ? await listOpenApps(rpc, workspace, payload)
                  : endpoint === 'open-path'
                    ? await openWithApp(rpc, workspace, payload)
                    : handle(workspace, sessionId, endpoint, payload);
          await flushStateWrites();
          if (endpoint === 'task-pause' || endpoint === 'task-stop') {
            value.interrupt = await interruptTaskAgent(rpc, value);
          }
          if (endpoint === 'accept-start') {
            try {
              const notes = verificationNotes(workspace, value.batch);
              value.notes = notes.map((note) => note.file);
              if (notes.length === 0) {
                value.child = null;
              } else {
                value.child = await launchAcceptance(rpc, sessionId, workspace, value.batch, notes, loadPluginSettings());
                if (value.child?.id) bindChildSession(workspace, value.batch.id, value.child.id);
                planDispatch(workspace, sessionId, { kind: 'accept', id: value.batch.id });
                await flushStateWrites();
              }
            } catch (error) {
              try {
                if (value?.batch?.id) finishAcceptance(workspace, value.batch.id, 'rejected');
                await flushStateWrites();
              } catch {
                /* 回滚失败时仍把启动子代理的错误返回给面板。 */
              }
              throw error;
            }
          }
          res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
          res.end(JSON.stringify({ type: 'server-response', rpcId: body.rpcId, result: { ok: true, value } }));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
          res.end(JSON.stringify({
            type: 'server-response',
            rpcId: body.rpcId,
            result: { ok: false, error: { code: error.code || 'dev-flow', message, details: {} } },
          }));
        }
      },
    });
    rpc.effect(() => route, 'dev-flow: route');
  });
}

const activeWrite = { workspace: '', session: undefined };
let modelCatalogCache = { at: 0, value: null };

/**
 * 设置页的模型选择器要 Composer 同款的 provider/model/推理等级目录。
 * Host 的 llm 服务是唯一准确来源；短暂缓存，避免每次打开设置都逐个解析。
 */
async function listModelCatalog(rpc) {
  if (Date.now() - modelCatalogCache.at < 30_000) return modelCatalogCache.value;
  if (typeof rpc.llm?.listProviders !== 'function' || typeof rpc.llm?.listModels !== 'function') {
    return { providers: [] };
  }
  const providers = [];
  for (const provider of await rpc.llm.listProviders()) {
    let models = [];
    try {
      models = await rpc.llm.listModels(provider.id);
    } catch {
      continue;
    }
    const entries = [];
    for (const model of models) {
      let reasoning = null;
      try {
        const info = await rpc.llm.resolveModelInfo(provider.id, model.id);
        reasoning = info.reasoning ?? null;
      } catch {
        /* 元数据缺失的模型仍可被选，只是没有推理等级。 */
      }
      entries.push({
        id: model.id,
        name: model.name || model.id,
        description: model.description ?? '',
        efforts: reasoning?.efforts ?? [],
        defaultEffort: reasoning?.defaultEffort ?? null,
      });
    }
    providers.push({ id: provider.id, name: provider.name || provider.id, models: entries });
  }
  const value = { providers };
  modelCatalogCache = { at: Date.now(), value };
  return value;
}
const acceptanceSignals = new Set();

/**
 * 宿主全局「子代理模型选择」设置当前允许的模型。
 * 该设置是全局的，每次读取都取宿主实时值，不受当前或最近会话影响。
 */
function globalSubagentRoutes(rpc) {
  const selection = typeof rpc?.get === 'function'
    ? rpc.get('subagentModelSelection')
    : rpc?.subagentModelSelection;
  if (selection === undefined || typeof selection.allowedRoutes !== 'function') {
    return {
      enabled: false,
      routes: [],
      problem: '宿主没有提供「子代理模型选择」设置，请确认宿主工具插件可用后重启 DSH。',
    };
  }
  let routes;
  try {
    routes = selection.allowedRoutes();
  } catch (error) {
    return {
      enabled: false,
      routes: [],
      problem: `读取全局「子代理模型选择」设置失败：${error instanceof Error ? error.message : String(error)}`,
    };
  }
  if (routes === undefined) {
    return {
      enabled: false,
      routes: [],
      problem: '宿主未启用「子代理模型选择」设置，目前只能跟随主会话模型。',
    };
  }
  return {
    enabled: true,
    routes: routes
      .map((item) => ({ provider: String(item?.provider ?? ''), model: String(item?.model ?? '') }))
      .filter((item) => item.provider !== '' && item.model !== ''),
    problem: '',
  };
}

async function routeCatalog(rpc, routes) {
  const names = new Map();
  try {
    for (const provider of await rpc.llm.listProviders()) names.set(provider.id, provider.name);
  } catch {
    /* provider 名称只是展示用，失败时仍可用 id。 */
  }
  const groups = new Map();
  for (const route of routes) {
    let info;
    try {
      info = await rpc.llm.resolveModelInfo(route.provider, route.model);
    } catch {
      // 详情只用于展示。模型已经在全局允许列表里，不能因为一次解析失败就从候选里消失。
    }
    const group = groups.get(route.provider) ?? {
      id: route.provider,
      name: names.get(route.provider) ?? route.provider,
      models: [],
    };
    if (group.models.some((model) => model.id === route.model)) continue;
    group.models.push({
      id: route.model,
      name: info?.name ?? route.model,
      ...(info?.description === undefined ? {} : { description: info.description }),
      efforts: info?.reasoning?.efforts ?? [],
      defaultEffort: info?.reasoning?.defaultEffort ?? null,
    });
    groups.set(route.provider, group);
  }
  return { providers: [...groups.values()] };
}

/** 设置页的模型候选来自宿主全局的子代理允许列表，与会话无关。 */
async function listSubagentRoutes(rpc) {
  const { enabled, routes, problem } = globalSubagentRoutes(rpc);
  return {
    ...(await routeCatalog(rpc, routes)),
    enabled,
    ...(problem === '' ? {} : { problem }),
  };
}

async function acceptanceAgentOptions(rpc, sessionId, choice) {
  const provider = typeof choice?.provider === 'string' ? choice.provider : '';
  const model = typeof choice?.model === 'string' ? choice.model : '';
  if (provider === '' || model === '') return undefined;
  void sessionId;
  const { enabled, routes, problem } = globalSubagentRoutes(rpc);
  if (!enabled) {
    const error = new Error(`无法为验收任务固定模型 ${provider}/${model}：${problem} 请改 DSH 的全局「子代理模型选择」设置，或把验收任务模型设为跟随主会话。`);
    error.code = 'model-not-allowed';
    throw error;
  }
  if (!routes.some((route) => route.provider === provider && route.model === model)) {
    const available = routes.map((route) => `${route.provider}/${route.model}`).join('、');
    const error = new Error(`验收任务模型 ${provider}/${model} 不在 DSH 全局「子代理模型选择」的允许列表里；可用：${available || '无'}。请改 DSH 的子代理模型选择设置。`);
    error.code = 'model-not-allowed';
    throw error;
  }
  const effort = typeof choice?.reasoningEffort === 'string' ? choice.reasoningEffort : '';
  return { provider, model, ...(effort === '' ? {} : { reasoningEffort: effort }) };
}

async function launchAcceptance(rpc, sessionId, workspace, batch, notes, settings) {
  const parent = rpc.agents?.get?.(sessionId);
  if (parent?.session === undefined) throw new Error('找不到主会话，无法拉起验收子代理');
  if (typeof rpc.subagents?.startActivation !== 'function') throw new Error('子代理服务不可用');
  const lines = Object.entries(batch.repos).map(([name, slot]) => `${name}：目录 ${slot.path}，端口 ${slot.port}`);
  const only = Object.values(batch.repos);
  const cwd = only.length === 1 ? only[0].path : workspace;
  const controller = new AbortController();
  acceptanceSignals.add(controller);
  const name = acceptanceName(batch.id);
  const guide = notes.map((note) => `文件 ${note.file}\n${note.text.slice(0, 8000)}`).join('\n\n');
  const agentOptions = await acceptanceAgentOptions(rpc, sessionId, settings?.acceptModel);
  // SubagentActivationSpec 把启动参数放在顶层；旧版包在 request 里会导致 spec.parent 为空。
  const started = await rpc.subagents.startActivation({
    provider: 'spawn',
    label: `验收 ${batch.id}`,
    ...(name === undefined ? {} : { name }),
    signal: controller.signal,
    delivery: 'parent',
    cwd,
    parent,
    maxDepth: 1,
    ...(agentOptions === undefined ? {} : { agentOptions }),
    prompt: [{
      type: 'text',
      text: [
        '你是验收子代理。不要改任务代码，不要合并，不要推送。',
        '不要在本会话启动开发服务或任何需要一直运行的进程。子代理结束后这些进程会被回收。',
        '如果验收说明要求启动服务，不要自己启动。在回复里通知父会话启动，写清验收槽位目录、端口和说明里的启动命令，然后结束。',
        '说明没有要求启动服务时，只按说明检查。',
        ...lines,
        '',
        guide,
      ].join('\n'),
    }],
  });
  started.result.finally(() => acceptanceSignals.delete(controller));
  return { id: started.childId, name: started.name };
}

function workspaceOf(cwd) {
  let dir = typeof cwd === 'string' ? cwd : '';
  while (dir !== '' && dir !== dirname(dir)) {
    if (existsSync(statePath(dir))) return dir;
    dir = dirname(dir);
  }
  return null;
}

function usageOf(event) {
  if (event?.type !== 'assistant/message' && event?.type !== 'assistant/attempt') return null;
  const direct = normalizeUsage(event.data?.usage);
  if (direct) return direct;
  const stream = event.data?.stream;
  if (!Array.isArray(stream)) return null;
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const sample = normalizeUsage(stream[index]?.usage);
    if (sample && (stream[index]?.type === 'usage' || stream[index]?.usage)) return sample;
  }
  return null;
}

function observeUsage(session, event) {
  try {
    const cwd = session?.header?.cwd;
    const workspace = workspaceOf(cwd);
    if (workspace === null) return;
    const sessionId = session?.header?.id ?? session?.id;
    const state = loadState(workspace);
    const target = findUsageTarget(state, {
      id: sessionId,
      cwd,
      parentSession: session?.header?.parentSession,
    }) ?? inferActiveTask(state, { parentSession: session?.header?.parentSession });
    if (target?.taskId && session?.header?.parentSession) attachLiveAgent(workspace, target.taskId, sessionId);
    const usage = usageOf(event);
    if (usage === null || target === null) return;
    const turn = event.data?.turn ?? 0;
    const step = event.data?.step ?? 0;
    recordUsage(workspace, {
      ...target,
      stepKey: `${session?.header?.id ?? session?.id ?? 'session'}:${turn}:${step}`,
      usage,
    });
  } catch {
    /* 用量没记上时，任务本身继续。 */
  }
}

function acceptanceName(id) {
  const raw = `check-${String(id).replace(/^batch-/u, '')}`.toLowerCase().replace(/[^a-z0-9-]/gu, '');
  const name = raw.replace(/^[^a-z]+/u, '').slice(0, 32).replace(/-$/u, '');
  return name === '' || name === 'lead' ? undefined : name;
}
let sandboxPolicy;

async function writeWorkspaceFile(rpc, file, body) {
  const errors = [];
  if (typeof rpc.fs?.resolve === 'function' && typeof rpc.fs?.writeText === 'function') {
    try {
      const target = await rpc.fs.resolve(file, { cwd: activeWrite.workspace });
      const resolved = sandboxPolicy?.resolve?.({ session: activeWrite.session }) ?? {};
      await rpc.fs.writeText(target, body, undefined, undefined, {
        ...resolved,
        mode: 'workspace-write',
        workspaceRoot: activeWrite.workspace,
      });
      return;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (typeof rpc.subprocess?.spawn === 'function') {
    try {
      await spawnWrite(rpc.subprocess, file, body);
      return;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  throw new Error(errors.join('；') || '无法写入工作区');
}

async function spawnWrite(subprocess, file, body) {
  const directory = file.slice(0, file.lastIndexOf('/'));
  const parent = directory.slice(0, directory.lastIndexOf('/')) || '/';
  const mkdirBin = await resolveBin(subprocess, 'mkdir');
  const shellBin = await resolveBin(subprocess, 'sh');
  await spawnWait(subprocess, [mkdirBin, '-p', directory], parent);
  await spawnWait(subprocess, [shellBin, '-c', 'cat > "$1"', 'sh', file], parent, body);
}

async function resolveBin(subprocess, name) {
  if (typeof subprocess.resolveExecutable === 'function') {
    try {
      return await subprocess.resolveExecutable(name);
    } catch {
      /* 下面用常见绝对路径。 */
    }
  }
  return name === 'mkdir' ? '/bin/mkdir' : '/bin/sh';
}

function spawnWait(subprocess, argv, cwd, stdin) {
  const handle = subprocess.spawn({
    argv,
    cwd,
    stdio: {
      stdin: stdin === undefined ? 'ignore' : { data: stdin },
      stdout: { maxBytes: 1024 },
      stderr: { maxBytes: 4096 },
    },
    graceMs: 2000,
  });
  return handle.done.then((outcome) => {
    if (outcome.exitCode === 0) return;
    const stderr = handle.collected?.stderr?.readFrom(0)?.text ?? '';
    throw new Error(stderr.trim() || `无法执行 ${argv[0]}`);
  });
}

function emptyCounts() {
  return { projects: 0, activeAgents: 0, activeTasks: 0, activeSlots: 0, pending: 0, devSlots: { used: 0, total: 0 }, acceptSlots: { used: 0, total: 0 }, dirtyBases: 0 };
}

/**
 * 开关打开时，只约束根会话。子代理的工作目录在 task/ 或 check/ 下，仍要自己改代码。
 * @param {{ header?: { cwd?: string, parentSession?: string }, id?: string }} session
 * @param {string} cwd
 */
export function leadGate(session, cwd) {
  if (!session?.id || !cwd) return '';
  if (session.header?.parentSession) return '';
  const normalized = cwd.endsWith('/') ? cwd.slice(0, -1) : cwd;
  if (/\/task\/[^/]+\/\d{2}$/u.test(normalized) || /\/check\/[^/]+$/u.test(normalized)) return '';
  if (!sessionEnabled(normalized, session.id)) return '';
  return [
    '本会话已启用 dev-flow 工作流。你是主会话，不是实现者。',
    '用户要求改代码、修复、实现或重构时，禁止编辑文件，禁止在主会话里完成实现。',
    '先用 skill 工具加载 dev-flow，再分配开发槽位，并用 subagent 把实现交给子代理。',
    '拆分任务时，每个任务只涉及一个服务。没有依赖关系的任务要全部并行派发，不要等前一个结束。',
    '子代理的 cwd 必须是 dispatch 返回的目录。能派发的都派完后，在主会话说明创建的任务、依赖并入和槽位，再结束本轮。',
    '只读的解释、查看状态可以留在主会话。',
    '验收子代理通知需要启动服务时，在本会话启动并保持运行。不要让子代理启动，也不要再开一个子代理去启动。',
  ].join('\n');
}

function leadContext(scope, context, cli) {
  const session = context?.agent?.session;
  if (!session) return '';
  let cwd = '';
  try {
    const value = scope.workingDirectory?.get?.(session);
    if (typeof value === 'string') cwd = value;
  } catch {
    cwd = '';
  }
  if (cwd === '') cwd = typeof session.header?.cwd === 'string' ? session.header.cwd : '';
  const text = leadGate(session, cwd);
  if (text === '') return '';
  // 卡片这件事写进系统提示，而不是只写在技能里：模型不一定每次都读技能，
  // 但只要开关是开的就会拿到这段，避免又用文字复述任务详情。
  return `${text}\n调度命令：${cli}`
    + '\n要向用户展示任务信息时（介绍某条任务、汇报状态变化、回答“这个任务怎么样了”）：'
    + '必须调用 `dev_flow`，action 用 `present`，一次可以传多条 `ids`，由它渲染任务卡；'
    + '不要用 Markdown 表格、列表或 CLI 输出复述任务字段，卡片就是给用户看的全部内容。'
    + '只有真正需要读数据来做决定时才用 `status`，也不要改用 `bash` 跑 CLI 来“查一下”再复述。'
    + '同一轮里既要改状态又要展示时，先变更、再出卡，卡片必须反映变更后的状态。'
    + '即使上一轮已经查过，只要用户再次询问某条任务，也要重新调用一次。';
}

/** Agent 和 Session 都能进来；工作目录服务只接受 Session。 */
function withState(dir) {
  if (typeof dir !== 'string' || dir === '') return dir;
  if (existsSync(statePath(dir))) return dir;
  let current = dir;
  while (current !== dirname(current)) {
    current = dirname(current);
    if (existsSync(statePath(current))) return current;
  }
  return dir;
}

export function resolveWorkspace(rpc, sessionId) {
  const session = asSession(rpc?.agents?.get?.(sessionId)) ?? asSession(rpc?.sessions?.get?.(sessionId));
  if (session === undefined) return null;
  try {
    const value = rpc.workingDirectory?.get?.(session);
    if (typeof value === 'string' && value !== '') return value;
  } catch {
    /* 目录服务不可用时用会话头里的原始路径。 */
  }
  const cwd = session.header?.cwd;
  return typeof cwd === 'string' && cwd !== '' ? cwd : null;
}

/**
 * 「在默认应用打开」用到的系统应用列表。DSH 的 sessionController 是唯一来源：
 * 拿不到桌面能力时返回空数组，面板会把按钮置灰而不是消失。
 */
async function listOpenApps(rpc, workspace, payload) {
  const controller = rpc.sessionController;
  const file = resolveOpenPath(workspace, payload?.path);
  if (file === null) return { apps: [], problem: '文件不存在' };
  if (controller === undefined || typeof controller.workspacePathApplications !== 'function') {
    return { apps: [], problem: '桌面能力不可用' }
  }
  try {
    const desktop = typeof controller.workspaceDesktop === 'function' ? controller.workspaceDesktop() : undefined;
    if (desktop !== undefined && desktop.available !== true) return { apps: [], problem: '桌面能力不可用' };
    const abort = new AbortController();
    const apps = await controller.workspacePathApplications({ path: file }, abort.signal);
    return { apps: Array.isArray(apps) ? apps : [] };
  } catch (error) {
    return { apps: [], problem: error instanceof Error ? error.message : String(error) }
  }
}

/** 用指定应用打开文件，或只让访达显示它。 */
async function openWithApp(rpc, workspace, payload) {
  const controller = rpc.sessionController;
  const file = resolveOpenPath(workspace, payload?.path);
  if (file === null) return { ok: false, problem: '文件不存在' };
  if (controller === undefined || typeof controller.openWorkspacePath !== 'function') {
    return { ok: false, problem: '桌面能力不可用' }
  }
  const action = payload?.action === 'reveal' ? 'reveal' : 'open';
  const application = typeof payload?.application === 'string' && payload.application !== '' ? payload.application : undefined;
  try {
    const abort = new AbortController();
    await controller.openWorkspacePath({ path: file, ...(action === 'reveal' ? { action } : {}), ...(application === undefined ? {} : { application }) }, abort.signal);
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * 把客户端给的路径变成绝对路径。绝对路径原样使用（槽位可能是工作区外的 worktree），
 * 相对路径按工作区解析；不存在的路径返回 null。
 */
function resolveOpenPath(workspace, value) {
  if (typeof value !== 'string' || value === '') return null;
  const target = isAbsolute(value) ? resolve(value) : resolve(workspace, value);
  try {
    return statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}

function asSession(value) {
  if (value?.header && typeof value.id === 'string') return value;
  if (value?.session?.header && typeof value.session.id === 'string') return value.session;
  return undefined;
}

/**
 * 客户端正文围栏按轮次取卡片模型。这里只读会话日志，不依赖写入中的工作区快照，
 * 因此同一轮后续状态变化后，已经渲染的围栏重新挂载时仍能拿到该轮最新模型。
 */
function turnCardsForSession(rpc, sessionId, requestedTurn) {
  const session = asSession(rpc.agents?.get?.(sessionId))
    ?? asSession(rpc.sessions?.get?.(sessionId));
  if (session === undefined || typeof session.snapshotEvents !== 'function') {
    throw new Error('找不到会话');
  }
  let events = [];
  try {
    events = session.snapshotEvents();
  } catch {
    events = [];
  }
  const turn = Number.isSafeInteger(requestedTurn) && requestedTurn >= 0 ? requestedTurn : undefined;
  return devFlowTurnCards(events, turn);
}

/**
 * 暂停/停止后真正中断开发子代理。优先用任务记下的 agentSessionId；没有时按槽位
 * cwd 在父会话的子代理里找。中断失败只作为 warning 返回，任务状态已经落盘。
 */
async function interruptTaskAgent(rpc, value) {
  const parentSessionId = typeof value?.parentSessionId === 'string' ? value.parentSessionId : null;
  const slotPaths = Array.isArray(value?.slotPaths) ? value.slotPaths.filter((item) => typeof item === 'string' && item !== '') : [];
  let childSessionId = typeof value?.agentSessionId === 'string' && value.agentSessionId !== '' ? value.agentSessionId : null;
  if (childSessionId === null && parentSessionId !== null && slotPaths.length > 0 && typeof rpc.subagents?.listDescendants === 'function') {
    try {
      const rows = await rpc.subagents.listDescendants(parentSessionId);
      for (const row of Array.isArray(rows) ? rows : []) {
        if (row?.kind !== 'child' || typeof row.id !== 'string') continue;
        const agent = asSession(rpc.agents?.get?.(row.id));
        const cwd = agent?.header?.cwd;
        if (typeof cwd === 'string' && slotPaths.some((item) => resolve(item) === resolve(cwd))) {
          childSessionId = row.id;
          break;
        }
      }
    } catch {
      /* 列不出子代理时退回 agentSessionId；都没有就不中断。 */
    }
  }
  if (childSessionId === null) return { attempted: false };
  const parent = parentSessionId === null ? undefined : asSession(rpc.agents?.get?.(parentSessionId));
  try {
    if (parent !== undefined && typeof rpc.subagents?.interrupt === 'function') {
      rpc.subagents.interrupt(childSessionId, { kind: 'ancestor', agent: parent });
      return { attempted: true, ok: true };
    }
    if (typeof rpc.subagents?.interruptByUser === 'function') {
      rpc.subagents.interruptByUser(childSessionId);
      return { attempted: true, ok: true };
    }
  } catch (error) {
    return { attempted: true, ok: false, warning: error instanceof Error ? error.message : String(error) };
  }
  return { attempted: true, ok: false, warning: '宿主没有可用的子代理中断接口' };
}

function reject(res, status, message) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify({ message }));
}

function readBody(req) {
  return new Promise((done, fail) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => done(Buffer.concat(chunks).toString('utf8') || '{}'));
    req.on('error', fail);
  });
}

export { acceptanceAgentOptions, launchAcceptance, listSubagentRoutes };
