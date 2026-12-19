import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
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
    (await import('node:fs')).createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(candidate => candidate && existsSync(candidate));
const profile = await mkdtemp(path.join(tmpdir(), 'ark-shot-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--mute-audio', '--window-size=1100,1400',
  '--user-data-dir=' + profile, 'about:blank',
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
  try { return await (await import('node:fs/promises')).readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); }
  catch { return false; }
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
await delay(600);

const info = await page(`(() => {
  const buttons = [...document.querySelectorAll('#corporationFilter [data-company]')];
  return buttons.map(b => ({
    code: b.dataset.company,
    text: b.textContent.trim(),
    img: b.querySelector('img')?.getAttribute('src') ?? '',
    loaded: b.querySelector('img') ? b.querySelector('img').naturalWidth : null,
    w: Math.round(b.getBoundingClientRect().width),
    h: Math.round(b.getBoundingClientRect().height),
  }));
})()`);
console.log(JSON.stringify(info, null, 1));

const box = await page(`(() => { const r = document.getElementById('corporationFilter').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })()`);
await page("document.querySelector('[data-company=OTHER]').click()");
await delay(500);
const shot2 = await send('Page.captureScreenshot', { format: 'png' });
await writeFile(path.join(repo, 'development', 'tools', 'shot-special.png'), Buffer.from(shot2.data, 'base64'));
const otherCount = await page("document.getElementById('binderCount').textContent");
console.log('special:', otherCount);

await page("document.querySelector('[data-company=\"\"]').click()");
await delay(400);
const shot1 = await send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 2 } });
await writeFile(path.join(repo, 'development', 'tools', 'shot-filterbar.png'), Buffer.from(shot1.data, 'base64'));
console.log('saved shots');

await page("document.documentElement.dataset.theme='day'");
await delay(400);
const shot3 = await send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 2 } });
await writeFile(path.join(repo, 'development', 'tools', 'shot-filterbar-day.png'), Buffer.from(shot3.data, 'base64'));
console.log('saved day shot', exceptions.length ? JSON.stringify(exceptions) : 'no exceptions');
socket.close(); browser.kill(); server.close();
process.exit(0);
