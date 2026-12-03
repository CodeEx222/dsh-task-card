/**
 * 发布 workflow 静态校验（零依赖：只断言关键行，不解析完整 YAML）。
 *
 * 用途：A1/A3 的本地可重复证据，不替代 GitHub Actions 上的真实运行。
 * 用法：node scripts/check-release-workflow.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(root, '.github/workflows/release-publish.yml')

const problems = []
const check = (condition, message) => {
  if (!condition) problems.push(message)
}

if (!existsSync(file)) {
  console.error(`FAIL 缺少 ${file}`)
  process.exit(1)
}

const text = readFileSync(file, 'utf8')

check(/^name:\s*release-publish\s*$/m.test(text), '缺少 name: release-publish')
check(/^on:\s*$/m.test(text), '缺少 on: 触发段')
check(/^\s+release:\s*$/m.test(text), 'on 下缺少 release 触发')
check(/types:\s*\[\s*published\s*\]/.test(text), 'release 触发不是 types: [published]')
check(/^\s+contents:\s*read\s*$/m.test(text), '缺少 permissions.contents: read')
check(/^\s+id-token:\s*write(\s*#.*)?$/m.test(text), '缺少 permissions.id-token: write（OIDC）')
check(/concurrency:/.test(text), '缺少 concurrency 锁')
check(/ref:\s*\$\{\{\s*github\.event\.release\.tag_name\s*\}\}/.test(text), 'checkout 未指向 release tag')
check(/node-version:\s*['"]22['"]/.test(text), 'Node 版本不是 22')
check(/npm install --global npm@11/.test(text), '缺少 npm 11 升级（暂存发布要求 >= 11.15）')
check(/pnpm install --frozen-lockfile/.test(text), '缺少 pnpm install --frozen-lockfile')
check(/packages\/dsh-plugin\/package\.json/.test(text), '版本校验未读 packages/dsh-plugin/package.json')
check(/package_version/.test(text), '缺少包版本读取')
check(/不一致/.test(text) && /exit 1/.test(text), '版本不一致时没有失败退出')
check(/pnpm test/.test(text), '缺少根测试套件')
check(/pnpm --filter dsh-task-card build/.test(text), '缺少插件构建')
check(/pnpm --filter dsh-task-card test/.test(text), '缺少插件自检')
check(/npm stage publish/.test(text), '缺少 npm stage publish（人工批准模式）')
check(/secrets\.NPM_TOKEN|NODE_AUTH_TOKEN/.test(text) === false, '不应依赖长期 npm token')
check(/(^|\s)npm publish(\s|$)/m.test(text) === false, '出现了直接 npm publish（应只 stage）')

if (problems.length > 0) {
  console.error(`FAIL ${file}`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

console.log(`PASS ${file}（触发、OIDC、版本校验、测试、构建、暂存发布）`)
