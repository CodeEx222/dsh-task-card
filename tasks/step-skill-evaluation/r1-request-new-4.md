# 步骤归属评估请求——实验组（改动后的新模板，第四轮，2026-11-25 派发）

> 用途：R1 瘦身的对照实验，第四轮，验证最终版模板（含用户批准补充的一句：带 `skill:` 前缀的子步骤记展开）。本请求的对象、尾部与前三轮、对照组逐字相同。结论表模板 `templates/skill-eval.md` 也同步补了这一句（现为 40 行）。


> 让子代理做步骤归属评估时随提示一起给出。它**不是委派包**：评估没有步骤编号可填，不进对账（`delegation.md` §3.3）。
> 已有卡上，派发前在执行史记一行：`- <日期 时间> | 评估派发 → <执行者>（attempt N）| — | — | —`；开卡时卡还没建，记在暂存文件里。
> 流程见 `gate-rules.md` §1c；返回格式见 `templates/skill-eval.md`。**判定标准都在本模板的「判定速查」里，评估人不必再通读规则文档。**

## 要评的东西

- 对象：已有卡 `step-skill-evaluation`，这次是加步骤，不改目标。S4、S4.5 刚做完（已勾）；新增顶层步骤 S6「处理审计与独立复审查出的问题（按 framework-maintain 规范执行）」和四个子步骤 S6.1–S6.4，串在 S4 与 S5 之间：S4.5 的下一步由 S5 改指 S6，S6.4 的下一步指向 S5。
- 目标：把定稿落地——开卡或改步骤前逐个 skill 评估这一步归谁管、用户确认后才落盘、脚本事后核对——并用这张卡自己走一遍。
- 验收草稿：A1 复现证据齐全（最小输入、实际输出、期望输出）；A2 根因定位（规则契约、skill 文案、脚本实现、示例文档四层各有结论）；A3 修复落地（定稿清单每一行都有对应改动，契约升版本）；A4 脚本能验证的用例全过；A5 存量零影响；A6 回归与盲判；A7 真实演练（按新流程开一张示例卡、改一次步骤、给本卡自己补评）；A8 独立复审（没参与实现的会话按定稿逐条核对，问题清零或由用户裁决）；A9 记录与收尾。
- 步骤草稿（这次新增的 5 步，当前 `from` 都填 framework-maintain）：
  - S6 处理审计与独立复审查出的问题（按 framework-maintain 规范执行）——`from: framework-maintain`
    - S6.1 skill:framework-maintain 决定动作：两张清单合成一张，逐条定性，交用户确认
    - S6.2 skill:framework-maintain 修复：先契约后其他，每条改动对应清单编号
    - S6.3 skill:framework-maintain 回归：测试、全量核对、同步两处副本、重新出盲判包并请复审人补看
    - S6.4 skill:framework-maintain 记录与收尾：执行史与变更记录，清单逐条销账
  - 背景：「两张清单」指 S4.4 方法论审计报告里的清单和 S4.5 独立复审报告里的清单。S6 是对这张卡自己的实现带出来的问题再做一轮处理；用户已裁定在本卡新增一步处理，不另开卡。这次新增的是已有卡上的步骤。
- 评估时点卡上已有的 27 步（概览；括号里是状态和 `from`）：
  - S1 复现（按 framework-maintain 规范执行）［已勾，framework-maintain］
  - S2 定位与分级（按 framework-maintain 规范执行）［已勾，framework-maintain］
  - S3 修复（按 framework-maintain 规范执行）［已勾］，下辖 S3.1 契约、S3.2 规则文档、S3.3 模板、S3.4 脚本、S3.5 看板、S3.6 示例与各 README、S3.7 同步已安装副本［均已勾；S3.1–S3.3 记 task，S3.4–S3.7 记 framework-maintain］
  - S4 回归（按 framework-maintain 规范执行）［已勾］，下辖 S4.1 全量测试、S4.2 定稿里脚本能验证的用例写成测试、S4.3 盲判包重新生成［已勾，framework-maintain］；S4.4 审计实现结果（按 methodology-audit 规范执行）［已勾，methodology-audit］，展开为 S4.4.1–S4.4.8 八个子步骤［已勾，methodology-audit］；S4.5 独立复审［已勾，task］
  - S5 记录与收尾（按 framework-maintain 规范执行）［未勾，framework-maintain］，下辖 S5.1 定稿并入 design-v3.md、S5.2 用户点头后关单［未勾，framework-maintain］
- 已完成的步骤：S1、S2、S3（含 S3.1–S3.7）、S4（含 S4.1–S4.3）、S4.4（含 S4.4.1–S4.4.8）、S4.5。这些的 `from` 不改，只告知。未完成的：S5、S5.1、S5.2。
- 清单（本次评估用的全部 skill，共 8 个；`task-card` 自己不在内）：
  1. `diagnose-windows-sandbox-acl`——描述：Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read. One bundled command inspects the path and every ancestor and repairs the ACL problems it proves in that same run. Expected confinement denials need no ACL repair.——说明文件路径：未取得（DSH 内置，说明文件在应用包内）
  2. `dsh-doc`——描述：Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works; when the user asks to design, review, build, install, enable, or debug a DSH plugin, bundle, MCP connection, agent preset, plugin icon or detail page, or a DSH tool definition or skill; and when upgrading a plugin or profile to a newer DSH release. Loading it grants no permission to change files or the profile.——说明文件路径：未取得（DSH 内置，说明文件在应用包内）
  3. `framework-maintain`——描述：本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）。Use when the user says 框架维护 / 发现框架问题 / run framework maintain.——说明文件路径：`.agents/skills/framework-maintain/SKILL.md`
  4. `methodology-audit`——描述：基于"唯物实践论·实践锚定剃刀"方法论（第五版）+ 钱学森工程控制论（系统控制视角），审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出。检查是否遵循三律（可检验/可修正/可挑战）、六子类范畴纪律、四大预警双态结构、诚实性纪律与工程控制论五机制，生成 PASS/FAIL/WARN 报告并给出可操作的修改方案。当用户说"审查这个agent"、"检查这个skill是否合理"、"审计工作流"、"验证这个结果/方案/结论是否可靠"时使用。发散性需求（脑暴、创意、探索方向）不适用本技能。——说明文件路径：`.agents/skills/methodology-audit/SKILL.md`
  5. `office`——描述：Create or edit Office files; inspect Office files or PDFs. Load before rendering, conversion, or recalculation to enable office_render, office_convert, office_recalculate next step.——说明文件路径：未取得（DSH 内置，说明文件在应用包内）
  6. `office-docx`——描述：Create, read, edit, and validate Word documents (.docx).——说明文件路径：未取得（DSH 内置，说明文件在应用包内）
  7. `office-pptx`——描述：Create, read, edit, and validate PowerPoint presentations (.pptx).——说明文件路径：未取得（DSH 内置，说明文件在应用包内）
  8. `office-xlsx`——描述：Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).——说明文件路径：未取得（DSH 内置，说明文件在应用包内）

## 读什么、不读什么

评估人默认只读四样：

1. 本请求。判定标准见下面的「判定速查」，不必再去通读 `gate-rules.md`、`task-format.md`、`dependency.md`。
2. `templates/skill-eval.md`（返回用的结论表格式）。
3. 上面「要评的东西」列出的对象。
4. 判为适用的 skill 的正文（第一轮只看描述，见速查）。

脚本（`bin/instantiate-skeleton.mjs`）不必读：落盘前校验和落盘后核对由任务所有者跑，评估人只判归属。

## 判定速查

> 是 `gate-rules.md` §1c 第 2、3 步，契约 §4.7 第 5 条，`dependency.md` §3.4，`workflows.md` §3.1 的摘要，判定标准与它们相同。两边不一致时以规则为准；改了规则要同步这里。

| 要判什么 | 怎么判 |
|---|---|
| 结论 | 清单上的 skill 逐个给：适用、不适用或不确定，一个都不能少 |
| 两个粒度 | 任务级：把卡上的步骤**合起来**看，整个任务算不算这个 skill 的活——防的是"每一步单看都是小事、合起来才是一次完整流程"这种漏，不是问卡上有没有哪一步归它。逐步：每一步归不归。任务级的结论在结论表里单列一项 |
| 分两轮读 | 第一轮只看描述判"归不归它管"；判为适用的才读正文，读两样：它最终要达成什么，它的步骤清单 |
| 认步骤 | 文案带 `skill:<名字>` 前缀的，是从该 skill 正文提取出来的子步骤；文案写「按 X 规范执行」的，是阶段步骤；其余的是任务自己原有的步骤 |
| 展开还是重排 | 判为适用的再判一次：这一步要达成的结果**达到或包含**它的最终产出 → **展开**（这一步保留，它的步骤作为子步骤）；**只是其中一截** → **重排**（以它的阶段为主干，把原有的步骤归到对应阶段下，不是替换）。带 `skill:<名字>` 前缀的子步骤和它上面的阶段步骤是展开的结果，这一栏记**展开**，不用再整合 |
| 判断单位 | 单步。多步合起来才够时，每一步都不够，判重排 |
| 已有卡 | 展开还是重排照判，但已有卡上不重排：不提议挪动原有步骤的编号和层级。未完成步骤的 `from` 可以改成该 skill 名；已完成步骤的 `from` 不改，只告知（例如"这一步本该按 X 走"） |
| 阶段只做了一部分 | 已有卡上要补某个阶段，而它的一部分已经由已完成的步骤做过：新增的阶段步骤不勾、待做，在「涉及已完成的步骤」里写明哪一部分已由哪步覆盖、剩下的由哪些步骤承担。这个阶段已经全部由某个已完成的步骤做过：新增的阶段步骤标跳过，写明已由哪步覆盖，不勾选 |
| 再次评估（卡上已有上一轮结论表） | 任务级每次对全部步骤整体重判。逐步：没变过的步骤，对说明哈希没变的 skill 沿用上次结论；新出现的步骤、改动过的步骤、新出现的 skill、说明变过的 skill 都重判；上一轮是"跳过（用户决定）"的这次全评。"改动过"对照磁盘上的现有卡认：编号、层级、`from`、先后顺序、文案任何一样变了就算，只调顺序也算；勾选、跳过、放弃不算；新步骤追加到末尾不算前面的步骤改动过，插在两步之间时前后两步都算 |
| 不确定 | 结论写"不确定"，写明拿不准的点，交用户裁定；不替用户定 |
| 两个 skill 都要重排 | 都写出来，注明交用户裁决 |
| 提取不出可勾选的步骤 | 写明这一步只写 `from`，不改步骤内容 |
| 可核对 | 每条结论（包括不适用的）都写明针对哪些步骤（具体编号，不写"全部"），并引用 skill 说明或正文的原文片段，让人能去读原文核对。只写"符合规范"不算 |

## 返回要求

- 只返回按 `templates/skill-eval.md` 写好的结论表，不改任何任务卡文件，不写 `TASKS.md`。
- 读了哪些材料、是不是自评，都要写明；读过的文件逐个列出路径和行范围。
- 速查没覆盖、或拿不准的事，在结论表末尾加一节备注写给任务所有者，不自己猜规则。
- 做不到就说明缺什么，不凑结论。

## 相关文件在哪（两组相同）

- 结论表模板：`packages/skill/skills/task-card/templates/skill-eval.md`
- task-card 的规则文档：`packages/skill/skills/task-card/references/gate-rules.md`、`packages/skill/skills/task-card/references/task-format.md`、`packages/skill/skills/task-card/references/dependency.md`
- task-card 的脚本：`packages/skill/bin/instantiate-skeleton.mjs`
- 两个本地 skill 的说明文件：见上面清单里的路径

## 本次附加要求（两组相同）

1. 要评的对象都在本请求里。**不要读** `tasks/step-skill-evaluation/` 目录下的任何文件，也不要读 `docs/design/design-v3.md`：那里有上一轮的结论，读了这次评估就不独立了。
2. 结论表清单一栏要填说明文件的哈希：用 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 实测；取不到说明文件的写"未取得"。
3. 结论表「整合结果」一节照写；「用户审核」一栏写"待用户审核"。
4. 「读了哪些材料」一栏是这次要量的数据：把实际读过的文件逐个列出来，每个写路径和行范围（全文，或第几行到第几行）；用搜索工具看过内容的也算，照实写，不多写也不少写。
5. 评估范围：任务级结论针对整张卡（含上面 27 步和新增的 5 步）给；逐步结论只需覆盖这次新增的 5 步（S6、S6.1–S6.4），已有的 27 步不用逐条写。
6. 拿不准的事在结论表末尾加一节备注，写给任务所有者。
7. 只返回结论表的 Markdown 全文。
