# 场景 04 总账（父子 + 阻塞关系）

| id | 标题 | 状态 | 焦点 | blocked-by |
|----|------|------|:---:|-----------|
| root-platform | 平台建设（总任务） | active | ★ | — |
| feat-b | 功能 B（数据结构） | active | | — |
| feat-a | 功能 A（等 B 的数据结构） | blocked | | feat-b |
| feat-c | 功能 C（等外部审批） | blocked | | — |
