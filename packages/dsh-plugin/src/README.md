# 源码（DSH 插件包）

M2.2 起的实际目录（esbuild 构建，见 `scripts/build.mjs`）：

```
src/
├── shared/protocol.ts   # 两半共用：id / 路由 / 快照 schema / RPC 信封
├── host/
│   ├── index.ts         # Host 入口（ESM → lib/index.js）：快照 / 刷新 / 单卡原文 / 任务文件树四条路由
│   ├── snapshot.ts      # 配置解析 + 读 TASKS.md/TASKFINISH.md/task.md/flow.yaml → 快照 + 原文
│   ├── card.ts          # 单卡解析：front-matter + 正文节 + 步骤状态机（含 decision/loop/retry）
│   ├── ledger.ts        # 总账/归档表解析
│   ├── markdown.ts      # front-matter 定界、## 节拆分、checkbox/列表计数
│   └── yaml.ts          # 极简 YAML 子集解析（零依赖，坏输入报错不猜）
└── client/
    ├── index.tsx        # Client 入口（lazy-CJS 工厂 → lib/client.js）：顶栏/卡片/详情/动作/文件打开（右侧预览或系统默认程序）
    ├── model.ts         # 颜色 token、三样式、category 10 类、派生状态、排序/统计/流程汇总
    ├── icons.tsx        # 内联 SVG 图标（零依赖）
    ├── markdown.tsx     # 详情原文预览的轻量 Markdown 渲染（执行史默认折叠）
    └── flow.tsx         # 进度环 + hover 流程浮层（普通步/分支/循环/重试，多级竖线；打开时定位当前步骤）
```

约定：

- 构建：`node scripts/build.mjs`（加 `--watch` 进入重建循环）。
- 自检：`node test/run.mjs`（产物形态 + client 纯函数）+ `node test/snapshot.mjs`（host 快照/路由/只读），共 82 项（33 + 49）。
- host 只读：解析异常一律进 `diagnostics`，不抛不补值；**永不写任务状态**。
- client 动作只调用宿主 `sessions`/`uiWorkspace`/`conversation`/`workspaces`/`sidebarRight`/`remote` 服务；本插件不直接写 `tasks/`。
- 产物 `lib/` 不入库（`.gitignore` 已忽略）；源码才是唯一真源。
