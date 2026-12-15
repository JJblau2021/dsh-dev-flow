/**
 * 会话里的 `dev_flow` 工具：把面板里那几件操作搬进对话，让模型不必拼 shell 命令，
 * 同时让每次调用在会话里留下一张任务卡（客户端按工具名注册 `tool.call.toolview`）。
 *
 * 返回值刻意只有「种类 + 摘要文本」：摘要给模型读，卡片需要的结构化数据走
 * `presentationMeta`（会随会话日志持久化，重放也能画出来）。
 */
import {
  abandonDevTask,
  completeDevTask,
  createDevTask,
  failDevTask,
  finishAcceptance,
  finishTaskAcceptance,
  pauseDevTask,
  planDispatch,
  resumeDevTask,
  sessionEnabled,
  startAcceptance,
  stopDevTask,
} from './flow.mjs'
import { loadPluginSettings } from './plugin-settings.mjs'
import { diffTask } from './diff.mjs';
import { FlowError } from './settings.mjs'
import { loadState, withStateLock } from './state.mjs'
import { snapshot } from './view.mjs'

export const DEV_FLOW_TOOL = 'dev_flow'

const ACTIONS = [
  'status',
  'present',
  'create_task',
  'accept_start',
  'accept_pass',
  'accept_fail',
  'judge',
  'task_update',
]

/** 从最新快照里取一行（开发任务或验收批次都在 tasks 里，调度在 schedules 里）。 */
function rowOf(data, id) {
  const task = (data.tasks ?? []).find((item) => item.id === id)
  if (task !== undefined) return task
  // 模型经常把分支名（df-task/xxx）当 id 传进来，按槽位分支再找一次。
  const byBranch = (data.tasks ?? []).find((item) => Object.values(item.slots ?? {}).some((slot) => slot?.branch === id))
  if (byBranch !== undefined) return byBranch
  const schedule = (data.schedules ?? []).find((item) => item.id === id)
  if (schedule !== undefined) return schedule
  const batch = (data.batches ?? []).find((item) => item.id === id)
  return batch
}

/** 推理等级的中文标签，和面板文案一致。 */
function effortLabel(value) {
  if (typeof value !== 'string' || value === '') return ''
  const labels = { low: '低', medium: '中', high: '高' }
  return labels[value] ?? value
}

/** 模型 + 推理等级，和任务气泡一致。 */
function modelLabel(row) {
  const agent = row.agentModel
  if (agent === null || agent === undefined) return ''
  const model = typeof agent.model === 'string' ? agent.model : ''
  return [model, effortLabel(agent.reasoningEffort)].filter((part) => part !== '').join(' · ')
}

/** 耗时文案，和任务气泡一致。 */
function durationLabel(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return ''
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}分钟`
  const hours = Math.floor(minutes / 60)
  return `${hours}小时 ${minutes % 60}分钟`
}

/** 卡片用的详情行：与任务详情面板同一组字段、同一个顺序。 */
function detailLine(row) {
  if (row === undefined) return ''
  const slots = Object.entries(row.slots ?? {})
  const slot = slots.map(([, item]) => `${item.branch === undefined ? '' : ''}${item.number ?? ''}`).filter(Boolean).join('/')
  const slotPath = slots.map(([name, item]) => `${name}/${item.number}`).filter(Boolean).join(' ')
  const branch = slots.map(([, item]) => item.branch).filter(Boolean)[0] ?? row.branch ?? ''
  const base = row.base ?? row.baseGroup ?? ''
  const dev = row.kind === 'dev'
  const model = dev ? modelLabel(row) : ''
  const duration = dev ? durationLabel(row.durationMs) : ''
  const usage = row.usage?.totalTokens !== undefined
    ? formatTokens(row.usage.totalTokens)
    : row.usage?.inputTokens !== undefined
      ? `${formatTokens(row.usage.inputTokens)} 入 / ${formatTokens(row.usage.outputTokens ?? 0)} 出`
      : ''
  const created = relativeAge(row.createdAt)
  const deps = Array.isArray(row.dependsOn) ? row.dependsOn.length : 0
  const tasks = Array.isArray(row.tasks) ? row.tasks.length : Array.isArray(row.taskIds) ? row.taskIds.length : 0
  const fields = [
    slot === '' ? '' : `槽位 ${slotPath === '' ? slot : slotPath}`,
    branch === '' ? '' : `分支 ${branch}`,
    base === '' ? '' : `基线 ${base}`,
    usage === '' ? '' : `用量 ${usage}`,
    model === '' ? '' : `模型 ${model}`,
    duration === '' ? '' : `耗时 ${duration}`,
    created === '' ? '' : `创建于 ${created}`,
    deps === 0 ? '' : `依赖 ${deps}`,
    tasks === 0 ? '' : `开发任务 ${tasks}`,
  ].filter((item) => item !== '')
  return fields.join('·')
}

/** 相对时间，和面板里「创建于」的写法一致。 */
function relativeAge(value) {
  if (typeof value !== 'string' || value === '') return ''
  const stamp = Date.parse(value)
  if (!Number.isFinite(stamp)) return ''
  const minutes = Math.max(0, Math.round((Date.now() - stamp) / 60000))
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}小时`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}天`
  const months = Math.round(days / 30)
  return months < 12 ? `${months}个月` : `${Math.round(months / 12)}年`
}

function formatTokens(value) {
  const count = Number(value)
  if (!Number.isFinite(count) || count <= 0) return ''
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(Math.round(count))
}

const CARD_FILES = 5

/** 卡片里的「改动文件」段：与详情面板同一个来源（`diffTask`）。 */
function fileSection(workspace, row) {
  if (workspace === undefined || row === undefined) return []
  if (row.kind === 'accept') return []
  let files = []
  try {
    files = diffTask(workspace, row.id)?.files ?? []
  } catch {
    return []
  }
  if (!Array.isArray(files) || files.length === 0) return []
  const lines = [`› 改动 ${files.length} 个文件`]
  for (const file of files.slice(0, CARD_FILES)) {
    const path = String(file.path ?? '')
    if (path === '') continue
    const added = Number(file.added ?? 0)
    const deleted = Number(file.deleted ?? 0)
    lines.push(`› ${path} +${Number.isFinite(added) ? added : 0} −${Number.isFinite(deleted) ? deleted : 0}`)
  }
  if (files.length > CARD_FILES) lines.push(`› 还有 ${files.length - CARD_FILES} 个文件`)
  return lines
}

/**
 * 这个结果行内部还挂着哪些任务：批次用 taskIds（覆盖的开发任务），
 * 开发任务用 dependsOn（它依赖的前置任务）。快照里存的是 id，这里换成行。
 */
function containedTasks(row, data) {
  if (Array.isArray(row?.contained)) return row.contained
  const tasks = Array.isArray(data?.tasks) ? data.tasks : []
  const byId = new Map(tasks.map((task) => [String(task.id), task]))
  const ids = [
    ...(Array.isArray(row?.taskIds) ? row.taskIds : []),
    ...(Array.isArray(row?.dependsOn) ? row.dependsOn : []),
  ].map(String)
  const seen = new Set()
  const out = []
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    const task = byId.get(id)
    if (task !== undefined) out.push(task)
  }
  return out
}

function withDetail(line, row, workspace, data) {
  const detail = detailLine(row)
  const head = detail === '' ? line : `${line}\n${detail}`
  const contained = containedTasks(row, data)
  const children = contained.map((task) => `› ${task.title ?? task.id} · ${task.status ?? ''}`.trimEnd())
  const files = fileSection(workspace, row)
  const tail = [...children, ...files]
  // 机器可读的尾巴：客户端据此打开 diff 页（人看不见，UI 会把它剥掉）。
  if (row?.id !== undefined) {
    const children = contained
      .map((task) => ({ id: String(task?.id ?? ''), title: String(task?.title ?? ''), status: String(task?.status ?? '') }))
      .filter((task) => task.id !== '')
    const payload = { id: String(row.id), title: String(row.title ?? ''), kind: String(row.kind ?? ''), children }
    tail.push(`<!--dev-flow ${JSON.stringify(payload)}-->`)
  }
  if (tail.length === 0) return head
  return `${head}\n${tail.join('\n')}`
}

function statusLine(row) {
  if (row === undefined) return '没有找到对应的记录'
  const parts = [row.title ?? row.id, row.status]
  if (row.warnings?.length > 0) parts.push(row.warnings.join('；'))
  return parts.join(' · ')
}

/**
 * @param {object} options
 * @param {(exec: unknown) => Promise<string>} options.resolveWorkspace 取当前会话工作区
 * @param {(exec: unknown) => string} options.resolveSession 取当前会话 id
 * @param {(workspace: string) => object} options.settingsFor 读插件设置
 */
export function createDevFlowTool({ resolveWorkspace, resolveSession, settingsFor }) {
  const run = async (exec, args, resolved) => {
    const workspace = resolved ?? await resolveWorkspace(exec)
    const settings = settingsFor(workspace)
    const sessionId = resolveSession(exec)
    const action = String(args.action ?? '')
    const id = args.id === undefined ? undefined : String(args.id)

    const after = () => snapshot(workspace, sessionId, settings)
    // 开关关闭时不允许通过工具创建/修改任何东西：之前只挡了派发，任务和槽位照样建出来，
    // 看起来就像「关了开关还是被派发」。
    if (action !== 'status' && action !== 'present' && !sessionEnabled(workspace, sessionId)) {
      throw new FlowError('当前会话没有打开工作流开关，不能创建或修改任务', 'disabled')
    }


    if (action === 'present') {
      // 只读：专门用来「给用户看」。可一次展示多条，段落之间空行分隔，
      // 每段自带标记，客户端按段渲染成多张卡。
      const data = after()
      const ids = Array.isArray(args.ids) && args.ids.length > 0
        ? args.ids.map((value) => String(value))
        : (id === undefined ? [] : [id])
      if (ids.length === 0) {
        throw new FlowError('present 需要 id 或 ids', 'invalid')
      }
      const blocks = []
      const missing = []
      const picked = []
      const pushed = new Set()
      const push = (row) => {
        const key = `${row.kind}:${row.id}`
        if (pushed.has(key)) return
        pushed.add(key)
        picked.push(row)
      }
      for (const target of ids) {
        const row = rowOf(data, target)
        if (row === undefined) { missing.push(target); continue }
        // 开发任务已经进了验收批次：卡片内容批次里都有，换成批次卡，避免重复展示。
        if (row.kind !== 'accept' && row.batchId != null && row.batchId !== '') {
          const batch = rowOf(data, row.batchId)
          if (batch !== undefined) { push(batch); continue }
        }
        push(row)
      }
      // 验收批次已经把覆盖的开发任务列在卡片里了；同一轮再单独展示这些任务会重复，
      // 所以在出现批次时，把属于它的开发任务剔除。
      const covered = new Set()
      for (const row of picked) {
        if (row.kind !== 'accept') continue
        for (const taskId of row.taskIds ?? []) covered.add(String(taskId))
      }
      for (const row of picked) {
        if (row.kind !== 'accept' && covered.has(String(row.id))) continue
        blocks.push(withDetail(statusLine(row), row, workspace, data))
      }
      if (blocks.length === 0) {
        return { kind: 'snapshot', text: `没有找到 ${ids.join('、')}`, meta: { kind: 'task', row: null } }
      }
      const suffix = missing.length === 0 ? '' : `\n\n没有找到 ${missing.join('、')}`
      return { kind: 'task', text: blocks.join('\n\n') + suffix, meta: { kind: 'task', row: null } }
    }

    if (action === 'status') {
      const data = after()
      if (id !== undefined) {
        const row = rowOf(data, id)
        return {
          kind: row === undefined ? 'snapshot' : 'task',
          text: row === undefined
            ? `没有找到 ${id}`
            : withDetail(statusLine(row), row, workspace, data),
          meta: { kind: 'task', row: row ?? null },
        }
      }
      return {
        kind: 'snapshot',
        text: [
          `项目 ${(data.repos ?? []).length}`,
          `活跃任务 ${(data.tasks ?? []).filter((task) => task.kind !== 'accept').length}`,
          `验收批次 ${(data.tasks ?? []).filter((task) => task.kind === 'accept').length}`,
          `调度 ${(data.schedules ?? []).length}`,
        ].join(' · '),
        meta: { kind: 'snapshot', row: null },
      }
    }

    if (action === 'create_task') {
      const created = createDevTask(workspace, {
        id,
        title: args.title ?? id,
        repos: Array.isArray(args.repos) ? args.repos.map(String) : undefined,
        dependsOn: Array.isArray(args.dependsOn) ? args.dependsOn.map(String) : undefined,
        scheduleId: args.schedule,
        sessionId,
        base: args.base,
        baseGroup: args.group,
        settings,
      })
      // 建完立刻尝试派发：不满足依赖会停在 waiting，和面板上「新建」的行为一致。
      try {
        planDispatch(workspace, sessionId, { settings })
      } catch {
        // 派发失败不影响任务创建，状态由下面的快照反映。
      }
      const data = after()
      const row = rowOf(data, created.id)
      return { kind: 'task', text: withDetail(`已创建任务：${statusLine(row)}`, row, workspace, data), meta: { kind: 'task', row } }
    }

    if (action === 'accept_start') {
      const batch = startAcceptance(workspace, {
        id,
        taskIds: Array.isArray(args.tasks) ? args.tasks.map(String) : [],
        settings,
      })
      const row = rowOf(after(), batch.id)
      return { kind: 'batch', text: withDetail(`已发起验收：${statusLine(row)}`, row, workspace, after()), meta: { kind: 'batch', row } }
    }

    if (action === 'accept_pass' || action === 'accept_fail') {
      const result = action === 'accept_pass' ? 'accepted' : 'rejected'
      finishAcceptance(workspace, id, result, settings)
      const row = rowOf(after(), id)
      return { kind: 'batch', text: `验收${result === 'accepted' ? '通过' : '不通过'}：${statusLine(row)}`, meta: { kind: 'batch', row } }
    }

    if (action === 'judge') {
      const result = args.result === 'rejected' ? 'rejected' : 'accepted'
      finishTaskAcceptance(workspace, id, String(args.task ?? ''), result, settings)
      const row = rowOf(after(), id)
      return { kind: 'batch', text: withDetail(`已记录判定：${statusLine(row)}`, row, workspace, after()), meta: { kind: 'batch', row } }
    }

    if (action === 'task_update') {
      const next = String(args.state ?? '')
      const call = {
        complete: completeDevTask,
        fail: failDevTask,
        pause: pauseDevTask,
        resume: resumeDevTask,
        stop: stopDevTask,
        abandon: abandonDevTask,
      }[next]
      if (call === undefined) throw new Error(`未知的任务状态：${next}`)
      call(workspace, id)
      const row = rowOf(after(), id)
      return { kind: 'task', text: `已更新任务：${statusLine(row)}`, meta: { kind: 'task', row } }
    }

    throw new Error(`未知动作：${action}，可用：${ACTIONS.join(' / ')}`)
  }

  return {
    name: DEV_FLOW_TOOL,
    description:
      '在会话里管理 dev-flow 的并行开发任务：创建开发任务、发起验收、记录验收结论、更新任务状态。'
      + '每次调用都会在会话里渲染一张任务卡（标题、状态、分支、槽位、基线、用量），用户直接看卡片即可；'
      + '返回的 text 只供你确认调用结果，不要在回复里复述卡片内容，也不要再写 Markdown 列表。'
      + '工作区取当前会话的工作目录。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ACTIONS, description: '要执行的动作。向用户展示任务信息时用 present。' },
        ids: { type: 'array', items: { type: 'string' }, description: 'present 要展示的任务或批次 id，可多条。' },
        id: { type: 'string', description: '任务 id、批次 id 或调度 id；status 传了就只返回这一条。' },
        title: { type: 'string', description: 'create_task 时的任务标题。' },
        repos: { type: 'array', items: { type: 'string' }, description: 'create_task 涉及的仓库名。' },
        dependsOn: { type: 'array', items: { type: 'string' }, description: 'create_task 依赖的任务 id。' },
        schedule: { type: 'string', description: 'create_task 归属的调度 id。' },
        tasks: { type: 'array', items: { type: 'string' }, description: 'accept_start 要验收的任务 id。' },
        task: { type: 'string', description: 'judge 时被判定的一条任务 id。' },
        result: { type: 'string', enum: ['accepted', 'rejected'], description: 'judge 的结论。' },
        state: { type: 'string', enum: ['complete', 'fail', 'pause', 'resume', 'stop', 'abandon'], description: 'task_update 的目标状态。' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['kind', 'text'],
        properties: {
          kind: { type: 'string' },
          text: { type: 'string' },
          // 卡片用的结构化数据（整行任务/批次）；不参与文本渲染，只给 presentationMeta。
          meta: { type: 'object', additionalProperties: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: typeof value?.text === 'string' ? value.text : JSON.stringify(value) }],
      presentationMeta: (_args, value) => value?.meta ?? null,
    },
    timeoutMs: 120_000,
    async execute(args, exec) {
      // 与 CLI 共用同一把锁：读 state、改、写回必须在临界区内完成，
      // 否则两边各持快照后写回会互相覆盖（曾导致刚建的任务记录被抹掉）。
      const workspace = await resolveWorkspace(exec)
      return withStateLock(workspace, () => run(exec, args, workspace))
    },
  }
}

export { loadState }
