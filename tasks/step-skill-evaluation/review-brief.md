# S4.5 独立复审的委派包（review-brief.md）

> 2026-11-25 11:44 派发给子代理 `independent-reviewer`（attempt 1）。格式见 `templates/delegation-brief.md`；回执见 `independent-review.md` 末尾与任务所有者的验证记录。
> 派发前已在执行史记一行「委派 S4.5 → independent-reviewer（attempt 1）」。

```yaml
task: step-skill-evaluation
step: S4.5
attempt: 1
assignment: 按定稿 docs/step-skill-evaluation-proposal.md 逐条核对工作区里尚未提交的实现，每条规则、每个改动点、每条用例都对到实际文件与行为，产出复审报告 tasks/step-skill-evaluation/independent-review.md
scope:
  - 读：仓库根下 docs/、packages/skill/、packages/dsh-plugin/src、packages/dsh-plugin/test、tests/、examples/、README.md、README.en.md、CHANGELOG.md；git status 与 git diff（只读）；tasks/step-skill-evaluation/skill-eval.md（只用来核对结论表的格式）
  - 写：只写 tasks/step-skill-evaluation/independent-review.md 和系统临时目录
non_goals:
  - 不改任何仓库文件（任务卡、总账、源码、测试、文档都不改）；不 git add / commit / stash / checkout
  - 不读 tasks/step-skill-evaluation/ 下的其他文件（task.md、audit-report.md、audit-probe-*.mjs、progress.md、blind-judge-*.md、review-brief.md）
  - 不做方法论评价，只核对"定稿说的有没有做到、做到的是不是定稿说的"
acceptance: independent-review.md 存在，含规则逐条对照表、改动清单逐行对照表、用例对照核对结果、不一致与问题清单（按影响排序）、没能核对的部分；每条结论带文件行号或实跑结果
expected_evidence:
  - 回执（YAML）里的 checks 每项带命令+退出码或文件:行号；没做的写 not_run
  - artifacts 含 tasks/step-skill-evaluation/independent-review.md
```

## 派发时另加的说明（随提示一起给出）

- 已知的用户裁决，按"已裁决"处理、不必再当问题报：跳过评估的卡，落盘后不核对 `from`（定稿 §9 写的是照常查）。其余与定稿不同之处照实列出。
- 行为能造小卡实测的就实测，不只读代码。
- 本机受限会话：不要把原生命令的输出接到 PowerShell 管道上；`tests/integration-patch.mjs`、`tests/cli-symlink.mjs` 跑不起来就如实标 `not_run`。
