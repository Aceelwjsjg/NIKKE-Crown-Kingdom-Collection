/* 审计：每张卡（每个 artwork×finish 变体）在游戏里会显示成哪个归属。
   目的：确认归属是否只落在 米西利斯 / 极乐净土 / 泰特拉 / 朝圣者 / 反常 / 插画 / 其他 这 7 类里。 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const dataPath = path.join(root, 'prototype', 'data', 'cards.js');
const src = fs.readFileSync(dataPath, 'utf8');
const json = src.slice(src.indexOf('=') + 1).replace(/;\s*$/, '');
const D = JSON.parse(json);

const chars = D.characters || [];
console.log('characters:', chars.length);

// 1) 角色层面的 corporation 字段统计
const corpField = new Map();
const missingCorp = [];
const noCode = [];
for (const c of chars) {
  const cor = c.corporation;
  const code = cor && cor.code ? cor.code : '(none)';
  if (!cor || !cor.code) (cor ? noCode : missingCorp).push(c);
  const key = code;
  if (!corpField.has(key)) corpField.set(key, { count: 0, nameZhCN: new Set(), samples: [] });
  const rec = corpField.get(key);
  rec.count++;
  if (cor && cor.nameZhCN) rec.nameZhCN.add(cor.nameZhCN);
  if (rec.samples.length < 6) rec.samples.push(`${c.characterCode} ${c.name}`);
}
console.log('\n== corporation.code 分布（角色数）==');
for (const [code, rec] of [...corpField.entries()].sort((a, b) => b[1].count - a[1].count)) {
  console.log(String(code).padEnd(12), String(rec.count).padStart(4), [...rec.nameZhCN].join('/'), '|', rec.samples.join(' , '));
}
if (missingCorp.length) {
  console.log('\n== 完全没有 corporation 字段的角色 ==');
  for (const c of missingCorp) console.log(' ', c.characterCode, c.name, 'isIllustration=', c.isIllustration);
}
if (noCode.length) {
  console.log('\n== 有 corporation 但没有 code 的角色 ==');
  for (const c of noCode) console.log(' ', c.characterCode, c.name, JSON.stringify(c.corporation));
}

// 2) main.js 里如何给"插画"和"其他"分类
const main = fs.readFileSync(path.join(root, 'prototype', 'main.js'), 'utf8');
const lines = main.split(/\r?\n/);
const hits = [];
const re = /NIKKE_CORPORATION|corporation\?\.code|corporation\.code|'illustration'|isIllustration|category==='other'/;
lines.forEach((l, i) => { if (re.test(l)) hits.push([i + 1, l.trim()]); });
console.log('\n== main.js 中判定归属/分类的位置（前 40 条）==');
for (const [n, l] of hits.slice(0, 40)) console.log(String(n).padStart(5), l.slice(0, 220));
console.log('总命中', hits.length);

// 3) 插画角色（isIllustration）列表
const ill = chars.filter(c => c.isIllustration);
console.log('\n== isIllustration 的角色 ==', ill.length);
for (const c of ill.slice(0, 30)) console.log(' ', c.characterCode, c.name, 'corp=', c.corporation && c.corporation.code);
if (ill.length > 30) console.log('  ...');

// 4) tags 里是否有 corporation 冲突
const tagCorp = new Map();
for (const c of chars) {
  const t = c.tags && c.tags.corporation;
  if (Array.isArray(t)) for (const v of t) tagCorp.set(v, (tagCorp.get(v) || 0) + 1);
}
console.log('\n== tags.corporation 分布 ==');
for (const [k, v] of [...tagCorp.entries()].sort((a, b) => b[1] - a[1])) console.log(' ', String(k).padEnd(14), v);

// 5) 冲突：tags.corporation 与 corporation.code 不一致
let mism = 0;
for (const c of chars) {
  const t = c.tags && c.tags.corporation;
  const code = c.corporation && c.corporation.code;
  if (Array.isArray(t) && code && !t.includes(code)) {
    mism++;
    if (mism <= 20) console.log('  不一致:', c.characterCode, c.name, 'code=', code, 'tags=', t.join(','));
  }
}
console.log('tags 与 code 不一致的角色数：', mism);
