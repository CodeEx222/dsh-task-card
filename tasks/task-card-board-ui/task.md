---
id: task-card-board-ui
title: 看板任务卡交互更新：区域点击进详情、点 id 复制名称、去掉领域标签聚合
status: done
category: feature
parent:
blocked-by: []
spawns: []
tags: [插件, 界面]
docs: [docs/design/design-v3.md]
priority: medium
scale: S
created: 2026-11-23
updated: 2026-11-23
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 看板任务卡交互更新：区域点击进详情、点 id 复制名称、去掉领域标签聚合

## 目标与验收

一句话目标：右栏看板的任务卡不再整卡可点，只有「标题 + 目标/下一步」区域进详情；点卡 id 复制名称到
剪贴板；顶部统计条与「明细」浮层不再出现领域标签聚合/筛选；改完重新构建并刷新页面即可看到，自检与回归全绿。

- [x] A1 卡片去掉 `详情` 按钮且不再整卡可点：只有「标题 + 目标/下一步」区域点击/回车进详情
  （证据：`lib/client.js` 重新构建 + 用户 2026-11-23 页面实测后批准关单）
- [x] A2 点卡片 id（如 `task-card-m7`）复制该名称到剪贴板并出现成功提示
  （证据：用户 2026-11-23 页面实测后批准关单）
- [x] A3 顶部统计条不再有领域标签芯片，「明细」浮层不再有「按领域标签」分组
  （证据：用户 2026-11-23 页面实测后批准关单 + `lib/client.js` 内无「按领域标签」字样）
- [x] A4 `pnpm --filter dsh-task-card typecheck`、`build`、`test` 与根 `npm test` 全通过（exit 0）
- [x] A5 文档同步：`docs/design/design-v3.md` UI 契约、`README.md`、`CHANGELOG.md` 与实现一致
- [x] A6 中间内容较少的卡片里，「性质 · 更新时间」行与按钮行贴卡片底部，同一行卡片底对齐、不再留底部空白
  （证据：用户 2026-11-23 反馈后修复，第二轮实测通过并批准关单）

## 已验证事实

- 2026-11-23 现状：卡片整卡是 `role="button"`（`src/client/index.tsx` TaskCard 的 `<article onClick={onOpen}>`），
  动作行末尾另有「详情」按钮（`<ActionButton icon="eye" …>详情</ActionButton>`）→ 与用户第 1、2 点诉求冲突
- 2026-11-23 现状：统计条渲染每个领域标签的芯片（`StatsBar` 的 `tags.map`），「明细」浮层第三组为
  「按领域标签（未归档）」（`index.tsx` `StatsBar` 尾部）→ 与用户第 4 点诉求冲突
- 2026-11-23 但书数据：`tasks/` 12 张卡共 16 种不同标签（`框架/skill/plugin/contract/audit/…/地图`），
  中英混写，聚合后信息量低（证据：`tasks/*/task.md` front-matter `tags:`）
- 2026-11-23 剪贴板能力已存在：`copyText()` 用 `navigator.clipboard.writeText` + toast（详情页复制路径用）
- 2026-11-23 插件在 desktop profile 是 junction 链接到本仓库 `packages/dsh-plugin`，
  重新构建 client 后刷新页面即生效（`docs/DEVELOPMENT.md` 第 77–79 行）
- 2026-11-23 11:41 最终重建产物 `lib/client.js`（184085 字节）：解码转义后含「点击复制任务卡名称」「打开任务详情」，
  不含「按领域标签」「领域标签」「tagCounts」「tagSummary」（证据：`.scratch/check-bundle.mjs` 输出）
- 2026-11-23 11:30 `node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json` → exit 0
- 2026-11-23 11:31 `node packages/dsh-plugin/scripts/build.mjs` → exit 0（index 61.8 KiB / client 179.7 KiB）
- 2026-11-23 11:32 插件自检：`test/run.mjs` 28 项 PASS、`test/snapshot.mjs` 49 项 PASS
- 2026-11-23 11:36 根 `npm test`（danger-full-access，沙箱禁止子进程管道）全部 PASS：
  161 / 55 / 13 / 37 / 8 / 14 / 21 / 2，exit 0
- 2026-11-23 12:00 用户实测反馈：中间内容少的卡片，底部「性质/更新时间」行与按钮行被顶到上面，卡片下缘留空白 →
  meta 行加 `marginTop: 'auto'`，两行随卡片底对齐（卡片由 grid 拉伸到同行等高）
- 2026-11-23 12:00 重建产物 `lib/client.js`（184104 字节）；typecheck exit 0、build exit 0、`test/run.mjs` 28 项 PASS
- 2026-11-23 12:05 用户页面实测通过并在会话中批准关单（原话「关掉 task-card-board-ui , 提交」）；
  A1–A3、A6 的用户证据取自该批准，A4/A5 有命令与文件证据

## 关键决策

- 2026-11-23 | D1 区域划分：卡头（图标 + id/状态 + 进度环）、中部「标题 + 目标/下一步」可点击区、meta 行、
  动作行四段独立；点击区用 `role="button"` + `tabIndex=0` + 回车/空格触发，卡本身不再是按钮。
  理由：用户要「只点中间进详情」，整卡可点会让复制/按钮误触。否决：整卡可点 + 内部 `stopPropagation`（依旧无区域区分）。
- 2026-11-23 | D2 点击「名称」= 卡 id（`task-card-m7` 这种），复制纯 id 不加前缀，便于直接粘进对话框；
  标题仍属于进详情区域（用户第 2 点原文「描述和标题区域」）。
- 2026-11-23 | D3 领域标签两处都去掉（用户选定）：顶部统计芯片与「明细」分组均移除；
  卡片详情页仍显示该卡自身 `tags`（数据字段不删）。理由：16 种标签、中英混写，聚合无意义且挤占统计条；
  `category`（性质）12 类已定，作为唯一分类维度。否决：只留前 N 个芯片（仍要维护「更多」入口，收益低）。
- 2026-11-23 | D4 只改 client 半侧与文档，不动 host 协议与 `tasks/` 数据：本次不涉及快照字段，
  因此不需要重启 DSH，刷新页面即可验收。
- 2026-11-23 | D5 连带删掉标签的模型与筛选代码（`tagCounts`/`tagSummary`/`CardFilter` 的 `tag` 分支）：
  展示入口去掉后这些是死代码；在 `test/run.mjs` 用「`tagCounts` 不在 `__test` 里」钉住这次移除，
  防止悄悄复活。否决：只删 JSX 保留模型（死代码 + 测试仍在测不用的函数）。
- 2026-11-23 | D6 底部两行对齐用 meta 行 `marginTop: 'auto'`（卡片已是 flex 列、并由 grid 拉伸到同行等高），
  空出来的空白放在中间内容与 meta 行之间。否决：给卡片写死最小高度（不同字号/主题下会溢出）；
  否决：网格 `align-content: space-between`（影响整行轨道，不解决单卡内部排版）。

## 步骤清单

- [x] S1 定位现状与定稿交互（卡片/统计/详情按钮代码位置与区域划分）
- [x] S2 实现：卡片区域化点击 + id 复制 + 去掉详情按钮 + 去掉领域标签聚合
- [x] S3 自检与回归（typecheck / build / 插件 test / 根 npm test）
- [x] S4 文档同步（design-v3 UI 契约、README、CHANGELOG）
- [x] S5 用户刷新页面实测并呈报关单——2026-11-23 用户实测后批准关单

## 下一步

已关单（2026-11-23）。后续卡片布局/交互的新意见按框架维护流程另开卡，不在本卡续写。

## Resume 指针

- 做到哪：已关单归档（`tasks/TASKFINISH.md`）
- 预读：`docs/design/design-v3.md` §4.3（本卡已按其 2026-11-23 版本实现）
- 入口：无（终态）；需要追溯时读本卡 + `git log -- packages/dsh-plugin/src/client/index.tsx`
- 暂停原因：不适用（终态）

## 执行史

- 2026-11-23 11:30 | 开卡（过开卡门禁：id 唯一、目标一句话、A1–A5、steps 非空、已注册总账、★ 不动）| 成功 | 本卡 + TASKS.md | —
- 2026-11-23 11:31 | S1→S2：定位 `TaskCard`/`StatsBar` 与「详情」按钮；拆出卡头 / 中部点击区 / meta / 动作行 | 成功 | `src/client/index.tsx` | 见「已验证事实」行号
- 2026-11-23 11:31 | S2 实现：中部区域 `role=button` + 回车/空格、id 改复制按钮、删「详情」按钮、删标签芯片与「按领域标签」分组、删死代码与筛选分支 | 成功 | `index.tsx`、`model.ts`、`test/run.mjs` | `lib/client.js` 184038 字节
- 2026-11-23 11:31 | S3：typecheck exit 0 / build exit 0 / 插件自检 28+49 PASS | 成功 | `lib/index.js`、`lib/client.js`、`lib/skill/` | 命令输出见验证记录
- 2026-11-23 11:36 | S3 回归：根 `npm test` 八套全 PASS（161/55/13/37/8/14/21/2，exit 0）| 成功 | — | `npm test`（danger-full-access，沙箱管道限制）
- 2026-11-23 11:34 | S4：更新 design-v3（v4.6 说明、卡片/统计/失败边界）、README、插件 README、DEVELOPMENT、CHANGELOG | 成功 | `docs/design/design-v3.md` 等 5 文件 | —
- 2026-11-23 11:37 | 检查点：勾选 S1–S4、current=S5；执行对账 R1–R4（R1 仅当前节点不适用已勾节点；无委派，R4 无待回执）| 成功 | 本卡 | 本卡 + TASKS.md
- 2026-11-23 11:41 | S5 前微调：id 复制按钮加 2px/3px 内边距与负外边距，扩大点击命中区；重建 client 并重跑 typecheck/build/run.mjs | 成功 | `src/client/index.tsx`、`lib/client.js` | tsc exit 0；build exit 0；run.mjs 28 PASS
- 2026-11-23 12:00 | S5 实测反馈轮：中间内容少的卡片底部两行上浮、卡片下缘空白 → meta 行 `marginTop:'auto'` 贴底；重建并重跑自检 | 成功 | `src/client/index.tsx`、`lib/client.js`（184104 字节）| tsc exit 0；build exit 0；run.mjs 28 PASS；待用户第二轮实测
- 2026-11-23 12:05 | 关单（用户批准）：A1–A6 逐条核对并写验证记录；S1–S5 全勾、current=end；status done；总账行移入 TASKFINISH（卡目录留在原地）| 成功 | 本卡 + TASKS.md + TASKFINISH.md | 用户明说「关掉 task-card-board-ui , 提交」
- 2026-11-23 12:06 | 提交：`feat(plugin): 卡片区域点击、id 复制名称、移除领域标签聚合`（源码/测试/文档/本卡归档同一提交）| 成功 | CHANGELOG、README、design-v3、client×2、test/run.mjs、tasks | `git log -1`（含本卡）

## 验证记录

- [S1] 产物：`packages/dsh-plugin/src/client/index.tsx`（`TaskCard` / `StatsBar` 改造点）| 命令：`git diff --stat` | exit=0 | 验证人：lead
- [S2] 产物：`lib/client.js` | 命令：`node .scratch/check-bundle.mjs` | exit=0 | 验证人：lead
- [S3] 命令：`tsc --noEmit -p packages/dsh-plugin/tsconfig.json` | exit=0；`node packages/dsh-plugin/scripts/build.mjs` | exit=0；
  `node test/run.mjs` 28 PASS；`node test/snapshot.mjs` 49 PASS；`npm test` 全 PASS | 验证人：lead
- [S4] 产物：`docs/design/design-v3.md`、`README.md`、`packages/dsh-plugin/README.md`、`docs/DEVELOPMENT.md`、`CHANGELOG.md` | 验证人：lead
- [S5] 用户：已点头（2026-11-23 12:05，原话「关掉 task-card-board-ui , 提交」）；页面实测 5 点（区域进详情 /
  id 复制 / 非点击区不触发 / 统计无标签 / 底部两行贴底）通过 | 验证人：用户
- [S5] 解阻塞检查：`tasks/*/task.md` 无 `blocked-by` 引用本卡；本卡 `blocked-by: []` → 无解阻塞候选 | 验证人：lead
- [S5] 产物去向：`packages/dsh-plugin/src/client`（卡片点击区 / 复制 id / 统计 / 底对齐）+ `docs/design/design-v3.md` §4.3
  + `README.md` / `CHANGELOG.md`；无知识库产物 | 验证人：lead

