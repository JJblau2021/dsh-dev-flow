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

type TailProps = Record<string, unknown>

const IDENTITY = (state: unknown) => state

function callHook(props: TailProps, name: string): unknown {
  const hook = props[name]
  if (typeof hook !== 'function') return undefined
  try {
    return (hook as (selector: unknown) => unknown)(IDENTITY)
  } catch {
    return undefined
  }
}


/** 在轨迹快照里找到「本轮」那个节点，只在这一轮的内容里搜，避免拿到其它轮的结果。 */
function findTurnNode(value: unknown, turnId: string, depth = 0): unknown {
  if (turnId === '' || depth > 8 || value === null || typeof value !== 'object') return undefined
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findTurnNode(item, turnId, depth + 1)
      if (hit !== undefined) return hit
    }
    return undefined
  }
  const node = value as Record<string, unknown>
  const key = node.turn ?? node.id ?? node.turnId
  if ((typeof key === 'string' || typeof key === 'number') && String(key) === turnId) {
    if (Array.isArray(node.steps) || Array.isArray(node.children) || findMarked(node) !== '') return node
  }
  for (const item of Object.values(node)) {
    if (item === null || typeof item !== 'object') continue
    const hit = findTurnNode(item, turnId, depth + 1)
    if (hit !== undefined) return hit
  }
  return undefined
}

let probed = false

function probe(sources: Record<string, unknown>) {
  if (probed) return
  probed = true
  const report: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(sources)) {
    const keys = value !== null && typeof value === 'object' ? Object.keys(value as Record<string, unknown>).slice(0, 8) : typeof value
    report[name] = { keys, devFlowAt: pathsOf(value, 'dev_flow'), markerAt: pathsOf(value, '<!--dev-flow') }
  }
  // eslint-disable-next-line no-console
  console.warn('[dev-flow] turn card probe v2', report)
}

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  // 结尾插槽只给「哪一轮」；轨迹里能查到本轮，但必须只取本轮那一份，否则会复用到别的轮次。
  const trajectory = callHook(props, 'useTrajectory')
  const mine = findTurnNode(trajectory, turnId)
  const sources = { turn: props.turn, mine, trajectoryKeys: trajectory }
  const direct = findMarked(props.turn) || findMarked(mine)
  const text = direct !== '' ? direct : cardInTurn(sessionId, turnId)
  if (text === '') {
    probe(sources)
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
