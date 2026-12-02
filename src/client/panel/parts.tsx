import * as React from 'react'
import type { UiKit } from '../ui'
import { cloneElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { readPaneLayout, writePaneLayout } from './store'
import css from './ui.module.css'

/* ── 状态灯 + 状态词 ───────────────────────────────────────────────── */

export type Tone = 'ok' | 'warn' | 'err' | 'idle' | 'run' | 'pulse'

const LAMP_CLASS: Record<Tone, string> = {
  ok: css.lampOk,
  warn: css.lampWarn,
  err: css.lampErr,
  idle: css.lampIdle,
  run: css.lampRun,
  pulse: css.lampPulse,
}

export function Status({ tone, label }: { tone: Tone, label: string }) {
  return (
    <span className={css.status}>
      <i className={`${css.lamp} ${LAMP_CLASS[tone]}`} aria-hidden="true" />
      {label}
    </span>
  )
}

export function Lamp({ tone }: { tone: Tone }) {
  return <i className={`${css.lamp} ${LAMP_CLASS[tone]}`} aria-hidden="true" />
}

/* ── 列表项 ───────────────────────────────────────────────────────── */

/* 气泡已经开着时，移到下一行立刻换气泡，不再重新等 600ms */
let cardHiddenAt = 0
let activeClose: (() => void) | null = null
const CARD_DELAY = 600
const CARD_WIDTH = 280
const CARD_GRACE = 240


/**
 * 悬浮气泡的定位与宽限：同一时刻只留一颗，优先放在锚点左侧，放不下退回右侧。
 * @param card - 气泡内容，undefined 表示这行没有气泡
 * @param ref - 锚点元素（一行）
 * @param width - 气泡宽度，默认 280
 */
export function useHoverCard(
  card: React.ReactNode | undefined,
  ref: React.RefObject<HTMLElement | null>,
  width: number = CARD_WIDTH,
  /** card = 黑底任务气泡；diff = 宿主的浅色 diff 浮层 */
  variant: 'card' | 'diff' = 'card',
) {
  const cardTimer = useRef<number | null>(null)
  const [cardAt, setCardAt] = useState<{ left: number, top: number } | null>(null)
  const hideTimer = useRef<number | null>(null)

  // 拖动分区时收起所有气泡
  useEffect(() => {
    const onDragStart = () => {
      if (activeClose !== null) activeClose()
    }
    window.addEventListener('dev-flow:dragstart', onDragStart)
    return () => window.removeEventListener('dev-flow:dragstart', onDragStart)
  }, [])

  const hideCard = () => {
    if (hideTimer.current !== null) { window.clearTimeout(hideTimer.current); hideTimer.current = null }
    if (cardTimer.current !== null) { window.clearTimeout(cardTimer.current); cardTimer.current = null }
    cardHiddenAt = Date.now()
    if (activeClose === hideCard) activeClose = null
    setCardAt(null)
  }
  const showCard = () => {
    if (card === undefined) return
    if (cardTimer.current !== null) window.clearTimeout(cardTimer.current)
    const warm = activeClose !== null || Date.now() - cardHiddenAt < CARD_GRACE
    cardTimer.current = window.setTimeout(() => {
      const rect = ref.current?.getBoundingClientRect()
      if (rect === undefined) return
      if (activeClose !== null && activeClose !== hideCard) activeClose()
      const gap = 10
      const left = rect.left - width - gap
      setCardAt({
        left: left >= 8 ? left : rect.right + gap,
        top: Math.max(8, Math.min(rect.top - 4, window.innerHeight - 260)),
      })
      activeClose = hideCard
    }, warm ? 0 : CARD_DELAY)
  }
  const cancelHide = () => {
    if (hideTimer.current !== null) { window.clearTimeout(hideTimer.current); hideTimer.current = null }
  }
  const scheduleHide = () => {
    cancelHide()
    hideTimer.current = window.setTimeout(hideCard, 200)
  }
  const cardNode = card !== undefined && cardAt !== null
    ? (
      <div
        className={variant === 'diff' ? css.diffPop : css.hoverCard}
        style={{ left: cardAt.left, top: cardAt.top, width }}
        onClick={(event) => { event.stopPropagation() }}
        onPointerEnter={cancelHide}
        onPointerLeave={scheduleHide}
      >
        {card}
      </div>
    )
    : null
  return { cardNode, showCard, scheduleHide, cancelHide, hideCard }
}

export function Item({
  icon, title, suffix, trail, sub, onClick, selected, titleAttr, dataId, card,
}: {
  icon?: React.ReactNode
  title: React.ReactNode
  suffix?: React.ReactNode
  trail?: React.ReactNode
  sub?: boolean
  onClick?: () => void
  selected?: boolean
  titleAttr?: string
  /** 供上层做事件代理，避免依赖每行的 React onClick。 */
  dataId?: string
  /** 悬停气泡内容（标题/分支/状态/槽位/用量）。 */
  card?: React.ReactNode
}) {
  const className = [css.item, sub ? css.itemSub : '', selected ? css.itemOn : ''].filter(Boolean).join(' ')
  const scrollRef = useRef<HTMLSpanElement>(null)
  const scrollTimer = useRef<number | null>(null)
  /* 标题 + 分支是一个整体：平时整体溢出省略，悬停时整段平移到末尾，两侧用渐变遮罩淡出 */
  const startScroll = () => {
    const element = scrollRef.current
    if (element === null) return
    const max = element.scrollWidth - element.clientWidth
    if (max <= 2) return
    const seconds = Math.min(8, Math.max(1.4, max / 48))
    element.style.setProperty('--scroll-duration', `${seconds}s`)
    element.style.setProperty('--scroll-shift', `-${max}px`)
    element.dataset.scroll = 'on'
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current)
    // 滚到底后撤掉右缘遮罩：右侧已经没有未读内容了
    scrollTimer.current = window.setTimeout(() => {
      if (scrollRef.current !== null) scrollRef.current.dataset.scroll = 'done'
    }, seconds * 1000 + 40)
  }
  const resetScroll = () => {
    const element = scrollRef.current
    if (scrollTimer.current !== null) { window.clearTimeout(scrollTimer.current); scrollTimer.current = null }
    if (element === null) return
    element.dataset.scroll = 'off'
    element.style.setProperty('--scroll-shift', '0px')
  }
  const body = (
    <>
      {icon === undefined ? null : <span className={css.icon}>{icon}</span>}
      <span className={css.name} ref={scrollRef} title={titleAttr}>
        <span className={css.nameRun}>
          {title}
          {suffix === undefined ? null : <span className={css.suffix}>{suffix}</span>}
        </span>
      </span>
      {trail === undefined ? null : <span className={css.trail}>{trail}</span>}
    </>
  )
  const dataAttr = dataId === undefined ? {} : { 'data-task-id': dataId }
  const rowRef = useRef<HTMLDivElement>(null)
  const { cardNode, showCard, scheduleHide, cancelHide } = useHoverCard(card, rowRef)
  const scrollProps = {
    onPointerEnter: () => { startScroll(); showCard() },
    onPointerLeave: () => { resetScroll(); scheduleHide() },
    onFocus: startScroll,
    onBlur: resetScroll,
  }
  if (!onClick) return <div className={className} ref={rowRef} {...dataAttr} {...scrollProps}>{body}{cardNode}</div>
  return (
    <div
      className={className}
      ref={rowRef}
      {...dataAttr}
      {...scrollProps}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick()
        }
      }}
    >
      {body}
      {cardNode}
    </div>
  )
}

/** 带气泡的图标按钮：面板里所有 iconButton 都走这里，保证 26px 盒、气泡延迟与无障碍一致。 */
export function IconAction({
  ui, label, icon, onClick, disabled, tone, size = 26,
}: {
  ui?: UiKit
  label: string
  icon: React.ReactNode
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  tone?: 'primary' | 'danger'
  size?: 26
}) {
  const className = [
    css.iconButton,
    tone === 'primary' ? css.iconPrimary : '',
    tone === 'danger' ? css.iconDanger : '',
  ].filter(Boolean).join(' ')
  return (
    <Tip ui={ui} label={label}>
      <button
        type="button"
        className={className}
        style={{ width: size, height: size }}
        disabled={disabled}
        aria-label={label}
        onClick={onClick}
      >
        {icon}
      </button>
    </Tip>
  )
}

/** 一组「标签 + 数字」对，例如「待验收 1　合入 1」。 */
export function Pairs({ items }: { items: { label: string, value: number, tone?: 'err' }[] }) {
  const shown = items.filter((item) => item.value > 0)
  if (shown.length === 0) return null
  return (
    <>
      {shown.map((item) => (
        <span key={item.label} className={css.pair}>
          <span className={css.pairLabel}>{item.label}</span>
          <span
            className={css.pairValue}
            style={item.tone === 'err' ? { color: 'var(--dsw-alias-state-error-primary)' } : undefined}
          >
            {item.value}
          </span>
        </span>
      ))}
    </>
  )
}

/* ── 子面板分组：可折叠、可拖高度 ───────────────────────────────────── */

export interface PaneDef {
  key: string
  title: React.ReactNode
  count?: number
  content: React.ReactNode
  /** 首次布局时折叠。 */
  collapsed?: boolean
  actions?: React.ReactNode
}

const HEAD = 30   // 标题行高度：放得下 26px 图标键（26 + 上下各 2px）
const MIN_BODY = 88

export function SplitGroup({ panes, footer, expandKey, expandSignal }: {
  panes: PaneDef[]
  footer?: React.ReactNode
  /** 需要强制展开的分区 key；配 expandSignal 递增触发。 */
  expandKey?: string
  expandSignal?: number
}) {
  // 标题左侧读数：持久化高度 / 当前高度（px）。只用于观察，不参与布局计算。
  const [sizes, setSizes] = useState<number[]>([])
  const [layoutTick, setLayoutTick] = useState(0)
  const [collapsed, setCollapsed] = useState<boolean[]>(() => panes.map((pane) => pane.collapsed === true))
  const [order, setOrder] = useState<number[]>(() => panes.map((_, index) => index))
  const bodies = useRef<(HTMLDivElement | null)[]>([])
  const panels = useRef<(HTMLElement | null)[]>([])
  const expanded = useRef<Record<number, number>>({})
  const avail = useRef(0)
  const [resizing, setResizing] = useState(-1)
  // 首帧（含切页签回来后的重挂）不播高度过渡，避免面板“飞入”。
  const [instant, setInstant] = useState(true)
  // 排障用读数：存档里这条分区的高度，以及当前分配值（标题行右侧展示）。
  const [savedSizes, setSavedSizes] = useState<Record<string, number>>({})
  // 内容区为滚动条预留的宽度：标题行右侧要补同样一段，功能区才会和列表行右缘对齐
  const [gutter, setGutter] = useState(0)
  const [moving, setMoving] = useState<{ index: number, at: number, x: number, y: number, lineTop: number, box: { left: number, top: number, width: number, height: number } } | null>(null)
  const keys = panes.map((pane) => pane.key).join('|')
  const groupKey = `group:${keys}`
  // 读数初值：groupKey 在上面才定义，只能在挂载后回填一次。
  useEffect(() => {
    setSavedSizes(readPaneLayout(groupKey)?.sizes ?? {})
  }, [groupKey])
  const instantRef = useRef(true)
  const orderRef = useRef(order)
  const sizesRef = useRef(sizes)
  const collapsedRef = useRef(collapsed)
  orderRef.current = order
  sizesRef.current = sizes
  collapsedRef.current = collapsed

  // 分区数量变化（比如选中任务后多出「详情」）时，补齐折叠/高度状态，新分区默认展开。
  useEffect(() => {
    setCollapsed((prev) => (prev.length === panes.length
      ? prev
      : panes.map((pane, index) => prev[index] ?? pane.collapsed === true)))
    setSizes((prev) => (prev.length === panes.length ? prev : []))
    setLayoutTick((value) => value + 1)
  }, [panes.length])

  // 恢复上次的顺序 / 高度比例 / 折叠状态；只恢复一次，之后以用户操作为准。
  const restored = useRef<string | null>(null)
  const pendingSizes = useRef<Record<string, number> | null>(null)
  const pendingTotal = useRef<number | undefined>(undefined)
  // 恢复存档期间不改写存档，也不做过渡：打开面板时直接按记录值落位。
  const restoring = useRef(false)
  // 每块「展开时」的高度。折叠块只占标题行，但它原本占的高度仍然属于它；
  // 存盘要存展开高度，否则「标题行 + 其它块」会小于可用高度，重开就多出空白。
  const remembered = useRef<Record<string, number>>({})
  useEffect(() => {
    if (restored.current === groupKey) return
    restored.current = groupKey
    const saved = readPaneLayout(groupKey)
    if (!saved) return
    const byKey = new Map(panes.map((pane, index) => [pane.key, index]))
    const nextOrder: number[] = []
    for (const key of saved.order) {
      const index = byKey.get(key)
      if (index !== undefined && !nextOrder.includes(index)) nextOrder.push(index)
    }
    for (let index = 0; index < panes.length; index += 1) {
      if (!nextOrder.includes(index)) nextOrder.push(index)
    }
    setOrder(nextOrder)
    setCollapsed(panes.map((pane) => saved.collapsed[pane.key] ?? pane.collapsed === true))
    for (const pane of panes) {
      const value = saved.expanded?.[pane.key] ?? saved.sizes[pane.key]
      if (typeof value === 'number' && value > 0) remembered.current[pane.key] = value
    }
    pendingSizes.current = saved.sizes
    pendingTotal.current = saved.total
    restoring.current = true
    instantRef.current = true
    setInstant(true)
    setLayoutTick((value) => value + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupKey])

  const persist = () => {
    const layout = {
      order: orderRef.current.map((index) => panes[index].key),
      sizes: {} as Record<string, number>,
      collapsed: {} as Record<string, boolean>,
      expanded: { ...remembered.current } as Record<string, number>,
    }
    // 记录**每一块**的像素高度：折叠块记标题行高，展开块记实际高度。
    // 高度从 DOM 读，避免 state 还没提交时记到旧值。
    // 记录**当前渲染高度**：折叠块就是标题行 30，这样各块记录之和才等于可用高度。
    // 折叠前的高度只留在 remembered 里，供本次会话内再次展开使用，不进存档。
    const heights = panes.map((pane, index) => {
      const node = panels.current[index]
      const measured = node === undefined || node === null ? 0 : node.getBoundingClientRect().height
      if (collapsedRef.current[index] !== true && measured > 0) remembered.current[pane.key] = measured
      return measured
    })
    let total = 0
    panes.forEach((pane, index) => {
      const shut = collapsedRef.current[index] === true
      layout.collapsed[pane.key] = shut
      // 展开块现场量 DOM（state 可能滞后），折叠块用记住的展开高度。
      const node = panels.current[index]
      const measured = node === undefined || node === null ? 0 : node.getBoundingClientRect().height
      const live = measured > 0 ? measured : heights[index] ?? 0
      const height = Math.round(live > 0 ? live : 0)
      if (height > 0) {
        layout.sizes[pane.key] = height
        total += height
      }
    })
    layout.total = total
    writePaneLayout(groupKey, layout)
    setSavedSizes(layout.sizes)
  }


  // 排障用：把每块「记录 / 当前 / 是否折叠」和面板可用高度打到控制台。
  // 过滤 `[dev-flow] layout` 即可，正式使用时不影响任何逻辑。
  const logLayout = (next: number[], available: number, source: 'restore' | 'content' | 'update') => {
    const rows = panes.map((pane, index) => ({
      key: pane.key,
      record: savedSizes[pane.key] ?? null,
      current: next[index] ?? 0,
      collapsed: collapsedRef.current[index] === true,
    }))
    const sum = next.reduce((total, value) => total + value, 0)
    // 用 console.log：console.debug 属于 Verbose 级别，Chrome 默认面板不显示。
    console.log('[dev-flow] layout', groupKey, {
      source,
      available,
      sum,
      gap: available - sum,
      panes: rows,
    })
  }

  // 标题右侧读数（记录 / 当前）一变就打一条日志：包括折叠、拖动、写盘完成。
  const logged = useRef('')
  const logTimer = useRef<number | null>(null)

  // 排障用：把每块「记录 / 当前 / 是否折叠」和面板可用高度打到控制台。
  // 过滤 `[dev-flow] layout` 即可；连续变化（拖动分隔条）只打最后一条。
  const logLayout = (next: number[], available: number, source: 'restore' | 'content' | 'update') => {
    const rows = panes.map((pane, index) => ({
      key: pane.key,
      record: savedSizes[pane.key] ?? null,
      current: next[index] ?? 0,
      collapsed: collapsedRef.current[index] === true,
    }))
    const sum = next.reduce((total, value) => total + value, 0)
    const signature = JSON.stringify({ available, rows })
    if (signature === logged.current) return
    logged.current = signature
    // 防抖：拖动时每帧都会重排，等手停下来再打一条。
    if (logTimer.current !== null) window.clearTimeout(logTimer.current)
    logTimer.current = window.setTimeout(() => {
      logTimer.current = null
      // 用 console.log：console.debug 属于 Verbose 级别，Chrome 默认面板不显示。
      console.log('[dev-flow] layout', groupKey, {
        source,
        available,
        sum,
        gap: available - sum,
        panes: rows,
      })
    }, 160)
  }

  useEffect(() => {
    if (sizes.length !== panes.length) return
    const signature = JSON.stringify({
      saved: savedSizes,
      sizes,
      collapsed,
      available: avail.current,
    })
    if (signature === logged.current) return
    logged.current = signature
    logLayout(sizes, avail.current, 'update')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSizes, sizes, collapsed])

  useLayoutEffect(() => {
    const host = panels.current[order[0]]?.parentElement
    if (!host) return
    // 等一帧再量：字体与图标就位后 scrollHeight 才稳定，避免首帧算出偏小的高度
    const frame = requestAnimationFrame(() => {
      avail.current = host.clientHeight
      const firstBody = bodies.current[0]
      if (firstBody !== undefined && firstBody !== null) {
        const gap = firstBody.offsetWidth - firstBody.clientWidth
        if (gap > 0 && gap !== gutter) setGutter(gap)
      }
      if (instantRef.current) {
        instantRef.current = false
        requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)))
      }
      const content = panes.map((_, index) => {
        if (collapsed[index]) return HEAD
        const inner = bodies.current[index]?.scrollHeight ?? 0
        const raw = HEAD + inner
        return Math.max(HEAD + 20, raw > HEAD + 76 ? Math.ceil(raw / 38) * 38 : raw)
      })
      // 有存档就按存档的像素高度铺，再用自适应收口（缩放一律不做）。
      const saved = pendingSizes.current
      if (saved) {
        pendingSizes.current = null
        pendingTotal.current = undefined
        // 记录的是像素高度，恢复时**原样使用**：只有装不下才削，装得下就补尾部，
        // 这样同一窗口尺寸下重新打开与关闭前完全一致。
        const next = panes.map((pane, index) => {
          if (collapsed[index]) return HEAD
          const raw = saved[pane.key]
          if (typeof raw !== 'number' || raw <= 0) return content[index]
          return Math.max(HEAD + 20, Math.round(raw))
        })
        let excess = next.reduce((sum, value) => sum + value, 0) - avail.current
        while (excess > 0.5) {
          let widest = -1
          let room = 0
          for (let index = 0; index < next.length; index += 1) {
            const spare = next[index] - (HEAD + 20)
            if (!collapsed[index] && spare > room) { room = spare; widest = index }
          }
          if (widest < 0 || room <= 0) break
          const cut = Math.min(room, excess)
          next[widest] -= cut
          excess -= cut
        }
        // 恢复出来的总和可能小于可用高度（折叠块只算标题行、或记录总高大于当前）：
        // 余量给最后一个展开分区，别留成底部空白。
        const used = next.reduce((sum, value) => sum + value, 0)
        // 按记录值铺完再用「自适应」收口：多出来的给最后一个展开分区，
        // 不足的由上面的削减循环从最高块往下让——不按比例缩放。
        const openOrderSaved = order.filter((index) => collapsed[index] !== true)
        const tailSaved = openOrderSaved[openOrderSaved.length - 1]
        if (tailSaved !== undefined && avail.current - used > 0.5) {
          next[tailSaved] += avail.current - used
        }
        panes.forEach((pane, index) => {
          if (collapsed[index] !== true && next[index] > HEAD) remembered.current[pane.key] = next[index]
        })
        logLayout(next, avail.current, 'restore')
        setSizes(next)
        return
      }
      const total = content.reduce((sum, value) => sum + value, 0)
      const openOrder = order.filter((index) => collapsed[index] !== true)
      const tailIndex = openOrder[openOrder.length - 1]
      if (total <= avail.current) {
        // 装得下：每块按内容量高，剩余高度明确给最后一个展开分区，别依赖 flex-grow 去猜。
        const next = content.slice()
        for (let index = 0; index < next.length; index += 1) {
          if (collapsed[index] === true) next[index] = HEAD
        }
        const open = next.reduce((sum, value, index) => (collapsed[index] ? sum : sum + value), 0)
        if (tailIndex !== undefined && collapsed[tailIndex] !== true) {
          next[tailIndex] += Math.max(0, avail.current - open)
        }
        logLayout(next, avail.current, 'content')
        setSizes(next)
        return
      }
      let remain = avail.current
      const next = content.slice()
      for (let k = 0; k < order.length; k += 1) {
        const index = order[k]
        if (index === tailIndex) next[index] = Math.max(HEAD + 20, remain)
        else if (collapsed[index] === true) next[index] = HEAD
        else next[index] = Math.max(HEAD + MIN_BODY, Math.floor((avail.current * content[index]) / total / 38) * 38)
        remain -= next[index]
      }
      logLayout(next, avail.current, 'content')
      // 兜底：夹完之后若仍然超出可用高度，从最高的分区往下削，保证整组不会把外层撑出滚动条。
      let excess = next.reduce((sum, value) => sum + value, 0) - avail.current
      while (excess > 0.5) {
        let widest = -1
        let room = 0
        for (let k = 0; k < next.length; k += 1) {
          const spare = next[k] - (HEAD + (collapsed[k] ? 0 : 20))
          if (spare > room) { room = spare; widest = k }
        }
        if (widest < 0 || room <= 0) break
        const cut = Math.min(room, excess)
        next[widest] -= cut
        excess -= cut
      }
      setSizes(next)
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, layoutTick])

  const floorOf = (index: number) => HEAD + (collapsed[index] ? 0 : MIN_BODY)

  /**
   * 折叠/展开时，被点的这一块自己的顶边不动。
   * 收起：让出的高度给最下方一个展开的分区。
   * 展开：先吃留白，不够则「由下到上」缩下方的展开分区，最后才向上借。
   */
  const toggle = (index: number) => {
    restoring.current = false
    if (collapsed[index] !== true && sizes[index] > HEAD) {
      remembered.current[panes[index].key] = sizes[index]
    }
    const closing = collapsed[index] !== true
    setSizes((prev) => {
      if (prev.length !== panes.length) return prev
      const next = [...prev]
      if (closing) {
        expanded.current[index] = prev[index]
        const freed = Math.max(0, prev[index] - HEAD)
        next[index] = HEAD
        // 收起的空间交给「最下方一个展开的分区」，避免下方留出空白。
        const open = order.filter((at) => at !== index && collapsed[at] !== true)
        const target = open[open.length - 1]
        if (target !== undefined) next[target] += freed
        return next
      }
      // 展开后如果它是**唯一展开的分区**，直接把剩余高度全给它，不留空白。
      const othersOpen = order.filter((at) => at !== index && collapsed[at] !== true)
      if (othersOpen.length === 0 && avail.current > 0) {
        const used = order.reduce((sum, at) => sum + (at === index ? 0 : HEAD), 0)
        next[index] = Math.max(HEAD + MIN_BODY, avail.current - used)
        expanded.current[index] = next[index]
        return next
      }
      let need = (expanded.current[index] ?? HEAD + 140) - HEAD
      next[index] = HEAD
      const spare = Math.max(0, avail.current - prev.reduce((sum, value) => sum + value, 0))
      const fromSpare = Math.min(need, spare)
      next[index] += fromSpare
      need -= fromSpare
      // 展开要占地：先由下到上缩下方的自适应分区（最下面的先缩），
      // 不够再向上由近到远缩上方的。折叠块固定标题行高，借不出来，跳过。
      const position = order.indexOf(index)
      const below = order.slice(position + 1).reverse()
      const above = order.slice(0, position).reverse()
      for (const neighbour of [...below, ...above]) {
        if (need <= 0) break
        if (neighbour === undefined || collapsed[neighbour] === true) continue
        const take = Math.min(need, Math.max(0, next[neighbour] - floorOf(neighbour)))
        next[neighbour] -= take
        next[index] += take
        need -= take
      }
      return next
    })
    setCollapsed((prev) => prev.map((value, at) => (at === index ? !value : value)))
    // 折叠/展开有 180ms 的高度过渡：等过渡结束再量，否则记到的是中途高度。
    window.setTimeout(persist, 240)
  }

  // 页签切换只切可见性：从隐藏变为可见时容器高度会从 0 变回来，需要重新分配一次。
  useEffect(() => {
    const host = panels.current[order[0]]?.parentElement
    if (host === undefined || host === null) return
    const observer = new ResizeObserver(() => {
      const height = host.clientHeight
      if (height > 0 && Math.abs(height - avail.current) > 1) {
        // 从「不可见」变为「可见」（切页签、重开面板）时，这一次重排是首帧，
        // 必须无过渡：否则会看到分区从旧高度撑开的动画。
        if (avail.current === 0) {
          instantRef.current = true
          setInstant(true)
        }
        avail.current = height
        setLayoutTick((value) => value + 1)
      } else if (height === 0) {
        // 页面被 hidden 掉：记下「当前不可见」，下次可见时按首帧处理。
        avail.current = 0
      }
    })
    observer.observe(host)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panes.length])

  // 高度一变（折叠、展开、拖拽、被相邻块挤压）立刻按分配值记录一次，
  // 再在 180ms 过渡结束后按 DOM 实测校准一次。
  useEffect(() => {
    if (restoring.current) return undefined
    if (sizes.length === panes.length) {
      const layout = {
        order: orderRef.current.map((index) => panes[index].key),
        sizes: {} as Record<string, number>,
        collapsed: {} as Record<string, boolean>,
      }
      let total = 0
      panes.forEach((pane, index) => {
        const shut = collapsed[index] === true
        layout.collapsed[pane.key] = shut
        const height = Math.round(shut ? HEAD : sizes[index] ?? 0)
        if (height > 0) {
          layout.sizes[pane.key] = height
          total += height
        }
      })
      layout.total = total
      writePaneLayout(groupKey, layout)
    }
    const timer = window.setTimeout(persist, 260)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizes])

  // 折叠状态一变（不论从哪条路径：标题、箭头、外部展开），等过渡结束再重存一次。
  // toggle 里的定时器只覆盖“点箭头”这一条路径，这里兜住其余入口。
  useEffect(() => {
    if (restoring.current) return undefined
    const timer = window.setTimeout(persist, 260)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed])

  // 外部要求展开某块（点任务打开详情）：只有它当前是收起时才动，已经展开就什么都不做。
  useEffect(() => {
    if (expandSignal === undefined || expandSignal === 0 || expandKey === undefined) return
    const index = panes.findIndex((pane) => pane.key === expandKey)
    if (index < 0 || collapsed[index] !== true) return
    toggle(index)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandSignal, expandKey])

  const floorOfRef = (index: number) => HEAD + (collapsedRef.current[index] ? 0 : MIN_BODY)

  // 上方（顺序上更靠前）是否还有展开的分区：有才允许拖这条分隔条。
  const hasExpandedAbove = (position: number) => {
    for (let i = position - 1; i >= 0; i -= 1) {
      if (collapsed[view[i]] !== true) return true
    }
    return false
  }

  const beginResize = (top: number, bottom: number, event: React.PointerEvent) => {
    restoring.current = false
    if (event.button !== 0) return
    event.preventDefault()
    const snapshot = [...sizesRef.current]
    if (snapshot.length !== panes.length) return
    // 窗口/侧栏尺寸可能刚变过，拖动前重新量一次可用高度，夹取才准。
    const host = panels.current[orderRef.current[0]]?.parentElement
    if (host) avail.current = host.clientHeight
    // 上侧可能是折叠块：沿顺序往上找到最近的展开块，与它交换高度；中间的折叠块保持 24px 不动。
    const order = orderRef.current
    const at = order.indexOf(top)
    let anchor = -1
    // 从 top 自己开始往上找：紧邻的上一块若是展开就直接和它交换；
    // 否则跨过中间的折叠块，找最近的展开块（折叠块保持 24px 不动）。
    for (let i = at; i >= 0; i -= 1) {
      if (collapsed[order[i]] !== true) { anchor = order[i]; break }
    }
    if (anchor < 0 || anchor === bottom) return
    const startY = event.clientY
    // 用「下方那一块」的索引标记正在拖的分隔条：它唯一，不会让相邻的条一起亮。
    setResizing(bottom)
    top = anchor
    document.body.classList.add('df-resizing')
    const onMove = (moveEvent: PointerEvent) => {
      const total = snapshot[top] + snapshot[bottom]
      const delta = moveEvent.clientY - startY
      // 上下各留最小高度；另外不能超过容器可用高度（否则末块会被压出可视区、看起来「盖住」前一块）。
      const others = snapshot.reduce((sum, value, index) => (index === top || index === bottom ? sum : sum + value), 0)
      const room = Math.max(floorOfRef(top), avail.current - others - floorOfRef(bottom))
      const size = Math.min(Math.max(snapshot[top] + delta, floorOfRef(top)), Math.min(total - floorOfRef(bottom), room))
      setSizes((prev) => {
        if (prev.length !== snapshot.length) return prev
        const next = [...prev]
        next[top] = size
        next[bottom] = total - size
        return next
      })
    }
    const onUp = () => {
      setResizing(-1)
      document.body.classList.remove('df-resizing')
      requestAnimationFrame(persist)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  /**
   * 拖动标题 = 移动分区（VS Code 的 drag view）。
   * 拖动中：源块变淡、跟随指针画一个标题浮层、在落点画插入线；松手才真重排；Esc 取消。
   */
  /**
   * 拖动标题 = 移动分区（VS Code 的拖视图）。
   * 拖动期间**不动真实布局**：源块标记为「已拿起」、指针跟随标题浮层、落点画插入线；
   * 松手才重排（Esc / pointercancel 取消）。
   */
  const beginMove = (index: number, event: React.PointerEvent) => {
    restoring.current = false
    if (event.button !== 0) return
    // 标题右侧功能区里的按钮属于操作，不是「标题」：按在它们上面不折叠、也不起拖
    if ((event.target as HTMLElement | null)?.closest('[data-pane-actions]') !== null) return
    const button = event.currentTarget as HTMLElement
    const startY = event.clientY
    let moved = false
    // 落点与插入线都按真实 DOM 矩形算：折叠块高度、沉底留白、过渡动画期间都不会算错。
    const locate = (y: number): { at: number, top: number } => {
      const keys = orderRef.current
      const host = panels.current[keys[0]]?.parentElement
      if (!host) return { at: keys.indexOf(index), top: 0 }
      const hostRect = host.getBoundingClientRect()
      let at = keys.length
      for (let position = 0; position < keys.length; position += 1) {
        const rect = panels.current[keys[position]]?.getBoundingClientRect()
        if (rect === undefined) continue
        if (y < rect.top + rect.height / 2) { at = position; break }
      }
      const anchorRect = at < keys.length
        ? panels.current[keys[at]]?.getBoundingClientRect()
        : panels.current[keys[keys.length - 1]]?.getBoundingClientRect()
      const raw = at < keys.length
        ? (anchorRect?.top ?? hostRect.top)
        : (anchorRect?.bottom ?? hostRect.bottom)
      const top = Math.max(hostRect.top, Math.min(raw, hostRect.bottom - 2))
      return { at, top }
    }
    const slotAt = (y: number): number => locate(y).at
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('df-dragging')
      setMoving(null)
    }
    const onMove = (moveEvent: PointerEvent) => {
      if (!moved && Math.abs(moveEvent.clientY - startY) < 4) return
      if (!moved) {
        moved = true
        document.body.classList.add('df-dragging')
        // 拖动开始：立刻收起已经弹出的任务气泡，别跟着一起飘
        window.dispatchEvent(new CustomEvent('dev-flow:dragstart'))
      }
      const host = panels.current[orderRef.current[0]]?.parentElement
      const rect = host?.getBoundingClientRect()
      const spot = locate(moveEvent.clientY)
      setMoving({
        index,
        at: spot.at,
        x: moveEvent.clientX,
        y: moveEvent.clientY,
        lineTop: spot.top,
        box: rect
          ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
          : { left: 0, top: 0, width: 0, height: 0 },
      })
    }
    const onUp = (upEvent: PointerEvent) => {
      stop()
      if (!moved) {
        // 没移动就是一次点击：折叠/展开；随后主动失焦，避免留下宿主的焦点描边
        toggle(index)
        button.blur()
        return
      }
      const at = slotAt(upEvent.clientY)
      setOrder((prev) => {
        const position = prev.indexOf(index)
        if (position < 0) return prev
        let to = at
        if (to > position) to -= 1
        to = Math.max(0, Math.min(prev.length - 1, to))
        if (to === position) return prev
        const next = [...prev]
        next.splice(position, 1)
        next.splice(to, 0, index)
        return next
      })
      requestAnimationFrame(persist)
    }
    const onCancel = () => stop()
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') stop()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey)
  }

  // 顺序固定：收起只改变高度，不改变分区在列表里的位置。
  const view = order
  // 「沉底」：最后一个展开分区之后若还有折叠块，把剩余空间全部塞在它们上面，
  // 让这些折叠块贴着组底（没有剩余空间时也没副作用）。
  const lastOpenPosition = (() => {
    for (let position = view.length - 1; position >= 0; position -= 1) {
      if (collapsed[view[position]] !== true) return position
    }
    return -1
  })()
  // 只有「还有展开块、且它后面还有折叠块」时才沉底；
  // 全部收起时反过来——所有标题置顶整齐排列。
  const sinkPosition = lastOpenPosition >= 0 && lastOpenPosition < view.length - 1
    ? lastOpenPosition + 1
    : -1

  return (
    <div
      className={`${css.group} ${instant ? css.groupInstant : ''} ${resizing >= 0 ? css.groupResizing : ''} ${moving === null ? '' : css.groupMoving}`}
      style={{ '--df-gutter': `${gutter}px` } as React.CSSProperties}
    >
      {moving === null ? null : (
        // fixed 覆盖层：不受分区 overflow / 层叠影响，永远压在面板和拖动浮层之上。
        <span
          className={css.dropLine}
          style={{
            top: moving.lineTop,
            left: moving.box.left + 4,
            width: Math.max(0, moving.box.width - 8),
          }}
          aria-hidden="true"
        />
      )}
      {moving === null ? null : (
        <span
          className={css.dragGhost}
          style={(() => {
            // 浮层放在光标右上角：左下角与光标重合（紧贴、不遮挡指针下方内容）。
            // 靠右缘时水平翻转（右边缘仍贴光标），靠上缘时改为压在光标下方。
            const flipX = moving.x > (window.innerWidth - 264)
            const nearTop = moving.y < 32
            const height = 26
            return {
              top: nearTop ? moving.y + 6 : moving.y - height,
              left: moving.x,
              transform: flipX ? 'translateX(-100%)' : undefined,
            }
          })()}
          aria-hidden="true"
        >
          {/* 浮层照搬分区标题：标题 + 计数 + 折叠箭头，看起来就是被拿起来的那一整条 */}
          <span className={css.dragGhostTitle}>{panes[moving.index]?.title ?? ''}</span>
          {panes[moving.index]?.count === undefined ? null : (
            <span className={css.dragGhostCount}>{panes[moving.index]?.count}</span>
          )}
          <span className={`${css.panelChev} ${collapsed[moving.index] !== true ? css.panelChevOpen : ''}`}>{Chevron()}</span>
        </span>
      )}
      {view.map((index, position) => {
        const pane = panes[index]
        const isCollapsed = collapsed[index] === true
        const size = sizes[index]
        const style: React.CSSProperties = size === undefined
          ? { flex: '1 1 0' }
          : {
            // 高度全部由 sizes 显式决定：不再用 flex-grow 抢空间，
            // 否则控件实际高度会和 sizes 记的值对不上，下一次拖拽就跳。
            flexBasis: isCollapsed ? HEAD : size,
            flexGrow: 0,
            flexShrink: 0,
            // 尾部折叠块沉底：多余高度留在它上方。
            marginTop: position === sinkPosition ? 'auto' : undefined,
          }
        return (
          <section
            key={pane.key}
            className={`${css.panel} ${isCollapsed ? css.panelCollapsed : css.panelOpen} ${moving?.index === index ? css.panelMoving : ''}`}
            style={style}
            ref={(node) => { panels.current[index] = node }}
          >
            {position > 0 && !isCollapsed && hasExpandedAbove(position) && (
              <div
                className={`${css.grip} ${resizing === index ? css.gripActive : ''}`}
                role="separator"
                aria-orientation="horizontal"
                aria-label="拖动调整高度，双击折叠"
                title="拖动调整高度，双击折叠"
                onPointerDown={(event) => beginResize(view[position - 1], index, event)}
                onDoubleClick={() => toggle(index)}
              />
            )}
            <button
              type="button"
              className={css.panelHead}
              aria-expanded={!isCollapsed}
              onPointerDown={(event) => beginMove(index, event)}
            >
              <span className={css.panelChev}>{Chevron()}</span>
              <span className={css.panelTitle}>{pane.title}</span>
              {pane.count === undefined ? null : <span className={css.panelCount}>{pane.count}</span>}
              <span className={css.panelDebug}>
                记录 {Math.round(savedSizes[pane.key] ?? 0)} / 当前 {Math.round(sizes[index] ?? 0)}
              </span>
              <span className={css.panelTail} data-pane-actions>{pane.actions}</span>
            </button>
            <div
              className={css.panelBody}
              ref={(node) => { bodies.current[index] = node }}
              // 拖动分区期间屏蔽内部交互：行 hover、悬停卡片、按钮都不会被触发
              style={moving === null ? undefined : { pointerEvents: 'none' }}
            >
              {pane.content}
            </div>
          </section>
        )
      })}
      {footer}
    </div>
  )
}

/** 错误边界：页面里任何一处抛错都只在本面板内显示一行提示，不白屏。 */
export class Boundary extends React.Component<{ children?: React.ReactNode }, { message: string | null }> {
  state = { message: null as string | null }

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) }
  }

  render() {
    if (this.state.message !== null) {
      return (
        <div className={css.empty}>
          <p className={css.emptyText}>{this.state.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * 提醒条：详情里的警告之类「不是字段、但必须看见」的信息。
 * 浅底 + 0.5px 描边 + 左侧状态色图标，每条一行。
 */
export function Alert({ items, tone = 'warn' }: { items: string[], tone?: 'warn' | 'err' }) {
  if (items.length === 0) return null
  const color = tone === 'err'
    ? 'var(--dsw-alias-state-error-primary)'
    : 'var(--dsw-alias-state-warn-primary)'
  return (
    <div className={css.alert} role="status" style={{ color }}>
      <span className={css.alertIcon}>{IconWarning()}</span>
      <span className={css.alertBody}>
        {items.map((item, index) => (
          <span key={`${index}:${item}`} className={css.alertLine}>{item}</span>
        ))}
      </span>
    </div>
  )
}

/** 缺省占位：一个细线图标 + 一句说明，整体居中。 */
export type ToastTone = 'error' | 'success' | 'info'
export interface ToastMessage { id: number, text: string, tone: ToastTone }

let toastSeq = 0
const toastSubscribers = new Set<(message: ToastMessage) => void>()

/** 面板右上角的短提示：同一时刻只留一条，后来的顶掉前面的。 */
export function notify(text: string, tone: ToastTone = 'error') {
  if (text === '') return
  const message: ToastMessage = { id: ++toastSeq, text, tone }
  for (const push of toastSubscribers) push(message)
}

/** 挂一次即可；不占布局，固定在面板右上角。 */
const TOAST_LIFETIME = 2600
const TOAST_EXIT = 180
const TOAST_STACK = 3

interface ToastItem extends ToastMessage { closing: boolean }

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])
  const itemsRef = useRef<ToastItem[]>([])
  const timers = useRef(new Map<number, number[]>())

  useEffect(() => {
    const sync = (next: ToastItem[]) => {
      itemsRef.current = next
      setItems(next)
    }
    const clear = (id: number) => {
      const handles = timers.current.get(id) ?? []
      for (const handle of handles) window.clearTimeout(handle)
      timers.current.delete(id)
    }
    const schedule = (id: number) => {
      clear(id)
      const hide = window.setTimeout(() => {
        sync(itemsRef.current.map((item) => (item.id === id ? { ...item, closing: true } : item)))
        const drop = window.setTimeout(() => {
          sync(itemsRef.current.filter((item) => item.id !== id))
          timers.current.delete(id)
        }, TOAST_EXIT)
        timers.current.set(id, [drop])
      }, TOAST_LIFETIME)
      timers.current.set(id, [hide])
    }

    const push = (message: ToastMessage) => {
      // 同一条（同文案同语气）已经在屏幕上：不新增、只把它的倒计时重新开始。
      const same = itemsRef.current.find((item) => item.text === message.text && item.tone === message.tone)
      if (same) {
        schedule(same.id)
        sync(itemsRef.current.map((item) => (item.id === same.id ? { ...item, closing: false } : item)))
        return
      }
      const next = [...itemsRef.current, { ...message, closing: false }]
      while (next.length > TOAST_STACK) {
        const oldest = next.shift()
        if (oldest) clear(oldest.id)
      }
      sync(next)
      schedule(message.id)
    }

    toastSubscribers.add(push)
    return () => {
      toastSubscribers.delete(push)
      for (const id of [...timers.current.keys()]) clear(id)
    }
  }, [])

  if (items.length === 0) return null
  return (
    <div className={css.toasts}>
      {items.map((item) => (
        <div key={item.id} className={css.toast} data-tone={item.tone} data-closing={item.closing ? 'true' : undefined} role="status">
          <span className={css.toastIcon}>
            {item.tone === 'error' ? <IconCircleX /> : item.tone === 'success' ? <IconCircleCheck /> : <span className={css.toastDot} />}
          </span>
          <span className={css.toastText}>{item.text}</span>
        </div>
      ))}
    </div>
  )
}

export function Empty({ icon, text }: { icon?: React.ReactNode, text: React.ReactNode }) {
  return (
    <div className={css.empty}>
      <span className={css.emptyIcon}>{icon ?? IconTray()}</span>
      <span>{text}</span>
    </div>
  )
}

/* ── 细线图标（16 viewBox / 1px / 圆头） ─────────────────────────── */

function Svg({ children, size = 16, viewBox = '0 0 16 16', strokeWidth = 1 }: {
  children: React.ReactNode
  size?: number
  viewBox?: string
  strokeWidth?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/** 可点的展开/收起热区：24×24，悬停有底色，图标在热区里居中。 */
export function Disclosure({ open, onToggle, label }: { open: boolean, onToggle: () => void, label: string }) {
  return (
    <button
      type="button"
      className={css.disclosure}
      aria-label={label}
      aria-expanded={open}
      title={label}
      onClick={(event) => { event.stopPropagation(); onToggle() }}
      onPointerDown={(event) => { event.stopPropagation() }}
    >
      <span className={open ? css.disclosureOpen : css.disclosureClosed}>{Chevron()}</span>
    </button>
  )
}

/** 展开/收起箭头：Lucide `chevron-right`，默认向右，展开时转 90° 朝下。 */
export function Chevron() {
  return <Svg size={14} viewBox="0 0 24 24" strokeWidth={1.5}><path d="m9 18 6-6-6-6" /></Svg>
}

/**
 * 开发任务：Lucide `file-code`。
 * 这三枚 Lucide 图标都用 24 viewBox、stroke-width 1.5、18px 渲染（实际线宽约 1.13px）。
 */
export function IconDevTask() {
  return (
    <Svg size={18} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <path d="M14 2v5a1 1 0 0 0 1 1h5" />
      <path d="M10 12.5 8 15l2 2.5" />
      <path d="m14 12.5 2 2.5-2 2.5" />
    </Svg>
  )
}

/** 验收任务：Lucide `search-code`（放大镜 + 镜片里的尖括号）。 */
export function IconAcceptTask() {
  return (
    <Svg size={18} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="m13 13.5 2-2.5-2-2.5" />
      <path d="m21 21-4.3-4.3" />
      <path d="M9 8.5 7 11l2 2.5" />
      <circle cx="11" cy="11" r="8" />
    </Svg>
  )
}

/** 仓库 / 项目：Lucide `folder-code`（文件夹 + 尖括号）。 */
export function IconRepo() {
  return (
    <Svg size={18} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M10 10.5 8 13l2 2.5" />
      <path d="m14 10.5 2 2.5-2 2.5" />
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />
    </Svg>
  )
}

/** 子代理：Lucide `bot`。 */
export function IconAgent() {
  return (
    <Svg size={18} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M12 8V4H8" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
      <path d="M4 8h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2" />
    </Svg>
  )
}

export function IconChat() {
  return (
    <Svg>
      <path d="M3.6 5.2a1.6 1.6 0 0 1 1.6-1.6h5.6a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6H7l-2.6 2v-2H5.2a1.6 1.6 0 0 1-1.6-1.6Z" />
    </Svg>
  )
}

/** 空态用的托盘：两层弧 + 一条底边。 */
export function IconTray() {
  return (
    <Svg size={28}>
      <path d="M3.2 9.2h2.6l1.2 2h4l1.2-2h2.6" />
      <path d="M3.2 9.2 5 4.9A1.4 1.4 0 0 1 6.3 4h5.4a1.4 1.4 0 0 1 1.3.9l1.8 4.3v4.2a1.4 1.4 0 0 1-1.4 1.4H4.6a1.4 1.4 0 0 1-1.4-1.4Z" />
    </Svg>
  )
}

/** 勾选：Lucide `check`。 */
export function IconCheck({ size = 16 }: { size?: number }) {
  return <Svg size={size} viewBox="0 0 24 24" strokeWidth={1.5}><path d="M20 6 9 17l-5-5" /></Svg>
}

/** 发起验收：Lucide `badge-check`。 */
export function IconBadgeCheck() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
      <path d="m16 9-5.5 5.5L8 12" />
    </Svg>
  )
}

/** 删除：Lucide `trash-2`。 */
export function IconTrash() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </Svg>
  )
}

/** 图标键的气泡：宿主用 `<Tooltip label side="bottom">` 包按钮，这里保持一致。 */
export function Tip({ ui, label, children }: {
  ui?: UiKit
  label: string
  children: React.ReactElement
}) {
  if (ui?.Tooltip === undefined) return cloneElement(children, { title: label })
  const Component = ui.Tooltip
  return <Component label={label} side="bottom" delayMs={400}>{children}</Component>
}

/** 暂停：Lucide `circle-pause`。 */
export function IconPause() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="M10 15V9" />
      <path d="M14 15V9" />
    </Svg>
  )
}

/** 继续：Lucide `circle-play`。 */
export function IconPlay() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="m10 8 6 4-6 4Z" />
    </Svg>
  )
}

/** 停止：Lucide `square`。 */
export function IconStop() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </Svg>
  )
}

/** 禁用删除：Lucide `trash-off`。 */
export function IconTrashOff() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M10 11v6" />
      <path d="M14 17v-3" />
      <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-1.576.768" />
      <path d="M19 6v7.344" />
      <path d="m2 2 20 20" />
      <path d="M21 6h-9.344" />
      <path d="M3 6h3" />
      <path d="M5 6v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1" />
    </Svg>
  )
}

/** 通过：Lucide `circle-check`。 */
export function IconCircleCheck() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="m16 9-5.5 5.5L8 12" />
    </Svg>
  )
}

/** 不通过：Lucide `circle-x`。 */
export function IconCircleX() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </Svg>
  )
}

/** 取消选择：Lucide `x`。 */
export function IconCancel() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Svg>
  )
}

/** 全选：Lucide `list-checks`。 */
export function IconSelectAll() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="m3 17 2 2 4-4" />
      <path d="m3 7 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </Svg>
  )
}

/** 警告：Lucide `triangle-alert`。 */
export function IconWarning() {
  return (
    <Svg size={16} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Svg>
  )
}

/** 调度：Lucide `list-checks`（队列 + 已派发）。 */
/** 调度：Lucide `layers-2`。 */
/** git-merge：合入基线（Lucide 同形，24 viewBox / 1.5） */
export function IconMerge({ size = 16 }: IconProps = {}) {
  return (
    <Svg size={size} viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M6 21V9a9 9 0 0 0 9 9" />
    </Svg>
  )
}

export function IconSchedule() {
  return (
    <Svg size={18} viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z" />
      <path d="m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845" />
    </Svg>
  )
}

/** 刷新：Lucide `refresh-cw`。 */
export function IconRefresh() {
  return (
    <Svg viewBox="0 0 24 24" strokeWidth={1.5}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </Svg>
  )
}
