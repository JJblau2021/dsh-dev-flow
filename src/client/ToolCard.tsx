/**
 * 会话里的任务卡：结构与「任务详情」子面板一致——标题行 + 两列字段 + 子项列表。
 * 数据来自工具结果文本（第一行标题·状态，第二行 kv，其余为子项），字段缺失时跳过该行。
 */
import * as React from 'react'
import css from './tool-card.module.css'
import { toneOf } from './panel/status'
import { IconAcceptTask, IconDevTask } from './panel/parts'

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
  if (Array.isArray(value)) {
    return value
      .map((part) => (typeof part === 'string' ? part : typeof (part as { text?: unknown })?.text === 'string' ? (part as { text: string }).text : ''))
      .join('\n')
      .trim()
  }
  const text = (value as { text?: unknown } | undefined)?.text
  return typeof text === 'string' ? text : ''
}

function readResult(props: AnyProps): string {
  const block = (props.block ?? {}) as Record<string, unknown>
  // 结果在 ToolResultNode.content 里（数组，每项一段 text）；其余键是旧版/兜底。
  for (const candidate of [block.content, block.result, props.result, block.output]) {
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

/** 槽位视图抛错会让整条 entry 静默回退成通用行，所以这里自己兜一层。 */
export function ToolCard(props: AnyProps) {
  try {
    return <ToolCardBody {...props} />
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[dev-flow] tool card render failed', error)
    return <div style={{ fontSize: 12, color: 'var(--dsw-alias-label-secondary)' }}>{readResult(props) || 'dev_flow'}</div>
  }
}

function ToolCardBody(props: AnyProps) {
  // eslint-disable-next-line no-console
  console.info('[dev-flow] card body rendered, toolName=', JSON.stringify((props as { toolName?: unknown }).toolName), 'phase=', String((props as { phase?: unknown }).phase))
  const args = readArgs(props)
  const action = typeof args.action === 'string'
    ? args.action
    : (() => {
        const raw = ((props.block as { call?: { argsRaw?: unknown } } | undefined)?.call)?.argsRaw
        if (typeof raw !== 'string') return ''
        try { const parsed = JSON.parse(raw) as { action?: unknown }; return typeof parsed.action === 'string' ? parsed.action : '' } catch { return '' }
      })()
  const phase = typeof props.phase === 'string' ? props.phase : ''
  const running = phase === 'preparing' || phase === 'start'
  // 图标要和面板一致：开发任务用 file-code、验收批次用 search-code。
  const isAccept = action.startsWith('accept') || action === 'judge'
  const KindIcon = isAccept ? IconAcceptTask : IconDevTask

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
        <span className={css.icon} aria-hidden="true"><KindIcon /></span>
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
                <span className={css.childIcon} aria-hidden="true"><IconDevTask /></span>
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
