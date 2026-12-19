import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const outDir = path.join(scriptDir, 'live-captures');
await mkdir(outDir, { recursive: true });

const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Chromium binary not found');

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (!rel) rel = 'prototype/皇冠王国典藏卡.html';
    const file = path.resolve(repoRoot, rel);
    if (!file.startsWith(repoRoot + path.sep)) return res.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}/`;
const profile = await mkdtemp(path.join(tmpdir(), 'crown-live-capture-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--window-size=1280,860', '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

let socket;
const pending = new Map();
let nextId = 0;

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function page(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) {
    throw new Error(expression + ': ' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text));
  }
  return result.result.value;
}

async function until(check, label, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const val = await check();
    if (val) return val;
    await delay(60);
  }
  throw new Error('Timed out: ' + label);
}

try {
  const active = await until(async () => {
    try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); }
    catch { return false; }
  }, 'DevTools port');
  const [port] = active.split(/\r?\n/);
  const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  socket = new WebSocket(tabs[0].webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', event => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  await send('Page.enable');
  await send('Runtime.enable');

  // Seed rich save with Lv.38, vouchers, chests, Pilgrim/Standard packs, Crown & Chime cards
  await send('Page.navigate', { url: baseUrl + 'prototype/' + encodeURIComponent('皇冠王国典藏卡.html') });
  await until(() => page(`document.readyState === 'complete' && typeof window.NIKKE_CARD_DATA === 'object'`), 'initial load');

  await page(`(() => {
    const save = {
      v: 3,
      keys: [
        JSON.stringify(['C330_00', 'foil_gold_flash']),
        JSON.stringify(['PORTRAIT_C330', 'foil_silver_text']),
        JSON.stringify(['C331_00', 'foil_radial']),
        JSON.stringify(['PORTRAIT_C331', 'foil_flat']),
        JSON.stringify(['ILLUSTRATION_091', 'foil_prism_burst']),
        JSON.stringify(['ILLUSTRATION_092', 'foil_glass_tint'])
      ],
      packs: { 'base:5': 2, 'pilgrim:1': 3, 'elementIron:3': 1, 'bunny:1': 1, 'other:1': 2 },
      currentPack: 'base:5',
      draws: 48,
      wallet: 260,
      chests: 3,
      level: { lv: 38, charge: 16, tints: [0,1,2,3,1,2] },
      favorites: [JSON.stringify(['PORTRAIT_C330', 'foil_silver_text'])],
      sound: false,
      guideSeen: true,
      burst: { charge: 72, active: 0 },
      trophy: { seen: { open: 3, cards: 2, level: 2 }, n: { open: 48, cards: 6 }, kinds: ['base:5', 'pilgrim:1'], day: '2026-12-07' }
    };
    localStorage.setItem('nikke-card-archive-v3', JSON.stringify(save));
  })()`);

  await send('Page.navigate', { url: baseUrl + 'prototype/' + encodeURIComponent('皇冠王国典藏卡.html') });
  await until(() => page(`document.readyState === 'complete' && document.getElementById('tray')?.children.length >= 4 && document.getElementById('pack3d')`), 'seeded home load');
  await until(() => page(`document.fonts.ready.then(() => true)`), 'fonts ready');
  await delay(900);

  // 1. Mobile Home (390x844)
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await delay(500);
  await writeFile(path.join(outDir, '01-home-mobile.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 01-home-mobile.png');

  // 2. Desktop Home (1280x860)
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await delay(500);
  await writeFile(path.join(outDir, '02-home-desktop.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 02-home-desktop.png');

  // 3. Binder view (portrait tiles & empty slots)
  await page(`document.getElementById('binderButton').click()`);
  await until(() => page(`!document.getElementById('binderView').hidden && document.querySelectorAll('#binderList .album-card').length > 0`), 'binder rendered');
  await delay(600);
  await writeFile(path.join(outDir, '04-binder.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 04-binder.png');

  // Open a card from binder to verify card back (Sun-Moon shield & Crown Kingdom Collection sublabel)
  await page(`document.querySelector('[data-binder-filter="owned"]').click()`);
  await until(() => page(`document.querySelectorAll('#binderList .album-card:not(.album-empty)').length > 0`), 'owned filter rendered');
  await page(`document.querySelector('#binderList .album-card:not(.album-empty)')?.click()`);
  await until(() => page(`!document.getElementById('binderDetail').hidden && document.querySelector('#binderFinishes .finish-owned')`), 'binder detail');
  await page(`document.querySelector('#binderFinishes .finish-owned').click()`);
  await until(() => page(`!document.getElementById('resultView').hidden && !document.getElementById('cardSideButton').hidden`), 'result view');
  await delay(500);
  await page(`document.getElementById('cardSideButton').click()`);
  await delay(950);
  await writeFile(path.join(outDir, '03-card-back.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 03-card-back.png');

  await page(`document.getElementById('homeButton').click()`);
  await delay(300);

  // 4. Market view (verify crown_voucher.svg renders in wallet and offer prices)
  await page(`document.getElementById('marketButton').click()`);
  await until(() => page(`!document.getElementById('marketView').hidden && document.querySelectorAll('#marketGrid article').length === 6`), 'market rendered');
  await until(() => page(`[...document.querySelectorAll('#marketView img')].every(img => img.complete && img.naturalWidth > 0)`), 'market images loaded');
  await delay(600);
  await writeFile(path.join(outDir, '05-market.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 05-market.png');

  // 5. Trophy view
  await page(`document.getElementById('trophyButton').click()`);
  await until(() => page(`!document.getElementById('trophyView').hidden && document.querySelectorAll('#trophyList .trophy-row').length > 0`), 'trophy rendered');
  await delay(500);
  await writeFile(path.join(outDir, '06-trophy.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log('Captured 06-trophy.png');
} finally {
  try { socket?.close(); } catch {}
  try { browser.kill(); } catch {}
  server.close();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
