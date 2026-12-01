# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`eval-archive-marker`（2026-11-25 18:03 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 18:08
- 对象：开卡草稿 `tasks/.drafts/archive-cancelled-marker/task.md`（新卡，尚未落盘；本次评估其步骤归属与 `from`，不改卡）
- 评估人：子代理 `eval-archive-marker`（不是自评；是独立评估）
- 读了哪些材料：
  - `tasks/.drafts/archive-cancelled-marker/eval-request.md` 1–68（评估请求、判定速查、返回要求）
  - `packages/skill/skills/task-card/templates/skill-eval.md` 1–40（返回格式；与 `.agents/skills/task-card/templates/skill-eval.md` 1–40 内容一致）
  - `tasks/.drafts/archive-cancelled-marker/task.md` 1–63（评估对象）
  - `.agents/skills/framework-maintain/SKILL.md` 1–77（framework-maintain 正文；第一轮按描述判为适用后才读）
  - 其余 7 个 skill 未读正文，只按 `eval-request.md` 第 23–30 行的描述判断；`methodology-audit` 的说明文件 `.agents/skills/methodology-audit/SKILL.md` 仅用于计算整文件 SHA-256，未读正文；`diagnose-windows-sandbox-acl`、`dsh-doc`、`office`、`office-docx`、`office-pptx`、`office-xlsx` 的说明文件按请求记「未取得」
  - 按要求未读其他任务卡、设计文档、规则文档
- 步骤指纹：steps=`c87a7dfb74ae`（用 `node packages/skill/bin/instantiate-skeleton.mjs fingerprint tasks/.drafts/archive-cancelled-marker/task.md` 取得）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得 | 不适用 |
| framework-maintain | b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e | 适用 |
| methodology-audit | 30a16f6bc04f3e466b56a25eb18d46ed3615ccc2e7d16e6e3e93e23cb1c5dfe8 | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 描述限定为 "Use on Windows for unexpected DSH sandbox access denials... repairs the ACL problems"；本任务是扫描取消卡、改归档表、跑 `check`，没有沙箱拒绝或 ACL 修复场景。 |
| dsh-doc | 不归 | 描述限定为 "when a task needs facts about DeepSeek Harness (DSH) itself... plugin, agent preset, tool, or Cordis API"；本任务查的是仓库内任务卡数据与 `instantiate-skeleton.mjs check`，不需要 DSH 功能、插件或工具事实。 |
| framework-maintain | 归 | 描述为「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；卡上 S1–S4 合起来正是处理一次框架自检发现的问题（收集证据→修复→回归→记录收尾），属于该 skill 的活，只是缺定位、分级、决定三个诊断阶段（见逐步）。 |
| methodology-audit | 不归 | 描述为「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出…生成 PASS/FAIL/WARN 报告」；本任务没有要审的 Agent/Skill/工作流设计，也没有按三律/六子类/四大预警/工程控制论出报告的要求。 |
| office | 不归 | 描述为 "Create or edit Office files; inspect Office files and PDFs"；本任务输入输出全是 Markdown（`task.md`、`TASKFINISH.md`），无 Office/PDF 文件。 |
| office-docx | 不归 | 描述为 "Create, read, and validate Word documents (.docx)"；任务无 .docx 文件。 |
| office-pptx | 不归 | 描述为 "Create, read, and validate PowerPoint presentations (.pptx)"；任务无 .pptx 文件。 |
| office-xlsx | 不归 | 描述为 "Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)"；任务无 .xlsx 文件。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1 | 适用 | 重排 | S1 只产出「所有取消卡及其归档完成日写法」清单；skill「S1 收集与复现」要求「记录命令 + 实际输出 + 期望输出」「产出：复现证据（贴进问题卡「已验证事实」）」，其后还有「S2 定位层：四层逐层排除，记录结论」和「S3 分级」判据。本步只是收集的一截（且放宽成全仓盘点），达不到 skill 最终产出（问题修复+回归+记录关单）。 |
| framework-maintain | S2 | 适用 | 重排 | 只对应「S5 修复」的落笔修改一截；S5 还要求「最小改动，不动无关文件；改完自查是否破坏硬不变量」以及「记录改了哪些文件、为什么（写给下一个人看）」，本步都不包含。 |
| framework-maintain | S3 | 适用 | 重排 | 只对应「S6 回归」中「示例/夹具 → `node … check <相关卡>`」一行；S6 按改动面还列了 `node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`、`instantiate-skeleton.mjs test` 等必跑/可选回归，并规定「回归失败 → 停止，报告用户」，本步只是其中一截。 |
| framework-maintain | S4 | 适用 | 重排 | 只对应「S7 记录与收尾」中执行史与关单一截；S7 还要求「`updated` 刷新、`current` 推进」「里程碑卡：把问题与结论登记到验收项」「若涉及规则变更：同步 `docs/design/design-v3.md`」，本步都不包含。 |
| diagnose-windows-sandbox-acl | S1, S2, S3, S4 | 不适用 | — | 四步都没有 "unexpected DSH sandbox access denials" 与 ACL 修复；S2 只是工作区内正常编辑 Markdown 总账。 |
| dsh-doc | S1, S2, S3, S4 | 不适用 | — | 四步都不需要 "facts about DeepSeek Harness (DSH) itself"；`check` 是仓库自带脚本，不涉及 DSH 插件、工具、技能或配置事实。 |
| methodology-audit | S1, S2, S3, S4 | 不适用 | — | 四步没有「审查 Agent/Skill/工作流 设计」的对象；S3 的「全量 `check` 0 失败」是用仓库既有脚本做卡/总账一致性核对，不是该 skill 的三律/六子类/四大预警/工程控制论审查。 |
| office | S1, S2, S3, S4 | 不适用 | — | 四步只处理 Markdown 文本，无 "Office files / PDFs"。 |
| office-docx | S1, S2, S3, S4 | 不适用 | — | 四步无 .docx 文件（本任务数据为 `task.md`、`TASKFINISH.md`）。 |
| office-pptx | S1, S2, S3, S4 | 不适用 | — | 四步无 .pptx 文件。 |
| office-xlsx | S1, S2, S3, S4 | 不适用 | — | 四步无 .xlsx 文件。 |

## 整合结果

- 做了什么：以 framework-maintain 的七段为主干重排——S1 扫描归入「收集与复现」，S2 修正归入「修复」，S3 核对归入「回归」，S4 记录与收尾归入「记录与收尾」；另补「定位层」「分级」「决定动作」三个阶段步骤（草稿目前只在「已验证事实」「关键决策 D1」里留下了这些阶段的结论，没有对应步骤）。
- `from` 的变化：新增的七个阶段步骤 `from: framework-maintain`；原 S1–S4 不再作为顶层阶段，而作为对应阶段下的子步骤保留，其 `from` 由新的阶段步骤承接。
- 涉及已完成的步骤：无（新卡草稿，尚无勾选步骤；S1–S4 均未开始）。
- 用户审核：待用户审核（本次为子代理评估，非自评；未改任何任务卡文件，未写 `TASKS.md`）。

## 备注（给任务所有者）

- **分级与开卡路径待定，影响是否要按七步走**：草稿只有 `priority: low`，没有 framework-maintain S3 的 P 级。该 skill 写「P2（文案、提示、文档措辞、体验）可直接修并记执行史（不必单独开卡）」，又写「P0/P1 问题按 `templates/issue-card.md` 派生问题卡（`parent:` 填当前里程碑卡 id）」。若本问题定为 P2，按该 skill 可以不开卡；若定为 P0/P1，草稿 `parent:` 为空，需按 issue-card 模板补。评估人只判归属、不判 P 级，请按 S3/S4 决定。
- **三个诊断阶段的落卡方式**：重排需补「定位层」「分级」「决定动作」阶段步骤；草稿的「已验证事实」「关键决策 D1」已有这些结论的记录，若任务所有者认定开卡前已完成，请在对应步骤上按卡规则标完成或跳过并写理由，不由评估人代定。
- **归档链解析缺口的归属**：草稿「已验证事实」提到「归档链不解析 `(cancelled)` 标记」，D1 把它留给「另一个问题」；framework-maintain S4 要求「一次只处理一个问题；多个问题分卡」，若该解析缺口属框架问题，应在另一张卡处理。本次按请求未读其他卡，无法确认是否已有对应卡。
- **哈希口径**：清单里的哈希是说明文件整文件 SHA-256；`methodology-audit` 的哈希只用于核对说明文件，未读正文。模板未规定哈希算法，若框架另有口径请重算；步骤指纹按模板命令取得。
- 本对象是尚未落盘的草稿，重排不受「已有卡不提议挪动步骤编号和层级」的限制；落盘时按重排结果重新编号即可。
