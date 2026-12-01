steps:
  source: workflow-a@2722deeca85d
  entry: S1
  current: S1
  S1: {from: workflow-a, next: S2, required: true}
  S2: {branches: [{go: S3, if: 已有基线}, {go: S4, if: 无基线}], decided: D1, from: workflow-a, type: decision}
  S3: {from: workflow-a, next: S5, skip: D1}
  S4: {from: workflow-a, next: S5}
  S5: {body: [S6, S7], exit: S8, from: workflow-a, iter: 0/3, over: [batch-01.csv, batch-02.csv, batch-03.csv], type: loop}
  S6: {exhausted: S9, from: workflow-a, pass: S7, required: true, retry: 0/3}
  S7: {from: workflow-a}
  S8: {from: workflow-a, next: end, required: true}
  S9: {from: workflow-a, next: S8}

- [ ] S1 需求澄清：目标与验收
- [ ] S2 选择导入方式（按基线判定）
- [ ] S3 已有基线 → 增量导入
- [ ] S4 无基线 → 全量导入
- [ ] S5 批量处理（循环）
- [ ] S6 逐项校验（可重试 3 次）
- [ ] S7 逐项入库
- [ ] S8 生成汇总并交用户核对
- [ ] S9 人工处理校验失败项
