import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as game from './game-core.mjs';
import { createRankServer as serveRankings } from './rank-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const layout = {
  mainPage: 'prototype/皇冠王国典藏卡.html',
  legacyPage: 'prototype/方舟卡册.html',
  rangeType: name => /^voice(?:-ko|-zh|-en)?\/(?:Gacha_Get|Party_Deploy|Npc_Comm|Shop_Enter|Shop_Buy|Shop_Touch)\/[a-zA-Z0-9_-]+\.(?:m4a|ogg|wav)$/.test(name)
    ? (name.endsWith('.m4a') ? 'audio/mp4' : name.endsWith('.wav') ? 'audio/wav' : 'audio/ogg') : undefined,
};
const DEFAULT_DB = process.env.ARK_RANK_DB || path.join(
  process.env.LOCALAPPDATA || homedir(), 'ArkCardRanked', 'dev.sqlite',
);

export function createRankServer({ databasePath = DEFAULT_DB, now = Date.now } = {}) {
  return serveRankings({ root, layout, game, cookie: 'ark_ranked_session', databasePath, now });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.ARK_RANK_PORT ?? 8787);
  if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error('Invalid ARK_RANK_PORT');
  const server = await createRankServer();
  server.listen(port, '127.0.0.1', () => {
    console.log('Ranked development server: http://127.0.0.1:' + server.address().port + '/');
    console.log('SQLite: ' + DEFAULT_DB);
  });
}
