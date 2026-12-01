# 脚本

构建/发布辅助脚本。构建工具链在 M2 落地。

计划：

- `build.mjs` — 构建 host 与 client 产物到 `packages/dsh-plugin/lib/`。
- `release.mjs` — 发布前检查（私有材料、私有路径、相对链接）。
