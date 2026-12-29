# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 对象是开卡草稿 `tasks/dsh-0-4-compat/task.md`（新卡，五步，`from` 全部 `framework-maintain`）。

- 日期：2026-12-29 16:16
- 对象：开卡草稿 `dsh-0-4-compat`（新卡，五步）
- 评估人：主 agent（自评）
- 读了哪些材料：
  1. `tasks/dsh-0-4-compat/task.md`（草稿全文）
  2. `.agents/skills/framework-maintain/SKILL.md`（全文）
  3. `packages/skill/skills/task-card/SKILL.md`（本流程入口，清单外）
  4. DSH 0.4.0-rc.1 内置技能描述（`dsh-doc`、`dsh-upgrade-plugin` 等）
  5. 其余 skill 只按宿主给出的描述判
- 步骤指纹：steps=b3b4d17ec950（`instantiate-skeleton.mjs fingerprint` 结果）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dreamina-canvas-cli | 未取得 | 不适用 |
| dsh-doc | 未取得 | 不适用 |
| dsh-upgrade-plugin | 未取得 | 不适用 |
| framework-maintain | 未取得 | 适用 |
| methodology-audit | 未取得 | 不适用 |
| orca-cli | 未取得 | 不适用 |
| orca-computer-use | 未取得 | 不适用 |
| orchestration | 未取得 | 不适用 |

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| framework-maintain | 归 | 描述为「本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）」；本卡正是插件兼容性问题报告。 |
| dsh-upgrade-plugin | 不归 | 描述面向「installed DSH plugins stopped loading after a DSH upgrade」与 profile 内插件升级；本任务是仓库源码包修复与发布前适配，流程主干按仓库规定的 framework-maintain。其步骤顺序（定位被拒→分类→修复→验证）仅作为 S2/S3 的参考（资料来源，不是步骤归属）。 |
| dsh-doc | 不归 | 查询 DSH 文档与 API 事实的参考 skill，没有自带任务流程可归并；S2/S3 用它核对 0.4.0-rc.1 的 API 事实。 |
| methodology-audit | 不归 | 用于审查 agent/skill/工作流设计或验证需要确切收敛的产出；本卡是修复执行，不送审方法。 |
| diagnose-windows-sandbox-acl / dreamina-canvas-cli / orca-cli / orca-computer-use / orchestration | 不归 | 描述边界与本卡内容不重合。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1, S2, S3, S4, S5 | 适用 | 重排 | 五步对应其七步主干：S1 收集复现、S2 定位分级+决定动作、S3 修复、S4 回归、S5 记录收尾。 |
| dsh-upgrade-plugin | S1, S2, S3, S4 | 不适用 | — | 描述要求「Report unless the user asks for a fix」并按 profile 安装源分类；本任务用户直接报告插件不支持 DSH 0.4，修复仓库源码，步骤归属仍按 framework-maintain。其「Find what is blocked / Classify / Apply the fix / Verify」内容作为 S2–S4 的参考。 |
| dsh-doc | S2, S3 | 不适用 | — | 只提供 DSH 0.4.0-rc.1 的版本、升级指南与 API 事实，无自带步骤；按需查询，不展开子步骤。 |
| methodology-audit | — | 不适用 | — | 无审计交付物要求。 |
| 其余 | — | 不适用 | — | 描述不覆盖本任务。 |

## 整合结果

- 做了什么：保持五步主干，`from` 全为 `framework-maintain`，没有展开、没有改编号。
- `from` 的变化：无（新卡）。
- 涉及已完成的步骤：无（新卡）。
- 用户审核：用户直接报告"当前插件版本不支持最新的 dsh 0.40版本了"即本次修复请求；按最小兼容修复范围执行（见卡内 D1），未再单独就步骤归属发起一轮确认。
