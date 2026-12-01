# 回执（receipt）模板

> 执行者（skill / 子代理）返回的唯一格式。**回执不是状态**——父级验证证据后才记账。
> 身份三字段（task/step/attempt）必须与 brief 完全一致，否则按身份错配拒收。

```yaml
task: <task-id>
step: <S3.1>
attempt: 1
status: completed            # completed | partial | failed | input_required
summary: <一两句结果>
checks:
  - name: <检查项>
    status: passed            # passed | failed | not_run
    evidence: <命令 + 退出码 / 结果片段>
artifacts:
  - <产物路径>
evidence:                    # 可选
  - <命令 + 退出码 / 日志摘要 / commit>
remaining_work: []            # status=partial 时必填
question: null                # status=input_required 时必填
```

## 状态与含义

| status | 含义 | 父级动作 |
|---|---|---|
| `completed` | 声称完成（**需父级验证**） | 验证证据 → 勾选 → 执行史 → `current` 推进 → 检查点 |
| `partial` | 做了但没做完 | 保持 `doing`；下一步 = `remaining_work[0]` |
| `failed` | 失败 | `retry+1` 或进 `failed` 态；检查点强制处置 |
| `input_required` | 缺输入/需决策 | 保持 `doing` 或任务级 `blocked`；问题呈报用户 |

## 禁止

- 不改任务卡、不写总账、不改 `status`（单写者：只有任务所有者写卡）。
- 不把 `not_run` 的检查写成 `passed`；失败/未验证必须如实保留。
- 不省略 `attempt`（重派必须递增，旧回执不得复用）。
