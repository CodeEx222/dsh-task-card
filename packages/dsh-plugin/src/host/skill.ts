/**
 * 内置 skill 注册（M7）：装看板 = 看板 + `task-card` skill，不要求用户再单独装一遍。
 *
 * 机制：构建时把 `packages/skill/skills/task-card/` 复制到 `lib/skill/task-card/`，
 * 插件 `apply()` 里用 Cordis 的 `ctx.inject(['skills'], …)` 等宿主 skills 服务就绪后
 * `ctx.skills.register()` 注册（DSH 文档 `docs/subsystems/skills.md`：repository plugin
 * 注册进 global 层；项目内同名 skill rank 更高，会覆盖内置版本）。
 *
 * 失败边界：
 * - 宿主没有 `skills` 服务 → 只告警、插件其余功能照常（不能把看板一起拖死）。
 * - 打包漏了 skill 文件 → 告警并跳过注册（`test/run.mjs` 会断言文件存在）。
 * - `register` 抛错（重名、字段非法）→ 告警，不影响看板。
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { splitFrontMatter } from './markdown.js'
import { asRecord, asString, parseYaml, type YamlValue } from './yaml.js'

const MODULE_DIR = dirname(fileURLToPath(import.meta.url))

/** 构建产物里的内置 skill 目录（`lib/skill/task-card`）。 */
export const SKILL_DIR = resolve(MODULE_DIR, 'skill/task-card')

/** 送给宿主 `ctx.skills.register()` 的定义（不依赖宿主类型包）。 */
export interface BundledSkill {
  name: string
  description: string
  content: string
  path: string
  resourceBase: { kind: 'directory'; path: string }
  source: string
}

export interface SkillHostContext {
  logger?: { warn(...args: unknown[]): void }
  /** Cordis 可选依赖注入；宿主版本没有该能力时退回直接读 `skills`。 */
  inject?: (deps: string[], callback: (scoped: SkillHostContext & { skills?: SkillRegistryLike }) => unknown) => unknown
  skills?: SkillRegistryLike
}

interface SkillRegistryLike {
  register(skill: BundledSkill): () => void
}

/** 从 SKILL.md 读出注册所需字段；文件缺失/不是合法 skill 时返回 null。 */
export function loadBundledSkill(dir: string = SKILL_DIR): BundledSkill | null {
  const file = join(dir, 'SKILL.md')
  if (!existsSync(file)) return null
  let text = ''
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    return null
  }
  const frontMatter = splitFrontMatter(text)
  if (frontMatter.frontMatter === null) return null
  let meta: Record<string, YamlValue>
  try {
    meta = asRecord(parseYaml(frontMatter.frontMatter), 'SKILL.md front-matter')
  } catch {
    return null
  }
  const name = asString(meta.name)
  const description = asString(meta.description)
  if (name === null || name === '' || description === null || description === '') return null
  return {
    name,
    description,
    content: frontMatter.body.replace(/^\r?\n+/, ''),
    path: file,
    resourceBase: { kind: 'directory', path: dir },
    source: 'runtime',
  }
}

/** 注册内置 skill；`skills` 服务缺失或注册失败时只告警（fail-soft）。 */
export function registerBundledSkill(ctx: SkillHostContext): void {
  const skill = loadBundledSkill()
  if (skill === null) {
    ctx.logger?.warn('[dsh-task-card] 内置 skill 缺失或不可解析（lib/skill/task-card/SKILL.md），跳过注册')
    return
  }
  const attempt = (scoped: SkillHostContext & { skills?: SkillRegistryLike }): (() => void) | undefined => {
    const registry = scoped?.skills
    if (registry === undefined || registry === null) {
      ctx.logger?.warn('[dsh-task-card] 宿主没有 skills 服务，跳过内置 skill 注册（看板其余功能照常）')
      return undefined
    }
    try {
      return registry.register(skill)
    } catch (error) {
      ctx.logger?.warn(`[dsh-task-card] 内置 skill 注册失败：${error instanceof Error ? error.message : String(error)}`)
      return undefined
    }
  }
  if (typeof ctx.inject === 'function') {
    ctx.inject(['skills'], (scoped) => attempt(scoped))
    return
  }
  attempt(ctx)
}
