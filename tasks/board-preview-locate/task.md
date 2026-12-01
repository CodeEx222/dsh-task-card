---
id: board-preview-locate
title: "看板三项体验改进：流程浮层定位到当前步骤、任务文件用 DSH 内预览打开、详情默认结构化"
status: done
category: feature
parent:
blocked-by: []
spawns: [evidence-label-false-alarm]
tags: [board, ui]
docs: [docs/design/design-v3.md]
priority: medium
scale: M
created: 2026-12-01
updated: 2026-12-01
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: dsh-doc, required: true, next: S2.1}
  S2.1: {from: dsh-doc, next: S2.2}
  S2.2: {from: dsh-doc, next: S2.3}
  S2.3: {from: dsh-doc, next: S2.4}
  S2.4: {from: dsh-doc, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: S6}
  S6: {from: task, required: true, next: S6.1}
  S6.1: {from: dsh-doc, next: end}
---

# 看板三项体验改进：流程浮层定位到当前步骤、任务文件用 DSH 内预览打开、详情默认结构化

## 目标与验收

一句话目标：按用户 2026-12-01 试用几天的反馈改好看板插件三处——流程浮层打开时滚到当前步骤；任务文件和必读文档改用 DSH 自带预览打开（预览不了的退回系统默认程序）；详情默认显示「结构化」。

- [x] A1 流程浮层定位：对当前步骤不在首屏的卡（如 `ui-flow-demo`，10 步）悬停右上角进度环，浮层打开时「当前」步骤行落在浮层可视区中部；鼠标移到另一张卡的进度环后重新定位；没有当前步骤的卡停在顶部（页面实测）
- [x] A2 任务文件用 DSH 预览：「打开任务文件」弹层点 `task.md`，右栏切到 DSH 自带预览并显示渲染后的 Markdown，不再调起外部编辑器；同一文件再点一次只是回到已有的预览标签，不重复开（页面实测）
- [x] A3 系统程序打开保留：弹层里每个文件行都有「用系统默认程序打开」按钮，点击后用系统默认程序打开该文件并提示（页面实测）
- [x] A4 预览不了的退回系统程序：任务目录不在当前会话的工作区里、或宿主的预览服务拿不到时，不调 DSH 预览，直接用系统默认程序打开并提示原因（判断逻辑有单测，覆盖盘符大小写、分隔符、UNC、相近前缀；原写的「页面实测其中一种」在本机构造不出来，见 D12）
- [x] A5 必读文档：详情页「必读文档」链接点击后在 DSH 预览里打开（页面实测）
- [x] A6 详情默认「结构化」：点卡片进详情默认显示「结构化」，页签顺序是「结构化 | 原文预览」；停在结构化页签时不读取 `task.md` 原文，切到「原文预览」才读取（页面实测，加自检断言）
- [x] A7 自检与回归：`tsc --noEmit` 0 错误、构建成功、插件自检全过并为 A1、A4、A6 的新逻辑补上断言；根目录各套测试结果与改前一致
- [x] A8 文档同步：插件 README、`docs/design/design-v3.md` §5.8（动作表、详情、失败边界）、`CHANGELOG.md` 不再把「默认原文预览」「系统默认程序打开」写成当前做法；`framework-doc-refs` 卡的 A5 与实现一致
- [x] A9 记录与收尾：执行史齐全；用户页面实测点头后关单
- [x] A10 切到预览再切回「任务卡」后，看板停在原来的位置（详情页与滚动位置），不回到列表首页（用户复测）

## 已验证事实

- 2026-12-01 DSH 当前安装版本是 0.2.2-rc.5（证据：安装包内 `@deepseek-ai/dsh` 的 `package.json` 的 `version`）。
- 2026-12-01 `ctx.sidebarRight.openResource(地址, 选项?)` 是右栏的公开导航接口：按地址挑查看器、落到当前停靠面板的新标签、同一内容默认回到已开的标签、右栏没展开时同步展开（证据：`@deepseek-ai/dsh-client-ui-sidebar-right` 包 `src/client/service.ts` 第 216–243、380–383、487–531 行，及该包 README 的 `ctx.sidebarRight` 一节）。
- 2026-12-01 DSH 自带预览的查看器类型 `text` 接所有「会话范围」的文件地址，支持 Markdown、代码、图片、PDF、Office，文件变了自动刷新；预览头部有「用本机应用打开」控件和文件树开关（证据：`@deepseek-ai/dsh-client-ui-sidebar-documentpreview` 包 `src/client/definition.ts` 与 README；`@deepseek-ai/dsh-client-ui-open-in-app` 包 README）。
- 2026-12-01 文件地址的写法是 `dsh-resource://file/session/<会话id>/<路径>`，路径可绝对可相对，反斜杠统一成 `/`，逐段编码并保留 `:`（证据：`@deepseek-ai/dsh-util-workspace-path` 包 `src/file-address.ts` 第 41–68 行）。
- 2026-12-01 DSH 只能读当前会话工作区里面的文件，给目录地址打不开（证据：`@deepseek-ai/dsh-client-ui-sidebar-files` 与 `…-sidebar-documentpreview` 两个包 README 的「Known Limitations」）。
- 2026-12-01 宿主规则不允许插件把 DSH 的客户端包当模块加载，要求自己写（证据：`dsh-doc` 的 `references/practices.md`「UI」一节）。
- 2026-12-01 2026-11-13 放弃 `openResource` 的记录是「task.md 打开了，但文件树没出现」（证据：`tasks/task-card-m3/task.md` 第 167–172 行与决策 D16）。按当前版本的说明，预览旁的文件树每个面板一开始是收起的；这是拿新版本文档解释旧现象，没有在旧版本上验证。
- 2026-12-01 `steps.current` 取自 front-matter 原值，可以是节点 id、`end`，也可能没写（证据：`packages/dsh-plugin/src/host/card.ts` 第 218、336–340 行）。
- 2026-12-01 详情默认页签和文件打开方式写死在 `packages/dsh-plugin/src/client/index.tsx`（第 1767、1903、2003、2023 行）；测试里没有针对这些文案的断言（证据：在 `packages/dsh-plugin/test` 里搜「原文预览」「系统默认程序」等词，无匹配）。
- 2026-12-01 两处只查了文档、还没实测：新开的预览标签会不会自动变成当前标签；切到预览再切回「任务卡」后看板状态是否保留（`ui-sidebar-right` 的 README「The Tab domain」：没声明 `keepMounted` 的类型不保留）。
- 2026-12-01 改前基线：九套测试全过（机制 164、场景 55、解耦 13、一致性 40、入口证据 14、步骤归属 164、集成映射 21、看板自检 29、快照 49），`tsc --noEmit` 退出码 0（证据：改代码前在本会话实跑的输出；汇总脚本是 `.scratch/` 里不入库的一次性工具）。
- 2026-12-01 产物的两处写法（写断言会踩）：esbuild 把 React 的调用输出成 `(0, import_react3.useState)("structured")`，不是源码里的 `useState("structured")`；中文一律转成 `\uXXXX`，断言中文文案前要先把转义还原（`test/run.mjs` 开头的 `decodedSource`）（证据：读 `lib/client.js` 的实际内容，以及第一次自检在这一条上变红）。
- 2026-12-01 反向验证抓到一个断言缺口，已补上：把「文件在不在当前会话工作区里」的判断整个绕开时，自检没有变红——纯函数单测只能保证函数算得对，保证不了调用点真的用了它。补了两条钉住调用点的断言（先判断、再把拼好的地址交给 `openResource`）之后，8 种故意改坏全部被抓住（证据：`.scratch/board-revert-check.mjs` 两次运行的输出，脚本不入库）。
- 2026-12-01 检查脚本误报的最小复现（一手）：给一个已勾且 `from` 不是 `task` 的步骤写证据行，形如 `- [S2] 命令：node x.mjs | exit=0（含「打开文件：某个断言名」一组）| 验证人：lead`，跑 `check` 会报「阶段步骤 S2 的证据产物不存在：某个断言名」；期望是不报——这一行没有声称任何产物。原因是取产物路径的正则 `(?:产物|文件)\s*[:：]\s*(…)` 在整行任意位置匹配，不限定在用 ` | ` 分隔的段首（证据：`packages/skill/bin/instantiate-skeleton.mjs` 的 `checkStageEvidence`，约第 698–711 行；本卡第一次 `check` 报的 5 条 WARN，改写证据行后消失）。

## 关键决策

- 2026-12-01 | D1 预览开在右栏里（切到预览标签），不用浮动面板（用户按推荐确认）：和聊天里点文件链接的宿主行为一致，宽度够读；浮动面板会挡住聊天内容，旧版 DSH 不认这个选项，会退回右栏。
- 2026-12-01 | D2 页签改成「结构化 | 原文预览」并默认结构化（用户按推荐确认）：默认项放最左；原文改成切到那个页签才读取，默认用不上就不白读一次。
- 2026-12-01 | D3 自己写文件地址的拼接，不引用宿主的地址工具包：宿主明文禁止插件加载 DSH 客户端包；写法只有十来行，用单测钉住。判断错了的症状：宿主改了地址写法后，预览标签打不开或报地址无效。
- 2026-12-01 | D4 任务目录不在当前会话工作区里时，点击当时就改用系统默认程序打开并提示：DSH 预览对工作区外的文件必然失败，而 `openResource` 不返回读取结果，不提前判断的话用户要先切到预览标签才看到报错。判断错了的症状：本该预览的文件被外部程序打开，或者反过来；单测覆盖盘符大小写、分隔符、名字前缀相近的目录。
- 2026-12-01 | D5 保留插件自己的「任务文件」弹层和文件树接口：它只列任务目录，一步到位；宿主的文件树根是整个工作区，而且默认收起。
- 2026-12-01 | D6 `framework-doc-refs` 卡的 A5（「点击用系统默认程序打开」）随本卡改写，并在那张卡追加一行执行史：那张卡还没关、A5 没勾，行为已经变了，验收原文照留会和实现不符；只动这一处。
- 2026-12-01 | D7 这次不做：详情的「原文预览」页签保留不动；详情页「结构化」里的步骤列表不做滚动定位（用户只说了悬停浮层）；预览标签的个数沿用宿主默认（同一文件只开一个）；看板标签要不要加 `keepMounted` 等实测后再定。
- 2026-12-01 | D8 步骤归属评估（结论表 `skill-eval.md`；评估人子代理 eval-board-preview；用户 2026-12-01 确认）：8 个 skill 里 `dsh-doc` 管 S2 一支（S2、S2.1、S2.2、S2.3、S2.4），它的步骤是查事实的顺序、提不出可勾选的实施步骤，所以只写 `from`，步骤内容不变；其余 7 个不适用。没有展开，没有重排。评估人拿不准的 S6 裁定归任务自己：主体是用户实测与收尾；实测后若确实要查宿主标签页的行为，按加步骤流程补一步并标 `dsh-doc`。判错的暴露点：做到 S6 发现要查宿主文档而卡上没有对应步骤。
- 2026-12-01 | D9 文档同步时撞上检查脚本的一处误报，按框架维护流程走到「决定动作」就停下交用户定：证据行里任何位置的"文件："或"产物："后面的词，都会被当成产物路径去核对存在性；我把断言名称（里面有"打开文件："）写进括号，就被报了 5 条"证据产物不存在"。定位：脚本在整行任意位置匹配，而 `gate-rules.md` §2b 只规定了"产物路径后面加说明"的写法，没说别处出现这两个词也会被当成路径——规则窄、实现宽。分级 P1：是误报，而且严格模式下会让提交前门禁 `check:changed` 变红。本卡这边按规则改写证据行（信息没丢，断言名称在测试文件里）；修脚本要动契约说明和测试，不在本卡顺手改，开不开问题卡等用户定。不修的暴露点：以后谁在证据行里写到"文件："都会被误报。
- 2026-12-01 | D10 实测确认切到预览再切回「任务卡」后看板回到列表首页（面板被卸载，状态没保留）：给看板的标签类型加 `keepMounted: true`（宿主说明：保留访问过的面板，切标签、切会话、收起、停靠都不卸载）。代价是面板在后台保持挂载（每 2.5 秒的项目根轮询继续跑、内存驻留），影响小。这一截要按宿主文档的事实做，照 D8 的裁定走加步骤流程补一步、标 `dsh-doc`（评估派给没参与出草稿的子代理，用户确认后落盘），不并进 S6 悄悄做。判错的暴露点：加完复测仍回到列表首页，那就要再查宿主对面板保留的实际条件。
- 2026-12-01 | D11 检查脚本的误报（D9）按用户决定开问题卡修，不在本卡顺手改脚本：按框架维护流程它是 P1（误报，严格模式下让提交前门禁变红），问题卡从本卡派生、不抢焦点；修法（收紧取产物路径的匹配、规则文档补一句写法）在问题卡里呈报后定。
- 2026-12-01 | D12 改写 A4 的验收原文：原写「页面实测其中一种」，但本机构造不出这种场景——要让任务目录落在当前会话工作区之外，看板会先因为读不到数据而显示空态，根本没有文件可点；所以 A4 以单测为准（工作区内判断的断言，加反向验证里「工作区内判断恒为真」「地址拼接被绕过」两种破坏都被抓到）。被否决：让用户换个会话目录去凑（凑不出来）；删掉 A4（退回系统程序这条线是 D4 的核心，不能没有验收）。
- 2026-12-01 | D13 再次评估（结论表 `skill-eval.md`，覆盖上一轮；评估人子代理 eval-keep-mounted；用户 2026-12-01 确认）：新增的 S6.1 归 `dsh-doc`——它依据的是一条宿主事实（标签类型声明 `keepMounted: true` 时，访问过的面板保留），`dsh-doc` 的步骤是查事实的顺序、提不出可勾选的实施步骤，所以只写 `from`；S6 仍归任务自己（上一轮的裁定这次已兑现：要查宿主行为的那一截另补成了 S6.1）；其余步骤没改动过，沿用上一轮。评估人备注的裁定：①现有卡与草稿之间只有 S6 的 `next`、`current`、新增的 S6.1 和 A10 这几处不同（已核对）；②落盘时不改 S6 的文案（改了它就算改动过的步骤，要重判）；③S6.1 是看板插件的行为补全，不是框架问题，`framework-maintain` 不适用；④S6.1 做完后的回归与文档同步在 S6 内做，归任务自己（S4、S5 已完成，不回头改）。判错的暴露点：见 D10。

## 步骤清单

- [x] S1 流程浮层打开时把当前步骤滚到中部（`flow.tsx`）
- [x] S2 任务文件改用 DSH 内预览打开
  - [x] S2.1 纯函数：文件地址拼接、是否在当前会话工作区内，配单测
  - [x] S2.2 「打开任务文件」弹层：点文件走 DSH 预览，每个文件行留「用系统默认程序打开」按钮
  - [x] S2.3 详情页「必读文档」链接改走 DSH 预览
  - [x] S2.4 预览不了的退回系统程序并提示原因
- [x] S3 详情默认「结构化」：页签顺序与默认值；原文切到才读取；界面提示文字同步
- [x] S4 自检与回归：类型检查、构建、插件自检补断言、根目录各套测试
- [x] S5 文档同步：插件 README、设计文档 §5.8、CHANGELOG、AGENTS「当前状态」、`framework-doc-refs` 卡
- [x] S6 用户实测与收尾：用户刷新页面实测 A1–A6；按实测结果处理「切回看板后状态丢失」；用户点头后关单
  - [x] S6.1 给看板标签类型加 `keepMounted: true`，让切到预览再切回后看板状态不丢；重建并请用户复测

## 下一步

已关单（2026-12-01，用户 16:38 点头）。本卡没有后续动作。

- 派生出的问题卡 `evidence-label-false-alarm`（修检查脚本误报）仍按它自己的卡推进，不受本卡关单影响；它的 parent 指向本卡。
- 顺带看到、没动（已告知用户）：`packages/dsh-plugin/src/README.md` 里两处旧描述与实际不符——性质分类写成 10 类（实际 12 类）、路由写成四条（实际五条）；`workflows/framework-maintain/SKILL.md` 的 S5 写「只改 bin/ 脚本不需要同步（安装器不复制 bin）」，与安装器实际会复制 bin 不符（记在问题卡的 D6）。

## Resume 指针

- 做到哪：已关单（2026-12-01 16:40，用户 16:38 点头）；S1–S6、S6.1 与 A1–A10 全部完成
- 预读：`docs/design/design-v3.md` 已读 §5.8（动作表、详情、失败边界 1–20）和它开头的用户意见对照表，其余章节没读
- 步骤归属评估：2026-12-01 15:41 首轮、16:27 加步骤时再次评估，均已确认，结论表 `skill-eval.md`，最终指纹 `b3f42819d17d`
- 等用户：无
- 入口：本卡已关单，不需要恢复。要了解结论读「关键决策」与「验证记录」
- 暂停原因：无（已关单）

## 执行史

- 2026-12-01 15:41 | skill 评估 | 已确认 | skill-eval.md | steps=665ebb6440b8
- 2026-12-01 15:45 | 开卡（过开卡门禁与落盘前校验）| 成功 | tasks/board-preview-locate/task.md、tasks/TASKS.md | 落盘前校验 preflight 通过；评估人 eval-board-preview（attempt 1），没参与出草稿；不抢焦点
- 2026-12-01 15:52 | S1：流程浮层打开时把「当前」步骤滚到中部——`flow.tsx` 给滚动容器加定位、当前行加 `data-flow-current` 标记，`model.ts` 加纯函数 `centeredScrollTop`；自检补一组断言 | 成功 | packages/dsh-plugin/src/client/flow.tsx、packages/dsh-plugin/src/client/model.ts、packages/dsh-plugin/test/run.mjs | 看板自检 exit=0（32 项）
- 2026-12-01 15:52 | S2.1–S2.4（按 dsh-doc 规范）：`index.tsx` 加 `sessionFileAddress`、`isInsideDirectory` 两个纯函数；「打开任务文件」弹层点文件走 DSH 右侧预览、行尾图标按钮用系统默认程序；「必读文档」链接同一条路；拿不到右侧栏服务、没有当前会话、读不到工作目录、文件在工作区外、宿主拒绝地址时退回系统默认程序，并把原因和「已改用」一起提示；`sidebarRight` 重新写进 inject | 成功 | packages/dsh-plugin/src/client/index.tsx、packages/dsh-plugin/test/run.mjs | 自检一组断言；反向验证见 S4
- 2026-12-01 15:52 | S3：详情默认「结构化」并排最左；原文只在「原文预览」页签可见时读取；卡片提示文字与文件头注释同步 | 成功 | packages/dsh-plugin/src/client/index.tsx | 自检一组断言
- 2026-12-01 15:53 | S4：类型检查、构建、自检、反向验证、全量回归 | 成功 | packages/dsh-plugin/lib/、packages/dsh-plugin/test/run.mjs | 见「验证记录」；九套测试与改前基线一致，只有看板自检 29 → 32
- 2026-12-01 16:00 | S5：文档同步——插件 README、源码目录说明、根目录中英 README、开发说明、测试说明的计数、设计文档 §5.8（意见对照表、动作表、详情节、映射表、失败边界 4 和 17 并新增 18–20）、CHANGELOG、AGENTS；`framework-doc-refs` 卡的 A5、下一步、决策 D8 与执行史 | 成功 | 同左 | 全仓搜索确认没有文档仍把旧做法写成当前口径（历史卡与历史计划除外）
- 2026-12-01 16:06 | S6（进行中）：用户刷新页面实测，答复「5 处都 ok」（A1、A2、A3、A5、A6）；同时确认打开预览后点右栏的「任务卡」切回来，看板回到了列表首页，要求加配置保住状态；另定两件事：检查脚本误报开问题卡修、改动提交 | 进行中 | 本卡 | 用户 2026-12-01 16:06 的答复
- 2026-12-01 16:10 | 提交：三项体验改进的代码、文档、本卡与总账 | 成功 | commit 1eee683（本地，未推送）| 提交前钩子在沙箱外正常运行（受限会话里 `check-changed` 因 `spawnSync git EPERM` 起不来，已实跑确认）；两张卡 `check --strict` 通过
- 2026-12-01 16:12 | 评估派发 → eval-keep-mounted（attempt 1）| — | — | — 加步骤（给 S6 加子步骤 S6.1）的草稿与请求在卡目录 `.handoff/`；等回执
- 2026-12-01 16:28 | 评估回执：eval-keep-mounted 交回结论表，任务所有者核对引文后整理存 `skill-eval.md`（覆盖上一轮）；结论是新增的 S6.1 归 dsh-doc（只写 `from`），S6 仍归任务自己，其余沿用上一轮 | 完成 | tasks/board-preview-locate/skill-eval.md | 草稿指纹 b3f42819d17d
- 2026-12-01 16:28 | 改步骤（评估确认后落盘）：给 S6 加子步骤 S6.1（给看板标签类型加 `keepMounted: true`，重建并请用户复测）；S6 的 `next` 改指 S6.1，`current` 由 S6 下钻到 S6.1；新增验收 A10 | 成功 | tasks/board-preview-locate/task.md | 评估人 eval-keep-mounted；用户 2026-12-01 确认；落盘前校验 preflight --base 通过
- 2026-12-01 16:28 | skill 评估 | 已确认 | skill-eval.md | steps=b3f42819d17d
- 2026-12-01 16:28 | 派生问题卡 evidence-label-false-alarm（修检查脚本误报；用户 2026-12-01 决定开卡并批准修法；parent 指向本卡，spawns 两边都写；两件事并行，不登记 blocked-by、不抢焦点）| 成功 | tasks/evidence-label-false-alarm/task.md、tasks/TASKS.md、本卡 | —
- 2026-12-01 16:35 | S6.1（代码部分，按 dsh-doc 规范）：给看板的标签类型声明加 `keepMounted: true`，自检补一条断言；类型检查 0 错误、构建成功、看板自检 33 项、快照 49 项。产物已更新，等用户刷新页面复测 A10 后再勾选 | 成功 | packages/dsh-plugin/src/client/index.tsx、packages/dsh-plugin/test/run.mjs | 见「验证记录」
- 2026-12-01 16:38 | S6.1：用户刷新页面复测，答复「保住看板状态 ok」——切到预览再切回「任务卡」，看板停在现场（A10）| 成功 | 本卡 | 用户 2026-12-01 的答复
- 2026-12-01 16:40 | S6：加 keepMounted 之后的回归与文档同步——九套测试全过、类型检查 0 错误；插件 README、根目录中英 README、开发与测试说明里的计数、设计文档失败边界 21、CHANGELOG、AGENTS 同步 | 成功 | 见「验证记录」 | 看板自检 32 → 33
- 2026-12-01 16:40 | 关单：用户点头（16:38 答复「保住看板状态 ok 可以关单了」）；A7–A10、S6.1、S6 勾选，status 改 done，current 推到 end；总账行移入 TASKFINISH.md，卡目录留在原地。解阻塞检查：总账里没有 blocked-by 指向本卡的行 | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复
- 2026-12-01 16:48 | 登记（本卡已关单，只追加不改状态）：从本卡派生的问题卡 evidence-label-false-alarm 已修完并回归——`check` 只在证据行一个字段的开头认「产物：」「文件：」（gate-rules.md §2b 第 7 条）；九套测试、哈希向量、全量核对、盲判 33/33 都过；那张卡等用户点头关单 | 成功 | tasks/evidence-label-false-alarm/task.md | 框架维护流程 S7「里程碑卡登记」

## 验证记录

- [S1] 命令：node packages/dsh-plugin/test/run.mjs | exit=0（32 项，含「流程浮层：打开时把当前步骤滚到浮层中部」一组）| 验证人：lead
- [S2, S2.1, S2.2, S2.3, S2.4] 命令：node packages/dsh-plugin/test/run.mjs | exit=0（32 项，其中「打开文件」一组钉住地址写法、工作区内判断与两个调用点）| 验证人：lead
- [S3] 命令：node packages/dsh-plugin/test/run.mjs | exit=0（含「详情页：默认「结构化」且排最左，原文切过去才读」一组）| 验证人：lead
- [S2, S3] 命令：node .scratch/board-revert-check.mjs（不入库的一次性脚本：故意把产物改坏 8 种，各跑一次自检）| exit=0（8 种都被断言抓到；改坏后产物已还原，哈希一致）| 验证人：lead
- [S4] 命令：node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json | exit=0 | 验证人：lead
- [S4] 命令：node packages/dsh-plugin/scripts/build.mjs | exit=0 | 验证人：lead
- [S4] 命令：node .scratch/run-tests-quiet.mjs（不入库的一次性脚本，九套测试）| exit=0（机制 164 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 164 / 集成映射 21 / 看板自检 32 / 快照 49；与改前基线一致，只有看板自检 29 → 32）| 验证人：lead
- [S5] 命令：node .scratch/check-all.mjs（不入库的一次性脚本，全量卡片核对）| exit=0（41 张卡：通过 38 / 失败 0 / 旧格式跳过 3；原有 8 条告警一条不变，本卡 0 告警）| 验证人：lead
- [S5] 命令：node tests/consistency.mjs | exit=0（40 项）| 验证人：lead
- [A1, A2, A3, A5, A6] 用户：已点头（2026-12-01 16:06，刷新页面实测后答复「5 处都 ok」）| 验证人：lead
- [A4] 命令：node packages/dsh-plugin/test/run.mjs | exit=0（工作区内判断那一组断言）| 验证人：lead
- [S6.1] 命令：node packages/dsh-plugin/test/run.mjs | exit=0（33 项，含「看板标签类型声明 keepMounted」一条）| 验证人：lead
- [S6.1, A10] 用户：已点头（2026-12-01 16:38，刷新页面复测后答复「保住看板状态 ok」）| 验证人：lead
- [S6] 命令：node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json | exit=0 | 验证人：lead
- [A7] 命令：node .scratch/run-tests-quiet.mjs（不入库的一次性脚本，九套测试）| exit=0（机制 164 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 168 / 集成映射 21 / 看板自检 33 / 快照 49；相对改前基线，看板自检 29 → 33 是本卡新增的 4 组断言，步骤归属 164 → 168 来自并行的问题卡）| 验证人：lead
- [A8] 证据：文档同步的清单见执行史 S5、S6 两行；全仓搜索确认没有文档仍把「默认原文预览」或「点文件用系统默认程序打开」写成当前口径（历史卡与历史计划除外）| 验证人：lead
- [A9] 用户：已点头（2026-12-01 16:38，同意关单）| 验证人：lead
