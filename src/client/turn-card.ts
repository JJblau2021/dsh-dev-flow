/**
 * 「回复末尾的任务卡」数据来源。
 *
 * `conversation.chat.turnTail` 只给 turn/seq，拿不到会话；但它给的 `turn` 对象上
 * 挂着本轮的事件集合（`turn.data.get(kind)`），所以正解是：把 `dev_flow` 的
 * 工具结果登记成一种会话事件，按 turn 归集，末尾卡片再从本轮里取——这样天然
 * 按会话/轮次隔离，不会串到别的会话。
 */
export const TURN_CARD_KIND = 'dev-flow-card'

/** 从工具结果里抠出可展示的文本（与客户端卡片同源）。 */
export function resultText(data: unknown): string {
  const record = typeof data === 'object' && data !== null ? data as Record<string, unknown> : {}
  const content = record.content
  if (Array.isArray(content)) {
    return content
      .map((item) => {
        const part = typeof item === 'object' && item !== null ? item as Record<string, unknown> : {}
        return typeof part.text === 'string' ? part.text : ''
      })
      .filter((text) => text !== '')
      .join('\n')
  }
  for (const value of [record.text, record.output, record.result]) {
    if (typeof value === 'string' && value !== '') return value
  }
  return ''
}

type Match = { event?: { type?: string, data?: Record<string, unknown> } }
type Context = { match: Match, state?: { text?: string } }

export const turnCardDefinition = {
  kind: TURN_CARD_KIND,
  match: (event: { type?: string, data?: Record<string, unknown> }) => {
    if (event?.type === 'tool/result') {
      const probe = event.data ?? {}
      const message = typeof probe.message === 'object' && probe.message !== null ? probe.message as Record<string, unknown> : {}
      const meta = typeof probe.meta === 'object' && probe.meta !== null ? probe.meta as Record<string, unknown> : {}
      console.info('[dev-flow] tail match shape', JSON.stringify({
        data: Object.keys(probe),
        message: Object.keys(message),
        meta: Object.keys(meta),
        messageName: message.name ?? message.toolName ?? null,
        metaName: meta.name ?? meta.toolName ?? null,
      }))
    }
    if (event?.type !== 'tool/result') return null
    const data = event.data ?? {}
    const name = typeof data.name === 'string' ? data.name : (typeof data.toolName === 'string' ? data.toolName : '')
    if (name !== 'dev_flow') return null
    const turn = typeof data.turn === 'number' ? data.turn : Number.NaN
    if (!Number.isFinite(turn)) return null
    return { id: String(turn), role: 'update' as const }
  },
  update: (context: Context) => {
    const text = resultText(context.match?.event?.data)
    if (text === '') return context.state
    return { text }
  },
}
