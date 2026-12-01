---
kind: skeleton
source: {skill: flow-complex, hash: ca13cb484266}
workflow: flow-complex
steps:
  entry: S1
  S1: {required: true, next: S2}
  S2: {type: decision, branches: [{if: 已有基线, go: S3}, {if: 无基线, go: S4}]}
  S3: {next: S5}
  S4: {next: S5}
  S5: {type: loop, over: "{{files}}", body: [S6, S7], exit: S8}
  S6: {required: true, retry: 2, pass: S7, exhausted: S9}
  S7: {}
  S8: {required: true, next: end}
  S9: {next: S8}
---

# flow-complex 步骤骨架（场景夹具）

## 步骤清单（模板）

- [ ] S1 准备：目标与验收
- [ ] S2 选择模式（已有基线/无基线）
- [ ] S3 增量模式
- [ ] S4 全量模式
- [ ] S5 批量处理（循环）
- [ ] S6 逐项校验（最多重试 2 次）
- [ ] S7 逐项入库
- [ ] S8 汇总
- [ ] S9 人工处理失败项
