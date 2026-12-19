/* 最终清单：归属为空的卡面，按类别分组；以及工作簿写了企业但代码为空的那几张。 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'prototype', 'data', 'cards.js'), 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
const chars = D.characters || [];
const catalog = D.albumCatalog.artworks || {};
const PREFIX_CODE = { 米西利斯: 'MISSILIS', 极乐净土: 'ELYSION', 泰特拉: 'TETRA', 朝圣者: 'PILGRIM', 反常: 'ABNORMAL', 异常: 'ABNORMAL', 其他: null };

const out = [];
for (const row of chars) {
  const rowCorp = row.corporation?.code || null;
  const add = (kind, id, cat) => {
    const meta = catalog[id];
    const corp = meta?.corporation ?? rowCorp ?? null;
    const group = meta?.albumGroup || '';
    const pre = group ? group.split('-')[0] : '';
    out.push({ kind, id, name: row.name || '(无名)', code: row.characterCode, corp, group, pre, cat: cat || '' });
  };
  for (const f of row.artwork?.files || []) {
    const m = String(f).match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i);
    add('爆裂', m ? m[1].toUpperCase() : String(f), '');
  }
  for (const e of row.portraitArtwork?.files || []) add('立绘', e.artworkId, e.category);
}

const ill = (D.illustrations || []).map(r => ({ id: r.characterCode, name: r.name, corp: r.corporation?.code || null }));
console.log('CG 插画：', ill.length, '全部归属=', [...new Set(ill.map(i => i.corp))].join(','));

const nulls = out.filter(r => !r.corp);
const otherCat = nulls.filter(r => r.cat === 'other');
const noCat = nulls.filter(r => r.cat !== 'other');
console.log('\n无企业代码合计', nulls.length, ' 其中 category=other（→其他）', otherCat.length, ' 非 other（→特殊档案）', noCat.length);

console.log('\n【A】非 other 且无企业：会落到"特殊档案"而不是"其他"');
for (const r of noCat) console.log(`  ${r.kind}\t${r.id}\t${r.name}\tgroup=${r.group || '(无)'}`);

console.log('\n【B】albumGroup 写了企业、但代码为空：归属会掉出去');
for (const r of nulls.filter(r => r.pre && PREFIX_CODE[r.pre])) console.log(`  ${r.kind}\t${r.id}\t${r.name}\t${r.group}\tcat=${r.cat || '-'}`);

console.log('\n【C】category=other 且无企业（正常归"其他"）');
for (const r of otherCat) console.log(`  ${r.id}\t${r.name}`);

const otherWithCorp = out.filter(r => r.cat === 'other' && r.corp);
console.log('\n【D】category=other 但有企业代码：不算"其他"，会挂到企业下，共', otherWithCorp.length);
const grp = new Map();
for (const r of otherWithCorp) (grp.get(r.corp) || grp.set(r.corp, []).get(r.corp)).push(`${r.name}(${r.id})`);
for (const [k, v] of grp) console.log(' ', k, v.length, '→', v.join(' '));
