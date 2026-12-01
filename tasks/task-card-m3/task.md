---
id: task-card-m3
title: 任务卡界面（M3：先出界面方案，再右栏列表页/详情页/注入与一致性告警）
status: done
category: feature
parent:
blocked-by: []
spawns: []
tags: [插件, 界面]
priority: high
created: 2026-11-12
updated: 2026-11-13
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 任务卡界面（M3：先出界面方案，再右栏列表页/详情页/注入与一致性告警）

## 目标与验收

一句话目标：右侧栏里能按设计看到任务卡列表、点开详情、点「继续任务 X」注入 prompt，
并在数据不一致时显示只读告警——**界面方案先经用户确认，再写实现**。

- [x] A1 界面方案设计（**单任务为主，v2**）完成并写入 `design-v3.md` §5.8（面板结构 / 单卡内容 / 切换器 /
  折叠策略 / 数据映射 / 视觉参数 / 失败边界），**经用户逐项确认**；确认前不进入实现——**实际确认的是 v3 集合页方案**（2026-11-13 用户「可以，先出一版瞧一下」；v2 已被否决，见「已推翻记录」）；A1 证据 = design §5.8 v3 + 用户会话确认
- [x] A2 集合页接真实快照：`examples/demo-tasks/`（8 张活跃 + 4 张归档）渲染正确——**自适应卡片墙**
  （宽度决定 1–3 列、最小卡宽 260px）、**焦点★第一张**、其余按派生状态排序、归档卡置末降级；
  **顶部统计胶囊**（派生状态计数 + category 计数，点击弹明细）；**三种样式**（简洁/图标/彩色）；
  **默认详细卡**（目标、下一步分行，卡面不重复验收进度）；**进度环 + 点击弹流程地图**（分支/循环/重试）；
  空态/加载/错误态；单测 + 用户截图确认。证据 = 用户 2026-11-13 16:42「都可以了」确认集合页/样式/
  视图/筛选；归档卡改独立视图后不再降级；当前项目仅 4 张，10 张分页逻辑由单测覆盖
- [x] A3 详情页：抽 3 张卡（1 张 legacy 无步骤卡、1 张 blocker 卡、1 张归档卡）核对内容；
  **默认原文预览**（task.md Markdown 渲染，front-matter 与执行史章节默认折叠）+ 结构化页签；
  执行史正文不主动渲染。证据 = 用户 2026-11-13 16:55「可以 都没问题」；当前仓库无 legacy/blocker，
  这两类由 examples fixture 单测覆盖；详情数据核对见 16:50 事实
- [x] A4 交互与告警：卡内 [继续]（新会话草稿不发送）/[执行]（新会话自动运行）/[打开任务文件]
  （弹出任务目录文件树，选文件用系统默认程序打开）与顶栏 [新建任务] 可用且用户可见验证；
  手动刷新按钮生效；构造 1 个不一致样本（卡与总账状态不一致）显示只读告警条，且**不改任何文件**
  （`git status` 无插件产生的变化）。证据 = 用户 2026-11-13 18:28「都OK」（新建任务/刷新/一致性告警点验）；
  一致性检查为纯函数 `ledgerMismatches` + 红色只读条，回归 26 项
- [x] A5 自举验收：A1–A4 证据齐备 + 全量自检 + 用户验收 + 框架问题清单（无静默绕过）；
  开发循环文档更新。证据 = 用户 2026-11-13 18:54「OK」批准关单；全量自检 139/55/13/35 PASS；
  框架问题清单与已知边界见「验证记录 / S5」
- [x] A6 2026-11-13 用户第一轮调整落地：①详细卡默认、目标/下一步分行、卡面去验收进度；②进度环 +
  流程地图（decision/loop/retry；goto 明确不在契约内）；③三种样式；④顶栏新建任务；⑤继续/执行/文件夹；
  ⑥详情原文预览；⑦派生状态 + 旗标；⑧`category` 封闭 12 类（含安全/发布）+ 中文领域标签。证据 = 本轮 commit +
  host 25 / client 25 / tsc 0 自检 + 用户 2026-11-13 14:09「整体差不多了」
- [x] A7 2026-11-13 第二轮调整落地：①图标默认、图标/按钮加大；②卡片目标/下一步压到单行、标签移详情；
  ③流程改 hover 浮层 + 多级竖线泳道，并新增 `tasks/ui-flow-demo` 复杂示例；④`category` 追加
  `security`/`release` 共 12 类。证据 = 用户 14:09 确认「图标/按钮合适」「hover 浮层和竖线还不错」
- [x] A8 2026-11-13 第三轮微调：①进度环改小（24/26px）、环右计数加大、去掉百分比；②不同类型不同颜色、
  颜色加深/色块加强；③顶栏加「配色」滑竿（0–100，持久化）调类型色强度。证据 = 用户 15:01「颜色可以、
  滑竿也可以」（环在 A9 再缩小）
- [x] A9 2026-11-13 第四轮：①进度环再缩小、环圈加厚；②顶部状态/性质/标签芯片改成**筛选导航**
  （不再全部弹同一个框）；③已完成/归档任务默认不显示，独立「已完成」视图；④默认只渲染最近 10 张，
  底部「加载更多」，避免任务多时一次性铺满。证据 = 用户 16:06 确认 ①②③；④当前项目仅 4 张、未触发
  “加载更多”，逻辑由 `PAGE_SIZE`/分页单测覆盖，等任务 >10 时再做一次可见验证
- [x] A10 2026-11-13 第五轮：①已完成卡加 [重新开启] → 新会话**草稿**「重开任务 <id>」（不自动提交），
  由用户在新会话里决定做什么；②修复跨项目读错根：客户端把当前 session 的 cwd（其次所属
  Workspace.path）传给 host，host 在显式 config 之后优先用它（绝对路径即使没有 tasks/ 也停在原地
  返回空态，不回退本仓库），面板轮询项目切换后自动刷新。证据 = 用户 2026-11-13 16:42
  「Ok 都可以了 / 新项目正常显示 / 没有告警了」
- [x] A11 2026-11-13 第六轮：①已完成卡不再灰化（已独立分屏，保留全彩）；②`重新开启`只填草稿、
  不自动提交，防止误点；③空项目/无活跃任务的空态改成一张说明卡：友好的“这个项目还没有任务卡数据”
  诊断（不再显示 5 条红色告警）、[查看已完成]/[查看活跃]/[新建任务] 按钮；④卡片列表底部显示“共 N 个”，
  少于 10 个时不再让人误以为分页坏了。证据 = 用户 16:28 确认去灰；16:42 确认空项目提示/无告警
- [x] A12 2026-11-13 第七轮：修复“继续/重新开启/执行”建错会话：
  ①`sessions.create` 必须带**当前会话所属 workspaceId**（只传 cwd 会建出无项目空会话）；
  ②`conversation` 服务改为点击时动态取（apply 时捕获可能尚未注入，导致“未注入”提示）；
  ③拿不到 workspaceId 时不建会话，报可操作错误，绝不建无项目会话。证据 = 用户 2026-11-13 16:42
  「Ok 都可以了」；继续/执行/重新开启均已在该项目内正常打开
- [x] A13 2026-11-13 预览增强：①[打开任务文件] 点击弹出**任务目录文件树**（支持子文件夹展开），
  点文件用系统默认程序打开；host 新增只读 `GET /task-card/files`（限 500 项/8 层，跳过 .git/node_modules/符号链接）；
  ②详情 [复制路径] 菜单复制相对/绝对路径，统一反斜杠 `\`；③修复弹层空白点击穿透到卡片 `onOpen`
  （会打开详情/task.md）：backdrop/容器/行都 `stopPropagation`；④`ui-flow-demo` 增加
  `reports/notes/archive` 测试文件；⑤修 `openWorkspacePath` 边界校验：request 只允许
  `{path, action?: 'reveal'}`，打开默认程序时**不传 action**；⑥详情字号改用 DSH 全局
  `--dsh-content-font-size*` / `--dsh-code-font-size`（Markdown 按同一变量偏移），不再写死 px。
  证据 = 用户 2026-11-13 18:18「可以了」+ commit b873b45 + 自检（host 31 / client 26 / tsc 0）

## 已验证事实

- 2026-11-12 M2 已关单（用户批准，归档在 `tasks/TASKFINISH.md`）：插件可构建/安装，host 只读快照服务可用
  （`GET /task-card/snapshot` / `POST /task-card/refresh`），双入口 UI 骨架已在用户 DSH 中可见
- 2026-11-12 快照 schema 已稳定（design-v3 §5.6）：总账行 / 归档行 / 每卡 front-matter 摘要 +
  验收进度（`items[]`）+ 步骤状态与叶子进度 + 各节计数 + 「下一步」摘要 + `flow.yaml` 标签 + 逐卡与全局
  `diagnostics`；**执行史只数条数不解析正文**（渲染时也只给入口）
- 2026-11-12 示例数据 `examples/demo-tasks/`：总账 8 行（含焦点 `login-page`、blocker `api-limit`）、
  归档 4 行（含 legacy `report-gen`、cancelled `old-idea`）= 12 张卡，正好覆盖列表/详情/告警三类样本
- 2026-11-12 用户环境：插件已装；右栏装有第三方插件 `DSH-better-sidebar`；右栏打开方式 = 「+」引导卡；
  显示名定稿「任务卡」；**版式偏好：右侧栏为主设计面**
- 2026-11-12 尚未核实（M3 内必查）：客户端取快照的传输（同源 `fetch('/task-card/snapshot')` 在 Desktop
  Electron 载体是否可用）、以及把文本注入会话输入框的宿主 API（`ctx.slots`/`conversation` 服务或 focus 注入点）
- 2026-11-12 23:47 S1 进行中：界面方案草案（v1 总览式）已写入 `design-v3.md` §5.8（右侧栏布局示意图、两行制/分组/KPI 具体取值、详情页六节、注入与告警、视觉参数、6 条失败边界、快照字段映射、8 项待确认清单）；示例数字用 `examples/demo-tasks` 实际数据（4 进行中/2 暂停/2 阻塞/4 归档）；**待用户逐项确认后才进 S2 实现**
- 2026-11-13 00:25 用户指出 **v1 方案整体方向错误**：参照 `https://github.com/FeatherHunter/dsh-mattpocock-skills-deck`，
  其任务板核心是**单票详情**（描述 / 验收 / 进度 / 评论在一张卡里读完），列表只是导航入口；用户要求
  **以单个任务为主，不是总览**。v1（KPI 大屏 + 分组列表）作废，改写为 v2（见 design §5.8 + 本卡「已推翻记录」）
- 2026-11-13 00:43 用户对 v2 给出七点修正，方案再改为 **v3：全部任务的集合页**——①打开显示卡片列表、按页面宽度自适应每排几张、焦点任务排最前；②全量列表不需要切换器；③统计信息做成顶部横条胶囊（状态/性质数量），点击弹明细；④卡片加折叠按钮、默认精简、步骤进度放右上角 hover 弹明细；⑤事实/决策不进卡片、只放详情；⑥「继续任务」只留一个且从小排版；⑦本页是**所有任务的集合页**（不做每任务独立页）。v3 已写入 design §5.8 v3，v2 进「已推翻记录」
- 2026-11-13 01:16 用户验收第一版报问题：**步骤只显示 S1–S5 编号、没有描述文字**（卡片 hover 弹层与详情同样）→
  根因：解析「步骤清单」时只取 id、丢弃了 checkbox 文字；已修复：`StepNodeSnapshot` 增加 `text` 字段，
  从 `- [ ] S1 按设计文档搭页面骨架` 中提取「按设计文档搭页面骨架」并渲染（另一条用户待细验，已记录待反馈）
- 2026-11-13 00:56 用户刷新第一版后报：面板显示「⚠ 3 条数据告警」且**没有卡片**。根因 = host 项目根解析错误
  （桌面应用下 workingDirectory/cwd 都不是本仓库 → 数据目录不存在 → 3 条告警 + 0 卡；已本地复现同一特征）。
  修复见执行史 00:59：解析链增加「本地 link 仓库根」回退，快照返回 `projectRoot`，告警可点开看明细；
  待用户再次刷新确认
- 2026-11-13 00:52 用户确认 v3 方向（「可以，先出一版瞧一下」，并说明卡片页要实验几版才定稿）→ S1 完成、A1 勾；
  第一版实现完成：host 快照补 `goal` / `verifiedFactsList` / `decisionsList` / `resume` 四类字段（仍只读），
  client 重写为集合页（统计胶囊 + 自适应卡片墙 min 240px + 简略/详细 + 步骤徽章 hover + 详情同面板）；
  自检：client **21 项** PASS（新增焦点置顶排序/状态计数 4-2-2-4/标签只统计未归档/步骤徽章）、
  host 18 项 PASS、`tsc --noEmit` PASS、`lib/client.js` 32.5 KiB；**待用户刷新看效果**
- 2026-11-13 11:23 用户对第一版给出 **8 点调整意见**（本卡 A6）：①详细档应默认、目标/下一步分行、卡面去掉验收进度；
  ②右上进度文字太多且无法表达 loop/if-else/goto；③要简洁/图标/彩色三种样式；④右上加新建任务；⑤按钮要有继续/执行/文件夹；
  ⑥详情直接预览 task.md；⑦标识更多任务状态；⑧分类统一语言并定下来。→ v4 方案写入 design §5.8，
  已实现并自检：host 25 / client 25 / tsc 0，`lib/client.js` 120.0 KiB
- 2026-11-13 11:40 宿主 API 已核实（DSH 0.2.2-rc.2 源码）：`sessions.create({workspaceId?|cwd?})` / `sessions.retain` /
  `reference.ready` / `binding.session.prompt([{type:'text',text}],'queue')`、`conversation.input.requestDraftInitialization`、
  `uiWorkspace.openSession`、`remote.session.openWorkspacePath({path,action:'reveal'})`——继续=草稿、执行=自动提交、
  文件夹=资源管理器定位三条动作均有真实入口（不是剪贴板降级）
- 2026-11-13 11:45 分类落库：front-matter 新增可选 `category`（封闭 12 类：feature/fix/refactor/docs/test/research/
  design/ops/maintenance/perf/security/release，英文键 + 中文显示；**不复用 `kind`**，避免与骨架/黄金实例的
  `kind: skeleton|golden` 冲突）；`tags` 降为领域/模块标签并全仓统一中文；示例 12 卡 + 自举 5 卡已回填；
  skill 格式契约升 v2、模板/开卡门禁同步
- 2026-11-13 11:50 **host 改动需重启 DSH 后生效**（新增 `/task-card/card` 路由、`category` 与步骤图字段）；
  面板刷新只更新 client 数据，不会热载 host 路由
- 2026-11-13 12:25 用户第二轮调整（本卡 A7）：①图标默认且图标/按钮再大一点；②卡片内容太多、句子太长；
  ③流程图可以，问 loop/if 是否也能用左边竖线做多级，并要复杂示例；弹窗改成鼠标悬停；④分类“单独开”
  （按 `security`/`release` 单独成类处理，共 12 类）。→ 已实现：图标/按钮放大；目标/下一步单行截断、
  标签移详情；进度改为悬停 `FlowPopover` + 分支/循环/重试多级竖线泳道；新增 `tasks/ui-flow-demo/`
  复杂示例（2 decision + 1 loop + 1 retry，10 步，可删）；分类扩到 12 类
- 2026-11-13 12:35 示例卡已过结构校验：`node packages/skill/bin/instantiate-skeleton.mjs check tasks/ui-flow-demo/task.md`
  → PASS（10 steps / 10 checkboxes）；看板解析无 diagnostics
- 2026-11-13 14:09 用户第三轮反馈（本卡 A8）：hover 浮层/竖线「还不错」、图标/按钮「合适」、整体差不多；
  仅剩：①进度环改小、右边计数大一点、去掉百分比；②不同类型不同颜色、颜色再深/色块再加强；
  ③最好有滑竿可配置。→ 已实现：环 24/26px、计数 13.5px、无百分比；12 类用主题 token 混合成不同色相，
  图标/彩色卡片的底色与左边条改按类型着色；顶栏「配色」滑竿 0–100（默认 75，localStorage 持久化）
- 2026-11-13 15:01 用户第四轮反馈（本卡 A9）：①环再小、环圈更厚；②颜色/滑竿已满意；③顶部芯片点击
  不该全弹同一个框，要能快速导航到该分类；④已完成/关闭任务默认不显示，放到独立「已完成」视图；
  ⑤默认不要全部加载，先只加载最近 10 个，避免任务多时耗性能。→ 已实现：环 20/22px + 4.2px 环宽；
  芯片点击筛选当前视图（状态/性质/标签，再点取消）；活跃/已完成双视图；默认渲染 10 张 + 加载更多
- 2026-11-13 15:30 用户第五轮反馈（本卡 A10）：①已完成任务要有 [重新开启]；②**跨项目 BUG**：在别的项目
  打开任务卡仍显示本仓库内容。根因：host 回退链里“本地 link 安装的仓库根”永远命中本仓库，而 host 不知道
  当前会话属于哪个项目。→ 修法：client 从 `localStorage['dsh.sessions.current']` 取当前 sessionId，
  优先用 `sessions.list` 的 `cwd`，其次经 `workspaces` 服务映射到 Workspace.path；请求快照/原文时带
  `?projectRoot=`；host 在显式 config 后优先用这个绝对路径（即使没有 tasks/ 也停在原地返回空态，
  不回退本仓库）；面板每 2.5s 检查项目根变化并自动重拉
- 2026-11-13 16:06 用户第六轮反馈（本卡 A10/A11）：①进度环够小够厚、已完成视图收干净、分类芯片筛选
  都 OK；②当前只有 4 个任务，没触发加载更多；③已完成卡不用再灰（已分屏）；④`重新开启`只新建会话，
  **不要自动提交**，让用户在新会话决定做什么/手动提交，防误点；⑤跨项目已经显示正确，但无 tasks/ 的
  项目显示 5 条告警 + “没有活跃任务”+ 新建任务。→ 已改：归档卡全彩；重新开启改为草稿；空态改说明卡 +
  [查看已完成]/[查看活跃]/[新建任务]；无数据时诊断收敛为一行中性提示；底部显示“共 N 个”
- 2026-11-13 16:28 用户第七轮反馈（本卡 A12）：已完成去灰 OK；但 [重新开启] 跳新窗口后输入框空、
  项目不对、输入框点不了；[继续] 弹“未注入”；[执行] 能跑但新会话无项目。根因：①`conversation` 是
  `apply` 时捕获的，当时未注入 → undefined；②`sessions.create({cwd})` 只带目录，没带当前 Workspace，
  建出未挂项目的空会话。→ 修法：会话创建改为 `sessions.create({workspaceId})`；conversation 改为点击时
  动态取；拿不到 workspaceId 时拒绝创建并提示，不再建无项目会话
- 2026-11-13 16:42 用户验收 S2：集合页/样式/视图/筛选/重新开启/跨项目/空态均 OK（「Ok 都可以了；
  新项目正常显示这个项目还没有任务卡、没有告警了」）；A2/A10/A11/A12 勾，S2 勾，进入 S3 详情页
- 2026-11-13 16:50 S3 启动核对（当前仓库 6 张卡，0 diagnostics）：`task-card-m3` 2/5 步、current=S3；
  `ui-flow-demo` 10 步（paused）；`task-card-m1` archived。`readCardFile` 三张卡均可读（`markdown` 字段）；
  详情默认原文预览/结构化页签代码已在；补 `cardFileSeq` 防止快速切卡时旧请求覆盖新卡。
- 2026-11-13 16:55 用户验收 S3 详情「可以 都没问题」；同时报预览动作两问题：①[文件夹] 报
  `remote.session without inject`，希望打开 DSH 右侧文件面板并展开文件树；②复制路径要相对/绝对两项。
  → 先试 `sidebarRight.openResource(task.md)`，用户 17:05 反馈 task.md 打开了但右侧面板/文件树没出现；
  改为 **任务文件树弹层**（host `GET /task-card/files`，支持子文件夹），点文件用
  `remote.session.openWorkspacePath({path})`（默认程序；action 只能省略或 `reveal`）打开；`remote.session` 已显式 inject。
  复制路径改为菜单并统一反斜杠。**DSH 当前第三方右栏下没有可靠的“files 页定位”公开能力**，不再承诺。
- 2026-11-13 17:48 用户反馈：文件树弹出正常；当前无子目录测不出，要求在 `ui-flow-demo` 加测试文件；
  打开弹层后点任意空白会打开 task.md（实际是事件冒泡到卡片 `onClick=onOpen`，打开详情原文）；
  复制路径已正确。→ 已加 `reports/notes/archive` 三层测试文件；弹层 backdrop/容器/文件行均
  `stopPropagation`，不再穿透卡片。
- 2026-11-13 17:58 用户反馈：点文件报 `typert gateway:session/openWorkspacePath:wire field "request"
  failed boundary validation`；详情字号不跟 DSH 全局字号。→ 根因：`SessionOpenWorkspacePathRequest`
  的 `action` 只允许 `'reveal'`，默认程序打开必须**省略 action**；已改为 `{path}`（Windows 盘符转 `\`）。
  详情字号改用 `--dsh-content-font-size*` / `--dsh-code-font-size`（Markdown 按同一变量偏移），不再写死 px。
- 2026-11-13 18:18 用户「可以了, 继续下一个任务」：文件树/打开文件/复制路径/详情字号全部通过，A13 勾。
- 2026-11-13 18:25 S4 剩余一致性告警：新增 `ledgerMismatches`（卡↔总账），列表页显示只读红色告警条
  （状态不一致/未登记/总账有行卡未登记/幽灵行；归档卡跳过），只提示不写文件；client 纯函数回归 26 项。

## 关键决策

- 2026-11-12 | D1 **界面方案作为 S1 且必须用户确认（用户当日指示）**：M3 的界面方案先设计、作为本卡第一步；
  方案经用户逐项确认后才进入实现（S2 起）。理由：界面决策返工成本高于代码返工，且布局/信息密度依赖用户偏好。
  失败边界：方案未确认就写实现 → 返工时 UI 结构要重画；症状=用户说"不是这个感觉"。
- 2026-11-12 | D2 **右侧栏为主设计面（用户 2026-11-12 偏好，M3 起执行）**：列表/详情主要做在右侧栏；
  左侧中央面板保留精简同源实现（同一组件、少量宽度适配），不另写一套。否决：只做左侧（用户明确偏好右侧）；
  否决：两侧各写一套（漂移风险高、M4 地图页还要复用）。
- 2026-11-12 | D3 **M3 范围收敛**：只做列表 + 详情 + 注入/刷新 + 一致性告警；**地图页留 M4**、
  状态栏胶囊留 P1；骨架里的「地图」页签保留占位（明确写" M4 实现"），不提前做。
  否决：M3 顺带做地图（会把 M4 的标签驱动视图模式设计提前锁死）。
- 2026-11-13 | D4 **v1 总览式界面方案作废，v2 改为单任务为主（用户纠正 + 参照插件）**：参照
  `dsh-mattpocock-skills-deck` 的任务板——核心是**单票详情**（描述/验收/进度/评论在一块面板读完），
  列表是导航。v2：右栏默认展示**焦点 ★ 任务**的完整卡（验收/步骤/下一步/Resume/折叠事实与决策/执行史入口），
  顶部 `‹ id ›` 切换活跃任务 + `[列表]` 次级视图；不要 KPI 药丸大屏。**否决**：v1 总览式（用户明确
  "整体设计错误，主要是单个任务不是总览"）；**否决**：M3 做每任务独立右栏 tab（需资源类型注册，留 M4 评估）。
  失败边界：若单卡信息过长 → 分区折叠（事实/决策/执行史已折叠）；若用户仍要总览 → 加回次级列表即可，不改主结构。

- 2026-11-13 | D5 **v3 定案方向（用户七点修正）**：右栏 = **全部任务的集合页**——顶部统计胶囊
  （状态计数 + 标签计数，点击弹明细）+ 自适应卡片墙（min 240px、宽则 1–3 列、**焦点★第一张**、
  其余按状态排序、归档卡置末降级）+ 简略/详细两档（详细档才加目标/验收/下一步）+ 步骤进度徽章
  （hover 弹步骤明细）+ 详情同面板切换（事实/决策/Resume/执行史折叠只在详情）。**卡片不放大块信息**；
  「继续任务」只留一个（卡内小按钮，归档卡没有）。**否决**：v1 总览式、v2 单任务主视图；
  **否决**：每任务独立右栏 tab（需资源类型注册，M4 评估）。失败边界：卡片数百张 → M3 不做虚拟滚动、
  M6 处理；popover 在触屏不可用 → M3 只保桌面 + Tab 聚焦等价触发。

- 2026-11-13 | D6 **第一版实现的降级与取舍（先把版式跑通，再迭代）**：①宿主注入输入框 API 未核实 →
  第一版「继续任务」先用**剪贴板复制** `继续任务 <id>` + 提示，不自动发送（S4 再核实宿主 API）；
  ②执行史正文不加载（契约 §3.6）→ 详情只显示条数 + 说明，正文查看留后续版本；
  ③统计胶囊明细**只展示不筛选**（筛选留 M4 评估）；④步骤徽章 hover popover 用 React state（桌面优先，触屏 M4）；
  ⑤左栏中央面板复用同一组件（窄了自动 1 列），不另写一套。**否决**：第一版就做宿主注入/筛选/虚拟滚动
  （版式未定稿，功能做深会随版式返工）。

- 2026-11-13 | D7 **v4 按用户 8 点调整，集合页骨架不变**：①卡片默认详细档（目标/下一步各一行，卡面不重复
  验收进度）；②右上改成**进度环 + 流程弹层**，流程弹层用结构化边表达 decision/loop/retry；③三种样式
  plain/icon/vivid，颜色全走主题 token；④顶栏新建任务；⑤继续/执行/文件夹/详情四个动作；⑥详情默认原文预览；
  ⑦存储五态不变，新增**派生显示状态 + 旗标**；⑧新增 `category` 封闭 12 类（含安全/发布）、`tags` 降为领域标签。
  **否决**：把循环/分支压成一行文字（10+ 步更乱）；**否决**：在 UI 里假装支持 goto（契约 §3.7 明确不支持，
  要支持先改契约）；**否决**：扩存储状态枚举（会牵动状态机/权限/统计口径）。失败边界：宿主没重启时新字段/
  新路由不可用 → 面板显示「未分类/原文 404」，先重启再验收；会话动作失败 → toast 显示宿主原因，不静默降级。
- 2026-11-13 | D9 **第二轮版式取舍（用户 4 点）**：①图标/按钮放大但保留信息层级；②卡片长内容
  **单行截断 + title/详情兜底**，领域标签移出卡面，避免"句子都很长"；③流程从点击遮罩弹窗改为
  **hover 浮层**（跟随按钮矩形、移入不消失、220ms 缓收），分支/循环/重试各加一层左侧竖线泳道，
  节点按 branch/body 缩进 1–2 级；④分类按用户"单独开"追加 `security`/`release`。**否决**：为了短而砍掉
  目标/下一步（用户要保留这两行）；**否决**：用 hover 替代键盘可达（保留 focus/click 兜底）。
  失败边界：hover 浮层在触屏不可用 → 点击/聚焦兜底；竖线嵌套过深 → 最多 2 级缩进 + 浮层内部滚动。
- 2026-11-13 | D10 **类型色与强度可调**：①进度环只是"大概"，缩小到 24/26px，计数 13.5px，删除百分比；
  ②卡片颜色改由 **任务类型** 主导（icon 样式：类型色左边条 + 轻底色 + 图标块；vivid：类型色淡底 + 4px 左边条），
  状态色只留状态胶囊与进度环；③12 类色相用两枚主题 token 做 `color-mix` 生成（不新增硬编码色），
  相近色（修复/安全、测试/发布）用混合比例 + 图标区分；④顶栏 `[配色]` 滑竿 0–100 控制底色比例
  （0–35%，默认 75），持久化到 localStorage。**否决**：直接写 12 个 hex（违反主题纪律）；
  **否决**：让滑竿改状态色（状态色是语义，不应被用户调乱）。失败边界：滑竿调太高影响对比度 →
  上限 35% 混合 + 文本仍用 label token；`color-mix` 不支持 → 底色退化 base、左边条保留。
- 2026-11-13 | D11 **视图/筛选/分页**：①「活跃」默认排除 `archived || done || cancelled`；「已完成」单独一屏，
  只含关闭卡；②顶部状态/性质/标签芯片点击即**筛选当前视图**（同芯片再点取消），`明细` 才弹全量统计；
  ③默认只渲染 10 张（`PAGE_SIZE`），底部「加载更多」每次 +10，筛选/切视图重置；④完成判定只读快照，
  不改文件。**否决**：按分类把列表重新分组（任务少时反而增加滚动）；**否决**：host 一次性分页
  （统计需要全量，先做 UI 层分页；数百张后再上 host 缓存/分页）。失败边界：筛选后无结果 → 明确空态 +
  清除筛选；done 未归档卡归入“已完成”，等总账归档；任务太多时 host 解析仍可能慢，症状是刷新慢。
- 2026-11-13 | D12 **重开与跨项目根**：①[重新开启] 只负责新会话 + **把「重开任务 <id>」放进草稿，
  不自动提交**；用户在新会话里决定做什么、何时发送，防止误点。状态变更仍由 agent 走 `gate-rules §1b`
  （用户批准、目标句不改、归档行移回总账、执行史）；插件不写卡。**否决**：插件直接改 status/总账
  （违反只读硬不变量）；**否决**：自动提交（用户 16:06 明确不要，重开/重复检查任务都可能误触）。②项目根新增“客户端上报当前项目根（session.cwd 优先）”一层，位于显式 config 之后、
  workingDirectory 之前；这是唯一能区分多项目的可靠信号（host 的进程级 workingDirectory 不随项目切换）。
  取当前 session 的 `cwd` 优先，workspace 成员表只作兜底（session 可能还没进成员表）。
  **否决**：仅靠 cwd/workingDirectory（桌面应用里会指到插件仓库）；**否决**：按项目写死 config.projectRoot
  （用户切换项目就失效）。失败边界：localStorage 无当前会话 → 回退旧链；Workspace.path 是相对路径/空 → 回退旧链并写
  diagnostic；客户端轮询失败 → 用户点刷新仍会带当前根重试。**绝对路径没有 tasks/** → 返回该路径的空快照 +
  诊断，**绝不回退到插件安装仓库**（否则跨项目又读错）。
- 2026-11-13 | D13 **已完成视觉与空态**：①已完成卡已独立分屏，**不再降透明度/灰底**，类型色与活跃卡一致；
  ②无 tasks/ 的项目是“还没开始”，不是“数据告警”：诊断收敛成中性一行，空态用一张说明卡 +
  [查看已完成]/[查看活跃]/[新建任务]；③列表底部始终显示“共 N 个”或“加载更多（剩余 N）”，
  少于 10 个时不出现加载更多是预期。失败边界：空态卡太高 → 只有标题/数据源/一句解释/按钮；
  诊断仍可点开看原始 5 条，不丢排查信息。
- 2026-11-13 | D14 **会话必须挂在当前 Workspace**：`sessions.create({cwd})` 只能得到一个未挂项目的
  空会话（症状：窗口打开但项目不对、输入框不可用）；必须从当前 session 的 cwd/所属 Workspace 解析
  `workspaceId`，用 `sessions.create({workspaceId})`。找不到 workspaceId → 不建会话并报错，绝不建
  无项目会话（比“建了再修”更安全）。失败边界：workspace 列表未加载 → 用户重试/刷新；session 不在
  sessionIds 但 cwd 等于 Workspace.path → 按 path 兜底匹配。
- 2026-11-13 | D15 **服务按点击时动态取**：`apply` 时 `ctx.get('conversation')` 可能尚未注入，缓存成
  undefined 后会永久“未注入”；sessions/uiWorkspace/conversation/workspaces 都改为 `runtime.x ??
  runtimeContext.get(...)`，按钮点击时再取。失败边界：仍取不到 → 明确 toast 报服务名，不静默。
- 2026-11-13 | D16 **打开任务文件用弹层文件树，不依赖 DSH 原生 files 页**：DSH 的 `sidebarRight.openResource`
  在当前第三方右栏下只打开了 task.md，右侧面板/文件树不出现；`remote.session` 又需要显式 inject。
  改为 host 新增 `GET /task-card/files` 返回任务目录树（只读、500 项/8 层、跳过 .git/node_modules/符号链接），
  client 用固定定位弹层展示树；点文件用 `remote.session.openWorkspacePath({action:'open'})` 交给系统默认程序。
  **否决**：继续调试 DSH 原生 files 页定位（受第三方右栏限制、没有公开 API）；**否决**：把所有文件拍平成一个
  列表（复杂任务会有子目录，必须有树形展开）。复制路径改为菜单，相对/绝对都统一 `\`。
- 2026-11-13 | D8 **分类键用 `category` 而非 `kind`**：骨架/黄金实例已用 `kind: skeleton|golden` 鉴别文件角色，
  复用会让同一键承载两种语义；`category` 只表达任务性质，`tags` 只表达领域/模块。分类依据
  Conventional Commits + Jira/GitHub 工作项类型 + ISO 14764，并采纳"类型膨胀/类型标签混用会毁统计口径"的教训：
  **12 类封顶（2026-11-13 用户追加 security/release），新增一类必须能改变状态机/权限/度量口径，否则降级为 tags**。失败边界：旧卡无 category →
  显示未分类 + 旗标，不猜不批量迁移。

## 已推翻记录

- 2026-11-13 **v2 界面方案（单任务为主）作废**：右栏默认展示一张任务卡的完整内容，顶部 `‹ id ›`
  切换活跃任务，`[列表]` 次级视图；事实/决策/Resume 都在卡里。推翻原因：用户 2026-11-13 七点修正——
  打开应是**卡片列表**（按宽度自适应每排几张、焦点第一）、全量列表不需要切换器、统计做成顶部胶囊、
  卡片要精简并把事实/决策移到详情、本页是**所有任务的集合页**。见 `design-v3.md` §5.8 v3。
- 2026-11-13 **v1 界面方案（总览式）作废**：主视图 = KPI 四枚药丸 + 按状态分组的大列表 + 点行进详情；
  数据来自同一快照。推翻原因：用户指出参照插件 `dsh-mattpocock-skills-deck` 以「单票详情」为核心，
  要求**单个任务为主、不是总览**（该方向后被 v3 取代，见上条）。保留摘要供追溯。

## 步骤清单

- [x] S1 界面方案设计（写 design-v3 §5.8；呈报用户逐项确认，确认前不实现）——2026-11-13 完成（v3 集合页方向，用户确认「先出一版」）
- [x] S2 集合页 v4（右栏主视图：三种样式 + 统计胶囊 + 自适应卡片墙 + 详细卡 + 进度环/hover 流程浮层 + 派生状态 + 空/加载/错误态）——2026-11-13 16:42 用户验收通过
- [x] S3 详情页（点卡片进：默认 task.md 原文预览 + 结构化页签；执行史默认折叠 + 返回）——2026-11-13 16:55 用户验收通过
- [x] S4 交互与告警（继续/执行/打开任务文件/新建任务四条动作；手动刷新；只读一致性告警条）——2026-11-13 18:28 用户「都OK」
- [x] S5 自举验收（A1–A13 逐条证据 + 框架问题清单 + 用户验收）——2026-11-13 18:54 用户「OK」批准关单

## 验证记录

### S5 自举验收（2026-11-13 18:28，待用户最终点头）

- 验收项：A1–A4、A6–A13 已逐条勾选并有用户证据（16:42 / 16:55 / 18:18 / 18:28）；
  A5 本条待用户确认关单后勾。
- 全量自检：`tests/run.mjs` 139 PASS / `scenario-suite` 55 PASS / `decouple` 13 PASS /
  `consistency` 35 PASS；插件 host 31 / client 26 / `tsc --noEmit` 全 PASS。
- 只读：插件没有写任务卡/总账；本轮 `git status` 只有任务所有者（本会话）自己的文档与卡变更，
  没有插件产生的写入。
- 框架问题清单（均已处置，无静默绕过）：
  1. host 项目根解析错误（桌面应用读错目录，症状 3 条告警 + 0 卡）→ 修解析链 + `?projectRoot`。
  2. 步骤描述文字被解析丢弃 → `StepNodeSnapshot.text` 保留并渲染。
  3. `conversation` 在 apply 时未注入 / `sessions.create({cwd})` 建出无项目会话 → 点击时动态取 +
     必须带 `workspaceId`；拿不到就不建会话。
  4. 跨项目根回退到本仓库 → requested root 优先，绝对无 `tasks/` 停在原地空态。
  5. DSH 原生 files 页/文件树在当前第三方右栏不显示 → 改为任务文件树弹层 + 系统默认程序打开；
     已知边界，不是插件能修的 DSH 公开能力。
  6. 弹层点击冒泡到卡片 `onOpen` → backdrop/容器/行 stopPropagation。
  7. `openWorkspacePath` 传 `action:'open'` 被 typert 边界拒绝 → 默认打开省略 action，仅 reveal 传。
  8. 详情字号写死 → 跟随 DSH `--dsh-content-font-size*` / `--dsh-code-font-size`。
- 已知非阻塞项：当前仓库不足 10 张卡，“加载更多”分页只由单测覆盖；`ui-flow-demo` 为可删示例。
- 开发循环：`docs/DEVELOPMENT.md` 已记录 v4.4/v4.5 的 host 路由与重启要求。
- **用户批准关单**：2026-11-13 18:54「OK」；A5/S5 勾选，状态 done，总账行移入 `TASKFINISH.md`。

## 下一步

**M3 已关单（2026-11-13 18:54，用户批准）**。S1–S5 全部完成，A1–A13 全部有证据；
总账行已移入 `TASKFINISH.md`，本卡目录保留原地只读。后续工作进入 M4（流程地图/工作流视图，见
`docs/design/implementation-plan-v3.md`）。

**当前状态（2026-11-13 18:54）**：M3 完成；host 31 / client 26 / tsc 0；全量自检 139/55/13/35 PASS。

## Resume 指针

- 做到哪：M3 已关单；本卡只读归档，不再恢复开发
- 下一步：M4（流程地图/工作流视图）；入口 `docs/design/implementation-plan-v3.md`
- 暂停原因：无（终态）

## 执行史

- 2026-11-12 23:45 | 开卡（过开卡门禁：id 唯一/目标一句话/A1–A5 可观测/5 步骤含界面方案/注册总账；默认不抢焦点）+ 覆盖 M3 范围（列表/详情/注入+告警，地图留 M4）| 成功 | 本卡 + tasks/TASKS.md | 用户会话「现在开 task-card-m3 卡，把 M3 的界面方案先设计也做为步骤」
- 2026-11-12 23:47 | S1 草案：写 `design-v3.md` §5.8 界面方案（右侧栏布局示意/分组与两行制/KPI 取值/详情六节/注入与告警/视觉参数/失败边界/字段映射/8 项确认清单）| 待用户确认 | docs/design/design-v3.md §5.8 + 本卡 | 示例数字取自 examples/demo-tasks
- 2026-11-13 00:31 | 按用户纠正重写界面方案 v2（单任务为主）：参照 dsh-mattpocock-skills-deck 的单票详情结构，右栏默认=焦点任务完整卡 + 顶部 ‹› 切换 + [列表] 次级视图；v1 进「已推翻记录」，D4 记录否决原因；design-v3 §5.8 全节重写、§5.2 加修正说明 | 待用户确认 | docs/design/design-v3.md §5.8 v2 + 本卡（D4/已推翻记录/下一步/Resume）| 用户 00:25 会话纠正 + 参照仓库 README
- 2026-11-13 00:43 | 按用户七点修正重写 v3（集合页）：design-v3 §5.8 全节重写（统计胶囊 + 自适应卡片墙 + 简略/详细两档 + 步骤徽章 hover + 详情同面板 + 6 项确认清单）、§5.2 修正说明同步；卡 D5/已推翻记录（v2 加入）/A2/S2/下一步/Resume 同步 | 待用户确认 | docs/design/design-v3.md §5.8 v3 + 本卡 | 用户 00:42 会话七点修正
- 2026-11-13 00:52 | 检查点（S1 完成 → S2 进行中）：A1 勾；第一版集合页 + 详情已实现并自检通过（client 21 / host 18 / tsc 0）；design-v3 §5.8 标记 v3 已确认+进入迭代；D6 记录第一版降级（剪贴板注入/执行史不加载/统计不筛选）；等用户视觉反馈 | 成功 | packages/dsh-plugin/src/{host,client}、test/run.mjs、test/snapshot.mjs、design-v3、本卡 | `node packages/dsh-plugin/test/run.mjs`（21 项）；`node packages/dsh-plugin/test/snapshot.mjs`（18 项）
- 2026-11-13 00:59 | 用户刷新报「3 条数据告警 + 无卡片」→ 复现定位：host 项目根解析只取工作目录/cwd，桌面应用里解析到无关目录（3 条不存在告警 + 0 卡特征一致）；修复：项目根解析链（显式 config > 有 tasks 的工作目录 > 本地 link 仓库根 > cwd，每个候选校验数据目录存在）、快照加 projectRoot 字段、失败时 diagnostics 追加「已尝试项目根」、面板告警可点开看明细、空态显示数据源；新增 4 项回归（回退仓库根/显式优先/错误目录继续回退/3 告警症状）→ host 22 项 PASS、client 21 项 PASS | 成功 | packages/dsh-plugin/src/host/{index,snapshot}.ts、src/client/index.tsx、test/snapshot.mjs | `node packages/dsh-plugin/test/snapshot.mjs`（22 项）
- 2026-11-13 01:16 | 用户验收第一版报问题：步骤只显示 S1–S5 编号、没有描述文字（详情同样）→ 根因：解析「步骤清单」时只取 id、丢弃了 checkbox 文字；修复：`StepNodeSnapshot` 增 `text` 字段、host 解析保留文字、卡片 hover 弹层与详情步骤清单渲染文字；新增 2 项回归断言（S1/S2 文字）| 成功 | packages/dsh-plugin/src/{shared/protocol.ts,host/card.ts,client/index.tsx}、test/snapshot.mjs | `node packages/dsh-plugin/test/snapshot.mjs`（22 项）
- 2026-11-13 11:23 | 用户 8 点调整意见：详细卡默认/目标下一步分行/去卡内验收进度、进度环+流程地图、三样式、新建任务、继续/执行/文件夹、详情原文预览、更多状态、分类统一 | 已受理 | 本机 + design §5.8 v4 | 用户会话 2026-11-13 11:23
- 2026-11-13 12:00 | v4 实现：host 增 `category` 封闭 12 类 + 步骤图字段（kind/branches/loop/retry/pass/exhausted/failed）+ `GET /task-card/card` 原文路由；client 重写为三样式（plain/icon/vivid）+ 详细卡 + 进度环/流程弹层 + 派生状态/旗标 + 详情原文预览 + 继续/执行/文件夹/新建任务；skill 契约 v2、模板/开卡门禁同步、示例与自举卡回填 category + 中文 tags；design §5.8 重写 v4 | 成功 | packages/dsh-plugin/src/{shared/protocol.ts,host/card.ts,host/snapshot.ts,host/index.ts,client/model.ts,client/icons.tsx,client/markdown.tsx,client/flow.tsx,client/index.tsx}、packages/skill/skills/task-card/{references/task-format.md,references/gate-rules.md,templates/task.md}、examples/demo-tasks/*、tasks/*、docs/design/design-v3.md §5.8 | host 25 / client 25 / tsc 0；`node packages/dsh-plugin/test/{snapshot,run}.mjs`
- 2026-11-13 12:40 | 第二轮调整：图标/按钮放大；卡片目标/下一步单行截断 + 标签移详情；流程改 hover 浮层（FlowPopover）+ 多级竖线泳道（decision/loop/retry）；新增 `tasks/ui-flow-demo/` 复杂示例（10 步，2 decision+1 loop+1 retry，可删）；`category` 扩到 12 类（security/release）；design §5.8、skill 契约 v2、AGENTS/示例说明同步 | 成功 | packages/dsh-plugin/src/client/{index.tsx,flow.tsx,model.ts,icons.tsx}、packages/dsh-plugin/src/{shared/protocol.ts,host/card.ts}、packages/skill/skills/task-card/{references/task-format.md,references/gate-rules.md,templates/task.md}、tasks/{TASKS.md,ui-flow-demo/task.md,task-card-m3/task.md}、docs/design/design-v3.md | `node packages/dsh-plugin/test/{snapshot,run}.mjs`（25/25）；`instantiate-skeleton check tasks/ui-flow-demo/task.md` PASS
- 2026-11-13 14:20 | 第三轮微调：进度环 34/38→24/26px、计数 13.5px 且去掉百分比；12 类改用主题 token 混合成不同色相，icon/vivid 卡底色与左边条按类型着色；顶栏加「配色」滑竿 0–100（默认 75，localStorage 持久化）；A6/A7 按用户 14:09 反馈勾选、A8 新增 | 成功 | packages/dsh-plugin/src/client/{model.ts,flow.tsx,index.tsx}、test/run.mjs、tasks/task-card-m3/task.md、docs/design/design-v3.md | `node packages/dsh-plugin/test/run.mjs`（25 项）；`tsc --noEmit` PASS
- 2026-11-13 15:20 | 第四轮：进度环 20/22px + 环宽 4.2；顶部芯片改筛选导航（状态/性质/标签）；新增活跃/已完成双视图（归档/done/cancelled 默认隐藏）；默认只渲染 10 张 + 加载更多；A8 按用户 15:01 反馈勾选、A9 新增 | 成功 | packages/dsh-plugin/src/client/{model.ts,flow.tsx,index.tsx}、test/run.mjs、tasks/task-card-m3/task.md、docs/design/design-v3.md | `node packages/dsh-plugin/test/{run,snapshot}.mjs`（25/25）；`tsc --noEmit` PASS
- 2026-11-13 15:20 | 第四轮：进度环 20/22px + 环宽 4.2；顶部芯片改筛选导航（状态/性质/标签）；新增活跃/已完成双视图（归档/done/cancelled 默认隐藏）；默认只渲染 10 张 + 加载更多；A8 按用户 15:01 反馈勾选、A9 新增 | 成功 | packages/dsh-plugin/src/client/{model.ts,flow.tsx,index.tsx}、test/run.mjs、tasks/task-card-m3/task.md、docs/design/design-v3.md | `node packages/dsh-plugin/test/{run,snapshot}.mjs`（25/25）；`tsc --noEmit` PASS
- 2026-11-13 15:35 | 第五轮：已完成卡新增 [重新开启]（新会话自动提交「重开任务 <id>」，agent 走重开门禁；插件仍只读）；修复跨项目根 BUG（client 取当前 session.cwd，其次 Workspace.path，快照/原文带 `?projectRoot=`；host 在显式 config 后优先该根，绝对无 tasks 则空态不回退，面板轮询项目切换）；skill 补「重开任务」动作与 §1b 重开门禁；A10 新增 | 成功 | packages/dsh-plugin/src/client/index.tsx、src/host/index.ts、test/{run,snapshot}.mjs、packages/skill/skills/task-card/{SKILL.md,references/task-format.md,references/gate-rules.md}、docs/design/design-v3.md、tasks/task-card-m3/task.md | host 28 / client 25 / `tsc --noEmit` PASS
- 2026-11-13 16:10 | 第六轮：已完成卡去灰/去降透明度；`重新开启`改为新会话草稿、不自动提交；无任务项目空态改说明卡（中性诊断、查看已完成/活跃、新建任务），底部“共 N 个”；A9 按 16:06 反馈勾选、A11 新增 | 成功 | packages/dsh-plugin/src/client/index.tsx、docs/design/design-v3.md、tasks/task-card-m3/task.md | host 28 / client 25 / `tsc --noEmit` PASS
- 2026-11-13 16:35 | 第七轮：修复会话归属/注入（A12）：①`SessionsFace.create` 支持 workspaceId，`startSession` 改为创建当前 Workspace 的会话，不再只传 cwd；②新增 `resolveClientProjectTarget`（cwd + workspaceId，path 兜底）；③`conversation`/sessions/uiWorkspace 改点击时动态取；④拿不到 workspaceId 拒绝创建并提示；设计/任务卡同步 | 成功 | packages/dsh-plugin/src/client/index.tsx、test/run.mjs、docs/design/design-v3.md、tasks/task-card-m3/task.md | host 28 / client 25 / `tsc --noEmit` PASS
- 2026-11-13 16:42 | 检查点 S2→S3：用户验收 S2「Ok 都可以了」；A2/A10/A11/A12 勾、S2 勾；S3 详情页开始（先核对 3 类卡与原文/结构化页签，legacy/blocker 用 examples fixture 单测）；下一步/Resume/事实同步 | 成功 | 本卡 | 用户 2026-11-13 16:42 会话确认
- 2026-11-13 16:50 | S3 启动：核对当前 6 张卡（m3 2/5 步、ui-flow-demo 10 步、m1 归档）与三张卡原文可读；详情原文/结构化页签已有；补 `cardFileSeq` 防快速切卡旧请求覆盖；待用户点开 3 类卡验收 | 成功 | packages/dsh-plugin/src/client/index.tsx、tasks/task-card-m3/task.md | `tsc --noEmit` + `node packages/dsh-plugin/test/run.mjs`（25 项）
- 2026-11-13 16:55 | S3 验收通过 → S4：A3/S3 勾；A13 新增；先尝试 sidebarRight.openResource(task.md) 的 DSH 文件面板方案，待用户验证 | 成功 | packages/dsh-plugin/src/client/index.tsx、docs/design/design-v3.md、tasks/task-card-m3/task.md | `tsc --noEmit` + build + client 25 项
- 2026-11-13 17:05 | 用户反馈 task.md 打开了但右侧文件面板/文件树不出现 → 改为任务文件树弹层：host 新增 `GET /task-card/files`（500 项/8 层，只读）；client `[打开任务文件]` 弹树，点文件用系统默认程序打开；`remote.session` 显式 inject；复制路径统一反斜杠并保留相对/绝对菜单；A4/A13/设计同步 | 成功 | packages/dsh-plugin/src/{shared/protocol.ts,host/{snapshot,index}.ts,client/index.tsx}、test/{snapshot,run}.mjs、docs/design/design-v3.md、tasks/task-card-m3/task.md | host 31 / client 25 / `tsc --noEmit` PASS
- 2026-11-13 17:48 | 修弹层点击穿透：卡片 `onClick=onOpen` 导致点空白打开 task.md/详情；backdrop/容器/文件行均 stopPropagation。`ui-flow-demo` 加 `reports/notes/archive` 三层测试文件，文件树可验证子目录。A13 补③④ | 成功 | packages/dsh-plugin/src/client/index.tsx、tasks/ui-flow-demo/reports/**、tasks/task-card-m3/task.md | `tsc --noEmit` + build + client 25 项 |
- 2026-11-13 17:58 | 修 `openWorkspacePath` 请求体：`action` 只允许 `reveal`，默认程序打开省略 action（原先传 `'open'` 触发 wire boundary validation）；Windows 盘符转 `\`。详情字号改用 DSH 全局 `--dsh-content-font-size*`/`--dsh-code-font-size`（Markdown 按同一变量偏移）。A13 补⑤⑥ | 成功 | packages/dsh-plugin/src/client/{index,markdown}.tsx、docs/design/design-v3.md、tasks/task-card-m3/task.md | `tsc --noEmit` + build + client 25 项 |
- 2026-11-13 18:25 | S4 剩余：新增 `ledgerMismatches` + 只读一致性告警条（卡/总账状态、未登记、幽灵行；归档卡跳过）；新建任务/刷新已有，待用户点验。A13 按 18:18「可以了」勾；client 26 项 | 成功 | packages/dsh-plugin/src/client/{model,index}.tsx、test/run.mjs、docs/design/design-v3.md、tasks/task-card-m3/task.md | `tsc --noEmit` + build + client 26 / host 31 PASS |
- 2026-11-13 18:28 | 用户「都OK」验收新建任务/刷新/一致性告警；A4/S4 勾，current 推进到 S5。写 S5 自举验收记录（A1–A4/A6–A13 证据、全量 139/55/13/35、框架问题 8 条及处置、已知边界）；等用户最终批准关单 | 待用户关单 | tasks/task-card-m3/task.md、docs/DEVELOPMENT.md | 全量自检 PASS |
- 2026-11-13 18:54 | 用户「OK」批准关单：A5/S5 勾，status=done、current=end；总账行移入 `TASKFINISH.md`，卡目录保留；M3 关单 | 成功 | tasks/task-card-m3/task.md、tasks/TASKS.md、tasks/TASKFINISH.md、AGENTS.md | 全量 139/55/13/35 + host 31 / client 26 / tsc 0 |
