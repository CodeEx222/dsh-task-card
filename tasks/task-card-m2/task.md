---
id: task-card-m2
title: 插件骨架（M2：host 只读解析 + 空面板 + 构建安装闭环，自举运行）
status: done
category: feature
parent:
blocked-by: []
spawns: [task-card-maint, framework-crlf-hash]
tags: [插件]
priority: high
created: 2026-11-12
updated: 2026-11-12
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 插件骨架（M2：host 只读解析 + 空面板 + 构建安装闭环，自举运行）

## 目标与验收

一句话目标：DSH 装上插件后能看到一个只读的「任务」页签与空面板；host 能正确解析本仓库 `tasks/` 的真实数据；本地构建→安装→刷新闭环可用。

- [x] A1 构建工具链已决策并记录（tsdown 或 esbuild + 为何），`packages/dsh-plugin` 构建脚本可跑出 `lib/`——证据：design-v3 §5.1 M2.1 决策段；`node packages/dsh-plugin/scripts/build.mjs` 产出 `lib/index.js`/`lib/client.js`；`node test/run.mjs` 14 项 PASS；`tsc --noEmit` PASS（2026-11-12）
- [x] A2 host 只读服务对 `tasks/` + `examples/demo-tasks/` 返回快照 JSON，人工核对 3 张卡（含 1 张归档卡、1 张 blocker 卡）字段正确——证据：`node packages/dsh-plugin/test/snapshot.mjs` 18 项 PASS；核对 `login-page`（焦点/验收 1/3/步骤 done1 doing S2）、`api-limit`（blocked + blocked-by + 步骤 block）、`old-idea`（cancelled + archived）；`tasks/` 快照焦点=task-card-m2、m1 归档标记正确（2026-11-12）
- [x] A3 DSH 侧边栏出现「任务」页签与四段空面板骨架（空数据态不报错）——证据：2026-11-12 用户安装后确认**左侧「任务卡」图标 + 四段空面板**可见；又确认**右侧栏可通过「+」引导卡打开任务卡面板**（两个面板内容一致，均为 列表/地图/详情 三个空页签），空数据态无报错
- [x] A4 改一行代码 → 重新构建 → 本地安装 → 刷新浏览器可见变化（开发循环可复现）——证据：2026-11-12 多轮实测：新增右栏入口 → 重建 → 刷新出现「+」引导卡；改名「任务卡」→ 重建 → 刷新生效；入口增删 → 重建 → 刷新生效；记录见 `docs/DEVELOPMENT.md` 插件层第 7 条
- [x] A5 开发循环写入文档；自举期间发现的框架问题已按 D1 记录（清单/派生卡），无静默绕过——证据：`docs/DEVELOPMENT.md` 插件层第 7 条记录实测开发循环；框架问题派生卡 `framework-crlf-hash`（P1）已按流程修复、盲判、用户批准关单并归档（frontmatter `spawns` + 本卡「已验证事实」有清单，无静默绕过）

## 已验证事实

- 2026-11-12 M1 已关单（盲判 13/13 PASS；tests 138+55+13+30；归档行在 `tasks/TASKFINISH.md`）
- 2026-11-12 M0.3 环境验证：本地插件安装需**完全权限会话**（或用户自行执行）；`dsh` CLI 0.2.1-rc.5 符合插件 engines
- 2026-11-12 插件包当前状态：`packages/dsh-plugin` 为占位（`lib/` 未建，`cordis.patch.yml` 为 `[]`，`private: true`）
- 2026-11-12 本仓库已安装 skill：`.agents/skills/task-card`（14 文件），安装命令 `npm run skill:install`
- 2026-11-12 框架维护流程已建立（`workflows/framework-maintain/`，安装为 `.agents/skills/framework-maintain` 自动加载）并实战演练：派生卡 `task-card-maint`（parent=本卡）修复 1 个 P2 文案问题，测试 139+55+13+35 全 PASS；该卡已关单（用户批准）
- 2026-11-12 M2.1 完成：工具链拍板 **esbuild**（CLI 包壳方式，受限会话可构建；理由与失败边界见 design-v3 §5.1 新增段）；`node packages/dsh-plugin/scripts/build.mjs` 产出 `lib/index.js`（ESM）+ `lib/client.js`（lazy-CJS 外壳，id=`dsh-task-card`）；`node packages/dsh-plugin/test/run.mjs` 自检 PASS；`tsc --noEmit` PASS
- 2026-11-12 M2.3 完成：client 骨架落地（插槽事实：`sidebar.panellist` list + `main` keyed slot 同 id 双注册，证据=官方 `client-ui-sidebar` 的 slots.d.ts + slot 目录 + `client-ui-schedule` 写法）；`test/run.mjs` 17 项 PASS（工厂外壳/inject slots/只请求 react/jsx-runtime/双注册 options/面板四段骨架渲染/图标 svg/slots 缺失降级）；`lib/client.js` 5.7 KiB；`tsc --noEmit` PASS。**注意：A3「DSH 里可见」尚未人工验收**，需 M2.4 安装后在 DSH 里确认
- 2026-11-12 22:57 用户反馈：插件已安装，**左侧栏「任务」图标可见**（A3 左侧部分由用户确认）；追加需求：右侧栏也要有任务入口，**两边都做**；若两侧版式不同，**以右侧栏界面为主**（更宽、适合列表/地图/详情）
- 2026-11-12 23:02 右侧栏入口实现完成：tab 类型 `task-card`（`sidebarRightTabs.register` + guide 卡）+ 面板正文（`sidebar.right.pane.tab` keyed）+ 会话 header「任务」按钮（`inject` 里 `onOpen` 调 `ctx.sidebarRight.openTab('task-card')`）；两侧共用同一四段骨架组件；`test/run.mjs` 升到 18 项 PASS；`lib/client.js` 7.8 KiB；`tsc --noEmit` PASS
- 2026-11-12 23:18 用户刷新验收反馈：两侧面板一致（3 个空页签 列表/地图/详情）；**会话 header 的「任务」按钮未出现**（用户推测与已装的右侧栏替换类插件有关）；右栏可通过「+」的引导页卡片打开任务 tab（说明 tab 类型/正文注册成功）；**显示名「任务」辨识度太低，要求改名「任务卡」**
- 2026-11-12 23:28 用户第三轮验收反馈：左侧栏底部入口可见（说明 slot 注册正常）；右侧栏插件 = `DSH-better-sidebar`（omdsh-dev/DSH-better-sidebar），会话 header 按钮在该环境不渲染；用户决定**去掉 header 常驻按钮与左栏底部入口**，右栏继续用「+」引导卡打开即可 → 已移除两处注册（client 只保留 3 个席位），`test/run.mjs` 17 项 PASS，`lib/client.js` 6.6 KiB，`tsc --noEmit` PASS
- 2026-11-12 在全量自检中发现框架问题（跨平台 CRLF 导致哈希钉版失配、两套测试红），已按 D1 派生独立卡 `framework-crlf-hash`（P1）修复：哈希实现做 CRLF→LF 归一 + `.gitattributes` 扩到 `examples/**`；回归后 `tests/run.mjs` 139 / `scenario-suite` 55 / `decouple` 13 / `consistency` 35 全 PASS；独立子代理盲判 12 PASS / 0 FAIL / 1 UNDECIDED（UNDECIDED 因判卷包未含 `delegation.md`，属材料缺口非行为失败）；该派生卡已于 2026-11-12 用户批准关单并归档

## 关键决策

- 2026-11-12 | D1 **自举运行**：M2 起本项目用自身 task-card 管理开发；框架问题不混进 M2 步骤，而是派生独立卡（`parent: task-card-m2`）记录并修复；修完 skill 源码后必须 `npm run skill:install` 同步已安装副本（唯一真源仍是 `packages/skill/skills/task-card`）
- 2026-11-12 | D2 构建工具链待定：M2.1 内二选一（tsdown / esbuild）；判据 = 能否产出 DSH 要求的懒加载 CJS 工厂格式 + 零运行时依赖 + 构建可复现；决策写入本卡「关键决策」并同步 design-v3
- 2026-11-12 | D3 **工具链选 esbuild（M2.1 拍板）**：判据全部满足且少一层后处理——`banner`/`footer` 原生产 `window.__ModuleLoader__.load({id, factory})` 外壳（id=包名）；devDependencies 仅 esbuild + typescript + 类型包，运行时零依赖；产物可复现。**实现约束**：构建脚本调 esbuild 官方 CLI 包壳而不是 JS API（JS API 会 spawn 带管道 stdio 的服务进程，受限会话 EPERM；CLI 内部用 `execFileSync(stdio:'inherit')`，实测受限会话可构建）。**tsdown 保留为对等备选**：切换只改 `scripts/build.mjs` 与 devDependencies，`src/` 分层与 `lib/{index,client}.js` 契约不变。失败边界 = 宿主若要求 tsdown 专属产物（按需 `client.<name>.js` 拆包 / source-map trailer 约定），症状是 boot audit 该 entry 加载失败或动态 chunk 404 → 换 tsdown 适配
- 2026-11-12 | D4 **host 传输与配置（M2.2 拍板）**：数据通道走宿主 `webServer` 命名路由（`ctx.webServer.register({kind:'exact',path,handler})`，GET `/task-card/snapshot` + POST `/task-card/refresh`），**否决** Typert/generated remote（要代码生成、M2 用不上）与「只导出函数不挂路由」（client 无法跨进程取数）；配置优先级按契约 §7（项目 `task-card.config.yml` > 插件行 config > 默认），项目根 = 插件 config > `workingDirectory.defaultDirectory` > cwd，数据目录越出项目根**拒绝读取**；快照**不含执行史正文**（只数条目数），所有解析异常进 diagnostics 不抛不补值。失败边界：宿主无 webServer → 插件不激活（`inject:['webServer']`）；卡量/卡体积过大 → 同步读盘阻塞事件循环，M2 未测、M3 前超预期改异步+缓存；webServer API 变更 → 404/加载失败，按 `engines.dsh` 收紧或适配
- 2026-11-12 | D5 **client 接入方式（M2.3 拍板）**：双击活——`sidebar.panellist` 注册 `{id: 包名, order: 100, label: '任务'}` + 内联 SVG 图标，`main` keyed slot 注册 `{key: 包名}` + 中央面板；只做四段骨架空态、**不接快照**（M3 再接），颜色只用 `--dsw-alias-*` token；`ctx.slots` 缺失时静默跳过注册。**否决**：用 `sidebar.right.pane.tab`（右侧栏）——设计 §5.2 定的是侧边栏「任务」页签 + 主面板；**否决**：M2.3 就接数据（会把 M3 的列表页设计提前锁死）。失败边界：插槽名变更 → 页签不出现且无报错（`slots.inject` 一直等声明），靠 `engines.dsh` 收紧或适配；页签可见性只能 M2.4 安装后人眼验收，单测只保证注册调用与组件渲染
- 2026-11-12 | D6 **左右双入口、右侧为主设计面（用户 2026-11-12 追加，取代 D5 中"只做侧边栏中央面板"的范围）**：用户要求左侧栏与右侧栏都要有任务入口，两侧都做；若版式必须不同，以右侧栏界面为主（右侧更宽，承载列表/地图/详情更合适）。实现：左侧 `sidebar.panellist`+`main`，右侧 `sidebarRightTabs.register(kind: 'task-card')` + `sidebar.right.pane.tab` body + 引导页入口卡 + 会话 header「任务」按钮（`ctx.sidebarRight.openTab`）；M2.3 两侧共用同一四段骨架组件，M3 再把右侧做成主设计面。**否决**：只做左侧（不满足用户明确要求）；**否决**：右侧另写一套骨架（M2.3 阶段收益低、易漂移，先用同一组件，M3 再分化）。失败边界：kind 若被别的插件占用 → 注册抛错，换 kind；插槽/服务名变更 → 入口不出现或 `openTab` 抛错，按 `engines.dsh` 收紧或适配
- 2026-11-12 | D7 **显示名「任务卡」+ 打开入口兜底（用户 2026-11-12 验收反馈）**：①用户反馈「任务」辨识度太低 → 所有界面显示名统一改「任务卡」（左栏 label、右栏 tab 标题、guide 卡、面板标题、按钮文字）；内部 id/kind 不变（`dsh-task-card` / `task-card`）。②用户环境里会话 header 的「任务」按钮未出现（推测与已装的右侧栏替换类插件有关，未证伪），但右栏「+」的引导卡可用 → 保留 header 按钮，另补**根作用域** `sidebar.footer.action` 入口（左栏底部 Settings 旁；宽栏显示文字、56px 轨道只显示图标）作为兜底。**否决**：去掉 header 入口（先保留，等确认是否只是布局遮挡）；**否决**：改成常驻浮窗/状态栏胶囊（越权改宿主布局，P1 再做）。失败边界：footer 入口若也不出现 → 说明 slot 注册整体没生效，方向应转向检查插件激活/插槽声明，而不是继续加入口
- 2026-11-12 | D8 **入口定稿（用户 2026-11-12 第三轮验收）**：只保留**左侧栏「任务卡」图标 + 中央面板**与**右侧栏 tab（右栏「+」引导卡打开）**；**移除**会话 header 常驻按钮与左栏底部入口（用户实测可去掉、保持界面干净；且其环境装了第三方右侧栏插件 `DSH-better-sidebar`，header 工具区按钮不渲染）。**否决**：保留 header 按钮（与第三方布局冲突、用户不需要）；**否决**：保留左下角入口（用户明确要求去除）。失败边界：若宿主把右栏「+」引导页移除或改版 → 右栏失去打开入口，症状是右栏只能看到别的 tab；处置=按新插槽文档补一个最小入口，或在 M3 加「右侧栏 tab 已开则复用」的恢复策略

## 步骤清单

- [x] S1 M2.1 项目结构 + 构建工具链决策（`packages/dsh-plugin` 可构建）——2026-11-12 完成，证据见「已验证事实」
- [x] S2 M2.2 host 只读服务（配置→读数据→快照 JSON；get_snapshot/refresh）——2026-11-12 完成，证据见「已验证事实」
- [x] S3 M2.3 client 骨架（侧边栏「任务」页签 + 四段面板空态）——2026-11-12 代码与单测完成；DSH 内可见性待 S4 安装验收
- [x] S4 M2.4 构建安装闭环（构建→本地安装→刷新可见；开发循环文档化）——2026-11-12 用户安装并用多轮「重建→刷新」验证；记录见 `docs/DEVELOPMENT.md`
- [x] S5 自举验收（A1–A5 逐条证据 + 框架问题清单归档）——2026-11-12 完成，见「验证记录」

## 下一步

S5 自举验收（进行中）：A1–A4 已勾；A5 证据齐（开发循环已写 `docs/DEVELOPMENT.md` 插件层第 7 条；框架问题清单=派生卡 `framework-crlf-hash` 已关单归档、派生关系见 frontmatter `spawns` 与本卡「已验证事实」，无静默绕过）；剩余=最终全量回归 + 写「验证记录」+ 用户批准关单。批准后：状态改 done、总账行移入 `tasks/TASKFINISH.md`、更新 `AGENTS.md`「当前状态」与实施计划 M2 段、同步远程。

## Resume 指针

- 做到哪：已关单归档（`tasks/TASKFINISH.md`，2026-11-12 用户批准）；M2 交付 = host 只读快照服务 + 双入口 UI 骨架 + esbuild 构建链 + 本地安装/开发循环
- 入口：无（终态）；需要追溯时读本卡 + `git log -- tasks/task-card-m2/`
- 暂停原因：不适用（终态）

## 执行史

- 2026-11-12 17:35 | 开卡（过开卡门禁：id 唯一/目标一句话/A1–A5 可观测/5 步骤/注册总账）+ 本仓库安装 skill（14 文件）+ 增 `npm run skill:install` | 成功 | 本卡 + tasks/TASKS.md + .agents/ + package.json | —
- 2026-11-12 21:36 | S1 执行：拍板 esbuild 并写 `scripts/build.mjs`（CLI 包壳，规避 JS API 的 EPERM）、`src/{host,client,shared}` 骨架、`tsconfig.json`、`test/run.mjs`；构建出 `lib/index.js`/`lib/client.js`，13 项自检 PASS | 成功 | packages/dsh-plugin/ 新文件 + design-v3 §5.1 + DEVELOPMENT.md + 插件 README | `node scripts/build.mjs`、`node test/run.mjs`
- 2026-11-12 21:41 | 检查点：S1 完成 → current=S2；全量自检发现跨平台 CRLF 哈希失配 → 派生 `framework-crlf-hash`（P1）修复后回归 139/55/13/35 全绿；盲判包已重建并交独立子代理判卷 | 成功 | 本卡（frontmatter/spawns/已验证事实/关键决策/下一步/Resume）+ TASKS.md | 见派生卡与执行史证据
- 2026-11-12 21:53 | 盲判回执并入：独立子代理判卷 PASS 12 / FAIL 0 / UNDECIDED 1（缺口=判卷包未含 delegation.md，材料问题非行为失败）；派生卡修复证据齐备，待用户批准关单后继续 S2 | 成功 | 本卡 + tasks/framework-crlf-hash/task.md | 盲判报告全文已转录进派生卡
- 2026-11-12 22:17 | 派生卡 `framework-crlf-hash` 关单归档（用户批准）；本卡进入 S2（M2.2 host 只读服务）| 成功 | tasks/TASKFINISH.md + TASKS.md + 派生卡 | 用户会话明说「framework-crlf-hash 关单，然后继续 S2」
- 2026-11-12 22:30 | S2 执行：`src/host/{yaml,markdown,ledger,card,snapshot}.ts` + `index.ts` 路由（webServer 两条 exact 路由）；快照 schema 落 `src/shared/protocol.ts`；`test/snapshot.mjs` 18 项 PASS；`test/run.mjs` 升到 14 项；`tsc --noEmit` PASS；design-v3 增 §5.6 | 成功 | packages/dsh-plugin/src/**、test/snapshot.mjs、docs/design/design-v3.md | `node packages/dsh-plugin/test/snapshot.mjs`（18 项）
- 2026-11-12 22:42 | S3 执行：核实 0.2.1-rc.5 侧边栏插槽事实（官方 slots.d.ts + slot 目录 + schedule 插件写法），写 client 双注册与四段空态面板（只用主题 token；版本号构建期注入）；`test/run.mjs` 升到 17 项（模板渲染断言用 react/jsx-runtime 桩）；design-v3 增 §5.7；等 S4 安装后验 A3 | 成功 | packages/dsh-plugin/src/client/index.tsx、scripts/build.mjs、test/run.mjs、design-v3、README | `node packages/dsh-plugin/test/run.mjs`（17 项）
- 2026-11-12 22:44 | S4 准备：打开 `cordis.patch.yml`（真实 bundle 层）+ 用一次性 `DSH_HOME` dump-config 验证层与行；`desktop` profile CLI 被 Electron 独占 → 安装/可见性验收待用户（GUI 插件页或一次性 profile）。A3 仍未勾 | 成功（准备）| packages/dsh-plugin/cordis.patch.yml、docs/DEVELOPMENT.md、AGENTS.md 决策 #6 | `dsh --from-default-profile web --dump-config --patch ...`（exit=0）
- 2026-11-12 23:02 | 按用户追加实现右侧栏入口（D6）：tab 类型 + pane body + guide 卡 + header 打开按钮；两侧共用四段骨架组件；`test/run.mjs` 18 项 PASS；design-v3 §5.2/§5.7、README 同步 | 成功 | packages/dsh-plugin/src/client/index.tsx、test/run.mjs、design-v3、README | `node packages/dsh-plugin/test/run.mjs`（18 项）
- 2026-11-12 23:22 | 按用户验收反馈（D7）：显示名统一改「任务卡」；补根作用域 `sidebar.footer.action` 兜底入口（左栏底部 Settings 旁，宽栏文字/窄栏图标）；header 按钮保留；design-v3 §5.7/README 同步 | 成功 | packages/dsh-plugin/src/client/index.tsx、test/run.mjs、design-v3、README | `node packages/dsh-plugin/test/run.mjs`（18 项，client.js 9.1 KiB）
- 2026-11-12 23:28 | 按用户第三轮验收（D8）入口定稿：移除 header 常驻按钮与左栏底部入口，只留左栏图标/中央面板 + 右栏「+」引导卡；确认用户右栏插件为 DSH-better-sidebar；`test/run.mjs` 17 项 PASS；`lib/client.js` 6.6 KiB；DEVELOPMENT 记录开发循环实测 | 成功 | packages/dsh-plugin/src/client/index.tsx、test/run.mjs、design-v3、README、DEVELOPMENT | `node packages/dsh-plugin/test/run.mjs`（17 项）

## 验证记录

- 2026-11-12 23:31 任务所有者会话逐条核对 A1–A5（M2 自举验收）：
  - A1：design-v3.md §5.1 记录 esbuild 决策（证据等级 + 失败边界）；
ode packages/dsh-plugin/scripts/build.mjs 产出 lib/index.js（34.1 KiB, ESM）+ lib/client.js（6.6 KiB, lazy-CJS 外壳, id=包名）
  - A2：
ode packages/dsh-plugin/test/snapshot.mjs **18 项 PASS**——示例 12 卡汇总 + 3 张卡逐字段（login-page 焦点/验收 1/3/步骤 doing、api-limit blocker + 步骤 block、old-idea cancelled+archived）+ flow 标签 + 自举 tasks/ + 配置优先级 + 路径越界拒绝 + 路由 GET/POST/405/404 + webServer 缺失降级 + 只读指纹
  - A3：用户 2026-11-12 三轮验收确认——左栏「任务卡」图标 + 四段空面板可见；右栏可通过「+」引导卡打开任务卡面板（两面板一致，3 个空页签，无报错）
  - A4：用户多轮「重建→刷新」实测可见变化（右栏入口出现、显示名改名、入口增删），记录见 docs/DEVELOPMENT.md 插件层第 7 条
  - A5：开发循环已入文档；框架问题派生卡 ramework-crlf-hash（P1）已修复→回归→盲判→用户批准关单归档；frontmatter spawns 与「已验证事实」有清单，无静默绕过
  - 最终回归（2026-11-12 23:31）：
ode test/run.mjs **17 PASS**、
ode test/snapshot.mjs **18 PASS**、	sc --noEmit exit 0、全仓 
pm test **139/55/13/35 PASS**、instantiate-skeleton test T1–T3 PASS
- 待用户批准关单（焦点卡 done 需用户点头）；批准后归档并更新 AGENTS/实施计划状态。
- 2026-11-12 23:37 | 关单（用户批准）：A1–A5 逐条核对 + 「验证记录」齐备；步骤 S1–S5 全勾、current=end；状态 done；总账行移入 tasks/TASKFINISH.md；AGENTS 当前状态与实施计划 M2 段同步 | 成功 | 本卡 + TASKS.md + TASKFINISH.md + AGENTS.md + implementation-plan-v3.md | 用户会话明说「批准」
