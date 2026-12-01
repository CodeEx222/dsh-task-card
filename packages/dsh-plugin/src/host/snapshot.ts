/**
 * 快照装配：配置解析 → 读 `TASKS.md` / `TASKFINISH.md` / 各卡 `task.md` / 可选 `flow.yaml`
 * → 一个纯 JSON 的 TaskCardSnapshot。
 *
 * 只读：本文件不写任何文件（插件红线：永远不写任务状态）。
 * 配置优先级（契约 §7）：项目根 `task-card.config.yml` > 插件 profile 配置 > 内置默认。
 */
import { readdirSync, readFileSync, statSync, type Dirent } from 'node:fs'
import { existsSync } from 'node:fs'
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { CardFileSnapshot, CardSnapshot, ConfigSource, LedgerRow, TaskCardSnapshot, TaskFileEntry, TaskFilesSnapshot } from '../shared/protocol.js'
import { parseCard } from './card.js'
import { parseArchive, parseLedger } from './ledger.js'
import { asRecord, asString, parseYaml } from './yaml.js'

/** 插件 profile 配置（cordis.patch.yml 里该行的 config）。 */
export interface PluginConfig {
  /** 项目根绝对路径；缺省 = 宿主工作目录（运行时解析）。 */
  projectRoot?: string
  /** 数据目录（相对项目根）；缺省读项目配置，再缺省 `tasks`。 */
  dataDir?: string
  /** 总账文件名；缺省读项目配置，再缺省 `TASKS.md`。 */
  ledgerName?: string
  /** 归档文件名；缺省读项目配置，再缺省 `TASKFINISH.md`。 */
  archiveName?: string
}

const DEFAULTS = {
  tasksDir: 'tasks',
  ledgerName: 'TASKS.md',
  archiveName: 'TASKFINISH.md',
} as const

const CONFIG_FILE = 'task-card.config.yml'

export interface ResolvedConfig {
  projectRoot: string
  dataDir: string
  /** 相对 projectRoot 的 POSIX 路径（快照里给 client 用）。 */
  dataDirRel: string
  /** 三个配置键各自的生效来源（设置页/ⓘ 浮层用）。 */
  sources: ConfigSources
  /** 项目根存在 `task-card.config.yml` 时为该文件名，否则 null。 */
  configFile: string | null
  ledgerPath: string
  ledgerRel: string
  archivePath: string
  archiveRel: string
  diagnostics: string[]
}

export interface ConfigSources {
  dataDir: ConfigSource
  ledgerName: ConfigSource
  archiveName: ConfigSource
}

function toPosix(path: string): string {
  return path.split(sep).join('/')
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child)
  return rel !== '' && !rel.startsWith('..') && !rel.includes('..')
}

interface ProjectConfig {
  values: Record<string, string>
  exists: boolean
}

/** 读项目根 `task-card.config.yml`（不存在返回 exists=false）。 */
function readProjectConfig(projectRoot: string, diagnostics: string[]): ProjectConfig {
  const path = join(projectRoot, CONFIG_FILE)
  if (!existsSync(path)) return { values: {}, exists: false }
  try {
    const parsed = asRecord(parseYaml(readFileSync(path, 'utf8')), CONFIG_FILE)
    const values: Record<string, string> = {}
    for (const key of ['tasksDir', 'ledgerName', 'archiveName']) {
      const value = asString(parsed[key])
      if (value !== null && value !== '') values[key] = value
    }
    return { values, exists: true }
  } catch (error) {
    diagnostics.push(`${CONFIG_FILE} 解析失败，按插件配置/默认值处理：${error instanceof Error ? error.message : String(error)}`)
    return { values: {}, exists: true }
  }
}

/** 解析生效配置（纯函数；不做 IO 以外的副作用）。 */
export function resolveConfig(projectRoot: string, pluginConfig: PluginConfig = {}): ResolvedConfig {
  const diagnostics: string[] = []
  const projectRootAbs = resolve(projectRoot)
  const project = readProjectConfig(projectRootAbs, diagnostics)
  const sourceOf = (key: 'tasksDir' | 'ledgerName' | 'archiveName', pluginValue: string | undefined): ConfigSource => {
    if (project.values[key] !== undefined) return 'project'
    return pluginValue !== undefined && pluginValue !== '' ? 'plugin' : 'default'
  }

  const tasksDir =
    project.values.tasksDir ?? pluginConfig.dataDir ?? DEFAULTS.tasksDir
  const ledgerName = project.values.ledgerName ?? pluginConfig.ledgerName ?? DEFAULTS.ledgerName
  const archiveName = project.values.archiveName ?? pluginConfig.archiveName ?? DEFAULTS.archiveName

  const dataDir = resolve(projectRootAbs, tasksDir)
  if (!isInside(projectRootAbs, dataDir)) {
    throw new Error(`数据目录越出项目根（拒绝读取）：${dataDir}`)
  }

  return {
    projectRoot: projectRootAbs,
    dataDir,
    dataDirRel: toPosix(relative(projectRootAbs, dataDir)),
    sources: {
      dataDir: sourceOf('tasksDir', pluginConfig.dataDir),
      ledgerName: sourceOf('ledgerName', pluginConfig.ledgerName),
      archiveName: sourceOf('archiveName', pluginConfig.archiveName),
    },
    configFile: project.exists ? CONFIG_FILE : null,
    ledgerPath: join(dataDir, ledgerName),
    ledgerRel: toPosix(relative(projectRootAbs, join(dataDir, ledgerName))),
    archivePath: join(dataDir, archiveName),
    archiveRel: toPosix(relative(projectRootAbs, join(dataDir, archiveName))),
    diagnostics,
  }
}

/** 读快照的输入。 */
export interface SnapshotSource {
  projectRoot: string
  pluginConfig?: PluginConfig
}

/** 读一次快照（同步；M2.2 无缓存，refresh 走同一条路径）。 */
export function readSnapshot(source: SnapshotSource): TaskCardSnapshot {
  const config = resolveConfig(source.projectRoot, source.pluginConfig)
  const diagnostics: string[] = [...config.diagnostics]
  const generatedAt = new Date().toISOString()

  // 1) 总账与归档
  let ledgerRows: LedgerRow[] = []
  const ledgerDiagnostics: string[] = []
  if (existsSync(config.ledgerPath)) {
    const parsed = parseLedger(readFileSync(config.ledgerPath, 'utf8'))
    ledgerRows = parsed.rows
    ledgerDiagnostics.push(...parsed.diagnostics)
  } else {
    ledgerDiagnostics.push(`总账文件不存在：${config.ledgerRel}`)
  }
  const archiveDiagnostics: string[] = []
  let archiveRows: ReturnType<typeof parseArchive>['rows'] = []
  if (existsSync(config.archivePath)) {
    const parsed = parseArchive(readFileSync(config.archivePath, 'utf8'))
    archiveRows = parsed.rows
    archiveDiagnostics.push(...parsed.diagnostics)
  } else {
    archiveDiagnostics.push(`归档文件不存在：${config.archiveRel}`)
  }
  diagnostics.push(...ledgerDiagnostics, ...archiveDiagnostics)

  const ledgerById = new Map(ledgerRows.map((row) => [row.id, row]))
  const archiveById = new Map(archiveRows.map((row) => [row.id, row]))
  const focused = ledgerRows.filter((row) => row.focus)
  if (focused.length > 1) diagnostics.push(`总账里出现 ${focused.length} 个 ★（焦点必须唯一）`)
  const focusId = focused[0]?.id ?? null

  // 2) 扫数据目录：有 task.md 的目录都算一张卡；总账登记但没目录的单独记 diagnostics
  if (!existsSync(config.dataDir) || !statSync(config.dataDir).isDirectory()) {
    diagnostics.push(`数据目录不存在：${config.dataDirRel}`)
    return {
      kind: 'task-card.snapshot',
      version: 1,
      generatedAt,
      projectRoot: config.projectRoot,
      dataDir: config.dataDirRel,
      configSources: config.sources,
      configFile: config.configFile,
      ledger: { file: config.ledgerRel, rows: ledgerRows, diagnostics: ledgerDiagnostics },
      archive: { file: config.archiveRel, rows: archiveRows, diagnostics: archiveDiagnostics },
      cards: [],
      focusId,
      diagnostics,
    }
  }

  const dirs = readdirSync(config.dataDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort()

  const cards: CardSnapshot[] = []
  const seen = new Set<string>()
  const cardFor = (id: string): void => {
    const cardDir = join(config.dataDir, id)
    const cardPath = join(cardDir, 'task.md')
    const dirRel = toPosix(relative(config.projectRoot, cardDir))
    if (!existsSync(cardPath)) {
      diagnostics.push(`总账登记了 ${id}，但目录里没有 task.md（${dirRel}）`)
      return
    }
    let text = ''
    try {
      text = readFileSync(cardPath, 'utf8')
    } catch (error) {
      diagnostics.push(`读取 ${dirRel}/task.md 失败：${error instanceof Error ? error.message : String(error)}`)
      return
    }
    const flowDiagnostics: string[] = []
    const flow = readFlowLabels(join(cardDir, 'flow.yaml'), flowDiagnostics)
    const card = parseCard({ text, dir: dirRel, flow })
    card.diagnostics.push(...flowDiagnostics)
    hydrateDocs(card, config)
    const ledgerRow = ledgerById.get(card.id)
    card.focus = ledgerRow?.focus ?? false
    card.archived = archiveById.has(card.id)
    card.registered = ledgerRow !== undefined || card.archived
    if (ledgerRow) {
      if (ledgerRow.status !== '' && card.status !== null && ledgerRow.status !== card.status) {
        card.diagnostics.push(`卡状态（${card.status}）与总账状态（${ledgerRow.status}）不一致（冲突以卡为准）`)
      }
      if (ledgerRow.title !== '' && card.title !== null && ledgerRow.title !== card.title) {
        card.diagnostics.push('标题与总账不同文（契约要求同文）')
      }
    }
    if (!card.registered) {
      card.diagnostics.push('该卡没有登记在总账里（未注册任务）')
    }
    cards.push(card)
    // 去重键必须是「按目录名请求的 id」，不能是 front-matter 的 card.id：
    // id 与目录名不一致时按 card.id 记账，会让同一目录在 dirs 扫描里被二次装配。
    seen.add(id)
  }

  // 先按总账行序装配（总账代表可见顺序），再补未登记但有 task.md 的目录。
  for (const row of ledgerRows) cardFor(row.id)
  for (const id of dirs) {
    if (seen.has(id)) continue
    if (!existsSync(join(config.dataDir, id, 'task.md'))) continue
    cardFor(id)
  }

  return {
    kind: 'task-card.snapshot',
    version: 1,
    generatedAt,
    projectRoot: config.projectRoot,
    dataDir: config.dataDirRel,
    configSources: config.sources,
    configFile: config.configFile,
    ledger: { file: config.ledgerRel, rows: ledgerRows, diagnostics: ledgerDiagnostics },
    archive: { file: config.archiveRel, rows: archiveRows, diagnostics: archiveDiagnostics },
    cards,
    focusId,
    diagnostics,
  }
}

/** 单卡原文读取失败（带 HTTP 状态建议，路由层直接映射）。 */
export class CardFileError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'CardFileError'
  }
}

/** 原文预览上限（超过只读前 1 MiB 并标记 truncated，避免坏文件拖垮界面）。 */
const CARD_FILE_LIMIT = 1024 * 1024
const CARD_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const TASK_FILES_LIMIT = 500
const TASK_FILES_DEPTH = 8

/** 目录内可忽略的条目（不展示、不递归）。 */
const TASK_FILES_IGNORED = new Set(['.git', 'node_modules'])

/**
 * 按 id 读取单张卡的 task.md 原文（详情「原文预览」）。
 *
 * 只读且路径受控：id 必须是 kebab-case，目录必须在数据目录内；不读取任务卡
 * 以外的任何文件。读不到抛 CardFileError（路由层转 400/404/500）。
 */
export function readCardFile(source: SnapshotSource, id: string): CardFileSnapshot {
  if (!CARD_ID.test(id)) throw new CardFileError(`任务 id 不合法：${id}`, 400)
  const config = resolveConfig(source.projectRoot, source.pluginConfig)
  if (!existsSync(config.dataDir) || !statSync(config.dataDir).isDirectory()) {
    throw new CardFileError(`数据目录不存在：${config.dataDirRel}`, 404)
  }
  const cardDir = join(config.dataDir, id)
  if (!isInside(config.dataDir, cardDir)) throw new CardFileError(`任务目录越出数据目录：${id}`, 400)
  const cardPath = join(cardDir, 'task.md')
  if (!existsSync(cardPath)) throw new CardFileError(`任务卡不存在：${toPosix(relative(config.projectRoot, cardPath))}`, 404)
  let text: string
  try {
    text = readFileSync(cardPath, 'utf8')
  } catch (error) {
    throw new CardFileError(`读取任务卡失败：${error instanceof Error ? error.message : String(error)}`, 500)
  }
  const truncated = text.length > CARD_FILE_LIMIT
  return {
    id,
    dir: toPosix(relative(config.projectRoot, cardDir)),
    path: toPosix(relative(config.projectRoot, cardPath)),
    markdown: truncated ? text.slice(0, CARD_FILE_LIMIT) : text,
    truncated,
  }
}

/**
 * 列出单张任务目录内的文件树（打开任务文件列表）。
 *
 * 只读且路径受控：id 必须是 kebab-case，目录必须在数据目录内；
 * 跳过 `.git` / `node_modules` 和符号链接，限制 500 项 / 8 层。
 */
export function readTaskFiles(source: SnapshotSource, id: string): TaskFilesSnapshot {
  if (!CARD_ID.test(id)) throw new CardFileError(`任务 id 不合法：${id}`, 400)
  const config = resolveConfig(source.projectRoot, source.pluginConfig)
  if (!existsSync(config.dataDir) || !statSync(config.dataDir).isDirectory()) {
    throw new CardFileError(`数据目录不存在：${config.dataDirRel}`, 404)
  }
  const cardDir = join(config.dataDir, id)
  if (!isInside(config.dataDir, cardDir)) throw new CardFileError(`任务目录越出数据目录：${id}`, 400)
  if (!existsSync(cardDir) || !statSync(cardDir).isDirectory()) {
    throw new CardFileError(`任务目录不存在：${toPosix(relative(config.projectRoot, cardDir))}`, 404)
  }
  let count = 0
  let truncated = false
  const walk = (dir: string, prefix: string, depth: number): TaskFileEntry[] => {
    if (depth > TASK_FILES_DEPTH) {
      truncated = true
      return []
    }
    let dirents: Dirent[]
    try {
      dirents = readdirSync(dir, { withFileTypes: true })
    } catch (error) {
      throw new CardFileError(`读取任务目录失败：${error instanceof Error ? error.message : String(error)}`, 500)
    }
    const sorted = [...dirents].sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
      if (a.name === 'task.md') return -1
      if (b.name === 'task.md') return 1
      return a.name.localeCompare(b.name)
    })
    const out: TaskFileEntry[] = []
    for (const entry of sorted) {
      if (count >= TASK_FILES_LIMIT) {
        truncated = true
        break
      }
      if (TASK_FILES_IGNORED.has(entry.name) || entry.isSymbolicLink()) continue
      const absolute = join(dir, entry.name)
      const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`
      if (entry.isDirectory()) {
        count += 1
        out.push({ name: entry.name, path: rel, kind: 'dir', size: null, children: walk(absolute, rel, depth + 1) })
      } else if (entry.isFile()) {
        let size: number | null = null
        try {
          size = statSync(absolute).size
        } catch {
          // 读不到大小不影响列表；仍显示文件。
        }
        count += 1
        out.push({ name: entry.name, path: rel, kind: 'file', size, children: [] })
      }
    }
    return out
  }
  return {
    id,
    dir: toPosix(relative(config.projectRoot, cardDir)),
    entries: walk(cardDir, '', 0),
    truncated,
  }
}

/**
 * 给 `docs` 引用补只读信息：存在性、行数、越界/状态源检查（契约 §2.4）。
 * 失败只进 diagnostics，不阻断快照——与框架「只告警、修复走门禁」一致。
 */
function hydrateDocs(card: CardSnapshot, config: ResolvedConfig): void {
  const ledgerBase = basename(config.ledgerPath)
  const archiveBase = basename(config.archivePath)
  for (const doc of card.docs) {
    if (doc.error !== null) continue
    const abs = resolve(config.projectRoot, doc.path)
    const back = relative(config.projectRoot, abs)
    if (back.startsWith('..') || isAbsolute(back)) {
      doc.error = '越出项目根'
      continue
    }
    const base = basename(abs)
    if (base === ledgerBase || base === archiveBase) {
      doc.error = '不能指向总账/归档表（状态源）'
      continue
    }
    if (!existsSync(abs)) {
      card.diagnostics.push(`docs 引用不存在：${doc.path}`)
      continue
    }
    try {
      if (!statSync(abs).isFile()) {
        card.diagnostics.push(`docs 不是文件：${doc.path}`)
        continue
      }
      doc.exists = true
      doc.lines = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n').split('\n').length
    } catch (error) {
      card.diagnostics.push(`docs 读取失败：${doc.path}（${error instanceof Error ? error.message : String(error)}）`)
    }
  }
}

/** 读 `<card>/flow.yaml` 的不透明标签（只看不解释；缺失 = null）。 */function readFlowLabels(
  path: string,
  diagnostics: string[],
): CardSnapshot['flow'] {  if (!existsSync(path)) return null
  try {
    const record = asRecord(parseYaml(readFileSync(path, 'utf8')), 'flow.yaml')
    const workflow = asString(record.workflow)
    const kind = asString(record.kind)
    const ref = asString(record.ref)
    if (workflow === null || kind === null || ref === null) {
      diagnostics.push('flow.yaml 缺少必填键（workflow/kind/ref），按「未绑定」处理')
      return null
    }
    return { workflow, kind, ref, currentStage: asString(record.current_stage) }
  } catch (error) {
    diagnostics.push(`flow.yaml 解析失败：${error instanceof Error ? error.message : String(error)}`)
    return null
  }
}
