---
id: db-survey
title: 调研数据库选型（对比 3 个候选）
status: active
category: research
parent:
blocked-by: []
spawns: []
tags: [数据库]
created: 2026-11-11
updated: 2026-11-12
steps:
  source:
  entry: S1
  current: S2
  S1: {from: task, next: S2, required: true}
  S2: {from: task, next: S3, required: true}
  S3: {from: task, next: end, required: true}
---

# 调研数据库选型（对比 3 个候选）

## 目标与验收

一句话目标：给出数据库选型建议，含 3 个候选的对比矩阵与推荐理由。

- [ ] A1 对比矩阵覆盖：许可、事务、运维成本、迁移成本（证据：`docs/db-matrix.md`）
- [ ] A2 推荐结论附可复验的压测数据（证据：脚本 + 原始输出）
- [ ] A3 结论经用户确认（证据：验证记录一行）

## 已验证事实

- 2026-11-11 候选范围已定（3 个），排除托管服务（合规要求）

## 关键决策

- 2026-11-11 | D1 先做定性矩阵与压测，不做 PoC 迁移：迁移成本可后补评估；
  被否决方案：三套全量 PoC（时间不允许）

## 步骤清单

- [x] S1 收集三候选的许可与运维成本
- [ ] S2 压测脚本与原始数据
- [ ] S3 写对比矩阵与推荐结论

## 下一步

S2：写 `scripts/bench.sh` 并对三候选各跑一轮，原始输出存 `bench-<candidate>.log`。

## Resume 指针

- 做到哪：S1 完成；S2 未开始
- 入口：`scripts/bench.sh` + `docs/db-matrix.md` 的候选表
- 暂停原因：无（进行中）

## 执行史

- 2026-11-11 15:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-12 09:30 | S1 完成（三候选许可/运维成本已收集）| 成功 | docs/db-matrix.md | —
- 2026-11-12 09:35 | 对账：S1 做完了没勾，补勾 | 补记 | 本卡 | 执行史 09:30 一行
