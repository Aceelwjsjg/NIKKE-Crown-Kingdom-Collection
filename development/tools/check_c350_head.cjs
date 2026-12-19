const { execSync } = require('child_process');
const repo = 'U:/nikke视频/开包小游戏';
const src = execSync('git show HEAD:prototype/data/cards.js', { cwd: repo, maxBuffer: 64 * 1024 * 1024 }).toString('utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).replace(/;\s*$/, ''));
const all = [...D.characters, ...D.illustrations];
for (const row of all) {
  for (const e of row.portraitArtwork?.files || []) {
    if (e.artworkId === 'PORTRAIT_C350_OLD') {
      console.log('HEAD row:', row.characterCode, row.name, 'corp=', row.corporation?.code);
      console.log('portrait:', JSON.stringify({ advanced: e.advanced, tierByFinish: e.tierByFinish, rarityTier: e.rarityTier }));
    }
  }
  for (const f of row.artwork?.files || []) {
    if (/_C350_OLD\./i.test(f)) console.log('HEAD burst file:', row.characterCode, f);
  }
}
