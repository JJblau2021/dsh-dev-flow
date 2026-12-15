import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import type { UiKit } from '../ui'
import type { Call, ScheduleRow, Snapshot, TaskDiff, TaskDiffFile, TaskRow, Translate, TokenUsage } from '../types'
import { TaskItem } from './TaskItem'
import { notify, Alert, Empty, IconAcceptTask, IconAction, IconBadgeCheck, IconCancel, IconCheck, IconCircleCheck, IconCircleX, IconClose, IconDevTask, IconMerge, IconPause, IconPlay, IconSchedule, IconSearch, IconSelectAll, IconStop, IconTrash, Item, SplitGroup, Status, VirtualList } from './parts'
import type { PaneDef } from './parts'
import { branchText, DiffPreview, durationText, modelText, slotText, timeText, usageText, AcceptCard, ScheduleCard, TaskCard } from './cards'
import { openTaskOrder, statusText, toneOf } from './status'
import css from './ui.module.css'

type Pick =
  | { kind: 'schedule', schedule: ScheduleRow }
  | { kind: 'task', task: TaskRow }





export function Tasks({ data, t, call, sessionId, focus, reload, ui, openDiff }: {
  data: Snapshot
  t: Translate
  call: Call
  sessionId?: string
  /** 从概览点进来的任务：切页后自动选中并展开详情。 */
  focus?: { id: string, tick: number } | null
  /** 操作完成后重新拉一次快照。 */
  reload: () => void | Promise<void>
  /** DSH 组件（Tooltip 等）。 */
  ui?: UiKit
  /** 打开某个任务的第 index 个改动文件的 diff 页。 */
  openDiff?: (taskId: string, title: string, index: number) => void
}) {
  const [picked, setPicked] = useState<Pick | null>(null)
  const [diff, setDiff] = useState<TaskDiff | null>(null)
  const [pickTick, setPickTick] = useState(0)
  /** null = 普通浏览；delete / accept = 正在批量选择。 */
  const [mode, setMode] = useState<'delete' | 'accept' | null>(null)
  /** 选择模式作用在哪个分区：开发 / 验收 / 调度。 */
  const [scope, setScope] = useState<'dev' | 'accept' | 'schedule'>('dev')
  const [chosen, setChosen] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const tasks = data.tasks ?? []
  const schedules = data.schedules ?? []
  const newest = (a: TaskRow, b: TaskRow) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
  const dev = tasks
    .filter((task) => task.kind !== 'accept')
    .sort((a, b) => openTaskOrder(a.status) - openTaskOrder(b.status) || newest(a, b))
  const accept = tasks
    .filter((task) => task.kind === 'accept')
    .sort((a, b) => (a.status === 'accepting' ? 0 : 1) - (b.status === 'accepting' ? 0 : 1) || newest(a, b))

  // 选中项只记 id，展示时从最新快照里取：判定通过后详情头部的状态要跟着变，
  // 不能停留在点开那一刻的那份对象上。
  const pickedId = picked?.kind === 'task' ? picked.task.id : picked?.schedule.id ?? null
  const pickedTask = picked?.kind === 'task'
    ? tasks.find((task) => task.id === picked.task.id) ?? picked.task
    : null
  const pickedSchedule = picked?.kind === 'schedule'
    ? schedules.find((item) => item.id === picked.schedule.id) ?? picked.schedule
    : null

  useEffect(() => {
    setDiff(null)
    if (!pickedTask || pickedTask.kind === 'accept') return undefined
    let alive = true
    call('task-diff', { sessionId, taskId: pickedTask.id })
      .then((value) => { if (alive) setDiff((value as TaskDiff | undefined) ?? null) })
      .catch(() => { if (alive) setDiff(null) })
    return () => { alive = false }
  }, [pickedTask?.id, pickedTask?.kind, sessionId, call])

  // 聚焦请求可能先到、数据后到（面板刚打开时快照还没回来）：
  // 所以数据一变就再试一次，直到在快照里找到这条任务。
  useEffect(() => {
    if (!focus) return
    const task = (data.tasks ?? []).find((item) => item.id === focus.id)
    if (task) pickTask(task)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.tick, data])

  /** 一次性把一批开发任务统一标记（详情里的「全部通过 / 全部不通过」）。 */
  const judgeMany = async (batch: TaskRow, targets: TaskRow[], result: 'accepted' | 'rejected' = 'accepted') => {
    if (busy || targets.length === 0) return
    setBusy(true)
    try {
      for (const target of targets) {
        await call('accept-task', { sessionId, id: batch.id, taskId: target.id, result })
      }
      await reload()
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const pickTask = (task: TaskRow) => {
    // 子行可能只带精简字段（依赖行只有 id/title/status/branch），优先用顶层完整对象。
    const full = tasks.find((item) => item.id === task.id) ?? task
    setPicked({ kind: 'task', task: full })
    setPickTick((value) => value + 1)
  }
  const pickSchedule = (schedule: ScheduleRow) => {
    setPicked({ kind: 'schedule', schedule })
    setPickTick((value) => value + 1)
  }

  const run = async (endpoint: string, payload: Record<string, unknown>) => {
    if (busy) return
    setBusy(true)
    try {
      const result = await call(endpoint, { sessionId, ...payload }) as { deleteWarnings?: string[] } | undefined
      const warnings = result?.deleteWarnings ?? []
      if (warnings.length > 0) notify(warnings.join('；'))
      setMode(null)
      setChosen([])
      await reload()
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const startMode = (next: 'delete' | 'accept', at: 'dev' | 'accept' | 'schedule' = 'dev') => {
    setMode(next)
    setScope(at)
    setChosen([])
  }

  /** 这一行能不能被选：开发任务看 deletable/selectable，验收批次看是否还在进行，调度始终可选。 */
  const canPick = (id: string, at: 'dev' | 'accept' | 'schedule' = scope) => {
    if (mode === 'accept') return tasks.find((task) => task.id === id)?.selectable === true
    if (at === 'schedule') return true
    if (at === 'accept') return tasks.find((task) => task.id === id)?.status !== 'accepting'
    return tasks.find((task) => task.id === id)?.deletable === true
  }

  const togglePick = (id: string, at: 'dev' | 'accept' | 'schedule' = scope) => {
    if (!canPick(id, at)) {
      notify(mode === 'accept' ? t('note.notSelectable') : t('note.notDeletable'))
      return
    }
    setChosen((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const confirmBatch = () => {
    if (chosen.length === 0) return
    if (mode === 'accept') {
      void run('accept-start', { id: `b-${Date.now().toString(36)}`, taskIds: chosen })
      return
    }
    if (scope === 'schedule') {
      void run('schedule-delete', { ids: chosen })
      return
    }
    if (scope === 'accept') {
      void run('accept-delete', { ids: chosen })
      return
    }
    void run('task-delete', { ids: chosen })
  }

  // 单条开发任务的判定：只有它所属批次还在「验收中」时才给通过/不通过。
  const judgeBatch = pickedTask !== null && pickedTask.kind !== 'accept' && typeof pickedTask.batchId === 'string'
    ? tasks.find((task) => task.id === pickedTask.batchId && task.status === 'accepting')
    : undefined

  // 分区标题上的搜索：打开后把标题右侧功能区换成输入框，按标题或分支过滤行。
  const [searchAt, setSearchAt] = useState<'dev' | 'accept' | 'schedule' | null>(null)
  const [searchClosing, setSearchClosing] = useState(false)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const matches = (task: ITask) => {
    if (needle === '') return true
    const branches = Object.values(task.slots ?? {}).map((slot) => slot.branch ?? '')
    return [task.title ?? '', ...branches, ...(task.repos ?? [])]
      .some((text) => String(text).toLowerCase().includes(needle))
  }
  const devShown = dev.filter(matches)
  const acceptShown = accept.filter(matches)
  // 退出也走一段动画：先标成「收起中」，动画结束再真正还原标题行。
  const closeSearch = () => {
    setSearchClosing(true)
    window.setTimeout(() => {
      setSearchAt(null)
      setQuery('')
      setSearchClosing(false)
    }, 140)
  }
  // 就地搜索：照 DSH 工作区的做法，整条标题行换成搜索行（放大镜 + 输入框 + 关闭），
  // 不再保留标题、计数和批量按钮；Esc 或关闭键回到普通标题行。
  const searchRow = () => (searchAt !== null
    ? (
      <div className={`${css.searchRow} ${searchClosing ? css.searchRowClosing : ''}`}>
        <span className={css.searchIcon}>{IconSearch({ size: 16 })}</span>
        <input
          autoFocus
          className={css.searchField}
          value={query}
          placeholder={t('search.placeholder')}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') closeSearch() }}
        />
        <button type="button" className={css.searchClose} aria-label={t('action.clear')} onClick={closeSearch}>
          {IconClose({ size: 16 })}
        </button>
      </div>
    )
    : undefined)
  const barActions = (at: 'dev' | 'accept' | 'schedule', pickable: string[]) => {
    const deleting = mode === 'delete' && scope === at
    const accepting = mode === 'accept' && scope === at
    const barCount = deleting || accepting ? chosen.length : 0
    const active = deleting || accepting
    const hint = active ? `${t('note.selected')} ${barCount}` : ''
    return (
      <>
        {hint === '' ? null : <span className={css.tailText}>{hint}</span>}
        {active
          ? (
            <>
              <IconAction ui={ui} label={t('action.cancel')} icon={<IconCancel />} onClick={() => { setMode(null); setChosen([]) }} />
              <IconAction ui={ui} label={t('action.selectAll')} icon={<IconSelectAll />} onClick={() => setChosen(pickable)} />
              <IconAction
                ui={ui}
                label={busy
                  ? (deleting ? t('action.deleting') : t('action.working'))
                  : `${deleting ? t('action.batchDelete') : t('action.accept')} ${barCount}`}
                icon={deleting ? <IconTrash /> : <IconBadgeCheck />}
                disabled={busy || barCount === 0}
                tone={deleting ? 'danger' : 'primary'}
                onClick={confirmBatch}
              />
            </>
          )
          : (
            <>
              {at === 'dev'
                ? <IconAction ui={ui} label={t('action.accept')} icon={<IconBadgeCheck />} onClick={() => startMode('accept', 'dev')} />
                : null}
              {/* 进入批量删除模式只是「选择」，不直接删；红色留给真正执行删除的那颗 */}
              <IconAction ui={ui} label={t('action.batchDelete')} icon={<IconTrash />} onClick={() => startMode('delete', at)} />
            </>
          )}
      </>
    )
  }

  // 普通态：标题右侧功能区先是搜索键、再是批量操作；搜索态整行换成搜索行。
  const chrome = (at: 'dev' | 'accept' | 'schedule', actions: React.ReactNode) => (searchAt === at
    ? { header: searchRow() }
    : {
        actions: (
          <>
            <IconAction ui={ui} label={t('action.search')} icon={<IconSearch />} onClick={() => { setQuery(''); setSearchClosing(false); setSearchAt(at) }} />
            {actions}
          </>
        ),
      })

  const panes: PaneDef[] = [
    {
      key: 'schedule',
      title: t('section.scheduleTasks'),
      count: schedules.length,
      ...chrome('schedule',
        <>
          <span className={css.headStatus}>
            <Status
              tone="ok"
              label={`${t('fact.concurrency')} ${data.counts.activeAgents}`}
            />
          </span>
          {barActions('schedule', schedules.map((schedule) => schedule.id))}
        </>
      ),
      content: (
        <>
          <SchedulePane
            schedules={schedules}
            t={t}
            ui={ui}
            busy={busy}
            pickedId={pickedId}
            mode={scope === 'schedule' ? mode : null}
            chosen={chosen}
            onPick={pickSchedule}
            onToggle={(id) => togglePick(id, 'schedule')}
            onDelete={(id) => { void run('schedule-delete', { ids: [id] }) }}
          />
        </>
      ),
    },
    {
      key: 'dev',
      title: t('section.devTasks'),
      count: dev.length,
      ...chrome('dev', barActions('dev', dev.filter((task) => task.deletable === true).map((task) => task.id))),
      content: (
        <>
          {dev.length === 0
            ? <Empty text={t('section.emptyDev')} />
            : devShown.length === 0
              ? <Empty text={t('search.empty')} />
              : (
                <VirtualList
                  items={devShown}
                  rowHeight={38}
                  getKey={(task) => task.id}
                  render={(task) => (
                    <TaskItem
                      task={task}
                      t={t}
                      variant="dev"
                      mode={scope === 'dev' ? mode : null}
                      pickable={canPick(task.id, 'dev')}
                      picked={mode === 'delete' && scope === 'dev' ? chosen.includes(task.id) : undefined}
                      selected={pickedTask?.id === task.id}
                      onSelect={() => (mode === null ? pickTask(task) : togglePick(task.id, 'dev'))}
                      ui={ui}
                      busy={busy}
                      onAction={mode === null
                        ? (action) => {
                          if (action === 'delete') void run('task-delete', { ids: [task.id] })
                          else void run('accept-start', { id: `b-${Date.now().toString(36)}`, taskIds: [task.id] })
                        }
                        : undefined}
                    />
                  )}
                />
              )}
        </>
      ),
    },
    {
      key: 'accept',
      title: t('section.acceptTasks'),
      count: accept.length,
      ...chrome('accept', barActions('accept', accept.filter((batch) => batch.status !== 'accepting').map((batch) => batch.id))),
      content: (
        <>
          {accept.length === 0
            ? <Empty text={t('section.emptyAccept')} />
            : acceptShown.length === 0
              ? <Empty text={t('search.empty')} />
              : (
                <VirtualList
                  items={acceptShown}
                  rowHeight={38}
                  getKey={(batch) => batch.id}
                  render={(batch) => (
                    <TaskItem
                      task={batch}
                      t={t}
                      variant="accept"
                      ui={ui}
                      busy={busy}
                      contained={containedTasks(tasks, batch)}
                      selected={pickedTask?.id === batch.id}
                      onSelect={() => (mode === null ? pickTask(batch) : togglePick(batch.id, 'accept'))}
                      mode={scope === 'accept' ? mode : null}
                      pickable={canPick(batch.id, 'accept')}
                      picked={mode === 'delete' && scope === 'accept' ? chosen.includes(batch.id) : undefined}
                      actions={mode === null
                        ? (
                          <IconAction
                            ui={ui}
                            label={t('action.deleteBatch')}
                            icon={<IconTrash />}
                            tone="danger"
                            disabled={busy || batch.status === 'accepting'}
                            onClick={(event) => {
                              event.stopPropagation()
                              void run('accept-delete', { ids: [batch.id] })
                            }}
                          />
                        )
                        : undefined}
                    />
                  )}
                />
              )}
        </>
      ),
    },
    {
      key: 'detail',
      title: t('action.detail'),
      content: pickedTask
        ? (
          <DetailPane
            task={pickedTask}
            diff={diff}
            t={t}
            ui={ui}
            busy={busy}
            onPick={pickTask}
            contained={pickedTask.kind === 'accept' ? containedTasks(tasks, pickedTask) : undefined}
            onAction={(action) => {
              const endpoint = { pause: 'task-pause', resume: 'task-resume', stop: 'task-stop', merge: 'task-merge', delete: 'task-delete' }[action]
              if (action === 'delete') void run('task-delete', { ids: [pickedTask.id] })
              else void run(endpoint, { taskId: pickedTask.id })
            }}
            onJudgeTask={judgeBatch === undefined
              ? undefined
              : (target, result) => { void run('accept-task', { id: judgeBatch.id, taskId: target.id, result }) }}
            onJudgeAll={pickedTask.kind === 'accept' && pickedTask.status === 'accepting'
              ? (targets, result) => { void judgeMany(pickedTask, targets, result) }
              : undefined}
            onDeleteBatch={pickedTask.kind === 'accept'
              ? () => { void run('accept-delete', { ids: [pickedTask.id] }) }
              : undefined}
            onOpenDiff={(index) => openDiff?.(pickedTask.id, pickedTask.title, index)}
          />
        )
        : pickedSchedule
          ? <ScheduleDetail schedule={pickedSchedule} t={t} tasks={tasks} ui={ui} busy={busy} onPick={pickTask} />
          : <Empty text={t('section.emptyDetail')} />,
    },
  ]

  return <SplitGroup panes={panes} expandKey="detail" expandSignal={pickTick} />
}

/* ── 调度 ─────────────────────────────────────────────────────────── */

function SchedulePane({
  schedules, t, ui, busy, pickedId, mode, chosen, onPick, onToggle, onDelete,
}: {
  schedules: ScheduleRow[]
  t: Translate
  ui?: UiKit
  busy?: boolean
  pickedId: string | null
  mode?: 'delete' | 'accept' | null
  chosen: string[]
  onPick: (schedule: ScheduleRow) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}) {
  if (schedules.length === 0) return <Empty text={t('section.emptySchedule')} />
  const picking = mode === 'delete'
  return (
    <>
      {[...schedules]
        .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
        .map((schedule) => {
        const target = schedule.slots?.[0]
        const icon = picking
          ? (
            <span className={`${css.check} ${chosen.includes(schedule.id) ? css.checkOn : ''}`}>
              {chosen.includes(schedule.id) ? <IconCheck size={12} /> : null}
            </span>
          )
          : <IconSchedule />
        return (
          <Item
            key={schedule.id}
            icon={icon}
            title={schedule.title}
            titleAttr={schedule.title}
            suffix={[
              schedule.baseGroup,
              target ? [target.repo, target.number].filter(Boolean).join('/') : undefined,
            ].filter(Boolean).join('　') || undefined}
            trail={(
              <span className={css.trailSwap}>
                <span className={css.trailStatus}>
                  <Status tone={toneOf(schedule.status)} label={statusText(t, schedule.status)} />
                </span>
                {picking
                  ? null
                  : (
                    <span className={css.trailActions}>
                      <IconAction
                        ui={ui}
                        label={t('action.deleteBatch')}
                        icon={<IconTrash />}
                        tone="danger"
                        disabled={busy}
                        onClick={(event) => { event.stopPropagation(); onDelete(schedule.id) }}
                      />
                    </span>
                  )}
              </span>
            )}
            selected={pickedId === schedule.id}
            onClick={() => (picking ? onToggle(schedule.id) : onPick(schedule))}
            card={<ScheduleCard schedule={schedule} t={t} />}
          />
        )
      })}
    </>
  )
}

/* ── 开发任务 ─────────────────────────────────────────────────────── */

/* ── 验收批次 ─────────────────────────────────────────────────────── */

function AcceptRow({
  batch, tasks, t, selected, onSelect,
}: {
  batch: TaskRow
  tasks: TaskRow[]
  t: Translate
  selected: boolean
  onSelect: () => void
}) {
  const contained = containedTasks(tasks, batch)
  const passed = contained.filter((task) => task.status === 'accepted' || task.acceptance === 'accepted').length
  const total = contained.length || (batch.taskIds ?? []).length
  return (
    <Item
      icon={<IconAcceptTask />}
      title={batch.title}
      titleAttr={batch.title}
      trail={(
        <span className={css.progress}>
          <span className={css.bar} data-done={total > 0 && passed >= total ? 'true' : undefined}>
            <span className={css.barFill} style={{ width: `${total > 0 ? Math.round((passed / total) * 100) : 0}%` }} />
          </span>
          <span className={css.progressText}>{`${passed}/${total}`}</span>
        </span>
      )}
      selected={selected}
      onClick={onSelect}
      card={<AcceptCard batch={batch} contained={contained} t={t} />}
    />
  )
}

/* ── 详情 ─────────────────────────────────────────────────────────── */

function containedTasks(tasks: TaskRow[], batch: TaskRow): TaskRow[] {
  const ids = batch.taskIds ?? []
  const fromIds = ids
    .map((id) => tasks.find((task) => task.kind !== 'accept' && task.id === id))
    .filter((task): task is TaskRow => task !== undefined)
  const rows = fromIds.length > 0
    ? fromIds
    : tasks.filter((task) => task.kind !== 'accept' && task.batchId === batch.id)
  return rows.sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
}

function kv(label: string, value: React.ReactNode) {
  return (
    <div className={css.kvRow}>
      <span className={css.kvLabel}>{label}</span>
      <span className={css.kvValue}>{value}</span>
    </div>
  )
}

/**
 * 改动文件清单：悬浮看这条文件的 diff 气泡，点击跳到该任务的 diff 页。
 */
function FileList({
  files, t, ui, onOpen,
}: {
  files: TaskDiffFile[]
  t: Translate
  ui?: UiKit
  onOpen?: (index: number) => void
}) {
  return (
    <div className={css.fileList}>
      {files.map((file, index) => (
        <FileRow
          key={`${file.repo}:${file.path}`}
          file={file}
          t={t}
          ui={ui}
          onOpen={onOpen === undefined ? undefined : () => onOpen(index)}
        />
      ))}
    </div>
  )
}

function FileRow({
  file, t, ui, onOpen,
}: {
  file: TaskDiffFile
  t: Translate
  ui?: UiKit
  onOpen?: () => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const row = (
    <button
      ref={ref}
      type="button"
      className={`${css.fileRow} ${onOpen === undefined ? '' : css.fileRowAction}`}
      onClick={() => onOpen?.()}
    >
      <span className={css.filePath}>{file.binary ? `${file.path}（binary）` : file.path}</span>
      <span className={css.fileStats}>
        <span className={css.fileAdd}>{`+${file.added}`}</span>
        <span className={css.fileDel}>{`-${file.deleted}`}</span>
      </span>
    </button>
  )
  // 宿主做法：气泡的定位/翻转/延迟交给 HoverCard（variant=preview），内容用 FileDiff 自己画。
  if (ui?.HoverCard !== undefined) {
    const Card = ui.HoverCard
    return (
      <Card
        variant="preview"
        widthAnchorRef={ref}
        openDelayMs={500}
        anchor={row}
        content={<DiffPreview file={file} t={t} />}
      />
    )
  }
  return row
}

function DetailPane({ task, diff, t, ui, contained, onPick, onAction, onJudgeTask, onJudgeAll, onDeleteBatch, busy, onOpenDiff }: {
  task: TaskRow
  diff: TaskDiff | null
  t: Translate
  ui?: UiKit
  contained?: TaskRow[]
  onPick?: (task: TaskRow) => void
  onAction?: (action: 'pause' | 'resume' | 'stop' | 'merge' | 'delete') => void
  /** 标记单条开发任务通过 / 不通过（只在该任务所属批次仍在验收中时给）。 */
  onJudgeTask?: (task: TaskRow, result: 'accepted' | 'rejected') => void
  /** 批次详情里的「全部通过 / 全部不通过」：把开发任务一次标记。 */
  onJudgeAll?: (targets: TaskRow[], result: 'accepted' | 'rejected') => void
  /** 批次详情里的「删除」：删掉整条验收批次。 */
  onDeleteBatch?: () => void
  busy?: boolean
}) {
  const files = diff?.files ?? []
  const entries = Object.entries(task.bases ?? {})
  const base = entries.length > 0
    ? entries.map(([repo, branch]) => `${repo} ${branch}`).join('　')
    : (task.base ?? '—')
  const isBatch = task.kind === 'accept'
  const deps = task.dependsOn ?? []
  const passedCount = (contained ?? []).filter((row) => row.status === 'accepted' || row.acceptance === 'accepted').length
  const judging = isBatch && task.status === 'accepting' && contained !== undefined && contained.length > 0
  return (
    <div className={css.detail}>
      <div className={css.detailHead}>
        <span className={css.detailHeadIcon}>{isBatch ? <IconAcceptTask /> : <IconDevTask />}</span>
        <span className={css.detailHeadTitle} title={task.title}>{task.title}</span>
        <Status tone={toneOf(task.status)} label={statusText(t, task.status)} />
        {onAction === undefined && onJudgeTask === undefined && onJudgeAll === undefined ? null : (
          <span className={css.detailActions}>
            {onDeleteBatch === undefined
              ? null
              : (
                <IconAction
                  ui={ui}
                  label={t('action.deleteBatch')}
                  icon={<IconTrash />}
                  tone="danger"
                  disabled={busy}
                  onClick={onDeleteBatch}
                />
              )}
            {judging && onJudgeAll !== undefined
              ? (
                <>
                  <IconAction
                    ui={ui}
                    label={t('action.failAll')}
                    icon={<IconCircleX />}
                    disabled={busy}
                    onClick={() => onJudgeAll(contained ?? [], 'rejected')}
                  />
                  <IconAction
                    ui={ui}
                    label={t('action.passAll')}
                    icon={<IconCircleCheck />}
                    disabled={busy}
                    onClick={() => onJudgeAll(contained ?? [], 'accepted')}
                  />
                </>
              )
              : null}
            {isBatch || onJudgeTask === undefined
              ? null
              : (
                <>
                  <IconAction
                    ui={ui}
                    label={t('action.fail')}
                    icon={<IconCircleX />}
                    disabled={busy}
                    onClick={() => onJudgeTask(task, 'rejected')}
                  />
                  <IconAction
                    ui={ui}
                    label={t('action.pass')}
                    icon={<IconCircleCheck />}
                    disabled={busy}
                    onClick={() => onJudgeTask(task, 'accepted')}
                  />
                </>
              )}
            {actionsFor(task, isBatch, t, ui, onAction, busy)}
          </span>
        )}
      </div>
      {task.warnings && task.warnings.length > 0 ? <Alert items={task.warnings} /> : null}
      <div className={css.kvGrid}>
        {kv(t('fact.slot'), slotText(task) || '—')}
        {kv(t('fact.branch'), Object.values(task.slots ?? {})[0]?.branch || '—')}
        {kv(t('fact.base'), base)}
        {kv(t('fact.usage'), usageText(task.usage) || '—')}
        {!isBatch ? kv(t('fact.model'), modelText(task, t) || '—') : null}
        {!isBatch ? kv(t('fact.duration'), durationText(task.durationMs, t) || '—') : null}
        {kv(t('fact.createdAt'), timeText(task.createdAt, t) || '—')}
        {task.pausedAt ? kv(t('fact.paused'), task.pausedAt) : null}
        {task.stoppedAt ? kv(t('fact.stopped'), task.stoppedAt) : null}
        {isBatch && contained && contained.length > 0 ? kv(t('section.devTasks'), String(contained.length)) : null}
        {!isBatch && deps.length > 0 ? kv(t('fact.depends'), String(deps.length)) : null}
        {files.length > 0 ? kv(t('fact.changeFiles'), String(files.length)) : null}
      </div>
      {isBatch && contained && contained.length > 0
        ? (
          <div className={css.detailProgress}>
            <span className={css.detailBar} data-done={passedCount >= contained.length ? 'true' : undefined}>
              <span
                className={css.barFill}
                style={{ width: `${contained.length > 0 ? Math.round((passedCount / contained.length) * 100) : 0}%` }}
              />
            </span>
            <span className={css.progressText}>{`${passedCount}/${contained.length}`}</span>
          </div>
        )
        : null}
      {isBatch && contained && contained.length > 0
        ? (
          <div className={css.detailList}>
            {contained.map((child) => (
              <TaskItem
                key={child.id}
                task={child}
                t={t}
                ui={ui}
                busy={busy}
                variant="dev"
                selected={false}
                onSelect={() => onPick?.(child)}
                onAction={undefined}
                actions={judging
                  ? (
                    <>
                      <IconAction
                        ui={ui}
                        label={t('action.fail')}
                        icon={<IconCircleX />}
                        disabled={busy}
                        onClick={(event) => { event.stopPropagation(); onJudgeTask?.(child, 'rejected') }}
                      />
                      <IconAction
                        ui={ui}
                        label={t('action.pass')}
                        icon={<IconCircleCheck />}
                        disabled={busy}
                        onClick={(event) => { event.stopPropagation(); onJudgeTask?.(child, 'accepted') }}
                      />
                    </>
                  )
                  : undefined}
              />
            ))}
          </div>
        )
        : null}
      {!isBatch && deps.length > 0
        ? (
          <div className={css.detailList}>
            {deps.map((dep) => (
              <Item
                key={dep.id}
                icon={<IconDevTask />}
                title={dep.title}
                titleAttr={dep.title}
                suffix={dep.merged ? t('fact.merged') : t('fact.notMerged')}
                trail={<Status tone={toneOf(dep.status)} label={statusText(t, dep.status)} />}
                onClick={onPick ? () => onPick(dep as unknown as TaskRow) : undefined}
              />
            ))}
          </div>
        )
        : null}
      {files.length > 0 ? <FileList files={files} t={t} ui={ui} onOpen={onOpenDiff} /> : null}
    </div>
  )
}


function actionsFor(
  task: TaskRow,
  isBatch: boolean,
  t: Translate,
  ui: UiKit | undefined,
  onAction?: (action: 'pause' | 'resume' | 'stop' | 'merge' | 'delete') => void,
  busy?: boolean,
) {
  if (onAction === undefined || isBatch) return null
  const buttons: {
    key: 'pause' | 'resume' | 'stop' | 'merge' | 'delete'
    label: string
    icon: React.ReactNode
    tone?: 'danger'
  }[] = []
  if (task.pausedAt) buttons.push({ key: 'resume', label: t('action.resume'), icon: <IconPlay /> })
  else if (task.status === 'developing') buttons.push({ key: 'pause', label: t('action.pause'), icon: <IconPause /> })
  if (task.status === 'developing' || task.pausedAt) buttons.push({ key: 'stop', label: t('action.stop'), icon: <IconStop /> })
  if (task.status === 'pending-merge') buttons.push({ key: 'merge', label: t('action.merge'), icon: <IconMerge /> })
  if (task.deletable) buttons.push({ key: 'delete', label: t('action.delete'), icon: <IconTrash />, tone: 'danger' })
  if (buttons.length === 0) return null
  return buttons.map((button) => (
    <IconAction
      key={button.key}
      ui={ui}
      label={button.label}
      icon={button.icon}
      tone={button.tone}
      disabled={busy === true}
      onClick={() => onAction(button.key)}
    />
  ))
}

function ScheduleDetail({ schedule, t, tasks, ui, busy, onPick }: {
  schedule: ScheduleRow
  t: Translate
  tasks: TaskRow[]
  ui?: UiKit
  busy: boolean
  onPick?: (task: TaskRow) => void
}) {
  // 调度里记的是任务 id；拿不到就退回 schedule.tasks 的轻量记录。
  const owned = (schedule.taskIds ?? [])
    .map((id) => tasks.find((task) => task.id === id && task.kind !== 'accept'))
    .filter((task): task is TaskRow => task !== undefined && task !== null)
  const target = schedule.slots?.[0]
  const slots = (schedule.slots ?? [])
    .map((slot) => [slot.repo, slot.number].filter(Boolean).join('/'))
    .filter((value) => value !== '')
  return (
    <div className={css.detail}>
      <div className={css.detailHead}>
        <span className={css.detailHeadIcon}><IconSchedule /></span>
        <span className={css.detailHeadTitle} title={schedule.title}>{schedule.title}</span>
        <Status tone={toneOf(schedule.status)} label={statusText(t, schedule.status)} />
      </div>
      <div className={css.kvGrid}>
        {kv(t('fact.base'), schedule.base ?? schedule.baseGroup ?? '—')}
        {kv(t('fact.slot'), slots.join('　') || (target ? [target.repo, target.number].filter(Boolean).join('/') : '—'))}
        {kv(t('fact.taskCount'), `${schedule.taskIds.length}`)}
        {kv(t('fact.usage'), usageText(schedule.usage) || '—')}
        {kv(t('fact.createdAt'), timeText(schedule.createdAt, t) || '—')}
      </div>
      {owned.length > 0
        ? (
          <div className={css.detailList}>
            {owned.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                t={t}
                ui={ui}
                busy={busy}
                variant="dev"
                selected={false}
                onSelect={() => onPick?.(task)}
              />
            ))}
          </div>
        )
        : null}
    </div>
  )
}
