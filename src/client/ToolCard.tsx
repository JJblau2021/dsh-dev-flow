/**
 * 会话里的任务卡：结构与「任务详情」子面板一致——标题行 + 两列字段 + 子项列表。
 * 数据来自工具结果文本（第一行标题·状态，第二行 kv，其余为子项），字段缺失时跳过该行。
 */
import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import { branchText, DiffPreview, durationText, modelText, slotText, usageText } from './panel/cards'
import { recordCard } from './tool-store'
import { TaskCard } from './panel/cards'
import panelCss from './panel/ui.module.css'
import css from './tool-card.module.css'
import { toneOf } from './panel/status'
import { IconAcceptTask, IconDevTask } from './panel/parts'
import type { TaskDiff, TaskDiffFile, TaskRow } from './types'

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

export function seqOf(props: AnyProps): number | null {
  const block = (props.block ?? {}) as Record<string, unknown>
  const location = (block.location ?? {}) as Record<string, unknown>
  for (const value of [block.seq, location.seq, props.seq]) {
    const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
    if (Number.isFinite(num)) return num
  }
  return null
}

function firstText(...values: unknown[]): string {
  for (const value of values) if (typeof value === 'string' || typeof value === 'number') return String(value)
  return ''
}

/** 从视图 props 里尽力找出所在轮次：不同事件阶段字段位置不同。 */
export function turnOf(props: AnyProps): string {
  const block = (props.block ?? {}) as Record<string, unknown>
  const location = (block.location ?? {}) as Record<string, unknown>
  const call = (block.call ?? {}) as Record<string, unknown>
  const result = (block.result ?? {}) as Record<string, unknown>
  return firstText(location.turn, block.turn, props.turn, call.turn, result.turn)
}

/** 会话 id 同样会落在不同层级：视图 props、block、location 三处兜底。 */
export function sessionOf(props: AnyProps): string {
  const block = (props.block ?? {}) as Record<string, unknown>
  const location = (block.location ?? {}) as Record<string, unknown>
  const call = (block.call ?? {}) as Record<string, unknown>
  return firstText(props.sessionId, block.sessionId, location.sessionId, call.sessionId)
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
  const resultText = readResult(props)
  const phase = typeof props.phase === 'string' ? props.phase : ''
  const action = orderAction(props)
  if (action === '') return null
  const args = readArgs(props)
  const marked = phase === 'result' && resultText.includes('<!--dev-flow ')
  useEffect(() => {
    if (!marked) return
    // 只登记带标记的任务卡；全局快照（没有标记）既不该出现在末尾，也不该顶掉上一张。
    recordCard(sessionOf(props), resultText)
    // 会话里刚出的卡意味着数据刚变：让已经打开的面板顺手刷新，点进去就有详情。
    window.dispatchEvent(new CustomEvent('dev-flow:refresh'))
  }, [marked, resultText])
  const extra = props as {
    openTask?: (taskId: string) => void
    openDiff?: (taskId: string, title: string, index: number) => void
    call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
    ui?: Record<string, unknown>
    t?: (key: string) => string
  }
  return (
    <CardBody
      text={resultText}
      action={action}
      phase={phase}
      titleHint={typeof args.title === 'string' ? args.title : ''}
      openDiff={extra.openDiff}
      openTask={extra.openTask}
      call={extra.call}
      ui={extra.ui}
      t={extra.t}
      sessionId={String(
        (props as { sessionId?: unknown }).sessionId
        ?? (props as { block?: { sessionId?: unknown } }).block?.sessionId
        ?? '',
      )}
    />
  )
}

function orderAction(props: AnyProps): string {
  const args = readArgs(props)
  if (typeof args.action === 'string') return args.action
  const raw = ((props.block as { call?: { argsRaw?: unknown } } | undefined)?.call)?.argsRaw
  if (typeof raw !== 'string') return ''
  try {
    const parsed = JSON.parse(raw) as { action?: unknown }
    return typeof parsed.action === 'string' ? parsed.action : ''
  } catch {
    return ''
  }
}


/** 同一张卡里的文件行共用一次 `task-diff` 请求。 */
const diffCache = new Map<string, Promise<TaskDiff | null>>()

function loadDiff(call: ((endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>) | undefined, taskId: string, sessionId = ''): Promise<TaskDiff | null> {
  if (call === undefined || taskId === '') return Promise.resolve(null)
  const hit = diffCache.get(taskId)
  if (hit !== undefined) return hit
  // 带上 sessionId，服务端才能定位到该会话的工作区（否则 workspace 为空、拿不到 diff）。
  const pending = call('task-diff', { taskId, ...(sessionId === '' ? {} : { sessionId }) })
    .then((value) => (value ?? null) as TaskDiff | null)
    .catch(() => null)
  diffCache.set(taskId, pending)
  return pending
}

/**
 * 卡片里的文件行：点击开 diff 页；有 HoverCard 时悬停出该文件的 diff 预览，
 * 数据按需拉 `task-diff`（同一任务只拉一次），与详情面板同一套渲染。
 */
/**
 * 子任务行：悬停出详情气泡，点击跳到侧边栏的任务详情。
 */
function CardChildRow({
  title, status, taskKey, call, ui, t, onOpen, sessionId,
}: {
  title: string
  status: string
  taskKey: string
  call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
  ui?: { HoverCard?: React.ComponentType<Record<string, unknown>> }
  t?: (key: string) => string
  onOpen?: (taskId: string) => void
  sessionId?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [task, setTask] = useState<TaskRow | null>(null)
  const asked = useRef(false)
  const load = () => {
    if (asked.current || taskKey === '' || call === undefined) return
    asked.current = true
    // 带上会话，服务端才知道去哪个工作区找这条任务（否则拿不到数据、气泡是空的）。
    void call('snapshot', sessionId === undefined || sessionId === '' ? {} : { sessionId })
      .then((value) => {
        const data = value as { tasks?: TaskRow[] } | null
        const hit = (data?.tasks ?? []).find((item) => item.id === taskKey) ?? null
        if (hit !== null) setTask(hit)
      })
      .catch(() => { asked.current = false })
  }
  const row = (
    <button
      ref={ref}
      type="button"
      className={`${css.child} ${css.childAction}`}
      disabled={taskKey === ''}
      onPointerEnter={load}
      onClick={() => { if (taskKey !== '') onOpen?.(taskKey) }}
    >
      <span className={css.childIcon} aria-hidden="true"><IconDevTask /></span>
      <span className={css.childTitle}>{title}</span>
      <State status={status} />
    </button>
  )
  if (ui?.HoverCard === undefined || task === null) return row
  const Card = ui.HoverCard
  return (
    <Card
      variant="preview"
      widthAnchorRef={ref}
      openDelayMs={400}
      anchor={row}
      content={(
        <div className={`${css.bubble} ${panelCss.hoverCardBubble}`}>
          <TaskCard task={task} t={t as never} />
        </div>
      )}
    />
  )
}

function TaskBubble({ task, t }: { task: TaskRow, t?: (key: string) => string }) {
  const label = (key: string, fallback: string) => (typeof t === 'function' ? t(key) : fallback)
  const branch = branchText(task)
  const slot = slotText(task)
  const base = Object.values(task.bases ?? {}).join('　') || task.base || ''
  const rows: [string, string][] = [
    [label('fact.branch', '分支'), branch || '—'],
    [label('fact.slot', '槽位'), slot || '—'],
    [label('fact.base', '基线'), base || '—'],
    [label('fact.usage', '用量'), usageText(task.usage) || '—'],
    [label('fact.model', '模型'), modelText(task, t as never) || '—'],
    [label('fact.duration', '耗时'), durationText(task.durationMs, t as never) || '—'],
  ]
  return (
    <div className={css.bubble}>
      <div className={css.bubbleTitle}>{task.title}</div>
      {rows.map(([key, value]) => (
        <div className={css.bubbleRow} key={key}>
          <span className={css.bubbleKey}>{key}</span>
          <span className={css.bubbleValue}>{value}</span>
        </div>
      ))}
    </div>
  )
}

function CardFileRow({
  path, added, deleted, taskId, title, index, onOpen, call, ui, t, sessionId,
}: {
  path: string
  added: string
  deleted: string
  taskId: string
  title: string
  index: number
  onOpen?: (taskId: string, title: string, index: number) => void
  call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
  ui?: Record<string, unknown>
  t?: (key: string) => string
  sessionId?: string
}) {
  const ref = React.useRef<HTMLButtonElement>(null)
  const [file, setFile] = React.useState<TaskDiffFile | null>(null)
  const canOpen = onOpen !== undefined && taskId !== ''
  const row = (
    <button
      ref={ref}
      type="button"
      className={css.fileRow}
      disabled={!canOpen}
      onClick={canOpen ? () => onOpen(taskId, title, index) : undefined}
      onPointerEnter={() => {
        if (file !== null || taskId === '') return
        void loadDiff(call, taskId, sessionId).then((diff) => {
          const hit = diff?.files?.find((item) => item.path === path) ?? null
          if (hit !== null) setFile(hit)
        })
      }}
    >
      <span className={css.filePath}>{path}</span>
      <span className={css.fileAdd}>+{added}</span>
      <span className={css.fileDel}>−{deleted}</span>
    </button>
  )
  const Card = ui?.HoverCard as React.ComponentType<Record<string, unknown>> | undefined
  if (Card === undefined || file === null || t === undefined) return row
  return (
    <Card
      variant="preview"
      widthAnchorRef={ref}
      openDelayMs={500}
      anchor={row}
      content={<DiffPreview file={file} t={t as never} />}
    />
  )
}

/** 卡片本体：工具视图与回复末尾的 `turnTail` 共用同一份排版。 */
export function CardBody({ text, action, phase = '', titleHint = '', openDiff, openTask, call, ui, t, sessionId = '' }: {
  text: string
  action: string
  phase?: string
  titleHint?: string
  openDiff?: (taskId: string, title: string, index: number) => void
  openTask?: (taskId: string) => void
  call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
  ui?: Record<string, unknown>
  t?: (key: string) => string
}) {
  const running = phase === 'preparing' || phase === 'start'

  const raw = text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
  const markerLine = raw.find((line) => line.startsWith('<!--dev-flow '))
  if (markerLine === undefined && !running) {
    // 没有任务标记的结果（全局快照、错误说明）不当卡片渲染，避免出现「项目 5 / 调度 85」这种错位标题。
    return <div className={css.plain}>{text.trim() || '—'}</div>
  }
  let marker: { id?: string, title?: string, kind?: string, children?: { id?: string, title?: string }[] } = {}
  if (markerLine !== undefined) {
    try {
      marker = JSON.parse(markerLine.replace(/^<!--dev-flow /u, '').replace(/-->$/u, '')) as typeof marker
    } catch {
      marker = {}
    }
  }
  // 图标按「这条结果代表什么」选：批次的标记里 kind=accept；
  // 兜底再按动作与标题前缀判断，避免旧数据把验收批次画成开发任务。
  const isAcceptTask = marker.kind === 'accept'
    || action.startsWith('accept')
    || action === 'judge'
    || (typeof marker.title === 'string' && marker.title.startsWith('批次'))
  const KindIcon = isAcceptTask ? IconAcceptTask : IconDevTask
  const taskId = typeof marker.id === 'string' ? marker.id : ''
  const taskTitle = typeof marker.title === 'string' ? marker.title : ''
  const childIds = Array.isArray(marker.children) ? marker.children : []
  const lines = raw.filter((line) => !line.startsWith('<!--dev-flow '))
  const headline = lines[0] ?? ''
  const parts = headline.replace(/^[^：:]*[：:]\s*/u, '').split(/\s·\s/u)
  const title = titleHint.length > 0 ? titleHint : (parts[0] ?? '')
  // 首行可能是「标题 · 状态」或「标题 · 状态 · 补充说明」，按已知状态词挑出状态，
  // 其余片段当说明行（例如「槽位已释放，分支保留」），不要让它顶掉状态。
  const rest = parts.slice(1).map((item) => item.trim()).filter((item) => item !== '')
  const known = rest.find((item) => STATUS_LABEL[item] !== undefined)
  const status = known ?? rest[rest.length - 1] ?? ''
  const note = rest.filter((item) => item !== status).join(' · ')

  const fields = (lines[1] ?? '')
    .split('·')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => {
      const at = item.indexOf(' ')
      return at < 0 ? { label: '', value: item } : { label: item.slice(0, at), value: item.slice(at + 1) }
    })

  // 子任务行的 id 按标题匹配标记里的 children：只按出现顺序对位时，
  // 正文里多出一行（例如「还有 N 个文件」）就会整体错位，串到上一条任务上。
  const byTitle = new Map<string, { id?: string }>()
  for (const item of childIds) {
    const title = typeof item?.title === 'string' ? item.title : ''
    if (title !== '' && !byTitle.has(title)) byTitle.set(title, item)
  }
  const childQueue = [...childIds]
  const childUsed = new Set<string>()

  const children = lines.slice(2).map((line) => {
    const body = line.replace(/^›\s*/u, '')
    const section = /^改动 (\d+) 个文件$/u.exec(body)
    if (section !== null) return { kind: 'section' as const, title: `改动 ${section[1]} 个文件`, status: '' }
    const file = /^(.*\S)\s\+(\d+)\s−(\d+)$/u.exec(body)
    if (file !== null) {
      return { kind: 'file' as const, title: file[1] ?? '', status: '', added: file[2] ?? '0', deleted: file[3] ?? '0' }
    }
    const items = body.split(/\s·\s/u)
    return { kind: 'task' as const, title: items[0] ?? '', status: items.length > 1 ? items[items.length - 1] : '' }
  })

  return (
    <div className={css.card} data-phase={phase}>
      <div className={css.head}>
        <span className={css.icon} aria-hidden="true"><KindIcon /></span>
        {openTask === undefined || taskId === ''
          ? <span className={css.title}>{title}</span>
          : (
            <button
              type="button"
              className={`${css.title} ${css.titleAction}`}
              onClick={() => openTask(taskId)}
              title={title}
            >
              {title}
            </button>
          )}
        {running ? <span className={css.running}>进行中</span> : null}
        <State status={status} />
      </div>
      {note === '' ? null : <div className={css.note}>{note}</div>}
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
            {children.map((child, index) => {
              if (child.kind === 'section') {
                return <div className={css.sectionLabel} key={`section-${index}`}>{child.title}</div>
              }
              if (child.kind === 'file') {
                const fileIndex = children.slice(0, index).filter((item) => item.kind === 'file').length
                return (
                  <CardFileRow
                    key={`file-${index}`}
                    path={child.title}
                    added={child.added ?? '0'}
                    deleted={child.deleted ?? '0'}
                    taskId={taskId}
                    title={taskTitle}
                    index={fileIndex}
                    onOpen={openDiff}
                    call={call}
                    ui={ui}
                    t={t}
                    sessionId={sessionId}
                  />
                )
              }
              const matched = byTitle.get(child.title)
              if (matched?.id !== undefined) childUsed.add(matched.id)
              let linked = matched
              while (linked === undefined) {
                const next = childQueue.shift()
                if (next === undefined) break
                if (next.id !== undefined && childUsed.has(next.id)) continue
                linked = next
              }
              if (linked?.id !== undefined) childUsed.add(linked.id)
              return (
                <CardChildRow
                  key={`${child.title}-${index}`}
                  title={child.title}
                  status={child.status ?? ''}
                  taskKey={linked?.id ?? ''}
                  call={call}
                  ui={ui}
                  t={t}
                  onOpen={openTask}
                  sessionId={sessionId}
                />
              )
            })}
          </div>
        )
        : null}
    </div>
  )
}
