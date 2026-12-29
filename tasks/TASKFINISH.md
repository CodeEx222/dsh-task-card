# 任务终态归档表

| id | 标题 | 完成日 | 路径 | 产物去向 |
|----|------|--------|------|---------|
| task-card-m1 | 建成 task-card 契约与 skill（M1：不装插件全程可用） | 2026-11-12 | tasks/task-card-m1/ | main@3cd9e85 之后续提交 |
| task-card-maint | 建立框架维护流程（维护 skill + 问题卡模板，作为自举入口） | 2026-11-12 | tasks/task-card-maint/ | workflows/framework-maintain/ + scripts/install-local-skills.mjs |
| framework-crlf-hash | 修复哈希钉版跨平台失配（CRLF 工作树导致测试全红） | 2026-11-12 | tasks/framework-crlf-hash/ | packages/skill/bin/instantiate-skeleton.mjs + .gitattributes + task-format.md |
| task-card-m2 | 插件骨架（M2：host 只读解析 + 空面板 + 构建安装闭环，自举运行） | 2026-11-12 | tasks/task-card-m2/ | packages/dsh-plugin/（src + scripts/build.mjs + test；lib/ 不入库）+ design-v3 §5.1/§5.6/§5.7 |
| task-card-m3 | 任务卡界面（M3：右栏集合页/详情/交互/只读一致性告警） | 2026-11-13 | tasks/task-card-m3/ | packages/dsh-plugin/src/client + src/host（files 路由）+ design-v3 §5.8 |
| task-card-m4 | 任务地图页（M4：评估后取消；与 M3 集合页重复、无独立逻辑） | 2026-11-13 (cancelled) | tasks/task-card-m4/ | —（不实现；结论见原卡 D4） |
| task-card-m6 | 打磨与验收（M6：稳定性边界 + 三步文档 + 首版验收） | 2026-11-13 | tasks/task-card-m6/ | 插件边界修复 + README/DEVELOPMENT + V1–V12 验证记录；圆环与字号定稿（design §5.8） |
| task-card-m7 | 首版可用性修正（设置界面 / 只留右栏 / 看板自带 skill） | 2026-11-13 | tasks/task-card-m7/ | design §5.9 + 项目配置写入 + 右栏单入口 + 内置 skill |
| task-card-audit-update | 完善 task-card 执行方法与失控防护 | 2026-11-14 | tasks/task-card-audit-update/ | SKILL 执行循环 + budget 防偏航 + D1-D4 文档修复与审计报告 |
| task-card-board-ui | 看板任务卡交互更新：区域点击进详情、点 id 复制名称、去掉领域标签聚合 | 2026-11-23 | tasks/task-card-board-ui/ | packages/dsh-plugin/src/client（卡片点击区/复制 id/统计/底对齐）+ design-v3 §4.3 + README/CHANGELOG；源码与本卡归档同一提交 |
| step-skill-evaluation | 步骤归属靠自觉填、没人查、恢复时不读：改为开卡或改步骤前先评估、确认后落盘 | 2026-11-25 | tasks/step-skill-evaluation/ | design-v3 第十三节 + 契约 v4.3（§4.7）+ gate-rules §1c + 两个评估模板（含评估请求瘦身）；审计、复审、精简审查与对照实验的报告在卡目录 |
| audit-cross-card-deps | 一致性检查把「依赖指向已归档任务」误报成未知任务，且重复报、不认多个依赖 | 2026-11-25 | tasks/audit-cross-card-deps/ | packages/skill/bin/instantiate-skeleton.mjs（删末尾重复检查）+ tests/run.mjs（3 条正反例） |
| archive-cancelled-marker | 取消的卡在归档表里没标 (cancelled)，契约 §5.2 有明文 | 2026-11-25 | tasks/archive-cancelled-marker/ | tasks/TASKFINISH.md（m4 行补 (cancelled)） |
| evidence-path-format | 证据行里产物路径后面加括号说明，检查把括号当路径、误报产物不存在 | 2026-11-25 | tasks/evidence-path-format/ | instantiate-skeleton.mjs（路径正则）+ gate-rules.md §2b 第 6 条 + tests/skill-eval.mjs（4 条）+ design-v3 §12 |
| board-preview-locate | 看板三项体验改进：流程浮层定位到当前步骤、任务文件用 DSH 内预览打开、详情默认结构化 | 2026-12-01 | tasks/board-preview-locate/ | packages/dsh-plugin/src/client（flow.tsx 浮层定位、index.tsx 右侧预览与默认页签、标签类型 keepMounted）+ test/run.mjs（新增 4 组断言）+ design-v3 §5.8 失败边界 18–21 + 各 README 与 CHANGELOG |
| evidence-label-false-alarm | 检查脚本把证据行里别处的「文件：」当成产物路径：误报，严格模式下挡住提交 | 2026-12-01 | tasks/evidence-label-false-alarm/ | instantiate-skeleton.mjs（取路径规则）+ gate-rules.md §2b 第 7 条 + tests/skill-eval.mjs（4 条）+ 盲判包 32、33 号 + design-v3 第十三节；判卷报告 blind-judge-6.md |
| task-card-audit-followup | 落实 task-card 审计修订并完成回归 | 2026-12-01 | tasks/task-card-audit-followup/ | SKILL.md、格式契约、门禁与恢复协议对 N1–N12 的取舍（不加全局固定的落盘或重试次数）；移除 check-config、预算 v4；task-card-audit-update 卡补事后验证记录 |
| framework-doc-refs | 给任务卡增加项目文档引用与恢复预读 | 2026-12-01 | tasks/framework-doc-refs/ | 契约 v4.2（docs 键、恢复预读、按归属三层归位约定）+ check 的 docs 校验 + context 与 docs 子命令 + 看板详情页「必读文档」（2026-12-01 起默认在 DSH 右侧预览）+ design-v3 §3.10 |
| flow-yaml-write-timing | flow.yaml 开卡时写不写、由谁写：几处文档说法不一，统一成一个 | 2026-12-01 | tasks/flow-yaml-write-timing/ | 契约 v4.4（§6 写入时机）+ workflows §2 + SKILL.md + state-patch（patch-version 0.2）+ design-v3 §3.5/§4.3/遗留问题 + CHANGELOG + tests/consistency.mjs 一条断言；对照表 flow-yaml-statements.md、判卷报告 blind-judge-7.md |
| skill-eval-report-format | 评估结论报给用户时没有统一格式：加一份呈报模板，先定模板再改规则 | 2026-12-01 | tasks/skill-eval-report-format/ | templates/skill-eval-report.md（七段，只用于开卡确认步骤）+ gate-rules §1c 第 4 步 + SKILL.md 动作表与模板清单 + design-v3 第十三节 §5/§8 + CHANGELOG/README；定稿回放与材料在卡目录 |
| ui-flow-demo | 示例：复杂流程布局（看板预览用，可删） | 2026-12-01 (cancelled) | tasks/ui-flow-demo/ | —（示例卡，用户批准取消；A2/A3 未做，卡目录保留作布局样本） |
| ci-release-publish | 发布 GitHub Release 时自动把插件包送进 npm，人工批准后上架 | 2026-12-03 | tasks/ci-release-publish/ | `.github/workflows/release-publish.yml` + `scripts/check-release-workflow.mjs` + DEVELOPMENT 发布节 + AGENTS 决策 11 + CHANGELOG 0.1.1；npm `dsh-task-card@0.1.1` 已上架（run 47062830405） |
| release-0-1-0 | 发布 0.1.0：清理公开内容、准备 npm 发布并公开仓库 | 2026-12-02 | tasks/release-0-1-0/ | npm `dsh-task-card@0.1.0` + `v0.1.0` 标签与 Release + 公开仓库（历史重建、S15 验证通过） |
| dsh-0-4-compat | 插件不支持 DSH 0.4.0：放宽引擎范围并迁移已移除的打开文件接口 | 2026-12-29 | tasks/dsh-0-4-compat/ | packages/dsh-plugin（`engines.dsh: ^0.4.0-rc.1`、`remote.desktopFiles.open`、`remote:desktopFiles`、自检）、docs/design/design-v3.md 失败边界 22、README/DEVELOPMENT/CHANGELOG |
