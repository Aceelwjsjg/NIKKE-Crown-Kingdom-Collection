import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRankedEngine } from './ranked-engine.mjs';
import { createRankServer } from './rank-server.mjs';

const root = new URL('../', import.meta.url);
const port = Number(process.env.ARK_REVIEW_PORT ?? 8797);
if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error('Invalid ARK_REVIEW_PORT');
const databasePath = process.env.ARK_REVIEW_DB || path.join(
  process.env.LOCALAPPDATA || homedir(), 'ArkCardRanked', 'review.sqlite',
);
const rules = await readFile(new URL('game-rules.js', import.meta.url), 'utf8');
const server = await createRankServer({
  root: fileURLToPath(root),
  layout: { mainPage: 'Crown Kingdom Collection.html', assetsPrefix: 'assets/' },
  game: loadRankedEngine(root, rules),
  cookie: 'ark_review_ranked_session',
  databasePath,
});
server.listen(port, '127.0.0.1', () => {
  console.log('Crown Kingdom Collection review leaderboards: http://127.0.0.1:' + server.address().port + '/');
  console.log('SQLite: ' + databasePath);
});
