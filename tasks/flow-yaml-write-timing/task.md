---
id: flow-yaml-write-timing
title: "flow.yaml 开卡时写不写、由谁写：几处文档说法不一，统一成一个"
status: done
category: fix
parent:
blocked-by: [step-skill-evaluation]
spawns: []
tags: [framework, contract]
docs: [docs/design/design-v3.md]
priority: medium
scale: S
created: 2026-11-25
updated: 2026-11-25
steps:
  entry: S1
  current: end
  S1: {from: framework-maintain, required: true, next: S1.1}
  S1.1: {from: framework-maintain, next: S2}
  S2: {from: framework-maintain, next: S2.1}
  S2.1: {from: framework-maintain, next: S3}
  S3: {from: framework-maintain, next: S3.1}
  S3.1: {from: framework-maintain, next: S4}
  S4: {from: framework-maintain, next: S4.1}
  S4.1: {from: framework-maintain, next: S5}
  S5: {from: framework-maintain, next: S5.1}
  S5.1: {from: framework-maintain, next: S6}
  S6: {from: framework-maintain, next: S6.1}
  S6.1: {from: framework-maintain, next: S7}
  S7: {from: framework-maintain, next: S7.1}
  S7.1: {from: framework-maintain, next: end}
---

# flow.yaml 开卡时写不写、由谁写：几处文档说法不一，统一成一个

## 目标与验收

一句话目标：把"flow.yaml 什么时候写、由谁写"在契约、skill 说明、集成补丁、设计文档里的不同说法对齐成一个经用户确认的答案，并保证测试通过、已安装副本同步。

- [x] A1 对照表：每处说法各摘一句原文并标文件与行号，列明"谁写、何时写"的差异（产物：卡目录 `flow-yaml-statements.md`）
- [x] A2 用户裁决有记录：以哪种说法为准、定哪一级（P0/P1/P2），写在「关键决策」
- [x] A3 修复落地：契约、`SKILL.md`、`integrations/state-patch.md`、`workflows.md`、`docs/design/design-v3.md` 五处说法一致（逐处 grep 关键句核对）；动了契约语义就升版本号并写变更记录
- [x] A4 回归：`node tests/run.mjs`、`scenario-suite.mjs`、`decouple.mjs`、`consistency.mjs`、`entry-evidence.mjs`、`skill-eval.mjs`、`integration-map.mjs` 全过，全量 `check` 0 失败；已安装副本与看板内置副本同源码哈希一致
- [x] A5 记录与收尾：执行史齐全；用户点头后关单

## 已验证事实

- 2026-12-01 S1.1 实测（一手，逐处摘原文见卡目录 `flow-yaml-statements.md`）：五处说法归成四类——①`SKILL.md` 第 89 行、②`state-patch.md` 第 34 行写「开卡阶段不写 `flow.yaml`」；③`state-patch.md` 第 83–84 行写「先输出阶段清单（此时不写）→ 阶段步骤实例化完成后**再写** `flow.yaml`」；④`state-patch.md` 第 47 行、⑤`task-format.md` 第 473 行、⑥`workflows.md` 第 26 行、⑦`design-v3.md` 第 254 行写「`flow.yaml` 由项目适配层**或执行该工作流的 agent 在实例化前写**」（⑦还自称「唯一定义、不得另作解释」）；⑧`design-v3.md` 第 555 行动作表写「实例化 →（**可选**）项目侧写 `flow.yaml`」。冲突有两处：开卡阶段写不写（①②对⑧）；相对实例化是之前还是之后（④⑤⑥⑦ 对 ③⑧）。
- 2026-12-01 S2.1 四层定位结论（一手）：①规则/契约层——`task-format.md` §6 第 473 行与 ④ 同句（实例化前写），§12 校验清单要求「`flow.yaml` 的 `current_stage` 若写成步骤 id 必须存在于 `steps`」；②skill 文案层——`SKILL.md` 第 89 行、`state-patch.md` 第 34/47/83–84 行、`workflows.md` 第 26 行，同一份说明里就同时有「开卡阶段不写」「实例化前写」「实例化完成后写」三种；③脚本实现层——`packages/skill/bin/instantiate-skeleton.mjs` **只读不写** `flow.yaml`（`checkFlowYaml` 只做形状与 `current_stage` 绑定校验，全文没有写 `flow.yaml` 的代码），所以「谁写、何时写」纯属流程约定，脚本不强制；④示例/夹具/文档层——`examples` 下 4 个 `flow.yaml`（`docs-site`、`import-batch`、`simple-run`、`complex-run`）是手工提交的静态文件，没有记录写入方；`design-v3.md` 第 254 行自称唯一定义、第 555 行又给了相反顺序。
- 2026-12-01 修复后复核（一手）：源码文档里「实例化前写」已清零（剩下的命中只在契约变更记录、本卡历史记录与复审报告这些历史原文里）；五处文档都写明「开卡阶段不写 + 阶段步骤实例化完成之后写」。全量回归九套全过（一致性测试 40 → 41，新增「五处口径一致」断言）；三处 skill 副本 21 个文件逐文件哈希一致（含 bin 脚本）；看板已重建。
- 2026-12-01 关键约束（据此判自洽性）：`check` 要求 `current_stage` 若写成步骤 id 必须在 `steps` 里（证据：脚本第 662–670 行）——若照「实例化前写」还同时写了 `current_stage`，实例化完成前校验会报「`current_stage` 不是 steps 中的步骤」；若写 `flow.yaml` 时不写 `current_stage`（该字段可选），则不冲突。这是判断两种说法哪条能落地的关键。
- 2026-11-25 开卡时已知五处说法不一（证据：2026-11-25 grep 输出）：`packages/skill/skills/task-card/SKILL.md` 第 89 行与 `packages/skill/skills/task-card/integrations/state-patch.md` 第 34 行写"开卡阶段不写 `flow.yaml`"；契约 `packages/skill/skills/task-card/references/task-format.md` 第 473 行、`packages/skill/skills/task-card/references/workflows.md` 第 26 行、`docs/design/design-v3.md` 第 253 行写"执行该工作流的 agent 在实例化前写"；`docs/design/design-v3.md` 第 554 行写"实例化 →（可选）项目侧写 flow.yaml"。

## 关键决策

- 2026-12-01 | D2 用户裁决（2026-12-01，S3.1）：五处说法统一为「**开卡阶段不写 `flow.yaml`；阶段步骤实例化完成之后写**」——写的人是项目适配层，项目无适配层时是执行该工作流的 agent；task-card 只读不写。理由：`check` 要求 `current_stage` 若写成步骤 id 必须在 `steps` 里（脚本第 662–670 行），「实例化之后写」才能一次写对；「实例化前写」得规定先不写这个可选字段、实例化后再补，多一步。被否决：以设计文档 ⑦「实例化前写」为准（要额外规定两段式写法）；按写的人分角色规定（适配层前、agent 后——多一层特例，说明里更难写清楚）。
- 2026-12-01 | D3 定级 P1（用户 2026-12-01 定）：它让契约/设计文档与实现（`check` 对 `current_stage` 的约束）对不上，照「实例化前写」并写 `current_stage` 的人写完会校验失败，属「契约与实现不一致」。修法只统一文档口径、不动脚本语义。被否决：定 P2（纯措辞不准确——这条会导致照做的人踩到校验失败）。
- 2026-12-01 | D4 契约升 v4.4、补丁升 `patch-version` 0.2：`flow.yaml` 写入时机属契约 §6 的语义（改了说法），按纪律升版本并写变更记录；补丁内容变了要升 `patch-version`，项目里的旧副本才会收到重装提示（只提示、不自动改）。被否决：不动版本号（纪律要求语义变更升版；补丁不升版则旧副本收不到提示）。
- 2026-12-01 | D5 补一条防回归断言（`tests/consistency.mjs`）：五处文档必须同时含「实例化完成之后」，防止以后又改回某一处。被否决：只靠这次 grep（下次有人改一处就重新分叉，正是这次问题的成因）。
- 2026-11-25 | D1 步骤归属评估（结论表 `skill-eval.md`）：评了 8 个 skill，适用 1 个。`framework-maintain` 管整张卡；草稿原六步每一步都只是它七步中的一截，六步合起来才是一次完整的框架维护，判重排——以它的七个阶段为主干，原六步归到对应阶段下（现在是 S1.1、S2.1、S3.1、S5.1、S6.1、S7.1），`from` 都写 `framework-maintain`，阶段步骤的文案带 `skill:framework-maintain ` 前缀。其余 7 个不适用；`dsh-doc` 的边界：回归一步里的"重建看板"只是跑仓库自己的构建脚本。用户 2026-11-25 审核：确认，并裁定两点——原 S3（分级与决定）整体归到「分级（决定动作）」；「决定动作」阶段单列，补一步核对（S4.1）。偏离：本卡是独立卡（`parent` 留空），`framework-maintain` 正文"按 P0/P1 派生问题卡（parent 填当前里程碑卡）"在本卡没有对象，由 S4.1 核对后呈报。被否决：把原 S3 拆成两截（要改原有一步的文案）；「决定动作」不单列、只记一条偏离（用户要单列）。

## 步骤清单

- [x] S1 skill:framework-maintain 收集与复现
  - [x] S1.1 复现：把五处说法各摘一句原文（文件与行号），列成对照表存卡目录 `flow-yaml-statements.md`，标明差异在谁写、何时写
- [x] S2 skill:framework-maintain 定位层
  - [x] S2.1 定位：查实际行为，示例里带 `flow.yaml` 的卡是谁在何时写的、`instantiate` 命令写不写它；契约、skill 文案、脚本、示例文档四层各记结论
- [x] S3 skill:framework-maintain 分级（决定动作）
  - [x] S3.1 分级与决定：呈报用户裁决以哪种说法为准、定 P 级；要改契约先获批准
- [x] S4 skill:framework-maintain 决定动作
  - [x] S4.1 核对：按定下的 P 级核对本卡做法与正文一致（P2 直接修并记执行史；P0/P1 确认已有独立卡、parent 留空由用户确认），有出入先呈报
- [x] S5 skill:framework-maintain 修复
  - [x] S5.1 修复：按裁决改，先契约（语义有变则升版本号、写变更记录），再 `SKILL.md`、`integrations/state-patch.md`、`workflows.md`、`docs/design/design-v3.md`
- [x] S6 skill:framework-maintain 回归
  - [x] S6.1 回归：七个测试脚本与全量 `check`；同步已安装副本、重建看板；规则有变则重新出盲判包交独立判卷
- [x] S7 skill:framework-maintain 记录与收尾
  - [x] S7.1 记录与收尾：执行史与 `docs/design/design-v3.md` 同步；用户点头后关单

## 下一步

已关单（2026-12-01，用户点头）。本卡没有后续动作。总账里只剩公开发布卡与示例卡。

## Resume 指针

- 做到哪：已关单（2026-12-01 17:47，用户点头）；S1–S7 及其子步骤与 A1–A5 全部完成
- 预读：`docs/design/design-v3.md`（开卡时未预读，S1.1 开工时按 `recovery.md` §1.1 预读）
- 入口：本卡已关单，不需要恢复。要了解结论读「关键决策」与卡目录 `flow-yaml-statements.md`、`blind-judge-7.md`
- 等用户：无
- 暂停原因：无（已关单）

## 执行史

- 2026-11-25 12:10 | 草稿：任务所有者按自己的判断写了六步，`from` 全填 `framework-maintain`，放在 `tasks/.drafts/`，不落盘 | 成功 | — | 结构核对通过
- 2026-11-25 12:10 | 评估派发 → skill-evaluator（attempt 1）| — | — | —
- 2026-11-25 12:35 | skill 评估 | 已确认 | skill-eval.md | steps=0d346bc0b9ce
- 2026-11-25 12:35 | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + TASKS.md | —
- 2026-11-25 12:36 | 实例化 framework-maintain@prose → S1–S7 | 补记 | 本卡步骤清单 | 草稿上重排（D1）：人工提取七个阶段步骤，用户 2026-11-25 确认；S1 的 required 是人工判断（收集与复现必走）。落盘时漏了这张收据，落盘后补记
- 2026-11-25 17:45 | `step-skill-evaluation` 完成，解阻塞 | 成功 | 本卡 | 总账里本卡的 blocked-by 只指向它；本卡的 status 本来就是 active，现在可以开工（关单时的解阻塞检查，呈报用户）
- 2026-12-01 17:30 | S3.1–S4.1：呈报两种说法与 P 级，用户裁决「实例化之后写、开卡阶段不写、P1」（D2、D3）；按 P1 核对本卡做法与维护流程正文一致（独立卡、parent 留空已由用户裁定）| 成功 | 本卡 | 用户 2026-12-01 的答复
- 2026-12-01 17:30 | S5.1：同意六处文档口径——`task-format.md` §6（含版本升 v4.4 与变更记录）、`workflows.md` §2、`design-v3.md` §3.5 唯一定义与 §4.3 动作表与遗留问题一条、`state-patch.md`（两处说明 + patch-version 0.2）、`SKILL.md` 动作说明；`tests/consistency.mjs` 加一条「五处口径一致」断言（D5）| 成功 | 见「验证记录」 | 源码里「实例化前写」清零
- 2026-12-01 17:23 | S1.1–S2.1：逐处摘原文做成对照表 `flow-yaml-statements.md`（五处归四类、两处冲突）；四层定位结论记入「已验证事实」；确认脚本只读不写 `flow.yaml`，分歧纯在文档与流程约定 | 成功 | 本卡、tasks/flow-yaml-write-timing/flow-yaml-statements.md | 证据：git grep 与逐文件行号摘录

- 2026-12-01 17:44 | S7.1：设计文档遗留问题一条已补现状（已随实施提交）、CHANGELOG 与测试说明同步、契约 v4.4 与补丁 0.2 已入库 | 成功 | 见「验证记录」 | 实施提交 29a87e2
- 2026-12-01 17:47 | 关单：用户点头（17:44 选择「关单并提交」）；A5、S7.1、S7 勾选，status 改 done，current 推到 end；总账行移入 TASKFINISH.md，卡目录留在原地。解阻塞检查：总账里没有 blocked-by 指向本卡的行 | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复

## 验证记录

- 覆盖检查不适用：本卡的阶段步骤是 prose 实例化（人工提取，见 D1），没有骨架，做不了覆盖检查
- [S2, S2.1] 产物：tasks/flow-yaml-write-timing/flow-yaml-statements.md | 证据：四层定位结论记在「已验证事实」 | 验证人：lead
- [S3, S3.1, S4, S4.1] 用户：已点头（2026-12-01 裁决实例化之后写、开卡阶段不写、P1）| 验证人：lead
- [S5, S5.1] 命令：git --no-pager grep -n -I '实例化前写' | 结果：源码文档零命中（只剩变更记录、本卡历史记录与复审报告）| 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/references/task-format.md | 改动：§6 写入者与时机、版本 v4.4、变更记录一行 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/references/workflows.md | 改动：§2 写入者与时机 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/integrations/state-patch.md | 改动：两处说明 + patch-version 0.2 | 验证人：lead
- [S5, S5.1] 产物：docs/design/design-v3.md | 改动：§3.5 唯一定义、§4.3 动作表、遗留问题一条 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/SKILL.md | 改动：动作说明里 flow.yaml 写入时机一句 | 验证人：lead
- 2026-12-01 17:41 | S6.1：回归——九套测试全过（一致性 40 → 41）、哈希向量 T1–T3、三处 skill 副本 21 个文件哈希一致、全量 42 张卡 0 失败且原有 8 条告警不变、看板已重建；盲判包重建成 33 个用例交独立判卷 blind-judge-7（attempt 1），回执 PASS 33 / FAIL 0 / UNDECIDED 0（判卷人另核了 22 号：阶段证据不以 `flow.yaml` 为前提，与 §6 写入时机口径无冲突）| 成功 | tasks/flow-yaml-write-timing/blind-judge-7.md | 判卷人只写了这一个文件，未改包内文件
- 2026-12-01 17:32 | S5.1 补充：复查时又抓到一处时序不一致——`state-patch.md` §12 场景表 N2 写「L2 skill 启动时写 flow.yaml……卡内步骤由所有者会话实例化」，把写放在了实例化之前；已改为「先输出阶段计划→所有者会话实例化完成→再写 flow.yaml→出启动收据三件套」。CHANGELOG 增「变更」一条（契约 v4.4、补丁 0.2、一致性断言）。再同步副本（21 个文件哈希一致）并重建看板 | 成功 | packages/skill/skills/task-card/integrations/state-patch.md、CHANGELOG.md | 一致性 41 项全过
- [S5, S5.1] 命令：node tests/consistency.mjs | exit=0（41 项，含新增「flow.yaml 写入时机：五处文档口径一致」）| 验证人：lead
- [S6, S6.1, A4] 命令：node .scratch/run-tests-quiet.mjs（不入库的一次性脚本，九套测试）| exit=0（机制 164 / 场景 55 / 解耦 13 / 一致性 41 / 入口证据 14 / 步骤归属 168 / 集成映射 21 / 看板自检 33 / 快照 49）| 验证人：lead
- [S6, S6.1, A4] 命令：node packages/skill/bin/instantiate-skeleton.mjs test | exit=0（哈希向量 T1–T3）| 验证人：lead
- [S6, S6.1, A4] 命令：node .scratch/compare-skill-copies.mjs（不入库的一次性脚本）| 结果：源码 / `.agents` 安装副本 / 看板内置副本 21 个文件逐文件哈希一致，差异 0（含 bin 脚本）| 验证人：lead
- [S6, S6.1, A4] 命令：node tests/blind/build.mjs | exit=0（33 个用例）；独立判卷报告：blind-judge-7.md | 判定：PASS 33 / FAIL 0 / UNDECIDED 0 | 验证人：lead
- [S6, S6.1, A4] 命令：node .scratch/check-all.mjs（不入库的一次性脚本）| exit=0（42 张卡 0 失败；原有 8 条告警不变）| 验证人：lead
