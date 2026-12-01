/**
 * 回复末尾卡片的取数：工具结果渲染时记下（带 seq），轮次末尾只取一次。
 *
 * 同一张卡只能出现在一轮回复里：记录被某轮的 turnTail 取走后打上标记，
 * 后续轮次不再重复展示（否则「10 分钟窗口」会让之后每条回复都挂同一张旧卡）。
 */
export interface TailRecord {
  seq: number | null
  text: string
  at: number
  shownFor: string | null
}

const LIMIT = 24
const WINDOW = 10 * 60 * 1000
const records: TailRecord[] = []

export function recordTailCard(seq: number | null, text: string) {
  if (text.trim() === '') return
  records.push({ seq, text, at: Date.now(), shownFor: null })
  if (records.length > LIMIT) records.splice(0, records.length - LIMIT)
}

/** 每轮只取一次：同一轮的重复渲染返回同一张，下一轮不再返回。 */
export function takeTailCard(tailKey: string): string {
  const now = Date.now()
  // 同一轮的重渲染必须还能拿到同一张（React 严格模式会重复渲染一次），
  // 只有「被别的轮次取走」才算已用。
  const fresh = records.filter((item) => now - item.at < WINDOW && (item.shownFor === null || item.shownFor === tailKey))
  if (fresh.length === 0) return ''
  const seq = tailKey === '' ? null : Number(tailKey)
  const usable = seq === null || !Number.isFinite(seq)
    ? fresh
    : fresh.filter((item) => item.seq === null || item.seq <= seq)
  const picked = usable[usable.length - 1]
  if (picked === undefined) return ''
  picked.shownFor = tailKey
  return picked.text
}
