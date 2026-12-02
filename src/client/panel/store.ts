/**
 * 子面板布局的本地持久化：顺序、每块像素高度、折叠状态。
 * 只在浏览器里可用；读写失败一律静默回退到默认布局。
 * `version` 变化时旧记录会被丢弃（口径变了就不该再按旧数据恢复）。
 */

export interface PaneLayout {
  /** 分区 key，按渲染顺序排列。 */
  order: string[]
  /** 每个分区的像素高度（折叠块记标题行高）。 */
  sizes: Record<string, number>
  /** 记录这些高度时的可用总高度（恢复时按新高度等比缩放）。 */
  total?: number
  /** 记录格式版本；不一致的旧记录会被清掉。 */
  version?: number
  /** 每个分区的折叠状态。 */
  collapsed: Record<string, boolean>
  /** 折叠前的展开高度：只用于「再次展开」时还原，不参与布局求和。 */
  expanded?: Record<string, number>
}

const PREFIX = 'dev-flow:panels:'
/** 记录格式版本：2 = 像素高度 + total（1 及更早是 0~1 的比例）。 */
const VERSION = 2

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function readPaneLayout(group: string): PaneLayout | null {
  const store = storage()
  if (!store) return null
  try {
    const raw = store.getItem(PREFIX + group)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<PaneLayout> | null
    // 旧格式（比例）直接丢弃：口径不同，按它恢复只会算错。
    if (!value || !Array.isArray(value.order) || value.version !== VERSION) {
      store.removeItem(PREFIX + group)
      return null
    }
    return {
      order: value.order.filter((key): key is string => typeof key === 'string'),
      sizes: value.sizes ?? {},
      ...(typeof value.total === 'number' && value.total > 0 ? { total: value.total } : {}),
      version: VERSION,
      collapsed: value.collapsed ?? {},
    }
  } catch {
    return null
  }
}

export function writePaneLayout(group: string, layout: PaneLayout): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(PREFIX + group, JSON.stringify({ ...layout, version: VERSION }))
  } catch {
    // 配额满或被禁用：忽略，界面照常工作
  }
}
