import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const section=name=>read(`development/src/sections/${name}.js`);
const model=createContext({window:{},document:{documentElement:{dataset:{assetRoot:''}}}});
runInContext([
  read('prototype/data/cards.js'),
  read('prototype/data/foils.js'),
  section('02-card-model').replace(/^\(\(\)=>\{\s*/,''),
  section('03-card-catalog'),
  section('04-pack-definitions-and-draw'),
  section('04-economy-rules'),
  `let save,levelShown,now;
  const NativeDate=Date;
  Date=class extends NativeDate {
    constructor(...args){super(...(args.length?args:[now]));}
    static now(){return now;}
  };
  const commitSave=update=>{update();return true;};
  const trophyReady=true,loadCollectedPerson=key=>cardByUid.get(key);`,
].join('\n'),model);

const timing=runInContext(`(()=>{
  now=13*60_000+59_999;
  save={...freshGameState(),level:{lv:2,charge:0,tints:[]}};
  const shelf=settleFreeMarketState(now);
  const first=claimFreeMarketOffer('base',freeMarketOfferId(shelf,'base'),null,now);
  const initialDeadline=shelf.baseReadyAt-now;
  const frozenAcrossBoundary=settleFreeMarketState(15*60_000)===shelf;
  save.packs={};
  shelf.claimed=shelf.offers.map((_,index)=>index);
  now+=60_000;
  save.chests=1;
  limitFirstSupplyWait(now);
  const waitsForChestFirst=shelf.baseReadyAt-now;
  save.chests=0;
  limitFirstSupplyWait(now);
  const wait=shelf.baseReadyAt-now;
  const id=freeMarketOfferId(shelf,'base');
  const tooEarly=claimFreeMarketOffer('base',id,null,shelf.baseReadyAt-1);
  const second=claimFreeMarketOffer('base',id,null,shelf.baseReadyAt);
  const replay=claimFreeMarketOffer('base',id,null,shelf.baseReadyAt);
  const finalCount=save.packs['base:1'];
  const secondCooldown=shelf.baseReadyAt-shelf.baseAt;
  return [first,initialDeadline,frozenAcrossBoundary,waitsForChestFirst,wait,tooEarly,second,replay,finalCount,
    secondCooldown,freeMarketBaseLeft({baseAt:1},300_000),freeMarketBaseLeft({baseAt:1},300_001)];
})()`,model);
assert.deepEqual(Array.from(timing),['claimed',180_000,true,120_000,120_000,'stale','claimed','stale',6,240_000,1,0]);

const rates=runInContext(`(()=>{
  const rng=randomFor(20261204),groups=Array.from({length:4},()=>[0,0,0]);
  save={level:{lv:10},keys:[]};
  let offer=null;
  for(let i=0;i<10000;i++){
    offer=rollMarketOffer(0,[],offer,rng);
    groups[0][NIKKE_PACK_SIZES.indexOf(packCards(offer.key))]++;
    for(const key of rollFreeMarketShelf(rng))groups[1][NIKKE_PACK_SIZES.indexOf(packCards(key))]++;
    groups[2][NIKKE_PACK_SIZES.indexOf(packCards(rewardChestPack(rng)))]++;
    const category=rollMarketOffer(1,[],null,rng);
    groups[3][NIKKE_PACK_SIZES.indexOf(packCards(category.key))]++;
  }
  return groups;
})()`,model);
for(const counts of rates){
  const total=counts.reduce((a,b)=>a+b);
  for(const [index,expected] of [.76,.18,.06].entries())assert.ok(Math.abs(counts[index]/total-expected)<.012);
}

const simulate=runInContext(`(seed,secondsPerPack,shop)=>{
  const rng=randomFor(seed);
  Math.random=rng;
  const minute=60_000,start=+new Date(2026,11,4,14)+Math.floor(rng()*FREE_SHELF_INTERVAL);
  now=start;
  save={...freshGameState(),trophy:{seen:{},n:{},kinds:[]}};
  levelShown=save.level;
  const waits=[],claims={chest:0,base:0,shelf:0,gold:0,bought:0};
  let lastPaidHour=-1,blockedAt=null,trophyXp=0,firstPauseLv=null;
  const totalXp=()=>save.level.charge+Array.from({length:save.level.lv-1},(_,i)=>levelXpRequired(i+1)).reduce((a,b)=>a+b,0);
  function claim(kind,index){
    const state=settleFreeMarketState(now);
    if(claimFreeMarketOffer(kind,freeMarketOfferId(state,kind,index),index,now)==='claimed')claims[kind]++;
  }
  function resume(){
    if(blockedAt===null)return;
    waits.push({at:(blockedAt-start)/minute,minutes:(now-blockedAt)/minute});
    blockedAt=null;
  }
  while(now<start+120*minute){
    const pack=hasPack()?save.currentPack:ownedPacks()[0];
    if(!pack){
      if(save.chests){
        resume();
        claims.chest+=settleChest().length;
        now+=6000;
        continue;
      }
      const free=settleFreeMarketState(now);
      if(!free)throw new Error('Starter packs ran out before the shop unlocked');
      const before=claims.base+claims.gold+claims.shelf;
      claim('gold',null);
      claim('base',null);
      free.offers.forEach((_,index)=>claim('shelf',index));
      if(before!==claims.base+claims.gold+claims.shelf){resume();now+=15_000;continue;}
      if(shop!=='free'){
        const paid=settleMarketState(now);
        if(shop==='packs'||paid.hour!==lastPaidHour){
          const candidates=paid.offers.map((offer,index)=>({offer,index,price:marketPrice(offer)}))
            .filter(({offer,price})=>offer.type==='pack'&&price<=save.wallet-(shop==='occasional'?12:0));
          candidates.sort((a,b)=>a.price/packCards(a.offer.key)-b.price/packCards(b.offer.key));
          if(candidates.length&&buyMarketOffer(candidates[0].index,marketOfferId(paid,candidates[0].index))==='bought'){
            resume();
            lastPaidHour=paid.hour;
            claims.bought++;
            now+=10_000;
            continue;
          }
        }
      }
      const nextPaid=shop==='free'?Infinity:(shelfSlot(now)+1)*SHELF_INTERVAL;
      const next=Math.min(now+freeMarketBaseLeft(free,now),freeMarketShelfEndsAt(free),nextPaid);
      if(next<=now)throw new Error('No future free pack delivery');
      if(firstPauseLv===null)firstPauseLv=save.level.lv;
      blockedAt??=now;
      now=next;
      continue;
    }
    const cards=packCards(pack);
    save.currentPack=pack;
    settlePack(now);
    save.reveal=null;
    const before=totalXp();
    settleTrophies(false,save.level.lv);
    trophyXp+=totalXp()-before;
    now+=Math.round((secondsPerPack+(cards-1)*4)*1000*(.9+.2*rng()));
  }
  if(blockedAt!==null&&start+120*minute-blockedAt>=minute){now=start+120*minute;resume();}
  return {waits,opened:save.draws,level:save.level.lv,firstPauseLv:firstPauseLv??save.level.lv,trophyXp,...claims};
}`,model);

function median(values){
  const sorted=values.filter(value=>value!==null).sort((a,b)=>a-b);
  return sorted.length?Number(sorted[Math.floor((sorted.length-1)/2)].toFixed(2)):null;
}
const mean=values=>values.length?Number((values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(2)):null;
const samples=Number(process.env.ARK_ECONOMY_SAMPLES)||96;
const representative=[],fastRepresentative=[];
for(const secondsPerPack of [12,18,24]){
  for(const shop of ['free','occasional','packs']){
    const results=Array.from({length:samples},(_,i)=>simulate(20261204+i*1009,secondsPerPack,shop));
    const waits=results.flatMap(result=>result.waits.map(wait=>wait.minutes));
    const first=results.map(result=>result.waits.find(wait=>wait.minutes>=1)).filter(Boolean);
    if(secondsPerPack>=18&&shop!=='packs')representative.push(...first.map(wait=>wait.at));
    if(secondsPerPack===18&&shop!=='packs')fastRepresentative.push(...first.map(wait=>wait.at));
    const summary=Object.fromEntries(Object.keys(results[0]).filter(key=>key!=='waits').map(key=>[key,median(results.map(result=>result[key]))]));
    console.log(JSON.stringify({samples,secondsPerPack,shop,firstMinutePauseSamples:first.length,
      firstMinutePauseAtMean:mean(first.map(wait=>wait.at)),firstMinutePauseLengthMedian:median(first.map(wait=>wait.minutes)),
      waitMinutes:median(waits),laterMinutePauses:mean(results.map(result=>Math.max(0,result.waits.filter(wait=>wait.minutes>=1).length-1))),...summary}));
    assert.ok(results.every(result=>result.base>0&&result.shelf>0&&result.chest>0&&result.trophyXp>0));
    assert.ok(waits.every(wait=>wait>0&&wait<=15));
    if(secondsPerPack<=18&&shop==='free'){
      const firstLvMedian=median(results.map(r=>r.firstPauseLv));
      assert.ok(firstLvMedian>=16&&firstLvMedian<=45,`expected healthy early pushback pause between Lv16-45 for ${secondsPerPack}s free, got ${firstLvMedian}`);
    }
  }
}
console.log(JSON.stringify({representativeSamples:samples*4,firstMinutePauseSamples:representative.length,
  firstMinutePauseAtMean:mean(representative),fastFirstMinutePauseSamples:fastRepresentative.length}));
assert.ok(fastRepresentative.length>=samples*2*.85, '18s/pack runs encounter a minute-long pause');
assert.ok(representative.length>=samples*4*.50, 'majority of 18-24s runs encounter a minute-long pause');
// 前期控流后，18–24 秒常规免费与偶尔购包在 20–65 分钟出现首次轻停顿，避免一口气直冲 80 级后断崖。
assert.ok(mean(representative)>=20&&mean(representative)<=65, `typical first pause aligns with early pacing (got ${mean(representative)})`);

// Verify Lv 100+ late-game progression remains alive instead of stalling.
const simulateLate=runInContext(`(seed,secondsPerPack)=>{
  const rng=randomFor(seed);
  Math.random=rng;
  const minute=60_000,start=+new Date(2026,11,4,14)+Math.floor(rng()*FREE_SHELF_INTERVAL);
  now=start;
  save={...freshGameState(),starterUrSeen:true,packs:{},level:{lv:100,charge:0,tints:[]},trophy:{seen:{},n:{},kinds:[]}};
  levelShown=save.level;
  const waits=[];
  let blockedAt=null;
  while(now<start+120*minute){
    const pack=hasPack()?save.currentPack:ownedPacks()[0];
    if(!pack){
      if(save.chests){
        if(blockedAt!==null){waits.push((now-blockedAt)/minute);blockedAt=null;}
        settleChest();
        now+=6000;
        continue;
      }
      const free=settleFreeMarketState(now);
      let got=false;
      for(const [k,idx] of [['gold',null],['base',null],...free.offers.map((_,i)=>['shelf',i])]){
        if(claimFreeMarketOffer(k,freeMarketOfferId(free,k,idx),idx,now)==='claimed')got=true;
      }
      if(got){if(blockedAt!==null){waits.push((now-blockedAt)/minute);blockedAt=null;}now+=15_000;continue;}
      const next=Math.min(now+freeMarketBaseLeft(free,now),freeMarketShelfEndsAt(free));
      blockedAt??=now;
      now=next;
      continue;
    }
    const cards=packCards(pack);
    save.currentPack=pack;
    settlePack(now);
    save.reveal=null;
    now+=Math.round((secondsPerPack+(cards-1)*4)*1000*(.9+.2*rng()));
  }
  return {gained:save.level.lv-100,maxWait:Math.max(0,...waits)};
}`,model);
const lateResults=Array.from({length:samples},(_,i)=>simulateLate(20261209+i*733,18));
const lateMedianGained=median(lateResults.map(r=>r.gained));
console.log(JSON.stringify({lateSamples:samples,lateMedianGained,lateMaxWait:Math.max(...lateResults.map(r=>r.maxWait))}));
assert.ok(lateMedianGained>=25,`expected Lv100+ 2h free session to gain >=25 levels, got ${lateMedianGained}`);
assert.ok(lateResults.every(r=>r.maxWait<=12),'late-game waits stay within 12 minutes');
