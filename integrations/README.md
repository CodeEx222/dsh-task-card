# 可选集成

把 dsh-task-card 接到其他系统的可选适配器。它们**可选、隔离、可删除**：核心任务
模型与 DSH 插件必须在没有任何集成时正常工作。

计划（P2，不属于 P0 设计）：

- `superagent/` —— 只有两个薄适配点：
  1. 任务卡 → Trigger：把 `active` / `next` 任务投影为 `dsh-superagent` 的事件
     （我方依赖它，不反向依赖）；
  2. Ticket → 只读卡片：把 Superagent 的 Ticket 渲染为只读卡片或看板链接，
     不写入它的状态。

硬约束：

- 永远不双写任务状态；git 内 Markdown 是唯一权威。
- 永远不让 Superagent 执行器写任务卡（那会破坏只读边界）。
- 每个适配器都必须能在不影响 `packages/` 的情况下删除。

见设计文档「与 DSH Superagent 的定位边界」。
