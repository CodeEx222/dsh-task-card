# 盲判报告（blind-judge-5）

> 回执原文：`blind-judge-5`（2026-11-25 18:29 派发，判卷包 task-card-blind-7L0DaG），任务所有者原样存盘，未改动。

| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §12（结构校验子集）、§3.2；评估缺失按 §4.7 第4条只告警 | |
| 02-missing-next | PASS | task-format §3.2（普通步缺 `next` 报错，不得静默当作 end）、§3.5；结构检查报出缺 next，推进也拒绝 | |
| 03-decision-both-live | PASS | task-format §3.2 / §12（decision 恰有 1 条未 skip 分支）；2 条可走 → 拒绝 | |
| 04-decision-both-skip | PASS | task-format §3.2 / §12；0 条可走分支 → 拒绝 | |
| 05-skip-no-next | PASS | task-format §3.2（skip/waive 节点必须写 `next`）；结构检查报缺 next，推进到 S2 时拒绝 | |
| 06-loop-nonlast-no-next | PASS | task-format §3.2（只有循环体末节点可省 `next`）；非末尾 S2 缺 next → 拒绝 | |
| 07-current-end-unfinished | PASS | task-format §3.1 / §3.7（非终态卡 `current: end` 要求未 skip/waive 节点全勾）；拒绝并点名 S1 | |
| 08-legacy-missing-title | PASS | task-format §2（`title` 必填）、§10（旧卡只放宽步骤/验收结构，不放过必填键）；报 missing key | |
| 09-id-dir-mismatch | PASS | task-format §1 规则1（id = 目录名 = front-matter id）；报错点名两者 | |
| 10-pin-too-short | PASS | task-format §3.8（钉版须 12–64 位十六进制，低于 12 位拒收）；2 位哈希与不存在目录均拒绝 | |
| 11-blocked-complete | PASS | task-format §3.5 第4条（`block` → 路径停）、§3.4（blocked 状态）；完成被拒 | |
| 12-receipt-non-current | PASS | delegation §4（回执只对当前步骤生效，返回 `ok:false` 不抛错）；非当前步 S2 被拒 | |
| 13-template-branch-a | PASS | task-format §3.7（纯函数实例化/覆盖检查）、§3.9（骨架格式）；结构检查通过，推进 S1→S2→S3→S5→end | |
| 14-eval-no-record | PASS | task-format §4.7 第4条（无评估记录只告警不失败）；默认与 --strict 均通过且给一条告警 | |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第1/2/4条（合法评估行、指纹一致、`from` 在清单内）；无相关告警 | |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第2/4条（记录后改步骤 → 指纹不一致，只告警）；点名旧/新指纹 | |
| 17-eval-off-roster | PASS | task-format §4.7 第4条（`from` 限 task、清单内 skill 名或本卡来源工作流）；告警点名 S3 | |
| 18-preflight-no-record | PASS | task-format §4.7 第3条（无合法「skill 评估」行不得落盘）；拒绝 | |
| 19-preflight-ok | PASS | task-format §4.7 第3条（评估行、指纹、`from`、新卡 from 齐全）；通过且提示/告警为空 | |
| 20-preflight-no-from | PASS | task-format §4.7 第3条（新卡每个节点都要写 `from`）；拒绝并点名 S2 | |
| 21-position-step-before-current | PASS | dependency §3.2「新增步骤的位置」、§5 第6条；task-format §12 路线可达只告警；告警点名 S5 | |
| 22-evidence-without-flow-yaml | PASS | task-format §12「阶段证据」（默认 WARN、--strict FAIL），v4.3 起不以 flow.yaml 为前提；表现一致 | |
| 23-context-recovery-summary | PASS | recovery §1（二级必读区）、§1.1 第5条（恢复包）、§1.2（当前步骤来源、未评估提示、找不到 skill 提示）；均带齐 | |
| 24-context-legacy-no-steps | PASS | recovery §1.2 + task-format §4.7 第4条（无步骤块的旧卡不做评估核对、不问）；摘要无未评估行，当前步骤说明无步骤块 | |
| 25-context-skeleton-instance | PASS | recovery §1.2（`from` 为本卡来源工作流名时不算 skill）、task-format §3.2；有“读卡内实例”提示，无“找不到/执行时加载”句 | |
| 26-eval-short-fingerprint | PASS | task-format §4.7 第2条（指纹须完整 12 位，截短不算一致）、第4条；不失败并告警 | |
| 27-eval-synonym-action | PASS | task-format §4.7 第1条（动作段须恰好「skill 评估」，否则不算记录）；按“没做过评估”只告警，无“评估未完成” | |
| 28-preflight-checked-step-from-changed | PASS | task-format §4.7 第3条（--base：已勾步骤 `from` 不变）、dependency §3.4；拒绝并点名 S1 | |
| 29-preflight-skip-by-user-then-step-added | PASS | task-format §4.7 第3条（最新为“跳过（用户决定）”时加/改步骤须重评）、recovery §1.2；拒绝并提示先评估 | |
| 30-preflight-rework-not-last-checked-step | PASS | dependency §3.4（反勾返工 + 加子步骤）、task-format §4.7 第3条（新节点不参与原有步骤先后判断）；通过且提示/告警为空 | |
| 31-preflight-skipped-step-between-checked-steps | PASS | dependency §3.2（当前步骤之前只放标跳过的阶段步骤）、§3.4；task-format §4.7 第3条；通过且提示/告警为空 | |

## 汇总
- PASS 31 / FAIL 0 / UNDECIDED 0
- 结论：这批实际行为满足契约；未发现最严重的不符项（0 FAIL、0 UNDECIDED）。所有“只告警”规则均表现为“判定：通过 + 对应告警”，必须拦截的用例均返回拒绝，恢复摘要与实例化输出也与 recovery.md、task-format §3.7 的要求一致；仅有两处措辞层面（非契约问题）值得留意：26 号把“指纹截短”的告警表述成“步骤在评估之后被改过”（实际未变），24 号对无步骤块的卡用“或没写 current”兜底，均不影响判定与告警的存在性。
