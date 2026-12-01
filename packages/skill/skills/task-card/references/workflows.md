# 工作流接入（workflows.md）

> 核心**不知道任何工作流**。本文件只讲"怎么挂、怎么实例化、怎么钉版"，不含任何具体流程。
> 格式字段以 `task-format.md` §3/§6 为准；骨架/实例化规则见 §3.7–3.9。

## 1. 三种形态

| 形态 `kind` | 流程知识在哪 | 谁推进阶段 | 典型 |
|---|---|---|---|
| `ad-hoc` | 口头约定/约定俗成 | agent 照着做 | **通常不需要 flow.yaml——步骤清单就是工作流** |
| `skill` | 一个流程 skill 的正文 | **agent 就是引擎**：读 skill → 照做 → 自己更新 `current_stage` | 项目内已存在的流程 skill |
| `defined` | YAML 定义（阶段/转移/门禁） | 项目侧适配层代码（后置） | 需要确定性引擎时 |

## 2. 绑定（`flow.yaml`，旁挂）

```yaml
workflow: <workflow-name>   # 必填
kind: skill                 # 必填：defined | skill | ad-hoc
ref: <skill-name|path|约定> # 必填
current_stage: <标签>       # 可选（粗标签，不是第二套进度）
version: 1                  # 可选（defined 形态）
gate_results: []            # 可选（推进方追加）
```

- 一任务一绑定；缺失 = **无工作流模式**（默认，全流程照常）。
- **写入者与时机**：项目适配层；无适配层时由执行该工作流的 agent 写；时机统一为**阶段步骤实例化完成之后**（此时 `current_stage` 写步骤 id 才在 `steps` 里）；**开卡阶段不写**；**task-card 只读**。
- **读法**：只把 `workflow/kind/ref/current_stage` 当**不透明标签**（交接提醒、找骨架）；除评估与实例化的那一次读取外（流程见 `gate-rules.md` §1c），不加载 ref 内容、不验证阶段、不推算、不跑门禁。

## 3. 实例化（一次性）

开卡时的步骤归属评估先于实例化：评估判某 skill 适用且是重排时，有骨架就走这里（流程见 `gate-rules.md` §1c；`from` 怎么写见契约 §3.2）。

流程见 `task-format.md` §3.7（8 步 + 输入/输出规范）。要点：

1. 哈希校验 pass 才继续（过期 → fail-closed，提示更新骨架；逃生舱 = 用户显式决策并留痕）。
2. 复制 steps → 替换 `{{占位符}}` → 钉 `decided` → 未选分支打 `skip: D#` → 初始化 `retry`/`iter` → `current = entry` → 写 `source`。
3. 覆盖检查：所有节点都必须在实例中有对应 checkbox；节点不得删除。每个 decision 必须有合法选择和原因，并把未选路径目标标记为 `skip`。`required` 仅说明工作流语义上的必走步骤，不另加“必须完成”判据；显式 `skip` 仍需有决策记录，不代表关单必须完成。
4. checkbox 文案从骨架正文**原样复制**，勾选态全 `[ ]`。
5. 执行史收据：`实例化 <workflow>@<source.hash> → S1–Sn`。
6. **此后恢复只读实例，不重读 skill**；显式重规划才重读。

没有骨架 → **prose 实例化**：读流程 skill 人工提取步骤 → **用户确认** → 收据写 `实例化 <workflow>@prose` → `required` 人工提取 → 覆盖检查不适用（在「验证记录」标注）。弱保障，不得当强保证。

### 3.1 嵌套展开（skill → skill）

任务某一步要按另一个 skill 的规范执行时，把该 skill 的步骤展开成它的子步骤。**不要求预置骨架**，卡内 `steps:` 直接写也可以。展开属于步骤变更，走 `gate-rules.md` §1c：先评估、用户确认后才落盘；已有卡上只能挂在未勾的步骤之下。

1. 读目标 skill 的对应小节：优先 `SKILL.md` 的 `## 步骤` / `## 可展开步骤`；没有就找明确指定的节。
2. 每个可独立勾选的步骤生成一个子节点：
   - id = `<父 id>.<序号>`（`S3.1`、`S3.2`…）；
   - `from: <skill-name>`；
   - checkbox 文案 = `skill:<skill-name> <步骤原文>`，前缀名必须与 `from` 一致。
3. 父节点保留，文案写「按 <skill-name> 规范执行」，**不加** `skill:` 前缀，`from` 写该 skill 名；父的 `next` 指向第一个子节点，
   最后一个子节点的 `next` 接父节点原来的 `next`。`current`/`entry` 原本指向父节点时，自动下钻到第一个子节点。
4. 子步骤里再引用另一个 skill 时递归同样处理；**最多五层**（根算第 1 层），超过报错并提示拆卡，
   不静默截断。
5. 展开只做一次：执行史追加 `展开 <节点> → <skill>（<n> 步）`；此后恢复只读实例，不重读 skill。
6. 提取不出可勾选步骤（纯散文、铁律、没有列表结构）→ **不硬拆**：保留一行引用或 `block` 自由文本，
   不猜、不造步骤；在「验证记录」标注「未展开」。

示例：

```yaml
S3:   {from: dev-debug, next: S3.1}
S3.1: {from: dev-debug, next: S3.2}
S3.2: {from: dev-debug, next: S4}
```

```markdown
- [ ] S3 按 dev-debug 规范执行
  - [ ] S3.1 skill:dev-debug 复现并定位
  - [ ] S3.2 skill:dev-debug 修复并回归
```

## 4. 骨架与哈希

- 骨架：`<tasksDir>/.workflow-data/<workflow>.skeleton.md`，与卡同 schema（`kind: skeleton` + `source` 钉版 + `{{占位符}}` + `required`）。
- 黄金实例：`<workflow>.golden.md`（经确认的实例，供后续复制+适配）。
- 哈希算法与测试向量（T1–T3）见 `task-format.md` §3.8；**实现必须让三条向量全部复现**。
- 更新生命周期：检测（实例化前）→ 过期 fail-closed → 人工更新骨架 → 重钉 → 存量任务不受影响（采用新流程 = 显式重规划）。

## 5. 钩子（契约级，不实现）

| 钩子 | 时机 | 载荷（最小） |
|---|---|---|
| `task.created` | 开卡完成 | id, path |
| `stage.enter` | 进入阶段 | id, workflow, stage |
| `gate.check` | 门禁检查 | id, gate, result |
| `transition.request` | 请求转移 | id, from, to |
| `transition.done` | 转移完成 | id, from, to, by |
| `task.closed` | 关单完成 | id, outcome |

M1 只定义契约；实现归项目侧（P2 适配层）。**task-card 不调用钩子，只声明它们在何时有效。**

## 6. 防双写

- 工作流事件可**建议**核心状态变化（如"进入最终阶段 → 建议关单"），但**执行必须走核心门禁**。
- **工作流的"完成阶段" ≠ 核心 `done`**；核心 `done` 永远要验收证据 + 用户批准。
- 适配层绕过门禁写 `status` → 症状：done 无证据 → 一致性检查 + 关单门禁兜底；出现双写 → 立即移除适配。

## 7. 失败边界

1. 任务卡出现 `workflow` 字段 → 解耦破裂，删字段改旁挂。
2. task-card 开始推算"实现之后是验证" → 核心混入阶段知识，回退：只读指针。
3. 骨架长期不更新 → 哈希长期 fail-closed → 实例化被挡 → 用户习惯性逃逸 → 钉版失效；用 `gate-rules.md` §5 的正反例确认门禁有效。
4. 复杂控制流（无限循环/并行/守卫）硬塞进 steps → 属性变程序 → 升级 defined 形态。
5. 嵌套超过五层 → 不静默截断，报错并要求拆卡；说明该任务已经不是一个可读的步骤清单。
6. 子 skill 没有可提取的步骤 → 保留一行引用，不硬拆；症状：进度少算，但人读能看到「未展开」。
7. `skill:<name>` 前缀与节点 `from` 不一致 → `check` 报错；症状：展开来源对不上，审计时无法定位。
