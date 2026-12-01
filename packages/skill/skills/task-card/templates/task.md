---
id: <task-id>
title: <白话一句话（做什么＋到哪了/等什么）>
status: active
category: feature          # 功能|修复|重构|文档|测试|调研|设计|运维|维护|性能|安全|发布（英文键）
parent:
blocked-by: []
spawns: []
tags: []
docs: []                    # 可选：推进前必读的项目文档（相对仓库根路径，如 plan/ROADMAP.md；见 task-format.md §2.4）
priority:
scale:
budget:                     # 可选；只在项目/用户设置软上限时填写，具体规则见 task-format.md §2.1
created: <YYYY-MM-DD>      # 实测系统日期
updated: <YYYY-MM-DD>
steps:
  entry: S1
  current: S1
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: <skill-name>, next: S3.1}          # 可选：这一步按别的 skill 的规范执行
  S3.1: {from: <skill-name>, next: S3.2} # 展开的子步骤；from 写 skill 名
  S3.2: {from: <skill-name>, next: end}  # 不需要嵌套时删掉 S3.1/S3.2，把 S3.next 改成 end
---

# <title>

## 目标与验收

一句话目标：<说不清什么算完成就不开卡>

- [ ] A1 <可公共观测的验收：命令+退出码 / 产物 / 测试结果>
- [ ] A2 <…>

## 已验证事实

- <YYYY-MM-DD> <断言>（证据：<命令/文件/链接>）

## 关键决策

- <YYYY-MM-DD> | D1 <决策：理由；被否决方案及原因>

## 步骤清单

- [ ] S1 <步骤>
- [ ] S2 <步骤>
- [ ] S3 按 <skill-name> 规范执行
  - [ ] S3.1 skill:<skill-name> <skill 内部步骤>
  - [ ] S3.2 skill:<skill-name> <skill 内部步骤>

## 下一步

<第一个具体动作：文件/命令级，可立即执行>

## Resume 指针

- 做到哪：<步骤 + 文件/位置>
- 预读：<docs 预读结果（整篇/摘要/缺失）；没有 docs 写"无预读文档">
- 入口：<恢复时第一动作 + 要读的文件>
- 暂停原因：<paused/blocked 时必填，否则写"无（进行中）">

## 执行史

- <YYYY-MM-DD HH:mm> | skill 评估 | 已确认 | <tasksDir>/<id>/skill-eval.md | steps=<步骤指纹>
- <YYYY-MM-DD HH:mm> | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + TASKS.md | —

## 验证记录

- [S1] 产物：<path> | 命令：<cmd> | exit=<code> | 验证人：<name>
