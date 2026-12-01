/**
 * Host 半侧入口（ESM，构建到 `lib/index.js`）。
 *
 * 职责：注册只读 HTTP 命名路由，把数据目录解析成快照 JSON。
 * 红线：**永远不写任务状态**；本插件对 `tasks/` 只读。
 *
 * 传输选择（M2.2）：走 DSH 宿主自带的 `webServer` 命名路由，而不是 Typert/generated
 * remote（后者要代码生成，M2 用不上）。证据：多个已装第三方插件用
 * `ctx.webServer.register({ kind, path, handler })` 做 host↔client 数据通道
 * （如 dsh-plugin-subagent-director/lib/remote.js、dsh-better-sidebar）。
 *
 * M2.2 不做内容缓存：get 与 refresh 都现场读盘（refresh = 显式刷新语义占位）。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { existsSync } from 'node:fs'
import { basename, dirname, isAbsolute, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SNAPSHOT_ROUTES,
  PLUGIN_ID,
  type SettingsState,
  type TaskCardSettings,
  type TaskCardSnapshot,
} from '../shared/protocol.js'
import { readSnapshot, resolveConfig, type PluginConfig, type ResolvedConfig } from './snapshot.js'
import { CardFileError, readCardFile, readTaskFiles } from './snapshot.js'
import { loadBundledSkill, registerBundledSkill, type SkillHostContext } from './skill.js'
import { CONFIG_FILE, writeProjectConfig } from './config-file.js'
import { parseCard } from './card.js'
import { parseArchive, parseLedger } from './ledger.js'
import { splitFrontMatter, splitSections } from './markdown.js'
import { parseYaml } from './yaml.js'

export const name = PLUGIN_ID

/** 需要宿主提供的服务：只有 web 载体有 webServer（TUI 里插件不激活即可）。 */
export const inject = ['webServer']

/** Cordis 传给插件的上下文（只声明本插件实际用到的部分）。 */
export interface HostContext {
  get<T = unknown>(name: string): T | undefined
  effect<T>(fn: () => (() => T) | void, label?: string): void
  logger?: { warn(...args: unknown[]): void }
  /** Cordis 的「等某个服务可用再执行」；用于可选依赖（skills），缺失时不影响插件本身。 */
  inject?: (deps: string[], callback: (ctx: HostContext) => unknown) => unknown
}

interface WebServerLike {
  register(route: {
    kind: 'exact' | 'prefix'
    path: string
    handler: (req: IncomingMessage, res: ServerResponse) => void
  }): () => void
}

interface WorkingDirectoryLike {
  defaultDirectory?: string
}

/** 本模块所在目录（lib/）→ 包根 → 仓库根猜测（本地 link 安装时可用；发布后仅作兜底）。 */
const MODULE_DIR = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT_GUESS = resolve(MODULE_DIR, '../../..')

/** 该项目根下是否有任务数据目录（用来判断"这个根对不对"）。 */
function hasTaskData(root: string): boolean {
  try {
    return existsSync(resolveConfig(root).dataDir)
  } catch {
    return false
  }
}

export interface ProjectRootResolution {
  root: string
  /** 尝试过的候选根（按优先级），供诊断展示"到底读的是哪"。 */
  tried: string[]
}

/**
 * 解析项目根（M3 修复：原实现只看 workingDirectory/cwd，桌面应用里会解析到无关目录，
 * 表现为 3 条"总账/归档/数据目录不存在"告警 + 0 张卡）。
 * 优先级：插件行 config.projectRoot（显式信任）> **客户端上报的当前工作区根**（必须是绝对路径
 * 且真的有数据目录，用于多项目切换）> 宿主工作目录（且真的有 tasks/）>
 * 本地 link 安装的仓库根 > 进程 cwd > 第一个候选（让读盘失败进 diagnostics 而不是抛错）。
 */
function resolveProjectRoot(ctx: HostContext, config: PluginConfig, requestedRoot?: string | null): ProjectRootResolution {
  const explicit = config.projectRoot !== undefined && config.projectRoot !== '' ? config.projectRoot : null
  if (explicit !== null) return { root: explicit, tried: [explicit] }

  const tried: string[] = []
  const requested = requestedRoot !== undefined && requestedRoot !== null && requestedRoot !== '' && isAbsolute(requestedRoot)
    ? requestedRoot
    : null
  if (requested !== null) {
    // 客户端上报的是“当前项目”：即使没有 tasks/ 也停在它上面，返回空快照 + 诊断；
    // 不能再回退到插件安装仓库，否则别的项目会显示本仓库内容（2026-11-13 用户报的 BUG）。
    return { root: requested, tried: [requested] }
  }

  const candidates: string[] = []
  const workingDirectory = ctx.get<WorkingDirectoryLike>('workingDirectory')
  if (workingDirectory?.defaultDirectory !== undefined && workingDirectory.defaultDirectory !== '') {
    candidates.push(workingDirectory.defaultDirectory)
  }
  candidates.push(REPO_ROOT_GUESS, process.cwd())

  const unique = [...new Set(candidates)]
  for (const candidate of unique) {
    tried.push(candidate)
    if (hasTaskData(candidate)) return { root: candidate, tried }
  }
  return { root: unique[0] ?? process.cwd(), tried }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = `${JSON.stringify(payload)}\n`
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': String(Buffer.byteLength(body)),
  })
  res.end(body)
}

/** 组装一次快照：失败/读错目录时把"试过哪些根"追加进 diagnostics，方便面板排查。 */
function buildSnapshot(ctx: HostContext, config: PluginConfig, requestedRoot?: string | null): TaskCardSnapshot {
  const resolution = resolveProjectRoot(ctx, config, requestedRoot)
  const snapshot = readSnapshot({ projectRoot: resolution.root, pluginConfig: config })
  if (requestedRoot !== undefined && requestedRoot !== null && requestedRoot !== '' && resolution.root !== requestedRoot) {
    snapshot.diagnostics.push(`客户端项目根不可用：${requestedRoot}；已回退到 ${resolution.root}`)
  } else if (requestedRoot !== undefined && requestedRoot !== null && requestedRoot !== '' && snapshot.diagnostics.some((item) => item.startsWith('数据目录不存在'))) {
    snapshot.diagnostics.push(`客户端项目根没有任务数据：${requestedRoot}`)
  }
  if (snapshot.diagnostics.some((item) => item.startsWith('数据目录不存在'))) {
    snapshot.diagnostics.push(`未找到任务数据；已尝试项目根：${resolution.tried.join('、')}`)
  }
  return snapshot
}

/** 组装一次单卡原文：项目根解析与快照同一条链。 */
function buildCardFile(ctx: HostContext, config: PluginConfig, id: string, requestedRoot?: string | null) {
  const resolution = resolveProjectRoot(ctx, config, requestedRoot)
  return readCardFile({ projectRoot: resolution.root, pluginConfig: config }, id)
}

/** 组装一次任务文件树：项目根解析与快照同一条链。 */
function buildTaskFiles(ctx: HostContext, config: PluginConfig, id: string, requestedRoot?: string | null) {
  const resolution = resolveProjectRoot(ctx, config, requestedRoot)
  return readTaskFiles({ projectRoot: resolution.root, pluginConfig: config }, id)
}

/** 请求体上限（设置只有三个短字符串；超过说明不是我们的客户端）。 */
const MAX_BODY_BYTES = 64 * 1024

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, rejectBody) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        rejectBody(new Error('请求体过大'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')))
    req.on('error', (error) => rejectBody(error))
  })
}

type SettingsValidation = { value: TaskCardSettings } | { error: string }

/** 校验设置输入：三个键都必须是项目内的相对值，防止越界与空值。 */
function validateSettings(input: unknown): SettingsValidation {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return { error: '设置必须是 JSON 对象' }
  const record = input as Record<string, unknown>
  const text = (key: string): string => (typeof record[key] === 'string' ? (record[key] as string).trim() : '')
  const tasksDir = text('tasksDir').replace(/\\/g, '/').replace(/\/+$/, '')
  const ledgerName = text('ledgerName')
  const archiveName = text('archiveName')
  if (tasksDir === '' || tasksDir.length > 120) return { error: '数据目录不能为空（最多 120 字符）' }
  if (isAbsolute(tasksDir) || /^[A-Za-z]:/.test(tasksDir)) return { error: '数据目录必须是项目内的相对路径' }
  if (tasksDir === '.' || tasksDir.split('/').some((part) => part === '..' || part === '')) {
    return { error: '数据目录不能是 .，也不能包含 .. 或空段' }
  }
  for (const [label, value] of [['总账文件名', ledgerName], ['归档文件名', archiveName]] as const) {
    if (value === '' || value.length > 80) return { error: `${label}不能为空（最多 80 字符）` }
    if (/[\\/]/.test(value) || value === '.' || value === '..') return { error: `${label}只能是文件名，不能带路径` }
  }
  for (const value of [tasksDir, ledgerName, archiveName]) {
    if (/[\u0000-\u001f]/.test(value)) return { error: '设置值不能包含控制字符' }
  }
  return { value: { tasksDir, ledgerName, archiveName } }
}

/** 当前项目配置的生效值（设置页预填用）。 */
function effectiveSettings(config: ResolvedConfig): TaskCardSettings {
  return {
    tasksDir: config.dataDirRel,
    ledgerName: basename(config.ledgerRel),
    archiveName: basename(config.archiveRel),
  }
}

/** 设置操作必须有明确的项目根：插件显式配置优先，其次客户端上报的绝对路径。 */
function settingsRoot(config: PluginConfig, requestedRoot?: string | null): string | null {
  if (config.projectRoot !== undefined && config.projectRoot !== '') return resolve(config.projectRoot)
  if (requestedRoot !== undefined && requestedRoot !== null && isAbsolute(requestedRoot)) return resolve(requestedRoot)
  return null
}

/** 读取设置：以项目当前生效值为准；项目根不可读时给出原因（界面禁用保存）。 */
function settingsState(config: PluginConfig, requestedRoot?: string | null): SettingsState {
  const root = settingsRoot(config, requestedRoot)
  if (root === null) {
    return {
      values: { tasksDir: '', ledgerName: '', archiveName: '' },
      editable: false,
      reason: '还没有确定项目根（先刷新面板，再打开设置）',
    }
  }
  try {
    return { values: effectiveSettings(resolveConfig(root, config)), editable: true, reason: null }
  } catch (error) {
    return {
      values: { tasksDir: '', ledgerName: '', archiveName: '' },
      editable: false,
      reason: `读取项目配置失败：${error instanceof Error ? error.message : String(error)}`,
    }
  }
}

/** 保存设置：写当前项目的 task-card.config.yml（保留其他键与注释）；任务数据仍只读。 */
async function saveSettings(
  config: PluginConfig,
  req: IncomingMessage,
  res: ServerResponse,
  requestedRoot?: string | null,
): Promise<void> {
  try {
    const raw = await readRequestBody(req)
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' })
      return
    }
    const validated = validateSettings(parsed)
    if ('error' in validated) {
      sendJson(res, 400, { ok: false, error: validated.error })
      return
    }
    const root = settingsRoot(config, requestedRoot)
    if (root === null) {
      sendJson(res, 400, { ok: false, error: '缺少有效的 projectRoot，无法确定要写入哪个项目' })
      return
    }
    const file = writeProjectConfig(root, validated.value)
    sendJson(res, 200, { ok: true, data: { saved: true, values: validated.value, file, projectRoot: root } })
  } catch (error) {
    sendJson(res, 500, { ok: false, error: `保存设置失败：${error instanceof Error ? error.message : String(error)}` })
  }
}

/** 注册快照路由；webServer 缺失时只告警不抛（M2 插件在非 web 载体里不工作）。 */
function registerRoutes(ctx: HostContext, config: PluginConfig = {}): () => void {
  const webServer = ctx.get<WebServerLike>('webServer')
  if (webServer === undefined || webServer === null) {
    ctx.logger?.warn('[dsh-task-card] 宿主没有 webServer 服务，快照路由未注册')
    return () => {}
  }

  const handler = (req: IncomingMessage, res: ServerResponse): void => {
    const method = (req.method ?? 'GET').toUpperCase()
    const url = new URL(req.url ?? '/', 'http://dsh.invalid')
    const path = url.pathname
    const requestedRoot = url.searchParams.get('projectRoot')
    try {
      if (path === SNAPSHOT_ROUTES.get) {
        if (method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendJson(res, 405, { ok: false, error: `method ${method} not allowed on ${path}` })
          return
        }
        sendJson(res, 200, { ok: true, data: buildSnapshot(ctx, config, requestedRoot) })
        return
      }
      if (path === SNAPSHOT_ROUTES.refresh) {
        if (method !== 'POST') {
          res.setHeader('allow', 'POST')
          sendJson(res, 405, { ok: false, error: `method ${method} not allowed on ${path}` })
          return
        }
        sendJson(res, 200, { ok: true, data: buildSnapshot(ctx, config, requestedRoot) })
        return
      }
      if (path === SNAPSHOT_ROUTES.card) {
        if (method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendJson(res, 405, { ok: false, error: `method ${method} not allowed on ${path}` })
          return
        }
        const id = url.searchParams.get('id') ?? ''
        try {
          sendJson(res, 200, { ok: true, data: buildCardFile(ctx, config, id, requestedRoot) })
        } catch (error) {
          if (error instanceof CardFileError) sendJson(res, error.status, { ok: false, error: error.message })
          else throw error
        }
        return
      }
      if (path === SNAPSHOT_ROUTES.files) {
        if (method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendJson(res, 405, { ok: false, error: `method ${method} not allowed on ${path}` })
          return
        }
        const id = url.searchParams.get('id') ?? ''
        try {
          sendJson(res, 200, { ok: true, data: buildTaskFiles(ctx, config, id, requestedRoot) })
        } catch (error) {
          if (error instanceof CardFileError) sendJson(res, error.status, { ok: false, error: error.message })
          else throw error
        }
        return
      }
      if (path === SNAPSHOT_ROUTES.settings) {
        if (method === 'GET') {
          sendJson(res, 200, { ok: true, data: settingsState(config, requestedRoot) })
          return
        }
        if (method === 'POST') {
          void saveSettings(config, req, res, requestedRoot)
          return
        }
        res.setHeader('allow', 'GET, POST')
        sendJson(res, 405, { ok: false, error: `method ${method} not allowed on ${path}` })
        return
      }
      sendJson(res, 404, { ok: false, error: `no route ${path}` })
    } catch (error) {
      sendJson(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }

  return ctx.effect(() => {
    const disposeGet = webServer.register({ kind: 'exact', path: SNAPSHOT_ROUTES.get, handler })
    const disposeRefresh = webServer.register({ kind: 'exact', path: SNAPSHOT_ROUTES.refresh, handler })
    const disposeCard = webServer.register({ kind: 'exact', path: SNAPSHOT_ROUTES.card, handler })
    const disposeFiles = webServer.register({ kind: 'exact', path: SNAPSHOT_ROUTES.files, handler })
    const disposeSettings = webServer.register({ kind: 'exact', path: SNAPSHOT_ROUTES.settings, handler })
    return () => {
      disposeGet()
      disposeRefresh()
      disposeCard()
      disposeFiles()
      disposeSettings()
    }
  }, 'task-card: snapshot routes') as unknown as () => void
}

/** 插件激活入口。 */
export function apply(ctx: HostContext, config: PluginConfig = {}): void {
  registerRoutes(ctx, config)
  // 内置 skill：装看板即带上 task-card（宿主没有 skills 服务时只告警，不影响看板）。
  registerBundledSkill(ctx as unknown as SkillHostContext)
}

/**
 * 仅供本仓库自检使用（不是插件 API）：DSH 只消费 name/apply/inject/Config，
 * 额外导出不会影响加载，但让 `node test/*.mjs` 能在没有宿主的进程里验证解析层。
 */
export const __test = {
  readSnapshot,
  resolveConfig,
  resolveProjectRoot,
  buildSnapshot,
  readCardFile,
  readTaskFiles,
  CardFileError,
  parseCard,
  parseLedger,
  parseArchive,
  parseYaml,
  splitFrontMatter,
  splitSections,
  registerRoutes,
  validateSettings,
  settingsState,
  loadBundledSkill,
  registerBundledSkill,
  writeProjectConfig,
  CONFIG_FILE,
}
