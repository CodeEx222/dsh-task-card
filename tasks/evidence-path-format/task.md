---
id: evidence-path-format
title: "证据行里产物路径后面加括号说明，检查把括号当路径、误报产物不存在"
status: done
category: fix
parent:
blocked-by: []
spawns: []
tags: [framework, contract, script]
priority: medium
scale: S
created: 2026-11-25
updated: 2026-11-25
steps:
  entry: S1
  current: end
  S1: {from: framework-maintain, required: true, next: S1.1}
  S1.1: {from: framework-maintain, next: S2}
  S2: {from: framework-maintain, required: true, next: S2.1}
  S2.1: {from: framework-maintain, next: S3}
  S3: {from: framework-maintain, required: true, next: S3.1}
  S3.1: {from: framework-maintain, next: S4}
  S4: {from: framework-maintain, required: true, next: S4.1}
  S4.1: {from: framework-maintain, next: S5}
  S5: {from: framework-maintain, required: true, next: S5.1}
  S5.1: {from: framework-maintain, next: S6}
  S6: {from: framework-maintain, required: true, next: S6.1}
  S6.1: {from: framework-maintain, next: S7}
  S7: {from: framework-maintain, required: true, next: S7.1}
  S7.1: {from: framework-maintain, next: end}
---

# 证据行里产物路径后面加括号说明，检查把括号当路径、误报产物不存在

## 目标与验收

一句话目标：让「产物路径后面加括号说明」这种常见写法不再被误报成「证据产物不存在」——规则写明写法、脚本容忍说明符——并补正反例。

- [x] A1 复现证据：三种写法（纯净路径、路径后带全角括号说明、路径后带中文逗号说明）跑 `check --strict`，记录实际输出与期望输出
- [x] A2 规则：`gate-rules.md` §2b 写清证据行里产物路径的边界（路径后面要加说明怎么写）
- [x] A3 脚本：`checkStageEvidence` 解析产物路径时把全角括号、全角逗号、分号当分隔符；补正反例（带说明不误报、真不存在仍报）
- [x] A4 回归：机制测试、场景、解耦、一致性、入口证据、步骤归属全过；全量 `check` 40 张卡 0 失败、告警数不变；按 P1 重建盲判包并交独立判卷（31/31 PASS）
- [x] A5 记录与收尾：执行史、验证记录；规则变更同步 `docs/design/design-v3.md`；用户点头后关单

## 已验证事实

- 2026-11-25 复现（一手）：卡上写 `- [S5.2 前置] 产物：tasks/step-skill-evaluation/trim-audit.md（第四节运行时开销）`，该文件存在，但 `check --strict` 报 `阶段步骤 S5.2 的证据产物不存在：tasks/step-skill-evaluation/trim-audit.md（第四节运行时开销）（按卡目录/项目根解析）`。
- 2026-11-25 定位（读代码 698–711 行）：`checkStageEvidence` 用 `/(?:产物|文件)\s*[:：]\s*([^\s|，,]+)/` 取路径，分隔符只有空白、竖线、全角逗号；全角括号 `（）` 不是分隔符，被当成路径的一部分。
- 2026-11-25 规则现状（读 `gate-rules.md` §2b）：只写了「证据行里不要留 `<...>` 占位符；占位符不算证据」，没写路径后面能不能加说明。
- 2026-11-25 发生频率（一手）：上一场会话与今天各犯一次同样的写法（`trim-audit.md（第四节运行时开销）`），两次都被判「证据产物不存在」。

## 关键决策

- 2026-11-25 | D1 修复方向：规则与脚本都改——规则写明「产物路径后面要加说明，用空格或全角括号隔开，说明不参与路径解析」；脚本把全角括号、全角逗号、分号也当分隔符。理由：这是常见写法（人自然会在路径后加说明），只写规则靠自觉不够（卡上两次同类错误）；只宽容不写规则，边界不清。被否决：只写规则不宽容脚本（下一份评估或下一张卡还会踩）；只宽容不写规则（路径本身含全角括号时解析会有歧义，要靠规则说清）。
- 2026-11-25 | D2 步骤归属评估（结论表 `skill-eval.md`）：8 个 skill 全评，`framework-maintain` 管整张卡，原 5 步都只是七步里的一截，判重排为七个阶段（其中「决定动作」是改门禁规则前要征得批准的阶段）；其余 7 个不适用。用户 2026-11-25 确认开卡并批准改 `gate-rules.md` §2b。被否决：保留原 5 步只写 `from`（评估判重排）。
- 2026-11-25 | D3 盲判包重建：本卡是 P1 且改规则 + 脚本行为，按维护流程重建盲判包并交独立判卷。被否决：不重建（规则或行为变化按流程 P0/P1 必须重建；本卡改的是证据解析，盲判包用例 25–31 涉及恢复摘要与结构核对，要确认是否覆盖阶段证据）。

## 步骤清单

- [x] S1 收集与复现（按 framework-maintain 规范执行）
  - [x] S1.1 复现：三种写法（纯净路径、全角括号说明、中文逗号说明）对照，记录实际输出与期望输出
- [x] S2 定位层（按 framework-maintain 规范执行）
  - [x] S2.1 定位：解析正则 `[^\s|，,]+` + 规则 §2b 没写路径边界
- [x] S3 分级（按 framework-maintain 规范执行）
  - [x] S3.1 分级：误报 → P1
- [x] S4 决定动作（按 framework-maintain 规范执行）
  - [x] S4.1 决定动作：改 `gate-rules.md` §2b 属门禁规则变更，用户 2026-11-25 已批准；确认 D1 方向（规则 + 正则容错）
- [x] S5 修复（按 framework-maintain 规范执行）
  - [x] S5.1 修复：规则补一句；正则补全角分隔符；补正反例；改 skill 内容后同步已安装副本
- [x] S6 回归（按 framework-maintain 规范执行）
  - [x] S6.1 回归：全部测试脚本 + 全量 `check`；按 P1 重建盲判包并交独立判卷（D3）
- [x] S7 记录与收尾（按 framework-maintain 规范执行）
  - [x] S7.1 记录与收尾：执行史、验证记录；规则变更同步 `docs/design/design-v3.md`；用户点头后关单

## 下一步

S1.1：在临时卡上造三种证据行，跑 `check --strict` 对照；然后读 698–711 行确认正则。

## Resume 指针

- 做到哪：S1.1 未开始（刚开卡）
- 预读：无预读文档
- 入口：按「下一步」做 S1.1
- 暂停原因：无（进行中）

## 执行史

- 2026-11-25 18:21 | skill 评估 | 已确认 | skill-eval.md | steps=c8ab5096337b
- 2026-11-25 18:21 | 实例化 framework-maintain@prose → S1–S7 | 成功 | 本卡步骤清单 | 草稿上重排（D2）：人工提取七阶段，用户 2026-11-25 确认；覆盖检查不适用
- 2026-11-25 18:22 | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + tasks/TASKS.md | —
- 2026-11-25 18:25 | S1.1–S4.1：三种写法复现确认（纯净路径通过、全角括号说明误报、中文逗号说明通过）；定位到正则 `[^\s|，,]+` 与规则 §2b 的缺口；分级 P1；用户批准改门禁规则、D1 方向确认 | 成功 | 本卡 | 证据：本卡「已验证事实」
- 2026-11-25 18:26 | S5.1：`gate-rules.md` §2b 加第 6 条（产物路径后加说明的写法）；`checkStageEvidence` 正则加全角分号与全角括号分隔符；`tests/skill-eval.mjs` 加三条用例（全角括号说明不误报、分号说明不误报、带说明但路径不存在仍报）| 成功 | packages/skill/skills/task-card/references/gate-rules.md、packages/skill/bin/instantiate-skeleton.mjs、tests/skill-eval.mjs | `node tests/skill-eval.mjs` 163 项全过（原 160 + 3）
- 2026-11-25 18:28 | 同步已安装副本与看板内置副本、重建看板 | 成功 | .agents/skills/task-card/、packages/dsh-plugin/lib/ | 待判卷回来后一起核哈希
- 2026-11-25 18:29 | 重建盲判包（31 个用例）并派独立判卷 → blind-judge-5（attempt 1）| 完成 | tasks/evidence-path-format/blind-judge-5.md | 回执 18:49：PASS 31 / FAIL 0 / UNDECIDED 0；两处措辞观察（26 号告警表述、24 号兜底）不影响判定
- 2026-11-25 18:50 | S6.1 完成：全量回归 9 个脚本全过、全量 check 40 张卡 0 失败；盲判 31/31 PASS | 成功 | 本卡 | 证据：验证记录
- 2026-11-25 18:50 | S7.1 记录与收尾：规则变更已同步 `docs/design/design-v3.md` 第十三节 §12；等用户点头关单 | 成功 | 本卡、docs/design/design-v3.md | —
- 2026-11-25 18:55 | 关单：用户点头（2026-11-25 18:51 答复"按建议来, 改好后关单"）；A5、S7.1、S7 勾选，status 改 done，current 推到 end | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 覆盖检查不适用：本卡草稿上重排（`实例化 framework-maintain@prose`，人工提取七个阶段），没有骨架，做不了覆盖检查
- [S1, S1.1, S2, S2.1, S3, S3.1, S4, S4.1] 产物：tasks/evidence-path-format/task.md | 证据：三种写法复现、正则与规则缺口、P1 分级、用户批准改门禁规则，都记在本卡「已验证事实」与 D1、D2 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/references/gate-rules.md | 改动：§2b 加第 6 条（产物路径后加说明的写法）| 验证人：lead
- [S5, S5.1] 产物：packages/skill/bin/instantiate-skeleton.mjs | 改动：`checkStageEvidence` 的路径正则加全角括号/分号分隔符 | 验证人：lead
- [S5, S5.1] 产物：tests/skill-eval.mjs | 改动：加三条正反例 | 验证人：lead
- [S6, S6.1] 命令：node tests/skill-eval.mjs | exit=0（163 项）；盲判 report：`blind-judge-5.md` | 判定：31/31 PASS | 验证人：lead
- [S7.1] 产物：docs/design/design-v3.md | 改动：第十三节 §12 补证据行路径说明 | 验证人：lead
