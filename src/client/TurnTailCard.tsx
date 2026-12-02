/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次。
 * 数据来自本轮的 `dev_flow` 结果（见 tool-store.ts）：工具视图按
 * (sessionId, seq) 记录，这里按本轮的 seq 区间取回，天然按会话与轮次隔离。
 */
import * as React from 'react'
import { CardBody, sessionOf, turnOf } from './ToolCard'
import { latestCard } from './tool-store'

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


/** 把一段结果文本按空行切成多张卡（每段都必须带合法标记）。 */
function splitCards(text: string): string[] {
  const parts = text.split(/\n\s*\n/)
  const cards = parts.filter((part) => markerPayload(part) !== null)
  if (cards.length > 0) return cards
  const single = cards.length === 0 && markerPayload(text) !== null ? [text] : []
  return single
}

function findCardTexts(value: unknown, depth = 0, out: string[] = []): string[] {
  if (depth > 8 || out.length >= 3) return out
  if (typeof value === 'string') {
    if (markerPayload(value) !== null) for (const card of splitCards(value)) out.push(card)
    return out
  }
  if (value === null || typeof value !== 'object') return out
  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0 && out.length < 3; index -= 1) findCardTexts(value[index], depth + 1, out)
    return out
  }
  for (const item of Object.values(value as Record<string, unknown>)) {
    if (out.length >= 3) break
    findCardTexts(item, depth + 1, out)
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


function toNum(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return null
}

/** 按本轮的时间/序号窗口筛事件：结果节点自身没有 turn，但 seq 落在窗口内。 */
function fromWindow(trajectory: unknown, start: number, end: number): string {
  if (trajectory === null || typeof trajectory !== 'object') return ''
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return ''
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if (node === null || typeof node !== 'object') continue
    const seq = toNum((node as AnyRecord).seq)
    if (seq !== null && (seq < start || seq > end)) continue
    const text = findCardText(node)
    if (text !== '') return text
  }
  return ''
}


/** 本轮窗口：从「带轮次号的助手消息」推出本轮的序号区间；结束边界取下一轮的第一条。 */
function boundsOfTurn(trajectory: unknown, turnId: string): [number, number] | null {
  if (trajectory === null || typeof trajectory !== 'object') return null
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return null
  const mine: number[] = []
  const later: number[] = []
  const target = Number(turnId)
  for (const node of nodes) {
    if (node === null || typeof node !== 'object') continue
    const record = node as AnyRecord
    const turn = toNum(record.turn)
    const seq = toNum(record.seq)
    if (turn === null || seq === null) continue
    if (turn === target) mine.push(seq)
    else if (turn > target && Number.isFinite(turn)) later.push(seq)
  }
  if (mine.length === 0) return null
  const start = Math.min(...mine)
  const end = later.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...later) - 1
  return end >= start ? [start, end] : null
}

function fromBounds(trajectory: unknown, bounds: [number, number]): string {
  if (trajectory === null || typeof trajectory !== 'object') return ''
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return ''
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if (node === null || typeof node !== 'object') continue
    const seq = toNum((node as AnyRecord).seq)
    if (seq !== null && (seq < bounds[0] || seq > bounds[1])) continue
    const text = findCardText(node)
    if (text !== '') return text
  }
  return ''
}


/** 本轮是否出现过 dev_flow 调用：查本轮区间内的事件里有没有这个工具名。 */

function findCardTextsInBounds(trajectory: unknown, bounds: [number, number]): string[] {
  if (trajectory === null || typeof trajectory !== 'object') return []
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return []
  const out: string[] = []
  for (let index = nodes.length - 1; index >= 0 && out.length < 3; index -= 1) {
    const node = nodes[index]
    if (node === null || typeof node !== 'object') continue
    const seq = toNum((node as AnyRecord).seq)
    if (seq !== null && (seq < bounds[0] || seq > bounds[1])) continue
    const found = findCardTexts(node)
    for (const card of found) {
      const id = markerPayload(card)?.id
      if (typeof id !== 'string') continue
      if (out.some((item) => markerPayload(item)?.id === id)) continue
      out.push(card)
    }
  }
  return out
}

function turnHasDevFlow(trajectory: unknown, bounds: [number, number] | null): boolean {
  if (trajectory === null || typeof trajectory !== 'object') return false
  const nodes = (trajectory as AnyRecord).eventNodes
  if (!Array.isArray(nodes)) return false
  for (const node of nodes) {
    if (node === null || typeof node !== 'object') continue
    const seq = toNum((node as AnyRecord).seq)
    if (bounds !== null && seq !== null && (seq < bounds[0] || seq > bounds[1])) continue
    const blob = JSON.stringify(node)
    // 注入的技能文本里也含 `dev_flow` 字样，只有带工具调用参数的节点才是真的调用。
    if (blob.includes('dev_flow') && blob.includes('"action"')) {
      return typeof (node as AnyRecord).content !== 'undefined' || typeof (node as AnyRecord).blocks !== 'undefined' || Array.isArray(node)
    }
  }
  return false
}

export function TurnTailCard(props: TailProps) {
  const sessionId = sessionOf(props)
  const turn = (props.turn ?? {}) as TurnLike
  const turnId = typeof turn.turn === 'number' || typeof turn.turn === 'string' ? String(turn.turn) : turnOf(props)
  const trajectory = callHook(props, 'useTrajectory')
  const bounds = boundsOfTurn(trajectory, turnId)
  const cards = [
    ...findCardTexts(props.turn),
    ...(bounds === null ? [] : findCardTextsInBounds(trajectory, bounds)),
  ]
  const unique: string[] = []
  for (const card of cards) {
    const id = markerPayload(card)?.id
    if (typeof id !== 'string') continue
    if (unique.some((item) => markerPayload(item)?.id === id)) continue
    unique.push(card)
  }
  const fallback = unique.length === 0 && turnHasDevFlow(trajectory, bounds) ? latestCard(sessionId) : ''
  const shown = unique.length > 0 ? unique : (fallback === '' ? [] : [fallback])
  if (shown.length === 0) return null
  const pass = props as {
    openTask?: (taskId: string) => void
    openDiff?: (taskId: string, title: string, index: number) => void
    call?: unknown
    ui?: unknown
    t?: unknown
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {shown.map((text, index) => (
        <CardBody
          key={`${markerPayload(text)?.id ?? 'card'}-${index}`}
          text={text}
          action={text.includes('验收') ? 'accept_pass' : 'status'}
          openTask={pass.openTask}
          openDiff={pass.openDiff}
          call={pass.call as never}
          ui={pass.ui as never}
          t={pass.t as never}
          sessionId={sessionId}
        />
      ))}
    </div>
  )
}
