---
id: import-batch
title: 批量导入用户数据（全量 3 个文件）
status: active
category: ops
parent:
blocked-by: []
spawns: []
tags: [数据]
created: 2026-11-12
updated: 2026-11-12
steps:
  source: workflow-a@2722deeca85d
  entry: S1
  current: S4
  S1: {from: workflow-a, next: S2, required: true}
  S2: {branches: [{go: S3, if: 已有基线}, {go: S4, if: 无基线}], decided: D1, from: workflow-a, type: decision}
  S3: {from: workflow-a, next: S5, skip: D1}
  S4: {from: workflow-a, next: S5}
  S5: {body: [S6, S7], exit: S8, from: workflow-a, iter: 0/3, over: [batch-01.csv, batch-02.csv, batch-03.csv], type: loop}
  S6: {exhausted: S9, from: workflow-a, pass: S7, required: true, retry: 0/3}
  S7: {from: workflow-a}
  S8: {from: workflow-a, next: end, required: true}
  S9: {from: workflow-a, next: S8}
---

# 批量导入用户数据（全量 3 个文件）

## 目标与验收

一句话目标：把 3 个 CSV 文件的用户数据导入目标库，失败项进错误队列并有人工处理记录。

- [ ] A1 3 个文件全部入库或进错误队列（证据：导入日志 + 行数核对）
- [ ] A2 每个失败文件有失败原因记录（证据：错误队列导出）
- [ ] A3 汇总数字与源文件行数一致（证据：核对命令输出）

## 已验证事实

- 2026-11-12 文件清单共 3 个：batch-01.csv / batch-02.csv / batch-03.csv
- 2026-11-12 目标库为空（首次导入，无基线可对比）

## 关键决策

- 2026-11-12 | D1 选全量导入：首次导入无基线，增量比对无意义；否决增量 → S3 跳过（实例化时自动打 skip: D1）

## 步骤清单

- [x] S1 需求澄清：目标与验收
- [x] S2 选择导入方式（按基线判定）
- [ ] S3 已有基线 → 增量导入（跳过，D1）
- [ ] S4 无基线 → 全量导入（进行中）
- [ ] S5 批量处理（循环）
- [ ] S6 逐项校验（可重试 3 次）
- [ ] S7 逐项入库
- [ ] S8 生成汇总并交用户核对
- [ ] S9 人工处理校验失败项

## 下一步

S4 收尾：确认全量模式参数（目标表、批次大小），然后把 `current` 推进到 S5 开始第一轮校验。

## Resume 指针

- 做到哪：S1/S2 完成；S3 跳过；S4 进行中；S5 未开始
- 入口：`examples/demo-tasks/import-batch/task.md` + 实例化收据（执行史第 1 行）
- 暂停原因：无（进行中）

## 执行史

- 2026-11-12 10:00 | 实例化 workflow-a@2722deeca85d → S1–S9 | 成功 | 步骤清单 | —
- 2026-11-12 10:05 | S1→S2（D1 选无基线，S3 跳过）| 成功 | — | —
- 2026-11-12 10:20 | S2→S4（全量导入进行中）| 成功 | — | —
