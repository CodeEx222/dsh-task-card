---
id: archive-cancelled-marker
title: "取消的卡在归档表里没标 (cancelled)，契约 §5.2 有明文"
status: done
category: fix
parent:
blocked-by: []
spawns: []
tags: [framework, data]
priority: low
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

# 取消的卡在归档表里没标 (cancelled)，契约 §5.2 有明文

## 目标与验收

一句话目标：按契约把归档表里取消卡的完成日标上 `(cancelled)`，并确认仓库里没有别的取消卡漏标。

- [x] A1 全仓扫描：列出所有 `status: cancelled` 的卡，逐张核对它在 `TASKFINISH.md` 的完成日列
- [x] A2 修正：漏标的按契约 §5.2 补成 `<日期> (cancelled)`；核对后总数对上
- [x] A3 核对：改完 `check` 通过；全量 `check` 40 张卡 0 失败、告警数不变
- [x] A4 记录与收尾：执行史齐全；用户点头后关单

## 已验证事实

- 2026-11-25 发现（一手）：`tasks/TASKFINISH.md` 里 `task-card-m4` 的完成日是 `2026-11-13`，而它是一张 `status: cancelled` 的卡；契约 `task-format.md` §5.2 写「`cancelled` 在完成日列标 `(cancelled)`」。
- 2026-11-25 发现方式：关单后的全仓一致性检查（`auditCrossCard`）报 `task-card-m4: archived status done != card cancelled`，追下去发现归档链不解析 `(cancelled)` 标记，实际是归档行漏标。

## 关键决策

- 2026-11-25 | D1 修法：只改 `TASKFINISH.md` 里 m4 那一行（完成日列加 ` (cancelled)`）。不动归档链的解析逻辑（那是另一个问题，如果盘点发现别的取消卡也没标，再一起处理）。被否决：改归档链让它认 `(cancelled)` 之外别的写法——契约已经定义了唯一写法，应该按要求改数据，不是放宽检查。
- 2026-11-25 | D2 步骤归属评估（结论表 `skill-eval.md`）：8 个 skill 全评，`framework-maintain` 管整张卡，原 4 步都只是七步里的一截，判重排为七个阶段；其余 7 个不适用。评估人指出本问题按维护流程属 P2、可直接修不必开卡；用户 2026-11-25 明确要求三个问题都开卡，按用户指令开卡。被否决：按 P2 直接修不开卡（用户要开卡，也要验证新流程）。

## 步骤清单

- [x] S1 收集与复现（按 framework-maintain 规范执行）
  - [x] S1.1 扫描：找出所有取消卡，列出它们在归档表里的完成日写法
- [x] S2 定位层（按 framework-maintain 规范执行）
  - [x] S2.1 定位：确认漏标原因——契约 §5.2 有明文，归档链不解析 `(cancelled)` 标记是另一件事，另卡处理
- [x] S3 分级（按 framework-maintain 规范执行）
  - [x] S3.1 分级：数据/文档措辞 → P2；按用户要求开卡
- [x] S4 决定动作（按 framework-maintain 规范执行）
  - [x] S4.1 决定动作：用户 2026-11-25 要求三个问题都开卡；本卡按开卡处理（P2 本可直修）
- [x] S5 修复（按 framework-maintain 规范执行）
  - [x] S5.1 修正：m4 完成日补 ` (cancelled)`；扫描若发现别的取消卡漏标，一并补
- [x] S6 回归（按 framework-maintain 规范执行）
  - [x] S6.1 核对：对相关卡跑 `check`；全量核对 0 失败、告警数不变
- [x] S7 记录与收尾（按 framework-maintain 规范执行）
  - [x] S7.1 记录与收尾：执行史、验证记录；用户点头后关单

## 下一步

S1.1：用 `check` 或 grep 列出 `status: cancelled` 的卡，逐张看归档表完成日。

## Resume 指针

- 做到哪：S1.1 未开始（刚开卡）
- 预读：无预读文档
- 入口：按「下一步」做 S1.1
- 暂停原因：无（进行中）

## 执行史

- 2026-11-25 18:21 | skill 评估 | 已确认 | skill-eval.md | steps=802e10e0190b
- 2026-11-25 18:21 | 实例化 framework-maintain@prose → S1–S7 | 成功 | 本卡步骤清单 | 草稿上重排（D2）：人工提取七阶段，用户 2026-11-25 确认；覆盖检查不适用
- 2026-11-25 18:22 | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + tasks/TASKS.md | —
- 2026-11-25 18:25 | S1.1–S4.1：扫描取消卡（仓库里只有 `task-card-m4`；归档行完成日写的是 `2026-11-13`，缺 `(cancelled)`）；确认契约 §5.2 有明文，归档链不解析标记是另一件事；分级 P2；用户要开卡 | 成功 | 本卡 | 证据：全仓扫 `status: cancelled` 与归档表逐行对照
- 2026-11-25 18:26 | S5.1：`tasks/TASKFINISH.md` 的 m4 行完成日改为 `2026-11-13 (cancelled)`；只改这一行 | 成功 | tasks/TASKFINISH.md | —
- 2026-11-25 18:27 | S6.1：全量核对 40 张卡 0 失败；原有 8 条告警不变 | 成功 | 本卡 | `.scratch/check-all.mjs`
- 2026-11-25 18:30 | S7.1：执行史与验证记录补齐；等用户点头关单 | 成功 | 本卡 | —
- 2026-11-25 18:55 | 关单：用户点头（2026-11-25 18:51 答复"按建议来, 改好后关单"）；A4、S7.1、S7 勾选，status 改 done，current 推到 end | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 覆盖检查不适用：本卡草稿上重排（`实例化 framework-maintain@prose`，人工提取七个阶段），没有骨架，做不了覆盖检查
- [S1, S1.1, S2, S2.1, S3, S3.1, S4, S4.1] 产物：tasks/archive-cancelled-marker/task.md | 证据：取消卡扫描结果、漏标原因、P2 分级与开卡决定记在本卡「已验证事实」与 D1、D2 | 验证人：lead
- [S5, S5.1] 产物：tasks/TASKFINISH.md | 改动：m4 行完成日改成 `2026-11-13 (cancelled)` | 验证人：lead
- [S6, S6.1] 命令：`.scratch/check-all.mjs` | exit=0（40 张卡：通过 36 / 失败 1→修好后 0 / 旧格式跳过 3；原有 8 条告警不变）| 验证人：lead
