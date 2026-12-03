# 步骤归属评估结论表（skill-eval.md）

> 评估的结果。本表针对未落盘的开卡草稿 `tasks/.drafts/ci-release-publish/task.md`；结论只回答"每一步归不归清单上的 skill"，不改步骤内容。
> **不是状态源**：评过没有以执行史里的"skill 评估"行为准，任务状态以卡为准。

- 日期：2026-12-02 13:26
- 对象：`tasks/ci-release-publish/task.md`（2026-12-03 落盘）：新卡 5 步 S1–S5，全部 `from: task`，无已完成步骤。
- 评估人：子代理 ci-eval（**不是自评**：没有参与本卡的开卡、草稿撰写或步骤设计）
- 读了哪些材料：
  - 请求：`tasks/.drafts/ci-release-publish/skill-eval-request.md` 全文 56 行（要评对象 3–19 行、清单 20–31 行、读什么 33–40 行、判定速查 42–49 行、返回要求 51–56 行）
  - 格式：`packages/skill/skills/task-card/templates/skill-eval.md` 全文 40 行
  - 对象：`tasks/.drafts/ci-release-publish/task.md` 全文 101 行（front-matter 1–23 行、目标与验收 25–43 行、已验证事实 45–55 行、关键决策 57–65 行、步骤清单 67–79 行、下一步与 Resume 81–93 行、执行史 95–97 行、验证记录 99–101 行）
  - 参照：`tasks/release-0-1-0/skill-eval.md` 全文 74 行、`tasks/step-skill-evaluation/skill-eval.md` 全文 121 行；只用来看结论表的写法和哈希记法，**不作判定依据**
  - skill：只读请求给的描述；`framework-maintain`、`methodology-audit` 判为不适用，按"判为适用的才读正文"**没有读正文**（只算了安装副本哈希）；其余 6 个是宿主内置，说明文件未取得
- 步骤指纹：steps=74fbb2252484（`node <skill>/bin/instantiate-skeleton.mjs fingerprint tasks/.drafts/ci-release-publish/task.md`，2026-12-02 13:30 实测）

## 清单（本次评估用的全部 skill）

| skill | 说明文件的哈希 | 结论 |
|---|---|---|
| diagnose-windows-sandbox-acl | 未取得 | 不适用 |
| dsh-doc | 未取得 | 不适用 |
| framework-maintain | b63040d8e542 | 不适用 |
| methodology-audit | 30a16f6bc04f | 不适用 |
| office | 未取得 | 不适用 |
| office-docx | 未取得 | 不适用 |
| office-pptx | 未取得 | 不适用 |
| office-xlsx | 未取得 | 不适用 |

计数：清单 8 个，评了 8 个；适用 0 个、不适用 8 个、不确定 0 个。两个本地 skill 的哈希是 SHA-256 前 12 位（小写），2026-12-02 13:26 用 `Get-FileHash -Algorithm SHA256` 对 `.agents/skills/<名字>/SKILL.md` 实测。

## 任务级结论（整个任务归不归它管）

| skill | 结论 | 理由 |
|---|---|---|
| diagnose-windows-sandbox-acl | 不归 | 说明只管 "unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read"，并明确 "Expected confinement denials need no ACL repair"；整卡是把手动 npm 发布换成 Release 触发 + 人工批准，没有 ACL 症状。 |
| dsh-doc | 不归 | 说明的触发是 "needs facts about DeepSeek Harness (DSH) itself…" 或 "design, review, build, install, enable, or debug a DSH plugin…"；整卡是 GitHub Actions 配置 + npm 可信发布 + 本地校验 + 发版实测，不查 DSH 平台事实。 |
| framework-maintain | 不归 | 说明限定"本仓库框架维护流程：用户报告框架问题时按 7 步处理"；本卡是按 D1–D4 已定方案实施发布改造，没有框架问题要复现、定位、分级。 |
| methodology-audit | 不归 | 说明是"审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出"并"生成 PASS/FAIL/WARN 报告"；整卡是发布实现与实测，不是设计审计。 |
| office | 不归 | "Create or edit Office files; inspect Office files and PDFs"；全卡无 Office 文件、无 PDF，产物是 YAML、Markdown 与命令输出。 |
| office-docx | 不归 | "Create, read, edit, and validate Word documents (.docx)"；全卡没有 .docx。 |
| office-pptx | 不归 | "Create, read, edit, and validate PowerPoint presentations (.pptx)"；全卡没有 .pptx。 |
| office-xlsx | 不归 | "Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)"；全卡没有 .xlsx。 |

## 逐步结论（每一步归不归它管）

| skill | 针对哪些步骤 | 结论 | 展开还是重排 | 理由 |
|---|---|---|---|---|
| diagnose-windows-sandbox-acl | S1、S2、S3、S4、S5 | 不适用 | — | 说明的适用面是 "unexpected DSH sandbox access denials: workspace writes or listing fail, or an ordinarily readable path cannot be read"，做法是 "repairs the ACL problems it proves"；S1 写 workflow、S2 在 npmjs.com 配可信发布、S3 改 Markdown、S5 核 npm 版本，都没有沙箱拒绝。S4 要跑本地命令，但 A3 对跑不了的命令只要求"写明"，属说明里的 "Expected confinement denials need no ACL repair"，不是要修 ACL。 |
| dsh-doc | S1、S2、S3、S4、S5 | 不适用 | — | 说明的触发是 "needs facts about DeepSeek Harness (DSH) itself…" 或 "design, review, build, install, enable, or debug a DSH plugin…"；S1 的产物是 `.github/workflows/release-publish.yml`（release published、OIDC 权限、版本一致性、测试/构建/pack、`npm stage publish`、并发锁），S2 是 npm 可信发布设置，S3 是本仓库 Markdown，S4 是跑仓库既有命令，S5 是发版实测，没有一步要"DSH 本身怎么工作"的事实。S1/S4 会跑 `npm run build`，但那是仓库自己的构建脚本。 |
| framework-maintain | S1、S2、S3、S4、S5 | 不适用 | — | 说明限定"用户报告框架问题时按 7 步处理（收集与复现/定位层/分级/决定动作/修复/回归/记录与收尾）"；本卡没有要复现的框架问题。S3 改 `AGENTS.md` 决策 4 是本任务自带的文档同步，不是七步里的"修复"或"记录与收尾"；S1、S2、S4、S5 是 CI 实现、npm 设置、本地校验、发版实测，也都不在七步链条里。 |
| methodology-audit | S1、S2、S3、S4、S5 | 不适用 | — | 说明面向"审查 Agent/Skill/工作流 设计的合理性，或验证任何需要确切收敛结果的产出"，产出是"生成 PASS/FAIL/WARN 报告并给出可操作的修改方案"；S1 是实现一个 CI workflow，不是审查某个 Agent/Skill/工作流的设计；S4 的静态断言与命令 exit=0 是任务自验，不是方法论审计报告；S2、S3、S5 也没有审计报告产出。 |
| office | S1、S2、S3、S4、S5 | 不适用 | — | 说明是 "Create or edit Office files; inspect Office files and PDFs"，并用于渲染/转换/重算前加载；S1 产物是 YAML，S2 是 npm 页面设置，S3 改的是 `AGENTS.md`、`docs/DEVELOPMENT.md`、`CHANGELOG.md` 三个 Markdown，S4/S5 是命令与 npm 版本核对，全都没有 Office 文件或 PDF。 |
| office-docx | S1、S2、S3、S4、S5 | 不适用 | — | 说明是 "Create, read, edit, and validate Word documents (.docx)"；5 步没有 .docx，S3 的文档产物是 Markdown。 |
| office-pptx | S1、S2、S3、S4、S5 | 不适用 | — | 说明是 "Create, read, edit, and validate PowerPoint presentations (.pptx)"；5 步没有 .pptx，也没有演示文稿产物。 |
| office-xlsx | S1、S2、S3、S4、S5 | 不适用 | — | 说明是 "Read, create, edit, and validate Excel workbooks, data, and formulas (.xlsx)"；5 步没有 .xlsx；S4 的 pack 清单和 S5 的版本核对都是命令输出/文本，不是工作簿。 |

## 整合结果

- 做了什么：没有展开、没有重排。8 个 skill 全部不适用，5 步都保持 `from: task`；不需要加 `skill:` 前缀的子步骤，也不需要改步骤文案。
- `from` 的变化：**无**。front-matter `steps:` 块（S1–S5）与步骤清单一致，全部 `from: task`，与本次结论一致。
- 涉及已完成的步骤：无（新卡，尚无已完成步骤）。
- 用户审核：已确认（2026-12-03，用户确认保留人工批准、按 5 步落盘；评估人只出结论，不代签）。

## 备注（评估人给任务所有者）

1. **清单口径**：请求第 20 行写"清单（宿主本次会话提供的 9 个 skill，`task-card` 自己不在内）"，但表里是 8 行、判定速查也写"清单上 8 个 skill"。本会话可用 skill 共 9 个（含 `task-card`），扣除 `task-card` 正好 8 个；按 8 个逐个评，没有漏行。请求那句"9 个"可能是把 `task-card` 算进了总数，或只是笔误；不影响按 8 个逐个评。
2. **哈希**：`framework-maintain` = `b63040d8e542`、`methodology-audit` = `30a16f6bc04f`，是 SHA-256 前 12 位（小写），2026-12-02 13:26 对 `.agents/skills/<名字>/SKILL.md` 实测；其余 6 个是 DSH 内置，说明文件在应用包内，未取得，只凭请求里的描述判断。
3. **最接近的两条边界**（结论仍是不适用，列出来供审核）：
   - `methodology-audit`：S1 的 "workflow" 和 S4 的"验证产出"字面上挨着它的"审查…工作流 设计"与"验证…产出"；但它的触发是"审查/检查/审计/验证…"的请求，产出是 PASS/FAIL/WARN 报告，本卡是实施与发版实测，没有一步交这份报告。
   - `dsh-doc`：S1/S4 会 `npm run build` 本仓库的 DSH 插件包，字面上碰到 "build … a DSH plugin"；但构建命令与包路径由本仓库定义，不需要"DSH 本身怎么工作"的事实，S1 的主体也是 CI 配置而不是插件开发。
   如果所有者希望 S1 或 S4 临时按某个 skill 走，可届时加载；那属于执行时的按需查阅，不改变整步 `from: task`。
4. **步骤指纹**：按要求先写"待所有者补"；落盘前按 `templates/skill-eval.md` 给出的 `fingerprint` 命令取，再回填这一行。
5. **不是自评**：草稿是任务所有者写的；评估人 ci-eval 是派来的子代理，没有参与开卡与草稿。
