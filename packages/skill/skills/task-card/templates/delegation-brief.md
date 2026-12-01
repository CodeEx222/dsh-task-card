# 委派包（delegation brief）模板

> 派给子代理/worker 时随提示一起给出。派发前先写执行史：
> `- <日期 时间> | 委派 <step> → <执行者>（attempt N）| — | — | —`

```yaml
task: <task-id>                 # = 卡 front-matter id
step: <S3.1>                    # = steps 节点 id
attempt: 1                      # 重派必须 +1
assignment: <一句话具体动作，到文件/命令级>
scope:                          # 允许读写的路径；越界即违规
  - <path>
non_goals:                      # 明确不做
  - <...>
acceptance: <可观测完成判据：命令+退出码 / 产物>
expected_evidence:              # 期望证据形态
  - <命令 + 退出码>
  - <日志/产物路径>
contract: <workflow>@<source.hash>   # 可选，= 卡 steps.source
```

## 给执行者的返回要求

- 只返回**回执**（格式见 `templates/receipt.md`），不要改任何任务卡文件；
- 不要写 `TASKS.md`、不要改 `status`、不要动其他任务；
- 证据必须可复现（命令 + 退出码 / 可读产物路径）；
- 做不到就回 `partial` 或 `failed`，不要"凑一个 completed"。
