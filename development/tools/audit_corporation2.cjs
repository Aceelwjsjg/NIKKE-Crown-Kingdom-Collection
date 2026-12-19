/* 审计 2：按游戏实际用于图鉴归属的字段（albumCorporation）统计每张卡面的归属。 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'prototype', 'data', 'cards.js'), 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));

const chars = D.characters || [];
const catalog = D.albumCatalog && D.albumCatalog.artworks || {};
console.log('characters:', chars.length, ' catalog artworks:', Object.keys(catalog).length);

const CORPORA = new Set(['MISSILIS', 'ELYSION', 'TETRA', 'PILGRIM', 'ABNORMAL']);

// 复刻 main.js 的字段来源
function artIds(row) {
  const ids = [];
  for (const f of row.artwork?.files || []) {
    const m = String(f).match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i);
    if (m) ids.push(m[1].toUpperCase());
  }
  for (const e of row.portraitArtwork?.files || []) if (e.artworkId) ids.push(e.artworkId);
  return ids;
}

const stats = new Map();
const diffCorp = [];
const nullCorp = [];
const unknownGroupPrefix = new Map();
let totalArt = 0;

for (const row of chars) {
  const rowCorp = row.corporation?.code || null;
  if (row.isIllustration) {
    const meta = catalog[row.characterCode];
    const corp = meta?.corporation ?? rowCorp ?? null;
    totalArt += (row.artwork?.files || []).length || 1;
    const key = corp || '(null)';
    stats.set(key, (stats.get(key) || 0) + 1);
    if (!corp) nullCorp.push(['cg', row.characterCode, row.name, 'illustration', meta?.albumGroup]);
    continue;
  }
  for (const f of row.artwork?.files || []) {
    const m = String(f).match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i);
    const id = m ? m[1].toUpperCase() : String(f);
    const meta = catalog[id];
    const corp = meta?.corporation ?? rowCorp ?? null;
    totalArt++;
    const key = corp || '(null)';
    stats.set(key, (stats.get(key) || 0) + 1);
    if (meta?.corporation && rowCorp && meta.corporation !== rowCorp) diffCorp.push(['burst', id, row.name, rowCorp, meta.corporation, meta.albumGroup]);
    if (!corp) nullCorp.push(['burst', id, row.name, '', meta?.albumGroup]);
    const g = meta?.albumGroup;
    if (g) { const pre = String(g).split('-')[0]; unknownGroupPrefix.set(pre, (unknownGroupPrefix.get(pre) || 0) + 1); }
  }
  for (const e of row.portraitArtwork?.files || []) {
    const meta = catalog[e.artworkId];
    const corp = meta?.corporation ?? rowCorp ?? null;
    totalArt++;
    const key = corp || '(null)';
    stats.set(key, (stats.get(key) || 0) + 1);
    if (meta?.corporation && rowCorp && meta.corporation !== rowCorp) diffCorp.push(['portrait', e.artworkId, row.name, rowCorp, meta.corporation, meta.albumGroup, e.category]);
    if (!corp) nullCorp.push(['portrait', e.artworkId, row.name, e.category || '', meta?.albumGroup]);
    const g = meta?.albumGroup;
    if (g) { const pre = String(g).split('-')[0]; unknownGroupPrefix.set(pre, (unknownGroupPrefix.get(pre) || 0) + 1); }
  }
}

console.log('\n总卡面（artwork）:', totalArt);
console.log('\n== albumCorporation 分布（卡面数）==');
for (const [k, v] of [...stats.entries()].sort((a, b) => b[1] - a[1])) console.log(' ', String(k).padEnd(10), v);

console.log('\n== 超出 5 个企业代码的归属 ==', [...stats.keys()].filter(k => k !== '(null)' && !CORPORA.has(k)));

console.log('\n== albumGroup 前缀分布（工作簿的归属前缀）==');
for (const [k, v] of [...unknownGroupPrefix.entries()].sort((a, b) => b[1] - a[1])) console.log(' ', String(k).padEnd(8), v);

console.log('\n== 数据冲突：albumCatalog 与 角色行 corporation 不一致 ==', diffCorp.length);
for (const d of diffCorp.slice(0, 60)) console.log('  ', d.join(' | '));

console.log('\n== 完全没有归属的卡面 ==', nullCorp.length);
const byCat = new Map();
for (const n of nullCorp) { const k = `${n[0]}/${n[3] || '-'}`; byCat.set(k, (byCat.get(k) || 0) + 1); }
for (const [k, v] of [...byCat.entries()].sort((a, b) => b[1] - a[1])) console.log('  ', k, v);
console.log('  样例:');
for (const n of nullCorp.slice(0, 40)) console.log('    ', n.join(' | '));
