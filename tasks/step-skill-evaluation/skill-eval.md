# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 这是已有卡加步骤的评估；用户 2026-11-25 审核确认后落盘，本表覆盖写为卡目录的 `skill-eval.md`（上一版在 git 历史里，提交 ec08757）。

- 日期：2026-11-25 12:39
- 对象：已有卡 `step-skill-evaluation`，这次是加步骤，不改目标。S4、S4.5 刚做完（已勾）；新增顶层步骤 S6「处理审计与独立复审查出的问题（按 framework-maintain 规范执行）」和四个子步骤 S6.1–S6.4，串在 S4 与 S5 之间：S4.5 的 `next` 由 S5 改指 S6，S6.4 的 `next` 指向 S5，`current` 由 S5 下钻到 S6.1；新增步骤的 `from` 都填 `framework-maintain`，子步骤文案带 `skill:framework-maintain ` 前缀。对照的现有卡是磁盘上 203 行的版本（27 个节点）；上一轮结论表 `skill-eval.md`（2026-11-25 00:57 用户确认）只有其中 18 步的逐条结论。
- 评估人：子代理 skill-evaluator-2（没参与出草稿，不是自评）
- 步骤指纹：steps=853e311ee6d1（任务所有者按最终落盘的版本计算，共 32 步）
- 读了哪些材料：规则 4 份与 2 个模板、卡全文、草稿全文、上一轮结论表、两个本地 skill 的正文、落盘前校验脚本的相关段落（明细见文末）；按派发要求没有读审计与复审的产物

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| dsh-doc | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| framework-maintain | `b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e` | 适用 |
| methodology-audit | `30a16f6bc04f3e466b56a25eb18d46ed3615ccc2e7d16e6e3e93e23cb1c5dfe8` | 适用 |
| office | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-docx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-pptx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-xlsx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |

计数：一共 8 个，评了 8 个。适用 2 个（`framework-maintain`、`methodology-audit`），不适用 6 个，不确定 0 个。

哈希说明（评估人 2026-11-25 12:31 用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测，只算了两个本地 skill 的安装副本，按小写记）：

- `framework-maintain`：`.agents/skills/framework-maintain/SKILL.md`。上一轮是 `eb3909b918f89e154a45e90e5e55cce25982fbca28a132465cb2cc56a99a92cc`，**变了**（说明里的七步名改成与正文一致，D24）→ 按契约 §4.7 第 5 条对全部步骤重判。
- `methodology-audit`：`.agents/skills/methodology-audit/SKILL.md`。与上一轮相同 → 没变过的步骤沿用上次结论。
- 其余 6 个取不到说明文件。"说明没变"的依据是这次派发请求给的描述原文与上一轮结论表引用的片段逐句对得上，不是哈希比对。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| `diagnose-windows-sandbox-acl` | 不归 | 说明只管「unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；卡上记的沙箱拒绝是子进程管道被拒，属说明里的「Expected confinement denials need no ACL repair」。这次新增的 S6 也没有一步要达成的结果是「修好 ACL」 |
| `dsh-doc` | 不归 | 说明的触发是「a task needs facts about DeepSeek Harness (DSH) itself」或「the user asks to design, review, build, install, enable, or debug a DSH plugin」；这张卡的目标是落地 task-card 自己的契约变更，新增的 S6 处理的也是 task-card 的规则、脚本、文档，看板只是连带改的一处 |
| `framework-maintain` | 归 | 说明写「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；正文「用途：用户报告"框架不对/不好用"时，按固定步骤处理，避免临场发挥」。这张卡由一份缺陷报告派生：验收 A1「复现证据齐全」对「S1 收集与复现」，A2「根因定位：规则契约、skill 文案、脚本实现、示例文档四层各有结论」正是「S2 定位层」表格里的四层，D1「分级 P1」对「S3 分级」，顶层 S1–S5 对「S1 收集与复现」「S2 定位层」「S5 修复」「S6 回归」「S7 记录与收尾」。新增的 S6 是对这张卡自己的实现带出来的问题（D29）再做一轮「决定动作→修复→回归→记录与收尾」。整张卡合起来是一次完整的框架维护 |
| `methodology-audit` | 不归 | 说明管的是「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出」，最终产出是「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」。整张卡是修复落地，只有 S4.4 一支的产出是这份报告；新增的 S6 是把审计和复审查出的问题修掉，产出不是审计报告 |
| `office` | 不归 | 说明写「Create or edit Office files; inspect Office files or PDFs」；全卡的产物都是 Markdown 和脚本，没有 Office 文件，也没有 PDF；S6 改的、S6.4 记的也都是 Markdown |
| `office-docx` | 不归 | 说明写「Create, read, edit, and validate Word documents (.docx)」；全卡没有 .docx |
| `office-pptx` | 不归 | 说明写「Create, read, edit, and validate PowerPoint presentations (.pptx)」；全卡没有 .pptx |
| `office-xlsx` | 不归 | 说明写「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；全卡没有 .xlsx |

## 逐步结论（每一步归不归它管）

草稿一共 32 步：现有卡 27 步加新增 5 步。怎么分"重判"和"沿用上次"（契约 §4.7 第 5 条；"改动过"对照磁盘上的现有卡来认，评估人用只读的逐行对比核过）：

- **现有卡 27 步**：编号、层级、`from`、勾选框整行文案都没变。先后顺序只有两处因插入而变：S4.5 的后面接上了新增的 S6（契约明文不算改动过）；S5 的前面从 S4.5 变成 S6.4（契约字面没有豁免这一端，按保守做法重判）。
- **`framework-maintain`**：说明哈希变了 → 32 步全部重判。
- **其余 7 个 skill**：沿用上次 17 步（S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2）；重判 15 步——新增的 S6, S6.1, S6.2, S6.3, S6.4，上一轮结论表没有逐条结论的 S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8 和 S4.5，以及前驱变了的 S5。

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| `framework-maintain` | S1, S2 | 适用 | 重排 | 重判，结论与上次一致。正文「S1 收集与复现」：「能复现：记录命令 + 实际输出 + 期望输出」「产出：复现证据（贴进问题卡「已验证事实」）」；「S2 定位层」：「四层逐层排除，记录结论」。S1、S2 的结果是复现证据和定位分级结论，只走到七步的前三步，没到「S7 记录与收尾」，是其中一截 → 重排。已有卡不重排；两步已完成，`from` 不动 |
| `framework-maintain` | S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7 | 适用 | 重排 | 重判，结论与上次一致。正文「S5 修复」：「最小改动，不动无关文件；改完自查是否破坏硬不变量（尤其字段分治、单写者）」「改了 skill 内容（skills/task-card/ 下文件）→ 必须 npm run skill:install 同步已安装副本」「记录改了哪些文件、为什么（写给下一个人看）」。S3.1–S3.7 是这一阶段的细节，S3.7 就是其中的同步；只覆盖七步的一步 → 重排。S3.5 改的是本仓库看板自己的代码，属于修复阶段的一截，归属同上一步 |
| `framework-maintain` | S4, S4.1, S4.3 | 适用 | 重排 | 重判，结论与上次一致。正文「S6 回归」的必跑表：「脚本/规则：node tests/run.mjs、node tests/scenario-suite.mjs、node tests/decouple.mjs、node tests/consistency.mjs」「规则或行为变化：重新生成盲判包：node tests/blind/build.mjs → 交独立 agent 判卷（P0/P1 必须；P2 可选）」，以及「回归失败 → 停止，报告用户，不得"下一轮再说"」。S4 是回归阶段、S4.1 是全量测试、S4.3 是盲判包，只覆盖七步的一步 → 重排 |
| `framework-maintain` | S4.2 | 适用 | 重排 | 重判，结论与上次一致，仍只限前半「定稿里脚本能验证的用例写成测试」：它在「S6 回归」的范围内（测试脚本属必跑表的「脚本/规则」），但不是表里逐字列的条目。后半「本卡给自己补评一次」按 task-card 自己的 `gate-rules.md` §1c 做，不归它。已完成，`from: framework-maintain` 不动 |
| `framework-maintain` | S6 | 适用 | 展开 | 新增步骤。S6 要达成的结果——两张清单上的问题定性、修完、回归过、逐条销账——走到了七步的终点「S7 记录与收尾」（「问题卡：执行史追加（5 段格式）、updated 刷新、current 推进」），达到这个 skill 的最终产出 → 展开：S6 保留，它的步骤作为子步骤。草稿已经是展开的写法：S6 文案带「（按 framework-maintain 规范执行）」、不带 `skill:` 前缀，`from: framework-maintain`（契约 §3.2、§4.3）。七步里「S1 收集与复现」「S2 定位层」这一轮没有提取成子步骤：卡上「已验证事实」和「执行史」记着审计的每条都带证据与复现方式、复审人「亲手造卡实测」，这一轮的复现与定位已由 S4.4、S4.5 做过，剩下没做的正是决定动作、修复、回归、记录与收尾（`dependency.md` §3.4「部分被覆盖的，在决策里写明哪一部分已由哪步覆盖、剩下的由哪些步骤承担」） |
| `framework-maintain` | S6.1, S6.2, S6.3, S6.4 | 适用 | 展开（S6 展开出来的子步骤） | 新增步骤。四个子步骤的文案与正文标题逐个对得上：S6.1「决定动作」对应「S3 分级（决定动作）」（P0、P1、P2 分级表，就是「逐条定性」）和「S4 决定动作」（「要改契约（格式/门禁/状态机）：先呈报用户批准，不得自行改规则」，就是「交用户确认」）；S6.2「修复」对应「S5 修复」；S6.3「回归」对应「S6 回归」；S6.4「记录与收尾」对应「S7 记录与收尾」。子步骤带 `skill:framework-maintain ` 前缀、`from: framework-maintain`，前缀名与 `from` 一致（契约 §3.2「文案前缀 skill:<from> 只用于从 skill 正文提取出来的步骤，前缀名必须与 from 一致」）。S6.3 里有两处附带内容不是该 skill 的，但不改变归属：「请复审人补看」来自 D22；「同步两处副本」在正文里是 S5 修复的一条，放在回归里与原卡 S3.7 单独成步的处理一致 |
| `framework-maintain` | S5, S5.1, S5.2 | 适用 | 重排 | 重判，结论与上次一致。正文「S7 记录与收尾」：「若涉及规则变更：同步 docs/design/design-v3.md（失败边界 + 验证方案）」对 S5.1，「关单：P0/P1 问题卡须用户点头」对 S5.2，「问题卡：执行史追加（5 段格式）、updated 刷新、current 推进」对 S5。只覆盖七步的最后一步 → 重排。三步未完成，`from: framework-maintain` 保持。S6.4 只做一轮问题销账，整张卡的收尾（并入设计文档、关单）仍是 S5，两步不重复 |
| `framework-maintain` | S4.4, S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5 | 不适用 | — | 重判。S4.4 结论与上次一致；其余 9 步是上一轮评估之后才落的盘，这次补判。正文七步和「S6 回归」必跑表的四行（脚本/规则、哈希/实例化、规则或行为变化、示例/夹具）里都没有「方法论审计」或「独立复审」。S4.4 的文案是「审计实现结果（按 methodology-audit 规范执行）」，S4.4.1–S4.4.8 是它展开出来的子步骤；S4.5 是验收 A8 的落点，按定稿逐条核对（D21），是任务自有步骤，`from: task` 如实 |
| `methodology-audit` | S4.4 | 适用 | 展开 | **沿用上次**：编号、层级、`from`、文案、前后邻居都没变，说明哈希与上次一致。上次的理由仍成立：说明的最终产出是「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」，正文有步骤清单（§0.0 适用性判断 → §1 解析参数 → §2 定位审计目标 → §3–§6 按类型跑判据 → §7 工程控制论补充审计 → §8 生成审计报告 → §9 提供后续 → §10 自检与反身性），S4.4 要达成的结果就是这份报告 → 展开 |
| `methodology-audit` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8 | 适用 | 展开（S4.4 展开出来的子步骤） | 重判：上一轮结论表没有这 8 步的逐条结论（只有整合结果里「建议展开 S4.4……建议 8 个子步骤」，用户审核时确认），不能沿用。八步文案与正文标题逐个对得上：「0.0 适用性判断（先决步骤）」「1. 解析参数」「2. 定位审计目标」、按类型跑判据层对应「3. Agent 审计」「4. Skill 审计」「5. 工作流审计」「6. 通用产出验证」、「7. 工程控制论补充审计（机制层，5 条）」「8. 生成审计报告」「9. 提供后续」「10. 自检与反身性（5 条）」。子步骤带 `skill:methodology-audit ` 前缀、`from: methodology-audit`，与上次整合结果一致。已完成，不动 |
| `methodology-audit` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 16 步没变，说明哈希没变。上次的理由仍成立：产出是复现证据、定位结论、改动、测试、盲判、文档并入、关单，没有一个是「PASS/FAIL/WARN 报告」 |
| `methodology-audit` | S5 | 不适用 | — | 重判（前驱由 S4.5 变成 S6.4，是插入的另一端，契约字面没豁免，见上文说明）。结论与上次一致：S5 要达成的结果是把定稿并入 `docs/design/design-v3.md`、用户点头后关单，产出不是「PASS/FAIL/WARN 报告」 |
| `methodology-audit` | S4.5 | 不适用 | — | 重判：上一轮评估之后才加的步骤。S4.5 是「独立复审：没参与实现的会话按定稿逐条核对」，验收 A8 的落点，对象是契约、脚本、文档与定稿是否一致；它审的不是「Agent/Skill/工作流 设计的合理性」，那件事已在 S4.4 做过。卡上「验证记录」记的产物是任务卡目录下的 Markdown 报告。任务自有步骤，`from: task` 如实 |
| `methodology-audit` | S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判，新增步骤。S6 要达成的结果是问题修完、回归过、逐条销账，不是「生成 PASS/FAIL/WARN 报告并给出可操作的修改方案」；审计报告已在 S4.4.6 出完。S6.2 是其中最接近它的一步——正文 §9 有「实施修改时：逐目标逐条修改，写入前展示内容，等待用户确认」。判不适用的理由有三：①这一步要达成的结果（清单上的问题修掉）不是它的最终产出；②「实施修改」在正文里是审计之后的可选后续（「需要我帮你实施修改吗？」），只管审计处方那一部分，而 S6 的清单是审计与复审两张合成的（D29），复审那部分不在它的产出里；③怎么修、改完怎么回归的规范在 `framework-maintain` 的「S5 修复」「S6 回归」。「写入前确认」这条纪律已由 S6.1「交用户确认」和 D20 满足。S6.3 的回归、S6.4 的销账都不是它的步骤；它的「自检与反身性」是对审计报告自身的检查，已在 S4.4.8 做完 |
| `dsh-doc` | S3.5 | 不适用 | — | **沿用上次**：步骤没变，描述与上次引用的一致。说明的第一触发是「needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works」；这一步改的是看板自己的标签数据来源、悬停提示、类型注释和快照夹具。「重新构建」碰到了说明里「build … a DSH plugin」的字面，但它只是跑仓库已有的构建脚本，用户也没有以 DSH 插件为对象提要求 |
| `dsh-doc` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 16 步没变，描述与上次引用的一致。说明的触发是「the user asks to design, review, build, install, enable, or debug a DSH plugin, bundle, MCP connection, agent preset… or a DSH tool definition or skill」；这些步骤没有一步以 DSH 插件或 DSH 的 skill 机制为对象。task-card 是与宿主无关的项目 skill，改它凭的是它自己的契约；S3.7 装的是 `.agents/skills` 下的 skill 副本，不是 DSH 插件 |
| `dsh-doc` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5 | 不适用 | — | 重判（上一轮结论表没有逐条结论，或前驱变了）。S4.4.1–S4.4.8 审的是 task-card 这个项目级 skill 的实现结果（正文 §2：「本项目技能在 .agents/skills/*/SKILL.md」），S4.5 按定稿逐条核对，S5 并入的是 `.md`；都不以 DSH 本身或 DSH 插件为对象 |
| `dsh-doc` | S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判，新增步骤。S6 修的是 task-card 的规则文档、脚本和测试；S6.3 的「同步两处副本」装的是 `.agents/skills` 下的副本（同 S3.7），「全量核对」是跑仓库已有的测试和 `check`（同 S4.1）。边界：评估人没有读审计报告和复审报告，不知道清单里有没有涉及看板对 DSH 接口调用的条目；按上次对 S3.5、S4.1 的判断，改本仓库看板代码、跑仓库已有的构建和测试脚本都不以「DSH 怎么工作」为对象。做某一条时如果真要去查 DSH 的事实，届时加载它即可，不改变整步的 `from` |
| `diagnose-windows-sandbox-acl` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 17 步没变，描述与上次引用的一致。说明写「Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read」；卡上记的沙箱拒绝是子进程管道被拒，正属说明里的「Expected confinement denials need no ACL repair」 |
| `diagnose-windows-sandbox-acl` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5, S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判（新增步骤、上一轮结论表没有逐条结论，或前驱变了）。没有一步要达成的结果是「修好 ACL」。S6.3 回归会再碰到同一限制——卡上 S4.1 的记录写着 integration-patch 与 cli-symlink 在受限会话里跑不了，改成逐条手动等价验证——这是预期内的限制，不修 ACL |
| `office` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 17 步没变，描述与上次引用的一致。「Create or edit Office files; inspect Office files or PDFs」；S5.1 并入的是 `.md`，全卡没有 Office 文件、PDF，也没有渲染或转换 |
| `office` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5, S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判（新增步骤、上一轮结论表没有逐条结论，或前驱变了）。卡上「验证记录」记的产物：S4.4.1–S4.4.3 是 `tasks/step-skill-evaluation/audit-report.md`，S4.5 是 `tasks/step-skill-evaluation/independent-review.md`；S6 改的是 `.md` 规则文档与 `.mjs` 脚本、测试，S6.4 写的是执行史与变更记录。没有 Office 文件、PDF，没有渲染或转换 |
| `office-docx` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 17 步没变，描述与上次引用的一致。「Create, read, edit, and validate Word documents (.docx)」；全卡没有 .docx |
| `office-docx` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5, S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判（新增步骤、上一轮结论表没有逐条结论，或前驱变了）。这 15 步的产物是 Markdown 报告、Markdown 规则文档、`.mjs` 脚本与测试、执行史；没有 .docx |
| `office-pptx` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 17 步没变，描述与上次引用的一致。「Create, read, edit, and validate PowerPoint presentations (.pptx)」；全卡没有 .pptx |
| `office-pptx` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5, S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判（新增步骤、上一轮结论表没有逐条结论，或前驱变了）。这 15 步的产物是 Markdown 报告、Markdown 规则文档、`.mjs` 脚本与测试、执行史；没有 .pptx |
| `office-xlsx` | S1, S2, S3, S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4, S4.1, S4.2, S4.3, S4.4, S5.1, S5.2 | 不适用 | — | **沿用上次**：这 17 步没变，描述与上次引用的一致。「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)」；全卡没有 .xlsx |
| `office-xlsx` | S4.4.1, S4.4.2, S4.4.3, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8, S4.5, S5, S6, S6.1, S6.2, S6.3, S6.4 | 不适用 | — | 重判（新增步骤、上一轮结论表没有逐条结论，或前驱变了）。这 15 步的产物是 Markdown 报告、Markdown 规则文档、`.mjs` 脚本与测试、执行史；没有 .xlsx |

## 整合结果

- 做了什么：已有卡加步骤，不重排。
  - **`framework-maintain`**（任务级：归）：32 步全部重判。**S6 判展开**，草稿已经按展开写好——S6 保留，文案带「（按 framework-maintain 规范执行）」，`from: framework-maintain`；S6.1–S6.4 是从正文提取的四个步骤（决定动作、修复、回归、记录与收尾），带 `skill:framework-maintain ` 前缀。评估结论与草稿一致，整合上不需要再动。其余适用的 S1–S4.3（已完成）和 S5、S5.1、S5.2（未完成），每一步单看只是七步中的一截，本该重排，但已有卡不重排：不新增阶段步骤，不挪层级。
  - **`methodology-audit`**（任务级：不归）：只管 S4.4 一支（S4.4 及 8 个子步骤，上一轮已展开）。新增的 S6 一支不归它。
  - 其余 6 个 skill 不适用，没有整合动作。
- `from` 的变化：**无**。新增的 S6、S6.1、S6.2、S6.3、S6.4 草稿已填 `framework-maintain`，与结论一致，保持；未完成的 S5、S5.1、S5.2 保持 `framework-maintain`。没有需要改的 `from`。
- 涉及已完成的步骤：
  - S3.1, S3.2, S3.3, S3.4, S3.5, S3.6, S3.7, S4.1 归进 `framework-maintain` 的修复、回归阶段，按契约 §3.2 这类步骤应记该 skill 名，开卡时记的是 `task`。已完成，不改，只告知（上一轮已告知，这次重判结论不变）。
  - 没有已完成的步骤「本该按某 skill 走而当时没走」。`framework-maintain` 七步在卡上都有落点：收集与复现→S1，定位层→S2，分级与决定动作→S2 和开卡决策 D1、D2，修复→S3，回归→S4，记录与收尾→S5（未做）。新一轮（S6）的「收集与复现」「定位层」已由已完成的 S4.4、S4.5 覆盖：不补做，也不另加标跳过的阶段步骤（S6 就是这一轮新增的阶段步骤，不勾、待做，承担剩下的部分）。
  - S4.4.1–S4.4.8、S4.5 已完成，`from` 与重判结论一致，不涉及。
- 用户审核：确认（2026-11-25）。用户改了一处：S6 标 `required: true`，与 S1–S5 一致。

## 给任务所有者的备注（评估人原话）

1. **与 skill 正文有出入的一处**（不改变归属，做 S6.1 时会碰到）：S6.1 把审计与复审两张清单「合成一张」在本卡处理（D29），与 `framework-maintain`「S4 决定动作」的「一次只处理一个问题；多个问题分卡，不混」「P0/P1：按 `workflows/framework-maintain/templates/issue-card.md` 派生问题卡」以及「2. 禁止事项」的「禁止把多个问题塞进一张卡（记录会糊）」不一致。这是用户的裁决，评估人不改；建议落盘时在 D29 里写明这是对该 skill 这一条的偏离和理由（`dependency.md` §3.4 的"偏离"决策），免得执行时被 skill 原文带偏去另开卡。
2. **覆盖关系建议补一句**：D29 现在没有写"`framework-maintain` 的收集与复现、定位层这一轮已由 S4.4、S4.5 覆盖"。按 `dependency.md` §3.4「部分被覆盖的，在决策里写明哪一部分已由哪步覆盖、剩下的由哪些步骤承担」，建议补上。
3. **`methodology-audit` 的边界（S6.2）**：见逐步结论。如果用户认为"按审计处方实施修改"要记到它名下，影响面只有 S6.2 的 `from`；那种情况下 S6.2 也只是它的一截（正文里只有一句「实施修改时：逐目标逐条修改，写入前展示内容，等待用户确认」），已有卡上不重排，只能改 `from`。
4. **`dsh-doc` 的边界（S6.2、S6.3）**：评估人没有读审计报告和复审报告，不知道清单里有没有涉及看板对 DSH 接口调用的条目。按上一轮对 S3.5、S4.1 的判断，改本仓库看板代码、跑仓库已有的构建和测试脚本都不以"DSH 怎么工作"为对象。
5. **规则措辞与脚本口径的两处出入**（都不影响本次结论，按 AGENTS「自举运行」不该静默绕过，交任务所有者定要不要记）：
   - 契约 §4.7 第 5 条对"先后顺序"的豁免只写了"原有步骤只是后面接上了新增的步骤"；这次 S5 是"前面接上"（前驱 S4.5→S6.4），字面上没被豁免。评估人按保守做法对说明没变的 skill 也重判了 S5，结论与上次一致。
   - 脚本比契约字面更严：按 `packages/skill/bin/instantiate-skeleton.mjs` 的 `neighbors`、`stepSignature`（第 868–894 行）和 `preflight`（第 1106–1110 行）**读代码推断、没有实跑**——前驱后继只算现有卡里有的节点，S4.5 的后继由 S5 变成不在现有卡里的 S6、S5 的前驱由 S4.5 变成 S6.4，两步的前驱后继签名都会变，落盘前校验会把它们也算作"改动过"而检查 `from`。契约说 S4.5 这种"不算改动过"。方向是多查不是漏查，两步的 `from` 都在合法范围，不挡落盘。
6. **加步骤的位置与 `required`**（不属于归属结论）：新步骤串在磁盘卡的当前步骤 S5 之前。`dependency.md` §3.2 写"当前步骤之前只放新增的、标了跳过的阶段步骤"，§3.4 又写"当前步骤原先在后面的步骤上时，它退回待办"。草稿把 `current` 下钻到 S6.1、S5 退回待办；S5 还没开工，不存在回头插队，与 §3.4 一致，但与 §3.2 的字面有出入。另外 S6 是顶层阶段步骤，没有像 S1–S5 那样标 `required: true`（可选项，不写不违规，只是与另外五个顶层步骤不一致）。两件都由用户定。
7. **草稿与现有卡的对照**：评估时磁盘上的卡是 203 行的版本（任务所有者在派发后又记了 12:29、12:30 两行执行史并做了一次明细外移；评估人第一次读到的是 208 行的版本，发现后重读了 frontmatter 与步骤清单）。`steps:` 块与步骤清单的差异只有四处：`current: S5 → S6.1`、S4.5 的 `next: S5 → S6`、新增 S6 与 S6.1–S6.4 的五个节点、对应的五行 checkbox。草稿的「下一步」「Resume 指针」「执行史」还是出草稿时的样子，落盘时要合入现有卡的最新正文，这不属于归属评估。
8. **步骤指纹**：评估人没有计算。派发记录 `.handoff/s6-dispatch.md` 里任务所有者试算的草稿指纹是 `bfdab333341f`，评估人没有复算；落盘时按最终版本重算。
9. **`framework-maintain` 的说明与正文**：上一轮备注 6 指出的不一致已消除——说明的七步「收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾」与正文 `### S1`–`### S7` 的标题逐一对上。本次引用以安装副本 `.agents/skills/framework-maintain/SKILL.md` 的当前版本为准；评估人没有读源码 `workflows/framework-maintain/SKILL.md`，也没有算它的哈希（派发只要求算安装副本的）。实测哈希的前 16 位与卡上「已验证事实」记的 `B63040D8E54217CC` 一致。
10. **不是自评**：草稿是任务所有者出的；评估人是没参与出草稿的子代理 skill-evaluator-2。

## 读了哪些材料

- **规则与模板**：`packages/skill/skills/task-card/templates/skill-eval-request.md`、`templates/skill-eval.md`（全文）；`references/gate-rules.md`（全文，重点 §1c）；`references/task-format.md` §3–§4（第 170–431 行，重点 §3.2、§4.3、§4.7）和 §12–§13、变更记录（第 560–611 行）；`references/dependency.md` §3–§5（第 37–125 行，重点 §3.2、§3.4）。
- **卡与草稿**：`tasks/step-skill-evaluation/task.md` 全文（两次，见备注 7）；`.handoff/task-draft.md` 全文（218 行）；`.handoff/s6-dispatch.md`；`skill-eval.md`（上一轮结论表）全文。
- **两个本地 skill 的正文**：`.agents/skills/framework-maintain/SKILL.md`（77 行）、`.agents/skills/methodology-audit/SKILL.md`（444 行）全文。
- **脚本**（只为确认结论表的读法和"改动过"的判定口径）：`packages/skill/bin/instantiate-skeleton.mjs` 第 853–1138 行。
- **只凭描述判断、没有读正文**：清单里其余 6 个 DSH 内置 skill（正文在应用包里，读不到；哈希也没有取）。
- **按派发要求没有读**：卡目录下的 `audit-report.md`、`independent-review.md`、`audit-probe-*.mjs`、`review-probe.mjs`、`blind-judge-*.md`。关于审计与复审的内容只取自卡上的「已验证事实」「执行史」「验证记录」。
- **没有读、判断归属也用不上**：定稿 `docs/step-skill-evaluation-proposal.md`（只凭卡上的目标与验收）；`methodology-audit/legacy/comparison-log.md`；`workflows/framework-maintain/SKILL.md` 源码。
