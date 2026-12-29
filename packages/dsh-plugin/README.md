# dsh-task-card（DSH 插件包）

把 git 内的文本任务卡**只读投影**到 DeepSeek Harness Web UI 的可选插件。

- **只读**：插件永远不写任务状态；`task.md` / `TASKS.md` / `TASKFINISH.md` 是唯一权威。
- **自带 skill**：包内嵌 `task-card` skill，`apply()` 时用宿主 `ctx.skills.register()` 注册——
  装看板即可让 agent 使用任务卡，不必再单独装 skill（项目内同名 skill 优先级更高）。
- **没有 DSH 专属数据**：解析的就是 `task-card` skill 写出的同一套文件；没有 `flow.yaml`
  时进入「无工作流模式」。
- **只用主题 token**：颜色全部来自 DSH 主题（`--dsw-alias-*`），跟随浅色/深色与第三方主题。

当前状态：0.2.0（未发布）。插件包发布到 npm，可直接安装；也可以从源码构建安装。
需要 DSH 0.4.0-rc.1 或更新的 0.4.x（`engines.dsh: ^0.4.0-rc.1`；DSH 0.2.x/0.3.x 不再声明兼容）。

## 安装

**直接安装（推荐）**：

```powershell
dsh plugin --profile <profile> add dsh-task-card
```

**从源码构建安装**（在仓库根目录；`lib/` 不入库，所以必须先构建）：

```powershell
pnpm install
pnpm build
dsh plugin --profile <profile> add ./packages/dsh-plugin
```

装完**重启 DSH**（host 半侧在启动时加载）。入口只有一个：**右侧栏「+」→「任务卡」**
（2026-11-13 用户验收后移除左栏图标与中央全屏页；不做 header 常驻按钮，避免和第三方右侧栏插件冲突）。

## 界面能做什么

- 集合页：自适应卡片墙 + 三种样式（图标/简洁/彩色），状态/性质芯片筛选，10 张分页，焦点任务排第一。
- 卡片交互：整卡不再可点，**只有「标题 + 目标/下一步」区域进详情**；点卡 id 复制名称到剪贴板（粘到对话框用）。
  领域标签不参与看板聚合与筛选，只在卡详情显示该卡自己的标签。
- 详情：默认显示「结构化」（目标 / 验收 / 步骤 / 下一步）；「原文预览」是第二个页签，切过去才读 `task.md`
  （front-matter 与执行史折叠），字号跟随 DSH 全局。
- 字号：整个面板以 `--dsw-font-markdown-base-font-size` 为基准、`--dsh-content-font-size` 兜底
  （`dsh-opencode-palette` 的「字体字号」会同步影响任务卡）；Markdown 原文按主题的标题阶梯跟随。
- 流程：进度环 + 悬停流程地图（普通步 / decision 分支 / loop / retry），打开时定位到当前步骤。
- 动作：继续（新会话草稿，不发送）/ 执行（新会话自动运行）/ 新建任务 / 打开任务文件树 /
  复制相对与绝对路径；卡 id 可点击复制任务卡名称。
- 打开文件：任务文件与详情页「必读文档」默认在 DSH 右侧栏预览（用 DSH 自带预览器显示 Markdown、
  代码、图片等，文件变了自动刷新）；预览不了时（比如文件不在当前会话的工作区里）改用系统默认程序
  打开并提示原因；文件行末尾的图标按钮可直接用系统默认程序打开。
- 状态保留：切到预览再切回「任务卡」，看板停在现场（详情页与滚动位置），不回到列表首页；代价是访问过的面板在后台
  保持挂载。旧版 DSH 没有这项声明时退回默认行为。
- 只读告警：卡与总账状态或标题不一致、未注册卡、坏文件、数据目录缺失 → 告警条可展开明细。
- 顶栏 ⚙ 设置：改 `tasksDir` / `ledgerName` / `archiveName`，保存 = 写当前项目根的
  `task-card.config.yml`（没有就创建；只改这三个键、保留其他键与注释）；保存后立即生效，
  git 里会出现改动。这是插件**唯一**的写文件场景，任务数据仍然只读。
- 顶栏 ⓘ「数据源与版本」：生效的项目根、三个键的来源、总账/归档文件、插件版本（只读）。

## host 服务（任务数据只读，配置可写）

统一信封 `{ ok: true, data }` / `{ ok: false, error }`；方法不符 405 + `Allow`，未知路径 404。

| 路由 | 说明 |
|---|---|
| `GET /task-card/snapshot` | 读一次快照（总账、归档、全部卡、诊断） |
| `POST /task-card/refresh` | 重读快照（当前无缓存，语义占位） |
| `GET /task-card/card?id=<id>` | 单张卡 `task.md` 原文 |
| `GET /task-card/files?id=<id>` | 任务目录文件树（只读，跳过符号链接与忽略目录） |
| `GET /task-card/settings?projectRoot=<绝对路径>` | 当前项目生效的三个值 + 能否保存 |
| `POST /task-card/settings?projectRoot=<绝对路径>` | 校验并写入该项目根的 `task-card.config.yml` |

四条任务读路由都支持 `?projectRoot=<绝对路径>`：客户端按当前 DSH 会话的工作目录上报，用于多项目切换。

**项目根解析链**（自高到低，每个候选都要通过「数据目录存在」检查）：
插件行 `config.projectRoot` → 客户端上报的当前会话根（session `cwd`）→ 宿主默认工作目录 →
本地 link 安装时的仓库根 → 进程 cwd。绝对路径没有 `tasks/` 时**停在原地**返回空快照 + 诊断，
不会悄悄回退到别的仓库。

**数据目录**：项目根 `task-card.config.yml` 的 `tasksDir`（默认 `tasks`）> 插件设置/插件行 `dataDir`
> 默认。数据目录必须落在项目根内，越界拒绝读取。快照带 `configSources`（三个键各自的
`project` / `plugin` / `default` 来源）与 `configFile`（项目配置文件是否存在）。

## 构建与自检

```powershell
node scripts/build.mjs          # 产出 lib/index.js + lib/client.js + 内嵌 lib/skill/task-card
node scripts/build.mjs --watch  # 改源码即重建（skill 只在启动时复制一次）
node test/run.mjs               # 构建产物 + client 纯函数（28 项）
node test/snapshot.mjs          # host 快照/路由/设置/skill/边界（49 项）
npx tsc --noEmit -p tsconfig.json
```

开发循环：client 改动 → 重建 → 刷新页面即可；**host 改动必须重启 DSH**。完整说明见
[../../docs/DEVELOPMENT.md](../../docs/DEVELOPMENT.md)。

## 结构

```
src/
  host/      # 只读文件解析 + 路由 + 内置 skill 注册，构建到 lib/index.js
  client/    # React 面板 UI，构建到 lib/client.js
  shared/    # 共享类型与协议
test/        # 构建产物级自检（零依赖）
cordis.patch.yml  # bundle 层：插入插件行（M2.4 起）
assets/      # 图标与本地化资源
lib/skill/task-card/  # 构建产物：从 packages/skill 复制的内置 skill（不手改）
```

## 边界

- 宿主没有 `webServer`（TUI/headless）→ 插件不激活，不报错。
- 宿主没有 `skills` 服务 → 内置 skill 跳过注册，只告警；看板其余功能照常。
- 项目目录只读/没有写权限 → 保存设置返回 500 并原样报错；不会悄悄退化成插件配置。
- 宿主插槽/服务名变化 → 入口不出现但不抛错；按 `engines.dsh`（`^0.4.0-rc.1`）收紧或适配。
- DSH 0.4 起 `remote.session.openWorkspacePath` 已移除（0.2.3-alpha.3 改名）：「用系统默认程序打开」改用
  `remote.desktopFiles.open`，`inject` 用 `remote:desktopFiles`；宿主没有该服务时只影响系统程序打开，右侧预览照常。
- 同步读盘：数百张卡的快照在 30 ms 量级（300 卡实测 28–32 ms）；更大规模再评估异步与缓存。
