# 步骤归属评估请求（主 agent → 子代理）

> 让子代理做步骤归属评估时随提示一起给出。它**不是委派包**：评估没有步骤编号可填，不进对账（`delegation.md` §3.3）。
> 流程见 `gate-rules.md` §1c；返回格式见 `templates/skill-eval.md`。**判定标准都在本文件的「判定速查」里，不必再通读规则文档。**

## 要评的东西

- 对象：开卡草稿 `tasks/.drafts/skill-eval-report-format/task.md`（六步，`from` 全填 `task`，还没评估过）
- 目标：给"评估 + 整合结果报给用户"这一步定一份固定模板（六段）和一套说法约束（大白话、不用黑话、理由一行），写进 task-card skill；以后开卡或改步骤，用户每次看到同样的结构，能直接说"确认"或"改哪条"。
- 验收草稿：
  - A1 新增 `templates/skill-eval-report.md`，六段结构，每段有填写说明与示例
  - A2 规则落点三处、说法一致（`gate-rules.md` §1c 第 4 步、`SKILL.md` 动作表两行、设计文档第十三节 §8）
  - A3 说法约束写进模板：禁黑话与比喻、术语首次解释、理由一行、过程证据压到最后、不适用的只列名字
  - A4 真实回放：把用户 2026-12-01 贴的那段真实呈报按新模板重写，用户认可"信息没丢、能直接拍板"
  - A5 一致性与回归：新模板被 `SKILL.md` 提到（`tests/consistency.mjs` 会查）；全量测试通过；`check --strict` 全仓 0 失败、告警不新增
  - A6 同步与收尾：`npm run skill:install` 同步副本并逐文件比对；设计文档、README、CHANGELOG 补齐；用户点头关单
- 步骤草稿（每一步的编号、文案、当前 `from`；六步都还没做）：

  | 编号 | 文案 | 当前 from |
  |---|---|---|
  | S1 | 收集现状：把三次真实呈报摆在一起（用户贴的那段、`flow-yaml-write-timing` 落盘时的呈报、本卡这次），列出"用户每次必须看到的信息"和"可以不看的" | task |
  | S2 | 写模板草案并回放：新增 `templates/skill-eval-report.md`，六段结构；用 S1 的材料按模板重写一版，与原文对照 | task |
  | S3 | 用户确认模板：结构、说法约束、哪些内容该折叠，用户改哪条就按哪条定 | task |
  | S4 | 落规则与模板：`gate-rules.md` §1c 第 4 步、`SKILL.md` 动作表两行与模板清单、设计文档第十三节 §8、模板文件本身 | task |
  | S5 | 回归与同步：`tests/consistency.mjs` 与全量测试、`check --strict` 全仓、`npm run skill:install` 并逐文件比对 | task |
  | S6 | 收尾：CHANGELOG 与各 README 该补的补，用本卡自己的落盘呈报实战一次，用户点头关单 | task |

- 已完成的步骤：无（新卡草稿）
- 清单（本次评估用的全部 skill，`task-card` 自己不在内）：

  | skill | 宿主给的描述原文 | 说明文件 |
  |---|---|---|
  | diagnose-windows-sandbox-acl | Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read. One bundled command inspects the path and every ancestor and repairs the ACL problems it proves in that same run. Expected confinement denials need no ACL repair. | 未取得（宿主内置） |
  | dsh-doc | Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works; when the user asks to design, review, build, install, enable, or debug a DSH plugin, bundle, MCP connection, agent preset, plugin icon or detail page, or a DSH tool definition or skill; and when upgrading a plugin or profile to a newer DSH release. Loading it grants no permission to change files or the profile. | 未取得（宿主内置） |
  | framework-maintain | 本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）。Use when the user says 框架维护 / 发现框架问题 / run framework maintain. | `.agents/skills/framework-maintain/SKILL.md` |
  | methodology-audit | 基于'唯物实践论·实践锚定剃刀'方法论（第五版）+ 钱学森工程控制论（系统控制视角），审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出。检查是否遵循三律（可检验/可修正/可挑战）、六子类范畴纪律、四大预警双态结构、诚实性纪律与工程控制论五机制，生成 PASS/FAIL/WARN 报告并给出可操作的修改方案。当用户说'审查这个agent'、'检查这个skill是否合理'、'审计工作流'、'验证这个结果/方案/结论是否可靠'时使用。发散性需求（脑暴、创意、探索方向）不适用本技能。 | `.agents/skills/methodology-audit/SKILL.md` |
  | office | Create or edit Office files; inspect Office files and PDFs. Load before rendering, conversion, or recalculation to enable office_render, office_convert, and office_recalculate next step. | 未取得（宿主内置） |
  | office-docx | Create, read, edit, and validate Word documents (.docx). | 未取得（宿主内置） |
  | office-pptx | Create, read, edit, and validate PowerPoint presentations (.pptx). | 未取得（宿主内置） |
  | office-xlsx | Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx). | 未取得（宿主内置） |

## 读什么、不读什么

评估人默认只读四样：

1. 本请求。判定标准见下面的「判定速查」，不必再去通读 `gate-rules.md`、`task-format.md`、`dependency.md`。
2. `packages/skill/skills/task-card/templates/skill-eval.md`（返回用的结论表格式）。
3. 上面「要评的东西」列出的对象（草稿 `tasks/.drafts/skill-eval-report-format/task.md`）。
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
