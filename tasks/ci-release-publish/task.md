---
id: ci-release-publish
title: 发布 GitHub Release 时自动把插件包送进 npm，人工批准后上架
status: done
category: release
parent:
blocked-by: []
spawns: []
tags: [发布, CI, npm]
docs: []
priority: high
scale: S
created: 2026-12-03
updated: 2026-12-03
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: end}
---

# 发布 GitHub Release 时自动把插件包送进 npm，人工批准后上架

## 目标与验收

一句话目标：把"手动 `pnpm publish` + 去 npm 点批准"换成"发布 GitHub Release 就自动进 npm 暂存队列"，
只剩最后那一下人工批准。

- [x] A1 `.github/workflows/release-publish.yml` 存在且本地静态校验通过：触发条件为
  `release: published`，含 `id-token: write`（OIDC），含 tag 版本与包版本一致性检查，含
  `npm stage publish`，发布前跑测试与构建（证据：文件路径 + 静态校验命令 exit=0）
- [x] A2 npm 包 `dsh-task-card` 已配置可信发布：GitHub 仓库 `CodeEx222/dsh-task-card` +
  workflow 文件名 `release-publish.yml`（证据：用户确认 npm 页面显示已配置）
- [x] A3 本地可跑的校验全部通过：workflow 静态断言、根测试套件、`npm run build`、
  `pnpm pack` 清单校验（证据：每条命令 + exit=0；受限会话跑不了的命令要写明）
- [x] A4 下次真实发版：推 `vX.Y.Z` 标签并发布 Release → Actions 自动运行成功 →
  npm Staged Packages 出现该版本 → 批准后 `npm view dsh-task-card version` 返回新版本
  （证据：Actions run 与 npm 页面）
- [x] A5 文档与决策同步：`AGENTS.md` 的"不做 CI"决策改写；`docs/DEVELOPMENT.md` 增加发布一节；
  `CHANGELOG.md` 未发布段记录（证据：文件路径 + 关键词）

## 已验证事实

- 2026-12-02 当前状态：npm `dsh-task-card@0.1.0` 已发布，仓库公开，`v0.1.0` 标签与 Release 已建
  （证据：registry 元数据、GitHub API）
- 2026-12-02 现在的发布是手动的：`pnpm --filter dsh-task-card publish` → npm 暂存队列 → 人工批准
  （证据：`tasks/release-0-1-0/task.md` 执行史）
- 2026-12-02 仓库没有 CI：2026-11-23 删除占位 CI，`AGENTS.md` 决策 4 写"不做 CI，保持本地门禁"
  （证据：`AGENTS.md`、提交历史）
- 2026-12-02 npm 支持可信发布（OIDC）与暂存发布：`npm stage publish` 不要求 2FA，批准才要求
  （证据：npm 文档 staged-publishing、npm-stage）
- 2026-12-02 本机修改 `.github/workflows/` 只能走 SSH 推送（GCM 凭据缺 workflow 权限）
- 2026-12-03 可信发布要求 npm CLI ≥ 11.5.1、Node ≥ 22.14；工作流需 `id-token: write`；
  `npm stage publish` 是可信发布的默认允许动作，直接 `npm publish` 需在 npm 包设置里额外勾选
  （证据：<https://docs.npmjs.com/trusted-publishers>，2026-12-03 读取）
- 2026-12-03 暂存发布要求 npm CLI ≥ 11.15.0、Node ≥ 22.14；`npm stage publish` 本身不要求 2FA，
  批准时才要求（证据：<https://docs.npmjs.com/staged-publishing>，2026-12-03 读取）
- 2026-12-03 新建的可信发布配置必须在 2 天内完成第一次成功发布，否则配置失效、需要重新配置
  （证据：同上 trusted-publishers 的 "Trusted publisher configuration expiry"）

## 关键决策

- 2026-12-02 | D1 采用"自动暂存 + 人工批准"（用户选定方案 A）：CI 只做 `npm stage publish`，
  批准留在 npm 网页；被否决方案：CI 直接 `npm publish`（全自动，但误发不可撤回）
- 2026-12-02 | D2 认证用可信发布（OIDC），不在 GitHub 存 npm token：token 要 bypass 2FA、泄露风险高；
  OIDC 是短期凭证
- 2026-12-02 | D3 触发用 `release: published`，不用 tag push：与"发布 Release 时自动发"的语义一致，
  单独推 tag 不会误触发
- 2026-12-02 | D4 不做 PR CI：沿用"本地门禁"立场，workflow 只承担发布，不引入 lint/test 检查
- 2026-12-03 | D5 用户再次确认保留"人工批准"并授权 5 步落盘；否决全自动 `npm publish`
  （npm 不允许覆盖已发布版本，误发只能发新版本补救）。用户要求需要人工操作时先给出步骤说明

## 步骤清单

- [x] S1 写发布 workflow `.github/workflows/release-publish.yml`：release published 触发；权限
  `contents: read` + `id-token: write`；Node 22 + pnpm；校验 tag 版本与
  `packages/dsh-plugin/package.json` 一致；跑根测试套件 9 个与插件自检；构建；校验打包清单；
  `npm stage publish`；加并发锁
- [x] S2 配置 npm 可信发布：在 npmjs.com 的包设置里添加 GitHub 仓库与 workflow 文件名（用户操作）
- [x] S3 文档与决策同步：`AGENTS.md` 决策 4 改为"本地门禁 + 发布 workflow"；`docs/DEVELOPMENT.md`
  补"发布"一节；`CHANGELOG.md` 未发布段记录
- [x] S4 本地静态校验与演练：校验 workflow 关键字段；按 workflow 顺序跑本地能跑的命令
  （根测试、构建、pack 清单）；确认发布步骤只在 tag 与版本一致时执行
- [x] S5 下次发版实测：推 `vX.Y.Z` 标签并发布 Release → Actions 自动暂存 → 在 npm 批准 →
  核对上架版本（等用户下一次发版）

## 下一步

A1–A5、S1–S5 全部完成；等用户点头关单（关单后把总账行移入 `TASKFINISH.md`、卡目录保留）。

## Resume 指针

- 做到哪：S1–S5 完成，`dsh-task-card@0.1.1` 已由 Actions 暂存并经用户批准上架
- 预读：无预读文档
- 入口：无（等用户点头关单）
- 暂停原因：无（待用户点头关单）

## 执行史

- 2026-12-02 13:30 | 开卡草稿（未落盘）| 待确认 | tasks/.drafts/ci-release-publish/ | steps=74fbb2252484
- 2026-12-02 13:30 | skill 评估 | 待确认 | tasks/.drafts/ci-release-publish/skill-eval.md | steps=74fbb2252484
- 2026-12-03 14:06 | skill 评估 | 已确认 | tasks/ci-release-publish/skill-eval.md | steps=74fbb2252484
- 2026-12-03 14:06 | 开卡（过开卡门禁与落盘前校验）| 成功 | 本卡 + TASKS.md | —
- 2026-12-03 14:08 | S1：写发布 workflow 与本地静态校验脚本 | 成功 | `.github/workflows/release-publish.yml`、`scripts/check-release-workflow.mjs` | `node scripts/check-release-workflow.mjs`（exit=0）
- 2026-12-03 15:11 | S2：用户在 npm 包设置配置可信发布（GitHub Actions / CodeEx222 / dsh-task-card / release-publish.yml，只允许 stage publish）| 成功 | npmjs.com 包设置 | 用户确认「配好了」
- 2026-12-03 15:13 | S3：文档同步——`docs/DEVELOPMENT.md` 本地门禁段改为"只保留发布 workflow"、发布一节改写为自动暂存流程；`AGENTS.md` 新增决策 11（发布自动化）；`CHANGELOG.md` 新增「未发布」段 | 成功 | `docs/DEVELOPMENT.md`、`AGENTS.md`、`CHANGELOG.md` | 说明：草稿 A5 写的"AGENTS 决策 4"实际位置是 `docs/DEVELOPMENT.md` 本地门禁段，AGENTS 侧以新增决策 11 落痕
- 2026-12-03 15:15 | S4：本地演练——workflow 静态校验、根测试可跑部分 7/9、构建、插件自检与快照、pack 清单 | 成功 | 见「验证记录」 | 受限会话跑不了 `tests/integration-patch.mjs`、`tests/cli-symlink.mjs`（子进程管道被拦）；`npm pack` 需 `--cache` 指向工作区（用户缓存目录不可写）
- 2026-12-03 15:17 | S5 前置：0.1.1 提交（3ec9919）并推送 main 与 tag `v0.1.1`；GitHub 已识别 workflow（active，total_count=1）| 成功 | 提交 3ec9919、tag `v0.1.1` | `GET /repos/CodeEx222/dsh-task-card/actions/workflows` 返回 release-publish active；等用户发布 Release
- 2026-12-03 15:25 | S5 第一次 Release 运行：前 8 步通过，`Build plugin package` 失败（Linux 上 esbuild 的 `bin/esbuild` 是 ELF 原生二进制，被用 node 执行，SyntaxError）| 失败 | run 47056941665 | 修 `packages/dsh-plugin/scripts/build.mjs`：按平台选择直接执行或 node 执行（b6731fa）；tag `v0.1.1` 已移到 b6731fa，待用户删旧 Release 后重建
- 2026-12-03 15:36 | S5 第二次 Release 运行：构建通过，`Run plugin self-checks` 失败（`test/snapshot.mjs` 把「不存在的项目根」写死成 `C:\definitely-not-a-repo`，Linux 上不是绝对路径，解析回退到仓库根）| 失败 | run（第二次） | 修 `test/snapshot.mjs`：加 `MISSING_ROOT` / `EXPLICIT_ROOT` 平台常量（b1f9ed9）；本地 49 项全过；tag `v0.1.1` 已移到 b1f9ed9
- 2026-12-03 16:05 | S5：第三次 Release 运行成功（run 47062830405，conclusion=success）；npm 暂存 0.1.1 经用户批准上架 | 成功 | `dsh-task-card@0.1.1`（registry latest） | registry 元数据：`gitHead=b1f9ed9`、`_npmUser=GitHub Actions`、`approver=codex222`、trusted publisher=github、provenance 已生成
- 2026-12-03 16:20 | 关单：A1–A5 与 S1–S5 逐条核对通过，用户点头 | 成功 | 本卡 + `TASKS.md` → `TASKFINISH.md` | 0.1.1 已上架（run 47062830405）；发布流程见 `docs/DEVELOPMENT.md`「发布」

## 验证记录

- [S1] 产物：`.github/workflows/release-publish.yml`、`scripts/check-release-workflow.mjs` | 命令：`node scripts/check-release-workflow.mjs` | exit=0 | 验证人：lead
- [S2] 用户：已点头（2026-12-03 15:11，npm 包设置配置可信发布）| 验证人：用户
- [S3] 产物：`docs/DEVELOPMENT.md`、`AGENTS.md`、`CHANGELOG.md` | 关键词：`release-publish.yml`、Trusted Publisher、未发布 | 验证人：lead
- [S4] 命令：`node scripts/check-release-workflow.mjs`（exit=0）；`node tests/{run,scenario-suite,decouple,consistency,entry-evidence,skill-eval,integration-map}.mjs`（164+55+13+42+14+168+21 全过）；`node packages/dsh-plugin/scripts/build.mjs`（exit=0）；插件自检 33 + 快照 49；`npm pack --dry-run --json` 28 个文件含 `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`LICENSE` | 说明：`tests/integration-patch.mjs`、`tests/cli-symlink.mjs` 受限会话跑不了，留给 CI | 验证人：lead
- [S5/A4] 命令：GitHub Actions run 47062830405（conclusion=success）；`GET https://registry.npmjs.org/dsh-task-card/latest` 返回 `version=0.1.1`、`gitHead=b1f9ed9` | 验证人：lead
- [A2] 用户：已点头（2026-12-03 15:11 配置可信发布；16:05 在 npm 批准 0.1.1，registry 元数据 `_npmUser=GitHub Actions`、`approver=codex222` 证明配置匹配）| 验证人：用户
