import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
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
const profile = await mkdtemp(path.join(tmpdir(), 'ark-special-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--mute-audio', '--window-size=1100,1400', '--user-data-dir=' + profile, 'about:blank',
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
await page("document.getElementById('binderButton').click()");
await until(() => page("document.body.dataset.screen === 'binder'"), 'binder');
await page("document.querySelector('[data-binder-filter=all]').click()");
await delay(300);

async function dumpCompany(code) {
  await page(`document.querySelector('[data-company="${code}"]').click()`);
  await delay(450);
  const pages = [];
  for (let i = 0; i < 40; i++) {
    const info = await page(`(() => ({
      count: document.getElementById('binderCount').textContent,
      ids: [...document.querySelectorAll('#binderList .album-card')].map(tile => tile.dataset.artwork || ''),
      next: !document.querySelector('#binderPager [data-page="1"]')?.disabled,
    }))()`);
    pages.push(info);
    if (!info.next) break;
    await page(`document.querySelector('#binderPager [data-page="1"]').click()`);
    await delay(250);
  }
  return { count: pages[0]?.count || '', ids: pages.flatMap(p => p.ids) };
}

const special = await dumpCompany('OTHER');
console.log('SPECIAL', special.count, 'tiles', special.ids.length);
const wanted = ['C610_00', 'PORTRAIT_C610', 'C907_00', 'PORTRAIT_C907', 'C907_01', 'C993_00', 'PORTRAIT_C993'];
console.log('special tiles include:', wanted.map(id => id + '=' + special.ids.includes(id)).join(' '));

const elysion = await dumpCompany('ELYSION');
console.log('ELYSION', elysion.count, 'tiles', elysion.ids.length);
console.log('elysion tiles include:', wanted.map(id => id + '=' + elysion.ids.includes(id)).join(' '));

const all = await dumpCompany('');
console.log('ALL', all.count);
console.log('exceptions', exceptions.length ? JSON.stringify(exceptions) : 'none');
socket.close(); browser.kill(); server.close();
process.exit(0);
