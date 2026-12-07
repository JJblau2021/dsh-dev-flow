import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { FlowError } from './settings.mjs';

const resident = new Set();
const pending = [];
let writeImpl = null;

export function statePath(workspace) {
  return path.join(workspace, '.dev-flow', 'state.json');
}

/** Host installs this so writes go through the workspace sandbox instead of raw mkdir. */
export function setStateWriter(writer) {
  writeImpl = writer;
}

export function hasState(workspace) {
  return resident.has(workspace) || existsSync(statePath(workspace));
}

export function flushStateWrites() {
  const batch = pending.splice(0, pending.length);
  return Promise.all(batch);
}

export function emptyState() {
  return {
    version: 4,
    tasks: {},
    devSlots: {},
    acceptSlots: {},
    batches: {},
    sessions: {},
    agents: [],
    schedules: {},
    trunks: null,
    baseGroups: {},
  };
}

/**
 * 读状态：主文件坏了（例如旧版本非原子写留下的半截 JSON）就退回上一份 `.bak`，
 * 读到可用内容后立刻回写主文件，避免每次操作都走异常分支。
 * @param {string} workspace
 */
export function loadState(workspace) {
  const file = statePath(workspace);
  let source = file;
  let raw;
  try {
    raw = readFileSync(source, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return emptyState();
    throw error;
  }
  try {
    return adoptState(JSON.parse(raw), workspace);
  } catch (error) {
    if (error instanceof SyntaxError && existsSync(`${file}.bak`)) {
      try {
        const recovered = adoptState(JSON.parse(readFileSync(`${file}.bak`, 'utf8')), workspace);
        saveState(workspace, recovered);
        return recovered;
      } catch {
        // 备份也不可用，保持原始报错
      }
    }
    throw error;
  }
}

function adoptState(parsed, workspace) {
  {
    const state = { ...emptyState(), ...parsed };
    if (!Array.isArray(state.agents)) state.agents = [];
    if (state.schedules === undefined || state.schedules === null || Array.isArray(state.schedules)) state.schedules = {};
    if (state.trunks === undefined) state.trunks = null;
    if (migrate(state)) saveState(workspace, state);
    return state;
  }
}

/** 老状态迁移：先补任务基线，再把平铺的基线槽位收成编号基线组。迁移只做一次。 */
function migrate(state) {
  let changed = false;
  if ((state.version ?? 1) < 2) changed = migrateBranches(state) || changed;
  if ((state.version ?? 1) < 3) changed = migrateGroups(state) || changed;
  if ((state.version ?? 1) < 4) changed = migrateAcceptSlots(state) || changed;
  if (state.version !== 4) {
    state.version = 4;
    changed = true;
  }
  return changed;
}

/** v1 → v2：任务和槽位按默认分支补出基线分支。 */
function migrateBranches(state) {
  let changed = false;
  for (const task of Object.values(state.tasks ?? {})) {
    const repoNames = Object.keys(task.slots ?? {});
    if ((typeof task.base !== 'string' || task.base === '') && repoNames.length > 0) {
      task.base = defaultBranchOf(task, repoNames[0]);
      changed = true;
    }
    for (const [repo, slot] of Object.entries(task.slots ?? {})) {
      if (typeof slot.target === 'string' && slot.target !== '') continue;
      slot.target = task.base || defaultBranchOf(task, repo);
      changed = true;
    }
  }
  for (const schedule of Object.values(state.schedules ?? {})) {
    if (schedule.base === undefined) {
      schedule.base = null;
      changed = true;
    }
  }
  return changed;
}

/** v2 → v3：平铺的 bases 按分支收成编号基线组，任务和调度补 baseGroup。 */
/** 验收槽位从「每仓库一个」收成「每仓库按编号一组」，和开发槽位同构。 */
function migrateAcceptSlots(state) {
  let changed = false
  const next = {}
  for (const [repo, record] of Object.entries(state.acceptSlots ?? {})) {
    if (record === null || typeof record !== 'object') continue
    // 已经是编号表就原样保留。
    const numbers = Object.keys(record).filter((key) => /^\d{2}$/u.test(key))
    if (numbers.length > 0 && numbers.length === Object.keys(record).length) {
      next[repo] = record
      continue
    }
    const number = typeof record.number === 'string' && /^\d{2}$/u.test(record.number) ? record.number : '01'
    next[repo] = { [number]: { ...record, number } }
    changed = true
  }
  state.acceptSlots = next
  return changed
}

function migrateGroups(state) {
  let changed = false;
  if (state.baseGroups === undefined || state.baseGroups === null || Array.isArray(state.baseGroups)) {
    state.baseGroups = {};
    changed = true;
  }
  const groups = state.baseGroups;
  const nextNumber = () => {
    const numbers = Object.keys(groups).map((key) => Number(key)).filter((number) => Number.isInteger(number) && number >= 1);
    return String(Math.max(0, ...numbers) + 1).padStart(2, '0');
  };
  const groupFor = (label) => {
    const found = Object.values(groups).find((group) => group.label === label);
    if (found !== undefined) return found;
    const number = nextNumber();
    groups[number] = { number, label, repos: {}, createdAt: new Date().toISOString() };
    changed = true;
    return groups[number];
  };
  const addMember = (group, repo, branch, path) => {
    if (group.repos[repo] !== undefined) return group.repos[repo];
    group.repos[repo] = { branch, path: path ?? null };
    changed = true;
    return group.repos[repo];
  };
  for (const record of Object.values(state.bases ?? {})) {
    if (record === null || typeof record !== 'object' || typeof record.branch !== 'string') continue;
    addMember(groupFor(record.branch), record.repo, record.branch, record.path);
  }
  delete state.bases;
  for (const schedule of Object.values(state.schedules ?? {})) {
    if (schedule.baseGroup !== undefined && schedule.baseGroup !== null) continue;
    const label = typeof schedule.base === 'string' && schedule.base !== '' ? schedule.base : null;
    schedule.baseGroup = label === null ? null : groupFor(label).number;
    changed = true;
  }
  for (const task of Object.values(state.tasks ?? {})) {
    if (task.status === 'merged' || task.status === 'abandoned') continue;
    for (const [repo, slot] of Object.entries(task.slots ?? {})) {
      const branch = slot.target ?? task.base;
      if (typeof branch !== 'string' || branch === '') continue;
      const group = groupFor(branch);
      addMember(group, repo, branch, null);
      if (slot.baseGroup !== group.number) {
        slot.baseGroup = group.number;
        changed = true;
      }
      if (task.baseGroup === undefined || task.baseGroup === null) {
        task.baseGroup = group.number;
        changed = true;
      }
    }
  }
  return changed;
}

function defaultBranchOf(task, repo) {
  const known = task.repos?.find((item) => item.name === repo)?.defaultBranch;
  return typeof known === 'string' && known !== '' ? known : 'main';
}

/** Create `.dev-flow/state.json` when the workspace has not been initialized. */
export function initializeWorkspace(workspace) {
  const state = loadState(workspace);
  saveState(workspace, state);
  return state;
}

/** @param {string} workspace @param {ReturnType<typeof emptyState>} state */
/**
 * 跨进程串行化「读 state → 改 → 写回」。
 *
 * CLI 与 DSH 主进程各持一份快照，若两边都在读完快照后再整份写回，
 * 后写的一方会把先写的一方刚加的任务覆盖掉（真实事故：CLI 建任务、
 * dev_flow 随后用旧快照写盘，任务记录消失、槽位目录变成孤儿）。
 * 所有写操作都必须在这把锁里完成：锁住、重新读、改、原子写。
 */
const held = new Set()

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

export function withStateLock(workspace, fn) {
  const file = statePath(workspace)
  const lock = `${file}.lock`
  if (held.has(lock)) return fn()
  mkdirSync(path.dirname(lock), { recursive: true })
  const deadline = Date.now() + 4000
  for (;;) {
    try {
      const fd = openSync(lock, 'wx')
      try { writeFileSync(fd, String(process.pid)) } finally { closeSync(fd) }
      break
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error
      // 持有者崩溃会留下死锁文件：超过 5 秒就当它过期，清理后重试。
      try {
        const age = Date.now() - statSync(lock).mtimeMs
        if (age > 5000) { unlinkSync(lock); continue }
      } catch { /* 已被别的进程拿走，继续等 */ }
      if (Date.now() > deadline) throw new FlowError('另一个进程正在写工作流状态，请稍后重试', 'busy')
      sleepSync(20)
    }
  }
  held.add(lock)
  try {
    return fn()
  } finally {
    held.delete(lock)
    try { unlinkSync(lock) } catch { /* 已经不在就算了 */ }
  }
}

export function saveState(workspace, state) {
  const file = statePath(workspace);
  const body = `${JSON.stringify(state, null, 2)}\n`;
  resident.add(workspace);
  if (writeImpl !== null) {
    pending.push(Promise.resolve().then(() => writeImpl(file, body)));
    return;
  }
  mkdirSync(path.dirname(file), { recursive: true });
  // 原子写：先落临时文件再改名。直接覆写时一旦进程在写一半被打断，
  // 磁盘上就留下半截 JSON，之后任何一次读取都会报
  // 「Unterminated string in JSON」，整个会话的读写全部失败。
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, body);
  if (existsSync(file)) {
    try { renameSync(file, `${file}.bak`); } catch { /* 备份失败不影响主文件 */ }
  }
  renameSync(temp, file);
}
