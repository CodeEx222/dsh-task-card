# 盲判报告

| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §12、§4.7 第 4 条 | |
| 02-missing-next | PASS | task-format §3.2（next 必填）、§3.5 第 1 条 | |
| 03-decision-both-live | PASS | task-format §3.2、§3.7 第 6 条（decision 恰有 1 条未 skip 分支） | |
| 04-decision-both-skip | PASS | task-format §3.2、§3.7 第 6 条（decision 恰有 1 条未 skip 分支） | |
| 05-skip-no-next | PASS | task-format §3.2（skip/waive 必须写 next）、§3.5 第 3 条 | |
| 06-loop-nonlast-no-next | PASS | task-format §3.2（仅循环体末节点可省 next） | |
| 07-current-end-unfinished | PASS | task-format §3.1、§12（`current: end` ⇒ 全部勾选） | |
| 08-legacy-missing-title | PASS | task-format §2（必填键）、§10、§12 | |
| 09-id-dir-mismatch | PASS | task-format §1 规则 1、§12 | |
| 10-pin-too-short | PASS | task-format §3.8（钉版 12–64 位；低于 12 位一律拒收） | |
| 11-blocked-complete | PASS | task-format §3.4、§3.5 第 4 条（block → 路径停） | |
| 12-receipt-non-current | PASS | delegation §4 细则（回执只对当前步骤生效，返回 ok:false） | |
| 13-template-branch-a | PASS | task-format §3.7（未选分支打 skip、current=entry、覆盖检查）、§3.5 第 3 条 | |
| 14-eval-no-record | PASS | task-format §4.7 第 4 条；变更记录 v4.3 补定（--strict 不把步骤归属核对升级为失败） | |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第 1、4 条 | |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第 2、4 条（指纹不一致只告警） | |
| 17-eval-off-roster | PASS | task-format §4.7 第 3、4 条（from 合法域，只告警） | |
| 18-preflight-no-record | PASS | task-format §4.7 第 3 条（落盘前须有结果段合法的「skill 评估」行） | |
| 19-preflight-ok | PASS | task-format §4.7 第 3 条 | |
| 20-preflight-no-from | PASS | task-format §3.2、§4.7 第 3 条（新卡每个节点都要写 from） | |
| 21-position-step-before-current | PASS | dependency §3.2「新增步骤的位置」、§5 第 6 条；gate-rules §4（路线可达只告警） | |
| 22-evidence-without-flow-yaml | PASS | task-format §12「阶段证据」、§6；gate-rules §2b（阶段证据不以 flow.yaml 为前提） | |
| 23-context-recovery-summary | PASS | recovery §1（二级必读区）、§1.1 第 5 条、§1.2 | |
| 24-context-legacy-no-steps | PASS | recovery §1.2；task-format §4.7 第 4 条（无步骤块旧卡不做归属核对） | |
| 25-context-skeleton-instance | PASS | recovery §1.2；task-format §3.2（from 与来源工作流） | |
| 26-eval-short-fingerprint | PASS | task-format §4.7 第 2、4 条（完整 12 位才算一致） | |
| 27-eval-synonym-action | PASS | task-format §4.7 第 1、4 条（动作段须恰好是 `skill 评估`） | |
| 28-preflight-checked-step-from-changed | PASS | task-format §4.7 第 3 条；dependency §3.4（已勾步骤不改 from） | |
| 29-preflight-skip-by-user-then-step-added | PASS | task-format §4.7 第 3 条；recovery §1.2（「跳过（用户决定）」后加步骤仍须评估） | |
| 30-preflight-rework-not-last-checked-step | PASS | task-format §4.7 第 3 条；dependency §3.4 第 1 种情况（反勾并加子步骤） | |
| 31-preflight-skipped-step-between-checked-steps | PASS | task-format §4.7 第 3 条；dependency §3.2、§3.4（标了跳过的阶段步骤不改变原有顺序） | |
| 32-evidence-label-in-note | PASS | gate-rules §2b 第 6、7 条（命令+exit 算证据；括号说明里的「文件：」不算声称产物） | |
| 33-evidence-product-missing | PASS | task-format §12「阶段证据」；gate-rules §2b（行首「产物：」按产物核对，不存在默认 WARN、--strict FAIL） | |

## 汇总

- PASS 33 / FAIL 0 / UNDECIDED 0
- 结论：这批实际行为满足包内契约，最严重的一处：无。33 个用例的判定全部可由包内规则推导：结构校验的「只告警」项（无 `skill 评估` 记录、步骤指纹不一致、`from` 不在评估清单、路线不可达、阶段证据默认 WARN）都表现为「判定：通过 + 对应告警」，且 `--strict` 只把阶段证据升级为失败（14 号与 22、33 号对比一致）；落盘前校验（18–20、28–31 号）该拦的拦、该放的放，且「提示」「告警」不影响判定；恢复摘要（23–25 号）在「skill 未安装」「骨架实例化来源」「无步骤块旧卡」三种分支上的提示互不串用。22 号涉及 `flow.yaml` 的前提，按包内这一版 §12「阶段证据」不以卡旁有无 `flow.yaml` 为前提判定，与 §6 的写入时机口径无冲突。同一条规则在不同用例中的表现彼此一致，未发现需要指出的不一致。
