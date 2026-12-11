import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import type { Call, ProjectRow, Snapshot, TaskRow, Translate } from '../types'
import type { UiKit } from '../ui'
import { normalizeSnapshot } from '../snapshot'
import { TaskItem } from './TaskItem'
import { Boundary, Empty, IconAcceptTask, IconAction, IconClose, IconDevTask, IconRefresh, IconRepo, Item, Pairs, SplitGroup, Status, Toaster } from './parts'
import { Tasks } from './Tasks'
import { Slots } from './Slots'
import { Bases } from './Bases'
import { Agents } from './Agents'
import { isOpenTask, openTaskOrder, statusText, toneOf } from './status'
import { branchText, TaskCard } from './cards'
import { onFocus, takeFocus } from '../focus-store'
import css from './ui.module.css'

type PageId = 'overview' | 'tasks' | 'slots' | 'bases' | 'agents'

/**
 * 上一次成功的快照，按 session 存。
 * 面板重新挂载时先用它渲染，避免「先白一下再填」。
 */
const lastSnapshot = new Map<string, { data: Snapshot | null, at: Date }>()

const PAGES: PageId[] = ['overview', 'tasks', 'slots', 'bases', 'agents']

function textOf(value: unknown): string {
  return value instanceof Error ? value.message : String(value)
}

function stamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function Panel({ sessionId, call, t, ui, openDiff }: {
  sessionId?: string
  call: Call
  t: Translate
  ui?: UiKit
  openDiff?: (taskId: string, title: string, index: number) => void
}) {
  const [page, setPage] = useState<PageId>('overview')
  // 从概览点任务跳过来时携带的意图（id + 递增 tick），任务页消费它来选中并展开详情。
  const [focus, setFocus] = useState<{ id: string, tick: number } | null>(null)
  const cached = lastSnapshot.get(sessionId ?? '')
  const [data, setData] = useState<Snapshot | null>(cached?.data ?? null)
  const [error, setError] = useState('')
  const [at, setAt] = useState(() => cached?.at ?? new Date())
  const alive = useRef(true)

  // 重新挂载要把存活标记复位，否则上一次卸载留下的 false 会让所有 setState 被丢弃（表现为永久空白）。
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  // 兜底：用捕获阶段的点击代理来跳转，避免行内 handler 被事件系统吞掉。
  const root = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = root.current
    if (!node) return
    const onCapture = (event: Event) => {
      const target = event.target as HTMLElement | null
      const row = target?.closest?.('[data-task-id]') as HTMLElement | null
      if (!row) return
      const id = row.getAttribute('data-task-id')
      if (!id) return
      setFocus({ id, tick: Date.now() })
      setPage('tasks')
    }
    node.addEventListener('click', onCapture, true)
    return () => node.removeEventListener('click', onCapture, true)
  }, [])

  const load = (failure?: unknown) => call('snapshot', { sessionId })
    .then((value) => {
      if (!alive.current) return
      const snapshot = normalizeSnapshot(value)
      const now = new Date()
      lastSnapshot.set(sessionId ?? '', { data: snapshot, at: now })
      setData(snapshot)
      setAt(now)
      setError(failure ? textOf(failure) : (snapshot?.problem ?? ''))
    })
    .catch((reason: unknown) => { if (alive.current) setError(textOf(reason)) })

  const reload = () => load()

  // 会话卡片里点任务：面板可能刚被打开，先取 pending，再监听后续的聚焦请求。
  useEffect(() => {
    const focusTask = (id: string) => {
      setPage('tasks')
      setFocus({ id, tick: Date.now() })
      // 会话里刚建/刚改完的任务可能还没进本地快照：先拉一次再聚焦。
      void load()
    }
    const pending = takeFocus()
    if (pending !== '') focusTask(pending)
    const off = onFocus(focusTask)
    // 会话里出了任务卡：面板若开着就顺手刷新一次，点进去就能看到最新数据。
    const onRefresh = () => { void load() }
    window.addEventListener('dev-flow:refresh', onRefresh)
    return () => { off(); window.removeEventListener('dev-flow:refresh', onRefresh) }
  }, [])

  useEffect(() => {
    const hit = lastSnapshot.get(sessionId ?? '')
    if (hit !== undefined) {
      setData(hit.data)
      setAt(hit.at)
    }
    void load()
  }, [sessionId])

  return (
    <Boundary>
    <div className={css.pane} ref={root}>
      <Toaster />
      <div className={css.head}>
        {PAGES.map((id) => (
          <button
            key={id}
            type="button"
            className={id === page ? css.tabOn : css.tab}
            aria-current={id === page}
            onClick={() => setPage(id)}
          >
            {t(`page.${id}`)}
          </button>
        ))}
        <span className={css.stamp}>{stamp(at)}</span>
        <IconAction ui={ui} label={t('action.refresh')} icon={<IconRefresh />} onClick={() => { void load() }} />
      </div>
      {error === '' ? null : <p className={css.note} role="status">{error}</p>}
      {data === null
        ? null
        : data.initialized === false
          ? <Empty text={t('empty.init')} />
          : (
            <>
              {/* 五页常驻：切页签只切换可见性，不卸载，避免重建引发的闪烁与高度重排。 */}
              <div className={css.page} hidden={page !== 'overview'}>
                <Overview data={data} t={t} ui={ui} onOpenTask={(task) => { setFocus({ id: task.id, tick: Date.now() }); setPage('tasks') }} />
              </div>
              <div className={css.page} hidden={page !== 'tasks'}>
                <Tasks data={data} t={t} call={call} sessionId={sessionId} focus={focus} reload={reload} ui={ui} openDiff={openDiff} />
              </div>
              <div className={css.page} hidden={page !== 'slots'}>
                <Slots data={data} t={t} />
              </div>
              <div className={css.page} hidden={page !== 'bases'}>
                <Bases data={data} t={t} />
              </div>
              <div className={css.page} hidden={page !== 'agents'}>
                <Agents data={data} t={t} />
              </div>
            </>
          )}
    </div>
    </Boundary>
  )
}

/* ── 概览 ─────────────────────────────────────────────────────────── */

function Overview({ data, t, ui, onOpenTask }: { data: Snapshot, t: Translate, ui: UiKit, onOpenTask: (task: TaskRow) => void }) {
  const all = (data.tasks ?? [])
    .filter((task) => isOpenTask(task.status))
    .sort((a, b) => openTaskOrder(a.status) - openTaskOrder(b.status))
  const projects = data.projects ?? []
  const counts = data.counts
  // 选中某个项目后，指标与活跃任务只看这一个项目；再点一次或按重置取消。
  const [picked, setPicked] = useState('')
  const project = projects.find((item) => item.name === picked)
  const tasks = project === undefined ? all : all.filter((task) => task.repos.includes(project.name))
  const groups = (data.baseGroups ?? []).filter((group) => (group.repos ?? []).some((row) => row.repo === project?.name))
  const scoped = project === undefined
    ? counts
    : {
        projects: 1,
        activeAgents: project.stats?.activeAgents ?? 0,
        agentLimit: counts.agentLimit,
        activeTasks: tasks.length,
        baseGroups: groups.length,
        pending: project.stats?.devTasks?.pending ?? 0,
        dirtyBases: project.dirty ? 1 : 0,
      }

  const metrics: { key: string, label: string, value: React.ReactNode }[] = [
    { key: 'projects', label: t('nav.projects'), value: scoped.projects },
    {
      key: 'agents',
      label: t('metric.agents'),
      value: (
        <>
          {scoped.activeAgents}
          <span className={css.metricLabel} style={{ fontSize: 13, marginLeft: 1 }}>{`/${scoped.agentLimit ?? 0}`}</span>
        </>
      ),
    },
    { key: 'tasks', label: t('metric.devTasks'), value: scoped.activeTasks },
    { key: 'baseGroups', label: t('metric.baseGroups'), value: scoped.baseGroups },
    { key: 'pending', label: t('status.pending-acceptance'), value: scoped.pending },
    { key: 'dirty', label: t('metric.dirtyBases'), value: scoped.dirtyBases },
  ]

  return (
    <div className={css.group} style={{ overflow: 'hidden' }}>
      <div className={css.metrics}>
        {metrics.map((metric) => (
          <div key={metric.key} className={css.metric}>
            <span className={css.metricValue}>{metric.value}</span>
            <span className={css.metricLabel}>{metric.label}</span>
          </div>
        ))}
      </div>
      <SplitGroup
        panes={[
          {
            key: 'open',
            title: t('section.open'),
            count: tasks.length,
            content: tasks.length === 0
              ? <Empty text={t('overview.noTasks')} />
              : tasks.map((task) => (
                <TaskItem key={task.id} task={task} t={t} variant="plain" onSelect={() => onOpenTask(task)} />
              )),
          },
          {
            key: 'projects',
            title: t('nav.projects'),
            count: projects.length,
            actions: project === undefined
              ? undefined
              : <IconAction ui={ui} label={t('overview.clearProject')} icon={<IconClose />} onClick={() => setPicked('')} />,
            content: projects.length === 0
              ? <Empty text={t('overview.noTasks')} />
              : projects.map((row) => (
                <ProjectItem
                  key={row.name}
                  project={row}
                  tasks={all}
                  picked={row.name === picked}
                  onSelect={() => setPicked(row.name === picked ? '' : row.name)}
                  t={t}
                />
              )),
          },
        ]}
      />
    </div>
  )
}

const COUNT_ORDER: { status: string, label: string, tone?: 'err' }[] = [
  { status: 'developing', label: 'status.developing' },
  { status: 'waiting', label: 'status.waiting' },
  { status: 'pending-acceptance', label: 'status.pending-acceptance' },
  { status: 'pending-merge', label: 'status.pending-merge' },
  { status: 'failed', label: 'status.failed', tone: 'err' },
]

function ProjectItem({ project, tasks, t, picked, onSelect }: {
  project: ProjectRow
  tasks: TaskRow[]
  t: Translate
  picked: boolean
  onSelect: () => void
}) {
  const mine = tasks.filter((task) => task.repos.includes(project.name))
  const pairs = COUNT_ORDER.map((entry) => ({
    label: t(entry.label),
    value: mine.filter((task) => task.status === entry.status).length,
    tone: entry.tone,
  }))
  return (
    <Item
      icon={<IconRepo />}
      title={project.name}
      titleAttr={project.path ?? project.name}
      trail={<Pairs items={pairs} />}
      onClick={onSelect}
      selected={picked}
    />
  )
}
