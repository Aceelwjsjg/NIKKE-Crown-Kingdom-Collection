import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { registerCardNumbers } from '../scripts/card-uid-registry.mjs';

const root = new URL('../../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const section = name => read('development/src/sections/' + name + '.js');
const model = section('02-card-model').replace(/^\(\(\)=>\{\r?\n/, '');
const loadGame = (changeCatalog = '') => vm.runInNewContext([
  read('prototype/data/cards.js'), read('prototype/data/foils.js'), changeCatalog, model, section('03-card-catalog'),
  section('04-pack-definitions-and-draw'), section('04-economy-rules'),
  `let save;
  const trophyReady=false;
  const commitSave=fn=>{fn();return true;};
  const storeSave=()=>{};
  ({
    cardByUid, cardVariantsByArtwork, packArtworkPools, NIKKE_ARTWORKS, NIKKE_FINISHES, NIKKE_CG_FINISHES, PACK_KINDS, NIKKE_PACK_KEYS, NIKKE_PACK_SIZES, NIKKE_BY_CODE, foilNames: window.NIKKE_FOIL_NAMES, themeArtworks: window.NIKKE_CARD_DATA?.themeArtworks,
    packArtworkPools, packSlotWeights, packSlotOdds, packGuaranteeInfo, packPityProgress, variantPoolWeights,
    levelWeights, weightShares, drawPackCard, drawShopCard, advancePackPity, randomFor,
    UR_PITY_UNLOCK_LV, UR_PITY_CAP, hiddenTrophyHighRarityMultiplier, unlockMissingPortrait, coatMissingFoil, buyTargetedSsrPlus, targetedSsrPlusPool, settlePack, freshGameState, useSave: state=>{save=state;},
    rewardChestPack, levelPackReward, levelVoucherReward, artworkCopies, artworkSupportsBreakthrough, breakthroughInfo, marketPrice, MARKET_CARD_PRICES, COAT_FOIL_PRICES, MARKET_OTHER_PACK_PRICES, TARGETED_SSR_PLUS_COST, BATCH_OPEN_UNLOCK_LV
  });`
].join('\n'), { window: {}, document: { documentElement: { dataset: {} } } });
const {
  cardByUid, cardVariantsByArtwork, NIKKE_ARTWORKS, NIKKE_FINISHES, NIKKE_CG_FINISHES, PACK_KINDS, NIKKE_PACK_KEYS, NIKKE_PACK_SIZES, NIKKE_BY_CODE, foilNames, themeArtworks,
  packArtworkPools, packSlotWeights, packSlotOdds, packGuaranteeInfo, packPityProgress, variantPoolWeights,
  levelWeights, weightShares, drawPackCard, drawShopCard, advancePackPity, randomFor,
  UR_PITY_UNLOCK_LV, UR_PITY_CAP, hiddenTrophyHighRarityMultiplier, unlockMissingPortrait, coatMissingFoil, buyTargetedSsrPlus, targetedSsrPlusPool, settlePack, freshGameState, useSave,
  rewardChestPack, levelPackReward, levelVoucherReward, artworkCopies, artworkSupportsBreakthrough, breakthroughInfo, marketPrice, MARKET_CARD_PRICES, COAT_FOIL_PRICES, MARKET_OTHER_PACK_PRICES, TARGETED_SSR_PLUS_COST, BATCH_OPEN_UNLOCK_LV,
} = loadGame();
const rng = randomFor(20261203);
const approx = (observed, expected, tolerance = 1e-12) => assert.ok(Math.abs(observed - expected) <= tolerance, `${observed} vs. ${expected}`);
const save = {
  draws: 3, keys: [], level: { lv: 1, charge: 0 }, urPity: -1,
  pity: { off: true, boost: 0 }, pitySR: { off: true, boost: 0 },
};
useSave(save);

const characterArtworks = NIKKE_ARTWORKS.filter(art => !art.row.isIllustration);
const burstArtworks = characterArtworks.filter(art => art.family === 'burst');
const portraitArtworks = characterArtworks.filter(art => art.family === 'portrait');
const illustrationArtworks = NIKKE_ARTWORKS.filter(art => art.row.isIllustration);
const artForId = new Map(characterArtworks.map(art => [art.id, art]));
const albumGroupOf = id => artForId.get(id)?.albumGroup;
for (const id of ['C010_00', 'PORTRAIT_C010', 'PORTRAIT_C010_02', 'PORTRAIT_C010_03', 'PORTRAIT_C994']) {
  assert.equal(albumGroupOf(id), '极乐净土-拉毗', id);
}
for (const id of ['C016_00', 'PORTRAIT_C016', 'PORTRAIT_C016_03', 'PORTRAIT_C989']) {
  assert.equal(albumGroupOf(id), '极乐净土-拉毗：小红帽', id);
}
for (const id of ['C016_01', 'PORTRAIT_C016_01']) {
  assert.equal(albumGroupOf(id), '极乐净土-拉毗：小红帽：红色风情', id);
}
for (const id of ['C016_02', 'PORTRAIT_C016_02']) {
  assert.equal(albumGroupOf(id), '极乐净土-拉毗：小红帽：挚爱之红', id);
}
for (const id of ['C015_00', 'PORTRAIT_C015']) {
  assert.equal(albumGroupOf(id), '泰特拉-阿妮斯：闪耀夏日', id);
}
for (const id of ['PORTRAIT_C9021', 'PORTRAIT_C9021_01']) {
  assert.equal(albumGroupOf(id), '泰特拉-阿妮斯', id);
}
for (const id of ['PORTRAIT_C902', 'PORTRAIT_C902_01', 'PORTRAIT_C9023']) {
  assert.equal(albumGroupOf(id), '泰特拉-马士丁', id);
}
assert.equal(albumGroupOf('PORTRAIT_C9022'), '泰特拉-真·马士丁', 'Real Mustang stays separate');
assert.equal(artForId.get('PORTRAIT_C9023').albumCorporation, 'TETRA');
assert.equal(artForId.get('PORTRAIT_C9023').isPastForm, true);
assert.equal(artForId.get('PORTRAIT_C9023').isStoryNpc, true);
assert.equal(artForId.get('PORTRAIT_C994').isPastForm, true);
const groupIds = group => characterArtworks.filter(art => art.albumGroup === group).map(art => art.id).sort();
assert.equal(groupIds('泰特拉-阿妮斯：闪耀夏日').join(','), 'C015_00,PORTRAIT_C015', 'C015 is one album entry');
assert.equal(groupIds('极乐净土-拉毗：小红帽').join(','), ['C016_00', 'PORTRAIT_C016', 'PORTRAIT_C016_03', 'PORTRAIT_C989'].sort().join(','), 'Red Hood one album entry');
assert.equal(artForId.get('C015_00').displayName, '阿妮斯：闪耀夏日');
assert.equal(artForId.get('C015_00').displayNameEn, 'Anis: Sparkling Summer');
assert.equal(artForId.get('C015_00').albumCorporation, 'TETRA');
assert.equal(artForId.get('PORTRAIT_C989').displayName, '拉毗：小红帽（黑历史）');
assert.equal(artForId.get('PORTRAIT_C994').displayName, 'RR-15436?');
assert.equal(artForId.get('PORTRAIT_C263').displayName, '茵迪维利亚');
assert.equal(artForId.get('PORTRAIT_C9021').displayName, '阿妮斯（人类）');
assert.equal(artForId.get('PORTRAIT_C9021_01').displayName, '阿妮斯（偶像时期）');
for (const art of burstArtworks) {
  assert.equal(art.baseTier, 2, art.id);
  assert.equal(art.maxTier, art.advanced ? 4 : 3, art.id);
}
assert.equal(NIKKE_FINISHES.length, 27);
assert.equal(new Set(NIKKE_FINISHES.map(finish => finish.publicCode)).size, NIKKE_FINISHES.length);
for (const finish of [...NIKKE_FINISHES, ...NIKKE_CG_FINISHES]) {
  assert.equal(finish.label, foilNames[finish.code].name, finish.code);
  assert.equal(finish.publicCode, foilNames[finish.code].publicCode, finish.code);
  assert.match(finish.publicCode, /^[a-z][a-z0-9_]*$/);
  assert.doesNotMatch(`${finish.label} ${finish.publicCode}`, /pokemon|pokémon|yugioh|游戏王|swsh|151/i);
}
const editionCounts = NIKKE_FINISHES.reduce((acc, finish) => {
  acc[finish.edition] = (acc[finish.edition] || 0) + 1;
  return acc;
}, {});
assert.deepEqual(editionCounts, { I: 8, II: 5, III: 8, IV: 4, V: 2 });
for (const [code, edition] of [
  ['foil_radial', 'III'], ['foil_latitude', 'III'],
  ['foil_diagonal_shard', 'III'], ['cosmos', 'I'],
  ['pokemon_swsh_cosmos_holo', 'II'],
]) assert.equal(NIKKE_FINISHES.find(finish => finish.code === code)?.edition, edition, code);
assert.equal(NIKKE_FINISHES.some(finish => finish.code === 'pokemon_p151_poke_ball_holo'), false);
for (const code of ['foil_radial', 'foil_latitude', 'foil_diagonal_shard']) {
  assert.equal(cardByUid.get(JSON.stringify(['C043_00', code])).tier, 2, code);
  assert.equal(cardByUid.get(JSON.stringify(['C260_00', code])).tier, 2, code);
}
assert.equal(cardByUid.get(JSON.stringify(['C043_00', 'cosmos'])).tier, 2);
assert.equal(cardByUid.get(JSON.stringify(['C260_00', 'cosmos'])).tier, 2);
assert.equal(NIKKE_CG_FINISHES.length, 4);
const editionWeights = { I: 45, II: 25, III: 16, IV: 10, V: 4 };
for (const finish of NIKKE_FINISHES) approx(finish.weight, editionWeights[finish.edition] / editionCounts[finish.edition]);
const urCodes = ['foil_ghost_white', 'pokemon_swsh_trainer_gallery_holo'].sort();
assert.deepEqual(Array.from(NIKKE_FINISHES.filter(finish => finish.edition === 'V'), finish => finish.code).sort(), urCodes);
assert.deepEqual(Array.from(NIKKE_CG_FINISHES.filter(finish => finish.cgTier === 4), finish => finish.code).sort(), urCodes);
assert.equal(cardByUid.size,
  burstArtworks.length * NIKKE_FINISHES.length +
  portraitArtworks.reduce((sum, art) => sum + art.allowedFinishes.length + art.retiredFinishes.length + (art.hiddenFinishes?.length ?? 0), 0) +
  illustrationArtworks.reduce((sum, art) => sum + art.allowedFinishes.length + art.retiredFinishes.length, 0));
const displayNumbers = [...cardByUid.values()].map(card => card.publicUid);
assert.equal(new Set(displayNumbers).size, cardByUid.size);
assert.ok(displayNumbers.every(uid => Number.isSafeInteger(uid) && uid >= 0));
const historicallyColliding = [['C017_00', 'foil_latitude'], ['C113_00', 'rainbow']];
assert.equal(cardByUid.get(JSON.stringify(historicallyColliding[0])).publicUid, 828398);
assert.notEqual(cardByUid.get(JSON.stringify(historicallyColliding[1])).publicUid, 828398);
const numbers = {};
registerCardNumbers(historicallyColliding, numbers);
const before = structuredClone(numbers);
const newPair = ['C010_99', 'foil_test_extra'];
assert.equal(registerCardNumbers([newPair, ...historicallyColliding.toReversed()], numbers), 1);
for (const [artwork, finish] of historicallyColliding) assert.equal(numbers[artwork][finish], before[artwork][finish]);
assert.throws(() => registerCardNumbers([newPair], numbers), /请标记退役/);
assert.throws(() => registerCardNumbers(historicallyColliding, { A: { a: 1, b: 1 } }), /无效或重复/);
for (const art of illustrationArtworks) {
  const variants = cardVariantsByArtwork.get(art.id);
  assert.equal(variants.length, art.allowedFinishes.length + art.retiredFinishes.length, art.id);
  // 插画只保留自己卡池档位里的 CG 闪箔；档位写 UR 就只有 2 款。
  for (const { card } of variants) {
    const finish = NIKKE_CG_FINISHES.find(item => item.code === card.finishCode);
    assert.equal(card.tier, finish.cgTier, card.key);
    assert.equal(card.legacyFace, !art.allowedFinishes.includes(card.finishCode), card.key);
    if (art.allowedFinishes.includes(card.finishCode)) assert.ok(art.row.allowedTiers.includes(finish.cgTier), art.id);
  }
}
const customCg = illustrationArtworks.find(art => art.row.allowedTiers.includes(4));
assert.ok(customCg && customCg.row.corporation?.code === 'ILLUSTRATION', 'CG UR is configured per illustration, not by Pilgrim');
assert.ok(cardVariantsByArtwork.get(customCg.id).some(({ card }) => card.tier === 4));
for (const art of burstArtworks) {
  const variants = cardVariantsByArtwork.get(art.id);
  assert.equal(variants.length, NIKKE_FINISHES.length);
  for (const { card, finish } of variants) {
    if (!art.allowedFinishes.includes(finish.code)) {
      assert.equal(card.tier, Math.min(art.maxTier, art.baseTier + finish.bonus), card.key);
    } else {
      const expected = finish.edition === 'III' ? 2 : finish.edition === 'IV' ? 3 :
        (finish.edition === 'V' ? (art.advanced ? 4 : 3) : art.baseTier);
      assert.equal(card.tier, expected, card.key);
    }
  }
}
const boundBursts = new Set();
for (const art of portraitArtworks) {
  if (art.category === 'other') {
    assert.ok(art.file && !art.retired, art.id);
    assert.equal(art.burstArtworkId, undefined, art.id);
    assert.ok(!burstArtworks.some(burst => burst.row.characterCode === art.row.characterCode), art.id);
  } else if (art.file) {
    if (art.burstArtworkId) {
      const burst = artForId.get(art.burstArtworkId);
      assert.equal(burst?.family, 'burst', art.id);
      assert.equal(burst.row.characterCode, art.row.characterCode, art.id);
      assert.ok([burst.id, burst.id.replace(/_00$/, '')].includes(art.sourceArtworkId), art.id);
      assert.ok(!boundBursts.has(burst.id), burst.id);
      boundBursts.add(burst.id);
    } else {
      // Extra skins share their character's burst but are not one-to-one bound.
      assert.ok(burstArtworks.some(burst => burst.row.characterCode === art.row.characterCode), art.id);
    }
  } else {
    assert.ok(art.retired, art.id);
    assert.equal(art.burstArtworkId, undefined, art.id);
  }
  const variants = cardVariantsByArtwork.get(art.id);
  assert.equal(variants.length, art.allowedFinishes.length + art.retiredFinishes.length + (art.hiddenFinishes?.length ?? 0), art.id);
  if (art.rarityTier !== undefined) {
    // 定档 = 定闪箔池：N2 / R11 / SR8 / SSR4 / UR2。
    assert.equal(art.allowedFinishes.length, [2, 11, 8, 4, 2][art.rarityTier], art.id);
    assert.ok(art.allowedFinishes.every(code => cardByUid.get(JSON.stringify([art.id, code])).tier === art.rarityTier), art.id);
  } else {
    // 未定档：普通角色 N+R 共 13 款；特殊角色起点为 R，只剩 11 款（平卡/银字转为隐藏款式）。
    const band = NIKKE_FINISHES.filter(finish => ['I', 'II'].includes(finish.edition));
    const expectedBand = art.advanced
      ? band.filter(finish => !['foil_flat', 'foil_silver_text'].includes(finish.code)) : band;
    assert.deepEqual([...art.allowedFinishes].sort(), Array.from(expectedBand, finish => finish.code).sort(), art.id);
    if (art.advanced) {
      assert.deepEqual([...(art.hiddenFinishes ?? [])].sort(), ['foil_flat', 'foil_silver_text'], art.id);
    }
  }
  for (const { card, finish } of variants) {
    const expected = art.rarityTier ?? (art.allowedFinishes.includes(finish.code) ? art.tierByFinish?.[finish.code] : undefined)
      ?? (art.advanced ? 1 : (finish.code === 'foil_flat' || finish.code === 'foil_silver_text' ? 0 : 1));
    assert.equal(card.tier, expected, card.key);
  }
}
assert.ok(boundBursts.size > 0);
const others = portraitArtworks.filter(art => art.category === 'other');
assert.ok(others.length > 0);
for (const key of NIKKE_PACK_KEYS) {
  for (let tier = 0; tier < 5; tier++) {
    for (const [, {group}] of variantPoolWeights({poolKey: key}, tier)) {
      for (const {card} of group.entries) {
        const other = artForId.get(card.artworkId)?.category === 'other';
        if (key === 'other') assert.ok(other, card.key);
        else if (key !== 'base') assert.ok(!other, card.key);
      }
    }
    for (const [, {group}] of variantPoolWeights({poolKey: 'baseWithoutOther'}, tier)) {
      assert.ok(group.entries.every(({card}) => artForId.get(card.artworkId)?.category !== 'other'));
    }
  }
}
for (const art of others) {
  assert.ok(cardVariantsByArtwork.get(art.id).every(({card}) =>
    art.rarityTier !== undefined || art.tierByFinish[card.finishCode] !== undefined || card.tier <= 1), art.id);
}
const otherExample = others.find(art => art.allowedFinishes.includes('foil_flat')) ?? others[0];
const configured = loadGame(`
  const other = window.NIKKE_CARD_DATA.characters.flatMap(row => row.portraitArtwork?.files || [])
    .find(art => art.artworkId === ${JSON.stringify(otherExample.id)});
  delete other.rarityTier;
  other.tierByFinish = { foil_flat: 2 };
`);
assert.equal(configured.cardByUid.get(JSON.stringify([otherExample.id, 'foil_flat'])).tier, 2);
assert.equal(configured.cardByUid.get(JSON.stringify([otherExample.id, 'foil_flat'])).publicUid,
  cardByUid.get(JSON.stringify([otherExample.id, 'foil_flat'])).publicUid);
let characterUrCount = 0;
for (const card of cardByUid.values()) {
  assert.equal(cardByUid.get(JSON.stringify([card.artworkId, card.finishCode])), card);
  assert.ok(Number.isInteger(card.tier) && card.tier >= 0 && card.tier <= 4);
  const isIll = !!NIKKE_BY_CODE.get(card.nikkeCode).isIllustration;
  if (!isIll) {
    const art = artForId.get(card.artworkId);
    if (card.tier === 4) {
      if (art.rarityTier === 4 || (art.category === 'other' && art.tierByFinish?.[card.finishCode] === 4)) {
        assert.equal(art.family, 'portrait', card.key);
      } else {
        assert.ok(['foil_ghost_white', 'pokemon_swsh_trainer_gallery_holo'].includes(card.finishCode), card.key);
        assert.equal(art.advanced, true, card.key);
        assert.equal(art.baseTier, 2, card.key);
        characterUrCount++;
      }
    }
    if (card.tier === 3 && art.family === 'burst') {
      assert.ok(['pokemon_swsh_rainbow_holo', 'pokemon_swsh_shiny_v', 'pokemon_swsh_v_star', 'pokemon_p151_hyper_rare', 'foil_ghost_white', 'pokemon_swsh_trainer_gallery_holo'].includes(card.finishCode), card.key);
    }
  }
}
assert.equal(characterUrCount, burstArtworks.filter(art => art.advanced).length * 2);
for (const id of ['C016_00', 'C043_02', 'C260_00']) {
  assert.equal(cardByUid.get(JSON.stringify([id, 'foil_ghost_white'])).tier, 4, id);
  assert.equal(cardByUid.get(JSON.stringify([id, 'pokemon_swsh_trainer_gallery_holo'])).tier, 4, id);
}
assert.equal(cardByUid.get(JSON.stringify(['C043_00', 'foil_ghost_white'])).tier, 3);
assert.equal(cardByUid.get(JSON.stringify(['C043_00', 'pokemon_swsh_trainer_gallery_holo'])).tier, 3);
for (const id of ['PORTRAIT_C016', 'PORTRAIT_C043_02', 'PORTRAIT_C260']) {
  assert.equal(cardByUid.get(JSON.stringify([id, 'foil_flat'])).tier, 1, id);
  assert.equal(cardByUid.get(JSON.stringify([id, 'foil_silver_text'])).tier, 1, id);
}
assert.equal(cardByUid.get(JSON.stringify(['PORTRAIT_C043', 'foil_flat'])).tier, 0);
assert.equal(cardByUid.get(JSON.stringify(['PORTRAIT_C043', 'foil_silver_text'])).tier, 0);
assert.equal(cardByUid.get(JSON.stringify(['C260_00', 'pokemon_swsh_v_star'])).tier, 3);
assert.equal(cardByUid.get(JSON.stringify(['C260_00', 'pokemon_swsh_trainer_gallery_holo'])).tier, 4);
assert.equal(cardByUid.get(JSON.stringify(['C260_00', 'foil_ghost_white'])).tier, 4);
assert.equal(cardByUid.get(JSON.stringify(['C260_00', 'foil_diagonal_shard'])).tier, 2);
for (const art of illustrationArtworks) assert.equal(cardByUid.has(JSON.stringify([art.id, 'foil_diagonal_shard'])), false);
assert.equal(packGuaranteeInfo('base:5', 40).ssrChance, 0);
approx(packGuaranteeInfo('base:5', 60).ssrChance, .175, 1e-9);
approx(packGuaranteeInfo('base:5', 80).ssrChance, .35, 1e-9);
assert.equal(packGuaranteeInfo('base:5', 80).minimumTier, 2);
approx(packGuaranteeInfo('base:5', 120).ssrChance, .35, 1e-9);
assert.equal(packGuaranteeInfo('base:3', 80), null);
assert.deepEqual(Array.from(weightShares(levelWeights(1))).map(p => Math.round(p * 1e7)), [7500000, 2000000, 420000, 70000, 10000]);
for (const [tier, chance] of weightShares(levelWeights(30)).entries()) {
  approx(chance, [.6303720, .2672242, .0808942, .0181809, .0033287][tier], 5e-7);
}
for (const [tier, chance] of weightShares(levelWeights(100)).entries()) {
  approx(chance, [580, 290, 100, 25, 5][tier] / 1000);
}

// A single artwork must not swallow a pack. 多万 (C939) once held ~23% of every base-pack card because its
// 13 finishes were all pinned to N, which left it alone in the N / edition-II class and handed it that class.
// It now keeps the two basic N foils and moves the other 11 to R, like an ordinary portrait.
assert.equal(cardByUid.get(JSON.stringify(['PORTRAIT_C939', 'foil_flat'])).tier, 0);
assert.equal(cardByUid.get(JSON.stringify(['PORTRAIT_C939', 'foil_silver_text'])).tier, 0, 'C939 basic foils are N');
const artworkChances = key => {
  const out = new Map();
  for (const [slot] of packSlotOdds(key).entries()) {
    const state = packSlotWeights(key, packPityProgress(), slot), shares = weightShares(state.weights);
    for (const [tier, share] of shares.entries()) {
      const options = variantPoolWeights(state, tier);
      if (!options.length) continue;
      const optionTotal = options.reduce((sum, [weight]) => sum + weight, 0);
      for (const [weight, option] of options) {
        for (const entry of option.group.entries) {
          const chance = share * (weight / optionTotal) * (entry.weight / option.group.total);
          out.set(entry.card.artworkId, Math.max(out.get(entry.card.artworkId) ?? 0, chance));
        }
      }
    }
  }
  return out;
};
for (const key of ['base:5', 'other:5']) {
  for (const lv of [1, 40, 100]) {
    save.level.lv = lv;
    const [worstId, worstChance] = [...artworkChances(key).entries()].sort((a, b) => b[1] - a[1])[0];
    assert.ok(worstChance <= 0.02, `${key} lv${lv}: ${worstId} holds ${(worstChance * 100).toFixed(1)}% of a card`);
  }
}

for (const lv of [1, 40, 60, 80, 100, 500]) {
  save.level.lv = lv;
  for (const kind of NIKKE_PACK_KEYS) {
    for (const size of NIKKE_PACK_SIZES) {
      const key = `${kind}:${size}`, odds = packSlotOdds(key);
      const guarantee = packGuaranteeInfo(key, lv);
      assert.equal(odds.length, size);
      for (const [slot, probabilities] of odds.entries()) {
        approx(probabilities.reduce((sum, chance) => sum + chance, 0), 1);
        const state = packSlotWeights(key, packPityProgress(), slot);
        for (const [tier, weight] of state.weights.entries()) {
          if (weight > 0) assert.ok(variantPoolWeights(state, tier).length, `${key} slot ${slot} tier ${tier}`);
        }
        const card = drawPackCard(key, packPityProgress(), slot, rng);
        assert.equal(cardByUid.get(card.key), card);
        const theme = PACK_KINDS[kind];
        if (theme.nikkeFilter && (!theme.themeEnding || slot === size - 1)) {
          const { field, code } = theme.nikkeFilter;
          if (field === 'themeArtwork') {
            assert.ok(themeArtworks[code].includes(card.artworkId), `${kind} card ${card.artworkId}`);
          } else {
            assert.ok(NIKKE_BY_CODE.get(card.nikkeCode).tags[field].includes(code));
          }
        }
        if (slot === guarantee?.slot) {
          assert.ok(card.tier >= guarantee.minimumTier);
          assert.ok(probabilities.slice(0, guarantee.minimumTier).every(p => p === 0));
        }
      }
      if (size === 5 && kind !== 'other' && kind !== 'ssr_plus' && kind !== 'ur') {
        const first = weightShares(packSlotWeights(key, packPityProgress(), 0).weights);
        const last = packSlotWeights(key, packPityProgress(), 4);
        approx(weightShares(last.weights)[4], variantPoolWeights(last, 4).length ? first[4] : 0);
      }
    }
  }

  const state = packSlotWeights('base:1', packPityProgress(), 0);
  const shares = weightShares(levelWeights(lv));
  const standard = packSlotOdds('base:1')[0], themed = packSlotOdds('pilgrim:1')[0];
  for (const [tier, chance] of shares.entries()) approx(standard[tier], chance);
  approx(themed[2], shares[0] + shares[1] + shares[2]);
  approx(themed[3], shares[3]);
  approx(themed[4], shares[4]);
  const oneCardOdds = new Map();
  for (const [tier, chance] of shares.entries()) {
    const options = variantPoolWeights(state, tier);
    const total = options.reduce((sum, [weight]) => sum + weight, 0);
    const cgWeight = options.find(([, group]) => group.isCg)?.[0] ?? 0;
    approx(cgWeight / total, [0, 0, .25, .30, .30][tier]);
    for (const [weight, { group }] of options) {
      let lower = 0;
      for (const { card, limit } of group.entries) {
        if (card.family === 'portrait') assert.ok(!artForId.get(card.artworkId).retired, card.key);
        const share = chance * weight / total * (limit - lower) / group.total;
        oneCardOdds.set(card.key, (oneCardOdds.get(card.key) ?? 0) + share);
        lower = limit;
      }
    }
  }
  approx([...oneCardOdds.values()].reduce((sum, chance) => sum + chance, 0), 1);
  const staticOneCardOdds = new Map();
  for (const [tier, chance] of shares.entries()) {
    const options = packArtworkPools.get(state.poolKey)?.[tier] || [];
    const total = options.reduce((sum, [weight]) => sum + weight, 0);
    for (const [weight, { group }] of options) {
      for (const entry of group.entries) {
        staticOneCardOdds.set(entry.card.key, (staticOneCardOdds.get(entry.card.key) ?? 0) + chance * weight / total * entry.weight / group.total);
      }
    }
  }
  for (const art of illustrationArtworks) {
    const cgVariants = cardVariantsByArtwork.get(art.id);
    for (const { card } of cgVariants) {
      const eligible = !art.retired && art.row.allowedTiers.includes(card.tier) && art.row.baseTier <= card.tier;
      assert.equal((oneCardOdds.get(card.key) ?? 0) > 0, eligible, `CG card eligibility: ${card.key}`);
    }
    const ghostOdds = oneCardOdds.get(JSON.stringify([art.id, 'foil_ghost_white'])) ?? 0;
    const trainerOdds = oneCardOdds.get(JSON.stringify([art.id, 'pokemon_swsh_trainer_gallery_holo'])) ?? 0;
    approx(ghostOdds, trainerOdds);
  }
  const c260Ghost = oneCardOdds.get(JSON.stringify(['C260_00', 'foil_ghost_white']));
  const c260Trainer = oneCardOdds.get(JSON.stringify(['C260_00', 'pokemon_swsh_trainer_gallery_holo']));
  approx(c260Ghost, c260Trainer);
  const sumCharacterUrOdds = code => {
    // 用未过滤锁定角色的静态池权重比较角色投入：隐藏角色在空存档下不进池，会把真实权重抹成 0。
    let total = 0;
    for (const [key, share] of staticOneCardOdds) {
      const card = cardByUid.get(key);
      if (card?.nikkeCode === code && card.tier === 4) total += share;
    }
    return total;
  };
  approx(sumCharacterUrOdds('C016'), sumCharacterUrOdds('C260'), 1e-12);
  approx(sumCharacterUrOdds('C043') / sumCharacterUrOdds('C016'), 4, 1e-12);
  const portraitGold = oneCardOdds.get(JSON.stringify(['PORTRAIT_C010', 'foil_gold_flash']));
  const portraitSer = oneCardOdds.get(JSON.stringify(['PORTRAIT_C010', 'foil_ygo_ser']));
  approx(portraitGold / portraitSer, 1.5, 1e-9);
  const shopOdds = new Map();
  for (const [tier, chance] of shares.entries()) {
    const options = variantPoolWeights({poolKey: 'baseWithoutOther'}, tier);
    const total = options.reduce((sum, [weight]) => sum + weight, 0);
    for (const [weight, {group}] of options) {
      for (const entry of group.entries) {
        const share = chance * weight / total * entry.weight / group.total;
        shopOdds.set(entry.card.key, (shopOdds.get(entry.card.key) ?? 0) + share);
      }
    }
  }
  approx([...shopOdds.values()].reduce((sum, chance) => sum + chance, 0), 1);
  for (let sample = 0; sample < 300; sample++) {
    const { card, probability } = drawShopCard(lv, rng);
    assert.ok(artForId.get(card.artworkId)?.category !== 'other');
    approx(shopOdds.get(card.key), probability);
  }
}

save.level.lv = UR_PITY_UNLOCK_LV;
save.urPity = UR_PITY_CAP;
{
  const progress = packPityProgress();
  const urCard = drawPackCard('base:1', progress, 0, rng);
  assert.equal(urCard.tier, 4);
  advancePackPity(progress, urCard.tier);
  assert.equal(progress.urPity, 0);
}
save.level.lv = 100;
save.urPity = UR_PITY_CAP;
for (const kind of NIKKE_PACK_KEYS) {
  const key = kind + ':5', progress = packPityProgress(), slot = packSlotWeights(key, progress, 4);
  if (kind === 'other') {
    assert.equal(packGuaranteeInfo(key, 100), null);
    if (variantPoolWeights({ poolKey: 'other' }, 4).length) {
      assert.equal(drawPackCard(key, progress, 4, rng).tier, 4);
    } else {
      assert.ok(drawPackCard(key, progress, 4, rng).tier <= 1);
      assert.equal(slot.weights.slice(2).reduce((sum, weight) => sum + weight, 0), 0);
    }
    continue;
  }
  const expected = variantPoolWeights({ poolKey: kind }, 4).length ? 4 : 3;
  assert.equal(drawPackCard(key, progress, 4, rng).tier, expected);
  if (expected === 3) {
    const capped = packSlotWeights(kind + ':1', progress, 0);
    const natural = packSlotWeights(kind + ':1', { ...progress, urPity: 0 }, 0);
    assert.deepEqual(capped.weights, natural.weights);
    assert.equal(capped.weights[4], 0);
    advancePackPity(progress, 3);
    assert.equal(progress.urPity, UR_PITY_CAP);
    const urCard = drawPackCard('base:1', progress, 0, rng);
    assert.equal(urCard.tier, 4);
    advancePackPity(progress, urCard.tier);
    assert.equal(progress.urPity, 0);
  }
}
save.urPity = 0;
// Unlocked hidden achievements permanently increase high-rarity (SR/SSR/UR) weights.
const normalShares = weightShares(packSlotWeights('base:1', { lv: 30, urPity: 0, hiddenBonus: 1 }, 0).weights);
const boostedShares = weightShares(packSlotWeights('base:1', { lv: 30, urPity: 0, hiddenBonus: 1.25 }, 0).weights);
assert.ok(boostedShares[2] > normalShares[2] * 1.15);
assert.ok(boostedShares[3] > normalShares[3] * 1.15);
save.level.lv = 100;
const slot = packSlotWeights('base:5', packPityProgress(), 4);
const theory = weightShares(slot.weights), counts = Array(5).fill(0), attempts = 100_000;
for (let i = 0; i < attempts; i++) counts[drawPackCard('base:5', packPityProgress(), 4, rng).tier]++;
for (const [tier, chance] of theory.entries()) {
  const uncertainty = 5 * Math.sqrt(chance * (1 - chance) / attempts);
  approx(counts[tier] / attempts, chance, uncertainty);
}

const changed = loadGame(`
  const fx = window.NIKKE_CARD_FOIL_CONFIG.effects;
  fx.push({ ...fx.find(effect => effect.code === 'foil_gold_flash'), code: 'foil_test_extra' });
  const config = window.NIKKE_CARD_FOIL_CONFIG;
  config.effects = fx.filter(effect => effect.edition !== 'II' && effect.code !== 'foil_diagonal_shard');
  const row = window.NIKKE_CARD_DATA.characters.find(row => row.characterCode === 'C010');
  row.artwork.files.push('test_c010_99.webp');
  window.NIKKE_CARD_DATA.retiredArtworkIds.push('C010_00');
`);
changed.useSave(save);
assert.ok(changed.cardByUid.has(JSON.stringify(['C010_99', 'foil_test_extra'])));
assert.deepEqual(JSON.stringify(changed.NIKKE_CG_FINISHES), JSON.stringify(NIKKE_CG_FINISHES));
for (const key of ['base:1', 'pilgrim:5', 'bunny:5']) {
  assert.deepEqual(JSON.stringify(changed.packSlotOdds(key)), JSON.stringify(packSlotOdds(key)));
}
for (const [key, card] of cardByUid) {
  if (!changed.cardByUid.has(key)) continue;
  assert.equal(changed.cardByUid.get(key).tier, card.tier);
  assert.equal(changed.cardByUid.get(key).publicUid, card.publicUid);
}
assert.ok(changed.cardByUid.has(JSON.stringify(['C010_00', 'foil_flat'])));
for (let tier = 0; tier < 5; tier++) {
  for (const [, { group }] of changed.variantPoolWeights({poolKey: 'base'}, tier)) {
    assert.ok(group.entries.every(({ card }) => card.artworkId !== 'C010_00'));
  }
}
// Verify hidden achievement high-rarity multiplier soft-caps at +50% (1.5x).
const allHiddenIds = Object.fromEntries(
  ['hidden_andersen','hidden_ceos','hidden_pretty','hidden_enikk','hidden_unlock_c016','hidden_unlock_c017','hidden_unlock_c018','hidden_unlock_c019','hidden_goddess','hidden_old_tales','apple_tree'].map(id => [id, 1])
);
save.trophy = { seen: allHiddenIds, n: {}, kinds: [], day: '' };
assert.equal(hiddenTrophyHighRarityMultiplier(), 1.5, 'hidden achievement bonus caps at +50%');
// Verify P2-2 portrait unlock (requires SR+ in group, deducts vouchers, no XP) & P2-4 targeted 300-voucher SSR+.
save.keys = [];
save.wallet = 50;
save.level = { lv: 10, charge: 3, tints: [] };
assert.equal(unlockMissingPortrait('PORTRAIT_C010'), 'stale', 'cannot unlock portrait without SR+');
save.keys.push(JSON.stringify(['C010_00', 'foil_silver_shard']));
assert.equal(unlockMissingPortrait('PORTRAIT_C010'), 'unlocked', 'unlocks portrait after SR+');
assert.equal(save.wallet, 42, 'deducts 8 vouchers for N portrait');
assert.equal(save.level.charge, 3, 'portrait unlock does not add XP');
assert.ok(save.keys.includes(JSON.stringify(['PORTRAIT_C010', 'foil_flat'])));
save.wallet = 350;
const beforePool = targetedSsrPlusPool();
assert.equal(beforePool.mode, 'artwork');
const recruitRes = buyTargetedSsrPlus(rng);
assert.equal(recruitRes.result, 'bought');
assert.equal(save.wallet, 50);
assert.ok(recruitRes.card.tier >= 3, 'targeted recruitment yields SSR or UR');
assert.notEqual(recruitRes.card.artworkId, 'C010_00', 'targeted recruitment avoids owned artwork');

// Verify ssr_plus pack guarantees SSR/UR, Lv5 awards ssr_plus:5 & Chime starter UR, and 60% Corp Wishlist.
Object.assign(save, freshGameState(), {
  keys: [],
  level: { lv: 4, charge: 9, tints: [] },
  packs: { 'base:1': 1 },
  currentPack: 'base:1',
  starterUrSeen: false,
  urPity: 12,
});
settlePack();
assert.ok(save.level.lv >= 5, 'reaches level 5');
assert.ok((save.packs['ssr_plus:5'] ?? 0) >= 1, 'Lv5 milestone grants ssr_plus:5');
assert.equal(packGuaranteeInfo('ssr_plus:5', 5).minimumTier, 3);
assert.equal(packGuaranteeInfo('ssr_plus:5', 5).ssrChance, 1);
approx(packGuaranteeInfo('ssr_plus:5', 5).urChance, .15, 1e-9);
save.currentPack = 'ssr_plus:5';
const chimePull = settlePack();
assert.equal(save.starterUrSeen, true, 'first ssr_plus pack sets starterUrSeen');
assert.equal(chimePull.at(-1).nikkeCode, 'C331', 'first ssr_plus grants fixed Chime UR');
assert.equal(chimePull.at(-1).tier, 4, 'Chime starter reward is UR');
assert.equal(save.urPity, 12, 'Chime starter UR does not consume UR soft pity');

save.level = { lv: 50, charge: 0, tints: [] };
save.corpWishlist = 'PILGRIM';
save.urPity = 0;
let wishHigh = 0, wishPilgrim = 0;
for (let i = 0; i < 12_000; i++) {
  const c = drawPackCard('ssr_plus:5', { lv: 50, startLv: 50, urPity: 0, hiddenBonus: 1 }, 4, rng);
  assert.ok(c.tier >= 3, 'ssr_plus final slot always >= SSR');
  wishHigh++;
  if (NIKKE_BY_CODE.get(c.nikkeCode)?.corporation?.code === 'PILGRIM') wishPilgrim++;
}
approx(wishPilgrim / wishHigh, 0.60, 0.03);
save.corpWishlist = '';

// Verify Round 3 balance & breakthrough invariants: starter Chime UR XP=10, chest scaling, post-100 milestones, no shop inversion, copy tracking.
Object.assign(save, freshGameState(), {
  keys: [], copies: {}, level: { lv: 5, charge: 0, tints: [] }, packs: { 'ssr_plus:5': 1 }, currentPack: 'ssr_plus:5', starterUrSeen: false,
});
settlePack();
assert.ok(save.level.lv <= 7, `starter Chime UR XP capped so Lv5 stays controlled (got Lv${save.level.lv})`);
assert.equal(artworkCopies('C331_00'), 1, 'Chime starter copy recorded');
save.wallet = 500;
assert.equal(coatMissingFoil('C331_00', 'foil_silver_shard'), 'coated', 'coating adds new foil');
assert.equal(artworkCopies('C331_00'), 1, 'foil coating does not inflate breakthrough copies');
assert.equal(breakthroughInfo(1).label, '0破');
assert.equal(breakthroughInfo(4).label, '满破');
assert.equal(breakthroughInfo(5).label, '核心 +1');
assert.equal(breakthroughInfo(11).label, '核心满级');
assert.equal(artworkSupportsBreakthrough('PORTRAIT_C9031'), false, 'story NPC portrait is not a burst unit');
assert.equal(artworkCopies('PORTRAIT_C9031'), 0, 'story NPC portrait never accumulates breakthrough');
assert.equal(artworkSupportsBreakthrough('PORTRAIT_C010_02'), true, 'portrait of a burst unit keeps breakthrough');
assert.equal(levelPackReward(120), 'elysion:5');
assert.equal(levelPackReward(150), 'ssr_plus:3');
assert.equal(levelVoucherReward(120), 35);
assert.ok(MARKET_CARD_PRICES[4] > COAT_FOIL_PRICES[4] && MARKET_CARD_PRICES[4] > TARGETED_SSR_PLUS_COST, 'no UR shop price inversion');
assert.ok(MARKET_OTHER_PACK_PRICES[2] / 5 < MARKET_OTHER_PACK_PRICES[1] / 3, 'other:5 cheaper per card than other:3');
const lv60Sizes = Array.from({ length: 4000 }, () => Number(rewardChestPack(rng, 60).split(':')[1]));
const lv60FiveShare = lv60Sizes.filter(s => s === 5).length / lv60Sizes.length;
assert.ok(lv60FiveShare > 0.14, `Lv60 chest 5-pack share scales up (got ${lv60FiveShare})`);
const lv25Sizes = Array.from({ length: 4000 }, () => Number(rewardChestPack(rng, 25).split(':')[1]));
const lv25FiveShare = lv25Sizes.filter(s => s === 5).length / lv25Sizes.length;
assert.ok(lv25FiveShare > 0.09, `Lv25 chest 5-pack share enters mid tier (got ${lv25FiveShare})`);
assert.equal(marketPrice({ type: 'pack', key: 'base:1' }), marketPrice({ type: 'pack', key: 'b1:1' }), 'single category pack matches basic price');
assert.ok(marketPrice({ type: 'pack', key: 'pilgrim:1' }) > marketPrice({ type: 'pack', key: 'bunny:1' }), 'pilgrim priced higher than normal theme pack');
assert.equal(BATCH_OPEN_UNLOCK_LV, 40, 'batch open unlocks at Lv 40');

console.log(`Verified ${cardByUid.size} fixed UIDs, ${boundBursts.size} portrait/burst bindings, ${NIKKE_PACK_KEYS.length * NIKKE_PACK_SIZES.length} pack variants, exact shop odds, and ${attempts} guaranteed draws.`);
