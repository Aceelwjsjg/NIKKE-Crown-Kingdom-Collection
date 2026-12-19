import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const directory = fileURLToPath(new URL('../..', import.meta.url));
const chrome = [
  process.env.GAME_TEST_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium binary');
const scratchRoot = path.resolve(tmpdir());
const profile = await mkdtemp(path.join(scratchRoot, 'ark-card-smoke-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
  '--disable-background-networking', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--window-size=1100,840',
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

let socket;
const pending = new Map();
const exceptions = [];
let nextMessage = 0;
let store = 'nikke-card-archive-v3';

async function until(check, label, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await delay(35);
  }
  throw Error('Timed out: ' + label + ' ' + JSON.stringify(exceptions) + ' ' + (socket ? await page('location.href + String(document.body?.innerText).slice(0, 300)') : ''));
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
const getSave = () => page(`JSON.parse(localStorage.getItem(${JSON.stringify(store)}))`);
const click = id => page(`document.getElementById(${JSON.stringify(id)}).click()`);
/* Story comms are modal now, so a scripted run has to read them out before touching anything else. */
async function clearComms() {
  for (let step = 0; step < 8; step++) {
    const open = await page("!!document.getElementById('npcComm') && !document.getElementById('npcComm').hidden");
    if (!open) return;
    const clicked = await page("(() => { const button=document.getElementById('npcCommClaim'); if(!button) return false; button.click(); return true; })()");
    if (!clicked) return;
    await delay(160);
  }
}
async function clearCommsIfOpen() {
  if (await page("!!document.getElementById('npcComm') && !document.getElementById('npcComm').hidden")) await clearComms();
}
const soundState = () => page("document.getElementById('soundButton').getAttribute('aria-pressed')");
const effectsStarted = () => page('window.testSounds.effects');
async function pointerClick(id) {
  await clearCommsIfOpen();
  const { x, y } = await page(`(() => {
    const button = document.getElementById(${JSON.stringify(id)});
    const rect = button.getBoundingClientRect();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    if (!button.contains(document.elementFromPoint(x, y))) throw new Error(button.id + ' is not clickable');
    return { x, y };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
const ready = () => page("document.body?.dataset.screen && !!document.querySelector('.supply-status')");
async function reload() {
  await send('Page.reload');
  await delay(300);
  await until(ready, 'game after reload');
  await clearComms();
}
async function snapshot(label) {
  if (!process.env.GAME_TEST_SCREENSHOTS) return;
  const image = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(process.env.GAME_TEST_SCREENSHOTS, `ark-card-${label}.png`), Buffer.from(image.data, 'base64'));
}
function inventory(save) {
  return Object.values(save.packs).reduce((sum, count) => sum + count, 0);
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
    if (location.protocol === 'file:') {
      localStorage.setItem('nikke-card-archive-v2', 'legacy-test-save');
      const hour = 60 * 60000;
      const now = Number(sessionStorage.getItem('testClock')) || Math.floor(Date.now() / hour) * hour + 60000;
      sessionStorage.setItem('testClock', String(now));
      window.testAdvance = 0;
      Date.now = () => now + window.testAdvance;
    }
    window.testSounds = { effects: 0, clips: 0 };
    window.Audio = new Proxy(window.Audio, {
      construct(target, args, newTarget) {
        window.testSounds.clips++;
        return Reflect.construct(target, args, newTarget);
      },
    });
    for (const { prototype } of [OscillatorNode, AudioBufferSourceNode]) {
      const start = prototype.start;
      prototype.start = function(...args) {
        const result = start.apply(this, args);
        if (this.context.state === 'running') window.testSounds.effects++;
        return result;
      };
    }
  ` });
  const executablePage = path.resolve(process.argv[2] ?? path.join(directory, 'prototype/皇冠王国典藏卡.html'));
  await send('Page.navigate', { url: pathToFileURL(executablePage).href });
  await until(ready, 'fresh game');
  const review = await page("document.documentElement.hasAttribute('data-private-review')");
  if (review) {
    store = 'ark-card-archive-review-save';
    assert.equal(path.basename(executablePage), 'Crown Kingdom Collection.html');
    assert.equal(await page('document.documentElement.lang'), 'en');
    assert.equal(await soundState(), 'true');
    assert.equal(await page("'voices' in window.NIKKE_CARD_DATA"), false);
    const notice = () => page("document.querySelector('#dialog[open]').textContent");
    const oldCopy = /audio[- ]free|voice lines|character audio|无音频|语音台词/i;
    assert.match(await notice(), /SHIFT UP CORP/);
    assert.doesNotMatch(await notice(), oldCopy);
    await snapshot('review-startup');
    await pointerClick('reviewContinue');
    await until(() => page("!document.querySelector('#dialog[open]')"), 'review notice dismissal');
    await click('aboutButton');
    assert.match(await notice(), /SHIFT UP CORP/);
    assert.doesNotMatch(await notice(), oldCopy);
    await page("document.getElementById('dialog').close()");
    await until(effectsStarted, 'review menu sounds');
  }
  const fresh = await until(getSave, 'initial save');
  assert.equal(fresh.level.lv, 1);
  assert.equal(fresh.starterSupply, true);
  assert.deepEqual(fresh.packs, { 'base:1': 10 });
  assert.equal(fresh.currentPack, 'base:1');
  assert.equal(await page("document.getElementById('burstBar')"), null);
  assert.equal(await page("localStorage.getItem('nikke-card-archive-v2')"), 'legacy-test-save');

  // Verify Crown Kingdom Day/Night theme follows natural local clock with no manual theme toggle.
  await clearCommsIfOpen();
  assert.equal(await page("document.documentElement.dataset.themeMode"), 'auto');
  assert.equal(await page("document.getElementById('themeButton')"), null, 'manual themeButton should be removed');
  assert.equal(
    await page("document.documentElement.dataset.theme"),
    await page("(() => { const d = new Date(Date.now()); const h = d.getHours() + d.getMinutes() / 60; return (h >= 5.5 && h < 18.5) ? 'day' : 'night'; })()"),
    'auto theme should match local clock hour',
  );

  const fixture = {
    ...fresh, keys: [], favorites: [], draws: 2, wallet: 100, market: null, reveal: null,
    packs: { 'base:5': 2 }, supply: { phase: 0, left: 12, nextAt: 1 }, pity: { off: true, boost: 0 },
    pitySR: { off: true, boost: 0 }, urPity: -1, level: { lv: 80, charge: 0, tints: [] },
    // Story comms are modal and pay a reward, so this run reads them as already seen.
    commsSeen: ['opening_maria', 'chime_ur', 'tetra_squad', 'first_pilgrim', 'pct_15', 'matis_all', 'pct_40', 'pct_70', 'got_enikk', 'first_crown'],
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(fixture))})`);
  await reload();
  if (review) {
    await pointerClick('soundButton');
    assert.equal(await soundState(), 'false');
    const mutedCount = await effectsStarted();
    await click('aboutButton');
    await page("document.getElementById('dialog').close()");
    assert.equal(await effectsStarted(), mutedCount);
    await pointerClick('soundButton');
    assert.equal(await soundState(), 'true');
    await until(effectsStarted, 'review sound re-enabled');
  }
  await page("document.getElementById('batchModeToggle')?.click()");
  assert.equal((await getSave()).batchStageMode, false, 'toggle switches 5-pack to single-card mode');
  const effectsBeforePack = review ? await effectsStarted() : 0;
  await page('Math.random=()=>0.00001');
  await (review ? pointerClick : click)('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'first reveal');
  if (review) await until(async () => await effectsStarted() > effectsBeforePack, 'review pack sounds');
  const opened = await getSave();
  assert.equal(opened.packs['base:5'], 1);
  assert.equal(opened.draws, 3);
  assert.equal(opened.reveal.cards.length, 5);
  assert.equal(opened.reveal.seal, 2);
  assert.equal(opened.keys.length, 2);
  assert.deepEqual(opened.reveal.cards.map(card => card[1]), [0, 1, 1, 1, 0]);
  assert.equal(opened.wallet, 103);
  await click('againButton');
  await until(() => page("!document.getElementById('resultReward').hidden"), 'duplicate receipt');
  await until(() => page("document.querySelector('#resultReward img')?.naturalWidth === 64"), 'voucher image');
  assert.match(await page("document.getElementById('resultReward').textContent"), /\+1/);
  await reload();
  assert.equal((await getSave()).wallet, opened.wallet);
  assert.equal((await getSave()).reveal.index, 1);
  for (let slot = 1; slot < 4; slot++) await click('againButton');
  await until(() => page("!!document.querySelector('.guarantee-sealed')"), 'sealed fifth card');
  assert.equal((await getSave()).reveal.unsealed, false);
  await snapshot('guarantee');
  await reload();
  await until(() => page("!!document.querySelector('.guarantee-sealed')"), 'restored seal');
  await (review ? pointerClick : click)('againButton');
  await until(() => page("!document.getElementById('resultRarity').hidden"), 'unsealed fifth card');
  assert.equal(await page("document.getElementById('resultRarity').textContent"), 'SR');
  assert.equal((await getSave()).reveal.unsealed, true);
  if (review) {
    await until(effectsStarted, 'review SSR reveal sounds');
    assert.equal(await page('window.testSounds.clips'), 0);
    console.log('Review verified: English entry, sound toggle, pack and SSR effects, and no character clip playback.');
  }
  await click('againButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home after fifth card');

  // Exercise language changes through the game UI using a real collected character.
  for (const lang of ['zh', 'en', 'zh-Hant']) {
    await click('langButton');
    await page(`document.querySelector('[data-lang="${lang}"]').click()`);
    await click('binderButton');
    await page("document.querySelector('[data-binder-filter=owned]').click()");
    await until(() => page("!!document.querySelector('#binderList .album-card:not(.album-empty)')"), 'owned album card');
    const albumName = await page("document.querySelector('#binderList .album-card:not(.album-empty) .binder-name-text').textContent");
    const expected = await page(`(() => {
      const id = document.querySelector('#binderList .album-card:not(.album-empty)').dataset.artwork;
      const data = window.NIKKE_CARD_DATA, row = data.characters.find(c => id.startsWith(c.characterCode + '_'));
      if (!row) return null;
      if ('${lang}' === 'zh') return data.artworkDisplayNames[id] || row.name;
      const name = data.localizedNames.characters[row.characterCode]['${lang}'];
      const skin = data.localizedNames.artworks[id]?.['${lang}' === 'zh-Hant' ? 'zh-TW' : '${lang}'];
      return skin ? name + ' ' + skin : name;
    })()`);
    if (expected) assert.equal(albumName, expected);
    const expectedCharacter = await page(`(() => {
      const id = document.querySelector('#binderList .album-card:not(.album-empty)').dataset.artwork;
      const data = window.NIKKE_CARD_DATA, row = data.characters.find(c => id.startsWith(c.characterCode + '_'));
      return row ? ('${lang}' === 'zh' ? row.name : data.localizedNames.characters[row.characterCode]['${lang}']) : null;
    })()`);
    await page("document.querySelector('#binderList .album-card:not(.album-empty)').click()");
    assert.equal(await page("document.querySelector('#binderArtName .binder-name-text').textContent"), albumName);
    await page("document.querySelector('#binderFinishes .finish-owned').click()");
    const displayed = await page("document.querySelector('#personName').textContent");
    assert.ok(displayed);
    if (expectedCharacter) assert.equal(displayed, expectedCharacter);
    if (lang === 'en') {
      assert.equal(await page("document.querySelectorAll('.nikke-name-en').length"), 1);
      assert.equal(await page("document.querySelectorAll('.nikke-name-cn-row h2').length"), 1);
      const koreanName = await page(`(() => {
        const id = document.querySelector('#binderList .album-card:not(.album-empty)').dataset.artwork;
        const data = window.NIKKE_CARD_DATA, row = data.characters.find(c => id.startsWith(c.characterCode + '_'));
        return row && data.localizedNames.characters[row.characterCode].ko;
      })()`);
      if (koreanName) assert.equal(await page("document.querySelector('.nikke-name-cn-row h2').textContent"), koreanName);
    }
    await click('resultBack');
    await click('binderBack');
    await click('homeButton');
  }
  await click('langButton');
  await page("document.querySelector('[data-lang=zh]').click()");

  await click('marketButton');
  await until(() => page("document.body.dataset.screen === 'market'"), 'market');
  await clearComms();
  await until(() => page("document.querySelectorAll('#marketGrid article').length === 6"), 'six products');
  await until(() => page("document.querySelectorAll('#freeMarketGrid article').length === 6"), 'six free packs');
  assert.equal(await page("document.querySelector('#marketButton .entry-badge').textContent"), '8');
  const shelf = await getSave();
  assert.ok(await page("document.querySelector('#marketWallet img')?.src.endsWith('crown_voucher.svg')"));
  const previewsPainted = async selector => page(`[...document.querySelectorAll('${selector} canvas')].every(canvas => {
    const x = Math.floor(canvas.width / 2), y = Math.floor(canvas.height / 2);
    return canvas.width > 0 && canvas.getContext('2d').getImageData(x, y, 1, 1).data[3] > 0;
  })`);
  await page("document.querySelector('#freeMarketGrid').scrollIntoView({block:'center', behavior:'instant'})");
  await until(() => previewsPainted('#freeMarketGrid'), '#freeMarketGrid pack previews');
  await page("document.querySelector('[data-market-tab=paid]').click()");
  await until(() => page("document.getElementById('marketPaid').hidden === false"), 'paid shelf');
  await page("document.querySelector('#marketGrid').scrollIntoView({block:'center', behavior:'instant'})");
  await until(() => previewsPainted('#marketGrid'), '#marketGrid pack previews');
  assert.ok(await page("document.querySelector('#frame > main').scrollTop > 0"));
  await click('homeButton');
  await click('marketButton');
  assert.equal(await page("document.querySelector('#frame > main').scrollTop"), 0);
  await snapshot('shop');
  await page("document.querySelector('[data-market-tab=paid]').click()");
  await until(() => page("document.getElementById('marketPaid').hidden === false"), 'paid shelf reopened');
  const slot0Key = await page("document.querySelector('#marketGrid [data-offer-id]').dataset.offerKey");
  const slot0Mini = await page("document.querySelector('#marketGrid [data-offer-id] canvas')?.dataset.mini");
  assert.equal(slot0Mini, slot0Key, 'paid shop slot canvas matches displayed pack key');
  await page(`{ const oldButton=document.querySelector('[data-buy="0"]'); oldButton.click(); oldButton.click(); }`);
  const bought = await getSave();
  assert.ok(bought.wallet < shelf.wallet);
  assert.equal(inventory(bought), inventory(shelf) + 1);
  assert.equal(bought.packs[slot0Key] ?? 0, (shelf.packs[slot0Key] ?? 0) + 1, 'bought pack matches displayed slot pack key');
  assert.equal(await page("document.getElementById('marketStatus')?.textContent || ''"), '', 'no purchase prompt line');
  assert.ok(await page("document.getElementById('marketStatus')?.hidden !== false"), 'purchase prompt stays hidden');
  assert.equal(bought.market.offers[0].seq, shelf.market.offers[0].seq + 1);
  assert.deepEqual(bought.market.offers.slice(1), shelf.market.offers.slice(1));

  await page("document.querySelector('[data-market-tab=free]').click()");
  const baseClaim = "document.querySelector('#baseOffer button').click()";
  const goldClaim = "document.querySelector('#goldOffer button').click()";
  await page(`${baseClaim}; ${baseClaim};`);
  const afterBase = await getSave();
  assert.equal(afterBase.packs['base:1'], (bought.packs['base:1'] ?? 0) + 6);
  assert.equal(afterBase.freeMarket.baseReadyAt-afterBase.freeMarket.baseAt, 3*60000);
  assert.equal(afterBase.freeMarket.shelfUntil-afterBase.freeMarket.baseAt, 12*60000);
  await page("{ const slot = document.querySelector('#freeMarketGrid button'); slot.click(); slot.click(); }");
  const afterFreeShelf = await getSave();
  assert.equal(inventory(afterFreeShelf), inventory(afterBase) + 1);
  assert.deepEqual(afterFreeShelf.freeMarket.claimed, [0]);
  await page(`${goldClaim}; ${goldClaim};`);
  const afterGold = await getSave();
  assert.equal(inventory(afterGold), inventory(afterFreeShelf) + 2);
  assert.equal(afterGold.freeMarket.goldClaimLevel, 20);
  assert.equal(afterGold.packs['pilgrim:1'], (afterFreeShelf.packs['pilgrim:1'] ?? 0) + 1);
  assert.equal(afterGold.packs['bunny:1'], (afterFreeShelf.packs['bunny:1'] ?? 0) + 1);
  assert.equal(afterGold.wallet, bought.wallet);
  assert.equal(afterGold.trophy.n.market, bought.trophy.n.market);
  await reload();
  await click('marketButton');
  assert.deepEqual((await getSave()).market, bought.market);
  assert.deepEqual((await getSave()).freeMarket, afterGold.freeMarket);
  assert.ok(await page("document.querySelector('#baseOffer button').disabled && document.querySelector('#freeMarketGrid button').disabled"));
  await page("window.testAdvance=3*60000-1; document.dispatchEvent(new Event('visibilitychange'))");
  assert.ok(await page("document.querySelector('#baseOffer button').disabled"));
  await page("window.testAdvance=3*60000; document.dispatchEvent(new Event('visibilitychange'))");
  await page(baseClaim);
  const secondBase = await getSave();
  assert.equal(inventory(secondBase), inventory(afterGold) + 6);
  assert.equal(secondBase.freeMarket.baseReadyAt-secondBase.freeMarket.baseAt, 4*60000);
  assert.deepEqual(secondBase.freeMarket.offers, afterGold.freeMarket.offers);
  await page("window.testAdvance=12*60000-1; document.dispatchEvent(new Event('visibilitychange'))");
  assert.equal((await getSave()).freeMarket.slot, afterGold.freeMarket.slot);
  await page("window.testAdvance=12*60000; document.querySelectorAll('#freeMarketGrid button')[1].click()");
  const afterQuarter = await getSave();
  assert.equal(afterQuarter.freeMarket.slot, afterGold.freeMarket.slot + 1);
  assert.deepEqual(afterQuarter.freeMarket.claimed, []);
  assert.equal(inventory(afterQuarter), inventory(secondBase));
  assert.deepEqual(afterQuarter.market, bought.market);
  await page("Math.random=()=>0.314159; window.testAdvance=3600000; document.dispatchEvent(new Event('visibilitychange'))");
  await until(async () => (await getSave()).market.hour > bought.market.hour, 'hourly restock');
  const afterHour = await getSave();
  assert.equal(afterHour.market.offers.length, 6);
  assert.ok(afterHour.market.offers.every(offer => offer.seq === 0));
  assert.equal(afterHour.wallet, bought.wallet);
  const direct = afterHour.market.offers[5];
  assert.equal(direct.type, 'card');
  assert.ok(direct.probability > 0);
  assert.ok(await page("!!document.querySelector('#marketGrid .offer-card .offer-card-meta')"));
  assert.equal(await page("document.querySelector('#marketGrid .offer-odds')"), null);
  await page("document.querySelector('[data-buy=\"5\"]').click()");
  const purchasedCard = await getSave();
  assert.ok(purchasedCard.keys.includes(direct.key));
  assert.ok(purchasedCard.wallet < afterHour.wallet);
  assert.notEqual(purchasedCard.market.offers[5].key, direct.key);

  await click('homeButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home from shop');
  const later = {
    ...await getSave(), chests: 0, packs: {}, freeMarket: null,
    level: { lv: 9, charge: 9, tints: [] },
    supply: { phase: 0, left: 24, nextAt: 1 },
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(later))})`);
  await reload();
  assert.deepEqual((await getSave()).packs, {});
  assert.equal(await page("document.getElementById('openPackButton').disabled"), true);
  await click('levelChest');
  assert.equal(inventory(await getSave()), 0);
  await click('marketButton');
  assert.ok(await page("document.querySelector('#goldOffer button').disabled"));
  await page(baseClaim);
  await click('homeButton');
  await page('Math.random=()=>0.00001');
  await click('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'reveal on level-up');
  await click('againButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home after level-up');
  await until(() => page("document.getElementById('levelNum').textContent.includes('10')"), 'level ten on home screen');
  const leveled = await getSave();
  assert.equal(leveled.level.lv, 10);
  assert.equal(leveled.chests, 1);
  await click('levelChest');
  await until(async () => inventory(await getSave()) === inventory(leveled) + 1, 'one level chest pack');
  assert.equal((await getSave()).chests, 0);
  await until(() => page("!document.querySelector('#levelChest').hasAttribute('aria-busy')"), 'chest animation settles');
  await click('marketButton');
  await until(() => page("document.querySelector('#goldOffer button')?.disabled === false"), 'level ten reward unlocked');

  const clock = await page("Number(sessionStorage.getItem('testClock'))");
  const firstSupply = {
    ...await getSave(), starterSupply: true, chests: 0, packs: { 'base:1': 1 }, currentPack: 'base:1',
    level: { lv: 7, charge: 0, tints: [] }, market: null, reveal: null,
    freeMarket: { slot: Math.floor(clock/900000), offers: Array(6).fill('base:1'), claimed: [0,1,2,3,4,5],
      goldClaimLevel: 0, baseAt: clock-360000, baseReadyAt: clock+420000, shelfUntil: clock+540000, baseFirstCycle: true },
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(firstSupply))})`);
  await reload();
  await page('Math.random=()=>0.00001');
  await pointerClick('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'last pack opens');
  const [uidArt,uidFinish] = JSON.parse((await getSave()).reveal.cards[0][0]);
  const registeredUid = await page(`window.NIKKE_CARD_DATA.publicUids[${JSON.stringify(uidArt)}][${JSON.stringify(uidFinish)}]`);
  await until(() => page(`document.querySelector('#personCard .nikke-uid')?.textContent === ${JSON.stringify('UID.'+String(registeredUid).padStart(6,'0'))}`), 'visible UID matches the registry');
  await click('againButton');
  await until(() => page("document.getElementById('openPackSummary').textContent.includes('00:02:00')"), 'home shows shortened supply wait');
  const rest = await getSave();
  assert.equal(inventory(rest), 0);
  assert.equal(rest.freeMarket.baseReadyAt, clock+120000);
  await click('binderButton');
  await until(() => page("document.body.dataset.screen === 'binder'"), 'collection available during rest');
  await click('homeButton');
  await reload();
  await until(() => page("document.getElementById('openPackSummary').textContent.includes('00:02:00')"), 'reloaded rest deadline');
  await click('marketButton');
  await page("window.testAdvance=120000-1; document.dispatchEvent(new Event('visibilitychange'))");
  assert.ok(await page("document.querySelector('#baseOffer button').disabled"));
  await page("window.testAdvance=120000; document.dispatchEvent(new Event('visibilitychange'))");
  await page("document.querySelector('#baseOffer button').id='smokeBaseClaim'; document.getElementById('smokeBaseClaim').scrollIntoView({block:'center',behavior:'instant'})");
  await pointerClick('smokeBaseClaim');
  await until(async () => inventory(await getSave()) === 6, 'resumed with six packs');
  await click('homeButton');
  await until(() => page("document.getElementById('openPackButton').disabled === false"), 'opening resumes');
  // Verify Lv 7 hides batch open while Lv 40 unlocks 5-pack batch open, pack recap, binder family tabs, C013 filter, 4x3 binder page, foil coating, and shop refresh.
  assert.equal(await page("document.getElementById('openBatchButton').hidden"), true, 'batch open locked before Lv 40');
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify({ ...await getSave(), level: { lv: 40, charge: 0, tints: [] } }))})`);
  await reload();
  await until(() => page("!document.getElementById('openBatchButton').hidden"), 'batch open visible at Lv 40');
  assert.equal(await page("document.getElementById('burstBar')"), null);
  await page('Math.random=()=>0.00001');
  await click('openBatchButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'batch open result');
  const batchedSave = await getSave();
  assert.equal(batchedSave.reveal.cards.length, 5);
  assert.equal(batchedSave.packs['base:1'], 1);
  for (let slot = 0; slot < 4; slot++) await click('againButton');
  await until(() => page("!document.getElementById('packRecap').hidden"), 'pack recap on last card');
  await click('againButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home after batch');
  await click('binderButton');
  await until(() => page("document.querySelectorAll('#binderLayers .binder-layer-item').length === 3"), 'three binder layers');
  assert.equal(await page("document.querySelector('[data-binder-filter=owned]')?.getAttribute('aria-pressed')"), 'true', 'binder defaults to owned filter');
  assert.equal(await page("document.querySelectorAll('#binderList .album-empty').length"), 0, 'binder hides empty slots by default');
  assert.equal(await page("document.querySelectorAll('#binderList .album-npc-tag').length"), 0, 'no story NPC tag shown on binder cards');
  assert.match(await page("document.getElementById('binderView').dataset.binderTier || ''"), /^[1-5]$/, 'binder tier set');
  assert.equal(await page("document.querySelectorAll('#binderTierPips .binder-tier-pip').length"), 5, 'five binder material tier pips rendered');
  assert.equal(await page("document.querySelectorAll('#binderTierPips .binder-tier-pip.is-unlocked').length >= 1"), true, 'at least tier 1 pip unlocked');
  await page("document.querySelector('[data-binder-filter=all]').click()");
  await page("document.querySelector('[data-company=ELYSION]').click()");
  await page("(()=>{const input=document.getElementById('binderSearch'); input.value='玛丽安'; input.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await until(() => page("!!document.querySelector('#binderList [data-artwork=C013_00], #binderList [data-artwork=PORTRAIT_C013]')"), 'C013 visible under ELYSION');
  await page("(()=>{const input=document.getElementById('binderSearch'); input.value=''; input.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await page("document.querySelector('[data-company=\"\"]').click()");
  await page("document.querySelector('[data-binder-family=burst]').click()");
  await until(() => page("/(个图鉴|album entries)/.test(document.getElementById('binderCount').textContent)"), 'burst family album count');
  await page("document.querySelector('[data-binder-family=all]').click()");
  await until(() => page("document.querySelectorAll('#binderList .album-card').length === 12"), '12-card 4x3 binder page');
  await page("document.querySelector('[data-binder-filter=owned]').click()");
  await until(() => page("!!document.querySelector('#binderList .album-card:not(.album-empty)')"), 'owned card for coating');
  await page("document.querySelector('#binderList .album-card:not(.album-empty)').click()");
  await until(() => page("document.querySelectorAll('#binderFinishes .binder-finish-group').length === 1"), 'detail renders only selected form foil section');
  await page("document.querySelector('#binderFinishes [data-toggle-foils]').click()");
  assert.equal(await page("document.querySelector('#binderFinishes .binder-finish-body').hidden"), true, 'foils collapse on toggle');
  await page("document.querySelector('#binderFinishes [data-toggle-foils]').click()");
  assert.equal(await page("document.querySelector('#binderFinishes .binder-finish-body').hidden"), false, 'foils expand on toggle');
  const beforeCoatWallet = (await getSave()).wallet;
  const coatExists = await page("!!document.querySelector('#binderFinishes [data-coat]:not(:disabled)')");
  if (coatExists) {
    await page("document.querySelector('#binderFinishes [data-coat]:not(:disabled)').click()");
    await until(async () => (await getSave()).wallet < beforeCoatWallet, 'foil coat spends vouchers');
  }
  await click('binderBack');
  await click('marketButton');
  const walletBeforeRefresh = (await getSave()).wallet;
  const seqBeforeRefresh = (await getSave()).market.offers[0].seq;
  await click('marketRefresh');
  await until(async () => (await getSave()).market.offers[0].seq > seqBeforeRefresh, 'market refreshed');
  assert.equal((await getSave()).wallet, walletBeforeRefresh - 5);

  // Verify Lv5 milestone 5-card pack, tray mouse drag-to-scroll, triple-click fast-open + SSR solo reveal + Pack Summary, and hidden achievements bonus.
  await click('homeButton');
  const lv4Seed = {
    ...await getSave(),
    reveal: null, chests: 0,
    level: { lv: 4, charge: 9, tints: [] },
    packs: { 'base:1': 1 }, currentPack: 'base:1',
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(lv4Seed))})`);
  await reload();
  await page('Math.random=()=>0.00001');
  await click('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'lv4 pack opens');
  await until(() => page("!document.querySelector('.cta-row').classList.contains('waiting')"), 'lv4 reveal settles');
  await until(async () => (await getSave()).level.lv >= 5, 'reaches level 5');
  assert.ok(((await getSave()).packs['ssr_plus:5'] ?? 0) >= 1, 'Lv5 awards ssr_plus:5 milestone pack');
  await click('againButton');

  // Verify wishlist selection on home pity bar and Royal 5-Stage opening on ssr_plus:5 (Chime guaranteed UR).
  await page("document.getElementById('wishlistButton')?.click()");
  await until(() => page("document.getElementById('dialog').open && !!document.querySelector('[data-pick-wishlist=PILGRIM]')"), 'wishlist modal opens');
  await page("document.querySelector('[data-pick-wishlist=PILGRIM]').click()");
  await until(() => page("!document.getElementById('dialog').open"), 'wishlist modal closes');
  assert.equal((await getSave()).corpWishlist, 'PILGRIM', 'corp wishlist persisted');
  await page("document.getElementById('batchModeToggle')?.click()");
  if ((await getSave()).batchStageMode === false) await page("document.getElementById('batchModeToggle')?.click()");
  await click('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result' && !document.getElementById('packSummaryView').hidden && document.getElementById('packSummaryView').classList.contains('is-royal-stage')"), 'royal 5-stage opens for ssr_plus:5');
  await until(() => page("document.querySelectorAll('#packSummaryView .royal-stage-card').length === 5"), '5 stage tiles mounted');
  for (let step = 0; step < 12; step++) {
    const done = await page("document.getElementById('packSummaryView').hidden === false && !document.getElementById('packRecap').hidden");
    if (done) break;
    await until(() => page("!document.querySelector('.cta-row').classList.contains('waiting')"), 'royal stage ready for next step');
    if (await page("document.getElementById('packSummaryView').hidden === false && !document.getElementById('packRecap').hidden")) break;
    await click('againButton');
    await delay(140);
  }
  await until(() => page("document.getElementById('packSummaryView').hidden === false && !document.getElementById('packRecap').hidden"), 'royal 5-stage completes to overview');
  assert.equal((await getSave()).starterUrSeen, true, 'starter Chime UR marked seen');
  await delay(500);
  await click('againButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home after royal 5-stage finishes');

  const traySeed = {
    ...await getSave(),
    reveal: null,
    batchStageMode: false,
    level: { lv: 80, charge: 0, tints: [] },
    currentPack: 'base:5',
    packs: {
      'base:5': 2, 'base:1': 2, 'base:3': 1, 'missilis:1': 1, 'elysion:1': 1, 'tetra:1': 1,
      'pilgrim:1': 1, 'abnormal:1': 1, 'attacker:1': 1, 'defender:1': 1, 'supporter:1': 1,
      'fire:1': 1, 'water:1': 1, 'bunny:1': 1,
    },
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(traySeed))})`);
  await reload();
  await until(() => page("(() => { const t=document.getElementById('tray'); return t && t.scrollWidth > t.clientWidth; })()"), 'tray overflows horizontally');
  await page(`(() => {
    const t = document.getElementById('tray'), r = t.getBoundingClientRect();
    t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX: r.left + r.width / 2, clientY: r.top + 10 }));
    t.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX: r.left + r.width / 2 - 90, clientY: r.top + 10 }));
    t.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX: r.left + r.width / 2 - 90, clientY: r.top + 10 }));
  })()`);
  assert.ok(await page("document.getElementById('tray').scrollLeft > 0"), 'tray scrolled by mouse drag');
  assert.equal((await getSave()).currentPack, 'base:5');

  // The cap removes the Lv80 5-pack SSR guarantee, so the solo-seal ceremony is exercised with the SSR+ pack.
  const fastFixture = await getSave();
  fastFixture.packs = { 'ssr_plus:5': 1 };
  fastFixture.currentPack = 'ssr_plus:5';
  fastFixture.reveal = null;
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(fastFixture))})`);
  await reload();
  await page('Math.random=()=>0.00001');
  await click('openPackButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'five-card pack opens for fast-open');
  await until(() => page("document.getElementById('fastOpenHint').hidden === false"), 'fast-open hint shown');
  await page(`(() => {
    const el = document.getElementById('cardStage'), r = el.getBoundingClientRect();
    for (let i = 0; i < 2; i++) {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2, clientX: r.left + 20, clientY: r.top + 20 }));
    }
  })()`);
  await until(async () => {
    const s = await getSave();
    return s.reveal?.index === 4 && s.reveal?.unsealed === true;
  }, 'double-click jumps to SSR/UR solo reveal');
  assert.equal(await page("document.getElementById('packSummaryView').hidden"), true);
  await until(() => page("!document.querySelector('.cta-row').classList.contains('waiting')"), 'SSR solo ceremony finishes');
  assert.match(await page("document.getElementById('resultRarity').textContent"), /^(SSR|UR)$/);
  await click('againButton');
  await until(() => page("document.getElementById('packSummaryView').hidden === false"), 'pack summary view opens after solo reveal');
  assert.equal(await page("document.querySelectorAll('#packSummaryView .pack-summary-tile').length"), 5);
  assert.equal(await page("document.getElementById('packRecap').hidden"), false);
  await page("document.querySelector('#packSummaryView .pack-summary-tile').click()");
  await until(() => page("document.getElementById('cardStage').hidden === false"), 'summary tile inspects card');
  assert.equal(await page("document.getElementById('resultBackLabel').textContent"), '返回合集');
  await click('resultBack');
  await until(() => page("document.getElementById('packSummaryView').hidden === false"), 'resultBack returns to summary');
  await click('againButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'againButton leaves summary to home');

  const hiddenLockedSeed = {
    ...await getSave(),
    reveal: null,
    keys: [],
    trophy: { seen: {}, n: {}, kinds: [], day: '' },
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(hiddenLockedSeed))})`);
  await reload();
  await click('trophyButton');
  await until(() => page("document.body.dataset.screen === 'trophy'"), 'trophy view opened');
  assert.ok(await page("!!document.getElementById('showcaseCard')"), 'showcase card rendered');
  assert.equal(await page("document.querySelectorAll('#showcaseStats .showcase-stat').length"), 6, 'showcase shows 6 stats including playtime');
  assert.equal(await page("document.querySelectorAll('#trophyView input, #trophyView textarea').length"), 0, 'showcase has no text inputs');
  assert.ok(await page("!!document.querySelector('#medalGrid .medal-wall-empty')"), 'empty medal wall hides unobtained medals');
  assert.match(await page("document.getElementById('trophyBonusSummary').textContent"), /^隐藏成就已解锁 0 \/ \d+ · 高级卡出现概率永久额外 \+0%$/, 'bonus summary counts hidden achievements from data');
  await page("document.querySelector('[data-trophy-tab=tracks]').click()");
  assert.equal(await page("document.getElementById('trophyList').hidden"), false, 'tracks tab reveals trophyList');
  assert.ok(await page("[...document.querySelectorAll('#trophyList .is-hidden-locked b')].some(b => b.textContent.includes('？？？'))"), 'locked hidden achievements show ???');
  await page("document.querySelector('[data-trophy-tab=medals]').click()");
  assert.equal(await page("document.getElementById('medalWallSection').hidden"), false, 'medals tab reveals medal wall');

  const hiddenUnlockedSeed = {
    ...await getSave(),
    keys: [
      JSON.stringify(['PORTRAIT_C942_01', 'foil_flat']),
      JSON.stringify(['PORTRAIT_C904', 'foil_flat']),
    ],
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(hiddenUnlockedSeed))})`);
  await reload();
  await click('trophyButton');
  await until(() => page("document.body.dataset.screen === 'trophy'"), 'trophy view reopened');
  assert.match(await page("document.getElementById('trophyList').textContent"), /传奇指挥官-安德森/);
  assert.match(await page("document.getElementById('trophyList').textContent"), /方舟AI-阿尼克/);
  assert.match(await page("document.getElementById('trophyBonusSummary').textContent"), /2\s*\/\s*11.*\+10%/);
  await click('showcaseBgButton');
  await until(() => page("document.getElementById('dialog').open && !!document.querySelector('[data-pick-bg]')"), 'showcase backdrop picker opened');
  await page("document.querySelector('.showcase-picker-grid [data-pick-bg]')?.click()");
  await until(() => page("!document.getElementById('dialog').open"), 'backdrop selected closes dialog');
  assert.ok((await getSave()).showcase?.bgKey, 'showcase backdrop saved');
  assert.ok(await page("document.querySelectorAll('#medalGrid .mdl.is-unlocked .mdl-art svg, #medalGrid .mdl.is-unlocked .heraldic-medal').length >= 1"), 'unlocked medals render as sculpted/hraldic medals');
  assert.ok(await page("document.querySelectorAll('#medalGrid .mdl.is-locked').length === 0"), 'locked medals are hidden from medal wall');
  await page("document.querySelector('#medalGrid .mdl.is-unlocked').click()");
  await until(() => page("document.getElementById('dialog').open && !!document.getElementById('mdlStage')"), 'medal close-up opened');
  await page("document.querySelector('[data-mdl-pin]').click()");
  assert.ok((await getSave()).showcase?.medals?.length >= 1, 'medal pinned to board from close-up');
  assert.ok(await page("document.querySelectorAll('#showcaseFeaturedMedals .board-medal').length >= 1"), 'pinned medal appears on the pinboard');
  await page("document.getElementById('dialog').close()");
  assert.ok(await page("document.querySelectorAll('#showcaseCabinetRow .showcase-cab-card').length >= 1"), 'showcase cabinet displays cards');
  await click('showcaseBgButton');
  await until(() => page("document.getElementById('dialog').open"), 'customizer reopened');
  await page("document.querySelector('[data-customizer-tab=stickers]').click()");
  await page("document.querySelector('[data-pick-sticker=crown_gold]').click()");
  assert.ok(await page("document.querySelectorAll('#showcaseStickers .showcase-sticker').length === 1"), 'sticker placed on showcase');
  await page("document.querySelector('[data-customizer-tab=cards]').click()");
  await page("document.querySelector('[data-toggle-cabinet]').click()");
  assert.equal((await getSave()).showcase?.cards?.length, 1, 'cabinet card mounted');
  assert.equal(await page("document.querySelectorAll('#dialog input, #dialog textarea').length"), 0, 'customizer has no text inputs');
  await page("document.getElementById('dialog').close()");

  // Verify P2-2 SR+ portrait direct recruitment and P2-4 300-voucher targeted SSR+ recruitment.
  const recruitSeed = {
    ...await getSave(),
    reveal: null,
    level: { lv: 5, charge: 0, tints: [] },
    wallet: 350,
    keys: [JSON.stringify(['C010_00', 'foil_silver_shard'])],
  };
  await page(`localStorage.setItem(${JSON.stringify(store)}, ${JSON.stringify(JSON.stringify(recruitSeed))})`);
  await reload();
  await click('binderButton');
  await until(() => page("!!document.querySelector('#binderList [data-artwork=C010_00]')"), 'Rapi visible in owned binder');
  await page("document.querySelector('#binderList [data-artwork=C010_00]').click()");
  await until(() => page("!!document.querySelector('#binderRelated [data-related-art=PORTRAIT_C010]')"), 'Rapi portrait form tab visible');
  await page("document.querySelector('#binderRelated [data-related-art=PORTRAIT_C010]').click()");
  await until(() => page("!!document.querySelector('[data-unlock-art=PORTRAIT_C010]')"), 'SR+ portrait unlock button shown');
  await page("document.querySelector('[data-unlock-art=PORTRAIT_C010]').click()");
  await until(async () => (await getSave()).wallet === 342, 'portrait unlock deducts 8 vouchers');
  assert.ok((await getSave()).keys.includes(JSON.stringify(['PORTRAIT_C010', 'foil_flat'])));
  assert.ok(await page("!!document.querySelector('#binderDetailTags .binder-bt-pill')"), 'binder detail renders breakthrough pill');
  await click('binderBack');
  await page("document.querySelector('[data-binder-mode=squad]')?.click()");
  await until(() => page("document.querySelectorAll('#binderList .squad-album-card').length > 0"), 'squad album view renders squad cards');
  await page("document.getElementById('binderSortSelect').value='progress'; document.getElementById('binderSortSelect').dispatchEvent(new Event('change'))");
  await page("document.querySelector('#binderList .squad-album-card')?.click()");
  await until(() => page("!document.getElementById('binderActiveSquad').hidden"), 'clicking squad filters binder by squad');
  await page("document.querySelector('[data-clear-squad]')?.click()");
  await click('marketButton');
  await until(() => page("!!document.getElementById('targetedRecruitButton') && !document.getElementById('targetedRecruitButton').disabled"), 'targeted SSR+ button enabled');
  await click('targetedRecruitButton');
  assert.ok(await page("document.getElementById('targetedRecruitButton').classList.contains('is-armed')"), 'targeted SSR+ arms on first click');
  await click('targetedRecruitButton');
  await until(() => page("document.body.dataset.screen === 'result'"), 'targeted SSR+ opens card reveal');
  const afterRecruit = await getSave();
  assert.equal(afterRecruit.wallet, 42, 'targeted SSR+ deducts 300 vouchers');
  assert.equal(afterRecruit.keys.length, 3, 'targeted SSR+ adds 1 new card');
  await click('resultBack');
  await click('homeButton');
  await until(() => page("document.body.dataset.screen === 'home'"), 'home for easter eggs');
  assert.match(await page("document.documentElement.dataset.skyPhase || ''"), /^(dawn|day|dusk|night)$/);
  // Test canvas castle background, night shooting star, and apple tree shake.
  assert.equal(await page("!!document.getElementById('castleCanvas')"), true, 'castleCanvas exists');
  await page("window.__crownEaster.syncCelestial(new Date('2026-12-10T22:00:00').getTime())");
  assert.equal(await page("window.__crownEaster.spawnWishStar()"), true, 'night wish star spawns');
  assert.equal(await page("window.__crownEaster.shakeAppleTree()"), true, 'apple tree shake starts');
  await page("window.__crownEaster.syncCelestial(Date.now())");
  await click('levelInfo');
  await until(() => page("document.getElementById('dialog').open"), 'odds dialog open');
  assert.match(await page("document.getElementById('dialog').textContent"), /隐藏成就加成.*高级卡\s*\+10%/);
  await page("document.getElementById('dialog').close()");

  if (review) assert.equal(await page('window.testSounds.clips'), 0);
  assert.deepEqual(exceptions, []);
  console.log('Browser verified: file entry, UID, seal restore, paid shop, free cooldown and shelf rollovers, level pack and chest, first rest and resume.');
} finally {
  socket?.close();
  if (browser.exitCode === null) {
    browser.kill();
    await Promise.race([new Promise(resolve => browser.once('exit', resolve)), delay(3000)]);
  }
  if (path.dirname(profile) === scratchRoot && path.basename(profile).startsWith('ark-card-smoke-')) {
    await rm(profile, { recursive: true, force: true, maxRetries: 4 }).catch(() => {});
  }
}
