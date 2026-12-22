/**
 * 会话任务卡的数据模型。
 *
 * 工具结果仍然是一段带 `<!--dev-flow ...-->` 标记的文本（内核与旧记录都依赖它），
 * 这里只做一次纯解析：A2UI 任务卡和它的预览共用同一份结果。
 */

export const CARD_STATUS_LABEL: Record<string, string> = {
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

export interface CardField {
  label: string
  value: string
}

export type CardChild =
  | { kind: 'section'; title: string }
  | { kind: 'file'; title: string; added: string; deleted: string }
  | { kind: 'task'; title: string; status: string; taskKey: string }

export interface PlainCardModel {
  kind: 'plain'
  text: string
}

export interface TaskCardModel {
  kind: 'task'
  isAcceptTask: boolean
  taskId: string
  taskTitle: string
  title: string
  phase: string
  running: boolean
  status: string
  note: string
  fields: CardField[]
  children: CardChild[]
}

export type CardModel = PlainCardModel | TaskCardModel

type Marker = {
  id?: string
  title?: string
  kind?: string
  children?: { id?: string; title?: string }[]
}

/** 解析工具结果／轮次尾部记录用的卡片文本。 */
function parseCardBlock(text: string, action: string, phase: string, titleHint: string): CardModel {
  const running = phase === 'preparing' || phase === 'start'
  const raw = text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
  const markerLine = raw.find((line) => line.startsWith('<!--dev-flow '))
  if (markerLine === undefined && !running) {
    // 没有任务标记的结果（全局快照、错误说明）不当卡片渲染，避免出现「项目 5 / 调度 85」这种错位标题。
    return { kind: 'plain', text }
  }

  let marker: Marker = {}
  if (markerLine !== undefined) {
    try {
      marker = JSON.parse(markerLine.replace(/^<!--dev-flow /u, '').replace(/-->$/u, '')) as Marker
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
  const known = rest.find((item) => CARD_STATUS_LABEL[item] !== undefined)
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
    const childTitle = typeof item?.title === 'string' ? item.title : ''
    if (childTitle !== '' && !byTitle.has(childTitle)) byTitle.set(childTitle, item)
  }
  const children: CardChild[] = lines.slice(2).map((line) => {
    const body = line.replace(/^›\s*/u, '')
    const section = /^改动 (\d+) 个文件$/u.exec(body)
    if (section !== null) return { kind: 'section', title: `改动 ${section[1]} 个文件` }
    const file = /^(.*\S)\s\+(\d+)\s−(\d+)$/u.exec(body)
    if (file !== null) {
      return { kind: 'file', title: file[1] ?? '', added: file[2] ?? '0', deleted: file[3] ?? '0' }
    }
    const items = body.split(/\s·\s/u)
    const childTitle = items[0] ?? ''
    const matched = byTitle.get(childTitle)
    return {
      kind: 'task',
      title: childTitle,
      status: items.length > 1 ? items[items.length - 1] ?? '' : '',
      taskKey: matched?.id ?? '',
    }
  })

  return { kind: 'task', isAcceptTask, taskId, taskTitle, title, phase, running, status, note, fields, children }
}

/**
 * 解析一次工具结果中的所有卡片。每个 `<!--dev-flow {...}-->` 标记收束一张卡，
 * 多卡结果不能整段交给单卡解析器，否则后续卡片会被当成第一张卡片的子项。
 */
export function parseCardModels(text: string, action: string, phase = '', titleHint = ''): CardModel[] {
  const raw = String(text ?? '').split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
  const markerIndexes: number[] = []
  for (let index = 0; index < raw.length; index += 1) {
    if (raw[index].startsWith('<!--dev-flow ')) markerIndexes.push(index)
  }
  if (markerIndexes.length === 0) return [parseCardBlock(text, action, phase, titleHint)]

  const cards: CardModel[] = []
  let start = 0
  for (const index of markerIndexes) {
    const block = raw.slice(start, index + 1).join('\n')
    cards.push(parseCardBlock(block, action, phase, markerIndexes.length === 1 ? titleHint : ''))
    start = index + 1
  }
  return cards
}

/** 兼容单卡调用：多卡时返回第一张卡。 */
export function parseCardModel(text: string, action: string, phase = '', titleHint = ''): CardModel {
  return parseCardModels(text, action, phase, titleHint)[0] ?? { kind: 'plain', text: String(text ?? '') }
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * A2UI 组件的 prop 来自声明式 JSON，不能信任它的形状。
 * 只接受序列化后的 CardModel；无效输入返回 null，由组件显示局部错误而不是拖垮整段消息。
 */
export function normalizeCardModel(value: unknown): CardModel | null {
  const raw = recordOf(value)
  if (raw === null) return null
  if (raw.kind === 'plain') return { kind: 'plain', text: textOf(raw.text) }
  if (raw.kind !== 'task') return null

  const fields: CardField[] = []
  if (Array.isArray(raw.fields)) {
    for (const item of raw.fields) {
      const field = recordOf(item)
      if (field !== null) fields.push({ label: textOf(field.label), value: textOf(field.value) })
    }
  }

  const children: CardChild[] = []
  if (Array.isArray(raw.children)) {
    for (const item of raw.children) {
      const child = recordOf(item)
      if (child === null) continue
      if (child.kind === 'section') {
        children.push({ kind: 'section', title: textOf(child.title) })
      } else if (child.kind === 'file') {
        children.push({
          kind: 'file',
          title: textOf(child.title),
          added: textOf(child.added),
          deleted: textOf(child.deleted),
        })
      } else if (child.kind === 'task') {
        children.push({
          kind: 'task',
          title: textOf(child.title),
          status: textOf(child.status),
          taskKey: textOf(child.taskKey),
        })
      }
    }
  }

  return {
    kind: 'task',
    isAcceptTask: raw.isAcceptTask === true,
    taskId: textOf(raw.taskId),
    taskTitle: textOf(raw.taskTitle),
    title: textOf(raw.title),
    phase: textOf(raw.phase),
    running: raw.running === true,
    status: textOf(raw.status),
    note: textOf(raw.note),
    fields,
    children,
  }
}
