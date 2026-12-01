# 安全策略

## 报告漏洞

请不要在公开的 issue 里贴漏洞细节。用 GitHub 的私下报告：

<https://github.com/CodeEx222/dsh-task-card/security/advisories/new>

也可以在仓库 Security 页点「Report a vulnerability」。

## 支持范围

只维护最新的 0.x 版本。

看板插件是**只读投影**：它不写任务文件，但会读取仓库里的 Markdown 并渲染。如果你认为渲染、
文件读取路径或设置保存存在越权、注入、路径穿越问题，请一并报告。

## 不在范围内

- 需要本地完全权限才能利用的问题（本项目本就运行在有权限的会话里）；
- DSH 平台自身的问题，请报给 DeepSeek Harness。
