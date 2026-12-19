# Upstream source reference

- Project: https://github.com/Paper-Yuan/yugioh-ai-card-creator
- Source file: `src/web/public/js/card-renderer.js`
- Local source blob: `f019c7e6dc5dcc5e777a6e03168063348d770575`
- License: MIT; see the adjacent `LICENSE`.

The local renderer is preserved as a source reference. The rarity overlay logic is
in `CardRenderer.drawRareFoil()`; it loads raster layers from
`assets/yugioh/image/rare/` and applies `card.rareOpacity`. The repository's
asset notes distinguish the source-code license from third-party card materials,
so those texture images are not copied here.

The live effect study adds locally generated previews of the layering and foil
styles. They are visual studies, not the original YGOLD textures or exact
reproductions of official rarities.
