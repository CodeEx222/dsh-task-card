# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 再次评估：对象是已有卡 `board-preview-locate` 加新增的子步骤 S6.1。本表覆盖 `tasks/board-preview-locate/skill-eval.md`（上一轮是 2026-12-01 15:36 那一版）。

- 日期：2026-12-01 16:19
- 对象：已有卡 `board-preview-locate`。这次给未完成的 S6 加一个子步骤 S6.1「给看板标签类型加 `keepMounted: true`，让切到预览再切回后看板状态不丢；重建并请用户复测」和验收 A10；S6 的 `next` 改指 S6.1，`current` 下钻到 S6.1，S6.1 的 `from` 暂填 `dsh-doc`；其余步骤不动。评的是待落盘的草稿 `tasks/board-preview-locate/.handoff/task-draft.md`，共 11 个节点：S1–S6，S2 下有 S2.1–S2.4，S6 下有 S6.1。任务级对 11 个节点整体重判；逐步只重判 S6.1，没改动过的步骤沿用上一轮。
- 评估人：子代理 eval-keep-mounted（没参与出草稿，不是自评）
- 读了哪些材料：
  - 请求 `tasks/board-preview-locate/.handoff/eval-request.md` 第 1–71 行（全文）
  - 模板 `.agents/skills/task-card/templates/skill-eval.md` 第 1–40 行（全文）
  - 对象 `tasks/board-preview-locate/.handoff/task-draft.md` 第 1–133 行（全文）
  - 上一轮结论表 `tasks/board-preview-locate/skill-eval.md` 第 1–81 行（全文）
  - `dsh-doc` 的 `SKILL.md` 第 1–41 行（全文；宿主内置、在安装包归档内，用文件读取工具读；它的 `references/`、`templates/` 没读）
  - 其余 7 个 skill 只凭请求里的宿主描述判断，没读正文
  - 没读：现有卡 `tasks/board-preview-locate/task.md`（请求写明不必再读）、其他任务卡、设计文档、规则文档、脚本
- 步骤指纹：steps=b3f42819d17d（评估人对草稿实跑取到；整合没有再改步骤，就是最终落盘的版本）
- 引文核对：任务所有者对过 `dsh-doc` 说明第 8、10、12–16 行与「Read next」表里 `references/verification.md` 一行，文字与行号属实；并按评估人备注 1 的请求核对过：现有卡与草稿之间，除了 S6 的 `next`、`current`、新增的 S6.1 和验收 A10，没有别的步骤改动。

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得（在安装包归档内，原生工具读不了） | 适用（S2 一支与新增的 S6.1；S6 归任务自己） |
| framework-maintain | b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e（与上一轮相同） | 不适用 |
| methodology-audit | 30a16f6bc04f3e466b56a25eb18d46ed3615ccc2e7d16e6e3e93e23cb1c5dfe8（与上一轮相同） | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

计数：一共 8 个，评了 8 个。适用 1 个（`dsh-doc`），不适用 7 个，不确定 0 个（S6 沿用上一轮的用户裁定，记在任务自己名下）。

哈希口径：两个本地 skill 写的是 `.agents/skills/<名字>/SKILL.md` 这一个文件的 SHA256（评估人用 `Get-FileHash -Algorithm SHA256` 实测），不是契约 §3.8 定义的 skillHash。其余 6 个两轮都没取到；其中 `dsh-doc` 读了正文，另 5 个只凭宿主给的描述判断。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 描述限定「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read.」。S1–S6 与 S6.1 合起来是一次看板插件的功能改进加用户实测收尾，不是一次访问被拒的排查。新增的 S6.1 是改插件里标签类型的声明并重建、复测，不改变这个结论。 |
| dsh-doc | 不归 | 说明第 8 行的最终产出是「Answer questions about DSH from the documentation and source of the installed version, not from memory, and extend DSH through bundles installed in the current profile.」，步骤清单是查事实的顺序（第 12–16 行「Find facts in this order」）。S1–S6 与 S6.1 合起来是一次功能开发加实测收尾；查宿主事实这一段（预览接口、文件地址写法、`keepMounted` 的语义）都在卡外完成，没有列成卡上步骤，所以整体不算一次 dsh-doc 流程。其中 S2 一支（S2、S2.1–S2.4）和新增的 S6.1 归它，见逐步结论。 |
| framework-maintain | 不归 | 描述：「用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）。Use when the user says 框架维护 / 发现框架问题 / run framework maintain.」。S1–S6 与 S6.1 合起来是看板插件的新功能开发加按实测反馈的补全，卡上没有一步按七步走，也没有触发语。新增 S6.1 的来源算不算「框架问题」，见备注 3。 |
| methodology-audit | 不归 | 描述的产出是「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」，触发语是「审查这个agent」「检查这个skill是否合理」「审计工作流」「验证这个结果/方案/结论是否可靠」。S1–S6 与 S6.1 合起来的产出是改好的插件、同步的文档、用户实测通过（S6.1 多一条用户复测），没有审计报告，用户也没说触发语。 |
| office | 不归 | 描述：「Create or edit Office files; inspect Office files or PDFs.」。S1–S6 与 S6.1 合起来不创建、编辑、检视任何 Office 文件或 PDF，也没有渲染、转换、重算。 |
| office-docx | 不归 | 描述：「Create, read, edit, and validate Word documents (.docx).」。S1–S6 与 S6.1 合起来不涉及 `.docx`。 |
| office-pptx | 不归 | 描述：「Create, read, edit, and validate PowerPoint presentations (.pptx).」。S1–S6 与 S6.1 合起来不涉及 `.pptx`。 |
| office-xlsx | 不归 | 描述：「Create, read, edit, and validate Excel workbooks, data, and formulas (.xlsx).」。S1–S6 与 S6.1 合起来不涉及 `.xlsx`。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| diagnose-windows-sandbox-acl | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】描述：「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read.」。这十步是插件内的滚动定位（S1）、调宿主预览接口与退回系统程序（S2 一支）、页签（S3）、类型检查构建测试（S4）、改文档（S5）、用户实测与收尾（S6），没有一步以「访问被拒」为要解决的问题；S2.4 那种预览不了是草稿写明的宿主限制，属描述末句「Expected confinement denials need no ACL repair.」。理由同上一轮本表同名行；本轮按描述把这十步复核了一遍，结论不变。 |
| diagnose-windows-sandbox-acl | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1（草稿第 92 行）是给插件的标签类型声明加 `keepMounted: true`、重建、请用户复测，要解决的是切回看板后状态丢失，不是访问被拒。 |
| dsh-doc | S2, S2.1, S2.2, S2.3, S2.4 | 适用 | —（只写 `from`，不改步骤内容） | 【沿用上一轮】描述：「Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature … of the running installation works」；说明第 8 行：「Answer questions about DSH from the documentation and source of the installed version, not from memory」。这几步改的是插件与宿主预览的对接，依据的事实记在草稿「已验证事实」（第 51–54 行）；dsh-doc 的步骤清单是查事实的顺序（说明第 12–16 行），查证已在卡外完成，提取不出尚待做的可勾选步骤，按速查「提取不出可勾选的步骤」只写 `from`。理由同上一轮本表同名行。沿用的依据见备注 5。 |
| dsh-doc | S6.1 | 适用 | —（只写 `from`，不改步骤内容） | 【本轮重判】描述：「a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature … of the running installation works」。S6.1 依据的是一条宿主事实，请求原话「宿主右栏的说明里写：标签类型声明 `keepMounted: true` 时，访问过的面板在切标签、切会话、收起、停靠之间保留；默认不保留。做 S6.1 要依据这条宿主事实」（草稿 D10，第 76 行），和 S2 一支同性质。展开还是重排：S6.1 的结果（标签类型多一个声明、重建、复测）达不到也包含不了说明第 8 行的最终产出「…and extend DSH through bundles installed in the current profile」，按字面只是其中一截；但 dsh-doc 的步骤清单是查事实的顺序（第 12–16 行「Find facts in this order」：运行时检查→已安装文档与包源码→说明未验证项），做不了主干，已有卡上也不重排；这条事实已在卡外查到，提取不出尚待做的可勾选步骤，所以和 S2 一支同口径，只写 `from`（草稿第 28 行已填 `dsh-doc`）。归 `dsh-doc` 的是「依据宿主事实」这一截；重建与复测是任务自己的实施和验证，说明第 10 行写明「Loading this skill does not authorize changes.」。实施时要再查，入口是说明「Read next」表里对得上的两行：「Choose extension points, contexts, and state mechanisms」（`references/practices.md`）、「Verify a page or panel, review its user experience, or work without browser control」（`references/verification.md`）；D10 写的判错暴露点（加完复测仍回到列表首页）届时要再查宿主对面板保留的实际条件，仍在 `dsh-doc` 名下。 |
| dsh-doc | S6 | 不确定 → 已裁定归任务自己（`from: task`） | — | 【沿用上一轮的用户裁定】上一轮的理由：S6 的主体是用户页面实测与关单，本身不需要 DSH 事实；拿不准的是其中「按实测结果处理『切回看板后状态丢失』」这一截（草稿第 91 行）要不要查宿主标签页行为。用户裁定：归任务自己，实测后若确实要查，按加步骤流程补一步并标 `dsh-doc`。S6 本身没改动过，沿用。裁定里的前提这次已兑现：那一截另补成 S6.1 并标了 `dsh-doc`（见上一行），所以 S6 自己仍归任务自己。 |
| dsh-doc | S1, S3, S4, S5 | 不适用 | — | 【沿用上一轮】描述的触发条件是「a task needs facts about DeepSeek Harness (DSH) itself」；说明第 10 行：「Loading this skill does not authorize changes.」。S1 是在 `flow.tsx` 里给滚动容器加定位，S3 是插件自己的页签顺序、默认值与提示文字，S4 是 `tsc --noEmit`、构建与各套测试，S5 是改项目内的 Markdown 文档，都不需要 DSH 的事实。理由同上一轮本表同名行（用户裁定取窄义）。 |
| framework-maintain | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】说明文件哈希与上一轮相同。描述：「用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）。Use when the user says 框架维护 / 发现框架问题 / run framework maintain.」。S1–S3 是实现，S5 是文档同步，都不是在处理用户报告的框架问题；S4 的「回归」、S6 的「收尾」只与七步里的两步同名，对象不同。理由同上一轮本表同名行。 |
| framework-maintain | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 是在本卡范围内补一处插件行为：草稿 D7（第 73 行）把「看板标签要不要加 `keepMounted`」列为本卡「这次不做…等实测后再定」的事项，D10（第 76 行）按实测结果定下要做；做法是加一个声明、重建、复测，不走七步，用户也没说触发语。草稿里按框架维护流程处理的是另一件事（D9、D11 的检查脚本误报），它要另开问题卡，不在本卡步骤内。拿不准的点见备注 3。 |
| methodology-audit | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】说明文件哈希与上一轮相同。描述：「…生成 PASS/FAIL/WARN 报告并给出可操作的修改方案。当用户说『审查这个agent』、『检查这个skill是否合理』、『审计工作流』、『验证这个结果/方案/结论是否可靠』时使用。」。卡上没有一步的产出是审计报告：S4 的产出是类型检查、构建、测试结果（A7），S6 的产出是用户页面实测与关单，S1–S3、S5 是实现与文档。理由同上一轮本表同名行。 |
| methodology-audit | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 的产出是改过的插件和用户复测结果（A10），不是审计报告，也没有触发语。 |
| office | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】描述：「Create or edit Office files; inspect Office files or PDFs.」。这十步不创建、编辑、检视 Office 文件或 PDF，也没有渲染、转换、重算；草稿提到宿主预览「支持 Markdown、代码、图片、PDF、Office」只是陈述宿主能力。理由同上一轮本表同名行；本轮按描述复核，结论不变。 |
| office | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 不涉及 Office 文件或 PDF。 |
| office-docx | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】描述：「Create, read, edit, and validate Word documents (.docx).」。这十步改的是插件客户端界面与测试（S1–S4）、Markdown 文档（S5），做用户页面实测（S6），都不涉及 `.docx`。理由同上一轮本表同名行；本轮按描述复核，结论不变。 |
| office-docx | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 不涉及 `.docx`。 |
| office-pptx | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】描述：「Create, read, edit, and validate PowerPoint presentations (.pptx).」。这十步改的是插件客户端界面、测试与 Markdown 文档，做用户页面实测，都不涉及 `.pptx`。理由同上一轮本表同名行；本轮按描述复核，结论不变。 |
| office-pptx | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 不涉及 `.pptx`。 |
| office-xlsx | S1, S2, S2.1, S2.2, S2.3, S2.4, S3, S4, S5, S6 | 不适用 | — | 【沿用上一轮】描述：「Create, read, edit, and validate Excel workbooks, data, and formulas (.xlsx).」。S2.1 的「单测」和 S4 的「各套测试」是代码测试，不是表格公式；这十步都不涉及 `.xlsx`。理由同上一轮本表同名行；本轮按描述复核，结论不变。 |
| office-xlsx | S6.1 | 不适用 | — | 【本轮重判】同一句描述。S6.1 不涉及 `.xlsx`。 |

## 整合结果

- 做了什么：没有展开，没有重排。新增的 S6.1 判归 `dsh-doc`，和 S2 一支一样只写 `from`（步骤清单是查事实的顺序，提取不出可勾选的步骤），步骤内容不变；其余 7 个 skill 对 S6.1 不适用。没改动过的步骤 S1–S6 结论照上一轮。
- `from` 的变化：没有新的变化。S6.1 草稿已填 `dsh-doc`（草稿第 28 行），评估意见相同，保持；S6 保持 `task`；S1–S5 不变。
- 涉及已完成的步骤：无。S1、S2、S2.1–S2.4、S3、S4、S5 已完成，`from` 不改。S6.1 针对的是 S2 一支引入的「切到预览再切回」场景，那一支本来已标 `dsh-doc`，不用回头改。
- 用户审核：确认（2026-12-01 16:25）。用户没有改动；评估人备注的处理见下面「任务所有者的裁定」。

## 备注（给任务所有者）

1. **「改动过」没有对照现有卡。** 请求写明草稿是"现有卡 + 新增 S6.1"、不动其他步骤，并且不必再读现有卡，所以我没读 `tasks/board-preview-locate/task.md`。认定依据只有草稿：frontmatter `steps:` 块（第 15–29 行）里 S1–S6 的编号、层级、`from`、先后顺序与上一轮整合结果一致，S6.1 排在最后一步 S6 之后；文案只对照了上一轮结论表引用的片段，没有逐字核对。S6 的 `next` 由 `end` 改指 S6.1、`current` 由 S6 改成 S6.1，我按速查「新步骤追加到末尾不算前面的步骤改动过」处理，S6 不算改动过。请确认现有卡与草稿之间除了这两处和新增的 S6.1、A10，没有别的步骤改动（编号、层级、`from`、顺序、文案任何一样）；有的话那一步要重判，本表对它的「沿用」不成立。
2. **S6 的文案和 S6.1 有一截重叠。** S6 文案（草稿第 91 行）里「按实测结果处理『切回看板后状态丢失』」，现在实际由 S6.1 承担。我按请求「文案不变」沿用上一轮的裁定（S6 归任务自己，`from: task`）。落盘前如果顺手改了 S6 的文案，S6 就成了「改动过的步骤」，要重判（结论多半不变，但本表要更新）。
3. **S6.1 的来源算不算「框架问题」，我判了不适用，请你知悉。** 依据：草稿 D7 把「看板标签要不要加 `keepMounted`」列为本卡"等实测后再定"的事项，D10 按加步骤流程处理；S6.1 的做法（加一个声明、重建、复测）不是 `framework-maintain` 的七步，用户也没说触发语。拿不准的点：用户实测时报的是看板插件的一个行为缺陷，从"使用中发现的框架问题"也说得通；`framework-maintain` 的正文我按速查没读，「框架问题」的准确范围以它的正文为准。若你认为该走框架维护流程，S6.1 对 `framework-maintain` 的结论要改，`from` 也要重定。
4. **`dsh-doc` 对 S6.1「只写 `from`」是沿用上一轮你确认过的口径，速查没有为这种 skill 写明该怎么记。** 按速查字面，S6.1 是「extend DSH through bundles」里的一截，该记「重排」；但它的阶段是查事实的顺序，做不了主干，已有卡上也不重排，所以记成只写 `from`。和上一轮备注 1 是同一个点。
5. **说明文件的哈希有两类缺口。** `framework-maintain`、`methodology-audit` 的哈希与上一轮相同，没改动过的步骤对它们照上一轮沿用。`dsh-doc` 和其余 5 个两轮都没取到，没法用哈希判断说明变没变。我做的替代核对都不等于哈希：① 读了 `dsh-doc` 的 `SKILL.md`，上一轮引用的第 8、10、12–16 行和「Read next」表 `references/verification.md` 一行，行号与文字都对得上，S2 一支据此沿用；② 其余 5 个只凭描述判断，请求里的描述原文与上一轮引用的片段一致，另按描述把 S1–S6.1 复核了一遍，结论与上一轮相同（表里仍按请求标「沿用上一轮」）。这些说明文件若在两轮之间变过而描述没变，我发现不了。
6. **没核对的引用。** ① `keepMounted: true` 的语义和代价（请求背景、草稿 D10 引的"宿主右栏的说明"）我没读出处，只把它当作 S6.1 归 `dsh-doc` 的依据；② `dsh-doc` 的 `references/`、`templates/` 没读，实施 S6.1 时读哪一份留给执行时按 `dsh-doc` 自己的指引定；③ 草稿「已验证事实」引用的 DSH 包源码与 README 没读。
7. **S6.1 带出来的收尾活没有 skill 管。** 改完代码后若要补一轮文档同步（A8）或回归（A7），和 S4、S5 一样不归清单里任何一个 skill，归任务自己；要不要补、记在哪一步不在本次评估范围。
8. **判定依据是速查**，没读规则文档；速查与规则若有出入，我无法发现。

## 任务所有者的裁定（针对评估人备注）

1. 备注 1（「改动过」没有对照现有卡）：任务所有者对照过，现有卡与草稿之间只有 S6 的 `next`、`current`、新增的 S6.1 和验收 A10 这几处不同，本表对没改动过的步骤「沿用」成立。
2. 备注 2（S6 的文案和 S6.1 有一截重叠）：落盘时没有改 S6 的文案，S6 不算改动过的步骤。
3. 备注 3（S6.1 的来源算不算框架问题）：不算。它是看板插件的一个行为补全，出草稿时就列在本卡「等实测后再定」的事项里（D7、D10）；框架指 task-card 这套 skill 和流程。`framework-maintain` 对 S6.1 不适用。
4. 备注 4（`dsh-doc`「只写 from」的口径）：和上一轮用户确认过的口径相同，沿用。
5. 备注 7（S6.1 带出来的回归与文档同步）：归任务自己，在 S6 内做完，证据记在 S6；已完成的 S4、S5 不回头改。
6. 备注 5（说明文件哈希缺口）：如实保留。两轮之间没有重装或改动这些 skill，按描述复核的结论与上一轮一致。
