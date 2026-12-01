/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次。
 * 数据来自本轮的 `dev_flow` 结果（见 tool-store.ts）：工具视图按
 * (sessionId, seq) 记录，这里按本轮的 seq 区间取回，天然按会话与轮次隔离。
 */
import * as React from 'react'
import { CardBody } from './ToolCard'
import { cardInTurn } from './tool-store'

type TurnLike = { start?: number, end?: number }
type TailProps = Record<string, unknown>

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function TurnTailCard(props: TailProps) {
  const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
  const turn = (props.turn ?? {}) as TurnLike
  const start = numberOr(turn.start, Number.NEGATIVE_INFINITY)
  const end = typeof turn.end === 'number' && Number.isFinite(turn.end) ? turn.end : undefined
  const text = cardInTurn(sessionId, start, end)
  if (text === '') return null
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
