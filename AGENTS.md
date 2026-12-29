回复始终使用简体中文。 思考过程使用简体中文。 工具调用说明、进度更新、界面文案等可见文本尽量使用中文；代码、命令、路径、配置键、工具/API 名称保留原文。

# Agent instructions（AI 会话在本仓库工作时遵守）

## 这个项目是什么

**dsh-task-card** —— 面向编码 agent 的文本优先任务卡框架。

- 任务是 git 内的 Markdown 文件：没有数据库、没有私有存储。
- 两层相互独立：`packages/skill`（agent 无关的 skill）与 `packages/dsh-plugin`
  （可选的只读 DSH UI 插件）。没装插件也能用 skill。
- DSH 插件是只读投影，**永远不写任务状态**。
- 核心任务模型不知道任何具体工作流（没有 `workflow` 字段、没有内置阶段）。
  工作流是外置数据 + 旁挂 `flow.yaml`；没有旁挂文件就是"无工作流模式"。
- 所有颜色来自 DSH 主题 token（`--dsw-alias-*`），不硬编码颜色。
- 本仓库**以中文为主**：文档、注释、提交信息使用中文；代码标识符按需使用英文。

## 当前状态

M1 **已完成**（2026-11-12 用户批准关单）。`design-v3` 当前为 **v3-R3 版**（R1 方向 2026-11-11 已批准；
R2 按方法论审计修复规格缺口；R3 补委派与回执 §3.8，2026-11-12 批准）。M1 交付：契约 v3、
`task-card` skill（薄入口 + 6 references + 6 templates + 零依赖 instantiate 脚本）、
示例数据与场景夹具、机制验证/对拍/盲判三层验收（138 + 55 + 13 + 30 项自测；盲判 13/13）。
归档卡：`tasks/task-card-m1/`（总账行已移入 `tasks/TASKFINISH.md`）。远程：
<https://github.com/CodeEx222/dsh-task-card>。npm `0.1.0` 已发布、仓库已公开（2026-12-02）；
发布流程与检查单见发布卡 `tasks/release-0-1-0/`。

**M2 已完成并关单**（2026-11-12 用户批准）：`packages/dsh-plugin` 可构建（esbuild，产物
`lib/index.js` + `lib/client.js`）并可本地安装；host 只读快照服务（`GET /task-card/snapshot` /
`POST /task-card/refresh`，配置优先级 + fail-soft diagnostics）；双入口 UI 骨架（左栏「任务卡」图标 +
中央四段面板；右栏 tab 经「+」引导卡打开，显示名「任务卡」）；归档卡 `tasks/task-card-m2/`
（总账行已移入 `tasks/TASKFINISH.md`）。skill 已安装到 `.agents/skills/task-card`
（用 `npm run skill:install` 同步；该命令同时安装 `framework-maintain` 维护流程 skill）。
框架维护流程已建立并关单（`tasks/task-card-maint/` 已归档），后续发现问题按 AGENTS「自举运行」规则处理。
2026-11-16 契约 v4.2：任务卡可声明 `docs` 项目文档引用（相对仓库根 `.md`，可放在 `tasksDir` 外），
新会话恢复时按 `recovery.md` §1.1 预读并写入 Resume 指针；`check` 对失效引用只告警；看板详情页可打开引用的文档。
2026-12-01 看板体验改进（卡 `tasks/board-preview-locate/`，同日用户实测通过并关单，归档行在 `tasks/TASKFINISH.md`）：
流程浮层打开时定位到当前步骤；任务文件与详情页「必读文档」默认在 DSH 右侧栏预览
（`sidebarRight.openResource`），预览不了时退回系统默认程序；详情默认「结构化」，原文预览切过去才读；切到预览再切回「任务卡」，看板停在现场。
设计见 design-v3 §5.8 (8)(9) 与失败边界 18–21。
同日统一 `flow.yaml` 的写入时机（卡 `tasks/flow-yaml-write-timing/`）：开卡阶段不写，阶段步骤实例化完成之后由项目适配层或执行该工作流的 agent 写，task-card 只读；契约升 v4.4、集成补丁 patch-version 0.2（归档行在 `tasks/TASKFINISH.md`）。
同日从那张卡派生问题卡 `tasks/evidence-label-false-alarm/`（同日修完关单，归档行在 `tasks/TASKFINISH.md`）：`check` 不再把证据行括号说明里的「文件：」「产物：」当成
产物路径（`gate-rules.md` §2b 第 7 条：要写在一个字段的开头）。

**当前进度（2026-12-01）**：M1–M3、M6、M7 已关单，M4 取消、M5 跳过；11-25 落地步骤归属评估
（契约 v4.3：开卡或改步骤前先评估、`preflight` / `drafts` / `fingerprint`、结论表与请求模板），
12-01 落地看板三项体验、`flow.yaml` 写入时机统一（契约 v4.4）与评估呈报模板（七段，只用于开卡确认）。
2026-12-12 执行回写修复（问题卡 `tasks/task-progress-writeback/`，契约 v4.5）：开工状态门（执行前卡必须是
`active`）、每完成一步用 `step` 命令写卡（一条命令同步 current/勾选/执行史/updated）、`from` 非 `task` 的步骤
必须带证据、`check` 新增「blocked 已开工」「完成记录与 current 不一致」两条告警、恢复包对 blocked 卡报
「可解阻塞 / 仍阻塞」；看板对 active 卡 3 天未更新显示「可能未回写」。版本升 0.2.0（未发布）。
2026-12-29 插件适配 DSH 0.4.0-rc.1（问题卡 `tasks/dsh-0-4-compat/`，2026-12-29 用户实测通过并关单，归档行在 `tasks/TASKFINISH.md`）：`engines.dsh` 改
`^0.4.0-rc.1`，系统默认程序打开迁到 `remote.desktopFiles.open`。
测试现状：12 个脚本、共 610 项（164 + 55 + 13 + 42 + 8 + 14 + 168 + 21 + 41 + 2 + 33 + 49）；
其中 `tests/integration-patch.mjs` 与 `tests/cli-symlink.mjs` 需要捕获子进程输出，受限会话里跑不起来。
0.1.0 已发布、仓库已公开（2026-12-02）；发布卡 `tasks/release-0-1-0/`（公开前检查单已勾完，余 S15 公开后验证）。

- 设计：[docs/design/design-v3.md](docs/design/design-v3.md)（§4.2 插件包结构、§1 硬不变量）
- 计划（M0–M6）：[docs/design/implementation-plan-v3.md](docs/design/implementation-plan-v3.md)（M3 段）
- 开发说明：[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)
- 测试与验收：[tests/README.md](tests/README.md)、[tests/ACCEPTANCE.md](tests/ACCEPTANCE.md)、`tests/blind/build.mjs`

## 已定决策（2026-11-10）

1. **名称**：`dsh-task-card`（DSH 插件包）；skill 包 `dsh-task-card-skill`，
   skill 名 `task-card`。
2. **仓库**：已公开（2026-12-02）。公开前按"快照重建"重建了提交历史，清掉内部材料与旧署名
   （2026-11-23 修正：内部材料一旦进入提交历史，只删除当前文件不够，必须在公开前重写相关提交）。
3. **结构**：monorepo 两包（`packages/skill`、`packages/dsh-plugin`）。
4. **skill 第一安装目标**：`.agents/skills`（DSH 与 OpenCode 通用）；Claude Code、
   Codex 由安装器支持，但不是第一目标。
5. **Superagent 定位**：保持独立；最多两个可选薄适配点
   （`integrations/superagent/`），禁止双写任务状态。
6. **M2 之前插件不发布**：包内 `private: true`，`cordis.patch.yml` 为空层 `[]`，
   避免误装进 DSH profile。**M2.4 起** patch 插入真实行以做本地安装闭环（包仍 private，
   仅支持本地目录安装，不发 npm）。**2026-11-23 修订**：0.1.0 起插件包发布到 npm，用户可用
   `dsh plugin --profile <名字> add dsh-task-card` 直接安装；从源码构建安装保留为备选。
7. **中文优先**：文档与提交信息用中文；英文摘要放在 `README.en.md`。
8. **R1 设计讨论结论（2026-11-11，用户逐项拍板，详见 design-v3.md §8）**：
   步骤状态机（frontmatter `steps:` 块 + 标准两态 checkbox，新卡步骤必填）；
   工作流三形态（ad-hoc/skill/defined）+ 纯函数实例化 + 骨架数据层
   （`tasks/.workflow-data/`，skill 只读）+ 三点哈希钉版；配置载体
   `task-card.config.yml`；总账最小 5 列；M1 增加 instantiate 小脚本
   （修订"首版无脚本"）；skill 薄入口 + 中文 description（英文版后续独立出）+ 零 git 依赖。
9. **执行者不记账（R3，2026-11-12）**：任务卡状态只由任务所有者写；skill/子代理只执行并回执
   （brief 8 字段 + receipt 7/3 字段）；委派者验证证据后记账；缺失靠对账 R1–R4；详见 design-v3 §3.8。
10. **版本号规则（2026-11-23，用户定）**：版本号三段；只修 bug 第三段 +1，新增小功能第二段 +1，
    大版本第一段 +1。首个发布版本 `0.1.0`（已发布）；npm 发布先于仓库公开（已按此执行）。
11. **发布自动化（2026-12-03）**：发 GitHub Release 触发 `.github/workflows/release-publish.yml`，
    Actions 跑测试与构建后 `npm stage publish` 进 npm 暂存队列，维护者在 npm 网页人工批准后上架；
    用 OIDC 可信发布，不存 `NPM_TOKEN`。只推 tag 不触发；tag 版本与
    `packages/dsh-plugin/package.json` 不一致时失败。见 `docs/DEVELOPMENT.md`「发布」与卡
    `tasks/ci-release-publish/`。除此之外仍不跑 PR 检查。

## 下一步

1. M0 已完成：M0.1 批准（2026-11-11）、M0.3 环境验证通过（记录见
   [docs/design/m0-env-validation.md](docs/design/m0-env-validation.md)）、
   M0.2 自举开卡（`tasks/task-card-m1/`，按 R1 完整契约开卡）。
2. M1 **已完成并关单**（2026-11-12，用户批准）：契约 → skill → 示例 → 自检与验证；
   验收证据见 `tasks/task-card-m1/task.md`「验证记录」与 `tests/ACCEPTANCE.md`；
   盲判 13/13 PASS。
3. M2 **已完成并关单**（2026-11-12，用户批准）：构建工具链 esbuild、host 只读快照服务、
   双入口 UI 骨架与本地安装/开发循环验证；证据见 `tasks/task-card-m2/task.md`「验证记录」，
   归档行在 `tasks/TASKFINISH.md`。
4. M3 **已完成并关单**（`tasks/task-card-m3/`，2026-11-13 18:54 用户批准）：集合页/详情页/交互/只读告警
   全部通过验收；自举验收记录与框架问题清单见原卡「验证记录 / S5」，归档行在 `tasks/TASKFINISH.md`。
   已交付：三样式集合页/筛选/分页、详情原文预览（字号跟随 DSH 全局）、继续/执行/重开（草稿）、
   跨项目根、任务文件树弹层（当时用系统默认程序打开；2026-12-01 起默认在 DSH 右侧预览）、复制相对/绝对路径、卡↔总账只读一致性告警；
   `category` 封闭 12 类（格式契约 v2）。自检：host 31 / client 26 / tsc 0；全量 139/55/13/35 PASS。
5. M4 **已取消**（`tasks/task-card-m4/`，2026-11-13 19:05 用户批准）：独立任务地图页与 M3 集合页
   重复——探索/实施只是标签驱动视图，档案卡/卡片流是版式，没有独立数据/写入/状态机逻辑；不执行实现。
   若未来仍需要该视角，优先作为 M3 集合页的筛选预设；只有真正不同的逻辑（阶段流转、依赖图编辑、
   拖拽排期、不同数据源）才另开卡。归档行在 `tasks/TASKFINISH.md`。
6. M5 **已跳过**（2026-11-13 用户多套主题实测正常，不开卡）：不单独做 token 重写与对比度实测，
   V6 依据改为「用户实测 + 默认主题自检」；计划文档保留原任务备查。
7. M6 **已完成并关单**（`tasks/task-card-m6/`，2026-11-13 23:45 用户批准）：稳定性边界（坏卡/300 卡）、
   三步文档、V1–V12 自检与首版验收全部通过；另将进度圆环定稿为「强调色弧线 + 半透明底圈」，
   字号定稿为 palette 优先、DSH 通用字号兜底。归档行在 `tasks/TASKFINISH.md`。
8. M7 **已完成并关单**（`tasks/task-card-m7/`，2026-11-13 23:45 用户批准）：①配置界面（保存写项目
   `task-card.config.yml`，行级更新保留注释与其他键）；②只保留右栏入口（移除左栏图标与中央全屏页）；
   ③看板包内置 `task-card` skill 并用 `ctx.skills.register` 注册，纯 skill 安装保留。
   归档行在 `tasks/TASKFINISH.md`。
9. **下一步**：0.1.1 已发布（npm `dsh-task-card@0.1.1`，2026-12-03；发布自动化上线——
   发 GitHub Release 触发 `.github/workflows/release-publish.yml`，Actions 暂存 +
   人工批准，见卡 `tasks/ci-release-publish/`）；仓库已公开（2026-12-02）；发布卡
   `tasks/release-0-1-0/` 只剩 S15 公开后验证与关单。
   真实项目试点已经发生，后续发现问题一律按框架维护流程开问题卡。

## 工作规则

- 回复使用简体中文。
- 文档使用 Markdown。
- 不把任何私有项目名、私有路径、本机绝对路径、个人账号写进本仓库；本仓库
  面向公开，只包含可公开内容。
- 每个设计变更都更新 `docs/design/design-v3.md`；重大结论必须带失败边界与验证方案。
- 增加规则/机制前先回答："如果这个判断错了，会在哪一步、以什么症状暴露出来？"
  答不上来就不要加。
- 不硬编码颜色；使用 DSH 主题 token。
- 提交信息使用中文，首行不超过 72 个字符。
- **自举运行（M2 起）**：本项目自身的开发任务（M2 及之后）用 task-card 系统管理
  （`tasks/` + 总账 + 门禁）；skill 已安装到 `.agents/skills/task-card`（不入库）。
  **该规则同样约束外部贡献者（2026-11-23 用户定）**：改动仓库内容先开任务卡，或在 PR 中说明关联的卡；
  框架问题走下面的维护流程。
  修改 `packages/skill/skills/task-card/` 后必须运行 `npm run skill:install` 同步已安装副本。
  使用中发现的框架问题**不要静默绕过**：走框架维护流程
  [`workflows/framework-maintain/SKILL.md`](workflows/framework-maintain/SKILL.md)
  （源码在 git 内，`npm run skill:install` 会把它安装为 `.agents/skills/framework-maintain`，
  技能名 `framework-maintain`，自动加载）；用户说「框架维护：<现象>」即触发，7 步为
  收集与复现→定位层→分级→决定动作→修复→回归→记录与收尾。
  P0/P1 问题按 [`templates/issue-card.md`](workflows/framework-maintain/templates/issue-card.md) 派生独立卡
  （`parent: <当前里程碑卡>`，不抢焦点），修完回归测试 + 盲判相关用例；P2 直接修并记执行史。

## 待定问题（负责人：用户）

- ~~构建工具链：tsdown 还是 esbuild~~ 已定（M2.1 选 esbuild；决策依据与失败边界见
  `docs/design/design-v3.md` §5.1）。
- ~~公开时间~~：已定——仓库 2026-12-02 公开（npm `0.1.0` 先发布、后公开，已按此执行）。
- M0 授权方式：M0.3 已实证安装需完全权限会话（或用户自行执行）；日常 profile 选择与是否接受重启桌面应用仍待定。
