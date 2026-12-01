/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次，
 * 数据取本轮里 `dev_flow` 结果留下的记录（见 tool-store.ts）。
 * 这样卡片跟「已编辑 N 个文件」一样出现在正文下沿，而不是折叠的工具区里。
 */
import * as React from 'react'
import { CardBody } from './ToolCard'
import { resultText, TURN_CARD_KIND } from './turn-card'

type TailProps = Record<string, unknown>

function seqKey(props: TailProps): number | null {
  for (const value of [props.seq, (props as { data?: { seq?: unknown } }).data?.seq]) {
    const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
    if (Number.isFinite(num)) return num
  }
  return null
}

export function TurnTailCard(props: TailProps) {
  // 本轮的 dev_flow 结果由会话事件按 turn 归集，这里只做读取。
  let stored: unknown
  try {
    const turn = (props as { turn?: { data?: { get?: (kind: string) => unknown, keys?: () => Iterable<string> } } }).turn
    stored = turn?.data?.get?.(TURN_CARD_KIND)
    const data = (turn as { data?: unknown })?.data
    console.info('[dev-flow] tail shape', JSON.stringify({
      props: Object.keys(props),
      turn: turn === undefined ? null : Object.keys(turn as object),
      data: data === null ? 'null' : (data instanceof Map ? 'map' : typeof data),
      dataKeys: data instanceof Map ? [...data.keys()] : (typeof data === 'object' && data !== null ? Object.keys(data) : null),
      sample: data instanceof Map ? [...data.values()].slice(0, 1) : data,
    }))
  } catch (error) {
    console.info('[dev-flow] tail render failed', String(error))
    return null
  }
  const text = resultText(stored)
  if (text === '') return null
  // 动作只影响图标与标题兜底；末尾卡片展示的是既有结果，按标题首行判断种类。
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
    />
  )
}
