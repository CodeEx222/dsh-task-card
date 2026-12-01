---
id: <issue-id>
title: <问题一句话：现象 + 期望>
status: active
parent: <当前里程碑卡 id，如 task-card-m2>
blocked-by: []
spawns: []
tags: [framework]
priority: high
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
steps:
  entry: S1
  current: S1
  S1: {from: framework-maintain, required: true, next: S2}
  S2: {from: framework-maintain, required: true, next: S3}
  S3: {from: framework-maintain, required: true, next: S4}
  S4: {from: framework-maintain, required: true, next: S5}
  S5: {from: framework-maintain, required: true, next: end}
---

# <问题一句话：现象 + 期望>

## 目标与验收

一句话目标：<复现该问题，修好并回归，留下证据>

- [ ] A1 复现证据（最小输入 + 实际输出 + 期望输出）
- [ ] A2 根因定位（哪一层/哪个文件；证据引用契约条目或代码位置）
- [ ] A3 修复（最小改动；不破坏既有规范与测试）
- [ ] A4 回归（全量测试 `npm test`；规则/行为变化时补盲判；改 skill 内容后已 `npm run skill:install`）
- [ ] A5 记录（执行史 5 段；里程碑卡问题清单已登记；关联问题/派生关系写明）

## 已验证事实

- <YYYY-MM-DD> <复现现象>（证据：<命令/输出摘录>）

## 关键决策

- <YYYY-MM-DD> | D1 <修复方案与理由；被否决方案及原因>

## 步骤清单

- [ ] S1 复现（最小输入、确认可重复）
- [ ] S2 定位与分级（P0/P1/P2；四层排除结论）
- [ ] S3 修复（最小改动、文件清单）
- [ ] S4 回归（测试/盲判/同步安装副本）
- [ ] S5 记录与收尾（执行史、里程碑清单、关单或 P2 留痕）

## 下一步

S1 第一动作：<拿到最小复现输入；记录命令与输出>

## Resume 指针

- 做到哪：<步骤 + 文件/位置>
- 入口：<恢复时第一动作 + 要读的文件>
- 暂停原因：无（进行中）

## 执行史

- <YYYY-MM-DD HH:mm> | skill 评估 | 已确认 | <tasksDir>/<id>/skill-eval.md | steps=<步骤指纹>
- <YYYY-MM-DD HH:mm> | 派生问题卡（来源：<用户报告/里程碑验收/盲判>；parent=<里程碑卡>）| 成功 | 本卡 + TASKS.md | —
