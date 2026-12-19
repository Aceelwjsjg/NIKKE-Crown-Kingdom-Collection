const fs = require('fs');
const repo = 'U:/nikke视频/开包小游戏';
const src = fs.readFileSync(repo + '/prototype/data/cards.js', 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
const album = D.albumCatalog.artworks;
const cnt = {}; let total = 0; const nulls = [];
for (const row of D.characters) {
  const faces = [...(row.artwork?.files || []), ...(row.portraitArtwork?.files || [])].filter(f => !f.retired);
  for (const f of faces) {
    total++;
    const code = album[f.artworkId]?.corporation || row.corporation?.code || null;
    const key = code || 'null';
    cnt[key] = (cnt[key] || 0) + 1;
    if (!code) nulls.push(f.artworkId + ' (' + row.characterCode + ' ' + row.name + ')');
  }
}
for (const row of D.illustrations) {
  const faces = [...(row.artwork?.files || []), ...(row.portraitArtwork?.files || [])].filter(f => !f.retired);
  for (const f of faces) { total++; cnt.ILLUSTRATION = (cnt.ILLUSTRATION || 0) + 1; }
}
console.log('faces total', total);
console.log(JSON.stringify(cnt, null, 0));
console.log('no-corp faces', nulls.length);
