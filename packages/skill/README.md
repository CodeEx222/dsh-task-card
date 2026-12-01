# task-card skill（agent 层）

面向各类 agent 的文本任务卡执行规则：任务格式、生命周期门禁、恢复协议、委派回执、
跨会话执行纪律（落盘时机、失败分类、预算停机），以及可选的工作流绑定。本层**不依赖** DSH 插件，可以完全脱离 DSH 使用。

唯一源：`skills/task-card/`。

```
skills/task-card/
├── SKILL.md                     # 薄入口：硬不变量 + 动作表 + references 索引
├── references/
│   ├── task-format.md           # 格式契约（唯一真源）：键表/steps 状态机/预算/哈希/配置/校验清单/步骤归属评估记录（§4.7）
│   ├── gate-rules.md            # 开卡/步骤变更（先评估后落盘）/检查点/关单门禁 + 对账 + 一致性检查 + 门禁自验
│   ├── recovery.md              # 恢复协议（≤100 行预算、docs 预读、读实例不重推导、无 git 降级、当前步骤来源、旧卡先问一次）
│   ├── dependency.md            # 下一任务推荐、依赖推导、派生、解阻塞、加步骤的位置规则、涉及已完成步骤的处理
│   ├── delegation.md            # 委派包/回执/记账映射/对账/单写者/评估派发
│   └── workflows.md             # 三形态绑定、实例化 spec、骨架与哈希生命周期
├── templates/                   # task / skeleton / project-doc / delegation-brief / receipt / skill-eval（评估结论表）/ skill-eval-request（评估请求）/ skill-eval-report（给用户看的呈报）/ TASKS 行 / 归档行 / integration-*
└── config.example.md            # task-card.config.yml 带注释示例
```

## 安装

skill 是纯文本规则加一个零依赖脚本。把 `skills/task-card/` 整个目录拷到 agent 的 skill 根
（目录名保持 `task-card`），并把 `bin/instantiate-skeleton.mjs` 一起拷到 `task-card/bin/`：

| agent | 项目级（跟仓库走） | 用户级（所有项目可用） |
|---|---|---|
| DSH / OpenCode | `<项目>/.agents/skills/task-card/` | `~/.agents/skills/task-card/` |
| Claude Code | `<项目>/.claude/skills/task-card/` | `~/.claude/skills/task-card/` |
| Codex | `<项目>/.codex/skills/task-card/` | `~/.codex/skills/task-card/` |

也可以用安装器（会一并拷好 `bin`）：

```powershell
node bin/install-skill.mjs --target agents        # ~/.agents/skills（DSH + OpenCode）
node bin/install-skill.mjs --target claude        # ~/.claude/skills
node bin/install-skill.mjs --target agents --project .   # <项目>/.agents/skills
```

DSH 看板内置同一份 skill 并在启动时注册（`ctx.skills.register`），因此装看板即可用；上面的安装器
用于「只装 skill」或非 DSH 的 agent。项目里单独装过同名 skill 时，项目版本优先。

## 开卡或改步骤：先评估，你确认后才落盘

任务卡每一步的 `from` 写的是「这一步按谁的规范做」（任务自有写 `task`，否则写 skill 名）。它不凭记忆填：

1. agent 先出草稿，再把宿主在本次会话里提供的 skill 逐个评一遍——整个任务、每一步各归不归它管；
   判为适用的再判一次：这一步达到或包含那个 skill 的最终产出就展开，只是其中一截就重排。
2. 整合后的步骤按 `templates/skill-eval-report.md` 的七段报给你确认（可以改、可以否决）。评估结论记在卡目录的 `skill-eval.md`，执行史留一行 `skill 评估`。
3. 落盘前跑 `preflight`：没有评估记录、步骤指纹对不上、`from` 不在评估清单里、新步骤没写 `from`——任一不过就不落盘（指纹用 `fingerprint` 命令取）。

已有卡只能新增步骤、调未完成步骤的顺序、改未完成步骤的 `from`；已完成的步骤不动。
细则见 `skills/task-card/references/gate-rules.md` §1c，格式见 `references/task-format.md` §4.7。
没做过评估的旧卡，继续任务时 agent 会先问一次要不要补；`check` 对这类卡只提醒、不拦截。

## 与其他流程 skill 协作（可选）

task-card 出版一份集成补丁：`skills/task-card/integrations/state-patch.md`。任何流程 skill 读到它后按补丁配合
（task-card 管任务状态、流程 skill 管流程语义），不读则各自独立运行。

`--project` 安装时会把补丁复制到 `<项目>/.agents/integrations/task-card.md`；流程 skill 启动时扫描该目录。
补丁按任务选择：只与将使用某流程 skill 的任务相关，不要求项目内所有 skill 都配补丁。
补丁可随时删除回退：未托管任务回默认模式；已托管任务按补丁的失败边界停，不静默回默认。
升级已有项目副本需加 `--force`（否则会跳过并提示）。

## 骨架工具（零第三方依赖）

```powershell
node bin/instantiate-skeleton.mjs test                          # 复现契约 T1–T3 哈希向量
node bin/instantiate-skeleton.mjs hash   skills/task-card       # 计算当前 skillHash
node bin/instantiate-skeleton.mjs verify <骨架.md> skills/task-card   # 钉版校验（过期 fail-closed）
node bin/instantiate-skeleton.mjs instantiate <骨架.md> --skill <dir> `
     --params p.json --decisions d.json --out instance.md      # 纯函数：骨架+参数+决策 → 实例片段
node bin/instantiate-skeleton.mjs check <task.md> [<task.md> ...] [--strict]  # 卡片结构 + flow.yaml/阶段证据 + 步骤归属核对（记录、指纹、from；只告警）
node bin/instantiate-skeleton.mjs preflight <草稿 task.md> [--base <现有卡>] [--eval <skill-eval.md>] [--allow-skill <name>]  # 落盘前校验：四件事任一不过不落盘
node bin/instantiate-skeleton.mjs drafts [dir]                          # 列出还没确认的开卡草稿（数据根下 .drafts/）
node bin/instantiate-skeleton.mjs fingerprint <task.md>                # 打印一张卡（或草稿）当前的步骤指纹，写评估记录那一行时用
node bin/instantiate-skeleton.mjs map <map.yaml> [--card <task.md>] [--step Sx] [--steps] [--brief]  # 第三方阶段步骤片段 + 交接 brief
node bin/instantiate-skeleton.mjs context <task.md> [--head 40] [--max 300]  # 恢复包：目标 / 当前步骤按谁的规范做 / 验收清单 / 已验证事实（最近 10 条）/ 关键决策（最近 5 条）/ 下一步 / Resume + docs 清单与摘要
node bin/instantiate-skeleton.mjs docs [dir]                            # 反查：被引用文档 → 引用任务、行数、缺失/非法项
node bin/instantiate-skeleton.mjs config [dir]                       # 生效配置解析（cwd→git 根→默认）
node bin/instantiate-skeleton.mjs check-receipt <回执.yml|json> [brief] # 回执校验（字段/状态/身份）
node bin/instantiate-skeleton.mjs advance <task.md> --event '{"type":"complete","node":"S1"}'  # 只读推进模拟
```

规则正反例测试：`node tests/run.mjs`（164 项，含预算旧字段兼容、终态步骤边界、docs 引用/预读/汇总正反例）；步骤归属评估：`node tests/skill-eval.mjs`（168 项）；场景验收：`node tests/scenario-suite.mjs`（55 项，标准见 `tests/ACCEPTANCE.md`）。

`instantiate` 输出 = 规范化 `steps:` 块 + checkbox 清单；执行史收据由 agent 按实际日期追加。
参数表/决策表用 JSON（JSON 是 YAML 子集），解析器因此保持零依赖、可预期。

## 版本

0.1.0：契约 + skill + 示例数据 + 骨架工具（hash/verify/test/instantiate/check
全可用）；DSH 看板为可选层（见 `packages/dsh-plugin/README.md`），不装也能完成全流程。
