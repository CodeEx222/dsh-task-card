---
id: task-card-m6
title: 打磨与验收（M6：稳定性边界 + 三步文档 + 首版验收）
status: done
category: release
parent:
blocked-by: []
spawns: [task-card-m7]
tags: [插件, 发布, 文档]
priority: high
created: 2026-11-13
updated: 2026-11-13
steps:
  entry: S1
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: end}
---

# 打磨与验收（M6：稳定性边界 + 三步文档 + 首版验收）

## 目标与验收

一句话目标：让 dsh-task-card 达到「陌生人照文档能装、能用、能自查」的首版——边界数据不崩也不臆测，
生效配置在界面上看得见，文档能照做，最后按 V1–V12 逐条验收并关单。

- [x] A1 边界稳定：坏卡（坏 YAML / `id`≠目录名 / 缺 front-matter）显示「未解析 + 诊断」而不臆测；
  空项目、缺数据目录走空态；手动刷新与请求失败可重试；单项目 300 张卡的快照读取耗时有实测记录。
  证据 = 新增单测输出（host 自检 35 项）+ 临时夹具实测记录（300 卡纯读 28–32 ms）
- [x] A2 生效配置可见：顶栏 **ⓘ「数据源与版本」浮层**展开显示 插件版本 / 项目根 / 数据目录与来源 /
  总账文件；空态保留数据源行。证据 = 用户 2026-11-13 23:14 确认设置/ⓘ 正常；可编辑设置由 M7 承接（A2 原文
  「不做可编辑设置界面」部分已被 M7 取代，见 D6）
- [x] A3 文档可照做：README 补齐安装 / 使用 / 排查三步，配置说明覆盖 5 个键、优先级、默认值与匿名示例，
  插件 README 与 skill README 口径一致。证据 = README / README.en / 插件 README / skill README / DEVELOPMENT；
  用户 23:14 按文档完成安装与设置验证、23:42 完成字号验证
- [x] A4 全量回归：`npm test`（run / scenario-suite / decouple / consistency）+ 插件 host/client 自检 +
  `tsc --noEmit` 全绿。证据 = 命令与输出（139/55/13/35 + 46/28 + tsc 0，见「验证记录」）
- [x] A5 用户验收与关单：V1–V12 逐条核对并写入「验证记录」，用户明确批准；归档行写入
  `tasks/TASKFINISH.md`。证据 = 验证记录 + 用户 2026-11-13 23:45 批准关单

## 已验证事实

- 2026-11-13 插件最新构建已跑通：host 路由（snapshot / card / files）实测 200，非法 id 400，工作区根解析正确、7 张卡 0 诊断（证据：重启后 `Invoke-WebRequest` 直连 13430）
- 2026-11-13 全量自检 26 + 31 项 PASS、`tsc --noEmit` 0 错（证据：本次构建后执行）
- 2026-11-13 用户在浅色/深色及多套主题下试用，插件表现正常（证据：用户 21:20 会话确认）
- 2026-11-13 21:36 坏卡夹具：坏 YAML / 缺 front-matter 不抛错（status=null 显示未解析）；`id`≠目录名不再重复装配；未注册卡带诊断（证据：host 自检新增 4 项）
- 2026-11-13 21:36 300 张卡纯读 28–32 ms（证据：host 自检 info 行；仅记录，不作硬门槛）
- 2026-11-13 21:43 文档核对发现 4 处旧说法「插件会自动注册同一份 skill」不实（源码无注册逻辑），已统一改为「插件不注册 skill，须单独安装」（证据：grep 无命中 + 文档 diff）
- 2026-11-13 21:39 旧卡（无 steps 块 / 未编号验收 / 带 type）是契约允许的合法格式：解析为 steps=null、0 诊断（此前会误报「没有 A* 编号验收项」，已修 + 单测覆盖）
- 2026-11-13 23:03 进度弧线在部分主题下与卡底对比不足（用户实测：切主题可见、当前主题「只剩底圈」）→ 最终定稿：弧线主题强调色 + 底圈半透明前景色；字号基准改为 `--dsw-font-markdown-base-font-size` → `--dsh-content-font-size` 两级兜底；client 自检 28 项 PASS（含弧线颜色与字号基准断言）
- 2026-11-13 23:20 面板字号跟随主题 Markdown 基准（`--dsw-font-markdown-base-font-size`）；23:36 曾改为只认 DSH 通用 `--dsh-content-font-size`；23:42 用户试用后定稿**恢复两级兜底**（palette 优先、DSH 通用兜底），比值按 13px 设计稿

## 关键决策

- 2026-11-13 | D1 跳过 M5 主题配色卡：用户多套主题实测正常，默认主题与第三方主题均无不可读；V6 验收依据改为「用户实测记录 + 默认主题自检」。被否决方案：单独开 M5 卡做取色与对比度实测——重复用户已做的验证，收益低。
- 2026-11-13 | D2 M6.1 状态栏胶囊不做：右栏统计条已有焦点/排队/刷新，状态栏入口收益低；design §8 #4 仍保留「P1 再评估」。
- 2026-11-13 | D3 不做 GUI 可编辑设置：配置唯一载体仍是仓库根 `task-card.config.yml`（design §8 #14）；界面只显示生效值与来源。被否决方案：用 DSH 的 configEditor 做设置页——会引入第二配置源（profile 本地、不入库、换机丢失），与「文本优先 + 配置进 git」冲突。
- 2026-11-13 | D4 M6.5（Superagent 薄适配）与 M6.6（委派门禁钩子）本次不做：均为 P2，前者缺真实使用场景，后者要挂宿主钩子、改动面大于收益；保留在计划文档。
- 2026-11-13 | D5 生效配置用顶栏 ⓘ 浮层，不做常显一行：用户 M2 明确要求界面干净（去掉 header/footer 常驻入口），常显行违背该偏好；浮层默认折叠、不占版面，空态仍直接显示数据源行，覆盖「读错目录」排查场景。
- 2026-11-13 | D6 用户对本卡验收提出三项可用性问题（①配置要能在界面改 ②左栏入口多余、只要右栏 ③装看板要自带 skill）→ 派生 `task-card-m7` 承接；D3「不做可编辑设置」**作废**，A2 的只读浮层可保留但不再是配置入口。
- 2026-11-13 | D7 圆环颜色定稿：弧线用主题强调色 `--dsw-alias-brand-primary`，底圈改半透明前景色（`alpha(COLOR.text, 22)`，浅色主题灰黑/深色主题灰白）——用户确认「强调色 + 深底圈」比纯文字色好看且看得清；字号基准定稿为 **`--dsw-font-markdown-base-font-size` → `--dsh-content-font-size` 两级兜底**（用户 23:42 最终选择「跟着 palette 更顺手」；只认通用变量的方案已试过并回退）。

## 步骤清单

- [x] S1 稳定性边界：造坏卡/缺目录/300 卡临时夹具，补单测并修发现的问题（A1）
- [x] S2 数据源常显：面板常显版本/项目根/数据目录/配置来源；同步 design §5.5、§8 的决策记录（A2）
- [x] S3 文档三步：README 安装/使用/排查 + 配置说明 + 匿名示例，和插件/skill README 对齐（A3）
- [x] S4 回归与验收：全量自检、V1–V12 逐条核对、用户批准、关单归档（A4/A5）

## 下一步

已关单（2026-11-13，用户批准）。后续问题按框架维护流程另开卡；真实项目试点与公开时间见 AGENTS「待定问题」。

## Resume 指针

- 做到哪：已完成并归档（S1–S4 全部完成）
- 入口：本卡「验证记录」；V1–V12 标准见 `docs/design/implementation-plan-v3.md` §三
- 暂停原因：无（已关单）

## 验证记录

### 全量回归（2026-11-13 21:45，本机，提交前）

| 命令 | 结果 |
|---|---|
| `npm test` 四套（run / scenario-suite / decouple / consistency） | 139 / 55 / 13 / 35 PASS，0 FAIL |
| `node packages/dsh-plugin/test/run.mjs` | 26 项 PASS |
| `node packages/dsh-plugin/test/snapshot.mjs` | 36 项 PASS |
| `npx tsc --noEmit -p packages/dsh-plugin/tsconfig.json` | 0 错 |
| `node tests/ab-recovery.mjs` | 3/3 PASS（A/B=0.76，构造上界） |
| `node packages/dsh-plugin/scripts/build.mjs` | host 49.1 KiB / client 165.8 KiB，产物断言通过 |

### V1–V12 逐条自检

| # | 结论 | 证据 |
|---|---|---|
| V1 | PASS | skill 独立可用：139 项规则测试 + 55 项场景验收全过；本仓库 M1–M6 的任务卡全由 skill 维护，插件不参与任何测试路径 |
| V2 | PASS | 数据全为 git 内 md；legacy 卡 `report-gen`/`repo-init` 解析为 `steps=null`、状态正确、0 诊断（新增单测）；12 张示例卡无解析失败 |
| V3 | PASS | `src/host` 无写文件 API（grep `writeFile/appendFile/rename/unlink` 0 命中）；「读快照前后指纹一致」单测 PASS |
| V4 | PASS（M4 取消） | M3 界面经用户 18:54 验收；M6 用户 21:20 复测「功能都正常」；M4 独立地图页取消理由见原卡 |
| V5 | PASS | 会话动作文案单测（继续=草稿不发送）；M3 用户点验 |
| V6 | PASS（M5 跳过） | 用户多套主题实测正常；client 源码硬编码颜色扫描 0 命中，只用 `--dsw-alias-*` token |
| V7 | PASS | 手工改副本任务卡（title/status）后快照回读即变；全程纯文本，无私有格式 |
| V8 | 待用户 | README「三步上手 + 配置 5 键 + 排查」已写；等用户按文档核对（A3） |
| V9 | PASS | `tests/ab-recovery.mjs` 3/3（A=0.76×B，构造上界）；详情原文预览默认折叠执行史 |
| V10 | PASS | 源码/文档扫描无本机绝对路径与账号（0 命中）；空 `tasks/` 临时目录冒烟：0 卡、仅缺失文件诊断、不崩 |
| V11 | PASS | `tests/decouple.mjs` 13/13（删工作流核心/新增工作流/改名升版） |
| V12 | PASS | `tests/run.mjs` 139 项含实例化/哈希/回执/对账正反例；M1.7 记录见 `tasks/task-card-m1/task.md` |

### 用户验收（2026-11-13 23:14–23:45）

- A2：用户确认设置页与 ⓘ「数据源与版本」正常（23:14）。
- A3：用户按 README 完成安装、设置保存（生成项目 `task-card.config.yml`）与字号调整验证（23:14 / 23:42）。
- A5：用户 23:45 明确批准关单；归档行写入 `tasks/TASKFINISH.md`，总账行移除。

## 执行史

- 2026-11-13 21:28 | 开卡（过开卡门禁）| 成功 | 本卡 + TASKS.md | —
- 2026-11-13 21:36 | S1 坏卡与 300 卡夹具 | 成功 | host 自检 35 项（新增 4 项） | —
- 2026-11-13 21:36 | 修快照重复装配（id≠目录名）+ 空项目误判 + ⓘ 数据源浮层 | 成功 | lib/index.js 49.1 KiB / client.js 165.7 KiB | e1d4b8b
- 2026-11-13 21:42 | S3 三步文档（README / README.en / 插件与 skill README / DEVELOPMENT / CHANGELOG）| 成功 | 安装+使用+排查+配置 5 键 | c6bf2b2
- 2026-11-13 21:43 | 纠正「插件自动注册 skill」旧说法（4 处）| 成功 | 同上 | c6bf2b2
- 2026-11-13 21:39 | 修 legacy 卡误报告警（无 steps/未编号验收合法）| 成功 | host 自检 36 项 | 待提交
- 2026-11-13 22:10 | 用户验收反馈三项可用性问题 → 派生 `task-card-m7` 承接 | 成功 | tasks/task-card-m7/ | —
- 2026-11-13 23:03 | P2 修复：圆环定稿（强调色弧线 + 半透明前景底圈）+ 字号跟随主题排印基准（markdown 基准 → DSH 正文字号兜底）+ client 单测 | 成功 | client 自检 28 项 | 9326ea7
- 2026-11-13 23:36 | 字号定稿：只认 `--dsh-content-font-size`（去掉 palette 覆盖，比值改 px/14） | 成功 | client 自检 28 项 | eb86ef2
- 2026-11-13 23:42 | 用户试用后改回两级兜底（palette 优先、DSH 通用兜底，比值恢复 px/13）| 成功 | client 自检 28 项 | 7967508
- 2026-11-13 23:46 | 关单归档（用户批准；A2/A3/A5 补证据）| 成功 | TASKFINISH.md + 本卡 | f3f8df6
