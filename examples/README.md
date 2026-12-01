# 示例数据

供测试与文档使用的匿名合成任务数据，不含任何私有项目内容。

```
examples/
├── task-card.config.yml         # 演示配置：tasksDir: demo-tasks（相对本目录，即仓库根的 examples/demo-tasks）
├── ROADMAP.md                   # 项目级文档示例：被 docs-site 的 docs: 引用（跨任务导航，非状态源）
├── demo-tasks/                  # 演示数据根（= tasksDir）
│   ├── TASKS.md                 # 总账 8 行（活跃/暂停/阻塞，最小 5 列）
│   ├── TASKFINISH.md            # 归档 4 行（done ×3 + cancelled ×1）
│   ├── <task-id>/task.md        # 12 张卡：10 张新格式 + 2 张 legacy（无 steps 块）
│   ├── <task-id>/flow.yaml      # 2 张卡有工作流绑定（import-batch / docs-site）
│   └── .workflow-data/          # 项目侧骨架数据（不属于任务；skill 只读）
│       └── workflow-a.skeleton.md
├── workflows/
│   ├── workflow-a/SKILL.md      # skill 形态：流程写在 skill 里，agent 就是引擎
│   ├── workflow-b.yaml          # defined 形态：阶段/转移/门禁写成 YAML
│   └── workflow-b.md            # defined 形态的语义说明
├── expected/                    # 实例化一致性验证（手工期望 vs 脚本输出）
│   ├── import-batch.params.json
│   ├── import-batch.decisions.json
│   └── import-batch.instance.md # 手工编写；必须与脚本输出字节一致
└── scenarios/                   # 场景验收夹具（tests/scenario-suite.mjs；只读，自包含）
    ├── 01-adhoc-dictation/      # 口述流程开卡（无工作流 skill）
    ├── 02-skill-workflow/       # 使用已有流程 skill 实例化
    ├── 03-complex-flow/         # 分支 + 循环 + 重试 + 失败出口
    ├── 04-multi-task-graph/     # 父子 + 阻塞 + 解阻塞
    ├── 05-recovery-drift/       # 恢复对账（有产物未记账）
    ├── 06-delegation/           # 委派 brief + 四类回执
    └── 07-legacy-config/        # 旧卡 + 配置覆盖 + 无 git
```

## 数据概况

- 12 张卡：active 4（`login-page` ★ / `db-survey` / `import-batch` / `docs-site`）、paused 2、
  blocked 2（任务依赖 1 + 外部阻塞 1）、done 3、cancelled 1。
- **分类回填（v2 格式契约）**：每张卡带 `category`（feature 3 / ops 3 / design 2 / docs 1 / research 1 /
  maintenance 1 / perf 1）；`tags` 只作领域/模块标签并统一中文（前端 / 后端 / 插件 / 数据 / …）。
  看板的派生状态会在此基础上细分出"待开始/进行中/待关单"等显示状态。
- 2 张 **legacy**（`report-gen`、`repo-init`）：无 `steps:` 块、验收未编号、带 `type` 字段——
  用于验证"旧卡零迁移可读"。
- `import-batch` 是 `workflow-a` 骨架的实例：含分支（`D1`）、可数循环（`iter`）、重试（`retry`）、
  失败出口（`S9`）、跳过节点（`skip: D1`），也是看板"流程地图"的主要样本。
- `examples/ROADMAP.md` 演示 `docs` 引用：`docs-site` 卡声明它"推进前必读"（路径 `ROADMAP.md`，相对
  `examples/` 这个项目根）；文件不要求放在 `tasksDir` 内（契约 §2.4）。`context` 命令会把它列进恢复包。

## 验证命令（M1 验收用）

```powershell
# 1) 契约哈希向量
node ../packages/skill/bin/instantiate-skeleton.mjs test

# 2) 骨架钉版（过期即 fail-closed）
node ../packages/skill/bin/instantiate-skeleton.mjs verify `
     demo-tasks/.workflow-data/workflow-a.skeleton.md workflows/workflow-a

# 3) 实例化一致性：脚本输出 vs 手工期望（字节一致）
node ../packages/skill/bin/instantiate-skeleton.mjs instantiate `
     demo-tasks/.workflow-data/workflow-a.skeleton.md --skill workflows/workflow-a `
     --params expected/import-batch.params.json `
     --decisions expected/import-batch.decisions.json --out expected/actual.md
Get-FileHash expected/import-batch.instance.md, expected/actual.md -Algorithm SHA256   # 两个哈希必须相同

# 4) 卡片结构校验（10 张 PASS，2 张 legacy SKIP）
#    v4.3 起还会打印告警（示例卡都没做步骤归属评估、两张骨架实例卡缺证据、旧式阶段标签），不影响 PASS/SKIP
#    db-survey 的 S1 是被「路线可达」告警抓到（做完了没勾）后补勾的
node ../packages/skill/bin/instantiate-skeleton.mjs check demo-tasks/*/task.md
```

数据集用于替代"依赖真实项目数据"的旧验收口径；每个里程碑与验收项都必须能从
本目录复现。
