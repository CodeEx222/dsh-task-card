# M1 验收标准（场景夹具 + 代码化断言）

> 目的：把"用户会怎么用"写成**可执行验收标准**。由独立 agent 在无上下文条件下复跑。
> 夹具目录：`examples/scenarios/<编号>-<名称>/`（自包含、只读）。
> 运行：`node tests/scenario-suite.mjs`（`--filter 03` 只跑某场景；**filter 未命中 = 失败**）。

## 全局判据

1. **正例必须过**；**反例必须红**（故意违规输入必须被拒，不得静默通过）；
2. 夹具自包含、互不依赖；示例数据/包源码只读。各套件在系统临时目录的副本上执行破坏性操作；场景套件对 `examples/scenarios/` 做测试前后指纹校验（`--filter` 时跳过指纹）；
3. 断言不依赖随机/时间/机器路径；同一提交任意机器复跑结果一致；
4. **零断言视为失败**（`--filter` 未命中 → exit 2）。

## 退出判据（M1 关单前必须同时满足）

> 表中的 139 项是 M1 关单时的历史基线；当前回归套件数量以 `tests/README.md` 为准。

| # | 判据 | 命令 | 期望 |
|---|---|---|---|
| 1 | 机制正反例 | `node tests/run.mjs` | **139 PASS / 0 FAIL** |
| 2 | 场景验收 | `node tests/scenario-suite.mjs` | **55 PASS / 0 FAIL** |
| 3 | 解耦三题 | `node tests/decouple.mjs` | **13 PASS / 0 FAIL**（含"删除了几个 flow.yaml"与"核心文件集非空"前置断言） |
| 4 | 引用一致性 | `node tests/consistency.mjs` | **35 PASS / 0 FAIL** |
| 5 | 哈希向量 | `node packages/skill/bin/instantiate-skeleton.mjs test` | T1–T3 全 PASS |
| 6 | 安装器冒烟 | 临时项目 `--target agents --project <tmp>` | `.agents/skills/task-card/` 含 SKILL.md + 6 refs + 6 templates + config，`name: task-card` |
| 7 | 自举卡自身 | `check tasks/task-card-m1/task.md` | PASS（结构）；**A\* 是否都有证据需人读**——脚本不校验验收证据，只看结构 |
| 8 | 钉版 commit | 复跑记录注明 commit hash | 人工填写（见验证记录）；**不允许用"未记录 hash 的通过"关单** |
| 9 | 盲判（裁判独立） | `node tests/blind/build.mjs` 生成盲判包，交未见代码的独立 agent | **13/13 PASS**（记录在任务卡验证记录；包内只有契约+输入+实际输出） |

**任一不满足 → 不关单。** 修规则/夹具，禁止只改断言。

## 场景验收标准

### 01-adhoc-dictation（口述流程新建任务）
- **Given** 用户口述三步流程、未提供流程 skill
- **When** 开卡
- **Then** 结构校验通过（id=目录名、日期、无 type/workflow）；3 个 `from: task` 节点且无 `source`；验收 `A1..An`（≥2）；总账 1 行、★ 唯一
- **说明**：结构校验对"无 steps"按 **legacy** 放行是设计；"新卡必须有 steps"是门禁规则（`gate-rules.md` §1），不在结构校验内——套件用门禁口径断言，不伪装成结构校验

### 02-skill-workflow（使用已有流程 skill）
- **Given** `flow-simple` skill + 已钉版骨架
- **When** 实例化开卡
- **Then** 来源 = `flow-simple@f8193d3a3334`；2 节点且 `from: flow-simple`；卡 steps 与实例逐字段一致（此后只读实例）

### 03-complex-flow（分支 + 循环 + 重试 + 失败出口）
- **Given** `flow-complex` 骨架；参数 `files=[item-01,item-02]`；决策 `D1=无基线`
- **Then** 实例：9 节点、`S3.skip=D1`、`iter: 0/2`、`retry: 0/2`
- **推进矩阵**：S1→S2→S4（跳过 S3）→S5→S6；fail×2 → S9；S9→S8→`end`（字符串哨兵）
- **Must fail** fail 非 current 节点必须拒绝

### 04-multi-task-graph（父子 + 阻塞 + 解阻塞）
- **Given** 父任务派生 A/B/C；A blocked-by B；C 外部阻塞
- **Then** 生产函数 `nextCandidates` = root（★）→ feat-b；A/C 不进候选；
  B 关单后 A **不自动**进候选，显式解除后才进；parent/spawns 双向一致；依赖图无环；
  排序规则 ★ → priority → updated（合成用例覆盖，不靠夹具字面量）

### 05-recovery-drift（恢复对账）
- **Given** S1 已勾无证据、S2 为 current 且有产物
- **Then** R3（S1 告警）、R2（S2 可补记）、S2 不报 R1；
  R4：委派无回执 → 禁重派；R1 只针对 current 节点

### 06-delegation（委派四分支）
- **Given** brief + completed/partial/failed/input_required 四类回执
- **Then** `validateBrief` 通过、缺 scope 必须红；四类回执校验通过、身份错配拒收；
  生产函数 `applyReceipt`：completed→勾选并走 pass 出口；failed→retry+1；partial→停留且给出 remaining[0]；input_required→停留并给出问题；错配回执 ok=false

### 07-legacy-config（旧卡 + 配置覆盖 + 无 git）
- **Then** legacy 卡识别且不报错；场景根 cwd 配置生效且为**非默认** `tasksDir=board`；无配置目录解析为默认 `tasks/`；仓库演示配置可解析（无块引用语法）

## 诚实边界

- 规则级验收，不含真实 LLM 判断力/话术/真实 token 成本；
- **单写者违规检测**、正文语义门禁（节序/标题同文/依赖存在性）尚**无自动化检测**，属规则约束（见 `tests/README.md`「不在自动化范围」）；
- 场景覆盖常见路径，不是穷举；真实项目抽样为可选复验。
