---
id: task-card-maint
title: 建立框架维护流程（维护 skill + 问题卡模板，作为自举入口）
status: done
category: maintenance
parent: task-card-m2
blocked-by: []
spawns: []
tags: [框架]
priority: high
created: 2026-11-12
updated: 2026-11-12
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 建立框架维护流程（维护 skill + 问题卡模板，作为自举入口）

## 目标与验收

一句话目标：用户随时说"框架维护：<问题>"，AI 能按固定流程（复现→定位→分级→修复→回归→同步→记录）处理，并把每个问题落成可关单的小卡。

- [ ] A1 `workflows/framework-maintain/SKILL.md` 存在且包含 7 步固定流程 + 分级规则 + 回归矩阵
- [ ] A2 `workflows/framework-maintain/templates/issue-card.md` 存在，按模板填好的卡能通过结构校验
- [ ] A3 `AGENTS.md` 的"自举运行"规则指向该 skill（含触发话术），维护流程有唯一入口
- [ ] A4 实战演练：用真实小问题（检查器对 skip 节点的报错文案）走完整流程，修复后全量测试通过
- [ ] A5 限制与升级条件写清楚（纯流程 skill、不建长期卡；何时升级为带骨架工作流）

## 已验证事实

- 2026-11-12 M1 已关单（盲判 13/13）；M2 已开卡（焦点 ★，`tasks/task-card-m2/`）
- 2026-11-12 skill 已装到 `.agents/skills/task-card`，同步命令 `npm run skill:install`
- 2026-11-12 盲判报告指出一处非行为性瑕疵：`check` 对 skip 节点的报错文案写成 "normal node"（契约未规定文案）`n- 2026-11-12 修复后实测：skip 节点缺 next 的报错为 "skip/waive node requires next"（证据：tests/repro-skip 复现卡 check 输出；已删除复现夹具）
- 2026-11-12 入口形态修正：源码在 `workflows/framework-maintain/`（git 内可 review），
  经 `scripts/install-local-skills.mjs` 安装为 `.agents/skills/framework-maintain`（技能名 framework-maintain）；
  实测 DSH 技能清单已出现该技能（自动加载，用户说「框架维护：…」即可触发）

## 关键决策

- 2026-11-12 | D1 **不建长期任务卡**：永久卡违反关单门禁与单焦点规则；长期性由"流程 skill + 每次派生小卡"承载；阶段汇总进里程碑卡验收项
- 2026-11-12 | D2 **先做纯流程 skill（无骨架）**：只写步骤与检查清单，M2 中实际使用；若重复次数足够多，再升级为带骨架的 workflow skill（届时顺带验证实例化）
- 2026-11-12 | D3 本卡 `parent: task-card-m2`（框架建设属于 M2 阶段），但**不抢 M2 焦点**（★ 仍归 M2）`n- 2026-11-12 | D4 首个实战问题按 P2 处理（文案措辞，不影响判定）：直接修 + 记执行史，不单独派生问题卡
- 2026-11-12 | D5 **源码与安装副本分离**：源码在 `workflows/framework-maintain/`（进 git、可 review）；安装副本在 `.agents/skills/framework-maintain/`（gitignore、由 `npm run skill:install` 生成）。否决"直接写在 .agents/skills"：该目录不入库，跨机器会丢，且与生成副本混淆

## 步骤清单

- [x] S1 写维护流程 skill（7 步 + 分级 + 回归矩阵）
- [x] S2 写问题卡模板（含验收项与记录要求）
- [x] S3 接入入口（AGENTS.md 指向 + 触发话术）+ 加模板结构测试
- [x] S4 实战演练（真实小问题：skip 节点文案 → 修复 → 回归）
- [x] S5 验收与关单（A1–A5 证据 + 用户点头）

## 下一步

S1 第一动作：写 `workflows/framework-maintain/SKILL.md`（7 步流程：复现/定位/分级/动作/修复/回归/记录），再写模板与 AGENTS 入口。

## Resume 指针

- 做到哪：S1–S4 完成；current=S5 待用户批准关单
- 入口：本卡 + `workflows/framework-maintain/`（SKILL.md + templates/issue-card.md 已建）
- 暂停原因：无（进行中）

## 验证记录`n`n- 2026-11-12 A1–A5 证据：SKILL.md 7 步 + 分级 + 回归矩阵；issue-card 模板经 tests/run.mjs 校验可生成合法卡；AGENTS 入口 + 一致性校验（139+55+13+35 全 PASS）；实战修复 skip 文案后全量回归通过；安装副本 `.agents/skills/framework-maintain` 已生成且本会话技能清单出现 framework-maintain`n- 2026-11-12 用户批准关单，本卡归档`n`n## 执行史

- 2026-11-12 18:35 | 开卡（过开卡门禁：id 唯一/目标一句话/A1–A5 可观测/5 步骤/注册总账；parent=M2、不抢焦点）| 成功 | 本卡 + tasks/TASKS.md | —
- 2026-11-12 18:36 | S1 写维护流程 skill（7 步：复现/定位/分级/动作/修复/回归/记录 + 分级表 + 回归矩阵 + 禁止事项）| 成功 | workflows/framework-maintain/SKILL.md | —
- 2026-11-12 18:36 | S2 写问题卡模板（A1–A5 验收 + 5 步骤 + 执行史 5 段）| 成功 | workflows/framework-maintain/templates/issue-card.md | —
- 2026-11-12 18:37 | S3 接入 AGENTS.md 触发话术 + tests 模板校验 + consistency 引用校验 | 成功 | AGENTS.md、tests/run.mjs、tests/consistency.mjs | —
- 2026-11-12 18:37 | S4 实战演练：修复 skip 节点文案（P2）→ 全量回归 139+55+13+33 全 PASS | 成功 | packages/skill/bin/instantiate-skeleton.mjs | —
- 2026-11-12 18:46 | 入口形态修正（用户指出应在技能目录）：新增 scripts/install-local-skills.mjs + 接进 npm run skill:install + SKILL.md 补 frontmatter；实测生成 .agents/skills/framework-maintain 且 DSH 技能清单出现 framework-maintain；回归 139+55+13+35 全 PASS | 成功 | scripts/、workflows/、package.json、AGENTS.md | —
