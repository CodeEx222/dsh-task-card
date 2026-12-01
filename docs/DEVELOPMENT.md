# 开发说明

## 仓库结构

```
.
├── package.json               # 私有 workspace 根（npm/pnpm workspaces）
├── pnpm-workspace.yaml        # packages/*
├── packages/
│   ├── skill/                 # agent 无关的 skill 包
│   │   ├── skills/task-card/  # SKILL.md + references/templates（唯一 skill 源）
│   │   └── bin/               # install-skill.mjs（复制到各 agent 的 skill 根）
│   └── dsh-plugin/            # DSH 插件包（只读 UI）
│       ├── src/{host,client,shared}/
│       ├── cordis.patch.yml   # bundle 层（插入插件行）
│       ├── assets/
│       └── package.json       # dsh.bundle.patch + dsh.client 声明
├── docs/
│   ├── design/                # 公开设计文档
│   ├── assets/                # README 截图（只含示例数据）
│   └── DEVELOPMENT.md
├── examples/                  # 匿名合成示例任务数据与工作流
├── tasks/                     # （M1）本项目自己的任务卡
├── integrations/              # 可选集成（P2）
├── tests/                     # 契约测试与单元测试
├── scripts/                   # 构建/发布辅助脚本
└── .github/                   # issue/PR 模板（默认不用；本地门禁见下）
```

## 本地门禁（默认，不依赖 GitHub）

本项目默认本地开发：不使用 GitHub Actions、不推送 CI；`.github/` 只保留 issue/PR 模板，
除非用户明确要求，不修改其中的 workflow。

提交前门禁：

1. **`npm run check:changed`**：检查工作区改动的任务卡（`check --strict`）；没有改动则跳过。
   改动 `flow.yaml` 也会映射到同目录的 `task.md` 一起检查。
2. **`npm run hooks:install`**：把本仓库 git hooks 指到 `.githooks/`；之后 `git commit`
   会自动跑 `--staged` 版本。该配置只改本仓库 `.git/config`，不动全局。
3. **绕过**：`git commit --no-verify`。只限明确知道原因时用；绕过不会在卡里留记录。
4. **全量**：`npm test`（测试套件）；`node scripts/check-changed.mjs --all` 检查全部任务卡
   （维护用，历史卡可能有意料外的告警/失败，先看再决定是否修）。

步骤归属的核对（契约 §4.7）只告警，不会让提交变红。

改了 skill 的规则文档、模板或 `instantiate-skeleton.mjs` 之后：

- 契约（`references/task-format.md`）是唯一真源：先改它并升版本号、在文末追加变更记录，再改 skill、脚本、示例。
- 门禁自验（`references/gate-rules.md` §5）：正常输入能过、故意造错能红。步骤归属评估的正反例在 `tests/skill-eval.mjs`。
- 落盘前校验：`node packages/skill/bin/instantiate-skeleton.mjs preflight <草稿 task.md> [--base <现有卡>] [--eval <skill-eval.md>] [--allow-skill <name>]`
  ——开卡或改步骤时，四件事任一不过就不落盘；`--base` 给了就只查本次新增或改动过的步骤。
- 开卡暂存：`node packages/skill/bin/instantiate-skeleton.mjs drafts` 列出数据根下 `.drafts/` 里还没确认的草稿。
- 取指纹：`node packages/skill/bin/instantiate-skeleton.mjs fingerprint <卡或草稿 task.md>` 打印当前的步骤指纹，写执行史「skill 评估」那一行时用。
- 改了 `packages/skill/skills/task-card/` 下的文件要跑 `npm run skill:install` 同步已安装副本；看板要重新构建（内置 skill 副本随构建复制）。
- `npm run typecheck`、`npm test` 都要启动子进程。在禁止子进程管道的受限会话里，它们可能没有真正执行却返回 0；
  这时直接跑 `node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json`
  和 `tests/README.md` 里的各个测试脚本。`tests/integration-patch.mjs` 与 `tests/cli-symlink.mjs` 本身就要捕获子进程输出，在这类会话里跑不起来。

## skill 层

skill 的唯一源是 `packages/skill/skills/task-card/`。安装到 agent 的 skill 根：

```powershell
node packages/skill/bin/install-skill.mjs --target agents
```

目标：`agents`（`.agents/skills`，DSH + OpenCode）、`dsh`（`.dsh/skills`）、
`claude`（`.claude/skills`）、`codex`（`.codex/skills`）、`all`。加 `--project`
安装到当前项目而不是用户目录。

看板**内置同一份 skill**：构建时把 `packages/skill/skills/task-card/` 复制到
`packages/dsh-plugin/lib/skill/task-card/`，host 在 `apply()` 里用 `ctx.inject(['skills'], …)`
+ `ctx.skills.register()` 注册（M7）。因此「装看板」= 看板 + skill；上面的安装器只用于
「只装 skill」或非 DSH 的 agent。项目里单独装的同名 skill 优先级更高。

## 插件层（M2 起）

工具链（M2.1 拍板）：TypeScript 源 + esbuild；产物 `lib/index.js`（host，ESM）与
`lib/client.js`（client，`window.__ModuleLoader__.load({id, factory})` 懒加载 CJS 工厂外壳）。
决策依据与失败边界见 `docs/design/design-v3.md` §5.1。

1. 安装依赖（首次 / 锁文件变化后）：`pnpm install`。
   受限会话会被 `%LOCALAPPDATA%` 的 pnpm 全局 store 锁拒绝，需完全权限会话（同 M0 结论）。
2. 构建：`pnpm --filter dsh-task-card build`，等价 `node packages/dsh-plugin/scripts/build.mjs`。
   构建脚本直接调 esbuild CLI 包壳：esbuild 的 JS API 会 spawn 带管道的服务进程，受限会话里会 EPERM。
3. 自检：`pnpm --filter dsh-task-card test`（host 快照/路由/设置/skill/边界 + client 纯函数，共 82 项：快照 49 + 自检 33）+
   `pnpm --filter dsh-task-card typecheck`。
4. 开发循环：`node packages/dsh-plugin/scripts/build.mjs --watch`（改源码即重建）。
5. 装进本地 DSH profile（需完全权限会话或用户自行执行）：
   `dsh plugin --profile <name> add <packages/dsh-plugin 的绝对路径>`。
6. 验证 bundle 层：`dsh --profile <name> --dump-config`。
7. 启动 DSH 并打开侧边栏看板；迭代：重新构建 → 刷新页面（client）；host 改动需要重启 DSH。
   **开发循环已实测（2026-11-12）**：改 `src/client/index.tsx` → `node scripts/build.mjs` → 浏览器刷新，
   右侧栏「+」引导卡、显示名改名等改动均无需重启 DSH 即生效（client 半侧按文件 revision 重新加载）。
   **v4 注意（2026-11-13）**：新增 `GET /task-card/card` 路由与 `category`/步骤图快照字段属于 host 半侧，
   只刷新页面看不到原文预览与新字段，必须重启 DSH。**v4.4 追加**：快照/原文/文件树路由支持
   `?projectRoot=<绝对路径>`（客户端按当前 session.cwd 上报；host 在显式 config 后优先该根，
   绝对路径无 tasks/ 时停在原地返回空态）；v4.5 新增 `GET /task-card/files?id=<card>`（只读任务文件树）。
   这些也改 host 半侧，验证前必须重启 DSH。用户侧常见症状（0 卡、读错目录、告警含义）见
   [README「排查」](../README.md#排查)。

### v4 界面结构（M3）

- `src/client/model.ts`：颜色 token、三样式元数据、`category` 12 类、类型色混合、配色强度、派生状态/旗标、排序/统计、流程汇总。
- `src/client/icons.tsx`：内联 SVG 图标（零依赖；不 import DSH Client 原语包）。
- `src/client/markdown.tsx`：详情原文预览的轻量 Markdown 渲染（不写 `dangerouslySetInnerHTML`；
  执行史章节默认 `details` 折叠）。
- `src/client/flow.tsx`：进度环 + hover 流程浮层（普通步/decision/loop/retry/出入口，多级竖线泳道；打开时定位到当前步骤）。
- `src/client/index.tsx`：顶栏（三样式/新建/刷新）、统计胶囊、卡片、详情、新建任务弹窗、宿主会话动作、文件打开。
- 会话动作只调用宿主能力：`sessions.create/retain` + `conversation.input.requestDraftInitialization`
  （继续=草稿不发送）+ `session.prompt`（执行=自动提交）+ `sidebarRight.openResource`
  （任务文件与必读文档=交给 DSH 右侧栏预览）+ `remote.session.openWorkspacePath`
  （预览不了时=系统默认程序打开）；插件仍不写 `tasks/`。

M2.4 起 `cordis.patch.yml` 已插入真实条目（`id: dsh-task-card`），本地目录安装即可在
DSH 里看到「任务」页签与四段空面板；0.1.0 起插件包发布到 npm，可直接
`dsh plugin --profile <名字> add dsh-task-card` 安装。

## 发布

本仓库是公开定位的仓库：只提交可公开内容，本地私有材料不纳入版本库（见 `.gitignore`）。

**内部材料一旦进入提交历史，只删除当前文件不够**——必须在公开之前重写相关提交；
公开之后无法收回（2026-11-23 的教训）。

版本号规则：三段 `主.次.修`；只修 bug 第三段 +1，新增小功能第二段 +1，大版本第一段 +1。
根目录与两个包的 `package.json`、`SKILL.md`、`CHANGELOG.md` 同步。

发布步骤（顺序不能换）：

1. 内容检查：`git ls-files` 中不应出现任何本地私有目录；当前目录**和全部提交历史**都扫描过
   私有项目名、私有路径、本机绝对路径、个人邮箱；Markdown 相对链接都能解析；
   `npm test`、构建、类型检查全部通过。
2. 打包核对：`pnpm install` → `pnpm --filter dsh-task-card pack`（`prepack` 会先构建），
   确认压缩包里有 `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`lib/skill/task-card/`、`LICENSE`。
3. npm 发布：`pnpm --filter dsh-task-card publish`。发布后用一个一次性 profile 验证
   `dsh plugin --profile <名字> add dsh-task-card` 能装上。
4. 仓库公开：**npm 必须先于仓库公开**（README 的首选安装方式依赖 npm 包）。
5. 公开后：用未登录窗口访问、匿名 clone 跑 `npm test`、照 README 走一遍安装。

skill 包（`dsh-task-card-skill`）目前保持 `private: true`，不发布。

## DSH 插件参考

- 官方插件文档：<https://deepseek-harness.github.io/deepseek-harness/en/develop/basic/>
- 打包/发布教程：<https://deepseek-harness.github.io/deepseek-harness/en/develop/basic/publish.md>

## 备注

- DSH peer 包（`@deepseek-ai/dsh-*`）需要同时声明在 `peerDependencies` 与
  `devDependencies`，以保证宿主实例被共享。
- `engines.dsh` 必须声明支持的 DSH 版本范围；超出范围的 bundle 会被安装/启动拒绝。
