import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync as readFileSyncSync } from 'node:fs';
import { Script } from 'node:vm';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRankServer } from '../server/index.mjs';
import { catalog, scores } from '../server/game-core.mjs';

const scratch = path.resolve(tmpdir());
const directory = await mkdtemp(path.join(scratch, 'ark-ranked-service-'));
const databasePath = path.join(directory, 'test.sqlite');
const firstTab = randomUUID();
const secondTab = randomUUID();
const openId = randomUUID();
let now = Date.parse('2026-12-06T15:59:40Z');
let server;
let base;
let cookie;

async function startServer() {
  server = await createRankServer({ databasePath, now: () => now });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
}

async function stopServer() {
  const closed = once(server, 'close');
  server.close();
  await closed;
  server = undefined;
}

function api(endpoint, options = {}) {
  const { data, anonymous = false, headers = {} } = options;
  return fetch(base + '/api/ranked/' + endpoint, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      ...(!anonymous && cookie ? { Cookie: cookie } : {}),
      ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(5000),
  });
}

async function json(response, status = 200) {
  const body = await response.json();
  assert.equal(response.status, status, JSON.stringify(body));
  return body;
}

const get = (endpoint, options) => api(endpoint, options).then(response => json(response));
const board = metric => get('leaderboard?metric=' + metric);
const post = (endpoint, data) => get(endpoint, { data });
const act = (action, tab = firstTab, id = randomUUID(), visible = true) => post('action', { id, tab, action, visible });
const ping = (tab, visible = true) => post('presence', { tab, visible });
const open = draws => ({ type: 'open', pack: 'base:1', draws });
const close = (draws, tab) => act({ type: 'close', index: 0, draws }, tab);
const step = seconds => { now += seconds * 1000; };

try {
  await startServer();
  const home = await fetch(base + '/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /data-ranked-api="\/api\/ranked"/);
  assert.equal((await fetch(base + '/logo/native/element/fire.avif', { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base + '/logo/breakthrough/star-filled.avif', { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base + '/logo/breakthrough/core-frame.avif', { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base + '/development/server/index.mjs')).status, 404);
  assert.equal((await fetch(base + '/prototype/%5c..%5cdevelopment%5cserver%5cindex.mjs')).status, 404);

  const fresh = await api('state');
  const session = fresh.headers.get('set-cookie');
  assert.match(session, /^ark_ranked_session=[A-Za-z0-9_-]{43};.*HttpOnly; SameSite=Strict/);
  cookie = session.split(';')[0];
  const freshBody = await json(fresh);
  assert.equal(freshBody.now, now);
  assert.equal(freshBody.state.packs['base:1'], 10);
  assert.equal(freshBody.state.packs['base:3'] ?? 0, 0);
  assert.equal(freshBody.state.packs['base:5'] ?? 0, 0);
  await json(await api('state', { headers: { Origin: 'https://example.com' } }), 403);
  await json(await api('action', { data: {} }), 400);
  await json(await api('presence', { data: { tab: firstTab, visible: true }, anonymous: true }), 401);

  await ping(firstTab);
  assert.equal((await board('active')).self, null);
  const opened = await act(open(0), firstTab, openId);
  assert.equal(opened.changed, true);
  assert.equal(opened.state.packs['base:1'], 9);
  assert.ok(Object.values(opened.state.copies || {}).reduce((s, n) => s + n, 0) >= 1, 'copies tracked on ranked open');
  assert.deepEqual(await act(open(0), secondTab, openId), opened);
  await json(await api('action', { data: { id: openId, tab: firstTab, action: { type: 'sync' } } }), 409);

  const collection = await board('collection');
  assert.deepEqual(collection.catalog, catalog);
  assert.equal(collection.self.score, scores(opened.state).collection);
  assert.deepEqual(collection.rows, [collection.self]);
  assert.equal((await get('leaderboard?metric=collection', { anonymous: true })).self, null);
  assert.equal((await board('ur')).self?.score ?? 0, scores(opened.state).ur);
  assert.equal((await board('foil')).self?.score ?? 0, scores(opened.state).foil);
  assert.equal((await board('level')).self?.score ?? 0, scores(opened.state).level);

  step(15);
  await ping(firstTab);
  const sunday = await board('active');
  assert.equal(sunday.self.score, 15);
  assert.equal(sunday.week.key, '2026-11-30');
  assert.equal(sunday.week.endsAt, '2026-12-06T16:00:00.000Z');
  step(15);
  await ping(firstTab);
  const monday = await board('active');
  assert.equal(monday.self.score, 10);
  assert.equal(monday.week.key, '2026-12-07');

  step(5);
  await ping(secondTab);
  assert.equal((await board('active')).self.score, 10);
  await close(1, secondTab);
  await act(open(1), secondTab);
  step(10);
  await ping(firstTab);
  assert.equal((await board('active')).self.score, 10);
  step(5);
  await ping(secondTab);
  assert.equal((await board('active')).self.score, 25);
  step(21);
  await ping(secondTab);
  step(15);
  await ping(secondTab);
  assert.equal((await board('active')).self.score, 25);

  await close(2, secondTab);
  await act(open(2), secondTab, randomUUID(), false);
  step(15);
  await ping(secondTab);
  assert.equal((await board('active')).self.score, 25);
  await close(3, firstTab);
  await act(open(3), firstTab);
  for (let tick = 0; tick < 5; tick++) {
    step(15);
    await ping(firstTab);
  }
  assert.equal((await board('active')).self.score, 85);

  await close(4, firstTab);
  await act(open(4), firstTab);
  step(10);
  await ping(firstTab, false);
  step(10);
  await ping(firstTab);
  assert.equal((await board('active')).self.score, 95);
  await stopServer();
  await startServer();
  assert.equal((await get('state')).state.draws, 5);
  assert.equal((await board('active')).self.score, 95);
  const replay = await act(open(0), secondTab, openId);
  assert.equal(replay.changed, true);
  assert.equal(replay.state.draws, 5);
  assert.equal((await board('collection')).self.score, scores(replay.state).collection);
  // Verify batch open + shop refresh + foil coating in ranked mode.
  await close(5, firstTab);
  const batched = await act({ type: 'open', pack: 'base:1', draws: 5, count: 3 }, firstTab);
  assert.equal(batched.changed, true);
  assert.equal(batched.state.draws, 8);
  assert.equal(batched.state.reveal.cards.length, 3);
  await act({ type: 'close', index: 0, draws: 8 }, firstTab);
  const firstKey = JSON.parse(batched.state.keys[0]);
  const coatResult = await act({ type: 'coat', artworkId: firstKey[0], finishCode: firstKey[1] }, firstTab);
  assert.equal(coatResult.changed, false);
  const refreshResult = await act({ type: 'refresh' }, firstTab);
  assert.equal(refreshResult.result, batched.state.wallet >= 5 ? 'refreshed' : 'funds');
  const wishResult = await act({ type: 'setWishlist', corp: 'PILGRIM' }, firstTab);
  assert.equal(wishResult.changed, true);
  assert.equal(wishResult.state.corpWishlist, 'PILGRIM');
  // Verify sky wish star (+1 pack) and castle window cameo (1-10 vouchers) actions.
  const packsBeforeWish = Object.values(wishResult.state.packs).reduce((s, n) => s + n, 0);
  const skyWish = await act({ type: 'skyWish' }, firstTab);
  assert.equal(skyWish.changed, true);
  assert.equal(skyWish.result, 'claimed');
  assert.equal(Object.values(skyWish.state.packs).reduce((s, n) => s + n, 0), packsBeforeWish + 1);
  const cardsCtx = { window: {} };
  new Script(readFileSyncSync(new URL('../../prototype/data/cards.js', import.meta.url), 'utf8')).runInNewContext(cardsCtx);
  const ownedEntry = skyWish.state.keys.map(k => JSON.parse(k)[0]).find(artId => !artId.startsWith('ILLUST_') && !artId.startsWith('CG_'));
  if (ownedEntry) {
    const baseCode = ownedEntry.replace(/^PORTRAIT_/, '').replace(/_\d+$/, '');
    const catalogArts = cardsCtx.window.NIKKE_CARD_DATA.albumCatalog?.artworks || {};
    const row = cardsCtx.window.NIKKE_CARD_DATA.characters.find(r =>
      r.characterCode === ownedEntry ||
      r.characterCode === baseCode ||
      r.portraitArtwork?.files?.some(f => f.artworkId === ownedEntry),
    );
    const groupId = catalogArts[ownedEntry]?.albumGroup ||
      catalogArts[row?.characterCode + '_00']?.albumGroup ||
      row?.characterCode;
    if (groupId) {
      const walletBeforeCameo = skyWish.state.wallet;
      const cameoGift = await act({ type: 'windowGift', albumGroup: groupId }, firstTab);
      assert.equal(cameoGift.changed, true);
      assert.equal(cameoGift.result, 'claimed');
      assert.ok(cameoGift.vouchers >= 1 && cameoGift.vouchers <= 10);
      assert.equal(cameoGift.state.wallet, walletBeforeCameo + cameoGift.vouchers);
    }
  }
  const unownedCameo = await act({ type: 'windowGift', albumGroup: '__NON_EXISTENT__' }, firstTab);
  assert.equal(unownedCameo.changed, false);
  assert.equal(unownedCameo.result, 'unowned');

  // Verify active leaderboard has no daily cap (can exceed 120 minutes) while still requiring active play.
  for (let i = 0; i < 125; i++) {
    const synced = await act({ type: 'sync' }, firstTab);
    const baseAt = synced.state.freeMarket?.baseAt ?? 0;
    const claimed = await act({ type: 'claim', kind: 'base', offerId: 'base:' + baseAt, index: 0 }, firstTab);
    assert.equal(claimed.result, 'claimed');
    for (let tick = 0; tick < 4; tick++) {
      step(15);
      await ping(firstTab);
    }
    step(240);
  }
  assert.ok((await board('active')).self.score > 7200, 'active score should exceed old 120-min daily cap');

  // Verify guestbook GET/POST, validation, and cooldown.
  const emptyGb = await get('guestbook');
  assert.deepEqual(emptyGb.messages, []);
  await json(await api('guestbook', { data: { nickname: 'Tester', content: '   ', lang: 'zh' } }), 400);
  await json(await api('guestbook', { data: { nickname: 'Tester', content: 'a'.repeat(301), lang: 'zh' } }), 400);
  const postedGb = await post('guestbook', { nickname: '指挥官', content: '皇冠王国万岁！', lang: 'zh' });
  assert.equal(postedGb.message.nickname, '指挥官');
  assert.equal(postedGb.message.content, '皇冠王国万岁！');
  assert.equal(postedGb.message.isSelf, true);
  await json(await api('guestbook', { data: { nickname: '指挥官', content: '连发测试', lang: 'zh' } }), 429);
  step(16);
  const listGb = await get('guestbook');
  assert.equal(listGb.messages.length, 1);
  assert.equal(listGb.messages[0].content, '皇冠王国万岁！');

  console.log('Verified ranked HTTP, session isolation, receipt retries, five metrics, no daily cap on active time, guestbook, and persisted state.');
} finally {
  if (server) await stopServer();
  if (path.dirname(directory) === scratch && path.basename(directory).startsWith('ark-ranked-service-')) {
    await rm(directory, { recursive: true, force: true });
  }
}
