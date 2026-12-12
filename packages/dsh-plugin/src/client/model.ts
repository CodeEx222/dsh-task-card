/**
 * Client 纯模型层：样式/状态/性质元数据 + 可单测的派生函数。
 *
 * 这一层不碰 React、不碰网络；`index.tsx` 与自检都从这里取语义。
 * 颜色纪律：只引用 DSH 主题 token，派生色用 `color-mix` 与主题 base 混合。
 */
import type { CardSnapshot, StepNodeSnapshot, TaskCardSnapshot } from '../shared/protocol.js'

/* ───────────────────────────── 主题与样式 ───────────────────────────── */

export const COLOR = {
  bg: 'var(--dsw-alias-bg-base)',
  layer1: 'var(--dsw-alias-bg-layer-1)',
  layer2: 'var(--dsw-alias-bg-layer-2)',
  card: 'var(--dsw-alias-card-fill)',
  cardHover: 'var(--dsw-alias-card-fill-hover)',
  text: 'var(--dsw-alias-label-primary)',
  secondary: 'var(--dsw-alias-label-secondary)',
  tertiary: 'var(--dsw-alias-label-tertiary)',
  border: 'var(--dsw-alias-border-l3)',
  borderSoft: 'var(--dsw-alias-border-l2)',
  hover: 'var(--dsw-alias-interactive-bg-hover)',
  brand: 'var(--dsw-alias-brand-primary)',
  business: 'var(--dsw-alias-state-business-primary)',
  success: 'var(--dsw-alias-state-success-primary)',
  done: 'var(--dsw-alias-state-done-primary)',
  warn: 'var(--dsw-alias-state-warn-primary)',
  error: 'var(--dsw-alias-state-error-primary)',
  idle: 'var(--dsw-alias-state-idle-primary)',
  link: 'var(--dsw-alias-link)',
  chartTools: 'var(--dsw-alias-chart-tools)',
  overlay: 'var(--dsw-alias-bg-overlay)',
  /** 彩色填充上的文字（两种主题都是白）：配 state-* 这类彩色底，不要配 brand-primary。 */
  onColor: 'var(--dsw-alias-label-on-color)',
} as const

/** 主题色与 base 混合（浅色底）；pct 越大越接近原色。 */
export function tint(color: string, pct: number): string {
  return `color-mix(in srgb, ${color} ${pct}%, var(--dsw-alias-bg-base))`
}

/** 主题色与透明混合（描边/底色）。 */
export function alpha(color: string, pct: number): string {
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`
}

/** 两个主题色混合，生成新的可辨识色相（仍不离开主题 token）。 */
export function mix(first: string, second: string, firstPct = 50): string {
  return `color-mix(in srgb, ${first} ${firstPct}%, ${second})`
}

/** 用户可调的“色彩强度”：0–100，映射到 0–35% 的底色混合比例。 */
export const DEFAULT_COLOR_STRENGTH = 75
export const COLOR_STRENGTH_KEY = 'dsh.task-card.colorStrength'

export function clampColorStrength(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function colorTintPercent(strength: number): number {
  return Math.round(clampColorStrength(strength) * 0.35)
}

export function loadColorStrength(): number {
  try {
    const raw = localStorage.getItem(COLOR_STRENGTH_KEY)
    if (raw !== null) {
      const value = Number.parseInt(raw, 10)
      if (Number.isFinite(value)) return clampColorStrength(value)
    }
  } catch {
    // 隐私模式/测试环境没有 localStorage：用默认值。
  }
  return DEFAULT_COLOR_STRENGTH
}

export type UiStyle = 'plain' | 'icon' | 'vivid'

export interface StyleMeta {
  key: UiStyle
  label: string
  hint: string
  icon: IconName
}

export const STYLE_META: StyleMeta[] = [
  { key: 'plain', label: '简洁', hint: '文字优先，克制留白', icon: 'list' },
  { key: 'icon', label: '图标', hint: '图标辅助识别，平衡信息量', icon: 'grid' },
  { key: 'vivid', label: '彩色', hint: '状态色 + 大图标，最快扫读', icon: 'palette' },
]

export function loadStyle(): UiStyle {
  try {
    const value = localStorage.getItem('dsh.task-card.style')
    if (value === 'plain' || value === 'icon' || value === 'vivid') return value
  } catch {
    // 隐私模式/测试环境没有 localStorage：用默认值，不报错。
  }
  return 'icon'
}

/* ───────────────────────────── 图标名 ───────────────────────────── */

export type IconName =
  | 'card'
  | 'plus'
  | 'refresh'
  | 'play'
  | 'bolt'
  | 'folder'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'close'
  | 'check'
  | 'dot'
  | 'pause'
  | 'block'
  | 'done'
  | 'cancel'
  | 'alert'
  | 'clock'
  | 'branch'
  | 'loop'
  | 'retry'
  | 'file'
  | 'sparkles'
  | 'wrench'
  | 'shuffle'
  | 'book'
  | 'flask'
  | 'search'
  | 'palette'
  | 'server'
  | 'tool'
  | 'gauge'
  | 'shield'
  | 'rocket'
  | 'info'
  | 'more'
  | 'external'
  | 'copy'
  | 'list'
  | 'grid'
  | 'eye'
  | 'layers'
  | 'tag'
  | 'help'
  | 'settings'

/* ───────────────────────────── 任务性质 ───────────────────────────── */

export interface CategoryMeta {
  label: string
  icon: IconName
  color: string
  hint: string
}

/**
 * 封闭分类（2026-11-13 定稿）：键名稳定英文，显示名中文。
 * 依据见 design-v3 §3.2：Conventional Commits + Jira/GitHub 工作项类型 +
 * ISO 14764 维护分类；标签只表达领域/模块，不再承担性质分类。
 */
export const CATEGORY_META: Record<string, CategoryMeta> = {
  feature: { label: '功能', icon: 'sparkles', color: COLOR.business, hint: '新增能力或用户体验改进' },
  fix: { label: '修复', icon: 'wrench', color: COLOR.error, hint: '修复缺陷/回归' },
  refactor: { label: '重构', icon: 'shuffle', color: COLOR.done, hint: '不改变行为的结构调整' },
  docs: { label: '文档', icon: 'book', color: mix(COLOR.business, COLOR.success, 62), hint: '文档/说明/示例' },
  test: { label: '测试', icon: 'flask', color: COLOR.success, hint: '测试、校验、质量门禁' },
  research: { label: '调研', icon: 'search', color: COLOR.warn, hint: '调研、评估、选型、原型' },
  design: { label: '设计', icon: 'palette', color: mix(COLOR.done, COLOR.warn, 55), hint: '设计稿、方案、信息架构' },
  ops: { label: '运维', icon: 'server', color: mix(COLOR.business, COLOR.done, 48), hint: '构建、CI、部署、数据操作' },
  maintenance: { label: '维护', icon: 'tool', color: COLOR.idle, hint: '依赖升级、清理、技术债、框架维护' },
  perf: { label: '性能', icon: 'gauge', color: mix(COLOR.warn, COLOR.error, 42), hint: '性能分析、优化、基准' },
  security: { label: '安全', icon: 'shield', color: mix(COLOR.error, COLOR.done, 38), hint: '安全审计、加固、漏洞处置、合规' },
  release: { label: '发布', icon: 'rocket', color: mix(COLOR.success, COLOR.business, 45), hint: '版本发布、发布检查、回滚与公告' },
}

export function categoryMeta(category: string | null): CategoryMeta {
  return (category === null ? undefined : CATEGORY_META[category]) ?? {
    label: '未分类',
    icon: 'help',
    color: COLOR.secondary,
    hint: '卡上没有 category 字段（旧卡兼容）',
  }
}

/* ───────────────────────────── 显示状态 ───────────────────────────── */

export type DisplayStatus = 'todo' | 'active' | 'review' | 'paused' | 'blocked' | 'done' | 'cancelled' | 'unknown'

export interface StatusMeta {
  label: string
  icon: IconName
  color: string
  hint: string
}

export const STATUS_META: Record<DisplayStatus, StatusMeta> = {
  todo: { label: '待开始', icon: 'clock', color: COLOR.idle, hint: 'active 且还没有任何验收/步骤进展' },
  active: { label: '进行中', icon: 'play', color: COLOR.business, hint: 'active 且在推进' },
  review: { label: '待关单', icon: 'check', color: COLOR.success, hint: 'active 但 A* 验收已全部勾选' },
  paused: { label: '暂停', icon: 'pause', color: COLOR.warn, hint: 'paused' },
  blocked: { label: '阻塞', icon: 'block', color: COLOR.error, hint: 'blocked（任务级或依赖未解）' },
  done: { label: '已完成', icon: 'done', color: COLOR.done, hint: 'done / 已归档' },
  cancelled: { label: '已取消', icon: 'cancel', color: COLOR.secondary, hint: 'cancelled' },
  unknown: { label: '未解析', icon: 'help', color: COLOR.secondary, hint: 'status 缺失或不是合法枚举' },
}

/**
 * 由存储状态 + 进度派生显示状态（**不改变数据层五态**）。
 * 优先级：cancelled > done/archived > blocked > paused > active 细分 > unknown。
 */
export function displayStatus(card: CardSnapshot): DisplayStatus {
  if (card.status === 'cancelled') return 'cancelled'
  if (card.status === 'done' || card.archived) return 'done'
  if (card.status === 'blocked') return 'blocked'
  if (card.status === 'paused') return 'paused'
  if (card.status === 'active') {
    if (card.acceptance.total > 0 && card.acceptance.done >= card.acceptance.total) return 'review'
    const stepDone = card.steps?.done ?? 0
    if (stepDone === 0 && card.acceptance.done === 0) return 'todo'
    return 'active'
  }
  return 'unknown'
}

export function statusMeta(card: CardSnapshot): StatusMeta {
  return STATUS_META[displayStatus(card)]
}

/**
 * 进度弧线颜色（2026-11-13 用户最终确认）：回到主题强调色（品牌色）；
 * 圆环底圈改成半透明前景色，给强调色留出对比（见 `flow.tsx` 的 track）。
 * 旧卡没有 steps → 中性色。
 */
export function progressArcColor(card: CardSnapshot): string {
  return card.steps === null ? COLOR.secondary : COLOR.brand
}

/**
 * UI 字号基准：优先跟随实际生效的 Markdown 正文字号，兜底 DSH 通用正文字号。
 *
 * - `--dsw-font-markdown-base-font-size`：主题/字号插件（如 `dsh-opencode-palette` 的「字体字号」）
 *   会覆盖它——用户 2026-11-13 定稿：跟着 palette 更顺手；
 * - `--dsh-content-font-size`：没有上面的覆盖时，用 DSH 通用正文字号（默认 14px，设置里 12–17 档）。
 *
 * 比值按 13px 设计稿换算，palette 默认 13 时视觉与设计稿一致。
 */
export const UI_FONT_BASE = 'var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px))'

/** 把设计稿里的 px 字号换算成跟随 `UI_FONT_BASE` 的 CSS 表达式（行高同样适用）。 */
export function fontPx(px: number): string {
  return `calc(${UI_FONT_BASE} * ${Number((px / 13).toFixed(4))})`
}

/* ───────────────────────────── 状态旗标 ───────────────────────────── */

export interface StatusFlag {
  key: string
  label: string
  tone: 'info' | 'warn' | 'error' | 'muted'
  icon: IconName
  hint: string
}

const DAY = 24 * 60 * 60 * 1000

/** 从卡数据推导出的补充旗标（焦点/归档/未注册/漂移/久未更新/旧卡等）。 */
export function cardFlags(card: CardSnapshot, now: number = Date.now()): StatusFlag[] {
  const flags: StatusFlag[] = []
  if (card.focus) flags.push({ key: 'focus', label: '焦点', tone: 'info', icon: 'sparkles', hint: '总账里唯一的 ★' })
  if (card.archived) flags.push({ key: 'archived', label: '已归档', tone: 'muted', icon: 'done', hint: '已移入 TASKFINISH.md' })
  if (card.registered === false) {
    flags.push({ key: 'unregistered', label: '未注册', tone: 'warn', icon: 'alert', hint: '有 task.md 但没有登记进总账' })
  }
  if (card.diagnostics.length > 0) {
    flags.push({ key: 'drift', label: '数据告警', tone: 'error', icon: 'alert', hint: card.diagnostics.join('；') })
  }
  if (card.blockedBy.length > 0 && card.status !== 'blocked') {
    flags.push({ key: 'waiting', label: `依赖 ${card.blockedBy.length}`, tone: 'warn', icon: 'branch', hint: `blocked-by：${card.blockedBy.join('、')}` })
  }
  if (card.steps === null) {
    flags.push({ key: 'no-steps', label: '未拆分步骤', tone: 'muted', icon: 'list', hint: '旧卡没有 steps 块' })
  }
  if (card.category === null) {
    flags.push({ key: 'no-category', label: '未分类', tone: 'muted', icon: 'help', hint: '建议补 category（见格式契约 §2）' })
  }
  if (card.updated !== null) {
    const updated = Date.parse(`${card.updated}T00:00:00`)
    const age = now - updated
    if (card.status === 'active' && Number.isFinite(updated) && age > 3 * DAY) {
      flags.push({
        key: 'stale',
        label: '可能未回写',
        tone: 'warn',
        icon: 'clock',
        hint: `active 卡已 ${Math.floor(age / DAY)} 天没更新（${card.updated}）；执行中应每完成一步就跑 step 写卡`,
      })
    } else if (Number.isFinite(updated) && age > 14 * DAY) {
      flags.push({ key: 'stale', label: '久未更新', tone: 'warn', icon: 'clock', hint: `updated 已超过 14 天（${card.updated}）` })
    }
  }
  return flags
}

/* ───────────────────────────── 进度/流程 ───────────────────────────── */

export interface FlowSummary {
  total: number
  done: number
  /** 全部节点数（含容器行）。 */
  nodeTotal: number
  percent: number
  /** 是否含 decision/loop/retry 等非线性结构。 */
  graph: boolean
  decisions: number
  loops: number
  retries: number
  failed: number
  current: StepNodeSnapshot | null
}

/** 步骤汇总（进度按叶子计；空 steps = 0/0）。 */
export function flowSummary(card: CardSnapshot): FlowSummary {
  const steps = card.steps
  if (steps === null) {
    return { total: 0, done: 0, nodeTotal: 0, percent: 0, graph: false, decisions: 0, loops: 0, retries: 0, failed: 0, current: null }
  }
  const nodes = steps.nodes
  return {
    total: steps.total,
    done: steps.done,
    nodeTotal: nodes.length,
    percent: steps.total === 0 ? 0 : Math.round((steps.done / steps.total) * 100),
    graph: nodes.some((node) => (node.kind ?? 'step') !== 'step' || (node.retry ?? null) !== null || (node.pass ?? null) !== null || (node.exhausted ?? null) !== null),
    decisions: nodes.filter((node) => (node.kind ?? 'step') === 'decision').length,
    loops: nodes.filter((node) => (node.kind ?? 'step') === 'loop').length,
    retries: nodes.filter((node) => (node.retry ?? null) !== null).length,
    failed: nodes.filter((node) => node.failed).length,
    current: nodes.find((node) => node.id === steps.current) ?? null,
  }
}

/**
 * 把一行滚到滚动容器中部时，容器该有的 scrollTop（流程浮层打开时定位当前步骤用）。
 *
 * 只动容器自己的滚动，不用 `scrollIntoView`——那个会连外层页面一起滚。
 * 入参取自 `getBoundingClientRect` 与容器当前读数；结果不小于 0，
 * 超过最大可滚动值时由浏览器自己夹住（当前步骤在开头附近时自然停在顶部）。
 */
export function centeredScrollTop(view: { top: number; scrollTop: number; height: number }, row: { top: number; height: number }): number {
  return Math.max(0, Math.round(row.top - view.top + view.scrollTop - view.height / 2 + row.height / 2))
}

/** 步骤徽章文案（保留给自检/无障碍标签；无步骤 = null）。 */
export function stepLabel(card: CardSnapshot): string | null {
  if (card.steps === null) return null
  const { done, total, nodes } = card.steps
  // 有容器行时才显示节点总数（两层平铺卡保持原来的 x/y，不制造噪音）。
  return nodes.length > total ? `${done}/${total} · ${nodes.length} 节点` : `${done}/${total}`
}

/** 节点状态 → 显示符号/语气。 */
export function nodeVisual(node: StepNodeSnapshot): { glyph: string; tone: 'done' | 'doing' | 'pending' | 'blocked' | 'skipped' | 'failed' } {
  if (node.checked || node.status === 'done') return { glyph: '✓', tone: 'done' }
  if (node.status === 'skipped' || node.status === 'waived') return { glyph: '↷', tone: 'skipped' }
  if (node.status === 'failed' || node.failed) return { glyph: '!', tone: 'failed' }
  if (node.status === 'blocked') return { glyph: '⛔', tone: 'blocked' }
  if (node.status === 'doing') return { glyph: '→', tone: 'doing' }
  return { glyph: '·', tone: 'pending' }
}

export function nodeLabel(node: StepNodeSnapshot): string {
  if (node.kind === 'decision') return `◆ ${node.id}`
  if (node.kind === 'loop') return `↻ ${node.id}`
  return node.id
}

/* ───────────────────────────── 排序与统计 ───────────────────────────── */

const STATUS_RANK: Record<DisplayStatus, number> = {
  active: 0,
  review: 1,
  todo: 2,
  paused: 3,
  blocked: 4,
  done: 5,
  cancelled: 6,
  unknown: 7,
}

/** 当前看板视图：活跃任务 / 已完成（归档或终态）。 */
export type TaskView = 'active' | 'completed'

/** 过滤条件：状态 / 性质；null = 不筛选。（领域标签不再参与看板聚合，见 design-v3 §4.3。） */
export type CardFilter = { type: 'status' | 'category'; key: string } | null

/** 是否属于“已完成/已关闭”：归档、done、cancelled 都算，默认不显示在活跃视图。 */
export function isClosedCard(card: CardSnapshot): boolean {
  return card.archived || card.status === 'done' || card.status === 'cancelled'
}

export function viewCards(cards: CardSnapshot[], view: TaskView): CardSnapshot[] {
  return cards.filter((card) => (view === 'completed' ? isClosedCard(card) : !isClosedCard(card)))
}

export function matchesFilter(card: CardSnapshot, filter: CardFilter): boolean {
  if (filter === null) return true
  if (filter.type === 'status') return displayStatus(card) === filter.key
  return (card.category ?? 'unknown') === filter.key
}

/** 默认只渲染 10 张卡；用“加载更多”追加，避免任务多时一次性铺满 DOM。 */
export const PAGE_SIZE = 10

/** 卡片排序权重：焦点第一，然后按派生状态（进行中→待关单→待开始→暂停→阻塞→完成/取消）。 */
export function statusRank(card: CardSnapshot): number {
  if (card.focus) return -1
  return STATUS_RANK[displayStatus(card)]
}

/** 集合页卡片顺序：焦点第一；其余按状态权重，再按 updated 倒序。 */
export function sortCards(cards: CardSnapshot[]): CardSnapshot[] {
  return [...cards].sort((a, b) => {
    const diff = statusRank(a) - statusRank(b)
    if (diff !== 0) return diff
    return (b.updated ?? '').localeCompare(a.updated ?? '')
  })
}

export interface CountItem {
  key: string
  label: string
  count: number
  color: string
  icon: IconName
}

/** 派生状态计数（包含 0 值，便于顶部胶囊稳定布局）。 */
export function stateCounts(cards: CardSnapshot[]): CountItem[] {
  const counts = new Map<DisplayStatus, number>()
  for (const card of cards) {
    const key = displayStatus(card)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const order: DisplayStatus[] = ['active', 'review', 'todo', 'paused', 'blocked', 'done', 'cancelled', 'unknown']
  return order
    .filter((key) => (counts.get(key) ?? 0) > 0 || key === 'active' || key === 'done')
    .map((key) => ({
      key,
      label: STATUS_META[key].label,
      count: counts.get(key) ?? 0,
      color: STATUS_META[key].color,
      icon: STATUS_META[key].icon,
    }))
}

/** 性质计数（未分类归入 unknown 键）。 */
export function categoryCounts(cards: CardSnapshot[]): CountItem[] {
  const counts = new Map<string, number>()
  for (const card of cards) {
    const key = card.category === null ? 'unknown' : card.category
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const order = [...Object.keys(CATEGORY_META), 'unknown']
  return order
    .filter((key) => (counts.get(key) ?? 0) > 0)
    .map((key) => {
      const meta = key === 'unknown' ? categoryMeta(null) : CATEGORY_META[key]
      return { key, label: meta.label, count: counts.get(key) ?? 0, color: meta.color, icon: meta.icon }
    })
}

/** 状态计数（旧接口，按存储状态；保留给外部调用/兼容）。 */
export function legacyStateCounts(cards: CardSnapshot[]): { label: string; key: string; count: number }[] {
  const count = (status: string, archived?: boolean): number =>
    cards.filter((card) => card.status === status && (archived === undefined || card.archived === archived)).length
  return [
    { key: 'active', label: '进行中', count: count('active') },
    { key: 'paused', label: '暂停', count: count('paused') },
    { key: 'blocked', label: '阻塞', count: count('blocked') },
    { key: 'done', label: '完成', count: cards.filter((card) => card.archived && card.status !== 'cancelled').length },
    { key: 'cancelled', label: '已取消', count: count('cancelled') },
  ]
}

/**
 * 卡 ↔ 总账只读一致性检查（A4）：只返回可展示的差异，不修改任何文件。
 *
 * 只检查活跃卡（归档卡不在总账是预期）。未登记、总账无行、总账有行但卡未登记、
 * 以及双方 status 不一致都会列出；最终以卡为权威，由用户手动修。
 */
export function ledgerMismatches(snapshot: TaskCardSnapshot): string[] {
  const issues: string[] = []
  const rows = new Map(snapshot.ledger.rows.map((row) => [row.id, row]))
  const cardIds = new Set(snapshot.cards.map((card) => card.id))
  for (const card of snapshot.cards) {
    if (card.archived) continue
    const row = rows.get(card.id)
    if (row === undefined) {
      issues.push(card.registered
        ? `${card.id}：卡标记已登记，但总账没有这一行`
        : `${card.id}：未登记总账（卡 status=${card.status ?? 'null'}）`)
      continue
    }
    if (!card.registered) issues.push(`${card.id}：总账有行，但卡未标记登记`)
    if (card.status !== null && row.status !== card.status) {
      issues.push(`${card.id}：卡 status=${card.status}，总账 status=${row.status}`)
    }
  }
  for (const row of snapshot.ledger.rows) {
    if (!cardIds.has(row.id)) issues.push(`${row.id}：总账登记了，但找不到任务卡`)
  }
  return issues
}

/** 日期短显示：2026-11-13 → 11-13（空值空串）。 */
export function shortDate(value: string | null): string {
  return value === null ? '' : value.slice(5)
}

/** 卡片摘要用：去掉 Markdown 记号、压平空白，避免卡面出现 `**`/反引号。 */
export function plainText(value: string | null): string {
  if (value === null) return ''
  return value
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}
