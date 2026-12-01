---
id: perf-tune
title: 首页性能调优（已暂停，等基线数据）
status: paused
category: perf
parent:
blocked-by: []
spawns: []
tags: [前端, 性能]
created: 2026-11-08
updated: 2026-11-10
steps:
  source:
  entry: S1
  current: S1
  S1: {from: task, block: "等监控基线数据", next: S2, required: true}
  S2: {from: task, next: S3, required: true}
  S3: {from: task, next: end}
---

# 首页性能调优（已暂停，等基线数据）

## 目标与验收

一句话目标：首页首屏 LCP 从 4.2s 降到 2.5s 以内，且不引入明显布局抖动。

- [ ] A1 LCP 实测 ≤2.5s（证据：Lighthouse 报告 + 原始 JSON）
- [ ] A2 CLS 不劣于 0.1（证据：同一次 Lighthouse 报告）
- [ ] A3 改动前后对比记录（证据：`docs/perf-before-after.md`）

## 已验证事实

- 2026-11-08 现场采集 LCP=4.2s（桌面机型，无缓存）

## 关键决策

- 2026-11-08 | D1 先补监控基线再动代码：没有稳定基线无法判断回归；
  被否决方案：直接上懒加载（可能掩盖真实瓶颈）

## 步骤清单

- [ ] S1 补齐监控基线（等数据）
- [ ] S2 定位瓶颈并按优先级改造
- [ ] S3 前后对比验收

## 下一步

恢复时先确认监控数据是否齐全；不全则继续等，不要把"猜的瓶颈"当结论。

## Resume 指针

- 做到哪：未开工，等基线
- 入口：`docs/perf-before-after.md` 模板
- 暂停原因：paused（等监控基线数据）

## 执行史

- 2026-11-08 10:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-10 15:00 | 暂停（基线数据未齐）| 成功 | 本卡 + 总账 | —
