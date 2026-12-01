---
id: skill-eval-report-format
title: "评估结论报给用户时没有统一格式：加一份呈报模板，先定模板再改规则"
status: done
category: feature
parent:
blocked-by: []
spawns: []
tags: [framework, skill, docs]
docs: [docs/design/design-v3.md, packages/skill/skills/task-card/references/gate-rules.md]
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
  S4.1: {from: framework-maintain, next: S4.2}
  S4.2: {from: framework-maintain, next: S5}
  S5: {from: framework-maintain, required: true, next: S5.1}
  S5.1: {from: framework-maintain, next: S5.2}
  S5.2: {from: framework-maintain, next: S5.3}
  S5.3: {from: framework-maintain, next: S5.4}
  S5.4: {from: framework-maintain, next: S6}
  S6: {from: framework-maintain, required: true, next: S6.1}
  S6.1: {from: framework-maintain, next: S6.2}
  S6.2: {from: framework-maintain, next: S6.3}
  S6.3: {from: framework-maintain, next: S7}
  S7: {from: framework-maintain, required: true, next: S7.1}
  S7.1: {from: framework-maintain, next: S7.2}
  S7.2: {from: framework-maintain, next: end}
---

# 评估结论报给用户时没有统一格式：加一份呈报模板，先定模板再改规则

## 目标与验收

一句话目标：给"评估 + 整合结果报给用户"这一步定一份固定模板（六段结构）和一套说法约束（大白话、不用黑话、理由一行），写进 skill；以后开卡或改步骤，用户每次看到同样的结构，能直接说"确认"或"改哪条"。

- [x] A1 `templates/skill-eval-report.md` 存在，结构固定为七段（任务 / 目标 / 任务性质 / skill 结论 / 步骤 / 要你定 / 核对），每段有填写说明和一行示例；"任务性质"紧跟目标之后，"要你定"放在步骤之后、核对之前；步骤段每一行都带 skill 标识（卡上原文已有"（按 X 规范执行）"或 `skill:` 前缀的保留，没有的补"（skill: 名字）"）；模板开头写明**只用于开卡或改步骤、等用户确认步骤归属这一次**，其他汇报不套
- [x] A2 规则落点三处、说法一致：`gate-rules.md` §1c 第 4 步（用户审核）写明"按模板报"；`SKILL.md` 动作表「开任务」「加步骤」两行指向模板；`docs/design/design-v3.md` 第十三节 §8 补一段
- [x] A3 说法约束写进模板：不用黑话和比喻；任务性质那行只写"这是什么性质的活 + 后果 + 怎么处理"（例如"改说法和模板，不动代码和状态；按规矩可当场改，这次开卡走完"），不出现 P0/P1/P2 代号；`from`、步骤指纹这类内部词第一次出现要翻译；每条理由不超过一行；过程证据压到最后一行；不适用的 skill 只给计数
- [x] A4 拿不准的条目不能甩给用户：模板要求先一句话说清这个 skill 是干什么的、两种选择各有什么后果；主 agent 能判的写成"我按 X 处理，不同意见就说"。"要你定"后面固定一句"不清楚上面提到的 skill 或流程，直接问我，讲清楚再定"；选项里也不出现"七阶段"这类内部叫法（2026-12-01 用户反馈：装了别人的 skill 时不清楚细节，无法直接裁定；听完解释再定）
- [x] A5 真实回放：把 2026-12-01 用户贴的那段真实呈报脱敏后重写一版，存进卡目录（原始材料放 `.scratch/`，不入库）；用户认可"信息没丢、能直接拍板"
- [x] A6 一致性与回归：新模板出现在 `SKILL.md` 的模板清单里（`tests/consistency.mjs` 会查）；全量测试通过；`check --strict` 对全仓卡 0 失败、告警数不新增；盲判包按分级结论处理并写明理由
- [x] A7 同步与收尾：`npm run skill:install` 同步 `.agents/skills/task-card`，逐文件比对一致；设计文档、README、CHANGELOG 该改的改了；用户点头关单

## 已验证事实

- 2026-12-01 现状缺口：结论表有固定格式（`templates/skill-eval.md`），但"把结论报给用户"没有任何格式规定；`gate-rules.md` §1c 第 4 步只写了三种出口（确认/改/否决），没写怎么呈现（证据：读 `gate-rules.md` §1c 与 `templates/skill-eval.md` 全文）。
- 2026-12-01 用户提供的真实反例：某项目开卡后，呈报把"抽查回执、整合结论、白话解释、三个拿不准、两件要定的事"混在一段里，约 40 行，用户原话"要不是我是开发者，我都差点以为这不是步骤了"（证据：本场用户消息；原始材料存 `.scratch/skill-eval-report-format/`，不入库）。
- 2026-12-01 用户给的期望骨架：任务/目标/计数/逐 skill 适用位置与原因/拿不准原因/推进步骤（含子步骤的 skill 与原因）；要求简洁、说原因、大白话、前因后果清楚（证据：本场用户消息）。
- 2026-12-01 本仓库没有 `.drafts/` 未完成草稿，总账只有 `ui-flow-demo`（paused）与 `release-0-1-0`（active）；本卡开卡不抢焦点（证据：读 `tasks/TASKS.md` 与 `tasks/` 目录）。
- 2026-12-01 18:28 用户确认落盘，同时对呈报本身提了三条：①"要你定"放最后（理由：放最前用户还不知道背景，定不了；遵循 AI 普遍做法）；② 拿不准的 skill 不能直接甩给用户裁定——用户装了别人的 skill，不清楚细节怎么定；③"分级""P2"这类内部词要翻译成大白话（证据：本场用户消息）。
- 2026-12-01 评估回执（子代理 `skill-evaluator`，18:07）：`framework-maintain` 任务级与六步全部适用、判重排；`dsh-doc` 对 S2/S4 不确定（其余步骤不适用）；`diagnose-windows-sandbox-acl`、`methodology-audit`、`office` 四件不适用；步骤指纹（评估时的草稿）`9ff45bc90c89`（证据：`tasks/.drafts/skill-eval-report-format/skill-eval-result.md`）。

## 关键决策

- 2026-12-01 | D1 规范的对象是"呈报给用户的整合结果"，不是评估人的回执：回执已有 `templates/skill-eval.md` 固定表格，用户看到的是主 agent 的自由转述，缺口在这一层（依据：用户贴出的那段文字是主 agent 的呈报，不是子代理的原始回执）。
- 2026-12-01 | D2 用户骨架保留，补三处：开头先说"要你定什么"；加"任务级结论"（整张卡归不归某 skill 管，防"每步单看都是小事、合起来才是一次完整流程"的漏）；步骤清单直接用卡上的 S 编号和勾选框形态（确认的就是将要落盘的东西）。不采用的做法：把不适用的 37 个 skill 逐个写理由（正文会被淹没，改为只给计数）。
- 2026-12-01 | D3 落点是 skill 的规则与模板，不动契约：呈报是对话层的事，不是状态，`task-format.md` 不升版本；只改 `gate-rules.md`、`SKILL.md`、设计文档，新增一个模板文件。
- 2026-12-01 | D4 按评估结论重排为 framework-maintain 七阶段（用户确认后落盘）：原六步分别归入收集与复现（S1）、决定动作（S4.1–S4.2）、修复（S5.1–S5.4）、回归（S6）、记录与收尾（S7）；补"定位层""分级"两个阶段步骤；`from` 全部写 `framework-maintain`。不采用的做法：保留原六步只写 `from`（六步单看都只是一截，合起来才是一次完整的框架维护）。
- 2026-12-01 | D5 分级定 P2、仍开独立卡：不碰任务状态、判定与脚本，属"文案/体验"（framework-maintain 分级表 P2）；但改动跨"新模板 + 三处规则 + 设计文档 + 安装副本"，且用户明确要求开卡，超出 P2"当场修、记执行史"的范围，故按独立卡走完七阶段。P2 的"不必单独开卡"是常规，不是禁令。
- 2026-12-01 | D6 `dsh-doc` 判不适用（建议，等用户裁）：它管的是 DSH 平台自身的事实与插件/skill 平台侧定义；本卡只改 task-card 自己的文档与模板，不动 DSH API、插件、宿主配置，产物是 Markdown。评估人标"不确定"的原因是描述里把 "skill" 列进了设计对象，读不到宿主内置的说明文件正文。
- 2026-12-01 | D7 呈报顺序按用户意见定为：任务 → 目标 → skill 结论 → 步骤 → 要你定 → 核对（"要你定"放最后）。被否决：放最前（用户 18:28：放最前他还不知道背景，定不了；按 AI 普遍做法，结论和材料在前、待办在后）。
- 2026-12-01 | D8 拿不准的条目不能原样甩给用户裁定：用户装了别人的 skill 时不清楚细节，无法判断"适不适用"。模板要求每条先一句话说清"这个 skill 是干什么的、两种选择各有什么后果"，主 agent 能判的写成"我按 X 处理，不同意见就说"；只有确实必须用户拍板的事（确认落盘、改哪条、两个 skill 都要重排、用户明说要他定）才进"要你定"。被否决：把评估人的"不确定"原样转进"要你定"（等于让用户替评估人做功课）。
- 2026-12-01 | D9 内部档位词必须翻译：`P0/P1/P2`、`from`、`S` 编号在呈报里第一次出现时，要写成"有多严重、会怎样"，不能只写代号。依据：用户 2026-12-01 直接问"分级是什么、P2 又是什么"。分级不是"分类"，是"这个毛病有多严重"的档位：P0 会把任务状态记错，P1 会误报漏报，P2 只是文案和体验。
- 2026-12-01 | D10 严重程度提到第三行，且只写后果与处理方式（用户 18:45）：模板顺序改为 任务 → 目标 → 这个毛病有多严重 → skill 结论 → 步骤 → 要你定 → 核对。这一行不写 P0/P1/P2，直接写"只是说法和格式，不影响任务状态；按规矩可以当场改，这次按你的要求开卡走完"。2026-12-01 19:05 用户把标题定为"任务性质"。
- 2026-12-01 | D11 "要你定"后面加固定提示，并禁用内部叫法（用户 18:45）：用户不熟悉 skill 和流程细节，选项里不出现"七阶段"这类词；固定加一句"不清楚上面提到的 skill 或流程，直接问我，讲清楚再定"。硬知识：报告里出现用户不懂的词，就是报告的问题，不是用户的问题。
- 2026-12-01 | D12 步骤段只展示卡上原文，不显示 `from`（用户 18:45："只是展示给用户的，可以简单"）：`skill:` 前缀是原文的一部分，保留；不额外加"按某规范"的标注。
- 2026-12-01 | D13 D12 作废，步骤段要显示 skill 标识（用户 19:05："我怎么没看到明显的 skill 标识？这个还是要有的"）：否则用户看不出这一步按谁的规矩走。卡上原文已有"（按 X 规范执行）"或 `skill:` 前缀的保留，没有的在行尾补"（skill: 名字）"；不显示 `from` 字段名本身。
- 2026-12-01 | D14 呈报模板只用于"开卡 / 改步骤、等用户确认步骤归属"这一次（用户 19:13）：检查点、关单、日常汇报、进度说明都不套这个格式。写进模板开头、`gate-rules.md` §1c 第 4 步和 CHANGELOG。理由：这套七段是给"要用户确认步骤"用的，别的场合套上反而长。

## 步骤清单

- [x] S1 收集与复现（按 framework-maintain 规范执行）
  - [x] S1.1 汇拢三次真实呈报（用户 2026-12-01 贴的那段、本仓库 `flow-yaml-write-timing` 落盘时的呈报、本卡这一次），列出"用户每次必须看到的信息"和"可以不看的"；原始材料放 `.scratch/`，脱敏版进卡目录
- [x] S2 定位层（按 framework-maintain 规范执行）
  - [x] S2.1 写明缺口在哪一层：回执有格式、脚本不涉及、缺的是"主 agent 报给用户"这一层；三层各一句，带证据
- [x] S3 分级（按 framework-maintain 规范执行）
  - [x] S3.1 写下分级结论 P2 与"为什么仍开独立卡"（D5），写进「关键决策」
- [x] S4 决定动作（按 framework-maintain 规范执行）
  - [x] S4.1 写模板草案（六段），用 S1 的脱敏样例回放一版，与原文对照
  - [x] S4.2 用户确认模板：结构、说法约束、哪些内容该折叠；改哪条按哪条定
- [x] S5 修复（按 framework-maintain 规范执行）
  - [x] S5.1 新增 `templates/skill-eval-report.md`（含填写说明与示例）
  - [x] S5.2 改 `gate-rules.md` §1c 第 4 步：写明"按模板报给用户"
  - [x] S5.3 改 `SKILL.md`：动作表「开任务」「加步骤」两行指向模板，模板清单加一行
  - [x] S5.4 改 `docs/design/design-v3.md` 第十三节 §8：补呈报要求一段
- [x] S6 回归（按 framework-maintain 规范执行）
  - [x] S6.1 全量测试（含 `tests/consistency.mjs`）与 `check --strict` 全仓
  - [x] S6.2 `npm run skill:install` 同步 `.agents/skills/task-card`，逐文件比对
  - [x] S6.3 盲判包：本卡为 P2 且不涉契约字段与脚本判定，免做，写明理由
- [x] S7 记录与收尾（按 framework-maintain 规范执行）
  - [x] S7.1 CHANGELOG 与各 README 该补的补
  - [x] S7.2 用本卡自己的落盘呈报实战一次，用户点头关单

## 下一步

已关单（2026-12-01 19:13，用户点头）。本卡没有后续动作。可复用的东西：`templates/skill-eval-report.md`（七段模板，只用于开卡确认）、`report-samples.md`（材料与定位清单）、`report-template-v0.4.md`（定稿过程与脱敏回放）。

## Resume 指针

- 做到哪：已关单（2026-12-01 19:13），21 个节点全部完成；A1–A7 全勾；结论表 `skill-eval.md`（指纹 `51e79bc4b4b3`）
- 预读：`docs/design/design-v3.md` 第十三节（已读）；`templates/skill-eval-report.md`（定稿）
- 入口：本卡已关单，不需要恢复；要改呈报格式读模板开头与 `gate-rules.md` §1c 第 4 步
- 暂停原因：无（已关单）

## 执行史

- 2026-12-01 | 出草稿（未落盘）
- 2026-12-01 18:07 | 评估派发 → skill-evaluator（attempt 1）| — | — | 返回结论表见 `.drafts/`；result 文件 `skill-eval-result.md`
- 2026-12-01 18:35 | skill 评估 | 已确认 | skill-eval.md | steps=51e79bc4b4b3
- 2026-12-01 18:40 | 开卡（过落盘前校验与 §1 门禁）| 成功 | 本卡 + tasks/TASKS.md | preflight PASS；check --strict PASS（21 steps）；总账不抢焦点
- 2026-12-01 18:55 | S1–S3、S4.1 完成：材料与定位清单、v0.2 模板（按用户三条意见改）| 成功 | report-samples.md、report-template-v0.2.md | 等 S4.2 用户确认；构建期全量核对 43 张卡 0 失败、告警 8 条不变
- 2026-12-01 19:00 | S4.1 改成 v0.3：严重程度提到第三行（不写 P0/P1/P2）、"要你定"后面加"可以问我"提示、步骤段不显示 `from` | 成功 | report-template-v0.3.md（v0.2 已删）| 按用户 18:45 三条意见（D10–D12）；等 S4.2 确认
- 2026-12-01 19:08 | S4.1 改成 v0.4：第三行定名"任务性质"、步骤段显示 skill 标识（D13 作废 D12）| 成功 | report-template-v0.4.md（v0.3 已删）| 按用户 19:05 两条意见；等 S4.2 确认
- 2026-12-01 19:20 | S4.2–S5 完成：用户 19:02 确认 v0.4；新增呈报模板，改 gate-rules §1c 第 4 步、SKILL.md 两行与模板清单、设计文档 §5/§8 | 成功 | packages/skill/skills/task-card/{templates/skill-eval-report.md,references/gate-rules.md,SKILL.md}、docs/design/design-v3.md | consistency 42/42；下一步 S6 回归
- 2026-12-01 19:35 | S6–S7.1 完成：9 个测试脚本全过（164/55/13/42/14/168/21/33/49）；全仓 43 卡 0 失败、告警 8 条不变；tsc 0；安装副本与看板内置副本 22 个文件一致；CHANGELOG 与 skill README 补完 | 成功 | .agents/skills/task-card、packages/dsh-plugin/lib、CHANGELOG.md、packages/skill/README.md | 等 S7.2 用户点头关单
- 2026-12-01 19:40 | S7.2：用户 19:13 点头关单，并补边界（模板只用于开卡确认，D14）。A1–A7、S7.2、S7 勾选；status 改 done，current 推到 end；总账行移入 TASKFINISH.md，卡目录留在原地；模板改动已重新同步两处副本（22 文件一致）| 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md | 边界写进模板开头、gate-rules §1c 第 4 步、CHANGELOG

## 验证记录

- [S1, S1.1] 产物：tasks/skill-eval-report-format/report-samples.md | 两份外部/本卡材料 + 一份"历史呈报无处可查"的发现 + 必看/可不看清单 | 验证人：lead
- [S2, S2.1] 产物：tasks/skill-eval-report-format/report-samples.md | 四层逐层排除（规则层为主因，脚本层不用改）| 验证人：lead
- [S3, S3.1] 产物：tasks/skill-eval-report-format/task.md | D5：分级 P2、仍开独立卡（理由写进决策）| 验证人：lead
- [S4, S4.1, S4.2] 用户：已点头（2026-12-01 19:02，确认 v0.4 七段模板）；产物：tasks/skill-eval-report-format/report-template-v0.4.md | 按 18:28 / 18:45 / 19:05 三轮意见定稿（D7–D13）| 验证人：lead
- [S5.1] 产物：packages/skill/skills/task-card/templates/skill-eval-report.md | 七段格式 + 七段说明表 + 写法 7 条 + 示例 | 验证人：lead
- [S5.2] 产物：packages/skill/skills/task-card/references/gate-rules.md | §1c 第 4 步加"怎么报"三条硬要求；"不确定"条目改为主 agent 先判、随整卡确认 | 验证人：lead
- [S5.3] 产物：packages/skill/skills/task-card/SKILL.md | 动作表两行加"按呈报模板"；模板清单加 skill-eval-report.md | 验证人：lead
- [S5.4] 产物：docs/design/design-v3.md | 第十三节 §5 第 4 步补呈报要求；§8 加指向句（卡上写 §8 是初稿估错，主体在 §5，两处都落）| 验证人：lead
- [S5] 命令：node tests/consistency.mjs | PASS 42 / FAIL 0（含 templates/skill-eval-report.md mentioned）| 验证人：lead
- [S6, S6.1] 命令：node .scratch/run-tests-quiet.mjs（9 个脚本全过：164 / 55 / 13 / 42 / 14 / 168 / 21 / 33 / 49）；node .scratch/check-all.mjs（43 张卡 0 失败、8 条告警不变）；tsc --noEmit（exit=0）| 验证人：lead
- [S6.2] 命令：npm run skill:install；node packages/dsh-plugin/scripts/build.mjs；node .scratch/compare-skill-copies.mjs | 三处副本 22 个文件不一致 0 | 验证人：lead
- [S6.3] 判定：P2 且改动只在呈报模板与规则文案，不涉契约字段与脚本判定，盲判包免做（framework-maintain S6：P2 可选）；理由记在 D5 | 验证人：lead
- [S7.1] 产物：CHANGELOG.md、packages/skill/README.md | 新增模板与呈报约束各一条；README 模板清单与流程第 2 步同步 | 验证人：lead
- [S7, S7.2] 用户：已点头（2026-12-01 19:13，同意关单，并补边界"D14 只用于开卡确认"）；产物：tasks/TASKFINISH.md | 验证人：lead
