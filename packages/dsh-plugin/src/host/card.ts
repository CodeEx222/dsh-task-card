/**
 * 单张任务卡的解析器：front-matter + 正文节 + 步骤状态机 → CardSnapshot。
 *
 * 原则：**不猜**。缺字段 = null + diagnostic；不认识的枚举值保留原文 + diagnostic。
 */
import type {
  AcceptanceItem,
  CardSnapshot,
  DocRefSnapshot,
  StepBranch,
  StepCount,
  StepLoop,
  StepNodeKind,
  StepNodeSnapshot,
  StepRuntimeStatus,
} from '../shared/protocol.js'
import {
  countListItems,
  extractCheckboxes,
  findSection,
  firstParagraph,
  goalParagraph,
  listItems,
  parseResume,
  splitFrontMatter,
  splitSections,
} from './markdown.js'
import { asBoolean, asRecord, asString, asStringArray, parseYaml, type YamlValue } from './yaml.js'

const VALID_STATUS = new Set(['active', 'paused', 'blocked', 'done', 'cancelled'])
const VALID_CATEGORY = new Set(['feature', 'fix', 'refactor', 'docs', 'test', 'research', 'design', 'ops', 'maintenance', 'perf', 'security', 'release'])
const STEP_ID = /^S\d+(?:\.\d+)*$/
const STEP_KEY_WHITELIST = new Set([
  'from', 'required', 'decided', 'skip', 'waive', 'block', 'next',
  'type', 'branches', 'over', 'body', 'exit', 'iter', 'retry', 'pass', 'exhausted',
])

export interface ParseCardInput {
  text: string
  /** 相对 projectRoot 的目录，如 `tasks/task-card-m2`。 */
  dir: string
  /** 旁挂 flow.yaml 的不透明标签（没有则 null）。 */
  flow: CardSnapshot['flow']
}

/** 解析一张任务卡。 */
export function parseCard(input: ParseCardInput): CardSnapshot {
  const diagnostics: string[] = []
  const frontMatter = splitFrontMatter(input.text)
  diagnostics.push(...frontMatter.diagnostics)

  let meta: Record<string, YamlValue> = {}
  if (frontMatter.frontMatter === null) {
    diagnostics.push('缺少 front-matter（--- 包裹的元数据块）')
  } else {
    try {
      meta = asRecord(parseYaml(frontMatter.frontMatter), 'front-matter')
    } catch (error) {
      diagnostics.push(`front-matter 解析失败：${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const sections = splitSections(frontMatter.body)
  const goalSection = findSection(sections, '目标与验收')
  const stepListSection = findSection(sections, '步骤清单')
  // 旧卡（legacy）定义见格式契约 §10：无 steps 块 / 验收未编号 / 带 type 字段，均合法。
  // 旧卡不要求 A* 编号验收，因此不能把「没有编号验收」当漂移告警。
  const legacy = meta.steps === undefined || asString(meta.type) !== null
  const acceptanceItems = parseAcceptance(goalSection?.body ?? '', diagnostics, legacy)
  const doneAcceptance = acceptanceItems.filter((item) => item.checked).length

  const id = asString(meta.id)
  const title = asString(meta.title)
  const status = asString(meta.status)
  const category = asString(meta.category)
  const dirName = input.dir.split('/').filter(Boolean).pop() ?? input.dir
  if (id === null) diagnostics.push('front-matter 缺少必填键 id')
  else if (id !== dirName) diagnostics.push(`id（${id}）与目录名（${dirName}）不一致`)
  if (title === null) diagnostics.push('front-matter 缺少必填键 title')
  if (status === null) diagnostics.push('front-matter 缺少必填键 status')
  else if (!VALID_STATUS.has(status)) diagnostics.push(`status 不是合法枚举：${status}`)
  if (category !== null && !VALID_CATEGORY.has(category)) {
    diagnostics.push(`category 不是合法枚举：${category}（按未分类显示；合法值见格式契约 §2）`)
  }

  const blockedBy = asStringArray(meta['blocked-by'])
  const blockedReason = asString(meta['blocked-reason'])
  if (status === 'blocked' && blockedBy.length === 0 && blockedReason === null) {
    diagnostics.push('status=blocked 但 blocked-by 与 blocked-reason 都为空')
  }

  const steps = parseSteps(meta.steps, stepListSection?.body ?? '', diagnostics)

  const factsBody = findSection(sections, '已验证事实')?.body ?? ''
  const decisionsBody = findSection(sections, '关键决策')?.body ?? ''
  const resumeSection = findSection(sections, 'Resume 指针')

  return {
    id: id ?? dirName,
    dir: input.dir,
    title,
    status,
    category: category !== null && VALID_CATEGORY.has(category) ? category : null,
    focus: false, // 焦点来自总账，由 snapshot 装配时覆盖
    archived: false, // 归档标记来自 TASKFINISH.md，由 snapshot 装配时覆盖
    registered: false, // 总账登记标记，由 snapshot 装配时覆盖
    goal: goalParagraph(goalSection?.body ?? ''),
    parent: asString(meta.parent),
    blockedBy,
    blockedReason,
    spawns: asStringArray(meta.spawns),
    tags: asStringArray(meta.tags),
    docs: parseDocs(meta.docs, diagnostics),
    priority: asString(meta.priority),
    created: asString(meta.created),
    updated: asString(meta.updated),
    acceptance: { done: doneAcceptance, total: acceptanceItems.length, items: acceptanceItems },
    steps,
    sections: {
      verifiedFacts: countListItems(factsBody),
      verifiedFactsList: listItems(factsBody),
      decisions: countListItems(decisionsBody),
      decisionsList: listItems(decisionsBody),
      next: firstParagraph(findSection(sections, '下一步')?.body ?? ''),
      hasResume: resumeSection !== null,
      resume: resumeSection === null ? null : parseResume(resumeSection.body),
      executionLines: countListItems(findSection(sections, '执行史')?.body ?? ''),
      hasVerification: findSection(sections, '验证记录') !== null,
    },
    flow: input.flow,
    diagnostics,
  }
}

/**
 * 解析 front-matter `docs`（契约 §2.4）：只做路径语法检查，不读盘。
 * 存在性/行数由 snapshot 装配时补（host 读盘），保持本解析器是纯函数。
 */
function parseDocs(value: YamlValue | undefined, diagnostics: string[]): DocRefSnapshot[] {
  if (value === undefined || value === null) return []
  const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : null
  if (list === null) {
    diagnostics.push('docs 必须是字符串或字符串列表（契约 §2.4）')
    return []
  }
  const out: DocRefSnapshot[] = []
  const seen = new Set<string>()
  for (const item of list) {
    if (typeof item !== 'string' || item.trim() === '') {
      diagnostics.push('docs 含空值或非字符串条目（已忽略）')
      continue
    }
    const raw = item.trim()
    const error = docPathError(raw)
    if (error !== null) {
      diagnostics.push(`docs ${error}：${raw}`)
      continue
    }
    if (seen.has(raw)) {
      diagnostics.push(`docs 重复引用：${raw}`)
      continue
    }
    seen.add(raw)
    out.push({ path: raw, raw, error: null, exists: false, lines: null })
  }
  return out
}

/** `docs` 路径的字符串级校验（不依赖文件系统）。 */
function docPathError(raw: string): string | null {
  if (raw.includes('\\')) return '路径请用 / 分隔'
  if (raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) return '必须是相对项目根的路径'
  if (raw.split('/').includes('..')) return '不能越出项目根'
  if (!raw.toLowerCase().endsWith('.md')) return '必须是 .md 文件'
  if (raw.split('/').pop() === 'task.md') return '不能指向任务卡（状态源）'
  return null
}

/** 验收项：只认 `- [x] A<n> …` 形式；其他 checkbox 不冒充验收。`legacy` 卡（契约 §10）允许未编号。 */
function parseAcceptance(body: string, diagnostics: string[], legacy: boolean): AcceptanceItem[] {
  const items: AcceptanceItem[] = []
  const seen = new Set<string>()
  for (const box of extractCheckboxes(body)) {
    const match = /^(A\d+)\b[ \t—:-]*(.*)$/.exec(box.text)
    if (!match) continue
    const id = match[1] ?? ''
    if (seen.has(id)) {
      diagnostics.push(`验收编号重复：${id}`)
      continue
    }
    seen.add(id)
    items.push({ id, checked: box.checked, text: (match[2] ?? '').trim() })
  }
  if (items.length === 0 && body.trim() !== '' && !legacy) diagnostics.push('「目标与验收」节没有 A* 编号验收项')
  return items
}

interface RawSteps {
  current: string | null
  entry: string | null
  source: string | null
  nodes: Map<string, Record<string, YamlValue>>
}

/** 解析 front-matter 的 steps 块。 */
function parseSteps(
  value: YamlValue | undefined,
  stepListBody: string,
  diagnostics: string[],
): CardSnapshot['steps'] {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object' || Array.isArray(value)) {
    diagnostics.push('front-matter steps 不是映射')
    return null
  }
  const record = value as Record<string, YamlValue>
  const raw: RawSteps = {
    current: asString(record.current),
    entry: asString(record.entry),
    source: asString(record.source),
    nodes: new Map(),
  }
  for (const [key, nodeValue] of Object.entries(record)) {
    if (key === 'current' || key === 'entry' || key === 'source') continue
    if (!STEP_ID.test(key)) {
      diagnostics.push(`steps 含未知键：${key}`)
      continue
    }
    if (nodeValue === null || typeof nodeValue !== 'object' || Array.isArray(nodeValue)) {
      diagnostics.push(`步骤 ${key} 的值不是映射`)
      continue
    }
    const node = nodeValue as Record<string, YamlValue>
    for (const nodeKey of Object.keys(node)) {
      if (!STEP_KEY_WHITELIST.has(nodeKey)) diagnostics.push(`步骤 ${key} 含未知键：${nodeKey}`)
    }
    raw.nodes.set(key, node)
  }
  if (raw.nodes.size === 0) {
    diagnostics.push('steps 块存在但没有步骤节点')
    return null
  }

  // checkbox id 集合必须与 steps 节点 id 集合一致（契约 §4.3）；同时保留每条的文字描述。
  const boxes = new Map<string, { checked: boolean; text: string | null }>()
  for (const box of extractCheckboxes(stepListBody)) {
    const match = /^(S\d+(?:\.\d+)*)\b/.exec(box.text)
    if (!match) continue
    const id = match[1] ?? ''
    let rest = box.text.slice(id.length).replace(/^[\s—:：\-]+/, '').trim()
    // 契约 §3.2（v4.3）：这一步按谁的规范做记在 from 上，不从文案前缀猜。前缀只出现在
    // 从 skill 提取的子步骤上，显示时去掉，免得和标签重复。
    rest = rest.replace(/^skill:[a-z0-9][a-z0-9-]*\s+/, '').trim()
    boxes.set(id, { checked: box.checked, text: rest === '' ? null : rest })
  }
  for (const nodeId of raw.nodes.keys()) {
    if (!boxes.has(nodeId)) diagnostics.push(`步骤 ${nodeId} 在「步骤清单」里没有对应 checkbox`)
  }
  for (const boxId of boxes.keys()) {
    if (!raw.nodes.has(boxId)) diagnostics.push(`「步骤清单」有 checkbox ${boxId}，但 steps 里没有该节点`)
  }

  const nodes: StepNodeSnapshot[] = []
  for (const [nodeId, node] of raw.nodes) {
    const box = boxes.get(nodeId)
    const nodeChecked = box?.checked ?? false
    const depth = nodeId.split('.').length
    const skip = asString(node.skip)
    const waive = asString(node.waive)
    const decided = asString(node.decided)
    const block = asString(node.block)
    const declaredType = asString(node.type)
    let kind: StepNodeKind = 'step'
    if (declaredType === 'decision') kind = 'decision'
    else if (declaredType === 'loop') kind = 'loop'
    else if (declaredType !== null) diagnostics.push(`步骤 ${nodeId} 的 type 不是合法枚举：${declaredType}（按普通步处理）`)
    const branches = kind === 'decision' ? parseBranches(node.branches, nodeId, diagnostics) : []
    const loop = kind === 'loop' ? parseLoop(node, nodeId, diagnostics) : null
    const retry = parseCount(node.retry, `步骤 ${nodeId} 的 retry`, diagnostics)
    const failed = retry !== null && retry.total !== null && retry.done !== null
      && retry.done >= retry.total && !nodeChecked && skip === null && waive === null
    let runtime: StepRuntimeStatus
    if (nodeChecked) runtime = 'done'
    else if (skip !== null) runtime = 'skipped'
    else if (waive !== null) runtime = 'waived'
    else if (failed) runtime = 'failed'
    else if (block !== null) runtime = 'blocked'
    else if (raw.current === nodeId) runtime = 'doing'
    else runtime = 'pending'
    nodes.push({
      id: nodeId,
      text: box?.text ?? null,
      skill: skillOf(node.from),
      depth,
      checked: nodeChecked,
      status: runtime,
      required: asBoolean(node.required) === true,
      block,
      next: asString(node.next),
      decisionRef: skip ?? waive ?? decided,
      kind,
      branches,
      loop,
      retry,
      exhausted: asString(node.exhausted),
      pass: asString(node.pass),
      failed,
    })
  }

  // 边目标存在性（契约 §3.7）：next / branch / loop body·exit / pass·exhausted 都必须是节点或 end。
  const known = new Set(nodes.map((node) => node.id))
  known.add('end')
  for (const node of nodes) {
    const edges: Array<[string, string | null]> = [
      ['next', node.next],
      ...node.branches.map((branch): [string, string | null] => [`branch(${branch.condition ?? '?'})`, branch.go]),
      ...(node.loop === null ? [] : [
        ...node.loop.body.map((id): [string, string | null] => ['loop.body', id]),
        ['loop.exit', node.loop.exit] as [string, string | null],
      ]),
      ['pass', node.pass],
      ['exhausted', node.exhausted],
    ]
    for (const [label, target] of edges) {
      if (target !== null && target !== '' && !known.has(target)) {
        diagnostics.push(`步骤 ${node.id} 的 ${label} 指向不存在的节点：${target}`)
      }
    }
  }

  // 进度按叶子计（契约 §3.3）：没有子节点的节点才是叶子；skip/waive 视为完成。
  const leaves = nodes.filter((node) => !nodes.some((other) => other.id.startsWith(`${node.id}.`)))
  const done = leaves.filter((node) => node.checked || node.status === 'skipped' || node.status === 'waived').length

  if (raw.current === null) diagnostics.push('steps 缺少 current')
  else if (raw.current !== 'end' && !raw.nodes.has(raw.current)) diagnostics.push(`steps.current 指向不存在的节点：${raw.current}`)

  return {
    current: raw.current,
    entry: raw.entry,
    source: raw.source,
    total: leaves.length,
    done,
    nodeTotal: nodes.length,
    nodes,
  }
}

/** 把 `branches: [{if, go}]` 解析成结构化分支；缺失/格式错进 diagnostics。 */
function parseBranches(value: YamlValue | undefined, nodeId: string, diagnostics: string[]): StepBranch[] {
  if (value === undefined || value === null) {
    diagnostics.push(`decision 步骤 ${nodeId} 缺少 branches`)
    return []
  }
  if (!Array.isArray(value)) {
    diagnostics.push(`步骤 ${nodeId} 的 branches 不是列表`)
    return []
  }
  const out: StepBranch[] = []
  for (const item of value) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      diagnostics.push(`步骤 ${nodeId} 的 branches 项不是映射`)
      continue
    }
    const record = item as Record<string, YamlValue>
    const condition = asString(record.if)
    const go = asString(record.go)
    if (go === null || go === '') {
      diagnostics.push(`步骤 ${nodeId} 的 branches 项缺少 go`)
      continue
    }
    out.push({ condition, go })
  }
  if (out.length === 0) diagnostics.push(`decision 步骤 ${nodeId} 没有可用分支`)
  return out
}

/** 把 `loop` 节点的 over/body/exit/iter 解析成结构化信息。 */
function parseLoop(
  node: Record<string, YamlValue>,
  nodeId: string,
  diagnostics: string[],
): StepLoop | null {
  const overRaw = node.over
  let over: string | null = null
  let overCount: number | null = null
  if (Array.isArray(overRaw)) {
    const items = overRaw.map((item) => asString(item)).filter((item): item is string => item !== null)
    over = items.join('、')
    overCount = items.length
  } else {
    over = asString(overRaw)
  }
  const body = asStringArray(node.body)
  const exit = asString(node.exit)
  const iter = parseCount(node.iter, `步骤 ${nodeId} 的 iter`, diagnostics)
  if (over === null) diagnostics.push(`loop 步骤 ${nodeId} 缺少 over`)
  if (body.length === 0) diagnostics.push(`loop 步骤 ${nodeId} 缺少 body`)
  if (exit === null) diagnostics.push(`loop 步骤 ${nodeId} 缺少 exit`)
  return { over, overCount, body, exit, iter }
}

/** 这一步按谁的规范做（契约 §3.2）：`from` 是 task、没写或为空 → null。 */
function skillOf(from: YamlValue | undefined): string | null {
  const value = asString(from)?.trim()
  return value && value !== 'task' ? value : null
}

/** 解析 `k/n` 计数（iter/retry）；纯数字按上限处理。 */
function parseCount(value: YamlValue | undefined, label: string, diagnostics: string[]): StepCount | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return { done: null, total: value }
  const text = asString(value)
  if (text === null) {
    diagnostics.push(`${label} 不是可解析的计数`)
    return null
  }
  const pair = /^(\d+)\s*\/\s*(\d+)$/.exec(text.trim())
  if (pair !== null) return { done: Number(pair[1]), total: Number(pair[2]) }
  if (/^\d+$/.test(text.trim())) return { done: null, total: Number(text) }
  diagnostics.push(`${label} 不是 k/n 形式：${text}`)
  return null
}
