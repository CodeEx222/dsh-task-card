# 步骤归属评估结论表（skill-eval.md）

- 日期：2026-12-01 18:07
- 对象：开卡草稿 `tasks/.drafts/skill-eval-report-format/task.md`（6 步，`from` 全填 `task`，六步都还没做）——给 task-card skill 新增"评估 + 整合结果报给用户"的呈报模板（`templates/skill-eval-report.md`，六段）与说法约束，并落三处规则（`gate-rules.md` §1c 第 4 步、`SKILL.md` 动作表两行、设计文档第十三节 §8）
- 评估人：子代理 `skill-evaluator`（不是自评；草稿由主 agent 出）
- 读了哪些材料：
  - `tasks/.drafts/skill-eval-report-format/skill-eval-request.md` 1–78（全文，判定标准用「判定速查」）
  - `packages/skill/skills/task-card/templates/skill-eval.md` 1–40（全文，返回格式）
  - `tasks/.drafts/skill-eval-report-format/task.md` 1–76（全文，评估对象）
  - `.agents/skills/framework-maintain/SKILL.md` 1–77（全文；判为适用后按速查读正文：最终产出与 7 步清单）
  - 其余 7 个 skill **没读正文**，只凭请求里给的描述判断；`diagnose-windows-sandbox-acl`、`dsh-doc`、`office`、`office-docx`、`office-pptx`、`office-xlsx` 的说明文件未取得（宿主内置）
  - 按请求没读：`gate-rules.md`、`task-format.md`、`dependency.md`、`workflows.md`、`bin/instantiate-skeleton.mjs` 正文
- 步骤指纹：steps=9ff45bc90c89（跑 `node packages/skill/bin/instantiate-skeleton.mjs fingerprint tasks/.drafts/skill-eval-report-format/task.md` 得到；只执行了这一条只读命令，没读脚本内容）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得（宿主内置） | 不适用 |
| dsh-doc | 未取得（宿主内置） | 不确定 |
| framework-maintain | B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E | 适用 |
| methodology-audit | 30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8 | 不适用 |
| office | 未取得（宿主内置） | 不适用 |
| office-docx | 未取得（宿主内置） | 不适用 |
| office-pptx | 未取得（宿主内置） | 不适用 |
| office-xlsx | 未取得（宿主内置） | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| framework-maintain | 归 | 描述："本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）"；正文「用途」："用户报告"框架不对/不好用"时，按固定步骤处理，避免临场发挥"。本卡来源正是使用中发现框架问题（「已验证事实」第 1 条："结论表有固定格式（`templates/skill-eval.md`），但"把结论报给用户"没有任何格式规定"；第 2 条用户原话"要不是我是开发者，我都差点以为这不是步骤了"），整卡合起来就是一次维护：收集三次真实呈报 → 定位到 skill 文案/规则层（D1："规范的对象是"呈报给用户的整合结果"，不是评估人的回执"）→ 决定动作（新增模板 + 改规则）→ 修复 → 回归 → 关单。六步单看都只是一截，合起来才走完本轮。 |
| dsh-doc | 不确定 | 描述里两处可能沾边："when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works"（本卡不需要 DSH 事实，产物是 Markdown 模板与规则文本）与 "when the user asks to design, review, build, install, enable, or debug a DSH plugin, bundle, MCP connection, agent preset, plugin icon or detail page, or a DSH tool definition or skill"（本卡确实在"给一个已有 skill 补呈报模板、改动作表两行"，是否算它说的 "design … a skill" 拿不准）。说明文件未取得（宿主内置），读不到正文核对它的最终产出与步骤清单，所以交你裁定，不替你定。 |
| diagnose-windows-sandbox-acl | 不归 | "Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read."；还有 "Expected confinement denials need no ACL repair."。整卡没有任何沙箱拒绝或 ACL 修复动作：S1–S3 是读材料与写 Markdown 模板，S4–S6 是改 skill 文档、跑 node 测试、同步已安装副本。 |
| methodology-audit | 不归 | 描述把它限定在"审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出……生成 PASS/FAIL/WARN 报告"，触发语是"当用户说'审查这个agent'、'检查这个skill是否合理'、'审计工作流'、'验证这个结果/方案/结论是否可靠'时使用"。整卡没有一步产出审查报告或按三律/六子类/四大预警核对：S3 是用户给模板拍板，A1–A6 是存在性/落点/一致性/同步验收。 |
| office | 不归 | "Create or edit Office files; inspect Office files and PDFs."。整卡产物全是 Markdown（新模板、`gate-rules.md`、`SKILL.md`、设计文档），没有 Office 文件要创建、编辑、渲染或转换。 |
| office-docx | 不归 | "Create, read, edit, and validate Word documents (.docx)."。卡上没有任何 .docx：A1 新模板是 Markdown，A4 回放也存进卡目录的 Markdown。 |
| office-pptx | 不归 | "Create, read, edit, and validate PowerPoint presentations (.pptx)."。卡上没有任何 .pptx，六步都不做幻灯片。 |
| office-xlsx | 不归 | "Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)."。六步都不碰表格与公式。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1 | 适用 | 重排 | 只到「S1 收集与复现」（"让用户给出**最小可复现输入**（哪张卡/哪条命令/什么现象）"、"产出：复现证据（贴进问题卡「已验证事实」）"）这一截：S1 把三次呈报摆在一起、列"必须看到的信息"和"可以不看的"，没有记复现命令与实际输出。只是其中一截。 |
| framework-maintain | S2 | 适用 | 重排 | 落在「S4 决定动作」的"**要改契约**（格式/门禁/状态机）：先呈报用户批准，不得自行改规则"之前一步：先把要呈报的东西做出来（模板草案 + 回放对照）；不含分级、落规则、回归、收尾。只是其中一截。 |
| framework-maintain | S3 | 适用 | 重排 | 落在「S4 决定动作」的"先呈报用户批准，不得自行改规则"：S3 就是这次呈报与拍板（结构、说法约束、哪些内容该折叠）；不含修复与回归。只是其中一截。 |
| framework-maintain | S4 | 适用 | 重排 | 落在「S5 修复」："最小改动，不动无关文件；改完自查是否破坏硬不变量"、"记录改了哪些文件、为什么（写给下一个人看）"：S4 只落三处规则与模板，回归在 S5，收尾在 S6。只是其中一截。 |
| framework-maintain | S5 | 适用 | 重排 | 落在「S6 回归」（"脚本/规则 \| `node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`"）与「S5 修复」的"**改了 skill 内容**（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本"：只做验证与同步这一截。只是其中一截。 |
| framework-maintain | S6 | 适用 | 重排 | 落在「S7 记录与收尾」："若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）"、"关单：P0/P1 问题卡须用户点头"：只做文档补齐与关单这一截。只是其中一截。 |
| dsh-doc | S1, S3, S5, S6 | 不适用 | — | 这四步只做收材料（S1）、用户拍板（S3）、跑测试与同步副本（S5）、补 CHANGELOG/README 并关单（S6），不需要任何 DSH 事实；描述给的对象是 "how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works" 与 "a DSH plugin, bundle, MCP connection, agent preset, plugin icon or detail page, or a DSH tool definition or skill"，都不覆盖这四步。 |
| dsh-doc | S2, S4 | 不确定 | — | S2 新增 `templates/skill-eval-report.md`、S4 改 `SKILL.md` 动作表两行，产物是一个已有 skill 的模板与规则文本；这算不算描述里的 "the user asks to design, review, build, install, enable, or debug … a DSH tool definition or skill"，我拿不准（它也可能只指 DSH 平台侧的 skill/工具定义，而本卡不动 skill 的说明字段、不碰 DSH API）。说明文件未取得（宿主内置），读不到正文，无法自证；交你裁定，不替你定。 |
| diagnose-windows-sandbox-acl | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步没有一步出现它描述的症状："Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read." 本卡写 Markdown、跑 node 测试与 `check --strict`、跑 `skill:install`，都不需要 "One bundled command inspects the path and every ancestor and repairs the ACL problems it proves in that same run."。 |
| methodology-audit | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步没有一步要输出 PASS/FAIL/WARN 审查报告，也没有"审查 Agent/Skill/工作流 设计"这个交付物：S2 的交付物是模板文件本身，S3 是用户拍板，S5 是回归与同步。描述触发语"当用户说'审查这个agent'、'检查这个skill是否合理'、'审计工作流'、'验证这个结果/方案/结论是否可靠'时使用"在六步里都不成立，A1–A6 也不含三律/六子类/四大预警核对。 |
| office | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步都不创建、编辑、检查 Office 文件或 PDF（"Create or edit Office files; inspect Office files and PDFs."）：A1 新模板、A4 回放、A6 的 README/CHANGELOG 都是 Markdown。 |
| office-docx | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步都没有 .docx 要读、建、改、验（"Create, read, edit, and validate Word documents (.docx)."）。 |
| office-pptx | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步都没有 .pptx 要读、建、改、验（"Create, read, edit, and validate PowerPoint presentations (.pptx)."）。 |
| office-xlsx | S1, S2, S3, S4, S5, S6 | 不适用 | — | 六步都没有 .xlsx 或公式要读、建、改、验（"Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)."）。 |

## 整合结果

- 做了什么：以 `framework-maintain` 的七阶段为主干重排（不是替换）：S1 归入「S1 收集与复现」；「S2 定位层」的结论已在「已验证事实」第 1 条（缺口在 skill 文案/规则层），重排后可直接引用，不必另做分析；S2（出模板草案与回放）与 S3（用户拍板）归入「S4 决定动作」，正好对应该阶段正文的"先呈报用户批准，不得自行改规则"；S4 归入「S5 修复」；S5 归入「S6 回归」，并带上「S5 修复」的 `skill:install` 要求；S6 归入「S7 记录与收尾」。缺「S3 分级」一段：卡上没有 P0/P1/P2 结论，重排后要补一步待做。
- `from` 的变化：S1–S6 全部改成 `framework-maintain`（草稿上现在都是 `task`；六步都还没做，也没有 `skill:` 前缀的子步骤）。
- 涉及已完成的步骤：无（新卡草稿，六步都未做；没有已完成步骤要标"本该按 X 走"，也没有要标跳过的阶段）。
- 用户审核：待用户确认（本表还没落盘；请连同 `dsh-doc` 在 S2/S4 的归属、以及「分级」补步一起定）。

## 备注（给任务所有者）

1. **`dsh-doc` 的 S2/S4 需要一句话裁定**：本卡不动 skill 的说明字段、不碰 DSH API，只补模板与动作表；但描述里的 "…or a DSH tool definition or skill" 字面上把"skill"列成了设计对象。它的说明文件是宿主内置（未取得），我读不到正文，只能标"不确定"。若判为适用，S2/S4 会与 `framework-maintain` 重叠，而一步只能有一个 `from`，按速查"两个 skill 都要重排 → 都写出来，交用户裁决"处理。
2. **重排后「S3 分级」没有可填的产物**：按 `framework-maintain` 正文分级表，"P2：文案、提示、文档措辞、体验 → 可直接修并记执行史（不必单独开卡）"；本卡改的是呈报格式与规则文案，很像 P2，但 P2 的动作是不单独开卡，而本卡是独立 `feature` 卡、`parent:` 为空。落盘前请写明分级结论与"为什么仍是独立卡"（例如：新增模板 + 改规则，超出"措辞"范围），否则这一步只能空着。
3. **回归缺一项**：`framework-maintain`「S6 回归」还要求"规则或行为变化 → 重新生成盲判包：`node tests/blind/build.mjs` → 交独立 agent 判卷（P0/P1 必须；P2 可选）"。本卡 A5 只写"全量测试通过；`check --strict` 对全仓卡 0 失败、告警数不新增"，没提盲判包。重排后请在回归阶段补这一项，或写明按 P2 免做。
4. **我没核的事实**：按请求未读 `gate-rules.md`、`task-format.md`、`dependency.md`、`workflows.md` 与 `bin` 脚本，所以 A2 所说"三处落点说法一致"、以及"§1c 第 4 步只写了三种出口"这些现状描述我没有独立核对；本表只判步骤归属，这类事实以你落盘前的核对为准。
5. **哈希口径**：清单里的两个哈希是说明文件的 SHA-256（`Get-FileHash -Algorithm SHA256`）；`methodology-audit` 我只算了哈希，没读正文（按速查"判为适用的才读正文"）。宿主内置的 6 个写明"未取得"。
6. **草稿小笔误**：草稿 S6 写"用本卡自己的落盘承报实战一次"，请求表格同一句写"落盘呈报"；落盘时按"呈报"改。
7. **不适用的三行**：本卡是开卡草稿、不是已有卡，也没有上一轮结论表，所以速查里"已有卡上不重排""已完成步骤的 `from` 不改""阶段只做了一部分""再次评估"四行都不适用。
8. **没做的校验**：步骤指纹之外，落盘前的 `check`/`validate` 我没跑（按请求"落盘前校验和落盘后核对由任务所有者跑"）；`fingerprint` 是为了填表头才执行的，不写任何文件。
