# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`eval-audit-cross-card`（2026-11-25 18:03 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 18:06
- 对象：开卡草稿 `tasks/.drafts/audit-cross-card-deps/task.md`（新卡，尚未落盘；步骤 S1–S5 的 `from` 已全部填 `framework-maintain`）；首轮步骤归属评估，无改动前后的对比
- 评估人：子代理 `eval-audit-cross-card`（独立评估，不是自评；任务所有者未参与）
- 读了哪些材料：
  - `tasks/.drafts/audit-cross-card-deps/eval-request.md` 1–69 行（全文，评估请求与判定速查）
  - `packages/skill/skills/task-card/templates/skill-eval.md` 1–40 行（全文，返回格式；与已安装副本 `.agents/skills/task-card/templates/skill-eval.md` 的 SHA-256 相同：`9e1debd22a0a46a1d8ccfaa2606b8d54165d4e656017ec4a34b50e9819b6221c`）
  - `tasks/.drafts/audit-cross-card-deps/task.md` 1–68 行（全文，评估对象）
  - `.agents/skills/framework-maintain/SKILL.md` 1–77 行（全文；判定为适用后才读的正文，读到了它的最终产出与 S1–S7 步骤清单）
  - 其余 7 个 skill 只凭请求里的描述判断，未读正文；其中 `methodology-audit` 的说明文件仅按路径取了哈希，未读内容
  - 未读 `gate-rules.md`、`task-format.md`、`dependency.md`、`workflows.md`、`bin/instantiate-skeleton.mjs`，未读其他任务卡与设计文档
- 步骤指纹：steps=未取得（原因见备注 1）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| dsh-doc | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| framework-maintain | b63040d8e54217cc9e048d5ba891546a2e6e07bb600448ff9e110c1bae21805e | 适用 |
| methodology-audit | 30a16f6bc04f3e466b56a25eb18d46ed3615ccc2e7d16e6e3e93e23cb1c5dfe8 | 不适用 |
| office | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-docx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-pptx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |
| office-xlsx | 未取得（DSH 内置，说明文件在应用包内） | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| framework-maintain | 归 | 说明原文：「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现、定位层、分级、决定动作、修复、回归、记录与收尾）」。卡上 S1–S5 合起来看，正好对应这 7 步的一次完整执行：复现、定位并分级、修复、回归、记录收尾和关单，最终产出（修好、回归通过、记录齐全、用户点头关单）即该 skill 的最终产出。 |
| diagnose-windows-sandbox-acl | 不归 | 说明原文针对「Use on Windows for unexpected DSH sandbox access denials… Expected confinement denials need no ACL repair.」；本卡是 JS 检查函数的逻辑 bug，卡上证据里没有沙箱访问拒绝。 |
| dsh-doc | 不归 | 说明原文是「Use when a task needs facts about DeepSeek Harness (DSH) itself… and when upgrading a plugin or profile to a newer DSH release.」；本卡修的是仓库内 `auditCrossCard` 一致性检查（卡上明确「看板（`packages/dsh-plugin`）不调用它」），不需要 DSH 功能、插件或 Cordis API 事实。 |
| methodology-audit | 不归 | 说明原文是「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出」；本卡最终产出是一次 bug 修复加正反例测试，不是方法论审查或验收报告。 |
| office | 不归 | 说明原文是「Create or edit Office files; inspect Office files and PDFs.」；本卡无 Office、PDF 产出。 |
| office-docx | 不归 | 说明原文是「Create, read, edit, and validate Word documents (.docx).」；本卡没有 .docx 处理。 |
| office-pptx | 不归 | 说明原文是「Create, read, edit, and validate PowerPoint presentations (.pptx).」；本卡没有 .pptx 处理。 |
| office-xlsx | 不归 | 说明原文是「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」；本卡没有 .xlsx 处理。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1 | 适用 | 重排 | 正文「### S1 收集与复现」并写明「产出：复现证据（贴进问题卡「已验证事实」）」；S1 只拿到七阶段中第一阶段的产出，不包含修复、回归、记录收尾的整体最终产出，只是其中一截 → 重排，归入阶段「收集与复现」。 |
| framework-maintain | S2 | 适用 | 重排 | 正文「### S2 定位层 四层逐层排除」「### S3 分级（决定动作）…P1 阻断流程、误报/漏报、契约与实现不一致」；S2 一步压了两截（定位层、分级），都不等于整体最终产出 → 重排，拆入阶段「定位层」「分级」。 |
| framework-maintain | S3 | 适用 | 重排 | 正文「### S5 修复 最小改动，不动无关文件…记录改了哪些文件、为什么」；S3 只是七阶段中的修复阶段，只是其中一截 → 重排，归入阶段「修复」。 |
| framework-maintain | S4 | 适用 | 重排 | 正文「### S6 回归 …必跑」（脚本/规则改动、哈希/实例化、规则或行为变化、示例/夹具各有必跑项）；S4 只是七阶段中的回归阶段 → 重排，归入阶段「回归」。 |
| framework-maintain | S5 | 适用 | 重排 | 正文「### S7 记录与收尾 问题卡：执行史追加（5 段格式）…关单：P0/P1 问题卡须用户点头」；S5 是最后一阶段，但单步不包含复现、定位、修复、回归，仍只是其中一截 → 重排，归入阶段「记录与收尾」。 |
| diagnose-windows-sandbox-acl | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Use on Windows for unexpected DSH sandbox access denials… Expected confinement denials need no ACL repair.」，五步都不含 ACL 诊断或修复动作；S1 复现的是函数报错文本，不是沙箱拒绝。 |
| dsh-doc | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Use when a task needs facts about DeepSeek Harness (DSH) itself…」，五步都在改仓库内脚本与测试，没有 DSH API/插件事实需求。 |
| methodology-audit | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出」，五步是复现、定位、修复、回归、收尾，没有设计审查或方法论验收动作。 |
| office | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Create or edit Office files; inspect Office files and PDFs.」，五步无 Office、PDF 产出。 |
| office-docx | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Create, read, edit, and validate Word documents (.docx).」，五步无 .docx 处理。 |
| office-pptx | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Create, edit, and validate PowerPoint presentations (.pptx).」，五步无 .pptx 处理。 |
| office-xlsx | S1–S5 | 不适用 | — | 只凭描述判断（未读正文）；依据其描述原文「Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx).」，五步无 .xlsx 处理。 |

## 整合结果

- 做了什么：以 framework-maintain 的 7 个阶段为主干重排整卡（不是替换内容）：阶段 1「收集与复现」← S1；阶段 2「定位层」← S2 前半（读 2063–2082 行确认根因）；阶段 3「分级」← S2 后半（按正文分级表判级，卡上已定误报 → P1）；阶段 4「决定动作」← 无对应步骤。正文要求 P0/P1 派生问题卡（`parent:` 填当前里程碑卡 id）并先定动作，卡上「关键决策 D1」（删末尾 2080–2082 行旧检查、补三条正反例）已记录该阶段结论，但没有步骤承载，重排时应补一个阶段步骤或注明由 D1 覆盖（见备注 4）；阶段 5「修复」← S3；阶段 6「回归」← S4；阶段 7「记录与收尾」← S5。
- `from` 的变化：五个现有步骤原本已是 `framework-maintain`；重排后 7 个阶段步骤继续用 `from: framework-maintain`，新增的「决定动作」阶段步骤同样填 `framework-maintain`。
- 涉及已完成的步骤：无（新卡，请求写明「已完成的步骤：无」）。
- 用户审核：待用户/任务所有者确认（只有 framework-maintain 一个 skill 需要重排，不涉及「两个 skill 都要重排」的裁决冲突；重排方案未改动任何已写步骤的文案）。

## 备注（写给任务所有者）

1. **步骤指纹未取**：模板要求 `steps=<十六进制>` 用 `node <skill>/bin/instantiate-skeleton.mjs fingerprint <卡或草稿>` 取；请求 §「读什么、不读什么」第 4 条说该脚本不必读、落盘前校验与落盘后核对由任务所有者跑，且本次约束不允许运行可能写文件的命令（未读脚本无法确认该子命令有无副作用）。落盘前请任务所有者补取（命令位置见 framework-maintain 正文 S2/S6：`packages/skill/bin/instantiate-skeleton.mjs`）。
2. **哈希口径**：速查未规定算法与长度；本表用 `Get-FileHash -Algorithm SHA256` 对说明文件全文取完整小写十六进制，若仓库另有口径（如截断前缀）请覆盖。仅 `framework-maintain`、`methodology-audit` 的说明文件在工作区内取到，其余按请求写「未取得」。
3. **回归必跑项可能不全**：framework-maintain 正文 S6 的必跑表列了脚本/规则改动的 `node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`，哈希/实例化改动还要 `node packages/skill/bin/instantiate-skeleton.mjs test`，规则或行为变化还要重新生成盲判包 `node tests/blind/build.mjs` 交独立 agent 判卷（P0/P1 必须）。草稿 S4/A3 只列了机制测试、场景、一致性 + 全量 `check` 37 张卡 0 失败，未列 `decouple.mjs` 与盲判重建——重排到阶段 6 时请确认是否补入验收（本评估只判归属，不替改验收项）。
4. **决定动作阶段与 parent**：草稿 `parent:` 为空（frontmatter 第 6 行），而正文 S4 决定动作要求 P0/P1 问题卡 `parent:` 填当前里程碑卡 id（依据 `workflows/framework-maintain/templates/issue-card.md`）。这属于卡片元数据，不在步骤归属判定范围；我不掌握当前里程碑卡是哪张，不代为判断，仅提示落盘前核对。
5. **认步骤说明**：S1–S5 均无 `skill:` 前缀；S2 的「按 framework-maintain 分 P 级」只是该步一半的分级动作，不构成「按 X 规范执行」的阶段步骤，故五步都按任务自有步骤判定、重排时归入对应阶段。
