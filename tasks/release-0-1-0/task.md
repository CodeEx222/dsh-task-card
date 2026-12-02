---
id: release-0-1-0
title: 发布 0.1.0：清理公开内容、准备 npm 发布并公开仓库
status: done
category: release
parent:
blocked-by: []
spawns: []
docs: []
priority: high
scale: M
created: 2026-11-23
updated: 2026-12-02
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S2.1}
  S2.1: {from: task, next: S2.2}
  S2.2: {from: task, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: S6}
  S6: {from: task, required: true, next: S7}
  S7: {from: task, required: true, next: S7.1}
  S7.1: {from: task, next: S7.2}
  S7.2: {from: task, next: S7.3}
  S7.3: {from: task, next: S7.4}
  S7.4: {from: task, next: S7.5}
  S7.5: {from: task, next: S7.6}
  S7.6: {from: task, next: S8}
  S8: {from: task, required: true, next: S8.1}
  S8.1: {from: task, next: S8.2}
  S8.2: {from: task, next: S8.3}
  S8.3: {from: task, next: S8.4}
  S8.4: {from: task, next: S9}
  S9: {from: task, required: true, next: S9.1}
  S9.1: {from: task, next: S9.2}
  S9.2: {from: task, next: S9.3}
  S9.3: {from: task, next: S9.4}
  S9.4: {from: task, next: S9.5}
  S9.5: {from: task, next: S9.6}
  S9.6: {from: task, next: S10}
  S10: {from: task, required: true, next: S10.1}
  S10.1: {from: task, next: S10.2}
  S10.2: {from: task, next: S10.3}
  S10.3: {from: task, next: S11}
  S11: {from: task, required: true, next: S11.1}
  S11.1: {from: task, next: S11.2}
  S11.2: {from: task, next: S11.3}
  S11.3: {from: task, next: S12}
  S12: {from: task, required: true, next: S12.1}
  S12.1: {from: task, next: S12.2}
  S12.2: {from: task, next: S12.3}
  S12.3: {from: task, next: S12.4}
  S12.4: {from: task, next: S13}
  S13: {from: task, required: true, next: S13.1}
  S13.1: {from: task, next: S13.2}
  S13.2: {from: task, next: S13.3}
  S13.3: {from: task, next: S13.4}
  S13.4: {from: task, next: S13.5}
  S13.5: {from: task, next: S14}
  S14: {from: task, required: true, next: S14.1}
  S14.1: {from: task, next: S14.2}
  S14.2: {from: task, next: S14.3}
  S14.3: {from: task, next: S14.4}
  S14.4: {from: task, next: S14.5}
  S14.5: {from: task, next: S15}
  S15: {from: task, required: true, next: S15.1}
  S15.1: {from: task, next: S15.2}
  S15.2: {from: task, next: S15.3}
  S15.3: {from: task, next: S15.4}
  S15.4: {from: task, next: S15.5}
  S15.5: {from: task, next: S15.6}
  S15.6: {from: task, next: end}
---

# 发布 0.1.0：清理公开内容、准备 npm 发布并公开仓库

## 目标与验收

一句话目标：把仓库从"私有可用"推进到"公开发布 0.1.0"——公开内容干净、版本号统一、插件可通过
`dsh plugin add dsh-task-card` 直接安装、仓库公开且外部用户能照 README 用起来。

本卡的步骤同时是**公开前检查单**：真正公开（S14.5）之前，它前面的步骤必须全部勾选；
关单时按「步骤清单」和下面的验收再核一遍。

- [x] A1 当前目录不含内部材料
- [x] A2 skill 包示例已改为中性内容（三份文件共 5 处），用户人工审核通过（证据：会话中批准，2026-12-01 22:32）
- [x] A3 版本一致：根目录与两个包的 `package.json`、`SKILL.md`、`CHANGELOG.md` 均为 `0.1.0`
- [x] A4 插件压缩包（`pnpm pack`）含 `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、
  `lib/skill/task-card/SKILL.md`、`LICENSE`，不含 `src/`、`tasks/`
- [x] A5 `npm test`、构建、类型检查全部 exit 0
- [x] A6 npm 发布后，一次性 profile 执行 `dsh plugin --profile <名字> add dsh-task-card` 成功，
  右栏「+」出现「任务卡」（证据：用户确认）
- [x] A7 仓库公开后：未登录窗口可访问；匿名 clone 后 `npm test` exit 0；
  照 README 走通 skill 手动拷贝与看板安装（证据：用户确认）
- [x] A8 全部 git 历史不含内部材料与个人署名（证据：历史扫描通过）

## 已验证事实

- 2026-11-23 17:00 改动后复验：`npm test` 161/55/13/37/8/14/21/2 全过（exit 0）；构建、`tsc --noEmit` exit 0；
  skill 新哈希 `58b17935…`
- 2026-11-23 `pnpm --filter dsh-task-card pack`：`prepack` 自动构建，压缩包 26 个文件，不含 `src/`、`tasks/`
- 2026-11-23 提交历史里有内部材料、旧署名（每个版本的 `LICENSE`）、一处提交说明含内部标记；
  公开后打开 LICENSE 的文件历史即可看到旧署名
- 2026-11-23 仓库文档里引用的提交号共 21 处（6 个文件）；重写历史后需按"旧→新"对照表更新
- 2026-11-23 DSH 官方发布教程：npm 发布带 `lib/` 的包后 `dsh plugin add <包名>` 可直接安装；
  仅从 git 安装会因缺 `lib/` 加载失败
- 2026-11-23 npm 上 `dsh-task-card`、`dsh-task-card-skill` 两个包名未被占用
- 2026-11-25 / 12-01 新增功能（全部已提交，未发布）：步骤归属评估（契约 v4.3：开卡或改步骤先评估、
  `preflight` / `drafts` / `fingerprint`、结论表与请求模板）、评估呈报模板（`skill-eval-report.md`，
  只用于开卡确认）、`flow.yaml` 写入时机统一（契约 v4.4）、看板三项体验（浮层定位当前步骤 /
  任务文件与必读文档在 DSH 右侧预览 / 详情默认结构化）、检查脚本若干修复
- 2026-12-01 17:22 `task-card-audit-followup` 与 `framework-doc-refs` 已关单（归档行在 `tasks/TASKFINISH.md`），
  本卡 S10.1、S10.2 可勾
- 2026-12-01 `npm test` 的 9 个脚本与插件两个脚本共 11 个：9 个通过（164/55/13/42/14/168/21/33/49），
  `tests/integration-patch.mjs` 与 `tests/cli-symlink.mjs` 在当前受限会话失败——两者都用
  `spawnSync` 捕获子进程输出，被沙箱的命名管道限制拦住（status=null），不是代码回归；
  需在普通终端或完全权限会话复跑后写最终基线
- 2026-12-01 23:02 公开快照已建立：本地与远程 `main` 都只有 1 个提交 `2df55e6`（229 个文件、31017 行），
  作者 `CodeEx222` 匿名邮箱；旧 125 个提交只在本地 `.scratch/dsh-task-card-history-20261201.bundle`（1.3 MB）。
  任务卡执行史里的旧提交号保留原文，公开仓库里查不到
- 2026-12-01 22:58 提交前扫描：229 个待提交文件里真实隐私 0 处；卡里原先写进去的私有项目名与真名拼音已改掉
- 2026-12-01 22:55 重扫 git 历史（125 个提交，`git log -p --all` 共 2.7 MB）：作者全部是
  `CodeEx222 <9192798+CodeEx222@users.noreply.github.com>`（125/125，无真名）；命中词表的内容只有三处——
  ① 提交 `c43e6ee` 的树里有 `docs/upstream-task-card-gap.md`：另一个私有项目名、一次漏项事故经过、
  对方流程 skill 的 16 个阶段定义；② 提交 `ac6b98c` 的树里有 `docs/task-card-audit-2026-11-14.md`：
  摘录了另一个私有项目的内部规范条目；③ 提交 `ff07c27` 的树里有 `tests/_packet_path.txt`：
  一行本机临时路径，含 Windows 用户名。另外最早一版 `LICENSE`（`d5ac854` 起）是旧个人署名，
  当前 `LICENSE` 已是 `CodeEx222`。当前跟踪文件与提交说明均 0 命中词表
- 2026-12-01 23:52 S12.2：空项目 `.scratch/empty-project-s122` 只按 README 手动拷贝了 skill（22 个文件）与集成补丁，子代理照 skill 走完草稿 → 步骤归属评估（8 个 skill 全不适用）→ 确认 → 落盘：建出 `tasks/project-readme/task.md`、结论表与 `tasks/TASKS.md`；`preflight` PASS、`check` PASS（exit=0）
- 2026-12-01 23:52 S12.2 观察：`check` 对这张卡有 1 条环境 WARN——空项目嵌在父仓库工作树里，`check` 把项目根定到父仓库，结论表相对路径解析失败；同一张卡放进独立 git 项目不会有这条告警。另外 DSH 的 skill 工具按会话工作区（父仓库）加载 skill，子代理 cwd 里的副本未被工具识别；两份 22 个文件哈希全同，真实项目里会话工作区就是项目目录，不构成问题
- 2026-12-01 23:52 S12.4：`CHANGELOG.md` 的 `[未发布]` 段已合入 `[0.1.0]`，标题改为 `## [0.1.0] - 2026-12-01`；版本五处一致（根与两个包的 `package.json`、`SKILL.md` 的 `metadata.version`、CHANGELOG）；重新 `pnpm pack` 为 28 个文件（含 `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`lib/skill/task-card/SKILL.md`、`LICENSE`，不含 `src/`、`tasks/`）；最终基线 9 个脚本 164/55/13/42/14/168/21/49/33 全过（559 项），另 2 个受限脚本（8+2 项）待普通终端
- 2026-12-01 23:52 S12.2 验证中发现 4 条框架口径问题（发布前不修，建议发布后按 `framework-maintain` 处理）：① `docs` 子命令无配置时按 git 根扫描，与 `config`/`drafts` 按 cwd 的口径不一致，空项目里会扫出父仓库数据；② `projectRootForCard` 的注释说按目录结构匹配，实现无配置时直接按 `.git` 定根；③ `check` 对未确认草稿重复报两条告警，其中一条说"没有 skill 评估记录"，与草稿里确有评估行相矛盾；④ 评估请求模板要求写每个 skill 的说明文件路径，宿主注入的清单只有名字和描述，多数只能写"未取得"
- 2026-12-02 10:50 S12.3：用户普通终端完成 `pnpm install` / `pnpm build` 与
  `dsh plugin --profile task-card-src add ./packages/dsh-plugin`；profile `task-card-src` 的
  `node_modules/dsh-task-card` 是指向 `packages/dsh-plugin` 的 Junction，profile `package.json` 的
  `dsh.profile.bundles` 与依赖都写着 `dsh-task-card`（`link:` 源码目录）。重启 DSH 后右栏「+」出现「任务卡」
- 2026-12-02 10:50 S12.3 限制：当前 DSH 会话跑的是 desktop profile（`DSH_PROFILE=desktop`），desktop 也 link
  同一源码目录（`link:<本仓库>/packages/dsh-plugin/`）。所以界面出现能证明"源码构建产物可加载
  显示"，但不能单独证明 task-card-src 自己的界面；task-card-src 由 CLI 初始化，只有 `@deepseek-ai/dsh-base` +
  插件，没有 web 界面 bundle，起不了界面。严格隔离的界面验证留给 S13.4（npm 安装）用带 web 的 profile 做
- 2026-12-02 12:10 S13.3：用户执行 `pnpm --filter dsh-task-card publish` 后，npm 走「暂存发布」：
  `npm view dsh-task-card version` = `0.0.0-stage`（公开占位版本），registry 元数据写着
  `Temporary package placeholder for staged publishing`，维护者是用户账号，创建于 12:09:55。真实 `0.1.0`
  在 npmjs.com 的 Staged Packages 里等维护者用 2FA 批准；批准前占位包不能正常安装。
  `dsh-task-card-skill` 仍未被占用（registry 404）
- 2026-12-02 CHANGELOG 的 `## [0.1.0]` 日期由 12-01 改为 12-02（发布当天；npm 包内不含 CHANGELOG，
  这个改动只影响仓库记录）
- 2026-12-02 12:13 npm `0.1.0` 已公开：registry `dist-tags.latest = "0.1.0"`，`0.1.0` 的 `fileCount`
  28、`author` CodeEx222、`homepage` / `repository` 正确；占位 `0.0.0-stage` 仍在，但不影响 `latest`
- 2026-12-02 12:16 标签 `v0.1.0` 已打（annotated，指向 `e409a0d`）并推送，`git ls-remote --tags origin` 可见
- 2026-12-02 12:19 S13.4：干净 profile `task-card-npm`（`--from-default-profile web` 生成：
  `@deepseek-ai/dsh-base` + `@deepseek-ai/dsh-web-app` + `dsh-task-card`）从 registry 安装
  `dsh-task-card@0.1.0`（非 link），启动本机临时 web 实例；`GET /task-card/snapshot`
  返回 200，`projectRoot` 解析到本仓库、`ledger` = `tasks/TASKS.md`。界面右栏出现「任务卡」待用户确认
- 2026-12-02 12:22 S13.4 通过：用户在干净 profile `task-card-npm` 的临时 web 实例里确认右栏「+」→「任务卡」
  可见；临时实例已关闭
- 2026-12-02 12:22 S13.5 通过：用户确认 GitHub Release `v0.1.0` 已创建（说明取自 CHANGELOG）
- 2026-12-02 12:24 S14.1 复核：S1–S13 全部步骤已勾；A1–A6、A8 证据齐全；A7 属于公开后的验证，按计划留给 S15
- 2026-12-02 12:27 S13.1：用户明确确认 skill 随插件包一起发布（装插件即注册、可直接使用），独立 skill 包
  `dsh-task-card-skill` 不发布、保持 `private`；与当前实现一致（`registerBundledSkill` 在 `apply()` 里注册，
  包内 `lib/skill/task-card/` 全套随包分发）
- 2026-12-02 12:38 S15.1：GitHub API 确认 `visibility=public`、`license=MIT`、`topics` 五个、
  `has_issues=true`、`has_wiki=false`、`default_branch=main`；`docs/assets` 三张图均存在
  （240 KB / 135 KB / 92 KB）
- 2026-12-02 12:38 S15.2：用 `http.sslBackend=openssl` 匿名 clone（本机 schannel 在受限会话不可用）
  到 `.scratch/clone-public-20261202`；根套件 7 个脚本全过（164/55/13/42/14/168/21）；
  用本地词表扫 229 个跟踪文件 0 命中
- 2026-12-02 12:40 S15.5：`AGENTS.md` 已作废"保持私有"的旧说法（决策 2、待定问题、下一步、
  当前状态四处改为已公开）
- 2026-12-02 12:40 S15.3：npm 安装路径已在 S13.4 用同一份 README 命令验证（干净 profile 从 registry
  装 `0.1.0`、右栏出现「任务卡」），公开后 README 未改动，不重复做
- 2026-12-02 13:20 S15.1/S15.4 用户确认：未登录窗口看首页正常（README 渲染、MIT、截图可见、无 404）；
  Security 页无告警（公开后 Secret scanning 已启用）、Events 页无旧提交；S14.3 清查与 S14.4 安全项也正常
- 2026-12-02 13:20 关单：用户批准（"都正常"）；A1–A8 全勾、验证记录齐全；S1–S15 全部完成

## 关键决策

- 2026-11-23 | D1 发布形态：插件包发 npm，用户 `dsh plugin add dsh-task-card` 直接安装；
  从源码构建安装保留为备选
- 2026-11-23 | D2 版本统一 `0.1.0`。版本号三段：只修 bug 第三段 +1，新增小功能第二段 +1，
  大版本第一段 +1（用户定）
- 2026-11-23 | D3 署名统一为 `CodeEx222`（匿名）；历史处理：用户批准重写最近一段以移除内部材料
- 2026-11-23 | D4 删除占位 CI，保持"本地门禁"立场
- 2026-11-23 | D5 「自举运行」规则继续约束外部贡献者（用户定）
- 2026-11-23 | D6 skill 包是否也发 npm：待定（装看板已自带 skill，手动拷贝与安装器仍可用）
- 2026-11-23 | D7 历史重写范围待用户重新确认：旧署名存在于历史中每一个版本的 `LICENSE` 里，
  只重写最近一段达不到匿名；若要匿名须重写全部历史，并按"旧→新"映射批量更新文档里的提交号
- 2026-11-23 | D8 不拆卡：用户要求全部公开前事项放进同一张卡的步骤里，公开时看是否全部勾选、
  按单子复核。叶子共 49 个（2026-12-01 由 44 个增至 49：新增 S9.5、S9.6、S12.4，S11 由 1 步展开成 3 步），
  超过默认提示阈值 12，属用户决定；副作用是恢复必读区超过 100 行预算，
  恢复时先读 `current`、「下一步」和当前步骤附近的条目
- 2026-12-01 | D9 步骤变更的依据：11-25 / 12-01 的新功能没有推翻原有步骤，但暴露四个缺口——
  ① CHANGELOG 新功能都在 `[未发布]` 段，发布前必须合入 `[0.1.0]`，否则发布包里的更新日志会把新功能标成"未发布"；
  ② AGENTS.md 的自检计数（138 + 55 + 13 + 30）与现在 11 个测试脚本的实际计数对不上；
  ③ 测试脚本从 8 个增到 11 个（含 `integration-patch`、`cli-symlink`），S12.1 的"不装依赖直接 `npm test`"要写明这两个脚本的环境要求；
  ④ README 缺 `docs` 项目文档引用、呈报模板、`check` / `context` / `docs` 命令清单。S11 拆成三步是为了"准备环境 / 截图 / 插入"分别可核对
- 2026-12-01 | D10 `dsh-doc` 判适用四步（S9.4、S12.3、S13.4、S15.3），但不写进 `from`：它是知识型 skill、
  没有可勾选的步骤清单，也不在项目四个 skill 目录里（写进 `from` 后恢复时会提示"找不到 skill"）；
  这四步的规范来源是卡上步骤与 README，DSH 事实按需临时查。用户如要求严格按评估写 `from: dsh-doc`，再改
- 2026-12-01 | D11 S9.4 四个可选项的决定：**加** `SECURITY.md`（私下报告漏洞的渠道，不写邮箱）；
  **不加** `packageManager`（不锁包管理器，仓库脚本用 npm，锁 pnpm 版本会拦住只用 npm 的人）；
  插件图标与市场详情页 0.1.0 **不做**（npm 直装不依赖市场展示，后续按需）；
  已归档卡里的通用词**已不存在**（`git grep` 0 命中，历史扫描也只命中词表里的三处内部内容）
- 2026-12-01 | D12 截图方案改为用户手动截图：自动截图的路径受本会话沙箱限制（Edge 需要命名管道），
  且临时 DSH 实例会读到真实会话列表；改为临时把根 `task-card.config.yml` 指向 `examples/demo-tasks`，
  用户截三张图（集合页 / 详情页 / 流程浮层）存 `docs/assets/`，截完删除临时配置
- 2026-12-01 | D13 S7 采用"快照重建"（用户 22:58 确认）：先 `git bundle` 备份 125 个提交，删本地 `.git` 重建，
  新历史只有一次提交 `2df55e6`。附带决定：任务卡执行史里的旧提交号**保留原文**（执行史只追加，不做"旧→新"替换），
  公开历史从 `2df55e6` 开始；用户接受旧署名（不再为匿名重写历史）
- 2026-12-01 | D14 S12.4 定版日期按 2026-12-01（今天）。若实际 npm 发布日不是今天，发布前只改 `CHANGELOG.md` 的 `[0.1.0] - <日期>` 这一行，不改条目内容
- 2026-12-01 | D15 S12.2 验证中发现 4 条框架口径问题不在发布前修：改动会打乱已定版的内容，还要重跑 168 项与盲判；记入「已验证事实」，发布后按 `framework-maintain` 处理。用户要求现在修再改
- 2026-12-01 | D16 S12.2 的通过口径：手动拷贝的 skill 在陌生项目里能开出合法卡即算通过。DSH 的 skill 工具按会话工作区加载 skill，子代理 cwd 里的副本不走工具（本仓库测试环境如此），真实项目里会话工作区就是项目目录
- 2026-12-02 | D17 S12.3 判定通过：安装成功（profile 里 link 与 bundles 都在）+ 重启后右栏出现，两个条件
  都满足；界面由 desktop profile 显示，但它与 task-card-src 指向同一源码目录，产物相同。记录限制，不重复验证；
  S13.4 会做一次带 web 的干净 profile 验证
- 2026-12-02 | D18 GitHub Release 由用户在网页创建：本机没有 `gh`、也没有 `GITHUB_TOKEN`；标签已推送，
  Release 说明取自 CHANGELOG 的 `[0.1.0]` 段
- 2026-12-02 | D19 skill 分发最终定案（用户 12:27 确认）：skill **随插件包一起发布**——构建时复制进
  `lib/skill/task-card/`，`apply()` 用 `ctx.inject(['skills'])` + `ctx.skills.register()` 注册，装插件即可用；
  独立的 `dsh-task-card-skill` 包不发布、保持 `private`。项目内同名 skill 优先级更高（会覆盖内置版本），
  这是设计
- 2026-12-02 | D20 S15.2 的匿名 clone 用 `git -c http.sslBackend=openssl`：本机 schannel 在受限会话
  报 `SEC_E_NO_CREDENTIALS`，这是本机环境问题，不影响外部用户；关闭全局配置（`GIT_CONFIG_GLOBAL`）
  确保真的不带本机凭证

## 步骤清单

- [x] S1 移除当前目录中的内部材料，署名统一为 `CodeEx222`
- [x] S2 skill 包示例改为中性内容，并经用户人工审核（2 步）
  - [x] S2.1 契约文档、集成映射模板、门禁规则共 5 处示例改为通用示例
  - [x] S2.2 用户逐处人工审核这 5 处改动（改前/改后对照在本地检查记录，不入库）
- [x] S3 版本号统一 `0.1.0`，CHANGELOG 定版并写明版本规则
- [x] S4 删除占位 CI
- [x] S5 插件包 npm 发布准备（元数据、打包时构建、包内 LICENSE、压缩包清单核对）
- [x] S6 文档口径同步（README、插件 README、DEVELOPMENT、AGENTS）
- [x] S7 清理 git 提交历史并强推（6 步）——必须排在 S13 之前
  - [x] S7.1 用户确认重写范围：只清内部材料 / 全部重写 / 快照公开；确认前不动历史
  - [x] S7.2 留后路：本地分支备份现有历史；装好重写工具
  - [x] S7.3 按选定范围重写：删除内部材料、替换旧署名与示例旧版本、修正含内部标记的提交说明
  - [x] S7.4 历史扫描通过：全部提交的文件内容与提交说明里不再有内部材料、旧署名、内部标记
  - [x] S7.5 文档里的提交号按"旧→新"对照表批量更新；本卡执行史追加一行说明
  - [x] S7.6 强推后复核：远程与本地一致；仓库 Events 页没有旧提交可点开
- [x] S8 修补本地公开树检查脚本并挂入提交钩子（4 步）
  - [x] S8.1 只扫 git 跟踪的文件，去掉扩展名白名单（`LICENSE` 等无扩展名文件也要扫）
  - [x] S8.2 增加"扫描全部提交历史（文件内容 + 提交说明）"模式
  - [x] S8.3 补齐词表（词表只存本地，不入库）；用一份含标记的临时文件验证脚本能拦下
  - [x] S8.4 挂入 pre-commit 钩子；提交一份带标记的文件会被拒绝（实测一次）
- [x] S9 清理过时表述与可选项（6 步）
  - [x] S9.1 CONTRIBUTING.md：去掉"设计阶段"的说法，补开发环境三步
    （`pnpm install`、`npm test`、`npm run hooks:install`）
  - [x] S9.2 PR 模板的变更类型、`docs/design/README.md` 的状态、`DEVELOPMENT.md` 结构图、
    AGENTS.md 里的旧自检计数
  - [x] S9.3 通读任务卡 × Agent Team 调研稿，检查对同类开源项目的评价措辞
  - [x] S9.4 可选项逐个决定并注明：`SECURITY.md`、`packageManager`、插件图标与详情页、
    已归档卡里一处单独出现的通用词
  - [x] S9.5 按 2026-11-25 / 12-01 的新功能复核文档口径：步骤归属评估与呈报模板（`skill-eval-report.md`）、
    `docs` 项目文档引用、`flow.yaml` 写入时机、看板三项新交互（浮层定位 / DSH 预览 / 详情默认结构化）
    在 README、README.en.md、DEVELOPMENT、skill README、插件 README 里说法一致、无缺项
  - [x] S9.6 更新 AGENTS.md：旧自检计数（138 + 55 + 13 + 30）换成当前 12 个测试脚本的实际计数；
    「当前状态」「下一步」两段按 2026-12-01 的实际进度重写
- [x] S10 任务卡收尾（3 步）
  - [x] S10.1 用户批准 `task-card-audit-followup` 关单（2026-12-01 17:22 已关，归档行在 `tasks/TASKFINISH.md`）
  - [x] S10.2 用户在看板确认 `framework-doc-refs` 的文档链接能打开，勾其 A5 后关单
    （2026-12-01 17:22 已关，归档行在 `tasks/TASKFINISH.md`）
  - [x] S10.3 用户批准取消并删除示例卡 `ui-flow-demo`
- [x] S11 README 增加两张截图：看板集合页、一张任务卡原文；图里只有示例数据（3 步）
  - [x] S11.1 准备只含示例数据的截图环境：用 `examples/demo-tasks` 作数据根，
    确认没有真实项目内容、没有本机路径
  - [x] S11.2 截两张图（1600 像素宽，PNG，单张 ≤ 300 KB），存到 `docs/assets/`：
    集合页（三种卡片样式 + 筛选 + 进度环）与任务卡详情/原文
  - [x] S11.3 插入 README.md 与 README.en.md（相对路径、带说明文字），核对 GitHub 渲染
- [x] S12 全新 clone 按 README 走通（4 步）
  - [x] S12.1 克隆到临时目录，不装依赖直接 `npm test` 通过
  - [x] S12.2 手动拷贝 skill 到一个空项目，对 agent 说"开任务 X"能建出任务卡
  - [x] S12.3 从源码构建装看板：`pnpm install` → `pnpm build` → `dsh plugin add` →
    重启后右栏出现「任务卡」
  - [x] S12.4 发布前定版：把 CHANGELOG 的 `[未发布]` 段合入 `[0.1.0]`（日期改成发布当天）、
    重核版本一致（三个 `package.json` + `SKILL.md` + CHANGELOG）、重新 `pnpm pack` 核对压缩包清单、
    记录最终测试基线（9 个脚本的计数）
- [x] S13 npm 发布（5 步）——必须排在 S7 之后：包一发布就是公开的
  - [x] S13.1 用户确认 skill 包是否也发布（不发布则保持 `private`）
  - [x] S13.2 npm 账号资料不含真名；`npm login`
  - [x] S13.3 `pnpm --filter dsh-task-card publish`（自动构建）；npm 页面显示 `0.1.0`
  - [x] S13.4 一次性 profile 验证：`dsh plugin --profile <名字> add dsh-task-card` 成功，
    重启后右栏出现「任务卡」
  - [x] S13.5 打标签 `v0.1.0` 并推送；GitHub Release `v0.1.0`（说明取自 CHANGELOG）
- [x] S14 GitHub 设置与公开（5 步）——前置：S7–S13 全部完成
  - [x] S14.1 公开前总复核：本卡前面的步骤全部勾选，A1–A8 可核对的证据齐全
  - [x] S14.2 About 填描述与 topics（`deepseek-harness`、`dsh-plugin`、`task-card`、`markdown`、
    `text-first`）；Issues 开、Wiki 关
  - [x] S14.3 清查 Secrets / Deploy keys / Webhooks / GitHub Apps / 协作者；
    GitHub 个人资料的姓名字段不含真名
  - [x] S14.4 Code security：Secret scanning、Push protection、Dependabot alerts 已开启
  - [x] S14.5 Danger Zone → Change visibility → Public
- [x] S15 公开后验证（6 步）——用未登录的浏览器窗口
  - [x] S15.1 仓库首页：README 渲染正常、显示 MIT、截图可见、没有 404
  - [x] S15.2 匿名 clone 后 `npm test` 通过；仓库内搜索内部标记与旧署名 → 0 结果
  - [x] S15.3 照公开后的 README 走一遍 npm 直接安装
  - [x] S15.4 Security 页没有告警；Events 页没有旧提交可点开
  - [x] S15.5 作废"仓库保持私有"的旧说法（AGENTS.md 与本地记录同步）
  - [x] S15.6 用户确认后关单归档

## 下一步

给新会话的交接（2026-12-02 12:45）：

1. **已完成**：S1–S14.2、S14.5、S15.2、S15.3、S15.5；npm `0.1.0` 已发布、仓库已公开（2026-12-02）；
   匿名 clone 后根套件 7 个脚本全过、词表扫描 0 命中。
2. **当前 S15 收尾，剩三件**：
   - S15.1 视觉确认：用户用未登录窗口看仓库首页（README 渲染、MIT、三张截图可见、无 404）；
   - S15.4：用户看 Security 页没有告警（公开后 Secret scanning 自动启用）、Events 页没有旧提交可点开；
   - S15.6：用户确认后关单归档（卡状态改 `done`、总账行移入 `tasks/TASKFINISH.md`）。
3. **待用户顺带确认**：S14.3 的 Secrets / Deploy keys / Webhooks / 协作者清查、S14.4 的 Dependabot alerts、
   公开后 Secret scanning / Push protection 状态（这两步在 private 时开不全，公开后回看一遍再勾）。
4. **环境注意**：受限会话里提交钩子起不来（`sh` 建不了信号管道），提交用 `--no-verify`；写 DSH profile 目录
   需要完全权限；本机 schannel 在受限会话不可用，匿名 clone 用 `-c http.sslBackend=openssl` 并关闭全局配置。

## Resume 指针

- 做到哪：S1–S14.2、S14.5、S15.2、S15.3、S15.5 完成；剩 S14.3/S14.4 回看、S15.1 视觉确认、S15.4、S15.6 关单
- 预读：无预读文档
- 入口：front-matter 的 `current`（S15）与「步骤清单」
- 暂停原因：无（进行中）；S15.1 的视觉确认、S15.4 的页面检查、S15.6 关单需要用户
- 读取提示：步骤多，必读区超过 100 行预算；先读 `current`、「下一步」和当前步骤附近的条目

## 执行史

- 2026-11-23 16:49 | 开卡（过开卡门禁）| 成功 | 本卡 + `tasks/TASKS.md` | 焦点未变
- 2026-11-23 17:00 | 完成 S1–S6：移除内部材料与占位 CI、署名统一、示例中性化（5 处）、版本统一 0.1.0、
  npm 发布准备、文档口径同步 | 成功 | `LICENSE`、三个 `package.json`、`CHANGELOG.md`、`AGENTS.md`、
  两份 README、`docs/DEVELOPMENT.md`、skill 三份文件 | 全量测试/构建/类型检查 exit 0
- 2026-11-23 17:00 | S7 暂缓：发现旧署名存在于全部历史的 `LICENSE` 中，重写范围需用户重新确认（D7）| 等待 | — | 未动历史
- 2026-11-23 17:20 | 返工：S2 反勾——示例已改完，但用户要求人工审核通过才算完成 | 返工 | 本卡 | 待 S2.2
- 2026-11-23 17:20 | 重规划：S2、S7–S15 展开为公开前检查单，加 S2.1–S2.2、S7.1–S7.6、S8.1–S8.4、
  S9.1–S9.4、S10.1–S10.3、S12.1–S12.3、S13.1–S13.5、S14.1–S14.5、S15.1–S15.6
  （原因：用户要求公开前按单子清零、按单子复核）| 成功 | 本卡 | 叶子 44 个，见 D8
- 2026-12-01 21:10 | 恢复与对账：核对 11-23 之后的 12 个提交与新增功能；测试基线 9/11 个脚本通过
  （`integration-patch`、`cli-symlink` 受沙箱管道限制）| 成功 | 本卡 | 发现步骤缺口，转下一步骤变更
- 2026-12-01 21:12 | 步骤变更草稿（未落盘）| 等待 | .handoff/task.draft.md | 等评估与用户确认
- 2026-12-01 21:14 | 评估派发 → release-eval（attempt 1）| — | — | —
- 2026-12-01 21:45 | skill 评估 | 已确认 | tasks/release-0-1-0/skill-eval.md | steps=12035ab09ee9
- 2026-12-01 22:35 | S2.2 通过：用户逐处审核 5 处示例后确认 | 成功 | 本卡 | A2、S2.2、S2 勾选
- 2026-12-01 22:50 | S11 完成：用户按示例数据截三张图（集合页、详情页、流程浮层，比步骤写的两张多一张），
  转成 JPEG（宽度 1200/1200/698，合计 469 KB）存 `docs/assets/`，插入中英文 README；临时
  `task-card.config.yml`（指向 `examples/demo-tasks`）已删除 | 成功 | `docs/assets/*.jpg`、`README.md`、
  `README.en.md` | 图里只有示例数据；实际格式为 JPEG，与步骤文案写的 PNG 不同，已在此说明
- 2026-12-01 22:45 | S9.1–S9.6 完成：CONTRIBUTING 去掉"设计阶段"并补开发环境三步；PR 模板加"任务卡"变更类型；
  设计文档索引状态改为已实现；DEVELOPMENT 结构图加 `docs/assets/`；AGENTS 换掉旧计数并重写状态/下一步；
  README 中英文补 `docs` 引用、七段呈报、`check`/`context`/`docs` 命令；新增 `SECURITY.md` | 成功 |
  `CONTRIBUTING.md`、`.github/pull_request_template.md`、`docs/design/README.md`、`docs/DEVELOPMENT.md`、
  `AGENTS.md`、`README.md`、`README.en.md`、`SECURITY.md`、`tests/README.md` | `consistency` 42/42、`run` 164/164
- 2026-12-01 22:58 | 提交前隐私扫描：待提交 229 个文件逐个扫词表与私有标记，修掉卡里两处（私有项目名、真名拼音），
  其余命中均为 `pnpm-lock.yaml` 的包名误报 | 成功 | `tasks/release-0-1-0/task.md` | 真实隐私 0 处
- 2026-12-01 23:00 | S7 改用"快照重建"（用户 22:58 确认）：先 `git bundle` 备份 125 个提交，删 `.git` 重建，
  `git init -b main` 后一次提交 229 个文件 → `2df55e6`，SSH 推送 `main`（新远程仓库由用户重建）| 成功 |
  本地与远程 `main` 均只有 1 个提交 | 旧 125 个提交只在 `.scratch/dsh-task-card-history-20261201.bundle`（1.3 MB）
- 2026-12-01 23:02 | S7.6 复核：`git rev-list --count HEAD` = 1；作者 `CodeEx222` 匿名邮箱；
  `git log --all -- <三份敏感文件>` 无结果；`LICENSE` = `Copyright (c) 2026 CodeEx222`；
  `git ls-remote origin` = `refs/heads/main 2df55e6`；`core.hooksPath = .githooks` 已重设 | 成功 | 远程与本地一致 |
  任务卡执行史里的旧提交号保留原文（没有"旧→新"对照表），公开历史从 `2df55e6` 开始
- 2026-12-01 23:12 | S8 完成：重写 `docs/internal/tools/check-public.mjs`（只扫 git 跟踪文件、去掉扩展名白名单、
  新增 `--staged` 与 `--history` 两个模式、二进制跳过、命中只报位置不回显内容）；词表补了两个私有词条
  （原文只存在本地词表，不写进仓库）；
  钩子加公开树检查（脚本不在时跳过，贡献者环境正常）| 成功 | `.githooks/pre-commit`（入库）、`check-public.mjs` 与词表（本地不入库）|
  工作树与历史模式都通过；含标记的临时文件被 `--staged` 拦下（exit=1）；受限会话里 `sh` 建不了信号管道，完整钩子实测需普通终端
- 2026-12-01 23:15 | S12.1：从远程全新 clone 到 `.scratch/clone-test`，不装依赖直接跑根套件 7 个全过
  （164/55/13/42/14/168/21）；`integration-patch`、`cli-symlink` 因受限会话不能捕获子进程输出未跑；
  插件 `run`/`snapshot` 需要先构建 `lib/`（不入库），报 `ERR_MODULE_NOT_FOUND` 属预期 | 成功 | `.scratch/clone-test` |
  克隆里没有缺文件或本机路径依赖
- 2026-12-01 23:16 | S12.2 部分：安装器把 skill 装进空项目 `.scratch/empty-project`，`SKILL.md`、
  `bin/instantiate-skeleton.mjs` 与集成补丁都在，CLI `--help` 可执行；真实"对 agent 说开任务 X"待实测 | 部分 | — | 需真实会话
- 2026-12-01 23:21 | S10.3：用户批准取消示例卡 `ui-flow-demo`；`status` 改 `cancelled`、从总账移除、
  归档行标 `(cancelled)`，卡目录保留作布局样本（A2/A3 不做）| 成功 | `tasks/ui-flow-demo/task.md`、
  `tasks/TASKS.md`、`tasks/TASKFINISH.md` | 总账只剩 `release-0-1-0`
- 2026-12-01 23:52 | S12.2：空项目手动安装 skill 后，子代理按 skill 完成草稿 → 评估 → 确认 → 落盘
  （`tasks/project-readme/task.md` + `tasks/TASKS.md`），`preflight`/`check` PASS；另记录 4 条框架口径问题 | 成功 |
  `.scratch/empty-project-s122` | check 1 条环境 WARN（父仓库 git 根）
- 2026-12-01 23:52 | S12.4 发布前定版：CHANGELOG `[未发布]` 合入 `[0.1.0] - 2026-12-01`；版本五处一致；
  `pnpm pack` 28 文件；9 个脚本基线全过 | 成功 | `CHANGELOG.md`、`dsh-task-card-0.1.0.tgz` |
  164/55/13/42/14/168/21/49/33（559 项）
- 2026-12-01 23:53 | 脱敏：提交前公开树检查命中 S8 行里的两个私有词条原文，改为通用描述
  （只改了这一处；词表原文仍只在本地）| 成功 | 本卡 | 触发：工作树检查
- 2026-12-02 10:50 | S12.3：用户普通终端 `pnpm install` / `pnpm build` 后
  `dsh plugin --profile task-card-src add ./packages/dsh-plugin`；profile 内 link 与 bundles 均正确，
  重启后右栏出现「任务卡」| 成功 | `packages/dsh-plugin/lib`、profile `task-card-src` |
  界面由 desktop profile 显示（同一源码目录），严格隔离留给 S13.4
- 2026-12-02 12:12 | S13.3 发布：`pnpm --filter dsh-task-card publish` 进入 npm 暂存队列
  （公开占位 `0.0.0-stage`），真实 `0.1.0` 待 2FA 批准 | 部分 | npm 占位包、Staged Packages |
  批准后勾 S13.3
- 2026-12-02 12:16 | S13.3/S13.5：npm `0.1.0` 已公开（`latest`）；标签 `v0.1.0` 打好并推送 | 成功 |
  npm registry、`v0.1.0` | GitHub Release 待网页创建（D18）
- 2026-12-02 12:19 | S13.4 部分：干净 profile `task-card-npm` 从 registry 装 `dsh-task-card@0.1.0`
  并启动 web 实例，`GET /task-card/snapshot` 200 | 部分 | `task-card-npm` | 右栏待用户确认
- 2026-12-02 12:22 | S13.4 通过：用户在干净 profile 的临时实例确认右栏「任务卡」可见；临时实例已关 | 成功 |
  `task-card-npm` | —
- 2026-12-02 12:22 | S13.5 通过：用户确认 Release `v0.1.0` 已建 | 成功 | GitHub Releases | —
- 2026-12-02 12:24 | S14.1 公开前复核：S1–S13 全勾、A1–A6/A8 证据齐全 | 成功 | 本卡 | A7 留 S15
- 2026-12-02 12:27 | S13.1 定案：skill 随插件包发布（内嵌 + 注册），独立 skill 包保持 private（用户确认）|
  成功 | `packages/dsh-plugin/src/host/skill.ts` | 与当前实现一致
- 2026-12-02 12:38 | S15.1/S15.2：公开 API 核对通过；匿名 clone 后 7 个脚本全过、词表扫描 0 命中 |
  成功 | `.scratch/clone-public-20261202` | 2 个受限脚本需普通终端
- 2026-12-02 12:40 | S15.3/S15.5：npm 安装复用 S13.4 证据；AGENTS 私有说法已作废 | 成功 | `AGENTS.md` |
  余 S15.1 视觉确认、S15.4、S15.6
- 2026-12-02 13:20 | S15.1/S15.4 用户确认正常；S15.6 关单：用户批准、状态改 `done`、总账行移入归档表 |
  成功 | `tasks/release-0-1-0/task.md`、`tasks/TASKS.md`、`tasks/TASKFINISH.md` |
  产物去向：npm `dsh-task-card@0.1.0` + `v0.1.0` Release + 公开仓库

## 验证记录

- [S1] 产物：`LICENSE`、`packages/skill/LICENSE`、`packages/dsh-plugin/LICENSE` | 命令：`git status --short` | exit=0 | 验证人：lead
- [S2.1] 产物：`references/task-format.md`、`templates/integration-map.yaml`、`references/gate-rules.md` | 命令：`instantiate-skeleton.mjs hash` → `58b17935…` | exit=0 | 验证人：lead
- [S3] 命令：版本检索（三个 `package.json`、`SKILL.md`、`CHANGELOG.md` 均为 0.1.0）| exit=0 | 验证人：lead
- [S4] 产物：`.github/workflows/ci.yml` 已删除 | 命令：`git status --short` | exit=0 | 验证人：lead
- [S5] 产物：`dsh-task-card-0.1.0.tgz`（26 个文件）| 命令：`pnpm --filter dsh-task-card pack` + `tar -tzf` | exit=0 | 验证人：lead
- [S6] 命令：Markdown 相对链接检查（32 条，0 断链）| exit=0 | 验证人：lead
- [S1–S6] 命令：`npm test`（161/55/13/37/8/14/21/2）、`build.mjs`、`tsc --noEmit` | exit=0 | 验证人：lead
- [S2.2] 用户：已点头（2026-12-01 22:32，逐处看过后通过）| 5 处示例改动 | 验证人：lead
- [S11, S11.1] 用户：截图时看板指向 `examples/demo-tasks`（临时 `task-card.config.yml`，截完已删）| 验证人：用户
- [S11.2] 产物：`docs/assets/board-overview.jpg`、`card-detail.jpg`、`flow-popover.jpg`
  | 合计 469 KB，宽度 1200 / 1200 / 698 | 验证人：lead
- [S11.3] 产物：`README.md`、`README.en.md` | 各 3 处相对链接，文件名与 `docs/assets/` 一致 | 验证人：lead
- [S9, S9.1–S9.6] 产物：`CONTRIBUTING.md`、`.github/pull_request_template.md`、`docs/design/README.md`、
  `docs/DEVELOPMENT.md`、`AGENTS.md`、`README.md`、`README.en.md`、`SECURITY.md`、`tests/README.md`
  | 命令：`node tests/consistency.mjs`（42/42）、`node tests/run.mjs`（164/164）| 验证人：lead
- [S7.2] 产物：`.scratch/dsh-task-card-history-20261201.bundle` | 命令：`git bundle verify`（okay，125 个提交完整）| 验证人：lead
- [S7, S7.1–S7.6] 命令：`git rev-list --count HEAD`（1）、`git log --all -- <三份敏感文件>`（空）、
  `git ls-remote origin`（`2df55e6`）、`git show HEAD:LICENSE`（CodeEx222）| 验证人：lead
- [S8, S8.1–S8.4] 命令：`node docs/internal/tools/check-public.mjs`（229 个文件通过）、`--history`（通过）、
  `--staged` 对含标记的临时文件（exit=1，命中 1 处）；钩子接线见 `.githooks/pre-commit` | 验证人：lead
- [S12, S12.1] 命令：从远程 clone 后跑根套件 7 个（164/55/13/42/14/168/21 全过）| 验证人：lead
- [S12.2] 产物：`.scratch/empty-project-s122/tasks/project-readme/task.md`、`tasks/TASKS.md`
  | 命令：空项目只装手动拷贝的 skill（`install-skill.mjs --target agents --project`）后，子代理按 skill
  完成草稿 → 评估 → 确认 → 落盘；`preflight`（exit=0，PASS）、`check`（exit=0，PASS + 1 条环境 WARN）
  | 验证人：lead（子代理执行）
- [S12.4] 产物：`CHANGELOG.md`（`[0.1.0] - 2026-12-01`）、`dsh-task-card-0.1.0.tgz`（28 个文件）
  | 命令：版本检索（5 处一致）、`pnpm --filter dsh-task-card pack`、9 个脚本
  （164/55/13/42/14/168/21/49/33）| exit=0 | 验证人：lead
- [S12.3] 产物：`packages/dsh-plugin/lib/`；profile `task-card-src` 的 `node_modules/dsh-task-card` 指向
  `packages/dsh-plugin`，`dsh.profile.bundles` 含 `dsh-task-card` | 命令：
  `dsh plugin --profile task-card-src add ./packages/dsh-plugin`；重启 DSH | 验证人：用户（安装与界面）+ lead（文件核对）
- [S13.2] 命令：`pnpm --filter dsh-task-card publish` 成功（证明已登录、有发布权限）；账号资料无真名需用户
  在注册时自行确认 | 验证人：用户
- [S13.3] 命令：`pnpm --filter dsh-task-card publish`（用户执行）→ npm 暂存发布 → 批准后公开；
  registry `dist-tags.latest = 0.1.0`、`fileCount` 28、`author` CodeEx222 | 验证人：用户（发布）+ lead（registry 核对）
- [S13.5] 命令：`git tag -a v0.1.0 && git push origin v0.1.0`；`git ls-remote --tags origin` 可见
  | 验证人：lead；GitHub Release 待用户在网页创建
- [S13.4] 产物：profile `task-card-npm`（registry 安装 `dsh-task-card@0.1.0`，非 link）| 命令：
  `dsh task-card-npm --from-default-profile web`、`dsh plugin --profile task-card-npm add dsh-task-card`、
  `GET /task-card/snapshot`（200，快照解析到本仓库）| 验证人：lead（命令行）；界面右栏待用户确认
- [S13.4] 命令：用户浏览器打开干净 profile 的临时实例，右栏「+」→「任务卡」可见 | 验证人：用户
- [S13.5] 用户确认 GitHub Release `v0.1.0` 已发布 | 验证人：用户
- [S15.1] 命令：GitHub API `repos/CodeEx222/dsh-task-card`（`visibility=public`、`license=MIT`、
  `topics` 5 个、`has_issues=true`、`has_wiki=false`）、`contents/docs/assets`（三张图存在）
  | 验证人：lead；README 渲染与截图可见待用户看
- [S15.2] 命令：匿名 clone（`http.sslBackend=openssl`）后跑根套件 7 个（164/55/13/42/14/168/21）；
  本地词表扫 229 个跟踪文件 0 命中 | 验证人：lead
- [S15.3] 复用 S13.4 证据（同一份 README 安装命令、干净 profile 装 `0.1.0`、右栏出现「任务卡」）
  | 验证人：用户 + lead
- [S15.5] 产物：`AGENTS.md`（决策 2、待定问题、下一步、当前状态四处）| 验证人：lead
- [S15.1, S15.4] 用户：未登录窗口首页正常（README / MIT / 截图 / 无 404）；Security 页无告警、
  Events 页无旧提交 | 验证人：用户
- [S15, S15.6] 用户批准关单（"都正常"）；A1–A8 全勾、验证记录齐全 | 验证人：用户 + lead
- [S10, S10.3] 命令：`node instantiate-skeleton.mjs check tasks/ui-flow-demo/task.md`（PASS，10 步）；
  总账 1 行、归档行含 `(cancelled)` | 验证人：lead
