#!/usr/bin/env node
import path from 'node:path';
import { parseArgs } from 'node:util';

import {
  abandonDevTask,
  addBase,
  completeDevTask,
  createDevTask,
  editBase,
  deleteDevTasks,
  failDevTask,
  finishAcceptance,
  pauseDevTask,
  planDispatch,
  removeBase,
  resumeDevTask,
  scan,
  setSessionEnabled,
  startAcceptance,
  finishTaskAcceptance,
  startSchedule,
  stopDevTask,
  sessionEnabled
} from './kernel/flow.mjs';
import { snapshot } from './kernel/view.mjs';
import { loadPluginSettings } from './kernel/plugin-settings.mjs';
import { loadState, withStateLock } from './kernel/state.mjs';

const { values } = parseArgs({
  options: {
    workspace: { type: 'string' },
    id: { type: 'string' },
    ids: { type: 'string' },
    title: { type: 'string' },
    repos: { type: 'string' },
    depends: { type: 'string' },
    tasks: { type: 'string' },
    task: { type: 'string' },
    result: { type: 'string' },
    session: { type: 'string' },
    enabled: { type: 'string' },
    kind: { type: 'string' },
    schedule: { type: 'string' },
    base: { type: 'string' },
    group: { type: 'string' },
    repo: { type: 'string' },
    branch: { type: 'string' },
    label: { type: 'string' },
  },
  allowPositionals: true,
});

const command = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
const workspace = path.resolve(values.workspace ?? process.cwd());
const settings = loadPluginSettings();

function list(value) {
  return value === undefined || value === '' ? [] : value.split(',').filter(Boolean);
}

const commands = {
  scan: () => scan(workspace),
  status: () => loadState(workspace),
  'schedule-start': () => startSchedule(workspace, {
    id: values.id,
    title: values.title ?? values.id,
    sessionId: values.session,
    base: values.base,
    baseGroup: values.group,
    settings,
  }),
  'task-create': () => createDevTask(workspace, {
    id: values.id,
    title: values.title ?? values.id,
    repos: list(values.repos),
    dependsOn: list(values.depends),
    scheduleId: values.schedule,
    sessionId: values.session,
    base: values.base,
    baseGroup: values.group,
    settings,
  }),
  'task-complete': () => completeDevTask(workspace, values.id),
  'task-fail': () => failDevTask(workspace, values.id),
  'task-pause': () => pauseDevTask(workspace, values.id),
  'task-resume': () => resumeDevTask(workspace, values.id),
  'task-stop': () => stopDevTask(workspace, values.id),
  'task-abandon': () => abandonDevTask(workspace, values.id),
  'task-delete': () => deleteDevTasks(workspace, list(values.ids ?? values.id)),
  'accept-start': () => startAcceptance(workspace, { id: values.id, taskIds: list(values.tasks), settings }),
  'accept-pass': () => finishAcceptance(workspace, values.id, 'accepted', settings),
  'accept-fail': () => finishAcceptance(workspace, values.id, 'rejected', settings),
  'accept-task': () => {
    if (values.result !== 'accepted' && values.result !== 'rejected') {
      throw new Error('--result 只能是 accepted 或 rejected');
    }
    return finishTaskAcceptance(workspace, values.id, values.task, values.result, settings);
  },
  'base-list': () => snapshot(workspace, values.session ?? '', settings).baseGroups,
  'base-add': () => addBase(workspace, values.repo, values.branch, values.group, settings),
  'base-edit': () => editBase(workspace, values.group, values.repo, values.branch, values.label, settings),
  'base-remove': () => removeBase(workspace, values.group, values.repo, settings),
  'session-set': () => setSessionEnabled(workspace, values.session, values.enabled === 'true'),
  dispatch: () => planDispatch(workspace, values.session, { kind: values.kind, id: values.id, settings }),
};

// 开关关闭时不接受任何会改状态的命令；只读命令（status / scan / base-list）与
// 开关本身（session-set）除外。之前只挡了 dispatch，任务与槽位照样会被建出来。
const READ_ONLY = new Set(['status', 'scan', 'base-list', 'session-set', 'dispatch']);

try {
  if (!READ_ONLY.has(command ?? '') && typeof values.session === 'string' && values.session !== ''
      && !sessionEnabled(workspace, values.session)) {
    throw new Error('当前会话没有打开工作流开关，不能创建或修改任务');
  }
  const run = commands[command];
  if (run === undefined) throw new Error(`未知命令 ${command ?? ''}`);
  // 与 dev_flow 工具共用同一把状态锁：CLI 与 DSH 主进程各持一份快照，
  // 不加锁时后写的一方会覆盖先写的一方（曾把刚建的任务记录抹掉）。
  const result = READ_ONLY.has(command ?? '') ? run() : withStateLock(workspace, run);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
