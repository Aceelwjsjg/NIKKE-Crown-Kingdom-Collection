import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { readIllustrations } from './generate-illustration-map.mjs';
import { formatCardUidRegistry, registerCardNumbers } from './card-uid-registry.mjs';

const devDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(devDir, '..');
const gameDir = path.join(repoRoot, 'prototype');
const dataDir = path.join(devDir, 'data');
const foilStudyDir = path.join(devDir, 'cards-css-study');
const foilRuntimeDir = path.join(gameDir, 'foil-runtime');
const trialAssetFallback = path.join(repoRoot, 'release', 'scheme2-portrait-340q32-2026-12-06-preview', 'assets');
const gamePage = '皇冠王国典藏卡.html';
const reviewPage = 'Crown Kingdom Collection.html';
const args = process.argv.slice(2);
const check = args.includes('--check');
const soundTrial = args.includes('--sound-trial');
const avifOnly = args.includes('--avif-only');
const webpOnly = args.includes('--webp-only');
const releaseIndex = args.indexOf('--release');
const release = releaseIndex < 0 ? null : args[releaseIndex + 1];
const reviewIndex = args.indexOf('--review');
const review = reviewIndex < 0 ? null : args[reviewIndex + 1];
if (releaseIndex >= 0 && (!release || release.startsWith('--') || check)) {
  throw new Error('--release 需要指定一个新目录。');
}
if (reviewIndex >= 0 && (!review || review.startsWith('--') || check || releaseIndex >= 0)) {
  throw new Error('--review 需要指定一个新目录，并且要单独使用。');
}
if (soundTrial && (!release || review || check)) {
  throw new Error('--sound-trial 需要与 --release 一起使用。');
}
if (avifOnly && (!release || review || check)) {
  throw new Error('--avif-only 需要与 --release 一起使用。');
}
if (webpOnly && (!release || review || check)) {
  throw new Error('--webp-only 需要与 --release 一起使用。');
}
if (avifOnly && webpOnly) throw new Error('--avif-only 与 --webp-only 不能同时使用。');

const sections = [
  '02-card-model.js',
  '03-card-catalog.js',
  '03-pack-cover-data.js',
  '03-art-and-pack-rendering.js',
  '04-pack-definitions-and-draw.js',
  '04-economy-rules.js',
  '05-save.js',
  '05-localization.js',
  '06-sound.js',
  '06-visual-effects.js',
  '07-card-interface.js',
  '08-pack-opening.js',
  '09-album.js',
  '09-game-interface.js',
  '09-market.js',
  '10-level-and-chests.js',
  '12-toy-platform.js',
  '12-ranked-play.js',
  '12-ranked-view.js',
  '11-medal-art.js',
  '11-trophies-and-startup.js',
];
const buildSections = review ? sections.filter(name => name !== '12-toy-platform.js') : sections;

const voiceGroups = ['Gacha_Get', 'Party_Deploy'];
const RARITY_NAMES = ['N', 'R', 'SR', 'SSR', 'UR'];
const trialSfxFiles = soundTrial ? [
  { key: 'trophy', label: '成就奖杯', originalId: 'uis_collection_progress_done_great_c8c025638d4bdc7ee5784a598f05f805', source: 'outputs/指定音效备选_2026-12-06/成就奖杯/uis_collection_progress_done_great_c8c025638d4bdc7ee5784a598f05f805/uis_collection_progress_done_great.wav', target: 'sfx/trophy.wav' },
  { key: 'nextStep', label: '3 张 / 5 张包的下一张', originalId: 'uis_mini_isb_ball_reveal_f16706da1b94f1fdf0de451c44ab2a3d', source: 'outputs/指定音效备选_2026-12-06/下一包/uis_mini_isb_ball_reveal_f16706da1b94f1fdf0de451c44ab2a3d/uis_mini_isb_ball_reveal.wav', target: 'sfx/next-step.wav' },
  { key: 'guaranteePreReveal', label: '保底卡翻开前（一次）', originalId: 'gacha_light_blue_db93ba65c87aaf0748867c49cd49218c', source: 'outputs/指定音效备选_2026-12-06/高稀有度音效/gacha_light_blue_db93ba65c87aaf0748867c49cd49218c/gacha_light_blue.wav', target: 'sfx/guarantee-pre-reveal.wav' },
] : [];
async function resourceSource(relative) {
  try {
    await fs.access(path.join(repoRoot, relative));
    return repoRoot;
  } catch (error) {
    if (!soundTrial) throw error;
    await fs.access(path.join(trialAssetFallback, relative));
    return trialAssetFallback;
  }
}
const foilRuntimeFiles = [
  'advanced-foils.css',
  'custom-foil-metal.js',
  'custom-foil-geometric.js',
  'custom-foil-curves.js',
  'custom-foil-sweep.js',
  'yugioh-ai-foil-reference.js',
  'foil-materials.js',
  'references/pokemon-css-preview.css',
  'references/pokemon-css-preview.js',
  'references/POKEMON-CSS-ATTRIBUTION.md',
  'references/pokemon-cards-css/LICENSE',
  'references/pokemon-cards-css/README.md',
  'references/pokemon-cards-151/LICENSE',
  'references/pokemon-cards-151/README.md',
];
const foilFiles = new Set(foilRuntimeFiles);
for (const stylesheet of foilRuntimeFiles.filter(file => file.endsWith('.css'))) {
  const css = await fs.readFile(path.join(foilStudyDir, stylesheet), 'utf8');
  const cssUrls = /url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/gi;
  for (const [, doubleQuoted, singleQuoted, unquoted] of css.matchAll(cssUrls)) {
    const url = doubleQuoted ?? singleQuoted ?? unquoted;
    if (/^(data:|#)/i.test(url)) continue;
    const relative = path.posix.normalize(path.posix.join(path.posix.dirname(stylesheet), url));
    if (url.startsWith('/') || /[:?#\\]/.test(url) || !relative.startsWith('references/')) {
      throw new Error('闪箔 CSS 引用了无效的本地资源 ' + stylesheet + ' ' + url);
    }
    foilFiles.add(relative);
  }
}
const foilNames = await fs.readFile(path.join(foilStudyDir, 'foil-names.js'), 'utf8');
const foilEditionConfig = await fs.readFile(path.join(dataDir, 'foil-rarity-config.js'), 'utf8');
const foilContext = { window: {} };
new Script(foilNames, { filename: 'foil-names.js' }).runInNewContext(foilContext);
new Script(foilEditionConfig, { filename: 'foil-rarity-config.js' }).runInNewContext(foilContext);
const registeredNames = Object.values(foilContext.window.NIKKE_FOIL_NAMES || {});
if (!registeredNames.length || registeredNames.some(entry => !entry.name || !/^[a-z][a-z0-9_]*$/.test(entry.publicCode || '')) ||
    new Set(registeredNames.map(entry => entry.publicCode)).size !== registeredNames.length) {
  throw new Error('闪箔公开名称或英文代号无效或重复。');
}
const {
  effects: foilEffects, editionBonuses, editionWeights, cgEffects, legacyCgEffects,
} = foilContext.window.NIKKE_CARD_FOIL_CONFIG;
const foilEditions = ['I', 'II', 'III', 'IV', 'V'];
if (!editionBonuses || editionBonuses.I !== 0 ||
    foilEditions.some((edition, index) => {
      const bonus = editionBonuses[edition];
      return !Number.isInteger(bonus) || bonus < 0 || bonus > 4 ||
        (index > 0 && bonus < editionBonuses[foilEditions[index - 1]]);
    })) {
  throw new Error('闪箔等级加成配置无效。');
}
const foilCodes = new Set();
for (const effect of foilEffects.filter(effect => effect.inGame)) {
  if (!/^[a-z][a-z0-9_]*$/.test(effect.code) || foilCodes.has(effect.code) || !effect.label ||
      !foilEditions.includes(effect.edition) || effect.rarityBonus !== editionBonuses[effect.edition]) {
    throw new Error('闪箔配置无效或重复 ' + effect.code);
  }
  foilCodes.add(effect.code);
}
for (const effect of foilEffects.filter(effect => effect.legacy)) {
  if (!/^[a-z][a-z0-9_]*$/.test(effect.code) || foilCodes.has(effect.code) || !effect.label ||
      !foilEditions.includes(effect.edition) || effect.rarityBonus !== editionBonuses[effect.edition]) {
    throw new Error('旧闪箔配置无效或重复 ' + effect.code);
  }
  foilCodes.add(effect.code);
}
if (!foilEffects.some(effect => effect.inGame && effect.edition === 'I') ||
    foilEditions.some(edition => !Number.isFinite(editionWeights[edition]) || editionWeights[edition] <= 0)) {
  throw new Error('闪箔配置必须包含 I 类款式及有效的类别权重。');
}
if (!Array.isArray(cgEffects)) {
  throw new Error('CG 闪箔必须声明为独立的配置数组。');
}
const cgFoilCodes = new Set();
for (const entry of [...cgEffects, ...(legacyCgEffects ?? [])]) {
  if (!/^[a-z][a-z0-9_]*$/.test(entry.code) || cgFoilCodes.has(entry.code) ||
      !Number.isInteger(entry.tier) || entry.tier < 0 || entry.tier > 4 ||
      !Number.isFinite(entry.weight) || entry.weight <= 0 ||
      !entry.label) {
    throw new Error('CG 闪箔配置无效或重复 ' + entry.code);
  }
  cgFoilCodes.add(entry.code);
}
const existingVoices = new Set(review ? [] : (await Promise.all(voiceGroups.map(async group => {
  const dir = 'voice/' + group;
  const files = await fs.readdir(path.join(repoRoot, dir));
  return files.map(file => dir + '/' + file);
}))).flat());
const voiceFileForStem = stem => [stem + '.m4a', stem + '.wav', stem + '.ogg'].find(file => existingVoices.has(file)) ?? null;
const readJson = async filename => JSON.parse(await fs.readFile(path.join(dataDir, filename), 'utf8'));
const [{ characters: sourceCharacters }, sourceIllustrations, cgUrStyles, artworkDisplayNames, characterRarity,
  localizedNames, portraitArtworkMap, boundPortraitMap, portraitRarity, squadOverrides, registry, albumCatalog, themeTagsData, characterLoreData, cgBgmData, cgVoiceLinksData, parts] = await Promise.all([
  readJson('角色映射表.json'),
  readIllustrations(soundTrial ? { artworkDirectory: path.join(trialAssetFallback, '卡面图2') } : (webpOnly ? { preferWebp: true } : undefined)),
  readJson('cg-ur-style-config.json'),
  readJson('artwork-display-names.json'),
  readJson('character-rarity.json'),
  readJson('character-localized-names.json'),
  readJson('portrait-artwork-map.json'),
  readJson('bound-portrait-artwork.json'),
  readJson('portrait-rarity-overrides.json'),
  readJson('character-squad-overrides.json').catch(error => {
    if (error.code === 'ENOENT') return { characters: {} };
    throw error;
  }),
  readJson('card-uid-registry.json'),
  readJson('album-catalog.json'),
  readJson('nikke-theme-tags.json'),
  readJson('character-lore.json').catch(() => ({ entries: {} })),
  readJson('cg-bgm-map.json'),
  readJson('cg-voice-links.json').catch(() => ({ schemaVersion: 1, links: {} })),
  Promise.all(buildSections.map(name => fs.readFile(path.join(devDir, 'src', 'sections', name), 'utf8'))),
]);

const squadOverrideMap = squadOverrides?.characters && typeof squadOverrides.characters === 'object'
  ? squadOverrides.characters
  : {};
const activeCharacterEffects = foilEffects.filter(effect => effect.inGame);
const portraitBasicCodes = ['foil_flat', 'foil_silver_text'];
const portraitRFinishes = activeCharacterEffects
  .filter(effect => ['I', 'II'].includes(effect.edition) && !portraitBasicCodes.includes(effect.code))
  .map(effect => effect.code);
const normalPortraitFinishes = [...portraitBasicCodes, ...portraitRFinishes];
/* 特殊角色（朝圣者 / 超标准 / 转盘皮肤）的立绘起点是 R：不再给平卡与银字。 */
const advancedPortraitFinishes = [...portraitRFinishes];
if (portraitRFinishes.length !== 11) {
  throw new Error(`立绘 R 档必须为 11 种闪箔，当前 ${portraitRFinishes.length} 种。`);
}
const burstFinishes = activeCharacterEffects.filter(effect => ['III', 'IV', 'V'].includes(effect.edition)).map(effect => effect.code);
const burstNonUrFinishes = activeCharacterEffects.filter(effect => ['III', 'IV'].includes(effect.edition)).map(effect => effect.code);
/* 爆裂卡的平卡/银字等旧面仍然登记 UID（老存档不能丢卡），但从此既不出货、也不进图鉴。 */
const burstHiddenFinishes = activeCharacterEffects.filter(effect => !['III', 'IV', 'V'].includes(effect.edition)).map(effect => effect.code);
if (burstFinishes.length !== 14 || burstNonUrFinishes.length !== 12) {
  throw new Error(`爆裂卡闪箔必须为 8 SR + 4 SSR + 2 UR，当前 ${burstFinishes.length}/${burstNonUrFinishes.length}。`);
}
/* 立绘定档 = 定闪箔池：N 2 款、R 11 款、SR 8 款、SSR 4 款、UR 2 款，由 edition 权重决定款式数。 */
const finishesOfEdition = edition => activeCharacterEffects.filter(effect => effect.edition === edition).map(effect => effect.code);
const portraitFinishesByRank = [
  [...portraitBasicCodes],
  [...portraitRFinishes],
  finishesOfEdition('III'),
  finishesOfEdition('IV'),
  finishesOfEdition('V'),
];
if (portraitFinishesByRank.some((codes, rank) => codes.length !== [2, 11, 8, 4, 2][rank])) {
  throw new Error('立绘档位闪箔数量异常：应为 N2 / R11 / SR8 / SSR4 / UR2。');
}
const portraitFinishesForRank = rank => portraitFinishesByRank[rank] ?? normalPortraitFinishes;
/* 插画同理：只保留它自己卡池档位里能抽到的 CG 闪箔，档位写 UR 就只有 2 款。 */
const cgEffectTierByCode = new Map([...cgEffects, ...(legacyCgEffects ?? [])].map(effect => [effect.code, effect.tier]));
const cgFinishesForRow = row => [...cgFoilCodes].filter(code => (row.allowedTiers ?? []).includes(cgEffectTierByCode.get(code)));
/* 收窄闪箔池时，老存档里已经拥有的款式不能丢：保留成「只给已有存档看」的退役款式。
   UID 也继续登记（编号只增不回收），只是不再出货、不再算未收录槽位。 */
const knownFoilCodes = new Set([...foilCodes, ...cgFoilCodes]);
const retiredFacesFor = (artworkId, allowed) => Object.keys(registry.numbers?.[artworkId] ?? {})
  .filter(code => knownFoilCodes.has(code) && !allowed.includes(code))
  .sort();
const portraitEntriesBySourceId = new Map(portraitArtworkMap.entries.map(entry => [entry.sourceArtworkId, entry]));
const currentBurstFiles = await fs.readdir(path.join(repoRoot, '卡面图'));
const burstFilesById = new Map();
for (const file of currentBurstFiles) {
  const match = file.match(/^burst_(c\d{3,4}_\d{2})\.(avif|webp)$/i);
  if (!match) continue;
  const id = match[1].toUpperCase();
  if (!burstFilesById.has(id) || (avifOnly ? match[2].toLowerCase() === 'avif' : match[2].toLowerCase() === 'webp')) burstFilesById.set(id, '卡面图/' + file);
}
const sourceRowsByCode = new Map(sourceCharacters.map(row => [row.characterCode, row]));
for (const [id, file] of burstFilesById) {
  const characterCode = id.replace(/_\d{2}$/, '');
  const sourceId = id.endsWith('_00') ? characterCode : id;
  const portrait = portraitEntriesBySourceId.get(sourceId);
  if (!portrait) throw new Error('爆裂卡缺少身份映射，请核对：' + file);
  let row = sourceRowsByCode.get(characterCode);
  if (!row) {
    row = { characterCode, name: portrait.displayName || portrait.displayNameEn || characterCode,
      nameEn: portrait.displayNameEn, squad: null, corporation: null, tags: {},
      artwork: { hasLocalArtwork: true, files: [] } };
    sourceCharacters.push(row);
    sourceRowsByCode.set(characterCode, row);
  }
  row.artwork ??= { hasLocalArtwork: true, files: [] };
  const existing = row.artwork.files.findIndex(item => new RegExp('_' + id + '\\.(?:avif|webp)$', 'i').test(item));
  if (existing < 0) row.artwork.files.push(file);
  else row.artwork.files[existing] = file;
  row.artwork.hasLocalArtwork = true;
  if (!id.endsWith('_00') && !artworkDisplayNames[id]) artworkDisplayNames[id] = portrait.displayName;
}
const missingBurstIds = new Set();
for (const id of Object.keys(registry.numbers)) {
  if (!/^C\d{3,4}_\d{2}$/.test(id) || burstFilesById.has(id)) continue;
  const characterCode = id.replace(/_\d{2}$/, '');
  const sourceId = id.endsWith('_00') ? characterCode : id;
  const portrait = portraitEntriesBySourceId.get(sourceId);
  let row = sourceRowsByCode.get(characterCode);
  if (!row && !portrait) throw new Error('历史爆裂卡缺少角色身份信息：' + id);
  if (!row) {
    row = { characterCode, name: portrait.displayName || portrait.displayNameEn || characterCode,
      nameEn: portrait.displayNameEn, squad: null, corporation: null, tags: {},
      artwork: { hasLocalArtwork: false, files: [] } };
    sourceCharacters.push(row);
    sourceRowsByCode.set(characterCode, row);
  }
  row.artwork ??= { hasLocalArtwork: false, files: [] };
  if (!row.artwork.files.some(file => new RegExp('_' + id + '\\.(?:avif|webp)$', 'i').test(file))) {
    row.artwork.files.push('卡面图/burst_' + id.toLowerCase() + '.webp');
  }
  if (!id.endsWith('_00') && !artworkDisplayNames[id]) {
    artworkDisplayNames[id] = portrait?.displayName || row.name;
  }
  missingBurstIds.add(id);
}
const sourceCharacterByCode = new Map(sourceCharacters.map(row => [row.characterCode, row]));
if (portraitArtworkMap.schemaVersion !== 1 || portraitArtworkMap.family !== 'portrait' || portraitArtworkMap.sourceDirectory !== '卡面图3' ||
    !Array.isArray(portraitArtworkMap.entries) || portraitArtworkMap.candidateCount !== portraitArtworkMap.entries.length) {
  throw new Error('立绘素材映射版本或数量无效。');
}
const portraitSourceFiles = new Set();
const portraitArtworkIds = new Set();
const portraitsByCharacter = new Map();
const unboundPortraitIds = [];
const portraitStemOf = file => path.basename(file).replace(/\.(?:avif|webp)$/i, '').toLowerCase();
const portraitSourcePairs = new Map();
for (const file of await fs.readdir(path.join(repoRoot, '卡面图3'))) {
  const match = file.match(/^([^/\\]+)\.(avif|webp)$/i);
  if (!match) continue;
  const stem = match[1].toLowerCase();
  const pair = portraitSourcePairs.get(stem) ?? {};
  pair[match[2].toLowerCase()] = '卡面图3/' + file;
  portraitSourcePairs.set(stem, pair);
}
const resolvePortraitSource = sourceFile => {
  const pair = portraitSourcePairs.get(portraitStemOf(sourceFile));
  if (!pair) return null;
  // 移动端（B 站 App WebView）对 AVIF 解码不稳定，统一优先 WebP；AVIF 只作为历史存档保留。
  return pair.webp ?? pair.avif;
};
const currentPortraitFiles = new Set(portraitSourcePairs.keys());
const burstOwners = new Map();
for (const row of sourceCharacters) {
  for (const file of row.artwork?.files ?? []) {
    const id = file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i)?.[1]?.toUpperCase();
    if (id && burstFilesById.has(id)) burstOwners.set(id, row.characterCode);
  }
}
if (!Array.isArray(boundPortraitMap.bindings)) throw new Error('立绘历史绑定表无效。');
if (portraitRarity.rarityByArtwork !== undefined &&
    (!portraitRarity.rarityByArtwork || typeof portraitRarity.rarityByArtwork !== 'object' || Array.isArray(portraitRarity.rarityByArtwork))) {
  throw new Error('立绘整体稀有度表必须是对象。');
}
if (portraitRarity.oneTimeCharacters !== undefined && !Array.isArray(portraitRarity.oneTimeCharacters)) {
  throw new Error('一次性角色名单必须是数组。');
}
const oneTimeCodes = new Set(portraitRarity.oneTimeCharacters ?? []);
const boundPortraits = new Map();
const boundBursts = new Set();
for (const burstArtworkId of burstOwners.keys()) {
  const sourceId = burstArtworkId.endsWith('_00') ? burstArtworkId.slice(0, -3) : burstArtworkId;
  const entry = portraitEntriesBySourceId.get(sourceId);
  if (!entry || !currentPortraitFiles.has(portraitStemOf(entry.sourceFile))) continue;
  const portraitArtworkId = entry.artworkId;
  const binding = { burstArtworkId, portraitArtworkId };
  if (boundPortraits.has(portraitArtworkId) || boundBursts.has(burstArtworkId))
    throw new Error('立绘与爆裂卡的绑定编号重复：' + portraitArtworkId);
  boundPortraits.set(portraitArtworkId, binding);
  boundBursts.add(burstArtworkId);
}
for (const entry of portraitArtworkMap.entries) {
  const base = entry.sourceArtworkId?.match(/^(C\d{3,4})(?:_|$)/);
  const expectedArtworkId = 'PORTRAIT_' + entry.sourceArtworkId;
  if (!base || entry.characterCode !== base[1] || entry.artworkId !== expectedArtworkId ||
      !/^卡面图3\/[^/\\]+\.(?:avif|webp)$/i.test(entry.sourceFile) ||
      portraitSourceFiles.has(entry.sourceFile) || portraitArtworkIds.has(entry.artworkId)) {
    throw new Error('立绘素材映射含有无效或重复条目 ' + (entry.artworkId || entry.sourceFile));
  }
  portraitSourceFiles.add(entry.sourceFile);
  portraitArtworkIds.add(entry.artworkId);
  const available = currentPortraitFiles.has(portraitStemOf(entry.sourceFile));
  const binding = available ? boundPortraits.get(entry.artworkId) : null;
  const existingCharacter = sourceCharacterByCode.get(entry.characterCode);
  const hasBurst = [...burstOwners.values()].includes(entry.characterCode);
  const other = !hasBurst && available;
  if (!binding && !other && !available && !registry.numbers[entry.artworkId]) continue;
  if (binding) {
    if (burstOwners.get(binding.burstArtworkId) !== entry.characterCode) {
      throw new Error('立绘角色与配对爆裂卡不一致：' + entry.artworkId);
    }
    await resourceSource(resolvePortraitSource(entry.sourceFile) ?? entry.sourceFile);
  } else if (!other && !available) {
    unboundPortraitIds.push(entry.artworkId);
  }
  const parentSourceId = entry.sourceArtworkId.replace(/_\d{2}$/, '');
  const advanced = !other && (existingCharacter?.corporation?.code === 'PILGRIM' ||
    characterRarity.overspecCharacterCodes.includes(entry.characterCode) ||
    characterRarity.costumeGachaArtworkIds.includes(binding?.burstArtworkId ?? parentSourceId));
  const tierByFinish = portraitRarity.artworks?.[entry.artworkId] ?? {};
  const configuredRarity = portraitRarity.rarityByArtwork?.[entry.artworkId];
  if (configuredRarity && !RARITY_NAMES.includes(configuredRarity)) {
    throw new Error('立绘整体稀有度配置无效：' + entry.artworkId);
  }
  if (Object.entries(tierByFinish).some(([code, tier]) =>
    !normalPortraitFinishes.includes(code) || !Number.isInteger(tier) || tier < 0 || tier > 4)) {
    throw new Error('立绘闪箔稀有度配置无效：' + entry.artworkId);
  }
  if (Object.keys(tierByFinish).length && Object.keys(tierByFinish).length !== normalPortraitFinishes.length) {
    throw new Error('立绘闪箔稀有度配置必须覆盖完整的 13 种闪箔：' + entry.artworkId);
  }
  /* 整套定档优先取「整套立绘稀有度」；旧版逐款表如果 13 款是同一个档，也按整套定档处理，
     这样池里不会残留同一个卡面横跨 I/II 的旧分布。真正混档的表（如 C939 平卡 N + 其余 R）保持原样。 */
  const tableTiers = Object.values(tierByFinish);
  const uniformTableTier = tableTiers.length && tableTiers.every(tier => tier === tableTiers[0]) ? tableTiers[0] : undefined;
  const rarityTier = configuredRarity ? RARITY_NAMES.indexOf(configuredRarity) : uniformTableTier;
  const oneTime = oneTimeCodes.has(entry.characterCode);
  const files = portraitsByCharacter.get(entry.characterCode) ?? [];
  const portraitFinishes = rarityTier !== undefined
    ? portraitFinishesForRank(rarityTier)
    : (advanced ? advancedPortraitFinishes : normalPortraitFinishes);
  const retiredFaces = retiredFacesFor(entry.artworkId, portraitFinishes)
    .filter(code => !(advanced && rarityTier === undefined && portraitBasicCodes.includes(code)));
  const hiddenFaces = advanced && rarityTier === undefined ? [...portraitBasicCodes] : [];
  files.push({
    artworkId: entry.artworkId,
    sourceArtworkId: entry.sourceArtworkId,
    ...(binding && { burstArtworkId: binding.burstArtworkId }),
    file: (binding || other || available) ? resolvePortraitSource(entry.sourceFile) : '',
    displayName: binding ? (artworkDisplayNames[binding.burstArtworkId] || existingCharacter.name) : entry.displayName,
    displayNameEn: entry.displayNameEn,
    resourceCategory: entry.resourceCategory,
    directoryGroup: entry.directoryGroup,
    family: 'portrait',
    ...(other && { category: 'other' }),
    ...(rarityTier !== undefined && { rarityTier }),
    ...(oneTime && { oneTime: true }),
    ...(Object.keys(tierByFinish).length && { tierByFinish }),
    advanced,
    // 定档立绘只留该档闪箔（UR=2 / SSR=4 / SR=8 / R=11 / N=2）；未定档时普通角色 13 款、特殊角色 11 款。
    allowedFinishes: portraitFinishes,
    ...(hiddenFaces.length && { hiddenFinishes: hiddenFaces }),
    ...(retiredFaces.length && { retiredFinishes: retiredFaces }),
  });
  portraitsByCharacter.set(entry.characterCode, files);
}
const playablePortraitIds = new Set([...portraitsByCharacter.values()].flat()
  .filter(entry => entry.file).map(entry => entry.artworkId));
const oneTimeCharacterCodes = [...new Set([...portraitsByCharacter.entries()]
  .filter(([, files]) => files.some(entry => entry.oneTime))
  .map(([code]) => code))].sort();
for (const id of boundPortraits.keys()) {
  if (!portraitArtworkIds.has(id)) throw new Error('绑定的立绘缺少源素材记录：' + id);
}
const mappedPortraitStems = new Set([...portraitSourceFiles].map(portraitStemOf));
for (const stem of currentPortraitFiles) {
  if (!mappedPortraitStems.has(stem)) throw new Error('现存立绘没有身份映射：卡面图3/' + stem);
}
for (const id of Object.keys(portraitRarity.artworks ?? {})) {
  if (![...portraitsByCharacter.values()].flat().some(entry => entry.artworkId === id)) {
    throw new Error('立绘稀有度配置未匹配当前卡面：' + id);
  }
}
const syntheticPortraitCodes = new Set([...portraitsByCharacter.keys()].filter(code => !sourceCharacterByCode.has(code)));

function presentationData(row, portraitFiles = []) {
  const { characterCode, name, nameEn, squad: sourceSquad, corporation, artwork } = row;
  const squad = squadOverrideMap[characterCode] || sourceSquad;
  if (!artwork?.files?.length && !portraitFiles.length) return { characterCode, squad: squad?.code ? { code: squad.code } : null };
  let cgMeta = null;
  if (row.isIllustration) {
    const cgStyle = cgUrStyles?.[characterCode];
    if (!cgStyle || (cgStyle.theme !== 'dark' && cgStyle.theme !== 'light') || !/^#[0-9a-f]{6}$/i.test(cgStyle.accentColor || '')) {
      throw new Error('插画 UR 样式配置无效或缺失 ' + characterCode);
    }
    cgMeta = {
      isIllustration: true,
      hideCornerBadges: true,
      baseTier: row.baseTier,
      allowedTiers: row.allowedTiers,
      cgTheme: cgStyle.theme,
      cgAccent: cgStyle.accentColor,
      ...(cgStyle.titleEn && { nameEn: cgStyle.titleEn }),
    };
  }
  return {
    characterCode, name, ...(nameEn && { nameEn }),
    squad: squad?.code ? { code: squad.code, name: squad.name, logoFile: squad.logoFile } : null,
    corporation: corporation && { code: corporation.code, nameZhCN: corporation.nameZhCN, logoFile: corporation.logoFile },
    ...(artwork?.files?.length && { artwork: (() => {
      const advancedBurst = row.corporation?.code === 'PILGRIM' ||
        characterRarity.overspecCharacterCodes.includes(characterCode) ||
        artwork.files.some(file => characterRarity.costumeGachaArtworkIds.includes(file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i)?.[1]?.toUpperCase()));
      const allowed = row.isIllustration
        ? cgFinishesForRow(row)
        : (advancedBurst ? burstFinishes : burstNonUrFinishes);
      // 不在这张爆裂卡档位里的旧面（平卡/银字，以及普通角色用不上的 UR）都保留 UID、但不进图鉴。
      const hidden = row.isIllustration ? [] : activeCharacterEffects
        .filter(effect => !allowed.includes(effect.code)).map(effect => effect.code);
      const retired = row.isIllustration ? retiredFacesFor(characterCode, allowed) : [];
      return {
        hasLocalArtwork: true,
        family: row.isIllustration ? 'cg' : 'burst',
        allowedFinishes: allowed,
        ...(hidden.length && { hiddenFinishes: hidden }),
        ...(retired.length && { retiredFinishes: retired }),
        files: artwork.files,
        ...(!row.isIllustration && { missingIds: artwork.files.map(file =>
          file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i)?.[1]?.toUpperCase())
          .filter(id => missingBurstIds.has(id)) }),
      };
    })() }),
    ...(portraitFiles.length && { portraitArtwork: { hasLocalArtwork: true, family: 'portrait', files: portraitFiles } }),
    tags: Object.fromEntries(['corporation', 'burst', 'element', 'role', 'theme']
      .filter(tag => row.tags?.[tag]?.length).map(tag => [tag, row.tags[tag]])),
    ...cgMeta,
  };
}

const characters = sourceCharacters.map(row => presentationData(row, portraitsByCharacter.get(row.characterCode) ?? []));
/* 只有立绘、没有战斗资料的角色默认没有企业；下面这些角色的归属已确认（2026-12-11 核对图鉴）：
   亚当（联动机兵）→ 反常，阿妮斯（人类／偶像时期）→ 泰特拉，
   E.H.（人类）→ 极乐净土，拉毗 C990 → 极乐净土。
   谢芙蒂／机械谢芙蒂／机甲神谢芙蒂按用户 2026-12-12 的口径统一留在“特殊”，不归任何企业。 */
const portraitOnlyCorporations = {
  C853: 'ABNORMAL',
  C9021: 'TETRA',
  C940: 'ELYSION',
  C990: 'ELYSION',
};
const corporationTemplates = {
  MISSILIS: { code: 'MISSILIS', nameZhCN: '米西利斯', logoFile: 'logo/native/manufacturer/missilis.webp' },
  ELYSION: { code: 'ELYSION', nameZhCN: '极乐净土', logoFile: 'logo/native/manufacturer/elysion.webp' },
  TETRA: { code: 'TETRA', nameZhCN: '泰特拉', logoFile: 'logo/native/manufacturer/tetra.webp' },
  PILGRIM: { code: 'PILGRIM', nameZhCN: '朝圣者', logoFile: 'logo/native/manufacturer/pilgrim.webp' },
  ABNORMAL: { code: 'ABNORMAL', nameZhCN: '反常', logoFile: 'logo/native/manufacturer/abnormal.webp' },
};
for (const characterCode of syntheticPortraitCodes) {
  const files = portraitsByCharacter.get(characterCode);
  const first = files[0];
  const corporation = corporationTemplates[portraitOnlyCorporations[characterCode]] ?? null;
  const squad = squadOverrideMap[characterCode] || null;
  characters.push({
    characterCode,
    name: first.displayName || first.displayNameEn || characterCode,
    ...(first.displayNameEn && { nameEn: first.displayNameEn }),
    squad: squad?.code ? { code: squad.code, name: squad.name, logoFile: squad.logoFile } : null,
    ...(squad?.code && { tags: { squad: [squad.code] } }),
    corporation: corporation && { ...corporation },
    portraitOnly: true,
    portraitArtwork: { hasLocalArtwork: true, family: 'portrait', files },
  });
}
const illustrations = sourceIllustrations.map(presentationData);
const voices = {};
const resources = new Set([
  'logo/crown_voucher.svg',
  'logo/breakthrough/star-empty.webp',
  'logo/breakthrough/star-filled.webp',
  'logo/breakthrough/core-frame.webp',
  'logo/native/element/electric.webp',
  'logo/native/element/fire.webp',
  'logo/native/element/iron.webp',
  'logo/native/element/water.webp',
  'logo/native/element/wind.webp',
  'logo/native/class/attacker.webp',
  'logo/native/class/defender.webp',
  'logo/native/class/supporter.webp',
  'logo/native/burst/burst-1.webp',
  'logo/native/burst/burst-2.webp',
  'logo/native/burst/burst-3.webp',
]);
/* 白金勋章（隐藏成就）的徽记：奖章美术直接用 logo/medals/* 作 SVG 蒙版，
   不走卡面资源清单，必须在这里补上，否则打包版会 404。 */
for (const file of await fs.readdir(path.join(repoRoot, 'logo', 'medals')).catch(() => [])) {
  if (!/\.(avif|png|webp|svg)$/i.test(file)) continue;
  // 同名 WebP 优先（移动端解码更稳），AVIF 只在没有 WebP 时才随包发布。
  if (/\.avif$/i.test(file) && await fs.access(path.join(repoRoot, 'logo', 'medals', file.replace(/\.avif$/i, '.webp'))).then(() => true, () => false)) continue;
  resources.add('logo/medals/' + file);
}
for (const file of await fs.readdir(path.join(repoRoot, 'voice', 'Npc_Comm')).catch(() => [])) {
  if (/\.(?:m4a|ogg|wav)$/i.test(file)) resources.add('voice/Npc_Comm/' + file);
}
/* 商店店长的柜台语音：不参与卡面语音索引，只按路径随包发布。 */
for (const group of ['Shop_Enter', 'Shop_Buy', 'Shop_Touch']) {
  for (const file of await fs.readdir(path.join(repoRoot, 'voice', group)).catch(() => [])) {
    if (/\.(?:m4a|ogg|wav)$/i.test(file)) resources.add('voice/' + group + '/' + file);
  }
}
/* 全局主题 BGM：由顶部胶囊按钮独立控制。 */
await fs.access(path.join(repoRoot, 'bgm', 'card_theme.ogg')).catch(() => {
  throw new Error('主题 BGM 文件缺失：bgm/card_theme.ogg');
});
resources.add('bgm/card_theme.ogg');
const illustrationBgm = {};
{
  const entries = cgBgmData?.entries ?? {};
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    throw new Error('cg-bgm-map.json 的 entries 必须是对象。');
  }
  const cgIds = new Set(illustrations.map(row => row.characterCode));
  for (const [id, entry] of Object.entries(entries)) {
    if (!cgIds.has(id)) throw new Error('插画 BGM 指向了不存在的插画：' + id);
    if (!entry || typeof entry !== 'object') throw new Error('插画 BGM 配置无效：' + id);
    const file = String(entry.file || '').replaceAll('\\', '/');
    if (!/^bgm\/[a-z0-9._-]+\.ogg$/i.test(file)) throw new Error('插画 BGM 文件路径无效：' + id);
    await fs.access(path.join(repoRoot, file)).catch(() => {
      throw new Error('插画 BGM 文件不存在：' + file);
    });
    const volume = Number(entry.volume ?? 0.7);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) throw new Error('插画 BGM 音量必须在 0–1 之间：' + id);
    const duration = Number(entry.duration);
    illustrationBgm[id] = {
      file,
      volume,
      loop: entry.loop !== false,
      ...(Number.isFinite(duration) && duration > 0 ? { duration: Math.round(duration * 10) / 10 } : {}),
    };
    resources.add(file);
  }
}
const artworkIds = new Set();
const cardPairs = [];
const rosterIds = new Set();
for (const row of [...characters, ...illustrations]) {
  if (rosterIds.has(row.characterCode) || (!row.isIllustration && !/^C\d{3,4}$/.test(row.characterCode))) {
    throw new Error('角色或插画编号无效或重复 ' + row.characterCode);
  }
  rosterIds.add(row.characterCode);
  if (row.isIllustration && (!Number.isInteger(row.baseTier) || row.baseTier < 0 || row.baseTier > 4 ||
      !Array.isArray(row.allowedTiers) || !row.allowedTiers.length ||
      new Set(row.allowedTiers).size !== row.allowedTiers.length ||
      row.allowedTiers.some(tier => !Number.isInteger(tier) || tier < row.baseTier || tier > 4))) {
    throw new Error('插画稀有度无效 ' + row.characterCode);
  }
  for (const image of row.artwork?.files ?? []) {
    const match = image.match(/_(c\d{3,4})_(\d{2})\.(?:avif|webp)$/i);
    const missingBurst = !row.isIllustration && match && missingBurstIds.has((match[1] + '_' + match[2]).toUpperCase());
    if (image && !missingBurst) resources.add(image);
    if (!missingBurst && /\.avif$/i.test(image)) {
      const fallback = image.replace(/\.avif$/i, '.webp');
      if (await resourceSource(fallback).then(() => true, () => false)) resources.add(fallback);
    }
    if (!row.isIllustration && (!match || match[1].toUpperCase() !== row.characterCode)) {
      throw new Error('角色卡面文件的编号须与所属角色一致 ' + image);
    }
    const artworkId = row.isIllustration ? row.characterCode : (match[1] + '_' + match[2]).toUpperCase();
    if (artworkIds.has(artworkId)) throw new Error('卡面编号重复 ' + artworkId);
    artworkIds.add(artworkId);
    for (const finishCode of row.isIllustration
      ? [...cgFinishesForRow(row), ...(row.artwork?.retiredFinishes ?? [])]
      : foilCodes) cardPairs.push([artworkId, finishCode]);
    if (review || !match || row.isIllustration || missingBurst) continue;
    const id = match[1].toLowerCase() + (match[2] === '00' ? '' : '_' + match[2]);
    const clips = voiceGroups.map(group => {
      const stem = ['voice', group, id + '_' + group + '_1'].join('/');
      return voiceFileForStem(stem);
    }).filter(Boolean);
    if (clips.length) voices[id] = clips;
    clips.forEach(file => resources.add(file));
  }
  for (const image of row.portraitArtwork?.files ?? []) {
    if (image.family !== 'portrait' || !image.artworkId || !image.sourceArtworkId ||
        !Array.isArray(image.allowedFinishes) || !image.allowedFinishes.length ||
        new Set(image.allowedFinishes).size !== image.allowedFinishes.length ||
        image.allowedFinishes.some(code => !activeCharacterEffects.some(effect => effect.code === code))) {
      throw new Error('立绘卡面款式清单无效 ' + (image.artworkId || row.characterCode));
    }
    if (image.file) resources.add(image.file);
    if (artworkIds.has(image.artworkId)) throw new Error('卡面编号重复 ' + image.artworkId);
    artworkIds.add(image.artworkId);
    for (const finishCode of [...image.allowedFinishes, ...(image.retiredFinishes ?? []), ...(image.hiddenFinishes ?? [])]) {
      cardPairs.push([image.artworkId, finishCode]);
    }
  }
  if (row.squad?.logoFile) resources.add(row.squad.logoFile);
  if (row.corporation?.logoFile) resources.add(row.corporation.logoFile);
}
/* 插画 CG 也有自己的语音槽：voice/<group>/illustration_001_<group>_1.ogg。 */
if (!review) {
  for (const row of illustrations) {
    const id = String(row.characterCode || '').toLowerCase();
    if (!id) continue;
    const clips = ['Gacha_Get', 'Party_Deploy', 'Npc_Comm']
      .map(group => voiceFileForStem(['voice', group, id + '_' + group + '_1'].join('/')))
      .filter(Boolean);
    if (!clips.length) continue;
    voices[id] = clips;
    clips.forEach(file => resources.add(file));
  }
}
/* 插画或 NPC 立绘可以引用一张现成语音文件，而不是复制一份；自己补录的语音优先。 */
if (!review) {
  const links = cgVoiceLinksData?.links ?? {};
  if (!links || typeof links !== 'object' || Array.isArray(links)) {
    throw new Error('cg-voice-links.json 的 links 必须是对象。');
  }
  for (const [rawId, rawLink] of Object.entries(links)) {
    const id = String(rawId).toLowerCase();
    if (!/^(?:illustration_\d+|c\d{3,4})$/.test(id)) throw new Error('语音链接编号无效：' + rawId);
    let file = typeof rawLink === 'string' ? rawLink : rawLink?.file;
    if (file) {
      const stem = file.replace(/\.(?:ogg|wav|m4a)$/i, '');
      for (const ext of ['.m4a', '.wav', '.ogg']) {
        if (await fs.access(path.join(repoRoot, stem + ext)).then(() => true, () => false)) {
          file = stem + ext;
          break;
        }
      }
    }
    if (!file || !/^voice\/[A-Za-z0-9_]+\/[A-Za-z0-9_.-]+\.(?:m4a|ogg|wav)$/i.test(file)) {
      throw new Error('语音链接文件无效：' + rawId);
    }
    await fs.access(path.join(repoRoot, file)).catch(() => {
      throw new Error('语音链接文件不存在：' + file);
    });
    if (/^c\d{3,4}$/.test(id)) {
      const ownClip = voiceGroups
        .map(group => voiceFileForStem(['voice', group, id + '_' + group + '_1'].join('/')))
        .find(Boolean);
      if (ownClip) continue;
    }
    if (voices[id]?.length) continue;
    voices[id] = [file];
    resources.add(file);
  }
}
/* 只有立绘、没有爆裂卡的角色（如真·马士丁 C9022）用角色编号本身挂语音，key 与立绘 sourceArtworkId 对齐。 */
if (!review) {
  for (const row of characters) {
    if (row.isIllustration || voices[row.characterCode.toLowerCase()]) continue;
    if ((row.artwork?.files ?? []).length) continue;
    if (!(row.portraitArtwork?.files ?? []).some(file => file.sourceArtworkId?.toUpperCase() === row.characterCode)) continue;
    const clips = voiceGroups
      .map(group => voiceFileForStem(['voice', group, row.characterCode.toLowerCase() + '_' + group + '_1'].join('/')))
      .filter(Boolean);
    if (!clips.length) continue;
    voices[row.characterCode.toLowerCase()] = clips;
    clips.forEach(file => resources.add(file));
  }
}
const variantArtworkIds = new Set([...characters].flatMap(row => (row.artwork?.files ?? [])
  .map(file => file.match(/_(c\d{3,4}_(\d{2}))\.(?:avif|webp)$/i))
  .filter(match => match && match[2] !== '00')
  .map(match => match[1].toUpperCase())));
const missingArtworkNames = [...variantArtworkIds].filter(id => !artworkDisplayNames[id]);
const staleArtworkNames = Object.keys(artworkDisplayNames).filter(id => !variantArtworkIds.has(id));
if (missingArtworkNames.length || staleArtworkNames.length) {
  throw new Error(`皮肤卡名映射不完整：缺少 ${missingArtworkNames.join(', ') || '无'}；未匹配 ${staleArtworkNames.join(', ') || '无'}。`);
}
const characterCodes = new Set(characters.map(row => row.characterCode));
for (const [ids, knownIds] of [
  [characterRarity.overspecCharacterCodes, characterCodes],
  [characterRarity.costumeGachaArtworkIds, variantArtworkIds],
  [characterRarity.advancedBurstArtworkIds ?? [], new Set(burstFilesById.keys())],
]) {
  if (!Array.isArray(ids) || ids.length !== new Set(ids).size || ids.some(id => !knownIds.has(id))) {
    throw new Error('角色稀有度名单含重复项或未匹配的编号。');
  }
}
const packageResourceRoots = new Map();
await Promise.all([...resources].map(async relative => {
  packageResourceRoots.set(relative, await resourceSource(relative));
}));

const { retiredArtworkIds, reservedArtworkIds, numbers } = registry;
if (!Array.isArray(retiredArtworkIds) || new Set(retiredArtworkIds).size !== retiredArtworkIds.length ||
    retiredArtworkIds.some(id => !artworkIds.has(id))) {
  throw new Error('退役卡面必须保留在卡面目录中，且编号不得重复。');
}
if (!Array.isArray(reservedArtworkIds) || reservedArtworkIds.some(id => artworkIds.has(id))) {
  throw new Error('历史删除的卡面编号不得重复使用。');
}
const addedNumbers = registerCardNumbers(cardPairs, numbers);
if (addedNumbers && check) throw new Error(`有 ${addedNumbers} 个 UID 待登记，请重新构建。`);
const publicUids = {};
for (const [artwork, finish] of cardPairs) (publicUids[artwork] ??= {})[finish] = numbers[artwork][finish];
const themeArtworks = Object.fromEntries(
  ['bunny', 'swimsuit'].map(theme => {
    const ids = themeTagsData?._artworks?.[theme] ?? [];
    if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length || ids.some(id => !artworkIds.has(id))) {
      throw new Error(`主题卡面名单无效：${theme}`);
    }
    return [theme, ids];
  }),
);
const characterLore = Object.fromEntries(
  Object.entries(characterLoreData?.entries ?? {})
    .filter(([, value]) => value && typeof value === 'object')
    .map(([key, value]) => [key, {
      ...(typeof value.quote === 'string' && value.quote.trim() ? { quote: value.quote.trim() } : {}),
      ...(typeof value.kingdomNote === 'string' && value.kingdomNote.trim() ? { kingdomNote: value.kingdomNote.trim() } : {}),
      ...(typeof value.kingdomSpeaker === 'string' && value.kingdomSpeaker.trim() ? { kingdomSpeaker: value.kingdomSpeaker.trim() } : {}),
    }])
    .filter(([, value]) => value.quote || value.kingdomNote),
);
const cardData = {
  characters, illustrations, ...(!review && { voices }), artworkDisplayNames, characterRarity, localizedNames,
  albumCatalog, themeArtworks, characterLore, illustrationBgm,
  publicUids, oneTimeCharacterCodes, retiredArtworkIds: [...new Set([
    ...retiredArtworkIds, ...unboundPortraitIds, ...missingBurstIds,
    ...sourceIllustrations.filter(row => row.retiredMissing).map(row => row.characterCode),
  ])].filter(id => !playablePortraitIds.has(id)),
  ...(soundTrial && {
    soundEffects: Object.fromEntries(trialSfxFiles.map(({ key, target }) => [key, target])),
    initialGuaranteedPacks: 3,
    initialThreeCardPacks: 1,
    trialSaveKey: 'nikke-card-archive-audio-trial-' + encodeURIComponent(path.basename(path.resolve(release))),
  }),
};
if (webpOnly) {
  const checked = new Map();
  const webpFor = async file => {
    if (!file || !/\.avif$/i.test(file)) return file;
    const fallback = file.replace(/\.avif$/i, '.webp');
    if (!checked.has(fallback)) checked.set(fallback, await resourceSource(fallback).then(() => true, () => false));
    if (!await checked.get(fallback)) throw new Error('缺少 WebP 回退：' + fallback);
    resources.add(fallback);
    return fallback;
  };
  for (const row of [...characters, ...illustrations]) {
    if (row.artwork?.files) row.artwork.files = await Promise.all(row.artwork.files.map(webpFor));
    for (const image of row.portraitArtwork?.files ?? []) image.file = await webpFor(image.file);
  }
}
const poolSections = ['02-card-model.js', '03-card-catalog.js', '04-pack-definitions-and-draw.js'];
const poolCode = poolSections.map(name => parts[buildSections.indexOf(name)]).join('\n');
new Script(poolCode + '\n})();', {filename: 'build-card-pools.js'}).runInNewContext({
  document: {documentElement: {dataset: {}}},
  window: {...foilContext.window, NIKKE_CARD_DATA: cardData},
});
if (addedNumbers && !release && !review) await fs.writeFile(path.join(dataDir, 'card-uid-registry.json'), formatCardUidRegistry(registry), 'utf8');

const runtime = [
  // Adjacent splits preserve their original source bytes; other sections keep the existing separator.
  ['main.js', parts.map((part, i) => (i && !['05-localization.js', '06-visual-effects.js'].includes(buildSections[i]) ? '\n' : '') + part).join('')],
  ['data/cards.js', 'window.NIKKE_CARD_DATA=' + JSON.stringify(cardData) + ';\n'],
  ['data/foils.js', foilNames + '\n' + foilEditionConfig],
];
const markup = await fs.readFile(path.join(gameDir, gamePage), 'utf8');
// Keep the current game and generated packages free of the historical prototype name.
const retiredName = ['100', 'bcards'].join('');
function assertCurrentName(label, content) {
  if ((label + '\n' + content).toLowerCase().includes(retiredName)) {
    throw new Error('游戏内容包含旧原型名称：' + label);
  }
}
// Check maintained documentation as well; archives and third-party references retain provenance.
async function checkDocs(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!['vendor', 'node_modules', 'references'].includes(entry.name)) await checkDocs(file);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      if ((await fs.readFile(file, 'utf8')).toLowerCase().includes(retiredName)) {
        throw new Error('项目说明包含旧原型名称：' + path.relative(repoRoot, file));
      }
    }
  }
}
for (const entry of await fs.readdir(repoRoot, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
    assertCurrentName(entry.name, await fs.readFile(path.join(repoRoot, entry.name), 'utf8'));
  }
}
await checkDocs(devDir);
const legacyPrototypeDir = path.join(repoRoot, 'archive', '04-旧原型', '游戏原型');
if (await fs.stat(legacyPrototypeDir).then(() => true, () => false)) await checkDocs(legacyPrototypeDir);
assertCurrentName(gamePage, markup);
for (const [name, content] of runtime) assertCurrentName(name, content);
for (const name of ['style.css', 'vendor/cards-css-runtime/browser.js', 'vendor/cards-css-runtime/browser.css']) {
  assertCurrentName(name, await fs.readFile(path.join(gameDir, name), 'utf8'));
}
/* 防回撤闸门：产物里已有的关键修复，如果源分区里没有，就拒绝覆盖 main.js。
   历史上图鉴/展馆修复与语音波形都是只改了 main.js，重跑构建就被整份抹掉。 */
const mainFixMarkers = [
  [/retiredOrHidden/, '图鉴：退役款仍登记卡面'],
  [/function syncCardVoiceWave\(/, '语音波形：只读进度条组件'],
  [/function goddessMedalLayers\(/, '展馆：多层浮雕勋章'],
  [/album-prism-fx/, '图鉴：满集棱镜皇冠'],
];
for (const [name, content] of runtime) {
  new Script(content, { filename: name });
  if (review || release) continue;
  const target = path.join(gameDir, name);
  if (check) {
    if (await fs.readFile(target, 'utf8') !== content) throw new Error(name + ' 需要重新构建。');
  } else {
    if (name === 'main.js') {
      const previous = await fs.readFile(target, 'utf8').catch(() => '');
      const lost = mainFixMarkers.filter(([re]) => re.test(previous) && !re.test(content)).map(([, label]) => label);
      if (lost.length) {
        throw new Error('源分区缺少 main.js 里已有的修复，拒绝覆盖：\n  - ' + lost.join('\n  - ') +
          '\n请先把这些修复补进 development/src/sections/，再重新构建。');
      }
    }
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content, 'utf8');
  }
}
console.log((check ? '已核对' : '已构建') + ' ' + buildSections.length + ' 个脚本分区、' + artworkIds.size + ' 张卡面。');

for (const relative of review || release ? [] : foilFiles) {
  const source = path.join(foilStudyDir, relative);
  const target = path.join(foilRuntimeDir, relative);
  const content = await fs.readFile(source);
  if (/\.(?:css|js|md)$/i.test(relative)) assertCurrentName(relative, content.toString('utf8'));
  if (check) {
    const current = await fs.readFile(target).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (!current?.equals(content)) throw new Error('foil-runtime/' + relative + ' 需要同步。');
  } else {
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content);
  }
}

if (release || review) {
  const out = path.resolve(release ?? review);
  const assetMarkup = markup.replace('data-asset-root="../"', 'data-asset-root="./assets/"');
  const packageMarkup = review ? assetMarkup.replace('<html ', '<html data-private-review ') : assetMarkup;
  await fs.mkdir(out);
  const files = ['style.css',
    'vendor/cards-css-runtime/browser.js', 'vendor/cards-css-runtime/browser.css',
    'fonts/archive-regular.woff', 'fonts/archive-bold.woff',
    'fonts/sig-great-vibes.woff2', 'fonts/sig-allura.woff2',
    'fonts/sig-mr-dafoe.woff2', 'fonts/sig-windsong.woff2', 'fonts/sig-satisfy.woff2'];
  await fs.writeFile(path.join(out, review ? reviewPage : 'index.html'), packageMarkup, 'utf8');
  const copy = async (root, file, target) => {
    const to = path.join(out, target);
    await fs.mkdir(path.dirname(to), { recursive: true });
    await fs.copyFile(path.join(root, file), to);
  };
  for (const [name, content] of runtime) {
    const target = path.join(out, name);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content, 'utf8');
  }
  for (const file of files) await copy(gameDir, file, file);
  for (const file of foilFiles) {
    const target = file.endsWith('/LICENSE') ? file + '.md' : file;
    if (file === 'references/POKEMON-CSS-ATTRIBUTION.md') {
      const attribution = await fs.readFile(path.join(foilStudyDir, file), 'utf8');
      await fs.mkdir(path.join(out, 'foil-runtime', 'references'), { recursive: true });
      await fs.writeFile(path.join(out, 'foil-runtime', target), attribution.replaceAll('/LICENSE`', '/LICENSE.md`'), 'utf8');
    } else {
      await copy(foilStudyDir, file, 'foil-runtime/' + target);
    }
  }
  for (const file of trialSfxFiles) await copy(repoRoot, file.source, 'assets/' + file.target);
  await copy(repoRoot, 'sfx/common_reward.ogg', 'assets/sfx/common_reward.ogg').catch(() => {});
  if (soundTrial) {
    const soundNotes = [
      'NIKKE 原作音效试玩包映射',
      '',
      ...trialSfxFiles.map(file => `${file.label}：${file.originalId} → ${file.target}`),
      '',
      '试玩初始存档含 3 个 base:5 五张保底包、1 个 base:3 三张测试包和 10 个 base:1 单张包；保底包默认选中。',
      '未列出的动作继续使用合成音效；声音由游戏内音效开关控制。',
    ].join('\n') + '\n';
    await fs.writeFile(path.join(out, '音效映射.txt'), soundNotes, 'utf8');
  }
  await copy(gameDir, 'vendor/cards-css-runtime/LICENSE', 'vendor/cards-css-runtime/LICENSE.md');
  await copy(gameDir, 'fonts/OFL.txt', 'fonts/OFL.md');
  await copy(gameDir, 'fonts/SIGNATURE-FONTS-OFL.txt', 'fonts/SIGNATURE-FONTS-OFL.md');
  let copiedResources = 0;
  for (const file of resources) {
    const isUnusedFallback =
      (avifOnly && /^(?:卡面图|卡面图2|卡面图3)\/[^/]+\.webp$/i.test(file) && resources.has(file.replace(/\.webp$/i, '.avif'))) ||
      (webpOnly && /^(?:卡面图|卡面图2|卡面图3)\/[^/]+\.avif$/i.test(file));
    if (isUnusedFallback) continue;
    await copy(packageResourceRoots.get(file) ?? repoRoot, file, 'assets/' + file);
    copiedResources++;
  }
  /* 商店店长的柜台立绘写在 HTML 里（./assets/npc/…），不属于卡面资源清单，单独随包发布。 */
  for (const file of await fs.readdir(path.join(gameDir, 'assets', 'npc')).catch(() => [])) {
    if (!/\.(?:avif|webp)$/i.test(file)) continue;
    // HTML 已统一引用 .webp，同名 AVIF 不再随包发布，避免移动端反复解码失败。
    if (/\.avif$/i.test(file) && await fs.access(path.join(gameDir, 'assets', 'npc', file.replace(/\.avif$/i, '.webp'))).then(() => true, () => false)) continue;
    await copy(path.join(gameDir, 'assets'), 'npc/' + file, 'assets/npc/' + file);
    copiedResources++;
  }
  if (review) {
    await copy(devDir, 'review/README.txt', 'README.txt');
    const { writeReviewLeaderboard } = await import('../server/build-review.mjs');
    await writeReviewLeaderboard(out);
    const { writeReviewRateTool } = await import('./write-review-rate-tool.mjs');
    await writeReviewRateTool(out, reviewPage);
  }
  console.log((review ? '审阅目录 ' : '发布目录 ') + out + '，包含 ' + copiedResources + ' 个游戏素材。');
}
