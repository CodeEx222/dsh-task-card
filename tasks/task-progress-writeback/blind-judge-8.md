# 盲判报告（v4.5 写卡规则，34–39 号新增）

- 日期：2026-12-12
- 判卷人：独立子代理（未参与实现，只读盲判包）
- 盲判包：`%TEMP%/task-card-blind-K8pA4A`（构建命令 `node tests/blind/build.mjs`）
- 用例：39 个（1–33 既有规则，34–39 为本次 v4.5 新增）
- 汇总：**PASS 39 / FAIL 0 / UNDECIDED 0**

## 判定表

| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §12；§4.7 第4条 | 结构检查通过；no-eval 告警属于只告警项 |
| 02-missing-next | PASS | task-format §3.2、§3.5 第1条；§12 | check 报缺 `next`；advance 拒绝完成 S2，没有静默当作 end |
| 03-decision-both-live | PASS | task-format §3.7 第6步；§12 | 报“got 2”，拒绝正确 |
| 04-decision-both-skip | PASS | task-format §3.7 第6步；§12 | 报“got 0”，拒绝正确 |
| 05-skip-no-next | PASS | task-format §3.2、§3.5 第3条 | check 报缺 `next`；advance 拒绝，“skip 节点必须写明去向”成立 |
| 06-loop-nonlast-no-next | PASS | task-format §3.2 | 非末尾循环体缺 `next` 被拒；末节点省略未误报 |
| 07-current-end-unfinished | PASS | task-format §3.1、§12 | 报“current=end but steps unfinished: S1” |
| 08-legacy-missing-title | PASS | task-format §2、§10 | `legacy: true` 仍报 `missing key: title` |
| 09-id-dir-mismatch | PASS | task-format §1 规则1、§12 | 报 id 与目录名不一致 |
| 10-pin-too-short | PASS | task-format §3.8 | 2 位钉版被拒 |
| 11-blocked-complete | PASS | task-format §3.4、§3.5 第4条 | 完成带 `block` 的步骤被拒 |
| 12-receipt-non-current | PASS | delegation.md §4 | 回执非 current 返回 `ok:false`，不抛错 |
| 13-template-branch-a | PASS | task-format §3.7、§3.9、§3.2；§12 | 实例化结构通过；推进路径正确；S4 按 D1 skip |
| 14-eval-no-record | PASS | task-format §4.7 第4条；§12 | 默认与 `--strict` 均通过，只有一条提醒 |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第4条 | 记录、指纹、`from` 合法 |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第2、4条 | 指纹不一致只告警 |
| 17-eval-off-roster | PASS | task-format §4.7 第4条 | `from` 不在清单，告警准确 |
| 18-preflight-no-record | PASS | task-format §4.7 第3条 | preflight 拒绝并给出原因 |
| 19-preflight-ok | PASS | task-format §4.7 第3条 | 记录、指纹、`from` 合法，preflight 通过 |
| 20-preflight-no-from | PASS | task-format §4.7 第3条 | 节点缺 `from` 被拒 |
| 21-position-step-before-current | PASS | dependency.md §3.2、§5 第6条；gate-rules §4 | 只出路线告警、不失败（文案“路线不经过它们”易误解，见附注 3） |
| 22-evidence-without-flow-yaml | PASS | task-format §12；gate-rules §2b | 默认 WARN、`--strict` FAIL，不以 `flow.yaml` 为前提 |
| 23-context-recovery-summary | PASS | recovery.md §1、§1.1 第5条、§1.2 | 摘要齐全；两行提示正确 |
| 24-context-legacy-no-steps | PASS | recovery.md §1.2；task-format §4.7 第4条 | 无步骤块时不带“未做 skill 评估”行 |
| 25-context-skeleton-instance | PASS | recovery.md §1.2；task-format §3.2、§3.7 | 写明按 flow-x、来自骨架实例化，不提示“找不到 skill” |
| 26-eval-short-fingerprint | PASS | task-format §4.7 第2、4条 | 4 位指纹按不一致告警 |
| 27-eval-synonym-action | PASS | task-format §4.7 第1、4条 | “步骤归属评估”不算记录 |
| 28-preflight-checked-step-from-changed | PASS | task-format §4.7 第3条；dependency.md §3.4 | 已勾步骤改 `from` 被拒（base 指纹疑似复用，见附注 2） |
| 29-preflight-skip-by-user-then-step-added | PASS | task-format §4.7 第3条；recovery.md §1.2 | 跳过后的卡加步骤被拒，提示先评估 |
| 30-preflight-rework-not-last-checked-step | PASS | dependency.md §3.4；task-format §4.7 第3条 | 返工 S1 并加 S1.1，未误判原有步骤顺序（草稿 `current` 见附注 1） |
| 31-preflight-skipped-step-between-checked-steps | PASS | dependency.md §3.2、§3.4 | 跳过步骤夹在已勾步骤之间，提示、告警为空 |
| 32-evidence-label-in-note | PASS | gate-rules §2b 第6、7条 | 括号说明里的「文件：」不当产物 |
| 33-evidence-product-missing | PASS | gate-rules §2b 第1、3条；task-format §12 | 产物不存在：默认 WARN、`--strict` FAIL |
| 34-check-blocked-but-started | PASS | task-format §2.2 第4条；gate-rules §4 | 命中“status=blocked 但最后一条执行史是执行动作” |
| 35-check-half-written-step | PASS | task-format §3.5 第10条；gate-rules §4 | 命中“最后完成记录 S1 与 current S3 不一致（应为 S2）” |
| 36-context-blocked-resolved | PASS | recovery.md §0 第3条；task-format §2.2；dependency.md §4 | 状态行后输出「可解阻塞：依赖已全部完成（dep-a）」并提示先转 active |
| 37-step-done-writes-card | PASS | task-format §3.10、§4.4 | 接受；勾选、`current: S2`、执行史新增、`updated` 刷新 |
| 38-step-done-blocked-refused | PASS | task-format §2.2 第4条；§3.10 | 拒绝并说明先 `--status active`；卡未改写 |
| 39-step-done-needs-evidence | PASS | task-format §3.10；gate-rules §2b | 拒绝并说明 `from` 非 `task` 必须带证据；卡未改写 |

## 附注（不改变判定）

1. case 30 的草稿 `current: S1`，而 dependency.md §3.4 写“当前步骤移到它的第一个子步骤”（S1.1）；preflight 不校验 `current`，所以 PASS 不受影响。夹具措辞可再校。
2. case 28 的 base 评估指纹 `c502…` 与 30/31 的 4 步 base 相同，按 28 的 3 步结构疑似复用；该指纹不在 preflight 校验路径上。
3. case 21 的告警文案“路线不经过它们”容易误解（S5 实际在当前步之前的可达路线上）；属既有文案，本次未改。

## 结论

v4.5 的四项行为（开工门、每步记账告警、可解阻塞、step 写卡与证据门）都按契约表现；本批无 FAIL、无 UNDECIDED。附注三条是夹具/文案修正项，不阻塞关单。
