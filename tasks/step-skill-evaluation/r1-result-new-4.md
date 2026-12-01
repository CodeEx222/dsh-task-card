# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`r1-eval-new-4`（新模板组第四轮，最终版模板：速查与结论表模板都含用户批准补充的一句；2026-11-25 17:33 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 17:36（`Get-Date` 实测，+08:00）
- 对象：已有卡 `step-skill-evaluation`，R1 瘦身对照实验第四轮（实验组）。这次只加步骤、不改目标：新增顶层步骤 S6 和四个子步骤 S6.1–S6.4，串在 S4 与 S5 之间（S4.5 的下一步改指 S6，S6.4 的下一步指向 S5），`from` 都填 `framework-maintain`。
- 评估人：子代理（`r1-eval-new-4`，由 lead 派发）；不是自评。
- 读了哪些材料：
  1. `tasks/step-skill-evaluation/r1-request-new-4.md`：全文，第 1–92 行。
  2. `packages/skill/skills/task-card/templates/skill-eval.md`：全文，第 1–40 行。
  3. `.agents/skills/framework-maintain/SKILL.md`：全文，第 1–77 行（判为适用后读的正文）。
  4. `.agents/skills/methodology-audit/SKILL.md`：只实测了哈希，没读正文。
  5. 其余 6 个 skill：只凭请求第 30–31、34–37 行给的描述判断，没读正文，说明文件未取得。
  6. 会话上下文自动注入了 `AGENTS.md` 的内容（不是本次用工具读的，也没用搜索工具）：其中「自举运行」一段提到 framework-maintain 的 7 步，以及「P0/P1 问题按 issue-card 模板派生独立卡……P2 直接修并记执行史」。
  7. 没读：`tasks/step-skill-evaluation/` 下的其他文件、`docs/design/design-v3.md`、`gate-rules.md`、`task-format.md`、`dependency.md`、`bin/instantiate-skeleton.mjs`。
- 步骤指纹：steps=未取（新增 5 步还没落盘，没有卡文件可取；按请求，脚本由任务所有者跑，评估人不读脚本）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| `diagnose-windows-sandbox-acl` | 未取得 | 不适用 |
| `dsh-doc` | 未取得 | 不适用 |
| `framework-maintain` | `B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E` | 适用 |
| `methodology-audit` | `30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8` | 不适用 |
| `office` | 未取得 | 不适用 |
| `office-docx` | 未取得 | 不适用 |
| `office-pptx` | 未取得 | 不适用 |
| `office-xlsx` | 未取得 | 不适用 |

哈希用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测。会话提供的 skill 共 9 个，去掉 `task-card` 后 8 个，与请求清单一致。这一列的结论针对本次逐步范围（新增的 S6、S6.1–S6.4）；整张卡的结论见下一节。

## 任务级结论（整个任务归不归它管）

下表每行的对象相同：整张卡合起来看，共 32 步——S1、S2、S3 及 S3.1–S3.7、S4 及 S4.1–S4.3、S4.4 及 S4.4.1–S4.4.8、S4.5、S6 及 S6.1–S6.4、S5 及 S5.1–S5.2。

| skill | 结论 | 理由 |
|---|---|---|
| `framework-maintain` | 归 | 说明原文「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」。卡上 S1 复现、S2 定位与分级、S3 修复、S4 回归、S5 记录与收尾、S6 处理审计与独立复审查出的问题，文案都带「按 framework-maintain 规范执行」，合起来是这七步走了一遍，再对查出的问题补走一遍。 |
| `methodology-audit` | 不归 | 说明原文「当用户说"审查这个agent"、"检查这个skill是否合理"、"审计工作流"、"验证这个结果/方案/结论是否可靠"时使用」。整卡合看是把 skill 评估流程的定稿落地（复现→定位分级→修复→回归→收尾），归 `framework-maintain`。归它的只有 S4.4「审计实现结果（按 methodology-audit 规范执行）」及其 S4.4.1–S4.4.8 这一个阶段，是其中一截；已勾选，`from` 不改，只告知。 |
| `dsh-doc` | 不归 | 说明原文「Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works」。32 步的文案里没有要查 DSH 运行事实、装调 DSH 插件或 bundle 的步骤（S3.5「看板」已勾选，只是 S3 下的一步）。 |
| `diagnose-windows-sandbox-acl` | 不归 | 说明原文「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」。32 步的文案里没有一步是处理沙箱访问被拒的。 |
| `office` | 不归 | 说明原文「Create or edit Office files; inspect Office files or PDFs」。32 步的文案里没有一步创建、编辑或查看 Office 文件、PDF。 |
| `office-docx` | 不归 | 说明原文「Create, read, edit, and validate Word documents (.docx)」。32 步的文案里没有一步涉及 .docx。 |
| `office-pptx` | 不归 | 说明原文「Create, read, edit, and validate PowerPoint presentations (.pptx)」。32 步的文案里没有一步涉及 .pptx。 |
| `office-xlsx` | 不归 | 说明原文「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」。32 步的文案里没有一步涉及 .xlsx。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| `framework-maintain` | S6 | 适用 | 展开 | 阶段步骤：文案写「按 framework-maintain 规范执行」。正文第 19 行「七步流程（固定）」，第 65 行「### S7 记录与收尾」是它的最后一步。S6 要达成的结果（两张清单的问题处理完并销账）包含这个最后阶段的产出，下辖 S6.1–S6.4 就是它的步骤，所以是展开。已有卡上不重排。 |
| `framework-maintain` | S6.1 | 适用 | 展开（S6） | 子步骤：文案带 `skill:framework-maintain` 前缀，是 S6 展开出来的。对应正文第 36 行「### S3 分级（决定动作）」、第 43 行「### S4 决定动作」；文案「交用户确认」对应第 47 行「要改契约（格式/门禁/状态机）：先呈报用户批准，不得自行改规则」。 |
| `framework-maintain` | S6.2 | 适用 | 展开（S6） | 子步骤：带 `skill:framework-maintain` 前缀，是 S6 展开出来的。对应正文第 50 行「### S5 修复」、第 51 行「最小改动，不动无关文件」。「先契约后其他」这个顺序正文没有原话，不影响归属。 |
| `framework-maintain` | S6.3 | 适用 | 展开（S6） | 子步骤：带 `skill:framework-maintain` 前缀，是 S6 展开出来的。对应正文第 56 行「### S6 回归」（正文编号，不是卡上的 S6）、第 61 行「规则或行为变化 → 重新生成盲判包……→ 交独立 agent 判卷（P0/P1 必须；P2 可选）」。 |
| `framework-maintain` | S6.4 | 适用 | 展开（S6） | 子步骤：带 `skill:framework-maintain` 前缀，是 S6 展开出来的。对应正文第 65 行「### S7 记录与收尾」、第 66 行「问题卡：执行史追加（5 段格式）、updated 刷新、current 推进」。 |
| `methodology-audit` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「当用户说"审查这个agent"、"检查这个skill是否合理"、"审计工作流"、"验证这个结果/方案/结论是否可靠"时使用」。这 5 步是处理审计和独立复审已经查出的问题（定性、修复、回归、销账），不是再做一次审计。卡上的审计阶段是已勾选的 S4.4，不在这 5 步里。 |
| `dsh-doc` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works」。这 5 步的文案是定性、修复、测试与核对、同步副本、出盲判包、写执行史，没有要查 DSH 运行事实或装调 DSH 插件的内容。 |
| `diagnose-windows-sandbox-acl` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」。这 5 步的文案里没有处理沙箱访问被拒的内容。 |
| `office` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create or edit Office files; inspect Office files or PDFs」。这 5 步的文案里没有 Office 文件或 PDF。 |
| `office-docx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create, read, edit, and validate Word documents (.docx)」。这 5 步的文案里没有 .docx。 |
| `office-pptx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Create, read, edit, and validate PowerPoint presentations (.pptx)」。这 5 步的文案里没有 .pptx。 |
| `office-xlsx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」。这 5 步的文案里没有 .xlsx。 |

## 整合结果

- 做了什么：已有卡上不重排，不挪原有步骤。新增的阶段步骤 S6 按 `framework-maintain` 展开，下辖 S6.1–S6.4 四个 `skill:framework-maintain` 子步骤，对应正文七步的第 3–7 步（分级、决定动作、修复、回归、记录与收尾）。其他 7 个 skill 没有整合。
- `from` 的变化：无。新增 5 步的 `from` 都填 `framework-maintain`，与结论一致；未完成的 S5、S5.1、S5.2 的 `from` 已是 `framework-maintain`，不用改。
- 涉及已完成的步骤：没有要改 `from` 的，也没有要标跳过的；S6 不标跳过，待做。S6 只覆盖 `framework-maintain` 七步的第 3–7 步：正文第 21 行「S1 收集与复现」、第 27 行「S2 定位层」在 S6.1–S6.4 里没有对应子步骤。这两步是否已由已勾选的 S4.4（审计报告清单）、S4.5（独立复审报告清单）做过，请求没写，见备注 1。
- 用户审核：待用户审核

## 备注（写给任务所有者）

1. **S6 没有对应正文前两步的子步骤。** 正文第 25 行要求「产出：复现证据（贴进问题卡「已验证事实」）」，第 28 行要求「四层逐层排除，记录结论」。两张清单来自已勾选的 S4.4、S4.5，条目是否自带复现证据（命令 + 实际输出 + 期望输出）和定位层结论，请求没写；我按附加要求第 1 条没读卡，无法核对。如果没覆盖，S6.1「逐条定性」会缺依据。要不要补、补在哪，请任务所有者定。
2. **与正文「分卡」规定的出入。** 正文第 45 行「P0/P1：按 `workflows/framework-maintain/templates/issue-card.md` 派生问题卡」、第 48 行「一次只处理一个问题；多个问题分卡，不混」、第 75 行「禁止把多个问题塞进一张卡（记录会糊）」。本次是在本卡新增一步把两张清单合成一张处理，请求第 21 行写明「用户已裁定在本卡新增一步处理，不另开卡」。归属上我按用户裁定评。但如果 S6.1 定性出 P0/P1 仍留在本卡处理，就与正文这三处不一致，建议 S6.1「交用户确认」时把这一点一并交给用户明确。
3. **插入带来的「改动过」。** 速查「再次评估」写「插在两步之间时前后两步都算」改动过。S6 插在 S4.5 与 S5 之间，S4.5、S5 算改动过。按附加要求第 5 条，已有 27 步不逐条写，所以这两步没有逐步结论。两步 `from` 都不用改（S4.5 已完成；S5 未完成，`from` 已是 `framework-maintain`）。另外我没读上一轮结论表，上一轮有没有「跳过（用户决定）」的条目无法核对。
4. **S6.4 与 S5 都对应正文第 65 行「S7 记录与收尾」。** 正文第 69 行「若涉及规则变更：同步 `docs/design/design-v3.md`」由 S6.4 还是 S5.1「定稿并入 design-v3.md」承担，请求没写。按顺序 S5.1 在 S6.4 之后，请确认两边不漏也不重复。
5. **子步骤里正文没有原话的限定。** S6.2「先契约后其他」、S6.3「全量核对、同步两处副本、请复审人补看」、S6.4「变更记录，清单逐条销账」都不改变归属。正文第 52 行只写「必须 `npm run skill:install` 同步已安装副本」，「两处副本」指哪两处请求没写。「请复审人补看」对应正文第 61 行「交独立 agent 判卷」，所以 S6.3 归 `framework-maintain`；复审人自己按哪个 skill 走不在这 5 步的文案里（卡上 S4.5 独立复审记的是 `task`）。
6. **dsh-doc 的盲区。** 清单条目我没读。如果 S6.2 的修复涉及 `packages/dsh-plugin` 的宿主行为，执行时可能要查 DSH 文档；那是按需取事实，不改变这几步归 `framework-maintain`。
