(() => {
  const config = {
    schema: "nikke-game-foil-rarity",
    revision: 10,
    editionBonuses: { I: 0, II: 0, III: 1, IV: 2, V: 3 },
    editionWeights: { I: 45, II: 25, III: 16, IV: 10, V: 4 },
    visualDefaults: { brightness: 1, contrast: 1, saturate: 1.045, shineOpacity: 0.27, glareOpacity: 0.195, glitterSize: 25, lineSpace: 5, lineAngle: 133, patternDensity: 1, patternSize: 1, imageFit: "contain" },
    physicsDefaults: { maxTilt: 3.9, parallax: 0.85, glareRange: 1 },
    materialSettings: {
      foil_flat: { shineOpacity: 0, glareOpacity: 0, maxTilt: 0, lineAngle: 0 },
      foil_silver_text: { shineOpacity: 0.98, glareOpacity: 0.34, glitterSize: 16, lineAngle: 0 },
      foil_gold_flash: { saturate: 2, shineOpacity: 0.71, glareOpacity: 0.75, glitterSize: 30, lineSpace: 5.2, lineAngle: 0 },
      foil_silver_shard: { shineOpacity: 0.72, glareOpacity: 0.22, glitterSize: 20, lineSpace: 3.4, lineAngle: 0 },
      foil_diagonal_shard: { brightness: 1.02, contrast: 1.04, saturate: 1.28, shineOpacity: 0.80, glareOpacity: 0.24, glitterSize: 20, lineSpace: 3.1, lineAngle: 135, patternDensity: 1.15, patternSize: 1.12 },
      foil_diagonal_shard_d: { brightness: 1.0, contrast: 1.08, saturate: 1.1, shineOpacity: 0.92, glareOpacity: 0.3, glitterSize: 20, lineSpace: 3.1, lineAngle: 45, patternDensity: 1, patternSize: 1 },
      foil_nikke: { shineOpacity: 0.65, glareOpacity: 0.22, glitterSize: 22, lineAngle: 0, patternDensity: 0.75, patternSize: 1.2 },
      foil_radial: { brightness: 1.26, contrast: 1.42, saturate: 1.85, shineOpacity: 0.56, glareOpacity: 0.89, lineAngle: 0, patternDensity: 0.9, patternSize: 1.2 },
      foil_latitude: { shineOpacity: 0.57, glareOpacity: 0.19, glitterSize: 22, lineSpace: 4, lineAngle: 0, patternDensity: 1.45, patternSize: 0.6 },
      holo: { saturate: 0.96, shineOpacity: 0.26, glitterSize: 27, lineSpace: 2.2 },
      glitter: { saturate: 1.45, shineOpacity: 0.38, glareOpacity: 0.14, parallax: 0.35 },
      cosmos: { saturate: 1, shineOpacity: 0.32, glareOpacity: 0.09, glitterSize: 70, lineSpace: 4.4, maxTilt: 3, parallax: 0.75, glareRange: 0.95 },
      rainbow: { brightness: 0.91, saturate: 1.24, shineOpacity: 0.26, glareOpacity: 0.19, maxTilt: 3, parallax: 0.75, glareRange: 0.95 },
      foil_ghost_white: { shineOpacity: 0.72, glareOpacity: 0.24, glitterSize: 22, lineAngle: 0, patternDensity: 1.15, patternSize: 1 },
      foil_ygo_ser: { shineOpacity: 0.72, glareOpacity: 0.26 },
      foil_ygo_ghost: { shineOpacity: 0.58, glareOpacity: 0.22 },
      pokemon_p151_ex_regular: { glareRange: 0 },
    },
    effects: [
      { code: "foil_flat", edition: "I", rarityBonus: 0, inGame: true },
      { code: "foil_silver_text", edition: "I", rarityBonus: 0, inGame: true },
      { code: "foil_gold_flash", edition: "I", rarityBonus: 0, inGame: true },
      { code: "foil_silver_shard", edition: "III", rarityBonus: 1, inGame: true },
      { code: "foil_nikke", edition: "II", rarityBonus: 0, inGame: true },
      { code: "foil_radial", edition: "III", rarityBonus: 1, inGame: true },
      { code: "foil_latitude", edition: "III", rarityBonus: 1, inGame: true },
      { code: "holo", edition: "I", rarityBonus: 0, inGame: true, builtIn: true },
      { code: "glitter", edition: "III", rarityBonus: 1, inGame: true, builtIn: true },
      { code: "cosmos", edition: "I", rarityBonus: 0, inGame: true, builtIn: true },
      { code: "rainbow", edition: "III", rarityBonus: 1, inGame: true, builtIn: true },
      { code: "foil_ghost_white", edition: "V", rarityBonus: 3, inGame: true },
      { code: "foil_ygo_ser", edition: "II", rarityBonus: 0, inGame: true },
      { code: "foil_ygo_ghost", edition: "I", rarityBonus: 0, inGame: true },
      { code: "pokemon_swsh_cosmos_holo", edition: "II", rarityBonus: 0, inGame: true },
      { code: "pokemon_swsh_rainbow_holo", edition: "IV", rarityBonus: 2, inGame: true },
      { code: "pokemon_swsh_shiny_v", edition: "IV", rarityBonus: 2, inGame: true },
      { code: "pokemon_swsh_trainer_full_art", edition: "I", rarityBonus: 0, inGame: true },
      { code: "pokemon_swsh_trainer_gallery_holo", edition: "V", rarityBonus: 3, inGame: true },
      { code: "pokemon_swsh_v_max", edition: "II", rarityBonus: 0, inGame: true },
      { code: "pokemon_swsh_v_star", edition: "IV", rarityBonus: 2, inGame: true },
      { code: "pokemon_p151_ex_regular", edition: "II", rarityBonus: 0, inGame: true },
      { code: "pokemon_p151_hyper_rare", edition: "IV", rarityBonus: 2, inGame: true },
      { code: "pokemon_p151_illustration_rare", edition: "III", rarityBonus: 1, inGame: true },
      { code: "foil_diagonal_shard", edition: "III", rarityBonus: 1, inGame: true },
      { code: "foil_diagonal_shard_d", edition: "III", rarityBonus: 1, inGame: true },
      { code: "pokemon_p151_reverse_holo", edition: "I", rarityBonus: 0, inGame: true }
    ],
    cgEffects: [
      { code: "foil_diagonal_shard_d", tier: 2, weight: 1 },
      { code: "pokemon_swsh_v_star", tier: 3, weight: 1 },
      { code: "foil_ghost_white", tier: 4, weight: 1 },
      { code: "pokemon_swsh_trainer_gallery_holo", tier: 4, weight: 1 },
    ],
    legacyCgEffects: []
  };
  // Display names come from the study registry; code remains the stable save identity.
  for (const effect of [...config.effects, ...config.cgEffects, ...config.legacyCgEffects]) {
    const name = window.NIKKE_FOIL_NAMES?.[effect.code];
    if (!name?.name || !/^[a-z][a-z0-9_]*$/.test(name.publicCode || '')) {
      throw new Error('Missing foil display name: ' + effect.code);
    }
    effect.label = name.name;
    effect.publicCode = name.publicCode;
  }
  window.NIKKE_CARD_FOIL_CONFIG = config;
})();
