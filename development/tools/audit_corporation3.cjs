/* 审计 3：albumGroup 的归属前缀 vs 实际 corporation 代码，以及插画的归属情况。 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'prototype', 'data', 'cards.js'), 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
const chars = D.characters || [];
const catalog = D.albumCatalog && D.albumCatalog.artworks || {};

const PREFIX_CODE = { 米西利斯: 'MISSILIS', 极乐净土: 'ELYSION', 泰特拉: 'TETRA', 朝圣者: 'PILGRIM', 反常: 'ABNORMAL', 异常: 'ABNORMAL', 其他: null };

const rows = [];
for (const row of chars) {
  const rowCorp = row.corporation?.code || null;
  const push = (kind, id, extra = {}) => {
    const meta = catalog[id];
    const corp = meta?.corporation ?? rowCorp ?? null;
    const group = meta?.albumGroup || null;
    const pre = group ? String(group).split('-')[0] : null;
    rows.push({ kind, id, name: row.name, code: row.characterCode, isIll: !!row.isIllustration, corp, group, pre, cat: extra.cat, rowCorp });
  };
  if (row.isIllustration) { push('cg', row.characterCode); continue; }
  for (const f of row.artwork?.files || []) {
    const m = String(f).match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i);
    push('burst', m ? m[1].toUpperCase() : String(f));
  }
  for (const e of row.portraitArtwork?.files || []) push('portrait', e.artworkId, { cat: e.category });
}

console.log('卡面总数', rows.length);

// 1) 前缀是某企业、但 corp 为空 → 显示会掉到"其他/特殊档案"
const prefixButNoCorp = rows.filter(r => r.pre && PREFIX_CODE[r.pre] && !r.corp);
console.log('\n== albumGroup 写了企业，但 corporation 为空（会显示成 其他/特殊档案）==', prefixButNoCorp.length);
for (const r of prefixButNoCorp) console.log('  ', r.kind, r.id, r.name, '| group=', r.group, '| cat=', r.cat ?? '-');

// 2) 前缀与 corp 冲突
const conflict = rows.filter(r => r.pre && PREFIX_CODE[r.pre] && r.corp && PREFIX_CODE[r.pre] !== r.corp);
console.log('\n== albumGroup 前缀与 corporation 代码冲突 ==', conflict.length);
for (const r of conflict) console.log('  ', r.kind, r.id, r.name, '| group=', r.group, '| corp=', r.corp);

// 3) 没有 albumGroup 的卡面
const noGroup = rows.filter(r => !r.group);
console.log('\n== 没有 albumGroup 的卡面 ==', noGroup.length);
for (const r of noGroup.slice(0, 40)) console.log('  ', r.kind, r.id, r.name, '| corp=', r.corp, '| cat=', r.cat ?? '-');

// 4) 插画
const ill = rows.filter(r => r.isIll);
const illStats = new Map();
for (const r of ill) illStats.set(r.corp || '(null)', (illStats.get(r.corp || '(null)') || 0) + 1);
console.log('\n== 插画（family=cg）的归属分布，共', ill.length, '==');
for (const [k, v] of [...illStats.entries()].sort((a, b) => b[1] - a[1])) console.log('  ', k, v);

// 5) "其他" 类里，有些其实挂了企业代码（isStoryNpc）
const otherWithCorp = rows.filter(r => r.cat === 'other' && r.corp);
console.log('\n== category=other 但仍有企业代码的卡面（归为 特殊档案）==', otherWithCorp.length);
for (const r of otherWithCorp.slice(0, 30)) console.log('  ', r.id, r.name, r.corp);

// 6) 反常名单
console.log('\n== 反常（ABNORMAL）名单 ==');
for (const r of rows.filter(r => r.corp === 'ABNORMAL')) console.log('  ', r.kind, r.id, r.name, '| group=', r.group);
