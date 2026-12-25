/**
 * 把会话任务卡注册为 A2UI 自定义组件。
 *
 * 对话里的卡片通过 Markdown 的 `a2ui` 围栏交给 dsh-a2ui 渲染；围栏不可用（插件未安装／禁用、
 * 或宿主没有 MarkdownText）时不显示卡片，不再提供原生卡片回退。
 */
import * as React from 'react'
import { CardView } from './CardView'
import { normalizeCardModel } from './card-model'
import type { CardModel, TaskCardModel } from './card-model'
import css from './tool-card.module.css'
import type {
  A2UIComponentDefinition,
  A2UIComponentMetadata,
  A2UIComponentProps,
  A2UIJsonSchema,
} from './types'

export const CARD_A2UI_COMPONENT = 'dev-flow:TaskCard'
export const CARD_A2UI_SURFACE_ID = 'dev-flow-task-card'

export interface CardA2UIDeps {
  openTask?: (taskId: string) => void
  openDiff?: (taskId: string, title: string, index: number) => void
  call?: (endpoint: string, payload?: Record<string, unknown>) => Promise<unknown>
  ui?: Record<string, unknown>
  t?: (key: string) => string
}

const CARD_FIELD_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    label: { type: 'string' },
    value: { type: 'string' },
  },
  required: ['label', 'value'],
  additionalProperties: false,
}

const CARD_SECTION_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'section' },
    title: { type: 'string' },
  },
  required: ['kind', 'title'],
  additionalProperties: false,
}

const CARD_FILE_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'file' },
    title: { type: 'string' },
    added: { type: 'string' },
    deleted: { type: 'string' },
  },
  required: ['kind', 'title', 'added', 'deleted'],
  additionalProperties: false,
}

const CARD_CHILD_TASK_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'task' },
    title: { type: 'string' },
    status: { type: 'string' },
    taskKey: { type: 'string' },
  },
  required: ['kind', 'title', 'status', 'taskKey'],
  additionalProperties: false,
}

const TASK_CARD_MODEL_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'task' },
    isAcceptTask: { type: 'boolean' },
    taskId: { type: 'string' },
    taskTitle: { type: 'string' },
    title: { type: 'string' },
    phase: { type: 'string' },
    running: { type: 'boolean' },
    status: { type: 'string' },
    note: { type: 'string' },
    fields: {
      type: 'array',
      items: { $ref: '#/$defs/cardField' },
    },
    children: {
      type: 'array',
      items: {
        anyOf: [
          { $ref: '#/$defs/cardSection' },
          { $ref: '#/$defs/cardFile' },
          { $ref: '#/$defs/cardChildTask' },
        ],
      },
    },
  },
  required: [
    'kind',
    'isAcceptTask',
    'taskId',
    'taskTitle',
    'title',
    'phase',
    'running',
    'status',
    'note',
    'fields',
    'children',
  ],
  additionalProperties: false,
}

const PLAIN_CARD_MODEL_SCHEMA: A2UIJsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'plain' },
    text: { type: 'string' },
  },
  required: ['kind', 'text'],
  additionalProperties: false,
}

const CARD_A2UI_SCHEMA: A2UIJsonSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  $defs: {
    cardField: CARD_FIELD_SCHEMA,
    cardSection: CARD_SECTION_SCHEMA,
    cardFile: CARD_FILE_SCHEMA,
    cardChildTask: CARD_CHILD_TASK_SCHEMA,
    taskCard: TASK_CARD_MODEL_SCHEMA,
    plainCard: PLAIN_CARD_MODEL_SCHEMA,
  },
  properties: {
    component: { const: CARD_A2UI_COMPONENT },
    card: {
      anyOf: [
        { $ref: '#/$defs/taskCard' },
        { $ref: '#/$defs/plainCard' },
        { $ref: '#/$defs/PathBinding' },
      ],
    },
    sessionId: {
      anyOf: [
        { type: 'string' },
        { $ref: '#/$defs/PathBinding' },
      ],
    },
  },
  required: ['component', 'card'],
  additionalProperties: false,
}

let ready = false
const listeners = new Set<() => void>()

export function setCardA2UIReady(next: boolean): void {
  if (ready === next) return
  ready = next
  for (const listener of [...listeners]) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function snapshot(): boolean {
  return ready
}

/** 已显示的历史卡片无需刷新页面；A2UI 服务一就绪就原地换成卡片视图。 */
export function useCardA2UIReady(): boolean {
  return React.useSyncExternalStore(subscribe, snapshot, snapshot)
}

const EXAMPLE_MODEL: TaskCardModel = {
  kind: 'task',
  isAcceptTask: false,
  taskId: '',
  taskTitle: '',
  title: '为会话任务卡接入 A2UI',
  phase: 'result',
  running: false,
  status: 'developing',
  note: '槽位已释放，分支保留',
  fields: [
    { label: '分支', value: 'df-task/demo' },
    { label: '槽位', value: '开发 1' },
  ],
  children: [
    { kind: 'section', title: '改动 2 个文件' },
    { kind: 'file', title: 'src/client/a2ui-card.tsx', added: '86', deleted: '0' },
    { kind: 'file', title: 'src/client/CardView.tsx', added: '20', deleted: '8' },
    { kind: 'task', title: '补充 A2UI 卡片测试', status: 'pending-acceptance', taskKey: '' },
  ],
}

/** 生成可以嵌在 Markdown 里的完整 a2ui 文档。 */
export function cardA2UISurface(model: TaskCardModel, surfaceId = CARD_A2UI_SURFACE_ID, sessionId = '') {
  return {
    version: '1.0',
    createSurface: {
      surfaceId,
      components: [
        {
          id: 'root',
          component: CARD_A2UI_COMPONENT,
          card: { '@path': '/card' },
          sessionId: { '@path': '/sessionId' },
        },
      ],
      dataModel: { card: model, sessionId },
    },
  }
}

/** 对话中的 A2UI 围栏文本。 */
export function cardA2UIMarkdown(model: TaskCardModel, sessionId = ''): string {
  return ['```a2ui', JSON.stringify(cardA2UISurface(model, undefined, sessionId), null, 2), '```'].join('\n')
}

function DevFlowTaskCardA2UI({ model, deps, sessionId }: { model: CardModel; deps: CardA2UIDeps; sessionId: string }) {
  return (
    <CardView
      model={model}
      embedded
      openTask={deps.openTask}
      openDiff={deps.openDiff}
      call={deps.call}
      ui={deps.ui}
      t={deps.t}
      sessionId={sessionId}
    />
  )
}

function pick(resolve: A2UIComponentProps['resolve'], node: A2UIComponentProps['node'], field: string): unknown {
  if (!(field in node)) return undefined
  const raw = node[field]
  if (raw === undefined || raw === null) return undefined
  if (Array.isArray(raw)) return raw
  return resolve(raw, field)
}

export function devFlowTaskCardA2UIDefinition(deps: CardA2UIDeps): A2UIComponentDefinition {
  const example = cardA2UISurface(EXAMPLE_MODEL, 'dev-flow-task-card-demo')
  const metadata: A2UIComponentMetadata = {
    title: 'dev-flow 会话任务卡',
    description: '在对话里展示 dev-flow 的任务卡，可点击任务标题、子任务和文件行，悬停查看详情或 diff 预览。',
    props: [
      {
        name: 'card',
        type: 'object | {"@path": "/..."}',
        description: '任务卡模型（kind、标题、状态、字段与子项）或 dataModel 的 /card 路径绑定。',
        required: true,
      },
      {
        name: 'sessionId',
        type: 'string | {"@path": "/..."}',
        description: '会话 id 或 dataModel 的 /sessionId 路径绑定，选中子任务或文件预览时用来定位工作区。',
      },
    ],
    supportsChildren: false,
    interactive: true,
    example: {
      title: 'dev-flow 任务卡',
      description: '展示字段和文件改动；示例不绑定真实任务，点击不会打开任务。',
      code: JSON.stringify(example, null, 2),
    },
  }

  return {
    metadata,
    schema: CARD_A2UI_SCHEMA,
    render({ id, node, resolve }: A2UIComponentProps): React.ReactNode {
      const model = normalizeCardModel(pick(resolve, node, 'card'))
      if (model === null) {
        return <div className={css.invalid}>{deps.t?.('card.a2uiInvalid') ?? '任务卡数据无效'}</div>
      }
      const rawSessionId = pick(resolve, node, 'sessionId')
      const sessionId = typeof rawSessionId === 'string' ? rawSessionId : ''
      return <DevFlowTaskCardA2UI key={id} model={model} deps={deps} sessionId={sessionId} />
    },
  }
}
