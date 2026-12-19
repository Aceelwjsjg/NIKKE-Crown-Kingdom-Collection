import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const previewDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(previewDir, '../..');
const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium binary');

const profile = await mkdtemp(path.join(tmpdir(), 'ark-art-preview-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--window-size=1480,1080',
  '--user-data-dir=' + profile, 'about:blank',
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
    await delay(50);
  }
  throw new Error('Timed out: ' + label);
}

async function waitForAssets(scopeSelector = 'body') {
  await until(() => page(`(async () => {
    await document.fonts.ready;
    const root = document.querySelector(${JSON.stringify(scopeSelector)}) || document.body;
    const imgs = [...root.querySelectorAll('img')].filter(img => !img.hidden && img.offsetParent !== null && img.getAttribute('src'));
    return imgs.every(img => img.complete && img.naturalWidth > 0);
  })()`), 'fonts and images loaded (' + scopeSelector + ')', 15000);
  await delay(250);
}

async function captureElement(selector, outName, pad = 16) {
  const box = await page(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    el.scrollIntoView({ behavior: 'instant', block: 'start' });
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
  })()`);
  const clip = {
    x: Math.max(0, box.x - pad),
    y: Math.max(0, box.y - pad),
    width: Math.ceil(box.width + pad * 2),
    height: Math.ceil(box.height + pad * 2),
    scale: 1,
  };
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1480,
    height: Math.max(1080, Math.ceil(clip.y + clip.height + 40)),
    deviceScaleFactor: 2,
    mobile: false,
  });
  await delay(120);
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip });
  await writeFile(path.join(previewDir, outName), Buffer.from(data, 'base64'));
  console.log('Saved', outName, `${clip.width}x${clip.height}@2x`);
}

try {
  const active = await until(async () => {
    try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); }
    catch { return false; }
  }, 'DevTools port');
  const [port] = active.split(/\r?\n/);
  const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (!pending.has(msg.id)) return;
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1480, height: 1080, deviceScaleFactor: 2, mobile: false,
  });

  const liveOnly = process.argv.includes('--live-only');
  if (!liveOnly) {
    // 1. Open standalone preview gallery and capture 4 sheets
    await send('Page.navigate', { url: pathToFileURL(path.join(previewDir, 'index.html')).href });
    await waitForAssets();

    const fontStatus = await page(`[...document.fonts].filter(f => f.family.startsWith('Sig')).map(f => f.family + ':' + f.status)`);
    console.log('Signature fonts:', fontStatus);

    await captureElement('#secBorders', '01-边框材质阶梯对比.png');
    await captureElement('#secUrGemVariants', '06-UR宝石金属边框配色对比.png');
    await captureElement('#signedShowcaseGrid', '02-角色最高稀有度签绘总览.png', 8);
    await captureElement('#signedComparisonGrid', '03-签绘方案对比-Seed与统一及配色位置.png', 8);
    await captureElement('#secEdgeCases', '04-极端卡名适配检查.png');
  }
  if (process.argv.includes('--gallery-only')) {
    console.log('Gallery-only capture complete.');
    process.exit(0);
  }

  // 2. Open real game page and capture live UR signed card + live N card side-by-side composite or card view
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1180, height: 920, deviceScaleFactor: 2, mobile: false,
  });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const gameUrl = pathToFileURL(path.join(repoRoot, 'prototype/方舟卡册.html')).href;
  await send('Page.navigate', { url: gameUrl });
  await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'game ready');

  const seedKeys = [
    JSON.stringify(['C470_00', 'foil_diagonal_shard']), // Red Hood UR signed
    JSON.stringify(['C010_00', 'foil_diagonal_shard']), // Rapi SSR signed
    JSON.stringify(['C010_00', 'foil_flat']),           // Rapi N matte black
  ];
  await page(`(() => {
    const raw = JSON.parse(localStorage.getItem('nikke-card-archive-v3'));
    raw.keys = ${JSON.stringify(seedKeys)};
    raw.draws = 5;
    raw.level = { lv: 80, charge: 0, tints: [] };
    localStorage.setItem('nikke-card-archive-v3', JSON.stringify(raw));
  })()`);
  await send('Page.reload');
  await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'game reloaded');
  await page(`document.querySelector('#levelDialog .lu-ok')?.click()`);

  // Open Binder -> filter owned -> C470_00 -> foil_diagonal_shard (UR Signed)
  await page(`document.getElementById('binderButton').click()`);
  await until(() => page("!!document.querySelector('[data-binder-filter=\"owned\"]')"), 'binder filter owned');
  await page(`document.querySelector('[data-binder-filter=\"owned\"]').click()`);
  await until(() => page("!!document.querySelector('[data-artwork=\"C470_00\"]')"), 'binder tile C470_00');
  await page(`document.querySelector('[data-artwork=\"C470_00\"]').click()`);
  await until(() => page("!!document.querySelector('[data-finish=\"foil_diagonal_shard\"]')"), 'finish slot');
  await page(`document.querySelector('[data-finish=\"foil_diagonal_shard\"]').click()`);
  await until(() => page("document.body.dataset.screen === 'result' && !!document.querySelector('#personCard.character-signed .nikke-signature')"), 'live UR signed card');
  await waitForAssets('#personCard');

  const liveCheck = await page(`({
    classes: document.getElementById('personCard').className,
    sigText: document.querySelector('#personCard .sig-main')?.textContent,
    footer: document.querySelector('#personCard .nikke-tactical-footer span')?.textContent,
  })`);
  console.log('Live game UR signed check:', liveCheck);

  const liveShot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(previewDir, '05-游戏实装效果截图.png'), Buffer.from(liveShot.data, 'base64'));
  console.log('Saved 05-游戏实装效果截图.png');
} finally {
  try { socket?.close(); } catch {}
  try { browser.kill(); } catch {}
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
