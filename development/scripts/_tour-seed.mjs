import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const outDir = path.join(repoRoot, 'prototype');

globalThis.window = {};
const src = fs.readFileSync(path.join(outDir, 'data', 'cards.js'), 'utf8');
// eslint-disable-next-line no-eval
(0, eval)(src);
const data = globalThis.window.NIKKE_CARD_DATA;
const publicUids = data.publicUids || {};

const allKeys = [];
const artworkIds = [];
for (const artworkId of Object.keys(publicUids)) {
  artworkIds.push(artworkId);
  for (const finish of Object.keys(publicUids[artworkId])) allKeys.push(JSON.stringify([artworkId, finish]));
}

const copies = {};
for (const artworkId of artworkIds) copies[artworkId] = 6;

/* 展示柜：三张高稀有度立绘 */
const showcaseCards = [
  ['PORTRAIT_C010', 'foil_ygo_ser'],
  ['PORTRAIT_C291', 'foil_ygo_ghost'],
  ['PORTRAIT_C973', 'foil_ygo_ser'],
].map(([id, fin]) => (publicUids[id] && publicUids[id][fin] !== undefined ? JSON.stringify([id, fin]) : null))
  .filter(Boolean);

const tour = {
  foilMigrationRevision: 1,
  starterSupply: true,
  starterUrSeen: true,
  batchStageMode: true,
  corpWishlist: '',
  keys: allKeys,
  copies,
  favorites: showcaseCards.slice(0, 3),
  reveal: null,
  draws: 1386,
  sound: true,
  guideSeen: true,
  packs: {
    'base:1': 30,
    'base:5': 24,
    'pilgrim:5': 12,
    'ssr_plus:5': 12,
    'elysion:5': 8,
    'missilis:5': 8,
    'tetra:5': 8,
    'bunny:5': 6,
    'swimsuit:5': 6,
    'other:5': 6,
  },
  chests: 24,
  wallet: 999999,
  pity: { off: false, boost: 0 },
  pitySR: { off: false, boost: 0 },
  urPity: 126,
  currentPack: 'base:1',
  market: null,
  freeMarket: null,
  trophy: {
    seen: {},
    n: { appleTree: 200, twin: 30, hotMax: 12, dryMax: 10, night: 120, dawn: 120 },
    kinds: [],
    day: '',
  },
  level: { lv: 112, charge: 0, tints: [] },
  playSeconds: 123456,
  showcase: {
    bgKey: '',
    bgStyle: 'clear',
    cards: showcaseCards,
    medals: [],
    stickers: ['prism_gem', 'crown_gold', 'star_sparkle', 'wings_silver'],
    medalPos: {},
  },
  /* 只保留隐藏的 starter_chime_ur 解锁标记：商店/展馆常开，且所有 NPC 通讯都是未触发状态 */
  commsSeen: ['starter_chime_ur'],
  dryNewArts: 0,
  drySupplyStep: 0,
};

for (const id of [
  'hidden_andersen', 'hidden_ceos', 'hidden_pretty', 'hidden_enikk',
  'hidden_unlock_c016', 'hidden_unlock_c017', 'hidden_unlock_c018', 'hidden_unlock_c019',
  'hidden_goddess', 'hidden_old_tales',
]) tour.trophy.seen[id] = 1;

fs.writeFileSync(path.join(outDir, '_tourC.json'), JSON.stringify(tour), 'utf8');
console.log('keys', allKeys.length, 'bytes', fs.statSync(path.join(outDir, '_tourC.json')).size);
