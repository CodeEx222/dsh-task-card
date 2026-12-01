/**
 * 总账 / 归档表解析（零依赖）。
 *
 * 两处都是标准 Markdown 表格：按表头列名取值，不依赖列顺序；单元格里的
 * `—`/`-`/空 都视为空值。解析失败不猜：缺表头/缺列 → diagnostics + 空结果。
 */
import type { ArchiveRow, LedgerRow } from '../shared/protocol.js'

export interface TableParseResult {
  rows: string[][]
  header: string[] | null
  diagnostics: string[]
}

/** 拆 Markdown 表格；只认以 `|` 开头的行，分隔行（`---`）跳过。 */
export function parseMarkdownTable(text: string): TableParseResult {
  const diagnostics: string[] = []
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const rows: string[][] = []
  let header: string[] | null = null
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|')) continue
    const cells = splitRow(trimmed)
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || /^:?-+:?$/.test(cell))) continue
    if (header === null) {
      header = cells.map((cell) => cell.toLowerCase())
      continue
    }
    rows.push(cells)
  }
  if (header === null) diagnostics.push('未找到 Markdown 表格表头')
  return { rows, header, diagnostics }
}

function splitRow(line: string): string[] {
  const withoutEdges = line.replace(/^\|/, '').replace(/\|$/, '')
  // 契约表格单元格里不出现转义竖线；直接按 | 拆即可。
  return withoutEdges.split('|').map((cell) => cell.trim())
}

function cellOf(cells: string[], header: string[], name: string): string | null {
  const index = header.indexOf(name)
  if (index < 0) return null
  return cells[index] ?? null
}

function isEmptyCell(value: string | null): boolean {
  return value === null || value === '' || value === '—' || value === '-' || value === '–'
}

function parseIdList(value: string | null): string[] {
  if (isEmptyCell(value)) return []
  return (value ?? '')
    .split(/[,，;；\s]+/)
    .map((item) => item.trim())
    .filter((item) => item !== '' && item !== '—')
}

/** 解析 TASKS.md（最小 5 列：id/标题/状态/焦点/blocked-by）。 */
export function parseLedger(text: string): { rows: LedgerRow[]; diagnostics: string[] } {
  const table = parseMarkdownTable(text)
  const diagnostics = [...table.diagnostics]
  const header = table.header
  const rows: LedgerRow[] = []
  if (!header) return { rows, diagnostics }
  for (const required of ['id', '标题', '状态']) {
    if (!header.includes(required)) diagnostics.push(`总账表头缺少必需列：${required}`)
  }
  for (const cells of table.rows) {
    const id = cellOf(cells, header, 'id')
    if (isEmptyCell(id)) {
      diagnostics.push(`总账有一行缺少 id：${cells.join(' | ')}`)
      continue
    }
    const title = cellOf(cells, header, '标题') ?? ''
    const status = cellOf(cells, header, '状态') ?? ''
    const focusCell = cellOf(cells, header, '焦点') ?? ''
    rows.push({
      id: id ?? '',
      title,
      status,
      focus: focusCell.includes('★'),
      blockedBy: parseIdList(cellOf(cells, header, 'blocked-by')),
    })
    if (isEmptyCell(status)) diagnostics.push(`总账行 ${id} 缺少状态`)
  }
  return { rows, diagnostics }
}

/** 解析 TASKFINISH.md（5 列：id/标题/完成日/路径/产物去向）。 */
export function parseArchive(text: string): { rows: ArchiveRow[]; diagnostics: string[] } {
  const table = parseMarkdownTable(text)
  const diagnostics = [...table.diagnostics]
  const header = table.header
  const rows: ArchiveRow[] = []
  if (!header) return { rows, diagnostics }
  for (const cells of table.rows) {
    const id = cellOf(cells, header, 'id')
    if (isEmptyCell(id)) continue
    rows.push({
      id: id ?? '',
      title: cellOf(cells, header, '标题') ?? '',
      completed: cellOf(cells, header, '完成日') ?? '',
      path: cellOf(cells, header, '路径') ?? '',
      products: cellOf(cells, header, '产物去向') ?? '',
    })
  }
  return { rows, diagnostics }
}
