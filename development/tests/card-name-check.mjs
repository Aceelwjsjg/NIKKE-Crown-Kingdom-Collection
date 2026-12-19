import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// The card face prints the artwork's own Chinese name (企鹅一号..四号, 拉毗 白色诺言)
// while the big English line stays the character name from the album (PENGUIN, RAPI).
const directory = fileURLToPath(new URL('../..', import.meta.url));
const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium binary');
const profile = await mkdtemp(path.join(tmpdir(), 'ark-card-name-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--window-size=541,1016', '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });
const store = 'nikke-card-archive-v3';
let socket; const pending = new Map(); const exceptions = []; let nextMessage = 0;
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++nextMessage; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
async function page(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(expression + ': ' + result.exceptionDetails.exception?.description);
  return result.result.value;
}
async function until(check, label, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { const r = await check(); if (r) return r; await delay(40); }
  throw Error('Timed out: ' + label + ' ' + JSON.stringify(exceptions).slice(0, 400));
}
const SEEN = "['opening_maria','chime_ur','tetra_squad','first_pilgrim','pct_15','matis_all','pct_40','pct_70','got_enikk','dry_10','first_crown']";
async function seed(cards, lang = '', copies = {}) {
  const keys = cards.map(([id, finish]) => JSON.stringify([id, finish]));
  await page(`(() => {
    const raw = JSON.parse(localStorage.getItem(${JSON.stringify(store)}) || '{}');
    const base = raw && Array.isArray(raw.keys) ? raw : { sound: true, guideSeen: true };
    base.keys = ${JSON.stringify(keys)};
    base.favorites = [];
    base.copies = ${JSON.stringify(copies)};
    base.commsSeen = ${SEEN};
    base.packs = { 'base:5': 2 };
    base.level = { lv: 80, charge: 0, tints: [] };
    base.pity = { off: true, boost: 0 }; base.pitySR = { off: true, boost: 0 }; base.urPity = -1;
    base.wallet = 0; base.draws = 0;
    base.reveal = { cards: ${JSON.stringify(cards.map(([id, finish], i) => [keys[i], 0]))}, index: 0, seal: 0, unsealed: true };
    localStorage.setItem(${JSON.stringify(store)}, JSON.stringify(base));
    localStorage.setItem('archive-lang', ${JSON.stringify(lang)});
    return true; })()`);
}
async function boot(cards, lang, label, copies = {}) {
  await seed(cards, lang, copies);
  await send('Page.reload');
  await delay(400);
  await until(() => page("document.body.dataset.screen === 'result'"), label);
  await delay(320);
}
async function readFace() {
  return page(`(() => {
    const card = document.getElementById('personCard');
    const h = document.getElementById('personName');
    const big = card?.querySelector('.nikke-name-en');
    return { sub: h?.textContent?.trim() ?? null, big: big?.textContent?.trim() ?? null, cls: h?.className ?? '' };
  })()`);
}
async function next() {
  await page("(() => { document.getElementById('againButton').click(); return true; })()");
  await delay(260);
}
try {
  let port;
  for (let i = 0; i < 300 && !port; i++) { try { port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; } catch { await delay(80); } }
  const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(r => r.json());
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails);
    if (!pending.has(m.id)) return;
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
  });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: pathToFileURL(path.join(directory, 'prototype/皇冠王国典藏卡.html')).href });
  await delay(900);

  await boot([['PORTRAIT_C9034', 'foil_flat'], ['PORTRAIT_C9035', 'foil_flat'], ['PORTRAIT_C9036', 'foil_flat'], ['PORTRAIT_C9037', 'foil_flat'], ['PORTRAIT_C010_02', 'foil_flat']], '', '企鹅 result');
  for (let i = 0; i < 4; i++) {
    const face = await readFace();
    assert.equal(face.sub, '企鹅' + '一二三四'[i] + '号', '企鹅 variant ' + (i + 1) + ' on the card face');
    assert.equal(face.big.toUpperCase(), 'PENGUIN', '企鹅 English variant ' + (i + 1) + ' falls back to the character name');
    assert.equal(face.cls, '', 'short variant name keeps the base type size');
    await next();
  }
  const skin = await readFace();
  assert.equal(skin.sub, '拉毗 白色诺言', 'skin prints its own name');
  assert.equal(skin.big.toUpperCase(), 'RAPI', 'skin English name stays the character name');

  await boot([['PORTRAIT_C851_01', 'foil_flat'], ['PORTRAIT_C105_01', 'foil_flat']], '', 'long-name result');
  const ravenName = await page("window.NIKKE_CARD_DATA.albumCatalog.artworks['PORTRAIT_C851_01'].displayName");
  let face = await readFace();
  assert.equal(face.sub, ravenName, 'long skin name is complete');
  assert.equal(face.cls, '', 'shortened Raven name fits the base type size');
  await next();
  face = await readFace();
  assert.equal(face.cls, 'is-long-cn', 'medium names shrink a step');

  await boot([['PORTRAIT_C9034', 'foil_flat'], ['PORTRAIT_C010', 'foil_flat'], ['C010_00', 'foil_silver_shard']], 'zh-Hant', 'Hant result');
  face = await readFace();
  assert.equal(face.big.toUpperCase(), 'PENGUIN', 'Hant keeps the character English name');
  assert.ok(face.sub && face.sub.length > 2, 'Hant variant name is not the bare character name');

  await boot([['PORTRAIT_C010', 'foil_flat'], ['C010_00', 'foil_silver_shard'], ['PORTRAIT_C851_01', 'foil_flat']], '', 'base result');
  face = await readFace();
  assert.equal(face.sub, '拉毗', 'base portrait keeps the character name');
  assert.equal(face.big.toUpperCase(), 'RAPI', 'base portrait keeps the character English name');
  assert.equal(face.cls, '', 'base name never shrinks');
  await next();
  face = await readFace();
  assert.equal(face.sub, '拉毗', 'base burst keeps the character name');

  await boot([['PORTRAIT_C010_02', 'foil_flat']], '', 'core badge', { PORTRAIT_C010_02: 5 });
  const badge = await page(`(() => {
    const card = document.getElementById('personCard');
    const core = card?.querySelector('.bt-core');
    const img = card?.querySelector('.bt-core-bg');
    const num = card?.querySelector('.bt-core-num');
    return core && img ? { core: Math.round(core.getBoundingClientRect().width), img: Math.round(img.getBoundingClientRect().width), num: num?.textContent?.trim() ?? '' } : null;
  })()`);
  assert.ok(badge, 'core badge is drawn on the card');
  assert.equal(badge.core, 26, 'core badge keeps its 26px box');
  assert.equal(badge.img, 26, 'core frame follows the box instead of its 107px natural size');
  assert.equal(badge.num, '01', 'core badge prints the two-digit level');

  await boot([['PORTRAIT_C010_02', 'foil_flat']], '', 'max badge', { PORTRAIT_C010_02: 11 });
  const maxNum = await page(`document.getElementById('personCard')?.querySelector('.bt-core-num')?.textContent?.trim() ?? ''`);
  assert.equal(maxNum, 'MAX', 'maxed core shows MAX, not 07');

  await boot([['PORTRAIT_C9031', 'foil_flat']], '', 'story npc', { PORTRAIT_C9031: 5 });
  const npcBadge = await page(`(() => {
    const card = document.getElementById('personCard');
    return card?.querySelector('.bt-badge') ? 'shown' : 'none';
  })()`);
  assert.equal(npcBadge, 'none', 'portrait-only story NPC has no breakthrough badge');

  assert.equal(exceptions.length, 0, 'no page exceptions');
  console.log('Verified 企鹅一号..四号, 拉毗 白色诺言, short English names, Hant fallback, base faces, core/max badge boxes and NPC breakthrough suppression.');
} finally {
  try { browser.kill(); } catch {}
}
