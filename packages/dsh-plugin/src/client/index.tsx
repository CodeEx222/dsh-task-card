/**
 * Client 半侧入口（浏览器 lazy-CJS 工厂，构建到 `lib/client.js`）。
 *
 * M3 v4 界面（2026-11-13 用户第一轮调整意见）：
 *   - 默认就是「详细卡」：目标、下一步各占一行；右上角只放进度环（不再堆步骤文字）
 *   - 进度点击弹「流程地图」：普通步 / 条件分支 / 可数循环 / 重试出口；打开时定位到当前步骤
 *   - 三种样式：简洁（plain）/ 图标（icon）/ 彩色（vivid），图标与状态色都来自主题 token
 *   - 顶栏：统计胶囊 + 样式切换 + 新建任务 + 刷新
 *   - 卡内动作：继续（新会话只填草稿）/ 执行（新会话自动运行）/ 打开任务文件（默认在 DSH 右栏预览）
 *   - 卡片只有「标题 + 目标/下一步」区域进详情；点卡 id 复制名称到剪贴板（方便粘到对话框）
 *   - 详情默认显示「结构化」视图；task.md 原文预览是第二个页签，切过去才读（执行史章节折叠）
 *
 * 只读红线不变：本文件不写 `tasks/`，也不直接改任务状态；会话动作只调用宿主
 * 已有的 create/openSession/prompt/draft 能力。
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  PLUGIN_ID,
  SNAPSHOT_ROUTES,
  type CardFileSnapshot,
  type CardSnapshot,
  type ConfigSource,
  type SettingsState,
  type StepNodeSnapshot,
  type TaskCardSettings,
  type TaskCardSnapshot,
  type TaskFileEntry,
  type TaskFilesSnapshot,
} from '../shared/protocol.js'
import {
  COLOR,
  CATEGORY_META,
  COLOR_STRENGTH_KEY,
  PAGE_SIZE,
  STATUS_META,
  STYLE_META,
  alpha,
  cardFlags,
  centeredScrollTop,
  clampColorStrength,
  colorTintPercent,
  displayStatus,
  flowSummary,
  fontPx,
  categoryCounts,
  categoryMeta,
  isClosedCard,
  loadColorStrength,
  loadStyle,
  ledgerMismatches,
  matchesFilter,
  plainText,
  progressArcColor,
  shortDate,
  sortCards,
  stateCounts,
  statusMeta,
  statusRank,
  stepLabel,
  tint,
  viewCards,
  type CardFilter,
  type IconName,
  type StatusFlag,
  type TaskView,
  type UiStyle,
} from './model.js'
import { Icon } from './icons.js'
import { MarkdownView } from './markdown.js'
import { FlowPopover, FlowMap, ProgressButton, StatusDot } from './flow.js'

declare const __PLUGIN_VERSION__: string

export const inject = ['slots', 'sidebarRightTabs', 'sidebarRight', 'remote', 'remote:desktopFiles']

const PANEL_ID = PLUGIN_ID
const TAB_KIND = 'task-card'
const DISPLAY_NAME = '任务卡'
const STYLE_KEY = 'dsh.task-card.style'

/* ─────────────────────────── 宿主服务（最小结构类型） ─────────────────────────── */

interface SessionPromptResult {
  ok: boolean
  error?: { code?: string; message?: string }
}

interface SessionFace {
  prompt(content: Array<{ type: 'text'; text: string }>, mode: 'queue' | 'steer'): Promise<SessionPromptResult>
}

interface SessionBinding {
  session: SessionFace
}

interface SessionReference {
  ready: Promise<unknown>
  binding: SessionBinding
  release(): void
}

interface SessionSummaryLike {
  cwd?: string
}

interface SessionsFace {
  create(opts: { workspaceId?: string; cwd?: string }): Promise<string>
  retain(id: string, opts: { source: string }): SessionReference
  list?: {
    getSnapshot(): { byId: Record<string, SessionSummaryLike> }
    subscribe?(listener: () => void): () => void
  }
}

interface UiWorkspaceFace {
  openSession(id: string): void
}

interface ConversationFace {
  input: {
    requestDraftInitialization(
      binding: SessionBinding,
      options: { prompt?: string; whenDraftExists?: 'replace' | 'append' | 'keep' },
    ): 'applied' | 'preserved' | 'blocked'
  }
}

interface RemoteResult {
  ok: boolean
  error?: { message?: string }
}

interface RemoteFace {
  /** 桌面文件动作（`remote:desktopFiles`；DSH 0.2.3-alpha.3 起由 session 命名空间迁来）。 */
  desktopFiles: {
    open(request: { path: string }): Promise<RemoteResult>
  }
}

/**
 * 右栏导航服务（`ctx.sidebarRight`）。把文件交给 DSH 自带预览用 `openResource`：
 * 宿主按地址挑查看器、在当前停靠面板开新标签（同一文件回到已开的标签）、右栏没展开时同步展开。
 * 调用是同步的，只在地址不合法或没有查看器认领时抛错；文件读得到读不到要到预览标签里才知道。
 */
interface SidebarRightFace {
  openResource(address: string, options?: Record<string, unknown>): void
  /** 屏幕上的会话 id；没有会话时是 undefined（旧版宿主可能没有这个只读量）。 */
  mounted?: { getSnapshot(): string | undefined }
}

interface WorkspaceViewLike {
  workspaceId: string
  path: string
  sessionIds: string[]
}

interface WorkspacesFace {
  list: {
    getSnapshot(): { items: WorkspaceViewLike[] }
    subscribe?(listener: () => void): () => void
  }
}

export interface RuntimeServices {
  sessions?: SessionsFace
  uiWorkspace?: UiWorkspaceFace
  conversation?: ConversationFace
  remote?: RemoteFace
  workspaces?: WorkspacesFace
  sidebarRight?: SidebarRightFace
}

/** `apply` 时捕获宿主服务；面板组件通过它做动作，缺失时给出可读错误而不是崩溃。 */
let runtime: RuntimeServices = {}
let runtimeContext: ClientContext | null = null

/** DSH 把“当前会话”持久化在这个 localStorage key 里（`{ sessionId }`）。 */
export const CURRENT_SESSION_KEY = 'dsh.sessions.current'

/** 从 DSH 的会话选择持久化值里取 sessionId；解析失败返回 null，绝不猜。 */
export function persistedSessionId(raw: string | null): string | null {
  if (raw === null || raw === '') return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value === 'string') return value
    if (value !== null && typeof value === 'object') {
      const record = value as Record<string, unknown>
      if (typeof record.sessionId === 'string') return record.sessionId
      const nested = record.state
      if (nested !== null && typeof nested === 'object' && typeof (nested as Record<string, unknown>).sessionId === 'string') {
        return (nested as Record<string, unknown>).sessionId as string
      }
    }
  } catch {
    // 旧版本/被手工改坏的值：当作没有当前会话。
  }
  return null
}

/** 当前会话属于哪个 Workspace；找不到返回 null（交给 host 的既有回退链）。 */
export function workspacePathForSession(items: readonly WorkspaceViewLike[], sessionId: string | null): string | null {
  if (sessionId === null) return null
  const item = items.find((candidate) => candidate.sessionIds.includes(sessionId))
  return item === undefined ? null : item.path
}

/** 当前会话的项目根 + 所属 Workspace；两者都可能缺失。 */
export interface ProjectTarget {
  path: string | null
  workspaceId: string | null
}

/** 当前会话的 cwd（优先用它；比 Workspace 成员表更直接）。 */
export function sessionCwdForSession(byId: Record<string, SessionSummaryLike>, sessionId: string | null): string | null {
  if (sessionId === null) return null
  const cwd = byId[sessionId]?.cwd
  return typeof cwd === 'string' && cwd !== '' ? cwd : null
}

/** 规整目录尾分隔符，用于 cwd 与 Workspace.path 的兜底匹配。 */
function normalizedDir(value: string): string {
  return value.replace(/[\\/]+$/, '')
}

/** 当前 DSH 会话 id（供文件资源地址等使用）；读不到返回 null。 */
export function currentSessionId(): string | null {
  try {
    return persistedSessionId(localStorage.getItem(CURRENT_SESSION_KEY))
  } catch {
    return null
  }
}

/**
 * 当前项目根 = 当前会话的 cwd，其次当前会话所属 Workspace 的目录；
 * 同时带回 workspaceId，新建会话必须用它，否则会建出“无项目会话”。
 * 要问别的会话（比如右侧栏当前显示的会话）的工作目录时，传入它的 sessionId。
 */
export function resolveClientProjectTarget(services: RuntimeServices = runtime, sessionId: string | null = currentSessionId()): ProjectTarget {
  try {
    const sessions = services.sessions ?? runtimeContext?.get?.<SessionsFace>('sessions')
    const workspaces = services.workspaces ?? runtimeContext?.get?.<WorkspacesFace>('workspaces')
    const items = workspaces?.list.getSnapshot().items ?? []
    const owner = sessionId === null ? undefined : items.find((candidate) => candidate.sessionIds.includes(sessionId))
    const cwd = sessionCwdForSession(sessions?.list?.getSnapshot().byId ?? {}, sessionId)
    const byCwd = cwd === null ? undefined : items.find((candidate) => normalizedDir(candidate.path) === normalizedDir(cwd))
    return {
      path: cwd ?? owner?.path ?? byCwd?.path ?? null,
      workspaceId: owner?.workspaceId ?? byCwd?.workspaceId ?? null,
    }
  } catch {
    return { path: null, workspaceId: null }
  }
}

/**
 * 兼容旧调用：只取当前项目根。读不到时返回 null，host 仍按显式配置/工作目录/仓库根回退。
 */
export function resolveClientProjectRoot(services: RuntimeServices = runtime): string | null {
  return resolveClientProjectTarget(services).path
}

/** 新会话创建参数：必须挂当前 Workspace；没有 workspaceId 时返回 null（绝不建无项目会话）。 */
export function sessionCreateOptions(target: ProjectTarget): { workspaceId: string } | null {
  return target.workspaceId === null ? null : { workspaceId: target.workspaceId }
}

export interface SlotsFace {
  inject(name: string, callback: () => unknown): void
  register(options: Record<string, unknown>, component: unknown): unknown
}

export interface SidebarRightTabsFace {
  register(definition: {
    id: string
    kind: string
    title: (address: string) => string
    guide?: Array<{ id: string; order: number; title: () => string; description?: () => string; icon?: unknown }>
    /**
     * 访问过的面板在切标签、切会话、收起、停靠之间保留，不卸载（宿主默认不保留，一切走就卸载）。
     * 旧版宿主没有这个字段，会被忽略，行为退回默认。
     */
    keepMounted?: boolean
  }): () => void
}

export interface ClientContext {
  slots?: SlotsFace
  sidebarRightTabs?: SidebarRightTabsFace
  effect?: (fn: () => (() => void) | void, label?: string) => void
  get?: <T = unknown>(name: string) => T | undefined
}

function captureRuntime(ctx: ClientContext): RuntimeServices {
  const get = <T,>(name: string): T | undefined => {
    try {
      return ctx.get?.<T>(name)
    } catch {
      return undefined
    }
  }
  return {
    sessions: get<SessionsFace>('sessions'),
    uiWorkspace: get<UiWorkspaceFace>('uiWorkspace'),
    conversation: get<ConversationFace>('conversation'),
    remote: get<RemoteFace>('remote'),
    workspaces: get<WorkspacesFace>('workspaces'),
    sidebarRight: get<SidebarRightFace>('sidebarRight'),
  }
}

/* ─────────────────────────── 纯工具（可单测） ─────────────────────────── */

/** 把 projectRoot 与卡目录拼成宿主绝对路径（Windows/Unix 都接受混合分隔符）。 */
export function joinProjectPath(projectRoot: string, rel: string): string {
  const base = projectRoot.replace(/[\\/]+$/, '')
  const child = rel.replace(/^[\\/]+/, '')
  return child === '' ? base : `${base}/${child}`
}

/** 展示/复制用 Windows 路径：统一反斜杠（用户 2026-11-13 要求）。 */
export function windowsPath(path: string): string {
  return path.replace(/\//g, '\\')
}

/** 生成「继续任务 X」prompt（只读展示/注入用，不含任何隐藏指令）。 */
export function continuePrompt(id: string): string {
  return `继续任务 ${id}`
}

/** 已完成/归档卡的“再次开启” prompt；状态变更交给 agent 的重开门禁，插件本身不写卡。 */
export function reopenPrompt(id: string): string {
  return `重开任务 ${id}（从已完成/归档恢复为 active，保留原卡、原目标和执行史）`
}

/** 新建任务的会话 prompt；把性质与目标一起交给开卡门禁。 */
export function buildNewTaskPrompt(title: string, category: string | null, goal: string): string {
  const meta = categoryMeta(category)
  const lines = [
    `开任务 ${title.trim()}`,
    `任务性质：${meta.label}${category === null ? '' : `（category: ${category}）`}`,
  ]
  const trimmed = goal.trim()
  if (trimmed !== '') lines.push(`一句话目标：${trimmed}`)
  return lines.join('\n')
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * DSH 文件资源地址：`dsh-resource://file/session/<会话id>/<路径>`（把文件交给 DSH 自带预览时用）。
 *
 * 写法照宿主的地址工具包（`@deepseek-ai/dsh-util-workspace-path` 的 `sessionFileAddress`）：
 * 反斜杠统一成 `/`、去掉开头的 `./`、逐段编码并保留盘符里的 `:`；路径可绝对可相对。
 * 宿主规则不允许插件直接加载那个包，所以这里照写一份，并用自检钉住写法。
 * 宿主改了写法的症状：预览标签打不开，或 `openResource` 抛错后退回系统默认程序打开。
 */
export function sessionFileAddress(sessionId: string, path: string): string {
  const encodeSegment = (segment: string): string => encodeURIComponent(segment).replace(/%3A/gi, ':')
  const normalized = path.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
  const encodedPath = normalized.split('/').map(encodeSegment).join('/')
  return `dsh-resource://file/session/${encodeSegment(sessionId)}/${encodedPath}`
}

/**
 * 路径是否落在某个目录里面（判断一个文件能不能用 DSH 预览：它只读当前会话工作区里的文件）。
 *
 * 两边都把反斜杠看成 `/`、去掉结尾的分隔符；Windows 盘符路径与 UNC 路径不区分大小写，
 * POSIX 路径区分（与宿主文件树的口径一致）。前缀要整段对上：`/repo` 不包含 `/repository`。
 */
export function isInsideDirectory(base: string, path: string): boolean {
  const normalize = (value: string): string => value.replace(/\\/g, '/').replace(/\/+$/, '')
  const root = normalize(base)
  if (root === '') return false
  const windows = /^[A-Za-z]:[\\/]/.test(base) || /^[\\/]{2}/.test(base)
  const fold = (value: string): string => (windows ? value.toLowerCase() : value)
  const folder = fold(root)
  const target = fold(normalize(path))
  return target === folder || target.startsWith(`${folder}/`)
}

/* ─────────────────────────── 样式小件 ─────────────────────────── */

/** 详情页字号跟随 DSH/主题的 Markdown 正文字号（与聊天字号同一个基准，见 `fontPx`）。 */
const DETAIL_FONT = {
  title: fontPx(15),
  body: fontPx(13),
  smallBody: fontPx(12),
  small: fontPx(11),
  tiny: fontPx(10),
  micro: fontPx(9.5),
} as const

function secondaryText(extra: CSSProperties = {}): CSSProperties {
  return { color: COLOR.secondary, fontSize: DETAIL_FONT.small, lineHeight: 1.45, ...extra }
}

interface ActionButtonProps {
  children: ReactNode
  icon?: IconName
  onClick: () => void
  tone?: 'primary' | 'secondary' | 'ghost' | 'danger'
  style: UiStyle
  disabled?: boolean
  title?: string
  compact?: boolean
}

function ActionButton({ children, icon, onClick, tone = 'secondary', style, disabled = false, title, compact = false }: ActionButtonProps): ReactNode {
  const [hover, setHover] = useState(false)
  const vivid = style === 'vivid'
  const primary = tone === 'primary'
  const danger = tone === 'danger'
  /**
   * 按钮统一「边框 + 底色」：主按钮用主题强调色（`brand-primary`，主题插件会换成皮肤主色）
   * 的淡底 + 同色边框 + 同色文字；次级按钮透明底 + 主题边框 + 正文色。
   * 不用反色实心块（深色主题白块/浅色主题黑块），也不写死灰度——颜色全部交给主题 token。
   */
  const color = primary ? COLOR.brand : danger ? COLOR.error : COLOR.text
  const background = disabled
    ? COLOR.layer1
    : primary
      ? alpha(COLOR.brand, hover ? 22 : 14)
      : danger
        ? (hover ? alpha(COLOR.error, 14) : 'transparent')
        : hover
          ? (vivid ? COLOR.cardHover : COLOR.hover)
          : 'transparent'
  const border = `1px solid ${
    disabled
      ? COLOR.borderSoft
      : primary
        ? alpha(COLOR.brand, 45)
        : danger
          ? alpha(COLOR.error, 45)
          : COLOR.border
  }`
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
      onKeyDown={(event) => event.stopPropagation()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: style === 'plain' ? 0 : 5,
        fontSize: compact ? fontPx(12) : fontPx(12.5),
        fontWeight: primary ? 600 : undefined,
        lineHeight: compact ? fontPx(23) : fontPx(24),
        padding: compact ? '1px 9px' : '2px 10px',
        borderRadius: 7,
        border,
        background,
        color: disabled ? COLOR.tertiary : color,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.7 : 1,
        whiteSpace: 'nowrap',
        transition: 'background 140ms ease, color 140ms ease',
      }}
    >
      {icon === undefined || style === 'plain' ? null : <Icon name={icon} size={compact ? 13 : 14} />}
      {children}
    </button>
  )
}

function CopyPathButton({ style, relativePath, absolutePath, onCopy }: { style: UiStyle; relativePath: string; absolutePath: string; onCopy: (kind: 'relative' | 'absolute') => void }): ReactNode {
  const [open, setOpen] = useState(false)
  const item = (kind: 'relative' | 'absolute', label: string, value: string): ReactNode => (
    <button
      type="button"
      onClick={() => { onCopy(kind); setOpen(false) }}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, border: 'none', background: 'transparent', padding: '5px 7px', borderRadius: 5, cursor: 'pointer', textAlign: 'left', color: COLOR.text }}
    >
      <span style={{ fontSize: fontPx(10.5) }}>{label}</span>
      <span style={{ fontSize: fontPx(9.5), color: COLOR.secondary, fontFamily: 'ui-monospace, monospace', wordBreak: 'break-all' }}>{value}</span>
    </button>
  )
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <ActionButton style={style} icon="copy" onClick={() => setOpen((value) => !value)} title="复制任务文件夹路径">复制路径</ActionButton>
      {open ? (
        <>
          <div onClick={(event) => { event.stopPropagation(); setOpen(false) }} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
          <div onClick={(event) => event.stopPropagation()} style={{ position: 'absolute', left: 0, top: 'calc(100% + 4px)', zIndex: 41, width: 320, maxWidth: 'calc(100vw - 24px)', background: COLOR.bg, border: `1px solid ${COLOR.border}`, borderRadius: 8, boxShadow: '0 10px 32px rgba(0,0,0,0.25)', padding: 5 }}>
            <div style={{ fontSize: fontPx(9.5), color: COLOR.tertiary, padding: '2px 7px 4px' }}>复制任务文件夹</div>
            {item('relative', '相对路径', relativePath)}
            {item('absolute', '绝对路径', absolutePath)}
          </div>
        </>
      ) : null}
    </span>
  )
}

/**
 * 「打开任务文件」弹层：列任务目录的文件树。点文件默认交给 DSH 右栏预览（`onOpenFile`），
 * 每行末尾的图标按钮用系统默认程序打开（`onOpenFileExternal`）。
 */
function TaskFilesButton({ style, compact = false, cardId, projectRoot, onOpenFile, onOpenFileExternal }: { style: UiStyle; compact?: boolean; cardId: string; projectRoot: string; onOpenFile: (relativePath: string) => void; onOpenFileExternal: (relativePath: string) => void }): ReactNode {
  const trigger = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [state, setState] = useState<{ loading: boolean; error: string | null; data: TaskFilesSnapshot | null }>({ loading: false, error: null, data: null })

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setState({ loading: true, error: null, data: null })
    void requestTaskFiles(cardId, projectRoot)
      .then((data) => {
        if (cancelled) return
        setState({ loading: false, error: null, data })
        setExpanded(new Set(data.entries.filter((entry) => entry.kind === 'dir').map((entry) => entry.path)))
      })
      .catch((cause: unknown) => {
        if (!cancelled) setState({ loading: false, error: errorText(cause), data: null })
      })
    return () => { cancelled = true }
  }, [open, cardId, projectRoot])

  const toggle = (path: string): void => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const renderEntries = (entries: TaskFileEntry[], depth: number): ReactNode => entries.map((entry) => {
    const dir = entry.kind === 'dir'
    const isOpen = dir && expanded.has(entry.path)
    const rowStyle: CSSProperties = {
      display: 'flex', alignItems: 'center', gap: 4, border: 'none', background: 'transparent',
      padding: `3px 6px 3px ${6 + depth * 13}px`, borderRadius: 4, cursor: 'pointer', textAlign: 'left',
      color: entry.name === 'task.md' ? COLOR.text : COLOR.secondary, fontSize: fontPx(11), lineHeight: fontPx(17),
    }
    const name = <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</span>
    return (
      <div key={entry.path} style={{ display: 'flex', alignItems: 'center' }}>
        {dir ? (
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); toggle(entry.path) }}
            title={isOpen ? '收起文件夹' : '展开文件夹'}
            style={{ ...rowStyle, width: '100%' }}
          >
            <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={11} />
            <Icon name="folder" size={12} />
            {name}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); onOpenFile(entry.path); setOpen(false) }}
              title={`在右侧预览 ${windowsPath(entry.path)}`}
              style={{ ...rowStyle, flex: '1 1 auto', minWidth: 0 }}
            >
              <Icon name="file" size={11} />
              {name}
              {entry.size !== null ? <span style={{ fontSize: fontPx(9), color: COLOR.tertiary }}>{entry.size}B</span> : null}
            </button>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); onOpenFileExternal(entry.path) }}
              title={`用系统默认程序打开 ${windowsPath(entry.path)}`}
              aria-label={`用系统默认程序打开 ${entry.name}`}
              style={{ flex: '0 0 auto', border: 'none', background: 'transparent', color: COLOR.tertiary, cursor: 'pointer', padding: '3px 6px', borderRadius: 4, lineHeight: fontPx(17) }}
            >
              <Icon name="external" size={11} />
            </button>
          </>
        )}
        {isOpen && entry.children.length > 0 ? renderEntries(entry.children, depth + 1) : null}
      </div>
    )
  })

  const width = 360
  const height = 300
  const left = anchor === null || typeof window === 'undefined' ? 8 : Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8))
  const top = anchor === null || typeof window === 'undefined' ? 8 : Math.max(8, Math.min(anchor.bottom + 4, window.innerHeight - height - 8))

  return (
    <span ref={trigger} style={{ position: 'relative', display: 'inline-flex' }}>
      <ActionButton
        style={style}
        icon="file"
        compact={compact}
        onClick={() => {
          if (open) { setOpen(false); return }
          setAnchor(trigger.current?.getBoundingClientRect() ?? null)
          setOpen(true)
        }}
        title="打开任务文件（弹出任务目录文件树；点文件在右侧预览，行尾图标按钮用系统默认程序打开）"
      >打开任务文件</ActionButton>
      {open ? (
        <>
          <div onClick={(event) => { event.stopPropagation(); setOpen(false) }} style={{ position: 'fixed', inset: 0, zIndex: 60 }} />
          <div onClick={(event) => event.stopPropagation()} style={{ position: 'fixed', left, top, zIndex: 61, width, maxWidth: 'calc(100vw - 16px)', height, display: 'flex', flexDirection: 'column', background: COLOR.bg, border: `1px solid ${COLOR.border}`, borderRadius: 9, boxShadow: '0 14px 42px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 9px', borderBottom: `1px solid ${COLOR.borderSoft}` }}>
              <Icon name="file" size={12} />
              <span style={{ fontSize: fontPx(11), fontWeight: 600 }}>任务文件</span>
              <span style={{ fontSize: fontPx(9.5), color: COLOR.tertiary, fontFamily: 'ui-monospace, monospace' }}>{cardId}</span>
              <button type="button" onClick={() => setOpen(false)} style={{ marginLeft: 'auto', border: 'none', background: 'transparent', color: COLOR.secondary, cursor: 'pointer', fontSize: fontPx(13), padding: '0 2px' }} aria-label="关闭">×</button>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 3px' }}>
              {state.loading ? <div style={{ ...secondaryText({ padding: '8px 6px' }) }}>读取文件列表…</div> : null}
              {state.error !== null ? <div style={{ ...secondaryText({ padding: '8px 6px', color: COLOR.error }) }}>{state.error}</div> : null}
              {state.data !== null && state.data.entries.length === 0 ? <div style={{ ...secondaryText({ padding: '8px 6px' }) }}>任务目录为空。</div> : null}
              {state.data !== null ? renderEntries(state.data.entries, 0) : null}
            </div>
            {state.data?.truncated ? <div style={{ padding: '5px 9px', borderTop: `1px solid ${COLOR.borderSoft}`, fontSize: fontPx(9.5), color: COLOR.warn }}>文件较多，只列到上限；可在文件面板继续查看。</div> : null}
            <div style={{ padding: '4px 9px 6px', borderTop: `1px solid ${COLOR.borderSoft}`, fontSize: fontPx(9.5), color: COLOR.tertiary }}>点击文件在右侧预览 · 行尾图标按钮用系统默认程序打开</div>
          </div>
        </>
      ) : null}
    </span>
  )
}

function Pill({ children, color, filled = false, icon }: { children: ReactNode; color: string; filled?: boolean; icon?: IconName }): ReactNode {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: DETAIL_FONT.small,
        lineHeight: fontPx(18),
        padding: '0 7px',
        borderRadius: 999,
        color: filled ? COLOR.onColor : color,
        background: filled ? color : alpha(color, 10),
        border: `1px solid ${filled ? 'transparent' : alpha(color, 28)}`,
        whiteSpace: 'nowrap',
        flex: '0 0 auto',
      }}
    >
      {icon === undefined ? null : <Icon name={icon} size={11} />}
      {children}
    </span>
  )
}

function FlagPill({ flag, style }: { flag: StatusFlag; style: UiStyle }): ReactNode {
  const toneColor = flag.tone === 'error' ? COLOR.error : flag.tone === 'warn' ? COLOR.warn : flag.tone === 'info' ? COLOR.brand : COLOR.secondary
  return (
    <span
      title={flag.hint}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        fontSize: DETAIL_FONT.tiny,
        lineHeight: fontPx(17),
        color: flag.tone === 'muted' ? COLOR.tertiary : toneColor,
        background: style === 'plain' ? 'transparent' : alpha(toneColor, 8),
        border: style === 'plain' ? 'none' : `1px solid ${alpha(toneColor, 22)}`,
        borderRadius: 999,
        padding: style === 'plain' ? 0 : '0 5px',
        whiteSpace: 'nowrap',
      }}
    >
      {style === 'plain' ? null : <Icon name={flag.icon} size={10} />}
      {flag.label}
    </span>
  )
}

/* ─────────────────────────── 卡片 ─────────────────────────── */

interface TaskCardProps {
  card: CardSnapshot
  style: UiStyle
  colorStrength: number
  busyKey: string | null
  onOpen: () => void
  /** 复制任务卡名称（id）到剪贴板，供粘贴到对话框。 */
  onCopyName: () => void
  onFlow: (anchor: DOMRect) => void
  onFlowLeave: () => void
  onContinue: () => void
  onRun: () => void
  onReopen: () => void
  projectRoot: string
  onOpenTaskFile: (relativePath: string) => void
  /** 用系统默认程序打开任务目录里的一个文件（文件行末尾的图标按钮）。 */
  onOpenTaskFileExternal: (relativePath: string) => void
}

function TaskCard({ card, style, colorStrength, busyKey, onOpen, onCopyName, onFlow, onFlowLeave, onContinue, onRun, onReopen, projectRoot, onOpenTaskFile, onOpenTaskFileExternal }: TaskCardProps): ReactNode {
  const [hover, setHover] = useState(false)
  const [nameHover, setNameHover] = useState(false)
  const status = statusMeta(card)
  const category = categoryMeta(card.category)
  const flags = cardFlags(card)
  const vivid = style === 'vivid'
  const iconMode = style !== 'plain'
  const summary = flowSummary(card)
  const archived = card.archived
  const closed = isClosedCard(card)
  const tintPct = colorTintPercent(colorStrength)
  const borderColor = vivid
    ? alpha(category.color, Math.min(58, 24 + tintPct))
    : iconMode
      ? alpha(category.color, Math.min(42, 12 + Math.round(tintPct * 0.6)))
      : hover ? COLOR.border : COLOR.borderSoft
  const background = vivid
    ? tint(category.color, Math.round(tintPct * 0.8))
    : iconMode
      ? tint(category.color, Math.round(tintPct * 0.4))
      : COLOR.card
  const visibleFlags = flags.filter((flag) => flag.key !== 'archived').slice(0, 2)
  const isBusy = busyKey !== null && busyKey.startsWith(card.id)
  const goalText = plainText(card.goal)
  const nextText = plainText(card.sections.next)

  return (
    <article
      aria-label={`任务 ${card.id}：${card.title ?? '未解析'}；${status.label}；进度 ${summary.done}/${summary.total}`}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: iconMode ? '11px 12px 10px' : '10px 11px 9px',
        borderRadius: vivid ? 10 : 8,
        border: `1px solid ${borderColor}`,
        background,
        minWidth: 0,
        opacity: 1,
        overflow: 'hidden',
        transition: 'border-color 150ms ease',
      }}
    >
      {iconMode ? <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: vivid ? 4 : 3, background: category.color }} /> : null}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {iconMode ? (
          <span
            aria-hidden="true"
            style={{
              width: vivid ? 36 : 30,
              height: vivid ? 36 : 30,
              borderRadius: vivid ? 9 : 7,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: '0 0 auto',
              color: category.color,
              background: tint(category.color, Math.min(38, tintPct + 10)),
              border: `1px solid ${alpha(category.color, Math.min(58, 20 + tintPct))}`,
            }}
          >
            <Icon name={category.icon} size={vivid ? 21 : 18} />
          </span>
        ) : (
          <span><StatusDot card={card} size={8} /></span>
        )}

        <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onCopyName()
            }}
            onMouseEnter={() => setNameHover(true)}
            onMouseLeave={() => setNameHover(false)}
            title={`点击复制任务卡名称「${card.id}」到剪贴板`}
            aria-label={`复制任务卡名称 ${card.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              flex: '0 1 auto',
              minWidth: 0,
              padding: '2px 3px',
              margin: '-2px -3px',
              border: 'none',
              background: 'transparent',
              fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace',
              fontSize: fontPx(11),
              lineHeight: 1.45,
              color: nameHover ? COLOR.text : COLOR.tertiary,
              textDecoration: nameHover ? 'underline' : 'none',
              textDecorationStyle: 'dashed',
              textUnderlineOffset: 2,
              cursor: 'copy',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.id}</span>
            {nameHover ? <Icon name="copy" size={10} /> : null}
          </button>
          {card.focus ? <span title="焦点任务" style={{ color: COLOR.brand, fontSize: fontPx(12) }}>★</span> : null}
          <Pill color={status.color} filled={vivid} icon={iconMode ? status.icon : undefined}>{status.label}</Pill>
          {isBusy ? <span style={{ fontSize: fontPx(10), color: COLOR.warn }}>处理中…</span> : null}
        </div>

        <ProgressButton card={card} style={style} onOpen={onFlow} onLeave={onFlowLeave} />
      </div>

      {/* 只有这块（标题 + 目标/下一步）进详情；卡头、meta 行、动作行各自独立。 */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`打开任务详情（${card.id}）`}
        title="点击标题或描述打开详情"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          onOpen()
        }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          minWidth: 0,
          margin: '0 -6px',
          padding: '3px 6px',
          borderRadius: 7,
          cursor: 'pointer',
          background: hover ? COLOR.hover : 'transparent',
          transition: 'background 150ms ease',
        }}
      >
        <div
          style={{
            fontSize: fontPx(13.5),
            lineHeight: 1.42,
            fontWeight: 600,
            color: COLOR.text,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {card.title ?? '未解析标题'}
        </div>
        <div title={goalText === '' ? '未写目标' : goalText} style={{ display: 'flex', gap: 6, fontSize: fontPx(11.5), lineHeight: 1.5, color: goalText === '' ? COLOR.tertiary : COLOR.secondary }}>
          <span style={{ flex: '0 0 auto', color: category.color, fontSize: fontPx(10.5), lineHeight: fontPx(17) }}>目标</span>
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {goalText === '' ? '未写目标' : goalText}
          </span>
        </div>
        <div title={nextText === '' ? '未写下一步' : nextText} style={{ display: 'flex', gap: 6, fontSize: fontPx(11.5), lineHeight: 1.5, color: nextText === '' ? COLOR.tertiary : COLOR.secondary }}>
          <span style={{ flex: '0 0 auto', color: status.color, fontSize: fontPx(10.5), lineHeight: fontPx(17) }}>下一步</span>
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {nextText === '' ? '未写下一步' : nextText}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', ...secondaryText({ fontSize: fontPx(10.5) }), marginTop: 'auto' }}>
        {iconMode ? <Icon name={category.icon} size={11} /> : null}
        <span style={{ color: category.color }}>{category.label}</span>
        {card.updated === null ? null : (
          <>
            <span style={{ color: COLOR.border }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {iconMode ? <Icon name="clock" size={10} /> : null}
              更新 {shortDate(card.updated)}
            </span>
          </>
        )}
        {visibleFlags.length > 0 ? <span style={{ color: COLOR.border }}>·</span> : null}
        {visibleFlags.map((flag) => <FlagPill key={flag.key} flag={flag} style={style} />)}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1, flexWrap: 'wrap' }}>
        {closed ? (
          <>
            <ActionButton style={style} icon="refresh" tone="primary" compact disabled={isBusy} onClick={onReopen} title={`新建会话并把「${reopenPrompt(card.id)}」放进草稿，不自动发送`}>重新开启</ActionButton>
            <span style={secondaryText({ fontSize: fontPx(10.5) })}>{archived ? '归档卡只读' : '已完成'}</span>
          </>
        ) : (
          <>
            <ActionButton style={style} icon="play" tone="primary" compact disabled={isBusy} onClick={onContinue} title={`新建会话并把「${continuePrompt(card.id)}」放进草稿，不自动发送`}>继续</ActionButton>
            <ActionButton style={style} icon="bolt" compact disabled={isBusy} onClick={onRun} title={`新建会话并自动执行「${continuePrompt(card.id)}」`}>执行</ActionButton>
          </>
        )}
        <span style={{ flex: 1 }} />
        <TaskFilesButton style={style} compact cardId={card.id} projectRoot={projectRoot} onOpenFile={onOpenTaskFile} onOpenFileExternal={onOpenTaskFileExternal} />
      </div>
    </article>
  )
}

function filterLabel(filter: CardFilter): string {
  if (filter === null) return ''
  if (filter.type === 'status') return STATUS_META[filter.key as keyof typeof STATUS_META]?.label ?? filter.key
  return categoryMeta(filter.key).label
}

/* ─────────────────────────── 顶栏 / 统计 ─────────────────────────── */

function StyleSwitch({ style, onChange }: { style: UiStyle; onChange: (next: UiStyle) => void }): ReactNode {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: 2, borderRadius: 7, border: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer1 }}>
      {STYLE_META.map((item) => {
        const active = style === item.key
        return (
          <button
            key={item.key}
            type="button"
            title={item.hint}
            aria-pressed={active}
            onClick={() => onChange(item.key)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              border: 'none',
              borderRadius: 5,
              padding: '2px 7px',
              fontSize: fontPx(11),
              lineHeight: fontPx(20),
              cursor: 'pointer',
              color: active ? COLOR.text : COLOR.secondary,
              background: active ? COLOR.card : 'transparent',
              boxShadow: active ? `0 0 0 1px ${COLOR.borderSoft}` : 'none',
            }}
          >
            <Icon name={item.icon} size={13} />
            {item.label}
          </button>
        )
      })}
    </span>
  )
}

interface TopBarProps {
  style: UiStyle
  colorStrength: number
  view: TaskView
  count: number
  focusId: string | null
  loading: boolean
  config: ConfigInfoData | null
  onStyle: (next: UiStyle) => void
  onColorStrength: (next: number) => void
  onNew: () => void
  onSettings: () => void
  onRefresh: () => void
}

interface ConfigInfoData {
  projectRoot: string
  dataDir: string
  ledgerFile: string
  archiveFile: string
  configSources: {
    dataDir: ConfigSource
    ledgerName: ConfigSource
    archiveName: ConfigSource
  }
  configFile: string | null
}

const CONFIG_SOURCE_LABEL: Record<ConfigSource, string> = {
  project: '仓库 task-card.config.yml',
  plugin: '插件设置',
  default: '内置默认',
}

/** 数据源与版本（只读显示；改配置点 ⚙ 设置）。 */
function ConfigInfo({ config }: { config: ConfigInfoData | null }): ReactNode {
  const [open, setOpen] = useState(false)
  const row = (label: string, value: string): ReactNode => (
    <div style={{ display: 'flex', gap: 6, fontSize: fontPx(10.5), lineHeight: 1.55 }}>
      <span style={{ color: COLOR.tertiary, flex: '0 0 auto' }}>{label}</span>
      <span style={{ color: COLOR.secondary, wordBreak: 'break-all' }}>{value}</span>
    </div>
  )
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        title="数据源与版本（只读）"
        aria-expanded={open}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          border: `1px solid ${open ? COLOR.border : COLOR.borderSoft}`,
          borderRadius: 7,
          padding: '3px 7px',
          lineHeight: fontPx(20),
          fontSize: fontPx(12),
          cursor: 'pointer',
          color: open ? COLOR.text : COLOR.secondary,
          background: open ? COLOR.card : 'transparent',
        }}
      >
        <Icon name="info" size={13} />
      </button>
      {open ? (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            zIndex: 60,
            width: 'min(320px, 82vw)',
            border: `1px solid ${COLOR.border}`,
            borderRadius: 8,
            padding: '8px 10px',
            background: COLOR.bg,
            boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ fontSize: fontPx(11.5), fontWeight: 700 }}>数据源与版本</div>
          {config === null ? (
            <div style={{ fontSize: fontPx(10.5), color: COLOR.secondary }}>快照还未加载。</div>
          ) : (
            <>
              {row('插件', `v${__PLUGIN_VERSION__}`)}
              {row('项目根', config.projectRoot)}
              {row('数据目录', `${config.dataDir}/（${CONFIG_SOURCE_LABEL[config.configSources.dataDir]}）`)}
              {row('总账', `${config.ledgerFile}（${CONFIG_SOURCE_LABEL[config.configSources.ledgerName]}）`)}
              {row('归档', `${config.archiveFile}（${CONFIG_SOURCE_LABEL[config.configSources.archiveName]}）`)}
              {row('项目配置', config.configFile === null ? '无（用插件设置/默认）' : `${config.configFile}（优先）`)}
            </>
          )}
          <div style={{ fontSize: fontPx(10), color: COLOR.tertiary, lineHeight: 1.55, paddingTop: 2 }}>
            改目录/文件名请点 ⚙ 设置（存本机插件配置）；仓库根有 task-card.config.yml 时它优先。
          </div>
        </div>
      ) : null}
    </span>
  )
}

/** 配色滑竿：调「类型色」的底色/色条强度，不动状态色。 */
function ColorSettings({ strength, onChange }: { strength: number; onChange: (next: number) => void }): ReactNode {
  const [open, setOpen] = useState(false)
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        title="配色：任务类型颜色强度"
        aria-expanded={open}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          border: `1px solid ${open ? COLOR.border : COLOR.borderSoft}`,
          borderRadius: 7,
          padding: '2px 8px',
          fontSize: fontPx(11),
          lineHeight: fontPx(20),
          cursor: 'pointer',
          color: COLOR.text,
          background: open ? COLOR.card : 'transparent',
        }}
      >
        <Icon name="palette" size={13} /> 配色
      </button>
      {open ? (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 6px)',
              zIndex: 41,
              width: 286,
              maxWidth: 'calc(100vw - 24px)',
              background: COLOR.bg,
              border: `1px solid ${COLOR.border}`,
              borderRadius: 9,
              boxShadow: '0 12px 40px rgba(0,0,0,0.28)',
              padding: '9px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div style={{ fontSize: fontPx(11), fontWeight: 600 }}>任务类型颜色</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '4px 6px' }}>
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: fontPx(10), color: COLOR.secondary, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, background: meta.color, border: `1px solid ${alpha(meta.color, 50)}`, flex: '0 0 auto' }} />
                  {meta.label}
                </span>
              ))}
            </div>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fontPx(10.5), color: COLOR.secondary }}>
              <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>色彩强度</span>
                <span style={{ fontFamily: 'ui-monospace, monospace', color: COLOR.text }}>{strength}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={strength}
                onChange={(event) => onChange(clampColorStrength(Number(event.target.value)))}
                style={{ width: '100%', accentColor: COLOR.business, cursor: 'pointer' }}
              />
            </label>
            <div style={{ fontSize: fontPx(9.5), lineHeight: 1.5, color: COLOR.tertiary }}>
              调高会让类型色块、卡片底色和左边条更明显；状态色仍由状态胶囊与进度环表达。
            </div>
          </div>
        </>
      ) : null}
    </span>
  )
}

function TopBar({ style, colorStrength, view, count, focusId, loading, config, onStyle, onColorStrength, onNew, onSettings, onRefresh }: TopBarProps): ReactNode {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', paddingBottom: 7 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: fontPx(14), fontWeight: 700 }}>
        <Icon name="card" size={15} />
        {DISPLAY_NAME}
      </span>
      <span style={secondaryText({ fontSize: fontPx(10.5) })}>{view === 'active' ? '活跃' : '已完成'} {count} 个{focusId === null ? '' : ` · 焦点 ${focusId}`}</span>
      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
        <StyleSwitch style={style} onChange={onStyle} />
        <ColorSettings strength={colorStrength} onChange={onColorStrength} />
        <button
          type="button"
          onClick={onSettings}
          title="设置：数据目录 / 总账文件名 / 归档文件名"
          style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${COLOR.borderSoft}`, borderRadius: 7, padding: '3px 7px', lineHeight: fontPx(20), fontSize: fontPx(12), cursor: 'pointer', color: COLOR.secondary, background: 'transparent' }}
        >
          <Icon name="settings" size={13} />
        </button>
        <ConfigInfo config={config} />
        <button
          type="button"
          onClick={onNew}
          title="新建任务（新会话；可只起草或直接执行）"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: `1px solid ${alpha(COLOR.brand, 45)}`, borderRadius: 7, padding: '2px 9px', fontSize: fontPx(12), fontWeight: 600, lineHeight: fontPx(22), cursor: 'pointer', color: COLOR.brand, background: alpha(COLOR.brand, 14) }}
        >
          <Icon name="plus" size={14} /> 新建任务
        </button>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          title="重新读取任务卡文件"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: `1px solid ${COLOR.borderSoft}`, borderRadius: 7, padding: '2px 9px', fontSize: fontPx(12), lineHeight: fontPx(22), cursor: loading ? 'default' : 'pointer', color: loading ? COLOR.secondary : COLOR.text, background: 'transparent' }}
        >
          <Icon name="refresh" size={13} style={loading ? { animation: 'tc-spin 900ms linear infinite' } : undefined} />
          {loading ? '刷新中' : '刷新'}
        </button>
      </span>
    </div>
  )
}

interface StatsBarProps {
  /** 当前视图（活跃/已完成）下的卡；统计与筛选都基于它。 */
  cards: CardSnapshot[]
  /** 全部卡：只用于视图切换上的两个计数。 */
  allCards: CardSnapshot[]
  view: TaskView
  filter: CardFilter
  style: UiStyle
  open: boolean
  onToggle: () => void
  onView: (next: TaskView) => void
  onFilter: (next: Exclude<CardFilter, null>) => void
  onOpenCard: (id: string) => void
}

/** 活跃 / 已完成 视图切换（已完成默认不混在列表里）。 */
function ViewSwitch({ view, activeCount, completedCount, onChange }: { view: TaskView; activeCount: number; completedCount: number; onChange: (next: TaskView) => void }): ReactNode {
  const item = (key: TaskView, label: string, count: number): ReactNode => {
    const active = view === key
    return (
      <button
        key={key}
        type="button"
        onClick={() => onChange(key)}
        aria-pressed={active}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          border: 'none',
          borderRadius: 5,
          padding: '2px 8px',
          fontSize: fontPx(11),
          lineHeight: fontPx(19),
          cursor: 'pointer',
          color: active ? COLOR.text : COLOR.secondary,
          background: active ? COLOR.card : 'transparent',
          boxShadow: active ? `0 0 0 1px ${COLOR.borderSoft}` : 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {label} <span style={{ color: active ? COLOR.text : COLOR.tertiary, fontFamily: 'ui-monospace, monospace' }}>{count}</span>
      </button>
    )
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: 2, borderRadius: 7, border: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer1 }}>
      {item('active', '活跃', activeCount)}
      {item('completed', '已完成', completedCount)}
    </span>
  )
}

function StatsBar({ cards, allCards, view, filter, style, open, onToggle, onView, onFilter, onOpenCard }: StatsBarProps): ReactNode {
  const statuses = stateCounts(cards).filter((item) => item.count > 0)
  const categories = categoryCounts(cards)
  const activeCount = allCards.filter((card) => !isClosedCard(card)).length
  const completedCount = allCards.filter(isClosedCard).length
  const chipStyle = (selected = false, color: string = COLOR.secondary): CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    border: `1px solid ${selected ? alpha(color, 55) : style === 'plain' ? COLOR.borderSoft : 'transparent'}`,
    background: selected ? tint(color, 16) : style === 'plain' ? 'transparent' : COLOR.layer1,
    borderRadius: 999,
    padding: style === 'plain' ? 0 : '2px 8px',
    fontSize: fontPx(10.5),
    lineHeight: fontPx(19),
    color: selected ? COLOR.text : COLOR.secondary,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  })
  const selected = (type: 'status' | 'category' | 'tag', key: string): boolean => filter !== null && filter.type === type && filter.key === key
  return (
    <div style={{ position: 'relative', paddingBottom: 7 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
        <ViewSwitch view={view} activeCount={activeCount} completedCount={completedCount} onChange={onView} />
        {statuses.length > 0 ? <span style={{ color: COLOR.border, margin: '0 1px' }}>│</span> : null}
        {statuses.map((item) => (
          <button key={`s-${item.key}`} type="button" onClick={() => onFilter({ type: 'status', key: item.key })} title={`${item.label} ${item.count}：点击筛选，再点取消`} style={chipStyle(selected('status', item.key), item.color)}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: item.color }} />
            {item.label} <span style={{ color: COLOR.text }}>{item.count}</span>
          </button>
        ))}
        {categories.length > 0 ? <span style={{ color: COLOR.border, margin: '0 1px' }}>│</span> : null}
        {categories.map((item) => (
          <button key={`k-${item.key}`} type="button" onClick={() => onFilter({ type: 'category', key: item.key })} title={`${item.label} ${item.count}：点击筛选该类型，再点取消`} style={chipStyle(selected('category', item.key), item.color)}>
            {style === 'plain' ? null : <Icon name={item.icon} size={12} />}
            {item.label} <span style={{ color: COLOR.text }}>{item.count}</span>
          </button>
        ))}
        <button type="button" onClick={onToggle} title="查看全部统计明细" style={{ ...chipStyle(), color: COLOR.link, marginLeft: 'auto' }}>
          <Icon name="info" size={12} /> 明细
        </button>
      </div>

      {filter === null ? null : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 5, fontSize: fontPx(10.5), color: COLOR.secondary }}>
          <span>筛选：</span>
          <span style={{ color: COLOR.text }}>{filterLabel(filter)}</span>
          <button
            type="button"
            onClick={() => onFilter({ type: filter.type, key: filter.key })}
            style={{ border: 'none', background: 'transparent', color: COLOR.link, cursor: 'pointer', fontSize: fontPx(10.5), padding: 0 }}
          >
            清除
          </button>
        </div>
      )}

      {open ? (
        <>
          <div onClick={onToggle} style={{ position: 'fixed', inset: 0, zIndex: 30 }} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '100%',
              zIndex: 31,
              maxHeight: 360,
              overflowY: 'auto',
              background: COLOR.bg,
              border: `1px solid ${COLOR.border}`,
              borderRadius: 8,
              boxShadow: '0 10px 36px rgba(0,0,0,0.25)',
              padding: '8px 10px',
              display: 'flex',
              gap: 16,
              flexWrap: 'wrap',
              fontSize: fontPx(11),
              lineHeight: fontPx(19),
            }}
          >
            <StatsGroup title="按状态" rows={statuses.map((item) => ({ ...item, ids: cards.filter((card) => displayStatus(card) === item.key).map((card) => card.id) }))} onOpenCard={onOpenCard} />
            <StatsGroup title="按性质" rows={categories.map((item) => ({ ...item, ids: cards.filter((card) => (card.category ?? 'unknown') === item.key).map((card) => card.id) }))} onOpenCard={onOpenCard} />
          </div>
        </>
      ) : null}
    </div>
  )
}

function StatsGroup({ title, rows, onOpenCard }: { title: string; rows: Array<{ key: string; label: string; count: number; color: string; icon: IconName; ids: string[] }>; onOpenCard: (id: string) => void }): ReactNode {
  return (
    <div style={{ minWidth: 160, flex: '1 1 160px' }}>
      <div style={{ ...secondaryText({ fontSize: fontPx(10.5), marginBottom: 3 }) }}>{title}</div>
      {rows.length === 0 ? <div style={secondaryText()}>（空）</div> : rows.map((item) => (
        <div key={item.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '1px 0' }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: item.color, marginTop: 7, flex: '0 0 auto' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>{item.label}</span>
              <span style={{ color: COLOR.text }}>{item.count}</span>
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 1 }}>
              {item.ids.map((id) => (
                <button key={id} type="button" onClick={() => onOpenCard(id)} style={{ border: 'none', background: 'transparent', padding: 0, color: COLOR.link, cursor: 'pointer', fontSize: fontPx(9.5), fontFamily: 'ui-monospace, monospace' }}>
                  {id}
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────────────── 详情 ─────────────────────────── */

interface DetailViewProps {
  card: CardSnapshot
  style: UiStyle
  cardFile: CardFileState
  tab: 'preview' | 'structured'
  busyKey: string | null
  onTab: (tab: 'preview' | 'structured') => void
  onBack: () => void
  onReloadFile: () => void
  onCopyPath: (kind: 'relative' | 'absolute') => void
  relativePath: string
  absolutePath: string
  projectRoot: string
  onOpenTaskFile: (relativePath: string) => void
  /** 用系统默认程序打开任务目录里的一个文件（文件行末尾的图标按钮）。 */
  onOpenTaskFileExternal: (relativePath: string) => void
  /** 打开 `docs` 引用的项目文档（相对项目根路径；默认在 DSH 右侧预览，预览不了退回系统默认程序）。 */
  onOpenDoc: (relativePath: string) => void
  onContinue: () => void
  onRun: () => void
  onReopen: () => void
  onFlow: () => void
}

interface CardFileState {
  loading: boolean
  error: string | null
  data: CardFileSnapshot | null
}

function DetailView({ card, style, cardFile, tab, busyKey, onTab, onBack, onReloadFile, onCopyPath, relativePath, absolutePath, projectRoot, onOpenTaskFile, onOpenTaskFileExternal, onOpenDoc, onContinue, onRun, onReopen, onFlow }: DetailViewProps): ReactNode {
  const status = statusMeta(card)
  const category = categoryMeta(card.category)
  const flags = cardFlags(card)
  const summary = flowSummary(card)
  const vivid = style === 'vivid'
  const isBusy = busyKey !== null && busyKey.startsWith(card.id)
  const closed = isClosedCard(card)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1, fontSize: DETAIL_FONT.body }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 7, flexWrap: 'wrap' }}>
        <ActionButton style={style} icon="chevronLeft" compact onClick={onBack} title="返回任务列表">返回</ActionButton>
        <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: DETAIL_FONT.small, color: COLOR.tertiary }}>{card.id}</span>
        <Pill color={status.color} filled={vivid} icon={status.icon}>{status.label}</Pill>
        <Pill color={category.color} icon={category.icon}>{category.label}</Pill>
        {card.focus ? <span style={{ color: COLOR.brand, fontSize: DETAIL_FONT.small }}>★</span> : null}
        <span style={{ marginLeft: 'auto', ...secondaryText({ fontSize: DETAIL_FONT.tiny }) }}>{card.updated === null ? '' : `更新 ${card.updated}`}</span>
      </div>

      <div style={{ fontSize: DETAIL_FONT.title, fontWeight: 700, lineHeight: 1.4 }}>{card.title ?? '未解析标题'}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', marginTop: 4, ...secondaryText({ fontSize: DETAIL_FONT.tiny }) }}>
        {card.tags.length === 0 ? null : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}><Icon name="tag" size={9} />{card.tags.join(' / ')}</span>}
        {flags.map((flag) => <FlagPill key={flag.key} flag={flag} style={style} />)}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 8, flexWrap: 'wrap' }}>
        {closed ? (
          <>
            <ActionButton style={style} icon="refresh" tone="primary" disabled={isBusy} onClick={onReopen} title="新建会话并把重开提示放进草稿，不自动发送；插件本身不写任务卡">重新开启</ActionButton>
            <span style={secondaryText({ fontSize: DETAIL_FONT.tiny })}>{card.archived ? '归档卡只读' : '已完成'}</span>
          </>
        ) : (
          <>
            <ActionButton style={style} icon="play" tone="primary" disabled={isBusy} onClick={onContinue} title="新建会话，只填草稿不发送">继续任务</ActionButton>
            <ActionButton style={style} icon="bolt" disabled={isBusy} onClick={onRun} title="新建会话并自动执行">执行任务</ActionButton>
          </>
        )}
        <TaskFilesButton style={style} cardId={card.id} projectRoot={projectRoot} onOpenFile={onOpenTaskFile} onOpenFileExternal={onOpenTaskFileExternal} />
        <CopyPathButton style={style} relativePath={relativePath} absolutePath={absolutePath} onCopy={onCopyPath} />
        <ActionButton style={style} icon="branch" onClick={onFlow} title="查看流程地图">流程</ActionButton>
        <span style={{ marginLeft: 'auto', ...secondaryText({ fontSize: DETAIL_FONT.tiny }) }}>
          进度 {summary.done}/{summary.total} · 验收 {card.acceptance.done}/{card.acceptance.total}
        </span>
      </div>

      {card.docs.length === 0 ? null : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 7, flexWrap: 'wrap', ...secondaryText({ fontSize: DETAIL_FONT.tiny }) }}>
          <Icon name="file" size={10} />
          <span>必读文档</span>
          {card.docs.map((doc) => {
            const name = doc.path.split('/').pop() ?? doc.path
            if (doc.error !== null || !doc.exists) {
              return (
                <span key={doc.path} title={doc.error ?? `文件不存在：${doc.path}`} style={{ color: COLOR.warn }}>
                  {name}（{doc.error ?? '不存在'}）
                </span>
              )
            }
            return (
              <button
                key={doc.path}
                type="button"
                onClick={() => onOpenDoc(doc.path)}
                title={`在右侧预览 ${doc.path}（${doc.lines ?? '?'} 行；推进前必读）`}
                style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', color: COLOR.link, textDecoration: 'underline', fontSize: DETAIL_FONT.tiny, fontFamily: 'ui-monospace, monospace' }}
              >
                {name}
              </button>
            )
          })}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 9, padding: 2, borderRadius: 7, border: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer1, alignSelf: 'flex-start' }}>
        {/* 默认项放最左（用户 2026-12-01 定）：详情先看结构化，原文按需切过去再读。 */}
        {([['structured', '结构化', 'layers'], ['preview', '原文预览', 'file']] as const).map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => onTab(key)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 'none', borderRadius: 5, padding: '2px 9px', fontSize: DETAIL_FONT.small, lineHeight: fontPx(19), cursor: 'pointer', color: tab === key ? COLOR.text : COLOR.secondary, background: tab === key ? COLOR.card : 'transparent', boxShadow: tab === key ? `0 0 0 1px ${COLOR.borderSoft}` : 'none' }}
          >
            <Icon name={icon} size={11} /> {label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', marginTop: 7, paddingRight: 3 }}>
        {tab === 'preview' ? (
          <PreviewPane card={card} cardFile={cardFile} onReload={onReloadFile} />
        ) : (
          <StructuredPane card={card} style={style} onFlow={onFlow} />
        )}
      </div>
    </div>
  )
}

function PreviewPane({ card, cardFile, onReload }: { card: CardSnapshot; cardFile: CardFileState; onReload: () => void }): ReactNode {
  if (cardFile.loading) return <div style={secondaryText({ paddingTop: 4 })}>读取 task.md 原文…</div>
  if (cardFile.error !== null) {
    return (
      <div style={{ paddingTop: 4 }}>
        <div style={{ fontSize: DETAIL_FONT.smallBody, color: COLOR.error, marginBottom: 6 }}>原文预览失败：{cardFile.error}</div>
        <ActionButton style="icon" icon="refresh" onClick={onReload}>重试</ActionButton>
      </div>
    )
  }
  if (cardFile.data === null) return <div style={secondaryText({ paddingTop: 4 })}>还没有读到原文。</div>
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, ...secondaryText({ fontSize: DETAIL_FONT.micro }) }}>
        <span style={{ fontFamily: 'ui-monospace, monospace' }}>{cardFile.data.path}</span>
        <span style={{ marginLeft: 'auto' }}>{cardFile.data.markdown.length} 字符{cardFile.data.truncated ? '（超限截断）' : ''}</span>
      </div>
      {cardFile.data.truncated ? <div style={{ fontSize: DETAIL_FONT.small, color: COLOR.warn, marginBottom: 4 }}>文件超过 1 MiB，只预览前 1 MiB。</div> : null}
      <MarkdownView text={cardFile.data.markdown} />
    </div>
  )
}

function StructuredPane({ card, style, onFlow }: { card: CardSnapshot; style: UiStyle; onFlow: () => void }): ReactNode {
  const sectionTitle = (text: string, extra?: ReactNode): ReactNode => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '13px 0 5px', fontSize: DETAIL_FONT.small, fontWeight: 700, color: COLOR.secondary, letterSpacing: 0.2 }}>
      {text}
      {extra}
    </div>
  )
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
        <span style={{ fontSize: DETAIL_FONT.small, color: COLOR.secondary }}>状态旗标</span>
        {cardFlags(card).map((flag) => <FlagPill key={flag.key} flag={flag} style={style} />)}
        {card.category === null ? <span style={{ fontSize: DETAIL_FONT.tiny, color: COLOR.warn }}>未分类：补 `category` 后统计更准</span> : null}
      </div>

      {sectionTitle('目标')}
      <div style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.65, borderLeft: `3px solid ${categoryMeta(card.category).color}`, background: COLOR.layer1, padding: '6px 9px' }}>{card.goal ?? '（未写一句话目标）'}</div>

      {sectionTitle(`验收 ${card.acceptance.done}/${card.acceptance.total}`)}
      {card.acceptance.items.length === 0 ? <div style={secondaryText()}>未解析到 A* 验收项</div> : card.acceptance.items.map((item) => (
        <div key={item.id} style={{ display: 'flex', gap: 6, fontSize: DETAIL_FONT.smallBody, lineHeight: fontPx(20) }}>
          <span style={{ width: 13, color: item.checked ? COLOR.success : COLOR.tertiary, fontFamily: 'ui-monospace, monospace' }}>{item.checked ? '☑' : '☐'}</span>
          <span style={{ color: item.checked ? COLOR.secondary : COLOR.text }}><span style={{ fontFamily: 'ui-monospace, monospace', color: COLOR.tertiary }}>{item.id}</span> {item.text}</span>
        </div>
      ))}

      {sectionTitle(`步骤 ${stepLabel(card) ?? '未拆分'}`, <button type="button" onClick={onFlow} style={{ border: 'none', background: 'transparent', color: COLOR.link, cursor: 'pointer', fontSize: DETAIL_FONT.tiny, padding: 0 }}>流程地图</button>)}
      {card.steps === null ? <div style={secondaryText()}>旧卡没有 steps 块（合法兼容）</div> : <FlowMap card={card} style={style} />}

      {card.sections.next === null ? null : (
        <>
          {sectionTitle('下一步')}
          <div style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.65, borderLeft: `3px solid ${COLOR.brand}`, background: COLOR.layer1, padding: '6px 9px' }}>{card.sections.next}</div>
        </>
      )}

      <details style={{ marginTop: 12, border: `1px solid ${COLOR.borderSoft}`, borderRadius: 6, padding: '4px 8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: DETAIL_FONT.small, color: COLOR.secondary }}>已验证事实 {card.sections.verifiedFacts} · 关键决策 {card.sections.decisions}</summary>
        <div style={{ marginTop: 4 }}>
          {card.sections.verifiedFactsList.length === 0 ? <div style={secondaryText()}>（空）</div> : card.sections.verifiedFactsList.map((item, index) => <div key={`f-${index}`} style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.6 }}>· {item}</div>)}
          <div style={{ ...secondaryText({ margin: '7px 0 2px' }) }}>关键决策</div>
          {card.sections.decisionsList.length === 0 ? <div style={secondaryText()}>（空）</div> : card.sections.decisionsList.map((item, index) => <div key={`d-${index}`} style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.6 }}>· {item}</div>)}
        </div>
      </details>

      {card.sections.resume === null ? null : (
        <>
          {sectionTitle('Resume 指针')}
          {card.sections.resume.where === null ? null : <div style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.6 }}>做到哪：{card.sections.resume.where}</div>}
          {card.sections.resume.entry === null ? null : <div style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.6 }}>入口：{card.sections.resume.entry}</div>}
          {card.sections.resume.pauseReason === null ? null : <div style={{ fontSize: DETAIL_FONT.smallBody, lineHeight: 1.6 }}>暂停原因：{card.sections.resume.pauseReason}</div>}
        </>
      )}

      {sectionTitle('执行史')}
      <div style={secondaryText()}>共 {card.sections.executionLines} 条；按契约默认不渲染正文。需要看原文请切「原文预览」，执行史章节也是折叠的。</div>

      {card.archived ? <div style={{ marginTop: 10, ...secondaryText() }}>归档卡：状态与产物以 TASKFINISH.md / 原卡为准。</div> : null}
    </div>
  )
}

/* ─────────────────────────── 新建任务弹窗 ─────────────────────────── */

interface NewTaskDialogProps {
  style: UiStyle
  busy: boolean
  onClose: () => void
  onSubmit: (input: { title: string; category: string; goal: string }, autoRun: boolean) => void
}

function NewTaskDialog({ style, busy, onClose, onSubmit }: NewTaskDialogProps): ReactNode {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('feature')
  const [goal, setGoal] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = (autoRun: boolean): void => {
    if (title.trim() === '') {
      setError('先写任务名（白话一句话）')
      return
    }
    setError(null)
    onSubmit({ title: title.trim(), category, goal: goal.trim() }, autoRun)
  }

  const fieldStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    border: `1px solid ${COLOR.border}`,
    borderRadius: 6,
    background: COLOR.layer1,
    color: COLOR.text,
    fontSize: fontPx(12),
    padding: '5px 8px',
    outline: 'none',
  }

  return (
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 130, background: 'var(--dsw-alias-bg-mask-1)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div role="dialog" aria-modal="true" aria-label="新建任务" style={{ width: 'min(420px, 94vw)', background: COLOR.bg, border: `1px solid ${COLOR.border}`, borderRadius: 10, boxShadow: '0 18px 60px rgba(0,0,0,0.32)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 12px', borderBottom: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer1 }}>
          <Icon name="plus" size={15} />
          <span style={{ fontSize: fontPx(13), fontWeight: 700 }}>新建任务</span>
          <span style={{ ...secondaryText({ fontSize: fontPx(10) }), marginLeft: 'auto' }}>会走开卡门禁</span>
          <button type="button" onClick={onClose} aria-label="关闭" style={{ border: 'none', background: 'transparent', color: COLOR.secondary, cursor: 'pointer', padding: 2 }}><Icon name="close" size={15} /></button>
        </div>
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 9 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fontPx(11), color: COLOR.secondary }}>
            任务名（白话一句话）
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：给任务卡加流程地图" style={fieldStyle} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) submit(false) }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fontPx(11), color: COLOR.secondary }}>
            任务性质（固定分类）
            <select value={category} onChange={(event) => setCategory(event.target.value)} style={fieldStyle}>
              {Object.entries(CATEGORY_OPTIONS).map(([key, meta]) => <option key={key} value={key}>{meta.label} · {meta.hint}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fontPx(11), color: COLOR.secondary }}>
            一句话目标（可选）
            <textarea value={goal} onChange={(event) => setGoal(event.target.value)} rows={2} placeholder="说不清什么算完成就别开卡" style={{ ...fieldStyle, resize: 'vertical', fontFamily: 'inherit' }} />
          </label>
          {error === null ? null : <div style={{ fontSize: fontPx(11), color: COLOR.error }}>{error}</div>}
          <div style={{ ...secondaryText({ fontSize: fontPx(10), lineHeight: 1.55 }) }}>
            起草 = 打开新会话并把开卡指令放进输入框（不发送）；执行 = 新会话自动运行，让 agent 按门禁补问缺失信息。
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ flex: 1 }} />
            <ActionButton style={style} onClick={onClose} disabled={busy}>取消</ActionButton>
            <ActionButton style={style} icon="file" onClick={() => submit(false)} disabled={busy}>仅起草</ActionButton>
            <ActionButton style={style} icon="play" tone="primary" onClick={() => submit(true)} disabled={busy}>开始执行</ActionButton>
          </div>
        </div>
      </div>
    </div>
  )
}

const CATEGORY_OPTIONS: Record<string, { label: string; hint: string }> = CATEGORY_META

/* ─────────────────────────── 设置对话框 ─────────────────────────── */

function baseName(path: string | null): string | null {
  if (path === null || path === '') return null
  const parts = path.split('/')
  return parts[parts.length - 1] ?? null
}

function SettingsDialog({ style, snapshot, onClose, onSaved }: {
  style: UiStyle
  snapshot: TaskCardSnapshot | null
  onClose: () => void
  onSaved: () => void
}): ReactNode {
  const [loading, setLoading] = useState(true)
  const [state, setState] = useState<SettingsState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [tasksDir, setTasksDir] = useState('')
  const [ledgerName, setLedgerName] = useState('')
  const [archiveName, setArchiveName] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const next = await requestSettings(snapshot?.projectRoot ?? null)
        if (cancelled) return
        setState(next)
        setTasksDir(next.values.tasksDir !== '' ? next.values.tasksDir : 'tasks')
        setLedgerName(next.values.ledgerName !== '' ? next.values.ledgerName : 'TASKS.md')
        setArchiveName(next.values.archiveName !== '' ? next.values.archiveName : 'TASKFINISH.md')
      } catch (cause) {
        if (!cancelled) setError(errorText(cause))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const editable = state?.editable === true
  const submit = (): void => {
    if (!editable || saving) return
    setSaving(true)
    setError(null)
    void (async () => {
      try {
        await saveSettings({ tasksDir: tasksDir.trim(), ledgerName: ledgerName.trim(), archiveName: archiveName.trim() }, snapshot?.projectRoot ?? null)
        onSaved()
      } catch (cause) {
        setError(errorText(cause))
        setSaving(false)
      }
    })()
  }

  const fieldStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    border: `1px solid ${COLOR.border}`,
    borderRadius: 6,
    background: COLOR.layer1,
    color: COLOR.text,
    fontSize: fontPx(12),
    padding: '5px 8px',
    outline: 'none',
  }
  const field = (label: string, value: string, onChange: (next: string) => void): ReactNode => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: fontPx(11), color: COLOR.secondary }}>
      <span>{label}</span>
      <input
        value={value}
        disabled={!editable}
        onChange={(event) => onChange(event.target.value)}
        style={fieldStyle}
      />
    </label>
  )

  return (
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 131, background: 'var(--dsw-alias-bg-mask-1)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div role="dialog" aria-modal="true" aria-label="任务卡设置" style={{ width: 'min(440px, 94vw)', background: COLOR.bg, border: `1px solid ${COLOR.border}`, borderRadius: 10, boxShadow: '0 18px 60px rgba(0,0,0,0.32)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 12px', borderBottom: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer1 }}>
          <Icon name="settings" size={15} />
          <span style={{ fontSize: fontPx(13), fontWeight: 700 }}>任务卡设置</span>
          <span style={{ ...secondaryText({ fontSize: fontPx(10) }), marginLeft: 'auto' }}>写入项目配置</span>
          <button type="button" onClick={onClose} aria-label="关闭" style={{ border: 'none', background: 'transparent', color: COLOR.secondary, cursor: 'pointer', padding: 2 }}><Icon name="close" size={15} /></button>
        </div>
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 9 }}>
          {loading ? (
            <div style={{ ...secondaryText(), display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Icon name="refresh" size={12} style={{ animation: 'tc-spin 900ms linear infinite' }} /> 读取设置…
            </div>
          ) : (
            <>
              {field('数据目录（相对项目根）', tasksDir, setTasksDir)}
              {field('总账文件名', ledgerName, setLedgerName)}
              {field('归档文件名', archiveName, setArchiveName)}
              {snapshot === null ? null : (
                <div style={{ ...secondaryText({ fontSize: fontPx(10), lineHeight: 1.6 }) }}>
                  当前生效：{snapshot.dataDir}/（{CONFIG_SOURCE_LABEL[snapshot.configSources.dataDir]}）· {baseName(snapshot.ledger.file)} · {baseName(snapshot.archive.file)}
                </div>
              )}
              {state !== null && !state.editable ? (
                <div style={{ fontSize: fontPx(10.5), lineHeight: 1.6, color: COLOR.warn }}>{state.reason}</div>
              ) : null}
              <div style={{ ...secondaryText({ fontSize: fontPx(10), lineHeight: 1.55 }) }}>
                保存会写入当前项目的 <code>task-card.config.yml</code>：项目没有该文件时创建，只改这三个键、
                其他键与注释保持不变。git 里会出现这次改动，需要你提交。
              </div>
              {error === null ? null : <div style={{ fontSize: fontPx(11), color: COLOR.error }}>{error}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ flex: 1 }} />
                <ActionButton style={style} onClick={onClose} disabled={saving}>取消</ActionButton>
                <ActionButton style={style} icon="check" tone="primary" onClick={submit} disabled={!editable || saving}>
                  {saving ? '保存中…' : '保存到项目配置'}
                </ActionButton>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────── 主面板 ─────────────────────────── */

async function requestSnapshot(refresh: boolean, projectRoot: string | null): Promise<TaskCardSnapshot> {
  const route = refresh ? SNAPSHOT_ROUTES.refresh : SNAPSHOT_ROUTES.get
  const query = projectRoot === null ? '' : `?projectRoot=${encodeURIComponent(projectRoot)}`
  const response = await fetch(`${route}${query}`, { method: refresh ? 'POST' : 'GET' })
  const payload = (await response.json()) as { ok: boolean; data?: TaskCardSnapshot; error?: string }
  if (!response.ok || !payload.ok || payload.data === undefined) throw new Error(payload.error ?? `快照请求失败（HTTP ${response.status}）`)
  return payload.data
}

async function requestCardFile(id: string, projectRoot: string | null): Promise<CardFileSnapshot> {
  const params = new URLSearchParams({ id })
  if (projectRoot !== null) params.set('projectRoot', projectRoot)
  const response = await fetch(`${SNAPSHOT_ROUTES.card}?${params.toString()}`)
  const payload = (await response.json()) as { ok: boolean; data?: CardFileSnapshot; error?: string }
  if (!response.ok || !payload.ok || payload.data === undefined) throw new Error(payload.error ?? `原文请求失败（HTTP ${response.status}）`)
  return payload.data
}

async function requestTaskFiles(id: string, projectRoot: string | null): Promise<TaskFilesSnapshot> {
  const params = new URLSearchParams({ id })
  if (projectRoot !== null) params.set('projectRoot', projectRoot)
  const response = await fetch(`${SNAPSHOT_ROUTES.files}?${params.toString()}`)
  const payload = (await response.json()) as { ok: boolean; data?: TaskFilesSnapshot; error?: string }
  if (!response.ok || !payload.ok || payload.data === undefined) throw new Error(payload.error ?? `任务文件列表失败（HTTP ${response.status}）`)
  return payload.data
}

async function requestSettings(projectRoot: string | null): Promise<SettingsState> {
  const query = projectRoot === null ? '' : `?projectRoot=${encodeURIComponent(projectRoot)}`
  const response = await fetch(`${SNAPSHOT_ROUTES.settings}${query}`)
  const payload = (await response.json()) as { ok: boolean; data?: SettingsState; error?: string }
  if (!response.ok || !payload.ok || payload.data === undefined) throw new Error(payload.error ?? `设置读取失败（HTTP ${response.status}）`)
  return payload.data
}

async function saveSettings(values: TaskCardSettings, projectRoot: string | null): Promise<void> {
  const query = projectRoot === null ? '' : `?projectRoot=${encodeURIComponent(projectRoot)}`
  const response = await fetch(`${SNAPSHOT_ROUTES.settings}${query}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(values),
  })
  const payload = (await response.json()) as { ok: boolean; error?: string }
  if (!response.ok || !payload.ok) throw new Error(payload.error ?? `设置保存失败（HTTP ${response.status}）`)
}

interface ToastState {
  text: string
  tone: 'info' | 'success' | 'error'
  seq: number
}

interface FlowHoverState {
  cardId: string
  anchor: DOMRect | null
}

/** 集合页 + 详情页（左栏中央与右栏共用）。 */
export function TaskCardPanel(): ReactNode {
  const [snapshot, setSnapshot] = useState<TaskCardSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [style, setStyle] = useState<UiStyle>(loadStyle)
  const [colorStrength, setColorStrength] = useState<number>(loadColorStrength)
  const [view, setView] = useState<TaskView>('active')
  const [filter, setFilter] = useState<CardFilter>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [flowHover, setFlowHover] = useState<FlowHoverState | null>(null)
  const [statsOpen, setStatsOpen] = useState(false)
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false)
  const [consistencyOpen, setConsistencyOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  // 详情默认显示「结构化」（页签也在最左）；原文预览切过去才读 task.md（用户 2026-12-01 定）。
  const [detailTab, setDetailTab] = useState<'preview' | 'structured'>('structured')
  const [cardFile, setCardFile] = useState<CardFileState>({ loading: false, error: null, data: null })
  const lastRoot = useRef<string | null>(null)
  const cardFileSeq = useRef(0)

  const showToast = (text: string, tone: ToastState['tone'] = 'info'): void => setToast({ text, tone, seq: Date.now() })

  const load = async (refresh: boolean): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const projectRoot = resolveClientProjectRoot()
      lastRoot.current = projectRoot
      setSnapshot(await requestSnapshot(refresh, projectRoot))
    } catch (cause) {
      setError(errorText(cause))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(false)
  }, [])

  // 项目/工作区切换时，右侧面板可能不卸载；轮询当前会话所属目录，变了就重新拉快照。
  useEffect(() => {
    const check = (): void => {
      const next = resolveClientProjectRoot()
      if (next !== null && next !== lastRoot.current) {
        lastRoot.current = next
        void load(true)
      }
    }
    const timer = window.setInterval(check, 2500)
    window.addEventListener('focus', check)
    // Workspace/Session 列表加载完成或变化时也立刻检查，避免首屏短暂读到回退根。
    const sessions = runtime.sessions ?? runtimeContext?.get?.<SessionsFace>('sessions')
    const workspaces = runtime.workspaces ?? runtimeContext?.get?.<WorkspacesFace>('workspaces')
    const unsubscribeSessions = sessions?.list?.subscribe?.(check)
    const unsubscribeWorkspaces = workspaces?.list.subscribe?.(check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
      unsubscribeSessions?.()
      unsubscribeWorkspaces?.()
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STYLE_KEY, style)
    } catch {
      // 忽略：隐私模式/测试环境。
    }
  }, [style])

  useEffect(() => {
    try {
      localStorage.setItem(COLOR_STRENGTH_KEY, String(clampColorStrength(colorStrength)))
    } catch {
      // 忽略：隐私模式/测试环境。
    }
  }, [colorStrength])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [view, filter])

  useEffect(() => {
    if (toast === null) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const detail = detailId === null ? null : (snapshot?.cards ?? []).find((card) => card.id === detailId) ?? null
  const flowCard = flowHover === null ? null : (snapshot?.cards ?? []).find((card) => card.id === flowHover.cardId) ?? null
  const allCards = snapshot?.cards ?? []
  const completedCount = allCards.filter(isClosedCard).length
  const activeCount = allCards.length - completedCount
  const scopeCards = viewCards(allCards, view)
  const filteredCards = sortCards(scopeCards.filter((card) => matchesFilter(card, filter)))
  const visibleCards = filteredCards.slice(0, visibleCount)
  const remainingCards = Math.max(0, filteredCards.length - visibleCards.length)
  const flowTimer = useRef<number | null>(null)

  const cancelFlowClose = (): void => {
    if (flowTimer.current !== null) {
      window.clearTimeout(flowTimer.current)
      flowTimer.current = null
    }
  }
  const openFlow = (cardId: string, anchor: DOMRect | null): void => {
    cancelFlowClose()
    setFlowHover({ cardId, anchor })
  }
  const scheduleFlowClose = (): void => {
    cancelFlowClose()
    flowTimer.current = window.setTimeout(() => setFlowHover(null), 220)
  }
  const closeFlow = (): void => {
    cancelFlowClose()
    setFlowHover(null)
  }

  useEffect(() => () => {
    if (flowTimer.current !== null) window.clearTimeout(flowTimer.current)
  }, [])

  const reloadFile = (id: string): void => {
    const seq = ++cardFileSeq.current
    setCardFile({ loading: true, error: null, data: null })
    const projectRoot = snapshot?.projectRoot ?? resolveClientProjectRoot()
    void requestCardFile(id, projectRoot)
      .then((data) => {
        // 快速切换卡片/项目时，旧请求晚到不能覆盖新卡片。
        if (seq === cardFileSeq.current) setCardFile({ loading: false, error: null, data })
      })
      .catch((cause: unknown) => {
        if (seq === cardFileSeq.current) setCardFile({ loading: false, error: errorText(cause), data: null })
      })
  }

  useEffect(() => {
    if (detailId === null) {
      cardFileSeq.current += 1
      setCardFile({ loading: false, error: null, data: null })
      return
    }
    // 停在「结构化」页签时用不到原文，不读；在途的旧请求作废，已经读到的内容留着。
    if (detailTab !== 'preview') {
      cardFileSeq.current += 1
      return
    }
    reloadFile(detailId)
    // 切换详情卡、项目根变化、或切回原文页签时重新拉原文；普通刷新列表不覆盖已打开的详情。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailId, snapshot?.projectRoot, detailTab])

  const openDetail = (id: string): void => {
    setDetailId(id)
    // 每次进详情都回到默认的「结构化」页签，不沿用上一张卡停在的页签。
    setDetailTab('structured')
    setStatsOpen(false)
    closeFlow()
  }

  const changeView = (next: TaskView): void => {
    setView(next)
    setFilter(null)
    setVisibleCount(PAGE_SIZE)
    setStatsOpen(false)
  }

  const chooseFilter = (next: Exclude<CardFilter, null>): void => {
    setFilter((current) => current !== null && current.type === next.type && current.key === next.key ? null : next)
    setVisibleCount(PAGE_SIZE)
    setStatsOpen(false)
  }

  /** 新建会话：autoRun=false 只填草稿，true 自动发送。 */
  const startSession = async (prompt: string, autoRun: boolean): Promise<void> => {
    const sessions = runtime.sessions ?? runtimeContext?.get?.<SessionsFace>('sessions')
    const workspace = runtime.uiWorkspace ?? runtimeContext?.get?.<UiWorkspaceFace>('uiWorkspace')
    if (sessions === undefined || workspace === undefined) {
      throw new Error('宿主会话服务不可用（sessions / uiWorkspace 未注入）；可先复制 prompt 手动粘贴')
    }
    const target = resolveClientProjectTarget()
    if (target.path === null) {
      throw new Error('没有找到当前会话的项目根，未新建会话；请先在项目里打开一个会话')
    }
    if (target.workspaceId === null) {
      throw new Error('没有找到当前会话所属工作区，未新建会话（避免建到无项目的空会话）；请先在该项目的会话里重试')
    }
    const draftConversation = autoRun ? undefined : runtime.conversation ?? runtimeContext?.get?.<ConversationFace>('conversation')
    if (!autoRun && draftConversation === undefined) {
      throw new Error('宿主输入框服务不可用（conversation 未注入），未新建会话；可先复制 prompt 手动粘贴')
    }
    // 必须用 workspaceId 建会话；只传 cwd 会得到一个未挂到项目的空白会话。
    const createOptions = sessionCreateOptions(target)
    if (createOptions === null) throw new Error('没有找到当前会话所属工作区，未新建会话')
    const id = await sessions.create(createOptions)
    const reference = sessions.retain(id, { source: 'taskCard' })
    try {
      await reference.ready
      if (!autoRun) {
        if (draftConversation === undefined) throw new Error('宿主输入框服务不可用（conversation 未注入）')
        const result = draftConversation.input.requestDraftInitialization(reference.binding, { prompt, whenDraftExists: 'replace' })
        if (result === 'blocked') throw new Error('新会话输入框正忙，草稿没有写入；请稍后重试')
      }
      workspace.openSession(id)
      if (autoRun) {
        const result = await reference.binding.session.prompt([{ type: 'text', text: prompt }], 'queue')
        if (!result.ok) throw new Error(`自动执行没有送达：${result.error?.message ?? result.error?.code ?? '宿主拒绝'}`)
      }
    } finally {
      reference.release()
    }
  }

  const runAction = async (key: string, action: () => Promise<void>, success: string): Promise<void> => {
    if (busyKey !== null) return
    setBusyKey(key)
    try {
      await action()
      showToast(success, 'success')
    } catch (cause) {
      showToast(errorText(cause), 'error')
    } finally {
      setBusyKey(null)
    }
  }

  const handleContinue = (card: CardSnapshot): void => {
    const prompt = continuePrompt(card.id)
    void runAction(`continue:${card.id}`, async () => {
      await startSession(prompt, false)
    }, `已在新会话草稿里填入「${prompt}」，没有自动发送`)
  }

  const handleRun = (card: CardSnapshot): void => {
    const prompt = continuePrompt(card.id)
    void runAction(`run:${card.id}`, async () => {
      await startSession(prompt, true)
    }, `已在新会话自动执行「${prompt}」`)
  }

  const handleReopen = (card: CardSnapshot): void => {
    const prompt = reopenPrompt(card.id)
    void runAction(`reopen:${card.id}`, async () => {
      await startSession(prompt, false)
    }, `已在新会话草稿里填入「${prompt}」，没有自动发送`)
  }

  const handleNewTask = (input: { title: string; category: string; goal: string }, autoRun: boolean): void => {
    const prompt = buildNewTaskPrompt(input.title, input.category, input.goal)
    void runAction('new-task', async () => {
      await startSession(prompt, autoRun)
      setNewTaskOpen(false)
    }, autoRun ? '已在新会话执行开卡指令' : '已在新会话草稿里填入开卡指令，没有自动发送')
  }

  /**
   * 把一个文件交给 DSH 右栏自带预览。成功返回 null；预览不了时返回原因，由调用方退回系统默认程序。
   * 预览不了的情形：右侧栏服务拿不到、没有当前会话、读不到会话的工作目录、
   * 文件不在当前会话的工作区里（DSH 只读工作区里的文件）、宿主拒绝这个地址。
   */
  const tryPreviewInSidebar = (absolutePath: string): string | null => {
    const sidebar = runtime.sidebarRight ?? runtimeContext?.get?.<SidebarRightFace>('sidebarRight')
    if (sidebar === undefined) return '当前环境没有 DSH 右侧栏预览服务'
    const sessionId = sidebar.mounted?.getSnapshot() ?? currentSessionId()
    if (sessionId === undefined || sessionId === null) return '没有找到当前会话'
    const workspace = resolveClientProjectTarget(runtime, sessionId).path
    if (workspace === null) return '读不到当前会话的工作目录'
    if (!isInsideDirectory(workspace, absolutePath)) return '这个文件不在当前会话的工作区里，DSH 预览打不开'
    try {
      sidebar.openResource(sessionFileAddress(sessionId, absolutePath))
      return null
    } catch (cause) {
      return `DSH 预览没打开（${errorText(cause)}）`
    }
  }

  /** 用系统默认程序打开一个文件（只读动作，不改文件）。`desktopFiles.open` 要宿主文件系统语法。 */
  const openWithSystem = async (absolutePath: string): Promise<void> => {
    const remote = runtime.remote ?? runtimeContext?.get?.<RemoteFace>('remote')
    if (remote === undefined) throw new Error('宿主文件服务不可用（remote 未注入）')
    // Windows 盘符路径统一反斜杠，POSIX 原样。
    const hostPath = /^[A-Za-z]:[\\/]/.test(absolutePath) ? windowsPath(absolutePath) : absolutePath
    const result = await remote.desktopFiles.open({ path: hostPath })
    if (!result.ok) throw new Error(`打开文件失败：${result.error?.message ?? '宿主拒绝'}`)
  }

  /**
   * 打开项目里的一个文件（只读动作）。默认先交给 DSH 右栏预览；预览不了就用系统默认程序打开，
   * 并把原因和「已改用系统默认程序」一起提示出来，不静默换方式。`mode: 'system'` 直接用系统默认程序。
   */
  const openProjectFile = (absolutePath: string, displayName: string, mode: 'preview' | 'system'): void => {
    void (async () => {
      try {
        const reason = mode === 'system' ? '' : tryPreviewInSidebar(absolutePath)
        if (reason === null) {
          showToast(`已在右侧预览 ${displayName}`, 'success')
          return
        }
        try {
          await openWithSystem(absolutePath)
        } catch (cause) {
          throw new Error(reason === '' ? errorText(cause) : `${reason}；改用系统默认程序也没打开：${errorText(cause)}`)
        }
        showToast(
          reason === '' ? `已用系统默认程序打开 ${displayName}` : `${reason}，已改用系统默认程序打开 ${displayName}`,
          reason === '' ? 'success' : 'info',
        )
      } catch (cause) {
        showToast(errorText(cause), 'error')
      }
    })()
  }

  /** 打开任务目录里的一个文件；`relativePath` 相对卡目录。点文件名走 DSH 预览，行尾图标走系统默认程序。 */
  const handleOpenTaskFile = (card: CardSnapshot, relativePath: string, mode: 'preview' | 'system'): void => {
    if (snapshot === null) {
      showToast('快照还没加载', 'error')
      return
    }
    openProjectFile(joinProjectPath(joinProjectPath(snapshot.projectRoot, card.dir), relativePath), windowsPath(relativePath), mode)
  }

  /** 打开 `docs` 引用的项目文档（相对项目根；只读，不改任务状态）：默认在 DSH 右侧预览。 */
  const handleOpenDoc = (relativePath: string): void => {
    if (snapshot === null) {
      showToast('快照还没加载', 'error')
      return
    }
    openProjectFile(joinProjectPath(snapshot.projectRoot, relativePath), relativePath, 'preview')
  }

  const copyText = (text: string, label: string): void => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(text)
        showToast(`已复制${label}`, 'success')
      } catch {
        showToast(`复制失败，请手动复制：${text}`, 'error')
      }
    })()
  }

  const diagnostics = snapshot === null ? [] : [...snapshot.diagnostics, ...snapshot.cards.flatMap((card) => card.diagnostics.map((item) => `${card.id}: ${item}`))]
  const consistencyIssues = snapshot === null ? [] : ledgerMismatches(snapshot)
  // 空项目判定不能只看诊断文案：数据目录存在但总账/归档还没建时，诊断里没有「数据目录不存在」，
  // 旧条件会把「刚建 tasks/ 的空项目」误判成「有数据但当前视图没有活跃任务」。
  const noTaskData = snapshot !== null && snapshot.cards.length === 0
    && snapshot.ledger.rows.length === 0 && snapshot.archive.rows.length === 0

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: COLOR.bg, color: COLOR.text, fontSize: fontPx(12.5), padding: '10px 12px 8px' }}>
      <style>{'@keyframes tc-spin { to { transform: rotate(360deg) } }'}</style>

      {detail === null ? (
        <>
          <TopBar
            style={style}
            colorStrength={colorStrength}
            view={view}
            count={scopeCards.length}
            focusId={snapshot?.focusId ?? null}
            loading={loading}
            config={snapshot === null ? null : {
              projectRoot: snapshot.projectRoot,
              dataDir: snapshot.dataDir,
              ledgerFile: snapshot.ledger.file,
              archiveFile: snapshot.archive.file,
              configSources: snapshot.configSources,
              configFile: snapshot.configFile,
            }}
            onStyle={setStyle}
            onColorStrength={setColorStrength}
            onNew={() => setNewTaskOpen(true)}
            onSettings={() => setSettingsOpen(true)}
            onRefresh={() => void load(true)}
          />
          {snapshot === null ? null : (
            <StatsBar
              cards={scopeCards}
              allCards={allCards}
              view={view}
              filter={filter}
              style={style}
              open={statsOpen}
              onToggle={() => setStatsOpen((value) => !value)}
              onView={changeView}
              onFilter={chooseFilter}
              onOpenCard={openDetail}
            />
          )}
        </>
      ) : (
        <DetailView
          card={detail}
          style={style}
          cardFile={cardFile}
          tab={detailTab}
          busyKey={busyKey}
          onTab={setDetailTab}
          onBack={() => setDetailId(null)}
          onReloadFile={() => reloadFile(detail.id)}
          relativePath={windowsPath(detail.dir)}
          absolutePath={windowsPath(snapshot === null ? detail.dir : joinProjectPath(snapshot.projectRoot, detail.dir))}
          projectRoot={snapshot?.projectRoot ?? ''}
          onOpenTaskFile={(path) => handleOpenTaskFile(detail, path, 'preview')}
          onOpenTaskFileExternal={(path) => handleOpenTaskFile(detail, path, 'system')}
          onOpenDoc={handleOpenDoc}
          onCopyPath={(kind) => copyText(
            kind === 'relative'
              ? windowsPath(detail.dir)
              : windowsPath(snapshot === null ? detail.dir : joinProjectPath(snapshot.projectRoot, detail.dir)),
            kind === 'relative' ? '任务文件夹相对路径' : '任务文件夹绝对路径',
          )}
          onContinue={() => handleContinue(detail)}
          onRun={() => handleRun(detail)}
          onReopen={() => handleReopen(detail)}
          onFlow={() => openFlow(detail.id, null)}
        />
      )}

      {diagnostics.length > 0 && detail === null ? (
        <div style={{ paddingBottom: 4 }}>
          <button type="button" onClick={() => setDiagnosticsOpen((value) => !value)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: fontPx(10.5), color: noTaskData ? COLOR.secondary : COLOR.warn, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}>
            <Icon name={noTaskData ? 'info' : 'alert'} size={11} />
            {noTaskData
              ? `这个项目还没有任务卡数据（${diagnostics.length} 条诊断）`
              : `${diagnostics.length} 条数据告警（${diagnosticsOpen ? '收起' : '点开看明细'}；只读、不自动修复）`}
          </button>
          {diagnosticsOpen ? (
            <div style={{ marginTop: 3, maxHeight: 110, overflowY: 'auto', border: `1px solid ${COLOR.borderSoft}`, borderRadius: 6, padding: '4px 8px', background: COLOR.layer1 }}>
              {diagnostics.map((item, index) => <div key={`diag-${index}`} style={{ fontSize: fontPx(10.5), lineHeight: fontPx(18), color: COLOR.secondary }}>· {item}</div>)}
            </div>
          ) : null}
        </div>
      ) : null}

      {consistencyIssues.length > 0 && detail === null ? (
        <div style={{ paddingBottom: 4 }}>
          <button type="button" onClick={() => setConsistencyOpen((value) => !value)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: DETAIL_FONT.small, color: COLOR.error, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}>
            <Icon name="alert" size={11} />
            只读一致性告警：卡与总账有 {consistencyIssues.length} 处不一致（{consistencyOpen ? '收起' : '点开看明细'}；插件不会改文件）
          </button>
          {consistencyOpen ? (
            <div style={{ marginTop: 3, maxHeight: 130, overflowY: 'auto', border: `1px solid ${alpha(COLOR.error, 35)}`, borderRadius: 6, padding: '4px 8px', background: COLOR.layer1 }}>
              {consistencyIssues.map((item, index) => <div key={`consistency-${index}`} style={{ fontSize: DETAIL_FONT.small, lineHeight: fontPx(18), color: COLOR.secondary }}>· {item}</div>)}
              <div style={{ marginTop: 3, fontSize: DETAIL_FONT.micro, color: COLOR.tertiary }}>以上只提示；请手动核对 task.md 与 TASKS.md 后修正，插件只读。</div>
            </div>
          ) : null}
        </div>
      ) : null}

      {detail === null ? (
        loading && snapshot === null ? (
          <div style={{ ...secondaryText(), paddingTop: 8, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Icon name="refresh" size={12} style={{ animation: 'tc-spin 900ms linear infinite' }} /> 加载任务卡…
          </div>
        ) : error !== null && snapshot === null ? (
          <div style={{ paddingTop: 8 }}>
            <div style={{ fontSize: fontPx(12), color: COLOR.error, marginBottom: 6 }}>快照读取失败：{error}</div>
            <ActionButton style={style} icon="refresh" onClick={() => void load(true)}>重试</ActionButton>
          </div>
        ) : scopeCards.length === 0 ? (
          <div style={{ paddingTop: 8 }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '12px 14px',
                border: `1px solid ${noTaskData ? COLOR.borderSoft : alpha(COLOR.business, 28)}`,
                borderRadius: 9,
                background: noTaskData ? COLOR.layer1 : tint(COLOR.business, 5),
              }}
            >
              <div style={{ fontSize: fontPx(13), fontWeight: 600 }}>
                {noTaskData
                  ? '这个项目还没有任务卡'
                  : view === 'active'
                    ? '没有活跃任务'
                    : '还没有已完成任务'}
              </div>
              {snapshot !== null ? <div style={{ ...secondaryText(), wordBreak: 'break-all' }}>数据源：{snapshot.dataDir}/（项目根 {snapshot.projectRoot}，{CONFIG_SOURCE_LABEL[snapshot.configSources.dataDir]}）</div> : null}
              <div style={{ ...secondaryText(), lineHeight: 1.6 }}>
                {noTaskData
                  ? '当前项目没有读到 tasks/ 数据。可以直接新建任务，agent 会按开卡门禁创建 tasks/ 和总账；也可以先在项目里建好 tasks/ 再刷新。'
                  : view === 'active'
                    ? `已完成/归档的 ${completedCount} 个任务在顶部「已完成」视图里，默认不混在活跃列表。`
                    : `还有 ${activeCount} 个活跃任务在「活跃」视图；关单后归档的任务会出现在这里。`}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', paddingTop: 1 }}>
                {view === 'active' && completedCount > 0 ? (
                  <ActionButton style={style} icon="check" tone="primary" onClick={() => changeView('completed')}>查看已完成（{completedCount}）</ActionButton>
                ) : null}
                {view === 'completed' && activeCount > 0 ? (
                  <ActionButton style={style} icon="list" tone="primary" onClick={() => changeView('active')}>查看活跃（{activeCount}）</ActionButton>
                ) : null}
                <ActionButton style={style} icon="plus" tone={noTaskData || (view === 'active' && completedCount === 0) ? 'primary' : 'secondary'} onClick={() => setNewTaskOpen(true)}>新建任务</ActionButton>
              </div>
            </div>
          </div>
        ) : filteredCards.length === 0 ? (
          <div style={{ paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: fontPx(12) }}>当前筛选没有匹配任务。</div>
            <ActionButton style={style} icon="close" onClick={() => setFilter(null)}>清除筛选</ActionButton>
          </div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingBottom: 8, marginTop: 2 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                gap: 10,
                alignContent: 'start',
              }}
            >
              {visibleCards.map((card) => (
                <TaskCard
                  key={card.dir}
                  card={card}
                  style={style}
                  colorStrength={colorStrength}
                  busyKey={busyKey}
                  onOpen={() => openDetail(card.id)}
                  onCopyName={() => copyText(card.id, `任务卡名称 ${card.id}`)}
                  onFlow={(anchor) => openFlow(card.id, anchor)}
                  onFlowLeave={scheduleFlowClose}
                  onContinue={() => handleContinue(card)}
                  onRun={() => handleRun(card)}
                  onReopen={() => handleReopen(card)}
                  projectRoot={snapshot?.projectRoot ?? ''}
                  onOpenTaskFile={(path) => handleOpenTaskFile(card, path, 'preview')}
                  onOpenTaskFileExternal={(path) => handleOpenTaskFile(card, path, 'system')}
                />
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 2px' }}>
              {remainingCards > 0 ? (
                <ActionButton style={style} icon="chevronDown" onClick={() => setVisibleCount((value) => value + PAGE_SIZE)}>
                  加载更多（剩余 {remainingCards} 个）
                </ActionButton>
              ) : filteredCards.length > PAGE_SIZE ? (
                <span style={secondaryText({ fontSize: fontPx(10) })}>已加载全部 {filteredCards.length} 个</span>
              ) : (
                <span style={secondaryText({ fontSize: fontPx(10) })}>共 {filteredCards.length} 个</span>
              )}
            </div>
          </div>
        )
      ) : null}

      {flowCard === null ? null : (
        <FlowPopover
          card={flowCard}
          style={style}
          anchor={flowHover === null ? null : flowHover.anchor}
          onEnter={cancelFlowClose}
          onLeave={scheduleFlowClose}
          onClose={closeFlow}
        />
      )}
      {newTaskOpen ? <NewTaskDialog style={style} busy={busyKey === 'new-task'} onClose={() => setNewTaskOpen(false)} onSubmit={handleNewTask} /> : null}
      {settingsOpen ? (
        <SettingsDialog
          style={style}
          snapshot={snapshot}
          onClose={() => setSettingsOpen(false)}
          onSaved={() => {
            setSettingsOpen(false)
            showToast('已保存到 task-card.config.yml（git 里会出现改动）', 'success')
            window.setTimeout(() => void load(true), 250)
          }}
        />
      ) : null}

      {toast === null ? null : (
        <div
          role="status"
          onClick={() => setToast(null)}
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 10,
            zIndex: 140,
            padding: '6px 10px',
            borderRadius: 7,
            background: toast.tone === 'error' ? tint(COLOR.error, 16) : toast.tone === 'success' ? tint(COLOR.success, 16) : COLOR.layer2,
            border: `1px solid ${toast.tone === 'error' ? alpha(COLOR.error, 45) : toast.tone === 'success' ? alpha(COLOR.success, 45) : COLOR.border}`,
            fontSize: fontPx(11),
            lineHeight: 1.5,
            color: COLOR.text,
            cursor: 'pointer',
            boxShadow: '0 6px 24px rgba(0,0,0,0.2)',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  )
}

/* ───────────────────────────── 入口注册 ───────────────────────────── */

export function TaskCardIcon({ size = 18 }: { size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  )
}

export function apply(ctx: ClientContext): void {
  runtime = captureRuntime(ctx)
  runtimeContext = ctx
  const effect = ctx.effect ?? ((fn: () => (() => void) | void) => void fn())
  const slots = ctx.slots
  // 2026-11-13 用户验收：不需要全屏 UI，只保留右栏（左栏图标与中央 main 注册已移除）。
  const rightTabs = ctx.sidebarRightTabs
  if (rightTabs !== undefined && slots !== undefined) {
    effect(() => rightTabs.register({
      id: PANEL_ID,
      kind: TAB_KIND,
      title: () => DISPLAY_NAME,
      guide: [{ id: 'task-card', order: 20, title: () => DISPLAY_NAME, description: () => `只读${DISPLAY_NAME}看板（集合页 / 详情）`, icon: TaskCardIcon }],
      // 2026-12-01 用户实测：切到预览再切回「任务卡」，看板回到列表首页。声明保留面板后状态不丢；
      // 代价是访问过的面板在后台保持挂载（项目根轮询继续跑），影响小。
      keepMounted: true,
    }), 'task-card: right sidebar tab type')
    effect(() => {
      slots.inject('sidebar.right.pane.tab', () => slots.register({ name: 'sidebar.right.pane.tab', key: PANEL_ID }, TaskCardPanel))
    }, 'task-card: right sidebar pane body')
  }
}

/** 仅供本仓库自检（不是插件 API）。 */
export const __test = {
  statusRank,
  sortCards,
  stateCounts,
  categoryCounts,
  stepLabel,
  displayStatus,
  cardFlags,
  flowSummary,
  progressArcColor,
  fontPx,
  categoryMeta,
  clampColorStrength,
  colorTintPercent,
  isClosedCard,
  matchesFilter,
  viewCards,
  PAGE_SIZE,
  continuePrompt,
  reopenPrompt,
  persistedSessionId,
  sessionCwdForSession,
  sessionCreateOptions,
  windowsPath,
  workspacePathForSession,
  buildNewTaskPrompt,
  joinProjectPath,
  ledgerMismatches,
  sessionFileAddress,
  isInsideDirectory,
  centeredScrollTop,
}
