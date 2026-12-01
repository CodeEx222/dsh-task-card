---
id: task-card-audit-update
title: 完善 task-card 执行方法与失控防护
status: done
category: maintenance
parent:
blocked-by: []
spawns: []
tags: [skill, 审计, 方法论]
priority: high
created: 2026-11-14
updated: 2026-11-14
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 完善 task-card 执行方法与失控防护

## 目标与验收

一句话目标：把 task-card 从任务数据操作手册扩展为通用跨会话任务执行 skill，补入经复核的工作法与停止/预算规则，同时修复确认的文档不一致。

- [x] A1 `SKILL.md` 描述执行循环和七条更新原则；参考最新版 planning-with-files，但将固定两次操作改为风险触发落盘。
- [x] A2 预算为可选字段；脚本校验形状/数值并在检查点报告超限；规则区分暂时错误与权限/确定性/安全阻塞。纯 skill 无法在每次工具调用前强制中断，此边界已写明。
- [x] A3 修复 D1–D4：动作表引用、required 结构/语义、移除未消费 `contractDoc`、统一归档去向为自由文本及悬空引用；同步设计/README/配置/模板。
- [x] A4 审核文档纳入外部依据、最终建议和失败样例说明；明确样例是开发期正反例测试，不是日常故意制造故障。
- [x] A5 安装同步完成；脚本 142 项、场景 55 项、一致性 35 项、解耦 13 项、哈希 T1-T3 和预算配置检查通过。

## 已验证事实

- 2026-11-14 当前 skill 已加入任务执行循环，保留任务数据/生命周期约束并补通用工作方法。
- `contractDoc` 未被脚本消费；用户确认移除该配置项，现配置实际支持四键。
- 当前 `planning-with-files` master SKILL.md 页面显示 v3.28.2（2026-11-10），保留两次信息操作落盘、决策前重读、错误记录、非重复失败、3-strike 和重启自检，并新增具名计划解析、单一计划所有者、恢复前检查代码 diff 与格式校验等机制。
- 仓库根无 `task-card.config.yml`；默认数据目录为 `tasks/`。当前总账没有焦点任务，开卡不移动焦点。

## 关键决策

- 2026-11-14 | D1 按用户明确意见修复审核中 D1–D4；P0-1 工作法与 P0-2 失控防护进入本 skill 评估并实现；新项目接入与验证期台账不纳入本次修改。
- 2026-11-14 | D2 任务推进规则应优先有可观察状态/机器检查，不把固定次数作为所有任务通用阈值；对照 planning-with-files 时区分纯 skill 规则和需 host hooks/scripts 才能保证的行为。

## 步骤清单

- [x] S1 对照现有 skill、task-system 与最新版 planning-with-files，确定七条更新版及来源边界。
- [x] S2 设计预算与停机规则：区分暂时故障与终止错误；达限后暂停报告。
- [x] S3 修复 D1–D4 源文档、脚本、配置消费者，并更新 design-v3。
- [x] S4 更新 skill 使用说明、模板、审核报告及正反例验收材料。
- [x] S5 安装同步、运行针对性测试、复核文档和回归结果。

## 下一步

先核对 `instantiate-skeleton.mjs` 的 front-matter 校验边界与现有一致性测试，再定预算字段落地范围。

## Resume 指针

- 做到哪：A1–A5 与 S1–S5 已完成；N9 事后补记见本卡「验证记录」，不改变原 `done` 状态。
- 入口：本卡「验证记录」；本轮修改文件见执行史。
- 暂停原因：不适用（status: done）。

## 执行史

- 2026-11-14 07:38 | 开卡并登记本次维护 | 成功 | 本卡 | 待提交
- 2026-11-14 08:12 | 完成 D1-D4、工作法/预算、审核报告更新；同步 skill 并运行回归 | 成功 | SKILL.md/task-format.md/workflows.md/dependency.md/gate-rules.md/config/template/bin/tests/README/design/audit | 142+35+55+13 PASS，T1-T3 PASS；budget 正例因结构错误修复后通过
- 2026-11-14 08:18 | 关单：A1-A5 证据核对通过，按用户授权关闭维护卡 | 成功 | 本卡 | 回归记录见上一行
- 2026-11-14 13:07 | 补记：关单时遗漏独立验证记录，追加历史来源说明与事后复验结果 | 补记 | 本卡「验证记录」 | N9 用户授权；status 与归档行未改

## 验证记录

- 2026-11-14 | 补记（原关单时遗漏）| 原执行史 08:12 只留有“142+35+55+13 PASS，T1–T3 PASS”摘要；原卡未记录验证者、逐条命令与退出码，未补造，也不据此声称原关单门禁已完整留证。
- 2026-11-14 | 事后复验 | 验证者：task-card 实施 agent（当前会话）；命令与结果：`node tests/run.mjs`（146 PASS/0 FAIL）、`node tests/scenario-suite.mjs`（55 PASS/0 FAIL）、`node tests/decouple.mjs`（13 PASS/0 FAIL）、`node tests/consistency.mjs`（35 PASS/0 FAIL）、`node packages/skill/bin/instantiate-skeleton.mjs test`（T1–T3 PASS）、`npm.cmd run skill:install`（安装同步成功）、`npm.cmd run build`（OK）、`npm.cmd run typecheck`（成功）、`npm.cmd run test:packages`（host 28/client 46 PASS）、`node packages/skill/bin/instantiate-skeleton.mjs check tasks/task-card-audit-update/task.md`（PASS，5 steps/5 checkboxes）。| 当前修订后的回归验证 | 事后补记；不倒填为原关单证据
