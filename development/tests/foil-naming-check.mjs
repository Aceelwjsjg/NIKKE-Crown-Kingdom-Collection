import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const namesWindow = {};
vm.runInNewContext(read('development/cards-css-study/foil-names.js'), { window: namesWindow });
const names = namesWindow.NIKKE_FOIL_NAMES;
assert.ok(names && Object.keys(names).length > 40, 'complete name catalog');
const forbidden = /pokemon|pokémon|swsh|p151|151|yugioh|yu-gi-oh|ygo|游戏王|宝可梦|皮卡丘|pikachu/i;
for (const [oldCode, entry] of Object.entries(names)) {
  assert.match(entry.name, /[\u3400-\u9fff]/u, oldCode);
  assert.match(entry.publicCode, /^[a-z][a-z0-9_]*$/, oldCode);
  assert.doesNotMatch(entry.name + ' ' + entry.publicCode, forbidden, oldCode);
}
for (const field of ['name', 'publicCode']) {
  const values = Object.values(names).map(entry => entry[field]);
  assert.equal(new Set(values).size, values.length, `unique ${field}`);
}

const section = name => read('development/src/sections/' + name + '.js');
const game = vm.runInNewContext([
  read('prototype/data/cards.js'), read('prototype/data/foils.js'),
  section('02-card-model').replace(/^\(\(\)=>\{\r?\n/, ''), section('03-card-catalog'), section('04-pack-definitions-and-draw'),
  `({NIKKE_FINISHES,NIKKE_CG_FINISHES,NIKKE_ARTWORKS,cardByUid})`,
].join('\n'), { window: {}, document: { documentElement: { dataset: {} } } });
const characterCodes = ['foil_flat','foil_silver_text','foil_gold_flash','foil_silver_shard','foil_nikke','foil_radial','foil_latitude','holo','glitter','cosmos','rainbow','foil_ghost_white','foil_ygo_ser','foil_ygo_ghost','pokemon_swsh_cosmos_holo','pokemon_swsh_rainbow_holo','pokemon_swsh_shiny_v','pokemon_swsh_trainer_full_art','pokemon_swsh_trainer_gallery_holo','pokemon_swsh_v_max','pokemon_swsh_v_star','pokemon_p151_ex_regular','pokemon_p151_hyper_rare','pokemon_p151_illustration_rare','foil_diagonal_shard','foil_diagonal_shard_d','pokemon_p151_reverse_holo'];
const cgCodes = ['foil_diagonal_shard_d','pokemon_swsh_v_star','foil_ghost_white','pokemon_swsh_trainer_gallery_holo'];
assert.deepEqual(Array.from(game.NIKKE_FINISHES, x => x.code), characterCodes, 'character internal codes unchanged');
assert.deepEqual(Array.from(game.NIKKE_CG_FINISHES, x => x.code), cgCodes, 'CG internal codes unchanged');
for (const finish of [...game.NIKKE_FINISHES, ...game.NIKKE_CG_FINISHES]) {
  assert.equal(finish.label, names[finish.code]?.name, `game label ${finish.code}`);
}
for (const art of game.NIKKE_ARTWORKS) {
  const codes = art.family === 'portrait' ? art.allowedFinishes : art.family === 'cg' ? cgCodes : characterCodes;
  for (const code of codes) {
    const key = JSON.stringify([art.id, code]);
    assert.ok(game.cardByUid.has(key), `legacy UID ${key}`);
  }
}
console.log(`Verified ${Object.keys(names).length} names, character/CG labels and ${game.cardByUid.size} legacy UIDs.`);
if (process.argv.includes('--data-only')) {
  console.log('Browser portion skipped (--data-only).');
  process.exit(0);
}

const chrome = [process.env.GAME_TEST_CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium'].find(candidate => candidate && existsSync(candidate));
assert.ok(chrome, 'Set GAME_TEST_CHROME to a Chromium executable');
const scratchRoot = path.resolve(tmpdir());
const profile = await mkdtemp(path.join(scratchRoot, 'ark-foil-name-'));
const browser = spawn(chrome, ['--headless=new','--remote-debugging-port=0','--no-first-run','--disable-extensions','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1100,840','--user-data-dir='+profile,'about:blank'], { stdio:'ignore', windowsHide:true });
let socket;
let nextMessage = 0;
const pending = new Map(), exceptions = [];
const send = (method, params={}) => new Promise((resolve,reject)=>{
  const id=++nextMessage; pending.set(id,{resolve,reject}); socket.send(JSON.stringify({id,method,params}));
});
async function page(expression){
  const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || expression);
  return result.result.value;
}
async function until(check, label, timeout=30000){
  const end=Date.now()+timeout;
  while(Date.now()<end){const value=await check();if(value)return value;await delay(60);}
  throw Error('Timed out: '+label+' '+JSON.stringify(exceptions));
}
try {
  const [port] = (await until(async()=>{try{return await readFile(path.join(profile,'DevToolsActivePort'),'utf8');}catch{return false;}},'browser')).split(/\r?\n/);
  const tabs=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());
  socket=new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  socket.addEventListener('message',({data})=>{
    const msg=JSON.parse(data);
    if(msg.method==='Runtime.exceptionThrown')exceptions.push(msg.params.exceptionDetails);
    if(!pending.has(msg.id))return;
    const {resolve,reject}=pending.get(msg.id);pending.delete(msg.id);
    if(msg.error)reject(Error(msg.error.message));else resolve(msg.result);
  });
  await send('Page.enable'); await send('Runtime.enable');
  const old='pokemon_swsh_cosmos_holo', recycled='pokemon_swsh_amazing_rare';
  const saved={materialRevision:999,[old]:{shineOpacity:.37,maxTilt:6.7}};
  const selection={__foilConfigRevision:10,[old]:{inGame:false,edition:'III'}};
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.protocol==='file:'&&!sessionStorage.getItem('namingFixture')){sessionStorage.setItem('namingFixture','1');localStorage.setItem('nikke-card-effect-lab-settings-v3',${JSON.stringify(JSON.stringify(saved))});localStorage.setItem('nikke-card-effect-lab-selection-v3',${JSON.stringify(JSON.stringify(selection))});localStorage.setItem('nikke-card-effect-lab-active-effect-v1',${JSON.stringify(old)});localStorage.setItem('nikke-card-effect-lab-recycled-effects-v1',${JSON.stringify(JSON.stringify([recycled]))});}`});
  await send('Page.navigate',{url:pathToFileURL(fileURLToPath(new URL('development/cards-css-study/index.html',root))).href});
  await until(()=>page("document.querySelectorAll('#effectPicker option').length>40"),'researcher');
  const state=await page(`({active:document.getElementById('effectPicker').value,name:document.getElementById('focusName').textContent,code:document.getElementById('focusCode').textContent,include:document.getElementById('includeInGame').checked,edition:document.getElementById('foilEdition').value,maxTilt:document.getElementById('param-maxTilt').value,recycled:document.getElementById('recycledEffects').textContent,options:[...document.querySelectorAll('#effectPicker option')].map(o=>o.value)})`);
  assert.equal(state.active,old); assert.equal(state.name,names[old].name);assert.equal(state.code,names[old].publicCode);
  assert.equal(state.include,false);assert.equal(state.edition,'III');assert.equal(state.maxTilt,'6.7');assert.ok(state.recycled.includes(names[recycled].name));
  assert.equal(state.options.length+1,Object.keys(names).length,'all named effects available including recycled');
  assert.ok(!state.options.includes(recycled));
  const fixture={schema:'nikke-card-foil-config',schemaVersion:1,materialRevision:999,activeEffect:old,recycledEffects:[recycled],effects:{[old]:{inGame:true,edition:'IV',params:{shineOpacity:.48,maxTilt:7.4}}}};
  await page(`(()=>{const f=new File([${JSON.stringify(JSON.stringify(fixture))}],'old.json',{type:'application/json'});const t=new DataTransfer();t.items.add(f);const input=document.getElementById('importFile');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await until(()=>page("document.getElementById('foilEdition').value==='IV'"),'old JSON import');
  assert.equal(await page("document.getElementById('param-maxTilt').value"),'7.4');
  const imported=await page(`({active:document.getElementById('effectPicker').value,include:document.getElementById('includeInGame').checked,settings:JSON.parse(localStorage.getItem('nikke-card-effect-lab-settings-v3')),recycled:JSON.parse(localStorage.getItem('nikke-card-effect-lab-recycled-effects-v1'))})`);
  assert.equal(imported.active,old); assert.equal(imported.include,true);assert.equal(imported.settings[old].shineOpacity,.48);assert.ok(imported.recycled.includes(recycled));
  await send('Page.reload');
  await until(()=>page("document.getElementById('foilEdition')?.value==='IV'"),'reload imported config');
  assert.equal(await page("document.getElementById('focusCode').textContent"),names[old].publicCode);
  assert.deepEqual(exceptions,[]);
  console.log('Verified old study settings, selection, active effect, recycle bin, JSON import and reload in Chromium.');
} finally {
  socket?.close();browser.kill();
  await new Promise(resolve=>browser.once('exit',resolve));
  if(path.dirname(profile)===scratchRoot&&path.basename(profile).startsWith('ark-foil-name-'))await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
