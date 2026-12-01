/**
 * 会话里的任务卡：结构与「任务详情」子面板一致——标题行 + 两列字段 + 子项列表。
 * 数据来自工具结果文本（第一行标题·状态，第二行 kv，其余为子项），字段缺失时跳过该行。
 */
import * as React from 'react'
import css from './tool-card.module.css'
import { toneOf } from './panel/status'

type AnyProps = Record<string, unknown>

const STATUS_LABEL: Record<string, string> = {
  developing: '开发中',
  waiting: '等待',
  scheduling: '调度中',
  dispatched: '已调度',
  'pending-acceptance': '待验收',
  accepting: '验收中',
  accepted: '已通过',
  'pending-merge': '待合入',
  merged: '已合入',
  failed: '失败',
  rejected: '未通过',
  paused: '已暂停',
  stopped: '已停止',
  abandoned: '已放弃',
}

const ACTION_LABEL: Record<string, string> = {
  status: '', create_task: '新建任务', accept_start: '发起验收', accept_pass: '验收通过',
  accept_fail: '验收不通过', judge: '记录判定', task_update: '更新任务',
}

const LAMP: Record<string, string> = {
  run: css.lampRun, pulse: css.lampPulse, ok: css.lampOk, warn: css.lampWarn, err: css.lampErr, idle: css.lampIdle,
}

/** `args` 在 preparing 阶段是惰性读取器，结果阶段是冻结对象。 */
function readArgs(props: AnyProps): Record<string, unknown> {
  const block = (props.block ?? {}) as Record<string, unknown>
  for (const candidate of [block.args, props.args, block.argsRaw]) {
    try {
      const value = typeof candidate === 'function' ? (candidate as () => unknown)() : candidate
      if (value !== null && typeof value === 'object') return value as Record<string, unknown>
    } catch {
      // 换下一个来源
    }
  }
  return {}
}

function textOf(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(textOf).join('')
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.text === 'string') return record.text
    if (Array.isArray(record.content)) return record.content.map(textOf).join('')
    if (Array.isArray(record.blocks)) return record.blocks.map(textOf).join('')
  }
  return ''
}

function readResult(props: AnyProps): string {
  const block = (props.block ?? {}) as Record<string, unknown>
  for (const candidate of [block.result, block.call, props.result, block.output]) {
    const text = textOf(candidate)
    if (text.length > 0) return text
  }
  return ''
}

function State({ status }: { status: string }) {
  if (status === '') return null
  const tone = toneOf(status)
  return (
    <span className={css.state}>
      <span className={`${css.lamp} ${LAMP[tone] ?? css.lampIdle}`} aria-hidden="true" />
      <span className={css.stateText}>{STATUS_LABEL[status] ?? status}</span>
    </span>
  )
}

function DocIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.1 3.4h4.1l3.1 3.1v6.1a1.2 1.2 0 0 1-1.2 1.2H5.1a1.2 1.2 0 0 1-1.2-1.2V4.6a1.2 1.2 0 0 1 1.2-1.2Z" />
    </svg>
  )
}

export function ToolCard(props: AnyProps) {
  const args = readArgs(props)
  const action = typeof args.action === 'string' ? args.action : ''
  const phase = typeof props.phase === 'string' ? props.phase : ''
  const running = phase === 'preparing' || phase === 'start'

  const lines = readResult(props).split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
  const headline = lines[0] ?? ''
  const parts = headline.replace(/^[^：:]*[：:]\s*/u, '').split(/\s·\s/u)
  const title = typeof args.title === 'string' && args.title.length > 0 ? args.title : (parts[0] ?? '')
  const status = parts.length > 1 ? parts[parts.length - 1] : ''

  const fields = (lines[1] ?? '')
    .split('·')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => {
      const at = item.indexOf(' ')
      return at < 0 ? { label: '', value: item } : { label: item.slice(0, at), value: item.slice(at + 1) }
    })

  const children = lines.slice(2).map((line) => {
    const body = line.replace(/^›\s*/u, '')
    const items = body.split(/\s·\s/u)
    return { title: items[0] ?? '', status: items.length > 1 ? items[items.length - 1] : '' }
  })

  return (
    <div className={css.card} data-phase={phase}>
      <div className={css.head}>
        <span className={css.icon} aria-hidden="true"><DocIcon /></span>
        <span className={css.title}>{title}</span>
        {running ? <span className={css.running}>进行中</span> : null}
        <State status={status} />
      </div>
      {fields.length > 0
        ? (
          <div className={css.kvGrid}>
            {fields.map((field, index) => (
              <div className={css.kvRow} key={`${field.label}-${index}`}>
                <span className={css.kvLabel}>{field.label}</span>
                <span className={css.kvValue}>{field.value}</span>
              </div>
            ))}
          </div>
        )
        : null}
      {children.length > 0
        ? (
          <div className={css.children}>
            {children.map((child, index) => (
              <div className={css.child} key={`${child.title}-${index}`}>
                <span className={css.childIcon} aria-hidden="true"><DocIcon /></span>
                <span className={css.childTitle}>{child.title}</span>
                <State status={child.status} />
              </div>
            ))}
          </div>
        )
        : null}
    </div>
  )
}
