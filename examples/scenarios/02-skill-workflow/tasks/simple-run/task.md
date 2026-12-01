---
id: simple-run
title: 按 flow-simple 跑一遍（使用已有流程 skill）
status: active
parent:
blocked-by: []
spawns: []
created: 2026-11-12
updated: 2026-11-12
steps:
  source: flow-simple@f8193d3a3334
  entry: S1
  current: S1
  S1: {from: flow-simple, next: S2, required: true}
  S2: {from: flow-simple, next: end, required: true}
---

# 按 flow-simple 跑一遍（使用已有流程 skill）

## 目标与验收

一句话目标：按 flow-simple 的两个步骤完成一次示例处理。

- [ ] A1 文件清单产出（证据：清单文件路径）
- [ ] A2 每项处理有证据（证据：命令退出码或产物路径）

## 已验证事实

- 2026-11-12 已实例化 flow-simple@f8193d3a3334（一次性读取，此后只读实例）

## 关键决策

- 2026-11-12 | D1 用 flow-simple 作为流程：与本次工作形态一致；无否决方案

## 步骤清单

- [ ] S1 准备文件清单并确认范围
- [ ] S2 逐项处理并留证据

## 下一步

列出待处理文件清单（`files/` 下），确认范围后进入 S2。

## Resume 指针

- 做到哪：实例化完成，S1 未开始
- 入口：`files/` 目录 + 本卡 steps
- 暂停原因：无（进行中）

## 执行史

- 2026-11-12 17:25 | 实例化 flow-simple@f8193d3a3334 → S1–S2 | 成功 | 步骤清单 | —
