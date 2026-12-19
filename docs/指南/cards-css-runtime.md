# 游戏使用的 cards-css 浏览器版

游戏从 `prototype/vendor/cards-css-runtime/` 加载 `browser.js` 和 `browser.css`。分发时同时保留 `LICENSE`，其中包含上游 MIT 版权声明与许可文本。

上游为 [`@kongyo2/cards-css` 0.5.0](https://github.com/kongyo2/cards-css/tree/cd25c33682922c3af89b470a79dc2185597034ed)，锁定提交为 `cd25c33682922c3af89b470a79dc2185597034ed`。运行时使用上游 `src/index.ts` 和 `src/styles/index.css`，Web 入口全局名为 `NikkeHoloCards`。

常规游戏构建直接使用本目录已有发行文件。需要重建这些文件时，在上游锁定提交的独立检出目录运行 `npm ci`，再从游戏根目录运行：

```powershell
node development/scripts/rebuild-cards-css.mjs 'D:\开发\cards-css'
```

省略路径时，脚本使用`development/vendor/cards-css` 研究目录。现有发行文件使用上游锁文件安装的 esbuild 0.25.12 生成。
