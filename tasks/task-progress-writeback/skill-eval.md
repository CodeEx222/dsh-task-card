# 步骤归属评估结论表（skill-eval.md）

> **不是状态源**：评过没有以任务卡执行史里的"skill 评估"行为准，任务状态以卡为准。格式见 `task-format.md` §4.7。
> 评的是开卡草稿；用户 2026-12-12 已批准修复范围（第一层+第二层），本表随卡放在 `tasks/task-progress-writeback/skill-eval.md`。

- 日期：2026-12-12 15:58
- 对象：开卡草稿 `task-progress-writeback`（新卡，五步，`from` 全部 `framework-maintain`）
- 评估人：子代理（受主 agent 委派，不是自评）
- 读了哪些材料：
  1. `.drafts/task-progress-writeback/task.md`（全文，评估对象）
  2. `.agents/skills/framework-maintain/SKILL.md`（全文）
  3. `.agents/skills/methodology-audit/SKILL.md`（正文）
  4. 其余 skill 只按宿主给出的描述判（说明文件在仓库内未找到）
- 步骤指纹：steps=040e74e1c57a（任务所有者按落盘版本计算）

## 清单（本次评估用的全部 skill）

| skill | 结论 |
|---|---|
| diagnose-windows-sandbox-acl | 不适用 |
| dsh-doc | 不确定（仅 S3 看板子项可能相关，整步不适用） |
| framework-maintain | 适用 |
| methodology-audit | 不适用 |
| office / office-docx / office-pptx / office-xlsx | 不适用 |

## 任务级结论

- **framework-maintain 是唯一任务级适用的 skill**：S1–S5 合起来正好是一次完整的框架维护（收集复现 → 定位分级 → 修复 → 回归 → 记录收尾）。
- 草稿五步已按它的七步重排：S1=收集复现；S2=定位 + 分级 + 决定动作；S3=修复；S4=回归；S5=记录与收尾。主干正确，不展开。
- 其余 skill 不构成任务级主干。

## 逐步结论

| skill | 步骤 | 结论 | 展开/重排 | 理由 |
|---|---|---|---|---|
| framework-maintain | S1–S5 | 适用 | 重排 | 每步是七步中的一段，合起来才是完整流程。 |
| dsh-doc | S3 | 不确定 | 不展开 | S3 含"看板停滞标记"（改 dsh-plugin），描述覆盖"debug a DSH plugin"；但整步还含 CLI、规则、恢复包，dsh-doc 不覆盖整步。若该子项需要 DSH 插件 API/配置/UI 事实，再在 S3 下拆子步骤并只写 `from: dsh-doc`。 |
| methodology-audit | — | 不适用 | — | 本卡是修复执行，不是方法论审计；规则设计是否送审是范围决策，不是步骤归属。 |
| diagnose-windows-sandbox-acl / office 系列 | — | 不适用 | — | 描述边界与本卡内容不重合。 |

## 整合结果

- 做了什么：保持五步主干，`from` 全为 `framework-maintain`，没有展开、没有改编号。
- 涉及已完成的步骤：无（新卡）。
- 用户审核：确认（2026-12-12，已在会话中批准第一层+第二层、接受 CLI 写卡、每步写）。

## 任务所有者的裁定

1. dsh-doc：不拆子步骤；实现看板停滞标记时若需要 DSH 插件 API/配置/UI 事实，再按需加载 dsh-doc，不改变 S3 的 `from`。
2. methodology-audit：不送审；规则改动由全量测试与盲判兜底。
3. 里程碑卡：当前无 ★ 里程碑卡，`parent` 留空；S5 的"里程碑卡登记"以本卡执行史与 `docs/design/design-v3.md` 记录代替。
4. S2 补"决定动作"收据：D1 + 执行史"决定动作"一行。
