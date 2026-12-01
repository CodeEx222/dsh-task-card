# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`r1-eval-new`（新模板组，2026-11-25 17:06 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 17:08
- 对象：已有卡 `step-skill-evaluation`，这次只加步骤、不改目标——在 S4 与 S5 之间新增顶层步骤 S6 和四个子步骤 S6.1–S6.4（S4.5 的下一步由 S5 改指 S6，S6.4 的下一步指向 S5）
- 评估人：子代理（`r1-eval-new`，独立评估人，不是自评）
- 读了哪些材料：
  - `tasks/step-skill-evaluation/r1-request-new.md`：第 1–91 行（全文），评估请求本身
  - `packages/skill/skills/task-card/templates/skill-eval.md`：第 1–40 行（全文）
  - `.agents/skills/framework-maintain/SKILL.md`：第 1–77 行（全文），判为适用后读的正文
  - 只凭描述判断、没读正文的：`diagnose-windows-sandbox-acl`、`dsh-doc`、`methodology-audit`、`office`、`office-docx`、`office-pptx`、`office-xlsx`（描述取自请求里的清单）
  - 没用搜索工具；`gate-rules.md`、`task-format.md`、`dependency.md`、`bin/instantiate-skeleton.mjs` 按请求没读
  - 另：会话启动时系统自动注入了 AGENTS.md 的工作区指令（里面有 framework-maintain 七步的概要），不是本人读的，记在这里（见备注 7）
- 步骤指纹：未取。要评的草稿只在请求正文里，没有能传给脚本的文件；按附加要求不读卡目录、不写文件。请任务所有者落盘前自己取。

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

两个哈希是 `Get-FileHash -LiteralPath <路径> -Algorithm SHA256` 对 `.agents/skills/` 下两个说明文件的实测值；其余 6 个是 DSH 内置，说明文件没取。

## 任务级结论（整个任务归不归它管）

针对整张卡：已有 27 步（S1–S5.2）加新增 5 步（S6、S6.1–S6.4），共 32 步。

| skill | 结论 | 理由 |
|---|---|---|
| `framework-maintain` | 归 | 说明原文“本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）”；卡上 S1 复现、S2 定位与分级、S3 修复、S4 回归、S5 记录与收尾与这七步一一对应，新增 S6 是其中后几步对审计查出的问题再走一轮 |
| `methodology-audit` | 不归 | 说明原文“审查 Agent/Skill/工作流 设计的合理性……生成 PASS/FAIL/WARN 报告并给出可操作的修改方案”；整张卡的目标是把评估定稿落地并用本卡演练，不产出审计报告。只有已完成的 S4.4（含 S4.4.1–S4.4.8）那一段按它走，新增的 S6、S6.1–S6.4 是拿审计清单去修，不是审计 |
| `diagnose-windows-sandbox-acl` | 不归 | 说明原文“Use on Windows for unexpected DSH sandbox access denials”；S1–S5.2 这 27 步和新增的 S6、S6.1–S6.4 里，没有哪一步是处理沙箱访问被拒的 |
| `dsh-doc` | 不归 | 说明原文“Use when a task needs facts about DeepSeek Harness (DSH) itself”；本卡改的是 task-card 的规则、模板和脚本，S1–S5.2 和 S6、S6.1–S6.4 里没有哪一步要查 DSH 运行实例的事实 |
| `office` | 不归 | 说明原文“Create or edit Office files; inspect Office files or PDFs”；S1–S5.2 和 S6、S6.1–S6.4 里没有哪一步产出或检查 Office 文件、PDF |
| `office-docx` | 不归 | 说明原文“Create, read, edit, and validate Word documents (.docx)”；S1–S5.2 和 S6、S6.1–S6.4 里没有哪一步碰 .docx |
| `office-pptx` | 不归 | 说明原文“Create, read, edit, and validate PowerPoint presentations (.pptx)”；S1–S5.2 和 S6、S6.1–S6.4 里没有哪一步碰 .pptx |
| `office-xlsx` | 不归 | 说明原文“Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)”；S1–S5.2 和 S6、S6.1–S6.4 里没有哪一步碰 .xlsx |

## 逐步结论（每一步归不归它管）

本次只覆盖新增的 5 步：S6、S6.1、S6.2、S6.3、S6.4。

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| `framework-maintain` | S6 | 适用 | 展开 | S6 要达成的结果（两张清单上的问题定性、修复、回归、记录并销账）包含该 skill 的最终产出。正文第 36–69 行的 S3 分级、S4 决定动作、S5 修复、S6 回归、S7 记录与收尾，正是下辖 S6.1–S6.4 的展开 |
| `framework-maintain` | S6.1 | 适用 | 重排 | 只是七步里的一截：对应“S3 分级（决定动作）”“S4 决定动作”（第 36–48 行），原文“要改契约（格式/门禁/状态机）：先呈报用户批准，不得自行改规则” |
| `framework-maintain` | S6.2 | 适用 | 重排 | 只是七步里的一截：对应“S5 修复”（第 50–54 行），原文“最小改动，不动无关文件；改完自查是否破坏硬不变量” |
| `framework-maintain` | S6.3 | 适用 | 重排 | 只是七步里的一截：对应“S6 回归”（第 56–63 行），原文“规则或行为变化 → 重新生成盲判包 → 交独立 agent 判卷”“回归失败 → 停止，报告用户” |
| `framework-maintain` | S6.4 | 适用 | 重排 | 只是七步里的一截：对应“S7 记录与收尾”（第 65–69 行），原文“问题卡：执行史追加（5 段格式）、`updated` 刷新、`current` 推进” |
| `methodology-audit` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“生成 PASS/FAIL/WARN 报告并给出可操作的修改方案”；这 5 步是拿现成的审计清单去定性、修复、回归、销账，不产出审计报告。S6.3 的“请复审人补看”只是发委托（见备注 4） |
| `diagnose-windows-sandbox-acl` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Use on Windows for unexpected DSH sandbox access denials”；这 5 步都不处理沙箱访问被拒 |
| `dsh-doc` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Use when a task needs facts about DeepSeek Harness (DSH) itself”；这 5 步都不查 DSH 运行实例的事实 |
| `office` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Create or edit Office files; inspect Office files or PDFs”；这 5 步都不产出或检查 Office 文件、PDF |
| `office-docx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Create, read, edit, and validate Word documents (.docx)”；这 5 步都不碰 .docx |
| `office-pptx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Create, read, edit, and validate PowerPoint presentations (.pptx)”；这 5 步都不碰 .pptx |
| `office-xlsx` | S6、S6.1、S6.2、S6.3、S6.4 | 不适用 | — | 说明原文“Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)”；这 5 步都不碰 .xlsx |

## 整合结果

- 做了什么：没动卡，只判归属。新增 S6 按 `framework-maintain` 展开（S6.1–S6.4 对应它的 S3 分级/S4 决定动作、S5 修复、S6 回归、S7 记录与收尾）；S6.1–S6.4 各只是该 skill 的一截，判重排——只写 `from`，不改步骤内容。四步先后与该 skill 的步骤清单同序，不用挪动；没有归并。
- `from` 的变化：无。新增的 S6、S6.1–S6.4 草稿都填 `framework-maintain`，与结论一致。已有的未完成步骤 S5、S5.1、S5.2 不在本次逐步范围，没重判。
- 涉及已完成的步骤：S4（含 S4.5，`from: task`）的下一步关系变了——S4.5 的下一步由 S5 改指 S6。按速查算改动过，`from` 不改；按附加要求第 5 条这次没重判（见备注 2）。
- 用户审核：待用户审核。

## 备注（写给任务所有者）

1. **步骤指纹没取。** 要评的草稿只在请求正文里，没有能传给 `instantiate-skeleton.mjs fingerprint` 的文件；按附加要求我不读卡目录、不写文件。
2. **改动过的已有步骤没逐条重判。** S6 插在 S4 与 S5 之间，按速查“插在两步之间时前后两步都算”，S4（已完成）和 S5（未完成，含 S5.1、S5.2）算改动过、本该重判。附加要求第 5 条说已有的 27 步不用逐条写，我就没写；任务级已对整张卡整体重判。要 S5、S5.1、S5.2 的逐步结论请另派。
3. **新增 5 步和 `framework-maintain` 正文有四处对不齐。** 我只列原文，没替你定：
   - 多个问题同卡：正文第 48 行“一次只处理一个问题；多个问题分卡，不混”，第 75 行“禁止把多个问题塞进一张卡（记录会糊）”；S6.1 是把两张清单合成一张在本卡处理。请求背景说用户已裁定在本卡新增一步、不另开卡。
   - 没有复现这一截：正文第 24 行“不能复现：不猜，先记为‘待复现’并问清环境”；S6 下没有对应的子步骤，清单里哪条证据不全时怎么走，S6.1 的文案里没写。
   - 同步副本的位置：正文第 52–53 行把同步放在 S5 修复（“改了 skill 内容……必须 `npm run skill:install` 同步已安装副本”）；S6.3 把“同步两处副本”放在回归里。
   - design-v3.md 由谁同步：正文第 69 行“若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）”；S6.2“先契约后其他”可能改契约，S6.4 文案没写同步 design-v3.md，而 S5.1「定稿并入 design-v3.md」排在 S6 之后。这个文件我没读。
4. **S6.3“请复审人补看”的边界。** 本卡这一步只是发委托，所以判不归 `methodology-audit`。复审人那一侧按什么规范走，不在本卡步骤里，没评。
5. **父步骤的判断单位，速查没写。** S6 是按它下辖 4 个子步骤的整体范围判的“展开”；如果你只对叶子步骤下结论，S6 那一行可以略去，其余不受影响。
6. **哈希和正文读的都是 `.agents/skills/` 下的已安装副本**（请求清单给的路径），不是 `workflows/framework-maintain/` 等处的源；两边是否一致没核对。`methodology-audit` 只算了哈希，没读正文。
7. **自动注入的上下文。** 会话启动时系统自动注入了 AGENTS.md 的工作区指令，里面有 framework-maintain 七步的概要和“P0/P1 问题派生独立卡”等规则。它不是我去读的，但我下判断时它在上下文里；量“读了多少”时请算进去。
