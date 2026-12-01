---
id: feat-c
title: 功能 C（等外部审批）
status: blocked
parent: root-platform
blocked-by: []
blocked-reason: 等合规审批（外部条件，非任务依赖）
spawns: []
created: 2026-11-10
updated: 2026-11-11
steps:
  entry: S1
  current: S1
  S1: {from: task, block: "等合规审批", required: true, next: end}
---

# 功能 C（等外部审批）

## 目标与验收

一句话目标：审批通过后实现功能 C。

- [ ] A1 功能 C 实现（证据：命令退出码）

## 已验证事实

- 2026-11-11 审批申请已提交（工单已记录）

## 关键决策

- 2026-11-10 | D1 先等审批再动工：违规风险；否决先做（合规不允许）

## 步骤清单

- [ ] S1 实现功能 C

## 下一步

收到审批结果后：清 blocked-reason → 呈报用户 → 设 active。

## Resume 指针

- 做到哪：未开始，等外部审批
- 入口：审批工单记录
- 暂停原因：blocked（blocked-reason: 等合规审批）

## 执行史

- 2026-11-10 10:15 | 开卡（子任务，外部阻塞）| 成功 | 本卡 + TASKS.md | —
- 2026-11-11 09:00 | 登记 blocked-reason | 成功 | 本卡 + 总账 | —
