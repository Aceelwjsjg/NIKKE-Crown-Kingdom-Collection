import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { loadRankedEngine } from '../server/ranked-engine.mjs';
import { readRankedRules } from '../server/ranked-sources.mjs';

const engine=loadRankedEngine(new URL('../../prototype/', import.meta.url),readRankedRules());
const data=await readFile(new URL('../../prototype/data/cards.js',import.meta.url),'utf8');
const context={window:{}};vm.runInNewContext(data,context);
const cg=context.window.NIKKE_CARD_DATA.illustrations[0].characterCode;
const oldCg=JSON.stringify([cg,'foil_diagonal_shard']);
const otherCg=JSON.stringify([cg,'foil_ghost_white']);
const oldCharacter=JSON.stringify(['C260_00','foil_diagonal_shard']);
const retainedCharacter=JSON.stringify(['C260_00','pokemon_p151_poke_ball_holo']);
const untouchedCharacter=JSON.stringify(['C260_00','foil_ghost_white']);
const retiredPortrait=JSON.stringify(['PORTRAIT_C010_02','foil_flat']);
const target={keys:[oldCg,otherCg,oldCharacter,retainedCharacter,untouchedCharacter],favorites:[oldCg,oldCharacter,retainedCharacter],wallet:91,level:{lv:2,charge:0},
  reveal:{cards:[[oldCg,50],[retainedCharacter,8],[oldCharacter,20],[otherCg,3],[untouchedCharacter,0]],index:1,seal:3,unsealed:false},
  market:{hour:1,offers:[{type:'pack',key:'base:1',seq:0},{type:'pack',key:'base:1',seq:0},{type:'pack',key:'base:1',seq:0},{type:'pack',key:'base:1',seq:0},{type:'pack',key:'base:1',seq:0},{type:'card',key:retainedCharacter,seq:4,probability:.1,level:2}]}};
assert.equal(engine.upgradeDiagonalShardUids(target),true);
assert.equal(JSON.stringify(target.keys),JSON.stringify([otherCg,oldCharacter,untouchedCharacter]));assert.equal(JSON.stringify(target.favorites),JSON.stringify([oldCharacter]));
assert.equal(target.foilMigrationRevision,1);assert.equal(target.wallet,91);
assert.equal(JSON.stringify(target.reveal.cards),JSON.stringify([[oldCharacter,8],[otherCg,3],[untouchedCharacter,0]]));
assert.equal(target.reveal.index,0);assert.equal(target.reveal.seal,3);
assert.equal(target.market.offers[5].key,oldCharacter);assert.equal(target.market.offers[5].seq,4);
assert.equal(engine.upgradeDiagonalShardUids(target),false);assert.ok(target.keys.includes(oldCharacter));
const removedLast={keys:[oldCg,untouchedCharacter],reveal:{cards:[[untouchedCharacter,0],[untouchedCharacter,3],[oldCg,50]],index:2,seal:3,unsealed:true},wallet:100};
engine.upgradeDiagonalShardUids(removedLast);assert.equal(removedLast.reveal.index,1);assert.equal(removedLast.reveal.seal,0);assert.equal(removedLast.wallet,100);
const onlyOld={keys:[oldCharacter],reveal:{cards:[[oldCharacter,50]],index:0,seal:0},wallet:50};
engine.upgradeDiagonalShardUids(onlyOld);assert.equal(onlyOld.reveal,null);assert.equal(onlyOld.wallet,50);
const shelf={market:{offers:[null,null,null,null,null,{type:'card',key:oldCg,seq:4}]}};
engine.upgradeDiagonalShardUids(shelf);assert.equal(JSON.stringify(shelf.market.offers[5]),JSON.stringify({type:'pack',key:'base:1',seq:5}));
const fresh=engine.initialState();assert.equal(fresh.foilMigrationRevision,1);assert.equal(engine.upgradeDiagonalShardUids(fresh),false);
console.log('Verified one-time UID migration, preserved collection/reveal/credits, seal, shelf and idempotency.');

// Exercise persisted pre-migration state through the real HTTP/SQLite server.
const { createRankServer }=await import('../server/index.mjs');
const { DatabaseSync }=await import('node:sqlite');
const { once }=await import('node:events');
const { randomUUID }=await import('node:crypto');
const { mkdtemp,rm }=await import('node:fs/promises');
const path=(await import('node:path')).default;
const { tmpdir }=await import('node:os');
const scratch=await mkdtemp(path.join(tmpdir(),'ark-foil-migration-'));
const dbPath=path.join(scratch,'rank.sqlite');let server;
async function start(){server=await createRankServer({databasePath:dbPath});server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port+'/api/ranked/';}
async function stop(){const closed=once(server,'close');server.close();await closed;server=undefined;}
try{
  let base=await start();
  const origin=new URL(base).origin;
  const portrait=await fetch(origin+'/'+['卡面图3','c010.avif'].map(encodeURIComponent).join('/'));
  assert.equal(portrait.status,200);assert.equal(portrait.headers.get('content-type'),'image/avif');
  assert.equal(Buffer.from(await portrait.arrayBuffer()).subarray(4,12).toString('ascii').includes('ftyp'),true);
  const burst=await fetch(origin+'/'+['卡面图','burst_c010_00.avif'].map(encodeURIComponent).join('/'));
  assert.equal(burst.status,200);assert.equal(burst.headers.get('content-type'),'image/avif');
  const voice=await fetch(origin+'/voice/Gacha_Get/c019_Gacha_Get_1.wav');
  assert.equal(voice.status,200);assert.match(voice.headers.get('content-type'),/^audio\/(?:wav|wave|x-wav)/);await voice.arrayBuffer();
  const response=await fetch(base+'state');const cookie=response.headers.get('set-cookie').split(';')[0];await response.json();await stop();
  const database=new DatabaseSync(dbPath);
  const raw=JSON.parse(JSON.stringify(engine.initialState()));delete raw.foilMigrationRevision;
  raw.keys=[oldCg,oldCharacter,retainedCharacter,untouchedCharacter,retiredPortrait];raw.favorites=[oldCg,retainedCharacter,retiredPortrait];raw.wallet=100;
  raw.reveal={cards:[[oldCg,50],[retainedCharacter,8],[oldCharacter,20],[untouchedCharacter,3],[retiredPortrait,6]],index:1,seal:3,unsealed:false};
  database.prepare('UPDATE players SET state = ?').run(JSON.stringify(raw));
  database.prepare('UPDATE catalog_points SET collection = 99').run();database.close();
  base=await start();
  const beforeLogin=new DatabaseSync(dbPath);const migratedAtStartup=JSON.parse(beforeLogin.prepare('SELECT state FROM players').get().state);
  assert.equal(migratedAtStartup.foilMigrationRevision,1);
  assert.deepEqual(migratedAtStartup.keys,[oldCharacter,untouchedCharacter,retiredPortrait]);
  const points=beforeLogin.prepare('SELECT collection FROM catalog_points').get();assert.equal(points.collection,3);beforeLogin.close();
  const stateResponse=await fetch(base+'state',{headers:{Cookie:cookie}});const migrated=(await stateResponse.json()).state;
  assert.equal(migrated.foilMigrationRevision,1);assert.deepEqual(migrated.keys,[oldCharacter,untouchedCharacter,retiredPortrait]);
  assert.deepEqual(migrated.favorites,[oldCharacter,retiredPortrait]);assert.equal(migrated.wallet,100);
  assert.deepEqual(migrated.reveal.cards,[[oldCharacter,8],[untouchedCharacter,3],[retiredPortrait,6]]);
  assert.equal(migrated.reveal.index,0);assert.equal(migrated.reveal.seal,3);
  const tab=randomUUID();
  const action=async input=>{const response=await fetch(base+'action',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({id:randomUUID(),tab,visible:true,action:input})});assert.equal(response.status,200);return response.json();};
  assert.equal((await action({type:'next',draws:migrated.draws,index:0})).changed,true);
  assert.equal((await action({type:'next',draws:migrated.draws,index:1})).changed,true);
  assert.equal((await action({type:'reveal',draws:migrated.draws,index:2})).changed,true);
  await stop();base=await start();const again=(await (await fetch(base+'state',{headers:{Cookie:cookie}})).json()).state;
  assert.deepEqual(again.keys,[oldCharacter,untouchedCharacter,retiredPortrait]);assert.equal(again.reveal.unsealed,true);assert.equal(again.wallet,100);
  console.log('Verified high resolution WebP serving, retired portrait UID/credits, and HTTP/SQLite persistence.');
}finally{
  if(server)await stop();
  if(path.dirname(scratch)===path.resolve(tmpdir())&&path.basename(scratch).startsWith('ark-foil-migration-'))await rm(scratch,{recursive:true,force:true});
}
