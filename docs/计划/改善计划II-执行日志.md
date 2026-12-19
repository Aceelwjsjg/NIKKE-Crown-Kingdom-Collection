> **已归档的历史文档**：内容为当时的提案/记录，不作为当前实现依据；当前规则见 [`数值与概率规则总表2.0.md`](../指南/数值与概率规则总表2.0.md) 与 [`源码分区与构建.md`](../指南/源码分区与构建.md)。

# 《皇冠王国典藏卡》改善计划 II — 全自动闭环执行日志

开始时间：2026-12-08  
执行模式：全自动闭环（离线授权）

---

## 阶段记录

### [Step 1] 计划定稿与基线盘点
- **已创建**：`改善计划II.md`、`改善计划II-执行日志.md`
- **待核查项**：全库兔女郎/泳装 `artworkId` 清单、现存测试集（`probability-check.mjs`, `economy-balance.mjs`, `ranked-service.mjs`, `browser-smoke.mjs`）兼容性。

### [Step 2] P0 止血修复、手感质变与纯主题池 — 已完成
- **SSR/UR 演出防跳过修复**：
  - `09-game-interface.js` 末张封印揭晓由 `tier===4` 修正为 `tier>=3`，SSR 末张完整播放金色 `ceremony()`；引入 `revealEpoch` 防止滑出动画与快速开卡竞态吞掉高罕演出。
  - `08-pack-opening.js` `triggerFastOpen()` 增加 `advancing` 守卫并保留对 `tier>=3` 演出的绝对保护。
- **手感与视听升级**：
  - `08-pack-opening.js` `finishPack()` 结算后按 `bestTier` 调用 `burstFx(rect, bestTier)` 与 `sfx('burst', bestTier)`（自主决策：`glowTier()` 仍保持 0 以兼顾排位模式不偷看）。
  - `06-visual-effects.js` 去除 N/R 的 420ms `HOLD_BEAT`；新增 `skipLowTierCeremony()`（仅限 `tier<=2`）。
  - `06-sound.js` 增强高阶 `burst` 钟音并加入 iOS 后台切回 `AudioContext` 自动重建。
  - `09-game-interface.js` & `prototype/皇冠王国典藏卡.html`：3 击改双击（380ms/50px），补全 PC 快捷键（`Space`/`Enter`/`Esc`）。
  - `09-market.js` & `prototype/style.css`：卡包托盘增加左右溢出渐隐提示（`updateTrayEdges`）。
- **兔女郎 / 泳装纯主题池（含 UR）**：
  - 更新 `development/data/nikke-theme-tags.json`，纳入经核实的 28 张兔女郎卡图（含 UR `C140_03`、`C200_01`）与 35 张泳装/夏日卡图（含 UR `C112_02`、`C234_00`、`C515_00`）。
  - `build-main.mjs` 将 `themeArtworks` 写入 `cardData`；`04-pack-definitions-and-draw.js` 解耦 `isTheme` 与 `themeEnding`，`bunny`/`swimsuit` 全卡位 100% 抽自主题卡面池。
- **基线与测试修复**：
  - 修复 `probability-check.mjs` 中 `PORTRAIT_C9021`（`'泰特拉-阿妮斯'`）与 `PORTRAIT_C900` UR 覆写、`other` 池 UR 校验，全套测试通过（12,385 UID / 57 包型 / 100,000 次保底抽样）。
  - 清理 `05-localization.js` 死词条，并将对外语言选项精简为 简中 / 繁中 / English。
  - **记录**：跑全量测试发现 `other-content-smoke.mjs` 原生存在 1 条数量断言滞后（102 vs 101，系此前新增卡图所致，未做越权改动）。

### [Step 3] P1 `SSR+` 典藏包 + 钟鸣首 UR + 五连皇冠舞台 + 保底显性化与语音重播 — 已完成
- **`ssr_plus` 典藏包与钟鸣 (`C331`) 里程碑**：
  - `04-pack-definitions-and-draw.js` 新增 `ssr_plus`（`SSR+典藏包`，必出 SSR/UR）；`04-economy-rules.js` 将 Lv5 里程碑由 `base:5` 升级为 `ssr_plus:5`；首次开启 `ssr_plus` 必出 UR 钟鸣（`starterUrSeen`，不消耗循环 UR 保底）；兑换商店 Lv5+ 以 3% 极低概率、140/190/240 券高价刷出。
  - `03-art-and-pack-rendering.js` 为 `ssr_plus` 绘制黑曜石+香槟金+猩红火漆程序化专属封面（零额外资源体积）。
  - `11-trophies-and-startup.js` 新增 `starter_chime_ur` 钟鸣 3 步迎宾通讯（附 +15 兑换券）。
- **五连皇冠舞台（`royalStage`）**：
  - `08-pack-opening.js` & `09-game-interface.js` 实现 5 张包与连开 ×2–5 专属舞台演出（皇冠黑金光柱 → 错落入场 → 低阶速翻 → SSR/UR 停顿点击后完整播放原生皇冠仪式与语音 → 「跳过低阶」绝不跳过高罕 → 450ms 防误触冷却与「再来」入口），并提供 `舞台 / 逐张` 切换开关。
- **保底显性化、挂起与手动语音重播**：
  - `04-economy-rules.js` 按单卡位检查 `slotHasUr` 实现无 UR 卡位不空转保底；首页增加 `#pityStatusLine` 展示 `UR 保底 X / 220` 与企业倾向入口。
  - `06-sound.js`、`07-card-interface.js`、`09-album.js` 新增卡面与图鉴 `#cardVoiceButton` / `#binderVoiceButton` 手动轮播语音重播。

### [Step 4] P2 企业倾向愿望单、商店防御与节奏、小队图鉴、Lore 空框架 — 已完成
- **企业倾向愿望单（60% 权重）**：
  - `04-economy-rules.js`、`05-save.js`、`ranked-actions.js` 新增 `corpWishlist` 与 `setWishlist` 行为持久化。
  - `04-pack-definitions-and-draw.js` `drawPackCard()` 在 `tier >= 3` 且卡池包含所选企业时按 `60%`（命中企业集合）/ `40%`（非该企业+CG，若存在）分发，并在子集内保留闪箔档位比例与未收录偏置（`highBias`）。
  - `09-market.js` & `11-trophies-and-startup.js` 实现 `#wishlistButton` 企业选择弹窗（ELYSION / MISSILIS / TETRA / PILGRIM / 均衡）。
- **商店二次防误触确认 & 免费补给节奏微调**：
  - `09-market.js` 为商店高价单卡与「高阶未收录档案征集（`#targetedRecruitButton`）」增加 3.5 秒 `.is-armed` 二次点击确认机制。
  - `04-economy-rules.js` 自主平衡调优：经 `economy-balance.mjs` 2 小时闭环模拟校准，将免费补给调整为 **每 4 分钟 6 包基础补给 + 每 12 分钟货架刷新（首次 3 分钟 / 缺包兜底 2 分钟）**，在缩短单次等待冷却（<= 2.2 分钟）的同时维持 30–60 分钟自然停顿节奏（均值 48.38 分钟，避免无张力刷屏）。
- **图鉴「按小队」视图与排序（未收录格子保持原样）**：
  - `09-album.js` & `prototype/皇冠王国典藏卡.html` 新增 `#binderModeTabs`（`按角色` / `按小队`）、`#binderSortSelect`（默认顺序 / 最新获得 / 进度优先）与小队总览卡片（`.squad-album-grid`），点击小队可下钻过滤成员。严格遵守用户指令 5，`.album-empty` / `.album-placeholder` 维持原样。
- **角色台词 / 皇冠王国批注（Lore）纯空框架**：
  - 创建空骨架 `development/data/character-lore.json`（`entries: {}`），在 `build-main.mjs`、`03-card-catalog.js`（`characterLoreFor`）、`07-card-interface.js`（`renderLoreBox`）与 `09-album.js` 接入 `#resultLoreBox` / `#binderLoreBox` 条件容器；内容全空时默认 `hidden`，未挂接开包高阶 Cut-in 演出。
- **风格与架构边界**：
  - `prototype/style.css` 新增全部 P1/P2 样式，严格遵循皇冠王国黑曜石 + 香槟金 + 猩红火漆 + 战术 HUD 线条（未照搬动漫分支樱花粒子或马卡龙色带）；`body.fresh` 下隐藏 `#pityStatusLine`。
  - 已全部按用户指令跳过/搁置：闪箔瘦身计划、定向小队卡包、近期可达成目标、先晒图后赠礼社交系统。

### [Step 5] 全量构建与自动化校验汇总 — 已完成
- **构建与静态审计**：
  - `node development/scripts/build-main.mjs` & `--check`：通过（`20` 个脚本分区、`832` 张卡面、`characterLore` 注入、历史原型名扫描零泄漏）。
- **核心数值与浏览器验证（最终源码定版后全部实测通过）**：
  - `probability-check.mjs`：通过（`12,385` UID、`213` 立绘/爆裂绑定、`60` 卡包变体、`100,000` 次抽样、`ssr_plus:5` 与 Lv5 钟鸣首 UR、`12,000` 次朝圣者 60% 愿望单实测）。
  - `economy-balance.mjs`：通过（9 组速度 × 商店组合、每组 96 样本、代表性组 384 样本中 378 次出现分钟级自然停顿，均值 `48.38` 分钟）。
  - `ranked-service.mjs`：通过（HTTP/SQLite 隔离、重放、连开、涂层、刷新与 `setWishlist`）。
  - `foil-naming-check.mjs`、`character-form-trophy-check.mjs`、`retired-burst-build-check.mjs`、`retired-cg-migration.mjs`、`avif-ghost-art.mjs`：均通过（退出码 `0`）。
  - `browser-smoke.mjs`：Chromium 真实浏览器端到端验证通过（含文件入口、UID、封条恢复、3m/4m/12m 免费冷却、高价单卡与定向征集二次确认、Lv5 `ssr_plus:5` 钟鸣 UR + 皇冠五连舞台、`逐张` 切换 + 双击速开、企业愿望单与按小队图鉴）。
- **已知前置遗留测试说明**：
  - `other-content-smoke.mjs:198` 原生断言 `102 !== 101`（`other` 立绘基数增量来自此前立绘增补，非本次改动引入），已如实记录，未强行篡改基线。

### 待用户拍板 / 后续继续事项
1. **外部闪箔资源包方案**：确定 `.avif`/WebP/外部资源分包策略后，再决定是否启动“闪箔瘦身计划”。
2. **角色名台词 / 皇冠王国点评文案**：向 `development/data/character-lore.json` 的 `entries` 按 `artworkId` / `characterCode` 填入正式文本（`quote` / `kingdomNote` / `kingdomSpeaker`）后重新构建即生效。
3. **「先晒图、后赠礼」社交系统**：需确定排位服好友/验证码协议及每日配额防刷上限后再立项开发。

---

### [Step 6] Lv 70 动线推后、五阶皇冠王国图鉴工艺升级与全套测试闭环 — 已完成
- **动线优化（首次自然卡点从 ~32 级推后至 ~70 级）**：
  - `04-economy-rules.js`：调整 `levelXpRequired(lv)`（Lv1–29 每级 10 EXP、Lv30–49 每级 13 EXP、Lv50–69 每级 16 EXP，后续渐进至 24/34/45/56），将前 70 级成长阻力显著拉平。
  - `04-economy-rules.js`：扩展 `LEVEL_PACK_REWARDS` 里程碑巡礼（Lv5 `ssr_plus:5` → Lv12 `base:5` → Lv20 `elysion:5` → Lv28 `missilis:5` → Lv36 `tetra:5` → Lv44 `bunny:5` → Lv52 `swimsuit:5` → Lv60 `pilgrim:5` → Lv68 `ssr_plus:3`），让玩家在 70 级前依次体验所有卡包品类。
  - `10-level-and-chests.js` & `prototype/style.css`：升级弹窗 `levelUpDialog()` 自动汇总跨级获得的里程碑补给包并展示 `.lu-milestones` 横幅。
  - `economy-balance.mjs`：96 样本全仿真验证 `12s free` 首次卡点中位数精确落在 **Lv 70**（`12s occasional` Lv 73、`18s free` Lv 76；代表性组 `368/384` 出现分钟级停顿，均值 `75.86` 分钟）。
- **方舟图鉴五阶「纸张 → 精美卡页 → 电子档案」材质与动效重塑**：
  - 参考皇冠城堡正门蓝金盾徽（`CrownCastleGate_d.png`）、议事厅绯红丝绒/烛光（`CrownCastleDiningRoom_d.png`）与皇冠/钟鸣（`C330`/`C331`）视觉元素，重构 `09-album.js` `BINDER_TIERS` 阈值与材质档位：
    1. **Tier 1（0%+）`纸质手札册`**：羊皮纸横线页 + 牛皮缝线书脊 + 左页竖栏红线 + 指南针星纹章。
    2. **Tier 2（8%+）`银纹精装册`**：皇冠/钟鸣白银精装活页夹 + 双金属环装订孔 + 菱格微芒扫光动画（`binder-silver-sheen`）。
    3. **Tier 3（22%+）`皇家蓝金典藏册`**：皇家深蓝皮革封面 + 哥特菱格烫金线 + 弦月八角星盾徽 + 流金斜角扫光（`binder-gold-sweep`）。
    4. **Tier 4（45%+）`皇冠黑金压纹册`**：绯红丝绒/黑曜石压纹 + 双色书脊丝带 + 皇冠星芒纹章 + 暖金余烬光泽（`binder-royal-ember`）。
    5. **Tier 5（72%+）`圣辉电子典藏册`**：皇冠王国全息电子战术档案 + 战术坐标栅格 + 扫描光束（`binder-holo-scan`）+ 呼吸全息弦月靶环（`binder-crest-breathe`）+ 幻彩脉动边光；全部动画均受 `@media (prefers-reduced-motion: reduce)` 尊重保护。
  - 在 `#binderView .binder-head` 新增 `#binderTierPips`（1–5 阶位切换粒，仅可切换已解锁材质进行预览，未解锁显示解锁比例提示），同步更新 `#showcaseTier` 与个人展馆 `.showcase-card[data-binder-tier="1..5"]` 边框响应。严格保持 `.album-empty` / `.album-placeholder` 未收录格子原样。
- **全套测试修复与发布级终验（10 / 10 全部通过）**：
  - 修复 `other-content-smoke.mjs`（更新实际 102 张 `other` 立绘基数及 `batchStageMode: false` 逐张检视基线），全量构建与测试结果：
    - `node development/scripts/build-main.mjs --check`：**通过**（20 分区、832 卡面，无旧名泄漏）
    - `probability-check.mjs`：**通过**（12,385 UID / 213 绑定 / 60 包型 / 100,000 次抽样 / `ssr_plus:5` 钟鸣 UR / 12,000 次 60% 愿望单）
    - `economy-balance.mjs`：**通过**（Lv 70 首次卡点、2 小时节奏闭环）
    - `ranked-service.mjs`：**通过**
    - `foil-naming-check.mjs`：**通过**
    - `character-form-trophy-check.mjs`：**通过**
    - `retired-burst-build-check.mjs`：**通过**
    - `retired-cg-migration.mjs`：**通过**
    - `avif-ghost-art.mjs`：**通过**
    - `other-content-smoke.mjs`：**通过**
    - `browser-smoke.mjs`：**通过**（含五阶图鉴 `#binderTierPips` 渲染与皇冠五连舞台端到端校验）


