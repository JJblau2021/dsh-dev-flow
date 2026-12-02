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


type AnyRecord = Record<string, unknown>

const MARKER_RE = /<!--dev-flow\s+(\{[\s\S]*?\})-->/

/** 只有能解析出 id 的标记才算「任务卡结果」，避免把我们自己命令里出现的字样误判成卡片。 */
function markerPayload(text: string): { id?: unknown } | null {
  const hit = MARKER_RE.exec(text)
  if (hit === null) return null
  try {
    const parsed = JSON.parse(hit[1]) as { id?: unknown }
    return typeof parsed?.id === 'string' && parsed.id !== '' ? parsed : null
  } catch {
    return null
  }
}

/** 深度找「带合法标记」的字符串。 */
function findCardText(value: unknown, depth = 0): string {
  if (depth > 8) return ''
  if (typeof value === 'string') return markerPayload(value) === null ? '' : value
  if (value === null || typeof value !== 'object') return ''
  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0; index -= 1) {
      const hit = findCardText(value[index], depth + 1)
      if (hit !== '') return hit
    }
    return ''
  }
  for (const item of Object.values(value as Record<string, unknown>)) {
    const hit = findCardText(item, depth + 1)
    if (hit !== '') return hit
  }
  return ''
}

/** 只在本轮节点里找；节点自带 turn 字段，直接比字符串。 */
function fromTrajectory(trajectory: unknown, turnId: string): string {
  if (turnId === '' || trajectory === null || typeof trajectory !== 'object') return ''
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return ''
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if (node === null || typeof node !== 'object') continue
    if (String((node as AnyRecord).turn ?? '') !== turnId) continue
    const text = findCardText(node)
    if (text !== '') return text
  }
  return ''
}

let probed = false

function probe(entry: { turnId: string, trajectory: unknown }) {
  if (probed) return
  probed = true
  const nodes = Array.isArray((entry.trajectory as AnyRecord | undefined)?.eventNodes)
    ? (entry.trajectory as AnyRecord).eventNodes as unknown[]
    : []
  const turns = nodes
    .map((node) => (node !== null && typeof node === 'object' ? String((node as AnyRecord).turn ?? '') : ''))
    .filter((value) => value !== '')
  const withMarker = nodes
    .map((node, index) => ({ index, text: findCardText(node) }))
    .filter((item) => item.text !== '')
    .map((item) => ({ index: item.index, turn: String((nodes[item.index] as AnyRecord).turn ?? '') }))
  // eslint-disable-next-line no-console
  console.warn('[dev-flow] turn card probe v4', {
    turnId: entry.turnId,
    nodeCount: nodes.length,
    turnSample: [...new Set(turns)].slice(-6),
    markerNodes: withMarker.slice(-6),
  })
}

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  // 结尾插槽只给「哪一轮」；轨迹里能查到本轮，但必须只取本轮那一份，否则会复用到别的轮次。
  const trajectory = callHook(props, 'useTrajectory')
  const fromTurn = fromTrajectory(trajectory, turnId)
  const direct = findCardText(props.turn) || fromTurn
  const text = direct !== '' ? direct : cardInTurn(sessionId, turnId)
  if (text === '') {
    probe({ turnId, trajectory })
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
