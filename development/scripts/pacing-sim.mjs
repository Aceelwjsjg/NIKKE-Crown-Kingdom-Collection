// 节奏与供给模拟：连续开包曲线、商店/补给曝光、UR 间隔、离线回归产出。
// 用法：node development/scripts/pacing-sim.mjs
// 只读 prototype/data 与 src/sections，不写任何文件。
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const section = (name) => read(`development/src/sections/${name}.js`);

const model = createContext({ window: {}, document: { documentElement: { dataset: { assetRoot: '' } } } });
runInContext([
  read('prototype/data/cards.js'),
  read('prototype/data/foils.js'),
  section('02-card-model').replace(/^\(\(\)=>\{\s*/, ''),
  section('03-card-catalog'),
  section('04-pack-definitions-and-draw'),
  section('04-economy-rules'),
  `let save,levelShown,now;
   const NativeDate=Date;
   Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
   const commitSave=u=>{u();return true};
   const trophyReady=true, loadCollectedPerson=k=>cardByUid.get(k);`,
].join('\n'), model);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

// 1) 连续开包：到各等级需要的包数、时间与收集进度
const collectScript = `(seed,maxPacks)=>{
  const rng=randomFor(seed); Math.random=rng; now=0;
  save={...freshGameState(),trophy:{seen:{},n:{},kinds:[]}};
  levelShown=save.level;
  const arts=new Set(), milestones={}, urPacks=[], ssrTiers=[];
  const marks=[10,20,30,40,50,60,70,80,90,100,120,140,160,180,200,220];
  let dupCards=0, dupVouchers=0, newArtsByBand=[], bandNew=0;
  for(let i=1;i<=maxPacks;i++){
    const size=rollNikkePackSize(rng), key='base:'+size;
    save.packs[key]=(save.packs[key]||0)+1; save.currentPack=key;
    const people=settlePack(now);
    for(const [uid,credit] of save.reveal.cards){ if(credit){ dupCards++; dupVouchers+=credit; } }
    for(const card of people){
      if(!arts.has(card.artworkId)){ arts.add(card.artworkId); bandNew++; }
      if(card.tier===4) urPacks.push(i);
      if(card.tier===3) ssrTiers.push(i);
    }
    save.reveal=null; settleTrophies(false,save.level.lv);
    if(save.chests) settleChest();
    now+=Math.round((24+(size-1)*4)*1000*(.9+.2*rng()));
    for(const lv of marks) if(save.level.lv>=lv&&!milestones[lv]) milestones[lv]={packs:i,minutes:now/60000,arts:arts.size};
    if(i%100===0){ newArtsByBand.push([i,bandNew]); bandNew=0; }
  }
  const urGap=[]; for(let i=1;i<urPacks.length;i++) urGap.push(urPacks[i]-urPacks[i-1]);
  return {packs:maxPacks,level:save.level.lv,arts:arts.size,dupCards,dupVouchers,wallet:save.wallet,
    milestones,urPacks,urGap,newArtsByBand,ssrPacks:ssrTiers.length};
}`;
const runCollect = (seed, packs) => runInContext(`(${collectScript})(${seed},${packs})`, model);
const collectRuns = [20261209, 20261218, 20261227].map((seed) => runCollect(seed, 2200));
const first = collectRuns[0];

// 2) 商店与补给曝光：每小时能遇到几次特定池/尺寸
const exposure = runInContext(`(()=>{
  save={...freshGameState(),level:{lv:10,charge:0,tints:[]}};
  const rng=randomFor(777);
  const hours=20000, slotHits={}, kindHits={}, sizeHits={};
  for(let h=0;h<hours;h++){
    now=h*SHELF_INTERVAL;
    const offers=[];
    for(let i=0;i<MARKET_COLUMNS.length;i++) offers.push(rollMarketOffer(i,offers));
    for(const offer of offers){
      if(offer.type!=='pack') continue;
      const kind=packType(offer.key), size=packCards(offer.key);
      slotHits[offer.key]=(slotHits[offer.key]||0)+1;
      kindHits[kind]=(kindHits[kind]||0)+1;
      sizeHits[size]=(sizeHits[size]||0)+1;
    }
  }
  const catKinds=NIKKE_PACK_KEYS.filter(k=>!PACK_KINDS[k].specialShopOnly&&k!=='other'&&marketGroup(k)==='category').length;
  return {hours,kindHits,sizeHits,catKinds,
    specificCategoryHour: kindHits['elysion']/hours,
    specificCategory5: slotHits['elysion:5']/hours,
    anyCategory5: 3*0.06};
})()`, model);

// 3) 离线回归：放置 8 小时后一次回来能拿到多少包
const offline = runInContext(`(()=>{
  save={...freshGameState(),level:{lv:40,charge:10,tints:[]},packs:{},chests:0};
  now=0;
  const out={};
  for(const hours of [1,4,8,24]){
    save={...freshGameState(),level:{lv:40,charge:10,tints:[]},packs:{},chests:0};
    now=hours*3600_000;
    const state=settleFreeMarketState(now);
    let gained=0;
    if(claimFreeMarketOffer('base',freeMarketOfferId(state,'base'),null,now)==='claimed') gained+=save.packs['base:1']||0;
    state.offers.forEach((key,index)=>{ if(claimFreeMarketOffer('shelf',freeMarketOfferId(state,'shelf',index),index,now)==='claimed') gained++; });
    if(claimFreeMarketOffer('gold',freeMarketOfferId(state,'gold'),null,now)==='claimed') gained++;
    out[hours]={packs:gained,base:save.packs['base:1']||0,shelfClaimed:state.claimed.length,gold:Object.keys(save.packs).filter(k=>k!=='base:1').join('|')};
  }
  return out;
})()`, model);

// 4) 等级时间：按 3 / 6 / 10 包每小时的现实速率换算
const marks = first.milestones;
const hours = (packs, rate) => +(packs / rate).toFixed(1);
const table = Object.fromEntries(Object.entries(marks).map(([lv, m]) => [lv, {
  packs: m.packs,
  h3: hours(m.packs, 3), h6: hours(m.packs, 6), h10: hours(m.packs, 10),
}]));

console.log(JSON.stringify({
  collect: {
    packs: first.packs, level: first.level, arts: first.arts,
    dupCards: first.dupCards, dupVouchers: first.dupVouchers, wallet: first.wallet,
    milestoneSpread: { artsAt2200: collectRuns.map((r) => r.arts), levelAt2200: collectRuns.map((r) => r.level) },
    per100NewArts: first.newArtsByBand,
    ur: { pulls: first.urPacks.length, gapsMedian: median(first.urGap), gaps: first.urGap.slice(0, 8) },
    ssrPulls: first.ssrPacks,
  },
  levelHours: table,
  exposure, offline,
}, null, 1));
