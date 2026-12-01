---
id: ci-setup
title: 接入 CI 检查
status: done
category: ops
parent:
blocked-by: []
spawns: []
tags: [持续集成]
created: 2026-11-02
updated: 2026-11-03
steps:
  source:
  entry: S1
  current: S3
  S1: {from: task, next: S2, required: true}
  S2: {from: task, next: S3, required: true}
  S3: {from: task, next: end, required: true}
---

# 接入 CI 检查

## 目标与验收

一句话目标：PR 上自动跑 lint 与单测，失败即红。

- [x] A1 PR 流水线可跑通（证据：PR #12 检查全绿）
- [x] A2 故意造错能被拦截（证据：PR #13 红）
- [x] A3 耗时记录在文档（证据：docs/ci.md）

## 已验证事实

- 2026-11-03 流水线稳定通过 5 次连续 PR（记录在 docs/ci.md）

## 关键决策

- 2026-11-02 | D1 先 lint + 单测，不加集成测试：集成环境未就绪；
  被否决方案：一次性接全（失败面大，难定位）

## 步骤清单

- [x] S1 写流水线配置
- [x] S2 造错验证拦截
- [x] S3 记录耗时与排查说明

## 下一步

（已关单，无）

## Resume 指针

- 做到哪：已完成
- 入口：无
- 暂停原因：done

## 执行史

- 2026-11-02 09:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-03 14:00 | S1–S3 完成，A1–A3 逐条验证 | 成功 | docs/ci.md | commit e5f6a7b
- 2026-11-03 15:00 | 关单（用户批准）| 成功 | TASKFINISH.md | commit e5f6a7b
