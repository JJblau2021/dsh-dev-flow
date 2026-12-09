import { loadState, saveState, withStateLock } from './state.mjs';

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/** Keep a provider usage sample, or reject a report that cannot be added. */
export function normalizeUsage(usage) {
  const inputTokens = count(usage?.inputTokens);
  const outputTokens = count(usage?.outputTokens);
  if (inputTokens === null || outputTokens === null) return null;
  const cacheReadTokens = count(usage.cacheReadTokens) ?? 0;
  const cacheWriteTokens = count(usage.cacheWriteTokens) ?? 0;
  const totalTokens = count(usage.totalTokens) ?? inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens;
  return { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, totalTokens };
}

function sumUsage(steps) {
  const totals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, totalTokens: 0 };
  for (const step of Object.values(steps)) {
    totals.inputTokens += step.inputTokens;
    totals.outputTokens += step.outputTokens;
    totals.cacheReadTokens += step.cacheReadTokens;
    totals.cacheWriteTokens += step.cacheWriteTokens;
    totals.totalTokens += step.totalTokens;
  }
  return totals;
}

/**
 * Attribute one model step to a task, acceptance batch, or schedule task.
 * A later report for the same step replaces the earlier one.
 * @param {string} workspace
 * @param {{ taskId?: string, batchId?: string, scheduleId?: string, stepKey: string, usage: object }} record
 */
export function recordUsage(workspace, record) {
  // usage 事件很频繁，必须和建任务/完成任务共用同一把锁，否则会用旧快照把它们覆盖掉。
  return withStateLock(workspace, () => recordUsageLocked(workspace, record))
}

function recordUsageLocked(workspace, record) {
  const sample = normalizeUsage(record.usage);
  if (sample === null || !record.stepKey) return null;
  const state = loadState(workspace);
  const target = record.taskId
    ? state.tasks[record.taskId]
    : record.batchId
      ? state.batches[record.batchId]
      : state.schedules?.[record.scheduleId];
  if (target === undefined) return null;
  target.usageSteps = { ...(target.usageSteps ?? {}), [record.stepKey]: sample };
  target.usage = sumUsage(target.usageSteps);
  target.updatedAt = new Date().toISOString();
  saveState(workspace, state);
  return target.usage;
}

/** Remember the acceptance subagent so its later usage lands on the batch. */
export function bindChildSession(workspace, batchId, sessionId) {
  return withStateLock(workspace, () => bindChildSessionLocked(workspace, batchId, sessionId))
}

function bindChildSessionLocked(workspace, batchId, sessionId) {
  const state = loadState(workspace);
  const batch = state.batches[batchId];
  if (batch === undefined || !sessionId) return null;
  batch.childSessionId = sessionId;
  saveState(workspace, state);
  return batch;
}

/**
 * Decide which record owns a session's model usage.
 * A slot cwd belongs to that task. The lead session belongs to its schedule task.
 * @param {ReturnType<import('./state.mjs').loadState>} state
 * @param {{ id?: string, cwd?: string, parentSession?: string }} session
 */
export function findUsageTarget(state, session) {
  const cwd = session.cwd ?? '';
  if (session.id) {
    for (const task of Object.values(state.tasks)) {
      if (task.agentSessionId === session.id) return { taskId: task.id };
    }
  }
  if (cwd !== '') {
    const within = (base) => typeof base === 'string' && base !== ''
      && (cwd === base || cwd.startsWith(`${base}/`));
    // 先精确匹配；子代理如果把工作目录设在槽位的子目录里，再按前缀匹配。
    for (const task of Object.values(state.tasks)) {
      const hit = Object.values(task.slots ?? {}).some((slot) => slot.path === cwd);
      if (hit) return { taskId: task.id };
    }
    for (const batch of Object.values(state.batches)) {
      const hit = Object.values(batch.repos ?? {}).some((slot) => slot.path === cwd);
      if (hit) return { batchId: batch.id };
    }
    for (const task of Object.values(state.tasks)) {
      const hit = Object.values(task.slots ?? {}).some((slot) => within(slot.path));
      if (hit) return { taskId: task.id };
    }
    for (const batch of Object.values(state.batches)) {
      const hit = Object.values(batch.repos ?? {}).some((slot) => within(slot.path));
      if (hit) return { batchId: batch.id };
    }
  }
  if (session.id) {
    const batch = Object.values(state.batches).find((item) => item.childSessionId === session.id);
    if (batch) return { batchId: batch.id };
  }
  if (session.parentSession || !session.id) return null;
  const owned = Object.values(state.schedules ?? {}).filter((item) => item.sessionId === session.id);
  if (owned.length === 0) return null;
  owned.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)));
  const active = owned.find((item) => item.status === 'scheduling') ?? owned[0];
  return { scheduleId: active.id };
}

/**
 * A dev subagent runs with the workspace directory as its session cwd, so its
 * model usage cannot be matched by slot path. The first event of each child
 * session therefore has to claim one unbound task; later events match by
 * `agentSessionId`.
 *
 * Parallel dispatch means several tasks can be unbound at once. DSH starts the
 * subagents in dispatch order, so the oldest unbound task under the same lead
 * claims the first child session that shows up (FIFO). Ordering by createdAt
 * instead of updatedAt keeps the queue stable while tasks keep updating.
 */
export function inferActiveTask(state, session) {
  const parent = session?.parentSession;
  if (!parent) return null;
  // An acceptance subagent whose id is not bound yet must not fall through to
  // a running development task.
  const unbound = Object.values(state.batches ?? {}).some((batch) => batch.agentStatus === 'running' && !batch.childSessionId);
  if (unbound) return null;
  const running = Object.values(state.tasks)
    .filter((task) => task.agentStatus === 'running' && !task.agentSessionId)
    .filter((task) => {
      const schedule = task.scheduleId ? state.schedules?.[task.scheduleId] : undefined;
      if (schedule === undefined) return true
      // 老数据的 schedule 记的是代理名（如 'lead'）而不是会话 id，按宽松匹配兼容。
      return schedule.sessionId === parent || schedule.sessionId === '' || schedule.sessionId === 'lead';
    })
    .sort((left, right) => String(left.createdAt ?? '').localeCompare(String(right.createdAt ?? '')));
  if (running.length === 0) return null;
  return { taskId: running[0].id };
}
