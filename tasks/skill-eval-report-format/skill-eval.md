# 步骤归属评估结论表（skill-eval.md）

- 日期：2026-12-01 18:35
- 对象：开卡草稿 `tasks/.drafts/skill-eval-report-format/task.md`（按评估结论重排后 21 个节点；从 6 步重排为 `framework-maintain` 七阶段）
- 评估人：子代理 `skill-evaluator`（独立，非自评；草稿由主 agent 出）
- 读了哪些材料：请求 `skill-eval-request.md` 全文；结论表模板 `templates/skill-eval.md` 全文；草稿全文；`.agents/skills/framework-maintain/SKILL.md` 全文（判适用后读正文）；其余 7 个 skill 只凭描述判断，`dsh-doc`、`diagnose-windows-sandbox-acl` 与 office 四件的说明文件未取得（宿主内置）；按请求未读规则文档与脚本正文，只执行 `fingerprint` 一条只读命令
- 步骤指纹：steps=51e79bc4b4b3

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得（宿主内置） | 不适用 |
| dsh-doc | 未取得（宿主内置） | 不适用（用户按主 agent 建议确认） |
| framework-maintain | B63040D8E54217CC9E048D5BA891546A2E6E07BB600448FF9E110C1BAE21805E | 适用 |
| methodology-audit | 30A16F6BC04F3E466B56A25EB18D46ED3615CCC2E7D16E6E3E93E23CB1C5DFE8 | 不适用 |
| office | 未取得（宿主内置） | 不适用 |
| office-docx | 未取得（宿主内置） | 不适用 |
| office-pptx | 未取得（宿主内置） | 不适用 |
| office-xlsx | 未取得（宿主内置） | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| framework-maintain | 归 | 描述："本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）"。本卡是在使用中发现框架问题（呈报没有格式、用户看不懂），整卡合起来就是一次维护：收集三次呈报 → 定位到 skill 文案/规则层 → 分级 → 决定动作 → 修复 → 回归 → 关单。 |
| dsh-doc | 不归（用户确认） | 描述的对象是 DSH 平台自身的事实与插件/skill 平台侧定义；本卡只改 task-card 自己的文档与模板，不动 DSH API、插件、宿主配置，产物是 Markdown。评估人原标"不确定"（描述把 "skill" 列成设计对象、读不到宿主内置说明文件），主 agent 建议不适用，用户 2026-12-01 18:28 确认整合结果。 |
| diagnose-windows-sandbox-acl | 不归 | 描述限定在 Windows 沙箱拒绝与 ACL 修复；本卡不碰沙箱、不修 ACL。 |
| methodology-audit | 不归 | 描述限定在审查 Agent/Skill/工作流设计并产出 PASS/FAIL/WARN 报告；本卡没有审查报告这一交付物，A1–A7 是存在性/落点/一致性/同步验收。 |
| office 四件套 | 不归 | 产物全是 Markdown；没有 Office 文件或 PDF 要创建、编辑、检查、转换。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1、S1.1 | 适用 | 重排 | 对应「S1 收集与复现」："让用户给出**最小可复现输入**"、"产出：复现证据（贴进问题卡「已验证事实」）"。 |
| framework-maintain | S2、S2.1 | 适用 | 重排 | 对应「S2 定位层」："四层逐层排除，记录结论"（规则/契约、skill 文案/步骤、脚本实现、示例/夹具/文档）。 |
| framework-maintain | S3、S3.1 | 适用 | 重排 | 对应「S3 分级（决定动作）」的三级表："P2｜文案、提示、文档措辞、体验｜可直接修并记执行史"。 |
| framework-maintain | S4、S4.1、S4.2 | 适用 | 重排 | 对应「S4 决定动作」："**要改契约**（格式/门禁/状态机）：先呈报用户批准，不得自行改规则"。 |
| framework-maintain | S5、S5.1、S5.2、S5.3、S5.4 | 适用 | 重排 | 对应「S5 修复」："最小改动，不动无关文件"、"改了 skill 内容……必须 `npm run skill:install` 同步已安装副本"。 |
| framework-maintain | S6、S6.1、S6.2、S6.3 | 适用 | 重排 | 对应「S6 回归」：脚本/规则要跑四个测试、"规则或行为变化｜重新生成盲判包……P2 可选"。 |
| framework-maintain | S7、S7.1、S7.2 | 适用 | 重排 | 对应「S7 记录与收尾」："若涉及规则变更：同步 `docs/design/design-v3.md`"、"关单"。 |
| dsh-doc | 全部 21 个节点 | 不适用 | — | 本卡不需要 DSH 平台事实，也不改 DSH 插件/工具定义；产物是 Markdown 模板与规则文本。用户确认。 |
| diagnose-windows-sandbox-acl | 全部 21 个节点 | 不适用 | — | 没有沙箱拒绝、没有 ACL 修复动作。 |
| methodology-audit | 全部 21 个节点 | 不适用 | — | 没有 PASS/FAIL/WARN 审查报告这一交付物；不按三律/六子类/四大预警核对。 |
| office | 全部 21 个节点 | 不适用 | — | 不创建、编辑、检查 Office 文件或 PDF。 |
| office-docx | 全部 21 个节点 | 不适用 | — | 没有 .docx。 |
| office-pptx | 全部 21 个节点 | 不适用 | — | 没有 .pptx。 |
| office-xlsx | 全部 21 个节点 | 不适用 | — | 没有 .xlsx 或公式。 |

## 整合结果

- 做了什么：以 `framework-maintain` 七阶段为主干重排（不是替换）。原六步归入：S1 收集与复现 ← 原"收集现状"；S4 决定动作 ← 原"写模板草案 + 用户确认"（对应它正文"先呈报用户批准，不得自行改规则"）；S5 修复 ← 原"落规则与模板"；S6 回归 ← 原"回归与同步"；S7 记录与收尾 ← 原"收尾"。补两个阶段步骤：S2 定位层（缺口在呈报层）、S3 分级（P2，仍开独立卡）。
- `from` 的变化：21 个节点全部写 `framework-maintain`（草稿上原来是 `task`）。
- 涉及已完成的步骤：无（新卡草稿，全部未做）。
- 用户审核：已确认（2026-12-01 18:28），并对呈报本身提了三条修改：要你定放最后、拿不准的 skill 不能直接甩给用户、分级/P2 要翻译成大白话（记入 D7–D9 与 A3、A4）。
