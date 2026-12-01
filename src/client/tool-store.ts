/**
 * 会话尾部卡片的取数：工具结果在渲染卡片时顺手记下来（按轮次），
 * 回复末尾的 `conversation.chat.turnTail` 再按同一轮次取回。
 * 只保存最近若干条，避免长时间会话里无限增长。
 */
export interface TailCard {
  turn: string
  text: string
  at: number
}

const LIMIT = 24
const cards = new Map<string, TailCard>()

export function recordTailCard(turn: string, text: string) {
  const key = turn.trim()
  if (key === '' || text.trim() === '') return
  cards.set(key, { turn: key, text, at: Date.now() })
  if (cards.size > LIMIT) {
    const oldest = [...cards.values()].sort((a, b) => a.at - b.at)[0]
    if (oldest) cards.delete(oldest.turn)
  }
}

export function readTailCard(turn: string): string {
  return cards.get(String(turn).trim())?.text ?? ''
}
