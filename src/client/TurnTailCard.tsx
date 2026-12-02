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

function pickLocation(locations: unknown, node: AnyRecord, index: number): AnyRecord | undefined {
  if (locations === null || typeof locations !== 'object') return undefined
  if (Array.isArray(locations)) return locations[index] as AnyRecord | undefined
  const map = locations as AnyRecord
  const keys = [node.id, node.key, node.eventId, String(index), `#${index}`]
  for (const key of keys) {
    if (typeof key === 'string' || typeof key === 'number') {
      const hit = map[String(key)]
      if (hit !== null && typeof hit === 'object') return hit as AnyRecord
    }
  }
  return undefined
}

function turnOfNode(node: AnyRecord, index: number, locations: unknown): string {
  const direct = node.turn ?? node.turnId ?? (node.location as AnyRecord | undefined)?.turn
  if (typeof direct === 'string' || typeof direct === 'number') return String(direct)
  const location = pickLocation(locations, node, index)
  const fromLocation = location?.turn ?? location?.turnId
  if (typeof fromLocation === 'string' || typeof fromLocation === 'number') return String(fromLocation)
  return ''
}

/** 轨迹只提供事件节点，按「轮次」筛出本轮节点后，只在这些节点里找结果标记。 */
function fromTrajectory(trajectory: unknown, turnId: string): string {
  if (turnId === '' || trajectory === null || typeof trajectory !== 'object') return ''
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return ''
  const locations = (trajectory as AnyRecord).eventLocations
  let fallback = ''
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if (node === null || typeof node !== 'object') continue
    const text = findMarked(node)
    if (text === '') continue
    const owner = turnOfNode(node as AnyRecord, index, locations)
    if (owner === turnId) return text
    if (owner === '' && fallback === '') fallback = text
  }
  return ''
}

let probed = false

function probe(entry: { turnId: string, trajectory: unknown }) {
  if (probed) return
  probed = true
  const trajectory = entry.trajectory as AnyRecord | undefined
  const nodes = Array.isArray(trajectory?.eventNodes) ? trajectory?.eventNodes as unknown[] : []
  const locations = trajectory?.eventLocations
  let markerIndex = -1
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    if (findMarked(nodes[index]) !== '') { markerIndex = index; break }
  }
  const node = markerIndex >= 0 ? (nodes[markerIndex] as AnyRecord) : undefined
  const locationKeys = locations === null || typeof locations !== 'object'
    ? String(typeof locations)
    : (Array.isArray(locations) ? `array(${locations.length})` : Object.keys(locations as AnyRecord).slice(0, 5))
  // eslint-disable-next-line no-console
  console.warn('[dev-flow] turn card probe v3', {
    turnId: entry.turnId,
    markerIndex,
    nodeKeys: node === undefined ? null : Object.keys(node).slice(0, 12),
    nodeLocation: node?.location ?? null,
    locationKeys,
    locationForMarker: markerIndex >= 0 ? (pickLocation(locations, node ?? {}, markerIndex) ?? null) : null,
  })
}

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  // 结尾插槽只给「哪一轮」；轨迹里能查到本轮，但必须只取本轮那一份，否则会复用到别的轮次。
  const trajectory = callHook(props, 'useTrajectory')
  const fromTurn = fromTrajectory(trajectory, turnId)
  const direct = findMarked(props.turn) || fromTurn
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
