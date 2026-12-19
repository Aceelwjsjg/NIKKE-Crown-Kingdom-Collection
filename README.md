# 皇冠王国典藏卡（Crown Kingdom Collection）

《胜利女神：妮姬》（NIKKE）非商业同人开包与卡牌收集小游戏（v1.5.0）。  
*An unofficial, non-commercial fan card-pack opening & collection game inspired by GODDESS OF VICTORY: NIKKE.*

---

## 核心特性（v1.5.0）

- **已整合正式版全量逻辑**：包含 `2026-12-16` 正式发布包内的全部卡牌逻辑、12 枚隐藏成就（含《皇冠王国·完全典藏》）、手机端安全区与 3D 扁平化合成优化、低配版开关、防作弊校验等。
- **多语言界面与配音**：
  - 界面支持 **简体中文 / 繁體中文 / 日本語 / 한국어 / English**。
  - 语音支持 **日语 / 韩语 / 中文 / 英语**（已统一压制为 `.m4a` AAC 64kbps，兼容 PC / Android / iOS Safari，总语音体积从 857 MB 优化至 ~74 MB），支持缺失时自动回退日语。
  - *注：因精力与语言能力所限，目前大部分插画（CG）仅适配日语语音；欢迎通过 GitHub Discussions 投稿其他语言的语音或翻译协助！*
- **5 维度排行榜**：
  - 收集率总榜、UR 总榜、**闪箔收藏榜**、**收藏家等级榜**、**有效在线周榜**（已取消每日上限，仅在前台且处于活跃操作状态时计时，每周一按北京时间重置）。
- **玩家留言区**：
  - 本地 / Node 服务端模式：支持实时留言与频率限制。
  - GitHub Pages 纯静态模式：支持接入 Giscus（基于 GitHub Discussions）或跳转至 GitHub Discussions 留言。

---

## 目录结构

| 区块 | 目录 | 说明 |
| --- | --- | --- |
| 源码与构建 | `development/` | `src/sections/`（21 个分区源码）、`data/`、`scripts/`、`tests/`、`server/`、`vendor/` |
| 主运行页 | `prototype/` | `皇冠王国典藏卡.html`、`style.css`、`main.js`（由构建生成，勿手改） |
| 运行期素材 | `卡面图/`、`卡面图2/`、`卡面图3/`、`立绘卡面处理/高清/`、`logo/`、`bgm/`、`sfx/`、`voice/`、`voice-ko/`、`voice-zh/`、`voice-en/` | 游戏运行期直接引用的图片、BGM、音效与四语种语音 |
| 文档中心 | `docs/` | 构建指南、数值规则、GitHub 发布与零费用排行榜后端选型方案 |
| 工具脚本 | `tools/` | `guard-main.mjs` 源码一致性守护脚本 |
| 本地制作/归档（已通过 `.gitignore` 排除） | `archive/`、`release/`、`新增语音/`、`outputs/`、`验证/`、`卡牌工作台/` | 本地制作母带、历史发布包与备份，不上传 GitHub |

---

## 本地开发与验证命令

```bash
# 1. 重建 prototype/main.js 等构建产物
node development/scripts/build-main.mjs

# 2. 校验构建产物与源码分区一致性
node development/scripts/build-main.mjs --check
node tools/guard-main.mjs
node --check prototype/main.js

# 3. 启动本地排行榜 + 留言区联调服务（默认 http://127.0.0.1:8787/）
node development/server/index.mjs

# 4. 运行自动化测试
node development/tests/ranked-service.mjs
node development/tests/shop-voice-smoke.mjs
```

---

## GitHub 发布与配置说明

- 仓库地址已配置为：`https://github.com/Aceelwjsjg/NIKKE-Crown-Kingdom-Collection`（位于 `prototype/皇冠王国典藏卡.html` 的 `data-github-url` 与 `development/src/sections/12-ranked-view.js` 的 `GITHUB_REPO_URL`）。
- 根目录已提供 `index.html` 自动跳转页，开启 GitHub Pages（`main` 分支根目录）即可直接游玩。
- **可选：开启静态留言区（Giscus）**：在 `prototype/皇冠王国典藏卡.html` 的 `<html>` 标签添加 `data-giscus-repo`、`data-giscus-repo-id`、`data-giscus-category`、`data-giscus-category-id` 属性即可自动加载网页内嵌评论区。
- **免费排行榜与防作弊后端**：详见 [`docs/指南/GitHub发布与排行榜后端方案.md`](docs/指南/GitHub发布与排行榜后端方案.md)。

---

## 版权声明

本作品为《胜利女神：妮姬》（GODDESS OF VICTORY: NIKKE）非商业同人交流作品，完全免费、无广告、无内购。相关角色、设定、原画、音频等知识产权均归 **SHIFT UP CORP.** 及原权利方所有。
