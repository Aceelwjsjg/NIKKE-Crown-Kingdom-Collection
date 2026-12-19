# Pokémon 卡面 CSS 参考素材

本目录保存开包小游戏卡面效果研究器使用的上游 CSS、预览所需纹理和许可证副本。原始 CSS 按仓库相对路径存放；`pokemon-css-preview.css` 是为同时预览多种稀有度而生成的隔离版，逐个效果添加了选择器命名空间，并将纹理 URL 指向本地副本。

## 来源

- [simeydotme/pokemon-cards-css](https://github.com/simeydotme/pokemon-cards-css) — 上游目录 `public/css/` 中的 25 个样式文件；卡面 CSS 使用的本地纹理副本位于 `pokemon-cards-css/public/img/`。许可证副本：`pokemon-cards-css/LICENSE`。
- [simeydotme/pokemon-cards-151](https://github.com/simeydotme/pokemon-cards-151) — 上游目录 `public/css/` 中的 14 个样式文件；本地预览依赖的 151 纹理副本位于 `pokemon-cards-151/public/img/151/`，以及共用图片副本。许可证副本：`pokemon-cards-151/LICENSE`。

两个仓库的许可证均为 GPL-3.0；上游 README 中的纹理和图像来源说明也已原样保留。研究器仅加载卡面样式所需的 `cards.css`、`cards/base.css`、`cards/basic.css` 和各稀有度样式；站点级 `global.css` 已保留在原目录，但不加载进 NIKKE 研究器，以免改写其全站样式。

## 预览条目

共 31 项：SWSH 样式 21 项、Pokémon 151 样式 10 项。预览使用研究器现有的 NIKKE 卡图，鼠标倾斜和反光交互由现有卡片组件提供。上游 151 CSS 中引用但仓库未提供的 `/img/glitter.webp`，在集成版中回退到仓库内的 `glitter.png` 纹理。
