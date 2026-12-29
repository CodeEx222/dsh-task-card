---
id: dsh-0-4-compat
title: 插件不支持 DSH 0.4.0：放宽引擎范围并迁移已移除的打开文件接口
status: done
category: fix
parent:
blocked-by: []
spawns: []
tags: [插件, 兼容, 框架]
docs: [docs/design/design-v3.md]
priority: high
scale: S
created: 2026-12-29
updated: 2026-12-29
steps:
  entry: S1
  current: end
  S1: {from: framework-maintain, required: true, next: S2}
  S2: {from: framework-maintain, required: true, next: S3}
  S3: {from: framework-maintain, required: true, next: S4}
  S4: {from: framework-maintain, required: true, next: S5}
  S5: {from: framework-maintain, required: true, next: end}
---

# 插件不支持 DSH 0.4.0：放宽引擎范围并迁移已移除的打开文件接口

## 目标与验收

一句话目标：让 `dsh-task-card` 插件在 DSH 0.4.0-rc.1 上能通过兼容性检查并恢复打开文件等既有功能，留下可复跑的回归证据。

- [x] A1 复现证据：确认运行中的 DSH 是 0.4.0-rc.1，旧 `engines.dsh` 范围（`>=0.2.0-rc.1 <0.3.0`）不包含它；实际启动日志受限未取得，如实记录。
- [x] A2 根因定位：四层结论与 P1 分级；指出 `engines.dsh` 拒载与 `remote.session.openWorkspacePath` 已移除两处兼容问题及证据（DSH 升级指南与 0.4.0-rc.1 包类型）。
- [x] A3 修复：`engines.dsh` 改 `^0.4.0-rc.1`；客户端改用 `remote.desktopFiles.open`、`inject` 用 `remote:desktopFiles`；自检、README、DEVELOPMENT、design-v3、CHANGELOG、AGENTS 同步。
- [x] A4 回归：运行构建、插件自检、`tsc` 与根测试并记录退出码/通过数（2026-12-29 16:58 复跑：build 成功、插件自检 34+49 项、tsc exit=0、根 `npm test` 10 个脚本全过）。
- [x] A5 记录与收尾：执行史、skill-eval、design-v3、CHANGELOG 齐全；用户于 2026-12-29 确认插件可用并要求检查通过后提交推送，据此关单。

## 已验证事实

- 2026-12-29 实测系统日期 16:24；仓库根无 `task-card.config.yml`，生效配置为默认 `tasks/`、`TASKS.md`、`TASKFINISH.md`；总账仅 `task-progress-writeback` 一行（active）。
- 2026-12-29 运行版本：`dsh --version` 输出 `0.4.0-rc.1`；`cordis_inspect` Host `Runtime.getVersion` 返回 `0.4.0-rc.1`；本机全局 npm 安装的 `@deepseek-ai/dsh` 包 `version` 为 `0.4.0-rc.1`。
- 2026-12-29 旧声明：`packages/dsh-plugin/package.json` 的 `engines.dsh` 为 `>=0.2.0-rc.1 <0.3.0`。按 DSH 0.4.0-rc.1 安装包的 `dsh-doc/references/dsh-version.md`：`engines.dsh` 存在时单独决定兼容性，不匹配即拒绝（`incompatible-version`，返回 `runtimeVersion` 与 `requirements`）。
- 2026-12-29 受限：本会话审批关闭，`plugin_manager list_bundles/list_plugins` 被拒；未取得用户终端里 `dsh: disabling profile plugin ...` 之类的实际启动日志（不猜，记为未取得）。
- 2026-12-29 迁移证据：升级指南 `docs/upgrade-guide/v0.2.3-alpha.3/desktop-files-remote/guide.zh.md` 写明 `session/openWorkspacePath` 改为 `desktopFiles/open`；0.4.0-rc.1 的 `@deepseek-ai/dsh-api-workspace-files/lib/types/desktop-files.d.ts` 提供 `desktopFiles.open(request)`，`@deepseek-ai/dsh-api-session-controller` 已无 `openWorkspacePath`；`@deepseek-ai/dsh-client-ui-open-in-app/src/client/index.ts` 的 `inject` 含 `'remote', 'remote:desktopFiles'`。
- 2026-12-29 关联服务键：升级指南 `v0.4.0-alpha.1/cordis-associate-colon`：关联服务键用 `:`（如 `remote:desktopFiles`），旧 `.` 键运行时仍兼容但后续移除。
- 2026-12-29 其余 surface 核对（0.4.0-rc.1 包 README/类型，未在真实页面点测）：`sidebarRightTabs.register`（`id/kind/title/guide/keepMounted` 不变）、`sidebarRight.openResource/mounted`、`sessions.create({workspaceId})`/`retain`/`list.byId[].cwd`、`conversation.input.requestDraftInitialization`、`uiWorkspace.openSession`、`workspaces.list.items[].path/sessionIds`（`WorkspaceView.path` 仍在，0.4 起表示默认环境主目录）、`ctx.skills.register`、`webServer.register`（`auth` 默认 `required`，同源页面 fetch 带凭据；handler 多一个可选 `peer` 参数，兼容）。
- 2026-12-29 本地构建产物：`lib/` 被 `.gitignore` 忽略；本地 `lib/client.js` 原含 `remote.session.openWorkspacePath` 与旧 `inject`。因本会话无可用 shell 沙盒，未能运行 `scripts/build.mjs`，仅手工同步该产物两行，让本地 link 安装先可用；正式结果以源码重建为准。
- 2026-12-29 16:57 用户打开完全权限并反馈"命令都执行了一遍，好像可以了"；随后复跑验收：`node packages/dsh-plugin/scripts/build.mjs` 成功；`node packages/dsh-plugin/test/run.mjs` 34 项全过；`node packages/dsh-plugin/test/snapshot.mjs` 49 项全过；`node packages/dsh-plugin/node_modules/typescript/bin/tsc --noEmit -p packages/dsh-plugin/tsconfig.json` exit=0；根 `npm test` 10 个脚本全过（164/55/13/42/8/14/168/21/41/2）。本机 `desktop` profile 以 `link` 指向本仓库 `packages/dsh-plugin`（0.2.0），用户实测插件可用；当前 `acp` 会话 profile 未安装该插件，故未用 `plugin_manager` 做在线行核对。

## 关键决策

- 2026-12-29 | D1 修复范围：最小兼容修复——`engines.dsh` 改 `^0.4.0-rc.1`、系统默认程序打开迁 `remote.desktopFiles.open`、`inject` 用 `remote:desktopFiles`、同步自检与文档；不在 0.2.x/0.3.x 上回归（不再声明支持）。版本号不单独升：插件 0.2.0 尚未发布，本次修复并入 0.2.0（CHANGELOG 追加在 0.2.0 的修复段）。否决：只放宽引擎范围不改代码（打开文件会在运行时报错）；保留旧端点分支（0.2.x 已被新范围排除，徒增未测路径）。
- 2026-12-29 | D2 暂不升级 `@types/react`（18.3 → 19.3）：会改动 `pnpm-lock.yaml`，而 CI 发布用 `pnpm install --frozen-lockfile`，本会话又没有可用 shell 更新锁文件；已核对客户端源码未用 React 19 移除的 API（无 `defaultProps`/`propTypes`/`ReactDOM.render`/字符串 ref 等），运行时 React 19 由宿主模块表提供。类型升级留作后续单独任务。
- 2026-12-29 | D3 受限会话无可用 shell：未执行构建、测试、`tsc`、步骤指纹与落盘前校验；卡片 S4 保持未完成，恢复后先补跑再关单。
- 2026-12-29 | D4 用户打开完全权限后复跑验收全部通过（build、插件自检 34+49 项、tsc exit=0、根 `npm test` 10 个脚本全过）；本机 `desktop` profile 以 link 指向本仓库，用户实测插件可用并要求"ok 的话上传 git"，据此完成收尾与关单，随后给出 GitHub Release 触发 npm 发布的步骤。

## 步骤清单

- [x] S1 收集与复现（最小输入、确认可重复，证据记入本卡）
- [x] S2 定位与分级（四层结论；定级与修法呈报）
- [x] S3 修复（引擎范围与客户端接口迁移、文档与自检同步）
- [x] S4 回归（全量测试、构建、插件自检）
- [x] S5 记录与收尾（执行史、design-v3、CHANGELOG、关单）

## 下一步

已关单并归档；后续发布 npm 按 `docs/DEVELOPMENT.md`「发布」执行（提交推送 → 打 `v0.2.0` 标签并推送 → 在 GitHub 发布 Release → 到 npm 网页 approve）。

## Resume 指针

- 做到哪：S1–S5 全部完成；已关单归档到 `tasks/TASKFINISH.md`
- 预读：`docs/design/design-v3.md` 失败边界 22 与 §5.8 动作表（本轮已读相关节）；无其他 `docs`
- 入口：无（已关单）；发布操作见 `docs/DEVELOPMENT.md`「发布」
- 暂停原因：无（已关单）

## 执行史

- 2026-12-29 16:15 | 派生问题卡（来源：用户报告"当前插件版本不支持最新的 dsh 0.40版本了"；parent=—，当前无里程碑卡）| 成功 | 本卡 + TASKS.md | —
- 2026-12-29 16:16 | skill 评估 | 已确认 | tasks/dsh-0-4-compat/skill-eval.md | steps=b3b4d17ec950
- 2026-12-29 16:17 | 开卡（过开卡门禁；受限会话未能运行落盘前校验）| 成功 | 本卡 + TASKS.md | —
- 2026-12-29 16:18 | 步骤 S1 完成 | 复现证据已记录（DSH 0.4.0-rc.1 与旧引擎范围）| 本卡 | —
- 2026-12-29 16:19 | 步骤 S2 完成 | 定位：引擎范围拒载 + openWorkspacePath 已移除；定级 P1 | 本卡 | —
- 2026-12-29 16:25 | 步骤 S3 完成 | 源码/自检/文档已改；受限会话未跑构建与测试 | packages/dsh-plugin/src/client/index.tsx；packages/dsh-plugin/package.json；packages/dsh-plugin/test/run.mjs | —
- 2026-12-29 16:25 | 步骤指纹与落盘前校验 | 未执行（受限会话无可用 shell，审批关闭）| — | 待普通会话补跑 fingerprint 与 preflight
- 2026-12-29 16:58 | 步骤 S4 完成 | advance S4 → S5 | 命令：node packages/dsh-plugin/test/run.mjs（34 项）&& node packages/dsh-plugin/test/snapshot.mjs（49 项）&& tsc && npm test ｜ exit=0 | —
- 2026-12-29 16:58 | 步骤 S5 完成 | advance S5 → end | 用户：已点头（2026-12-29 16:58，确认插件可用并要求检查通过后提交推送） | —
- 2026-12-29 17:00 | 关单并归档 | done；总账行移入 TASKFINISH.md；证据齐全 | tasks/dsh-0-4-compat/ | 提交推送后交付

## 验证记录

- [S1] 命令：dsh --version | exit=0 | 输出 0.4.0-rc.1 | 验证人：主 agent
- [S1] 产物：packages/dsh-plugin/package.json（修复前 engines.dsh=>=0.2.0-rc.1 <0.3.0，不包含 0.4.0-rc.1）
- [S2] 产物：tasks/dsh-0-4-compat/task.md（四层定位与分级：P1）
- [S3] 产物：packages/dsh-plugin/src/client/index.tsx（remote.desktopFiles.open + inject remote:desktopFiles）
- [S3] 产物：packages/dsh-plugin/package.json（engines.dsh=^0.4.0-rc.1）
- [S3] 产物：packages/dsh-plugin/test/run.mjs（自检同步）
- [S3] 产物：docs/design/design-v3.md（失败边界 22 与动作表同步）
- [S4] 命令：node packages/dsh-plugin/test/run.mjs（34 项）&& node packages/dsh-plugin/test/snapshot.mjs（49 项）&& tsc && npm test | exit=0
- [S5] 用户：已点头（2026-12-29 16:58，确认插件可用并要求检查通过后提交推送）
