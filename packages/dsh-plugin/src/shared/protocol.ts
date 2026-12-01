/**
 * Host 与 Client 两半共用的线协议。
 *
 * Host 半侧把 `tasks/` 下的 Markdown 解析成「快照」，Client 半侧只渲染快照。
 * 这份类型是两端唯一契约：host 产什么、client 就能拿到什么；字段缺失一律
 * 显式为 null 或进 diagnostics，不用猜测值填充。
 */

/** 包名 = 客户端 lazy-CJS 工厂的 id = cordis.patch.yml 里的行 id 来源。 */
export const PLUGIN_ID = 'dsh-task-card'

/** Host 暴露的只读 HTTP 路由（命名路由由 DSH host webserver 提供）。 */
export const SNAPSHOT_ROUTES = {
  /** GET：返回当前快照。 */
  get: '/task-card/snapshot',
  /** POST：丢弃缓存后重新读盘再返回快照（M2 无缓存，语义先占位）。 */
  refresh: '/task-card/refresh',
  /** GET：按 id 读取单张卡的 task.md 原文（详情预览用；只读、不缓存）。 */
  card: '/task-card/card',
  /** GET：按 id 列出任务目录内的文件树（打开任务文件用；只读、有深度/数量上限）。 */
  files: '/task-card/files',
  /** GET/POST：读取/保存插件设置（写 DSH 插件配置，不写任务文件）。 */
  settings: '/task-card/settings',
} as const

export type SnapshotRoute = (typeof SNAPSHOT_ROUTES)[keyof typeof SNAPSHOT_ROUTES]

/** 一个配置键的生效来源：项目配置文件 / 插件设置 / 内置默认。 */
export type ConfigSource = 'project' | 'plugin' | 'default'

/** 用户可在设置界面里改的三个键（与 `task-card.config.yml` 的同名键对应）。 */
export interface TaskCardSettings {
  tasksDir: string
  ledgerName: string
  archiveName: string
}

/** `GET /task-card/settings` 的返回：当前项目生效值 + 能否保存。 */
export interface SettingsState {
  /** 当前项目生效的三个值（设置页预填）。 */
  values: TaskCardSettings
  /** 是否能保存（项目根可定位才为 true；保存 = 写项目 `task-card.config.yml`）。 */
  editable: boolean
  /** 不能保存时的原因（给界面直接显示）。 */
  reason: string | null
}

/** 卡状态枚举（契约 §2）。未知值保留原字符串并进 diagnostics。 */
export type TaskStatus = 'active' | 'paused' | 'blocked' | 'done' | 'cancelled'

/**
 * 任务分类/性质（可选字段 `category`，2026-11-13 用户要求固定分类）。
 *
 * 封闭枚举；与「领域/模块标签」分治：`category` 回答"这是什么性质的工作"，
 * `tags` 回答"涉及哪块"。键名英文（数据稳定、可本地化），UI 显示中文。
 * 注意：不复用 `kind` 键——骨架/黄金实例的 `kind: skeleton|golden` 已占用该键。
 * 依据：Conventional Commits 类型 + Jira/GitHub 工作项类型 + ISO 14764 维护分类，
 * 见 `docs/design/design-v3.md` §3.2。
 */
export type TaskCategory =
  | 'feature'
  | 'fix'
  | 'refactor'
  | 'docs'
  | 'test'
  | 'research'
  | 'design'
  | 'ops'
  | 'maintenance'
  | 'perf'
  | 'security'
  | 'release'

/** 步骤节点类型（契约 §3.7：普通步 / 条件分支 / 可数循环）。 */
export type StepNodeKind = 'step' | 'decision' | 'loop'

/** 步骤节点运行时状态（契约 §3.4 优先级：done > skipped/waived > failed > blocked > doing > pending）。 */
export type StepRuntimeStatus = 'done' | 'skipped' | 'waived' | 'failed' | 'blocked' | 'doing' | 'pending'

/** decision 节点的一条分支（`{if, go}`；if 是事实/决策引用，不是代码）。 */
export interface StepBranch {
  /** 条件标签（`if` 键）。 */
  condition: string | null
  /** 目标节点 id。 */
  go: string | null
}

/** loop 节点的结构（仅可数循环；回边由结构表达，无 goto）。 */
export interface StepLoop {
  /** 循环对象（`over`，列表会拼成可读文本）。 */
  over: string | null
  /** 循环对象条目数（`over` 是列表时）。 */
  overCount: number | null
  /** 循环体节点 id。 */
  body: string[]
  /** 结束后出口节点 id。 */
  exit: string | null
  /** 迭代计数（`iter: 2/5`）。 */
  iter: StepCount | null
}

/** 重试计数（`retry: 2/3`）。 */
export interface StepCount {
  done: number | null
  total: number | null
}

/** 总账（TASKS.md）一行。 */
export interface LedgerRow {
  id: string
  title: string
  status: string
  focus: boolean
  blockedBy: string[]
}

/** 归档（TASKFINISH.md）一行。 */
export interface ArchiveRow {
  id: string
  title: string
  completed: string
  path: string
  products: string
}

/** 一条验收项（`- [ ] A1 …`）。 */
export interface AcceptanceItem {
  id: string
  checked: boolean
  text: string
}

/**
 * 一条任务文档引用（front-matter `docs`，契约 §2.4）。
 *
 * 语义是「推进本任务前必读的上下文文档」，不是「相关链接」。文档不是状态源：
 * 与卡/总账冲突时以卡为准。host 只做只读检查（存在性/行数），不读正文、不解释内容。
 */
export interface DocRefSnapshot {
  /** 归一后的相对 projectRoot 路径（POSIX）。 */
  path: string
  /** front-matter 原值（展示/排错用）。 */
  raw: string
  /** 路径本身的问题（越界/非 `.md`/指向状态源）；语法合法 = null。 */
  error: string | null
  /** 文件是否存在（host 读盘检查）。 */
  exists: boolean
  /** 文件行数（存在时有值；否则 null）。 */
  lines: number | null
}

/** 一个步骤节点（来自 front-matter `steps:` + 步骤清单 checkbox）。 */
export interface StepNodeSnapshot {
  id: string
  /** 步骤描述（来自「步骤清单」checkbox 去掉 id 与 `skill:<name>` 前缀后的文字；缺失 null）。 */
  text: string | null
  /** 这一步按谁的规范做：取自步骤的 `from`（契约 §3.2）。任务自有步骤（`task`）或没写 = null。 */
  skill: string | null
  /** 深度：S1=1，S1.1=2，S1.1.1=3（契约 §3.3 最多五层）。 */
  depth: number
  checked: boolean
  status: StepRuntimeStatus
  required: boolean
  /** 步骤级阻塞原因（`block` 键）。 */
  block: string | null
  /** 顺序边：节点 id 或 `end`（decision/loop 节点可为 null）。 */
  next: string | null
  /** 决策指针 D#（skip/waive/decided 之一）。 */
  decisionRef: string | null
  /** 节点类型（契约 §3.7）。缺 `type` 一律按普通步。 */
  kind: StepNodeKind
  /** decision 分支（非 decision = 空数组）。 */
  branches: StepBranch[]
  /** loop 结构（非 loop = null）。 */
  loop: StepLoop | null
  /** 重试计数（`retry: k/n`；没有 = null）。 */
  retry: StepCount | null
  /** 重试耗尽出口（`exhausted`）。 */
  exhausted: string | null
  /** 正常出口（`pass`）。 */
  pass: string | null
  /** 推导态：retry 已达上限且节点未完成（契约 §3.7）。 */
  failed: boolean
}

/** 单张任务卡的快照。 */
export interface CardSnapshot {
  id: string
  /** 相对 projectRoot 的目录（渲染/复制路径用；不暴露绝对路径）。 */
  dir: string
  title: string | null
  status: string | null
  /** 任务分类/性质（可选字段 category；缺失 null = 未分类；未知值保留原文并进 diagnostics）。 */
  category: string | null
  focus: boolean
  /** 是否已归档（id 出现在 TASKFINISH.md 里）。 */
  archived: boolean
  /** 是否登记在总账 TASKS.md 里（未登记卡会在 UI 标「未注册」）。 */
  registered: boolean
  /** 「目标与验收」节的一句话目标（去掉「一句话目标：」前缀；缺失 null）。 */
  goal: string | null
  parent: string | null
  blockedBy: string[]
  blockedReason: string | null
  spawns: string[]
  tags: string[]
  /** 任务文档引用（`docs`，契约 §2.4）；未声明 = 空数组。 */
  docs: DocRefSnapshot[]
  priority: string | null
  created: string | null
  updated: string | null
  acceptance: {
    done: number
    total: number
    items: AcceptanceItem[]
  }
  steps: {
    current: string | null
    entry: string | null
    source: string | null
    /** 叶子数（进度分母；父节点不重复计）。 */
    total: number
    /** 已完成的叶子数（含 skip/waive）。 */
    done: number
    /** 全部节点数（含容器行，用于显示「14 节点」）。 */
    nodeTotal: number
    nodes: StepNodeSnapshot[]
  } | null
  sections: {
    /** 「已验证事实」条目数（`- ` 行）。 */
    verifiedFacts: number
    /** 「已验证事实」原文条目（只读展示用；M3 起提供）。 */
    verifiedFactsList: string[]
    /** 「关键决策」条目数。 */
    decisions: number
    /** 「关键决策」原文条目。 */
    decisionsList: string[]
    /** 「下一步」第一段非空文本（null = 缺失/为空）。 */
    next: string | null
    hasResume: boolean
    /** Resume 三段（做到哪 / 入口 / 暂停原因），缺失字段为 null。 */
    resume: {
      where: string | null
      entry: string | null
      pauseReason: string | null
    } | null
    /** 「执行史」条目数（只数行，不解析正文；契约要求默认不渲染执行史）。 */
    executionLines: number
    hasVerification: boolean
  }
  /** 旁挂 flow.yaml 的不透明标签（只看不解释，契约 §6）。 */
  flow: {
    workflow: string
    kind: string
    ref: string
    currentStage: string | null
  } | null
  diagnostics: string[]
}

/** 一次读盘得到的完整快照。 */
export interface TaskCardSnapshot {
  kind: 'task-card.snapshot'
  version: 1
  generatedAt: string
  /** 实际使用的项目根（绝对路径；只在本地面板里可见，用于排查"读错目录"）。 */
  projectRoot: string
  /** 相对 projectRoot 的数据目录（如 `tasks`）。 */
  dataDir: string
  /** 三个配置键各自的生效来源（设置页/ⓘ 浮层用）。 */
  configSources: {
    dataDir: ConfigSource
    ledgerName: ConfigSource
    archiveName: ConfigSource
  }
  /** 项目根存在 `task-card.config.yml` 时为该文件名，否则 null（说明项目配置是否在接管）。 */
  configFile: string | null
  ledger: {
    file: string
    rows: LedgerRow[]
    diagnostics: string[]
  }
  archive: {
    file: string
    rows: ArchiveRow[]
    diagnostics: string[]
  }
  cards: CardSnapshot[]
  focusId: string | null
  diagnostics: string[]
}

/** RPC 统一信封：成功带数据，失败带可展示的错误文本（不抛异常跨进程）。 */
export type SnapshotEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

/** task 目录内的一个文件/子目录（文件树节点）。 */
export interface TaskFileEntry {
  /** 显示名（不含路径）。 */
  name: string
  /** 相对任务目录的 POSIX 路径（不含任务目录前缀）。 */
  path: string
  kind: 'file' | 'dir'
  /** 文件字节数；目录为 null。 */
  size: number | null
  /** 子节点（目录；文件为空数组）。 */
  children: TaskFileEntry[]
}

/** 单张任务的文件树（打开任务文件列表；只读）。 */
export interface TaskFilesSnapshot {
  id: string
  /** 相对 projectRoot 的卡目录。 */
  dir: string
  entries: TaskFileEntry[]
  /** 超过深度/数量上限时为 true（只列到上限，不递归）。 */
  truncated: boolean
}

/** 单张卡原文（详情「原文预览」；只读）。 */
export interface CardFileSnapshot {
  id: string
  /** 相对 projectRoot 的卡目录。 */
  dir: string
  /** 相对 projectRoot 的文件路径（展示用）。 */
  path: string
  /** task.md 原文（UTF-8；按 1 MiB 上限截断时 `truncated=true`）。 */
  markdown: string
  truncated: boolean
}
