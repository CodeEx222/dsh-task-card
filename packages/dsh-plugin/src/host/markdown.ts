/**
 * Markdown 结构解析（零依赖）：front-matter 定界、`##` 节拆分、checkbox 提取、列表计数。
 *
 * 只做「结构锚点」级解析，不解释正文语义；解析不到的东西返回 null/空并留给
 * 调用方进 diagnostics，不猜。
 */

/** 一个 `##` 节。 */
export interface MarkdownSection {
  title: string
  body: string
}

/** 一条 checkbox（`- [ ] …` / `- [x] …`）。 */
export interface CheckboxItem {
  checked: boolean
  /** checkbox 后的文本（已 trim）。 */
  text: string
  /** 行缩进空格数（父/子步骤判定用）。 */
  indent: number
}

export interface SplitFrontMatterResult {
  /** front-matter 内部文本（不含定界行）；没有 = null。 */
  frontMatter: string | null
  /** 去掉 front-matter 后的正文。 */
  body: string
  diagnostics: string[]
}

const FRONT_MATTER_FENCE = '---'

/** 拆出 `---` 包裹的 front-matter。 */
export function splitFrontMatter(text: string): SplitFrontMatterResult {
  const diagnostics: string[] = []
  const normalized = text.replace(/\r\n/g, '\n')
  const lines = normalized.split('\n')
  if (lines[0]?.trim() !== FRONT_MATTER_FENCE) return { frontMatter: null, body: normalized, diagnostics }
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i]?.trim() === FRONT_MATTER_FENCE) {
      return {
        frontMatter: lines.slice(1, i).join('\n'),
        body: lines.slice(i + 1).join('\n'),
        diagnostics,
      }
    }
  }
  diagnostics.push('front-matter 未闭合（缺少结束的 --- 行）')
  return { frontMatter: null, body: normalized, diagnostics }
}

/** 按二级标题 `## ` 拆节；`# ` 一级标题与节前内容丢弃（不是契约节）。 */
export function splitSections(body: string): MarkdownSection[] {
  const sections: MarkdownSection[] = []
  let current: MarkdownSection | null = null
  for (const line of body.split(/\r?\n/)) {
    const heading = /^##\s+(.+?)\s*$/.exec(line)
    if (heading && !line.startsWith('###')) {
      if (current) sections.push(current)
      current = { title: heading[1] ?? '', body: '' }
      continue
    }
    if (current) current.body += `${line}\n`
  }
  if (current) sections.push(current)
  return sections
}

/** 找指定标题的节（找不到 null）。 */
export function findSection(sections: MarkdownSection[], title: string): MarkdownSection | null {
  return sections.find((section) => section.title === title) ?? null
}

/** 提取节内 checkbox 行（缩进参与父/子判定）。 */
export function extractCheckboxes(body: string): CheckboxItem[] {
  const items: CheckboxItem[] = []
  for (const line of body.split(/\r?\n/)) {
    const match = /^([ ]*)-[ ]+\[( |x|X)\][ ]+(.*)$/.exec(line)
    if (!match) continue
    items.push({
      checked: match[2]?.toLowerCase() === 'x',
      text: (match[3] ?? '').trim(),
      indent: (match[1] ?? '').length,
    })
  }
  return items
}

/** 数节内的列表条目（`- ` 行，含 checkbox 行；用于「已验证事实/关键决策/执行史」计数）。 */
export function countListItems(body: string): number {
  let count = 0
  for (const line of body.split(/\r?\n/)) {
    if (/^[ ]*-\s/.test(line)) count += 1
  }
  return count
}

/** 取第一个非空段落（「下一步」摘要用）。 */
export function firstParagraph(body: string): string | null {
  const blocks: string[] = []
  let current: string[] = []
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '') {
      if (current.length > 0) {
        blocks.push(current.join(' '))
        current = []
      }
      continue
    }
    current.push(line)
  }
  if (current.length > 0) blocks.push(current.join(' '))
  return blocks[0] ?? null
}

/** 取列表条目文本（`- ` 行，去前缀；保留原文）。 */
export function listItems(body: string): string[] {
  const out: string[] = []
  for (const line of body.split(/\r?\n/)) {
    const match = /^[ ]*-\s+(.*)$/.exec(line)
    if (match) out.push((match[1] ?? '').trim())
  }
  return out
}

/** 解析 Resume 指针三段（做到哪 / 入口 / 暂停原因）；都没有返回 null。 */
export function parseResume(body: string): {
  where: string | null
  entry: string | null
  pauseReason: string | null
} | null {
  const items = listItems(body)
  if (items.length === 0) return null
  const pick = (label: string): string | null => {
    const pattern = new RegExp(`^${label}\\s*[：:]\\s*(.*)$`)
    for (const item of items) {
      const match = pattern.exec(item)
      if (match) {
        const value = (match[1] ?? '').trim()
        if (value !== '') return value
      }
    }
    return null
  }
  const resume = { where: pick('做到哪'), entry: pick('入口'), pauseReason: pick('暂停原因') }
  return resume.where !== null || resume.entry !== null || resume.pauseReason !== null ? resume : null
}

/** 「目标与验收」的一句话目标（首段，去「一句话目标：」前缀）。 */
export function goalParagraph(body: string): string | null {
  const paragraph = firstParagraph(body)
  if (paragraph === null) return null
  const stripped = paragraph.replace(/^一句话目标\s*[：:]\s*/, '').trim()
  return stripped === '' ? null : stripped
}
