/**
 * 会话里「本轮任务卡」的索引。
 *
 * 工具视图（会话内）拿得到 sessionId 与 seq，末尾卡片（turnTail）拿得到
 * sessionId 与本轮的 seq 区间 [turn.start, turn.end]，两边用同一把钥匙对上，
 * 既不依赖宿主内部的事件集合结构，也不会像「按时间取最近一条」那样串会话。
 */
type Entry = { seq: number, text: string }

const store = new Map<string, Entry>()

export function recordCard(sessionId: string, seq: number, text: string) {
  if (text === '' || !Number.isFinite(seq)) return
  store.set(sessionId, { seq, text })
}

export function cardInTurn(sessionId: string, start: number, end: number | undefined): string {
  const entry = store.get(sessionId)
  if (entry === undefined) return ''
  if (entry.seq < start) return ''
  if (end !== undefined && Number.isFinite(end) && entry.seq > end) return ''
  return entry.text
}

export const __debugTools = () => [...store.keys()]
