---
id: deploy-check
title: 部署前检查（等运维窗口回复）
status: blocked
category: ops
parent:
blocked-by: []
blocked-reason: 等运维窗口与回滚方案确认（外部条件，非任务依赖）
spawns: []
tags: [部署]
created: 2026-11-12
updated: 2026-11-12
steps:
  source:
  entry: S1
  current: S1
  S1: {from: task, block: "等运维窗口", next: S2, required: true}
  S2: {from: task, next: end, required: true}
---

# 部署前检查（等运维窗口回复）

## 目标与验收

一句话目标：部署前把检查清单逐项确认，避免带病上线。

- [ ] A1 检查清单逐项有结论（证据：`docs/deploy-checklist.md` 勾选 + 备注）
- [ ] A2 回滚步骤可执行且演练过一次（证据：演练记录）

## 已验证事实

- 2026-11-12 已提交运维窗口申请（工单号已记录在进度文件）

## 关键决策

- 2026-11-12 | D1 先做清单与回滚演练，不提前部署：窗口未确认前部署风险高；
  被否决方案：先灰度（缺少回滚演练，风险不可控）

## 步骤清单

- [ ] S1 清单逐项确认（等运维窗口）
- [ ] S2 回滚演练并记录

## 下一步

收到运维窗口回复后：清 `blocked-reason` → 呈报用户 → 进入 S1 逐项确认。

## Resume 指针

- 做到哪：未开工，外部阻塞中
- 入口：读 `docs/deploy-checklist.md`
- 暂停原因：blocked（blocked-reason: 等运维窗口）

## 执行史

- 2026-11-12 09:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-12 09:10 | 登记外部阻塞 blocked-reason | 成功 | 本卡 + 总账 | —
