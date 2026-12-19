# development/src

游戏逻辑唯一权威源码。`prototype/main.js` 是拼接产物，不要手改。

## [文件路由] sections/（构建即执行顺序）

| 层 | 文件 | 一句话职责与核心导出 |
| --- | --- | --- |
| 基础 | `02-card-model.js` | 工具函数、稀有度/卡片模型、卡面身份与资源路径；其他区块共用 |
| 目录 | `03-card-catalog.js` `03-pack-cover-data.js` `03-art-and-pack-rendering.js` | 角色/立绘/CG 目录、封面数据、封面与舞台 Canvas 绘制 |
| 规则 | `04-pack-definitions-and-draw.js` `04-economy-rules.js` | 包型/权重/保底/概率；券、经验、宝箱、奖杯结算（后两者与服务端共享） |
| 状态 | `05-save.js` `05-localization.js` | 存档读写与规范化；多语言 |
| 表现 | `06-sound.js` `06-visual-effects.js` `07-card-interface.js` | 音效语音；星空粒子与揭卡演出；卡面与共用导航 |
| 流程 | `08-pack-opening.js` `09-game-interface.js` `09-album.js` `09-market.js` `10-level-and-chests.js` | 开包、通用弹窗、图鉴、商店、等级宝箱 |
| 平台 | `12-toy-platform.js` `12-ranked-play.js` `12-ranked-view.js` `11-trophies-and-startup.js` | Toy 安全区、联网榜单、奖杯与启动 |

## [状态所有权]

- `05-save.js` 独占 `save` 对象与 localStorage 键；其他区块只读、通过它写入。
- `04-economy-rules.js` 独占卡册/经济结算结果；服务端 `ranked-actions.js` 复用同一套规则。
- 图鉴可见性由 `09-album.js` 依据 `data/album-catalog.json` 与存档计算，不从卡片目录直接推导。

## [事件与副作用]

- 区块共享同一个 IIFE 作用域，直接引用彼此变量，无显式导入。
- 启动顺序：`11-trophies-and-startup.js` 收尾，负责恢复存档、绑定全局输入；它在 `12-*` 之后执行。

## [架构红线]

1. 不新建独立 ES 模块；新建文件必须加入 `scripts/build-main.mjs` 的 `sections` 数组并考虑依赖顺序。
2. 改存档字段要同时覆盖加载、规范化、保存、旧档兼容四条路径。
3. 卡面只用 `img` 直连 `.avif`，禁止套 `<picture>`（会让爆裂卡人物图消失、立绘被底纹压白）。
4. 改 `02/03/04` 共享区块后，浏览器与排行榜两侧都要验证。
