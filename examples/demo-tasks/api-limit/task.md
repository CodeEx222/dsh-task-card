---
id: api-limit
title: 接口限流（等登录页先合并）
status: blocked
category: feature
parent:
blocked-by: [login-page]
spawns: []
tags: [后端]
created: 2026-11-11
updated: 2026-11-11
steps:
  source:
  entry: S1
  current: S1
  S1: {from: task, block: "等 login-page 合并后取路由清单", next: S2, required: true}
  S2: {from: task, next: end, required: true}
---

# 接口限流（等登录页先合并）

## 目标与验收

一句话目标：对公开接口加限流，阈值可配置且不误伤正常用户。

- [ ] A1 限流中间件生效（证据：超阈请求返回 429 的测试用例）
- [ ] A2 阈值可配置且默认值有依据（证据：配置项 + 依据说明）

## 已验证事实

- 2026-11-11 现有路由清单依赖登录页路由（未合并前不完整）

## 关键决策

- 2026-11-11 | D1 等登录页合并再做：路由清单不全时限流会误伤新路由；
  被否决方案：先按旧清单上线（需要二次改动）

## 步骤清单

- [ ] S1 取完整路由清单（等 login-page 合并）
- [ ] S2 实现限流中间件并补测试

## 下一步

等 `login-page` 关单后：从总账解阻塞检查 → 取路由清单 → 进入 S2。

## Resume 指针

- 做到哪：未开工，被 login-page 阻塞
- 入口：login-page 关单后读本卡 → 路由清单
- 暂停原因：blocked（blocked-by: login-page）

## 执行史

- 2026-11-11 16:00 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-11 16:05 | 登记 blocked-by: login-page | 成功 | 本卡 + 总账 | —
