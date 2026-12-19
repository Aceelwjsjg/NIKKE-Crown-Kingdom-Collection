import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const rootDirectory = path.resolve(repo);
const pageName = 'prototype/皇冠王国典藏卡.html';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff',
};
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let name = decodeURIComponent(url.pathname);
    if (name === '/') name = '/' + pageName;
    const file = path.resolve(rootDirectory, '.' + name);
    if (!file.startsWith(path.resolve(rootDirectory) + path.sep)) return response.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not a file');
    response.writeHead(200, {
      'Content-Type': mime[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': info.size,
    });
    createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(candidate => candidate && existsSync(candidate));
const profile = await mkdtemp(path.join(tmpdir(), 'ark-shop-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--mute-audio', '--window-size=1100,1500', '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

let socket; const pending = new Map(); let nextMessage = 0; const exceptions = [];
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextMessage; pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const page = async expression => {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(expression + ': ' + result.exceptionDetails.exception?.description);
  return result.result.value;
};
const until = async (check, label, timeout = 20000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) { const v = await check(); if (v) return v; await delay(50); }
  throw Error('timeout ' + label + ' ' + JSON.stringify(exceptions));
};

const active = await until(async () => {
  try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { return false; }
}, 'devtools');
const [port] = active.split(/\r?\n/);
const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(r => r.json());
socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails?.text ?? 'err');
  if (!pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id); pending.delete(message.id);
  if (message.error) reject(Error(message.error.message)); else resolve(message.result);
});
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: origin + '/' + pageName.split('/').map(encodeURIComponent).join('/') });
await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'game');
const store = 'nikke-card-archive-v3';
const fresh = await page(`JSON.parse(localStorage.getItem(${JSON.stringify(store)}))`);
const fixture = {
  ...fresh, keys: [], favorites: [], draws: 2, wallet: 120, market: null, reveal: null,
  packs: { 'base:5': 2 }, supply: { phase: 0, left: 12, nextAt: 1 }, pity: { off: true, boost: 0 },
  pitySR: { off: true, boost: 0 }, urPity: -1, level: { lv: 80, charge: 0, tints: [] },
  commsSeen: ['opening_maria', 'chime_ur', 'tetra_squad', 'first_pilgrim', 'pct_15', 'matis_all', 'pct_40', 'pct_70', 'got_enikk', 'first_crown'],
};
await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(fixture))})`);
await send('Page.reload');
await delay(400);
await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'reload');
await page("document.getElementById('marketButton').click()");
await until(() => page("document.body.dataset.screen === 'market'"), 'market');
await delay(900);
const state = await page(`(() => ({
  freeHidden: document.getElementById('marketFree').hidden,
  paidHidden: document.getElementById('marketPaid').hidden,
  npc: document.getElementById('shopHero').dataset.shopNpc,
  npcFree: !document.getElementById('shopNpcFree').hidden,
  npcPaid: !document.getElementById('shopNpcPaid').hidden,
  tag: document.getElementById('shopInfoTag').textContent,
  text: document.getElementById('shopInfoText').textContent,
  dots: document.getElementById('shopInfoDots').innerHTML,
  docH: document.documentElement.scrollHeight,
}))()`);
console.log(JSON.stringify(state, null, 1));
await page("document.querySelector('[data-market-tab=paid]').click()");
await delay(500);
const after = await page(`(() => ({
  freeHidden: document.getElementById('marketFree').hidden,
  paidHidden: document.getElementById('marketPaid').hidden,
  pressed: [...document.querySelectorAll('#marketTabs button')].map(b => b.dataset.marketTab + ':' + b.getAttribute('aria-pressed')),
  npc: document.getElementById('shopHero').dataset.shopNpc,
}))()`);
console.log('after tab click:', JSON.stringify(after));
const shot = await send('Page.captureScreenshot', { format: 'png' });
await writeFile(path.join(repo, 'development', 'tools', 'shot-shop.png'), Buffer.from(shot.data, 'base64'));
console.log('exceptions', exceptions.length ? JSON.stringify(exceptions) : 'none');
socket.close(); browser.kill(); server.close();
process.exit(0);
