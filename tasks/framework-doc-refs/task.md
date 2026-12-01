---
id: framework-doc-refs
title: 给任务卡增加项目文档引用与恢复预读
status: done
category: maintenance
parent:
blocked-by: []
spawns: []
tags: [skill, plugin, contract]
docs: [docs/design/design-v3.md]
priority: high
scale: M
created: 2026-11-16
updated: 2026-12-01
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: S6}
  S6: {from: task, required: true, next: S7}
  S7: {from: task, required: true, next: S8}
  S8: {from: task, required: true, next: end}
---

# 给任务卡增加项目文档引用与恢复预读

## 目标与验收

一句话目标：让任务卡能声明「推进前必读的项目文档」，并让新会话在任何 agent 上恢复任务时都按固定顺序预读这些文档，同时在看板详情里可打开。

- [x] A1 格式契约升到 v4.2：新增可选 `docs` 键（相对项目根的 `.md` 路径数组，语义=推进前必读），写入键表、语义说明、校验清单与变更记录；无 `docs` 的旧卡与现有行为完全一致。
- [x] A2 恢复协议约定 docs 预读：新会话继续任务时按 `docs` 顺序预读，文档超长时先读摘要区，缺失/越界明确报告且不阻断，预读结果写入 Resume 指针并追加执行史；任务卡本身恢复预算仍为 ≤100 行。
- [x] A3 `check` 只读校验 docs：路径存在、在项目根内、是 `.md` 文件、不指向 task.md/总账/归档表；违反只告警，退出码与不带 docs 的卡一致。
- [x] A4 `context` 子命令：有 Node 时一条命令输出恢复包（卡必读区 + docs 清单与头部摘要）；无 Node 时按 recovery.md 手工顺序可得到等价结果。
- [x] A5 看板详情页显示任务文档：每项显示路径与存在状态，点击能打开；无 docs 的卡 UI 与现状一致。（打开方式 2026-12-01 起随卡 `board-preview-locate` 改变：默认在 DSH 右侧栏预览，预览不了时用系统默认程序打开；开卡时写的是「用系统默认程序打开」。代码与快照测试已完成；UI 视觉待装看板的会话刷新后确认）
- [x] A6 全量回归通过：机制/场景/解耦/一致性 + 插件 host/client 自检 + T1–T3 哈希向量；skill 哈希重算并同步 `.agents` 安装副本与插件内嵌副本。
- [x] A7 设计文档同步：design-v3 增加 docs 引用与预读小节，含失败边界与验证方案；AGENTS 与 README 按需补一句。
- [x] A8 格式契约 §2.4 写明「按归属三层」推荐布局（任务 `docs/` → 组父任务 `docs/` → `tasksDir/docs/`），明确不强制、不迁移旧文件；模板与 SKILL 同步。
- [x] A9 新增 `docs` 汇总命令：列出被引用文档、引用它的任务、缺失/非法项；无 docs 时明确空态；有正反例测试。

## 已验证事实

- 2026-11-16 实测系统日期 15:26；仓库根无 `task-card.config.yml`，生效配置为默认 `tasks/`、`TASKS.md`、`TASKFINISH.md`。
- 2026-11-16 当前总账无焦点任务；`task-card-audit-followup` 仍为 active 等待用户关单，本卡默认不抢焦点。
- 2026-11-16 现状：`task-format.md` 为 v4.1；`instantiate-skeleton.mjs check` 只校验卡本身，不读卡外文件；插件 `CardSnapshot` 无文档字段；详情页无文档区。
- 2026-11-16 外部项目实案（`docs/task-card-project-doc-gap.md`）：4 个任务需要跨任务导航，临时放 `plan/ROADMAP.md` 并用总账手写阅读约定，暴露引用不可查、看板不可见、权威边界靠自觉三类问题。
- 2026-11-16 插件已有 `remote.session.openWorkspacePath`，可按绝对路径用系统默认程序打开项目内任意文件（现用于任务文件树）。
- 2026-11-16 契约 v4.2 落地后 skillHash = `a25c604d813537458318e2c6bdc9c80bbf8c1e4fbf996188400acaa509adf4f6`（含归位约定）；三处副本（源码 / `.agents` / 插件内嵌）15/15 字节一致。

## 关键决策

- 2026-11-16 | D1 用户批准方案 A：只加任务卡 `docs` 引用，不新增 project-doc 实体（不做 `kind`/`scope`/`authority`/`status`），不强制 `docs/` 目录。理由：`scope` 与 `docs` 双写必然漂移；`authority` 是自述字段，校验器无法验证正文语义；位置强制会逼现有文件搬家。
- 2026-11-16 | D2 用户要求「新会话 AI 要知道加载预读」：`docs` 语义定为「推进前必读的上下文文档」，恢复协议强制读取，不依赖看板或人提醒。
- 2026-11-16 | D3 引用值用相对仓库根的路径而非 slug：支持现有文件原地保留，也能引用项目既有 README/设计文档；不引入第二个文档目录。
- 2026-11-16 | D4 看板只做详情页链接（用户选择），不做文档聚合列表；聚合以后按需再加，避免先建页面。
- 2026-11-16 | D5 预读采用三层规则：≤120 行整篇读；超长先读摘要区（首个二级标题前且 ≤40 行）；单次预读总量上限 300 行，超出时每份只读前 40 行并在 Resume 标注「按需续读」。
- 2026-11-16 | D6 文档归位采用「按归属三层」：单任务文档进 `<id>/docs/`，组内文档进组父任务 `docs/`，跨组进 `<tasksDir>/docs/`；只是推荐，不强制、不迁移旧文件（用户选择）。
- 2026-11-16 | D7 反查先做 `docs` 汇总命令（列出被引用文档/引用任务/缺失项），暂不做看板文档列表页（用户选择）。
- 2026-12-01 | D8 A5 的打开方式随卡 `board-preview-locate` 改写：只改验收原文、下一步并记执行史，不加步骤、不动步骤归属——行为变了而验收原文照留会与实现不符；那张卡管改法与理由（它的 D6），本卡只同步。

## 步骤清单

- [x] S1 契约与门禁文本：task-format v4.2 加 `docs`、recovery 预读规则、gate-rules 检查点、SKILL 动作表、模板。
- [x] S2 脚本：`check` 增加 docs 校验，新增 `context` 子命令。
- [x] S3 插件：host 解析 docs 与存在性，protocol 加字段，详情页显示与打开。
- [x] S4 示例与测试：示例卡与示例文档，机制/场景/一致性测试用例。
- [x] S5 回归与同步：全量测试、哈希重算、安装副本、构建与类型检查。
- [x] S6 设计文档与收尾：design-v3 小节、AGENTS 补充、执行史与验证记录。
- [x] S7 组织约定：契约 §2.4 增加「按归属三层」推荐布局；模板与 SKILL 说明；不强制、不迁移旧文件。
- [x] S8 docs 汇总命令：新增 `docs` 子命令列出被引用文档、引用任务、缺失/非法项；补测试与 README。

## 下一步

已关单（2026-12-01，用户批准）。本卡没有后续动作。

## Resume 指针

- 做到哪：已关单（2026-12-01 17:18，用户 2026-12-01 批准）；S1–S8、A1–A9 全部完成
- 预读：docs/design/design-v3.md（摘要 12/1275 行，按需续读 §3.10；剩余全文未读，不当作已读）。
- 入口：本卡已关单，不需要恢复。要了解结论读「验证记录」
- 暂停原因：无（已关单）

## 执行史

- 2026-11-16 15:30 | 开卡：方案 A（只加 docs 引用）经用户批准 | 成功 | 本卡 + tasks/TASKS.md | 焦点未变
- 2026-11-16 15:52 | S1 契约与门禁：task-format v4.2、recovery §1.1、gate-rules、SKILL、模板（含 project-doc 模板）；顺带把开卡门禁「层级 ≤2」修成 ≤5 | 成功 | task-format/recovery/gate-rules/SKILL/templates | 旧卡零影响
- 2026-11-16 15:55 | S2 脚本：check 增加 docs 告警（存在/越界/重复/类型/状态源），新增 context 恢复包命令 | 成功 | packages/skill/bin/instantiate-skeleton.mjs | 机制测试 150 PASS；临时卡验证告警与恢复包
- 2026-11-16 15:58 | S3 插件：protocol 加 docs/DocRefSnapshot，host 解析并补存在性与行数，详情页「必读文档」可打开 | 成功 | packages/dsh-plugin/src、lib | host 49 / client 28 PASS
- 2026-11-16 16:02 | S4 示例与测试：examples/ROADMAP.md + docs-site 引用；机制 docs/context 用例 8 项；快照核对卡 1c 与缺失诊断 | 成功 | examples、tests、packages/dsh-plugin/test | 机制 158 PASS
- 2026-11-16 16:06 | S5 回归与同步：全量 158/55/13/36 + 插件 49/28 + typecheck + build；skill:install；三处副本 15/15 一致；hash 680059c1 | 成功 | .agents/skills/task-card、lib、tests/README | 全绿
- 2026-11-16 16:10 | S6 设计文档与收尾：design-v3 §3.10、AGENTS 状态段、CHANGELOG、两份 README、示例说明 | 成功 | docs/design/design-v3.md、AGENTS.md、CHANGELOG.md、README 文件 | 一致性 36 PASS
- 2026-11-16 16:15 | 提交本次改动（24 文件）；外部项目材料与用户新增文档未纳入 | 成功 | commit dbdfc22 | 全量回归已过
- 2026-11-16 16:22 | 重规划（用户追加需求）：加 S7/S8（归位约定与 docs 反查），重接 S6→S7；目标句不变 | 成功 | 本卡 | 用户选择：按归属三层 + docs 汇总命令；已实测任务目录内 docs/ 可被引用（check/context PASS）
- 2026-11-16 16:35 | S7 归位约定：task-format §2.4 三层布局、模板与 SKILL 说明；示例根改为自洽（examples/ 为项目根，tasksDir: demo-tasks） | 成功 | task-format、project-doc.md、SKILL、examples | 场景 55 PASS
- 2026-11-16 16:40 | S8 docs 汇总命令：文档→引用任务、行数、缺失/非法项；新增 3 项测试 | 成功 | instantiate-skeleton.mjs、tests/run.mjs、README | 机制 161 PASS；docs examples 输出正确
- 2026-11-16 16:45 | 给本卡加 docs: docs/design/design-v3.md，用于在本项目看板验证 A5；按恢复协议预读摘要并记入 Resume | 成功 | 本卡 | check PASS；docs 输出 1 份可用 / 0 异常
- 2026-12-01 16:00 | A5 的打开方式随卡 `board-preview-locate` 改变：详情页「必读文档」默认在 DSH 右侧栏预览，预览不了时退回系统默认程序；只改写验收原文与「下一步」、加一条决策，不加步骤、不动步骤归属 | 成功 | 本卡 | 决策 D8；那张卡的 D6

- 2026-12-01 17:18 | 关单：用户点头（2026-12-01 公开发布前盘点时批准）；A5 由用户 2026-12-01 16:06 的页面实测覆盖（看板卡 board-preview-locate 实测清单的第 5 处），勾选；status 改 done（current 已是 end）；总账行移入 TASKFINISH.md，卡目录留在原地。解阻塞检查：总账里没有 blocked-by 指向本卡的行。提示一行：本卡是旧卡，没有做过步骤归属评估（不拦）| 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 2026-11-16 | 验证者：本会话 agent | 命令：`node tests/run.mjs`（161）、`node tests/scenario-suite.mjs`（55）、`node tests/decouple.mjs`（13）、`node tests/consistency.mjs`（36）、`npm run test:packages`（host 49 / client 28）、`npm run typecheck`、`npm run build`、`npm run skill:install` | 结果：全部 PASS；三处 skill 副本 15/15 SHA-256 一致。
- 2026-11-16 | 验证者：本会话 agent | 命令：`node packages/skill/bin/instantiate-skeleton.mjs hash packages/skill/skills/task-card`；`check` 对临时卡（合法 / 缺失 / 越界 / 重复 / 指向 task.md） | 结果：skill hash `a25c604d813537458318e2c6bdc9c80bbf8c1e4fbf996188400acaa509adf4f6`；告警不阻断，退出码 0。
- 2026-11-16 | 验证者：本会话 agent | 命令：`context` 对临时卡与 `examples/demo-tasks/docs-site/task.md`；`docs examples`；`docs`（仓库根）；任务目录内 `docs/` 引用的临时卡 check/context | 结果：恢复包列出必读文档与摘要；汇总输出 `ROADMAP.md（28 行）← docs-site`；无声明输出「没有任务声明 docs」；组内 `docs/` 子目录可被引用。
- 2026-11-16 | 待用户确认：看板 UI | 本会话未重启 DSH，A5 的「详情页必读文档」只完成代码与快照测试；需在装了看板的会话刷新/重启后打开带 `docs` 的卡确认可点击打开。
- [A5] 用户：已点头（2026-12-01 16:06，刷新页面实测后答复「5 处都 ok」，第 5 处即本项：详情页「必读文档」在右侧预览打开）| 验证人：lead
