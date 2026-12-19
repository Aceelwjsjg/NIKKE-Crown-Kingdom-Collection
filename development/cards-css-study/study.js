(() => {
  const EFFECTS = [
    { code: "foil_flat", name: "平卡", description: "保留原画和卡名，不增加闪膜或特殊反光。" },
    { code: "foil_silver_text", name: "银字", description: "保持原画，只有卡名、NIKKE 字标和反击部队徽标出现银色镜面反光。" },
    { code: "foil_gold_flash", name: "金闪", description: "窄束镀金与全光谱虹光扫过细箔颗粒，边框附带微金反光。" },
    { code: "foil_silver_shard", name: "银碎", description: "细密正交碎闪微粒只在窄束斜向光柱内迸发虹彩高光。" },
    { code: "foil_aurora", name: "极光闪", description: "利落狭长的斜向虹彩光束与平行副光轨随倾斜滑移，保留洁净卡面。" },
    { code: "foil_diagonal_shard", name: "斜碎", description: "双道 45° 窄带棱镜光幕内密集排布高精斜切微晶碎粒，每颗碎面独立折出宝石虹彩与钻石星芒。" },
    { code: "foil_diagonal_shard_a", name: "斜碎·蓝光", description: "固定 5 条斜纹（中宽边窄，沿长度蓝→红渐变）+ 全卡碎点，随视角整体蓝→红变色。" },
    { code: "foil_diagonal_shard_b", name: "斜碎·银光", description: "同 A 结构，底纹中性银白，碎点色相更杂，适合深色卡面。" },
    { code: "foil_diagonal_shard_c", name: "斜碎·七彩", description: "7 条宽斜纹、有机不规则羽化、间距大；随视角错落亮起 3–4 条并在红→黄→绿→青→蓝之间渐变，全卡分布独立闪烁小碎粒。" },
    { code: "foil_diagonal_shard_c_white", name: "斜碎·白底七彩", description: "纯白底铺上斜碎 C（红→黄→绿→青→蓝七纹错落羽化与全卡碎粒），上层叠加透明立绘。" },
    { code: "foil_diagonal_shard_d", name: "斜碎·棱镜细纹", description: "全卡缓变彩虹斜纹，叠加一道白热核心扫光，呈现深色底面的锐利光泽。" },
    { code: "foil_facet_blocks", name: "片状块闪", description: "无缝三角与梯形晶面嵌片按法线角度独立受光，仅约五分之一随倾斜亮起鲜艳虹彩。" },
    { code: "foil_dot_blocks", name: "点状块闪", description: "细小利落的圆形全息亮片只在移动光束内闪耀明锐的虹彩点光。" },
    { code: "foil_square_grid", name: "企业闪", description: "方舟四家企业标志蚀刻纹路在静止时隐约可见，斜向镜面光束扫过时亮起彩箔。" },
    { code: "foil_dtc_squares", name: "方形闪", description: "紧密棋盘格内置横向与纵向微光栅刻线，随窄光带扫过逐格亮起鲜明虹彩。" },
    { code: "foil_chip_ukc", name: "芯片闪·直线", description: "45° 倒角纵向 PCB 总线、封装块与横向微扫线覆盖全卡，只在竖向窄光束内点亮虹彩。" },
    { code: "foil_chip_rkc", name: "芯片闪·折线", description: "交错折角与阶梯并行电路配合微光栅刻线，只在倾斜椭圆光斑内亮起虹彩电路。" },
    { code: "foil_nikke", name: "战术字纹闪", description: "精密斜向 NIKKE 战术字标与微角标浮雕纹路，仅在窄光束经过时析出锐利彩光。" },
    { code: "foil_ribbon_npr", name: "飘带闪·单束", description: "一条狭长锐利的七彩衍射光带斜切卡面，中心呈现高饱和激光棱镜色散。" },
    { code: "foil_ribbon_hpr", name: "飘带闪·双束", description: "两条平行横向全息飘带内置细密水平微刻纹，随倾角展现分明色带。" },
    { code: "foil_ribbon_espr", name: "飘带闪·弧光", description: "全卡 45° 细密平行斜刻纹被双道弧形焦散光带扫过，交汇处析出高饱和七彩衍射。" },
    { code: "foil_radial", name: "放射闪", description: "精密放射状微刻光束与同心刻痕配合旋转虹彩轮与蝶形光锥，局部绽放彩光。" },
    { code: "foil_latitude", name: "经纬闪", description: "横竖交织的微刻激光经纬线只在双轴窄光带内点亮，交叉处闪现细碎星尘。" },
    { code: "holo", name: "全息闪箔", description: "基础彩膜随卡面角度移动，反光柔和。", edition: "I", builtIn: true },
    { code: "glitter", name: "闪粉全息", description: "细碎闪粉随卡面角度闪烁。", edition: "III", builtIn: true },
    { code: "cosmos", name: "星河闪箔", description: "星云色带与星点在卡面流动。", edition: "II", builtIn: true },
    { code: "rainbow", name: "彩虹秘藏", description: "高饱和彩虹光谱覆盖卡面。", edition: "III", builtIn: true },
    { code: "foil_ghost_white", name: "幻白闪", description: "银白灰阶卡图随角度露出彩色画面，卡名保持冷白镜面。", supplemental: true },
    { code: "foil_ygo_ur", name: "流金字箔", description: "参考开源制卡器的罕贵度分层与烫金卡名流程；本页使用程序生成的金属纹理示意，不含上游纹理素材。", reference: true },
    { code: "foil_ygo_ser", name: "虹纹碎闪", description: "以斜向彩箔细纹和银色浮雕字呈现秘密稀有度的参考效果；纹理为本地重制。", reference: true },
    { code: "foil_ygo_pser", name: "交织棱闪", description: "交叉彩箔纹理模拟棱镜式秘密稀有度；原项目的罕贵度纹理图并未包含在代码许可证内。", reference: true },
    { code: "foil_ygo_ghost", name: "幻银闪", description: "以冷银渐变和稀疏闪点表现卡名与卡面的清透光泽。", reference: true },
    { code: "foil_ygo_utr", name: "浮雕刻纹", description: "用明暗错位的细线模拟压纹与浮雕层次，参考上游卡面覆盖层的组织方式。", reference: true },
    ...window.NikkePokemonCssPreview.effects,
  ].map((effect) => {
    const naming = window.NIKKE_FOIL_NAMES[effect.code];
    if (!naming) throw new Error(`缺少闪箔名称：${effect.code}`);
    return { ...effect, ...naming };
  });

  const DEFAULTS = {
    brightness: 1,
    contrast: 1,
    saturate: 1.045,
    shineOpacity: 0.27,
    glareOpacity: 0.195,
    glitterSize: 25,
    lineSpace: 5,
    lineAngle: 133,
    patternDensity: 1,
    patternSize: 1,
    maxTilt: 3.9,
    parallax: 0.85,
    glareRange: 1,
    showcaseIntensity: 2.4,
    showcaseSpeed: 0.045,
    autoDemo: false,
  };

  const SECRET_DEFAULTS = { shineOpacity: 0.72, glareOpacity: 0.22, lineSpace: 3.4, glitterSize: 20, lineAngle: 0 };
  const EFFECT_DEFAULTS = {
    holo: { saturate: 0.96, shineOpacity: 0.26, glitterSize: 27, lineSpace: 2.2 },
    glitter: { saturate: 1.45, shineOpacity: 0.38, glareOpacity: 0.14, parallax: 0.35 },
    cosmos: { saturate: 1, shineOpacity: 0.32, glareOpacity: 0.09, glitterSize: 70, lineSpace: 4.4, maxTilt: 3, parallax: 0.75, glareRange: 0.95 },
    rainbow: { brightness: 0.91, saturate: 1.24, shineOpacity: 0.26, glareOpacity: 0.19, maxTilt: 3, parallax: 0.75, glareRange: 0.95 },
    foil_flat: { shineOpacity: 0, glareOpacity: 0, maxTilt: 0, lineAngle: 0 },
    foil_silver_text: { shineOpacity: 0.98, glareOpacity: 0.34, lineSpace: 5, glitterSize: 16, lineAngle: 0 },
    foil_ghost_white: { shineOpacity: 0.72, glareOpacity: 0.24, lineSpace: 5, glitterSize: 22, lineAngle: 0, patternDensity: 1.15, patternSize: 1 },
    foil_gold_flash: { saturate: 2, shineOpacity: 0.71, glareOpacity: 0.75, lineSpace: 5.2, glitterSize: 30, lineAngle: 0 },
    foil_silver_shard: SECRET_DEFAULTS,
    foil_diagonal_shard: { brightness: 1.02, contrast: 1.04, saturate: 1.28, shineOpacity: 0.80, glareOpacity: 0.24, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1.15, patternSize: 1.12 },
    foil_diagonal_shard_a: { brightness: 1.02, contrast: 1.05, saturate: 1.15, shineOpacity: 0.92, glareOpacity: 0.3, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1, patternSize: 1 },
    foil_diagonal_shard_b: { brightness: 1.02, contrast: 1.05, saturate: 1.15, shineOpacity: 0.92, glareOpacity: 0.3, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1, patternSize: 1 },
    foil_diagonal_shard_c: { brightness: 1.02, contrast: 1.05, saturate: 1.15, shineOpacity: 0.92, glareOpacity: 0.3, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1, patternSize: 1 },
    foil_diagonal_shard_c_white: { brightness: 1.0, contrast: 1.04, saturate: 1.12, shineOpacity: 0.92, glareOpacity: 0.24, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1, patternSize: 1 },
    foil_diagonal_shard_d: { brightness: 1.0, contrast: 1.08, saturate: 1.1, shineOpacity: 0.92, glareOpacity: 0.3, glitterSize: 20, lineSpace: 3.1, lineAngle: 45, patternDensity: 1, patternSize: 1 },
    foil_aurora: { shineOpacity: 0.64, glareOpacity: 0.27, lineSpace: 5, glitterSize: 25, lineAngle: 0 },
    foil_facet_blocks: { shineOpacity: 0.65, glareOpacity: 0.25, lineSpace: 5, glitterSize: 45, lineAngle: 0 },
    foil_dot_blocks: { saturate: 1.35, shineOpacity: 0.86, glareOpacity: 0.24, lineSpace: 5, glitterSize: 26, lineAngle: 0 },
    foil_square_grid: { shineOpacity: 0.67, glareOpacity: 0.22, lineSpace: 4.2, glitterSize: 30, lineAngle: 0 },
    foil_dtc_squares: { saturate: 1.35, shineOpacity: 0.86, glareOpacity: 0.24, lineSpace: 4.5, glitterSize: 28, lineAngle: 0 },
    foil_chip_ukc: { shineOpacity: 0.73, glareOpacity: 0.22, lineSpace: 4.2, glitterSize: 25, lineAngle: 0 },
    foil_chip_rkc: { saturate: 1.35, shineOpacity: 0.86, glareOpacity: 0.24, lineSpace: 4.2, glitterSize: 25, lineAngle: 0 },
    foil_nikke: { shineOpacity: 0.65, glareOpacity: 0.22, lineSpace: 5, glitterSize: 22, lineAngle: 0, patternDensity: 0.75, patternSize: 1.2 },
    foil_ribbon_npr: { shineOpacity: 0.68, glareOpacity: 0.28, lineSpace: 5, glitterSize: 25, lineAngle: 0 },
    foil_ribbon_hpr: { shineOpacity: 0.7, glareOpacity: 0.28, lineSpace: 4.5, glitterSize: 20, lineAngle: 0 },
    foil_ribbon_espr: { shineOpacity: 0.66, glareOpacity: 0.27, lineSpace: 5, glitterSize: 26, lineAngle: 135 },
    foil_radial: { brightness: 1.26, contrast: 1.42, saturate: 1.85, shineOpacity: 0.56, glareOpacity: 0.89, lineSpace: 5, glitterSize: 25, lineAngle: 0, patternDensity: 0.9, patternSize: 1.2 },
    foil_ygo_ur: { shineOpacity: 0.68, glareOpacity: 0.24, lineAngle: 0 },
    foil_ygo_ser: { shineOpacity: 0.72, glareOpacity: 0.26 },
    foil_ygo_pser: { shineOpacity: 0.74, glareOpacity: 0.28, lineAngle: 45 },
    foil_ygo_ghost: { shineOpacity: 0.58, glareOpacity: 0.22 },
    foil_ygo_utr: { shineOpacity: 0.66, glareOpacity: 0.24, lineAngle: 133 },
    foil_latitude: { shineOpacity: 0.57, glareOpacity: 0.19, lineSpace: 4, glitterSize: 22, lineAngle: 0, patternDensity: 1.45, patternSize: 0.6 },
    pokemon_p151_ex_regular: { glareRange: 0 },
  };

  const PATTERN_PROFILES = {
    foil_gold_flash: { densityLabel: "细箔颗粒密度", sizeLabel: "细箔颗粒大小" },
    foil_silver_shard: { densityLabel: "闪粒密度", sizeLabel: "闪粒大小", angleLabel: "碎纹角度", angle: true },
    foil_diagonal_shard: { densityLabel: "闪粒密度", sizeLabel: "闪粒大小", angleLabel: "碎纹角度", angle: true },
    foil_diagonal_shard_a: { densityLabel: "颗粒密度", sizeLabel: "颗粒大小", angleLabel: "细纹角度", angle: true },
    foil_diagonal_shard_b: { densityLabel: "颗粒密度", sizeLabel: "颗粒大小", angleLabel: "细纹角度", angle: true },
    foil_diagonal_shard_c: { densityLabel: "颗粒密度", sizeLabel: "颗粒大小", angleLabel: "细纹角度", angle: true },
    foil_diagonal_shard_c_white: { densityLabel: "颗粒密度", sizeLabel: "颗粒大小", angleLabel: "细纹角度", angle: true },
    foil_diagonal_shard_d: { densityLabel: "颗粒密度", sizeLabel: "颗粒大小", angleLabel: "细纹角度", angle: true },
    foil_aurora: { densityLabel: "光丝密度", sizeLabel: "光束宽度" },
    foil_facet_blocks: { densityLabel: "晶面密度", sizeLabel: "晶面大小" },
    foil_dot_blocks: { densityLabel: "光点密度", sizeLabel: "光点大小" },
    foil_square_grid: { densityLabel: "企业标识密度", sizeLabel: "企业标识大小" },
    foil_dtc_squares: { densityLabel: "方格密度", sizeLabel: "方格大小" },
    foil_chip_ukc: { densityLabel: "线路密度", sizeLabel: "线路粗细" },
    foil_chip_rkc: { densityLabel: "电路密度", sizeLabel: "电路粗细" },
    foil_nikke: { densityLabel: "字标密度", sizeLabel: "字标大小" },
    foil_ribbon_npr: { densityLabel: "光丝密度", sizeLabel: "飘带宽度" },
    foil_ribbon_hpr: { densityLabel: "刻纹密度", sizeLabel: "飘带宽度" },
    foil_ribbon_espr: { densityLabel: "刻纹密度", sizeLabel: "飘带宽度", angleLabel: "刻纹角度", angle: true },
    foil_radial: { densityLabel: "光束密度", sizeLabel: "光束粗细" },
    foil_latitude: { densityLabel: "经纬线密度", sizeLabel: "经纬线粗细" },
    foil_ghost_white: { densityLabel: "闪点密度", sizeLabel: "闪点大小" },
    foil_ygo_ur: { densityLabel: "金属纹密度", sizeLabel: "箔纹尺度" },
    foil_ygo_ser: { densityLabel: "碎闪密度", sizeLabel: "碎闪尺度", angleLabel: "碎纹角度", angle: true },
    foil_ygo_pser: { densityLabel: "棱镜纹密度", sizeLabel: "棱镜纹尺度", angleLabel: "纹理角度", angle: true },
    foil_ygo_ghost: { densityLabel: "银闪密度", sizeLabel: "银闪尺度", angleLabel: "反光角度", angle: true },
    foil_ygo_utr: { densityLabel: "压纹密度", sizeLabel: "浮雕线尺度", angleLabel: "压纹角度", angle: true },
  };

  const GROUPS = [
    {
      title: "光效",
      fields: [
        { key: "brightness", label: "光效亮度", min: 0.2, max: 1.8, step: 0.01, format: (v) => `${v.toFixed(2)}×` },
        { key: "contrast", label: "光效对比", min: 0.2, max: 2, step: 0.01, format: (v) => `${v.toFixed(2)}×` },
        { key: "saturate", label: "彩膜饱和度", min: 0, max: 2, step: 0.01, format: (v) => `${v.toFixed(2)}×` },
        { key: "shineOpacity", label: "彩膜不透明度", min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
        { key: "glareOpacity", label: "眩光不透明度", min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
      ],
    },
    {
      title: "动态",
      fields: [
        { key: "maxTilt", label: "最大倾斜", min: 0, max: 25, step: 0.1, format: (v) => `${v.toFixed(1)}°` },
        { key: "parallax", label: "纹理视差", min: 0, max: 2, step: 0.01, format: (v) => `${v.toFixed(2)}×` },
        { key: "glareRange", label: "反光移动范围", min: 0, max: 2, step: 0.01, format: (v) => `${v.toFixed(2)}×` },
        { key: "showcaseIntensity", label: "演示摆动幅度", min: 0, max: 20, step: 0.1, format: (v) => `${v.toFixed(1)}°` },
        { key: "showcaseSpeed", label: "演示摆动速度", min: 0.005, max: 0.12, step: 0.005, format: (v) => v.toFixed(3) },
      ],
    },
    {
      title: "纹理细节",
      fields: [
        { key: "glitterSize", label: "颗粒尺寸", min: 5, max: 70, step: 1, format: (v) => `${Math.round(v)}%` },
        { key: "lineSpace", label: "线纹间距", min: 1, max: 12, step: 0.1, format: (v) => `${v.toFixed(1)}%` },
        { key: "lineAngle", label: "线纹角度", min: 0, max: 360, step: 1, format: (v) => `${Math.round(v)}°` },
        { key: "patternDensity", label: "花纹密度", min: 0.4, max: 2, step: 0.05, format: (v) => `${Math.round(v * 100)}%` },
        { key: "patternSize", label: "花纹大小", min: 0.5, max: 1.8, step: 0.05, format: (v) => `${Math.round(v * 100)}%` },
      ],
    },
  ];

  const IMAGE = "../../卡面图/burst_c010_00.webp";
  const STORAGE_KEY = "nikke-card-effect-lab-settings-v3";
  const LEGACY_STORAGE_KEY = "nikke-card-effect-lab-settings-v2";
  const OLDER_STORAGE_KEY = "nikke-card-effect-lab-settings-v1";
  const SELECTION_KEY = "nikke-card-effect-lab-selection-v3";
  const ACTIVE_EFFECT_KEY = "nikke-card-effect-lab-active-effect-v1";
  const RECYCLED_EFFECTS_KEY = "nikke-card-effect-lab-recycled-effects-v1";
  const MATERIAL_REVISION = 16;
  const REMOVED_EFFECT_CODES = new Set([
    "foil_gold_shards",
    "foil_red_shards",
    "foil_ultimate_relief",
    "foil_silver_shard_legacy",
    "foil_silver_shard_band",
    "foil_silver_shard_glitter",
    "foil_silver_shard_spot",
    "foil_silver_shard_cross",
    "foil_silver_shard_stripe",
    "foil_diagonal_shard_ribbon",
    "foil_diagonal_shard_glint",
    "foil_diagonal_shard_dual",
    "foil_ghost_white_frost",
    "foil_ghost_white_pearl",
    "foil_ghost_white_lens",
  ]);
  const EDITIONS = ["I", "II", "III", "IV", "V"];
  const GAME_FOIL_CONFIG = window.NIKKE_CARD_FOIL_CONFIG;
  const EDITION_BONUSES = GAME_FOIL_CONFIG.editionBonuses || { I: 0, II: 0, III: 1, IV: 2, V: 3 };
  const bonusForEdition = (edition) => EDITION_BONUSES[edition] ?? 0;
  const GAME_FOIL_BY_CODE = new Map(GAME_FOIL_CONFIG.effects.map((effect) => [effect.code, effect]));
  const APPROVED_BATCH_CODES = new Set([
    "pokemon_swsh_rainbow_holo",
    "foil_diagonal_shard",
    "pokemon_p151_reverse_holo",
    "pokemon_p151_rainbow_alt",
    "pokemon_swsh_trainer_gallery_holo",
    "pokemon_p151_illustration_rare",
    "pokemon_swsh_v_star",
    "pokemon_swsh_v_regular",
    "pokemon_swsh_v_max",
    "pokemon_swsh_shiny_rare",
    "pokemon_swsh_shiny_v",
    "pokemon_swsh_shiny_vmax",
    "pokemon_swsh_trainer_full_art",
    "pokemon_swsh_regular_holo",
    "foil_ghost_white",
    "glitter",
  ]);
  const SIMILARITY_GROUPS = [
    {
      id: "shiny-rare-vs-shiny-v",
      title: "组 1：幻彩闪耀与幻彩微闪",
      level: "high",
      levelText: "极高相似 · CSS 相似度 86%",
      reason: "两者共用同一张 illusion.png (33%) 与完全相同的 4 层渐变栈；仅 :after 混合模式（difference + ::before 聚光 vs exclusion）和眩光混合模式（multiply vs darken）有细微差异。",
      codes: ["pokemon_swsh_shiny_rare", "pokemon_swsh_shiny_v"],
    },
    {
      id: "regular-holo-vs-holo",
      title: "组 2：柔光全息与全息闪箔",
      level: "high",
      levelText: "极高相似 · CSS 相似度 82%",
      reason: "两者具有相同的 110° 彩虹、横扫描线与双竖条光柱；全息闪箔的不透明度与饱和度更低。",
      codes: ["pokemon_swsh_regular_holo", "holo"],
    },
    {
      id: "v-regular-vs-illustration-rare",
      title: "组 3：斜纹流光与绘影流光",
      level: "high",
      levelText: "极高相似 · CSS 相似度 72%",
      reason: "两者的光泽与细纹层相同，眩光层的混合方式不同；倾斜时反光与斜向细线纹理高度接近。",
      codes: ["pokemon_swsh_v_regular", "pokemon_p151_illustration_rare"],
    },
    {
      id: "cosmos-vs-swsh-cosmos",
      title: "组 4：星河闪箔与星云全息",
      level: "high",
      levelText: "高度相似 · CSS 相似度 70%",
      reason: "同为 3 层 82° 星云叠色；星河闪箔使用程序纹理与星点，星云全息使用三层位图纹理。",
      codes: ["cosmos", "pokemon_swsh_cosmos_holo"],
    },
    {
      id: "rainbow-family",
      title: "组 5：彩虹全息、斜彩虹光与彩虹秘藏",
      level: "medium",
      levelText: "同族彩虹 · CSS 相似度 55%",
      reason: "彩虹全息与斜彩虹光均采用七色闪粉彩虹叠层，前者带有暗纹，后者采用斜向渐变；彩虹秘藏为局部椭圆聚光彩虹带。",
      codes: ["pokemon_swsh_rainbow_holo", "pokemon_p151_rainbow_alt", "rainbow"],
    },
    {
      id: "glitter-vs-shiny-vmax",
      title: "组 6：闪粉全息与幻彩满幅",
      level: "medium",
      levelText: "同源闪粉 · CSS 相似度 52%",
      reason: "闪粉全息为局部椭圆闪粉点光，幻彩满幅保留全幅七色彩虹基底与色相位移。",
      codes: ["glitter", "pokemon_swsh_shiny_vmax"],
    },
    {
      id: "diagonal-shard-vs-ygo-ser",
      title: "组 7：斜碎、虹纹碎闪与交织棱闪",
      level: "medium",
      levelText: "同源斜向碎闪 · Canvas",
      reason: "虹纹碎闪与交织棱闪共用七色彩虹带和斜短划纹理，交织棱闪多一道反向斜线；斜碎则采用微矩形斜切碎粒。",
      codes: ["foil_diagonal_shard", "foil_ygo_ser", "foil_ygo_pser"],
    },
  ];
  const byId = (id) => document.getElementById(id);
  const effectsGrid = byId("effects");
  const compareGroups = byId("compareGroups");
  const focusStage = byId("focusStage");
  const effectPicker = byId("effectPicker");
  const controlGroups = byId("controlGroups");
  const status = byId("status");
  const savedSettingsExtras = {};
  const savedSelectionExtras = {};
  const comparisonEntries = new Map();
  let compareSweepActive = false;
  let compareSweepRaf = 0;
  let compareCollapsed = false;
  let selectionRefreshedFromConfig = false;

  const baseSettingsFor = (code) => ({
    ...DEFAULTS,
    ...(GAME_FOIL_BY_CODE.has(code)
      ? {
          ...GAME_FOIL_CONFIG.visualDefaults,
          ...GAME_FOIL_CONFIG.physicsDefaults,
          ...GAME_FOIL_CONFIG.materialSettings[code],
        }
      : (EFFECT_DEFAULTS[code] || {})),
  });

  const effectBadge = (effect, selection) => selection.inGame
    ? selection.edition + " 类 · +" + bonusForEdition(selection.edition)
    : effect.reference ? "开源参考" : effect.builtIn ? "游戏内置" : "实装候选";

  function renderRarityPolicySummary() {
    const weights = EDITIONS.filter((edition) => Number(GAME_FOIL_CONFIG.editionWeights[edition]) > 0)
      .map((edition) => edition + " 类 " + GAME_FOIL_CONFIG.editionWeights[edition])
      .join(" · ");
    byId("rarityPolicySummary").textContent = "游戏类别权重为 " + weights + "。各类权重受玩家等级影响，同类款式等权。I、II 类不加档，III 至 V 类依次加 1 至 3 档，最高为 UR。下方选择与参数可在这里试调和导出。";
  }

  function applyMaterialDefaults(code, settings, revision) {
    if ((revision ?? 0) < 2 && (code === "foil_silver_shard" || code === "foil_diagonal_shard") && settings.lineAngle === DEFAULTS.lineAngle) {
      settings.lineAngle = EFFECT_DEFAULTS[code].lineAngle;
    }
    if ((revision ?? 0) < 3 && code === "foil_ribbon_espr" && settings.lineAngle === 0) {
      settings.lineAngle = EFFECT_DEFAULTS[code].lineAngle;
    }
    if ((revision ?? 0) < 6 && !code.startsWith("pokemon_") && code !== "foil_flat") {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 8 && GAME_FOIL_BY_CODE.get(code)?.inGame) {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize", "maxTilt", "parallax", "glareRange"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 10 && (code === "foil_diagonal_shard" || code === "foil_chip_ukc" || code === "foil_chip_rkc")) {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 11 && code !== "foil_flat") {
      const fresh = baseSettingsFor(code);
      for (const key of ["maxTilt", "parallax", "glareRange"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 12 && code === "pokemon_p151_ex_regular") {
      settings.glareRange = baseSettingsFor(code).glareRange;
    }
    if ((revision ?? 0) < 13 && (code === "foil_ghost_white" || code === "foil_diagonal_shard" || code === "foil_silver_shard" || code === "foil_flat")) {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize", "maxTilt", "parallax", "glareRange"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 14 && code === "foil_silver_shard") {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize", "maxTilt", "parallax", "glareRange"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 15 && (code === "foil_silver_shard" || code === "foil_diagonal_shard" || code === "foil_ghost_white")) {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize", "maxTilt", "parallax", "glareRange"]) {
        settings[key] = fresh[key];
      }
    }
    if ((revision ?? 0) < 16 && /^foil_diagonal_shard_[abc]$/.test(code)) {
      const fresh = baseSettingsFor(code);
      for (const key of ["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize"]) settings[key] = fresh[key];
    }
    if (code === "foil_flat") Object.assign(settings, { maxTilt: 0, shineOpacity: 0, glareOpacity: 0, autoDemo: false });
  }

  const loadSettings = () => {
    let saved = {};
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      saved = JSON.parse(current || localStorage.getItem(LEGACY_STORAGE_KEY) || localStorage.getItem(OLDER_STORAGE_KEY) || "{}");
    } catch { /* file:// may disable storage */ }
    Object.entries(saved).forEach(([code, value]) => {
      if (!EFFECTS.some((effect) => effect.code === code) && code !== "materialRevision" && !REMOVED_EFFECT_CODES.has(code)) savedSettingsExtras[code] = value;
    });
    return Object.fromEntries(EFFECTS.map(({ code }) => {
      const settings = { ...baseSettingsFor(code), ...saved[code] };
      applyMaterialDefaults(code, settings, saved.materialRevision);
      return [code, settings];
    }));
  };
  const loadSelection = () => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(SELECTION_KEY) || "{}"); } catch { /* file:// may disable storage */ }
    Object.entries(saved).forEach(([code, value]) => {
      if (!EFFECTS.some((effect) => effect.code === code) && code !== "__foilConfigRevision" && !REMOVED_EFFECT_CODES.has(code)) savedSelectionExtras[code] = value;
    });
    const currentConfig = saved.__foilConfigRevision === GAME_FOIL_CONFIG.revision;
    selectionRefreshedFromConfig = !currentConfig;
    return Object.fromEntries(EFFECTS.map((effect) => {
      const previous = currentConfig ? (saved[effect.code] || {}) : {};
      const configured = GAME_FOIL_BY_CODE.get(effect.code);
      return [effect.code, {
        inGame: typeof previous.inGame === "boolean" ? previous.inGame : Boolean(configured?.inGame ?? effect.inGame),
        edition: EDITIONS.includes(previous.edition) ? previous.edition : (EDITIONS.includes(configured?.edition) ? configured.edition : (EDITIONS.includes(effect.edition) ? effect.edition : "I")),
      }];
    }));
  };
  const settingsByEffect = loadSettings();
  const selectionByEffect = loadSelection();
  function loadRecycledEffects() {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(RECYCLED_EFFECTS_KEY) || "[]"); } catch { /* file:// may disable storage */ }
    const recycled = new Set(Array.isArray(saved) ? saved.filter((code) => EFFECTS.some((effect) => effect.code === code)) : []);
    if (selectionRefreshedFromConfig) {
      GAME_FOIL_CONFIG.effects.forEach((effect) => {
        if (effect.inGame) recycled.delete(effect.code);
      });
    }
    if (recycled.size >= EFFECTS.length) recycled.delete("foil_flat");
    return recycled;
  }
  const recycledEffects = loadRecycledEffects();
  const activeEffects = () => EFFECTS.filter((effect) => !recycledEffects.has(effect.code));
  let selected = (() => {
    try {
      const saved = localStorage.getItem(ACTIVE_EFFECT_KEY);
      return EFFECTS.some((effect) => effect.code === saved) && !recycledEffects.has(saved)
        ? saved
        : activeEffects()[0]?.code || "foil_flat";
    } catch { return activeEffects()[0]?.code || "foil_flat"; }
  })();
  let focusCard = null;

  const currentSettings = () => settingsByEffect[selected];
  const makeVisual = (settings) => ({
    brightness: settings.brightness,
    contrast: settings.contrast,
    saturate: settings.saturate,
    shineOpacity: settings.shineOpacity,
    glareOpacity: settings.glareOpacity,
    glitterSize: settings.glitterSize,
    lineSpace: settings.lineSpace,
    lineAngle: settings.lineAngle,
    patternDensity: settings.patternDensity,
    patternSize: settings.patternSize,
    imageFit: "contain",
  });
  const makePhysics = (settings) => ({
    maxTilt: settings.maxTilt,
    parallax: settings.parallax,
    glareRange: settings.glareRange,
  });
  const makeShowcase = (settings) => settings.autoDemo ? {
    delay: 220,
    loop: true,
    speed: settings.showcaseSpeed,
    intensity: settings.showcaseIntensity,
    respectReducedMotion: true,
  } : false;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...savedSettingsExtras, ...settingsByEffect, materialRevision: MATERIAL_REVISION }));
      localStorage.setItem(SELECTION_KEY, JSON.stringify({ ...savedSelectionExtras, ...selectionByEffect, __foilConfigRevision: GAME_FOIL_CONFIG.revision }));
      localStorage.setItem(ACTIVE_EFFECT_KEY, selected);
      localStorage.setItem(RECYCLED_EFFECTS_KEY, JSON.stringify([...recycledEffects]));
      return true;
    } catch { return false; }
  }

  function createCard(effect, settings, seed, miniature = false) {
    const visual = makeVisual(settings);
    const reference = EFFECTS.find((item) => item.code === effect);
    const pokemonReference = Boolean(reference?.pokemonProject);
    const card = window.NikkeHoloCards.createHoloCard({
      image: IMAGE,
      imageAlt: "拉毗卡面",
      effect: pokemonReference ? "foil_flat" : effect,
      textureSeed: seed,
      interactive: effect !== "foil_flat",
      gyroscope: false,
      physics: makePhysics(settings),
      visual,
      showcase: miniature ? false : makeShowcase(settings),
    });
    if (pokemonReference) return window.NikkePokemonCssPreview.attach(card, reference);
    return window.NikkeFoilMaterials.attach(card, {
      effect, seed, visual, miniature,
    });
  }

  function updateInGameSummary() {
    const count = EFFECTS.filter((effect) => selectionByEffect[effect.code]?.inGame).length;
    const badge = byId("inGameCountBadge");
    if (badge) badge.textContent = `当前实装：${count} 款`;
  }

  function setEffectInGame(code, checked, sourceName) {
    const effect = EFFECTS.find((item) => item.code === code);
    if (!effect || !selectionByEffect[code]) return;
    selectionByEffect[code].inGame = Boolean(checked);
    persist();
    updateFocusLabels();
    status.textContent = checked ? `「${effect.name}」已保留为游戏实装。` : `已取消「${effect.name}」的游戏实装标记。`;
  }

  function updateFocusLabels() {
    const effect = EFFECTS.find((item) => item.code === selected);
    byId("focusCode").textContent = effect.publicCode;
    effectPicker.value = selected;
    byId("focusName").textContent = effect.name;
    byId("focusDescription").textContent = effect.description;
    byId("gameTag").hidden = !selectionByEffect[selected].inGame && !effect.builtIn && !effect.reference;
    byId("gameTag").textContent = effectBadge(effect, selectionByEffect[selected]);
    byId("includeInGame").checked = selectionByEffect[selected].inGame;
    byId("foilEdition").value = selectionByEffect[selected].edition;
    document.querySelectorAll(".effect-item").forEach((item) => {
      item.dataset.selected = String(item.dataset.effect === selected);
      const checkbox = item.querySelector(".game-use");
      const badge = item.querySelector(".game-tag");
      const itemEffect = EFFECTS.find((effect) => effect.code === item.dataset.effect);
      checkbox.checked = selectionByEffect[item.dataset.effect].inGame;
      badge.textContent = effectBadge(itemEffect, selectionByEffect[item.dataset.effect]);
      badge.hidden = !itemEffect.reference && !itemEffect.builtIn && !checkbox.checked;
    });
    comparisonEntries.forEach((entries, code) => {
      const sel = selectionByEffect[code];
      const itemEffect = EFFECTS.find((item) => item.code === code);
      entries.forEach((entry) => {
        entry.root.dataset.selected = String(code === selected);
        entry.root.dataset.inGame = String(Boolean(sel?.inGame));
        entry.checkbox.checked = Boolean(sel?.inGame);
        entry.editionBadge.textContent = `${sel.edition} 类 · +${bonusForEdition(sel.edition)}`;
        if (entry.originBadge && itemEffect) {
          entry.originBadge.textContent = APPROVED_BATCH_CODES.has(code) ? "本批认可" : "既有实装";
        }
      });
    });
    document.querySelectorAll(".effect-option").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.effect === selected));
    });
    updateInGameSummary();
  }

  function dispatchComparisonPointer(rotator, nx, ny, leaving = false) {
    if (!rotator) return;
    if (leaving) {
      rotator.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false }));
      return;
    }
    const rect = rotator.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    rotator.dispatchEvent(new PointerEvent("pointermove", {
      clientX: rect.left + rect.width * nx,
      clientY: rect.top + rect.height * ny,
      pointerType: "mouse",
      bubbles: false,
    }));
  }

  function stopComparisonSweep() {
    compareSweepActive = false;
    if (compareSweepRaf) {
      cancelAnimationFrame(compareSweepRaf);
      compareSweepRaf = 0;
    }
    comparisonEntries.forEach((entries) => {
      entries.forEach((entry) => dispatchComparisonPointer(entry.rotator, 0.5, 0.5, true));
    });
    const sweepButton = byId("compareSweepButton");
    if (sweepButton) {
      sweepButton.setAttribute("aria-pressed", "false");
      sweepButton.textContent = "开启同步扫光";
    }
  }

  function startComparisonSweep() {
    compareSweepActive = true;
    const sweepButton = byId("compareSweepButton");
    if (sweepButton) {
      sweepButton.setAttribute("aria-pressed", "true");
      sweepButton.textContent = "停止同步扫光";
    }
    const tick = (now) => {
      if (!compareSweepActive) return;
      const t = now * 0.0018;
      const nx = 0.5 + Math.sin(t) * 0.38;
      const ny = 0.5 + Math.sin(t * 1.7 + 0.5) * 0.28;
      comparisonEntries.forEach((entries) => {
        entries.forEach((entry) => {
          if (entry.groupEl.dataset.hovered === "true") return;
          const rect = entry.rotator?.getBoundingClientRect();
          if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return;
          dispatchComparisonPointer(entry.rotator, nx, ny, false);
        });
      });
      compareSweepRaf = requestAnimationFrame(tick);
    };
    compareSweepRaf = requestAnimationFrame(tick);
  }

  function renderComparisonGroups() {
    if (!compareGroups) return;
    comparisonEntries.forEach((entries) => entries.forEach((entry) => entry.card?.destroy()));
    comparisonEntries.clear();
    compareGroups.replaceChildren();

    SIMILARITY_GROUPS.forEach((group, groupIndex) => {
      const box = document.createElement("article");
      box.className = "compare-group";
      box.dataset.groupId = group.id;

      const head = document.createElement("div");
      head.className = "compare-group-head";
      const meta = document.createElement("div");
      meta.className = "compare-group-meta";
      const title = document.createElement("h3");
      title.className = "compare-group-title";
      title.textContent = group.title;
      const levelBadge = document.createElement("span");
      levelBadge.className = `compare-badge compare-badge--${group.level}`;
      levelBadge.textContent = group.levelText;
      meta.append(title, levelBadge);
      const desc = document.createElement("p");
      desc.className = "compare-group-desc";
      desc.textContent = group.reason;
      head.append(meta, desc);

      const cardsWrap = document.createElement("div");
      cardsWrap.className = "compare-cards";
      const groupEntries = [];

      group.codes.forEach((code, itemIndex) => {
        const effect = EFFECTS.find((item) => item.code === code);
        if (!effect) return;
        const cardBox = document.createElement("div");
        cardBox.className = "compare-card";
        cardBox.dataset.effect = code;

        const stage = document.createElement("div");
        stage.className = "compare-stage";
        const preview = createCard(code, settingsByEffect[code], 201001 + (groupIndex * 11 + itemIndex) * 97, false);
        const rotator = preview.element.querySelector(".holo-card__rotator");
        stage.append(preview.element);

        const foot = document.createElement("div");
        foot.className = "compare-card-foot";
        const nameEl = document.createElement("div");
        nameEl.className = "compare-card-title";
        nameEl.textContent = effect.name;
        const codeEl = document.createElement("div");
        codeEl.className = "compare-card-code";
        codeEl.textContent = effect.publicCode;

        const tags = document.createElement("div");
        tags.className = "compare-card-tags";
        const editionBadge = document.createElement("span");
        editionBadge.className = "compare-badge compare-badge--edition";
        const originBadge = document.createElement("span");
        originBadge.className = `compare-badge ${APPROVED_BATCH_CODES.has(code) ? "compare-badge--approved" : ""}`.trim();
        originBadge.textContent = APPROVED_BATCH_CODES.has(code) ? "本批认可" : "既有实装";
        tags.append(editionBadge, originBadge);

        const controls = document.createElement("div");
        controls.className = "compare-card-controls";
        const keepLabel = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(selectionByEffect[code]?.inGame);
        checkbox.setAttribute("aria-label", `保留 ${effect.name} 在游戏中实装`);
        checkbox.addEventListener("change", () => setEffectInGame(code, checkbox.checked, "compare"));
        const keepText = document.createElement("span");
        keepText.textContent = "保留实装";
        keepLabel.append(checkbox, keepText);

        const focusBtn = document.createElement("button");
        focusBtn.type = "button";
        focusBtn.className = "compare-mini-btn";
        focusBtn.textContent = "调参";
        focusBtn.addEventListener("click", () => {
          if (recycledEffects.has(code)) setRecycledEffect(code, false);
          chooseEffect(code);
          const { top, bottom } = focusStage.getBoundingClientRect();
          if (top < 0 || bottom > window.innerHeight) focusStage.scrollIntoView({ block: "center" });
        });
        controls.append(keepLabel, focusBtn);

        foot.append(nameEl, codeEl, tags, controls);
        cardBox.append(stage, foot);
        cardsWrap.append(cardBox);

        const entry = { root: cardBox, card: preview, rotator, checkbox, editionBadge, originBadge, groupEl: box };
        groupEntries.push(entry);
        if (!comparisonEntries.has(code)) comparisonEntries.set(code, []);
        comparisonEntries.get(code).push(entry);

        if (rotator) {
          rotator.addEventListener("pointermove", (event) => {
            if (!event.isTrusted) return;
            box.dataset.hovered = "true";
            const rect = rotator.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
            groupEntries.forEach((other) => {
              if (other !== entry) dispatchComparisonPointer(other.rotator, nx, ny, false);
            });
          });
          rotator.addEventListener("pointerleave", (event) => {
            if (!event.isTrusted) return;
            box.dataset.hovered = "false";
            groupEntries.forEach((other) => {
              if (other !== entry) dispatchComparisonPointer(other.rotator, 0.5, 0.5, true);
            });
          });
        }
      });

      box.append(head, cardsWrap);
      compareGroups.append(box);
    });
    updateFocusLabels();
  }

  function rebuildFocusCard() {
    if (focusCard) focusCard.destroy();
    const index = EFFECTS.findIndex((effect) => effect.code === selected);
    focusCard = createCard(selected, currentSettings(), 201001 + index * 97);
    focusStage.replaceChildren(focusCard.element);
    updateFocusLabels();
  }

  function chooseEffect(code) {
    selected = code;
    renderControls();
    rebuildFocusCard();
  }

  function renderRecycleBin() {
    const list = byId("recycledEffects");
    const empty = byId("recycleEmpty");
    const recycled = EFFECTS.filter((effect) => recycledEffects.has(effect.code));
    byId("recycleCount").textContent = `${recycled.length} 款`;
    list.replaceChildren();
    list.hidden = recycled.length === 0;
    empty.hidden = recycled.length > 0;
    recycled.forEach((effect) => {
      const row = document.createElement("div");
      row.className = "recycle-item";
      const name = document.createElement("span");
      name.className = "recycle-item-name";
      name.textContent = effect.name;
      const restore = document.createElement("button");
      restore.className = "recycle-restore";
      restore.type = "button";
      restore.textContent = "恢复到效果列表";
      restore.addEventListener("click", () => setRecycledEffect(effect.code, false));
      row.append(name, restore);
      list.append(row);
    });
  }

  function setRecycledEffect(code, shouldRecycle) {
    const effect = EFFECTS.find((item) => item.code === code);
    if (!effect || recycledEffects.has(code) === shouldRecycle) return;
    if (shouldRecycle && activeEffects().length <= 1) {
      status.textContent = "至少保留一种样式在效果列表中；可以恢复其他样式后再移入。";
      return;
    }
    if (shouldRecycle) recycledEffects.add(code);
    else recycledEffects.delete(code);
    if (shouldRecycle && selected === code) selected = activeEffects()[0]?.code || "foil_flat";
    createGallery();
    renderControls();
    rebuildFocusCard();
    persist();
    status.textContent = shouldRecycle
      ? `「${effect.name}」已移入回收区，可随时恢复。`
      : `「${effect.name}」已恢复到效果列表。`;
  }

  function createGallery() {
    effectsGrid.querySelectorAll(".effect-item").forEach((item) => item._previewCard?.destroy());
    effectsGrid.replaceChildren();
    effectPicker.replaceChildren();
    const mainOptions = document.createElement("optgroup");
    mainOptions.label = "自研闪箔";
    const builtInOptions = document.createElement("optgroup");
    builtInOptions.label = "游戏内置";
    const extraOptions = document.createElement("optgroup");
    extraOptions.label = "补充候选";
    const referenceOptions = document.createElement("optgroup");
    referenceOptions.label = "纹理闪箔";
    const pokemonSwshOptions = document.createElement("optgroup");
    pokemonSwshOptions.label = "流光闪箔";
    const pokemon151Options = document.createElement("optgroup");
    pokemon151Options.label = "晶彩闪箔";
    const gridGroups = {
      custom: "自研闪箔",
      builtin: "游戏内置",
      extra: "补充候选",
      yugioh: "纹理闪箔",
      swsh: "流光闪箔",
      p151: "晶彩闪箔",
    };
    let lastGridGroup = "";
    activeEffects().forEach((effect, index) => {
      const group = effect.pokemonProject || (effect.reference ? "yugioh" : effect.builtIn ? "builtin" : effect.supplemental ? "extra" : "custom");
      if (group !== lastGridGroup) {
        const heading = document.createElement("div");
        heading.className = "effect-grid-heading";
        heading.textContent = gridGroups[group];
        effectsGrid.append(heading);
        lastGridGroup = group;
      }
      const optionGroup = group === "swsh" ? pokemonSwshOptions : group === "p151" ? pokemon151Options : group === "yugioh" ? referenceOptions : group === "builtin" ? builtInOptions : group === "extra" ? extraOptions : mainOptions;
      optionGroup.append(new Option(`${effect.name} · ${effect.publicCode}`, effect.code));
      const item = document.createElement("div");
      item.className = "effect-item";
      item.dataset.effect = effect.code;
      const button = document.createElement("button");
      button.className = "effect-option";
      button.type = "button";
      button.dataset.effect = effect.code;
      button.setAttribute("aria-pressed", String(effect.code === selected));
      button.setAttribute("aria-label", `选择${effect.name}效果`);

      const stage = document.createElement("div");
      stage.className = "mini-stage";
      const preview = createCard(effect.code, settingsByEffect[effect.code], 201001 + index * 97, true);
      item._previewCard = preview;
      stage.append(preview.element);

      const caption = document.createElement("div");
      caption.className = "option-caption";
      const name = document.createElement("span");
      name.className = "option-name";
      name.textContent = effect.name;
      caption.append(name);
      button.append(stage, caption);
      button.addEventListener("click", () => {
        chooseEffect(effect.code);
        const { top, bottom } = focusStage.getBoundingClientRect();
        if (top < 0 || bottom > window.innerHeight) focusStage.scrollIntoView({ block: "center" });
      });
      const selectionRow = document.createElement("div");
      selectionRow.className = "option-use";
      const useLabel = document.createElement("label");
      const useInput = document.createElement("input");
      useInput.type = "checkbox";
      useInput.className = "game-use";
      useInput.checked = selectionByEffect[effect.code].inGame;
      useInput.setAttribute("aria-label", `将${effect.name}标记为实装候选`);
      const useText = document.createElement("span");
      useText.textContent = "标记候选";
      const badge = document.createElement("span");
      badge.className = "game-tag";
      badge.textContent = effect.reference ? "开源参考" : effect.builtIn ? "游戏内置" : "实装候选";
      badge.hidden = !effect.reference && !effect.builtIn && !useInput.checked;
      useLabel.append(useInput, useText);
      useInput.addEventListener("change", () => setEffectInGame(effect.code, useInput.checked, "gallery"));
      const recycleButton = document.createElement("button");
      recycleButton.className = "recycle-toggle";
      recycleButton.type = "button";
      recycleButton.textContent = "移入";
      recycleButton.setAttribute("aria-label", `将${effect.name}移入回收区`);
      recycleButton.addEventListener("click", () => setRecycledEffect(effect.code, true));
      selectionRow.append(useLabel, badge, recycleButton);
      item.append(button, selectionRow);
      effectsGrid.append(item);
    });
    effectPicker.append(...[mainOptions, builtInOptions, extraOptions, referenceOptions, pokemonSwshOptions, pokemon151Options]
      .filter((group) => group.childElementCount > 0));
    renderRecycleBin();
  }

  function renderControls() {
    controlGroups.replaceChildren();
    const settings = currentSettings();
    const profile = PATTERN_PROFILES[selected];
    const isPokemonReference = Boolean(EFFECTS.find((item) => item.code === selected)?.pokemonProject);
    const visibleGroups = (isPokemonReference ? GROUPS.filter((group) => group.title === "动态") : GROUPS).map((group) => {
      if (group.title !== "纹理细节") return group;
      const fields = group.fields.flatMap((field) => {
        if (field.key === "patternDensity" || field.key === "patternSize") {
          if (!profile) return [];
          return [{ ...field, label: field.key === "patternDensity" ? profile.densityLabel : profile.sizeLabel }];
        }
        if (field.key === "lineAngle") return profile?.angle ? [{ ...field, label: profile.angleLabel || field.label }] : [];
        if (field.key === "lineSpace" || field.key === "glitterSize") return profile ? [] : [field];
        return [field];
      });
      return { ...group, fields };
    }).filter((group) => group.fields.length);
    visibleGroups.forEach((group) => {
      const fieldset = document.createElement("fieldset");
      const legend = document.createElement("legend");
      legend.textContent = group.title;
      fieldset.append(legend);

      group.fields.forEach((field) => {
        const row = document.createElement("div");
        row.className = "control";
        const label = document.createElement("label");
        label.htmlFor = `param-${field.key}`;
        label.textContent = field.label;
        const input = document.createElement("input");
        input.type = "range";
        input.id = `param-${field.key}`;
        input.min = String(field.min);
        input.max = String(field.max);
        input.step = String(field.step);
        input.value = String(settings[field.key]);
        input.disabled = selected === "foil_flat";
        const output = document.createElement("output");
        output.htmlFor = input.id;
        output.textContent = field.format(settings[field.key]);

        input.addEventListener("input", () => {
          const value = Number(input.value);
          settings[field.key] = value;
          output.textContent = field.format(value);
          persist();
          if (["brightness", "contrast", "saturate", "shineOpacity", "glareOpacity", "glitterSize", "lineSpace", "lineAngle", "patternDensity", "patternSize"].includes(field.key)) {
            const visual = makeVisual(settings);
            focusCard?.setVisual(visual);
            comparisonEntries.get(selected)?.forEach((entry) => entry.card?.setVisual(visual));
          } else {
            status.textContent = "松开滑块后，动态参数会应用到主预览。";
          }
        });
        input.addEventListener("change", () => {
          if (["maxTilt", "parallax", "glareRange", "showcaseIntensity", "showcaseSpeed"].includes(field.key)) rebuildFocusCard();
        });

        row.append(label, input, output);
        fieldset.append(row);
      });
      controlGroups.append(fieldset);
    });
    byId("autoDemo").checked = settings.autoDemo;
    byId("autoDemo").disabled = selected === "foil_flat";
  }

  function buildConfig() {
    const settings = currentSettings();
    return {
      effect: selected,
      physics: makePhysics(settings),
      visual: makeVisual(settings),
      showcase: makeShowcase(settings),
    };
  }

  function buildExportConfig() {
    const effects = Object.fromEntries(EFFECTS.map((effect) => {
      const settings = settingsByEffect[effect.code];
      const selection = selectionByEffect[effect.code];
      return [effect.code, {
        inGame: selection.inGame,
        edition: selection.edition,
        builtIn: Boolean(effect.builtIn),
        reference: Boolean(effect.reference),
        rarityBonus: bonusForEdition(selection.edition),
        params: { ...settings },
        physics: makePhysics(settings),
        visual: makeVisual(settings),
        showcase: makeShowcase(settings),
      }];
    }));
    return {
      schema: "nikke-card-foil-config",
      schemaVersion: 1,
      materialRevision: MATERIAL_REVISION,
      library: {
        name: "NIKKE Foil Materials", version: String(MATERIAL_REVISION), source: "local Canvas 2D material renderer",
        customEffects: EFFECTS.filter((effect) => !effect.builtIn).map((effect) => effect.code),
      },
      exportedAt: new Date().toISOString(),
      activeEffect: selected,
      recycledEffects: [...recycledEffects],
      rarityPolicy: {
        type: "foil-edition-additive",
        editionBonuses: { ...EDITION_BONUSES },
        maximumCardRarity: "UR",
        editionWeightScale: "level-base-rarity-weights",
        editionWeights: { ...GAME_FOIL_CONFIG.editionWeights },
      },
      selectedEffects: EFFECTS.filter((effect) => effects[effect.code].inGame).map((effect) => effect.code),
      builtInEffects: EFFECTS.filter((effect) => effect.builtIn).map((effect) => effect.code),
      effects,
    };
  }

  function downloadConfig() {
    const blob = new Blob([`${JSON.stringify(buildExportConfig(), null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nikke-foil-materials-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `已导出 ${EFFECTS.length} 种卡箔效果参数和候选标记。`;
  }

  async function importConfig(file) {
    let config;
    try {
      config = JSON.parse(await file.text());
      if (config?.schema !== "nikke-card-foil-config" || config.schemaVersion !== 1 || !config.effects || typeof config.effects !== "object") {
        throw new Error("JSON 格式或版本不受支持");
      }
      EFFECTS.forEach((effect) => {
        const incoming = config.effects[effect.code];
        if (!incoming || typeof incoming !== "object") return;
        const next = { ...baseSettingsFor(effect.code), ...(incoming.params || {}) };
        GROUPS.flatMap((group) => group.fields).forEach((field) => {
          const value = Number(next[field.key]);
          next[field.key] = Number.isFinite(value) ? Math.min(field.max, Math.max(field.min, value)) : DEFAULTS[field.key];
        });
        next.autoDemo = Boolean(next.autoDemo);
        applyMaterialDefaults(effect.code, next, config.materialRevision);
        settingsByEffect[effect.code] = next;
        selectionByEffect[effect.code] = {
          inGame: Boolean(incoming.inGame),
          edition: EDITIONS.includes(incoming.edition) ? incoming.edition : "I",
        };
      });
      if (Array.isArray(config.recycledEffects)) {
        recycledEffects.clear();
        config.recycledEffects.forEach((code) => {
          if (EFFECTS.some((effect) => effect.code === code)) recycledEffects.add(code);
        });
        if (recycledEffects.size >= EFFECTS.length) recycledEffects.delete("foil_flat");
      }
      if (activeEffects().some((effect) => effect.code === config.activeEffect)) selected = config.activeEffect;
      else if (!activeEffects().some((effect) => effect.code === selected)) selected = activeEffects()[0]?.code || "foil_flat";
      createGallery();
      renderComparisonGroups();
      renderControls();
      rebuildFocusCard();
      persist();
      status.textContent = "JSON 配置已导入并应用到预览器。";
    } catch (error) {
      status.textContent = `导入失败：${error.message || "请检查 JSON 文件"}`;
    }
  }

  async function copyConfig() {
    const text = JSON.stringify(buildConfig(), null, 2);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    status.textContent = "当前卡箔效果参数已复制。";
  }

  effectPicker.addEventListener("change", () => chooseEffect(effectPicker.value));

  byId("autoDemo").addEventListener("change", (event) => {
    currentSettings().autoDemo = event.target.checked;
    persist();
    rebuildFocusCard();
    status.textContent = event.target.checked ? "自动演示已开启。" : "自动演示已关闭。";
  });

  byId("includeInGame").addEventListener("change", (event) => {
    setEffectInGame(selected, event.target.checked, "focus");
  });

  byId("foilEdition").addEventListener("change", (event) => {
    selectionByEffect[selected].edition = EDITIONS.includes(event.target.value) ? event.target.value : "I";
    persist();
    updateFocusLabels();
    status.textContent = `闪箔等级已设为 ${selectionByEffect[selected].edition} 类；对应稀有度加成 +${bonusForEdition(selectionByEffect[selected].edition)}。`;
  });

  byId("resetButton").addEventListener("click", () => {
    settingsByEffect[selected] = baseSettingsFor(selected);
    renderControls();
    rebuildFocusCard();
    comparisonEntries.get(selected)?.forEach((entry) => entry.card?.setVisual(makeVisual(settingsByEffect[selected])));
    persist();
    status.textContent = "当前效果已恢复推荐参数。";
  });

  byId("compareSweepButton")?.addEventListener("click", () => {
    if (compareSweepActive) {
      stopComparisonSweep();
      status.textContent = "相似效果对照已停止同步扫光。";
    } else {
      if (compareCollapsed && compareGroups) {
        compareCollapsed = false;
        compareGroups.hidden = false;
        const toggleButton = byId("compareToggleButton");
        if (toggleButton) {
          toggleButton.setAttribute("aria-expanded", "true");
          toggleButton.textContent = "收起对照";
        }
      }
      startComparisonSweep();
      status.textContent = "已开启相似效果同步扫光，可逐组对比反光与纹理差异。";
    }
  });

  byId("compareToggleButton")?.addEventListener("click", () => {
    compareCollapsed = !compareCollapsed;
    if (compareGroups) compareGroups.hidden = compareCollapsed;
    const toggleButton = byId("compareToggleButton");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", String(!compareCollapsed));
      toggleButton.textContent = compareCollapsed ? "展开对照" : "收起对照";
    }
    if (compareCollapsed && compareSweepActive) stopComparisonSweep();
  });

  byId("compareExportButton")?.addEventListener("click", downloadConfig);

  byId("copyButton").addEventListener("click", copyConfig);
  byId("saveButton").addEventListener("click", () => {
    status.textContent = persist()
      ? "已保存所有效果参数、候选标记和当前效果；下次打开会恢复。"
      : "浏览器未允许本地保存，请使用“下载 JSON”保存配置文件。";
  });
  byId("exportButton").addEventListener("click", downloadConfig);
  byId("importFile").addEventListener("change", (event) => {
    const [file] = event.target.files || [];
    if (file) importConfig(file);
    event.target.value = "";
  });

  if (!window.NikkeHoloCards?.createHoloCard) {
    status.textContent = "本地效果库未加载。请确认 development/vendor/cards-css/browser.js 文件存在。";
    throw new Error("cards-css browser bundle is unavailable");
  }

  renderRarityPolicySummary();
  createGallery();
  renderComparisonGroups();
  renderControls();
  rebuildFocusCard();
  persist();
})();
