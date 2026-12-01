---
id: dictated-report
title: 写季度复盘报告（口述流程，无工作流 skill）
status: active
parent:
blocked-by: []
spawns: []
tags: [docs]
created: 2026-11-12
updated: 2026-11-12
steps:
  entry: S1
  current: S1
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: end}
---

# 写季度复盘报告（口述流程，无工作流 skill）

## 目标与验收

一句话目标：产出季度复盘报告初稿并交用户确认。

- [ ] A1 报告初稿包含 3 个季度指标（证据：docs/q-report.md）
- [ ] A2 用户确认可用（证据：验证记录）

## 已验证事实

- 2026-11-12 数据源与口径已由用户口述确认

## 关键决策

- 2026-11-12 | D1 口述流程直接落为步骤：收集数据→写初稿→用户评审；无正式流程 skill，不建骨架
  （用户原话："先拉数据，再写草稿，最后给我看"）

## 步骤清单

- [ ] S1 收集三个季度指标
- [ ] S2 写报告初稿
- [ ] S3 交用户评审

## 下一步

从数据源拉取 3 个季度指标，写入 `data/q-metrics.md`。

## Resume 指针

- 做到哪：未开始（刚开卡）
- 入口：用户口述的指标口径 + `data/`
- 暂停原因：无（进行中）

## 执行史

- 2026-11-12 17:20 | 开卡（口述流程落为 steps，无骨架）| 成功 | 本卡 + TASKS.md | —
