/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次。
 * 数据来自本轮的 `dev_flow` 结果（见 tool-store.ts）：工具视图按
 * (sessionId, seq) 记录，这里按本轮的 seq 区间取回，天然按会话与轮次隔离。
 */
import * as React from 'react'
import { CardBody, sessionOf, turnOf } from './ToolCard'
import { cardInTurn } from './tool-store'

type TurnLike = { turn?: number | string }

const MARK = '<!--dev-flow'

/** 深度优先找含标记的字符串：不关心宿主把工具结果挂在哪一层。 */
function findMarked(value: unknown, depth = 0): string {
  if (depth > 8) return ''
  if (typeof value === 'string') return value.includes(MARK) ? value : ''
  if (value === null || typeof value !== 'object') return ''
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findMarked(item, depth + 1)
      if (hit !== '') return hit
    }
    return ''
  }
  for (const item of Object.values(value as Record<string, unknown>)) {
    const hit = findMarked(item, depth + 1)
    if (hit !== '') return hit
  }
  return ''
}


function pathsOf(value: unknown, hit: string, path = '', out: string[] = [], depth = 0): string[] {
  if (out.length >= 6 || depth > 8) return out
  if (typeof value === 'string') {
    if (value.includes(hit)) out.push(path)
    return out
  }
  if (value === null || typeof value !== 'object') return out
  const entries = Array.isArray(value) ? value.map((item, index) => [String(index), item]) : Object.entries(value as Record<string, unknown>)
  for (const [key, item] of entries as [string, unknown][]) {
    pathsOf(item, hit, path === '' ? key : `${path}.${key}`, out, depth + 1)
    if (out.length >= 6) break
  }
  return out
}

let probed = false

function probeTail(props: TailProps) {
  if (probed) return
  probed = true
  const turn = props.turn
  const shape = turn !== null && typeof turn === 'object' ? Object.keys(turn as Record<string, unknown>) : typeof turn
  // eslint-disable-next-line no-console
  console.warn('[dev-flow] turn card probe', {
    propKeys: Object.keys(props),
    turnKeys: shape,
    devFlowAt: pathsOf(turn, 'dev_flow'),
    markerAt: pathsOf(turn, '<!--dev-flow'),
  })
}

type TailProps = Record<string, unknown>

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  probeTail(props)
  // 首选：直接在本轮数据里搜带标记的结果文本（宿主把工具结果挂在轮次上）。
  const direct = findMarked(props.turn)
  const text = direct !== '' ? direct : cardInTurn(sessionId, turnId)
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
