# dsh-task-card（任务卡）

> **状态：0.1.0 首个发布版本。** skill 可直接使用（手动 copy 或安装器）；DSH 看板可选，
> 用 `dsh plugin add dsh-task-card` 直接安装，也可以从源码构建。

面向编码 agent 的**文本优先任务卡框架**。

- **一个任务 = 一张 git 内的 Markdown 任务卡**：没有数据库、没有私有存储，任何 CLI/agent 都能读写。
- **两层相互独立**：agent 无关的 skill 定义任务格式、生命周期门禁与恢复规则；可选的
  [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 插件把任务卡渲染成看板。
  **只装 skill 也能用**，看板只是投影。
- **能和别的 skill 一起跑**：任务卡是入口，已有的流程 skill 继续干自己的活；任务状态只有一份。
- **工作流是外置的**：核心任务模型不知道任何具体工作流；旁挂 `flow.yaml` 可把任务卡绑定到项目自定义的工作流。
  每一步按谁的规范做记在步骤的 `from` 上；开卡或改步骤时，agent 先把项目里的 skill 逐个评一遍，你确认后才落盘。
- **配色跟随 DSH 主题**：插件只使用 DSH 主题 token。
- **中文优先**：文档、提交信息以中文为主；英文摘要见 [README.en.md](README.en.md)。

![任务卡看板（示例数据）：集合页](docs/assets/board-overview.jpg)

## 它解决什么问题

长期任务很少一次会话做完：可能跨几天，中间会关窗口、换机器、上下文被压缩，甚至换一个 agent 接手。
聊天记录不是可靠的存储——会话一结束就没了，压缩后只剩摘要，不同 agent 之间也不共享。

任务卡的做法很土：**把任务状态写进 git 里的 Markdown 文件**。会话开着时它是工作台，会话关掉后它是唯一的存档。

举个具体的：一个跨三周、断断续续做的数据迁移。

1. 第一次会话开卡，目标与验收编号写进 `tasks/migrate-db/task.md`。
2. 第三天换机器，新会话读卡就知道做到哪、下一步是什么，不用你重讲一遍背景。
3. 中间你问「进度如何」，看总账 `TASKS.md`，不用翻聊天记录。
4. 第八次会话上下文被压缩，卡里的「下一步 + 已验证事实 + Resume 指针」仍然完整。
5. 关单时逐条对验收证据，而不是听 agent 说「做完了」。

整个过程没有任务数据库，只有仓库里的几个 Markdown；换 agent、换编辑器、换机器都不影响。

| 没有任务卡时 | 任务卡怎么处理 |
|---|---|
| 关掉会话后，agent 忘了做到哪 | 状态写在卡里：目标、验收、下一步、已验证事实、断点。新会话先读卡再动手 |
| 上下文被压缩，细节丢失；长上下文里模型越做越糊涂 | 恢复有预算：只读必读区（≤100 行），`context` 命令直接产出恢复包，不重读全部历史 |
| 任务越做越偏，最后交付的不是当初要的 | 开卡固定目标与验收编号 `A*`；方案取舍、关单前都重新对焦 |
| agent 说「做完了」，但拿不出证据 | 关单门禁逐条核对验收与证据（测试/命令/产物/用户点头）；只写「已完成」不算 |
| 多个子代理、多个 skill 各自记状态，互相覆盖 | 单写者：只有任务所有者会话能写卡；子代理和 skill 只交回执，由所有者验证后记账 |
| 任务一多就不知道先做哪个 | 总账 + 依赖字段 + 归档表；按依赖给候选，但不替你调度 |
| 半年后回来看不懂当时为什么这么定 | 关键决策只追加、执行史留痕，git diff 就是任务历史 |

### 与 plan with files 的关系

这个项目的起点是 [planning-with-files](https://github.com/OthmanAdi/planning-with-files) 这类
**把计划写进文件**的做法：用 Markdown 对抗上下文丢失、压缩和长会话漂移，而不是指望模型记住。
这个内核被完整保留：纯文本、git 内、无数据库、任何 agent 可读写。

任务卡在它之上补了三件事：

1. **从「计划」到「任务」**：卡有 id、目标、编号验收 `A*`、状态、步骤状态机（`S*`，可多级）、断点和
   Resume 指针。「完成」有判据，不再是一份自由格式的计划文档。
2. **从「一个文件」到「一套账」**：总账 + 归档 + 依赖 + 派生，多个任务、多个会话能串起来。
3. **从「自己写」到「能协作」**：开卡/检查点/关单三道门禁、单写者、委派 brief 与回执，
   以及与第三方 skill 的集成协议（下一节）。

一句话：plan with files 解决「计划放哪」，任务卡解决「任务怎么开、怎么续、怎么算完、怎么和别人一起做」。

## 三步上手

### 1. 只装 skill（插件可完全不装）

skill 就是一组 Markdown 规则加一个零依赖脚本，装到 agent 会扫描的 skill 目录即可：不需要构建，
不需要 DSH，也不需要装看板。

**方式 A：手动 copy（只要 skill 时最直接）**

源目录是仓库里的 `packages/skill/skills/task-card/`。把**整个目录**拷到目标位置，
目录名保持 `task-card`（与 skill 声明的名字一致）：

| agent | 项目级（跟仓库走） | 用户级（所有项目可用） |
|---|---|---|
| DSH / OpenCode | `<项目>/.agents/skills/task-card/` | `~/.agents/skills/task-card/` |
| Claude Code | `<项目>/.claude/skills/task-card/` | `~/.claude/skills/task-card/` |
| Codex | `<项目>/.codex/skills/task-card/` | `~/.codex/skills/task-card/` |

Windows 上 `~` 就是你的用户主目录（PowerShell 里写作 `$HOME`）。以项目级、DSH/OpenCode 为例（在目标项目根目录执行）：

```powershell
# 改成你 clone 本仓库的实际路径
$src = "E:\path\to\dsh-task-card\packages\skill\skills\task-card"
$dst = ".agents\skills\task-card"          # 用户级改成 "$HOME\.agents\skills\task-card"

New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item "$src\*" $dst -Recurse -Force

# 脚本随 skill 一起放
New-Item -ItemType Directory -Force -Path "$dst\bin" | Out-Null
Copy-Item "E:\path\to\dsh-task-card\packages\skill\bin\instantiate-skeleton.mjs" "$dst\bin\" -Force
```

验证（用户级安装把 `.agents` 换成 `$HOME\.agents`）：

```powershell
Test-Path ".agents\skills\task-card\SKILL.md", ".agents\skills\task-card\bin\instantiate-skeleton.mjs"   # 两个 True
```

升级时把旧的 `task-card` 目录删掉重拷，避免残留文件混版本。macOS / Linux 用 `cp -r` 拷同样两个
目录即可，目标路径相同。

> **为什么还要拷 `bin`**：`SKILL.md` 的恢复、校验与集成流程会调用
> `bin/instantiate-skeleton.mjs`（`check` / `context` / `map` 等）。只拷规则文档也能读，
> 但这些命令会缺失。

**方式 B：用安装器**

```powershell
node packages/skill/bin/install-skill.mjs --target agents --project .   # 项目级
node packages/skill/bin/install-skill.mjs --target agents               # 用户级
```

`--target` 可选 `agents`（DSH / OpenCode）、`claude`、`codex`、`all`；目标已存在时加 `--force` 覆盖。
安装器会一并拷好 `bin`；`--project` 模式还会把可选的集成补丁放到 `.agents/integrations/task-card.md`。

> **装看板就不用单独装 skill**：DSH 看板内置同一份 `task-card` skill，安装时自动注册。
> 两种装法二选一即可；项目里单独装的同名 skill 优先。

### 2. 开第一张卡

对 agent 说一句话即可：

> 开任务 给登录页加表单校验

agent 会按开卡门禁创建任务卡与总账：

```
tasks/
├── TASKS.md                 # 总账（可见性副本）
├── TASKFINISH.md            # 归档表（关单后追加）
└── login-page/
    └── task.md              # 任务卡（唯一权威）
```

常用话术（完整动作表见 skill 的 `SKILL.md`）：

| 你说 | agent 做什么 |
|---|---|
| 开任务 X | 先逐个 skill 评估每一步归谁管，按固定七段报给你（是什么活、归谁管、步骤、要你定什么）；你确认后过开卡门禁、建卡、登记总账（默认不抢焦点） |
| 加步骤 / 改步骤 / 评估任务 X | 同样先评估、按同一套格式报你确认后才落盘；已完成的步骤不动 |
| 继续任务 X | 恢复上下文；先对账再干活 |
| 检查点 / 存一下 | 刷新下一步与已验证事实，追加决策与执行史 |
| 关单 | 逐条核对验收证据；你点头后改 `done` 并归档 |
| 现在有什么任务 / 下一步做什么 | 扫总账，按依赖给候选（不替你调度） |
| 派给子代理 | 生成 brief、收回执、独立验证后记账 |

### 3. 安装 DSH 看板（可选）

**方式 A：直接安装（推荐）**

```powershell
dsh plugin --profile <profile> add dsh-task-card
```

包里带着构建好的产物，不用装依赖、不用构建。

**方式 B：从源码构建安装**（想改代码，或要用还没发布的最新改动时）

```powershell
# 前提：Node.js ≥ 22.19、pnpm、已安装 DSH
git clone https://github.com/CodeEx222/dsh-task-card.git
cd dsh-task-card
pnpm install
pnpm build                                             # 生成 packages/dsh-plugin/lib/
dsh plugin --profile <profile> add ./packages/dsh-plugin
```

构建要在仓库根目录做：构建脚本会读 `packages/skill/` 里的 skill 源，所以不能只把 `packages/dsh-plugin`
单独拷出去。

两种方式装完都**重启 DSH**，在右栏「+」里选「任务卡」（只保留右栏入口，不再占用左侧栏）。看板是**只读投影**：

- 三种卡片样式 + 状态/性质筛选 + 分页；焦点任务排第一；点卡 id 复制任务卡名称，点「标题 + 目标/下一步」区域进详情。
- 详情默认显示「结构化」（目标 / 验收 / 步骤 / 下一步）；「原文预览」是第二个页签（执行史折叠），切过去才读。
- 进度环 + 悬停流程地图（分支/循环/重试，打开时定位到当前步骤）、任务文件树（点文件在 DSH 右侧栏预览，
  也可用系统默认程序打开）、复制相对/绝对路径。切到预览再切回「任务卡」，看板停在现场。
- 卡片上可直接「继续（草稿）」「执行」「新建任务」。
- 卡与总账不一致时显示只读告警——插件不改任何任务文件。
- 顶栏 **⚙ 设置**：改数据目录 / 总账文件名 / 归档文件名，保存到项目 `task-card.config.yml`（不用手工编辑）。
- 顶栏 **ⓘ「数据源与版本」**：查看当前生效的项目根、三个键的来源与插件版本。

文件适合 agent 读写，不适合人扫视。看板补的就是这一层：

- 一眼看到所有任务的分布与卡点，不用逐个打开 Markdown；
- 长任务的阶段进度、分支/重试直接画出来；
- 卡与总账不一致时当场提示；
- 它只读文件，没有第二份数据，也不需要同步。

详情页默认「结构化」，验收、步骤和流程地图在一页里看完：

![任务卡详情（示例数据）：结构化视图与步骤地图](docs/assets/card-detail.jpg)

进度环悬停或点击，弹出这张卡的流程地图（分支、循环、重试、跳过）：

![流程浮层（示例数据）：分支、循环与重试](docs/assets/flow-popover.jpg)

## 让任务带上必读文档（可选）

任务的背景资料常常是仓库里已有的文档。在卡片的 front-matter 里声明，恢复时就会自动预读：

```yaml
docs:
  - docs/design/design-v3.md
  - plan/ROADMAP.md
```

- 路径相对仓库根，可以放在 `tasksDir` 外面；只认 `.md` 文件。
- 新会话恢复时按 `recovery.md` §1.1 的顺序预读，并把读过的文档写进 Resume 指针；`context` 命令会把它们列进恢复包。
- 引用失效（文件不存在、路径越界、重复、指向总账这类状态源）时 `check` 只告警，不拦。
- 看板详情页会显示「必读文档」，点一下在 DSH 右侧栏预览。
- 放哪儿是按被谁读的推荐布局（不强制）：只被一个任务读 → 该任务目录的 `docs/`；一个任务组共用 → 组父任务的 `docs/`；跨组共用 → `<tasksDir>/docs/`。

## 和别的 skill 一起跑

task-card 不试图做所有事：它管任务身份、状态与验收，具体怎么做交给项目里已有的流程 skill
（评审、发布、设计、调研……）。一张卡可以连续挂多个 skill，任务状态始终只有一份。

其中「所有者会话」指执行开卡/检查点/关单门禁、真正写卡的那个 agent 会话；被调用去干活的子代理
或 skill 不是所有者。

**接法一：把对方 skill 的步骤写进卡（最轻）**

开卡时如果某一步要按别的 skill 的规范做，就把它的步骤展开成卡内子步骤，文案写成
`skill:<name> <步骤>`（最多五层）。之后恢复只读卡，不再重新推导对方 skill 的阶段。

**接法二：映射 + 交接 brief（推荐）**

项目侧写一份 `integration-map.yaml`（格式见
[integration-map.yaml 模板](packages/skill/skills/task-card/templates/integration-map.yaml)），
声明「哪个 skill 的哪个阶段 → 卡内步骤 + 证据」：

- `node <skill>/bin/instantiate-skeleton.mjs map <map.yaml> --steps`：生成卡内阶段步骤；
- `node <skill>/bin/instantiate-skeleton.mjs map <map.yaml> --card tasks/<id>/task.md --brief`：
  生成交接 brief，调用对方 skill 时贴进说明。
- `node <skill>/bin/instantiate-skeleton.mjs preflight <草稿 task.md> [--base <现有卡>] [--eval <skill-eval.md>]`：
  落盘前校验，四件事任一不过就不该落盘（开卡或改步骤时用）；
- `node <skill>/bin/instantiate-skeleton.mjs drafts`：列出还没确认的开卡草稿。
- `node <skill>/bin/instantiate-skeleton.mjs fingerprint <task.md>`：打印一张卡（或草稿）当前的步骤指纹，写评估记录那一行时用。
- `node <skill>/bin/instantiate-skeleton.mjs check <卡…>`：结构校验（`--strict` 把告警升级成失败）；`context <卡>` 输出恢复包；
  `docs` 汇总被引用的项目文档、引用它的任务与缺失项。
- `node <skill>/bin/instantiate-skeleton.mjs step <卡> --done S5 --evidence "命令：… ｜ exit=0"`：每完成一步写回卡
  （一条命令同步 `current`、勾选、执行史、`updated`）；同族 `--start/--block/--unblock/--status`，`--dry-run` 只预览。
  执行前卡必须是 `active`；`from` 不是 `task` 的步骤必须带证据。

对方 skill 只读卡，不写卡；结束时交回执（产物、命令 exit、用户点头至少一项）。所有者会话核对后
勾步骤、写验证记录。对方自己的 `task_plan.md` / `active.md` 可以继续用，但它只是它自己的执行状态，
不是任务状态；恢复只读卡。

**接法三：L2 托管（可选，较重）**

用 `--project` 安装时，补丁会被复制到 `.agents/integrations/task-card.md`。手动 copy 的用户手里也有
这份文件（在 skill 目录的 `integrations/state-patch.md`），需要时把它复制到项目
`.agents/integrations/task-card.md` 即可。明确要「阶段步骤进卡、恢复只读卡」的完整流程 skill
可以读这份补丁；不读的 skill 按自己的默认方式运行，不受影响。默认集成并不需要补丁。

任务所有者会话和执行 skill 始终分开，规则只有两条：

- **单写者**：任务状态只由任务所有者会话写；子代理和其他 skill 只交回执，验证后由所有者记账。
- **冲突以卡为准**：skill 的本地状态和卡不一致时，以卡为准，报用户，不静默改。

所以并行执行、连续换 skill 都不会互相覆盖；状态坏了也只需要查一个文件。

## 配置

配置只有一个载体：**仓库根的 `task-card.config.yml`**（YAML，入 git，只含相对路径）。
文件不存在 = 全部默认。常用键：

| 键 | 默认 | 含义 |
|---|---|---|
| `tasksDir` | `tasks` | 数据根（相对仓库根） |
| `ledgerName` | `TASKS.md` | 总账文件名 |
| `archiveName` | `TASKFINISH.md` | 归档表文件名 |
| `stateFile` | `null` | 会话状态文件（skill 用；不配就不做焦点一致性校验） |

```yaml
# 只写要覆盖的键（仓库级配置，入 git）
tasksDir: plan/tasks
ledgerName: TASKS.md
archiveName: TASKFINISH.md
```

规则：

- **用界面改**：顶栏 **⚙ 设置** → 改三个键 → 保存。保存就是写当前仓库的 `task-card.config.yml`：
  没有就创建，只改这三个键，其他键与注释保留；保存后立即生效，不用重启。**git 里会出现这次改动，
  需要你提交**（配置跟项目走、换机器还在）。
- 优先级固定：`task-card.config.yml` > 插件行配置（老配置兼容）> 内置默认；未知键忽略。
- 生效值随时可在 ⓘ 浮层与空态「数据源」行看到；agent 会话开头也会报告一行生效配置。

## 排查

| 症状 | 先看什么 | 处理 |
|---|---|---|
| 看板 0 张卡，或提示「数据目录不存在」 | 顶栏 ⓘ 里的项目根 | 确认 DSH 会话开在目标仓库；或在设置里改数据目录 |
| 设置保存报错 | 错误提示 | 项目目录只读/没权限；或值不合法（数据目录必须是项目内相对路径）。项目设置不会退化到插件配置 |
| 卡片显示「未解析标题」/「数据告警」 | 展开告警条看明细 | 坏 YAML、缺 front-matter、`id` 与目录名不一致；按明细修文件（插件只报不改） |
| 卡状态/标题和总账对不上 | 只读一致性告警 | 以 `task.md` 为准改一处；插件不会改文件 |
| 面板还是旧行为 | 页面是否刷新过 | client 改动刷新页面即可；host 改动需重启 DSH |
| agent 找不到 task-card skill | 新会话的 skill 列表 | 装看板会自动注册；若项目里装过旧副本，项目版本优先，重新 copy 覆盖即可 |
| 插件装不上 / 升级 DSH 后插件不激活 | 包声明的 DSH 版本范围与启动日志 `incompatible-version` | 需要 DSH 0.4.x（0.4.0-rc.1 及以上）；在 DSH 的受限会话里执行安装会被拒，请在普通终端里执行；已发布旧版插件不支持 0.4 时，先更新插件（0.2.0 起支持） |

更多开发与安装细节见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)；契约与门禁见
[packages/skill/README.md](packages/skill/README.md)。

## 仓库结构

```
packages/
  skill/          # agent 无关的 skill（SKILL.md、references、templates、安装器）
  dsh-plugin/     # 可选的只读 DSH UI 插件（host + client 产物）
docs/
  design/         # 公开设计文档
examples/         # 匿名合成示例任务数据与工作流定义
tasks/            # 本项目自己的任务卡，自举验证格式
integrations/     # 可选集成（P2，不进入主路径）
tests/            # 契约测试与单元测试
scripts/          # 构建/发布辅助脚本
```

## 文档

- [docs/design/design-v3.md](docs/design/design-v3.md) — 架构与数据模型
- [docs/design/implementation-plan-v3.md](docs/design/implementation-plan-v3.md) — 里程碑与验收
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — 构建、测试与开发循环
- [packages/skill/README.md](packages/skill/README.md) — skill 安装、集成补丁与骨架工具
- [packages/dsh-plugin/README.md](packages/dsh-plugin/README.md) — 插件安装、路由与自检

## 设计原则

1. **文本是唯一权威**：任务卡与总账都在 git 里。
2. **没有插件也能用**：任务操作是文件读写 + 明确规则；界面只是投影。
3. **恢复读快照**：当前状态就地维护；历史留在追加式字段与 git 里。
4. **核心不含工作流**：通用任务核心 + 外置工作流定义 + 适配层。
5. **入口唯一、执行可替换**：任务从卡开始，流程交给外部 skill；状态只有一份。
6. **只用主题变量**：不硬编码颜色。

## 许可证

MIT，见 [LICENSE](LICENSE)。
