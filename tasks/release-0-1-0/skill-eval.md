# 步骤归属评估结论表（skill-eval.md）

- 日期：2026-12-01 21:15
- 对象：已有卡 release-0-1-0 的步骤变更草稿（`tasks/release-0-1-0/.handoff/task.draft.md`，未落盘）：新增 S9.5、S9.6、S12.4，把 S11 展开成 S11.1–S11.3，勾选 S10.1、S10.2；不改任何已有步骤的编号、`from` 和层级。
- 评估人：子代理 release-eval（**不是自评**：本卡执行史与验证记录都是 lead 记的，评估人没有参与开卡和 S1–S10.2 的执行）
- 读了哪些材料：
  - 请求：`tasks/release-0-1-0/.handoff/skill-eval-request.md`（全文；判定速查与返回要求）
  - 格式：`packages/skill/skills/task-card/templates/skill-eval.md`（全文）
  - 对象：`tasks/release-0-1-0/.handoff/task.draft.md`（全文；front-matter `steps:`、步骤清单、下一步、Resume 指针、执行史、验证记录）
  - skill：只读请求里给的描述；`framework-maintain`、`methodology-audit` 判为不适用，按"判为适用的才读正文"**没读正文**；其余 6 个是宿主内置，说明文件未取得。
- 步骤指纹：steps=12035ab09ee9

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得 | 适用 |
| framework-maintain | b63040d8e542 | 不适用 |
| methodology-audit | 30a16f6bc04f | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

清单口径：请求里列了 8 个 skill，宿主本次会话共提供 9 个，`task-card` 按模板排除，所以是 8 行。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 描述限定 "unexpected DSH sandbox access denials…Expected confinement denials need no ACL repair"；整卡是发布清单，没有 ACL 症状。 |
| dsh-doc | 不归 | 草稿 49 个叶子里只有 S9.4、S12.3、S13.4、S15.3 需要 DSH 事实，主体是公开内容清理 / 历史重写 / npm 发布 / GitHub 设置；整个任务不是 "design, review, build, install, enable, or debug a DSH plugin" 的活。 |
| framework-maintain | 不归 | 描述限定 "本仓库框架维护流程：**用户报告框架问题**时按 7 步处理"；本卡没有框架问题要复现和分级。 |
| methodology-audit | 不归 | 描述是 "审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出"；本卡是发布执行，不是设计审计。 |
| office | 不归 | "Create or edit Office files; inspect Office files and PDFs"；全卡无 Office/PDF 产物。 |
| office-docx | 不归 | 全卡产出是 Markdown，不是 .docx。 |
| office-pptx | 不归 | 本卡截图是 PNG，不是 .pptx。 |
| office-xlsx | 不归 | 测试基线记在卡里，不是 .xlsx。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| dsh-doc | S9.4 | 适用 | 重排 | 描述点名 "plugin icon or detail page"；S9.4 要决定"插件图标与详情页"是否做，得先知道 DSH 里图标/详情页怎么挂。该步结果是一组取舍决定，大于 dsh-doc 的产出（DSH 事实），只是其中一截。 |
| dsh-doc | S12.3 | 适用 | 重排 | "build, install, enable, or debug a DSH plugin"；该步 `pnpm install` → `pnpm build` → `dsh plugin add` → 重启看右栏「任务卡」，安装/启用后的预期形态要按 DSH 事实判定；结果是一套可复现的源码安装流程，dsh-doc 只支撑其中一截。 |
| dsh-doc | S13.4 | 适用 | 重排 | 描述里列了 "install, enable … a DSH plugin" 并提到 "profile"；一次性 profile 跑 `dsh plugin --profile <名字> add dsh-task-card` 再重启验证，正落在它的域内；但该步还要判 A6 证据。 |
| dsh-doc | S15.3 | 适用 | 重排 | 公开后照 README 走 npm 直接安装，判"通过"要对照 DSH 的真实安装行为；该步主体是复核 README 的可用性，是四步里最弱的一条。 |
| dsh-doc | S9.5, S11.1, S12.1, S12.2, S13.3, S13.5, S14.1–S14.5, S15.1, S15.5 | 不适用 | — | 分别是本仓库文档口径一致、示例数据根、全新 clone 跑测试、手动拷贝 skill、`npm publish`、打标签/Release、GitHub 设置、首页渲染、作废旧说法，都不涉 DSH 平台事实。 |
| diagnose-windows-sandbox-acl | S12.1, S12.4 | 不适用 | — | 卡上唯一相关事实是 `integration-patch`、`cli-symlink` 用 `spawnSync` 抓子进程输出被沙箱命名管道限制拦住（status=null），属预期约束，不是 ACL 问题。 |
| framework-maintain | S8.1–S8.4, S9.6, S15.5 | 不适用 | — | S8 是按发布需要给已有检查脚本加功能，没有"复现一个框架问题"和分级；S9.6、S15.5 是文档同步，不是修复后的"记录与收尾"。 |
| methodology-audit | S9.3, S9.5, S14.1 | 不适用 | — | S9.3 只通读调研稿、检查评价措辞，S9.5 是文档口径一致，S14.1 是按清单核对勾选与证据，都不是设计审计。 |
| office | S11.2, S12.4 | 不适用 | — | S11.2 产出 PNG，S12.4 核的是 CHANGELOG 与 `pnpm pack` 清单（文本）。 |
| office-docx | S9.5, S9.6, S11.3 | 不适用 | — | 这三步写的是 README/AGENTS 的 Markdown。 |
| office-pptx | S11.2, S15.1 | 不适用 | — | S11.2 是 PNG 截图，S15.1 只核 GitHub 上 README 渲染和截图可见。 |
| office-xlsx | S12.4, S13.5 | 不适用 | — | S12.4 的最终测试基线记在卡与文本里；S13.5 的 Release 说明取自 CHANGELOG。 |

未单独列出的步骤（S1–S7.6、S10.1–S10.3、S13.1–S13.2、S15.2、S15.4、S15.6）产物是 LICENSE/文档/脚本/压缩包/git 操作/归档，对 8 个 skill 同样不适用。

## 整合结果

- 做了什么：没有展开、也没有重排任何步骤——草稿里没有 `skill:` 前缀的子步骤，也没有「按 X 规范执行」的阶段步骤，全部步骤的 `from` 都是 `task`。
- `from` 的变化：**无**（主 agent 决定，理由 D10）：`dsh-doc` 在 4 个未完成步骤上判适用，但它是知识型 skill、提取不出可勾选的步骤，也不在项目四个 skill 目录里——写进 `from` 后恢复时会提示"找不到 skill"；这四步的规范来源是卡上步骤与 README，DSH 事实按需临时查。用户如要求严格按评估写 `from: dsh-doc`，再改。
- 涉及已完成的步骤：S5（插件包 npm 发布准备）与 S6（文档口径同步）也用到了 DSH 的事实（"npm 发布带 `lib/` 的包后 `dsh plugin add` 可直接安装；仅从 git 安装会因缺 `lib/` 加载失败"）；已完成步骤的 `from` 不改，只在结论表里告知。
- 用户审核：用户 2026-12-01 21:41 确认（原话"确认"）；`from` 保持不变、D10 理由知悉。

## 备注（评估人给任务所有者）

1. 清单口径：8 行不是漏了一个（宿主 9 个，`task-card` 排除）。
2. `framework-maintain`、`methodology-audit` 只凭描述判断，哈希由所有者补算。
3. `dsh-doc` 是宿主内置、说明文件未取得，4 步的"展开还是重排"只按描述判为**重排**；若它的正文里确实有完整的"安装 DSH 插件"步骤清单，S12.3 有可能该改判**展开**，这一点请用户裁定。
4. 任务级判"不归"的口径：按"整个任务是不是这个 skill 的活"判（49 叶里只有 4 步相关），不是按"有没有步骤适用"判。
5. D8 原写"叶子 44 个"，按这次草稿数到 **49 个**（S9.5、S9.6、S12.4 各 +1，S11 由 1 叶变 3 叶 +2）；D8 已同步改。
6. S9.5 里的「DSH 预览」涉及 DSH 插件 API，写作时若需准确措辞，可在那一步临时加载 `dsh-doc`；不影响步骤归属。
