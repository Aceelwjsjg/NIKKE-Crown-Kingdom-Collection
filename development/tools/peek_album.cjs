const fs = require('fs');
const p = 'U:/nikke视频/开包小游戏/development/data/album-catalog.json';
const t = fs.readFileSync(p, 'utf8');
const ids = ['C610_00', 'PORTRAIT_C853', 'PORTRAIT_C9021', 'PORTRAIT_C9021_01', 'PORTRAIT_C940', 'PORTRAIT_C989', 'PORTRAIT_C990', 'PORTRAIT_C991', 'PORTRAIT_C993', 'PORTRAIT_C610'];
for (const id of ids) {
  const i = t.indexOf('"' + id + '": {');
  if (i < 0) { console.log('---- ', id, ' NOT FOUND'); continue; }
  const end = t.indexOf('},', i);
  console.log('---- ' + id + ' @' + i);
  console.log(t.slice(i, end + 2));
}
