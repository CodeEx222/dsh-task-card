---
id: task-card-m1
title: 建成 task-card 契约与 skill（M1：不装插件全程可用）
status: done
category: feature
tags: [任务卡]
parent:
blocked-by: []
spawns: []
created: 2026-11-11
updated: 2026-11-12
steps:
  current: end
  S1: {from: task, required: true, next: S2}
  S2: {from: task, required: true, next: S3}
  S3: {from: task, required: true, next: S4}
  S4: {from: task, required: true, next: S5}
  S5: {from: task, required: true, next: S6}
  S6: {from: task, required: true, next: S7}
  S7: {from: task, required: true, next: end}
---

# 建成 task-card 契约与 skill（M1）

## 目标与验收

一句话目标：交付不装插件即可用的 task-card 契约 + skill + 示例数据，并通过机制验证（设计 v3-R1，计划 M1）。

- [x] A1 契约文档定稿（references/task-format.md）：steps 状态机 schema、骨架格式、flow.yaml 6 字段、config 5 键、字段分治；机器解析规则明确，无工作流模式全流程可跑（证据：单源校验 30/30 PASS；tests/consistency.mjs）
- [x] A2 skill 建成：薄入口 SKILL.md（双语 description，77 行）+ 6 references + 6 templates + config.example.md；安装器第一目标 .agents/skills 冒烟通过（证据：临时项目安装 → 6 refs/6 templates/SKILL.md，name=task-card）
- [x] A3 instantiate 脚本与手工 spec 输出一致（diff 为空）；无 Node 手工路径可跑（证据：字节一致 + 两次运行确定，tests/run.mjs）
- [x] A4 examples/demo-tasks 可复现（总账 8 行 5 列 + 归档 4 行、12 卡含 2 legacy）；workflow-a（skill 形态含骨架）/ workflow-b（defined 形态）示例齐（证据：check 10 PASS/2 SKIP；跨卡一致性 5 项 PASS）
- [x] A5 不装插件演练通过：仅凭 skill+文件回答"有什么任务/焦点/下一步/标签/怎么开卡关单"（证据：M1 全程自举；查询=总账 8 行+★ login-page；开卡/关单=gate-rules §1/§3）
- [x] A6 M1.7 机制验证全过：过期检测/覆盖检查/转移规则/checkbox↔steps id 集合一致性/状态判定优先级/委派 brief 与回执四分支/对账 R1–R4 正反例（非空集能过+故意造错能红）、配置双路径、跨任务一致性（证据：run 138 项 + 场景 55 项 PASS；单写者为规则约束，尚无自动化检测，见 tests/README「不在自动化范围」）
- [x] A7 解耦三题自检全过；历史策略 A/B 记录完成（建议门，不硬阻塞）（证据：decouple 13/13；A/B 性质检查 A=0.76×B）

## 已验证事实

- 2026-11-11 M0.3 环境验证通过：本地目录安装可行、空面板可见（docs/design/m0-env-validation.md）
- 2026-11-11 design-v3 与 implementation-plan-v3 的 R1 修订获用户批准（M0.1，commit c100266）
- 2026-11-11 方法论审计（新版 skill + 独立子代理交叉核对）判定 R1 有 2 项 FAIL：required 语义二义、"构造上保证"过度声称；并补出哈希/实例化/键表/权责等不可执行项。已在 design-v3 §3.7/§3.5 修复（P0-1~P0-5 + P1），二轮复验待做
- 2026-11-12 R3 委派与回执补全（用户批准）：执行者不记账/委派者记账、brief+receipt+记账映射+对账 R1–R4、单写者；落地 design §3.8、plan M1.2/M1.7/V12/M6.6、决策 #24
- 2026-11-12 M1.1 契约首版落盘：packages/skill/skills/task-card/references/task-format.md v1（front-matter 键表/steps 状态机/实例化规范/哈希算法 T1–T3 实测向量/正文/总账/flow.yaml/配置/字段分治/委派接口/校验清单）；"无工作流模式全流程可跑"待 M1.2 skill 落地后于 M1.5 实测
- 2026-11-12 M1.2 skill 主体落盘：SKILL.md（8 硬不变量/9 动作表/references 索引）+ 6 references + 6 templates + config.example.md + instantiate-skeleton.mjs v0.1（hash/verify/test，T1–T3 实测 PASS）；实例化 YAML 转换待 M1.3
- 2026-11-12 M1.3 示例与实例化完成：examples/（12 卡含 2 legacy、总账 8 行 + 归档 4 行、2 个工作流、演示配置、expected/）；instantiate/check 命令落地；**手工期望 vs 脚本输出字节一致、两次运行确定**；10 张新卡结构校验 PASS、2 张 legacy SKIP；总账/卡状态一致、★ 唯一
- 2026-11-12 S7 部分完成：新增 config / check-receipt 命令 + tests/run.mjs（35 项正反例全 PASS，含骨架过期、缺参/多余参/缺决策、required 分支被跳、卡片结构 6 类违规、回执 6 类违规、配置 5 种路径）
- 2026-11-12 T3 向量勘误：码位序下 `SKILL.md`(0x53) 先于 `references/a.md`(0x72)，实测值 e7ea0300…；原 919e4073… 为文化序误算，已修契约与脚本

## 关键决策

- 2026-11-11 | R1 设计讨论全部结论见 design-v3.md §8 #11–23（步骤状态机/工作流三形态/纯函数实例化/骨架与哈希钉版/配置载体/最小总账/脚本范围/skill 写法）；被否决方案与理由见该文档各节失败边界
- 2026-11-11 | 本卡按 R1 契约开卡（新卡步骤必填、无工作流模式、steps 全部 from: task），是格式契约的第一个真实用例；计划 M0.2 原写"最小 front-matter 开卡后回填"，因 R1 已定稿格式，直接按完整契约开卡

## 步骤清单

- [x] S1 契约 v3 落地（M1.1：task-format.md，含 steps schema/骨架/绑定/配置）
- [x] S2 skill 建成（M1.2/M1.3：SKILL.md/references/templates/安装器 + instantiate 脚本全命令；手工/脚本实例化输出一致已验证）
- [x] S3 示例数据 + 历史策略 A/B（M1.3：示例数据完成；A/B 代理测量 A=0.76×B、充分性 3/3，见 tests/ab-recovery.mjs）
- [x] S4 示例工作流（M1.4：a=skill 形态含骨架、b=defined 形态；examples/workflows/ + 场景夹具 02/03）
- [x] S5 解耦三题自检（M1.5：删工作流核心跑 / 新增零核心改动 / 改名升版无脏数据；tests/decouple.mjs 13 项 PASS）
- [x] S6 引用一致性（M1.6：tests/consistency.mjs 30 项 PASS；格式仅 task-format.md 定义）
- [x] S7 机制验证（M1.7：正反例全过）——**完成**：tests/run.mjs 138 项 PASS（哈希/实例化/卡片结构/回执/配置/转移矩阵/状态优先级/对账 R1–R3/跨卡一致性）

## 下一步

M1 验收（A1–A7 逐条核对，含安装器冒烟已过）→ 呈报用户批准关单（关单门禁：验收证据 + 用户点头）。

## Resume 指针

- 做到哪：S1–S7 全部完成（current=end）；等待 M1 验收与用户批准关单
- 入口：本卡 A1–A7 + tests/run.mjs / decouple.mjs / consistency.mjs / ab-recovery.mjs
- 暂停原因：无（待用户验收）

## 执行史（默认不读，按需 grep / git log 查）
- 2026-11-11 17:04 | 开卡（M0.2 自举，按 R1 契约，过开卡门禁：id 唯一/目标一句话/验收编号/步骤必填）| 成功 | 本卡 + tasks/TASKS.md | —
- 2026-11-11 18:00 | 方法论审计（Output+Workflow）→ 修复 R1 规格缺口 P0×5 + P1×5（required 判据/键表/层级/实例化规范/哈希算法/权责统一/计划与示例同步）| 完成 | design-v3、plan-v3、examples/README、tasks/README | —
- 2026-11-12 11:45 | 新增 §3.8 委派与回执（R3）：brief/receipt/记账映射/对账 R1–R4/单写者；同步 design §4.2/4.3/9.1/12.2、plan M1.2/M1.7/V12/M6.6/决策#24 | 完成 | design-v3、plan-v3、本卡 | —
- 2026-11-12 12:05 | S1 起草 task-format.md v1（键表/steps 状态机/实例化/哈希算法+实测 T1–T3/校验清单）| 完成（S1 未勾：全流程实测待 M1.2/M1.5）| references/task-format.md | —
- 2026-11-12 12:30 | S1 勾选（契约可读、机器规则明确；全流程实测留 M1.5）→ current=S2 | 成功 | 本卡 | —
- 2026-11-12 13:05 | S2 skill 主体：SKILL.md + 6 references + 6 templates + config.example.md + instantiate v0.1（hash/verify/test 全 PASS）| 完成（待 YAML 转换）| packages/skill/skills/task-card/、bin/ | —
- 2026-11-12 13:10 | 对账 R2：T3 向量文化序误算已修正为码位序实测值并回写契约/脚本；已勾 S1 有产物，补记 | 补记 | task-format.md、instantiate-skeleton.mjs | —
- 2026-11-12 14:20 | S2 收尾：instantiate/check 命令实现；手工期望 vs 脚本输出字节一致、确定性通过 → 勾 S2 | 成功 | bin/、examples/expected/ | —
- 2026-11-12 14:35 | S3 示例数据：12 卡（2 legacy）/总账 8 行/归档 4 行/2 工作流/演示配置；结构校验 10 PASS + 2 SKIP；总账一致 | 成功 | examples/ | —
- 2026-11-12 15:10 | S7 部分：config/check-receipt 命令 + tests/run.mjs 35 项正反例全 PASS | 成功 | tests/、bin/ | —
- 2026-11-12 15:45 | S7 收尾：advance/reconcile/nodeStatus 实现；测试扩至 98 项（转移矩阵/状态优先级/对账 R1–R3/跨卡一致性）全 PASS → 勾 S7 | 成功 | tests/、bin/ | —
- 2026-11-12 16:10 | S5/S6：decouple.mjs（三题 13 项）+ consistency.mjs（30 项）全 PASS → 勾 S5/S6 | 成功 | tests/ | —
- 2026-11-12 16:25 | S3 收尾：A/B 代理测量（login-page/import-batch/api-limit：A=0.74–0.77×B，充分性 3/3）+ 安装器冒烟（临时项目安装 6 refs/6 templates/name 正确）→ 勾 S3；全部步骤完成 | 成功 | tests/ab-recovery.mjs | —
- 2026-11-12 16:40 | M1 验收：A1–A7 逐条核对通过（tests 61+10+26+ab、installer smoke、跨卡一致性）→ 呈报用户批准关单 | 成功 | 本卡 | —
- 2026-11-12 17:10 | 用户要求先审再关 → 10 个用户场景演练（该演练方式已被"代码化场景夹具"取代，见下一条）| 已被取代 | — | —
- 2026-11-12 17:50 | 用户要求改为"代码化场景夹具 + 独立 agent 验收" → examples/scenarios/ 7 个自包含夹具 + tests/scenario-suite.mjs（当时 44 项，现 55 项）+ tests/ACCEPTANCE.md 验收标准；修复 2 个真 bug（YAML 块列表解析、advance 的 pass 出口）；独立子代理复跑中 | 成功 | examples/scenarios/、tests/ | —
- 2026-11-12 18:20 | 独立验收 #1（无上下文子代理，commit 82a4746）判 FAIL：发现 5 项证据造假（自举卡 S4 未勾、decouple 恒真、required+skip 矛盾、委派映射假测试、config 夹具解析失败）+ 12 项缺陷；已逐条修复 | 成功 | tests/、bin/、examples/、本卡 | —
- 2026-11-12 19:10 | 独立验收 #2（commit 2cc781a）仍 FAIL：10 项已修 / 7 项部分 / 15 项新发现；根因是 check 与 advance 两套判定无对拍（缺 next fail-open、官方 S7 违例、模板双 skip）与证据计数过期；已修 | 成功 | tests/、bin/、docs/、本卡 | —
- 2026-11-12 20:10 | 独立验收 #3（commit cf03dc5）仍 FAIL：N1 verify 裸 startsWith（2 位钉版 OK）、N2 官方模板分支 B 双 skip 而 check 放行、N3 check/advance 对循环体 next 口径相反、N4 契约 YAML vs JSON、N5-N11 共 14 项；已修：钉版校验收敛 verifySkeleton 单一实现、模板去硬编码 skip + decision 恰 1 条未 skip、resolveNext 缺 next 抛错、循环体非末节点强制 next、父勾子未勾/父先完成拦截、决策反向校验、JSON 错误可读、applyReceipt 四状态统一、auditCrossCard 三类漏检、reconcile R5、计划口径与单写者 P2 同步、自举卡记录修复 | 成功（待第 4 轮复跑）| tests/、bin/、docs/、本卡 | —
- 2026-11-12 20:30 | 盲判（独立 agent，只读盲判包）13/13 PASS；用户批准关单 → M1 结项：status=done、总账行移入 TASKFINISH、★ 摘除；M2 走新会话 | 成功 | 本卡 + tasks/TASKS.md + tasks/TASKFINISH.md | —

## 验证记录

- 2026-11-12 机械验证（实测，commit ff07c27）：`tests/run.mjs` **138**、`scenario-suite.mjs` **55**、`decouple.mjs` **13**、`consistency.mjs` **30**、ab 3/3、向量 T1–T3、自举卡 check PASS
- 2026-11-12 安装器冒烟：临时项目 → `.agents/skills/task-card`（SKILL.md + 6 refs + 6 templates + config，name=task-card）
- 2026-11-12 跨卡一致性：示例 12 卡 = 活跃 8 行 + 归档 4 行；★ 唯一；无孤儿卡；`auditCrossCard` 生产函数校验
- 2026-11-12 场景验收：`examples/scenarios/` 7 个自包含夹具 + 55 项断言全 PASS；标准 `tests/ACCEPTANCE.md`（退出判据钉 commit/计数；零断言=失败）
- 独立验收链（无上下文子代理）：82a4746 FAIL #1；2cc781a FAIL #2；cf03dc5 FAIL #3；df84935 FAIL #4（发现裁判/运动员未分离）→ 本轮 commit ff07c27：单一判定源 + 对拍测试 + 盲判包；待第 5 轮（盲判）\n- 盲判分离：`tests/blind/build.mjs` 生成只含契约+输入+实际输出的判卷包，交看不到代码的独立 agent 判分（防止作者既当运动员又当裁判）
- 2026-11-12 盲判（独立 agent，只读盲判包，未看代码/测试）：**13/13 用例 PASS，0 FAIL，0 UNDECIDED**；11 个"必须失败"用例全部正确拒绝；唯一非行为性瑕疵=一句报错文案措辞不统一（契约未规定文案）\n- 待用户：审阅盲判结果，决定是否批准 M1 关单（A1–A7 全勾 + 证据 + 用户点头）
- 2026-11-12 关单：用户批准（盲判 13/13 PASS 后）；本卡 status=done，归档行写入 `tasks/TASKFINISH.md`；M2 由新会话继续
