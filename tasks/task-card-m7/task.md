---
id: task-card-m7
title: 首版可用性修正（设置界面 / 只留右栏 / 看板自带 skill）
status: done
category: feature
parent: task-card-m6
blocked-by: []
spawns: []
tags: [插件, 配置, 安装, 界面]
priority: high
created: 2026-11-13
updated: 2026-11-13
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 首版可用性修正（设置界面 / 只留右栏 / 看板自带 skill）

## 目标与验收

一句话目标：把「给普通人用」的三个门槛补上——配置能在界面里改、界面只保留右栏、装看板就自带 skill。

- [x] A1 设置界面：右栏面板能打开设置，修改 `tasksDir` / `ledgerName` / `archiveName` 三个配置并保存；
  不要求用户手工编辑文件；保存后按界面提示生效，并显示**当前生效值与来源**（默认 / 插件设置 / 仓库
  `task-card.config.yml`）。证据 = host 设置单测 + 用户 2026-11-13 23:14 确认「设置正常」
- [x] A2 单一入口：左侧栏「任务卡」图标与中央全屏面板移除，只保留右侧栏 tab（右栏「+」→「任务卡」）；
  无残留的注册、空页签或控制台报错。证据 = client 注册单测 + 用户 23:14 确认「左栏没有图标，右边正常打开」
- [x] A3 看板自带 skill：只安装看板（不单独装 skill）时，agent 的 skill 列表里有 `task-card`；
  纯 skill 安装方式保留，文档写清「只装 skill」与「装看板（含 skill）」两条路径。
  证据 = 内置 skill 解析/注册单测 + 构建产物 + 用户 23:14 确认「会话的 skill 列表里有 task-card」
- [x] A4 只读红线未破：设置写入只改项目配置文件，不改 `tasks/` 里任何任务文件；
  插件仍然不写任务卡、总账、归档表。证据 = `src/host` 只有 config-file.ts 写配置文件 + 设置单测 + 只读指纹测试
- [x] A5 回归与文档：host 46 / client 28 / `tsc` 0 / 全量 139-55-13-35 全绿；README / README.en /
  插件 README / skill README / DEVELOPMENT / design-v3 §5.9 / 计划文档 / CHANGELOG 已同步。
- [x] A6 用户验收与关单：用户逐项确认；关单归档行写入 `tasks/TASKFINISH.md`。证据 = 用户 2026-11-13 23:45 批准关单

## 已验证事实

- 2026-11-13 DSH 提供 `ctx.skills.register(skill)` 运行时技能注册，且「项目内技能 > 运行时技能 > 用户级技能」按层/rank 合并——看板可以在 `apply()` 里注册自带的 `task-card`（证据：DSH 文档 `docs/subsystems/skills.md` 的 SkillRegistry 段）
- 2026-11-13 DSH 提供 `configEditor`：`ctx.get('configEditor').edit(entry, current => …)` 可持久化插件配置；编辑普通字段会重启插件（证据：DSH 文档 `references/configuration.md`）
- 2026-11-13 当前插件同时注册了左栏 `sidebar.panellist` + 中央 `main` 与右栏 tab；用户 2026-11-13 明确只需要右栏（证据：`src/client/index.tsx` 注册段 + 用户本轮反馈）
- 2026-11-13 22:34 M7.1–M7.3 实现完成：设置页、仅右栏注册、内置 skill（构建内嵌 +
  `ctx.inject(['skills'])` 注册）；当时设置为写 DSH 插件配置（configEditor）
- 2026-11-13 22:45 用户修订设置存储：改为写项目 `task-card.config.yml`（跟项目走、可入 git）。
  已重写设置路由（GET 预填项目生效值 / POST 行级更新写配置文件）、去掉 configEditor 依赖；
  host 46 项测试全绿（证据：本轮 `test/snapshot.mjs` 输出）
- 2026-11-13 22:34 构建产物 `lib/skill/task-card/` 含 SKILL.md + 6 个 references + 模板（证据：`packages/dsh-plugin/lib/skill`）

## 关键决策

- 2026-11-13 | D1 配置界面 + 写项目配置：用户明确「给普通人用，不该让他们改文件」（M6 D3 作废），
  且 22:45 修订存储方式为**写项目 `task-card.config.yml`**（配置跟项目走、换机器还在、可入 git）；
  只改三个键、保留其他键与注释，git 改动由用户提交。初版曾选「写 DSH 插件配置」，被此修订取代。
- 2026-11-13 | D2 只保留右栏：左栏图标 + 中央全屏面板移除；M2 的「双入口」决定作废。右栏「+」引导卡继续作为唯一打开方式。
- 2026-11-13 | D3 安装一体化：装看板 = 看板 + skill；纯 skill 安装保留为独立路径。用宿主 `ctx.skills.register` 注册（不复制文件、不依赖安装脚本）；宿主没有 skills 服务时降级为只告警、看板照常。
- 2026-11-13 | D4 skill 以「运行时注册」优先：项目里已单独装的同名 skill 会覆盖插件内置版本（rank 更高），符合「项目自定义优先」，不打架。
- 2026-11-13 | D5 保存设置 = 行级写 `task-card.config.yml`：只替换/追加三个键，保留其他键与行尾注释；
  值统一双引号转义；文件不存在时创建。保存后立即生效（host 每次请求重读项目配置），不重载插件。
  被否决方案：configEditor 写 profile（不入 git、换机器丢失）、全量 YAML 序列化（丢注释）。

## 步骤清单

- [x] S1 方案确认：设置写哪里、如何生效；`ctx.skills` 在安装版 DSH 的实际 API；移除左栏的影响面
  （用户 22:45 修订：写项目 `task-card.config.yml`）
- [x] S2 设置界面：设置页 + 3 键读写 + 生效值与来源展示 + 覆盖提示（A1）
- [x] S3 只留右栏：删除左栏与中央注册，更新 client 单测（A2）
- [x] S4 看板自带 skill：把 skill 文件打进插件包并在 `apply()` 注册；失败降级方案（A3）
- [x] S5 回归、文档与验收：全量测试、文档同步、用户确认、关单归档（A4/A5/A6）

## 验证记录

### 全量回归（2026-11-13，本机）

- `npm test` 四套：139 / 55 / 13 / 35 PASS，0 FAIL。
- 插件自检：`node test/run.mjs` 28 项、`node test/snapshot.mjs` 46 项；`npx tsc --noEmit` 0 错。
- 构建：`node packages/dsh-plugin/scripts/build.mjs` 通过，产物含内嵌 `lib/skill/task-card/`。

### 用户验收（2026-11-13）

- 23:14：左栏无「任务卡」图标、右栏可正常打开；设置正常（保存生成项目 `task-card.config.yml`）；
  新会话 skill 列表里有 `task-card`。
- 23:42：字号跟随 `dsh-opencode-palette` 正常；圆环「强调色弧线 + 半透明底圈」确认。
- 23:45：用户明确批准关单；归档行写入 `tasks/TASKFINISH.md`，总账行移除。

## 下一步

已关单（2026-11-13，用户批准）。后续问题按框架维护流程另开卡。

## Resume 指针

- 做到哪：已完成并归档（S1–S5 全部完成）
- 入口：本卡「验证记录」；设计见 `design-v3.md` §5.9
- 暂停原因：无（已关单）

## 执行史

- 2026-11-13 22:10 | 开卡（用户反馈三项可用性问题；过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-13 22:32 | S1 方案确认：初版选「设置存 DSH 插件配置」| 成功 | 本卡 D1 | —
- 2026-11-13 22:34 | S2–S4 实现：设置页/单入口/内置 skill + 构建复制 + 单测 | 成功 | host 45 / client 26 / tsc 0 | 待提交
- 2026-11-13 22:34 | S5 回归与文档（README/README.en/插件与 skill README/DEVELOPMENT/design §5.9/计划/CHANGELOG）| 成功 | 全量 139/55/13/35 | 待提交
- 2026-11-13 22:55 | 用户修订：设置改写项目 `task-card.config.yml`；重写设置路由与单测 | 成功 | host 46 / client 28 / tsc 0 | 待提交
- 2026-11-13 23:46 | 关单归档（用户批准；A1/A2/A3/A6 补证据）| 成功 | TASKFINISH.md + 本卡 | f3f8df6
