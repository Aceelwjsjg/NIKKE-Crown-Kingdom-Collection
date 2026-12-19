const fs = require('fs');
const p = 'U:/nikke视频/开包小游戏/development/data/album-catalog.json';
const raw = fs.readFileSync(p, 'utf8');
const doc = JSON.parse(raw);
for (const id of ['C610_00', 'PORTRAIT_C610']) {
  const e = doc.artworks[id];
  if (!e) { console.log('missing', id); continue; }
  e.albumGroup = '其他-机甲神谢芙蒂';
  e.corporation = null;
  e.corporationName = '其他';
  console.log(id, '->', e.albumGroup, e.corporation, e.corporationName);
}
const out = JSON.stringify(doc, null, 2) + (raw.endsWith('\n') ? '\n' : '');
fs.writeFileSync(p, out, 'utf8');
console.log('saved, artworks =', Object.keys(doc.artworks).length);
