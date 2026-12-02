/**
 * 会话里「本轮任务卡」的索引。
 *
 * 工具视图（会话内）拿得到 sessionId 与所在轮次（`tool/call.data.turn`），
 * 末尾卡片（turnTail）拿得到 sessionId 与本轮的轮次号。两边用「会话 + 轮次」
 * 这把钥匙对上：不依赖宿主内部的事件集合结构，也不会像按时间取最近一条那样
 * 把上一轮的卡错挂到本轮。
 */
const store = new Map<string, Map<string, string>>()
/** 每个会话最多留这么多轮，避免长会话无限增长。 */
const KEEP = 40

export function recordCard(sessionId: string, turn: string, text: string) {
  if (sessionId === '' || turn === '' || text === '') return
  const byTurn = store.get(sessionId) ?? new Map<string, string>()
  byTurn.set(turn, text)
  if (byTurn.size > KEEP) {
    const oldest = byTurn.keys().next()
    if (!oldest.done) byTurn.delete(oldest.value)
  }
  store.set(sessionId, byTurn)
}

export function cardInTurn(sessionId: string, turn: string): string {
  if (sessionId === '' || turn === '') return ''
  return store.get(sessionId)?.get(turn) ?? ''
}

export const __debugTools = () => [...store.keys()]
