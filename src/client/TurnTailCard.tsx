/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次。
 * 数据来自本轮的 `dev_flow` 结果（见 tool-store.ts）：工具视图按
 * (sessionId, seq) 记录，这里按本轮的 seq 区间取回，天然按会话与轮次隔离。
 */
import * as React from 'react'
import { CardBody, sessionOf, turnOf } from './ToolCard'
import { cardInTurn } from './tool-store'

type TurnLike = { turn?: number | string }

const NAME_KEYS = ['name', 'toolName', 'wireName', 'tool']

function asText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(asText).join('')
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.text === 'string') return record.text
    return asText(record.content)
  }
  return ''
}

function resultTextOf(node: Record<string, unknown>): string {
  for (const key of ['result', 'output', 'content', 'message']) {
    const text = asText(node[key])
    if (text !== '') return text
  }
  return ''
}

/** 在本轮的数据里找 `dev_flow` 的结果文本：宿主已把工具调用挂在 turn 上，不必依赖跨组件登记。 */
function devFlowText(turn: unknown, depth = 0): string {
  if (depth > 6 || turn === null || typeof turn !== 'object') return ''
  if (Array.isArray(turn)) {
    for (let index = turn.length - 1; index >= 0; index -= 1) {
      const hit = devFlowText(turn[index], depth + 1)
      if (hit !== '') return hit
    }
    return ''
  }
  const node = turn as Record<string, unknown>
  const named = NAME_KEYS.some((key) => node[key] === 'dev_flow')
  if (named) {
    const text = resultTextOf(node)
    if (text.includes('<!--dev-flow')) return text
  }
  for (const value of Object.values(node)) {
    if (value === null || typeof value !== 'object') continue
    const hit = devFlowText(value, depth + 1)
    if (hit !== '') return hit
  }
  return ''
}

let warned = false

function warnEmptyTurn(turn: unknown) {
  if (warned) return
  warned = true
  const shape = turn !== null && typeof turn === 'object' ? Object.keys(turn as Record<string, unknown>) : typeof turn
  // eslint-disable-next-line no-console
  console.warn('[dev-flow] turn card: no dev_flow result found on turn', shape)
}

type TailProps = Record<string, unknown>

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  // 首选：直接从本轮数据里读（不依赖跨组件登记）；取不到再退回登记表。
  const direct = devFlowText(props.turn)
  const text = direct !== '' ? direct : cardInTurn(sessionId, turnId)
  if (text === '') {
    if (direct === '') warnEmptyTurn(props.turn)
    return null
  }
  const action = text.includes('验收') ? 'accept_pass' : 'status'
  const pass = props as {
    openTask?: (taskId: string) => void
    openDiff?: (taskId: string, title: string, index: number) => void
    call?: unknown
    ui?: unknown
    t?: unknown
  }
  return (
    <CardBody
      text={text}
      action={action}
      openTask={pass.openTask}
      openDiff={pass.openDiff}
      call={pass.call as never}
      ui={pass.ui as never}
      t={pass.t as never}
      sessionId={sessionId}
    />
  )
}
