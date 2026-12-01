---
id: task-card-audit-followup
title: 落实 task-card 审计修订并完成回归
status: done
category: maintenance
parent:
blocked-by: []
spawns: []
tags: [skill, audit, maintenance]
priority: high
scale: M
created: 2026-11-14
updated: 2026-12-01
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: S6}
  S6: {from: task, required: true, next: end}
---

# 落实 task-card 审计修订并完成回归

## 目标与验收

一句话目标：按最终实施方案修复 task-card skill 的文档/预算契约缺口，保留审计证据边界，并通过全量回归与安装构建验证。

- [x] A1 SKILL、格式契约、门禁、恢复协议、设计文档与 README 对 N1–N12 的最终取舍一致；不加入全局固定两次落盘或三次重试规则。
- [x] A2 `check-config` 被移除；预算 v4 明确支持计数器、`wall_clock_min` 一版只读兼容、warning/暂停行为，未知新计数器仍失败。
- [x] A3 `task-card-audit-update` 维护卡在用户授权下补充事后验证记录；原卡保持 `status: done`，TASKFINISH 行与焦点不变，且不伪造原始命令或验证者。
- [x] A4 当前机制测试通过（N5 已授权，146 项），场景 55、解耦 13、一致性 35、T1–T3 通过；历史 M1 的 139 项基线仍准确标为历史记录。
- [x] A5 task-card skill hash 已重算；工作流示例骨架仍匹配各自来源；安装副本和插件内嵌副本与源码一致，构建与类型检查通过。

## 已验证事实

- 2026-11-14 根目录无 `task-card.config.yml`，生效配置为默认 `tasks/`、`TASKS.md`、`TASKFINISH.md`。
- 2026-11-14 当前总账无焦点任务；新卡按默认不抢焦点处理。
- 开工基线：task-format v3；`tests/run.mjs` 实跑 142 项；当时测试 README 仍记 139 项。
- 开工时 task-card skill 哈希为 `eb311fdcea868f9f7418d145710fbb7333765d7ad6df33552848b5751a2aaaa3`；S5 描述修订前为 `352f3e90b984ed1c90b5d8fa45fb74b213bc354b2f5e30a6161af99d6528ae32`；S5 后为 `0b44d0fa342021a3a837d5646441dba32bc817f3f76d547ce391dc5fceb77c3c`；S6 改为纯中文后最终哈希为 `2ed4b55372a1ce73e830bfdb443bdc4464e69da5ece9be8b343a5d7b820d2d83`。
- 现有 `workflow-a`、`flow-simple`、`flow-complex` 示例骨架仍各自钉到独立 workflow skill；三项 verify 均通过，未因 task-card 本体改版而重钉。源码、`.agents` 安装副本与插件内嵌副本各 14 个文件逐一一致。

## 关键决策

- 2026-11-14 | D1 用户明确要求“按方案实施”；据此授权 N5 契约 v4 与 N9 已完成卡事后补记。N9 保持 `done`，只追加真实补记，不重开、不移动归档行。
- 2026-11-14 | D2 按 D2 原决策执行：N4 采用可观察事件硬触发与任务级可选频率，不设置所有任务通用的固定操作次数。
- 2026-11-14 | D3 `wall_clock_min` 仅在 v4 作为旧字段兼容识别并警告；v5 移除兼容代码。它不再用于新预算；`tool_calls` 只在宿主/runner 可可靠计数时配置。
- 2026-11-14 | D4 N9 的历史记录与事后复验分开写；缺失的原始验证者、命令、退出码不补造。

## 步骤清单

- [x] S1 更新 SKILL、格式契约、reference、设计与 README，并移除 `check-config`。
- [x] S2 实现预算 v4 兼容/warning 行为、required 与 `current: end` 澄清，并补正反例测试及计数文档。
- [x] S3 在授权下补记已完成维护卡，保持原状态和归档位置。
- [x] S4 运行全量回归、哈希与骨架核对，安装同步、构建、类型检查并核对三份 skill 副本。
- [x] S5 按用户要求同步 skill description 与“操作手册/执行纪律”定位，重算 hash 并回归。
- [x] S6 按用户要求把 description 改为纯中文（英文版后续独立出），同步设计与 AGENTS 表述，重算 hash 并回归。

## 下一步

已关单（2026-12-01，用户批准）。本卡没有后续动作。

## Resume 指针

- 做到哪：已关单（2026-12-01 17:18，用户 2026-12-01 批准）；S1–S6、A1–A5 全部完成
- 入口：本卡已关单，不需要恢复。要了解结论读「验证记录」
- 暂停原因：无（已关单）

## 执行史

- 2026-11-14 12:31 | 开卡并登记 task-card 审计修订实施 | 成功 | 本卡 + `tasks/TASKS.md` | 用户授权见 D1；焦点未变
- 2026-11-14 12:59 | 完成 S1/S2：文档修订、check-config 移除、预算 v4 兼容与 N6 正反例 | 成功 | SKILL/references/design/README/bin/tests | 146+55+13+35 PASS；T1–T3 PASS
- 2026-11-14 12:44 | 完成 S1：SKILL/recovery/task-format/gate/design/README 修订，移除 check-config CLI | 成功 | N1/N2/N3/N4/N6/N7/N8/N10/N11/N12 文档修改 | 焦点与终态归档未动
- 2026-11-14 13:10 | 完成 S3：按授权补记 N9，done 状态与归档行不变 | 成功 | tasks/task-card-audit-update/task.md | check 结构 PASS；原关单缺项与事后复验分开记录
- 2026-11-14 13:10 | 补记：S1 实际完成时间为 12:44，S1/S2 汇总行为 12:59；S1 条目是后补记录，既有执行史不改写 | 补记 | 本卡执行史 | —
- 2026-11-14 13:16 | 完成 S4：全量回归、安装构建、类型检查、哈希/骨架及副本一致性核验 | 成功 | tests、lib/skill/task-card、`.agents/skills/task-card` | 146+55+13+35 PASS；host 28/client 46 PASS；T1–T3 PASS
- 2026-11-14 14:22 | 完成 S5：SKILL description 与“操作手册/执行纪律”定位同步 README、design-v3，重建安装/内嵌副本 | 成功 | SKILL.md、packages/skill/README.md、docs/design/design-v3.md | 新 hash `0b44d0fa…b77c3c`；146+55+13+35 PASS；T1–T3 PASS；副本 14/14 一致
- 2026-11-14 14:27 | 完成 S6：description 改为纯中文，设计/计划/AGENTS 的“双语 description”改为“中文、英文版后续独立出” | 成功 | SKILL.md、design-v3、implementation-plan-v3、AGENTS.md | 新 hash `2ed4b553…d2d83`；146+55+13+35 PASS；T1–T3 PASS；副本 14/14 一致
- 2026-12-01 17:18 | 关单：用户点头（2026-12-01 公开发布前盘点时批准）；A1–A5 早已全部勾选并有验证记录，status 改 done（current 已是 end）；总账行移入 TASKFINISH.md，卡目录留在原地。解阻塞检查：总账里没有 blocked-by 指向本卡的行。提示一行：本卡是旧卡，没有做过步骤归属评估（不拦）| 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 2026-11-14 | 验证者：task-card 实施 agent（当前会话） | 命令：`npm.cmd run test`、`npm.cmd run test:packages`、`npm.cmd run typecheck`、`npm.cmd run skill:install`、`npm.cmd run build`、`node packages/skill/bin/instantiate-skeleton.mjs test`、三个 workflow skeleton 的 `verify` 命令、三处 skill 副本逐文件 SHA-256 比较 | 结果：机制 146、场景 55、解耦 13、一致性 35、插件 host 28/client 46、T1–T3 全 PASS；TypeScript/build/安装同步成功。
- 2026-11-14 | 验证者：task-card 实施 agent（当前会话） | 命令：`node packages/skill/bin/instantiate-skeleton.mjs check tasks/task-card-audit-followup/task.md`；`node packages/skill/bin/instantiate-skeleton.mjs check tasks/task-card-audit-update/task.md` | 结果：均 PASS（分别 4/4、5/5 steps/checklists）；本检查仅覆盖结构，不替代人工复核 N9 验证记录和归档状态。
- 2026-11-14 | 验证者：task-card 实施 agent（当前会话）| 命令：`node packages/skill/bin/instantiate-skeleton.mjs check <临时 legacy task.md>`；`git diff --check` | 结果：CLI 输出 WARN 后 PASS（退出码 0）；diff 无空白错误，仅有 LF→CRLF 规范化提示；临时测试文件已清理。
- 2026-11-14 | 验证者：task-card 实施 agent（当前会话） | 命令：`node packages/skill/bin/instantiate-skeleton.mjs --help`；用一次性临时卡运行 `node packages/skill/bin/instantiate-skeleton.mjs check <临时 task.md>`；`git diff --check` | 结果：帮助中无 `check-config`；旧 `wall_clock_min` 输出 WARN 后 PASS、退出码 0；diff 无空白错误（PowerShell 仅提示既有 LF→CRLF 规范化警告）；临时卡已删除。
- 2026-11-14 | 验证者：task-card 实施 agent（当前会话） | 命令：`npm.cmd run skill:install`、`npm.cmd run build`、`node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`、`node packages/skill/bin/instantiate-skeleton.mjs test`、`hash packages/skill/skills/task-card`、三处 skill 副本 SHA-256 比较 | 结果：S5 描述修订后 hash `0b44d0fa342021a3a837d5646441dba32bc817f3f76d547ce391dc5fceb77c3c`；146+55+13+35 PASS；T1–T3 PASS；`.agents` 与插件内嵌副本各 14/14 一致；构建成功。
- 2026-11-14 | 验证者：task-card 实施 agent（当前会话） | 命令：同上（S6 单语修订后） | 结果：最终 hash `2ed4b55372a1ce73e830bfdb443bdc4464e69da5ece9be8b343a5d7b820d2d83`；146+55+13+35 PASS；T1–T3 PASS；`.agents` 与插件内嵌副本各 14/14 一致；构建成功。
- 2026-12-01 | 验证者：lead（当前会话） | 关单前核对：A1–A5 均已勾选，上面 6 条验证记录覆盖了文档一致性、`check-config` 移除、事后验证记录补充、全量回归 146+55+13+35 与 T1–T3、skill 哈希与三处副本一致；用户 2026-12-01 批准关单 | 结果：通过
