import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Usage: node development/tests/other-content-smoke.mjs [rootDirectory] [page]
// Defaults to the working tree game. A packaged release can be checked with:
//   node development/tests/other-content-smoke.mjs "release/<package>" index.html
const repo = fileURLToPath(new URL('../..', import.meta.url));
const rootDirectory = path.resolve(process.argv[2] ?? repo);
const pageName = (process.argv[3] ?? 'prototype/皇冠王国典藏卡.html').replaceAll('\\', '/');

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
};
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let name = decodeURIComponent(url.pathname);
    if (name === '/') name = '/' + pageName;
    const file = path.resolve(rootDirectory, '.' + name);
    if (!file.startsWith(path.resolve(rootDirectory) + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not a file');
    const type = mime[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes' };
    const range = request.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : 0;
      const end = match?.[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
      if (!match || start > end || start >= info.size) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + info.size }).end();
        return;
      }
      response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${info.size}`, 'Content-Length': end - start + 1 });
      createReadStream(file, { start, end }).pipe(response);
      return;
    }
    response.writeHead(200, { ...headers, 'Content-Length': info.size });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium binary');
const profile = await mkdtemp(path.join(tmpdir(), 'ark-other-smoke-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--window-size=1100,840',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

let socket;
const pending = new Map();
const exceptions = [];
let nextMessage = 0;
const store = 'nikke-card-archive-v3';

async function until(check, label, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await delay(40);
  }
  throw Error('Timed out: ' + label + ' ' + JSON.stringify(exceptions) + ' ' +
    (socket ? await page('location.href + String(document.body?.innerText).slice(0, 300)') : ''));
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextMessage;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function page(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(expression + ': ' + result.exceptionDetails.exception?.description);
  return result.result.value;
}
const click = id => page(`document.getElementById(${JSON.stringify(id)}).click()`);
const getSave = () => page(`JSON.parse(localStorage.getItem(${JSON.stringify(store)}))`);
const setSave = save => page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(save))})`);
const ready = () => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')");
async function reload() {
  await send('Page.reload');
  await delay(250);
  await until(ready, 'game after reload');
}

try {
  const active = await until(async () => {
    try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); }
    catch { return false; }
  }, 'Chromium DevTools port');
  const [port] = active.split(/\r?\n/);
  const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(result => result.json());
  socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
    if (!pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message));
    else resolve(message.result);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__voiceAudios = [];
    window.__voiceError = null;
    const NativeAudio = window.Audio;
    function WrappedAudio(src) {
      const audio = new NativeAudio(src);
      const entry = { src: String(src), played: false, resolved: false, error: null };
      window.__voiceAudios.push(entry);
      const play = audio.play.bind(audio);
      audio.play = () => {
        entry.played = true;
        let result;
        try { result = play(); }
        catch (error) { entry.error = String(error); throw error; }
        if (result?.then) result.then(() => { entry.resolved = true; }).catch(error => { entry.error = String(error); });
        return result;
      };
      return audio;
    }
    WrappedAudio.prototype = NativeAudio.prototype;
    window.Audio = WrappedAudio;
    window.__artCategories = {};
    window.addEventListener('load', () => {
      for (const row of window.NIKKE_CARD_DATA?.characters ?? []) {
        for (const file of row.artwork?.files ?? []) {
          const id = file.match(/_(c\\d{3,4}_\\d{2})\\.(?:avif|webp)$/i)?.[1]?.toUpperCase();
          if (id) window.__artCategories[id] = 'burst';
        }
        for (const art of row.portraitArtwork?.files ?? []) {
          window.__artCategories[art.artworkId] = art.category;
        }
      }
    });
  ` });

  await send('Page.navigate', { url: origin + '/' + pageName.split('/').map(encodeURIComponent).join('/') });
  await until(ready, 'fresh game');

  const data = await page(`(() => {
    const characters = NIKKE_CARD_DATA.characters;
    const otherRows = characters.filter(row => (row.portraitArtwork?.files ?? []).some(art => art.category === 'other'));
    const others = otherRows.flatMap(row => row.portraitArtwork.files.filter(art => art.category === 'other'));
    const pureOtherRows = otherRows.filter(row => !row.corporation?.code);
    return {
      otherCount: others.length,
      otherCharacters: otherRows.length,
      otherSamples: pureOtherRows.flatMap(row => row.portraitArtwork.files.filter(art => art.category === 'other')).slice(0, 3).map(art => ({ id: art.artworkId, file: art.file, name: art.displayName })),
      voiceKeys: Object.keys(NIKKE_CARD_DATA.voices ?? {}).length,
      voiceClips: Object.values(NIKKE_CARD_DATA.voices ?? {}).reduce((sum, clips) => sum + clips.length, 0),
      c901Voice: NIKKE_CARD_DATA.voices?.c901 ?? [],
      c901Uid: NIKKE_CARD_DATA.publicUids?.C901_00?.foil_silver_shard,
      c901Files: characters.find(row => row.characterCode === 'C901')?.artwork?.files ?? [],
      avifSample: (() => {
        const file = characters.find(row => row.characterCode === 'C010')?.artwork?.files?.find(file => file.endsWith('.avif'));
        return file ? { key: JSON.stringify(['C010_00', 'foil_silver_shard']), file } : null;
      })(),
    };
  })()`);
  assert.equal(data.otherCount, 102, 'other portrait artwork count');
  assert.equal(data.otherCharacters, 95, 'other character count');
  assert.ok(data.otherSamples.every(art => art.id.startsWith('PORTRAIT_') && art.file.endsWith('.avif')));
  assert.ok(data.voiceKeys >= 200 && data.voiceClips >= 400, 'voice catalog');
  assert.ok(data.c901Voice.length >= 2, 'new burst voice clip exists');
  assert.ok(data.c901Uid, 'new burst card has a fixed UID');
  assert.ok(data.c901Files.some(file => /\.(?:avif|webp)$/i.test(file)), 'burst card image exists');

  const otherKeys = data.otherSamples.map(art => JSON.stringify([art.id, 'foil_flat']));
  const voiceKey = JSON.stringify(['C901_00', 'foil_silver_shard']);
  const fresh = await getSave();
  const seeded = {
    ...fresh, batchStageMode: false, draws: 20, wallet: 100, keys: [...otherKeys, voiceKey], favorites: [],
    packs: { 'other:5': 1 }, currentPack: 'other:5', level: { lv: 60, charge: 0, tints: [] },
    reveal: null, market: null, freeMarket: null, chests: 0, starterSupply: false,
    pity: { off: true, boost: 0 }, pitySR: { off: true, boost: 0 }, urPity: -1,
  };
  await setSave(seeded);
  await reload();

  assert.match(await page("document.getElementById('openPackSummary').textContent"), /5/);
  await click('levelInfo');
  const oddsText = await page("document.querySelector('#dialog[open]')?.textContent ?? ''");
  assert.match(oddsText, /其他包不设 SR 或 SSR 保底/);
  await page("document.getElementById('dialog').close()");
  await page('Math.random=()=>0.314159');
  await click('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'other pack reveal');
  const opened = await getSave();
  assert.equal(opened.packs['other:5'] ?? 0, 0);
  assert.equal(opened.draws, 21);
  assert.equal(opened.reveal.cards.length, 5);
  assert.equal(opened.reveal.seal ?? 0, 0, 'other packs do not set a high-rarity seal');
  assert.equal(await page("!!document.querySelector('.guarantee-sealed')"), false, 'no sealed fifth card');
  const cardKeys = opened.reveal.cards.map(card => JSON.parse(card[0]));
  const categories = await page(`(${JSON.stringify(cardKeys.map(([art]) => art))}).map(id => window.__artCategories[id] ?? null)`);
  assert.deepEqual(categories, Array(5).fill('other'), 'all other-pack cards are other characters');

  const rarities = [];
  for (let index = 0; index < 5; index++) {
    await until(() => page("!document.getElementById('resultRarity').hidden"), 'rarity label ' + index);
    rarities.push(await page("document.getElementById('resultRarity').textContent"));
    const image = await until(() => page(`(() => { const img = document.querySelector('#personCard img.holo-card__image'); return img && img.naturalWidth > 0 ? { src: img.currentSrc, width: img.naturalWidth } : null; })()`), 'card image decodes ' + index);
    assert.ok(image?.width > 0, 'card image decodes ' + index);
    assert.match(image.src, /\.avif(?:\?|$)/);
    if (index < 4) {
      await click('againButton');
      await until(async () => (await getSave()).reveal.index === index + 1, 'advance to card ' + (index + 1));
    }
  }
  assert.deepEqual(rarities, rarities.map(value => value === 'N' ? 'N' : 'R'), 'other packs only draw N or R');
  assert.ok(rarities.every(value => value === 'N' || value === 'R'), 'rarities ' + rarities.join(','));

  await click('binderButton');
  await until(() => page("document.body.dataset.screen === 'binder'"), 'binder');
  await page("document.querySelector('[data-binder-filter=owned]').click()");
  await page("document.querySelector('[data-company=OTHER]').click()");
  await until(() => page("document.querySelectorAll('#binderList .album-card:not(.album-empty)').length >= 3"), 'other album tiles');
  const binder = await page(`(() => ({
    tiles: [...document.querySelectorAll('#binderList .album-card:not(.album-empty)')].map(tile => tile.dataset.artwork),
    count: document.getElementById('binderCount').textContent,
    pressed: [...document.querySelectorAll('#corporationFilter [data-company]')].map(button => button.dataset.company + ':' + button.getAttribute('aria-pressed')),
  }))()`);
  assert.ok(binder.tiles.every(id => id.startsWith('PORTRAIT_')), 'other filter only shows other portraits ' + JSON.stringify(binder));
  const count = binder.count.match(/已收录\s*(\d+)\s*\/\s*(\d+)/);
  assert.ok(count, 'binder count ' + binder.count);
  assert.equal(Number(count[1]), binder.tiles.length, 'owned count matches visible owned tiles');
  assert.ok(Number(count[2]) > 0 && Number(count[2]) < 101, 'other filter counts album groups, not individual artworks');
  await page("document.querySelector('#binderList .album-card:not(.album-empty)').click()");
  await until(() => page("!document.getElementById('binderDetail').hidden"), 'binder detail');
  assert.ok((await page("document.getElementById('binderArtName').textContent")).length > 0);
  await click('binderBack');
  await click('homeButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home from binder');

  // A known SR-or-higher new burst card drives the actual voice playback path.
  const voiceReveal = {
    ...await getSave(), packs: { 'other:5': 0 }, currentPack: 'other:5', reveal: null,
    keys: [...otherKeys, voiceKey], reveal: { cards: [[otherKeys[0], 0], [voiceKey, 0]], index: 0, seal: 0, unsealed: true },
    draws: 21, wallet: 100,
  };
  await setSave(voiceReveal);
  await reload();
  await until(() => page("document.body.dataset.screen === 'result'"), 'voice reveal restore');
  await click('againButton');
  await until(() => page("window.__voiceAudios.length > 0"), 'character voice requested');
  const voice = await page("window.__voiceAudios[0]");
  assert.match(voice.src, /\/voice\/(?:Gacha_Get|Party_Deploy)\/c901_(?:Gacha_Get|Party_Deploy)_1\.ogg/);
  assert.equal(voice.played, true);
  assert.equal(voice.error, null);
  const voiceUrl = new URL(voice.src, origin + '/' + pageName.split('/').map(encodeURIComponent).join('/')).href;
  const voiceResponse = await fetch(voiceUrl);
  assert.equal(voiceResponse.status, 200);
  assert.match(voiceResponse.headers.get('content-type'), /^audio\/ogg/);
  assert.ok((await voiceResponse.arrayBuffer()).byteLength > 1000);
  const decoded = await page(`new Promise(resolve => {
    const audio = new Audio(${JSON.stringify(voice.src)});
    audio.onloadedmetadata = () => resolve({ duration: audio.duration, ready: audio.readyState });
    audio.onerror = () => resolve({ error: audio.error?.code ?? -1 });
  })`);
  assert.ok(decoded.duration > 0, 'Opus voice decodes in the browser');
  const expectAvif = data.c901Files.some(file => file.endsWith('.avif'));
  await until(() => page("document.querySelector('#personCard img.holo-card__image')?.naturalWidth > 0"), 'card image decodes');
  const avif = await page(`(() => { const img = document.querySelector('#personCard img.holo-card__image'); return { src: img.currentSrc, width: img.naturalWidth }; })()`);
  assert.match(avif.src, expectAvif ? /\.avif(?:\?|$)/ : /\.webp(?:\?|$)/, 'browser selected the built image format');
  assert.ok(avif.width > 0);
  const cardImageBox = await page(`(() => { const img = document.querySelector('#personCard img.holo-card__image'); const box = img.getBoundingClientRect(); return { width: box.width, height: box.height }; })()`);
  assert.ok(cardImageBox.height > 100, 'card artwork has a visible rendered height ' + JSON.stringify(cardImageBox));

  // AVIF-only builds must actually select and decode the AVIF source, not just the WebP fallback.
  let avifVerified = false;
  if (data.avifSample) {
    const current = await getSave();
    await setSave({
      ...current, packs: { 'other:5': 0 }, currentPack: 'other:5', draws: 22,
      keys: [...current.keys, data.avifSample.key],
      reveal: { cards: [[data.avifSample.key, 0]], index: 0, seal: 0, unsealed: true },
    });
    await reload();
    await until(() => page("document.body.dataset.screen === 'result'"), 'AVIF reveal restore');
    await until(() => page("document.querySelector('#personCard img.holo-card__image')?.naturalWidth > 0"), 'AVIF card decodes');
    const rendered = await page(`(() => { const img = document.querySelector('#personCard img.holo-card__image'); const box = img.getBoundingClientRect(); return { src: img.currentSrc, width: img.naturalWidth, height: box.height }; })()`);
    assert.match(rendered.src, /\.avif(?:\?|$)/, 'AVIF build selects the AVIF source');
    assert.ok(rendered.width > 0);
    assert.ok(rendered.height > 100, 'AVIF card artwork has a visible rendered height ' + JSON.stringify(rendered));
    avifVerified = true;
  }

  const restored = await getSave();
  await reload();
  const afterReload = await getSave();
  assert.equal(afterReload.reveal.index, avifVerified ? 0 : 1, 'reveal position survives reload');
  assert.deepEqual(afterReload.keys, restored.keys, 'collection survives reload');
  assert.equal(afterReload.wallet, 100);
  assert.deepEqual(exceptions, []);
  console.log('Browser verified other pack (N/R only, no seal), other album filter, new burst voice over HTTP, card image decode, and save restore.');
} finally {
  socket?.close();
  if (browser.exitCode === null) {
    browser.kill();
    await Promise.race([new Promise(resolve => browser.once('exit', resolve)), delay(3000)]);
  }
  await new Promise(resolve => server.close(resolve));
  if (path.dirname(profile) === path.resolve(tmpdir()) && path.basename(profile).startsWith('ark-other-smoke-')) {
    await rm(profile, { recursive: true, force: true, maxRetries: 4 }).catch(() => {});
  }
}
