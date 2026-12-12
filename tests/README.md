# 测试与机制验证（tests/）

验收标准见 **[ACCEPTANCE.md](ACCEPTANCE.md)**（含退出判据与各场景 Given/When/Then）。
全部零依赖、可复现；场景夹具在 `examples/scenarios/`（只读，测试前后指纹校验）。

```powershell
node tests/run.mjs             # 164 项：哈希/实例化/卡片新规/预算兼容/终态步骤/回执与 brief/配置/转移矩阵/状态优先级/对账 R1-R5/候选排序/跨卡一致性/docs 引用、context 与 docs 汇总
node tests/scenario-suite.mjs  # 55 项：7 个场景夹具（口述流程/已有流程 skill/复杂流程/父子阻塞/恢复对账/委派/legacy+配置）
node tests/decouple.mjs        # 13 项：删工作流（前置断言：真的删了✓）/新增工作流核心 0 改动（递归指纹）/改名升版无脏数据
node tests/consistency.mjs     # 42 项：引用索引、模板键表、格式单源、示例文档与文件一致、流程五处口径一致
node tests/entry-evidence.mjs  # 14 项：flow.yaml 绑定、阶段证据（默认 WARN / --strict FAIL；v4.3 起不以 flow.yaml 为前提）、产物存在性、task_plan 不误报
node tests/skill-eval.mjs      # 168 项：步骤指纹（须完整 12 位）、skill 评估记录识别（动作段须恰好是 skill 评估）、落盘后三项核对与收据提醒、preflight 落盘前校验（已勾步骤不得改动、跳过（用户决定）的卡加步骤须重评、点名 skill 的提示、结构告警）、位置告警、恢复包（当前步骤、骨架实例化、评估状态提示、验收清单、已验证事实、关键决策）、.drafts/ 开卡草稿、评估派发不进对账、证据写在执行史、证据行里的产物要写在字段开头、fingerprint 命令
node tests/integration-map.mjs # 21 项：第三方映射校验、阶段步骤片段、交接 brief、回执后所有者动作
node tests/step-command.mjs   # 41 项：step 写卡（勾选/current/执行史/updated/证据门/开工门/步骤阻塞/CRLF/失败不落盘/证据含竖线仍 5 段）+ check 的「blocked 已开工」「完成记录与 current 不一致」告警 + context 可解阻塞提示
node tests/integration-patch.mjs # 8 项：安装器首次安装 / 重复安装跳过 / --force 覆盖 / 补丁副本注入 installed-with
node tests/cli-symlink.mjs    # 2 项：symlink/junction 安装下 CLI 仍执行主入口（非静默 exit 0）
node tests/ab-recovery.mjs     # A/B 恢复协议**代理**测量（字符数；非真实 token；断言含"执行史被排除"）
```

插件包自检（M2 起，`packages/dsh-plugin/`）：

```powershell
node packages/dsh-plugin/test/snapshot.mjs   # 49 项：host 解析/快照/四条路由/原文/文件树/项目根/只读
node packages/dsh-plugin/test/run.mjs        # 33 项：产物形态 + client 纯函数（排序/派生状态/性质计数/旗标/流程/浮层定位/文件地址与工作区判断/标签类型 keepMounted）
node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json
```

## run.mjs 覆盖

| 组 | 正例 | 反例（必须红） |
|---|---|---|
| 哈希向量 | T1/T2/T3 | —（固定值） |
| 实例化 | 手工期望字节一致；确定性；产物非空；**多层 id（S1.1.1）嵌套 checkbox**、**自然排序（S1.10 在 S1.2 后）** | 骨架过期、缺参/多参、缺决策、决策错配、choice 不在分支、**reason 缺失**、节点缺 checkbox、**缩进与层级不符**、loop 非列表、**钉版 <12 hex（verify 与 instantiate 同一规则）**、**数字钉版未加引号**、**决策表多余/重复 node**、**参数表传块式 YAML**、**decision 双 skip** |
| 卡片结构 | 12 示例卡（2 legacy SKIP）、自举卡、id=目录名/日期/状态/blocked 原因/type 禁写/source 格式 | 缺 checkbox、多 checkbox、三层 id、current 已勾、非法 status、缺键、id≠目录名、blocked 无原因、type 写入、source 格式错、**缺 next**、**悬空 next**、**未知节点键**、**decision 无 branches**、**decision 未 skip 分支数≠1**、**current=end 但有未勾步**、**父勾子未勾**、**循环体非末节点缺 next**、**不可解析 YAML（返回 issue 不崩）** |
| 回执/brief | 四类回执 + brief 8 必填；`applyReceipt` 四分支记账 | 缺字段、非法 status、partial 缺 remaining、input_required 缺 question、身份错配、check 状态非法、brief 缺/空字段、坏 contract、**非 current step（四状态统一 ok:false）** |
| 配置 | 默认/cwd/git 根/覆盖合并/未知键 | — |
| 转移矩阵 | 顺序、skip 透明、decision、loop 进体/回边/退出、retry 自环/耗尽出口、`end` 哨兵、failed 标记 | 完成非 current、完成 skip 节点、decision 无 decided、**fail 非 current**、**缺 next（抛错，不再静默当 end）**、**父节点先于子节点完成** |
| 状态优先级 | done > skipped > failed > blocked > doing > pending | — |
| 对账 | R2 可补记、R3 告警、R4 禁重派（**`parseDelegations` 从执行史解析**）、R5 已勾但有未回执委派 | R1 不得勾；R1 不误报非 current 节点 |
| 候选/审计 | `nextCandidates`（★→priority→updated，未知依赖 fail-closed）；`auditCrossCard`（状态不符/双账/未知 blocked-by/归档非 done/归档行无卡/归档状态不符/重复活跃行/孤儿） | — |

## decouple.mjs（S5 三题）

临时副本上做破坏性演练：① 递归删除 `workflows/`、`.workflow-data/`、**所有** `flow.yaml`（前置断言数量 ≥2）→ 12 卡仍可解析；② 新增 `workflow-c` → 实例化成功且 `packages/` **递归指纹**不变（前置断言文件数 ≥3，防恒真）；③ 改名/升版 → 新实例写新名、旧骨架 fail-closed、重新钉版可恢复、旧卡字节不变。

## skill-eval.mjs 覆盖（契约 §4.7）

| 正例 | 反例（必须红） |
|---|---|
| 指纹：同一张卡算两次相同；勾选状态、跳过/放弃、决策指针、阻塞原因、重试与循环计数变了不算 | 指纹：`from`、先后顺序、勾选框文案、加减节点、层级、入口变了算 |
| 记录：五种结果都合法；指纹取自证据段；只看执行史节 | 记录：结果不在五种之内（按「评估未完成」）；动作段中间出现这几个字的不算 |
| 落盘后：记录、指纹、结论表都对 → 没有告警；`from` 是 `task` 或本卡来源里的工作流名；跳过的卡不核对 | 落盘后：没记录、指纹不一致、`from` 不在清单、结论表丢失 |
| 落盘前：都对的草稿通过；已有卡只查新增或改动过的步骤（尾部追加、给未勾的旧步骤加子步骤，不算旧步骤改动）；用户点名的用 `--allow-skill` 传入 | 落盘前：没记录、指纹对不上、`from` 不在合法范围、新步骤没写 `from`、结构错误、`--base` 不存在 |
| 证据：没有 `flow.yaml` 也查；一行证据提到多个步骤，都算有 | 证据：只提到其中一个时，另一个告警 |
| 位置：当前步骤的上级没勾不算；标了跳过不算 | 位置：当前步骤之前有没勾也没跳过的步骤 |
| 恢复包：输出当前步骤按谁的规范做；没评估过、跳过、没做完各有一行提示；当前步骤的 skill 在项目里找不到时提示；带齐验收清单、已验证事实（最近 10 条）与关键决策（最近 5 条）；卡目录有暂存文件时提示；评估派发行不进对账 | — |

### 定稿 §13 用例对照（步骤归属评估）

设计说明 `docs/design/design-v3.md` 第十三节「步骤归属评估」的 §13 用例（原定稿 35 条，实现后补到 45 条），逐条对到验证方式。测试源码里只有一部分用注释标了用例编号，完整的对照以下表为准。
规则：**脚本能验证的必须有自动化测试**；要靠模型或用户判断的，如实标成"演练"。

| 验证方式 | 用例编号 |
|---|---|
| `skill-eval.mjs`：落盘前校验 | #6 没评估行 / 没写 `from`；#7 骨架实例化的卡；#8 旧步骤的 `from` 指向别的 skill、这次没动；#15（落盘前一半）；#23 调了顺序算改动过；#29「这次不评估」的卡加步骤会被拦，要求先重评；#30「本卡不再评估」的卡，用户点名后放行；#33 无 skill 可评 |
| `skill-eval.mjs`：落盘后三项核对 | #9 没记录只告警；#10 结构变了指纹不一致（指纹被截短也算）；#11 只改文案也算；#13 失败后重试成功告警消除；#14 `from` 不在清单；#15（落盘后一半）；#25 结论表丢失；#26 跳过的卡不告警"不完整"；#27 只有失败行、动作段不是恰好「skill 评估」，都算没做完 |
| `skill-eval.mjs`：指纹 | #10、#11；#12（勾选、放弃一个失败步骤、只改「下一步」和 Resume 里的状态都不算）；#23（调了顺序算） |
| `skill-eval.mjs`：位置告警 | #19、#20 |
| `skill-eval.mjs`：恢复包与暂存 | #17（已有卡的 `.handoff/`、开卡的 `.drafts/` 各一例）；#26、#28 的恢复摘要提示行 |
| `skill-eval.mjs`：对账 | #13 评估派发不挡当前步骤的执行委派 |
| 其他脚本 | #18（`run.mjs`：父勾子未勾被拦）；#34（`entry-evidence.mjs`、`skill-eval.mjs`）；#35（`entry-evidence.mjs` 的断言反转是自动化；存量告警不新增那一半靠全量 `check` 手工核对） |
| 只能演练（真实演练 + 盲判包） | #1 真实案例回放；#2 做完的卡补评出差异清单； #3 代码评审判展开；#4、#5 已有卡补阶段的整合；#16 "不确定"由用户裁定；#21、#22 新步骤重判、任务级重判；#24 说明变了重判；#31 关单时的提示；#32 没有引用片段的结论拒收；以及 #28 的"问一次" |

### 审计与复审查出后新增的核对（不在定稿 §13 里）

2026-11-25 的方法论审计（`tasks/step-skill-evaluation/audit-report.md`）与独立复审查出一批问题，修复后多出这些核对，都在 `tests/skill-eval.mjs`；其中七处的行为也进了盲判包（25–31 号）。

| 核对 | 盲判包 |
|---|---|
| 记录里的指纹必须是完整的 12 位，截短的不算一致 | 26 号 |
| 已勾的步骤不得改动：还在、`from` 没变、原有步骤之间的先后关系不变、后面的原有步骤都还能走到（允许在后面插新步骤；返工和标了跳过的新阶段步骤不误拦） | 28、30、31 号 |
| 最新评估行是「跳过（用户决定）」而这次新增或改动了步骤，落盘前校验不通过 | 29 号 |
| 用户点名的 skill 要补进结论表清单（落盘前校验给一行提示） | — |
| 落盘前校验的返回值带出结构告警（如位置告警），命令行一并打印 | — |
| 评估行的动作段须恰好是「skill 评估」 | 27 号 |
| 骨架实例化的卡，恢复摘要不再误报"找不到 skill" | 25 号 |
| 展开或实例化的收据：`check` 提醒、落盘前校验提示（都不拦） | — |
| `.handoff/` 的暂存提示说明可能是委派证据 | — |
| `fingerprint` 命令、证据写在执行史、问题卡模板的 `from` | — |

## 不在自动化范围（诚实标注）

- **单写者违规检测**（"是谁写的"需要钩子/版本分析，P2）；
- 正文语义门禁：节序、标题与总账同文、parent/blocked-by 存在性（规则约束，脚本只覆盖结构子集）；
- 真实 LLM 判断力/话术/真实 token 成本；插件 UI 的**视觉验收**仍需在 DSH 里人眼确认
  （host 解析与 client 纯函数已有包内自检，但插槽渲染/主题对比度/交互手感不属于 Node 测试范围）。
- **需要捕获子进程输出的测试**（`integration-patch.mjs`、`cli-symlink.mjs`）：在禁止子进程管道的受限会话里跑不起来
  （表现为 `status=null`），要在普通会话里跑；`npm test`、`npm run typecheck` 在同类会话里可能没有真正执行却返回 0，
  这时改用上面列出的 `tsc` 命令和各个测试脚本直接跑。
