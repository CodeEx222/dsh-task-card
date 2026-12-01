# 任务卡 × Agent Team 融合调研（2026-11-16）

> **状态**：调研/讨论稿，未拍板。本文只负责把事实、边界和候选方案讲清楚；是否实施、按哪个阶段实施，由后续决策确定。
> **范围**：①DSH 原生 Agent Team（现状）；②DSH Super-agent（未来方向，研究原型）；③本仓库的任务卡与只读插件；④业界共识与成熟方案；⑤网上同类插件；⑥融合建议。
> **证据分级**（沿用项目纪律）：
> - **L1**：本机可核验的源码/官方文档（DSH 0.2.2-rc.3 安装包内 `dsh-agent-team`、`dsh-tool-agent-team`、`dsh-client-ui-agent-team`、DSH 内置文档；本仓库代码）。
> - **L2**：同行评审论文或一线厂商工程文档（NeurIPS、Anthropic、Cognition 等）。
> - **L3**：社区插件 README/设计文档，**作者自述，未安装实测**。
> - **L4**：本文的推断或未验证假设，明确标注。
>
> **一句话结论**：可以融合，但只能**分层融合**——任务卡是账本（git、跨会话、人所有），Agent Team 是会话内执行现场，插件是账本的只读投影。数据层不合并、不双向同步；融合发生在“协议（skill）+ 格式（并行步骤）+ 只读 UI”三层。

---

## 1. 结论摘要

1. **Agent Team 不是账本，也不该被当成账本。** 它提供的是会话内的共享任务板、成员通信和并行执行能力；任务模型只有 subject/description/status/owner/blockedBy/writeScopes，没有验收、决策、证据、执行史，且数据不跨会话。
2. **任务卡与 Agent Team 的关系是“账本 ↔ 执行现场”。** 一个任务卡的某一步可以拆成多条 team 任务并行执行；但 team 任务的 `completed` 只是回执，不是卡步骤的 `done`。
3. **插件应保持只读。** 它不写任务状态、不写 Team 板、不派工、不记账；最多做“只读聚合”——在一个面板里同时看到账本与当前会话的执行切片。
4. **同卡步骤并行值得做，但必须先补格式。** 当前任务卡步骤是“单链 + 分支 + 循环”，没有并行/汇合语义；Team 的 `blockedBy` 是依赖图。直接让 agent 在 skill 层“自己拆并行”会失控（业界无成熟方案）。
5. **防漂移/防幻觉不靠 Team。** Team 提供隔离容器；账本提供标尺（目标/非目标/验收/证据）；真正的机制是“任务书结构化 + 独立验证 + 执行者不记账”。插件只能让不一致更早被看见。
6. **推进顺序建议**：P0 协议（零插件改动）→ 真实项目试点 → 再决定 P1 格式扩展与 P2 只读 UI。不要先动契约。

---

## 2. 对象一：DSH 原生 Agent Team（现状）

### 2.1 它是什么

一个 root 会话及其整棵子代理树构成一个团队，共享一块任务板：

- 成员通过标准 `subagent` / `subagent_fork` 创建，通过 `send_message`、`list_agents`、`wait_agent` 通信与等待；
- 任务板支持 create / claim / complete / release / reopen / delete / reassign，带版本号校验（乐观锁）与 `blockedBy` 依赖；
- 成员共享同一个工作目录与文件系统；`writeScopes` 只是“重叠警告”，不是锁；
- 数据存在 root 会话的 Session 日志中，投影为 `agentTeam` 客户端视图；Web UI 在会话头部的子代理面板底部只读展示任务；
- 新会话默认关闭 Team 模式，需在根会话的模型菜单中开启；关闭后保留任务与子代理。

证据：L1（本机 `dsh-agent-team` / `dsh-tool-agent-team` / `dsh-client-ui-agent-team` 的 README 与源码；DSH 内置 `docs/subsystems/` 文档）。

### 2.2 它解决什么实际问题

用反例说明：

- **没有 Team**：Lead 派 3 个子代理分别改前端、后端、测试。Lead 只能靠自己的对话上下文记住“谁在做什么、做到哪、B 是不是在等 A 的接口”。子代理之间不能直接协调，任何信息都要经过 Lead；上下文被压缩或会话中断后，这些状态就丢了。
- **有 Team**：三件事变成任务板上的三行，任何成员可读；B 可以声明依赖 A；谁认领、谁完成板上可见；A 卡住时 Lead 可直接重派。

**它解决的是：一次会话内、多个 agent 并行工作时的状态可见性与协调成本。**

### 2.3 它的边界

| 边界 | 表现 | 影响 |
|---|---|---|
| 会话树内 | 一个 root 会话一个团队；不能跨会话/跨项目；不能联系其他团队 | 换会话就是新团队，不是项目资产 |
| 默认关闭 | 新会话默认 off | 依赖 Team 的功能必须有降级路径 |
| 不隔离目录 | 共享 checkout；`writeScopes` 仅警告 | 并行写同文件仍会冲突 |
| 不自动释放 owner | 成员空闲/中断/退出，任务 owner 不变 | 需 Lead 手动重派 |
| 冷成员不恢复 | 通知只到活跃本地成员；不自动唤醒 | 长任务容易“人还在板上，人已经没了” |
| 任务模型很轻 | 无验收、无证据、无决策、无执行史 | 不能当交付账本 |
| 不是监管层 | 无审批、门禁、token 预算、看板（官方 UI 只读） | 质量与验收要另建 |

### 2.4 适合 / 不适合

- **适合**：一次会话内、拆得开的并行工作（前端/后端/测试；实现/审阅/复测）。
- **不适合**：跨会话/跨天/跨人的长期跟踪；需要验收门禁的正式交付；需要严格文件隔离的并行写；需要“谁批准了什么”的审计。

---

## 3. 对象二：Super-agent（未来方向，研究原型）

### 3.1 它是什么

**它不是 DSH 的内置功能，也不等同于 Agent Team。** 它是 DeepSeek Harness 团队 2026-10-31 公开的架构探索（《Super-agent 设计探索：迈向更自主的 Agent 系统》）与开源研究原型 `dsh-superagent-prototype`。官方明确：**research prototype，不是正式产品，部分设计未实现。**

形态：一个常驻的编码 agent，监听外部事件源（GitHub、飞书等），有人提需求时：

1. 由 Router 决定接不接（Policy：谁能提、准入规则）；
2. 接单后创建 **Ticket**（带 **Mandate** 授权：策略版本/范围/强度）；
3. 派给独立的 Worker 会话/目录执行（Assignment）；
4. 结果通过 Channel 回到原对话；
5. 人只在“必须做决定”时被打扰（注意力闸门）。

关键概念的白话翻译：

| 概念 | 白话 | 最像我们什么 |
|---|---|---|
| Trigger | 外部发生的一件事（Issue、消息、CI 失败） | 触发源 |
| Ticket | 一张获授权的工作单 | **最像任务卡** |
| Mandate | 为什么可以干、能干到哪 | 任务卡没有的授权模型 |
| Eval | 接不接单的判断 | 无对应物 |
| Assignment | 派给哪个执行器 | 委派 |
| Report | 回执（progress/waiting/ready/blocked/failed/dropped） | 很像 receipt |

### 3.2 它解决什么实际问题

核心判断（L2，官方文章）：**模型做单个任务已不太需要人；瓶颈变成人的注意力。**

- 一个人通常只能同时跟进 3–5 个活跃会话；
- 现有扩展（CLI/MCP/连接器）仍受“单会话同步阻塞、多任务上下文混乱、设备离线即停”限制；
- Super-agent 用双层架构（Router/Worker）、事件驱动、异步多信道、存算分离、外部 Watchdog，把“会话管理与上下文同步”从人手里拿走。

官方实验数据（L2，作者自述）：同一批任务，单会话方案 p95 约 29.5 分钟，Super-agent 约 15.7 分钟（代价是更多 token）。

### 3.3 它的边界

- 研究原型，不保证稳定与生产可用；
- 原型只接一个 GitHub 仓库（可选飞书），不是通用个人助手；
- 有授权模型（allowed list、Mandate、两层 Eval），不是“谁说话都接”；
- 部分设计列为未来方向（云端无状态、端侧 daemon、任务级 Watchdog、跨月记忆等）；
- Ticket 有自己的生命周期，不跟随 DSH 会话；
- 成本更高（拿 token 换时间与稳定性）。

### 3.4 与 Agent Team 的关系

```
Super-agent（调度层，未来）
  Router / Trigger / Ticket / Mandate / Eval / Watchdog
        │ Assignment
        ▼
  独立 Worker 会话（执行层）
        │ 会话内可再组队
        ▼
  Agent Team（协作层，现状）
        root 会话 + 子代理树 + 共享任务板
```

- Team 解决“一棵树里怎么分工”；Super-agent 解决“很多棵树怎么调度、谁批准、人怎么验收”。
- Super-agent 的 Worker 可以是普通会话，也可以是开了 Team 的会话——**这一层原型是否支持，本文未验证（L4）**。
- Team 不会自动变成 Super-agent：缺跨会话、触发器、授权、持久看板、Watchdog。

---

## 4. 对象三：任务卡与只读插件（本仓库）

### 4.1 插件是什么

**dsh-task-card 插件 = 账本的“只读投影 + 人的操作入口”。** 它由三部分组成：

| 层 | 做什么 | 写不写数据 |
|---|---|---|
| Host（Node） | 只读解析 `tasks/`；6 条 HTTP 路由（快照/刷新/单卡原文/文件树/设置读写）；`apply()` 注册内置 `task-card` skill | 只有“保存设置”写 `task-card.config.yml`；任务数据永远只读 |
| Client（React） | 右栏「任务卡」tab：集合页、详情、筛选、分页、流程地图、告警、设置 | 不写任务状态 |
| Bundle | `cordis.patch.yml` 插入插件行；`package.json` 声明 web client | — |

它**没有注册任何模型工具**。agent 用任务卡靠 skill + 读文件，不靠插件。

### 4.2 它解决什么实际问题

1. **可见性**：不用翻文件，一眼看到项目任务全貌、焦点任务、阻塞、未注册卡。
2. **降低人机信息不对称**：agent 写的账本结构完整但阅读成本高；插件把它变成可扫视的界面（进度环、流程地图、告警条）。
3. **账本自洽告警**：卡与总账漂移、坏文件、数据目录缺失 → 只读告警，不自动修。
4. **低摩擦发起**：继续/执行/重开/新建任务，生成 prompt 草稿或新会话，不替 agent 记账。
5. **可移植性**：没插件也能用 skill；插件坏了不影响账本。

### 4.3 它的边界

- 不写任务状态（红线）；不注册模型工具；不调度会话/团队；不验证回执；不做审批/门禁；不做跨会话调度。
- 只解析项目根 `tasks/`，不读 git 历史、不读会话日志；未知值保留原文 + 诊断，不猜。
- 只在 web 载体激活（依赖 `webServer`）；宿主没有 `webServer` 时不激活、不报错。
- 设置写配置文件是唯一写场景，且写的是插件配置，不是任务数据。
- 失败边界：没 `skills` 服务 → skill 跳过、看板照常；插槽/服务名变化 → 入口不出现但不抛错；读盘失败 → 进 diagnostics。

### 4.4 在分层结构里的位置

```
人
 ↑ 看 / 发起（插件：只读投影 + 操作入口）
账本：任务卡文件 + skill 规则（唯一权威）
 ↑ 执行
Agent Team：会话内共享任务板 + 子代理（执行现场）
 ↑ 调度
Super-agent：跨会话 Router/Worker（未来方向）
```

插件只站在“人 ↔ 账本”这一层，不跨越到执行层和调度层。它与 Team 面板的区别：**插件是项目级账本视图（跨会话），Team 面板是会话级执行视图**。

---

## 5. 业界共识与成熟方案

### 5.1 共识 1：多 agent 失败的主因是结构问题

NeurIPS 2025 Spotlight 论文《Why Do Multi-Agent LLM Systems Fail?》建立 MAST 分类法：**1600+ 条轨迹、7 个框架、14 种失败模式，归为 3 大类**：

1. 系统设计问题（违反任务规范、步骤重复、不知道何时终止等）；
2. **Agent 间不对齐**（信息隐瞒、忽略他人输入、推理与行动不一致等）；
3. **任务验证**（验证不完整、验证错误、过早结束等）。

论文结论：失败常源于系统设计，而非单纯模型能力，需要结构层面的重新设计。

来源：<https://arxiv.org/abs/2503.13657>（L2）

### 5.2 共识 2：上下文隔离是双刃剑

- **Anthropic**（多 agent 研究系统）：收益来自“子代理独立上下文 + 并行探索 + 信息压缩”；代价是约 **15 倍 token**；并明确说“**大多数编码任务真正可并行的部分比研究任务少**”，且 agent 间实时协调/委派尚不成熟。（L2，<https://www.anthropic.com/engineering/multi-agent-research-system>）
- **Cognition**（Devin 团队）：主张“别建多 agent”。两条原则：**共享上下文**（share context）；**行动包含隐含决策**（actions carry implicit decisions）——子代理各自做的隐含选择会冲突，合并时已晚。（L2，<https://cognition.com/blog/dont-build-multi-agents>）

合起来的共识：**任务可分解、子任务独立 → 多 agent 有收益；任务强耦合、共享隐含决策 → 多 agent 脆弱。** 不是“多 agent 好/坏”，而是“任务属于哪种”。

### 5.3 共识 3：信息隔离 ≠ 安全边界，也 ≠ 对齐

社区已有成熟模式条目“Sub-Agent Isolation”，并明确拆开三个概念：

- **上下文隔离**：子代理有自己的 token 预算与对话历史；
- **权限隔离**：子代理只能拿一部分工具；
- **进程/沙箱隔离**：独立进程、文件系统、网络策略。

三者互不替代。上下文隔离只解决“污染与预算”，不解决“子代理被它读到的内容带偏”；子代理返回的 Result 仍要按不可信数据校验。（L2/L3，<https://github.com/mjmirza/patterns/blob/main/patterns/17-ai-agentic/sub-agent-isolation.md>）

### 5.4 共识 4：幻觉在多 agent 中会传播/放大

有研究用“幻觉再生数”（类似传染病的 R0）衡量传播：干净条件下衰减，但 judge 被污染或错误被播种时，传播会越过临界点、自我维持。（L2 预印本，<https://arxiv.org/html/2606.07941v1>）

含义：**一个成员跑偏 → 通过消息/任务板传给其他成员 → 大家一起错** 是真实失败路径。所以“成员之间只传事实/证据，不传判断”不是洁癖，是阻断传播。

### 5.5 共识 5：目标漂移是已知现象，但没有产品化检测

研究把“漂移”定义为 agent 行为与早先承诺之间的非预期累积偏离，细分为目标漂移（目标被替换/稀释/收窄）等，并提出 Goal Persistence Score 等指标；另有工作把多 agent 长期协作中的类似现象称为 coordination drift。（L2，<https://zenodo.org/records/19810869>、<https://neurips.cc/virtual/2026/loc/sydney/169864>）

**没有开箱即用的“防漂移产品”；有的是指标 + 结构约束**（任务书明确、每步验收、状态外部化、定期对账）。

### 5.6 成熟方案分档

| 档位 | 方案 | 现状 |
|---|---|---|
| **A 成熟可直接用** | 子代理隔离 + 结构化 Result；任务书四要素（目标/输出格式/工具边界/任务边界）；独立验证 / LLM-as-judge；上下文外部化与压缩；结果走文件系统减少“传话” | 一线厂商实践 + 社区模式（L2/L3） |
| **B 半成熟** | DAG + fan-out/join/barrier；map-reduce 式拆分；角色分工（planner/executor/reviewer） | 工作流引擎成熟，但“哪些步骤可安全并行”仍靠规则/人 |
| **C 不成熟** | 自动检测目标漂移；跨 agent 上下文传递的通用解；集体幻觉的通用防御；“隔离 vs 共享”的自动权衡 | 研究阶段 |

---

## 6. 网上同类插件解析

> 以下均为 **L3（作者自述，未安装实测）**；各插件适配的 DSH 版本不同，结论需按版本复核。

### 6.1 五个插件逐个看

#### ① `dsh-agent-team-workflow`（NanQiaoMi）——治理层 + 看板

- 在原生 Agent Teams 之上加治理：注入式工作流（plan → 并行执行 → 互评 → 门禁 → 收敛）、评审轮次状态机、写范围纪律、证据强制。
- **账本**：自己的黑板文件 `.agentteam/teams/<teamId>/state.json`；**权威是黑板，不是原生任务板**。
- **原生 Team 的用法**：只当传输层（spawn、消息、wait、原生任务板）；收敛必须过 `team_flow_gate`。
- **验收**：六类门禁 + Lead finalize；批准型评审必须声明“检查了哪些证据”。
- **UI**：会话级 `conversation.view`「团队看板」，**只读**，轮询黑板 + 原生 roster。
- **隔离**：写范围纪律（advisory），后续版本加 worktree。

#### ② `dsh-superagent`（oxmumu3）——任务卡 + 一键派工 + 人验收

- 左侧栏任务看板：说“记一下：…”，卡片进侧栏；点「开始」才派独立执行会话；做完回板等验收。
- **账本**：插件自己的本地任务台账（卸载不删）。
- **写状态**：人建卡；执行会话回报结果、验收清单、证据；人点「验收」或打回。默认观察档只记录、不自动开工。
- **验收**：人；验收要求可存成“规矩”复用。
- **与原生 Team**：明确说“不是官方 Team 的替代品”，也不依赖它。

#### ③ `dsh-super-agent`（aowind）——Router/Worker 双层 + 控制台

- 把 Super-agent 论文架构落到 DSH：Router 只决策，Worker 每张工单一个独立会话 + 独立 git worktree；两级准入、线程订阅、看门狗、注意力闸门。
- **账本**：插件自己的持久化（ticket 状态）。
- **验收**：默认 observe；accept 模式才执行；最后验收仍需人（默认不自动合并）。
- **隔离**：每工单 worktree + 分支；跨仓库并行。
- **UI**：左侧栏控制台。

#### ④ `dsh-taskboard`（cloader，npm）——Agent-first 任务板

- 人在看板建卡，agent 通过 `taskboard_*` 工具认领/执行，人验收；10 个 agent 工具 + 代码级协议闸；可选 per-task worktree；SSE 实时看板；手动或 cron 执行。
- **账本**：host-authoritative（插件自己的宿主账本），不是 git 文件。
- **写状态**：agent 通过工具写，但**协议闸把“最终完成”留给人**（详见 §6.2）。
- **验收**：人（✓ 完成 / ✗ 退回附原因）；DoD 验收清单由 agent 勾选并附证据，人复核。

#### ⑤ `dsh-team`（huxint）——自建团队 + 共享任务 + 团队 UI

- `/agent-teams <目标>` 拉起有名字、有记忆的团队；共享任务列表、成员邮箱、共享黑板、实时团队 UI。
- **账本**：团队自己的共享任务列表（**主会话记账，队友通过汇报交付结果**）+ 共享工作区笔记。
- **隔离**：无 worktree；有轮数/消息上限等安全边界。
- **与原生 Team**：不用原生 Agent Team，在 `ctx.subagents` 上自建团队。

### 6.2 深挖 A：`dsh-taskboard` 的“协议闸”怎么做

它的目标：**agent 能做大部分状态流转，但永远不能自己说“完成”。**

四层机制（L1 源码片段）：

1. **状态机分层**：`todo → in_progress → in_review → done`。agent 的“我干完了”只能到 `in_review`；`done` 属于人的确认动作。
2. **提示词契约 + 测试锁定**：协议文本注入每个 agent 的系统提示，明确“你永远不能把任务移到 done；清单全勾也不等于完成”；回归测试锁定这些纪律句子，改文本不改测试就红。
3. **工具层校验**：`update` 不允许 agent 改 `model` / `execution` 字段；认领要带 `ifVersion`（乐观锁），冲突只允许重试一次；被他人持有时不能抢；跨项目不能认领（除非显式允许关联根）；`backlog` 视为未授权。
4. **`waitingForHuman` 与 `blocked` 正交**：独立标记“在等人”；三态（true/false/自动推断），**显式 false 永远覆盖推断**；`done`/`archived`/`canceled` 一律不等待；原因只写“需要什么操作”，不写凭据。

**它为什么能成立**：它拥有账本（host 存储），状态机、CAS、字段权限、项目边界都能在写入路径强制。
**我们不能照搬实现**（我们账本是 git 文件、插件只读），但可以借语义：
- agent 只能到 `in_review` ≈ 执行者只交 receipt；
- 清单全勾 ≠ done ≈ 验收项完成不等于关单；
- `waitingForHuman` ≈ `blockedReason` 分类（可选）；
- 协议文本 + 测试锁定 ≈ skill 文本 + 盲判用例。

### 6.3 深挖 B：`dsh-agent-team-workflow` 的门禁模型

它的协议文档（L1/L3）把“机械治理”拆成五段：

1. **准入四项**（组队前必须同时成立）：
   - 任务可拆成 2+ 个互不依赖或依赖清晰的子任务；
   - 子任务之间有**独占写范围**或只读；
   - 每个子任务有**可第三方验证的 DoD**（能被命令/文件/引用核查）；
   - 交付价值足以覆盖多智能体成本（量级 7×–15×）。
2. **计划期硬校验**：每个工作项必须有“独占写范围 + 可验收交付物 + 唯一 owner + 非空 DoD”；同一波次写范围不得重叠；依赖无环；拒绝自审；owner 不能是 Lead；规模有上限。
3. **报告与评审**：报告硬要求“至少一条真实命令 + 整数退出码”，files 相对工作区；非批准评审至少一条 finding（落 file/line + 具体断言）；**批准型评审必须声明 `evidence_checked`**；轮次上限；blocker 被反驳自动升级；返修必须逐条 respond，不能“再交一版”绕过。
4. **门禁与收敛**：所有项批准后先 `gate` 预览失败项；处理完（补证据/复审/override 理由）再 `finalize`；**override 只在“通过 + finalize”时落盘，且 finalize 必须重传**。
5. **反模式清单**：自审、空评审、用消息代替交付、先 complete 再补证据、Lead 下场写实现、多人同文件并行、无证据“已修复”、手改黑板。

**它为什么能成立**：它拥有治理账本（黑板 JSON）+ 15 个工具，每个动作都是结构化写入 + 校验。
**我们不能照搬**：它的治理层强制组队/评审/门禁，token 成本 7–15 倍；我们只应在“值得并行”时启用，且我们的账本是 git 文件。

### 6.4 横向对照（事实层）

| 维度 | agent-team-workflow | oxmumu3 superagent | aowind super-agent | dsh-taskboard | dsh-team | **我们** |
|---|---|---|---|---|---|---|
| 账本 | 自己的黑板 JSON | 本地任务台账 | 自己的持久化 ticket | 插件 host 账本 | 自建共享任务 | **git 内 Markdown** |
| 权威归属 | 插件 | 插件 | 插件 | 插件 | 插件 | **项目文件（人所有）** |
| 谁能写任务状态 | 成员工具 + Lead 门禁 | 人 + 执行会话回报 | Router/Worker 状态机 | agent 工具 + 人验收闸 | 主会话记账 | **任务所有者（skill/人）** |
| 执行 | 原生 Team 成员 | 独立执行会话 | 独立会话 + worktree | 执行会话 + worktree/cron | 自建团队 | **不执行（生成草稿/新会话）** |
| 验收 | 六类机器门禁 + Lead | 人验收 | 人（默认不自动合并） | 人（agent 移不到 done） | 主会话/人 | **人 + 所有者验证** |
| UI | 会话级 View | 左侧栏看板 | 左侧栏控制台 | 侧栏 + SSE | 团队 UI + 页签 | **右栏 tab** |
| 与原生 Team | 叠加（治理层） | 不用 | 不用 | 不用 | 不用 | 不耦合 |
| 隔离 | 写范围（advisory） | 同目录并发策略 | worktree | worktree | 无 | 无（只读视图） |
| 默认姿态 | 需 Lead 启动 | observe（只记录） | observe | 人启动 | 人触发 | 只读 |

### 6.5 从生态得到的五个事实

1. **没有任何一个插件把原生 Team 任务板当权威账本。** 治理型用它做镜像，其他自建账本或不用。
2. **“能派活”的插件全部保留人工验收闸**（人验收 / agent 移不到 done / 默认不自动合并 / 门禁 finalize）。
3. **并行落地都绕不开隔离**：worktree 是主流；原生 Team 只有共享 cwd + advisory 写范围。
4. **看板全部只读**：不写状态是共同选择。
5. **它们的任务模型都比原生 team_task 重**：DoD、写范围、评审轮次、证据、前置、模板。

---

## 7. 最终对照

### 7.1 角色对照

| 角色 | 任务卡（我们） | Agent Team | Super-agent（未来） | 生态插件 |
|---|---|---|---|---|
| 账本 | **git 内 Markdown（唯一权威）** | 会话日志（不是账本） | Ticket（持久，插件所有） | 插件存储/黑板（插件所有） |
| 执行 | 不执行（生成草稿/新会话） | 会话内子代理树 | 独立 Worker 会话 + worktree | 独立会话 + worktree |
| 验证 | **所有者独立验证 + 人验收** | 无内置验证 | 人 + 门禁 | 人验收/门禁 |
| 隔离 | 无（只读视图） | 上下文隔离强、文件隔离弱 | worktree 物理隔离 | worktree 主流 |
| UI | 右栏只读投影 | 会话头部只读板 | 控制台 | 侧栏/看板 |
| 权威归属 | **项目文件** | 会话 | 插件 | 插件 |

### 7.2 生态路线对照

| 路线 | 代表 | 账本归属 | 与我们的关系 |
|---|---|---|---|
| A 插件即账本+派工 | dsh-taskboard、oxmumu3 superagent、aowind super-agent | 插件 | 冲突：我们不允许插件写状态 |
| B 插件即治理层 | dsh-agent-team-workflow | 插件黑板（原生 Team 仅作执行镜像） | **可借鉴**：原生 Team 不承载权威；门禁/证据模型 |
| C 插件即团队平台 | dsh-team | 插件 | 可借鉴：Lead 记账、队友只汇报 |
| **D 插件即只读投影** | **我们** | **git 文件** | 保持 |

### 7.3 关键判断

- **我们走 D 不是保守，而是由“账本在 git、人所有”决定的。** 只要账本权威在文件，插件就不能写状态；否则等于制造第二真相。
- **D 路线不是“不能融合”，而是“融合在别处”**：融合发生在 skill 协议（执行映射）、任务卡格式（并行语义）、插件只读聚合（可见性）。
- **生态的三条事实支持这个判断**：没人把 Team 板当账本；所有人都保留人工验收；看板都只读。

---

## 8. 建议方案

### 8.1 P0：协议层（最高杠杆，零插件改动）

**目标：让“可并行步骤 → Team 执行 → 账本记账”有可遵守的机械规则。**

1. **任务书结构化**：派给 Team 的每个任务必须带——目标一句话、**非目标**、验收证据形态、允许写范围、失败判据。
2. **team 任务 subject 固定前缀**：`[task:<卡id>#<步骤id>] <标题>`——UI 关联与机械校验的锚点。
3. **单写者纪律显式化**：`team_task_update(complete)` 只是回执，不等于卡步骤 done；卡只由所有者写。
4. **消息纪律**：成员之间只传事实/证据，不传判断/指令；跨分支问题交回 Lead 中转。
5. **默认隔离策略**：并行执行默认 `subagent`（fresh）；`subagent_fork` 只用于必须继承上下文的场景，且 fork 前先清理父上下文的错误假设。
6. **对账扩展**：R6“team 任务完成但卡步骤未记账”（同会话内）；R7“卡有委派行但 team 板无对应任务”。跨会话仍走 R4。
7. **反模式清单**：自审、空评审、用消息代替交付、先勾选再补证据、多人同文件并行、无证据“已修复”。
8. **试点**：用真实卡选 2 个写范围不相交的步骤，手工按规则跑一遍，记录 token/时间/失败模式。

### 8.2 P1：格式层（条件触发：P0 试点证明并行有收益）

**任务卡步骤格式扩展（契约 v3），最小设计：**

```yaml
- id: S2
  type: parallel
  body: [S2a, S2b]        # 并行分支
  join: S3                 # 汇合目标（所有分支完成后才可进入）
  failure: all_or_nothing  # 第一版只支持全有或全无
```

**并行安全判据（硬规则，写进校验，不靠 agent 判断）：**

1. 组内各分支 `scope` 两两不相交（没声明 scope 不许并行）；
2. 每个分支有独立验收证据；
3. 组内不允许嵌套 decision/loop（第一版限制）；
4. 失败策略显式声明。

**记账位置**：并行组容器记录“启动/收敛”各一行执行史；各分支各自记录；**join 处由所有者验证后统一勾选**。

**兼容**：没有 `parallel` 节点 = 现有顺序模式；旧卡零迁移。

### 8.3 P2：插件层（只读聚合，可选）

- 任务卡右栏面板增加“本会话团队任务”折叠区：读 `agentTeam` 投影，按 `[task:<id>#<step>]` 匹配卡/步骤，显示状态与 owner；未匹配显示“未关联”；`team.enabled=false` 整块隐藏；子会话显示“当前会话不是团队根”。
- **不提供任何写/派工按钮**；最多提供“打开子代理会话”的只读跳转。
- 失败边界：projection key / slot 名随 DSH rc 变化 → fail-soft 隐藏。

### 8.4 明确不做（红线）

| 不做 | 原因 |
|---|---|
| 插件写 Team 任务板 | Team 服务要求 live Agent 身份；越权；生态无人这么做 |
| 插件写卡状态 / 替 agent 记账 | 违反单写者；插件没有证据链 |
| 把 team 任务落盘成卡 | 生命周期冲突，会造“幽灵卡” |
| 把 Team 板当权威账本 | 生态里没有先例；官方也说明它不是账本 |
| 默认用 fork 做并行 | 父上下文错误假设会传播 |
| 让 agent 自己判断“哪些步骤可并行” | 没有成熟方案，必须显式声明 |

---

## 9. 同卡步骤并行的完整机制（建议稿）

以卡 `login-form` 为例：S1 接口契约 → S2 并行组（S2a 前端、S2b 后端）→ S3 测试。

1. **计划**：所有者在卡里声明 `S2: parallel { body:[S2a,S2b], join:S3, failure:all_or_nothing }`，给 S2a/S2b 写 scope（前端目录/后端目录），不相交。
2. **派工**：S1 完成后，Lead 创建两条 team 任务，subject 分别为 `[login-form#S2a] 前端校验`、`[login-form#S2b] 后端校验`；description 带任务书；指定 owner 或让成员 claim。
3. **隔离**：两个成员都是 fresh 子代理；只看到自己的任务书 + 共享 checkout；不互传判断。
4. **回收**：各自交结构化回执（改了哪些文件、命令+退出码、产物、未完成项），不回传过程。
5. **验证**：Lead 独立复跑命令/看 diff；两个都通过才勾 S2a/S2b；任一失败 → 组 blocked，join 不进入，按 retry/decision 规则处理。
6. **记账**：只由所有者写卡（执行史两行 + 勾选）；Team 板上的 `completed` 不作为卡状态依据。
7. **恢复**：会话中断后靠卡里的委派行 + 回执对账（R4/R6），Team 板作为执行现场可丢。

**关于 worktree**：生态用 worktree 解决共享 cwd 冲突，但我们的账本在 git 主工作区。建议：

- 第一版**不做 worktree**，只允许“写范围不相交”的并行；
- 将来若需要同文件并行，再引入 worktree，并坚持“**账本只在主工作区由所有者写，执行者 worktree 只读卡、产物经合并/回执回主区**”。

---

## 10. 防漂移/防幻觉机制清单

| 机制 | 现状 | 动作 |
|---|---|---|
| 任务书四要素 | brief 已有 8 字段 | P0 补“非目标 + 证据形态”的强制表述 |
| 执行者不记账 | skill 已规定 | 保持；P0 把“team complete ≠ 卡 done”写死 |
| 独立验证 | skill 已规定 | P0 明确“复跑命令/看产物”才算验证 |
| 事实锚点（执行史/决策） | 卡已有 | 并行组增加“启动/收敛”记录 |
| 隔离策略 | Team 提供 fresh/fork | P0 默认 fresh；fork 需理由 |
| 消息纪律 | 无 | P0 写进 skill：只传事实/证据，不传判断 |
| 对账兜底 | R1–R5 | P0 扩展 R6/R7 |
| 机械校验 | brief/receipt 校验已有 | P1 增加并行组校验；P2 可选工具 guard（待验证 DSH API） |

**诚实的边界**：这些机制降低“幻觉进入账本”的概率，不消除幻觉；也没有成熟方案能自动检测目标漂移。

---

## 11. 风险与失败边界

1. **格式扩展风险**：并行节点会波及解析、UI、门禁、对账；必须版本化（契约 v3），旧卡兼容。失败症状：流程地图画错 / 状态推导错 → 用盲判用例兜底。
2. **Team 默认关闭**：并行功能必须降级为顺序执行，不能报错。
3. **Team 不跨会话**：并行只适合“一次会话能跑完”的步骤；跨天长步骤不要用 Team。
4. **共享 cwd 写冲突**：第一版靠“scope 不相交”硬规则；违反时靠对账/人工发现（无技术强制）。
5. **映射靠 subject 约定**：agent 不遵守 → UI 显示“未关联” + 对账告警；后续可用工具 guard 硬化（待验证）。
6. **DSH rc 版本 API 变化**：插件融合部分必须 fail-soft，读不到就隐藏，不拖垮看板。
7. **未验证假设（L4）**：本插件右栏 tab 实际读取 `agentTeam` 投影的可用性（DSH 文档支持 session scope 提供 `useProjection`，但本插件未实测）；Super-agent 的 Worker 是否支持 Team 模式；team 任务 subject 约定在真实 agent 上的遵守率。

---

## 12. 待决策事项

1. 是否接受“任务卡步骤格式扩展（parallel 节点）”为下一个里程碑（契约 v3）？
2. 并行第一版是否限定“写范围不相交 + 全有或全无 + 不做 worktree”？
3. 是否按“P0 协议 → 试点 → 再决定 P1 格式 / P2 插件”的顺序推进？
4. 是否把本文结论合并进 `design-v3.md` 的正式设计章节，并开一张候选卡？

---

## 13. 证据来源

### 本机可核验（L1）

- DSH 0.2.2-rc.3 内置包：`@deepseek-ai/dsh-agent-team`、`@deepseek-ai/dsh-tool-agent-team`、`@deepseek-ai/dsh-client-ui-agent-team` 的 README 与源码；DSH 内置 `docs/subsystems/` 文档（session-projection、slots、sidebar-right、skills）。
- 本仓库：`packages/dsh-plugin/src/host/index.ts`、`src/shared/protocol.ts`、`src/client/index.tsx`、`packages/skill/skills/task-card/references/delegation.md`、`README.md`、`docs/design/design-v3.md`。

### 业界研究/工程文档（L2）

- MAST：<https://arxiv.org/abs/2503.13657>（NeurIPS 2025 Spotlight）
- Anthropic 多 agent 研究系统：<https://www.anthropic.com/engineering/multi-agent-research-system>
- Cognition“Don't Build Multi-Agents”：<https://cognition.com/blog/dont-build-multi-agents>
- 多 agent 集体幻觉：<https://arxiv.org/html/2606.07941v1>
- 长程漂移：<https://zenodo.org/records/19810869>
- Super-agent 原型：<https://github.com/deepseek-ai/dsh-superagent-prototype>

### 社区实现（L3，作者自述，未实测）

- Sub-Agent Isolation 模式：<https://github.com/mjmirza/patterns/blob/main/patterns/17-ai-agentic/sub-agent-isolation.md>
- `dsh-agent-team-workflow`：<https://github.com/NanQiaoMi/dsh-agent-team-workflow>
- `dsh-team`：<https://github.com/huxint/dsh-team>
- `dsh-taskboard`：<https://www.npmjs.com/package/dsh-taskboard>
- `dsh-superagent`（社区）：<https://github.com/oxmumu3/dsh-superagent>
- `dsh-super-agent`：<https://github.com/aowind/dsh-super-agent>

---

## 14. 一页速记

- **Agent Team**：会话内执行现场，不是账本；默认关闭；不隔离目录；任务模型轻。
- **Super-agent**：跨会话调度层（研究原型），Ticket 最像任务卡，但它是插件的账本，不是我们的。
- **任务卡**：git 内账本，唯一权威；插件只读。
- **业界**：隔离、任务书、独立验证、状态外部化是成熟模式；自动防漂移、通用上下文传递、并行安全判据不成熟。
- **生态**：没人把 Team 板当账本；都保留人工验收；看板都只读；并行都上 worktree。
- **我们的路**：D（只读投影）不变；融合放在协议（P0）、格式（P1）、只读 UI（P2）。
- **不做**：插件写状态/写 Team 板/把 team 任务落盘成卡/把 Team 板当权威。
