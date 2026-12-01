# 总账行格式（最小 5 列）

```markdown
| id | 标题 | 状态 | 焦点 | blocked-by |
|----|------|------|:---:|-----------|
| <task-id> | <白话一句话> | active | ★ | — |
| <task-id> | <白话一句话> | blocked | | <dep-id> |
```

规则：
- **行序**：新任务纯追加表尾，旧行永不移动，行序不代表优先级。
- **标题**：与卡 front-matter `title` **同文**；白话一句话，禁裸术语。
- **状态**：`active` / `paused` / `blocked` / `done` / `cancelled`（done/cancelled 行移入 `TASKFINISH.md`）。
- **焦点**：`★` 全表唯一；无焦点留空；切换须用户批准。
- **blocked-by**：任务依赖 id，多个用 `,` 分隔；无则 `—`；外部阻塞写 `—`（明细在卡 `blocked-reason`）。
- **权威关系**：卡 = 权威明细，本表 = 可见性副本；先写卡后写总账。
