---
kind: skeleton
source: {skill: workflow-a, hash: 2722deeca85d, commit: demo}
workflow: workflow-a
steps:
  entry: S1
  S1: {required: true, next: S2}
  S2: {type: decision, branches: [{if: 已有基线, go: S3}, {if: 无基线, go: S4}]}
  S3: {next: S5}
  S4: {next: S5}
  S5: {type: loop, over: "{{files}}", body: [S6, S7], exit: S8}
  S6: {required: true, retry: 3, pass: S7, exhausted: S9}
  S7: {}
  S8: {required: true, next: end}
  S9: {next: S8}
---

# workflow-a 步骤骨架（示例）

## 使用说明

- 占位符 `{{files}}`：实例化时传入文件清单（列表），`iter` 自动初始化为 `0/N`。
- `retry: 3` 在实例中变成 `retry: 0/3`（上限来自骨架）。
- 每个已声明节点实例化时都必须保留并有 checkbox；`required` 只表示工作流语义上的必走步骤（可按决策 `skip`），不代表关单必须完成。
- 分支在实例化时必须给出决策（`D#`），未选分支的目标节点自动打 `skip: D#`。
- 迟到一步的"人工处理"（S9）只是失败出口，不是必走步。

## 步骤清单（模板，实例化时原样复制、勾选态置空）

- [ ] S1 需求澄清：目标与验收
- [ ] S2 选择导入方式（按基线判定）
- [ ] S3 已有基线 → 增量导入
- [ ] S4 无基线 → 全量导入
- [ ] S5 批量处理（循环）
- [ ] S6 逐项校验（可重试 3 次）
- [ ] S7 逐项入库
- [ ] S8 生成汇总并交用户核对
- [ ] S9 人工处理校验失败项

## 产物与证据要求

- 每个文件：`<命令 + 退出码>` 或 `<产物路径>`；
- 汇总：成功/失败/跳过数量，需与用户核对一致。
