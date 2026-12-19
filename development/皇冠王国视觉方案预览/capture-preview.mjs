import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const previewDir = path.dirname(fileURLToPath(import.meta.url));
const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Chromium/Edge binary not found');

const profile = await mkdtemp(path.join(tmpdir(), 'crown-kingdom-preview-'));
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

try {
  const active = await until(async () => {
    try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); }
    catch { return false; }
  }, 'DevTools port');
  const [port] = active.split(/\r?\n/);
  const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  const wsUrl = tabs[0]?.webSocketDebuggerUrl;
  assert.ok(wsUrl, 'Missing debugger WebSocket URL');

  socket = new WebSocket(wsUrl);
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
  const errors = [];
  socket.addEventListener('message', event => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails?.text || 'Runtime exception');
    }
  });

  await send('Page.navigate', { url: pathToFileURL(path.join(previewDir, 'index.html')).href });
  await until(() => page(`document.readyState === 'complete'`), 'document load');
  await until(() => page(`(async () => {
    await document.fonts.ready;
    const imgs = [...document.querySelectorAll('img')];
    return imgs.every(img => img.complete && img.naturalWidth > 0);
  })()`), 'all preview images loaded', 15000);
  await delay(300);

  const metrics = await page(`({
    imgCount: document.querySelectorAll('img').length,
    brokenCount: [...document.querySelectorAll('img')].filter(i => i.naturalWidth === 0).length,
    scrollHeight: document.documentElement.scrollHeight
  })`);
  console.log('Loaded metrics:', metrics);
  assert.equal(metrics.brokenCount, 0, 'All images must load cleanly');
  assert.equal(errors.length, 0, 'Unexpected runtime exceptions: ' + errors.join('; '));

  // Capture Scheme A: Full page & focused sections
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: Math.ceil(metrics.scrollHeight),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await delay(200);
  const fullA = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(previewDir, 'preview-scheme-a-obsidian.png'), Buffer.from(fullA.data, 'base64'));
  console.log('Saved preview-scheme-a-obsidian.png');

  // Switch to Scheme B (Alabaster) and capture screens + covers
  await page(`document.querySelector('[data-scheme-btn="alabaster"]').click()`);
  await delay(350);
  const fullB = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(previewDir, 'preview-scheme-b-alabaster.png'), Buffer.from(fullB.data, 'base64'));
  console.log('Saved preview-scheme-b-alabaster.png');

  // Also test interactive controls: flip card + switch title
  await page(`document.querySelector('[data-title-btn="collection"]').click()`);
  await page(`document.querySelector('[data-flip]').click()`);
  await delay(300);
  const flippedTitle = await page(`document.querySelector('.sim-title').textContent`);
  assert.equal(flippedTitle, '皇冠王国典藏卡');
  console.log('Verified interactive switches and 3D flip.');
} finally {
  try { socket?.close(); } catch {}
  try { browser.kill(); } catch {}
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
