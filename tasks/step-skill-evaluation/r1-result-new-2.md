# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`r1-eval-new-2`（新模板组第二轮，速查补了三处之后；2026-11-25 17:14 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 17:21（实测系统时间）
- 对象：已有卡 `step-skill-evaluation`，这次只加步骤、不改目标——新增顶层步骤 S6「处理审计与独立复审查出的问题（按 framework-maintain 规范执行）」和子步骤 S6.1–S6.4，串在 S4.5 与 S5 之间（S4.5 的下一步由 S5 改指 S6，S6.4 的下一步指向 S5）。评估范围：任务级结论针对整张卡（已有 27 步加新增 5 步）；逐步结论只覆盖新增的 S6、S6.1、S6.2、S6.3、S6.4。
- 评估人：子代理（r1-eval-new-2），不是自评——没参与实现，没读过卡上任何文件。
- 读了哪些材料：
  - [tasks/step-skill-evaluation/r1-request-new-2.md](tasks/step-skill-evaluation/r1-request-new-2.md#L1-L92)：第 1–92 行（全文），评估请求，含判定速查和 8 个 skill 的描述。
  - [packages/skill/skills/task-card/templates/skill-eval.md](packages/skill/skills/task-card/templates/skill-eval.md#L1-L40)：第 1–40 行（全文），结论表模板。
  - [.agents/skills/framework-maintain/SKILL.md](.agents/skills/framework-maintain/SKILL.md#L1-L77)：第 1–77 行（全文）。第一轮只看描述判为适用，第二轮读正文；另用 `Get-FileHash -LiteralPath … -Algorithm SHA256` 取哈希。
  - [.agents/skills/methodology-audit/SKILL.md](.agents/skills/methodology-audit/SKILL.md#L1-L444)：第 1–444 行（全文）。第一轮只看描述判为适用（任务级），第二轮读正文；另用同一条命令取哈希。
  - 没读正文的 6 个：diagnose-windows-sandbox-acl、dsh-doc、office、office-docx、office-pptx、office-xlsx，只凭请求清单里的描述判断。
  - 按请求没读：`tasks/step-skill-evaluation/` 目录下的任何文件（包括上一轮结论）、[docs/design/design-v3.md](docs/design/design-v3.md)、task-card 的三份规则文档和脚本。没用搜索工具，没读其他文件。
  - 另：宿主在会话里注入了 [AGENTS.md](AGENTS.md) 的工作区指令和 skill 目录描述，我没有用读取工具打开，也没有拿来判定。
- 步骤指纹：未取。请求没给指纹；按附加要求不读卡目录，按请求不跑脚本。

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得 | 不适用 |
| framework-maintain | B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E | 适用 |
| methodology-audit | 30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8 | 适用（任务级；对新增的 S6–S6.4 不适用） |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；请求给出的目标和验收 A1–A9 是规则契约、skill 文案、脚本实现、示例文档四层的定稿落地和回归、盲判、复审，没有一步出现沙箱访问被拒。只凭描述判断，没读正文。 |
| dsh-doc | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works」；请求给出的目标（开卡或改步骤前逐个 skill 评估、用户确认后落盘、脚本事后核对）和验收 A1–A9 都落在 task-card 的规则、文案、脚本、示例上，没有一步需要 DSH 自身的事实。S3.5「看板」的具体改动请求没有展开，见备注 4。只凭描述判断，没读正文。 |
| framework-maintain | 归 | 针对 S1、S2、S3、S3.4、S3.5、S3.6、S3.7、S4、S4.1、S4.2、S4.3、S5、S5.1、S5.2、S6、S6.1、S6.2、S6.3、S6.4：说明写「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；这些步骤的 `from` 记 framework-maintain，或文案写「按 framework-maintain 规范执行」、带 `skill:framework-maintain` 前缀，名称与正文七步对得上（S1 复现、S2 定位与分级、S3 修复、S4 回归、S5 记录与收尾、S6 决定动作到记录与收尾）。S3.1–S3.3 记 task，不在本行范围。 |
| methodology-audit | 归 | 针对 S4.4、S4.4.1–S4.4.8：说明写「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出…生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」；S4.4 的文案写「按 methodology-audit 规范执行」，S4.4.1–S4.4.8 记 methodology-audit。新增的 S6–S6.4 是处理已经出的两张清单，不归它管，见逐步结论。 |
| office | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Create or edit Office files; inspect Office files or PDFs」；请求给出的目标和验收 A1–A9 里没有 Office 文件或 PDF。只凭描述判断，没读正文。 |
| office-docx | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Create, read, edit, and validate Word documents (.docx)」；请求给出的目标和验收 A1–A9 里没有 .docx。只凭描述判断，没读正文。 |
| office-pptx | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Create, read, edit, and validate PowerPoint presentations (.pptx)」；请求给出的目标和验收 A1–A9 里没有 .pptx。只凭描述判断，没读正文。 |
| office-xlsx | 不归 | 针对 S1、S2、S3（S3.1–S3.7）、S4（S4.1–S4.3）、S4.4（S4.4.1–S4.4.8）、S4.5、S5（S5.1、S5.2）、S6（S6.1–S6.4）：说明写「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；请求给出的目标和验收 A1–A9 里没有 .xlsx。只凭描述判断，没读正文。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S6 | 适用 | 展开 | 文案写「按 framework-maintain 规范执行」，是阶段步骤。这一步要达成的结果（两张清单的问题处理完并销账）达到或包含正文的最终产出，也就是七步流程走完后问题修好、回归通过、记录收尾（正文第 65–69 行）。所以 S6 保留，它的步骤作为子步骤：S6.1–S6.4 对应正文的决定动作（第 43–48 行）、修复（第 50–54 行）、回归（第 56–63 行）、记录与收尾（第 65–69 行）。正文前三步（收集与复现、定位层、分级，第 21–41 行）在 S6 下没有对应子步骤，见整合结果和备注 1。 |
| framework-maintain | S6.1、S6.2、S6.3、S6.4 | 适用 | 重排 | 文案带 `skill:framework-maintain` 前缀，是从正文提取出来的子步骤。每一步只对应正文七步中的一步，单步只是其中一截，四步合起来才够，按速查「判断单位」一行判重排。S6.1 对应正文第 36–48 行：「逐条定性」对应 P0/P1/P2 分级表，「交用户确认」对应第 47 行「要改契约（格式/门禁/状态机）：先呈报用户批准」。S6.2 对应第 50–54 行。S6.3 对应第 56–63 行（第 61 行「重新生成盲判包…交独立 agent 判卷」）和第 52 行（改了 skill 内容要同步已安装副本）。S6.4 对应第 65–69 行。它们已经各是一个阶段，其下没有原有步骤可归并；已有卡上不重排，不提议挪动。 |
| methodology-audit | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出…生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」；这 5 步是处理 S4.4、S4.5 已经出的两张清单（决定动作、修复、回归、记录与收尾），产出不是审计报告。正文第 372 行的自检问「产出还锚定“审查与验证”吗？」。正文第 356、360 行是出报告后的可选延伸，不改变这 5 步的归属，边界见备注 2。 |
| diagnose-windows-sandbox-acl | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；这 5 步的文案里没有沙箱访问被拒的现象。没读正文。 |
| dsh-doc | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Use when a task needs facts about DeepSeek Harness (DSH) itself」；S6.2「先契约后其他」、S6.3「测试、全量核对、同步两处副本、重新出盲判包」这些动作的对象是规则、契约、测试和盲判包，不需要 DSH 自身的事实。没读正文。 |
| office | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Create or edit Office files; inspect Office files or PDFs」；这 5 步不涉及 Office 文件或 PDF。没读正文。 |
| office-docx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Create, read, edit, and validate Word documents (.docx)」；这 5 步不涉及 .docx。没读正文。 |
| office-pptx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Create, read, edit, and validate PowerPoint presentations (.pptx)」；这 5 步不涉及 .pptx。没读正文。 |
| office-xlsx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明写「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；这 5 步不涉及 .xlsx。没读正文。 |

## 整合结果

- 做了什么：展开 S6——S6 保留为阶段步骤，framework-maintain 正文的「决定动作、修复、回归、记录与收尾」四步作为子步骤 S6.1–S6.4。S6.1–S6.4 各自只是七步中的一截，判重排；它们已经是 S6 下按阶段命名的子步骤，其下没有原有步骤可归并，已有卡上不重排，不提议挪动。
- `from` 的变化：无。S6、S6.1–S6.4 未完成，`from` 已是 framework-maintain；未完成的 S5、S5.1、S5.2 的 `from` 也已是 framework-maintain，与任务级结论一致。已完成步骤的 `from` 不改。
- 涉及已完成的步骤：S6 不勾、待做。它的「收集与复现」的一部分（问题清单及其证据）已由 S4.4（S4.4.1–S4.4.8）和 S4.5 覆盖；剩下的决定动作、修复、回归、记录与收尾由 S6.1、S6.2、S6.3、S6.4 承担。S3（S3.1–S3.7）、S4（S4.1–S4.3）做过的是上一批问题（定稿清单）的修复与回归，不覆盖 S6，所以 S6 不标跳过。正文的「记录与收尾」（第 65–69 行）在卡上分两处：S6.4 做执行史与清单销账，规则变更同步 [docs/design/design-v3.md](docs/design/design-v3.md) 和用户点头关单仍在未完成的 S5.1、S5.2。
- 用户审核：待用户审核

## 备注（写给任务所有者）

1. **S6 下没有 framework-maintain 前三步的子步骤，待确认。** 正文对这三步各有产出要求：第 25 行「产出：复现证据」、第 28 行「四层逐层排除，记录结论」、第 37–41 行的 P0/P1/P2 分级表。两张清单的条目若已带证据、层和级，这部分就由 S4.4、S4.5 覆盖；若没带，定位层与分级是由 S6.1 的「逐条定性」补做还是要另补子步骤，请求没写。整合结果按「问题来源与证据已由 S4.4、S4.5 覆盖」写，定位层与分级是否已覆盖我没有替你定。
2. **methodology-audit 的两处边界。** 其一，S6.1「逐条定性」如果包含「复核审计结论本身是否成立」，这一截落在说明的「验证任何需要确切收敛结果的产出」里；本表按文案（带 framework-maintain 前缀、归在决定动作下）判它不适用。其二，正文第 356、360 行写明出报告后可以由它实施修改（「实施修改时：逐目标逐条修改，写入前展示内容，等待用户确认」）；S4.4 清单里的处方若由审计会话自己实施，这一行和 framework-maintain 第 50–54 行都管得到，但不改变 S6.2 归 framework-maintain。
3. **用户裁定与正文默认做法不同，只告知。** framework-maintain 第 45–48 行（「P0/P1：按…派生问题卡」「一次只处理一个问题；多个问题分卡，不混」）和第 75 行（「禁止把多个问题塞进一张卡」）默认分卡；请求写明用户已裁定在本卡新增一步处理。本表按用户裁定判归属。
4. **S3.5「看板」的改动内容请求没展开。** 若它涉及 DSH 插件的 API 或设置事实，那一步需要 dsh-doc；它已完成，`from` 不改，这里只告知。
5. **带 `skill:` 前缀的子步骤怎么判展开还是重排，速查没有单列。** 本表按「单步只是一截→重排」（速查「判断单位」一行）字面判 S6.1–S6.4，现状不用挪动。若规则对这类子步骤另有约定，请按规则改。
6. **S4.5 与 S5 没有逐步结论。** S6 插在两步之间，按速查「再次评估」一行，前后两步都算改动过、应重判；按本次附加要求第 5 条，已有的 27 步不逐条写，所以本表没给这两步的逐步结论。
7. **缺的东西。** 步骤指纹未取（请求没给，我没读卡、没跑脚本）；6 个 DSH 内置 skill 的说明文件未取得，只凭描述判断。
