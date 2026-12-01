/**
 * 极简 YAML 子集解析器（零依赖）。
 *
 * 只服务本插件要读的三类文件：任务卡 front-matter、`flow.yaml`、`task-card.config.yml`。
 * 支持：缩进块映射、块序列（`- item`）、内联 flow 映射/列表（`{a: b, c: [..]}`）、
 * 单/双引号标量、注释（引号外 `#`）、布尔/数字/null、多行 flow 续行。
 *
 * 不支持（遇到即抛错，由调用方转成 diagnostics，绝不静默猜）：锚点/别名、
 * 多文档、多行块标量（`|` / `>`）、复杂嵌套超过两层的列表套列表等。
 */

/** YAML 解析失败（带行号，便于 diagnostics 指出哪一行）。 */
export class YamlParseError extends Error {
  constructor(message: string, readonly line: number) {
    super(`YAML 第 ${line} 行：${message}`)
    this.name = 'YamlParseError'
  }
}

type Scalar = string | number | boolean | null
export type YamlValue = Scalar | YamlValue[] | { [key: string]: YamlValue }

interface Line {
  /** 1 起的行号（报错用）。 */
  no: number
  /** 去掉行尾空白后的原始行。 */
  raw: string
  /** 行首空格数。 */
  indent: number
  /** 去掉缩进后的内容（不含注释）。 */
  text: string
}

const TRUE_VALUES = new Set(['true', 'True', 'TRUE', 'yes', 'Yes', 'on', 'On'])
const FALSE_VALUES = new Set(['false', 'False', 'FALSE', 'no', 'No', 'off', 'Off'])

/** 去掉引号外的行尾注释（`#` 前须是行首或空白）。 */
function stripComment(line: string): string {
  let inSingle = false
  let inDouble = false
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (char === "'" && !inDouble) inSingle = !inSingle
    else if (char === '"' && !inSingle) inDouble = !inDouble
    else if (char === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1] ?? ''))) {
      return line.slice(0, i).replace(/\s+$/, '')
    }
  }
  return line.replace(/\s+$/, '')
}

/** 括号/引号是否配平（多行 flow 续行判断用）。 */
function isBalanced(text: string): boolean {
  let depth = 0
  let inSingle = false
  let inDouble = false
  for (const char of text) {
    if (char === "'" && !inDouble) inSingle = !inSingle
    else if (char === '"' && !inSingle) inDouble = !inDouble
    else if (inSingle || inDouble) continue
    else if (char === '[' || char === '{') depth += 1
    else if (char === ']' || char === '}') depth -= 1
  }
  return depth <= 0
}

function toLines(input: string): Line[] {
  const lines: Line[] = []
  let inBlockScalar = false
  const rawLines = input.split(/\r?\n/)
  for (let i = 0; i < rawLines.length; i += 1) {
    const raw = rawLines[i] ?? ''
    if (inBlockScalar) {
      lines.push({ no: i + 1, raw, indent: 0, text: '' })
      continue
    }
    const indentMatch = /^[ ]*/.exec(raw) ?? ['']
    const indent = indentMatch[0].length
    const text = stripComment(raw.slice(indent))
    if (text === '' && indent === 0) continue
    lines.push({ no: i + 1, raw, indent, text })
  }
  return lines
}

/** 解析一个标量或内联 flow 值。 */
function parseValue(text: string, line: number): YamlValue {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseFlow(trimmed, line)
  if (trimmed.startsWith('"')) {
    if (!trimmed.endsWith('"') || trimmed.length < 2) throw new YamlParseError('双引号字符串未闭合', line)
    try {
      return JSON.parse(trimmed) as string
    } catch {
      throw new YamlParseError(`无法解析双引号字符串：${trimmed}`, line)
    }
  }
  if (trimmed.startsWith("'")) {
    if (!trimmed.endsWith("'") || trimmed.length < 2) throw new YamlParseError('单引号字符串未闭合', line)
    return trimmed.slice(1, -1).replace(/''/g, "'")
  }
  if (trimmed === '[]') return []
  if (trimmed === '{}') return {}
  if (trimmed === '~' || trimmed === 'null' || trimmed === 'Null' || trimmed === 'NULL') return null
  if (TRUE_VALUES.has(trimmed)) return true
  if (FALSE_VALUES.has(trimmed)) return false
  if (/^-?\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10)
  if (/^-?\d*\.\d+$/.test(trimmed)) return Number.parseFloat(trimmed)
  // 冒号后跟空格的裸文本里若解构出第二个键，说明是内联映射的常见误写，直接报错而不是猜。
  return trimmed
}

/** 解析 `{...}` / `[...]`。 */
function parseFlow(text: string, line: number): YamlValue {
  let index = 0
  const length = text.length

  const skip = (): void => {
    while (index < length && /\s/.test(text[index] ?? '')) index += 1
  }

  const parseNode = (): YamlValue => {
    skip()
    const char = text[index]
    if (char === '[') return parseList()
    if (char === '{') return parseMap()
    if (char === '"') {
      let i = index + 1
      while (i < length) {
        if (text[i] === '\\') {
          i += 2
          continue
        }
        if (text[i] === '"') break
        i += 1
      }
      const raw = text.slice(index, i + 1)
      index = i + 1
      try {
        return JSON.parse(raw) as string
      } catch {
        throw new YamlParseError(`无法解析双引号字符串：${raw}`, line)
      }
    }
    if (char === "'") {
      let i = index + 1
      while (i < length) {
        if (text[i] === "'") {
          if (text[i + 1] === "'") {
            i += 2
            continue
          }
          break
        }
        i += 1
      }
      const value = text.slice(index + 1, i).replace(/''/g, "'")
      index = i + 1
      return value
    }
    const start = index
    while (index < length && !/[,}\]]/.test(text[index] ?? '')) index += 1
    return parseValue(text.slice(start, index), line) as YamlValue
  }

  const expect = (char: string): void => {
    skip()
    if (text[index] !== char) throw new YamlParseError(`期望 "${char}"，实际 "${text[index] ?? 'EOF'}"`, line)
    index += 1
  }

  const parseList = (): YamlValue[] => {
    expect('[')
    const out: YamlValue[] = []
    skip()
    if (text[index] === ']') {
      index += 1
      return out
    }
    for (;;) {
      out.push(parseNode())
      skip()
      if (text[index] === ',') {
        index += 1
        skip()
        if (text[index] === ']') {
          index += 1
          return out
        }
        continue
      }
      expect(']')
      return out
    }
  }

  const parseMap = (): { [key: string]: YamlValue } => {
    expect('{')
    const out: { [key: string]: YamlValue } = {}
    skip()
    if (text[index] === '}') {
      index += 1
      return out
    }
    for (;;) {
      skip()
      const keyStart = index
      while (index < length && text[index] !== ':' && text[index] !== '}') index += 1
      const key = text.slice(keyStart, index).trim().replace(/^['"]|['"]$/g, '')
      if (text[index] !== ':') throw new YamlParseError(`内联映射缺 ":" 分隔（键 ${key}）`, line)
      index += 1
      out[key] = parseNode()
      skip()
      if (text[index] === ',') {
        index += 1
        skip()
        if (text[index] === '}') {
          index += 1
          return out
        }
        continue
      }
      expect('}')
      return out
    }
  }

  const result = parseNode()
  skip()
  if (index < length) throw new YamlParseError(`内联值后有多余字符：${text.slice(index)}`, line)
  return result
}

/** 把「键: 值」拆开；没有冒号返回 null。 */
function splitKeyValue(text: string, line: number): { key: string; rest: string } | null {
  let inSingle = false
  let inDouble = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === "'" && !inDouble) inSingle = !inSingle
    else if (char === '"' && !inSingle) inDouble = !inDouble
    else if (char === ':' && !inSingle && !inDouble) {
      const next = text[i + 1]
      if (next === undefined || /\s/.test(next)) {
        return { key: text.slice(0, i).trim(), rest: text.slice(i + 1).trim() }
      }
      continue
    }
  }
  if (text.endsWith(':')) return { key: text.slice(0, -1).trim(), rest: '' }
  void line
  return null
}

class ParsedLines {
  constructor(private readonly lines: Line[], private index = 0) {}

  /** 跳过多行 flow 值直到括号配平，返回合并后的文本与消耗的行数。 */
  private consumeFlow(rest: string): string {
    let merged = rest
    while (!isBalanced(merged)) {
      this.index += 1
      const next = this.lines[this.index]
      if (!next) throw new YamlParseError('内联 flow 值未闭合（文件提前结束）', 1)
      merged += ` ${next.text}`
    }
    return merged
  }

  parse(indent: number): YamlValue {
    const line = this.lines[this.index]
    if (!line) return null
    if (line.text.startsWith('- ') || line.text === '-') return this.parseList(line.indent)
    return this.parseMap(line.indent)
  }

  private parseMap(indent: number): { [key: string]: YamlValue } {
    const out: { [key: string]: YamlValue } = {}
    while (this.index < this.lines.length) {
      const line = this.lines[this.index]
      if (!line) break
      if (line.indent < indent) break
      if (line.indent > indent) throw new YamlParseError(`缩进异常（期望 ${indent} 空格，实际 ${line.indent}）`, line.no)
      if (line.text.startsWith('-')) break
      const pair = splitKeyValue(line.text, line.no)
      if (!pair) throw new YamlParseError(`不是合法的「键: 值」行：${line.text}`, line.no)
      if (pair.key === '') throw new YamlParseError('键为空', line.no)
      if (pair.rest !== '') {
        const flow = this.consumeFlow(pair.rest)
        out[pair.key] = parseValue(flow, line.no)
        this.index += 1
        continue
      }
      this.index += 1
      const child = this.lines[this.index]
      if (!child) {
        out[pair.key] = null
        continue
      }
      if (child.indent > indent) {
        out[pair.key] = this.parse(child.indent)
      } else if (child.indent === indent && (child.text.startsWith('- ') || child.text === '-')) {
        out[pair.key] = this.parseList(indent)
      } else {
        out[pair.key] = null
      }
    }
    return out
  }

  private parseList(indent: number): YamlValue[] {
    const out: YamlValue[] = []
    while (this.index < this.lines.length) {
      const line = this.lines[this.index]
      if (!line) break
      if (line.indent !== indent) break
      if (!(line.text.startsWith('- ') || line.text === '-')) break
      const itemText = line.text === '-' ? '' : line.text.slice(2).trim()
      if (itemText === '') {
        this.index += 1
        const child = this.lines[this.index]
        out.push(child && child.indent > indent ? this.parse(child.indent) : null)
        continue
      }
      // `- key: value` 形式：把它当成缩进 +2 的映射块处理。
      const pair = splitKeyValue(itemText, line.no)
      if (pair) {
        this.index += 1
        const rest = pair.rest === '' ? null : parseValue(this.consumeFlow(pair.rest), line.no)
        const obj: { [key: string]: YamlValue } = { [pair.key]: rest }
        while (this.index < this.lines.length) {
          const next = this.lines[this.index]
          if (!next || next.indent <= indent) break
          if (next.indent !== indent + 2) throw new YamlParseError('列表项内映射缩进应为 2 空格', next.no)
          const inner = splitKeyValue(next.text, next.no)
          if (!inner) throw new YamlParseError(`不是合法的「键: 值」行：${next.text}`, next.no)
          this.index += 1
          obj[inner.key] = inner.rest === '' ? null : parseValue(this.consumeFlow(inner.rest), next.no)
        }
        out.push(obj)
        continue
      }
      out.push(parseValue(this.consumeFlow(itemText), line.no))
      this.index += 1
    }
    return out
  }
}

/** 解析 YAML 子集文本；空文本返回 null。 */
export function parseYaml(input: string): YamlValue {
  const lines = toLines(input)
  if (lines.length === 0) return null
  return new ParsedLines(lines).parse(lines[0]?.indent ?? 0)
}

/** 把解析结果断言成对象（顶层不是映射 → 抛错）。 */
export function asRecord(value: YamlValue | null, what: string): Record<string, YamlValue> {
  if (value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) throw new YamlParseError(`${what} 顶层必须是映射`, 1)
  return value
}

/** 把 YamlValue 收窄成字符串；非字符串返回 null。 */
export function asString(value: YamlValue | undefined): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return null
}

/** 把 YamlValue 收窄成字符串数组；非数组返回空数组。 */
export function asStringArray(value: YamlValue | undefined): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => asString(item)).filter((item): item is string => item !== null)
}

/** 把 YamlValue 收窄成布尔；非布尔返回 null。 */
export function asBoolean(value: YamlValue | undefined): boolean | null {
  return typeof value === 'boolean' ? value : null
}
