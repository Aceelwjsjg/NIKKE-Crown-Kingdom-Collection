# NIKKE 闪箔效果研究器

双击 `index.html` 打开预览器。用「当前效果」下拉框或下方缩略卡切换，左右移动鼠标或横滑主卡观察反光，也可勾选「自动演示扫光」。纹理效果会显示各自适用的花纹密度、大小和角度等选项。设置会随调节自动写入浏览器；点击「保存设置」可保存全部参数、候选标记和当前选中效果，重新打开时恢复。也可用「下载 JSON」另存一份配置文件。用本地 HTTP 打开时，在工作区根目录运行 `python -m http.server 18765 --bind 127.0.0.1`，再访问 <http://127.0.0.1:18765/development/cards-css-study/>。

## 当前效果

预览器包含自研样式、游戏内置效果、补充候选、游戏王参考效果，以及从两个 Pokémon 卡面 CSS 项目接入的开源效果。development/data/foil-rarity-config.js 是游戏与预览器共用的实装名单、类别评分和抽取权重；附件中勾选的 29 款效果均已接入，另保留先前指定为 IV 类的斜碎。

卡片下方的“移入回收区”会暂时把样式从主列表和切换菜单中隐藏，可在回收区逐项恢复；回收区状态保存在浏览器中，也会随配置 JSON 导入导出。宝可梦 CSS 参考效果铺满卡面，不沿用上游稀有度样式的裁切边界。

- 平卡以哑光卡名和标识作为对照。银字保持同一原画，反光只沿卡名、NIKKE 字标和反击部队徽标移动。
- 金闪为窄束镀金与虹彩高光扫过细箔微粒和烫金卡名。银碎与斜碎分别采用正交和 45° 细碎微粒，在狭长光束内折出高饱和彩虹闪光。
- 片状块闪采用无缝三角与梯形晶面嵌片，仅法线朝向光源的约五分之一晶面随角度亮起；点状块闪（`点状块闪 · DT`）为细小圆形全息亮片；方形闪（`方形闪 · DTC`）为带横竖微光栅的棋盘格；企业闪用方舟四家企业纯白标识掩膜在动态斜向虹光束经过时点亮。
- 芯片闪 1（`芯片闪 1 · UKC`）为 45° 倒角纵向 PCB 总线、封装块与横向微扫线；芯片闪 2（`芯片闪 2 · RKC`）为交错折角电路块与微光栅刻线；NIKKE 闪将 `NIKKE` 战术字标与角标刻线收束在窄向虹彩反射光束内。
- 极光闪采用狭长斜向棱镜主光束与平行视差副光轨。三种飘带分别用单条七彩窄带、双道横向微刻纹光带和全卡 45° 刻纹与弧形焦散光带。放射闪使用精密放射微刻纹与旋转虹彩蝶形光锥，经纬闪使用微刻横竖交织激光轨。

箔纹由本地 Canvas 2D 光学掩膜与离屏合成流水线绘制（表面采用 `hard-light` / `screen` 混合），名称和徽标用独立的 CSS 层。`foil-materials.js` 负责光学合成与挂载效果，`custom-foil-metal.js` 负责金属箔、碎闪、企业闪和字标膜，`custom-foil-geometric.js` 负责片状、点状、方形和芯片电路，`custom-foil-curves.js` 负责极光、飘带、放射和经纬线。卡片摆动与触摸坐标沿用项目内的 `cards-css` 运行库。每种材质的参数可单独保存。

## 参考图归并

以下是历史参考素材记录：当时工作区根目录的 `闪烁效果参考图` 含 17 张 560 × 746 图片；该目录目前不在工作区，原图需另行查找。

- `片状块闪.webp`、`片状块闪（2）.webp`、`片状块闪（3）.webp` 视为同种参考，做一项片状块闪。
- `点状块闪.webp` 用作点状块闪（`foil_dot_blocks`）参考图；`方形闪dtc.webp` 用作方形闪（`foil_dtc_squares`）参考图。
- `芯片闪1ukc.webp` 与 `芯片闪2rkc.webp` 分别用作芯片闪 1 和芯片闪 2 的参考图。
- `飘带闪1npr.webp`、`飘带闪2hpr.webp` 和 `飘带闪3espr.webp` 为三种效果，分别预览。
- NIKKE 闪参考图展示的是古埃及象形纹样。预览的覆盖层按需求换为自绘 NIKKE 字标，标题行的第三个标识使用项目内的反击部队徽标。
- 平卡和银字没有对应参考图，按用户的文字描述实现。

## 实卡工艺对照

- Konami 官方说明：普通 Rare 只有银箔卡名；Ultra Rare 使用金箔名和卡图箔；Ultimate Rare 有卡图与边框的压纹箔；Secret Rare 有彩虹名与闪亮卡图；Prismatic Secret Rare 有横竖网格箔；Ghost Rare 的卡图有立体幽灵效果。
- PSA 补充说明：Prismatic 的横竖网格限于卡图时用于对应英文版本；全卡覆盖时为 Starlight Rare。UTR 是带纹理的凸凹箔层。
- 收藏者社区常用“钻石/斜向闪点”描述 Secret，“碎玻璃薄膜、每个碎面反光不同”描述 shatterfoil，并将点状膜与碎片膜区分。
- 本目录没有白闪的专属实物照片；白闪按 Ghost Rare 处理。

实物说明参考：[Konami 卡片稀有度介绍](https://www.yugioh-card.com/en/about/new-to-ygo/)、[PSA 收藏指南](https://www.psacard.com/info/tcg/yu-gi-oh-basics-guide)、[TCGplayer 稀有度与纹理说明](https://seller.tcgplayer.com/blog/articles/understanding-yu-gi-oh-rarities/)、[收藏者对 shatterfoil 的描述](https://www.reddit.com/r/Yugioh101/comments/qnoteb/can_anyone_send_me_a_comprehensive_guide_to_card/)。

## 游戏王 AI 制卡器参考组

效果下拉框的“开源参考 · 游戏王 AI 制卡器”分组新增了 UR 金箔、SER 碎闪、PSER 棱镜、Ghost 银闪和 UTR 压纹五种预览。卡名字体沿用上游 Canvas 渐变与投影的做法，卡面纹理由本地 Canvas 程序生成，参数可分别调整密度、尺寸和角度。

上游的 `drawRareFoil()` 依赖独立的罕贵度 PNG 图层；该项目没有把这类第三方卡面素材纳入 MIT 源码许可，所以此研究器未复制那些图层。此处效果是研究用重制，不代表上游原图或官方卡面。`references/yugioh-ai-card-creator/` 保存了上游渲染器源码和许可证。

## Pokémon 开源卡面 CSS 参考组

两个仓库的完整 `public/css/` 目录和所需纹理素材保存在 `references/pokemon-cards-css/` 与 `references/pokemon-cards-151/`。研究器新增 31 个独立样式预览：SWSH 系列 21 个、Pokémon 151 系列 10 个；使用现有 NIKKE 卡图作为承载图片，保留上游反光结构与交互。同名稀有度的规则按预览卡单独隔离。

两仓库均附有 GPL-3.0 许可证副本。上游 CSS 文件保留在原目录，隔离后的浏览器样式位于 `references/pokemon-css-preview.css`，集成适配器位于 `references/pokemon-css-preview.js`。上游 `global.css` 已下载备查，但没有载入研究器，以免影响研究器自己的页面样式。来源、许可证和素材说明见 `references/POKEMON-CSS-ATTRIBUTION.md`。
