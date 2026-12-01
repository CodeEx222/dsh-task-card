# 第三方 skill 交接 brief（模板）

> 由 `node <skill>/bin/instantiate-skeleton.mjs map <map.yaml> --card <task.md> --brief` 生成。
> 本文件只作格式参考；实际 brief 以命令输出为准，运行时贴进调用说明。

```markdown
## 任务卡交接（task-card → <skill>；只读，不是状态副本）

- 任务：<id> / <title>
- 卡：<task.md>（唯一任务状态）
- 当前步骤：<Sx>（来自卡）
- 工作流：<workflow>
- 本步预期结果：
  - 产物：<path>
  - 命令：<run> | exit=0
  - 用户：<note>
- 你的本地文件（`task_plan.md`/`active.md` 等）只用于你自己的执行；不要写卡；不要用你的状态替代卡。
- 结束时返回：status / artifacts / checks / user_approval / 建议步骤变更。

## 回执后（所有者动作；skill 不执行）

1. 核对回执中的产物/命令 exit/用户节点；缺证据不勾卡。
2. 在卡内勾选当前阶段步骤，并在 `## 验证记录` 写一行证据（产物/命令/exit/验证人）。
3. 卡未更新前，不进入下一阶段；skill 的 `task_plan`/`active` 完成不算任务完成。
```

规则：

1. brief 由 task-card 生成，随调用说明传入；不改第三方 skill 的 `SKILL.md`。
2. 第三方 skill 的本地文件允许存在，但不是任务状态；恢复只读卡。
3. 只返回文字“已完成”不算证据；至少有一项产物/命令 exit/用户点头。
4. 回执不是状态；所有者按回执写卡、勾步骤、写验证记录，才算任务进度。
