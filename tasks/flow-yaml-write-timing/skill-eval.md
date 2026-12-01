# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 评的是开卡草稿；用户 2026-11-25 审核确认后落盘，本表随卡放在 `tasks/flow-yaml-write-timing/skill-eval.md`。

- 日期：2026-11-25 12:18
- 对象：开卡草稿 `flow-yaml-write-timing`（新卡；这次评的是整张草稿，原有六步，`from` 现在全填 `framework-maintain`。整合并经用户确认后落盘的是七个阶段加七个子步骤，共 14 步）
- 评估人：子代理 skill-evaluator（没参与出草稿，不是自评）
- 步骤指纹：steps=0d346bc0b9ce（任务所有者按最终落盘的版本计算；评估时草稿是六步，整合后重算）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| `diagnose-windows-sandbox-acl` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| `dsh-doc` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| `framework-maintain` | `b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e` | 适用 |
| `methodology-audit` | `30a16f6bc04f3e466b56a25eb18d46ed3615ccc2e7d16e6e3e93e23cb1c5dfe8` | 不适用 |
| `office` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| `office-docx` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| `office-pptx` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| `office-xlsx` | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |

计数：一共 8 个，评了 8 个。适用 1 个（`framework-maintain`），不适用 7 个，不确定 0 个。

哈希口径：两个本地 skill 写的是 `.agents/skills/<名字>/SKILL.md` 这一个文件的 SHA256（评估人 2026-11-25 用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测，前后两次一致），不是契约 §3.8 定义的 skillHash（那个算的是整个文件集）。其余 6 个只凭宿主给的描述判断，没有读正文。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| `diagnose-windows-sandbox-acl` | 不归 | 说明只管「unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；这张卡是把几处文档说法统一，没有哪一步要达成的结果是排除沙箱拒绝或修好 ACL |
| `dsh-doc` | 不归 | 说明的触发是「a task needs facts about DeepSeek Harness (DSH) itself」或「the user asks to design, review, build, install, enable, or debug a DSH plugin … or a DSH tool definition or skill」；这张卡改的是 task-card 自己的契约、说明和设计文档，是与宿主无关的项目文件，不需要 DSH 的事实 |
| `framework-maintain` | 归 | 说明写「用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；这张卡处理的是框架自己的契约、skill 说明和设计文档说法不一，六步分别落在它的七个阶段里，整张卡合起来才是一次完整的框架维护 |
| `methodology-audit` | 不归 | 说明管的是「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出」，结果是「PASS/FAIL/WARN 报告」；草稿的目标、A1–A5、S1–S6 没有一项要以审计报告为结果 |
| `office` | 不归 | 说明写「Create or edit Office files; inspect Office files or PDFs」；这张卡的产物都是 Markdown 和脚本，没有 Office 文件，也没有 PDF |
| `office-docx` | 不归 | 说明写「Create, read, edit, and validate Word documents (.docx)」；全卡没有 .docx |
| `office-pptx` | 不归 | 说明写「Create, read, edit, and validate PowerPoint presentations (.pptx)」；全卡没有 .pptx |
| `office-xlsx` | 不归 | 说明写「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；全卡没有 .xlsx |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| `framework-maintain` | S1 | 适用 | 重排 | 草稿 S1 要的是对照表，也就是正文「S1 收集与复现」的产出「复现证据（贴进问题卡「已验证事实」）」。单看只是七步里的一截，达不到它整轮流程的结果 |
| `framework-maintain` | S2 | 适用 | 重排 | 草稿 S2 写「契约、skill 文案、脚本、示例文档四层各记结论」，就是正文「S2 定位层」的「四层逐层排除，记录结论」（规则/契约、skill 文案/步骤、脚本实现、示例/夹具/文档）。一截 |
| `framework-maintain` | S3 | 适用 | 重排 | 草稿 S3 的「定 P 级」是正文「S3 分级（决定动作）」的 P0/P1/P2 判据；「要改契约先获批准」是正文「S4 决定动作」的「要改契约（格式/门禁/状态机）：先呈报用户批准，不得自行改规则」。这一步横跨两个阶段，仍是其中一截 |
| `framework-maintain` | S4 | 适用 | 重排 | 草稿 S4 按裁决改契约与说明，是正文「S5 修复」：「最小改动，不动无关文件」「改了 skill 内容（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本」「记录改了哪些文件、为什么」。一截 |
| `framework-maintain` | S5 | 适用 | 重排 | 草稿 S5 的测试与盲判是正文「S6 回归」：「`node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`」「重新生成盲判包：`node tests/blind/build.mjs` → 交独立 agent 判卷（P0/P1 必须；P2 可选）」「回归失败 → 停止，报告用户」。一截 |
| `framework-maintain` | S6 | 适用 | 重排 | 草稿 S6 是正文「S7 记录与收尾」：「问题卡：执行史追加（5 段格式）、`updated` 刷新、`current` 推进」「关单：P0/P1 问题卡须用户点头；P2 直接记执行史」「若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）」。它是最后一个阶段，单看仍只是一截 |
| `methodology-audit` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 这些步骤的结果依次是对照表、四层定位结论、用户裁决与 P 级、改好的五处文档、测试与盲判结果、执行史与关单，没有一个是说明里的「PASS/FAIL/WARN 报告」。S5 的盲判是 `framework-maintain`「S6 回归」规定的项目机制，不是方法论审计 |
| `dsh-doc` | S5 | 不适用 | — | 「重建看板」字面碰到了说明里的「build … a DSH plugin」，但它只是跑仓库自己的构建脚本（`packages/dsh-plugin/package.json` 的 `build` 是 `node scripts/build.mjs`，产物在 `packages/dsh-plugin/lib/`），不需要 DSH 的事实。边界：重建之后如果要向 DSH 的 profile 重装或启用插件，那一小截需要它；草稿没有这个动作 |
| `dsh-doc` | S1, S2, S3, S4, S6 | 不适用 | — | 说明的第一触发是「a task needs facts about DeepSeek Harness (DSH) itself」。这些步骤读写的是 task-card 自己的契约、说明、脚本、示例和设计文档；task-card 是与宿主无关的 skill（装在 `.agents/skills`），改它凭的是它自己的契约 |
| `diagnose-windows-sandbox-acl` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 说明写「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」，并注明「Expected confinement denials need no ACL repair」。没有一步要达成的结果是排除沙箱拒绝；S4、S5 执行中若碰到拒绝，是当时的故障处置，不改变这一步的归属 |
| `office` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 「Create or edit Office files; inspect Office files or PDFs」；六步碰的都是 Markdown 文档和脚本，没有 Office 文件、PDF，也没有渲染或转换 |
| `office-docx` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 「Create, read, edit, and validate Word documents (.docx)」；六步没有 .docx |
| `office-pptx` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 「Create, read, edit, and validate PowerPoint presentations (.pptx)」；六步没有 .pptx |
| `office-xlsx` | S1, S2, S3, S4, S5, S6 | 不适用 | — | 「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；六步没有 .xlsx |

## 整合结果

- 做了什么：以 `framework-maintain` 为主干归并 S1、S2、S3、S4、S5、S6（重排）；其余 7 个 skill 不适用，不动。
- `from` 的变化（建议）：没有哪个步骤的 `from` 值要改。草稿六步现在都写 `framework-maintain`；重排后新增的七个阶段步骤也写 `framework-maintain`，归进阶段的原有六步照旧写它（契约 §3.2：「阶段步骤、从 skill 展开出来的子步骤、归进阶段的原有步骤、展开时被保留的那一步，都写该 skill 名」）。变的是编号和层级：原有六步从顶层降到对应阶段之下，原 S4、S5、S6 的编号跟着变成 S5.1、S6.1、S7.1。文案上，七个阶段步骤是从 skill 正文提取的，带 `skill:framework-maintain ` 前缀；归进来的原有步骤文案不动、不加前缀（契约 §4.3：「只有提取出来的子节点带 `skill:` 前缀」）。
- 涉及已完成的步骤：无（新卡，还没有已完成的步骤）。
- 用户审核：确认（2026-11-25）。用户裁定两点：原 S3 整体归到「分级（决定动作）」；「决定动作」阶段单列，补一步核对（S4.1，新增的子步骤）。落盘的步骤清单以卡为准；下面"建议的步骤写法"是评估人交稿时的原样，S4 当时没有子步骤。

### 归并对照与建议的步骤写法（待审核）

| 主干阶段（`framework-maintain` 正文的步骤标题） | 归进去的草稿原有步骤 |
|---|---|
| 收集与复现 | S1 |
| 定位层 | S2 |
| 分级（决定动作） | S3（它还跨到下一个阶段，见下面待裁定第 1 点） |
| 决定动作 | 没有原有步骤可归（见下面待裁定第 2 点） |
| 修复 | S4 |
| 回归 | S5 |
| 记录与收尾 | S6 |

每一步都判重排而不是展开的理由：展开的条件是这一步的结果达到或包含那个 skill 的最终产出；这里任何单步都只是七步中的一截，六步合起来才是一次完整的框架维护（`gate-rules.md` §1c 第 3 步：「多步合起来才够时，每一步都不够，判重排」）。

建议的步骤清单（原有六步的文案一字未改，只是降了一层；阶段步骤的文案取自正文标题）：

```markdown
- [ ] S1 skill:framework-maintain 收集与复现
  - [ ] S1.1 复现：把五处说法各摘一句原文（文件与行号），列成对照表存卡目录 `flow-yaml-statements.md`，标明差异在谁写、何时写
- [ ] S2 skill:framework-maintain 定位层
  - [ ] S2.1 定位：查实际行为，示例里带 `flow.yaml` 的卡是谁在何时写的、`instantiate` 命令写不写它；契约、skill 文案、脚本、示例文档四层各记结论
- [ ] S3 skill:framework-maintain 分级（决定动作）
  - [ ] S3.1 分级与决定：呈报用户裁决以哪种说法为准、定 P 级；要改契约先获批准
- [ ] S4 skill:framework-maintain 决定动作
- [ ] S5 skill:framework-maintain 修复
  - [ ] S5.1 修复：按裁决改，先契约（语义有变则升版本号、写变更记录），再 `SKILL.md`、`integrations/state-patch.md`、`workflows.md`、`docs/design/design-v3.md`
- [ ] S6 skill:framework-maintain 回归
  - [ ] S6.1 回归：七个测试脚本与全量 `check`；同步已安装副本、重建看板；规则有变则重新出盲判包交独立判卷
- [ ] S7 skill:framework-maintain 记录与收尾
  - [ ] S7.1 记录与收尾：执行史与 `docs/design/design-v3.md` 同步；用户点头后关单
```

整合时还要跟着动的三处（评估人提示，不属于归属结论）：

- `entry` 仍是 S1，`current` 建议下钻到 S1.1（契约 §3.3：「`current` 可指向任意层级的子步骤」）。
- 草稿正文写死了旧编号的两处要改：「下一步」开头的「S1：」和 Resume 指针的「S1 未开始」，都指 S1.1。
- 多出七个 `from` 不是 `task` 的阶段步骤，勾选时每个都要有一项可核对证据（`gate-rules.md` §2b）。

### 待用户裁定

1. **原 S3 横跨两个阶段。** 评估人建议整体归到「分级（决定动作）」下：正文的 S3 标题本来就带「决定动作」，而且这样不用拆原有步骤的文案。另一种做法是把它拆成两截（「定 P 级」归「分级」，「呈报用户裁决、要改契约先获批准」归「决定动作」），代价是改了原有一步的文案。
2. **「决定动作」阶段在草稿里没有对应内容。** 正文这一步规定：「P2：当场修，记执行史一行」「P0/P1：按 …issue-card.md 派生问题卡（parent: 填当前里程碑卡 id；不抢焦点），然后按卡推进」。本卡已经是 `parent` 为空的独立卡。需要用户定两件事：P 级定下来以后，这一阶段在本卡上具体做什么（评估人的理解是：按 P 级核对这些规定在本卡上是否已经做到，有出入就呈报，比如要不要补 `parent`）；以及这个阶段是单列一个步骤，还是认为已由原 S3 覆盖而不单列。

## 给任务所有者的备注（评估人原话）

1. **读了哪些材料**：规则——`templates/skill-eval-request.md`、`templates/skill-eval.md`、`gate-rules.md` 全文、`task-format.md` 全文、`workflows.md` §3、`dependency.md` §3、`templates/task.md`；对象——草稿 `task.md` 全文和同目录 `dispatch.md`；skill——`framework-maintain` 和 `methodology-audit` 的 `SKILL.md` 全文，以及 `framework-maintain` 的 `templates/issue-card.md`；核对用——`tests/skill-eval.mjs`、`instantiate-skeleton.mjs` 里读结论表清单的 `readEvalRoster`、`packages/dsh-plugin/package.json`、`AGENTS.md`「自举运行」一段。另外读了 `step-skill-evaluation` 的卡和它的结论表，只用来比对哈希变化和确认「重建看板」指什么，结论是独立判断的。其余 6 个 skill 只凭宿主给的描述判断，没有读正文。**不是自评**：草稿是任务所有者写的（`dispatch.md` 第 6 行），评估人没有参与。
2. **`framework-maintain` 的说明文件哈希与上一张卡不同**：`tasks/step-skill-evaluation/skill-eval.md` 记的是 `eb3909b918f89e154a45e90e5e55cce25982fbca28a132465cb2cc56a99a92cc`，这次实测是 `b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e`。原因记在那张卡「已验证事实」2026-11-25 的一条里（D24）：说明里的七步名已改成与正文一致，安装副本也同步了。本表按当前版本评；现在说明与正文的七步名对得上。
3. **`methodology-audit` 的边界**：按规则先凭描述判，判了不适用，正文不参与归属；它的正文是按派发要求读的。读过之后有一处要告诉用户：正文 §0.0 把「结论判定」「质量验证」也列为适用它的收敛性需求，口径比描述听起来宽。评估人仍然判不适用，理由有两条：草稿的 A1–A5 和 S1–S6 没有任何一步以审计报告为结果；S3、S5 已经各有归属（用户裁决、`framework-maintain` 的回归）。如果用户想在修完之后追加一次方法论审计（`step-skill-evaluation` 有这样一步，S4.4），那是加一步，不在当前草稿里。
4. **`dsh-doc` 的边界**：写在逐步结论 S5 那一行。没读它的正文（DSH 内置）；如果认为「重建看板」也算它的适用面，需要读正文重判，只影响 S5 的 `from` 建议值。
5. **本表怎么用**：卡落盘前跑落盘前校验时，草稿阶段要用 `--eval` 指到本表；本表要随卡移到 `tasks/flow-yaml-write-timing/skill-eval.md`，执行史「skill 评估」行的产物段写这个位置。指纹按最终落盘的那一版算；重排会改编号和层级，所以要在整合之后再算。评估人写完后用 `readEvalRoster` 读过本表，清单节能读出 8 个名字。
6. **顺带看到的、不在本卡范围的出入**（只告知）：
   - 草稿比 `framework-maintain` 正文多做或挪了位置的三件事：S5 的七个测试脚本和全量 `check` 比正文「S6 回归」逐字列的多；「同步已安装副本」在正文属于「S5 修复」，草稿放在回归步；「重建看板」正文没有。三件都在它的阶段范围里，归属不变。
   - 正文「0. 先做三件事」不是七步之一，草稿没有对应步骤，不建议为它加节点；「S7」里的「里程碑卡：把问题与结论登记到验收项」在本卡上没有对象（`parent` 为空）；这和待裁定第 2 点都卡在 `parent` 为空上。
   - 如果待裁定第 2 点定为按 P0/P1 派生问题卡：`issue-card.md` 模板的步骤都写着 `from: task`，这个问题已在 `step-skill-evaluation` 记为 N10。
7. **判错会在哪暴露**：最可能判错的是 `dsh-doc` 对 S5、`methodology-audit` 对整卡。前者：执行到 S5 时发现要查 DSH 的文档，或要向 DSH 的 profile 重装、启用插件。后者：用户想在修完后要一份审计报告，而卡上没有这一步。两处都不影响 S1–S4、S6 的结论。
