# GitHub 静态发布与零费用排行榜后端方案

本文档面向将本项目迁移至 GitHub 后的部署规划，重点解决两个问题：
1. **GitHub Pages 纯静态部署与资源体积控制**；
2. **不支付服务器费用前提下，如何搭建带防作弊校验的排行榜与留言区**。

---

## 一、GitHub Pages 静态发布注意事项

1. **忽略制作与归档目录**：根目录 `.gitignore` 已排除 `archive/`、`release/`、`新增语音/`、`outputs/`、`验证/`、`卡牌工作台/`（合计超过 6.5 GB），仅保留源码与运行期素材。
2. **语音文件体积处理（已完成 `.m4a` 压制）**：
   - `voice/`、`voice-ko/`、`voice-zh/`、`voice-en/` 已统一压制为 **`.m4a`（AAC 64kbps, `-movflags +faststart`）**，总语音体积从 **857.5 MB** 降至 **73.9 MB**，兼容 PC / Android / iOS Safari 全平台；整个仓库待推送体积约 **237 MB**，远低于 GitHub Pages 1 GB 软限制。
3. **仓库链接与 Giscus 留言区**：
   - 仓库地址已预设为 `https://github.com/Aceelwjsjg/NIKKE-Crown-Kingdom-Collection`（位于 `development/src/sections/12-ranked-view.js` 与 `prototype/皇冠王国典藏卡.html`）。
   - 如需在纯静态页内直接显示留言区而非跳转，只需前往 [giscus.app](https://giscus.app/) 绑定你的 GitHub 仓库 Discussions，并将生成的 4 个参数填入 `prototype/皇冠王国典藏卡.html` 的 `<html>` 属性：`data-giscus-repo`、`data-giscus-repo-id`、`data-giscus-category`、`data-giscus-category-id`。

---

## 二、零费用排行榜 + 防作弊方案对比

如果你希望在 GitHub Pages 静态站上同时保留「全服排行榜」和「服务端防作弊」，核心原则是：**绝不能把本地计算出的分数直接信任并写入数据库**，而应当延续本项目 `development/server/ranked-actions.js` 的设计——**前端只发送操作指令（如开包、购买、升级），由服务端独立演算存档状态并计算分数**。

| 方案 | 免费额度 | 防作弊能力 | 接入难度 | 推荐度 |
| --- | --- | --- | --- | --- |
| **Cloudflare Workers + D1 (SQLite) + Turnstile** | 每日 10 万次请求、D1 5GB 存储、Turnstile 免费人机校验 | **极强**：可将 `ranked-actions.js` + `cards.js` 规则直接跑在 Worker 中，配合 Turnstile 拦截脚本刷榜，且无冷启动付费墙 | 中（与当前 SQLite 架构最接近） | **★★★★★（最推荐）** |
| **Google Firebase (Firestore + Cloud Functions + App Check)** | Spark 免费档支持 Firestore 读写，但 **Cloud Functions 外网出站/高版本 Node 部署通常需要绑定结算卡（Blaze 方案）** | 强（App Check 可防非法客户端，但仍需 Cloud Functions 做服务端开包演算才能防内存/请求篡改） | 中偏高 | ★★★☆☆ |
| **免费托管 Node 容器（Render / Koyeb / Fly 免费层）** | 直接运行 `development/server/index.mjs`（自带 SQLite） | **强**（原生支持全部 5 个榜单 + 留言区 + 防作弊逻辑） | 低，但免费容器有休眠唤醒延迟且磁盘可能非持久化 | ★★★☆☆ |

### 为什么推荐 Cloudflare Workers + D1？
1. **完全零费用且无需绑定高风险后付费账单**：Spark/Workers 免费额度足够同人小游戏日常访问。
2. **无缝复用现有代码**：本项目 `development/server/rank-server.mjs` 的数据表结构就是标准 SQLite，直接对应 Cloudflare D1；`development/src/sections/12-ranked-play.js` 已支持在 `<html data-ranked-api="https://你的worker域名/api/ranked">` 配置 HTTPS 远端接口。
3. **防作弊闭环**：
   - 玩家首次建立会话时触发一次隐式 Turnstile 校验（防批量脚本注册小号）；
   - 所有开包随机种子与掉落由 Worker 服务端生成，前端无法伪造卡池结果；
   - 活跃时长仅在同一个 `tab`、页面可见（`visible: true`）且 60 秒内有真实服务端操作时累计，彻底杜绝挂机或改本地时间刷榜。
