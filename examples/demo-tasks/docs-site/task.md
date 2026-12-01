---
id: docs-site
title: 搭建文档站（骨架搭好，等样式）
status: active
category: docs
parent:
blocked-by: []
spawns: []
tags: [文档站]
docs: [ROADMAP.md]
created: 2026-11-09
updated: 2026-11-12
steps:
  source:
  entry: S1
  current: S2
  S1: {from: task, next: S2, required: true}
  S2: {from: task, next: S3, required: true}
  S3: {from: task, next: end}
---

# 搭建文档站（骨架搭好，等样式）

## 目标与验收

一句话目标：文档站可访问、导航清晰、主题切换正常。

- [ ] A1 本地构建通过（证据：`npm run build:docs` 退出码 0）
- [ ] A2 三个核心页面可访问且导航正确（证据：截图路径）
- [ ] A3 深/浅主题切换无颜色失效（证据：两套截图）

## 已验证事实

- 2026-11-09 站点骨架已可本地启动（commit c3d4e5f）

## 关键决策

- 2026-11-09 | D1 用现有主题 token 而非自定义皮肤：跟随宿主主题，避免硬编码颜色；
  被否决方案：自定义配色（后续换主题成本高）

## 步骤清单

- [x] S1 搭站点骨架与导航
- [ ] S2 接入主题样式
- [ ] S3 三页面内容补齐并验收

## 下一步

S2：把主题 token 接进 `docs/.vitepress/theme/`，先跑通深/浅切换再补内容。

## Resume 指针

- 做到哪：S1 完成；S2 未开始
- 入口：`docs/.vitepress/theme/` + `docs/theme.md` 的 token 清单
- 暂停原因：无（进行中）

## 执行史

- 2026-11-09 11:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-09 16:00 | S1 完成站点骨架与导航 | 成功 | docs/ | commit c3d4e5f
