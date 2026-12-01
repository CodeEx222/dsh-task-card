# 配置示例（task-card.config.yml）

> 位置：**仓库根** `task-card.config.yml`（YAML，入 git，只含相对路径）。
> **不存在 = 全默认**。本文件仅列出当前支持的配置键；扩键 = 契约变更（见 `references/task-format.md` §13）。

```yaml
# 数据根（相对仓库根）；默认 tasks
tasksDir: tasks

# 总账文件名（在 tasksDir 内）；默认 TASKS.md
ledgerName: TASKS.md

# 归档表文件名（在 tasksDir 内）；默认 TASKFINISH.md
archiveName: TASKFINISH.md

# 会话状态文件（可选）：配置后才做焦点一致性校验、恢复时才读它；默认 null = 不参与
stateFile: null

```

## 只覆盖需要的键

```yaml
tasksDir: plan/tasks
stateFile: session/active.md
```

## 规则

1. **查找**：当前工作目录 → 没有则 git 根 → 都没有则全默认（无 git 只找 cwd）。
2. **报告**：生效配置必须报告一行，如 `数据目录：plan/tasks［来自 task-card.config.yml］`。
3. **优先级**：项目文件 > 插件 profile 配置 > 内置默认。
4. **未知键忽略**（向前兼容）；拼写错误的键**不报错但也不生效**——改配置后确认报告行。
5. 显示类键（`statusLabels` 状态显示名、`boardTitle` 看板标题、标签显示名）属**插件 M2 起生效**；
   M1 写入会被忽略且不告警。
