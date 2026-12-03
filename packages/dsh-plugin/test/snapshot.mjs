/**
 * M2.2 host 只读服务自检（零依赖）。
 *
 * 验证对象是**构建产物** `lib/index.js`（host 半侧），用 `__test` 暴露的纯函数：
 *   1. 解析器：YAML 子集 / front-matter / 总账 / 归档 / 步骤状态机
 *   2. 快照装配：示例数据 12 张卡（含归档卡、blocker 卡）字段正确
 *   3. 项目配置优先级：task-card.config.yml > 插件配置 > 默认
 *   4. HTTP 路由：GET 快照 / POST 刷新 / 方法错误 / 未知路径
 *   5. 只读：读快照前后数据目录字节不变
 */
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(here, '..')
const repoRoot = resolve(pkgRoot, '../..')
/** 测试用「不存在/没有 tasks 的项目根」：绝对路径判定随平台变化，不能写死 Windows 盘符。 */
const MISSING_ROOT = process.platform === 'win32' ? 'C:\\definitely-not-a-repo' : '/definitely-not-a-repo'
const EXPLICIT_ROOT = process.platform === 'win32' ? 'C:\\explicit-root' : '/explicit-root'

let checks = 0
function check(name, fn) {
  try {
    fn()
    checks += 1
    console.log(`  ok  ${name}`)
  } catch (error) {
    console.error(`  FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`)
    throw error
  }
}

async function checkAsync(name, fn) {
  try {
    await fn()
    checks += 1
    console.log(`  ok  ${name}`)
  } catch (error) {
    console.error(`  FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`)
    throw error
  }
}

const host = await import('../lib/index.js')
const t = host.__test
assert.ok(t, 'host 产物必须导出 __test（本仓库自检入口）')

console.log('[test] M2.2 host 只读服务自检')

// ── 1. YAML 子集解析 ─────────────────────────────────────────────────────────
check('yaml: 嵌套块 + 内联 flow map/list + 引号 + null', () => {
  const parsed = t.parseYaml(
    [
      'id: login-page',
      'parent:',
      'blocked-by: [login-page, db-survey]',
      'tags: [frontend]',
      'steps:',
      '  entry: S1',
      '  current: S2',
      '  S1: {from: task, next: S2, required: true}',
      '  S2: {from: task, block: "等 login-page 合并后取路由清单", next: end}',
      'ok: true',
      'count: 3',
    ].join('\n'),
  )
  assert.deepEqual(parsed, {
    id: 'login-page',
    parent: null,
    'blocked-by': ['login-page', 'db-survey'],
    tags: ['frontend'],
    steps: {
      entry: 'S1',
      current: 'S2',
      S1: { from: 'task', next: 'S2', required: true },
      S2: { from: 'task', block: '等 login-page 合并后取路由清单', next: 'end' },
    },
    ok: true,
    count: 3,
  })
})

check('yaml: 不支持的输入报错（不静默猜）', () => {
  assert.throws(() => t.parseYaml('a: [1, 2'), /未闭合|内联/)
})

// ── 2. 示例数据快照（A2 人工核对 3 张卡）──────────────────────────────────
// examples/ 自带 task-card.config.yml（tasksDir: demo-tasks），所以它就是项目根。
const demoRoot = join(repoRoot, 'examples')
const demo = t.readSnapshot({ projectRoot: demoRoot })

check('示例快照：总账 8 行 / 归档 4 行 / 12 张卡 / 焦点唯一', () => {
  assert.equal(demo.kind, 'task-card.snapshot')
  assert.equal(demo.version, 1)
  assert.equal(demo.dataDir, 'demo-tasks')
  assert.deepEqual(demo.configSources, { dataDir: 'project', ledgerName: 'default', archiveName: 'default' })
  assert.equal(demo.configFile, 'task-card.config.yml')
  assert.equal(demo.ledger.rows.length, 8)
  assert.equal(demo.archive.rows.length, 4)
  assert.equal(demo.cards.length, 12)
  assert.equal(demo.focusId, 'login-page')
  assert.equal(demo.ledger.rows.filter((row) => row.focus).length, 1)
})

const byId = new Map(demo.cards.map((card) => [card.id, card]))

check('核对卡 1：login-page（焦点 + 进度 + 步骤状态机）', () => {
  const card = byId.get('login-page')
  assert.ok(card)
  assert.equal(card.status, 'active')
  assert.equal(card.focus, true)
  assert.equal(card.archived, false)
  assert.equal(card.title, '实现登录页（设计已定，待开发）')
  assert.equal(card.category, 'feature')
  assert.deepEqual(card.tags, ['前端'])
  assert.equal(card.registered, true)
  assert.equal(card.acceptance.total, 3)
  assert.equal(card.acceptance.done, 1)
  assert.deepEqual(
    card.acceptance.items.map((item) => [item.id, item.checked]),
    [['A1', true], ['A2', false], ['A3', false]],
  )
  assert.equal(card.steps.current, 'S2')
  assert.equal(card.steps.total, 3)
  assert.equal(card.steps.nodeTotal, 3)
  assert.equal(card.steps.done, 1)
  assert.deepEqual(
    card.steps.nodes.map((node) => [node.id, node.status]),
    [['S1', 'done'], ['S2', 'doing'], ['S3', 'pending']],
  )
  // 普通步的流程字段：kind=step、无分支/循环/重试。
  assert.deepEqual(card.steps.nodes.map((node) => node.kind), ['step', 'step', 'step'])
  assert.equal(card.steps.nodes[0].branches.length, 0)
  assert.equal(card.steps.nodes[0].loop, null)
  assert.equal(card.steps.nodes[0].retry, null)
  // 步骤描述文字必须从「步骤清单」解析出来（之前 bug：只渲染了 S1/S2/S3 编号）
  assert.ok(card.steps.nodes[0].text.includes('按设计文档'), `S1 文字丢失：${card.steps.nodes[0].text}`)
  assert.ok(card.steps.nodes[1].text.includes('接入账号密码'), `S2 文字丢失：${card.steps.nodes[1].text}`)
  assert.equal(card.sections.next !== null, true)
  assert.equal(card.diagnostics.length, 0)
})

check('核对卡 1c：docs-site 的项目文档引用（docs 字段）', () => {
  const card = byId.get('docs-site')
  assert.ok(card)
  assert.equal(card.docs.length, 1)
  assert.equal(card.docs[0].raw, 'ROADMAP.md')
  assert.equal(card.docs[0].path, 'ROADMAP.md')
  assert.equal(card.docs[0].error, null)
  assert.equal(card.docs[0].exists, true)
  assert.ok(card.docs[0].lines > 10, `行数应大于 10，实际 ${card.docs[0].lines}`)
  assert.equal(card.diagnostics.length, 0)
})

check('docs：缺失引用只进 diagnostics、卡片仍装配', () => {
  const temp = mkdtempSync(join(tmpdir(), 'tc-docs-'))
  mkdirSync(join(temp, 'tasks', 'c1'), { recursive: true })
  writeFileSync(join(temp, 'tasks', 'c1', 'task.md'), `---
id: c1
title: 缺文档
status: active
created: 2026-11-16
updated: 2026-11-16
docs: [docs/none.md]
steps:
  entry: S1
  current: S1
  S1: {from: task, required: true, next: end}
---

# 缺文档

## 目标与验收

一句话目标：测。

- [ ] A1 测

## 已验证事实

- 2026-11-16 无

## 关键决策

- 2026-11-16 | D1 无

## 步骤清单

- [ ] S1 无

## 下一步

无。

## Resume 指针

- 做到哪：S1
- 入口：无
- 暂停原因：无。

## 执行史

- 2026-11-16 16:00 | 开卡 | 成功 | 无 | —
`, 'utf8')
  const snap = t.readSnapshot({ projectRoot: temp })
  const card = snap.cards[0]
  assert.ok(card)
  assert.equal(card.docs.length, 1)
  assert.equal(card.docs[0].exists, false)
  assert.ok(card.diagnostics.some((d) => d.includes('docs 引用不存在')), JSON.stringify(card.diagnostics))
  rmSync(temp, { recursive: true, force: true })
})

check('核对卡 1b：三层步骤 + skill 标签取自 from（契约 §3.2）', () => {
  const text = `---
id: nested-demo
title: 三层步骤演示
status: active
created: 2026-11-14
updated: 2026-11-14
steps:
  entry: S1
  current: S2.1.1
  S1: {from: task, next: S2}
  S2: {from: dev-debug, next: S2.1}
  S2.1: {from: dev-debug, next: S2.1.1}
  S2.1.1: {from: dev-debug, next: S3}
  S3: {from: task, next: S4}
  S4: {from: review-x, next: end}
---

## 步骤清单

- [ ] S1 读取文档
- [ ] S2 按 dev-debug 规范执行
  - [ ] S2.1 skill:dev-debug 复现并定位
    - [ ] S2.1.1 skill:dev-debug 修正 bug
- [ ] S3 skill:ghost 文案写了前缀、from 却是 task
- [ ] S4 写验证报告
`
  const card = t.parseCard({ text, dir: 'tasks/nested-demo', flow: null })
  const byId = new Map(card.steps.nodes.map((node) => [node.id, node]))
  assert.equal(byId.get('S2.1.1').depth, 3)
  assert.equal(byId.get('S2.1.1').skill, 'dev-debug') // 从 skill 提取的子步骤
  assert.equal(byId.get('S2.1.1').text, '修正 bug')
  assert.equal(byId.get('S2').skill, 'dev-debug') // 被保留的那一步：文案不带前缀，标签来自 from
  assert.equal(byId.get('S2').text, '按 dev-debug 规范执行')
  assert.equal(byId.get('S4').skill, 'review-x') // 阶段步骤、归进阶段的原有步骤：以前显示不出来
  assert.equal(byId.get('S3').skill, null) // 以 from 为准，不看文案前缀
  assert.equal(byId.get('S3').text, '文案写了前缀、from 却是 task')
  assert.equal(byId.get('S1').skill, null)
  assert.equal(card.steps.total, 4) // 叶子：S1、S2.1.1、S3、S4
  assert.equal(card.steps.nodeTotal, 6)
  assert.equal(card.diagnostics.length, 0)
})

check('核对卡 2：api-limit（blocker 卡：blocked-by + 步骤级 block）', () => {
  const card = byId.get('api-limit')
  assert.ok(card)
  assert.equal(card.status, 'blocked')
  assert.deepEqual(card.blockedBy, ['login-page'])
  assert.equal(card.steps.current, 'S1')
  const s1 = card.steps.nodes.find((node) => node.id === 'S1')
  assert.equal(s1.status, 'blocked')
  assert.equal(s1.block, '等 login-page 合并后取路由清单')
  assert.equal(card.steps.done, 0)
})

check('核对卡 3：old-idea（归档卡：cancelled、来自 TASKFINISH、不在总账）', () => {
  const card = byId.get('old-idea')
  assert.ok(card)
  assert.equal(card.status, 'cancelled')
  assert.equal(card.archived, true)
  assert.equal(card.registered, true)
  assert.equal(card.category, 'design')
  assert.equal(card.focus, false)
  assert.equal(card.acceptance.total, 1)
  assert.equal(card.acceptance.done, 0)
  assert.equal(card.steps.current, 'S1')
})
check('核对卡 4：import-batch（decision + loop + retry 的流程结构）', () => {
  const card = byId.get('import-batch')
  assert.ok(card)
  const byNode = new Map(card.steps.nodes.map((node) => [node.id, node]))
  const s2 = byNode.get('S2')
  assert.equal(s2.kind, 'decision')
  assert.deepEqual(s2.branches, [
    { condition: '已有基线', go: 'S3' },
    { condition: '无基线', go: 'S4' },
  ])
  assert.equal(s2.decisionRef, 'D1')
  const s5 = byNode.get('S5')
  assert.equal(s5.kind, 'loop')
  assert.deepEqual(s5.loop, { over: 'batch-01.csv、batch-02.csv、batch-03.csv', overCount: 3, body: ['S6', 'S7'], exit: 'S8', iter: { done: 0, total: 3 } })
  const s6 = byNode.get('S6')
  assert.deepEqual(s6.retry, { done: 0, total: 3 })
  assert.equal(s6.pass, 'S7')
  assert.equal(s6.exhausted, 'S9')
  assert.equal(s6.failed, false)
  // S3 是未选分支（skip D1）
  assert.equal(byNode.get('S3').status, 'skipped')
  assert.equal(card.diagnostics.filter((item) => item.includes('指向不存在')).length, 0)
})

check('旧卡（legacy）识别：无 steps 块、验收未编号不算漂移', () => {
  for (const id of ['report-gen', 'repo-init']) {
    const card = byId.get(id)
    assert.ok(card, `${id} 应存在`)
    assert.equal(card.steps, null)
    assert.equal(card.acceptance.total, 0)
    assert.deepEqual(card.diagnostics, [], `${id} 的旧卡格式不应产生告警`)
  }
})

check('示例快照无解析失败类 diagnostics', () => {
  const all = [...demo.diagnostics, ...demo.ledger.diagnostics, ...demo.archive.diagnostics]
  assert.deepEqual(all.filter((item) => item.includes('失败')), [])
})

check('flow.yaml 作为不透明标签读出（docs-site）', () => {
  const card = byId.get('docs-site')
  assert.deepEqual(card.flow, { workflow: 'workflow-b', kind: 'defined', ref: 'workflows/workflow-b.yaml', currentStage: '样式' })
})

// ── 3. 本仓库 tasks/ 快照（自举数据）──────────────────────────────────────
check('本仓库 tasks/：M2/M3 已归档、当前无焦点卡，归档卡带 archived 标记', () => {
  const repo = t.readSnapshot({ projectRoot: repoRoot, pluginConfig: { dataDir: 'tasks' } })
  assert.equal(repo.focusId, null)
  const m3 = repo.cards.find((card) => card.id === 'task-card-m3')
  assert.ok(m3)
  assert.equal(m3.focus, false)
  assert.equal(m3.archived, true)
  assert.equal(m3.status, 'done')
  assert.equal(m3.category, 'feature')
  assert.deepEqual(m3.tags, ['插件', '界面'])
  assert.equal(m3.registered, true)
  assert.equal(m3.steps.total, 5)
  assert.ok(m3.steps.done >= 0 && m3.steps.done <= m3.steps.total, `m3 步骤进度异常：${m3.steps.done}/${m3.steps.total}`)
  const m2 = repo.cards.find((card) => card.id === 'task-card-m2')
  assert.ok(m2)
  assert.equal(m2.archived, true)
  assert.equal(m2.status, 'done')
  const m1 = repo.cards.find((card) => card.id === 'task-card-m1')
  assert.equal(m1.archived, true)
  assert.equal(m1.status, 'done')
  // 复杂流程示例卡：2 个 decision + 1 个 loop + 1 个 retry，供看板布局验收
  const demo = repo.cards.find((card) => card.id === 'ui-flow-demo')
  assert.ok(demo, 'ui-flow-demo 示例卡应存在')
  assert.equal(demo.category, 'design')
  assert.equal(demo.steps.total, 10)
  assert.equal(demo.steps.nodes.filter((node) => node.kind === 'decision').length, 2)
  assert.equal(demo.steps.nodes.filter((node) => node.kind === 'loop').length, 1)
  assert.equal(demo.steps.nodes.filter((node) => node.retry !== null).length, 1)
  assert.equal(demo.diagnostics.length, 0)
})

// ── 4. 配置优先级与路径安全 ─────────────────────────────────────────────────
check('项目根解析：没有可用工作目录时回退到仓库根（本地 link 安装），并给出尝试列表', () => {
  const ctx = { get: () => undefined, effect: (fn) => fn() }
  const resolution = t.resolveProjectRoot(ctx, {})
  assert.equal(resolution.root, repoRoot)
  assert.ok(resolution.tried.length >= 1)
  const built = t.buildSnapshot(ctx, {})
  assert.equal(built.projectRoot, repoRoot)
  assert.ok(built.cards.length > 0, '应能读到本仓库 tasks/ 的卡')
})
check('项目根解析：显式 config.projectRoot 优先（不做回退）', () => {
  const ctx = { get: () => ({ defaultDirectory: MISSING_ROOT }), effect: (fn) => fn() }
  const resolution = t.resolveProjectRoot(ctx, { projectRoot: EXPLICIT_ROOT })
  assert.deepEqual(resolution, { root: EXPLICIT_ROOT, tried: [EXPLICIT_ROOT] })
})
check('项目根解析：客户端上报工作区根优先于仓库根', () => {
  const ctx = { get: () => undefined, effect: (fn) => fn() }
  const resolution = t.resolveProjectRoot(ctx, {}, repoRoot)
  assert.equal(resolution.root, repoRoot)
  assert.deepEqual(resolution.tried, [repoRoot])
  const built = t.buildSnapshot(ctx, {}, repoRoot)
  assert.equal(built.projectRoot, repoRoot)
  assert.equal(built.cards.length > 0, true)
})

check('项目根解析：非法/无 tasks 的上报根停在原地并留诊断（不回退本仓库）', () => {
  const ctx = { get: () => undefined, effect: (fn) => fn() }
  const built = t.buildSnapshot(ctx, {}, MISSING_ROOT)
  assert.equal(built.projectRoot, MISSING_ROOT)
  assert.equal(built.cards.length, 0)
  assert.ok(built.diagnostics.some((item) => item.includes('客户端项目根没有任务数据')))
})

check('项目根解析：工作目录没有 tasks/ 时继续回退（不会停在错误目录）', () => {
  const ctx = { get: () => ({ defaultDirectory: MISSING_ROOT }), effect: (fn) => fn() }
  const resolution = t.resolveProjectRoot(ctx, {})
  assert.equal(resolution.root, repoRoot)
  assert.ok(resolution.tried.includes(MISSING_ROOT))
})
check('读错项目根的症状：3 条不存在告警 + 0 张卡（供面板诊断识别）', () => {
  const wrong = t.readSnapshot({ projectRoot: MISSING_ROOT })
  assert.equal(wrong.cards.length, 0)
  assert.ok(wrong.diagnostics.some((item) => item.includes('数据目录不存在')))
})

const tempRoot = mkdtempSync(join(tmpdir(), 'dsh-task-card-test-'))
try {
  mkdirSync(join(tempRoot, 'alt-tasks', 'demo-card'), { recursive: true })
  writeFileSync(
    join(tempRoot, 'task-card.config.yml'),
    ['# 项目配置：tasksDir 指向 alt-tasks', 'tasksDir: alt-tasks', 'ledgerName: TASKS.md'].join('\n'),
    'utf8',
  )
  writeFileSync(
    join(tempRoot, 'alt-tasks', 'TASKS.md'),
    '# 总账\n\n| id | 标题 | 状态 | 焦点 | blocked-by |\n|----|------|------|:---:|-----------|\n| demo-card | 演示卡 | active | ★ | — |\n',
    'utf8',
  )
  writeFileSync(
    join(tempRoot, 'alt-tasks', 'demo-card', 'task.md'),
    ['---', 'id: demo-card', 'title: 演示卡', 'status: active', 'created: 2026-11-12', 'updated: 2026-11-12', 'steps:', '  entry: S1', '  current: S1', '  S1: {from: task, next: end}', '---', '', '# 演示卡', '', '## 目标与验收', '', '- [ ] A1 能读出来', '', '## 步骤清单', '', '- [ ] S1 步骤', ''].join('\n'),
    'utf8',
  )

  check('配置优先级：task-card.config.yml 覆盖插件配置', () => {
    const snapshot = t.readSnapshot({ projectRoot: tempRoot, pluginConfig: { dataDir: 'tasks' } })
    assert.equal(snapshot.dataDir, 'alt-tasks')
    assert.deepEqual(snapshot.configSources, { dataDir: 'project', ledgerName: 'project', archiveName: 'default' })
    assert.equal(snapshot.configFile, 'task-card.config.yml')
    assert.equal(snapshot.focusId, 'demo-card')
    assert.equal(snapshot.cards.length, 1)
    assert.equal(snapshot.cards[0].acceptance.total, 1)
  })

  check('配置来源：无项目配置且无插件配置时标记 default', () => {
    const snapshot = t.readSnapshot({ projectRoot: repoRoot })
    assert.equal(snapshot.dataDir, 'tasks')
    assert.deepEqual(snapshot.configSources, { dataDir: 'default', ledgerName: 'default', archiveName: 'default' })
    assert.equal(snapshot.configFile, null)
  })

  check('路径安全：数据目录越出项目根时拒绝读取', () => {
    assert.throws(() => t.resolveConfig(repoRoot, { dataDir: '../escape' }), /越出项目根/)
  })
} finally {
  // 临时目录留给系统清理：测试只读示例数据，这里不删也不影响仓库
}

// ── 5. HTTP 路由（GET / POST / 405 / 404）──────────────────────────────────
function fakeRes() {
  const out = { status: 0, headers: {}, body: '' }
  return {
    out,
    res: {
      writeHead(status, headers) {
        out.status = status
        Object.assign(out.headers, headers ?? {})
      },
      setHeader(name, value) {
        out.headers[name] = value
      },
      end(body) {
        out.body += typeof body === 'string' ? body : ''
      },
    },
  }
}

function makeContext({ withWebServer = true } = {}) {
  const routes = []
  return {
    routes,
    ctx: {
      get(name) {
        if (name === 'workingDirectory') return { defaultDirectory: repoRoot }
        if (name === 'webServer' && withWebServer) {
          return { register: (route) => { routes.push(route); return () => {} } }
        }
        return undefined
      },
      effect(fn) {
        fn()
      },
      logger: { warn() {} },
    },
  }
}

check('路由注册：五条 exact 路由（含 settings）+ 生效配置为示例数据', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  assert.deepEqual(routes.map((route) => [route.kind, route.path]), [
    ['exact', '/task-card/snapshot'],
    ['exact', '/task-card/refresh'],
    ['exact', '/task-card/card'],
    ['exact', '/task-card/files'],
    ['exact', '/task-card/settings'],
  ])
})

check('GET /task-card/snapshot?projectRoot：使用客户端上报根', () => {
  const temp = mkdtempSync(join(tmpdir(), 'task-card-root-'))
  cpSync(join(repoRoot, 'examples', 'demo-tasks'), join(temp, 'tasks'), { recursive: true })
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'tasks' })
  const { out, res } = fakeRes()
  routes[0].handler({ method: 'GET', url: `/task-card/snapshot?projectRoot=${encodeURIComponent(temp)}` }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.projectRoot, temp)
  assert.equal(payload.data.cards.length, 12)
})

check('GET /task-card/snapshot：200 + ok:true + 12 张卡', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[0].handler({ method: 'GET', url: '/task-card/snapshot' }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.cards.length, 12)
  assert.equal(out.headers['cache-control'], 'no-store')
})

check('POST /task-card/refresh：200 + 快照', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[1].handler({ method: 'POST', url: '/task-card/refresh' }, res)
  assert.equal(out.status, 200)
  assert.equal(JSON.parse(out.body).ok, true)
})

check('GET /task-card/card?id=login-page：返回 task.md 原文（含 front-matter）', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[2].handler({ method: 'GET', url: '/task-card/card?id=login-page' }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.id, 'login-page')
  assert.equal(payload.data.path, 'examples/demo-tasks/login-page/task.md')
  assert.match(payload.data.markdown, /^---\nid: login-page/)
  assert.match(payload.data.markdown, /## 步骤清单/)
})

check('GET /task-card/card：未知 id → 404；非法 id → 400；POST → 405', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const missing = fakeRes()
  routes[2].handler({ method: 'GET', url: '/task-card/card?id=no-such-card' }, missing.res)
  assert.equal(missing.out.status, 404)
  const bad = fakeRes()
  routes[2].handler({ method: 'GET', url: '/task-card/card?id=../secret' }, bad.res)
  assert.equal(bad.out.status, 400)
  const method = fakeRes()
  routes[2].handler({ method: 'POST', url: '/task-card/card?id=login-page' }, method.res)
  assert.equal(method.out.status, 405)
  assert.equal(method.out.headers.allow, 'GET')
})

check('GET /task-card/files?id=login-page：任务文件树含 task.md', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[3].handler({ method: 'GET', url: '/task-card/files?id=login-page' }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.ok, true)
  const flatten = (items) => items.flatMap((item) => [item, ...flatten(item.children)])
  const all = flatten(payload.data.entries)
  assert.ok(all.some((item) => item.kind === 'file' && item.path === 'task.md'))
  assert.equal(all.some((item) => item.path.includes('..')), false)
  assert.equal(payload.data.truncated, false)
})

check('GET /task-card/files：未知 id → 404；非法 id → 400；POST → 405', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const missing = fakeRes()
  routes[3].handler({ method: 'GET', url: '/task-card/files?id=no-such-card' }, missing.res)
  assert.equal(missing.out.status, 404)
  const bad = fakeRes()
  routes[3].handler({ method: 'GET', url: '/task-card/files?id=../secret' }, bad.res)
  assert.equal(bad.out.status, 400)
  const method = fakeRes()
  routes[3].handler({ method: 'POST', url: '/task-card/files?id=login-page' }, method.res)
  assert.equal(method.out.status, 405)
  assert.equal(method.out.headers.allow, 'GET')
})

check('readTaskFiles：递归子文件夹并跳过符号链接/忽略目录', () => {
  const temp = mkdtempSync(join(tmpdir(), 'task-card-files-'))
  mkdirSync(join(temp, 'tasks', 'demo', 'reports'), { recursive: true })
  writeFileSync(join(temp, 'tasks', 'demo', 'task.md'), '---\nid: demo\n---\n')
  writeFileSync(join(temp, 'tasks', 'demo', 'reports', 'a.md'), '# a\n')
  mkdirSync(join(temp, 'tasks', 'demo', '.git'), { recursive: true })
  const files = t.readTaskFiles({ projectRoot: temp }, 'demo')
  const flatten = (items) => items.flatMap((item) => [item, ...flatten(item.children)])
  const all = flatten(files.entries)
  assert.ok(all.some((item) => item.kind === 'dir' && item.path === 'reports'))
  assert.ok(all.some((item) => item.kind === 'file' && item.path === 'reports/a.md'))
  assert.equal(all.some((item) => item.path === '.git'), false)
  assert.equal(files.truncated, false)
})

check('方法错误：PUT snapshot → 405，允许方法写进 Allow', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[0].handler({ method: 'PUT', url: '/task-card/snapshot' }, res)
  assert.equal(out.status, 405)
  assert.equal(out.headers.allow, 'GET')
  assert.equal(JSON.parse(out.body).ok, false)
})

check('未知路径：404', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'examples/demo-tasks' })
  const { out, res } = fakeRes()
  routes[0].handler({ method: 'GET', url: '/task-card/nope' }, res)
  assert.equal(out.status, 404)
})

check('webServer 缺失：只告警、不抛错、不注册', () => {
  const { routes, ctx } = makeContext({ withWebServer: false })
  assert.doesNotThrow(() => host.apply(ctx, {}))
  assert.equal(routes.length, 0)
})

// ── 5.5 坏卡与去重（M6 S1：不臆测、不重复、不崩）──────────────────────────
function makeTempProject(prefix, files) {
  const temp = mkdtempSync(join(tmpdir(), prefix))
  mkdirSync(join(temp, 'tasks'), { recursive: true })
  for (const [path, text] of Object.entries(files)) {
    const abs = join(temp, 'tasks', path)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, text)
  }
  return temp
}

const LEDGER_HEAD = '# 任务总账\n\n| id | 标题 | 状态 | 焦点 | blocked-by |\n|----|------|------|:---:|-----------|\n'

check('坏卡：id 与目录名不一致只装配一次，并标注未注册', () => {
  const temp = makeTempProject('task-card-mismatch-', {
    'wrong-id/task.md': '---\nid: other-id\ntitle: 不一致\nstatus: active\ncreated: 2026-11-13\nupdated: 2026-11-13\nsteps:\n  S1: {from: task, required: true, next: end}\n---\n\n# 不一致\n',
    'TASKS.md': `${LEDGER_HEAD}| wrong-id | 不一致 | active | | — |\n`,
  })
  const snap = t.readSnapshot({ projectRoot: temp })
  assert.equal(snap.cards.length, 1)
  assert.equal(snap.cards[0].id, 'other-id')
  assert.equal(snap.cards[0].registered, false)
  assert.ok(snap.cards[0].diagnostics.some((item) => item.includes('与目录名（wrong-id）不一致')))
  assert.ok(snap.cards[0].diagnostics.some((item) => item.includes('没有登记在总账')))
})

check('坏卡：缺 front-matter / 坏 YAML 不抛错，按目录名兜底且状态为未解析', () => {
  const temp = makeTempProject('task-card-broken-', {
    'no-fm/task.md': '# 没有 front-matter\n',
    'broken-yaml/task.md': '---\nid: [unclosed\n---\n\n# 坏 YAML\n',
    'TASKS.md': LEDGER_HEAD,
  })
  const snap = t.readSnapshot({ projectRoot: temp })
  assert.equal(snap.cards.length, 2)
  for (const card of snap.cards) {
    assert.equal(card.status, null)
    assert.ok(card.diagnostics.length > 0, `${card.dir} 应带诊断`)
  }
  const noFm = snap.cards.find((card) => card.dir.endsWith('no-fm'))
  assert.equal(noFm.id, 'no-fm')
})

check('300 张卡：全部装配、无重复、耗时记录', () => {
  const files = {}
  const rows = []
  for (let i = 1; i <= 300; i += 1) {
    const id = `card-${String(i).padStart(3, '0')}`
    files[`${id}/task.md`] = `---\nid: ${id}\ntitle: 压测卡 ${i}\nstatus: active\ncreated: 2026-11-13\nupdated: 2026-11-13\nsteps:\n  S1: {from: task, required: true, next: end}\n---\n\n# 压测卡 ${i}\n`
    rows.push(`| ${id} | 压测卡 ${i} | active | | — |`)
  }
  files['TASKS.md'] = `${LEDGER_HEAD}${rows.join('\n')}\n`
  const temp = makeTempProject('task-card-300-', files)
  const started = Date.now()
  const snap = t.readSnapshot({ projectRoot: temp })
  const elapsed = Date.now() - started
  assert.equal(snap.cards.length, 300)
  assert.equal(new Set(snap.cards.map((card) => card.dir)).size, 300)
  assert.equal(snap.cards.every((card) => card.registered), true)
  console.log(`  info  300 张卡快照耗时 ${elapsed} ms（仅记录，不作硬门槛）`)
})

// ── 5.6 设置与内置 skill（M7）──────────────────────────────────────────────
function fakeRequest(body, { method = 'POST', url = '/task-card/settings' } = {}) {
  const handlers = {}
  return {
    method,
    url,
    on(event, handler) {
      handlers[event] = handler
      return this
    },
    destroy() {},
    fire() {
      handlers.data?.(Buffer.from(body, 'utf8'))
      handlers.end?.()
    },
  }
}

check('设置校验：合法值通过；绝对路径 / 越界 / 带路径的文件名都拒绝', () => {
  assert.deepEqual(
    t.validateSettings({ tasksDir: 'plan/tasks', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' }),
    { value: { tasksDir: 'plan/tasks', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' } },
  )
  for (const bad of [
    { tasksDir: '../escape', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' },
    { tasksDir: 'C:/abs', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' },
    { tasksDir: '', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' },
    { tasksDir: 'tasks', ledgerName: 'dir/TASKS.md', archiveName: 'TASKFINISH.md' },
    { tasksDir: 'tasks', ledgerName: 'TASKS.md', archiveName: '' },
  ]) {
    assert.ok('error' in t.validateSettings(bad), `应拒绝：${JSON.stringify(bad)}`)
  }
})

check('GET /task-card/settings：没有项目根时不可保存并给出原因', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, { dataDir: 'tasks' })
  const { out, res } = fakeRes()
  routes[4].handler({ method: 'GET', url: '/task-card/settings' }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.editable, false)
  assert.match(payload.data.reason, /项目根/)
})

check('GET /task-card/settings：按项目生效值预填（无配置文件 = 默认值）', () => {
  const root = mkdtempSync(join(tmpdir(), 'task-card-settings-get-'))
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, {})
  const { out, res } = fakeRes()
  routes[4].handler({ method: 'GET', url: `/task-card/settings?projectRoot=${encodeURIComponent(root)}` }, res)
  assert.equal(out.status, 200)
  const payload = JSON.parse(out.body)
  assert.equal(payload.data.editable, true)
  assert.deepEqual(payload.data.values, { tasksDir: 'tasks', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' })
})

await checkAsync('POST /task-card/settings：写项目 task-card.config.yml 且保留注释/其他键', async () => {
  const root = mkdtempSync(join(tmpdir(), 'task-card-settings-post-'))
  const configPath = join(root, 'task-card.config.yml')
  writeFileSync(configPath, '# 手工注释\ntasksDir: tasks  # 数据目录\nledgerName: TASKS.md\nextraKey: keep\n', 'utf8')
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, {})
  const { out, res } = fakeRes()
  const req = fakeRequest(JSON.stringify({ tasksDir: 'plan/tasks', ledgerName: 'TODO.md', archiveName: 'DONE.md' }), {
    url: `/task-card/settings?projectRoot=${encodeURIComponent(root)}`,
  })
  routes[4].handler(req, res)
  req.fire()
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  assert.equal(out.status, 200)
  assert.equal(JSON.parse(out.body).data.saved, true)
  const text = readFileSync(configPath, 'utf8')
  assert.match(text, /^# 手工注释/m)
  assert.match(text, /tasksDir: "plan\/tasks"/)
  assert.match(text, /ledgerName: "TODO\.md"/)
  assert.match(text, /archiveName: "DONE\.md"/)
  assert.match(text, /# 数据目录/)
  assert.match(text, /extraKey: keep/)
  const snapshot = t.readSnapshot({ projectRoot: root })
  assert.deepEqual(snapshot.configSources, { dataDir: 'project', ledgerName: 'project', archiveName: 'project' })
  assert.equal(snapshot.dataDir, 'plan/tasks')
})

await checkAsync('POST /task-card/settings：非法输入 400 且不写文件', async () => {
  const root = mkdtempSync(join(tmpdir(), 'task-card-settings-bad-'))
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, {})
  const { out, res } = fakeRes()
  const req = fakeRequest(JSON.stringify({ tasksDir: '../escape', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' }), {
    url: `/task-card/settings?projectRoot=${encodeURIComponent(root)}`,
  })
  routes[4].handler(req, res)
  req.fire()
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  assert.equal(out.status, 400)
  assert.equal(existsSync(join(root, 'task-card.config.yml')), false)
})

await checkAsync('POST /task-card/settings：缺少 projectRoot 时 400', async () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, {})
  const { out, res } = fakeRes()
  const req = fakeRequest(JSON.stringify({ tasksDir: 'tasks', ledgerName: 'TASKS.md', archiveName: 'TASKFINISH.md' }))
  routes[4].handler(req, res)
  req.fire()
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  assert.equal(out.status, 400)
})

check('PUT /task-card/settings → 405，Allow 写 GET, POST', () => {
  const { routes, ctx } = makeContext()
  t.registerRoutes(ctx, {})
  const { out, res } = fakeRes()
  routes[4].handler({ method: 'PUT', url: '/task-card/settings' }, res)
  assert.equal(out.status, 405)
  assert.equal(out.headers.allow, 'GET, POST')
})

check('内置 skill：随包复制且可解析（name / description / 正文 / 资源目录）', () => {
  const skill = t.loadBundledSkill()
  assert.ok(skill, 'lib/skill/task-card/SKILL.md 应存在（先构建）')
  assert.equal(skill.name, 'task-card')
  assert.match(skill.description, /任务卡/)
  assert.match(skill.content, /^# task-card/)
  assert.equal(skill.source, 'runtime')
  assert.ok(skill.resourceBase.path.replace(/\\/g, '/').endsWith('skill/task-card'))
  assert.ok(existsSync(join(skill.resourceBase.path, 'references', 'task-format.md')))
})

check('内置 skill 注册：走 inject([skills]) 并 register', () => {
  let injected = null
  let registered = null
  const ctx = {
    logger: { warn() {} },
    inject(deps, callback) {
      injected = deps
      callback({ skills: { register(skill) { registered = skill; return () => {} } } })
    },
  }
  t.registerBundledSkill(ctx)
  assert.deepEqual(injected, ['skills'])
  assert.equal(registered.name, 'task-card')
})

check('内置 skill 注册：宿主没有 skills 服务时只告警、不抛错', () => {
  const warnings = []
  const ctx = {
    logger: { warn(...args) { warnings.push(args.join(' ')) } },
    inject(deps, callback) { callback({}) },
  }
  assert.doesNotThrow(() => t.registerBundledSkill(ctx))
  assert.ok(warnings.some((item) => item.includes('没有 skills')))
})

// ── 6. 只读：读快照前后数据目录字节不变 ────────────────────────────────────
function fingerprint(root) {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const abs = join(dir, name)
      const stat = statSync(abs)
      if (stat.isDirectory()) walk(abs)
      else out.push([relative(root, abs), stat.size, stat.mtimeMs])
    }
  }
  walk(root)
  return out
}

check('只读：examples/demo-tasks 读快照前后指纹一致', () => {
  const dir = join(repoRoot, 'examples/demo-tasks')
  const before = fingerprint(dir)
  t.readSnapshot({ projectRoot: repoRoot, pluginConfig: { dataDir: 'examples/demo-tasks' } })
  const after = fingerprint(dir)
  assert.deepEqual(after, before)
})

console.log(`[test] OK（${checks} 项）`)
void readFileSync
