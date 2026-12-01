# 步骤归属评估结论表（skill-eval.md）

> 回执原文：`eval-evidence-format`（2026-11-25 18:03 派发），任务所有者原样存盘，未改动。

- 日期：2026-11-25 18:10
- 对象：开卡草稿 [evidence-path-format/task.md](tasks/.drafts/evidence-path-format/task.md#L1-L68)（新卡，尚未落盘；本轮评步骤归属，未改卡）
- 评估人：子代理 `eval-evidence-format`（非自评）
- 读了哪些材料：请求 [eval-request.md](tasks/.drafts/evidence-path-format/eval-request.md#L1-L70)（L1–70）；返回格式 [templates/skill-eval.md](.agents/skills/task-card/templates/skill-eval.md#L1-L40)（L1–40）；对象 [evidence-path-format/task.md](tasks/.drafts/evidence-path-format/task.md#L1-L68)（L1–68）；判为适用的 skill 正文 [framework-maintain/SKILL.md](.agents/skills/framework-maintain/SKILL.md#L1-L77)（L1–77）；`methodology-audit` 仅取说明文件 SHA-256、未读正文；其余 6 个 skill 只凭描述判断、未读正文（6 个 DSH 内置 skill 的说明文件在应用包内，未取得）。按请求未读 `gate-rules.md`、`task-format.md`、`dependency.md`、`bin/instantiate-skeleton.mjs` 源码及其他任务卡与设计文档。
- 步骤指纹：steps=a482458784dc（按模板用只读 `fingerprint` 命令取得；未跑落盘前校验）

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
| diagnose-windows-sandbox-acl | 不归 | 说明原文："Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read."；整个任务是证据路径解析与规则修复，不涉及沙箱 ACL 访问被拒。 |
| dsh-doc | 不归 | 说明原文："Use when a task needs facts about DeepSeek Harness (DSH) itself, such as how a feature, setting, plugin, agent preset, tool, or Cordis API of the running installation works"；任务对象是本仓库的 `gate-rules.md` 与 `checkStageEvidence`，不需要 DSH 自身的事实。 |
| framework-maintain | 归 | 正文「用途」："用户报告"框架不对/不好用"时，按固定步骤处理，避免临场发挥。"；「触发」："用户说「框架维护：<现象>」「发现框架问题：<现象>」"。整张卡就是一次框架误报（证据行括号说明被误判为产物不存在）的七步处理，S1–S5 全落在七步流程内。 |
| methodology-audit | 不归 | 说明原文："审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出"；"当用户说"审查这个agent"、"检查这个skill是否合理"、"审计工作流"、"验证这个结果/方案/结论是否可靠"时使用"。本任务是修误报并补回归，不是审计设计或验证某个结论的收敛。 |
| office | 不归 | 说明原文："Create or edit Office files; inspect Office files and PDFs."；任务产物是 Markdown 规则、脚本与测试，无 Office/PDF 文件。 |
| office-docx | 不归 | 说明原文："Create, read, edit, and validate Word documents (.docx)."；任务不产出、不读取 .docx。 |
| office-pptx | 不归 | 说明原文："Create, read, edit, and validate PowerPoint presentations (.pptx)."；任务不产出、不读取 .pptx。 |
| office-xlsx | 不归 | 说明原文："Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)."；任务不产出、不读取 .xlsx。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1 | 适用 | 重排 | 正文 S1「收集与复现」："能复现：记录命令 + 实际输出 + 期望输出"、"产出：复现证据（贴进问题卡「已验证事实」）"；S1 的"三种写法对照，记录实际输出与期望输出"只是七步流程第 1 步的一截，未达到整条流程的最终产出 → 重排（归入阶段「收集与复现」）。 |
| framework-maintain | S2 | 适用 | 重排 | 正文 S2「定位层」："四层逐层排除，记录结论"（规则/契约、skill 文案/步骤、脚本实现、示例/夹具/文档）；S3「分级」给 P0/P1/P2 判据与动作。S2 的"确认解析正则与规则缺口"对应定位层、"按 framework-maintain 分级（误报 → P1）"对应分级，是两阶段各一截 → 重排（拆归「定位层」「分级」）。 |
| framework-maintain | S3 | 适用 | 重排 | 正文 S4「决定动作」："要改契约（格式/门禁/状态机）：先呈报用户批准，不得自行改规则"；S5「修复」："最小改动，不动无关文件"、"改了 skill 内容（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本"。S3 只写"规则补一句；正则补全角分隔符；补正反例"，是「修复」的一截，且未含 S4 的批准动作 → 重排（拆归「决定动作」「修复」）。 |
| framework-maintain | S4 | 适用 | 重排 | 正文 S6「回归」按改动面必跑 `node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs`，规则或行为变化"重新生成盲判包……交独立 agent 判卷（P0/P1 必须）"；S4 的"全部测试脚本 + 全量 `check`"只是回归要求的一截（未点名脚本、未含盲判）→ 重排（归入「回归」）。 |
| framework-maintain | S5 | 适用 | 重排 | 正文 S7「记录与收尾」：执行史追加、`updated` 刷新、`current` 推进、里程碑卡登记、P0/P1 用户点头关单、规则变更同步 `docs/design/design-v3.md`；S5 只写"执行史、验证记录；用户点头后关单"，缺里程碑登记与设计文档同步 → 重排（归入「记录与收尾」）。 |
| diagnose-windows-sandbox-acl | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Use on Windows for unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read."；五步分别是复现误报、定位解析正则/规则缺口、修规则与脚本、回归、记录收尾，均不涉及沙箱 ACL 访问被拒。 |
| dsh-doc | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Use when a task needs facts about DeepSeek Harness (DSH) itself…"；五步对象是仓库内 `gate-rules.md` 与 `checkStageEvidence`，不需要 DSH 功能/插件/工具的事实。 |
| methodology-audit | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："当用户说"审查这个agent"、"检查这个skill是否合理"、"审计工作流"、"验证这个结果/方案/结论是否可靠"时使用"；五步是复现、定位、修复、回归、记录，不是审计设计或验证收敛结论。 |
| office | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Create or edit Office files; inspect Office files and PDFs."；五步产物均为 Markdown 规则、脚本与测试。 |
| office-docx | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Create, read, and validate Word documents (.docx)."；五步不读写 Word 文档。 |
| office-pptx | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Create, read, and validate PowerPoint presentations (.pptx)."；五步不读写 PPT。 |
| office-xlsx | S1、S2、S3、S4、S5 | 不适用 | — | 说明原文："Read, create, and validate Excel workbooks, data, and formulas (.xlsx)."；五步不读写 Excel。 |

## 整合结果

- 做了什么（建议落盘时执行）：以 framework-maintain 七步为主干重排 S1–S5——S1→「收集与复现」；S2 拆→「定位层」「分级」；S3 拆→「决定动作」「修复」；S4→「回归」；S5→「记录与收尾」。原 5 步文案保留为对应阶段的执行内容，不替换；草稿未落盘，无编号/层级兼容问题。
- `from` 的变化：草稿 S1–S5 已全填 `framework-maintain`，无需改；重排后新增的七个阶段步骤同样填 `framework-maintain`。
- 涉及已完成的步骤：无（新卡，无已完成步骤）。
- 用户审核：未审核（评估人只判归属、无写卡权；重排方案交任务所有者与用户确认后落盘）。

## 备注（给任务所有者）

1. 哈希口径：清单中的哈希为 SHA-256（小写十六进制）；`framework-maintain`、`methodology-audit` 取 `.agents/skills/<名字>/SKILL.md`；其余 6 个 DSH 内置 skill 的说明文件在应用包内，未取得，按"未取得"记。
2. 步骤识别：草稿 S1–S5 文案既无 `skill:` 前缀、也无「按 framework-maintain 规范执行」，属任务自己原有的步骤；合起来才是一次完整 framework-maintain 流程，故按「重排」判、不按「展开」判。
3. 重排后按正文需补的草稿缺项（不影响上面的归属结论）：
   - 「决定动作」：正文要求"要改契约（格式/门禁/状态机）：先呈报用户批准"；A2 改 [gate-rules.md](packages/skill/skills/task-card/references/gate-rules.md) §2b 属门禁规则变更，草稿只记了 D1 修复方向，未记用户批准。
   - 「修复」：正文要求"改了 skill 内容（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本"；A2 改的是 skill 内 `gate-rules.md`，需同步；A3 若只改 `tests/` 与 `bin/` 则不需同步，建议在卡上写明。
   - 「回归」：正文要求规则或行为变化"重新生成盲判包：`node tests/blind/build.mjs` → 交独立 agent 判卷（P0/P1 必须）"；S2 拟分级 P1，A4 未列盲判。
   - 「记录与收尾」：正文要求"若涉及规则变更：同步 [design-v3.md](docs/design/design-v3.md)（失败边界 + 验证方案）"；A2 属规则变更，A5 未列。
4. framework-maintain 正文还有「0. 先做三件事」（读配置并报告一行、实测系统日期/时间、读当前里程碑卡与 [AGENTS.md](AGENTS.md)「自举运行」规则），不在七步流程内；重排时作为前置还是并入 S1，本评估未判，交任务所有者定。
5. 步骤指纹取的是评估时的草稿；若按上面的重排改步骤，指纹会变，落盘后请重取并替换本行。本评估未改任何文件、未跑落盘前校验/落盘后核对（按请求由任务所有者跑），只按模板跑了只读 `fingerprint`。
