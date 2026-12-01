/**
 * 轻量 Markdown 渲染（详情「原文预览」用）。
 *
 * 不引入 marked/markdown-it 等依赖，也不使用 dangerouslySetInnerHTML：
 * 所有文本都作为 React 子节点渲染，链接只放行 http(s)。覆盖面按任务卡实际用到的
 * 语法取舍：front-matter、标题、段落、列表/任务列表、代码块、引用、表格、分隔线、
 * 行内粗体/代码/链接。执行史章节默认折叠（契约 §3.6：默认不渲染正文）。
 */
import { Fragment, type ReactNode } from 'react'
import { COLOR } from './model.js'

export interface MarkdownOptions {
  /** 是否折叠「执行史」章节（默认 true；契约要求默认不渲染正文）。 */
  collapseExecutionHistory?: boolean
}

/** 渲染整份 Markdown。 */
export function MarkdownView({ text, options = {} }: { text: string; options?: MarkdownOptions }): ReactNode {
  const { frontMatter, body } = splitFrontMatter(text)
  const blocks = renderBlocks(body.split(/\r?\n/), options, 'md')
  return (
    <div style={{ fontSize: 'var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px))', lineHeight: 1.72, color: COLOR.text, wordBreak: 'break-word' }}>
      {frontMatter === null ? null : (
        <details style={{ marginBottom: 10, border: `1px solid ${COLOR.borderSoft}`, borderRadius: 6, padding: '4px 8px', background: COLOR.layer1 }}>
          <summary style={{ cursor: 'pointer', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 3px)', color: COLOR.secondary }}>front-matter（元数据，点击展开）</summary>
          <pre style={{ margin: '6px 0 2px', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 2px)', lineHeight: 1.55, color: COLOR.secondary, whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace' }}>
            {frontMatter}
          </pre>
        </details>
      )}
      {blocks}
    </div>
  )
}

/** 拆出 front-matter（不渲染成正文；有则折叠展示）。 */
export function splitFrontMatter(text: string): { frontMatter: string | null; body: string } {
  const normalized = text.replace(/^\uFEFF/, '')
  if (!normalized.startsWith('---')) return { frontMatter: null, body: normalized }
  const lines = normalized.split(/\r?\n/)
  if ((lines[0] ?? '').trim() !== '---') return { frontMatter: null, body: normalized }
  for (let i = 1; i < lines.length; i += 1) {
    if ((lines[i] ?? '').trim() === '---') {
      return {
        frontMatter: lines.slice(1, i).join('\n'),
        body: lines.slice(i + 1).join('\n'),
      }
    }
  }
  return { frontMatter: null, body: normalized }
}

const HEADING = /^(#{1,6})\s+(.*)$/
const HR = /^\s*(?:---+|\*\*\*+|___+)\s*$/
const FENCE = /^\s*```(.*)$/
const LIST = /^(\s*)([-*+]|\d+\.)\s+(.*)$/
const BLOCKQUOTE = /^\s*>\s?(.*)$/
const TABLE_ROW = /^\s*\|.*\|\s*$/
const TABLE_SEP = /^\s*\|?[\s:|-]+\|[\s:|-]*$/

/** 渲染一组行（blocks 递归用）。 */
function renderBlocks(lines: string[], options: MarkdownOptions, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  let i = 0
  let key = 0
  const nextKey = (): string => `${keyPrefix}-${key++}`

  while (i < lines.length) {
    const line = lines[i] ?? ''
    if (line.trim() === '') {
      i += 1
      continue
    }

    // 执行史章节：默认折叠（契约 §3.6）。
    const heading = HEADING.exec(line)
    if (heading !== null) {
      const level = (heading[1] ?? '').length
      const text = (heading[2] ?? '').trim()
      if (level === 2 && text.startsWith('执行史') && options.collapseExecutionHistory !== false) {
        const bodyLines: string[] = []
        i += 1
        while (i < lines.length) {
          const candidate = lines[i] ?? ''
          const nextHeading = HEADING.exec(candidate)
          if (nextHeading !== null && (nextHeading[1] ?? '').length <= 2) break
          bodyLines.push(candidate)
          i += 1
        }
        const count = bodyLines.filter((item) => LIST.test(item) || item.trim().startsWith('- ')).length
        out.push(
          <details key={nextKey()} style={{ margin: '12px 0', border: `1px solid ${COLOR.borderSoft}`, borderRadius: 6, padding: '4px 8px', background: COLOR.layer1 }}>
            <summary style={{ cursor: 'pointer', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 3px)', color: COLOR.secondary }}>
              执行史（{count > 0 ? `${count} 条` : '正文'}，默认折叠；契约要求不主动渲染）
            </summary>
            <div style={{ marginTop: 4 }}>{renderBlocks(bodyLines, options, `${keyPrefix}-hist`)}</div>
          </details>,
        )
        continue
      }
      out.push(renderHeading(level, text, nextKey()))
      i += 1
      continue
    }

    if (HR.test(line)) {
      out.push(<hr key={nextKey()} style={{ border: 'none', borderTop: `1px solid ${COLOR.borderSoft}`, margin: '14px 0' }} />)
      i += 1
      continue
    }

    const fence = FENCE.exec(line)
    if (fence !== null) {
      const code: string[] = []
      i += 1
      while (i < lines.length && !/^\s*```/.test(lines[i] ?? '')) {
        code.push(lines[i] ?? '')
        i += 1
      }
      i += 1
      out.push(
        <pre key={nextKey()} style={{ margin: '8px 0', padding: '8px 10px', borderRadius: 6, border: `1px solid ${COLOR.borderSoft}`, background: COLOR.layer2, overflowX: 'auto', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 1.5px)', lineHeight: 1.55, fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace' }}>
          <code>{code.join('\n')}</code>
        </pre>,
      )
      continue
    }

    if (BLOCKQUOTE.test(line)) {
      const quote: string[] = []
      while (i < lines.length && BLOCKQUOTE.test(lines[i] ?? '')) {
        quote.push(BLOCKQUOTE.exec(lines[i] ?? '')?.[1] ?? '')
        i += 1
      }
      out.push(
        <blockquote key={nextKey()} style={{ margin: '8px 0', padding: '2px 10px', borderLeft: `3px solid ${COLOR.brand}`, color: COLOR.secondary, background: COLOR.layer1 }}>
          {renderInline(quote.join('\n'), `${keyPrefix}-q`)}
        </blockquote>,
      )
      continue
    }

    if (LIST.test(line)) {
      const items: Array<{ level: number; marker: string; text: string; checked: boolean | null }> = []
      while (i < lines.length) {
        const match = LIST.exec(lines[i] ?? '')
        if (match === null) break
        const indent = (match[1] ?? '').length
        const marker = match[2] ?? '-'
        let text = match[3] ?? ''
        let checked: boolean | null = null
        const box = /^\[([ xX])\]\s*(.*)$/.exec(text)
        if (box !== null) {
          checked = (box[1] ?? '').toLowerCase() === 'x'
          text = box[2] ?? ''
        }
        items.push({ level: Math.min(6, Math.floor(indent / 2)), marker, text, checked })
        i += 1
      }
      out.push(renderList(items, keyPrefix, nextKey()))
      continue
    }

    if (TABLE_ROW.test(line) && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1] ?? '')) {
      const rows: string[][] = []
      while (i < lines.length && TABLE_ROW.test(lines[i] ?? '')) {
        const raw = (lines[i] ?? '').trim().replace(/^\|/, '').replace(/\|$/, '')
        rows.push(raw.split('|').map((cell) => cell.trim()))
        i += 1
        if (i < lines.length && TABLE_SEP.test(lines[i] ?? '')) {
          i += 1
          // 分隔行之后继续读数据行
          while (i < lines.length && TABLE_ROW.test(lines[i] ?? '')) {
            const row = (lines[i] ?? '').trim().replace(/^\|/, '').replace(/\|$/, '')
            rows.push(row.split('|').map((cell) => cell.trim()))
            i += 1
          }
          break
        }
      }
      out.push(renderTable(rows, keyPrefix, nextKey()))
      continue
    }

    // 段落：连续非空、非特殊行合并；保留软换行。
    const paragraph: string[] = [line]
    i += 1
    while (i < lines.length) {
      const candidate = lines[i] ?? ''
      if (candidate.trim() === '' || HEADING.test(candidate) || HR.test(candidate) || FENCE.test(candidate)
        || BLOCKQUOTE.test(candidate) || LIST.test(candidate) || (TABLE_ROW.test(candidate) && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1] ?? ''))) break
      paragraph.push(candidate)
      i += 1
    }
    out.push(
      <p key={nextKey()} style={{ margin: '6px 0', whiteSpace: 'pre-wrap' }}>
        {renderInline(paragraph.join('\n'), `${keyPrefix}-p-${key}`)}
      </p>,
    )
  }
  return out
}

function renderHeading(level: number, text: string, key: string): ReactNode {
  const size = level === 1
    ? 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) + 3px)'
    : level === 2
      ? 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) + 2px)'
      : level === 3
        ? 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) + 1px)'
        : 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 1px)'
  const marginTop = level <= 2 ? 18 : 12
  return (
    <div
      key={key}
      role="heading"
      aria-level={level}
      style={{
        margin: `${marginTop}px 0 6px`,
        fontSize: size,
        fontWeight: level <= 2 ? 700 : 600,
        lineHeight: 1.4,
        color: COLOR.text,
        ...(level <= 2 ? { paddingBottom: 4, borderBottom: `1px solid ${COLOR.borderSoft}` } : {}),
      }}
    >
      {renderInline(text, `${key}-h`)}
    </div>
  )
}

function renderList(
  items: Array<{ level: number; marker: string; text: string; checked: boolean | null }>,
  keyPrefix: string,
  key: string,
): ReactNode {
  return (
    <div key={key} style={{ margin: '4px 0' }}>
      {items.map((item, index) => {
        const indent = item.level * 14
        const isOrdered = /\d+\./.test(item.marker)
        return (
          <div key={`${keyPrefix}-li-${index}`} style={{ display: 'flex', gap: 6, paddingLeft: indent, lineHeight: 1.65 }}>
            <span style={{ flex: '0 0 auto', minWidth: 12, color: item.checked === true ? COLOR.success : COLOR.secondary, fontFamily: 'ui-monospace, monospace', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 1px)' }}>
              {item.checked === null ? (isOrdered ? item.marker : item.level === 0 ? '•' : '◦') : item.checked ? '☑' : '☐'}
            </span>
            <span style={{ flex: 1, minWidth: 0, color: item.checked === true ? COLOR.secondary : COLOR.text }}>
              {renderInline(item.text, `${keyPrefix}-li-${index}`)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function renderTable(rows: string[][], keyPrefix: string, key: string): ReactNode {
  if (rows.length === 0) return null
  const [head, ...body] = rows
  const cellStyle = { padding: '4px 7px', borderBottom: `1px solid ${COLOR.borderSoft}`, textAlign: 'left' as const, verticalAlign: 'top' as const }
  return (
    <div key={key} style={{ margin: '8px 0', overflowX: 'auto', border: `1px solid ${COLOR.borderSoft}`, borderRadius: 6 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) - 1px)' }}>
        <thead>
          <tr>
            {(head ?? []).map((cell, index) => (
              <th key={`${keyPrefix}-th-${index}`} style={{ ...cellStyle, color: COLOR.secondary, fontWeight: 600, background: COLOR.layer1 }}>
                {renderInline(cell, `${keyPrefix}-th-${index}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={`${keyPrefix}-tr-${rowIndex}`}>
              {row.map((cell, cellIndex) => (
                <td key={`${keyPrefix}-td-${rowIndex}-${cellIndex}`} style={cellStyle}>
                  {renderInline(cell, `${keyPrefix}-td-${rowIndex}-${cellIndex}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/)[^)\s]+\))/g

/** 行内：粗体、行内代码、http(s) 链接；其余原样。 */
export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let index = 0
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0
    if (start > last) nodes.push(<Fragment key={`${keyPrefix}-t-${index++}`}>{text.slice(last, start)}</Fragment>)
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b-${index++}`}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={`${keyPrefix}-c-${index++}`} style={{ padding: '0 4px', borderRadius: 4, background: COLOR.layer2, border: `1px solid ${COLOR.borderSoft}`, fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', fontSize: '0.94em' }}>
          {token.slice(1, -1)}
        </code>,
      )
    } else {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token)
      if (link !== null) {
        nodes.push(
          <a key={`${keyPrefix}-a-${index++}`} href={link[2]} target="_blank" rel="noreferrer noopener" style={{ color: COLOR.link, textDecoration: 'underline' }}>
            {link[1]}
          </a>,
        )
      } else {
        nodes.push(<Fragment key={`${keyPrefix}-x-${index++}`}>{token}</Fragment>)
      }
    }
    last = start + token.length
  }
  if (last < text.length) nodes.push(<Fragment key={`${keyPrefix}-t-${index++}`}>{text.slice(last)}</Fragment>)
  return nodes
}
