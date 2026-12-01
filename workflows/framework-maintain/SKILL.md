---
name: framework-maintain
description: 本仓库框架维护流程：用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）。Use when the user says 框架维护 / 发现框架问题 / run framework maintain.
---

# 框架维护流程（framework-maintain）

> **用途**：用户报告"框架不对/不好用"时，按固定步骤处理，避免临场发挥。
> **触发**：用户说「框架维护：<现象>」「发现框架问题：<现象>」「运行框架维护」。
> **边界**：这是**流程 skill**（步骤清单），不是工作流骨架；带骨架的进阶形态留待重复次数足够多再升级。
> **写卡权**：只有任务所有者会话写卡；子代理只执行并回执（见 task-card skill 硬不变量 8）。

## 0. 先做三件事

1. 读配置并报告一行：`数据目录：tasks/［默认］`（cwd → git 根 → 默认）。
2. 实测系统日期/时间（禁止从上下文推断）。
3. 读当前里程碑卡（`tasks/TASKS.md` 里 ★ 那行）与 `AGENTS.md`「自举运行」规则。

## 1. 七步流程（固定）

### S1 收集与复现
- 让用户给出**最小可复现输入**（哪张卡/哪条命令/什么现象）。
- 能复现：记录命令 + 实际输出 + 期望输出。
- 不能复现：**不猜**，先记为"待复现"并问清环境（目录、commit、是否装了插件）。
- 产出：复现证据（贴进问题卡「已验证事实」）。

### S2 定位层
四层逐层排除，记录结论：
| 层 | 去哪看 |
|---|---|
| 规则/契约 | `packages/skill/skills/task-card/references/task-format.md`、`gate-rules.md` |
| skill 文案/步骤 | 同级 `SKILL.md` 与 references |
| 脚本实现 | `packages/skill/bin/instantiate-skeleton.mjs`（唯一零依赖脚本） |
| 示例/夹具/文档 | `examples/`、`tests/`、`docs/` |

### S3 分级（决定动作）
| 级别 | 判据 | 动作 |
|---|---|---|
| P0 | 会让**任务状态记错**、数据丢失、错勾/漏勾 | 立刻停手 → 派生问题卡 → 修复 + 回归 + 用户点头关单 |
| P1 | 阻断流程、误报/漏报、契约与实现不一致 | 派生问题卡，本里程碑内修 |
| P2 | 文案、提示、文档措辞、体验 | 可直接修并记执行史（不必单独开卡） |

### S4 决定动作
- **P2**：当场修，记执行史一行（时间｜动作｜结果｜产物｜证据）。
- **P0/P1**：按 `workflows/framework-maintain/templates/issue-card.md` 派生问题卡
  （`parent:` 填当前里程碑卡 id；不抢焦点），然后按卡推进。
- **要改契约**（格式/门禁/状态机）：先呈报用户批准，不得自行改规则。
- 一次只处理一个问题；多个问题分卡，不混。

### S5 修复
- 最小改动，不动无关文件；改完自查是否破坏硬不变量（尤其字段分治、单写者）。
- **改了 skill 内容**（`skills/task-card/` 下文件）→ 必须 `npm run skill:install` 同步已安装副本；
  只改 `bin/` 脚本不需要同步（安装器不复制 bin）。
- 记录改了哪些文件、为什么（写给下一个人看）。

### S6 回归
| 改动面 | 必跑 |
|---|---|
| 脚本/规则 | `node tests/run.mjs`、`node tests/scenario-suite.mjs`、`node tests/decouple.mjs`、`node tests/consistency.mjs` |
| 哈希/实例化 | `node packages/skill/bin/instantiate-skeleton.mjs test` |
| 规则或行为变化 | 重新生成盲判包：`node tests/blind/build.mjs` → 交独立 agent 判卷（P0/P1 必须；P2 可选） |
| 示例/夹具 | `node packages/skill/bin/instantiate-skeleton.mjs check <相关卡>` |
- 回归失败 → 停止，报告用户，不得"下一轮再说"。

### S7 记录与收尾
- 问题卡：执行史追加（5 段格式）、`updated` 刷新、`current` 推进。
- 里程碑卡：把问题与结论登记到验收项（如 M2 的 A5 框架问题清单）。
- 关单：P0/P1 问题卡须用户点头；P2 直接记执行史。
- 若涉及规则变更：同步 `docs/design/design-v3.md`（失败边界 + 验证方案）。

## 2. 禁止事项

- 禁止**静默绕过**（发现不对却照旧执行）；
- 禁止**自行改规则**让自己通过（改契约必须用户批准）；
- 禁止把多个问题塞进一张卡（记录会糊）；
- 禁止跳过回归就宣布修好；
- 禁止子代理写任务卡状态（只回执）。
