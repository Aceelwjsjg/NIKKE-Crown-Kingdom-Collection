import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, createReadStream } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Usage: node development/tests/shop-voice-smoke.mjs
// 校验商店两个柜台：分页切换、橱窗换人、店长语音一次只播一条。
const repo = fileURLToPath(new URL('../..', import.meta.url));
const rootDirectory = path.resolve(repo);
const pageName = 'prototype/皇冠王国典藏卡.html';
const store = 'nikke-card-archive-v3';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.webp': 'image/webp', '.avif': 'image/avif',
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
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium binary');
const profile = await mkdtemp(path.join(tmpdir(), 'ark-shop-voice-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--window-size=1100,1400',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

let socket;
const pending = new Map();
const exceptions = [];
let nextMessage = 0;
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextMessage;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const page = async expression => {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(expression + ': ' + result.exceptionDetails.exception?.description);
  return result.result.value;
};
const until = async (check, label, timeout = 20000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) { const value = await check(); if (value) return value; await delay(50); }
  throw Error('Timed out: ' + label + ' ' + JSON.stringify(exceptions));
};
const click = id => page(`document.getElementById(${JSON.stringify(id)}).click()`);
const reload = async () => { await send('Page.reload'); await delay(300); await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'reload'); };

try {
  const active = await until(async () => {
    try { return await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { return false; }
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
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails?.text ?? 'error');
    if (!pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message)); else resolve(message.result);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__voices = [];
    const NativeAudio = window.Audio;
    function WrappedAudio(src) {
      const audio = new NativeAudio(src);
      const entry = { src: String(src ?? ''), played: false, ended: false, error: null };
      window.__voices.push(entry);
      const play = audio.play.bind(audio);
      audio.play = () => {
        entry.played = true;
        let result;
        try { result = play(); } catch (error) { entry.error = String(error); throw error; }
        if (result?.then) result.then(() => {}).catch(error => { entry.error = String(error); });
        return result;
      };
      audio.addEventListener('ended', () => { entry.ended = true; });
      return audio;
    }
    WrappedAudio.prototype = NativeAudio.prototype;
    window.Audio = WrappedAudio;
  ` });

  await send('Page.navigate', { url: origin + '/' + pageName.split('/').map(encodeURIComponent).join('/') });
  await until(() => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')"), 'fresh game');
  const fresh = await page(`JSON.parse(localStorage.getItem(${JSON.stringify(store)}))`);
  const fixture = {
    ...fresh, keys: [], favorites: [], draws: 2, wallet: 120, market: null, reveal: null,
    packs: { 'base:5': 2 }, supply: { phase: 0, left: 12, nextAt: 1 }, pity: { off: true, boost: 0 },
    pitySR: { off: true, boost: 0 }, urPity: -1, level: { lv: 80, charge: 0, tints: [] }, sound: true,
    commsSeen: ['opening_maria', 'chime_ur', 'tetra_squad', 'first_pilgrim', 'pct_15', 'matis_all', 'pct_40', 'pct_70', 'got_enikk', 'first_crown'],
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(fixture))})`);
  await reload();
  await click('marketButton');
  await until(() => page("document.body.dataset.screen === 'market'"), 'market');

  const opened = await page(`(() => ({
    tab: NIKKE_SHOP_VOICE.tab,
    npc: document.getElementById('shopHero').dataset.shopNpc,
    freeShown: !document.getElementById('shopNpcFree').hidden,
    paidShown: !document.getElementById('shopNpcPaid').hidden,
    freePane: !document.getElementById('marketFree').hidden,
    paidPane: !document.getElementById('marketPaid').hidden,
    tag: document.getElementById('shopInfoTag').textContent,
    text: document.getElementById('shopInfoText').textContent,
    dots: document.querySelectorAll('#shopInfoDots i').length,
    plays: NIKKE_SHOP_VOICE.playCount,
    voices: window.__voices,
  }))()`);
  assert.equal(opened.tab, 'free', '商店默认停在免费补给');
  assert.equal(opened.npc, 'free');
  assert.equal(opened.freeShown, true);
  assert.equal(opened.paidShown, false);
  assert.equal(opened.freePane, true);
  assert.equal(opened.paidPane, false);
  assert.match(opened.tag, /补给柜台/);
  assert.ok(opened.dots >= 2, '信息框应有分页点');
  assert.equal(opened.plays, 1, '进店应触发一次店长招呼');
  assert.ok(opened.voices.some(v => v.played && /Shop_Enter\/c907_CON_Shop_Enter_\d\.m4a$/.test(v.src)), '进店播的是谢芙蒂的 Enter：' + JSON.stringify(opened.voices));

  await page("document.querySelector('[data-market-tab=paid]').click()");
  await until(() => page("NIKKE_SHOP_VOICE.tab === 'paid'"), 'paid tab');
  const paid = await page(`(() => ({
    npc: document.getElementById('shopHero').dataset.shopNpc,
    freeShown: !document.getElementById('shopNpcFree').hidden,
    paidShown: !document.getElementById('shopNpcPaid').hidden,
    freePane: !document.getElementById('marketFree').hidden,
    paidPane: !document.getElementById('marketPaid').hidden,
    pressed: [...document.querySelectorAll('#marketTabs button')].map(b => b.dataset.marketTab + ':' + b.getAttribute('aria-pressed')),
    tag: document.getElementById('shopInfoTag').textContent,
    watermark: document.getElementById('shopHeroWatermark').textContent,
    plays: NIKKE_SHOP_VOICE.playCount,
  }))()`);
  assert.equal(paid.npc, 'paid');
  assert.equal(paid.freeShown, false);
  assert.equal(paid.paidShown, true);
  assert.equal(paid.freePane, false);
  assert.equal(paid.paidPane, true);
  assert.deepEqual(paid.pressed, ['free:false', 'paid:true']);
  assert.match(paid.tag, /兑换柜台/);
  assert.equal(paid.watermark, 'EXCHANGE');
  assert.equal(paid.plays, 2, '切柜台时新店长立刻打招呼（打断前一条）');

  // 招呼播完后再连点店长：只应多播一条。
  await until(() => page("!NIKKE_SHOP_VOICE.audio"), 'enter line finished', 15000);
  // 说话态只允许作用在按钮上（弹跳）。若规则落在立绘身上，语音结束时动画列表被换回，入场动画会重播，画面闪一下。
  const speakingSelectors = await page(`(() => {
    const out = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (rule.selectorText && rule.selectorText.includes('.shop-hero.is-speaking')) out.push(rule.selectorText);
      }
    }
    return out;
  })()`);
  assert.ok(speakingSelectors.length >= 1, '说话态样式存在：' + JSON.stringify(speakingSelectors));
  assert.ok(speakingSelectors.every(selector => selector.includes('.shop-hero-npc-btn')), '说话态只作用在按钮上，不能换掉立绘自身的动画：' + JSON.stringify(speakingSelectors));
  await click('shopHeroNpcBtn');
  await delay(200);
  await click('shopHeroNpcBtn');
  await click('shopHeroNpcBtn');
  await click('shopInfoBox');
  const touched = await page(`(() => ({
    plays: NIKKE_SHOP_VOICE.playCount,
    speaking: document.getElementById('shopHero').classList.contains('is-speaking'),
    voices: window.__voices,
    caption: document.getElementById('shopInfoText').textContent,
  }))()`);
  assert.equal(touched.plays, 3, '连点店长只应多播一条');
  assert.equal(touched.voices.filter(v => v.played && /Shop_Touch\/c928_CON_Shop_Touch_\d\.m4a$/.test(v.src)).length, 1, '点店长播的是英克的 Touch，且只播一条');
  assert.ok(touched.caption.length > 0, '信息框应有台词');

  // 播放中离开商店：立刻停口。
  await click('homeButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home');
  const left = await page(`(() => ({
    audio: !!NIKKE_SHOP_VOICE.audio,
    speaking: document.getElementById('shopHero').classList.contains('is-speaking'),
  }))()`);
  assert.equal(left.audio, false, '离开商店应停止店长语音');
  assert.equal(left.speaking, false);

  // 英文语音：白名单内全部走 voice-en 的 WAV，缺失按开关回退日语或返回空。
  const enResolve = await page(`(() => {
    const api = window.NIKKE_VOICE_API;
    api.setVoiceLang('en');
    api.setVoiceKrFallback(true);
    const out = {
      lang: api.getVoiceLang(),
      gacha: api.resolveVoiceClip('voice/Gacha_Get/c010_Gacha_Get_1.ogg'),
      party: api.resolveVoiceClip('voice/Party_Deploy/c010_Party_Deploy_1.ogg'),
      shopEnter: api.resolveVoiceClip('voice/Shop_Enter/c907_CON_Shop_Enter_1.wav'),
      shopTouch: api.resolveVoiceClip('voice/Shop_Touch/c928_CON_Shop_Touch_1.wav'),
      npc017: api.resolveVoiceClip('voice/Npc_Comm/c017_unlock_Npc_Comm_1.ogg'),
      npc019: api.resolveVoiceClip('voice/Npc_Comm/c019_unlock_Npc_Comm_1.ogg'),
      npc900: api.resolveVoiceClip('voice/Npc_Comm/c900_Npc_Comm_1.ogg'),
      npc901: api.resolveVoiceClip('voice/Npc_Comm/c901_Npc_Comm_1.ogg'),
      npc902: api.resolveVoiceClip('voice/Npc_Comm/c902_Npc_Comm_1.ogg'),
      missingGacha: api.resolveVoiceClip('voice/Gacha_Get/illustration_003_Gacha_Get_1.ogg'),
      missingNpc: api.resolveVoiceClip('voice/Npc_Comm/c011_unlock_Npc_Comm_1.ogg'),
      missingParty: api.resolveVoiceClip('voice/Party_Deploy/c8004_Party_Deploy_1.ogg'),
    };
    api.setVoiceKrFallback(false);
    out.noFallback = api.resolveVoiceClip('voice/Gacha_Get/illustration_003_Gacha_Get_1.ogg');
    out.noFallbackNpc = api.resolveVoiceClip('voice/Npc_Comm/c011_unlock_Npc_Comm_1.ogg');
    api.setVoiceKrFallback(true);
    api.setVoiceLang('ko');
    out.ko = api.resolveVoiceClip('voice/Gacha_Get/c010_Gacha_Get_1.ogg');
    out.koC902 = api.resolveVoiceClip('voice/Npc_Comm/c902_Npc_Comm_1.ogg');
    api.setVoiceLang('zh');
    out.zh = api.resolveVoiceClip('voice/Gacha_Get/c010_Gacha_Get_1.ogg');
    out.zhC902 = api.resolveVoiceClip('voice/Npc_Comm/c902_Npc_Comm_1.ogg');
    api.setVoiceLang('en');
    return out;
  })()`);
  assert.equal(enResolve.lang, 'en');
  assert.equal(enResolve.gacha, 'voice-en/Gacha_Get/c010_Gacha_Get_1.m4a');
  assert.equal(enResolve.party, 'voice-en/Party_Deploy/c010_Party_Deploy_1.m4a');
  assert.equal(enResolve.shopEnter, 'voice-en/Shop_Enter/c907_CON_Shop_Enter_1.m4a');
  assert.equal(enResolve.shopTouch, 'voice-en/Shop_Touch/c928_CON_Shop_Touch_1.m4a');
  assert.equal(enResolve.npc017, 'voice-en/Npc_Comm/c017_unlock_Npc_Comm_1.m4a');
  assert.equal(enResolve.npc019, 'voice-en/Npc_Comm/c019_unlock_Npc_Comm_1.m4a');
  assert.equal(enResolve.npc900, 'voice-en/Npc_Comm/c900_Npc_Comm_1.m4a');
  assert.equal(enResolve.npc901, 'voice-en/Npc_Comm/c901_Npc_Comm_1.m4a');
  assert.equal(enResolve.npc902, 'voice-en/Npc_Comm/c902_Npc_Comm_1.m4a');
  assert.equal(enResolve.missingGacha, 'voice/Gacha_Get/illustration_003_Gacha_Get_1.m4a');
  assert.equal(enResolve.missingNpc, 'voice/Npc_Comm/c011_unlock_Npc_Comm_1.m4a');
  assert.equal(enResolve.missingParty, 'voice/Party_Deploy/c8004_Party_Deploy_1.m4a');
  assert.equal(enResolve.noFallback, '');
  assert.equal(enResolve.noFallbackNpc, '');
  assert.equal(enResolve.ko, 'voice-ko/Gacha_Get/c010_Gacha_Get_1.m4a');
  assert.equal(enResolve.koC902, 'voice-ko/Npc_Comm/c902_Npc_Comm_1.m4a');
  assert.equal(enResolve.zh, 'voice-zh/Gacha_Get/c010_Gacha_Get_1.m4a');
  assert.equal(enResolve.zhC902, 'voice-zh/Npc_Comm/c902_Npc_Comm_1.m4a');

  await click('langButton');
  await until(() => page("!!document.querySelector('[data-voice-lang=\"en\"]')"), 'voice language dialog');
  const langUi = await page(`(() => ({
    buttons: [...document.querySelectorAll('[data-voice-lang]')].map(b => b.dataset.voiceLang),
    active: document.querySelector('[data-voice-lang].on')?.dataset.voiceLang,
    fallback: document.querySelector('[data-voice-fallback]')?.textContent.trim() || '',
  }))()`);
  assert.deepEqual(langUi.buttons, ['ja', 'ko', 'zh', 'en']);
  assert.equal(langUi.active, 'en');
  assert.match(langUi.fallback, /英文/);

  // 浏览器实际进店验证 voice-en 相对根路径可加载并播放。
  await page("document.getElementById('dialog')?.close?.(); localStorage.setItem('nikke-voice-lang-v1','en'); localStorage.setItem('nikke-voice-kr-fallback-v1','1')");
  await reload();
  await click('marketButton');
  await until(() => page("document.body.dataset.screen === 'market'"), 'market en');
  await until(() => page("window.__voices.some(v => v.played && /voice-en\\/Shop_Enter\\/c907_CON_Shop_Enter_\\d\\.m4a$/.test(v.src))"), 'en shop voice');
  const enPlayed = await page(`(() => { const hit = window.__voices.find(v => v.played && /voice-en\\/Shop_Enter\\//.test(v.src)); return { src: hit?.src, error: hit?.error ?? null }; })()`);
  assert.match(enPlayed.src, /voice-en\/Shop_Enter\/c907_CON_Shop_Enter_\d\.m4a$/);
  assert.equal(enPlayed.error, null);
  const c902Fetch = await page(`Promise.all(['../voice-en/Npc_Comm/c902_Npc_Comm_1.m4a','../voice-ko/Npc_Comm/c902_Npc_Comm_1.m4a'].map(u => fetch(u).then(r => r.status)))`);
  assert.deepEqual(c902Fetch, [200, 200]);

  assert.deepEqual(exceptions, [], '运行时不应有异常：' + JSON.stringify(exceptions));
  console.log('Shop voice verified: free/paid stalls swap, keeper speaks once at a time, rapid clicks do not stack, leaving the shop stops playback.');
} finally {
  try { socket?.close(); } catch {}
  browser.kill();
  server.close();
  if (path.dirname(profile) === path.resolve(tmpdir()) && path.basename(profile).startsWith('ark-shop-voice-')) {
    await import('node:fs/promises').then(fs => fs.rm(profile, { recursive: true, force: true })).catch(() => {});
  }
}

