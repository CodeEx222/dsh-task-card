# flow.yaml 写法的五处说法对照表

> 卡 `tasks/flow-yaml-write-timing/` 的 S1.1 产物。只摘原文、标位置、列差异；裁决（A2）在卡「关键决策」里，不在本表。
> 摘录日期：2026-12-01（实测系统日期）。行号为摘录时实测。

## 一、说法分类

| 编号 | 位置 | 说法 | 归到哪一类 |
|---|---|---|---|
| ① | `packages/skill/skills/task-card/SKILL.md` 第 89 行 | 「启动流程时由流程 skill 在 `flow.yaml.ref` 写明使用的流程 skill；**开卡阶段不写 `flow.yaml`**」 | **A：开卡阶段不写** |
| ② | `packages/skill/skills/task-card/integrations/state-patch.md` 第 34 行 | 「启动流程时由流程 skill 在 `flow.yaml.ref` 写明使用的流程 skill；**开卡阶段不写 `flow.yaml`**；未写明时按实际调用的 skill 为准」 | **A：开卡阶段不写** |
| ③ | `packages/skill/skills/task-card/integrations/state-patch.md` 第 83–84 行 | S3 步「先输出阶段级步骤清单（**此时不写 `flow.yaml`**）」→ S4 步「**再写 `flow.yaml`**：阶段步骤实例化完成后写入 `workflow`/`kind`/`ref`/`current_stage`」 | **B：实例化之后写（状态明确的细节）** |
| ④ | `packages/skill/skills/task-card/integrations/state-patch.md` 第 47 行 | 「项目适配层**或执行该工作流的 agent 在实例化前写**；task-card 只当不透明标签读」 | **C：实例化之前写** |
| ⑤ | `packages/skill/skills/task-card/references/task-format.md` 第 473 行 | 「**写入者**：项目适配层；项目无适配层时，由**执行该工作流的 agent 在实例化前写**；task-card 只读不写」 | **C：实例化之前写** |
| ⑥ | `packages/skill/skills/task-card/references/workflows.md` 第 26 行 | 与 ⑤ 同句（「项目适配层写；项目无适配层时，由执行该工作流的 agent 在实例化前写；task-card 只读不写」） | **C：实例化之前写** |
| ⑦ | `docs/design/design-v3.md` 第 254 行 | 「**flow.yaml 的写入者（唯一定义）**：项目适配层写；项目无适配层时（skill / ad-hoc 形态），由执行该工作流的 agent **在实例化前写**；task-card 只读不写。三处（本表、⑦、⑨）以此为准，不得另作解释」 | **C：实例化之前写，且自称唯一定义** |
| ⑧ | `docs/design/design-v3.md` 第 555 行（§4.3「开任务 X」动作表） | 「建 task.md（模板）→ 注册总账 → 有绑定/骨架则**实例化**→（**可选**）项目侧写 flow.yaml」 | **D：实例化之后由项目侧写** |

## 二、冲突在哪

1. **① ② 说"开卡阶段不写"，⑧ 说开卡动作里"实例化后（可选）项目侧写"**——开卡这个动作里到底写不写，两种说法直接对撞。
2. **④ ⑤ ⑥ ⑦ 说"实例化前写"，③ 说"实例化完成后写"，⑧ 说"实例化之后写"**——相对于实例化这一点，前后正好相反。
3. **⑦ 自称是唯一定义、"不得另作解释"，但 ④ ⑤ ⑥ 是同一句话的副本，① ② ③ ⑧ 都与它不一致**——"唯一定义"没有覆盖到实际有分歧的四处。
4. **⑧ 只写"项目侧写"**，没有说没有项目适配层时（skill / ad-hoc 形态）由谁写；而 ⑦ 明确规定了这种情况由执行工作流的 agent 写。

## 三、实际行为（下一节 S2.1 要核，这里先记口径）

- `task-card` 本身不写 `flow.yaml`（schema 里没有它；`flow.yaml` 在卡目录旁挂）。这一点所有说法一致。
- 谁写、什么时候写，是**外部流程（项目适配层或流程 skill）**的事；task-card 只读。
- 因此本表的分歧**不影响 task-card 自身的校验行为**，只影响：流程 skill / 项目适配层照哪一句做、以及文档读者看到哪个版本。
