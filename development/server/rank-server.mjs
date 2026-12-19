import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';

const API = '/api/ranked';
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const DAY = 86_400_000;
const BEIJING = 8 * 60 * 60 * 1000;
const MAX_CONTACT_GAP = 20_000;
const ACTIVE_WINDOW = 60_000;
const GUESTBOOK_COOLDOWN = 15_000;
const BODY_LIMIT = 8192;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};
const CORE_FILES = new Set([
  'main.js', 'style.css', 'data/cards.js', 'data/foils.js',
  'fonts/archive-regular.woff', 'fonts/archive-bold.woff',
  'fonts/sig-great-vibes.woff2', 'fonts/sig-allura.woff2', 'fonts/sig-mr-dafoe.woff2',
  'fonts/sig-windsong.woff2', 'fonts/sig-satisfy.woff2',
  'vendor/cards-css-runtime/browser.js', 'vendor/cards-css-runtime/browser.css',
]);

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function digest(input) {
  return createHash('sha256').update(input).digest('hex');
}

function beijingDay(timestamp) {
  return Math.floor((timestamp + BEIJING) / DAY);
}

function weekFor(timestamp) {
  const day = beijingDay(timestamp);
  const start = day - (new Date(day * DAY).getUTCDay() + 6) % 7;
  return {
    start,
    key: new Date(start * DAY).toISOString().slice(0, 10),
    endsAt: new Date((start + 7) * DAY - BEIJING).toISOString(),
  };
}

function sessionHash(headers, cookie) {
  const session = headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(cookie + '='))?.slice(cookie.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(session ?? '') ? digest(session) : null;
}

function settings(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY,
      session TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL,
      active_tab TEXT,
      last_contact INTEGER,
      active_until INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS catalogs (
      version TEXT PRIMARY KEY,
      total_uids INTEGER NOT NULL,
      total_ur INTEGER NOT NULL,
      total_foil INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    CREATE TABLE IF NOT EXISTS catalog_points (
      catalog_version TEXT NOT NULL REFERENCES catalogs(version),
      player_id INTEGER NOT NULL REFERENCES players(id),
      collection INTEGER NOT NULL,
      ur INTEGER NOT NULL,
      foil INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1000000,
      PRIMARY KEY (catalog_version, player_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS action_receipts (
      player_id INTEGER NOT NULL REFERENCES players(id),
      request_id TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      response TEXT NOT NULL,
      PRIMARY KEY (player_id, request_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS active_days (
      player_id INTEGER NOT NULL REFERENCES players(id),
      day INTEGER NOT NULL,
      ms INTEGER NOT NULL,
      PRIMARY KEY (player_id, day)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS active_days_by_date ON active_days(day, player_id);
    CREATE TABLE IF NOT EXISTS guestbook_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      nickname TEXT NOT NULL,
      lang TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS guestbook_by_time ON guestbook_messages(created_at DESC, id DESC);
  `);
  const catCols = new Set(db.prepare('PRAGMA table_info(catalogs)').all().map(c => c.name));
  if (!catCols.has('total_foil')) db.exec('ALTER TABLE catalogs ADD COLUMN total_foil INTEGER NOT NULL DEFAULT 0');
  const ptCols = new Set(db.prepare('PRAGMA table_info(catalog_points)').all().map(c => c.name));
  if (!ptCols.has('foil')) db.exec('ALTER TABLE catalog_points ADD COLUMN foil INTEGER NOT NULL DEFAULT 0');
  if (!ptCols.has('level')) db.exec('ALTER TABLE catalog_points ADD COLUMN level INTEGER NOT NULL DEFAULT 1000000');
}

function prepareStore(db, { applyAction, catalog, initialState, scores, upgradeDiagonalShardUids }) {
  const getPlayer = db.prepare('SELECT * FROM players WHERE session = ?');
  const createPlayer = db.prepare('INSERT INTO players(session, state) VALUES (?, ?)');
  const writeState = db.prepare('UPDATE players SET state = ? WHERE id = ?');
  const updatePresence = db.prepare('UPDATE players SET active_tab = ?, last_contact = ?, active_until = ? WHERE id = ?');
  const getReceipt = db.prepare('SELECT * FROM action_receipts WHERE player_id = ? AND request_id = ?');
  const writeReceipt = db.prepare('INSERT INTO action_receipts VALUES (?, ?, ?, ?)');
  const savePoints = db.prepare(`
    INSERT INTO catalog_points VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (catalog_version, player_id)
    DO UPDATE SET collection = excluded.collection, ur = excluded.ur, foil = excluded.foil, level = excluded.level
  `);
  const activeDay = db.prepare(`
    INSERT INTO active_days VALUES (?, ?, ?)
    ON CONFLICT (player_id, day) DO UPDATE SET ms = ms + excluded.ms
  `);
  const listGuestbook = db.prepare('SELECT id, player_id, nickname, lang, content, created_at FROM guestbook_messages ORDER BY id DESC LIMIT ?');
  const lastGuestbookByPlayer = db.prepare('SELECT created_at FROM guestbook_messages WHERE player_id = ? ORDER BY id DESC LIMIT 1');
  const insertGuestbook = db.prepare('INSERT INTO guestbook_messages(player_id, nickname, lang, content, created_at) VALUES (?, ?, ?, ?, ?)');
  const lookupBoard = source => db.prepare(`
    WITH scored AS (` + source + `),
    ranked AS (
      SELECT player_id, score, RANK() OVER (ORDER BY score DESC) AS rank FROM scored WHERE score > 0
    ),
    top AS (SELECT player_id, score, rank FROM ranked ORDER BY rank, player_id LIMIT 100)
    SELECT player_id, score, rank, 1 AS top_row FROM top
    UNION ALL
    SELECT player_id, score, rank, 0 AS top_row FROM ranked WHERE player_id = ?
    ORDER BY top_row DESC, rank, player_id
  `);
  const boards = {
    collection: lookupBoard('SELECT player_id, collection AS score FROM catalog_points WHERE catalog_version = ?'),
    ur: lookupBoard('SELECT player_id, ur AS score FROM catalog_points WHERE catalog_version = ?'),
    foil: lookupBoard('SELECT player_id, foil AS score FROM catalog_points WHERE catalog_version = ?'),
    level: lookupBoard('SELECT player_id, level AS score FROM catalog_points WHERE catalog_version = ?'),
    active: lookupBoard('SELECT player_id, CAST(SUM(ms) / 1000 AS INTEGER) AS score FROM active_days WHERE day >= ? AND day < ? GROUP BY player_id'),
  };
  function atomic(update) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = update();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function writePoints(id, state) {
    const { collection, ur, foil = 0, level = 1_000_000 } = scores(state);
    savePoints.run(catalog.version, id, collection, ur, foil, level);
  }
  // Keep prior catalog rows when new artwork or finishes change the denominator.
  atomic(() => {
    db.prepare('INSERT OR IGNORE INTO catalogs VALUES (?, ?, ?, ?)').run(catalog.version, catalog.totalUids, catalog.totalUr, catalog.totalFoil ?? 0);
    db.prepare('UPDATE catalogs SET total_foil = ? WHERE version = ?').run(catalog.totalFoil ?? 0, catalog.version);
    const players = db.prepare(`
      SELECT players.id, players.state, catalog_points.player_id AS scored, catalog_points.foil AS foil_pts, catalog_points.level AS level_pts
      FROM players LEFT JOIN catalog_points
        ON catalog_points.player_id = players.id AND catalog_points.catalog_version = ?
    `).all(catalog.version);
    for (const player of players) {
      const state = JSON.parse(player.state);
      const migrated = upgradeDiagonalShardUids(state);
      if (migrated) writeState.run(JSON.stringify(state), player.id);
      if (migrated || player.scored === null || player.foil_pts === 0 || player.level_pts === 1_000_000) writePoints(player.id, state);
    }
  });

  function accrue(id, from, to) {
    for (let start = from; start < to;) {
      const day = beijingDay(start);
      const end = Math.min(to, (day + 1) * DAY - BEIJING);
      activeDay.run(id, day, end - start);
      start = end;
    }
  }

  function accountForContact(player, tab, timestamp) {
    // Only two consecutive contacts from the same tab can substantiate elapsed time.
    const gap = timestamp - player.last_contact;
    const sameTab = player.active_tab === tab;
    if (sameTab && gap >= 0 && gap <= MAX_CONTACT_GAP) {
      accrue(player.id, player.last_contact, Math.min(timestamp, player.active_until));
    }
    return sameTab && gap >= 0 && gap <= MAX_CONTACT_GAP && timestamp < player.active_until;
  }

  function ensureSession(hash, timestamp) {
    return atomic(() => {
      const current = hash && getPlayer.get(hash);
      if (current) {
        const state = JSON.parse(current.state);
        if (upgradeDiagonalShardUids(state)) {
          writeState.run(JSON.stringify(state), current.id);
          writePoints(current.id, state);
        }
        return { state };
      }
      const token = randomBytes(32).toString('base64url');
      const state = initialState(timestamp);
      const { lastInsertRowid } = createPlayer.run(digest(token), JSON.stringify(state));
      writePoints(lastInsertRowid, state);
      return { token, state };
    });
  }

  function respondToAction(hash, id, tab, action, visible, timestamp) {
    return atomic(() => {
      const player = hash && getPlayer.get(hash);
      if (!player) throw httpError(401, 'ranked session required');
      const currentState = JSON.parse(player.state);
      if (upgradeDiagonalShardUids(currentState)) {
        writeState.run(JSON.stringify(currentState), player.id);
        writePoints(player.id, currentState);
      }
      const fingerprint = digest(JSON.stringify(action));
      const receipt = getReceipt.get(player.id, id);
      if (receipt) {
        if (receipt.fingerprint !== fingerprint) throw httpError(409, 'request ID already used');
        return { state: currentState, ...JSON.parse(receipt.response) };
      }
      const { state, changed, activity, result, ...extra } = applyAction(currentState, action, timestamp);
      const response = { ...extra, changed, ...(result === undefined ? {} : { result }) };
      const serialized = JSON.stringify(state);
      if (serialized !== player.state) {
        writeState.run(serialized, player.id);
        writePoints(player.id, state);
      }
      if (!visible && player.active_tab === tab) {
        accountForContact(player, tab, timestamp);
        updatePresence.run(null, null, null, player.id);
      } else if (activity && visible) {
        accountForContact(player, tab, timestamp);
        updatePresence.run(tab, timestamp, timestamp + ACTIVE_WINDOW, player.id);
      }
      writeReceipt.run(player.id, id, fingerprint, JSON.stringify(response));
      return { state, ...response };
    });
  }

  function presence(hash, tab, visible, timestamp) {
    atomic(() => {
      const player = hash && getPlayer.get(hash);
      if (!player) throw httpError(401, 'ranked session required');
      if (player.active_tab !== tab) return;
      const open = accountForContact(player, tab, timestamp);
      if (open && visible) updatePresence.run(tab, timestamp, player.active_until, player.id);
      else updatePresence.run(null, null, null, player.id);
    });
  }

  function leaderboard(hash, metric, timestamp) {
    const playerId = (hash && getPlayer.get(hash)?.id) || -1;
    const week = metric === 'active' ? weekFor(timestamp) : null;
    const scope = week ? [week.start, week.start + 7] : [catalog.version];
    const rows = [];
    let self = null;
    for (const { player_id, rank, score, top_row } of boards[metric].all(...scope, playerId)) {
      const row = { rank, name: '档案员 ' + String(player_id).padStart(4, '0'), score };
      if (top_row) rows.push(row);
      else self = row;
    }
    return { rows, self, catalog, week: week && { key: week.key, endsAt: week.endsAt } };
  }

  function getGuestbook(hash, limit = 50) {
    const playerId = (hash && getPlayer.get(hash)?.id) || -1;
    const cap = Math.max(1, Math.min(50, Math.floor(Number(limit) || 50)));
    const messages = listGuestbook.all(cap).map(row => ({
      id: row.id,
      nickname: row.nickname,
      lang: row.lang,
      content: row.content,
      createdAt: row.created_at,
      isSelf: row.player_id === playerId,
    }));
    return { messages };
  }

  function postGuestbook(hash, { nickname, content, lang }, timestamp) {
    const text = typeof content === 'string' ? content.trim() : '';
    if (!text || text.length > 300) throw httpError(400, 'invalid guestbook content');
    const rawNick = typeof nickname === 'string' ? nickname.trim() : '';
    if (rawNick.length > 24) throw httpError(400, 'invalid nickname');
    const safeLang = ['zh', 'zh-Hant', 'ja', 'ko', 'en'].includes(lang) ? lang : 'zh';
    return atomic(() => {
      let player = hash && getPlayer.get(hash);
      let token;
      if (!player) {
        token = randomBytes(32).toString('base64url');
        const state = initialState(timestamp);
        const { lastInsertRowid } = createPlayer.run(digest(token), JSON.stringify(state));
        writePoints(lastInsertRowid, state);
        player = { id: Number(lastInsertRowid) };
      }
      const prev = lastGuestbookByPlayer.get(player.id);
      if (prev && timestamp - prev.created_at < GUESTBOOK_COOLDOWN) {
        throw httpError(429, 'guestbook cooldown');
      }
      const finalNick = rawNick || ('档案员 ' + String(player.id).padStart(4, '0'));
      const { lastInsertRowid } = insertGuestbook.run(player.id, finalNick, safeLang, text, timestamp);
      return {
        token,
        message: {
          id: Number(lastInsertRowid),
          nickname: finalNick,
          lang: safeLang,
          content: text,
          createdAt: timestamp,
          isSelf: true,
        },
      };
    });
  }

  return { ensureSession, respondToAction, presence, leaderboard, getGuestbook, postGuestbook };
}

function staticFiles({ mainPage, legacyPage, assetsPrefix = '', rangeType = () => undefined }) {
  const staticPrefix = mainPage.slice(0, mainPage.lastIndexOf('/') + 1);
  function allowed(name) {
    if (name === mainPage) return true;
    if (name.startsWith(staticPrefix)) {
      const file = name.slice(staticPrefix.length);
      if (CORE_FILES.has(file) || /^foil-runtime\/.+\.(?:css|js|png|jpg|webp|svg)$/.test(file)) return true;
    }
    if (!name.startsWith(assetsPrefix)) return false;
    const asset = name.slice(assetsPrefix.length);
    return /^(?:卡面图|卡面图2)\/[^/]+\.(?:webp|avif)$/.test(asset)
      || /^立绘卡面处理\/高清\/portrait_c\d{3,4}(?:_\d{2})?\.(?:webp|avif)$/.test(asset)
      || /^卡面图3\/c\d{3,4}(?:_\d{2})?\.(?:webp|avif)$/i.test(asset)
      || /^logo\/(?:(?:(?:native\/(?:element|manufacturer|class|burst)|breakthrough)\/[^/]+|nikke-squad-icons\/[^/]+|sim_1007)\.(?:png|avif)|crown_voucher\.svg)$/.test(asset)
      || Boolean(rangeType(name));
  }
  return { mainPage, legacyPage, allowed, rangeType };
}

async function writeStatic(request, response, url, rootDirectory, { mainPage, legacyPage, allowed, rangeType }) {
  if (url.pathname === '/') {
    response.writeHead(302, { Location: '/' + encodeURI(mainPage) + url.search, 'Cache-Control': 'no-store' }).end();
    return;
  }
  if (url.pathname === '/favicon.ico') {
    response.writeHead(204).end();
    return;
  }
  let name;
  try { name = decodeURIComponent(url.pathname.slice(1)); }
  catch { throw httpError(400, 'invalid path'); }
  if (name === legacyPage) name = mainPage;
  if (/[\\:\0]/.test(name) || name.split('/').some(part => !part || part === '.' || part === '..') || !allowed(name)) {
    throw httpError(404, 'file not found');
  }
  const file = await realpath(path.join(rootDirectory, name)).catch(error => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw httpError(404, 'file not found');
    throw error;
  });
  const relative = path.relative(rootDirectory, file).split(path.sep).join('/');
  if (!allowed(relative)) throw httpError(404, 'file not found');
  const info = await stat(file);
  if (!info.isFile()) throw httpError(404, 'file not found');
  const rangeMime = rangeType(name);
  const headers = {
    'Content-Type': rangeMime ?? TYPES[path.extname(name)],
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  if (name === mainPage) {
    const markup = await readFile(file, 'utf8');
    const enabled = Buffer.from(markup.replace(/<html(?=\s)/i, '<html data-ranked-api="' + API + '"'));
    response.writeHead(200, { ...headers, 'Content-Length': enabled.length })
      .end(request.method === 'HEAD' ? undefined : enabled);
    return;
  }
  if (rangeMime) headers['Accept-Ranges'] = 'bytes';
  const range = rangeMime && request.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match?.[1] ? Number(match[1]) : Math.max(0, info.size - Number(match?.[2]));
    const end = match?.[1] && match?.[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
    if (!match || !Number.isSafeInteger(start) || start > end) {
      response.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + info.size }).end();
      return;
    }
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + info.size;
    response.writeHead(206, { ...headers, 'Content-Length': end - start + 1 });
    if (request.method === 'HEAD') response.end();
    else await pipeline(createReadStream(file, { start, end }), response);
    return;
  }
  response.writeHead(200, { ...headers, 'Content-Length': info.size });
  if (request.method === 'HEAD') response.end();
  else await pipeline(createReadStream(file), response);
}

async function jsonBody(request) {
  if (request.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw httpError(415, 'application/json required');
  }
  if (Number(request.headers['content-length']) > BODY_LIMIT) throw httpError(413, 'request body too large');
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= BODY_LIMIT) chunks.push(chunk);
  }
  if (size > BODY_LIMIT) throw httpError(413, 'request body too large');
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw httpError(400, 'invalid JSON'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'invalid request body');
  return body;
}

function validUuid(value) {
  return typeof value === 'string' && UUID.test(value);
}

function sendJson(response, status, body, headers) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  }).end(JSON.stringify(body));
}

export async function createRankServer({ root, layout, game, cookie, databasePath, now = Date.now }) {
  if (databasePath !== ':memory:') await mkdir(path.dirname(path.resolve(databasePath)), { recursive: true });
  const rootDirectory = await realpath(root);
  const files = staticFiles(layout);
  const db = new DatabaseSync(databasePath);
  let store;
  try {
    settings(db);
    store = prepareStore(db, game);
  } catch (error) {
    db.close();
    throw error;
  }

  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (request, response) => {
    try {
      const { host, origin } = request.headers;
      const port = server.address()?.port;
      if (host !== '127.0.0.1:' + port && host !== 'localhost:' + port) throw httpError(403, 'loopback host required');
      if (origin && origin !== 'http://' + host) throw httpError(403, 'same origin required');
      if (!request.url.startsWith('/') || request.url.startsWith('//')) throw httpError(400, 'invalid request URL');
      const url = new URL(request.url, 'http://' + host);
      if (!url.pathname.startsWith(API + '/')) {
        if (!['GET', 'HEAD'].includes(request.method)) throw httpError(405, 'method not allowed');
        await writeStatic(request, response, url, rootDirectory, files);
        return;
      }

      const fetchSite = request.headers['sec-fetch-site'];
      if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') throw httpError(403, 'same origin required');
      const route = url.pathname.slice(API.length);
      const session = sessionHash(request.headers, cookie);
      if (route === '/state' && request.method === 'GET') {
        const timestamp = now();
        const { token, state } = store.ensureSession(session, timestamp);
        const headers = token ? {
          'Set-Cookie': cookie + '=' + token + '; Path=' + API + '; Max-Age=31536000; HttpOnly; SameSite=Strict',
        } : undefined;
        sendJson(response, 200, { state, now: timestamp }, headers);
        return;
      }
      if (route === '/leaderboard' && request.method === 'GET') {
        const metric = url.searchParams.get('metric');
        if (!['collection', 'ur', 'foil', 'level', 'active'].includes(metric)) throw httpError(400, 'unknown ranking metric');
        sendJson(response, 200, store.leaderboard(session, metric, now()));
        return;
      }
      if (route === '/guestbook' && request.method === 'GET') {
        const limit = url.searchParams.get('limit');
        sendJson(response, 200, store.getGuestbook(session, limit));
        return;
      }
      if (route === '/guestbook' && request.method === 'POST') {
        const body = await jsonBody(request);
        const timestamp = now();
        const { token, message } = store.postGuestbook(session, body, timestamp);
        const headers = token ? {
          'Set-Cookie': cookie + '=' + token + '; Path=' + API + '; Max-Age=31536000; HttpOnly; SameSite=Strict',
        } : undefined;
        sendJson(response, 200, { message, now: timestamp }, headers);
        return;
      }
      if (route === '/presence' && request.method === 'POST') {
        const { tab, visible } = await jsonBody(request);
        if (!validUuid(tab) || typeof visible !== 'boolean') throw httpError(400, 'invalid presence');
        store.presence(session, tab.toLowerCase(), visible, now());
        sendJson(response, 200, {});
        return;
      }
      if (route === '/action' && request.method === 'POST') {
        const { id, tab, action, visible = true } = await jsonBody(request);
        if (!validUuid(id) || !validUuid(tab) || typeof visible !== 'boolean'
          || !action || typeof action !== 'object' || Array.isArray(action) || typeof action.type !== 'string') {
          throw httpError(400, 'invalid action');
        }
        const timestamp = now();
        const result = store.respondToAction(session, id.toLowerCase(), tab.toLowerCase(), action, visible, timestamp);
        sendJson(response, 200, { ...result, now: timestamp });
        return;
      }
      throw httpError(404, 'endpoint not found');
    } catch (error) {
      if (response.destroyed) return;
      if (response.headersSent) {
        response.destroy();
        return;
      }
      const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
      if (status === 500) console.error(error);
      sendJson(response, status, { error: status === 500 ? 'ranked service unavailable' : error.message });
    }
  });
  server.once('close', () => db.close());
  return server;
}
