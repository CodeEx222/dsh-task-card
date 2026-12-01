---
id: step-skill-evaluation
title: "步骤归属靠自觉填、没人查、恢复时不读：改为开卡或改步骤前先评估、确认后落盘"
status: done
category: feature
parent:
blocked-by: []
spawns: []
tags: [framework, skill, contract]
docs: [docs/design/design-v3.md, packages/skill/skills/task-card/references/task-format.md]
priority: high
scale: L
created: 2026-11-24
updated: 2026-11-25
steps:
  entry: S1
  current: end
  S1: {from: framework-maintain, required: true, next: S2}
  S2: {from: framework-maintain, required: true, next: S3}
  S3: {from: framework-maintain, required: true, next: S3.1}
  S3.1: {from: task, next: S3.2}
  S3.2: {from: task, next: S3.3}
  S3.3: {from: task, next: S3.4}
  S3.4: {from: task, next: S3.5}
  S3.5: {from: task, next: S3.6}
  S3.6: {from: task, next: S3.7}
  S3.7: {from: task, next: S4}
  S4: {from: framework-maintain, required: true, next: S4.1}
  S4.1: {from: task, next: S4.2}
  S4.2: {from: framework-maintain, next: S4.3}
  S4.3: {from: framework-maintain, next: S4.4}
  S4.4: {from: methodology-audit, next: S4.4.1}
  S4.4.1: {from: methodology-audit, next: S4.4.2}
  S4.4.2: {from: methodology-audit, next: S4.4.3}
  S4.4.3: {from: methodology-audit, next: S4.4.4}
  S4.4.4: {from: methodology-audit, next: S4.4.5}
  S4.4.5: {from: methodology-audit, next: S4.4.6}
  S4.4.6: {from: methodology-audit, next: S4.4.7}
  S4.4.7: {from: methodology-audit, next: S4.4.8}
  S4.4.8: {from: methodology-audit, next: S4.5}
  S4.5: {from: task, next: S6}
  S6: {from: framework-maintain, required: true, next: S6.1}
  S6.1: {from: framework-maintain, next: S6.2}
  S6.2: {from: framework-maintain, next: S6.3}
  S6.3: {from: framework-maintain, next: S6.4}
  S6.4: {from: framework-maintain, next: S5}
  S5: {from: framework-maintain, required: true, next: S5.1}
  S5.1: {from: framework-maintain, next: S5.2}
  S5.2: {from: framework-maintain, next: end}
---

# 步骤归属靠自觉填、没人查、恢复时不读：改为开卡或改步骤前先评估、确认后落盘

## 目标与验收

一句话目标：把定稿 `docs/step-skill-evaluation-proposal.md` 落地——开卡或改步骤前逐个 skill 评估这一步归谁管、用户确认后才落盘、脚本事后核对——并用这张卡自己走一遍。

- [x] A1 复现证据齐全：最小输入、实际输出、期望输出（定稿 §2、§16，临时目录造卡实测）
- [x] A2 根因定位：规则契约、skill 文案、脚本实现、示例文档四层各有结论（定稿 §3、§12、§15）
- [x] A3 修复落地：定稿 §14 清单每一行都有对应改动；契约升版本并写变更记录
- [x] A4 脚本能验证的用例全过：定稿 §13 里能用命令验证的用例各有自动化测试
- [x] A5 存量零影响：新核对上线后，35 张存量卡与示例卡原有的 8 条告警一条不变、没有失败；没有评估记录的卡只多一条提醒；唯一新增告警的夹具是 `tests/entry-evidence.mjs` 那一处，断言已反转
- [x] A6 回归与盲判：四个测试脚本、哈希向量、盲判包（独立 agent 判卷）全过；已同步安装副本
- [x] A7 真实演练：按新流程开一张示例卡、改一次步骤、给本卡自己补评；评估表、确认、落盘记录齐全
- [x] A8 独立复审：没参与实现的会话按定稿逐条核对，问题清零或由用户裁决
- [x] A9 记录与收尾：执行史齐全；定稿并入 `docs/design/design-v3.md`（失败边界与验证方案）后删除；用户点头后关单

## 已验证事实

- 2026-11-25 开卡到 17:31 的执行史，以及更早的已验证事实（本卡只留最近 10 条），分几次原样移入同目录 `progress.md`，需要细节去那里读（契约 §4.6）。
- 2026-11-25 `AGENTS.md` 第 122 行的七步名已改成"收集与复现→定位层→分级→决定动作→修复→回归→记录与收尾"（D27；证据：编辑后宿主重新加载的 AGENTS.md 内容）。
- 2026-11-25 A7 示例卡按新流程起步（D24）：草稿在 `tasks/.drafts/flow-yaml-write-timing/task.md`（六步，`from` 全填 `framework-maintain`；`blocked-by: [step-skill-evaluation]`，因为两边要改同一批规则文档，等本卡关单再开工）。草稿结构核对通过（6 步，只带一条"没做过评估"的提醒），`drafts` 命令能列出它；评估已派给没参与出草稿的子代理 `skill-evaluator`（attempt 1），派发记录在同目录 `dispatch.md`（证据：12:09 `check` 与 `drafts` 的输出）。
- 2026-11-25 审计后新发现（补记为 N10）：`workflows/framework-maintain/templates/issue-card.md` 的五个步骤都写 `from: task`，可它们就是 framework-maintain 的阶段；照它开出来的问题卡，归属一开始就记错（证据：12:05 读该模板第 15–19 行）。
- 2026-11-25 S4.5 独立复审完成（`independent-review.md`，634 行，23 条问题）：核心机制按定稿做出、行为对得上（复审人亲手造卡实测）；但还不能算落地——定稿没并入 `docs/design/design-v3.md`，而契约和测试说明已经引用那个章节（I-01）；定稿 5 条规则没落进任何规则文档（I-02）。任务所有者亲手复核 10 条，全部成立（证据：12:2x `review-probe.mjs` 与 grep 的输出）。
- 2026-11-25 两份检查对照：复审 23 条里 7 条与审计重合（I-06=N6、I-08=W1 的一部分、I-10=N1、I-11=N2、I-12=W2、I-01=N3、I-16=N7），都是两边各自实测得到的；16 条是审计没看到的（I-02、I-03、I-04、I-05、I-07、I-09、I-13、I-14、I-15、I-17、I-18、I-19、I-20、I-21、I-22、I-23）；审计有 8 处是复审没列的（W3、W6、W1 的"没写 entry"、N4、N5、N8、N9、N10）。复审人自述一次越界：一条没限定路径的 grep 带出本卡目录里含"design-v3.md"的零散几行（证据：两份报告逐条对照；`independent-review.md` §0.1）。
- 2026-11-25 A7 示例卡落盘（`tasks/flow-yaml-write-timing/`，14 步，`check --strict` 通过，已登记总账、不抢焦点）：新流程第一次真实走完"出草稿 → 评估 → 用户确认 → 指纹 → 落盘前校验 → 开卡门禁 → 落盘 → 登记"。评估实际报出的东西：草稿六步每一步都只是 framework-maintain 的一截，判重排，以它的七个阶段为主干（6 步变 14 步）；"决定动作"阶段在草稿里没有内容，用户裁定补一步核对；`from` 一个没改。落盘后恢复包的「当前步骤」写明 S1.1 按 framework-maintain 规范。两处真实摩擦：取指纹没有命令，只能临时写脚本（审计 W3）；重排的收据（`实例化 framework-maintain@prose`）和"覆盖检查不适用"的标注落盘时漏了，规则在 `workflows.md` §3，`gate-rules.md` §1c 只给了指针，落盘后才补记（证据：12:34 落盘前校验与 12:35 `check`、`drafts`、全量 `check` 的输出；该卡执行史 12:36 的补记）。
- 2026-11-25 全量核对现在是 37 张卡：通过 34、失败 0、旧格式跳过 3；原有 8 条告警不变；"没做过评估"提醒仍是 32 条（新卡带着评估记录落盘，不计入）（证据：12:35 `.scratch/check-all.mjs` 输出）。
- 2026-11-25 **更正上一条已过时的说法**："`AGENTS.md` 里还是旧的七步名，没动"这条已经过时——12:07 已按用户决定（D27）改成"收集与复现→定位层→分级→决定动作→修复→回归→记录与收尾"，与 `framework-maintain` 正文一致。
- 2026-11-25 本卡已关单（给新会话）：S1–S6、A1–A9 全部完成，用户 17:43 点头；关单前的精简审查和 R1 瘦身都已完成（结论见 `trim-audit.md`）。定稿已并入设计文档第十三节。`ac16828` 之前的内容早已提交；精简审查、R1 与关单的改动随关单一起提交（本地，未推送）。待办卡片 `flow-yaml-write-timing` 已解阻塞，可以开工；R2（小任务轻量路径）用户没有表态（证据：本场 17:45 的 `check --strict`、`git status --short` 与用户 17:43 的答复）。
- 2026-11-25 R1（评估子代理瘦身）已实施并验证（D36、D37）：同一份材料，用旧模板的评估人读 3,767 行（规则 953、脚本 2,188），用新模板的读 208–209 行（第一、三、四轮），规则文档和脚本一行没读；六份结论（现有 `skill-eval.md`、旧模板组、新模板四轮）在"哪个 skill 适用、S6 判展开"上完全一致。**边界**：只在 DSH 一个宿主、这一张卡、加 5 步的范围上试过，每轮一个样本，读取量是评估人自报；开新卡没试。代价：评估人不再读规则全文，附带发现变少，其中"展开的粒度对不对"没有脚本查（证据：`trim-audit.md` 第七节；卡目录 `r1-request-*.md`、`r1-result-*.md`；`.scratch/run-tests-quiet.mjs` 9 个脚本全过；两处副本逐文件哈希不一致 0）。

## 关键决策

- 2026-11-24 | D1 分级 P1：它是漏报，且契约内部有两处对不上（`SKILL.md` 第 86 行与 `design-v3.md` 第 554 行；`gate-rules.md` §5 第 3 条现在就不成立）。不判 P0：卡上记的 `from` 是如实的，没有错勾，没有丢数据。
- 2026-11-24 | D2 修复方案按定稿落地，规则由用户逐项拍板。被否决的做法：只加一行提示（解决不了没人查）；整合时写 `flow.yaml`（撞"只读不写"和"一任务一个绑定"）；按任务类别设触发档位（成本数据不足，推迟到试点后）。
- 2026-11-24 | D3 步骤归属评估（手工按定稿走；定稿尚未实现，没有脚本核对，实现后在 S4.2 补评）：`framework-maintain` 适用，整张卡就是一次框架维护，主干按它的流程；`methodology-audit` 适用，回归之后展开成一步"审计实现结果"；`dsh-doc` 不适用（看板只改数据来源字段）；office 类与 diagnose 类不适用；`task-card` 自己不在清单内。`from` 照此写。
- 2026-11-24 | D4 一张卡，不拆：契约、脚本、文档必须按变更纪律对齐，拆开反而要跨卡对齐。步骤 18 个，超过 12 的提示线；实现中确实太大再按 `dependency.md` §3 派生。
- 2026-11-24 | D5 版本：契约 v4.2.1 升到 v4.3（新增记录与语义变更，存量卡零影响）；包版本号按规则应为 0.2.0，不在本卡改，留给下一张发布卡。
- 2026-11-25 | D6 示例卡既有的行内注记不清理：状态注记集中在两张骨架实例卡上，只改卡会让卡与实例化输出对不上；契约也写了旧卡注记不强制清理。被否决方案：连骨架和手工期望一起改（牵动一串字节一致断言），要不要做留待用户另定。
- 2026-11-25 | D7 校验输出里"没做过评估"的提醒保持现状，不加折叠开关：它是给"继续任务时先问一句"用的，存量卡补评后会自己消失；用户以"继续"默认同意。被否决方案：加开关折叠成一行汇总。
- 2026-11-25 | D8 修正验收 A5 的措辞：原文"告警仍是 8 条"把"证据开关零新增"和"旧卡提醒"混在一起，照字面无法如实勾选；按契约，没有评估记录的存量卡只提醒是有意为之。
- 2026-11-25 | D9 顺手修掉一致性测试里会空转的"硬不变量"断言：原断言数的是整份 SKILL.md 的编号加粗行、满 8 就过，和名字对不上，硬不变量被删也不报。改成只数「硬不变量」一节、编号恰好 1–10。属测试文案与测试力问题，按维护流程直接修并记执行史，不另开卡。被否决的做法：只改测试名不改判定（名字如实了，断言还是空转）。
- 2026-11-25 | D10 "当前步骤的 skill 在项目里找不到"怎么判：找四个项目级 skill 根（`.agents/skills`、`.dsh/skills`、`.claude/skills`、`.codex/skills`），和安装器的目标根一致；宿主内置的 skill 不在这些目录里，所以提示里写明"也可能由宿主内置提供"，只提示不拦。定稿 §6 把"扫哪些目录"留到实现时定，这里定下。被否决：不做这一行（规则已经写进 `recovery.md`，实现不跟上，这条规则就是空的）；连用户主目录一起扫（宿主内置 skill 的位置随宿主变，扫不到反而让人以为它不存在）。
- 2026-11-25 | D11 恢复摘要对"从没评估过的旧卡"也给一行提示，不只对"跳过的卡"给：定稿只对跳过的卡硬性要求，但规则要求"发现是旧卡就问一次"，而恢复必读区不含执行史，不给这一行就只能靠人翻执行史或去跑 `check`，等于靠自觉。只提示不拦，恢复包最多多 3 行，在 100 行预算内。
- 2026-11-25 | D12 盲判包补用例，不是只"重新生成"：原 13 个用例全是早期的结构与状态机用例，判不到这次改动；不补的话"盲判全过"说明不了新行为符合契约。新增 10 个只收契约与定稿说法一致的点，"跳过的卡落盘后核不核对 from"两处说法不一，等用户裁决后再定要不要进盲判。被否决：只重新生成原 13 个（对本次改动零覆盖）。
- 2026-11-25 | D13 结论表清单里的 skill 名允许带反引号（脚本读清单时剥掉两端的反引号）：这是真实演练里独立评估 agent 的实际写法，模板之外的常见 Markdown 写法不该被误报"读不出"；清单节之外的名字仍不算清单，有测试盯着。被否决：不改脚本、落盘时手工去掉（靠人记得，迟早漏）。
- 2026-11-25 | D14 两处定稿留到"实现时定"的细节，按 S3.4 的实际做法定下并补记录：① `check --strict` 不把步骤归属核对升级为失败（契约 §12 已这样写，现补测试），理由是存量卡都没有评估记录，升级会让全仓 `--strict` 变红；② 评估派发不计入预算里的派发次数（`delegation.md` 原写"暂不规定"，现写明）。被否决：让 `--strict` 升级为失败（"存量卡零影响"的前提就破了）。
- 2026-11-25 | D15 给 `delegation.md` §4 补写"回执只对当前步骤生效"：实现与测试自第一版起就拒收非当前步骤的回执，规则里却找不到明文，独立判卷人因此判不了 12 号。这是把既有行为写进规则，不改语义。被否决：只在盲判包里补带文件而不补规则（带了也还是没有依据，仍只能判不了）。
- 2026-11-25 | D16 补评结论经用户逐项确认：`framework-maintain` 管整张卡（S4.4 除外）；`methodology-audit` 只管 S4.4，展开成 8 个子步骤；未完成的 S4.2、S4.3、S5.1、S5.2 的 `from` 改成 framework-maintain；新增 S4.5 独立复审给 A8 落点；已完成的步骤不改 `from`，只告知。被否决：S4.4 不展开；展开 9 步（评测期的双版本对照不带进本卡）；S4.2 保持 `task`；A8 并进审计或不设步骤。
- 2026-11-25 | D17 跳过评估的卡落盘后不核对 `from`（用户裁决）：跳过的卡没有结论表，脚本没有可靠的名单可比；`from` 的合法范围在加步骤时由落盘前校验把关（用户点名用 `--allow-skill`）。并入设计文档时如实写明与定稿 §9 的差别，契约 §4.7 第 4 条的措辞改清楚。被否决：按定稿改成核对（要先约定在执行史里写"用户点名了哪些 skill"的格式让脚本能读，改动面大、收益小）。
- 2026-11-25 | D18 `context` 恢复包不全，在本卡修（用户裁决）：它缺验收清单、已验证事实、关键决策，靠它恢复的人会缺上下文，规则又写它与手工读卡等价。被否决：另开问题卡（A6"盲判全过"就得一直挂着）；只改文档措辞（等于承认恢复包可以缺这些，收尾五问的第 3、4 问就答不上）。
- 2026-11-25 | D19 恢复摘要里"当前步骤"下面的提示行改准：原先写"只是点了名没有展开时，才加载它"，读起来像展开过的子步骤执行时不用加载那个 skill；可子步骤的文案只是标题，判据在 skill 的对应小节里。改成"没有展开的，执行时加载它；已展开成子步骤的，做每个子步骤时读它的对应小节，不重新推导步骤"。被否决：保持原措辞（下一场做审计会被这句话带偏，以为不用读 methodology-audit）。只改提示文案，不改行为。
- 2026-11-25 | D20 审计按 skill 类型做，范围限本卡改动；评测期的双版本对照不做（沿用 D16）。理由：实现结果是 task-card 的一次"规则 + 脚本"变更，要回答的是"这套机制作为 skill 设计合不合理"；未改动的部分此前审过。审计给出的改法先交用户裁决再动手（`methodology-audit` 的协作协议要求写入前确认）。被否决：按通用产出验证（V1–V3）只核对声称——S4.5 独立复审会按定稿逐条核对，重复；整份 task-card 重审——范围过大，和对照记录第 1、2 条重复。
- 2026-11-25 | D21 独立复审人不读审计报告和任务卡：只凭定稿、缺陷报告、契约和实际文件下结论，回来后再和审计的 W1–W8 对照——两边各自查到同一处，说明那处是真的；只有一边查到的逐条复核。复审在读的文件（`packages/`、`tests/`、`docs/`）在它回来之前不改。被否决：把审计报告一起交给它当清单（它会顺着已有结论看，查不出审计漏掉的）。
- 2026-11-25 | D22 审计的 8 组建议改进怎么处理（用户选定）：修小的那批——W1 的第一步（写明边界并加测试）、W2、W3、W6、W8；等独立复审回来后一起改，改完让复审人补看。W1 的第二步（补全算法）不做。被否决：全部另开卡、这张卡按现状关单（改动都很小，留到以后等于把已知的不一致带进设计文档）。
- 2026-11-25 | D23 宿主没把 skill 清单交给 agent、或清单可能不全时怎么办（用户裁决）：agent 在报告里说明情况，由用户决定怎么办，不由规则替用户定。审计 W5 原建议的"自动扫目录兜底"不采用，改法变成：规则写明清单可能不全，并写明"报告时说明、交用户定"。
- 2026-11-25 | D24 A7 的示例卡拿什么当（用户选定）：对齐"`flow.yaml` 开卡时写不写"的两处矛盾说法（`SKILL.md` 写"开卡阶段不写"，`docs/design/design-v3.md` 写"项目侧写"，定稿 §15 记为早于本提案的遗留问题）。`framework-maintain` 的说明与正文对不上，按 P2 直接改并记执行史。被否决：两件都先不动（A7 就开不成新卡，要放宽验收）。
- 2026-11-25 | D25 做一次检查点提交（用户同意）：本地提交、不推送。受限会话里提交前的钩子起不来（`sh` 创建管道被拒），放宽权限重试后钩子正常跑过。
- 2026-11-25 | D26 这套机制的复核点（用户选定）：下一张发布卡开卡时，任务所有者先复盘这个仓库里的卡（数字：带评估记录的卡几张、跳过几次；加一次真实案例回放）；用户在其他项目的试用反馈不设时限，口述即可，由任务所有者记档。被否决：等用户在外部试用后再说（这个仓库里的问题会拖到有人想起）；只按累计 10 张（这个仓库开卡少，要等很久）；给 `check` 加计数（暂时不值得多写脚本和测试）。S5.1 并入时写进 `docs/design/design-v3.md` 的那一节。
- 2026-11-25 | D27 `AGENTS.md`「自举运行」里的七步名一起改成与 `framework-maintain` 正文一致（用户选定，与 D24 的直修同批）。被否决：不改（留着刚修掉的不一致）。
- 2026-11-25 | D28 复审人那次越界读取不换人重做：带出的只是含"design-v3.md"的零散几行，复审人自述实质性结论在那之前已经形成；与审计重合的 7 条它都附了自己的实测证据，我逐条跑过；16 条新发现不依赖那些行。它自己数"共 9 行"，表里却列了 12 个行号，这个出入记下，不影响结论。要不要换人重做，留给用户定。被否决：直接换人重做（多花半小时，换回来的是同样的实测结论）。
- 2026-11-25 | D29 A8 暂不勾选；审计与复审查出的问题在本卡新增一步（S6）处理，不另开卡：问题是这张卡自己的实现带出来的，关单前就该清掉；加步骤走 `gate-rules.md` §1c，先评估、用户确认再落盘。被否决：把修复塞进 S5.1（S5.1 是并入定稿，目标不同，执行史会糊）；另开问题卡（本卡关单时 A8 仍然悬着）。
- 2026-11-25 | D30 "不动已完成的步骤"要让落盘前校验拦（复审 I-04，用户选定）：现有卡里已勾的步骤，编号、层级、`from`、前后位置任一变了就不通过。被否决：只在文档里写明靠执行者与用户把关（`gate-rules.md` 的原则是"入口靠机制不靠自觉"，这条红线现在答不出"判错了在哪一步暴露"）。
- 2026-11-25 | D31 评估行的动作段收紧成只认「skill 评估」（复审 I-06、审计 N6，用户选定）：脚本不再接受"步骤归属评估""skill评估"等开头，与契约、定稿一致；现有卡里没有用同义词写的记录。被否决：保留同义词并写进契约。
- 2026-11-25 | D32 "这次不评估"的卡加了步骤要重新评估，由落盘前校验拦（复审 I-07，用户选定）：最新评估行是「跳过（用户决定）」而草稿新增了步骤，就不通过并提示重评。被否决：只在文档里写明靠执行者保证（定稿 §10 要求照常评估，脚本现在一律放行）。
- 2026-11-25 | D33 加步骤的评估与落盘（结论表 `skill-eval.md`，用户确认）：S6「处理审计与独立复审查出的问题」归 framework-maintain，它从「决定动作」走到该 skill 的终点「记录与收尾」，判展开成 S6.1–S6.4；其余步骤归属不变，`from` 一个不用改。补充 D29 两点：① 这是有意偏离 framework-maintain 的"一次只处理一个问题；多个问题分卡，不混"——审计与复审的几十条都是本卡实现带出来的小问题，合在一步里逐条编号、逐条销账，分开会让 A8 一直悬着；② "收集与复现、定位层"两个阶段这一轮已由 S4.4 审计和 S4.5 独立复审覆盖，S6 只提取后四个阶段（`dependency.md` §3.4：部分被覆盖的，写明哪一部分已由哪步覆盖）。位置：S6 插在还没开工的 S5 之前，落盘后当前步骤移到 S6.1，S5 退回待办。用户审核时改了一处：S6 标 `required: true`，与 S1–S5 一致。被否决：S6 不展开只记 `from`（它达到了该 skill 的最终产出）；S6 不标 required（用户要一致）。
- 2026-11-25 | D34 S6 修复清单批准（用户选定，含 F10）：按 `fix-list.md` 全部修，包括收据提醒（不拦只提醒）；一并批准清单里列出的契约文字改动，v4.3 未发布不升版本号，变更记录加一行"实现时补定（二）"。F4 的口径按清单里的说明：允许在已勾的步骤后面插新步骤，不允许把原有步骤挪走或调到它前面。分工：脚本与测试（F1–F10、R11、D2 的断言）交给子代理，规则文档、模板与说明由任务所有者同时改。被否决：不要 F10；只修一部分。
- 2026-11-25 | D35 "已勾的步骤不得改动"第 ③ 条改成"原有步骤之间的先后关系不变"（复审补看带出的 N-01、N-02，任务所有者定）：原先比的是直接前驱，返工一个后面还有已勾步骤的步骤、或把标了跳过的新阶段步骤放在已勾步骤之间，都会被误拦，而两者都是定稿 §8 与 `dependency.md` §3.2 明确允许的。新口径只看原有步骤之间谁在谁前面有没有变，新加的节点不参与；没标跳过的新步骤插在已勾步骤之间仍由位置告警提醒。被否决：按复审人的折中做法只把"返工挂的子步骤"折算回父步骤（标了跳过的阶段步骤还是会被拦，得再改规则去迁就脚本）；维持现状并在规则里写"跳过的阶段步骤也要放在最后一个已勾步骤之后"（和定稿 §8 的位置规则相反）。
- 2026-11-25 | D36 评估子代理瘦身（R1，用户批准）：用户澄清担心的是正式项目里的运行时开销（加载量、步骤数、耗时），不是规则文字多少。按 `trim-audit.md` 第四节，开卡时评估子代理一次读约两千行，其中规则文档和脚本约九百行。改法：评估请求模板自带「判定速查」和「读什么、不读什么」，清单改成每个 skill 写名字、描述原文、说明文件路径；`gate-rules.md` §1c 第 2 步写明派发时按模板给全材料、判定标准变了同步速查。判定标准、结论表格式、脚本、契约都不动；按框架维护流程的 P2 直接修并记执行史，不加卡步骤。验证：两名独立评估人拿同一份材料，分别按旧模板、新模板评估，比结论和读取量（比原计划多一个旧模板对照组，为了把模板本身的效果和评估范围变小分开）。静态 4 项精简候选（已勾步骤保护、两种跳过、设计文档历史记录、跨文档去重）这次不做，记入复核点；R2（小任务轻量路径）不在这次批准的计划里，做不做仍待用户定。被否决：删规则文字（与运行时开销无关）；给这次改动加一个卡步骤（要再走一遍全套评估，正是要瘦身的那条流程）；改结论表格式或脚本（没必要，还得重出盲判包）。
- 2026-11-25 | D37 规则补一句：从 skill 提取出来的子步骤在结论表里记"展开"（用户批准）：对照实验暴露规则原先没有明文——读全规则的评估人（原评估人两轮、旧模板组）记"展开"，只看速查的（新模板组两轮）记"重排"并在备注里写明速查没单列；实际动作相同（都只写 `from`、不改步骤）。补在 `gate-rules.md` §1c 第 3 步和设计文档第十三节 §6，速查与结论表模板各同步一句；不改脚本和契约字段，不升版本号。被否决：不补（以后每份结论表在这一栏有两种写法，评估人会在备注里反复问）；只在速查里写、规则真源不写（速查声明与规则相同，会多出一条规则里没有的口径）。

## 步骤清单

- [x] S1 复现（按 framework-maintain 规范执行）
- [x] S2 定位与分级（按 framework-maintain 规范执行）
- [x] S3 修复（按 framework-maintain 规范执行）
  - [x] S3.1 契约：task-format.md 升版本、from 说明、评估记录与指纹格式、目录约定、校验清单
  - [x] S3.2 规则文档：gate-rules、dependency、recovery、delegation、workflows、SKILL.md
  - [x] S3.3 模板：task.md 的 from 写法与评估行示例；评估请求与结果模板
  - [x] S3.4 脚本：落盘前校验、三项核对、证据开关、位置告警、恢复包输出、暂存检测
  - [x] S3.5 看板：skill 标签改读 from，测试断言同步，重新构建
  - [x] S3.6 示例与各 README
  - [x] S3.7 同步已安装副本（npm run skill:install）
- [x] S4 回归（按 framework-maintain 规范执行）
  - [x] S4.1 全量测试；entry-evidence 那条断言反转
  - [x] S4.2 定稿里脚本能验证的用例写成测试；本卡给自己补评一次
  - [x] S4.3 盲判包重新生成，交独立 agent 判卷
  - [x] S4.4 审计实现结果（按 methodology-audit 规范执行）
    - [x] S4.4.1 skill:methodology-audit 适用性判断（先决步骤）
    - [x] S4.4.2 skill:methodology-audit 解析参数
    - [x] S4.4.3 skill:methodology-audit 定位审计目标
    - [x] S4.4.4 skill:methodology-audit 按类型跑判据层（Agent / Skill / 工作流 / 通用产出验证，四选一）
    - [x] S4.4.5 skill:methodology-audit 工程控制论补充审计（机制层，5 条）
    - [x] S4.4.6 skill:methodology-audit 生成审计报告
    - [x] S4.4.7 skill:methodology-audit 提供后续
    - [x] S4.4.8 skill:methodology-audit 自检与反身性（5 条）
  - [x] S4.5 独立复审：没参与实现的会话按定稿逐条核对
- [x] S6 处理审计与独立复审查出的问题（按 framework-maintain 规范执行）
  - [x] S6.1 skill:framework-maintain 决定动作：两张清单合成一张，逐条定性，交用户确认
  - [x] S6.2 skill:framework-maintain 修复：先契约后其他，每条改动对应清单编号
  - [x] S6.3 skill:framework-maintain 回归：测试、全量核对、同步两处副本、重新出盲判包并请复审人补看
  - [x] S6.4 skill:framework-maintain 记录与收尾：执行史与变更记录，清单逐条销账
- [x] S5 记录与收尾（按 framework-maintain 规范执行）
  - [x] S5.1 定稿并入 design-v3.md，删除定稿文件
  - [x] S5.2 用户点头后关单

## 下一步

已关单（2026-11-25，用户 17:43 点头）。本卡没有后续动作。被本卡阻塞的 `flow-yaml-write-timing` 已解阻塞，可以开工。R2（小任务轻量路径）用户没有表态，不在本卡范围；要做的话另开卡。后续发现的框架问题按框架维护流程开新卡。

## Resume 指针

- 做到哪：已关单（2026-11-25 17:45，用户点头）；S1–S6、A1–A9 全部完成。关单前做了精简审查（`trim-audit.md` 第一至六节）和用户批准的 R1「评估子代理瘦身」（D36、D37，结果在 `trim-audit.md` 第七节）；定稿已并入设计文档第十三节并删除；`ac16828` 之前的内容早已提交，精简审查、R1 与关单的改动随关单一起提交（本地，未推送）
- 预读：`docs/design/design-v3.md`（本场读了并入稿全文；恢复时按 §1.1 预读摘要即可，重点第十三节）；`packages/skill/skills/task-card/references/task-format.md`（摘要 40 行，另按需读 §3、§4）。定稿 `docs/step-skill-evaluation-proposal.md` 已删，内容在设计文档第十三节
- 步骤归属评估：2026-11-25 13:06 再次评估并确认（加 S6），结论表 `skill-eval.md`，指纹 `853e311ee6d1`；再改步骤要先按 `gate-rules.md` §1c 重新评估
- 明细外移：开卡到 17:31 的执行史（评估行、委派行、收据行留在卡上）和更早的已验证事实（本卡只留最近 10 条）在 `progress.md`，不是状态源
- 判卷报告：卡目录 `blind-judge-round1.md` 至 `round4-5.md`、`round6.md`（29 个用例，独立判卷全过）、`round7.md`（31 个用例，独立判卷 PASS 31 / FAIL 0）
- 审计与复审报告：`audit-report.md`（8 组建议 + N1–N10）、`independent-review.md`（23 条）、`recheck-after-fix.md`（修复后复核）；修复清单与销账在 `fix-list.md`
- 探针（可重跑）：`audit-probe-1.mjs`、`audit-probe-2.mjs`、`review-probe.mjs`、`review-probe-2.mjs`
- 一次性脚本（不入库，在 `.scratch/`）：`merge-design-13.mjs`（定稿并入，已执行）、`offload-details-4.mjs`（明细外移）、`run-tests-quiet.mjs`（受限会话跑测试，避开管道）、`blind-extract.mjs`（盲判包期望与实际对照）
- 精简性审查与 R1：`trim-audit.md`（第一至六节静态判定与运行时开销，第七节 R1 实施与对照实验结果）；对照实验的请求与回执在卡目录 `r1-request-old.md`、`r1-request-new.md` 至 `-4.md`、`r1-result-old.md`、`r1-result-new.md` 至 `-4.md`（五组对象节与尾部逐字相同）
- 本卡没有等用户定的事；R2（小任务轻量路径）用户没表态，要做另开卡
- 在跑的子代理：无（对照实验五名评估人全部交回）
- 入口：本卡已关单，不需要恢复。要了解结论读 `trim-audit.md`；待办卡 `flow-yaml-write-timing` 已解阻塞
- 暂停原因：无（已关单）

## 执行史
- 2026-11-25 00:57 | skill 评估 | 已确认 | skill-eval.md | steps=1e97396aca55
- 2026-11-25 13:06 | 改步骤（评估确认后落盘）：展开 S6 → framework-maintain（4 步）；S4.5 的 next 改指 S6，S6.4 指向 S5；新增 S6.1–S6.4，current 由 S5 下钻到 S6.1 | 成功 | tasks/step-skill-evaluation/task.md | 评估人 skill-evaluator-2；用户 2026-11-25 确认，并把 S6 标成 required；落盘前校验 preflight --base 通过（D33）
- 2026-11-25 13:06 | skill 评估 | 已确认 | skill-eval.md | steps=853e311ee6d1
- 2026-11-25 13:48 | 委派 S6.2（脚本与测试部分）→ fix-implementer（attempt 1）| — | — | 清单 F1–F10、R11、D2 的断言；只改脚本与三个测试文件；规则文档与说明由任务所有者同时改；等回执
- 2026-11-25 14:30 | 补记收据：展开 S4.4 → methodology-audit（8 步）——这行收据原在 00:57 的改步骤记录里，明细外移时被移进了 `progress.md`；新的收据核对提醒后按契约 §4.6 补回卡上 | 补记 | tasks/step-skill-evaluation/progress.md | `check` 的收据提醒在补记后消失
- 2026-11-25 14:45 | 委派 S6.3 → blind-judge-2（attempt 1）| — | — | 第六轮盲判：29 个用例的新包；等回执
- 2026-11-25 14:45 | 委派 S6.3 → independent-reviewer（attempt 1）| — | — | 请 S4.5 的复审人按它自己的 23 条逐条复核修复；等回执
- 2026-11-25 14:52 | 委派 S6.3 → fix-implementer（attempt 2）| — | — | 修 N-01–N-03、P1–P3，补 #12、#15 两条测试和两个盲判用例；只改脚本与两个测试文件；等回执
- 2026-11-25 14:58 | 委派 S5.1 → doc-merger（attempt 1）| — | — | 趁等回执先起草并入稿：定稿订正后作为设计文档第十三节写到 .scratch/design-v3-merge/，不改设计文档本身；19 条改动清单（D17、D23、D26、D30–D35、复审 I-xx、审计 W6）随稿登记；等回执
- 2026-11-25 15:13 | 委派 S6.3 → blind-judge-3（attempt 1）| — | — | 第七轮盲判：31 个用例的新包；等回执
- 2026-11-25 15:13 | 委派 S6.3 → independent-reviewer（attempt 2）| — | — | 请复审人确认 N-01–N-03 与 I-17 剩余两处已清；等回执
- 2026-11-25 17:32 | D37 落地：结论表模板补一句（提取的子步骤记"展开"，括号写明是哪一步展开出来的）；此前已补 `gate-rules.md` §1c 第 3 步、设计文档第十三节 §6、速查、`CHANGELOG.md` | 成功 | packages/skill/skills/task-card/templates/skill-eval.md | 待第四轮验证
- 2026-11-25 17:33 | R1 回归与同步：9 个测试脚本全过（机制 161 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 160 / 集成映射 21 / 看板 29 / 快照 49）、哈希向量 T1–T3、`tsc` exit 0；全量核对 37 张卡 0 失败、原有 8 条告警不变；同步两处副本并重建看板，task-card skill 20 个文件与两处副本逐文件哈希不一致 0、缺失 0，脚本三处相同（SHA256 前缀 43B008064EF7F913），framework-maintain 源与副本相同 | 成功 | .agents/skills/task-card/、.agents/skills/framework-maintain/、packages/dsh-plugin/lib/ | 中途有四条命令把 `node` 输出接进管道、被沙箱拒绝，测试没启动（不是测试失败）；改用 `.scratch/run-tests-quiet.mjs` 重跑
- 2026-11-25 17:33 | 对照实验派发 → r1-eval-new-4（attempt 1）| — | — | 第四轮新模板组：最终版模板（速查含用户批准补充的一句，结论表模板同步；`r1-request-new-4.md`）；等回执
- 2026-11-25 17:38 | 对照实验回执（第四轮，新组）：`r1-eval-new-4` 交回，原样存 `r1-result-new-4.md`。最终版模板三处都对：归属判断与基准一致；S6.1–S6.4 标"展开（S6）"并按模板写了括号（D37 那句生效）；任务级 methodology-audit 标"不归"、没读它的正文。覆盖关系点到了 S4.4、S4.5，留给任务所有者确认。读取量 209 行（请求 92、结论表模板 40、framework-maintain 正文 77），规则文档和脚本 0 行 | 完成 | tasks/step-skill-evaluation/r1-result-new-4.md | 耗时约 6 分钟（单次样本）
- 2026-11-25 17:40 | 修正：上面第二轮回执行写的"耗时约 8 分钟"、第三轮写的"约 6.5 分钟"，按派发到回执到达的实测时间是约 9.5 分钟和约 7 分钟；内容不变 | 修正 | 本卡 | 系统时间实测（派发 17:06:15、17:14:52、17:25:05；回执到达 17:11:43、17:14:42、17:24:12、17:31:53、17:38:53）
- 2026-11-25 17:40 | R1 完成：`trim-audit.md` 加第七节（实施记录与对照实验结果：六份结论归属判断一致；读取量旧模板组 3,767 行、新模板组 208–209 行；代价与没验证的如实列出）并更新第一、六节；两处副本与看板已同步、回归全过 | 成功 | tasks/step-skill-evaluation/trim-audit.md | 回到 S5.2 关单呈报
- 2026-11-25 17:41 | 明细外移（17:41 这一次）：25 行执行史（2026-11-25 15:12–2026-11-25 17:31）、3 条已验证事实原样移入同目录 progress.md，外移说明并成一行 | 成功 | tasks/step-skill-evaluation/progress.md | 契约 §4.6；卡 271 行 → 243 行
- 2026-11-25 17:45 | S5.2：用户点头关单（17:43 的答复）。A9、S5.2、S5 勾选，status 改 done，current 推到 end；总账行移入 `TASKFINISH.md`，卡目录留在原地；解阻塞检查：总账里 `blocked-by` 引用本卡的只有 `flow-yaml-write-timing`，它本来就是 active，本卡关单后不再被阻塞，在它的执行史记一行并呈报用户 | 成功 | 本卡、tasks/TASKS.md、tasks/TASKFINISH.md、tasks/flow-yaml-write-timing/task.md | 用户 2026-11-25 17:43 的答复
- 2026-11-25 17:46 | 修正：验证记录里两行「S5.2 前置」证据把括号说明写在了产物路径后面，`check --strict` 报"证据产物不存在"（S5.2 没勾时不查，勾上才查出来）；把括号说明挪进证据段，证据内容不变 | 修正 | 本卡 | 修正后 `check --strict` 通过

## 验证记录

- [S1] 产物：docs/design/design-v3.md | 复现见第十三节 §2 与 §16（原定稿已并入该节）| 验证人：lead
- [S2] 产物：docs/design/design-v3.md | 定位与分级见第十三节 §3、§12、§15（原定稿已并入该节）| 验证人：lead
- [S3.1] 命令：node tests\run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs；instantiate-skeleton.mjs test | exit=0 | 验证人：lead
- [S3.2] 命令：同上四项与哈希向量；check 对 tasks/ 与 examples/ 全部 36 张卡 | exit=0 | 验证人：lead
- [S3.3] 命令：node tests\run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs；instantiate-skeleton.mjs test；check --strict 对按卡模板填值的临时卡 | exit=0 | 验证人：lead
- [S3.4] 命令：node tests\skill-eval.mjs（54）；run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs、entry-evidence.mjs、integration-map.mjs；instantiate-skeleton.mjs test；check 对 tasks/ 与 examples/ 全部 36 张卡；integration-patch 与 cli-symlink 的断言逐条手动等价验证 | exit=0 | 验证人：lead
- [S3.5] 命令：node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json；node packages/dsh-plugin/scripts/build.mjs；node packages/dsh-plugin/test/run.mjs（28）；node packages/dsh-plugin/test/snapshot.mjs（49） | exit=0 | 验证人：lead
- [S3.6] 命令：node tests\run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs、skill-eval.mjs、entry-evidence.mjs、integration-map.mjs；node packages/dsh-plugin/test/run.mjs（29）、test\snapshot.mjs（49）；check 对 examples/demo-tasks/db-survey/task.md | exit=0 | 验证人：lead
- [S3.7] 命令：node packages/skill/bin/install-skill.mjs --target agents --project . --force；node scripts/install-local-skills.mjs --target agents --project .；逐文件 SHA256 对比副本与源码 | exit=0 | 验证人：lead
- [S3] 命令：node .agents/skills/task-card/bin/instantiate-skeleton.mjs check <tasks/ 与 examples/ 全部 36 张卡> | exit=0（0 失败，原有 8 条告警不变）| 验证人：lead
- [S4.1] 命令：node tests\run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs、entry-evidence.mjs、skill-eval.mjs、integration-map.mjs；node packages/skill/bin/instantiate-skeleton.mjs test | exit=0 | 验证人：lead
- [S4.1] integration-patch（8 条）与 cli-symlink（2 条）受限会话无法运行（子进程管道被拒），10 条断言逐条手动等价验证 | 手动等价验证 10/10 成立 | 验证人：lead
- [S4.1] 看板：tsc --noEmit；node packages/dsh-plugin/test/run.mjs（29）；node packages/dsh-plugin/test/snapshot.mjs（49）| exit=0 | 验证人：lead
- [S4.2] 命令：node tests\skill-eval.mjs（72）；run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs、entry-evidence.mjs、integration-map.mjs；instantiate-skeleton.mjs test；tsc --noEmit；packages/dsh-plugin/test/run.mjs（29）、test/snapshot.mjs（49）；check 对 36 张卡 | exit=0 | 验证人：lead
- [S4.2] 门禁自验：回退本轮新增的恢复包提示后，新增的 4 条用例变红、其余 68 条通过（.scratch/revert-check.mjs）| 自验通过 | 验证人：lead
- [S4.2] 命令：node tests\skill-eval.mjs（76）| exit=0 | 验证人：lead
- [S4.2] 评估：独立子代理 skill-evaluator 的结论表，引文逐条核对可回溯原文；node .scratch/prepare-s4-draft.mjs --expand 8 --s45 yes --s42 framework-maintain；preflight .handoff/task-draft.md --base 现有卡 --eval .handoff/skill-eval.md | PASS preflight；对草稿 check 无告警 | 验证人：lead
- [S4.3] 命令：node tests/blind/build.mjs（23 个用例；生成后逐个核对新用例的 observed.txt）| exit=0 | 验证人：lead
- [S4.3] 盲判第一轮：独立 agent blind-judge 对 23 个用例判卷，报告存 tasks/step-skill-evaluation/blind-judge-round1.md | 通过 21 / 不通过 1 / 判不了 1，未全过；待第二轮 | 验证人：lead
- [S4.2] 评估：独立子代理 skill-evaluator 评估，任务所有者核对引文；用户 2026-11-25 逐项确认；preflight 草稿 --base 现有卡 --eval 结论表 | PASS preflight；落盘后 check 27 steps 无告警；指纹 steps=1e97396aca55 | 验证人：lead
- [S4.3] 盲判第二轮：独立 agent blind-judge 对新包 task-card-blind-BNDOw5 判 23 个用例 | 通过 22 / 不通过 1 / 判不了 0；不通过的是 23 号，已修，等第三轮 | 验证人：lead
- [S4.3] 盲判第三轮：新包 task-card-blind-5ZETWs，23 个用例 | 23 通过 / 0 不通过 / 0 判不了 | 验证人：lead
- [S4.3] 盲判第四轮：新包 task-card-blind-j0shR0，23 个用例 | 23 通过 / 0 / 0；判卷人确认三条观察均已解决 | 验证人：lead
- [S4.3] 命令：node tests\skill-eval.mjs（82）、run.mjs（161）、consistency.mjs（39）；tsc --noEmit；看板自检 29 / 快照 49；.scratch/check-all.mjs（36 张卡 0 失败）| exit=0 | 验证人：lead
- [S4.3] 命令：node tests\skill-eval.mjs（80）；run.mjs、scenario-suite.mjs、decouple.mjs、consistency.mjs、entry-evidence.mjs、integration-map.mjs；instantiate-skeleton.mjs test；tsc --noEmit；看板自检 29 / 快照 49；.scratch/check-all.mjs（36 张卡 0 失败）| exit=0 | 验证人：lead
- [S4.3] 盲判第五轮：新包 task-card-blind-rBlnyT，24 个用例 | 24 通过 / 0 不通过 / 0 判不了 | 验证人：lead
- [A4] 证据：tests/README.md「定稿 §13 用例对照」；node tests\skill-eval.mjs（82）| exit=0 | 验证人：lead
- [A5] 证据：.scratch/check-all.mjs（36 张卡 0 失败、原有 8 条告警不变）；node tests\entry-evidence.mjs（14）| exit=0 | 验证人：lead
- [A6] 证据：四个测试脚本与哈希向量；五轮盲判（卡目录 blind-judge-round1.md 至 round4-5.md）；两处副本逐文件哈希一致 | exit=0 | 验证人：lead
- [S4.3] 交接前复核：node tests\skill-eval.mjs（82）、run.mjs（161）、consistency.mjs（39）；tsc --noEmit；看板自检 29 / 快照 49；.scratch/check-all.mjs（36 张卡 0 失败）| exit=0 | 验证人：lead
- [S4.4.1, S4.4.2, S4.4.3] 产物：tasks/step-skill-evaluation/audit-report.md | 三处副本逐文件哈希比对，差异数 0（脚本 SHA256 前缀 6B2BE36FE0473CDE）| 验证人：lead
- [S4.4, S4.4.4, S4.4.5, S4.4.6, S4.4.7, S4.4.8] 产物：tasks/step-skill-evaluation/audit-report.md | 命令：node tests/skill-eval.mjs（82）、run.mjs（161）、scenario-suite.mjs（55）、decouple.mjs（13）、consistency.mjs（39）、entry-evidence.mjs（14）、integration-map.mjs（21）；instantiate-skeleton.mjs test；tsc --noEmit；看板自检 29 / 快照 49；.scratch/check-all.mjs（36 张卡 0 失败）；node tasks/step-skill-evaluation/audit-probe-1.mjs、audit-probe-2.mjs | exit=0 | 验证人：lead
- [S3] 命令：node .agents/skills/task-card/bin/instantiate-skeleton.mjs check 对 tasks/ 与 examples/ 下全部 36 张卡 | exit=0（0 失败，原有 8 条告警不变）| 验证人：lead；补记于 2026-11-25 11:50：上一条 S3 证据带着尖括号占位符，按规则不算证据，此前靠执行史 00:29 那一行顶着，第三次明细外移时移走了
- [S4] 产物：tasks/step-skill-evaluation/independent-review.md | 命令：node tests/run.mjs（161）、scenario-suite.mjs（55）、decouple.mjs（13）、consistency.mjs（39）、entry-evidence.mjs（14）、skill-eval.mjs（82）、integration-map.mjs（21）| exit=0 | 验证人：lead
- [S4.5] 产物：tasks/step-skill-evaluation/independent-review.md | 命令：node tasks/step-skill-evaluation/review-probe.mjs | exit=0 | 验证人：lead
- [A3] 证据：定稿 §14 的 13 行逐行抽查（契约 §4.7、`workflows.md`、`SKILL.md` 硬不变量 10、`gate-rules.md` §1c、`dependency.md` §3.4、`recovery.md` §1.2、`delegation.md` §3.3、两个评估模板、`preflight`/`fingerprint`/`drafts`、看板、`tests/skill-eval.mjs`、各 README、设计文档第十三节）；契约版本 v4.3 与变更记录（含"实现时补定（二）"）| 逐行 grep 有落点 | 验证人：lead
- [S6.3] 产物：tasks/step-skill-evaluation/blind-judge-round7.md | 命令：node .scratch/run-tests-quiet.mjs（9 个脚本全过：机制 161 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 160 / 集成映射 21 / 看板 29 / 快照 49）；node tasks/step-skill-evaluation/review-probe-2.mjs；两处副本逐文件哈希比对（差异 0）；全量核对 37 张卡 0 失败 | exit=0 | 验证人：lead
- [S5.1] 产物：docs/design/design-v3.md | 命令：node .scratch/merge-design-13.mjs --apply（6 条保护断言全过，1287 → 1721 行）；node .scratch/run-tests-quiet.mjs（9 个脚本全过）；node .scratch/check-all.mjs（37 张卡 0 失败、8 条原有告警）| exit=0 | 验证人：lead
- [A8] 证据：tasks/step-skill-evaluation/independent-review.md（23 条）、recheck-after-fix.md（19 已解决 / 1 部分 / 3 未解决）、fix-list.md 销账（I-17 已补、I-01 与 I-20 随并入解决、I-23 用户定不修）| 问题清零或由用户裁决 | 验证人：lead
- [A7] 证据：tasks/flow-yaml-write-timing/task.md、skill-eval.md（新卡：评估表、用户确认、落盘前校验、开卡与登记）；本卡执行史 00:57 的补评改步骤；node packages/skill/bin/instantiate-skeleton.mjs check tasks/flow-yaml-write-timing/task.md --strict | exit=0 | 验证人：lead
- [S6.1] 产物：tasks/step-skill-evaluation/fix-list.md | 用户：已点头（2026-11-25 13:46）| 验证人：lead
- [S6.2] 产物：tasks/step-skill-evaluation/fix-list.md | 命令：node .scratch/run-tests-quiet.mjs（机制 161 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 144 / 集成映射 21 / 看板自检 29 / 快照 49）；instantiate-skeleton.mjs test；tsc --noEmit；node tasks/step-skill-evaluation/audit-probe-1.mjs、review-probe.mjs | exit=0 | 验证人：lead
- [S5.2 前置] 产物：tasks/step-skill-evaluation/trim-audit.md | 证据：改动规模与使用成本逐项列出（git diff 22 个核心文件 +2,779 行；本卡执行史、progress、外移 11 次、评估派发 3 次；两种跳过无存量卡使用，全量 grep）；结论为核心机制必要、4 处可精简 | 验证人：lead
- [S5.2 前置] 产物：tasks/step-skill-evaluation/trim-audit.md | 证据：第四节运行时开销。运行时加载量按本卡真实材料清单估算（评估人读了哪些材料见 `skill-eval.md` 第 113–121 行）；恢复包 94 行按节分解；结论为评估子代理 2,150 行是最大头，R1 可省约 25–35% | 验证人：lead
- [S5.2 前置] 产物：tasks/step-skill-evaluation/trim-audit.md | 证据：第七节（R1 实施与对照实验）。命令：node .scratch/run-tests-quiet.mjs（9 个脚本全过：机制 161 / 场景 55 / 解耦 13 / 一致性 40 / 入口证据 14 / 步骤归属 160 / 集成映射 21 / 看板 29 / 快照 49）；instantiate-skeleton.mjs test；tsc --noEmit；.scratch/check-all.mjs（37 张卡 0 失败、原有 8 条告警）；逐文件 SHA256 比对（skill 20 个文件与两处副本不一致 0）；四轮回执 r1-result-new.md 至 -4.md、r1-result-old.md 与现有 skill-eval.md 逐条对照 | exit=0；六份结论的归属判断一致；读取量 3,767 对 208–209 行（评估人自报） | 验证人：lead
- [S5, S5.2] 用户：已点头（2026-11-25 17:43）；产物：tasks/TASKFINISH.md | 验证人：lead
