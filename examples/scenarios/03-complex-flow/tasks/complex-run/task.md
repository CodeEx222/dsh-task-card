---
id: complex-run
title: 按 flow-complex 跑批量处理（含分支/循环/重试）
status: active
parent:
blocked-by: []
spawns: []
created: 2026-11-12
updated: 2026-11-12
steps:
  source: flow-complex@ca13cb484266
  entry: S1
  current: S4
  S1: {from: flow-complex, next: S2, required: true}
  S2: {branches: [{go: S3, if: 已有基线}, {go: S4, if: 无基线}], decided: D1, from: flow-complex, type: decision}
  S3: {from: flow-complex, next: S5, skip: D1}
  S4: {from: flow-complex, next: S5}
  S5: {body: [S6, S7], exit: S8, from: flow-complex, iter: 0/2, over: [item-01, item-02], type: loop}
  S6: {exhausted: S9, from: flow-complex, pass: S7, required: true, retry: 0/2}
  S7: {from: flow-complex}
  S8: {from: flow-complex, next: end, required: true}
  S9: {from: flow-complex, next: S8}
---

# 按 flow-complex 跑批量处理（含分支/循环/重试）

## 目标与验收

一句话目标：2 个条目全部入库或进错误队列，且有逐项证据。

- [ ] A1 item-01 / item-02 各有处理结果（证据：结果表）
- [ ] A2 失败项有原因记录（证据：错误队列）

## 已验证事实

- 2026-11-12 实例化 flow-complex@ca13cb484266（S3 由分支决策跳过）
- 2026-11-12 两个条目清单：item-01、item-02

## 关键决策

- 2026-11-12 | D1 选无基线（全量模式）：首次执行，无可比数据；否决增量 → S3 skip

## 步骤清单

- [x] S1 准备：目标与验收
- [x] S2 选择模式（已有基线/无基线）
- [ ] S3 增量模式（跳过，D1）
- [ ] S4 全量模式（进行中）
- [ ] S5 批量处理（循环）
- [ ] S6 逐项校验（最多重试 2 次）
- [ ] S7 逐项入库
- [ ] S8 汇总
- [ ] S9 人工处理失败项

## 下一步

S4 收尾后进入 S5：对 item-01 执行校验（失败按 retry 规则处理）。

## Resume 指针

- 做到哪：S1/S2 完成，S3 跳过，S4 进行中
- 入口：本卡 steps + `items/` 目录
- 暂停原因：无（进行中）

## 执行史

- 2026-11-12 17:30 | 实例化 flow-complex@ca13cb484266 → S1–S9 | 成功 | 步骤清单 | —
- 2026-11-12 17:31 | S1→S2（D1 选无基线，S3 跳过）→ S4 | 成功 | — | —
