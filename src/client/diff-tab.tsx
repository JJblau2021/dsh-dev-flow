/** 一条任务的 diff 页：文件选择器 + 一次改动的全部文件，对齐 DSH 自带的 changes-review 页。 */
import type React from 'react'

import { notify, Toaster } from './panel/parts'

const { useEffect, useState } = React
import { diffLabelsOf, diffStateOf, navigatedIndex, parseDiffAddress, sessionFileAddress } from './diff'
import { ActionButton, type UiKit } from './ui'
import type { Call, Snapshot, TabInfo, TaskDiff, TaskDiffFile, Translate } from './types'
import { FileDiff } from './vendor/FileDiff'

/** 「在默认应用打开」的可选应用：由插件内核从 sessionController 取。 */
export interface OpenApp {
  id: string
  name: string
  icon?: string
  default?: boolean
}

const APP_CHOICE_KEY = 'dev-flow.open-in-app.choice'

/**
 * 「在默认应用打开」分体按钮：左边用上次选择的应用打开，右边箭头列出全部应用。
 * 与 kit 记录面板一致——应用列表与打开动作都走插件内核（sessionController），
 * 不走宿主插槽，也不按硬编码名单过滤：服务端给什么就列什么，列表为空时按钮置灰但不消失。
 */
export function OpenInApp({ path, t, openApps, openPath }: {
  path: string
  t: Translate
  openApps?: (path: string) => Promise<{ apps: OpenApp[], problem?: string }>
  openPath?: (path: string, action: 'open' | 'reveal', application?: string) => Promise<boolean>
}) {
  const [apps, setApps] = useState<OpenApp[] | null>(null)
  const [problem, setProblem] = useState('')
  const [chosen, setChosen] = useState<string>(() => {
    try { return window.localStorage.getItem(APP_CHOICE_KEY) ?? '' } catch { return '' }
  })
  const [open, setOpen] = useState(false)
  const box = React.useRef<HTMLSpanElement | null>(null)
  const ready = path !== '' && openPath !== undefined

  useEffect(() => {
    let alive = true
    if (path === '' || openApps === undefined) { setApps([]); return () => { alive = false } }
    void (async () => {
      try {
        const result = await openApps(path)
        if (!alive) return
        setApps(result.apps.filter((app) => typeof app.id === 'string' && typeof app.name === 'string'))
        setProblem(result.problem ?? '')
      } catch {
        if (alive) setApps([])
      }
    })()
    return () => { alive = false }
  }, [openApps, path])

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (box.current !== null && event.target instanceof Node && box.current.contains(event.target)) return
      setOpen(false)
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', escape)
    }
  }, [open])

  const list = apps ?? []
  const current = list.find((app) => app.id === chosen) ?? list.find((app) => app.default === true) ?? list[0]

  const remember = (id: string) => {
    setChosen(id)
    try { window.localStorage.setItem(APP_CHOICE_KEY, id) } catch { /* 忽略 */ }
  }
  const launch = (app: OpenApp) => {
    setOpen(false)
    remember(app.id)
    if (openPath !== undefined) void openPath(path, 'open', app.id)
  }
  const reveal = () => {
    setOpen(false)
    if (openPath !== undefined) void openPath(path, 'reveal')
  }

  return (
    <span className="df-openin" ref={box}>
      <button
        type="button"
        className="df-openin-main"
        aria-label={t('review.openInApp')}
        title={current === undefined ? t('review.openInApp') : t('review.openInApp') + ' · ' + current.name}
        disabled={!ready || current === undefined}
        onClick={() => { if (current !== undefined) launch(current) }}
      >
        {current?.icon === undefined ? <IconExternal /> : <img className="df-openin-icon" src={current.icon} alt="" draggable={false} />}
      </button>
      <button
        type="button"
        className="df-openin-more"
        aria-label={t('review.openInApp')}
        aria-expanded={open}
        disabled={!ready}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <span className="df-openin-menu" role="menu">
          {list.map((app) => (
            <button key={app.id} type="button" role="menuitem" className="df-openin-item" onClick={() => launch(app)}>
              {app.icon === undefined ? <span className="df-openin-appicon" aria-hidden="true" /> : <img className="df-openin-appicon" src={app.icon} alt="" draggable={false} />}
              <span className="df-openin-name">{app.name}</span>
              {app.id === current?.id ? <span className="df-openin-check" aria-hidden="true">✓</span> : null}
            </button>
          ))}
          {list.length === 0 ? (
            <span className="df-openin-empty">
              {t('review.openInAppEmpty')}
              {problem === '' ? null : <span className="df-openin-problem">{problem}</span>}
            </span>
          ) : null}
          <span className="df-openin-sep" />
          <button type="button" role="menuitem" className="df-openin-item" onClick={reveal}>{t('review.reveal')}</button>
        </span>
      ) : null}
    </span>
  )
}

function IconExternal() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  )
}

/** 一个 diff 页的阅读状态：当前文件、左右对比、是否换行。 */
interface DiffView {
  index: number
  split: boolean
  wrap: boolean
}

/** 阅读状态按 tab 存，切走再切回来不重置。 */
const views = new Map<string, DiffView>()
/** 每个 tab 已经应用过的导航 revision，挂载/卸载之间保持，避免重挂时把用户选的文件拉回去。 */
const appliedRevisions = new Map<string, number>()
const DEFAULT_VIEW: DiffView = { index: 0, split: true, wrap: false }

/**
 * 渲染一条任务的 diff：页内用选择器切换这条任务的所有文件。
 * @param props - 所在会话、RPC、翻译、可选的宿主组件和 tab 信息钩子。
 * @returns 带文件选择与对比工具栏的比较视图。
 */
export function DiffTab({
  sessionId, call, t, ui, useTabInfo, openFile: openFileAt, openApps, openPath,
}: {
  sessionId?: string
  call: Call
  t: Translate
  ui: UiKit
  useTabInfo?: () => TabInfo
  /** 由宿主侧边栏服务实现：把 `dsh-resource://file/…` 地址作为文件资源打开。 */
  openFile?: (address: string, relative?: string) => { ok: boolean, reason: string }
  /** 系统里能打开这个文件的应用（内核 sessionController 提供）；桌面端才有。 */
  openApps?: (path: string) => Promise<OpenApp[]>
  /** 用指定应用打开，或只让访达显示文件。 */
  openPath?: (path: string, action: 'open' | 'reveal', application?: string) => Promise<boolean>
}) {
  const info = typeof useTabInfo === 'function' ? useTabInfo() : undefined
  const tab = info?.tab
  const address = tab === undefined ? undefined : (tab.navigation?.address ?? tab.contentId)
  const target = parseDiffAddress(address)
  const tabId = tab?.id ?? ''
  const [view, setView] = useState<DiffView>(() => views.get(tabId) ?? DEFAULT_VIEW)
  const [files, setFiles] = useState<TaskDiffFile[] | null>(null)
  const [failed, setFailed] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => { if (tabId !== '') views.set(tabId, view) }, [tabId, view])
  // tab 关闭时清掉它自己的阅读状态。
  useEffect(() => {
    const signal = tab?.signal
    if (signal === undefined || tabId === '') return undefined
    const forget = () => { views.delete(tabId); appliedRevisions.delete(tabId) }
    signal.addEventListener('abort', forget, { once: true })
    return () => signal.removeEventListener('abort', forget)
  }, [tab?.signal, tabId])
  const taskId = target?.taskId
  useEffect(() => {
    if (sessionId === undefined || taskId === undefined) {
      setFiles([])
      return undefined
    }
    const controller = new AbortController()
    setFiles(null)
    setFailed('')
    call('task-diff', { sessionId, taskId }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setFiles((value as TaskDiff | undefined)?.files ?? [])
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setFailed(reason instanceof Error ? reason.message : String(reason))
      })
    return () => controller.abort()
  }, [sessionId, call, taskId, attempt])
  // 每次导航带着这次要看的文件下标；只应用一次，之后用户可以自己切换。
  const revision = tab?.navigation?.revision ?? 0
  const requested = navigatedIndex(tab?.navigation?.params)
  useEffect(() => {
    if (files === null || files.length === 0 || tabId === '') return
    if ((appliedRevisions.get(tabId) ?? -1) === revision) return
    appliedRevisions.set(tabId, revision)
    setView((prev) => ({ ...prev, index: Math.min(requested ?? prev.index, files.length - 1) }))
  }, [files, revision, requested, tabId])
  const labels = diffLabelsOf(t)
  const index = files === null || files.length === 0 ? 0 : Math.min(view.index, files.length - 1)
  const file = files?.[index]
  const retry = () => setAttempt((value) => value + 1)
  // 宿主槽位需要绝对路径；槽位目录取自 snapshot。
  const [slotDir, setSlotDir] = useState('')
  const [workspace, setWorkspace] = useState('')
  useEffect(() => {
    if (sessionId === undefined || taskId === undefined || file === undefined) {
      setSlotDir('')
      return undefined
    }
    let alive = true
    call('snapshot', { sessionId })
      .then((value) => {
        if (!alive) return
        const task = (value as Snapshot | undefined)?.tasks?.find((row) => row.id === taskId)
        const dir = task?.slots?.[file.repo]?.path
        setSlotDir(typeof dir === 'string' ? dir : '')
        const root = (value as Snapshot | undefined)?.workspace
        setWorkspace(typeof root === 'string' ? root : '')
      })
      .catch(() => { if (alive) setSlotDir('') })
    return () => { alive = false }
  }, [sessionId, taskId, file?.repo, call])
  const openFile = () => {
    if (file === undefined || sessionId === undefined || openFileAt === undefined) return
    call('snapshot', { sessionId }).then((value) => {
      const snapshot = value as Snapshot | undefined
      const task = taskId === undefined ? undefined : snapshot?.tasks?.find((row) => row.id === taskId)
      const slot = task?.slots?.[file.repo]?.path
      const base = typeof slot === 'string' && slot !== ''
        ? slot
        // 拿不到槽位目录时退回工作区根，至少能在侧边栏打开同一个文件。
        : typeof snapshot?.workspace === 'string' ? snapshot.workspace : ''
      if (base === '') {
        console.info('[dev-flow] 打不开文件：缺少工作区路径', file.repo, file.path)
        return
      }
      const absolute = `${base.replace(/\/+$/u, '')}/${file.path}`
      // 用绝对作用域：宿主 document 预览按绝对路径解析，session 作用域在 mock 槽位下会解析失败。
      // 宿主的文件 tab 只认会话工作区内的地址；槽位在工作区外时侧边栏不接受，
      // 这时退回「用默认应用打开」，至少让这颗键有反馈。
      const root = typeof snapshot?.workspace === 'string' ? snapshot.workspace.replace(/\/+$/u, '') : ''
      const relative = root !== '' && absolute.startsWith(`${root}/`) ? absolute.slice(root.length + 1) : undefined
      const result = openFileAt(absolute, relative)
      if (result.ok) return
      console.info('[dev-flow] 侧边栏打不开，改用默认应用', absolute, result.reason)
      const fail = (extra: string) => notify(`${t('review.openFileFailed')}\n${result.reason || extra}`)
      if (openPath === undefined) {
        fail('没有可用的默认应用')
        return
      }
      void openPath(absolute, 'open').then((ok) => {
        if (ok) return
        fail('默认应用也没能打开')
      }).catch((error: unknown) => {
        console.info('[dev-flow] 默认应用打开失败', absolute, error)
        fail(error instanceof Error ? error.message : String(error))
      })
    }).catch((error) => console.info('[dev-flow] 打不开文件：读取快照失败', error))
  }
  const pathOf = (entry: TaskDiffFile) => `${entry.repo}/${entry.path}`
  const counts = (entry: TaskDiffFile) => entry.binary
    ? <span className="df-review-label">{t('diff.binary')}</span>
    : (
      <>
        <span className="df-diff-add">{`+${entry.added}`}</span>
        <span className="df-diff-del">{`-${entry.deleted}`}</span>
      </>
    )
  const Menu = ui.Menu
  const PathLabel = ui.PathLabel
  const Chevron = ui.IconChevronDownOutlineRegular
  const selector = Menu === undefined
    ? (
      <select
        className="df-review-file df-review-native-select"
        aria-label={t('review.selectFile')}
        value={String(index)}
        onChange={(event) => setView((prev) => ({ ...prev, index: Number(event.target.value) }))}
      >
        {(files ?? []).map((entry, at) => <option key={`${at}-${entry.repo}:${entry.path}`} value={String(at)}>{pathOf(entry)}</option>)}
      </select>
    )
    : (
      <Menu
        className="df-review-selector"
        open={menuOpen}
        autoFocus
        portal
        align="start"
        dense
        onClose={() => setMenuOpen(false)}
        anchor={(
          <button
            type="button"
            className="df-review-select"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={t('review.selectFile')}
            title={file === undefined ? '' : pathOf(file)}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {PathLabel === undefined
              ? <span className="df-review-file">{file === undefined ? '' : pathOf(file)}</span>
              : <PathLabel path={file === undefined ? '' : pathOf(file)} />}
            {Chevron === undefined ? null : <Chevron size={12} />}
          </button>
        )}
        items={(files ?? []).map((entry, at) => ({
          id: String(at),
          label: (
            <span className="df-menu-item">
              <span className="df-menu-path">{pathOf(entry)}</span>
              <span className="df-menu-counts">{counts(entry)}</span>
            </span>
          ),
        }))}
        selectedId={String(index)}
        onSelect={(id: string) => { setView((prev) => ({ ...prev, index: Number(id) })); setMenuOpen(false) }}
      />
    )
  return (
    <div className="df-review">
      <Toaster />
      <div className="df-review-head">
        {files === null || files.length === 0 ? <span className="df-review-file">{target?.title ?? ''}</span> : selector}
        {file === undefined ? null : <span className="df-review-counts">{counts(file)}</span>}
        {(
          <span className="df-review-tools">
            <Tooltip ui={ui} label={t(view.split ? 'review.unified' : 'review.split')}>
              <button
                type="button"
                className="df-review-tool"
                aria-pressed={view.split}
                aria-label={t('review.splitAria')}
                onClick={() => setView((prev) => ({ ...prev, split: !prev.split }))}
              >
                {ui.IconCompareSplitOutlineRegular === undefined ? <span aria-hidden="true">▥</span> : <ui.IconCompareSplitOutlineRegular className="df-review-compare-icon" />}
              </button>
            </Tooltip>
            <Tooltip ui={ui} label={t(view.wrap ? 'review.nowrap' : 'review.wrap')}>
              <button
                type="button"
                className="df-review-tool"
                aria-pressed={view.wrap}
                aria-label={t('review.wrapAria')}
                onClick={() => setView((prev) => ({ ...prev, wrap: !prev.wrap }))}
              >
                {view.wrap
                  ? (ui.IconNowrapFillRegular === undefined ? <span aria-hidden="true">↵</span> : <ui.IconNowrapFillRegular />)
                  : (ui.IconWrapFillRegular === undefined ? <span aria-hidden="true">↩</span> : <ui.IconWrapFillRegular />)}
              </button>
            </Tooltip>
            <Tooltip ui={ui} label={t('review.openFile')}>
              <button type="button" className="df-review-tool" aria-label={t('review.openFile')} onClick={openFile}>
                {ui.IconInspectOutlineRegular === undefined ? <span aria-hidden="true">⌕</span> : <ui.IconInspectOutlineRegular />}
              </button>
            </Tooltip>
            <OpenInApp
              path={file === undefined || slotDir === '' ? '' : slotDir + '/' + file.path}
              t={t}
              openApps={openApps}
              openPath={openPath}
            />
          </span>
        )}
      </div>
      <div className="df-review-body">
        {failed !== ''
          ? (
            <div className="df-empty">
              <p>{failed}</p>
              <ActionButton ui={ui} onClick={retry}>{t('presented.retry')}</ActionButton>
            </div>
          )
          : files === null
            ? <FileDiff state="loading" split={view.split} wrap={view.wrap} retry={retry} t={labels} />
            : files.length === 0
              ? <div className="df-empty"><p>{t('review.empty')}</p></div>
              : file === undefined
                ? <FileDiff state="missing" split={view.split} wrap={view.wrap} retry={retry} t={labels} />
                : <FileDiff state={diffStateOf(file)} split={view.split} wrap={view.wrap} retry={retry} t={labels} />}
      </div>
    </div>
  )
}

/**
 * 有 Tooltip 时包一层；宿主没提供时直接渲染按钮。
 * @param props - 提示文案、宿主组件与按钮。
 * @returns 带提示的按钮。
 */
function Tooltip({ ui, label, children }: { ui: UiKit, label: string, children: React.ReactNode }) {
  if (ui.Tooltip === undefined) return <>{children}</>
  const Tip = ui.Tooltip
  return <Tip label={label} side="bottom" delayMs={500}>{children}</Tip>
}
