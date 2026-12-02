/**
 * 会话里「最近一次任务卡」的索引。
 *
 * 工具视图能直接拿到结果文本，末尾插槽拿不到（宿主只给轮次身份，不给工具载荷），
 * 而工具视图又拿不到轮次号，两边找不到共同的键。这里退一步：按会话记「最近一张卡」，
 * 末尾插槽只在确认本轮确实调用过 `dev_flow` 时才取用它。
 */
const latest = new Map<string, string>()
const KEEP = 40

export function recordCard(sessionId: string, text: string) {
  if (sessionId === '' || text === '') return
  latest.delete(sessionId)
  latest.set(sessionId, text)
  if (latest.size > KEEP) {
    const oldest = latest.keys().next()
    if (!oldest.done) latest.delete(oldest.value)
  }
}

export function latestCard(sessionId: string): string {
  if (sessionId === '') return ''
  return latest.get(sessionId) ?? ''
}
