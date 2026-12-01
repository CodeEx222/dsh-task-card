# 项目侧工作流（workflows/）

本目录放**本项目自身**使用的工作流定义（skill 形态），与 `examples/workflows/` 的示例数据区分：
- `examples/workflows/`：格式/实例化的演示数据，供别人照抄；
- `workflows/`：本仓库开发与维护真实使用的流程（例如框架维护）。

| 流程 | 形态 | 说明 |
|---|---|---|
| `framework-maintain/` | skill（纯流程，无骨架） | 用户报告框架问题时按 7 步处理；问题落成派生小卡 |

规则：
- 本目录的流程**不感知任务卡状态机**，只写步骤与检查清单；状态仍由 `task-card` skill 管理。
- 若某流程步骤开始高度重复，可升级为"带骨架的 workflow skill"（骨架放 `tasks/.workflow-data/`，走 `instantiate` 实例化），届时还原 `examples/` 形态的钉版要求。
