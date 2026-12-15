import type React from 'react'
import type { ScheduleRow, TaskDiffFile, TaskRow, TokenUsage, Translate } from '../types'
import { diffStateOf } from '../diff'
import { FileDiff } from '../vendor/FileDiff'
import type { UiKit } from '../ui'
import { Status } from './parts'
import { statusText, toneOf } from './status'
import css from './ui.module.css'

/* ── 文本工具（列表行、详情、气泡共用） ─────────────────────────── */

/** 相对时间，和 DSH 会话项右侧一致：刚刚 / N 分钟 / N 小时 / N 天 / N 个月前 / N 年前。 */
export function timeText(value?: string | null, t?: Translate): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return t ? t('time.now') : '刚刚'
  if (minutes < 60) return t ? t('time.minutes', { count: minutes }) : `${minutes}分钟`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t ? t('time.hours', { count: hours }) : `${hours}小时`
  const days = Math.floor(hours / 24)
  if (days < 30) return t ? t('time.days', { count: days }) : `${days}天`
  const months = Math.floor(days / 30)
  if (months < 12) return t ? t('time.months', { count: months }) : `${months}个月前`
  return t ? t('time.years', { count: Math.floor(months / 12) }) : `${Math.floor(months / 12)}年前`
}

/** token 用量按数量级切换单位，避免大数值一直以 k 展示。 */
export function formatTokens(total: number): string {
  if (total >= 1_000_000) return `${(total / 1_000_000).toFixed(1)}M`
  if (total >= 1000) {
    const k = total / 1000
    return k >= 999.95 ? `${(total / 1_000_000).toFixed(1)}M` : `${k.toFixed(1)}k`
  }
  return String(total)
}

export function usageText(usage?: TokenUsage | null): string {
  if (!usage || usage.totalTokens <= 0) return ''
  return formatTokens(usage.totalTokens)
}

/** 分支名：行右侧与气泡都用它，不再暴露开发槽位号。 */
export function branchText(task: TaskRow): string {
  const branches = Object.values(task.slots ?? {})
    .map((slot) => slot.branch ?? '')
    .filter((branch) => branch !== '')
  return branches.length > 0 ? branches.join('　') : ''
}

export function slotText(task: TaskRow): string {
  const entries = Object.entries(task.slots ?? {})
  if (entries.length > 0) return entries.map(([repo, slot]) => `${repo}/${slot.number ?? ''}`).join('　')
  return (task.repos ?? []).join('　')
}

/* ── 悬停气泡 ───────────────────────────────────────────────────── */

function Row({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className={css.cardRow}>
      <span className={css.cardLabel}>{label}</span>
      <span className={css.cardValue}>{children}</span>
    </div>
  )
}

/** 任务详情气泡：标题 / 分支 / 状态 / 槽位 / 基线 / 用量 / 模型 / 耗时 / 创建于。 */
/** 模型 + 推理等级，例如「deepseek-chat · 高」。 */
export function modelText(task: TaskRow, t: Translate): string {
  const model = task.agentModel?.model ?? ''
  const effort = task.agentModel?.reasoningEffort ?? ''
  const label = effort === '' ? '' : (t(`effort.${effort}` as Parameters<Translate>[0]) || effort)
  return [model, label].filter((part) => part !== '').join(' · ')
}

/** 耗时：分钟以内按秒，超过一小时按「时 分」。 */
export function durationText(ms: number | null | undefined, t: Translate): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return ''
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return t('time.minutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  return `${t('time.hours', { count: hours })} ${t('time.minutes', { count: minutes % 60 })}`
}

export function TaskCard({ task, t }: { task: TaskRow, t: Translate }) {
  const base = Object.entries(task.bases ?? {})
    .map(([repo, branch]) => `${repo} ${branch}`)
    .join('　')
  return (
    <>
      <div className={css.cardTitle}>{task.title}</div>
      <Row label={t('fact.branch')}>{branchText(task) || '—'}</Row>
      <Row label={t('fact.state')}>
        <Status tone={toneOf(task.status)} label={statusText(t, task.status)} />
      </Row>
      <Row label={t('fact.slot')}>{slotText(task) || '—'}</Row>
      <Row label={t('fact.base')}>{base || task.base || '—'}</Row>
      <Row label={t('fact.usage')}>{usageText(task.usage) || '—'}</Row>
      <Row label={t('fact.model')}>{modelText(task, t) || '—'}</Row>
      <Row label={t('fact.duration')}>{durationText(task.durationMs, t) || '—'}</Row>
      <Row label={t('fact.createdAt')}>{timeText(task.createdAt, t) || '—'}</Row>
    </>
  )
}

/** 验收批次气泡：标题 / 状态 / 开发任务数 / 通过数 / 基线 / 创建于。 */
export function AcceptCard({ batch, contained, t }: { batch: TaskRow, contained: TaskRow[], t: Translate }) {
  const passed = contained.filter((task) => task.status === 'accepted' || task.acceptance === 'accepted').length
  const total = contained.length || (batch.taskIds ?? []).length
  return (
    <>
      <div className={css.cardTitle}>{batch.title}</div>
      <Row label={t('fact.state')}>
        <Status tone={toneOf(batch.status)} label={statusText(t, batch.status)} />
      </Row>
      <Row label={t('section.devTasks')}>{`${total}　·　${t('accept.passed')} ${passed}`}</Row>
      <Row label={t('fact.base')}>{batch.base ?? batch.baseGroup ?? '—'}</Row>
      <Row label={t('fact.usage')}>{usageText(batch.usage) || '—'}</Row>
      <Row label={t('fact.createdAt')}>{timeText(batch.createdAt, t) || '—'}</Row>
    </>
  )
}

/** 调度任务气泡：标题 / 状态 / 基线 / 目标槽位 / 任务数 / 用量 / 创建于。 */
export function ScheduleCard({ schedule, t }: { schedule: ScheduleRow, t: Translate }) {
  const targets = (schedule.slots ?? [])
    .map((slot) => [slot.repo, slot.number].filter(Boolean).join('/'))
    .filter((text) => text !== '')
  return (
    <>
      <div className={css.cardTitle}>{schedule.title}</div>
      <Row label={t('fact.state')}>
        <Status tone={toneOf(schedule.status)} label={statusText(t, schedule.status)} />
      </Row>
      <Row label={t('fact.base')}>{schedule.base ?? schedule.baseGroup ?? '—'}</Row>
      <Row label={t('fact.slot')}>{targets.join('　') || '—'}</Row>
      <Row label={t('fact.taskCount')}>{String((schedule.taskIds ?? []).length)}</Row>
      <Row label={t('fact.usage')}>{usageText(schedule.usage) || '—'}</Row>
      <Row label={t('fact.createdAt')}>{timeText(schedule.createdAt, t) || '—'}</Row>
    </>
  )
}

/** 把统一 diff 文本还原成「旧 / 新」两份正文，宿主 DiffBlock 吃这一对。 */
export function patchToTexts(patch: string): { oldText: string, newText: string } {
  const oldLines: string[] = []
  const newLines: string[] = []
  for (const raw of patch.split('\n')) {
    if (raw === '' || raw.startsWith('\\')) continue
    if (raw.startsWith('@@') || raw.startsWith('diff ') || raw.startsWith('index ')
      || raw.startsWith('--- ') || raw.startsWith('+++ ')) {
      oldLines.push('')
      newLines.push('')
      continue
    }
    const mark = raw.charAt(0)
    const text = raw.slice(1)
    if (mark === '-') oldLines.push(text)
    else if (mark === '+') newLines.push(text)
    else {
      oldLines.push(text)
      newLines.push(text)
    }
  }
  return { oldText: oldLines.join('\n'), newText: newLines.join('\n') }
}

/** 宿主 DiffBlock 需要的 chrome 标签，形状同 DSH 的 `diffBlockLabels(t)`。 */
function diffLabels(t: Translate) {
  return {
    codeLabel: t('fact.changeFiles'),
    wrapLabel: t('action.wrap'),
    unwrapLabel: t('action.unwrap'),
    copy: t('action.copy'),
    copied: t('action.copied'),
    collapseAria: t('action.collapseDiff'),
    expandAria: (count: number) => t('action.expandDiff').replace('{count}', String(count)),
    collapse: t('action.collapse'),
    expand: (count: number) => t('action.expandRest').replace('{count}', String(count)),
  }
}

/** 悬浮预览里的路径行。 */
export function DiffPreview({ file, t }: { file: TaskDiffFile, t: Translate }) {
  return (
    <div className={css.diffPreview}>
      <div className={css.diffPreviewHead}>
        <span className={css.diffPreviewPath}>{file.path}</span>
      </div>
      <div className={css.diffPreviewBody}>
        <FileDiff state={diffStateOf(file)} split={false} wrap={false} t={t} retry={() => undefined} />
      </div>
    </div>
  )
}
