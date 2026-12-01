---
id: feat-a
title: 功能 A（等 B 的数据结构）
status: blocked
parent: root-platform
blocked-by: [feat-b]
spawns: []
created: 2026-11-10
updated: 2026-11-10
steps:
  entry: S1
  current: S1
  S1: {from: task, block: "等 feat-b 结构定稿", required: true, next: end}
---

# 功能 A（等 B 的数据结构）

## 目标与验收

一句话目标：基于 feat-b 的结构实现功能 A。

- [ ] A1 功能 A 可运行（证据：命令退出码）
- [ ] A2 使用 feat-b 结构（证据：引用文档路径）

## 已验证事实

- 2026-11-10 依赖 feat-b 的结构定稿（未完成）

## 关键决策

- 2026-11-10 | D1 阻塞等 feat-b：结构变了会返工；否决先写（返工风险高）

## 步骤清单

- [ ] S1 基于结构实现功能 A

## 下一步

feat-b 关单后：解阻塞检查 → 设 active → 开始 S1。

## Resume 指针

- 做到哪：未开始，等 feat-b
- 入口：feat-b 的 docs/schema.md
- 暂停原因：blocked（blocked-by: feat-b）

## 执行史

- 2026-11-10 10:10 | 开卡（子任务，blocked-by: feat-b）| 成功 | 本卡 + TASKS.md | —
