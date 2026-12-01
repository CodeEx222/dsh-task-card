# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 评的是开卡草稿；用户 2026-12-01 审核后落盘，本表随卡放在 `tasks/evidence-label-false-alarm/skill-eval.md`。

- 日期：2026-12-01 16:15
- 对象：开卡草稿 `evidence-label-false-alarm`（新卡，首轮评估；评估时草稿是五步，`from` 全部是 `framework-maintain`。整合并经用户确认后落盘的是七个阶段加七个子步骤，共 14 步）
- 评估人：子代理（受主 agent 委派，不是自评）
- 读了哪些材料：
  1. `tasks/.drafts/evidence-label-false-alarm/eval-request.md` 第 1–66 行（全文）
  2. `.agents/skills/task-card/templates/skill-eval.md` 第 1–40 行（全文）
  3. `tasks/.drafts/evidence-label-false-alarm/task.md` 第 1–74 行（全文，评估对象）
  4. `.agents/skills/framework-maintain/SKILL.md` 第 1–77 行（全文；第一轮按描述判适用后读）
  5. `.agents/skills/methodology-audit/SKILL.md`：没读正文，只取整文件哈希（第一轮按描述判不适用）
  6. diagnose-windows-sandbox-acl、dsh-doc、office、office-docx、office-pptx、office-xlsx：说明文件没取到，没读正文，只按请求「清单」表里的描述原文判
  7. 没读：规则文档（`gate-rules.md`、`task-format.md`、`dependency.md` 等）、脚本源码、设计文档、其他任务卡（含发现问题的卡）；脚本只运行了 `fingerprint` 子命令
  8. 会话上下文自带本仓库 AGENTS.md 摘要（不是本次读取）；判定依据只用上面 1–4
- 步骤指纹：steps=b255da6f4f46（任务所有者按最终落盘的版本计算；评估时草稿是五步，指纹 `ad72f81d609d`，重排后重算）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得（在安装包归档内，原生工具读不了） | 不适用 |
| framework-maintain | `B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E` | 适用 |
| methodology-audit | `30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8`（只取哈希，没读正文） | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| framework-maintain | 归 | 卡 S1、S2、S3、S4、S5 合起来，正是说明里“用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）”的一次完整流程；草稿 D1 也自述“按框架维护流程的判据……按用户决定开问题卡”。 |
| diagnose-windows-sandbox-acl | 不归 | 说明限定"unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read"；卡 S1、S2、S3、S4、S5 要解决的是检查脚本把证据行文字当成产物路径的误报，草稿里没有任何沙箱访问被拒。 |
| dsh-doc | 不归 | 说明的适用条件是"a task needs facts about DeepSeek Harness (DSH) itself"；卡 S1、S2、S3、S4、S5 面对的是 task-card 自己的规则文档、脚本和测试，没有一步需要 DSH 怎么工作的事实。 |
| methodology-audit | 不归 | 说明是“审查 Agent/Skill/工作流 设计的合理性”并“生成 PASS/FAIL/WARN 报告并给出可操作的修改方案”；卡 S1、S2、S3、S4、S5 是复现、定位与分级、修复、回归、记录与收尾，合起来是一次修 bug 的流程，不是方法论审查。 |
| office | 不归 | 说明限定"Create or edit Office files; inspect Office files and PDFs"；卡 S1、S2、S3、S4、S5 全程只有 Markdown 任务卡、规则文档和 `.mjs` 脚本。 |
| office-docx | 不归 | 说明限定"Word documents (.docx)"；卡 S1、S2、S3、S4、S5 没有任何 .docx。 |
| office-pptx | 不归 | 说明限定"PowerPoint presentations (.pptx)"；卡 S1、S2、S3、S4、S5 没有任何 .pptx。 |
| office-xlsx | 不归 | 说明限定"Excel workbooks, data, and formulas (.xlsx)"；卡 S1、S2、S3、S4、S5 没有任何 .xlsx。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1 | 适用 | 重排 | 文案“复现（按 framework-maintain 规范执行）”是阶段步骤，对应正文第 1 步「收集与复现」：“能复现：记录命令 + 实际输出 + 期望输出”“产出：复现证据（贴进问题卡「已验证事实」）”（正文第 21–25 行；A1 同此）。只做到七步中一截的产出，达不到该 skill 整体的最终产出。 |
| framework-maintain | S2 | 适用 | 重排 | 阶段步骤，对应正文第 2 步「定位层」“四层逐层排除，记录结论”（第 28 行）和第 3 步「分级」里 P1 的判据“阻断流程、误报/漏报、契约与实现不一致”、动作“派生问题卡，本里程碑内修”（第 40 行）。一截；A2 只写了规则层与脚本层，比正文的四层窄，见备注 1、2。 |
| framework-maintain | S3 | 适用 | 重排 | 阶段步骤，对应正文第 5 步「修复」：“最小改动，不动无关文件”“**改了 skill 内容**（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本”（第 51–53 行；A5 同此）。一截。 |
| framework-maintain | S4 | 适用 | 重排 | 阶段步骤，对应正文第 6 步「回归」：“脚本/规则”必跑四套测试，“哈希/实例化”跑 `instantiate-skeleton.mjs test`，“规则或行为变化”要“重新生成盲判包……交独立 agent 判卷（P0/P1 必须；P2 可选）”（第 57–61 行；A6 同此）。一截。 |
| framework-maintain | S5 | 适用 | 重排 | 阶段步骤，对应正文第 7 步「记录与收尾」：“问题卡：执行史追加（5 段格式）、`updated` 刷新、`current` 推进”“关单：P0/P1 问题卡须用户点头”（第 66、68 行；A7 只对应这两句，差项见备注 4）。它不含修复与回归，只是七步的最后一截。 |
| diagnose-windows-sandbox-acl | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"unexpected DSH sandbox access denials"，并明说"Expected confinement denials need no ACL repair"。S1 复现、S4 回归是跑 `check` 与测试命令，S2 定位、S3 修复读写的是仓库内的规则文档与脚本，S5 是写执行史；误报来自脚本正则（草稿「已验证事实」第 2 条），与 ACL 无关。 |
| dsh-doc | S1、S2、S3、S4、S5 | 不适用 | — | 说明的适用条件是"needs facts about DeepSeek Harness (DSH) itself"。S2 定位到的两层是 task-card 自己的规则条目和脚本函数，S3 改的是同一批文件（A5：已安装副本与源码一致），S1、S4 跑的是仓库自己的 `check` 与测试，S5 是写卡与登记；五步都不需要 DSH 的事实。 |
| methodology-audit | S1、S2、S3、S4、S5 | 不适用 | — | 说明是“审查 Agent/Skill/工作流 设计的合理性”并“生成 PASS/FAIL/WARN 报告”。S1、S2、S3、S5 都是修 bug 的流程步骤；S4 回归里的“盲判包重新生成并经独立判卷”（A6）是 framework-maintain 正文第 6 步规定的回归项（第 61 行），不是方法论审查报告。 |
| office | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"Create or edit Office files; inspect Office files and PDFs"。S1、S4 跑命令，S2、S3 读写 Markdown 与 `.mjs`，S5 写执行史；草稿没有任何 Office 或 PDF 文件。 |
| office-docx | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"Word documents (.docx)"；五步读写的只有 Markdown 与 `.mjs`，没有 .docx。 |
| office-pptx | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"PowerPoint presentations (.pptx)"；五步读写的只有 Markdown 与 `.mjs`，没有 .pptx。 |
| office-xlsx | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"Excel workbooks, data, and formulas (.xlsx)"；五步读写的只有 Markdown 与 `.mjs`，没有 .xlsx。 |

五步都是「按 framework-maintain 规范执行」的阶段步骤（草稿第 53–57 行），没有带 `skill:` 前缀的子步骤。判断单位是单步：卡 S1–S5 合起来才够一次完整的七步流程，每一步单看只是其中一截，所以五步都记“重排”。

## 整合结果

- 做了什么：以 framework-maintain 的七步为主干归并（重排）卡 S1、S2、S3、S4、S5——卡 S1→正文第 1 步「收集与复现」；卡 S2→正文第 2 步「定位层」+ 第 3 步「分级」；卡 S3→正文第 5 步「修复」；卡 S4→正文第 6 步「回归」；卡 S5→正文第 7 步「记录与收尾」。正文第 4 步「决定动作」在卡上没有对应阶段。没有展开的步骤。草稿本来就是这个主干形态，本表没有提议挪动任何步骤的编号和层级；合并与缺项见备注 2。
- `from` 的变化：无。卡 S1–S5 的 `from` 已是 framework-maintain（草稿第 18–22 行），与逐步结论一致；其余 7 个 skill 没有任何步骤归它们管，不需要写 `from`。
- 涉及已完成的步骤：无（新卡，已完成的步骤为空）。开卡前已有的复现、定位、分级、决定动作的结论记在草稿「已验证事实」「关键决策」里，不是卡上步骤，处理方式见备注 1。
- 用户审核：确认（2026-12-01 16:25）。开卡，并批准 D2 的修法（给 `gate-rules.md` §2b 第 6 条补一句写法，收紧脚本取产物路径的规则）；备注里待裁定各项的处理见下面「任务所有者的裁定」。

## 备注（给任务所有者）

以下是速查没覆盖、或本表拿不准的事。本表没有替所有者裁定，也没有改卡、没有写任何文件。

1. **开卡前已有的结论怎么算——速查没覆盖新卡草稿。** 速查「阶段只做了一部分」只写了“已有卡”的做法（补阶段、标跳过），没写新卡草稿。本表按请求“已完成的步骤：无”处理，没有给任何步骤标跳过或勾选，卡 S1、S2 仍按待做步骤判。正文各步被草稿覆盖的程度：
   - 第 1 步「收集与复现」：部分。现象、期望、改写后告警消失已有（「已验证事实」第 1 条）；正文要求的“命令 + 实际输出”和能重复还没有——A1 与「下一步」要补的正是这一截。
   - 第 2 步「定位层」：部分。规则/契约层（第 3 条）、脚本实现层（第 2 条）有结论；“skill 文案/步骤”层、“示例/夹具/文档”层没有明确结论。
   - 第 3 步「分级」：已覆盖。D1 定 P1，判据与正文 P1 一行一致。
   - 第 4 步「决定动作」：大半。D1（开问题卡、不在原卡里顺手改脚本）、D2（修法方向“呈报用户批准后才定”）已有；修法方向待批准。

   若认为可以类比速查那条（要不要类比请所有者定）：部分覆盖的对应“不勾、待做，写明剩下什么”；已覆盖的对应“标跳过，写明已由什么覆盖”。
2. **卡上 5 个阶段与正文七步不是一一对应。** 卡 S2「定位与分级」一个阶段对应正文第 2、3 两步；A2 只要求“规则层与脚本层各有结论”，比正文“四层逐层排除，记录结论”窄；正文第 4 步「决定动作」在卡上没有阶段步骤，内容散在 D1、D2。要不要拆开 S2、S2 要不要按正文补足另外两层、要不要补「决定动作」阶段，请所有者裁定。
3. **正文「0. 先做三件事」不在七步内**（第 13–17 行：读配置并报告一行；实测系统日期/时间；读当前里程碑卡与 AGENTS.md「自举运行」规则）。卡上没有对应步骤；速查没说这类进入流程前的前置动作要不要在卡上占一步，本表没有把它计入。
4. **正文有、草稿验收项没写的收尾内容。** 正文第 7 步还有“里程碑卡：把问题与结论登记到验收项”（第 67 行）和“若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）”（第 69 行）；草稿 A7 只写“执行史齐全；发现问题的卡已登记；用户点头后关单”。另外正文第 4 步要求派生问题卡时"`parent:` 填当前里程碑卡 id"（第 45–46 行），草稿 `parent:` 为空（第 6 行）。A5 给规则文档补写法算不算“规则变更”、`parent` 填谁、往哪张卡登记，都落在卡 S5（及 S3）的范围里，请所有者确认。
5. **A4 是任务自有验收项。** A4「存量不误伤」不在正文第 6 步「回归」的必跑清单里，它会在卡 S4 这个阶段里做，但不来自 framework-maintain。速查没说阶段下的任务自有验收项怎么标，本表没有处理。
6. **只凭描述判的 skill。** diagnose-windows-sandbox-acl、dsh-doc、office、office-docx、office-pptx、office-xlsx 的说明文件没取到，只按请求里的描述原文判；methodology-audit 取了哈希，没读正文。它们的“不适用”指“草稿现有五步不需要”。执行中如果新增步骤要用到 DSH 本身的事实（DSH 插件、工具、skill 定义、沙箱访问被拒），或要追加一次“检查这个 skill 是否合理”的方法论审计，新步骤要重判。
7. **没核对的引用。** 草稿「已验证事实」里引用的脚本行号、规则条目、测试与门禁命令，本表没有核对（按请求不读脚本源码、规则文档和其他卡），只按草稿文字判断它们与正文各步的对应关系。

## 任务所有者的裁定（针对评估人备注）

1. 备注 1（开卡前已有的结论怎么算）：七个阶段全部待做，不标跳过——每个阶段开卡后都还有事要做（复现要留下命令和输出、定位要补足四层、分级要记判据、决定动作要请用户批准修法）。开卡前得到的结论留在卡「已验证事实」和 D1、D2 里（卡上 D4）。
2. 备注 2（五个阶段和七步不是一一对应）：拆开重排成七个阶段。定位层（S2）只管定位，并按正文补足四层；分级单列（S3）；补上「决定动作」（S4），内容是把修法呈报用户批准。A2 已改成四层各有结论。
3. 备注 3（「先做三件事」）：是进入流程前的前置动作，不占卡上步骤。
4. 备注 4（收尾内容与 `parent`）：`parent` 填发现问题的卡 `board-preview-locate`（当前没有 ★ 里程碑卡），两边都写 spawns（卡上 D5）；给规则文档补写法算规则变更，要同步 `docs/design/design-v3.md` 第十三节；「里程碑卡登记」落在发现问题的那张卡上（它的执行史记一行）。A5、A7 已照此写。
5. 备注 5（A4 是任务自有验收）：留在回归阶段（S6）里做；阶段归 `framework-maintain`，验收是本卡自己的，不另标。
