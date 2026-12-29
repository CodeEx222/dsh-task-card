/**
 * M2.1 构建产物自检（零依赖，node --test 之外的独立脚本，`pnpm --filter dsh-task-card test`）。
 *
 * 验证的不是"文件存在"，而是构建产物能被 DSH 的两种加载方式消费：
 *   1. Host 半侧：`import('lib/index.js')` 得到 { apply, name }（ESM）。
 *   2. Client 半侧：`lib/client.js` 在只有 window.__ModuleLoader__ 的假浏览器环境里
 *      注册 factory，id 等于包名，factory(require) 返回 { apply, inject }。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repoRoot = resolve(pkgRoot, '../..')
const pkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'))
const libDir = join(pkgRoot, 'lib')

let checks = 0
function check(name, fn) {
  try {
    const result = fn()
    checks += 1
    console.log(`  ok  ${name}`)
    return result
  } catch (error) {
    console.error(`  FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`)
    throw error
  }
}

/** 在裸 Node 里模拟浏览器模块系统执行 client bundle。 */
function loadClientBundle() {
  const source = readFileSync(join(libDir, 'client.js'), 'utf8')
  const registrations = []
  const fakeWindow = {
    __ModuleLoader__: { load: (spec) => registrations.push(spec) },
  }
  // 只提供 window；factory 内的 require 由下面按需注入。
  const run = new Function('window', source)
  run(fakeWindow)
  return { registrations, source }
}

console.log(`[test] ${pkg.name}@${pkg.version} 构建产物自检`)

// ── Host 半侧 ────────────────────────────────────────────────────────────────
const host = await import('../lib/index.js')
check('host: 导出 apply 函数', () => assert.equal(typeof host.apply, 'function'))
check('host: name 等于包名', () => assert.equal(host.name, pkg.name))
check('host: 导出 apply / name / inject（+ 自检入口 __test）', () => {
  const keys = Object.keys(host).filter((key) => key !== 'default')
  assert.deepEqual(keys.sort(), ['__test', 'apply', 'inject', 'name'])
})
check('host: 声明依赖宿主 webServer 服务', () => assert.deepEqual(host.inject, ['webServer']))
check('manifest: engines.dsh 接受 DSH 0.4（^0.4.0-rc.1）', () => assert.equal(pkg.engines?.dsh, '^0.4.0-rc.1'))

// ── Client 半侧 ──────────────────────────────────────────────────────────────
const { registrations, source } = loadClientBundle()
/** esbuild 默认把非 ASCII 字符写成 `\uXXXX`；断言中文文案之前先还原（中文都在基本平面内）。 */
const decodedSource = source.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
check('client: 注册且只注册一次 factory', () => assert.equal(registrations.length, 1))

const entry = registrations[0]
check('client: id 等于包名', () => assert.equal(entry.id, pkg.name))
check('client: factory 是函数', () => assert.equal(typeof entry.factory, 'function'))

const loadedModules = []
const jsxRuntime = {
  Fragment: Symbol.for('react.fragment'),
  jsx: (type, props) => ({ type, props: props ?? {} }),
  jsxs: (type, props) => ({ type, props: props ?? {} }),
}
// 只提供组件注册/纯函数验证所需的最小 React 面；不真正渲染组件（hooks 需要 React 运行时）。
const reactStub = {
  Fragment: Symbol.for('react.fragment'),
  createElement: (type, props, ...children) => ({ type, props: { ...(props ?? {}), children } }),
  useState: (initial) => [initial, () => {}],
  useEffect: () => {},
  useRef: (initial) => ({ current: initial }),
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
}
const factoryRequire = (specifier) => {
  loadedModules.push(specifier)
  if (specifier === 'react') return reactStub
  if (specifier === 'react/jsx-runtime') return jsxRuntime
  throw new Error(`client bundle 请求了未声明的共享模块：${specifier}`)
}
const clientExports = check('client: factory(require) 返回模块对象', () => entry.factory(factoryRequire))
check('client: 导出 apply 函数', () => assert.equal(typeof clientExports.apply, 'function'))

check('client: inject 声明 slots / sidebarRightTabs / sidebarRight / remote / remote:desktopFiles', () =>
  assert.deepEqual(clientExports.inject, ['slots', 'sidebarRightTabs', 'sidebarRight', 'remote', 'remote:desktopFiles']))
check('client: 只请求 react + react/jsx-runtime 共享模块', () =>
  assert.deepEqual([...new Set(loadedModules)].sort(), ['react', 'react/jsx-runtime']))

/**
 * 假客户端上下文：记录 slots.inject/register 与右栏 tab 类型注册。
 * `effect(fn)` 立即执行并把返回的 disposer 收集起来（真实语义是随插件生命周期卸载）。
 */
function makeClientContext() {
  const registrations = []
  const injected = []
  const tabTypes = []
  const disposers = []
  const ctx = {
    slots: {
      inject(name, callback) {
        injected.push(name)
        callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    sidebarRightTabs: {
      register(definition) {
        tabTypes.push(definition)
        return () => {}
      },
    },
    effect(fn) {
      const disposer = fn()
      if (typeof disposer === 'function') disposers.push(disposer)
    },
  }
  return { ctx, registrations, injected, tabTypes, disposers }
}

check('client: apply 只注册右栏（左栏图标与中央全屏入口已移除）', () => {
  const { ctx, registrations, injected, tabTypes } = makeClientContext()
  clientExports.apply(ctx)
  assert.deepEqual(injected, ['sidebar.right.pane.tab'])
  const names = registrations.map((reg) => reg.options.name)
  assert.deepEqual(names, ['sidebar.right.pane.tab'])
  const rightBody = registrations.find((reg) => reg.options.name === 'sidebar.right.pane.tab')
  assert.equal(rightBody.options.key, 'dsh-task-card')
  assert.equal(tabTypes.length, 1)
  const type = tabTypes[0]
  assert.equal(type.id, 'dsh-task-card')
  assert.equal(type.kind, 'task-card')
  assert.equal(type.title(''), '任务卡')
  assert.equal(type.guide.length, 1)
  assert.equal(type.guide[0].title(), '任务卡')
  assert.equal(type.guide[0].order, 20)
})

check('看板标签类型声明 keepMounted：切到预览再切回，看板停在现场', () => {
  // 2026-12-01 用户实测：打开预览再点「任务卡」切回来，看板回到了列表首页（面板被卸载，状态没保留）。
  // 宿主的标签类型声明 keepMounted: true 时，访问过的面板在切标签、切会话、收起、停靠之间保留。
  const { ctx, tabTypes } = makeClientContext()
  clientExports.apply(ctx)
  assert.equal(tabTypes.length, 1)
  assert.equal(tabTypes[0].keepMounted, true)
})

check('client: 右栏注册的正文组件就是 TaskCardPanel', () => {
  const { ctx, registrations } = makeClientContext()
  clientExports.apply(ctx)
  const rightBody = registrations.find((reg) => reg.options.name === 'sidebar.right.pane.tab')
  assert.equal(typeof rightBody.component, 'function')
  assert.equal(rightBody.component, clientExports.TaskCardPanel)
})

// ── 集合页纯函数（用 host 快照的真实数据） ──────────────────────────────────
const demoSnapshot = host.__test.readSnapshot({ projectRoot: repoRoot, pluginConfig: { dataDir: 'examples/demo-tasks' } })
const client = clientExports.__test
check('卡↔总账一致性：状态不一致/未登记/幽灵行都报，归档卡跳过', () => {
  const snapshot = {
    cards: [
      { id: 'a', status: 'active', archived: false, registered: true },
      { id: 'b', status: 'paused', archived: false, registered: false },
      { id: 'c', status: 'done', archived: false, registered: true },
      { id: 'old', status: 'done', archived: true, registered: false },
    ],
    ledger: {
      rows: [
        { id: 'a', status: 'paused' },
        { id: 'b', status: 'paused' },
        { id: 'c', status: 'done' },
        { id: 'ghost', status: 'active' },
      ],
    },
  }
  const issues = client.ledgerMismatches(snapshot)
  assert.ok(issues.some((item) => item.startsWith('a：卡 status=active')))
  assert.ok(issues.some((item) => item.startsWith('b：总账有行')))
  assert.ok(issues.some((item) => item.startsWith('ghost：总账登记')))
  assert.equal(issues.some((item) => item.startsWith('old')), false)
  assert.equal(issues.length, 3)
})

check('集合页：焦点卡排第一，其余按派生状态权重（进行中→待关单→待开始→暂停→阻塞→完成/取消）', () => {
  const sorted = client.sortCards(demoSnapshot.cards)
  assert.equal(sorted[0].id, 'login-page')
  const ranks = sorted.map((card) => client.statusRank(card))
  for (let i = 1; i < ranks.length; i += 1) assert.ok(ranks[i] >= ranks[i - 1], `顺序错误 @${i}: ${ranks.join(',')}`)
  assert.equal(sorted.length, demoSnapshot.cards.length)
  assert.equal(sorted[sorted.length - 1].id, 'old-idea')
})
check('集合页：派生状态计数（4 进行中 / 2 暂停 / 2 阻塞 / 3 完成 / 1 取消）', () => {
  // db-survey 补勾了做完的 S1 之后算「进行中」；示例里已经没有「待开始」的卡，那个分支由下面一条内联样本验。
  const counts = Object.fromEntries(client.stateCounts(demoSnapshot.cards).map((item) => [item.key, item.count]))
  assert.deepEqual(counts, { active: 4, paused: 2, blocked: 2, done: 3, cancelled: 1 })
  assert.equal(demoSnapshot.cards.find((card) => card.id === 'db-survey').steps.done, 1)
})
check('集合页：「待开始」= active 且验收和步骤都还没有任何进展', () => {
  const base = demoSnapshot.cards.find((card) => card.id === 'db-survey')
  const fresh = { ...base, id: 'fresh', status: 'active', archived: false, steps: { ...base.steps, done: 0 }, acceptance: { ...base.acceptance, done: 0 } }
  assert.equal(client.displayStatus(fresh), 'todo')
  assert.equal(client.displayStatus({ ...fresh, steps: { ...fresh.steps, done: 1 } }), 'active')
  assert.equal(client.displayStatus({ ...fresh, acceptance: { total: 3, done: 3 } }), 'review')
  const counted = Object.fromEntries(client.stateCounts([fresh]).map((item) => [item.key, item.count]))
  // 计数始终保留 active 和 done 两项（哪怕是 0），便于顶部胶囊稳定布局
  assert.deepEqual(counted, { active: 0, todo: 1, done: 0 })
})
check('集合页：性质计数只认封闭 category，标签不再冒充性质', () => {
  const counts = Object.fromEntries(client.categoryCounts(demoSnapshot.cards).map((item) => [item.key, item.count]))
  assert.deepEqual(counts, { feature: 3, docs: 1, research: 1, design: 2, ops: 3, maintenance: 1, perf: 1 })
  assert.equal(demoSnapshot.cards.every((card) => card.category !== null), true)
  assert.equal(client.categoryMeta('security').label, '安全')
  assert.equal(client.categoryMeta('release').label, '发布')
  assert.equal(client.clampColorStrength(120), 100)
  assert.equal(client.clampColorStrength(-5), 0)
  assert.equal(client.colorTintPercent(100), 35)
  assert.equal(client.PAGE_SIZE, 10)
  const active = client.viewCards(demoSnapshot.cards, 'active')
  const completed = client.viewCards(demoSnapshot.cards, 'completed')
  assert.equal(active.length, 8)
  assert.equal(completed.length, 4)
  assert.equal(active.every((card) => client.isClosedCard(card) === false), true)
  assert.equal(client.matchesFilter(active.find((card) => card.id === 'login-page'), { type: 'category', key: 'feature' }), true)
  assert.equal(client.reopenPrompt('old-idea').includes('重开任务 old-idea'), true)
  assert.equal(client.persistedSessionId('{"sessionId":"sess-1"}'), 'sess-1')
  assert.equal(client.persistedSessionId('not-json'), null)
  assert.equal(client.sessionCwdForSession({ 'sess-1': { cwd: 'E:/project/demo' } }, 'sess-1'), 'E:/project/demo')
  assert.equal(client.sessionCwdForSession({ 'sess-1': { cwd: '' } }, 'sess-1'), null)
  assert.deepEqual(client.sessionCreateOptions({ path: 'E:/project/demo', workspaceId: 'ws-1' }), { workspaceId: 'ws-1' })
  assert.equal(client.sessionCreateOptions({ path: 'E:/project/demo', workspaceId: null }), null)
  assert.equal(client.windowsPath('tasks/task-card-m3'), 'tasks\\task-card-m3')
  assert.equal(client.windowsPath('E:/project/demo/tasks/x'), 'E:\\project\\demo\\tasks\\x')
  assert.equal(client.workspacePathForSession([
    { workspaceId: 'ws-1', path: 'E:/project/demo', sessionIds: ['sess-1'] },
    { workspaceId: 'ws-2', path: 'E:/project/other', sessionIds: ['sess-2'] },
  ], 'sess-1'), 'E:/project/demo')
})
check('集合页：领域标签不再参与看板聚合/筛选（只在详情显示卡自身标签）', () => {
  // 2026-11-23 用户决定：标签种类多且中英混写，聚合无意义；分类只认 category。
  assert.equal('tagCounts' in client, false)
  assert.equal('tagSummary' in client, false)
  const login = demoSnapshot.cards.find((card) => card.id === 'login-page')
  assert.equal(Array.isArray(login.tags), true)
  assert.equal(client.matchesFilter(login, { type: 'category', key: 'feature' }), true)
})
check('集合页：步骤徽章文案（有 steps 与 legacy 卡）', () => {
  const login = demoSnapshot.cards.find((card) => card.id === 'login-page')
  assert.equal(client.stepLabel(login), '1/3')
  const legacy = demoSnapshot.cards.find((card) => card.steps === null)
  if (legacy !== undefined) assert.equal(client.stepLabel(legacy), null)
})
check('进度弧线颜色：有 steps 用品牌强调色，legacy 用中性色', () => {
  const login = demoSnapshot.cards.find((card) => card.id === 'login-page')
  assert.equal(client.progressArcColor(login), 'var(--dsw-alias-brand-primary)')
  const legacy = demoSnapshot.cards.find((card) => card.steps === null)
  if (legacy !== undefined) assert.equal(client.progressArcColor(legacy), 'var(--dsw-alias-label-secondary)')
})
check('字号跟着主题/字号插件的 Markdown 基准，兜底 DSH 正文字号', () => {
  assert.equal(
    client.fontPx(13),
    'calc(var(--dsw-font-markdown-base-font-size, var(--dsh-content-font-size, 14px)) * 1)',
  )
  assert.match(client.fontPx(12.5), /\* 0\.9615\)$/)
  assert.match(client.fontPx(10.5), /\* 0\.8077\)$/)
})
check('集合页：派生状态与旗标（焦点/归档/久未更新/未分类）', () => {
  const login = demoSnapshot.cards.find((card) => card.id === 'login-page')
  assert.equal(client.displayStatus(login), 'active')
  const flags = client.cardFlags(login, Date.parse('2026-11-13T00:00:00'))
  assert.deepEqual(flags.map((flag) => flag.key), ['focus'])
  const cancelled = demoSnapshot.cards.find((card) => card.id === 'old-idea')
  assert.equal(client.displayStatus(cancelled), 'cancelled')
  assert.equal(client.cardFlags(cancelled, Date.parse('2026-11-13T00:00:00')).some((flag) => flag.key === 'archived'), true)
  const stale = client.cardFlags(login, Date.parse('2026-12-31T00:00:00'))
  assert.equal(stale.some((flag) => flag.key === 'stale'), true)
})
check('集合页：流程图识别 decision/loop/retry（import-batch）', () => {
  const card = demoSnapshot.cards.find((item) => item.id === 'import-batch')
  const summary = client.flowSummary(card)
  assert.equal(summary.graph, true)
  assert.equal(summary.decisions, 1)
  assert.equal(summary.loops, 1)
  assert.equal(summary.retries, 1)
  assert.equal(summary.current.id, 'S4')
  assert.equal(summary.total, 9)
  // 2 个勾选 + S3 skip（契约 §3.3：skip/waive 视为完成）
  assert.equal(summary.done, 3)
  assert.equal(summary.nodeTotal, 9)
})
check('会话动作文案：继续 / 开任务 prompt 可预测', () => {
  assert.equal(client.continuePrompt('task-card-m3'), '继续任务 task-card-m3')
  assert.equal(
    client.buildNewTaskPrompt('给任务卡加流程地图', 'feature', '能看到分支/循环'),
    '开任务 给任务卡加流程地图\n任务性质：功能（category: feature）\n一句话目标：能看到分支/循环',
  )
  assert.equal(client.joinProjectPath('C:\\repo', 'tasks/a'), 'C:\\repo/tasks/a')
  assert.equal(client.joinProjectPath('/repo/', '/tasks/a'), '/repo/tasks/a')
})

check('流程浮层：打开时把当前步骤滚到浮层中部，只动浮层自己的滚动', () => {
  // 2026-12-01 用户要求：悬停进度环看到的流程图要定位到当前步骤。
  // 容器视口顶 0、高 200、已滚 50；行顶相对视口 100、行高 20 → 行中心落到容器中部：100 + 50 - 100 + 10
  assert.equal(client.centeredScrollTop({ top: 0, scrollTop: 50, height: 200 }, { top: 100, height: 20 }), 60)
  // 当前步骤在开头附近：内容不够向下滚，结果不小于 0（停在顶部）
  assert.equal(client.centeredScrollTop({ top: 0, scrollTop: 0, height: 200 }, { top: 9, height: 24 }), 0)
  assert.equal(client.centeredScrollTop({ top: 0, scrollTop: 300, height: 200 }, { top: -260, height: 20 }), 0)
  // 容器不在视口顶部时按相对位置算：1200 - 500 + 0 - 150 + 12
  assert.equal(client.centeredScrollTop({ top: 500, scrollTop: 0, height: 300 }, { top: 1200, height: 24 }), 562)
  // 小数取整
  assert.equal(client.centeredScrollTop({ top: 0, scrollTop: 0, height: 200 }, { top: 100.4, height: 20 }), 10)
  // 防回归钉子：当前行带定位标记；定位只改 scrollTop，不用会连外层页面一起滚的 scrollIntoView
  assert.equal(source.includes('data-flow-current'), true)
  assert.equal(source.includes('scrollIntoView'), false)
})

check('打开文件：文件地址写法与宿主一致，工作区内判断覆盖盘符大小写与相近前缀', () => {
  // 2026-12-01 用户要求：任务文件默认用 DSH 自带预览，不再直接调起外部编辑器。
  // 地址写法照宿主的 sessionFileAddress：反斜杠转 `/`、去掉开头的 `./`、逐段编码、保留盘符里的 `:`。
  assert.equal(client.sessionFileAddress('sess-1', 'tasks/release-0-1-0/task.md'), 'dsh-resource://file/session/sess-1/tasks/release-0-1-0/task.md')
  assert.equal(client.sessionFileAddress('sess-1', 'E:\\project\\demo\\tasks\\a b#c.md'), 'dsh-resource://file/session/sess-1/E:/project/demo/tasks/a%20b%23c.md')
  assert.equal(client.sessionFileAddress('sess-1', './tasks/x.md'), 'dsh-resource://file/session/sess-1/tasks/x.md')
  // DSH 只读当前会话工作区里的文件：Windows 不分大小写与分隔符，POSIX 分大小写，前缀要整段对上
  assert.equal(client.isInsideDirectory('E:\\project\\demo', 'e:/PROJECT/demo/tasks/x.md'), true)
  assert.equal(client.isInsideDirectory('E:\\project\\demo', 'E:\\project\\demo'), true)
  assert.equal(client.isInsideDirectory('E:\\project\\demo', 'E:\\project\\demo-other\\x.md'), false)
  assert.equal(client.isInsideDirectory('E:\\project\\demo', 'F:\\project\\demo\\x.md'), false)
  assert.equal(client.isInsideDirectory('\\\\server\\share', '//SERVER/share/a/b.md'), true)
  assert.equal(client.isInsideDirectory('/repo', '/repo/tasks/x.md'), true)
  assert.equal(client.isInsideDirectory('/repo/', '/repo'), true)
  assert.equal(client.isInsideDirectory('/repo', '/Repo/x.md'), false)
  assert.equal(client.isInsideDirectory('/repo', '/repository/x.md'), false)
  assert.equal(client.isInsideDirectory('', '/repo/x.md'), false)
  // 防回归钉子：默认交给右侧预览；系统默认程序是退路，并保留为文件行末尾的按钮；旧的"点文件用系统程序打开"提示不再出现
  // 钉住调用点：默认把拼好的文件地址交给右侧预览；函数单测通过，不代表打开文件时真的走了这条线、
  // 真的先判断了在不在工作区里（反向验证时抓到过这两个缺口）
  assert.equal(source.includes('sidebar.openResource(sessionFileAddress(sessionId, absolutePath))'), true)
  // 系统默认程序打开：DSH 0.2.3-alpha.3 起旧端点 session/openWorkspacePath 已移除，改用 desktopFiles/open
  assert.equal(source.includes('remote.desktopFiles.open({ path: hostPath })'), true)
  assert.equal(decodedSource.includes('openWorkspacePath'), false)
  assert.equal(decodedSource.includes('remote.session'), false)
  // 钉住调用点：函数单测通过，不代表打开文件时真的先判断了在不在工作区里（反向验证时抓到过这个缺口）
  assert.equal(source.includes('!isInsideDirectory(workspace, absolutePath)'), true)
  assert.equal(decodedSource.includes('用系统默认程序打开'), true)
  assert.equal(decodedSource.includes('点击文件用系统默认程序打开'), false)
})

check('详情页：默认「结构化」且排最左，原文切过去才读', () => {
  // 2026-12-01 用户要求：进详情先看结构化。
  assert.equal(source.includes('.useState)("structured")'), true)
  assert.equal(source.includes('.useState)("preview")'), false)
  const structuredAt = decodedSource.indexOf('"structured", "结构化"')
  const previewAt = decodedSource.indexOf('"preview", "原文预览"')
  assert.ok(structuredAt > 0 && previewAt > structuredAt, '页签顺序应为「结构化 | 原文预览」')
  assert.equal(source.includes('setDetailTab("structured")'), true)
  assert.equal(source.includes('setDetailTab("preview")'), false)
  // 停在结构化页签时不读原文
  assert.equal(source.includes('detailTab !== "preview"'), true)
  assert.equal(decodedSource.includes('打开详情（原文预览）'), false)
})

check('client: 服务缺失时降级不抛错（slots / 右栏各自独立）', () => {
  assert.doesNotThrow(() => clientExports.apply({}))
  const { ctx } = makeClientContext()
  assert.doesNotThrow(() => clientExports.apply({ slots: ctx.slots }))
  assert.doesNotThrow(() => clientExports.apply({ sidebarRightTabs: ctx.sidebarRightTabs, sidebarRight: ctx.sidebarRight }))
})

// ── 产物卫生 ────────────────────────────────────────────────────────────────
check('client: 产物不含 node: 内置模块引用', () => assert.doesNotMatch(source, /require\(\s*["']node:/))
check('client: 产物末尾是外壳闭合', () => assert.match(source.trimEnd(), /\}\);\s*$|return module\.exports;\s*\}\);\s*$/))
check('client: 产物不含 sourceMappingURL（M2 不分发 map）', () => assert.doesNotMatch(source, /sourceMappingURL/))

console.log(`[test] OK（${checks} 项）`)
