---
id: audit-cross-card-deps
title: "一致性检查把「依赖指向已归档任务」误报成未知任务，且重复报、不认多个依赖"
status: done
category: fix
parent:
blocked-by: []
spawns: []
tags: [framework, script]
priority: high
scale: S
created: 2026-11-25
updated: 2026-11-25
steps:
  entry: S1
  current: end
  S1: {from: framework-maintain, required: true, next: S1.1}
  S1.1: {from: framework-maintain, next: S2}
  S2: {from: framework-maintain, required: true, next: S2.1}
  S2.1: {from: framework-maintain, next: S3}
  S3: {from: framework-maintain, required: true, next: S3.1}
  S3.1: {from: framework-maintain, next: S4}
  S4: {from: framework-maintain, required: true, next: S4.1}
  S4.1: {from: framework-maintain, next: S5}
  S5: {from: framework-maintain, required: true, next: S5.1}
  S5.1: {from: framework-maintain, next: S6}
  S6: {from: framework-maintain, required: true, next: S6.1}
  S6.1: {from: framework-maintain, next: S7}
  S7: {from: framework-maintain, required: true, next: S7.1}
  S7.1: {from: framework-maintain, next: end}
---

# 一致性检查把「依赖指向已归档任务」误报成未知任务，且重复报、不认多个依赖

## 目标与验收

一句话目标：修好 `auditCrossCard` 的 blocked-by 检查——指向已归档任务不报、真正不存在的只报一次、多个依赖逐个查——并补正反例测试。

- [x] A1 复现证据：三个最小例子（指向已归档、指向真不存在、多个依赖）各记录实际输出与期望输出
- [x] A2 修复：删掉末尾那段重复且口径错的检查；`tests/run.mjs` 加三条正反例（指向归档不报、真不存在报一次、多个依赖逐个查）
- [x] A3 回归：`node tests/run.mjs`（164 项）、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs` 全过；全量 `check` 40 张卡 0 失败
- [x] A4 记录与收尾：执行史齐全；用户点头后关单

## 已验证事实

- 2026-11-25 复现（一手，`node -e` 调 `auditCrossCard`）：`blocked-by: [done-task]`（done-task 在归档表）→ 报 `a: blocked-by points to unknown task done-task`，误报。期望：不报（契约 §11.5 与函数前半段都写明依赖可以指向已归档任务）。
- 2026-11-25 复现：`blocked-by: [no-such]`（真正不存在）→ 报**两条**同样的 `unknown task no-such`。期望：报一条。
- 2026-11-25 复现：总账列 `blocked: 'b,c'`（两个依赖、都已完成）→ 报 `unknown task b,c`。期望：逐个解析、都不报。
- 2026-11-25 定位（读代码 2063–2082 行）：函数前半段（`for (const r of activeRows)` 里那段）已经正确处理了三种情况——解析逗号分隔、同时查 active 与 archived；末尾 2080–2082 行又用旧逻辑查了一遍 `!byId[r.blocked]`：把整串当 id、不看归档表、与前半段重复。误报与重复报都来自这一段。
- 2026-11-25 影响面：这个函数是导出的 helper，当前只有 `tests/run.mjs` 用到；看板（`packages/dsh-plugin`）不调用它，所以不影响界面。真实使用场景是把它当全仓一致性检查工具跑。

## 关键决策

- 2026-11-25 | D1 修复方案：删掉末尾 2080–2082 行的旧检查，保留前半段（已正确）；`tests/run.mjs` 补三条正反例。理由：两段查的是同一件事，保留正确的、删掉错的，最小改动。被否决：把末尾那段也改成"查 active+archived"——会与前半段重复报；只在文档里写明这个 helper 有边界——它是可被调用的检查函数，误报必须修。
- 2026-11-25 | D2 步骤归属评估（结论表 `skill-eval.md`）：8 个 skill 全评，`framework-maintain` 管整张卡，原 5 步都只是它七步里的一截，判重排——以七个阶段为主干，原 5 步降为子步骤；其余 7 个不适用。用户 2026-11-25 确认，三个问题都开卡。被否决：保留原 5 步只写 `from`（评估判重排）；P1 问题按 issue-card 派生子卡（当前没有进行中的里程碑卡，`parent` 留空）。
- 2026-11-25 | D3 盲判包不重建：本卡只改 `auditCrossCard`（导出 helper，盲判包的用例不覆盖它），行为变化由 `tests/run.mjs` 三条正反例盯着。被否决：按 P1 一律重建盲判包（成本与收益不匹配，且盲判测的是另一批行为）。

## 步骤清单

- [x] S1 收集与复现（按 framework-maintain 规范执行）
  - [x] S1.1 复现：三个最小例子（指向已归档、指向真不存在、多个依赖）各记录实际输出与期望输出
- [x] S2 定位层（按 framework-maintain 规范执行）
  - [x] S2.1 定位：读 2063–2082 行确认误报与重复报都来自末尾旧检查；前半段已正确处理
- [x] S3 分级（按 framework-maintain 规范执行）
  - [x] S3.1 分级：误报 + 重复报 → P1（阻断流程、契约与实现不一致）
- [x] S4 决定动作（按 framework-maintain 规范执行）
  - [x] S4.1 决定动作：确认 D1 修复方案；本卡是问题卡，`parent` 留空（当前没有进行中的里程碑卡）
- [x] S5 修复（按 framework-maintain 规范执行）
  - [x] S5.1 修复：删 2080–2082 行；补 `tests/run.mjs` 三条正反例
- [x] S6 回归（按 framework-maintain 规范执行）
  - [x] S6.1 回归：run / scenario / decouple / consistency 全过 + 全量 `check` 0 失败；盲判包不重建（D3）
- [x] S7 记录与收尾（按 framework-maintain 规范执行）
  - [x] S7.1 记录与收尾：执行史、验证记录；用户点头后关单

## 下一步

S1.1：对 `auditCrossCard` 跑三个最小例子，把实际输出记进「已验证事实」；然后读 2063–2082 行定位。

## Resume 指针

- 做到哪：S1.1 未开始（刚开卡）
- 预读：无预读文档
- 入口：按「下一步」做 S1.1；要读 `packages/skill/bin/instantiate-skeleton.mjs` 2063–2082 行
- 暂停原因：无（进行中）

## 执行史

- 2026-11-25 18:21 | skill 评估 | 已确认 | skill-eval.md | steps=35fbfc2bfa23
- 2026-11-25 18:21 | 实例化 framework-maintain@prose → S1–S7 | 成功 | 本卡步骤清单 | 草稿上重排（D2）：人工提取七阶段，用户 2026-11-25 确认；覆盖检查不适用
- 2026-11-25 18:22 | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + tasks/TASKS.md | —
- 2026-11-25 18:25 | S1.1–S4.1：三个最小例子确认误报/重复报/多依赖三种现象（已有的复现输出）；定位到末尾 2080–2082 行的旧检查；分级 P1；D1 方案确认，parent 留空 | 成功 | 本卡 | 证据：本卡「已验证事实」三条复现
- 2026-11-25 18:26 | S5.1：删 `instantiate-skeleton.mjs` 末尾 2080–2082 行的旧检查（保留前半段已正确的检查）；`tests/run.mjs` 加三条正反例（指向归档不报、真不存在只报一条、多依赖逐个查）| 成功 | packages/skill/bin/instantiate-skeleton.mjs、tests/run.mjs | `node tests/run.mjs` 164 项全过（原 161 + 3）
- 2026-11-25 18:28 | S6.1：机制 164 / 场景 55 / 解耦 13 / 一致性 40 全过；全量核对 40 张卡 0 失败；盲判包不重建（D3）| 成功 | 本卡 | 各测试脚本与 `.scratch/check-all.mjs`
- 2026-11-25 18:30 | S7.1：执行史与验证记录补齐；等用户点头关单 | 成功 | 本卡 | —
- 2026-11-25 18:52 | 关单：用户点头（2026-11-25 18:51 答复"按建议来, 改好后关单"）；A4、S7.1、S7 勾选，status 改 done，current 推到 end | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 覆盖检查不适用：本卡草稿上重排（`实例化 framework-maintain@prose`，人工提取七个阶段），没有骨架，做不了覆盖检查
- [S1, S1.1, S2, S2.1, S3, S3.1, S4, S4.1] 产物：tasks/audit-cross-card-deps/task.md | 证据：三个最小例子的复现输出、定位结论、分级与修复方案都记在本卡「已验证事实」与 D1 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/bin/instantiate-skeleton.mjs | 改动：删末尾 2080–2082 行的旧检查 | 验证人：lead
- [S5, S5.1] 产物：tests/run.mjs | 改动：加三条正反例 | 验证人：lead
- [S6, S6.1] 命令：node tests/run.mjs（164）/ scenario-suite（55）/ decouple（13）/ consistency（40）| exit=0；`.scratch/check-all.mjs`：40 张卡 0 失败、原有 8 条告警不变 | 验证人：lead
