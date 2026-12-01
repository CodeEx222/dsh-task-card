# 盲判报告（第一轮）

> 判卷人：独立 agent `blind-judge`（没见过代码、测试与实现对话，只拿到盲判包）。
> 盲判包：`task-card-blind-uPs7I9`（23 个用例：原 13 个 + 步骤归属评估 10 个）；判卷依据只带 `task-format.md`、`dependency.md`、`recovery.md`。
> 时间：2026-11-25 00:52。下面是判卷人的原文，未作改动。

## 判卷人原文

| 用例 | 判定 | 契约依据 | 问题描述 |
|------|------|----------|----------|
| 01-valid-linear | PASS | task-format §12「结构校验（任意时刻）」；§3.2 节点键表 `next` 行 | |
| 02-missing-next | PASS | task-format §3.2 `next` 行（缺 `next` 一律报错，不得静默当作 end）；§12「缺 next」 | |
| 03-decision-both-live | PASS | task-format §12「decision 恰有 1 条未 skip 分支」；§3.7 决策表条「每个 decision 恰有 1 个未 skip 的分支」 | |
| 04-decision-both-skip | PASS | task-format §12「decision 恰有 1 条未 skip 分支」；§3.7 决策表条 | |
| 05-skip-no-next | PASS | task-format §3.2 `next` 行（skip/waive 节点透明穿过，必须写明 `next`）；§3.5 第 3 条 | |
| 06-loop-nonlast-no-next | PASS | task-format §3.2 `next` 行（仅循环体末节点可省）；§12「缺 next」 | |
| 07-current-end-unfinished | PASS | task-format §3.1 `current` 行（非终态卡 `current: end` 要求所有未 skip/waive 节点已勾）；§12「`current: end` ⇒ 全部勾选」 | |
| 08-legacy-missing-title | PASS | task-format §2 键表 `title` 必填；§12「front-matter 必填键」；§10 第 1 条（旧卡只放宽 steps/A*/type 三项） | |
| 09-id-dir-mismatch | PASS | task-format §1 规则第 1 条（id = 目录名，三者一致）；§12「id=目录名」 | |
| 10-pin-too-short | PASS | task-format §3.8「比较规则」（钉版 12–64 位十六进制，低于 12 位一律拒收；skillHash 定义在 skill 文件集上） | |
| 11-blocked-complete | PASS | task-format §3.5 第 4 条（`block` → 该路径停） | |
| 12-receipt-non-current | UNDECIDED | task-format §9（记账映射与对账 R1–R4 指向 delegation.md，该文件未带入本包） | 期望：契约明文规定回执 `step` 必须等于 `current` 才能记账。实际：`applyReceipt(step=S2, current=S1)` 被拒绝。但 task-format §9 把「记账映射与对账 R1–R4」整体指向 `delegation.md`（唯一真源），本包未包含该文件；包内找不到「回执只能对当前步骤生效」的明文（§3.4/§3.5 只描述从当前步出发的转移，未明文禁止对非当前步记账）。观察到的拒绝与 §3.5 转移模型不矛盾，但无法据本包契约判定其是否必需。 |
| 13-template-branch-a | PASS | task-format §3.7「字段变换」「输出规范化」「覆盖检查」；§12 decision 规则（顶层键序 source/entry/current、节点键字母序、`from` 补工作流名、未选分支打 skip、`<条件A>` 加引号、推进路径跳过 S4、end 时非 skip 节点全勾） | |
| 14-eval-no-record | PASS | task-format §4.7 第 4 条（没有评估记录的存量卡只告警，不拦截）；§12「步骤归属」行（只告警，未规定 --strict 升级） | |
| 15-eval-confirmed-clean | PASS | task-format §4.7 第 4 条（合法评估行、指纹一致、from 在清单内 → 无告警） | |
| 16-eval-tampered-add-step | PASS | task-format §4.7 第 4 条（指纹不一致只告警）；dependency.md §5 第 7 条（check 的指纹核对告警） | |
| 17-eval-off-roster | PASS | task-format §4.7 第 3 条（`from` 须为 task/清单内 skill/工作流名）、第 4 条（落盘后只告警） | |
| 18-preflight-no-record | PASS | task-format §4.7 第 3 条（落盘前校验：有合法 `skill 评估` 行）；§12「步骤归属」行（落盘前任一不过不落盘） | |
| 19-preflight-ok | PASS | task-format §4.7 第 3 条四件事（合法行、指纹一致、from 在合法域、新卡每节点有 from） | |
| 20-preflight-no-from | PASS | task-format §4.7 第 3 条（新卡每个节点都写了 `from`）；§3.2 `from` 行 | |
| 21-position-step-before-current | PASS | dependency.md §3.2「新增步骤的位置」、§5 第 6 条（check 的"路线可达"告警，点名 S5） | |
| 22-evidence-without-flow-yaml | PASS | task-format §12「阶段证据」行（勾选的 from 非 task 步骤须有可核对证据；默认 WARN，`--strict` FAIL；不以 flow.yaml 为前提）；§4.1 阶段证据行格式 | |
| 23-context-recovery-summary | FAIL | recovery.md §1 二级「焦点任务卡必读区」；§1.1 第 5 条「机械入口输出恢复包（卡必读区 + docs 清单 + 头部摘要）…结果等价」；文首预算行 | 期望：恢复包含 front-matter + 目标与验收 + 已验证事实 + 关键决策近 3–5 条 + 下一步 + Resume 指针 + docs 清单。实际：`context` 输出只有 标题/状态/目标/当前步骤/下一步/Resume/必读文档/预读统计，缺「已验证事实」「关键决策」两节（卡上分别有 `2026-11-25 盲判夹具`、`D1 盲判夹具决策`），与手工执行不等价，收尾五问第 4 问无法从摘要作答。§1.2 要求的三行（S2 按 dev-feature 规范、四处 skill 目录找不到的提示、此卡未做 skill 评估）均已具备且措辞正确。用例说明的期望只覆盖 §1.2，窄于契约原文。 |

### 汇总

- PASS 21 / FAIL 1 / UNDECIDED 1
- 结论：结构校验（01–09）、推进（02/05/11）、钉版（10）、实例化（13）、落盘后只告警与 `--strict` 边界（14–17、21、22）、落盘前校验（18–20）均与契约一致；14/18、15/19 两对在「落盘后只告警 / 落盘前不过不落盘」上表现一致。唯一不符合的是 **23 号**：恢复摘要缺「已验证事实」「关键决策」，违反 recovery.md §1 二级必读区与 §1.1 第 5 条"结果等价"。12 号因 `delegation.md` 未带入本包无法判定（拒绝行为本身与 task-format 不矛盾）。
- 说明：01–13 号 `observed.txt` 未记录告警列表（README 注明 14 号起才列），因此 01 号（无评估记录）本应有一条 §4.7 第 4 条告警，本次无法核对；其「判定：通过」本身符合契约。

## 任务所有者的核对（2026-11-25 00:54）

- **12 号 UNDECIDED，成立**。两处原因：盲判包没带 `delegation.md`（出包不全）；更实质的是，契约 §9 与 `delegation.md` 里确实没有"回执只对当前步骤生效"的明文，而实现和测试从第一版起就拒收非当前步骤的回执——规则文档漏写了一条既有行为。处置：`delegation.md` §4 细则补一条；盲判包补带该文件，重新出包请判卷人重判。
- **23 号 FAIL，成立**。`buildContext` 只输出目标第一段、当前步骤、下一步、Resume、必读文档与预读摘要，没有验收清单、已验证事实、关键决策；`recovery.md` §1.1 第 5 条却写它与手工执行"结果等价"。这是早于本卡的既有缺陷。处置：按维护流程"回归失败 → 停止并报告用户"，处理方式（在本卡修还是另开卡）待用户定。
- 判卷人最后那条说明也成立：01–13 号没列告警列表，所以 01 号应出现的那条"没有评估记录"告警无从核对；下一版出包时一并补上。
