/**
 * 会话里的任务卡：`dev_flow` 工具调用渲染成一行「动作 + 标题 + 仓库/编号」，
 * 而不是一串 JSON。工具结果本身就是看板数据的投影，这里只做呈现，
 * 不改动任何状态；字段缺失或版本不符时退化成一行文本，不抛错。
 */
import * as React from 'react'
import css from './tool-card.module.css'
import { toneOf } from './panel/status'

type AnyProps = Record<string, unknown>

/** `args` 在 preparing 阶段是惰性读取器，结果阶段是冻结对象。 */
function readArgs(props: AnyProps): Record<string, unknown> {
  const block = (props.block ?? {}) as Record<string, unknown>
  const candidates = [block.args, props.args, block.argsRaw]
  for (const candidate of candidates) {
    try {
      const value = typeof candidate === 'function' ? (candidate as () => unknown)() : candidate
      if (value !== null && typeof value === 'object') return value as Record<string, unknown>
    } catch {
      // 读取失败就换下一个来源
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

/** 结果文本：不同版本分别挂在 block.result / block.call / props.result 上。 */
function readResult(props: AnyProps): string {
  const block = (props.block ?? {}) as Record<string, unknown>
  for (const candidate of [block.result, block.call, props.result, block.output]) {
    const text = textOf(candidate)
    if (text.length > 0) return text
  }
  return ''
}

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
  status: '状态',
  create_task: '新建任务',
  accept_start: '发起验收',
  accept_pass: '验收通过',
  accept_fail: '验收不通过',
  judge: '记录判定',
  task_update: '更新任务',
}

export function ToolCard(props: AnyProps) {
  const args = readArgs(props)
  const action = typeof args.action === 'string' ? args.action : ''
  const phase = typeof props.phase === 'string' ? props.phase : ''
  const result = readResult(props)
  const lines = result.split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
  const headline = lines[0] ?? ''
  const detail = lines[1] ?? ''
  const title = typeof args.title === 'string' && args.title.length > 0
    ? args.title
    : headline.replace(/^[^：:]*[：:]\s*/u, '').split(/\s·\s/u)[0] ?? ''
  const chips = detail.split('·').map((chip) => chip.trim()).filter((chip) => chip.length > 0)
  // 结果首行是「已创建任务：<标题> · <状态>」，把状态摘出来做右侧的状态灯。
  const tail = headline.replace(/^[^：:]*[：:]\s*/u, '').split(/\s·\s/u)
  const status = tail.length > 1 ? tail[tail.length - 1] : ''
  const tone = status === '' ? '' : toneOf(status)
  const lampClass = tone === '' ? '' : ({ run: css.lampRun, pulse: css.lampPulse, ok: css.lampOk, warn: css.lampWarn, err: css.lampErr, idle: css.lampIdle }[tone] ?? '')
  const repos = Array.isArray(args.repos) ? args.repos.filter((item) => typeof item === 'string') : []
  const id = typeof args.id === 'string' ? args.id : ''
  const running = phase === 'preparing' || phase === 'start'

  return (
    <div className={css.card} data-phase={phase}>
      <span className={css.icon} aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.1 3.4h4.1l3.1 3.1v6.1a1.2 1.2 0 0 1-1.2 1.2H5.1a1.2 1.2 0 0 1-1.2-1.2V4.6a1.2 1.2 0 0 1 1.2-1.2Z" />
        </svg>
      </span>
      <span className={css.body}>
        <span className={css.head}>
          <span className={css.action}>{ACTION_LABEL[action] ?? '开发任务'}</span>
          {title.length > 0 ? <span className={css.title}>{title}</span> : null}
        </span>
        <span className={css.meta}>
          {chips.length === 0 && repos.length > 0 ? <span className={css.mono}>{repos.join(' ')}</span> : null}
          {chips.length === 0 && id.length > 0 ? <span className={css.mono}>{id}</span> : null}
          {chips.map((chip, index) => (
            <span key={index} className={css.chip}>{chip}</span>
          ))}
          {running ? <span className={css.running}>进行中</span> : null}
        </span>
        {status !== '' ? (
          <span className={css.state}>
            <span className={`${css.lamp} ${lampClass}`} aria-hidden="true" />
            <span className={css.stateText}>{STATUS_LABEL[status] ?? status}</span>
          </span>
        ) : null}
      </span>
    </div>
  )
}
