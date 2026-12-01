# 归档行格式（TASKFINISH.md）

```markdown
| id | 标题 | 完成日 | 路径 | 产物去向 |
|----|------|--------|------|---------|
| <task-id> | <白话一句话> | <YYYY-MM-DD> | <tasksDir>/<task-id>/ | <自由文本；推荐 k/m/-，可多标> |
| <task-id> | <白话一句话> | <YYYY-MM-DD>（cancelled） | <tasksDir>/<task-id>/ | — |
```

规则：
- 终态（`done` / `cancelled`）**关单/取消当场**从 `TASKS.md` 移入本表；
- **任务目录留在原地**（git 即存档），不移动、不删除；
- `产物去向` 为自由文本；推荐用 k = 知识库、m = 记忆体系、- = 仅归档（可多标；无相应体系则填 `—`）；
- `cancelled` 在完成日列标注 `(cancelled)`，不做产物分类；取消原因见卡「关键决策」。
