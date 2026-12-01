---
id: evidence-label-false-alarm
title: "检查脚本把证据行里别处的「文件：」当成产物路径：误报，严格模式下挡住提交"
status: done
category: fix
parent: board-preview-locate
blocked-by: []
spawns: []
tags: [framework, checker]
docs: [packages/skill/skills/task-card/references/gate-rules.md]
priority: high
scale: M
created: 2026-12-01
updated: 2026-12-01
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

# 检查脚本把证据行里别处的「文件：」当成产物路径：误报，严格模式下挡住提交

## 目标与验收

一句话目标：让 `check` 只在证据行一个字段的开头认「产物：」「文件：」，写在括号等说明里的不再被当成产物路径去核对，并用测试钉住。

- [x] A1 复现证据：最小输入、实际输出（误报）、期望输出都记在本卡「已验证事实」，并能用一条命令重复
- [x] A2 根因定位：规则/契约、skill 文案、脚本实现、示例/夹具/文档四层各有结论，指到具体条目与代码位置
- [x] A3 修复后同一个最小输入不再误报；真产物照常核对（写了不存在的路径仍然告警）——正例与反例都有自动化测试
- [x] A4 存量不误伤：对全部任务卡的证据行，新旧两版解析出的产物逐条对比，差异为 0，或每条差异都能解释
- [x] A5 规则文档写明证据行里的产物该怎么写；已安装副本与源码一致
- [x] A6 回归：全部测试脚本、哈希向量、全量 `check` 0 失败且原有告警数不变；盲判包重新生成并经独立判卷通过
- [x] A7 记录与收尾：执行史齐全；规则变更同步到 `docs/design/design-v3.md`；发现问题的卡上已登记；用户点头后关单

## 已验证事实

- 2026-12-01 发现于卡 `board-preview-locate`（做文档同步后跑 `check`）：给已勾且 `from` 不是 `task` 的步骤写证据行时，把断言名称写进了括号，名称里带「打开文件：」几个字，`check` 就报了 5 条「阶段步骤 S2（及 S2.1–S2.4）的证据产物不存在：文件地址写法与宿主一致（按卡目录/项目根解析）」；期望是不报——这一行没有声称任何产物。把括号说明改写成不含「文件：」之后，告警消失（证据：`tasks/board-preview-locate/task.md` 的决策 D9 与「已验证事实」）。
- 2026-12-01 脚本层：`packages/skill/bin/instantiate-skeleton.mjs` 的 `checkStageEvidence` 用正则 `(?:产物|文件)\s*[:：]\s*([^\s|，,；;（)、]+)` 在整行任意位置取产物路径，「文件」也算关键字，不限定在字段的开头（证据：读该函数，约第 698–711 行）。
- 2026-12-01 规则层：`packages/skill/skills/task-card/references/gate-rules.md` §2b 第 6 条只规定了「产物路径后面要加说明时，用空格或全角括号、逗号、分号隔开」和「一行只写一个产物」，没有写别处出现「文件：」「产物：」也会被当成路径——规则窄、实现宽（证据：读该条）。
- 2026-12-01 影响：`check` 默认只告警；提交前门禁 `npm run check:changed` 用的是 `check --strict`，误报会让提交被挡（证据：`docs/DEVELOPMENT.md`「本地门禁」与 `scripts/check-changed.mjs`）。
- 2026-12-01 存量盘点（一手，一次性脚本不入库）：对全部 41 张卡的 401 行证据行比较三种取法。只在一行开头认：会漏 1 行真产物——`tasks/step-skill-evaluation/task.md` 里的 `- [S5, S5.2] 用户：已点头（2026-11-25 17:43）；产物：tasks/TASKFINISH.md | 验证人：lead`（产物写在分号后面）。认「一个字段的开头」（行首可带 `- [..]` 标记，或竖线、分号、逗号之后）：与现行取法的结果完全一致，差异 0 行；上面那个误报样例取到空。
- 2026-12-01 修复后复核（一手）：同一张复现卡再跑，默认模式只剩真不存在的那 1 条告警（`does-not-exist/x.md`），--strict 仍因它失败——真产物的核对没有放松。全量 42 张卡 0 失败，「没做过评估」提醒 32 条、其余告警 8 条，和修前完全一样。存量对比按脚本实际的字符范围（含顿号）重跑：42 张卡 410 行证据行，「字段开头」规则与修前取到的产物完全一致，差异 0 行。
- 2026-12-01 独立判卷（blind-judge-6）：33/33 PASS，其中 32 号（括号说明里的「文件：」）两种模式都通过、告警为空，33 号（行首写了不存在的产物）默认只告警、--strict 失败，两条互为印证。判卷人另留六处不影响判定的备注：07 号 `current: end` 时「路线可达」查不查契约没写；13 号包内没记录实例化这一步的判定、骨架里的尖括号没换成真实值；19 号结论表把 S2 记成「展开」但没有带 `skill:` 前缀的子步骤；25 号恢复摘要里一句提醒的出处标成「契约 §3.2」、实际在 recovery.md §1.2；26 号指纹截短与步骤被改过两种告警文案一字不差；30 号草稿的 `current` 没下钻到 S1.1、这属于检查点门禁不在落盘前校验清单里。都不在本卡范围，记下备查，要不要处理由用户定（证据：blind-judge-6.md）。判卷人自述的局限：指纹是否真与步骤清单一致，包内没有可独立重算的依据；--strict 只在 14、22、32、33 号上跑过。

## 关键决策

- 2026-12-01 | D1 定级 P1、按用户决定开问题卡：按框架维护流程的判据，「误报/漏报」属 P1，而且严格模式下会让提交前门禁变红。发现它的卡（`board-preview-locate`）已按规则改写证据行，不在那张卡里顺手改脚本——修脚本要动规则说明、测试和盲判包，混进去会让两张卡的记录都糊。
- 2026-12-01 | D2 修法方向（用户 2026-12-01 批准；改 `gate-rules.md` §2b 第 6 条的一句写法）：「产物：」「文件：」要落在一个字段的开头才算——行首（可带 `- [..]` 标记），或竖线、分号、逗号之后；写在括号等说明里的不算。规则文档 §2b 第 6 条补一句写法。被否决：只在一行开头认（盘点证实会漏 1 行写在分号后面的真产物）；把「文件」从关键字里去掉（可能让现在用「文件：」写产物的证据行漏核对）。
- 2026-12-01 | D3 步骤归属评估（结论表 `skill-eval.md`；评估人子代理 eval-evidence-alarm；用户 2026-12-01 确认）：8 个 skill 里 `framework-maintain` 管整张卡，草稿五步各自只是它七步里的一截，重排为七个阶段，每个阶段下挂一个子步骤；其余 7 个不适用。评估人指出草稿缺「决定动作」阶段，已补成 S4。
- 2026-12-01 | D4 开卡前已有的结论不算已完成的步骤：七个阶段开卡后都还有要做的事（复现要留下命令和输出、定位要补足四层、分级要记判据、决定动作要请用户批准修法），所以全部待做、不标跳过；开卡前得到的结论留在上面「已验证事实」和 D1、D2 里。被否决：把「分级」标成跳过（多一个决策指针，换来的只是少写一句话）。
- 2026-12-01 | D5 从发现问题的卡派生：`parent` 填 `board-preview-locate`（当前没有 ★ 里程碑卡），按派生规则两边都写（那张卡的 `spawns` 追加本卡）；两件事可以并行，不登记 `blocked-by`，不抢焦点。
- 2026-12-01 | D6 顺带发现、只呈报不改（另一个问题，不混进本卡）：`workflows/framework-maintain/SKILL.md` 的 S5 写「只改 `bin/` 脚本不需要同步（安装器不复制 bin）」，与安装器的实际行为不符——`packages/skill/bin/install-skill.mjs` 会把 `bin/instantiate-skeleton.mjs` 复制进已安装副本。照那句话做，改完 `bin/` 不同步，本机用已安装副本里的入口跑 `check` 仍是旧行为。本卡按安装器的实际行为同步了副本；那句话怎么改由用户定。
- 2026-12-01 | D7 顺带发现的几件事先不动（用户 2026-12-01 决定）：① `workflows/framework-maintain/SKILL.md` 的 S5 写「只改 `bin/` 脚本不需要同步（安装器不复制 bin）」，与安装器实际会复制 bin 不符（D6）；② 判卷人的六处备注，其中恢复摘要里一句提醒的出处标成「契约 §3.2」（实际在 recovery.md §1.2）、指纹截短与步骤被改过两种告警文案一字不差，是两处可以改进的小毛病；③ `packages/dsh-plugin/src/README.md` 里性质分类写成 10 类、路由写成四条两处旧描述。都不影响本卡结果，记下备查；要处理时另开卡或按 P2 直修。

## 步骤清单

- [x] S1 收集与复现（按 framework-maintain 规范执行）
  - [x] S1.1 复现：临时目录造一张卡（已勾、`from` 不是 `task` 的步骤，证据行的括号说明里带「文件：」），跑 `check` 与 `check --strict`，记下命令、实际输出、期望输出
- [x] S2 定位层（按 framework-maintain 规范执行）
  - [x] S2.1 定位：规则/契约、skill 文案、脚本实现、示例/夹具/文档四层各记结论
- [x] S3 分级（按 framework-maintain 规范执行）
  - [x] S3.1 分级：按判据定级并记理由
- [x] S4 决定动作（按 framework-maintain 规范执行）
  - [x] S4.1 决定动作：修法（关键字要落在一个字段的开头才算产物；规则文档补一句写法）呈报用户批准
- [x] S5 修复（按 framework-maintain 规范执行）
  - [x] S5.1 修复：改 `checkStageEvidence` 取路径的规则；`gate-rules.md` §2b 第 6 条补写法；补正反例测试；同步已安装副本
- [x] S6 回归（按 framework-maintain 规范执行）
  - [x] S6.1 回归：全部测试脚本、哈希向量、全量 `check` 告警数不变、存量证据行新旧取法对比；重建盲判包交独立判卷
- [x] S7 记录与收尾（按 framework-maintain 规范执行）
  - [x] S7.1 记录与收尾：执行史、验证记录；规则变更同步 `docs/design/design-v3.md`；在发现问题的卡上登记；用户点头后关单

## 下一步

已关单（2026-12-01，用户 16:55 点头）。本卡没有后续动作。

- 顺带发现（framework-maintain 说明里那句与安装器行为不符、判卷人的几处备注、源码目录说明里两处旧描述）用户决定先不动，记在 D7 备查。
- 判卷报告在卡目录 `blind-judge-6.md`。

## Resume 指针

- 做到哪：已关单（2026-12-01 16:55，用户 16:55 点头）；S1–S7 及其子步骤与 A1–A7 全部完成
- 预读：`packages/skill/skills/task-card/references/gate-rules.md` 已读 §2b（第 103–122 行），其余没读
- 步骤归属评估：2026-12-01 开卡时评估并确认，结论表 `skill-eval.md`，指纹 `b255da6f4f46`；再改步骤要先按 `gate-rules.md` §1c 重新评估
- 入口：本卡已关单，不需要恢复。要了解结论读「关键决策」与「验证记录」；判卷报告 `blind-judge-6.md`
- 等用户：无（顺带发现的三件小事用户 2026-12-01 决定先不动，见 D7）
- 暂停原因：无（已关单）

## 执行史

- 2026-12-01 16:28 | skill 评估 | 已确认 | skill-eval.md | steps=b255da6f4f46
- 2026-12-01 16:28 | 实例化 framework-maintain@prose → S1–S7 | 成功 | 本卡步骤清单 | 草稿上重排（D3）：人工提取七阶段，用户 2026-12-01 确认；覆盖检查不适用
- 2026-12-01 16:28 | 派生问题卡（来源：卡 board-preview-locate 做文档同步时发现，用户 2026-12-01 决定开卡；parent=board-preview-locate）| 成功 | tasks/evidence-label-false-alarm/task.md、tasks/TASKS.md | —
- 2026-12-01 16:28 | 开卡（过开卡门禁与落盘前校验）| 成功 | tasks/evidence-label-false-alarm/task.md、tasks/TASKS.md | —
- 2026-12-01 16:35 | S1.1：在临时目录造最小卡复现（一行只在括号说明里出现「文件：」，另一行是行首写了真不存在的产物）：默认模式报 2 条「证据产物不存在」，其中 1 条是误报；--strict 失败、退出码 1。期望只剩真不存在的那 1 条 | 成功 | 本卡 | 复现脚本不入库
- 2026-12-01 16:35 | S2.1：四层各记结论——规则层：gate-rules.md §2b 只规定路径后面怎么加说明，没写关键字要落在字段开头；skill 文案层：SKILL.md 与 references 没有相关说法（不涉及）；脚本实现层：checkStageEvidence 在整行任意位置匹配「产物」或「文件」加冒号；示例/夹具/文档层：tests/skill-eval.mjs 只有「路径后面加说明」的用例，没有「关键字出现在说明里」的反例 | 成功 | 本卡 | 顺带发现见 D6
- 2026-12-01 16:35 | S3.1：分级 P1——是误报，而且 --strict 下让提交前门禁 check:changed 变红（判据「误报/漏报」）| 成功 | 本卡 | 用户 2026-12-01 16:25 批准开卡并批准修法
- 2026-12-01 16:35 | S4.1：决定动作——修法呈报用户并获批准：关键字要落在一个字段的开头才算，规则文档补一句写法；被否决的两种见 D2 | 成功 | 本卡 | 用户 2026-12-01 16:25 的答复
- 2026-12-01 16:35 | S5.1：修复——先补 4 条测试用例并确认修复前会红（167 过 / 1 败，败的正是误报那条）；再改 checkStageEvidence 取路径的规则（只在前面加「字段开头」的条件，取路径的字符范围不动）；gate-rules.md §2b 加第 7 条；同步已安装副本；同一张复现卡再跑只剩真不存在的那 1 条 | 成功 | packages/skill/bin/instantiate-skeleton.mjs、packages/skill/skills/task-card/references/gate-rules.md、tests/skill-eval.mjs | node tests/skill-eval.mjs 168 项全过（原 164 + 4）
- 2026-12-01 16:48 | S6.1：回归——九套测试全过（步骤归属 164 → 168）、哈希向量 T1–T3、全量 42 张卡 0 失败且原有 8 条告警不变、存量证据行新旧取法对比差异 0；盲判包重建成 33 个用例（新增 32、33 号，并带上 gate-rules.md）交独立判卷 blind-judge-6（attempt 1）| 成功 | 本卡、tests/blind/build.mjs、tasks/evidence-label-false-alarm/blind-judge-6.md | 判卷回执：PASS 33 / FAIL 0 / UNDECIDED 0
- 2026-12-01 16:48 | S7.1（关单前）：规则变更已同步 docs/design/design-v3.md 第十三节；CHANGELOG、测试说明与各处写死的项数、一致性测试里的断言一起同步；在发现问题的卡 board-preview-locate 的执行史记了登记行；修复的代码、规则与测试已随提交入库；等用户点头关单 | 成功 | 见「验证记录」 | 修复代码在提交 ccb0b4e，记录与判卷报告随关单一起提交
- 2026-12-01 16:55 | 关单：用户点头（16:55 选择「关单并提交」）；A7、S7.1、S7 勾选，status 改 done，current 推到 end；总账行移入 TASKFINISH.md，卡目录留在原地。解阻塞检查：总账里没有 blocked-by 指向本卡的行 | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 用户答复；顺带发现按 D7 处理

## 验证记录

- 覆盖检查不适用：本卡草稿上重排（`实例化 framework-maintain@prose`，人工提取七个阶段），没有骨架，做不了覆盖检查
- [S1, S1.1] 证据：复现用的卡、命令、实际输出与期望输出见执行史 S1.1 一行和「已验证事实」（复现卡建在临时目录，脚本不入库）| 验证人：lead
- [S2, S2.1] 证据：四层定位的结论见执行史 S2.1 一行 | 验证人：lead
- [S3, S3.1] 证据：P1 的判据与理由见 D1 和执行史 S3.1 一行 | 验证人：lead
- [S4, S4.1] 用户：已点头（2026-12-01 16:25，开卡并批准修法）| 验证人：lead
- [S5, S5.1] 命令：node tests/skill-eval.mjs | exit=0（168 项，含本次新增的 4 条正反例）| 验证人：lead
- [S5, S5.1] 命令：node .scratch/repro-evidence.mjs（不入库的复现脚本）| exit=0（同一张卡只剩真不存在的那 1 条告警）| 验证人：lead
- [S5, S5.1] 产物：packages/skill/bin/instantiate-skeleton.mjs | 改动：取路径规则加「字段开头」的条件 | 验证人：lead
- [S5, S5.1] 产物：packages/skill/skills/task-card/references/gate-rules.md | 改动：§2b 加第 7 条 | 验证人：lead
- [S5, S5.1] 产物：tests/skill-eval.mjs | 改动：加 4 条正反例 | 验证人：lead
- [S6, S6.1] 命令：node .scratch/run-tests-quiet.mjs（不入库的一次性脚本，九套测试）| exit=0（机制 164 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 168 / 集成映射 21 / 看板自检 33 / 快照 49）| 验证人：lead
- [S6, S6.1] 命令：node packages/skill/bin/instantiate-skeleton.mjs test | exit=0（哈希向量 T1–T3）| 验证人：lead
- [S6, S6.1] 命令：node .scratch/check-all.mjs（不入库的一次性脚本）| exit=0（42 张卡 0 失败；原有 8 条告警不变）| 验证人：lead
- [S6, S6.1] 命令：node tests/blind/build.mjs | exit=0（33 个用例）；独立判卷报告：blind-judge-6.md | 判定：33/33 PASS | 验证人：lead
- [S7.1] 产物：docs/design/design-v3.md | 改动：第十三节补「证据行里的产物要写在字段开头」一段 | 验证人：lead
- [S7.1] 产物：tasks/board-preview-locate/task.md | 改动：执行史追加一行登记结论 | 验证人：lead
- [A7] 用户：已点头（2026-12-01 16:55，关单并提交）| 验证人：lead
