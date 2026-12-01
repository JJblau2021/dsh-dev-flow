/**
 * 回复末尾的任务卡：`conversation.chat.turnTail` 每轮渲染一次，
 * 数据取本轮里 `dev_flow` 结果留下的记录（见 tool-store.ts）。
 * 这样卡片跟「已编辑 N 个文件」一样出现在正文下沿，而不是折叠的工具区里。
 */
import * as React from 'react'
import { CardBody } from './ToolCard'
import { takeTailCard } from './tool-store'

type TailProps = Record<string, unknown>

function seqKey(props: TailProps): number | null {
  for (const value of [props.seq, (props as { data?: { seq?: unknown } }).data?.seq]) {
    const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
    if (Number.isFinite(num)) return num
  }
  return null
}

export function TurnTailCard(props: TailProps) {
  const key = seqKey(props)
  const text = takeTailCard(key === null ? '' : String(key))
  if (text === '') return null
  // 动作只影响图标与标题兜底；末尾卡片展示的是既有结果，按标题首行判断种类。
  const action = text.includes('验收') ? 'accept_pass' : 'status'
  return <CardBody text={text} action={action} />
}
