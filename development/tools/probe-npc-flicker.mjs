// 采样橱窗立绘在语音结束前后的动画/透明度变化，定位“闪一下”的来源
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stat, readFile, mkdtemp } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const repo = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const pageName = 'prototype/皇冠王国典藏卡.html';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.ogg': 'audio/ogg', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let name = decodeURIComponent(url.pathname);
    if (name === '/') name = '/' + pageName;
    const file = path.resolve(repo, '.' + name);
    if (!file.startsWith(repo + path.sep)) return response.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) throw new Error('nf');
    response.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const chrome = [process.env.GAME_TEST_CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(c => c && existsSync(c));
const profile = await mkdtemp(path.join(tmpdir(), 'ark-npcflick-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--window-size=1100,1500', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore', windowsHide: true });
let socket; const pending = new Map(); let n = 0; const exceptions = [];
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++n; pending.set(id, { res, rej }); socket.send(JSON.stringify({ id, method, params })); });
const page = async expression => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw Error(expression + ': ' + r.exceptionDetails.exception?.description);
  return r.result.value;
};
const until = async (check, label, timeout = 20000) => { const end = Date.now() + timeout; while (Date.now() < end) { const v = await check(); if (v) return v; await delay(40); } throw Error('timeout ' + label + ' ' + JSON.stringify(exceptions)); };
const active = await until(async () => { try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { return false; } }, 'devtools');
const [port] = active.split(/\r?\n/);
const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(r => r.json());
socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((res, rej) => { socket.addEventListener('open', res, { once: true }); socket.addEventListener('error', rej, { once: true }); });
socket.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails?.text ?? 'err');
  if (!pending.has(m.id)) return;
  const { res, rej } = pending.get(m.id); pending.delete(m.id);
  if (m.error) rej(Error(m.error.message)); else res(m.result);
});
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: origin + '/' + pageName.split('/').map(encodeURIComponent).join('/') });
await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'game');
const store = 'nikke-card-archive-v3';
const fresh = await page(`JSON.parse(localStorage.getItem(${JSON.stringify(store)}))`);
const fixture = { ...fresh, keys: [], favorites: [], draws: 2, wallet: 120, market: null, reveal: null, sound: true, packs: { 'base:5': 2 }, supply: { phase: 0, left: 12, nextAt: 1 }, pity: { off: true, boost: 0 }, pitySR: { off: true, boost: 0 }, urPity: -1, level: { lv: 80, charge: 0, tints: [] }, commsSeen: ['opening_maria', 'chime_ur', 'tetra_squad', 'first_pilgrim', 'pct_15', 'matis_all', 'pct_40', 'pct_70', 'got_enikk', 'first_crown'] };
await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(fixture))})`);
await send('Page.reload');
await delay(500);
await until(() => page("document.body?.dataset.screen"), 'reload');
await page("document.getElementById('marketButton').click()");
await until(() => page("document.body.dataset.screen === 'market'"), 'market');
await delay(300);
// 记录：类名变化 / animationstart / animationcancel / 计算透明度
await page(`(() => {
  window.__log = [];
  const hero = document.getElementById('shopHero');
  const img = document.getElementById('shopNpcFree');
  const t0 = performance.now();
  const stamp = () => Math.round(performance.now() - t0);
  new MutationObserver(() => window.__log.push([stamp(), 'CLASS', hero.className])).observe(hero, { attributes: true, attributeFilter: ['class'] });
  for (const type of ['animationstart', 'animationcancel', 'animationend']) {
    img.addEventListener(type, event => window.__log.push([stamp(), type, event.animationName]));
  }
  window.__sample = setInterval(() => {
    const style = getComputedStyle(img);
    window.__log.push([stamp(), 'TICK', style.opacity, style.transform]);
  }, 100);
})()`);
console.log('start voice');
const animNames = await page(`(() => {
  const hero = document.getElementById('shopHero');
  const img = document.getElementById('shopNpcFree');
  const names = () => img.getAnimations().map(a => a.animationName).sort().join(',');
  hero.classList.add('is-speaking');
  const during = names();
  hero.classList.remove('is-speaking');
  const after = names();
  return { during, after };
})()`);
console.log('anim names', JSON.stringify(animNames));
await page("document.getElementById('shopHeroNpcBtn').click()");
// 等语音自然播完
await until(() => page("!window.NIKKE_SHOP_VOICE.audio"), 'voice ended', 20000);
await delay(800);
const log = await page('window.__log');
await page('clearInterval(window.__sample)');
const interesting = log.filter(row => row[1] !== 'TICK' || true);
for (const row of interesting) console.log(JSON.stringify(row));
console.log('exceptions', exceptions.length ? JSON.stringify(exceptions) : 'none');
socket.close(); browser.kill(); server.close();
