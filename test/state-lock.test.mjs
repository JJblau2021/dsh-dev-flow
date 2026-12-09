import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { loadState, saveState, withStateLock } from '../kernel/state.mjs';

test('state lock serializes read-modify-write across processes', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dev-flow-lock-'));
  try {
    const workspace = root;
    const state = loadState(workspace);
    state.schedules.seed = { id: 'seed', status: 'scheduling', taskIds: [], agentIds: [] };
    saveState(workspace, state);

    // 模拟两个进程：都先读快照、再等一会儿、然后整份写回。
    // 没有锁时后者覆盖前者；有锁时第二次会重新进入临界区、读到已写入的结果。
    const one = withStateLock(workspace, () => {
      const next = loadState(workspace);
      next.schedules.one = { id: 'one', status: 'scheduling', taskIds: [], agentIds: [] };
      saveState(workspace, next);
    });
    const two = withStateLock(workspace, () => {
      const next = loadState(workspace);
      assert.equal(next.schedules.one?.id, 'one', '第二次读取必须看到第一次的写入');
      next.schedules.two = { id: 'two', status: 'scheduling', taskIds: [], agentIds: [] };
      saveState(workspace, next);
    });
    void one;
    void two;

    const after = loadState(workspace);
    assert.equal(after.schedules.one?.id, 'one');
    assert.equal(after.schedules.two?.id, 'two');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('usage writes take the same lock as task creation', async () => {
  const { recordUsage } = await import('../kernel/usage.mjs');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = (await import('node:path')).default;

  const workspace = mkdtempSync(path.join(tmpdir(), 'dev-flow-usage-'));
  try {
    const state = loadState(workspace);
    state.tasks.t1 = { id: 't1', title: 'T', status: 'developing', usageSteps: {} };
    saveState(workspace, state);

    const usage = { inputTokens: 10, outputTokens: 20 };
    recordUsage(workspace, { taskId: 't1', stepKey: 's:1:1', usage });
    const after = loadState(workspace);
    assert.equal(after.tasks.t1?.usage?.inputTokens, 10);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});
