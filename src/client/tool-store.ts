/**
 * 回复末尾卡片的取数：工具结果渲染时记下（带 seq 与时间），
 * 轮次末尾（`conversation.chat.turnTail`）再取「本轮里最后一条」。
 *
 * 之所以不按 turn 记：视图 props 里不一定带 turn，但两处都拿得到 seq；
 * 拿不到 seq 时退化成本轮时间内最近的一条，保证卡片不会因此消失。
 */
export interface TailRecord {
  seq: number | null
  text: string
  at: number
}

const LIMIT = 24
const records: TailRecord[] = []

export function recordTailCard(seq: number | null, text: string) {
  if (text.trim() === '') return
  records.push({ seq, text, at: Date.now() })
  if (records.length > LIMIT) records.splice(0, records.length - LIMIT)
}

/** 卡片的 show window：超过这个时间的旧结果不再挂到新一轮末尾。 */
const WINDOW = 10 * 60 * 1000

export function readTailCard(seq: number | null): string {
  const now = Date.now()
  const fresh = records.filter((item) => now - item.at < WINDOW)
  if (fresh.length === 0) return ''
  if (seq !== null) {
    const before = fresh.filter((item) => item.seq === null || item.seq <= seq)
    if (before.length > 0) return before[before.length - 1]!.text
  }
  return fresh[fresh.length - 1]!.text
}
