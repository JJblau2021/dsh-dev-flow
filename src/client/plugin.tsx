import { absoluteFileAddress, DIFF_KIND, DIFF_PATTERN, DIFF_TYPE_ID, diffAddress, diffTitle, sessionFileAddress } from './diff'
import { DiffTab } from './diff-tab'
import { en, NAMESPACE, zh } from './locale'
import { ensureSheet } from './sheet'
import { SettingsForm, Title, WorkflowSwitch } from './pages'
import { Panel } from './panel/Panel'
import { requestFocus } from './focus-store'
import {
  CARD_A2UI_COMPONENT,
  devFlowTaskCardA2UIDefinition,
  setCardA2UIReady,
} from './a2ui-card'
import type { Call, ClientContext, Translate } from './types'
import { loadUi, type UiKit } from './ui'

const TYPE_ID = '@jjblau2021/dsh-dev-flow'
const CHANNEL = '/dev-flow'
const PACKAGE_NAME = '@jjblau2021/dsh-dev-flow'

function workspaceOf(ctx: ClientContext, sessionId: string) {
  if (sessionId === '') return ''
  const sessions = ctx.sessions ?? ctx.get?.('sessions')
  try {
    const cwd = sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd
    return typeof cwd === 'string' ? cwd : ''
  } catch {
    return ''
  }
}

function definition(t: Translate) {
  return {
    id: TYPE_ID,
    kind: 'dev-flow',
    priority: 'extension',
    // 切走再切回来不要卸载面板：保住滚动位置、选中项与已加载的快照
    keepMounted: true,
    title: () => t('tab.title'),
    guide: [{
      id: 'open',
      order: 46,
      title: () => t('tab.title'),
      description: () => t('tab.description'),
    }],
  }
}

function diffDefinition(t: Translate) {
  return {
    id: DIFF_TYPE_ID,
    kind: DIFF_KIND,
    priority: 'extension',
    patterns: [DIFF_PATTERN],
    title: (address: string) => diffTitle(address) || t('tab.diff'),
  }
}

export function apply(ctx: ClientContext) {
  ensureSheet()
  const ui: UiKit = loadUi()
  const disposeLocale = ctx.locale.register(NAMESPACE, { zh, en })
  ctx.effect(() => disposeLocale, 'dev-flow: locale')
  const t = ctx.locale.bind(NAMESPACE)
  ctx.effect(() => ctx.sidebarRightTabs.register(definition(t)), 'dev-flow: type')

  const call: Call = async (endpoint, payload, signal) => {
    const sessionId = typeof payload?.sessionId === 'string' ? payload.sessionId : ''
    const workspace = workspaceOf(ctx, sessionId)
    const envelope = await ctx.connection.rpc.call(CHANNEL, endpoint, {
      ...(payload ?? {}),
      ...(workspace === '' ? {} : { workspace }),
    }, signal)
    if (!envelope?.ok) throw new Error(envelope?.error?.message || 'dev-flow 请求失败')
    return envelope.value as Awaited<ReturnType<Call>>
  }

  const openDiff = (taskId: string, title: string, index: number) => ctx.sidebarRight.openResource(diffAddress({ taskId, title }), { params: { index } })
  // 卡片里点子任务：打开面板并聚焦到这条任务。
  const openTask = (taskId: string) => {
    requestFocus(taskId)
    ctx.sidebarRight.openTab('dev-flow')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['a2ui'], (a2uiCtx) => {
      const a2ui = a2uiCtx.a2ui
      if (a2ui?.apiVersion !== 2) return
      const definition = devFlowTaskCardA2UIDefinition({
        t, call, ui: ui as unknown as Record<string, unknown>, openTask, openDiff,
      })
      a2uiCtx.effect(() => {
        const dispose = a2ui.registerComponent(CARD_A2UI_COMPONENT, definition)
        setCardA2UIReady(true)
        return () => {
          setCardA2UIReady(false)
          dispose()
        }
      }, 'dev-flow: a2ui task card')
    })
  }

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: TYPE_ID,
    locale: NAMESPACE,
    inject: (sessionId: unknown) => ({
      ...(typeof sessionId === 'string' ? { sessionId } : {}),
      call,
      ui,
      openDiff: (taskId: string, title: string, index: number) => ctx.sidebarRight.openResource(diffAddress({ taskId, title }), { params: { index } }),
    }),
  }, Panel)), 'dev-flow: body')

  ctx.effect(() => ctx.sidebarRightTabs.register(diffDefinition(t)), 'dev-flow: diff type')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => {
    // 声明子插槽后，diff body 才会拿到 renderSlot 渲染链；DSH 自带的
    // 「在默认应用打开」就挂在 sidebar.right.tab.files.actions 上。
    // 宿主对 children 有校验，注册失败时退回不带 children 的版本，避免整个插件加载失败。
    const base = {
      name: 'sidebar.right.pane.tab',
      key: DIFF_TYPE_ID,
      locale: NAMESPACE,
    }
    const inject = (sessionId: unknown, handle?: { actions?: { openResource?: (address: string, options?: Record<string, unknown>) => void } }) => ({
      ...(typeof sessionId === 'string' ? { sessionId } : {}),
      call,
      t,
      ui,
      // 应用列表 / 打开动作都走插件自己的内核端点（内核用 sessionController 的桌面能力），
      // 与 kit 记录面板一致：不依赖宿主插槽，也就不会因插槽 owner 校验失败而整块消失。
      openApps: async (path: string) => {
        try {
          const value = await call('open-apps', { ...(typeof sessionId === 'string' ? { sessionId } : {}), path }) as { apps?: { id: string, name: string, icon?: string, default?: boolean }[], problem?: string } | null
          if (!Array.isArray(value?.apps) || value.apps.length === 0) {
            console.info('[dev-flow] open-apps 为空', value?.problem ?? '未返回 apps', path)
          }
          return { apps: Array.isArray(value?.apps) ? value.apps : [], ...(typeof value?.problem === 'string' ? { problem: value.problem } : {}) }
        } catch (error) {
          return { apps: [], problem: error instanceof Error ? error.message : String(error) }
        }
      },
      openPath: async (path: string, action: 'open' | 'reveal', application?: string) => {
        try {
          const value = await call('open-path', { ...(typeof sessionId === 'string' ? { sessionId } : {}), path, action, ...(application === undefined ? {} : { application }) }) as { ok?: boolean } | null
          return value?.ok === true
        } catch {
          return false
        }
      },
      // 「在侧边栏打开整个文件」：优先用本 tab 的动作，拿不到时退回插件的 sidebar 服务。
      // 返回 { ok, reason }：ok 表示已在侧边栏打开，reason 是最后一条拒绝原因。
      openFile: (path: string, relative?: string): { ok: boolean, reason: string } => {
        const attempts: string[] = []
        if (typeof sessionId === 'string' && typeof relative === 'string' && relative !== '') {
          attempts.push(sessionFileAddress(sessionId, relative))
        }
        attempts.push(absoluteFileAddress(path))
        let reason = ''
        for (const address of attempts) {
          try {
            ctx.sidebarRight.openResource(address)
            return { ok: true, reason: '' }
          } catch (error) {
            reason = error instanceof Error ? error.message : String(error)
            console.info('[dev-flow] sidebar 不接受该地址', address, error)
          }
        }
        try {
          if (typeof handle?.actions?.openResource === 'function') {
            handle.actions.openResource(absoluteFileAddress(path))
            return { ok: true, reason: '' }
          }
        } catch (error) {
          reason = error instanceof Error ? error.message : String(error)
          console.info('[dev-flow] 动作句柄也打不开', path, error)
        }
        return { ok: false, reason }
      },
    })
    // 不声明 children：宿主对 children 的 owner 校验失败会让整块 tab 失效。
    return ctx.slots.register({ ...base, inject }, DiffTab)
  }), 'dev-flow: diff body')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title',
    key: TYPE_ID,
    locale: NAMESPACE,
  }, Title)), 'dev-flow: title')

  ctx.effect(() => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'dev-flow-switch',
    order: 10,
    locale: NAMESPACE,
    inject: (sessionId: unknown) => ({ ...(typeof sessionId === 'string' ? { sessionId } : {}), call, ui }),
  }, WorkflowSwitch)), 'dev-flow: switch')

  ctx.effect(() => ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
    name: 'plugins.bundle.config',
    key: PACKAGE_NAME,
    locale: NAMESPACE,
    inject: () => ({ call, ui }),
  }, SettingsForm)), 'dev-flow: settings')
}
