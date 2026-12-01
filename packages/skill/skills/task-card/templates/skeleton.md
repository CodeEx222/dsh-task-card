---
kind: skeleton
source: {skill: "{{workflow}}", hash: "{{hash}}"}
workflow: "{{workflow}}"
steps:
  entry: S1
  S1: {required: true, next: S2}
  S2: {type: decision, branches: [{if: <条件A>, go: S3}, {if: <条件B>, go: S4}]}
  S3: {required: true, next: S5}
  S4: {next: S5}
  S5: {required: true, next: end}
---

# {{workflow}} 步骤骨架

## 使用说明

- **本文件是模板**：`{{workflow}}` / `{{hash}}` 与 `<条件A>` 等尖括号内容必须在实例化前替换为真实值（`hash` = 12–64 位十六进制；完整哈希按全文比较，短于 64 位按该长度前缀比较）。
- 参数占位符写 `{{name}}`，**只允许出现在 `steps` 的值中**；正文 checkbox 文案原样复制、不做替换。
- 参数与占位符必须一一对应（缺失/多余都报错）；`loop.over` 必须能解析为列表。
- 每个节点实例化时都保留，并在正文有对应 checkbox；`required` 只表达语义上的必走节点，可按决策标记 `skip`；**不代表关单必须完成**。
- 节点可以展开其他 skill 的步骤：子节点 id 用 `<父>.<序号>`，`from` 写 skill 名，文案写 `skill:<skill-name> <步骤>`；最多五层，展开一次后冻结（`workflows.md` §3.1）。
- `retry` 上限写死在本文件（实例只初始化 `0/max`）；loop 的 `iter` 上限取自参数或 `over` 项数。
- 分支决策由实例化时按事实判定并记 `D#`（决策表需含 `node/choice/reason`）；未选分支的目标节点打 `skip: D#`。
- 哈希钉版：`source.hash` = 创建本骨架时的 skillHash（算法见 task-format.md §3.8，T1–T3 向量必须复现）。
- 本骨架修改后必须重新钉版；实例化前哈希过期 = fail-closed。

## 步骤清单（模板，实例化时原样复制、勾选态置空）

- [ ] S1 <步骤说明>
- [ ] S2 <决策步：按事实选路>
- [ ] S3 <路径 A 的步骤>
- [ ] S4 <路径 B 的步骤（未选则跳过）>
- [ ] S5 <收尾步骤>

## 产物与证据要求

- 每步完成需给出：`<命令 + 退出码>` 或 `<产物路径>`（写入回执/执行史）。
