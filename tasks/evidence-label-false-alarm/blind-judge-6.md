# 盲判报告
| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §3.2、§4.7 第 4 条、§12 | |
| 02-missing-next | PASS | task-format §3.2（缺 `next` 一律报错，不得静默当作 end）、§3.5 第 3 条；gate-rules §4 | |
| 03-decision-both-live | PASS | task-format §3.7、§12（decision 恰有 1 条未 skip 分支） | |
| 04-decision-both-skip | PASS | task-format §3.7、§12（decision 恰有 1 条未 skip 分支） | |
| 05-skip-no-next | PASS | task-format §3.2（skip/waive 节点透明穿过，必须写明 `next`）、§3.5 第 3 条 | |
| 06-loop-nonlast-no-next | PASS | task-format §3.2（仅循环体末节点可省 `next`） | |
| 07-current-end-unfinished | PASS | task-format §3.1、§12 | 主判定正确（拒绝，点名 S1）。附一处观察：`current: end` 时没有另出「路线可达」告警，而 02 号在 `current` 指向节点、前面有未勾步骤时出了。gate-rules §4 把「当前步骤」当终点，没写 `current=end` 时查不查，契约没有说清；同一问题已由失败信号覆盖，不影响判定。 |
| 08-legacy-missing-title | PASS | task-format §2 键表（`title` 必填）、§10 第 1 条、§4.7 第 4 条 | |
| 09-id-dir-mismatch | PASS | task-format §1 规则 1（id = 目录名） | |
| 10-pin-too-short | PASS | task-format §3.8 比较规则（低于 12 位一律拒收）；gate-rules §0 第 2 条（fail-closed） | |
| 11-blocked-complete | PASS | task-format §3.5 第 4 条（block → 该路径停）、§3.4 | |
| 12-receipt-non-current | PASS | delegation §4 细则（回执只对当前步骤生效，返回 `ok:false`、不抛错） | |
| 13-template-branch-a | PASS | task-format §3.7（实例化、输出规范化、覆盖检查）、§3.5 第 1 条 | 两点说明，均不影响判定。① 包内没有记录「实例化」这一步本身的判定，也没有对应的 skill 目录，所以哈希钉版校验（task-format §3.7 第 1 步、§3.8）在本用例里没有被观察到。② 骨架文件里 `<条件A>` 等尖括号内容并没有像用例描述所说的那样替换成真实值；它们不是 `{{name}}` 参数占位符，实例化本来就不替换。实例输出已逐项核对：顶层键序 `source, entry, current`、节点内键字母序、`from` 补为工作流名、未选分支目标 S4 打 `skip: D1`、checkbox 文案原样复制；推进路径 S1→S2→S3→S5→end，到 `end` 时未完成的只剩标了跳过的 S4。 |
| 14-eval-no-record | PASS | task-format §4.7 第 4 条、变更记录 v4.3（`check --strict` 不把步骤归属核对升级为失败） | |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第 1、2、4 条 | |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第 2、4 条 | |
| 17-eval-off-roster | PASS | task-format §4.7 第 4 条；gate-rules §4（`from` 的合法范围） | |
| 18-preflight-no-record | PASS | task-format §4.7 第 3 条；gate-rules §1 第 9 项、§5 第 4 项 | |
| 19-preflight-ok | PASS | task-format §4.7 第 3 条 | 结论表把 S2 记为「展开」，但步骤清单里没有带 `skill:` 前缀的子步骤；按 task-format §4.7 第 4 条，缺收据的提醒只看前缀，所以「提示」「告警」两节为空是对的。 |
| 20-preflight-no-from | PASS | task-format §4.7 第 3 条（新卡每个节点都写了 `from`） | |
| 21-position-step-before-current | PASS | dependency §3.2 位置规则、§3.4 机械核对、§5 第 6 条；gate-rules §4 | |
| 22-evidence-without-flow-yaml | PASS | task-format §12（阶段证据：默认 WARN，`--strict` FAIL，不以 `flow.yaml` 为前提）；gate-rules §2b 第 3 条 | |
| 23-context-recovery-summary | PASS | recovery §1 二级、§1.1 第 5 条、§1.2 | |
| 24-context-legacy-no-steps | PASS | recovery §1.2；task-format §4.7 第 4 条 | |
| 25-context-skeleton-instance | PASS | recovery §1.2；task-format §3.2 | 提醒句标注的出处「契约 §3.2」不准：这句的出处是 recovery §1.2，§3.2 是 `from` 的定义。只是引用标注，不影响判定。 |
| 26-eval-short-fingerprint | PASS | task-format §4.7 第 2、4 条（截短的不算一致） | 告警文案与 16 号一字不差（「步骤在评估之后被改过」），而本例的步骤并没有改，只是记录里的指纹被截短。task-format §4.7 第 2 条只要求「不算一致」并告警，没有要求区分文案，所以不影响判定；但看告警的人分不出这两种情况。 |
| 27-eval-synonym-action | PASS | task-format §4.7 第 1、4 条 | |
| 28-preflight-checked-step-from-changed | PASS | task-format §4.7 第 3 条；dependency §3.4（已完成的步骤不改 `from`） | |
| 29-preflight-skip-by-user-then-step-added | PASS | task-format §4.7 第 3 条；recovery §1.2（「跳过（用户决定）」之后加步骤照常评估） | |
| 30-preflight-rework-not-last-checked-step | PASS | dependency §3.4 第一种情况与机械核对；task-format §4.7 第 3 条 | 草稿的 `current` 回到 S1，没有按 dependency §3.2 动作 3、§3.4 下钻到第一个子步骤 S1.1。这一项属于检查点门禁（gate-rules §2 第 5 项），不在落盘前校验的清单（task-format §4.7 第 3 条）里，所以不影响本用例判定。 |
| 31-preflight-skipped-step-between-checked-steps | PASS | dependency §3.2、§3.4 机械核对；task-format §4.7 第 3 条 | |
| 32-evidence-label-in-note | PASS | gate-rules §2b 第 1、3、7 条 | |
| 33-evidence-product-missing | PASS | gate-rules §2b 第 3、6、7 条 | |

## 汇总
- PASS 33 / FAIL 0 / UNDECIDED 0
- 结论：这批实际行为满足契约，没有最严重的一处。逐项对照的结果是：契约要求必须报错的用例（02–07、09、12，以及 22、33 号的 `--strict`）都看到了「判定：拒绝」；契约要求拦住的落盘前校验（18、20、28、29）都拒绝了，要求放行的（19、30、31）都通过了；写成「只告警」的规则（01、14、16、17、21、26、27，以及 22、33 号的默认模式）都表现为「判定：通过」加一条说明问题的告警。没有发现该有而缺失的告警，也没有冒出不该有的告警。
- 同一现象在不同用例里的一致性（四处都一致）：
  - 没有「skill 评估」记录的卡：结构检查只告警，默认与 `--strict` 相同（14）；落盘前校验拒绝（18）；动作段写成「步骤归属评估」的行按「没有记录」处理，没有误报「评估未完成」（27）。有步骤块的卡都带这条告警，没有步骤块的旧格式卡不带（08）。
  - 阶段证据：没有证据（22）与行首声称的产物不存在（33）都是默认告警、`--strict` 失败；括号说明里的「文件：」不被当成产物路径（32）。32 与 33 互为对照，符合 gate-rules §2b 第 7 条，也符合它 2026-12-01 那条修订的意图。
  - 步骤指纹：评估之后加了步骤（16）与记录里的指纹被截短（26）都只告警、不失败。
  - 恢复摘要：当前步骤的 `from` 是项目里找不到的 skill 时给「找不到」提示（23）；是本卡来源里的工作流名时不给（25）；没有步骤块的旧格式卡不出「此卡未做 skill 评估」这一行（24）。
- 判卷局限（不是不符，但说明哪些地方只看到了「没报问题」）：
  - 步骤指纹是否真的与步骤清单一致，包内没有可以独立重算的依据。15、17、19–21、25、30、31 号只能确认工具没有报不一致。
  - 13 号没有观察到实例化本身的判定，哈希钉版校验在这个用例里没有覆盖；钉版相关只有 10 号的两种拒绝（过短、目录不存在）。
  - `--strict` 只在 14、22、32、33 号上跑过。
