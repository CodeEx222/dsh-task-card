/**
 * 项目配置文件写入（M7 修订：设置改 `task-card.config.yml`，跟项目走）。
 *
 * 设计取舍（2026-11-13 用户拍板）：
 * - 配置文件归项目所有、入 git：设置页保存 = 改这个文件；项目没有 = 走默认，
 *   第一次保存时创建。
 * - 只改三个键（`tasksDir` / `ledgerName` / `archiveName`）；其他键与注释原样保留，
 *   不重排、不全量序列化（避免破坏用户手写内容）。
 * - 值统一写成双引号字符串（JSON 转义），避免 YAML 特殊字符踩坑；
 *   读取端的 YAML 子集解析器支持双引号。
 * - 这是插件**唯一**的写文件场景；任务卡/总账/归档仍然只读。
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { TaskCardSettings } from '../shared/protocol.js'

export const CONFIG_FILE = 'task-card.config.yml'

const HEADER = [
  '# task-card 项目配置（看板设置会改这三个键；也可以手工编辑）',
  '# 省略某个键 = 使用插件设置或内置默认。',
].join('\n')

const KEYS: Array<keyof TaskCardSettings> = ['tasksDir', 'ledgerName', 'archiveName']

/** 写项目配置：保留其他键与行内注释，只替换/追加三个键。返回文件名。 */
export function writeProjectConfig(projectRoot: string, values: TaskCardSettings): string {
  const file = join(projectRoot, CONFIG_FILE)
  const existed = existsSync(file)
  const text = existed ? readFileSync(file, 'utf8') : ''
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text === '' ? [] : text.split(/\r?\n/)
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()

  for (const key of KEYS) {
    const rendered = `${key}: ${JSON.stringify(values[key])}`
    const index = lines.findIndex((line) => new RegExp(`^${key}\\s*:`).test(line))
    if (index >= 0) {
      // 保留行尾注释（`tasksDir: tasks  # 说明`）。
      const comment = /^[^#]*?(\s+#.*)$/.exec(lines[index] ?? '')
      lines[index] = comment === null ? rendered : `${rendered}${comment[1]}`
    } else {
      lines.push(rendered)
    }
  }

  const body = `${existed ? '' : `${HEADER}${eol}`}${lines.join(eol)}${eol}`
  writeFileSync(file, body, 'utf8')
  return CONFIG_FILE
}
