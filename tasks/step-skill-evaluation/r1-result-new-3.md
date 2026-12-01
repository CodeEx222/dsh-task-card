# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`r1-eval-new-3`（新模板组第三轮，速查补了四处之后、补「提取的子步骤记展开」之前；2026-11-25 17:25 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 17:29
- 对象：已有卡 `step-skill-evaluation`，这次是加步骤、不改目标——新增顶层步骤 S6 和子步骤 S6.1–S6.4（`from` 都填 framework-maintain），串在 S4 与 S5 之间（S4.5 的下一步由 S5 改指 S6，S6.4 的下一步指向 S5）
- 评估人：子代理（r1-eval-new-3），不是自评——没有参与这张卡的实现
- 读了哪些材料：
  - `tasks/step-skill-evaluation/r1-request-new-3.md`——全文第 1–92 行（本请求本身）
  - `packages/skill/skills/task-card/templates/skill-eval.md`——全文第 1–40 行（结论表格式）
  - `.agents/skills/framework-maintain/SKILL.md`——全文第 1–77 行（判为适用后读的正文：用途、七步流程、禁止事项）
  - `.agents/skills/methodology-audit/SKILL.md`——没读正文，只用 `Get-FileHash` 取了哈希
  - `diagnose-windows-sandbox-acl`、`dsh-doc`、`office`、`office-docx`、`office-pptx`、`office-xlsx`——只凭请求清单里的描述判断，没读正文，说明文件未取得
  - 没读：`tasks/step-skill-evaluation/` 下的其它文件、`docs/design/design-v3.md`、task-card 的三个规则文档（`gate-rules.md`、`task-format.md`、`dependency.md`）、`packages/skill/bin/instantiate-skeleton.mjs`
  - 宿主自动注入、不是评估人用工具读的：工作区 `AGENTS.md` 的内容、会话技能目录里 8 个 skill 的描述（与请求清单一致）
  - 另外运行过两条只读命令：`Get-FileHash -LiteralPath <路径> -Algorithm SHA256`（两个本地说明文件）、`Get-Date`
- 步骤指纹：未取。请求要求不读 `tasks/step-skill-evaluation/` 下的文件，脚本核对归任务所有者；请求里的对象只是概览，没有可以喂给 `instantiate-skeleton.mjs fingerprint` 的卡或草稿文件。评估人没有读、也没有运行脚本

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得 | 不适用 |
| framework-maintain | B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E | 适用 |
| methodology-audit | 30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8 | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

哈希用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测。`framework-maintain`、`methodology-audit` 取的是 `.agents/skills/` 下的说明文件；其余六个是 DSH 内置，说明文件没有去找，写"未取得"。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 说明原文「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read.」；整张卡（S1–S5 及其子步骤、新增 S6 及 S6.1–S6.4）处理的是 task-card 的步骤归属评估定稿和审计、复审查出的问题，从各步标题看没有一步是沙箱访问被拒 |
| dsh-doc | 不归 | 说明原文「Use when a task needs facts about DeepSeek Harness (DSH) itself」；卡的目标原文是「把定稿落地——开卡或改步骤前逐个 skill 评估这一步归谁管、用户确认后才落盘、脚本事后核对——并用这张卡自己走一遍」，验收 A2 写的四层是「规则契约、skill 文案、脚本实现、示例文档」，都是 task-card 自己的内容；对 S3.5「看板」的保留见备注 4 |
| framework-maintain | 归 | 说明原文「用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；卡上 S1 复现、S2 定位与分级、S3 修复、S4 回归、S5 记录与收尾都写「按 framework-maintain 规范执行」，新增的 S6.1–S6.4 是决定动作、修复、回归、记录与收尾，合起来就是这七步 |
| methodology-audit | 不归 | 说明原文「审查 Agent/Skill/工作流 设计的合理性」「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」；整张卡是一次框架维护落地（目标见 dsh-doc 一行），方法论审计只是其中 S4.4 一段（含 S4.4.1–S4.4.8），新增 5 步处理的是审计和复审已经查出的清单，不是再出一份审计报告 |
| office | 不归 | 说明原文「Create or edit Office files; inspect Office files or PDFs.」；从目标、验收草稿和各步标题看，整张卡的产出是 Markdown 任务卡、规则文档、脚本、测试和盲判包，没有 Office 文件或 PDF |
| office-docx | 不归 | 说明原文「Create, read, edit, and validate Word documents (.docx).」；从目标、验收草稿和各步标题看，整张卡不涉及 .docx |
| office-pptx | 不归 | 说明原文「Create, read, edit, and validate PowerPoint presentations (.pptx).」；从目标、验收草稿和各步标题看，整张卡不涉及 .pptx |
| office-xlsx | 不归 | 说明原文「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」；从目标、验收草稿和各步标题看，整张卡不涉及 .xlsx |

## 逐步结论（每一步归不归它管）

按请求「本次附加要求」第 5 条，逐步只覆盖这次新增的 5 步（S6、S6.1、S6.2、S6.3、S6.4），已有的 27 步没有逐条写。

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S6 | 适用 | 展开 | 文案写「按 framework-maintain 规范执行」，是阶段步骤。S6 要达成的结果（两张清单的问题处理到 S6.4「清单逐条销账」）达到这个 skill 的最终产出，也就是正文七步的最后一步「S7 记录与收尾」（正文第 65–69 行）。所以 S6 保留，它的步骤作为子步骤。七步里前面的「S1 收集与复现」「S2 定位层」（正文第 21–34 行）没有对应子步骤，按「阶段只做了一部分」写在下面的整合结果里 |
| framework-maintain | S6.1、S6.2、S6.3、S6.4 | 适用 | 展开 | 四步文案都带 `skill:framework-maintain` 前缀，是从正文提取的子步骤，逐条对得上：S6.1 对「S3 分级（决定动作）」「S4 决定动作」（正文第 36–48 行）；S6.2 对「S5 修复」（第 50–54 行）；S6.3 对「S6 回归」（第 56–63 行）；S6.4 对「S7 记录与收尾」（第 65–69 行） |
| methodology-audit | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」；这五步的文案是「决定动作」「修复」「回归」「记录与收尾」，产出是改动和销账。S6.3 的「重新出盲判包并请复审人补看」对应的是 framework-maintain 正文「S6 回归」里的「重新生成盲判包」和「交独立 agent 判卷」（正文第 61 行） |
| dsh-doc | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Use when a task needs facts about DeepSeek Harness (DSH) itself」；五步文案是清单定性、修复、测试与盲判包、执行史与销账，没有要查 DSH 自身的事实。S6.2「先契约后其他」的「其他」具体指哪些文件，请求里没有列，见备注 4 |
| diagnose-windows-sandbox-acl | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Use on Windows for unexpected DSH sandbox access denials」；五步文案里没有沙箱访问被拒的处理 |
| office | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create or edit Office files; inspect Office files or PDFs.」；从文案看，五步的产出是规则和脚本改动、测试与盲判结果、执行史，没有 Office 文件或 PDF |
| office-docx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create, read, edit, and validate Word documents (.docx).」；五步文案不涉及 .docx |
| office-pptx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create, read, edit, and validate PowerPoint presentations (.pptx).」；五步文案不涉及 .pptx |
| office-xlsx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」；五步文案不涉及 .xlsx |

## 整合结果

- 做了什么：展开 S6（framework-maintain 的阶段步骤，子步骤 S6.1–S6.4）；没有重排，也没有提议挪动原有步骤的编号和层级
- `from` 的变化：无。新增 5 步草案的 `from` 都已经是 framework-maintain，和判定一致；未完成的 S5、S5.1、S5.2 的 `from` 也已经是 framework-maintain
- 涉及已完成的步骤：
  - S6 不标跳过，保持未勾、待做：针对两张清单的「决定动作、修复、回归、记录与收尾」，没有已完成的步骤做过
  - 已由已完成步骤覆盖的部分：问题的来源，也就是清单本身，来自已完成的 S4.4（方法论审计报告）和 S4.5（独立复审报告）
  - 剩下的由新增步骤承担：决定动作 S6.1、修复 S6.2、回归 S6.3、记录与收尾 S6.4
  - 没有看到承担步骤的部分：正文的复现证据和定位层（见备注 2 第二点）
  - 已完成步骤的 `from` 都不改
- 用户审核：待用户审核

## 备注（写给任务所有者）

1. **步骤指纹没有取**，原因见上。需要的话请任务所有者对落盘后的卡自己跑一次 `fingerprint`。
2. **新增子步骤的文案与 framework-maintain 正文有五处不同**。这里只指出来，不替用户定：
   - 分卡：正文写「一次只处理一个问题；多个问题分卡，不混。」（第 48 行）、「禁止把多个问题塞进一张卡（记录会糊）」（第 75 行），P0/P1 要「派生问题卡」（第 45–46 行）；S6.1 写的是「两张清单合成一张」。请求背景说用户已裁定在本卡新增一步处理、不另开卡。
   - 复现和定位层：正文的「S1 收集与复现」（第 21–25 行，产出是复现证据）和「S2 定位层」（第 27–34 行）在新增子步骤里没有对应。S6.1 的「逐条定性」是否包含定级和定层，从文案看不出来；若不包含，这两步由哪一步承担，请求里没有写。
   - design-v3 同步：正文「S7 记录与收尾」要求「若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）」（第 69 行）；卡上由未完成的 S5.1 承担，排在 S6.4 之后。S6.4 的「变更记录」是否也指它，从文案看不出来。评估人没有读 design-v3.md，只引用正文对它的要求。
   - 盲判：S6.3 写「重新出盲判包并请复审人补看」，正文写「交独立 agent 判卷（P0/P1 必须；P2 可选）」（第 61 行）；两者是不是同一个动作，评估人拿不准。
   - 同步副本：正文把同步放在「S5 修复」，写的是「必须 `npm run skill:install` 同步已安装副本」（第 52–53 行）；S6.3 把它放在回归里，写的是「同步两处副本」。
3. **子步骤的展开还是重排**：S6.1–S6.4 是 S6 展开出来的子步骤，评估人没有再按「判断单位：单步」把它们逐个判成「只是其中一截」。若应当逐个判，请任务所有者裁定。
4. **dsh-doc 的保留**：任务级判「不归」，依据的是请求里 27 步的标题，S3.5「看板」只看到标题。若那一步或 S6.2 的「其他」要改看板（DSH 插件）的代码，逐步层面是否需要 dsh-doc，本次没有评。
5. **哈希的范围**：只有 `framework-maintain`、`methodology-audit` 两个说明文件实测了哈希，取的是 `.agents/skills/` 下的已安装副本，没有和 `workflows/`、`packages/skill/` 下的源码比对。
