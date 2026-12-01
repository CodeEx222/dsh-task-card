# 盲判报告（第七轮）

> 包：`task-card-blind-15jczf`，31 个用例（S6.2 第二轮修复之后重新生成）。
> 判卷人：独立 agent `blind-judge-4`（`blind-judge-3` 启动即失败、无消息，这是重派的那位）。它只读盲判包，没见过代码、测试与实现对话。

## 汇总（判卷人原文）

- **PASS 31 / FAIL 0 / UNDECIDED 0**
- 结论：这批实际行为满足契约。未发现应拦未拦、应通过未通过、该告警未告警或额外告警的情况；同一现象在不同用例中的表现一致（无评估记录只告警、`current` 之前有未走步骤只告警、阶段证据默认告警而 `--strict` 失败、指纹不完整按"被改过"告警、非当前步骤回执以 `ok:false` 拒收、骨架来源的工作流名不触发"找不到 skill"提示）。最严重的问题：无。

## 逐条判定（判卷人原文）

| 用例 | 判定 | 契约依据 |
|------|------|----------|
| 01-valid-linear | PASS | task-format §12、§4.7 第4条 |
| 02-missing-next | PASS | task-format §3.2、§3.5、§12 |
| 03-decision-both-live | PASS | task-format §3.7 覆盖检查、§12 |
| 04-decision-both-skip | PASS | task-format §3.7 覆盖检查、§12 |
| 05-skip-no-next | PASS | task-format §3.2、§3.5 |
| 06-loop-nonlast-no-next | PASS | task-format §3.2 |
| 07-current-end-unfinished | PASS | task-format §3.1、§12 |
| 08-legacy-missing-title | PASS | task-format §2 键表、§10.1 |
| 09-id-dir-mismatch | PASS | task-format §1 规则1 |
| 10-pin-too-short | PASS | task-format §3.8 |
| 11-blocked-complete | PASS | task-format §3.4、§3.5 第4条 |
| 12-receipt-non-current | PASS | delegation §4 |
| 13-template-branch-a | PASS | task-format §3.7、§3.5、§12 |
| 14-eval-no-record | PASS | task-format §4.7 第4条、变更记录（`--strict` 不升级） |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第4条 |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第2、4条 |
| 17-eval-off-roster | PASS | task-format §4.7 第4条 |
| 18-preflight-no-record | PASS | task-format §4.7 第3条 |
| 19-preflight-ok | PASS | task-format §4.7 第3条 |
| 20-preflight-no-from | PASS | task-format §4.7 第3条、§3.2 |
| 21-position-step-before-current | PASS | dependency §3.2、§5 第6条；task-format §12 |
| 22-evidence-without-flow-yaml | PASS | task-format §12 阶段证据（不以 `flow.yaml` 为前提） |
| 23-context-recovery-summary | PASS | recovery §1 二级、§1.1 第5条、§1.2 |
| 24-context-legacy-no-steps | PASS | recovery §1.2、task-format §4.7 第4条 |
| 25-context-skeleton-instance | PASS | recovery §1.2、task-format §3.2 |
| 26-eval-short-fingerprint | PASS | task-format §4.7 第2、4条 |
| 27-eval-synonym-action | PASS | task-format §4.7 第1、4条 |
| 28-preflight-checked-step-from-changed | PASS | task-format §4.7 第3条、dependency §3.4 |
| 29-preflight-skip-by-user-then-step-added | PASS | task-format §4.7 第3条、recovery §1.2 |
| 30-preflight-rework-not-last-checked-step | PASS | task-format §4.7 第3条、dependency §3.4 |
| 31-preflight-skipped-step-between-checked-steps | PASS | task-format §4.7 第3条、dependency §3.2/§3.4 |

## 新增与改动用例的核对（任务所有者的独立抽查）

判卷人回执之外，任务所有者另用 `.scratch/blind-extract.mjs` 把 31 个用例的"期望"与"实际"并排提取、逐条读过，结论与判卷人一致；其中重点核对了这一轮新增和改动的 8 个：

| 用例 | 期望（摘要） | 实际 |
|---|---|---|
| 30（新增） | 返工非最后一个已勾步骤 → 通过 | 通过，三节皆空 |
| 31（新增） | 标了跳过的新阶段步骤放在已勾步骤之间 → 通过，两节皆空 | 通过，三节皆空 |
| 26 | 4 位指纹不算一致 → 通过 + 告警 | 通过，告警指出记录 a357、当前 a35737742e0c |
| 27 | 动作段不是「skill 评估」→ 按没做过评估提醒，不出现"评估未完成" | 通过，只有"只提醒、不拦"一条 |
| 28 | 改已勾步骤的 from → 不通过 | 拒绝，给出原值和新值 |
| 29 | 跳过（用户决定）的卡加步骤 → 不通过 | 拒绝，提示先评估并留新的评估行 |
| 23–25 | 恢复摘要：必读区齐全、行数统计与实际一致、骨架实例化不误报 | 行数 36/33/34 与正文逐行对得上；25 号有"读卡内实例"，没有"找不到"和"执行时加载" |

## 这一轮的实际收获

- **P1 修对了**：三份恢复摘要的行数统计现在与实际一致（上一轮判卷人发现三份都写 27 行，实际不同）。
- **P3 修对了**：告警文案从"旧卡只提醒"改成"只提醒、不拦"。
- **P2 生效**：落盘前校验的用例现在带「提示」「告警」两节，30、31 号"两节皆空"可以直接看到。
- **30、31 号**是第二轮修复（D35）的回归用例：返工和跳过阶段步骤不再被误拦，把"修好了"变成可复核的证据。

## 过程记录

- `blind-judge-3` 第一次派发后启动即失败、没有留下消息。
- 重派 `blind-judge-4` 后它跑了约 30 分钟才返回，期间任务所有者按降级预案先做了自查（见上一版报告），判卷结果回来后与自查一致。
- 第六轮（29 个用例）也是独立判卷（`blind-judge-2`），PASS 29 / FAIL 0。
