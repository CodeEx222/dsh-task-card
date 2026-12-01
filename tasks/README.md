# 本仓库的任务卡

自 M1 起，本目录存放本项目的任务卡与 `TASKS.md`，格式与 skill 契约完全一致。这是刻意的
自举：格式由建造它的工作验证，每个里程碑都能对照本仓库的真实卡检查。

**格式真源** = `packages/skill/skills/task-card/references/task-format.md`（M1.1 起）。
`docs/design/` 下的文档只提供理由、决策与假设，不重复定义格式；本目录不发明本地变体。

```
tasks/
├── TASKS.md                        # 总账（唯一索引，最小 5 列）
├── .workflow-data/                 # 项目侧骨架数据（不属于任务；skill 只读）
│   └── <workflow>.skeleton.md
└── <task-id>/
    ├── task.md                     # 任务卡（front-matter steps 块 + 正文）
    ├── flow.yaml                   # 可选：工作流绑定（缺失 = 无工作流模式）
    └── progress.md                 # 可选：超 200 行时的明细外移（非第二状态源）
```

当前任务：`task-card-m1/`（2026-11-11 开卡的自举卡，格式契约的第一个真实用例）。
