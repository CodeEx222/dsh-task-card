---
id: ui-flow-demo
title: 示例：复杂流程布局（看板预览用，可删）
status: cancelled
category: design
parent:
blocked-by: []
spawns: []
tags: [界面]
priority: low
created: 2026-11-13
updated: 2026-12-01
steps:
  entry: S1
  current: S6
  S1: {from: task, required: true, next: S2}
  S2: {from: task, type: decision, decided: D1,
       branches: [{if: 有历史数据, go: S3}, {if: 无历史数据, go: S4}]}
  S3: {from: task, next: S5}
  S4: {from: task, skip: D1, next: S5}
  S5: {from: task, type: loop, over: [批次 A, 批次 B, 批次 C], body: [S6, S7], exit: S9, iter: 1/3}
  S6: {from: task, type: decision, decided: D2,
       branches: [{if: 校验通过, go: S7}, {if: 校验失败, go: S8}]}
  S7: {from: task, retry: 1/3, pass: S9, exhausted: S10}
  S8: {from: task, skip: D2, next: S7}
  S9: {from: task, next: end}
  S10: {from: task, next: S9}
---

# 示例：复杂流程布局（看板预览用，可删）

## 目标与验收

一句话目标：用一张卡同时展示「条件分支 + 可数循环 + 重试 + 嵌套决策」，供看板流程弹层做视觉验收；验收后可直接删卡。

- [x] A1 卡能被看板解析且不产生结构告警（证据：`node packages/dsh-plugin/test/snapshot.mjs` / 面板无告警）
- [ ] A2 右上进度环悬停后，流程弹层能看出两层条件分支、循环体和重试出口（证据：用户截图）
- [ ] A3 删除本卡后看板恢复原状（证据：`git status` 仅本卡目录与总账行变化）

## 已验证事实

- 2026-11-13 本卡是**布局样本**，不是真实项目任务；`status: paused` 保证不抢焦点、不影响排序主路径。
- 2026-11-13 结构化字段覆盖：decision（S2/S6）、loop（S5）、skip（S4）、retry/pass/exhausted（S7）。

## 关键决策

- 2026-11-13 | D1 选「有历史数据」分支：样本优先展示已走路径；S4 用 `skip: D1` 保留未选分支的痕迹。
- 2026-11-13 | D2 第二层决策放在循环体内：用来检验流程弹层的嵌套竖线是否仍可读；S6 当前、S7/S8 为两条候选路径。

## 步骤清单

- [x] S1 准备样本数据
- [x] S2 选择是否走历史数据分支
- [x] S3 有历史数据：直接进入循环
- [ ] S4 无历史数据：被 D1 跳过
- [ ] S5 逐批处理（循环体 S6→S7，出口 S9）
- [ ] S6 循环体内校验（当前）
- [ ] S7 校验通过：重试计数与出口
- [ ] S8 校验失败：未选路径（skip D2）
- [ ] S9 循环结束
- [ ] S10 重试耗尽：转 S9

## 下一步

本卡已取消（2026-12-01，用户批准，发布前清理活跃任务）。A2/A3 不再做，卡目录保留作为看板流程弹层的布局样本。

## Resume 指针

- 做到哪：S1–S3 已完成；S4 按 D1 跳过；S5 起未做
- 入口：本卡 `task.md` 的 `steps:` 块与「步骤清单」；布局代码在 `packages/dsh-plugin/src/client/flow.tsx`
- 暂停原因：已取消，不再恢复

## 执行史

- 2026-11-13 12:10 | 新增复杂流程示例卡（decision/loop/retry 嵌套）| 成功 | 本卡 + tasks/TASKS.md | 用户 2026-11-13 要求“做个复杂示例看布局”
- 2026-12-01 23:20 | 用户批准取消（发布前清理）：从总账移除、写入归档表；A2/A3 不做，卡目录保留作示例 | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 归档行标 (cancelled)
