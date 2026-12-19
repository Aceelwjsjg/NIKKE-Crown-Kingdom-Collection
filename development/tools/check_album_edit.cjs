const fs = require('fs');
const repo = 'U:/nikke视频/开包小游戏';
const src = fs.readFileSync(repo + '/prototype/data/cards.js', 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
const album = D.albumCatalog.artworks;
const targets = ['C610_00', 'PORTRAIT_C610', 'PORTRAIT_C853', 'PORTRAIT_C9021', 'PORTRAIT_C9021_01', 'PORTRAIT_C940', 'PORTRAIT_C990'];
for (const id of targets) {
  const a = album[id];
  console.log(id, '|', a ? `${a.corporation}/${a.corporationName} | ${a.albumGroup} | name=${a.displayName}` : 'MISSING');
}
// row-level corporation for synthetic characters
for (const row of [...D.characters, ...D.illustrations]) {
  if (['C610', 'C853', 'C9021', 'C940', 'C990', 'C610_00'].includes(row.characterCode)) {
    console.log('row', row.characterCode, row.name, '->', row.corporation?.code, '| tags:', row.tags?.corporation, '| artworks:', (row.artwork?.files || []).length + (row.portraitArtwork?.files || []).length);
  }
}
// distribution
const cnt = {};
for (const row of [...D.characters, ...D.illustrations]) {
  const a = album[row.characterCode];
  const code = a?.corporation || row.corporation?.code || null;
  cnt[code || 'null'] = (cnt[code || 'null'] || 0) + 1;
}
console.log('rows by corp:', JSON.stringify(cnt));
const cntArt = {};
for (const [id, a] of Object.entries(album)) {
  const c = a.corporation || 'null';
  cntArt[c] = (cntArt[c] || 0) + 1;
}
console.log('album by corp:', JSON.stringify(cntArt), 'total', Object.keys(album).length);
