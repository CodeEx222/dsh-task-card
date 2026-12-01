# M0.3 环境验证记录

> **状态**：已通过（2026-11-11）。本文件记录实施计划 `implementation-plan-v3.md` 中 M0.3「环境验证」
> 的实测方法、结果与结论；设计本身不因本记录改变。验收判据「空面板在 DSH 中可见」已由用户确认。

## 1. 目的与验收

M0.3 要回答三个问题：

1. DSH 能否从**本地目录**安装插件（而不是只能从 npm 安装）？
2. 当前 DSH 版本的**客户端插槽注册**是否可用（侧边栏页签 + 主面板）？
3. 最小「空面板」测试件能否装上并显示？

验收：空面板在 DSH 中可见。

## 2. 方法：一次性 profile + 改道 `DSH_HOME`

- 用 `DSH_HOME` 环境变量把整个 harness home 指到临时目录，一次性 profile `m0test` 从随附 `web`
  模板初始化，bundles = `dsh-base` + `dsh-web-app`。
- 空面板测试件是一个**一次性 bundle 包**（不入产品包）：`dsh.bundle.patch` 挂一行空 host 半，
  `dsh.client` 声明浏览器半，浏览器半向 `sidebar.panellist` 与 `main` 双插槽注册。
- 安装命令：`dsh plugin --profile m0test add <测试件目录>`。
- 全程不触碰日常 profile；验证结束后删除临时 home 与测试件。

> 选一次性 profile 而不是在日常 profile 上验证：`dsh plugin` 会改写 profile 的 `package.json`
> 与依赖树，一次性目录能保证验证失败也不留下半安装状态。

## 3. 结果

| 步骤 | 观察 |
|---|---|
| 本地目录安装 | `dsh plugin --profile m0test add <本地路径>` 返回 0，依赖以 `link:` 形式写入 profile |
| bundle 层自动登记 | profile manifest 的 `dsh.profile.bundles` 自动追加包名；`--dump-config` 出现 `# == <包名>` 层与插入行 |
| Web 启动 | 独立端口启动成功，启动日志无报错 |
| 客户端模块发现 | 首页 boot graph 出现该包的客户端行（`id` / `url` / `rev`） |
| 客户端产物可服务 | 浏览器半 bundle 以 HTTP 200 返回，内容为注册代码 |
| 界面可见（用户确认） | 侧边栏出现「任务」页签；点开显示空面板与空数据态 |

## 4. 关键发现

1. **安装必须放宽到完全权限。** `dsh plugin` 内部调用 pnpm，而 pnpm 的跨 store 操作锁固定写在
   `%LOCALAPPDATA%`（沙箱外）；受限会话第一次尝试即失败
   （`ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`）。结论：安装动作不能留在受限会话里——要么完全权限
   会话执行，要么由用户在 GUI/终端自行执行。
2. **改道 `DSH_HOME` 是可行的验证隔离手段。** 整个一次性环境可以放在临时目录，验证完整体删除，
   日常 profile 零改动；比"新建一个真实 profile 再删"更干净。
3. **浏览器半必须自己复现「懒加载 CJS 工厂」格式。** 官方 `tsdown` 预设（`clientBundle`）未发布，
   外部包要么自建构建配置复现该格式，要么用 esbuild 加一个自定义 wrapper 插件。最小形态：

   ```js
   window.__ModuleLoader__.load({
     id: '<包名>', // 必须等于 package.json 的包名
     factory: (require) => {
       var module = { exports: {} }
       // 注册逻辑：ctx.slots.inject(name, () => ctx.slots.register({ name, ... }, Component))
       exports.apply = (ctx) => { /* ... */ }
       exports.inject = ['slots']
       return module.exports
     },
   })
   ```

4. **侧边栏页签是双注册。** `sidebar.panellist`（列表项：`id` / `order` / `label` + 行图标组件）与
   `main`（keyed 插槽，`key` 必须等于 `id`）配合，缺一不可；面板组件的样式应沿用 DSH 主题 token。
5. **视觉验收只能人眼。** 本机无头浏览器在 DSH 的文件沙箱内起不来（IPC 拒绝访问），所以"装上了但
   位置/样式对不对"这类判断仍需人工确认，不能靠脚本截图替代。

## 5. 对计划的影响

- M0.3 判定标准维持不变（空面板可见），本记录即其证据；计划里的备选安装路径（`npm pack`、
  本地 registry）**无需启用**——本地目录安装可行。
- 「M0 授权方式」待定项有了实证答案：安装步骤需要完全权限会话；验证用一次性 profile + 临时
  `DSH_HOME`。
- M2 的构建工具链决策（tsdown vs esbuild）现在等于「复现懒加载 CJS 格式」的两种做法，不是开箱即用。

## 6. 未覆盖 / 留到 M2 验证

- 构建产物形态：自建 tsdown/esbuild 配置后，`lib/client.js` 是否被客户端模块系统原样接受。
- 安装后的开发循环：改代码 → 重建 → 刷新可见（M2.4）。
- `engines.dsh` 的真实拦截行为（本次未测不满足版本范围时的拒绝安装）。
- 主题配色跟随（属 M5 验收范围，本次测试件只用继承样式，未做取色测量）。
