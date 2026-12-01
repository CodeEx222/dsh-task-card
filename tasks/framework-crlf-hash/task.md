---
id: framework-crlf-hash
title: 哈希钉版在 Windows CRLF 工作树上失配（测试全红）——哈希须跨平台一致
status: done
category: fix
parent: task-card-m2
blocked-by: []
spawns: []
tags: [框架]
priority: high
created: 2026-11-12
updated: 2026-11-12
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 哈希钉版在 Windows CRLF 工作树上失配（测试全红）——哈希须跨平台一致

## 目标与验收

一句话目标：同一份 skill 在 LF 与 CRLF 工作树上算出同一个 skillHash，`tests/run.mjs` 与
`tests/scenario-suite.mjs` 在 Windows 默认 git 配置（`core.autocrlf=true`）下恢复全绿，
且存量的 12 位钉版继续有效。

- [x] A1 复现证据（最小输入 + 实际输出 + 期望输出）
- [x] A2 根因定位（哪一层/哪个文件；证据引用契约条目或代码位置）
- [x] A3 修复（最小改动；不破坏既有规范与测试）
- [x] A4 回归（全量测试 `npm test`；规则/行为变化时补盲判；改 skill 内容后已 `npm run skill:install`）
- [x] A5 记录（执行史 5 段；里程碑卡问题清单已登记；关联问题/派生关系写明）

## 已验证事实

- 2026-11-12 `node tests/run.mjs` → `Error: stale skeleton: pinned 2722deeca85d, current c824772edff2 — update skeleton and re-pin before instantiating`（栈顶 `tests/run.mjs:87`）
- 2026-11-12 `node tests/scenario-suite.mjs` → `stale skeleton: pinned f8193d3a3334, current 786e24fcb9ab`（栈顶 `tests/scenario-suite.mjs:102`）
- 2026-11-12 `git ls-files --eol examples/workflows/workflow-a/SKILL.md` → `i/lf w/crlf attr/`：索引是 LF，工作树被 `core.autocrlf=true` 转成 CRLF，该路径不在 `.gitattributes` 的 LF 约束内
- 2026-11-12 仓库 `.gitattributes` 只对 `packages/skill/skills/**` 与 `examples/demo-tasks/.workflow-data/**` 强制 `eol=lf`；`examples/workflows/**`、`examples/scenarios/**/workflows/**` 这类**参与哈希的示例 skill**没有约束
- 2026-11-12 契约 `task-format.md` §3.8 原写"读取字节原样：不归一化换行"、design-v3 §3.5⑧ 原写"跨平台一致性由 .gitattributes 强制 LF 保证（无该配置的项目须自行约束）"——即把责任推给使用方仓库配置
- 2026-11-12 修复前 `node tests/decouple.mjs`（13 PASS）与 `node tests/consistency.mjs`（35 PASS）不受影响，说明问题只出现在"参与哈希的 skill 二进制字节"路径上
- 2026-11-12 21:42 全量回归绿：`tests/run.mjs` 139 / `scenario-suite` 55 / `decouple` 13 / `consistency` 35 全 PASS；`instantiate-skeleton test` T1–T3 PASS；三个存量钉版逐一手工 `verify` 全部 OK（`2722deeca85d` / `f8193d3a3334` / `ca13cb484266`）→ 证明"LF 内容哈希不变、存量钉版继续有效"
- 2026-11-12 21:52 独立子代理盲判（重建的判卷包，13 例）：**PASS 12 / FAIL 0 / UNDECIDED 1**。唯一 UNDECIDED 是 12-receipt-non-current——判卷包只提供 `task-format.md`，而 §9 的记账细则外置在 `delegation.md`，属**判卷材料自足性缺口**，不是行为错误；判卷人明确声明本结论不能外推为"完整契约全部满足"（T1–T3 向量、正文节序、总账/归档不在包内覆盖）。

## 关键决策

- 2026-11-12 | D1 **双保险修在实现层**：①`instantiate-skeleton.mjs` 的哈希在计算前把 `\r\n` 归一为 `\n`（内容语义不变，LF 输入哈希不变 → 存量钉版继续有效；使用方项目即使没有 `.gitattributes` 也不会跨平台失配）；②`.gitattributes` 由 `examples/demo-tasks/.workflow-data/**` 扩为 `examples/**`，并就地重规范化工作树，保证仓库自身字节一致。**否决**：只加 `.gitattributes`（把责任推给使用方配置，与 skill"零 git 依赖/可移植"定位冲突，且使用方项目仍会失配）；**否决**：改测试期望值掩盖（钉版是防漂移机制，改期望=拆掉机制）。契约文案同步改为"哈希前 CRLF→LF 归一，其余字节原样"。

## 步骤清单

- [x] S1 复现（最小输入、确认可重复）
- [x] S2 定位与分级（P1；四层排除结论见下）
- [x] S3 修复（最小改动、文件清单）
- [x] S4 回归（测试/盲判/同步安装副本）
- [x] S5 记录与收尾（执行史、里程碑清单、关单或 P2 留痕）——2026-11-12 用户批准关单，已归档到 `tasks/TASKFINISH.md`

**S2 四层排除**：

| 层 | 结论 |
|---|---|
| 规则/契约 | 契约把"跨平台一致"交给 `.gitattributes`，本身是弱保证（使用方项目不可控）→ 契约需要补归一化规则 |
| skill 文案/步骤 | 无关 |
| 脚本实现 | `skillHashFromEntries()` 直接对读入字节求哈希，无归一化 → 根因所在 |
| 示例/夹具/文档 | `.gitattributes` 覆盖不全 + 工作树 CRLF 是触发条件 |

## 验证记录

- 2026-11-12 22:17 任务所有者会话逐条核对 A1–A5（证据 = 本卡「已验证事实」「S2 四层排除」「执行史」）：
  - A1：复现命令与输出见已验证事实，问题在 Windows 默认 git 配置下可重复
  - A2：根因 = `skillHashFromEntries()` 直接哈希工作树字节 + `.gitattributes` 覆盖不全（文件位置 `packages/skill/bin/instantiate-skeleton.mjs`、`.gitattributes`）
  - A3：改 4 个文件 + 重规范化 56 个示例文件；`instantiate-skeleton check` 两个卡结构通过
  - A4：`tests/run.mjs` 139 / `scenario-suite` 55 / `decouple` 13 / `consistency` 35 全 PASS；`instantiate-skeleton test` T1–T3 PASS；存量三个钉版 `verify` 全 OK；独立子代理盲判 12 PASS / 0 FAIL / 1 UNDECIDED（材料缺口）
  - A5：执行史 5 段齐全；派生关系 = 本卡 `parent: task-card-m2`，里程碑卡 `spawns` 已登记
- 用户批准：2026-11-12 会话中明说「framework-crlf-hash 关单」

## 下一步

已关单（2026-11-12）。后续若发现同类问题（其他参与哈希的文件未纳入 LF 约束），按框架维护流程另开派生卡，不在本卡续写。

## Resume 指针

- 做到哪：已关单归档（`tasks/TASKFINISH.md`）
- 入口：无（终态）；需要追溯时读本卡 + `git log -- tasks/framework-crlf-hash/`
- 暂停原因：不适用（终态）

## 执行史

- 2026-11-12 21:37 | 复现：M2.1 完成后跑全量自检，`node tests/run.mjs` 与 `node tests/scenario-suite.mjs` 均因 `stale skeleton` 失败（期望：全绿）| 成功（问题复现）| 本卡「已验证事实」 | 报错摘录 + `git ls-files --eol`
- 2026-11-12 21:38 | 派生问题卡并分级：P1（误报/阻断自检；M1"全 PASS"在 Windows 默认 `core.autocrlf=true` 下不可复现；四层排除见「S2 四层排除」）| 成功 | 本卡 + `tasks/TASKS.md` | 规则层/脚本层/示例层三处证据
- 2026-11-12 21:41 | S3 修复：`instantiate-skeleton.mjs` 哈希前做 CRLF→LF 归一；`.gitattributes` 扩为 `examples/** text eol=lf` 并就地重规范化 56 个工作树文件；契约 `task-format.md` §3.8 与 design-v3 §3.5⑧ 同步为"归一化后哈希" | 成功 | `packages/skill/bin/instantiate-skeleton.mjs`、`.gitattributes`、`task-format.md`、`design-v3.md`、examples 工作树 56 文件 | `node packages/skill/bin/instantiate-skeleton.mjs test`（T1–T3 PASS）
- 2026-11-12 21:42 | S4 回归第一轮：`tests/run.mjs` 139 PASS / `scenario-suite` 55 PASS / `decouple` 13 PASS / `consistency` 35 PASS，全绿；`npm run skill:install` 已同步安装副本（改了 `task-format.md`）；盲判包重建（`node tests/blind/build.mjs`）并交独立子代理判卷 | 成功 | 测试输出 + 盲判包目录 | 见下一条回执
- 2026-11-12 21:52 | S4 回归第二轮（盲判回执）：独立子代理判卷 **PASS 12 / FAIL 0 / UNDECIDED 1**；UNDECIDED 仅为判卷包未提供 `delegation.md`（材料缺口），无行为失败 | 成功 | 盲判报告（判卷包 `task-card-blind-qAbu83`）| 另记：判卷人指出判卷包自身有 3 处材料不一致（12 缺根 task.md、13 目录形状不同、13 未记实例化/哈希入口）→ 属 `tests/blind/build.mjs` 的包完整性改进项，不阻塞本次修复
- 2026-11-12 22:17 | 关单（用户批准）：A1–A5 逐条核对通过并写「验证记录」；步骤 S1–S5 全勾、`current: end`；状态 `done`；总账行移入 `tasks/TASKFINISH.md` | 成功 | 本卡 + TASKS.md + TASKFINISH.md | 用户会话明说「framework-crlf-hash 关单」
