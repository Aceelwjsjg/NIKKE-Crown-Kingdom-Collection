import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = 'U:/nikke视频/开包小游戏';
const sectionsDir = path.join(root, 'development/src/sections');
const order = [
  '02-card-model.js', '03-card-catalog.js', '03-pack-cover-data.js', '03-art-and-pack-rendering.js',
  '04-pack-definitions-and-draw.js', '04-economy-rules.js', '05-save.js', '05-localization.js',
  '06-sound.js', '06-visual-effects.js', '07-card-interface.js', '08-pack-opening.js',
  '09-album.js', '09-game-interface.js', '09-market.js', '10-level-and-chests.js',
  '12-toy-platform.js', '12-ranked-play.js', '12-ranked-view.js', '11-medal-art.js',
  '11-trophies-and-startup.js',
];
const noSeparator = new Set(['05-localization.js', '06-visual-effects.js']);
const takeTheirs = [1, 2, 4, 5, 6, 8, 10, 11, 12, 13, 14, 15, 17, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 42, 43, 44, 45, 46, 47];

const texts = new Map();
for (const name of order) texts.set(name, (await readFile(path.join(sectionsDir, name), 'utf8')).replace(/\r/g, ''));
let built = '';
const secStartLine = new Map();
for (let i = 0; i < order.length; i++) {
  const name = order[i];
  if (i && !noSeparator.has(name)) built += '\n';
  secStartLine.set(name, built.split('\n').length);
  built += texts.get(name);
}
const mineText = (await readFile(path.join(root, 'outputs/main-merge/main.mine.js'), 'utf8')).replace(/\r/g, '');
if (built !== mineText) { console.error('拼接结果与 main.mine.js 不一致'); process.exit(1); }
const flat = built.split('\n');
const sectionOf = lineNo => { let found = order[0]; for (const name of order) if (secStartLine.get(name) <= lineNo) found = name; return found; };

const diff = (await readFile(path.join(root, 'outputs/main-merge/branch.diff'), 'utf8')).split(/\r?\n/);
let hunk = null; const hunks = [];
for (const line of diff) {
  const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/.exec(line);
  if (m) { hunk = { no: hunks.length + 1, mineLine: +m[1], body: [] }; hunks.push(hunk); continue; }
  if (!hunk) continue;
  if (/^[-+ ]/.test(line)) hunk.body.push(line);
}

const perFile = new Map();
const problems = [];
for (const h of hunks) {
  if (!takeTheirs.includes(h.no)) continue;
  // 逐行走一遍 body，确定每处改动的绝对行号与期望内容
  let cursor = h.mineLine;
  const ops = [];
  let ok = true;
  for (const line of h.body) {
    const tag = line[0], text = line.slice(1);
    if (tag === ' ') {
      if (flat[cursor - 1] !== text) { ok = false; break; }
      cursor++;
    } else if (tag === '-') {
      if (flat[cursor - 1] !== text) { ok = false; break; }
      ops.push({ at: cursor, remove: 1, add: [] });
      cursor++;
    } else if (tag === '+') {
      if (!ops.length || ops[ops.length - 1].at < cursor) ops.push({ at: cursor, remove: 0, add: [] });
      ops[ops.length - 1].add.push(text);
    }
  }
  if (!ok) { problems.push(`#${h.no} 上下文不匹配`); continue; }
  const merged = [];
  for (const op of ops) {
    const sec = sectionOf(op.at);
    const end = sectionOf(op.at + Math.max(0, op.remove - 1));
    if (sec !== end) { problems.push(`#${h.no} 跨分区`); ok = false; break; }
    merged.push({ ...op, local: op.at - secStartLine.get(sec), file: sec });
  }
  if (!ok) continue;
  for (const op of merged) {
    if (!perFile.has(op.file)) perFile.set(op.file, []);
    perFile.get(op.file).push({ no: h.no, ...op });
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

for (const [name, items] of perFile) {
  const arr = texts.get(name).split('\n');
  items.sort((a, b) => b.local - a.local);
  for (const item of items) {
    arr.splice(item.local, item.remove, ...item.add);
    console.log(`#${item.no} ${name} 行${item.local + 1} +${item.add.length}/-${item.remove}`);
  }
  await writeFile(path.join(sectionsDir, name), arr.join('\n'), 'utf8');
}
