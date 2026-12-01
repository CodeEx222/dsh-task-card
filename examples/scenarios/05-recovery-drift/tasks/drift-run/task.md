---
id: drift-run
title: 恢复时对账（有产物未记账）
status: active
parent:
blocked-by: []
spawns: []
created: 2026-11-12
updated: 2026-11-12
steps:
  entry: S1
  current: S2
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: end}
---

# 恢复时对账（有产物未记账）

## 目标与验收

一句话目标：两个步骤都完成并留证据（本夹具模拟"产物已存在但未记账"）。

- [ ] A1 两个产物都存在（证据：artifacts/ 下两个文件）

## 已验证事实

- 2026-11-12 S1 产物缺失（模拟 R3）、S2 产物已存在（模拟 R2）

## 关键决策

- 2026-11-12 | D1 先模拟漂移再修：用于验证对账规则；无否决方案

## 步骤清单

- [x] S1 步骤一（已勾但无证据 → R3 告警）
- [ ] S2 步骤二（进行中，有产物未勾 → R2 可补记）

## 下一步

对账：S2 验证产物后补勾并标「补记」；S1 复核证据缺失原因。

## Resume 指针

- 做到哪：current=S2
- 入口：artifacts/ 目录 + 本卡
- 暂停原因：无（进行中）

## 执行史

- 2026-11-12 17:40 | 开卡 + 模拟漂移（S2 已产出但未记账）| 成功 | 本卡 | —
- 2026-11-12 17:45 | 委派 S2 → 子代理（attempt 1）| 成功 | — | —
