# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`r1-eval-old`（旧模板对照组，2026-11-25 17:06 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 17:08（实测）
- 对象：已有卡 `step-skill-evaluation`，这次只加步骤、不改目标（对照组，旧模板）。在 S4 与 S5 之间新增顶层步骤 S6「处理审计与独立复审查出的问题（按 framework-maintain 规范执行）」和四个子步骤 S6.1–S6.4；S4.5 的 `next` 由 S5 改指 S6，S6.4 的 `next` 指向 S5。任务级结论针对整张卡（已有 27 步加新增 5 步），逐步结论只覆盖新增的 5 步。
- 评估人：子代理（r1-eval-old；没参与出草稿，不是自评）
- 读了哪些材料：
  - 评估请求 `tasks/step-skill-evaluation/r1-request-old.md`：全文（1–65 行）。该目录下的其他文件按要求没读。
  - task-card 规则与模板（`packages/skill/skills/task-card/` 下）：
    - `templates/skill-eval.md`：全文（1–40 行）
    - `references/gate-rules.md`：全文（1–168 行）
    - `references/task-format.md`：全文（1–612 行）
    - `references/dependency.md`：全文（1–128 行）
    - `references/workflows.md`：用搜索工具看了含「展开 / 重排 / 必走」的 9 行（31、37、44、46、48、57、59、108、109 行），又读了第 28–63 行；其余没读
  - task-card 脚本 `packages/skill/bin/instantiate-skeleton.mjs`：第 1–2188 行，没读到文件末尾
  - skill 说明与正文：
    - `framework-maintain`：`.agents/skills/framework-maintain/SKILL.md` 全文（1–77 行）
    - `methodology-audit`：`.agents/skills/methodology-audit/SKILL.md` 全文（1–444 行；为核对 S6.1 是不是它的活才读的）
    - 其余 6 个（`diagnose-windows-sandbox-acl`、`dsh-doc`、`office`、`office-docx`、`office-pptx`、`office-xlsx`）：只凭请求里给的描述判断，没读正文
  - 跑过的命令：`Get-FileHash`（只算两个说明文件的哈希）、`Get-Date`。没有写任何文件。
  - 没读：`docs/design/design-v3.md`、`templates/skill-eval-request.md`、task-card 的 `recovery.md` 与 `delegation.md`。
- 步骤指纹：steps=未取到。缺的是落盘前的那份草稿文件：`fingerprint` 子命令只接受磁盘上的卡文件路径（脚本第 1324–1334 行），而这次新增的 5 步只在请求里以文字给出，没有落盘成文件；按要求也没读现有卡、没写文件。请求对已有 27 步只给了概览，没法按最终落盘的版本重建步骤清单。请在用户确认后、落盘前，对最终草稿跑 `node packages/skill/bin/instantiate-skeleton.mjs fingerprint <草稿 task.md>`，把结果填进评估行。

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

哈希用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测，照输出原样写（大写）。6 个 DSH 内置 skill 的说明文件在应用包内，取不到。清单里的结论是本次范围内的结论：`methodology-audit` 在卡上只管已勾的 S4.4（含 S4.4.1–S4.4.8），对整张卡和新增的 5 步都不适用。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 说明限定「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；整张卡是 task-card 自己的框架维护，请求里没有任何沙箱访问被拒的现象。 |
| dsh-doc | 不归 | 说明限定「Use when a task needs facts about DeepSeek Harness (DSH) itself」；整张卡是 task-card 的框架维护，流程归 framework-maintain，目标里没有要查 DSH 自身功能或 API 的地方。 |
| framework-maintain | 归 | 说明写「用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」，正文用途是「用户报告“框架不对/不好用”时，按固定步骤处理」；卡上 S1–S5 和新增的 S6 都标着「按 framework-maintain 规范执行」。 |
| methodology-audit | 不归 | 说明写「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出」；它只管卡上已勾的 S4.4 这一段（审计实现结果），整张卡的目标是把定稿落地，不是出审计报告。 |
| office | 不归 | 说明是「Create or edit Office files; inspect Office files or PDFs.」；整张卡的产物是 Markdown 任务卡、契约文档和测试结果。 |
| office-docx | 不归 | 说明是「Create, read, edit, and validate Word documents (.docx).」；整张卡没有 Word 文档。 |
| office-pptx | 不归 | 说明是「Create, read, edit, and validate PowerPoint presentations (.pptx).」；整张卡没有演示文稿。 |
| office-xlsx | 不归 | 说明是「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」；整张卡没有 Excel 工作簿。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S6 | 适用 | 展开 | 正文 §1「七步流程（固定）」的后五步是「S3 分级（决定动作）」「S4 决定动作」「S5 修复」「S6 回归」「S7 记录与收尾」。S6 要达成的结果（两张清单上的问题处理完、回归、销账）就是这五步走完的状态，所以 S6 保留为阶段步骤，这五步作为它的子步骤。已有卡上不重排（`gate-rules.md` §1c「已有卡上不重排：重排要改原有步骤的编号」）。 |
| framework-maintain | S6.1、S6.2、S6.3、S6.4 | 适用 | 展开 | 这四步是从正文 §1 提取的子步骤：S6.1 对应「S3 分级（决定动作）」和「S4 决定动作」（「要改契约（格式/门禁/状态机）：先呈报用户批准」），S6.2 对应「S5 修复」，S6.3 对应「S6 回归」（「重新生成盲判包：`node tests/blind/build.mjs` → 交独立 agent 判卷」），S6.4 对应「S7 记录与收尾」。文案带 `skill:framework-maintain` 前缀、`from` 写该 skill 名，符合契约 §3.2「从 skill 展开出来的子步骤……都写该 skill 名」。单看每一步都只是七步里的一截，但它们是新提取的子步骤，不是原有步骤，跟随 S6 记展开。 |
| methodology-audit | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 它的最终产出是正文 §8 的「方法论审计报告」，后续是 §9 的「需要我帮你实施修改吗？」；S6 做的是两份报告出来之后的事。S6.1 是把两张清单「逐条定性，交用户确认」，属 framework-maintain 的分级与决定动作，不是再出一份 PASS/FAIL/WARN 报告。S6.2 的修复只沾到它 §9 的后续一句「实施修改时：逐目标逐条修改，写入前展示内容，等待用户确认」，这一步的规范是 framework-maintain 的「S5 修复」；回归和记录不在它的步骤里。 |
| dsh-doc | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明限定「a task needs facts about DeepSeek Harness (DSH) itself」；这五步处理的是 task-card 自己的契约、文案、脚本、示例（framework-maintain §1「S2 定位层」列的四层），草稿文案里没有一步是在查 DSH 的功能、插件或 API。 |
| diagnose-windows-sandbox-acl | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明限定「Use on Windows for unexpected DSH sandbox access denials」；请求里没有工作区写入或列目录被拒的现象，这五步的内容与沙箱 ACL 无关。 |
| office | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明是「Create or edit Office files; inspect Office files or PDFs.」；这五步的产物是卡上的记录、契约文档和测试结果，没有 Office 文件或 PDF。 |
| office-docx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明是「Create, read, edit, and validate Word documents (.docx).」；这五步没有 Word 文档。 |
| office-pptx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明是「Create, read, edit, and validate PowerPoint presentations (.pptx).」；这五步没有演示文稿。 |
| office-xlsx | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明是「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」；这五步没有 Excel 工作簿。 |

## 整合结果

- 做了什么：展开 S6 → framework-maintain（4 步）。S6 保留为阶段步骤（文案「按 framework-maintain 规范执行」，`from: framework-maintain`），framework-maintain §1 的后五步作为子步骤 S6.1–S6.4：「S3 分级（决定动作）」与「S4 决定动作」合成 S6.1，「S5 修复」「S6 回归」「S7 记录与收尾」依次是 S6.2、S6.3、S6.4。没有重排（已有卡上不重排）；其余 7 个 skill 没有可归并的步骤。
- `from` 的变化：无。S6、S6.1–S6.4 保持草稿写的 `framework-maintain`。
- 涉及已完成的步骤：无。已有 27 步按请求范围没有逐条重判，已勾的 24 步编号、`from`、层级、先后都不动；碰到已勾步骤的只有 S4.5 的 `next` 由 S5 改指 S6，这是在已勾步骤后面插新步骤（`dependency.md` §3.4「允许在已勾的步骤后面插新步骤」）。S6 不标跳过：这个阶段还有没做的事。
- 用户审核：待用户审核

## 备注（写给任务所有者）

1. 指纹没取到，原因见上；落盘前要对最终草稿补取。
2. 请求只给了两条边（S4.5 → S6、S6.4 → S5），没提 S6 自己的 `next` 和 `current`。按 `workflows.md` §3.1 第 3 条，S6 的 `next` 要指向 S6.1。S6 没标跳过却排在当前步骤（S5 或 S5.1，请求没写）前面，`current` 要移到 S6.1（`task-format.md` §3.3「`current` 下钻到第一个新增子步骤」）；不移的话，卡上写了 `entry` 时 `check` 会报「当前步骤之前的路线上有没勾也没跳过的步骤」。
3. 收据：S6.1–S6.4 的文案带 `skill:framework-maintain` 前缀，执行史要补一行 `展开 S6 → framework-maintain（4 步）`，否则落盘后 `check` 会提醒缺收据。
4. 展开没有覆盖 framework-maintain 的前两步：「S1 收集与复现」「S2 定位层」在 S6 下没有子步骤。按 `dependency.md` §3.4「部分被覆盖的，在决策里写明哪一部分已由哪步覆盖、剩下的由哪些步骤承担」，请在关键决策里写明这两段对 S6 这批问题由谁承担。两张报告的清单我没看到，无法判断是不是每条都带了复现证据和所在层；没带的，S6.1 逐条定性时要补。
5. S6.1 把正文里两个可独立勾选的步骤（「S3 分级（决定动作）」「S4 决定动作」）合成了一步，和 `workflows.md` §3.1 第 2 条「每个可独立勾选的步骤生成一个子节点」有出入。保持合并还是拆成两步，请用户定；收据里的步数跟着实际写。
6. 和 framework-maintain 正文有出入的地方：正文「S4 决定动作」写「一次只处理一个问题；多个问题分卡，不混」，P0/P1 要「派生问题卡」，§2 还写「禁止把多个问题塞进一张卡（记录会糊）」；本卡是用户裁定「在本卡新增一步处理，不另开卡」，两张清单合成一张。建议记一条偏离决策，写明用户裁定和理由，免得执行 S6.1 时按正文去派生问题卡。
7. S6.4 和 S5 都叫「记录与收尾」。正文「S7 记录与收尾」里的「若涉及规则变更：同步 `docs/design/design-v3.md`」和「关单」在本卡由 S5.1、S5.2 承担。落盘时在决策或文案里把两者的范围分开：S6.4 只管这一轮的执行史、变更记录和销账。
8. 两处小出入，不影响归属。一是正文把「改了 skill 内容……→ 必须 `npm run skill:install` 同步已安装副本」放在「S5 修复」里，草稿放在 S6.3 回归；「同步两处副本」指哪两处，请求没说明，我没法核对。二是 `workflows.md` §3.1 第 2 条写的子步骤文案是「`skill:<skill-name> <步骤原文>`」，草稿在步骤名后面加了冒号和说明；前缀与 `from` 一致，脚本不拦。
9. 按 `task-format.md` §4.7 第 5 条「插在两步之间时，前后两步都算改动过」，S4.5 和 S5 算改动过的步骤。本次按请求范围没有重判它们；两者的 `from` 没变（S4.5 是 `task`，S5 是 `framework-maintain`），都在合法范围内。
10. `dsh-doc` 判不适用，依据是草稿文案和卡的目标。两张清单的内容我没看到。如果清单里有落在看板（DSH 插件）或宿主怎么提供 skill 清单这类 DSH 自身行为上的条目，S6.2 修复时按 `dsh-doc` 查事实即可，`from` 不用改。
