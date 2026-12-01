---
id: login-page
title: 实现登录页（设计已定，待开发）
status: active
category: feature
parent:
blocked-by: []
spawns: []
tags: [前端]
priority: high
created: 2026-11-10
updated: 2026-11-12
steps:
  source:
  entry: S1
  current: S2
  S1: {from: task, next: S2, required: true}
  S2: {from: task, next: S3, required: true}
  S3: {from: task, next: end, required: true}
---

# 实现登录页（设计已定，待开发）

## 目标与验收

一句话目标：交付可用的登录页，支持账号密码与第三方登录两种入口。

- [x] A1 `npm test -- auth` 退出码 0（证据：2026-11-11 本地运行，退出码 0）
- [ ] A2 手动登录两种入口各成功一次（证据：截图/录屏路径）
- [ ] A3 未登录访问受保护路由被正确跳转（证据：E2E 用例名 + 结果）

## 已验证事实

- 2026-11-10 设计文档已定（docs/design/login.md，含两套入口流程）
- 2026-11-11 依赖库版本锁定（lockfile commit a1b2c3d）

## 关键决策

- 2026-11-10 | D1 先做账号密码、后接第三方：第三方回调需要联调环境，避免阻塞主流程；
  被否决方案：同时做两种入口（并行成本高，验收口径不清）

## 步骤清单

- [x] S1 按设计文档搭页面骨架
- [ ] S2 接入账号密码登录
- [ ] S3 接入第三方登录回调

## 下一步

在 `src/pages/login/` 接入账号密码表单提交，跑通 `npm test -- auth` 后记一条执行史。

## Resume 指针

- 做到哪：S1 已完成（页面骨架）；S2 未开始
- 入口：读 `docs/design/login.md` 的"入口一"节 → `src/pages/login/`
- 暂停原因：无（进行中）

## 执行史

- 2026-11-10 09:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-10 14:20 | S1 完成页面骨架 | 成功 | src/pages/login/index.tsx | commit b2c3d4e
- 2026-11-11 10:00 | A1 验证：auth 测试通过 | 成功 | — | 退出码 0
