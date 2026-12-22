/**
 * A2UI 会话任务卡的视图内容。
 * 只接收已经解析好的 CardModel，不关心结果来自工具事件还是轮次尾部。
 */
import * as React from 'react'
import { useRef, useState } from 'react'
import { DiffPreview, TaskCard } from './panel/cards'
import panelCss from './panel/ui.module.css'
import css from './tool-card.module.css'
import { toneOf } from './panel/status'
import { Alert, IconAcceptTask, IconDevTask } from './panel/parts'
import type { TaskDiff, TaskDiffFile, TaskRow } from './types'
import { CARD_STATUS_LABEL as STATUS_LABEL } from './card-model'
import type { CardModel, TaskCardModel } from './card-model'

const LAMP: Record<string, string> = {
  run: css.lampRun, pulse: css.lampPulse, ok: css.lampOk, warn: css.lampWarn, err: css.lampErr, idle: css.lampIdle,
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

/**
 * 卡片里的文件行：点击开 diff 页；有 HoverCard 时悬停出该文件的 diff 预览，
 * 数据按需拉 `task-diff`（同一任务只拉一次），与详情面板同一套渲染。
 */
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

export interface CardViewProps {
  model: CardModel
  openDiff?: (taskId: string, title: string, index: number) => void
  openTask?: (taskId: string) => void
  call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
  ui?: Record<string, unknown>
  t?: (key: string) => string
  sessionId?: string
  /** A2UI 围栏已经提供了边框与留白，预览里的卡片不再套一层。 */
  embedded?: boolean
}

export function CardView({
  model, openDiff, openTask, call, ui, t, sessionId = '', embedded = false,
}: CardViewProps) {
  if (model.kind === 'plain') return <div className={css.plain}>{model.text.trim() || '—'}</div>
  const card: TaskCardModel = model
  const KindIcon = card.isAcceptTask ? IconAcceptTask : IconDevTask
  return (
    <div
      className={`${css.card}${embedded ? ` ${css.embedded}` : ''}`}
      data-phase={card.phase}
      data-a2ui-card={embedded ? 'true' : undefined}
    >
      <div className={css.head}>
        <span className={css.icon} aria-hidden="true"><KindIcon /></span>
        {openTask === undefined || card.taskId === ''
          ? <span className={css.title}>{card.title}</span>
          : (
            <button
              type="button"
              className={`${css.title} ${css.titleAction}`}
              onClick={() => openTask(card.taskId)}
              title={card.title}
            >
              {card.title}
            </button>
          )}
        {card.running ? <span className={css.running}>进行中</span> : null}
        <State status={card.status} />
      </div>
      {card.note === '' ? null : <Alert items={[card.note]} />}
      {card.fields.length > 0
        ? (
          <div className={css.kvGrid}>
            {card.fields.map((field, index) => (
              <div className={css.kvRow} key={`${field.label}-${index}`}>
                <span className={css.kvLabel}>{field.label}</span>
                <span className={css.kvValue}>{field.value}</span>
              </div>
            ))}
          </div>
        )
        : null}
      {card.children.length > 0
        ? (
          <div className={css.children}>
            {card.children.map((child, index) => {
              if (child.kind === 'section') {
                return <div className={css.sectionLabel} key={`section-${index}`}>{child.title}</div>
              }
              if (child.kind === 'file') {
                const fileIndex = card.children.slice(0, index).filter((item) => item.kind === 'file').length
                return (
                  <CardFileRow
                    key={`file-${index}`}
                    path={child.title}
                    added={child.added}
                    deleted={child.deleted}
                    taskId={card.taskId}
                    title={card.taskTitle}
                    index={fileIndex}
                    onOpen={openDiff}
                    call={call}
                    ui={ui}
                    t={t}
                    sessionId={sessionId}
                  />
                )
              }
              return (
                <CardChildRow
                  key={`${child.title}-${index}`}
                  title={child.title}
                  status={child.status}
                  taskKey={child.taskKey}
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
