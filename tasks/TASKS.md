# 任务总账

> 最小 5 列（design-v3 §3.1）：卡=权威明细，总账=可见性副本；先写卡后写总账，冲突以卡为准。
> 行序纯追加表尾，旧行永不移动，行序不代表优先级。标题与卡 front-matter title 同文。

| id | 标题 | 状态 | 焦点 | blocked-by |
|----|------|------|:---:|-----------|
| ci-release-publish | 发布 GitHub Release 时自动把插件包送进 npm，人工批准后上架 | active | | — |
