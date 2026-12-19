/* Game rules shared by the browser and the ranked server. Rendering and persistence stay in their adapters. */

const DUPLICATE_VOUCHERS=[1,3,8,20,50];

// Versioned migration: discard the old diagonal variants, then rename the retained character UID.
function upgradeDiagonalShardUids(state){
  if(!state||typeof state!=='object')return false;
  if(state.foilMigrationRevision===1)return false;
  const remap=uid=>{
    if(typeof uid!=='string')return uid;
    try{
      const parsed=JSON.parse(uid);
      if(!Array.isArray(parsed)||parsed.length!==2)return uid;
      const art=artworkById.get(parsed[0]);
      if(!art)return uid;
      if(parsed[1]==='foil_diagonal_shard')return null;
      if(!art.row.isIllustration&&parsed[1]==='pokemon_p151_poke_ball_holo')return JSON.stringify([parsed[0],'foil_diagonal_shard']);
      return uid;
    }catch{return uid;}
  };
  for(const field of ['keys','favorites']){
    if(!Array.isArray(state[field]))continue;
    state[field]=[...new Set(state[field].map(remap).filter(uid=>uid!==null))];
  }
  const reveal=state.reveal;
  if(Array.isArray(reveal?.cards)){
    const before=reveal.cards,removedBefore=before.slice(0,reveal.index).filter(entry=>Array.isArray(entry)&&remap(entry[0])===null).length;
    const entries=before.map(entry=>Array.isArray(entry)?[remap(entry[0]),...entry.slice(1)]:entry);
    const cards=entries.filter(entry=>!Array.isArray(entry)||entry[0]!==null);
    if(!cards.length)state.reveal=null;
    else{
      const index=Math.min(Math.max(0,reveal.index-removedBefore),cards.length-1);
      const lastRetained=!Array.isArray(entries.at(-1))||entries.at(-1)[0]!==null;
      const seal=lastRetained?reveal.seal:0;
      state.reveal={...reveal,cards,index,seal,unsealed:!!seal&&index===cards.length-1&&reveal.unsealed===true};
    }
  }
  const offers=state.market?.offers;
  if(Array.isArray(offers)&&offers[5]?.type==='card'){
    const mapped=remap(offers[5].key);
    if(mapped===null){
      const seq=offers[5].seq;
      offers[5]={type:'pack',key:'base:1',seq:Number.isSafeInteger(seq)&&seq>=0&&seq<Number.MAX_SAFE_INTEGER?seq+1:0};
    }else offers[5].key=mapped;
  }
  state.foilMigrationRevision=1;
  return true;
}

function validPackKey(key){
  if(typeof key!=='string')return false;
  const [kind,cards,extra]=key.split(':');
  return extra===undefined&&Object.hasOwn(PACK_KINDS,kind)&&String(Number(cards))===cards&&
    NIKKE_PACK_SIZES.includes(Number(cards));
}
const counter=value=>Number.isSafeInteger(value)&&value>=0?value:0;
function creditCurrency(amount){
  save.wallet=Math.min(Number.MAX_SAFE_INTEGER,save.wallet+amount);
}

const LEVEL_START=[7500,2000,420,70,10],LEVEL_FULL=LEVEL_100_WEIGHTS,LEVEL_REFERENCE=100,LEVEL_CELLS=10,LEVEL_CHARGE=[1,2,5,10,50],STARTER_UR_XP=10,TROPHY_XP=[1,2,3,5,10];
function originalLevelWeights(lv){
  const k=.045,t=(1-Math.exp(-k*(lv-1)))/(1-Math.exp(-k*(LEVEL_REFERENCE-1)));
  return LEVEL_START.map((a,i)=>a**(1-t)*LEVEL_FULL[i]**t);
}
function weightShares(weights){
  const total=weights.reduce((sum,w)=>sum+w,0);
  return weights.map(w=>w/total);
}
const LEVEL_REFERENCE_SHARES=weightShares(LEVEL_FULL);
const LEVEL_NEXT_SHARES=weightShares(originalLevelWeights(LEVEL_REFERENCE+1));
// Keep the original first step past 100, then taper toward each target.
const HIGH_LEVEL_CURVES=[.14,.04,.008].map((target,i)=>{
  const tier=i+2,start=LEVEL_REFERENCE_SHARES[tier],gap=target-start;
  const rate=Math.log1p(-(LEVEL_NEXT_SHARES[tier]-start)/gap);
  return {start,gap,rate};
});
function levelWeights(lv){
  const weights=originalLevelWeights(lv),extra=lv-LEVEL_REFERENCE;
  if(extra<=0)return weights;
  const rare=weightShares(weights)[1];
  const high=HIGH_LEVEL_CURVES.map(({start,gap,rate})=>start-gap*Math.expm1(rate*extra));
  return [1-rare-high.reduce((sum,p)=>sum+p,0),rare,...high];
}


function levelXpRequired(lv){
  if(lv<10)return 10;
  if(lv<30)return 12;
  if(lv<55)return 15;
  if(lv<80)return 17;
  if(lv<100)return 19;
  return 21;
}
function economyStarterPacks(){
  const packs={'base:1':10};
  const guaranteed=Number(window.NIKKE_CARD_DATA?.initialGuaranteedPacks);
  const threeCard=Number(window.NIKKE_CARD_DATA?.initialThreeCardPacks);
  if(Number.isInteger(guaranteed)&&guaranteed>0)packs['base:5']=Math.min(guaranteed,20);
  if(Number.isInteger(threeCard)&&threeCard>0)packs['base:3']=Math.min(threeCard,20);
  return packs;
}
const WISHLIST_CORPS=['','ELYSION','MISSILIS','TETRA','PILGRIM'];
function freshGameState(){
  const packs=economyStarterPacks();
  return {
    foilMigrationRevision:1,starterSupply:true,starterUrSeen:false,batchStageMode:true,corpWishlist:'',
    keys:[],copies:{},favorites:[],reveal:null,draws:0,sound:true,guideSeen:false,packs,
    chests:0,wallet:0,pity:{off:false,boost:0},pitySR:{off:false,boost:0},urPity:0,
    currentPack:packs['base:5']?'base:5':'base:1',
    market:null,freeMarket:null,trophy:null,level:{lv:1,charge:0,tints:[]},
    playSeconds:0,showcase:{bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']},commsSeen:[],dryNewArts:0,drySupplyStep:0,
  };
}
const LEVEL_VOUCHER_REWARDS={2:18,10:20,20:25,40:30,60:35,80:40,100:45};
function levelVoucherReward(lv){
  if(LEVEL_VOUCHER_REWARDS[lv])return LEVEL_VOUCHER_REWARDS[lv];
  if(lv>100&&lv%20===0)return 35;
  return 0;
}
const LEVEL_PACK_REWARDS={
  5:'ssr_plus:5',
  15:'base:5',
  25:'elysion:5',
  40:'missilis:5',
  55:'tetra:5',
  70:'bunny:5',
  85:'swimsuit:5',
  100:'pilgrim:5',
};
const POST_100_CYCLE_PACKS=['elysion:5','missilis:5','tetra:5','bunny:5','swimsuit:5','pilgrim:5'];
function levelPackReward(lv){
  if(LEVEL_PACK_REWARDS[lv])return LEVEL_PACK_REWARDS[lv];
  if(lv>100&&lv%50===0)return 'ssr_plus:3';
  if(lv>100&&lv%20===0)return POST_100_CYCLE_PACKS[Math.floor((lv-120)/20)%POST_100_CYCLE_PACKS.length];
  return null;
}

const xpFill=level=>Math.floor(level.charge*LEVEL_CELLS/levelXpRequired(level.lv));
function stepExperience(level,tier){
  const before=xpFill(level);
  level.charge++;
  if(level.charge===levelXpRequired(level.lv)){
    level.lv++;
    level.charge=0;
    level.tints=[];
    return true;
  }
  const after=xpFill(level);
  for(let slot=before;slot<after;slot++)level.tints[slot]=tier;
  return false;
}
// Earned experience settles immediately. The view catches up as its particles arrive.
function gainExpUnits(units,tier){
  const level=save.level;
  level.tints??=[];
  for(let n=units;n>0;n--){
    if(!stepExperience(level,tier))continue;
    const vouchers=levelVoucherReward(level.lv);
    if(vouchers)creditCurrency(vouchers);
    const bonusPack=levelPackReward(level.lv);
    if(bonusPack)save.packs[bonusPack]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[bonusPack]??0)+1);
    save.chests++;
  }
}
function gainExp(tier){
  gainExpUnits(LEVEL_CHARGE[tier]??0,tier);
}

const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const SHELF_INTERVAL=60*60*1000;
const shelfOf=key=>packKind(key).shelf??'normal';
const MARKET_PACK_PRICES={basic:[8,20,44],category:[8,21,46],theme:[16,26,48]};
const MARKET_PILGRIM_PACK_PRICES=[24,38,64];
const MARKET_SSR_PLUS_PACK_PRICES=[140,190,240];
const MARKET_OTHER_PACK_PRICES=[6,15,22];
const MARKET_CARD_PRICES=[8,16,45,140,500];
const MARKET_REFRESH_COST=5;
// 图鉴指定买卡（同卡面补录）：必须高于商店随机卡价，否则玩家会绕开商店直购。
const COAT_FOIL_PRICES=[10,20,60,180,460];
const BATCH_OPEN_UNLOCK_LV=40;
const MARKET_COLUMNS=['basic','category','category','category','theme','mixed'];
const FREE_SHELF_INTERVAL=12*60*1000;
const FREE_BASE_INTERVAL=4*60*1000;
const FREE_BASE_COUNT=6;
const FREE_BASE_FIRST_INTERVAL=3*60*1000;
const FREE_BASE_FIRST_COUNT=6;
const FREE_BASE_FIRST_EMPTY_WAIT=120*1000;
const LEGACY_FREE_BASE_INTERVAL=5*60*1000;
const FREE_GOLD_PACKS=['bunny:1','swimsuit:1'];
const shelfSlot=now=>Math.floor(now/SHELF_INTERVAL);
const marketUnlocked=()=>save.level.lv>=2;
const marketOfferId=(market,index)=>`${market.hour}:${index}:${market.offers[index].seq}`;
const marketGroup=key=>packKind(key)===PACK_KINDS.base?'basic':packKind(key).isTheme?'theme':'category';

// Called while loading the save, before this section's constants are initialized.
function normalizeMarket(raw){
  if(!raw||!Number.isSafeInteger(raw.hour)||raw.hour<0||!Array.isArray(raw.offers)||raw.offers.length!==6)return null;
  const offers=raw.offers.map((offer,index)=>{
    if(!offer||!Number.isSafeInteger(offer.seq)||offer.seq<0)return null;
    const {type,key,seq}=offer;
    if(type==='pack'&&validPackKey(key))return {type,key,seq};
    if(index!==5||type!=='card'||!cardByUid.has(key))return null;
    const {probability,level}=offer;
    if(!(probability>0&&probability<=1)||!Number.isSafeInteger(level)||level<1)return null;
    return {type,key,seq,probability,level};
  });
  return offers.every(Boolean)?{hour:raw.hour,offers}:null;
}

function normalizeFreeMarket(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const validShelf=Number.isSafeInteger(raw.slot)&&raw.slot>=0&&
    Array.isArray(raw.offers)&&raw.offers.length===6&&raw.offers.every(validPackKey);
  const claimed=validShelf&&Array.isArray(raw.claimed)
    ? [...new Set(raw.claimed.filter(index=>Number.isInteger(index)&&index>=0&&index<6))] : [];
  return {
    slot:validShelf?raw.slot:-1,offers:validShelf?raw.offers.slice():[],claimed,
    baseAt:counter(raw.baseAt),baseReadyAt:counter(raw.baseReadyAt),baseFirstCycle:raw.baseFirstCycle===true,
    shelfUntil:validShelf?counter(raw.shelfUntil):0,
    goldClaimLevel:Number.isSafeInteger(raw.goldClaimLevel)&&raw.goldClaimLevel>=0
      ? Math.floor(raw.goldClaimLevel/10)*10 : 0,
  };
}

function rollMarketPack(group,otherOffers,seq,rng){
  const taken=new Set(otherOffers.filter(offer=>offer.type==='pack').map(offer=>offer.key));
  const kinds=NIKKE_PACK_KEYS.filter(kind=>!PACK_KINDS[kind].specialShopOnly&&marketGroup(kind)===group);
  // Keep size odds intact when another shelf slot carries the same pack.
  const size=rollNikkePackSize(rng);
  const available=kinds.filter(kind=>!taken.has(kind+':'+size));
  const displayedKinds=new Set(otherOffers.filter(offer=>offer.type==='pack').map(offer=>offer.key.split(':')[0]));
  const distinct=available.filter(kind=>!displayedKinds.has(kind));
  const candidates=distinct.length?distinct:available;
  const kind=pick(candidates.length?candidates:kinds,rng);
  return {type:'pack',key:kind+':'+size,seq};
}

function rollMixedMarketPack(otherOffers,seq,rng){
  const group=weighted([[25,'basic'],[55,'category'],[20,'theme']],rng);
  return rollMarketPack(group,otherOffers,seq,rng);
}

function rollMarketOffer(index,otherOffers,previous=null,rng=Math.random){
  const seq=previous?previous.seq+1:0;
  const group=MARKET_COLUMNS[index];
  if(group==='theme'&&(save?.level?.lv??1)>=5&&!otherOffers.some(offer=>offer.type==='pack'&&packType(offer.key)==='ssr_plus')&&rng()<0.03){
    const size=weighted([[75,1],[20,3],[5,5]],rng);
    return {type:'pack',key:`ssr_plus:${size}`,seq};
  }
  if(group!=='mixed')return rollMarketPack(group,otherOffers,seq,rng);
  const level=save.level.lv;
  const {card,probability}=drawShopCard(level,rng);
  if(!save.keys.includes(card.key))return {type:'card',key:card.key,seq,probability,level};
  // Prefer an unowned variant at this tier (or nearby tiers) so the mixed slot helps fill gaps.
  const owned=new Set(save.keys);
  const tiers=[card.tier,...[0,1,2,3,4].filter(t=>t!==card.tier)];
  for(const tier of tiers){
    const unowned=[];
    for(const [,{group:optGroup}] of variantPoolWeights({poolKey:'baseWithoutOther'},tier)){
      for(const entry of optGroup.entries){
        if(!owned.has(entry.card.key))unowned.push(entry.card);
      }
    }
    if(unowned.length){
      const picked=pick(unowned,rng);
      return {type:'card',key:picked.key,seq,probability:shopCardProbability(picked,level)||probability,level};
    }
  }
  return rollMixedMarketPack(otherOffers,seq,rng);
}

function rollFreeMarketShelf(rng=Math.random){
  const kindsByGroup={
    basic:['base'],
    category:NIKKE_PACK_KEYS.filter(kind=>!PACK_KINDS[kind].specialShopOnly&&kind!=='other'&&marketGroup(kind)==='category'),
    theme:FREE_GOLD_PACKS.map(packType),
  };
  const offers=[];
  const used=new Set();
  for(let i=0;i<6;i++){
    const group=weighted([[60,'basic'],[36,'category'],[4,'theme']],rng);
    const kinds=kindsByGroup[group],unused=kinds.filter(kind=>!used.has(kind));
    const kind=pick(unused.length?unused:kinds,rng);
    offers.push(kind+':'+rollNikkePackSize(rng));
    used.add(kind);
  }
  return offers;
}

function settleFreeMarketState(now=Date.now()){
  if(!marketUnlocked())return null;
  const slot=Math.floor(now/FREE_SHELF_INTERVAL),previous=save.freeMarket;
  if(previous&&freeMarketShelfEndsAt(previous)>now)return previous;
  const next={slot,offers:rollFreeMarketShelf(),claimed:[],
    baseAt:previous?.baseAt??0,baseReadyAt:previous?.baseReadyAt??0,baseFirstCycle:previous?.baseFirstCycle===true,
    shelfUntil:save.starterSupply===true&&!previous?now+FREE_SHELF_INTERVAL:0,
    goldClaimLevel:previous?.goldClaimLevel??0};
  return commitSave(()=>{save.freeMarket=next;})?next:null;
}

function freeMarketShelfEndsAt(state){
  return state.shelfUntil||(state.slot+1)*FREE_SHELF_INTERVAL;
}

const isFirstBaseSupply=state=>save.starterSupply===true&&!state.baseAt;
const freeMarketBaseCount=state=>isFirstBaseSupply(state)?FREE_BASE_FIRST_COUNT:FREE_BASE_COUNT;

function freeMarketBaseLeft(state,now){
  if(!state.baseAt)return 0;
  return Math.max(0,(state.baseReadyAt||state.baseAt+LEGACY_FREE_BASE_INTERVAL)-now);
}

function freeMarketGoldNeed(state){
  return state.goldClaimLevel+10;
}

function limitFirstSupplyWait(now){
  const state=save.freeMarket;
  if(!state?.baseFirstCycle||save.chests||ownedPacks().length||
      freeMarketShelfEndsAt(state)<=now||state.claimed.length<state.offers.length||
      save.level.lv>=freeMarketGoldNeed(state))return;
  state.baseReadyAt=Math.min(state.baseReadyAt,now+FREE_BASE_FIRST_EMPTY_WAIT);
}

function freeMarketGoldPack(level){
  return FREE_GOLD_PACKS[(level/10-1)%FREE_GOLD_PACKS.length];
}

function freeMarketOfferId(state,kind,index){
  if(kind==='base')return `base:${state.baseAt}`;
  if(kind==='gold')return `gold:${freeMarketGoldNeed(state)}`;
  return `shelf:${state.slot}:${index}`;
}

function claimFreeMarketOffer(kind,expectedId,index,now=Date.now()){
  const state=settleFreeMarketState(now);
  if(!state)return marketUnlocked()?'storage':'stale';
  if(freeMarketOfferId(state,kind,index)!==expectedId)return 'stale';
  let key,count=1,firstBase=false;
  const goldLevel=freeMarketGoldNeed(state);
  if(kind==='base'){
    if(freeMarketBaseLeft(state,now))return 'stale';
    key='base:1';
    count=freeMarketBaseCount(state);
    firstBase=isFirstBaseSupply(state);
  }else if(kind==='gold'){
    if(save.level.lv<goldLevel)return 'stale';
    key=freeMarketGoldPack(goldLevel);
  }else if(kind==='shelf'){
    if(!Number.isInteger(index)||!state.offers[index]||state.claimed.includes(index))return 'stale';
    key=state.offers[index];
  }else return 'stale';
  const previousCount=save.packs[key]??0;
  if(previousCount>Number.MAX_SAFE_INTEGER-count)return 'full';
  return commitSave(()=>{
    save.packs[key]=previousCount+count;
    if(!save.packs[save.currentPack])save.currentPack=key;
    if(kind==='base'){
      state.baseAt=Math.max(1,now);
      state.baseFirstCycle=firstBase;
      state.baseReadyAt=state.baseAt+(firstBase?FREE_BASE_FIRST_INTERVAL:FREE_BASE_INTERVAL);
    }
    else if(kind==='gold')state.goldClaimLevel=goldLevel;
    else state.claimed.push(index);
  })?'claimed':'storage';
}

function settleMarketState(now=Date.now()){
  if(!marketUnlocked())return null;
  const hour=shelfSlot(now),previous=save.market;
  let next;
  if(!previous||hour>previous.hour){
    const offers=[];
    for(let i=0;i<MARKET_COLUMNS.length;i++)offers.push(rollMarketOffer(i,offers));
    next={hour,offers};
  }else{
    const offers=previous.offers.slice(),mixed=offers.at(-1);
    if(mixed.type!=='card'||!save.keys.includes(mixed.key))return previous;
    offers[5]=rollMixedMarketPack(offers.slice(0,5),mixed.seq+1,Math.random);
    next={hour:previous.hour,offers};
  }
  return commitSave(()=>{save.market=next;})?next:previous;
}

function marketPrice(offer){
  if(offer.type==='card')return MARKET_CARD_PRICES[cardByUid.get(offer.key).tier];
  const sizeIndex=NIKKE_PACK_SIZES.indexOf(packCards(offer.key));
  const kind=packType(offer.key);
  if(kind==='ssr_plus')return MARKET_SSR_PLUS_PACK_PRICES[sizeIndex];
  if(kind==='pilgrim')return MARKET_PILGRIM_PACK_PRICES[sizeIndex];
  if(kind==='other')return MARKET_OTHER_PACK_PRICES[sizeIndex];
  return MARKET_PACK_PRICES[marketGroup(offer.key)][sizeIndex];
}

function refreshMarketShelf(now=Date.now()){
  const state=settleMarketState(now);
  if(!state)return marketUnlocked()?'storage':'stale';
  if(save.wallet<MARKET_REFRESH_COST)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=MARKET_REFRESH_COST;
    const offers=[];
    for(let i=0;i<MARKET_COLUMNS.length;i++)offers.push(rollMarketOffer(i,offers,state.offers[i]));
    save.market={hour:state.hour,offers};
  });
  return committed?'refreshed':'storage';
}

function foilCoatPrice(card){
  return COAT_FOIL_PRICES[card?.tier]??COAT_FOIL_PRICES[0];
}

// 指定买卡的统一口径：只能买同一张卡面（同一 artworkId），
// 且目标款式稀有度不得高于该卡面已拥有的最高稀有度。
function artworkTopOwnedTier(artworkId){
  let top=-1;
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card||card.artworkId!==artworkId)continue;
    if(card.tier>top)top=card.tier;
  }
  return top;
}
function canCoatMissingFoil(art,card){
  if(!art||!card)return false;
  return card.tier<=artworkTopOwnedTier(art.id);
}

function coatMissingFoil(artworkId,finishCode){
  const art=artworkById.get(artworkId);
  if(!art||art.retired||!art.file)return 'stale';
  const card=cardByUid.get(JSON.stringify([artworkId,finishCode]));
  if(!card)return 'stale';
  const finish=nikkeFinishMeta(finishCode);
  if(!finish||finish.legacy)return 'stale';
  const allowed=art.family==='cg'
    ?art.row.allowedTiers.includes(finish.cgTier)
    :art.allowedFinishes.includes(finishCode);
  if(!allowed)return 'stale';
  const hasOwnedArt=save.keys.some(key=>cardByUid.get(key)?.artworkId===artworkId);
  if(!hasOwnedArt||save.keys.includes(card.key))return 'stale';
  if(!canCoatMissingFoil(art,card))return 'tier';
  const price=foilCoatPrice(card);
  if(save.wallet<price)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=price;
    ensureCardCopy(card);
    collectCard(card);
  });
  return committed?'coated':'storage';
}

function hasGroupSrOrHigher(albumGroup){
  if(!albumGroup)return false;
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card||card.tier<2)continue;
    if(artworkById.get(card.artworkId)?.albumGroup===albumGroup)return true;
  }
  return false;
}
function unlockPortraitBaseCard(art){
  if(!art||art.family!=='portrait')return null;
  const flat=cardByUid.get(JSON.stringify([art.id,'foil_flat']));
  if(flat&&art.allowedFinishes.includes('foil_flat'))return flat;
  const list=cardVariantsByArtwork.get(art.id)||[];
  // 定档到 SR 以上的立绘没有 N/R 卡面，取池里最低档的那张当底卡。
  const found=list.find(({card,finish})=>!finish.legacy&&art.allowedFinishes.includes(finish.code)&&card.tier<=1)
    ??list.find(({card,finish})=>!finish.legacy&&art.allowedFinishes.includes(finish.code));
  return found?.card??null;
}
function unlockPortraitPrice(art){
  const base=unlockPortraitBaseCard(art);
  return COAT_FOIL_PRICES[base?.tier]??COAT_FOIL_PRICES[0];
}
function unlockMissingPortrait(artworkId){
  const art=artworkById.get(artworkId);
  if(!art||art.retired||!art.file||art.family!=='portrait')return 'stale';
  // 只允许补录同一张卡面（同一 artworkId）里稀有度不高于已拥有的款式；
  // 同角色别的卡面（例如爆裂卡）不再作为补录依据。
  const baseCard=unlockPortraitBaseCard(art);
  if(!baseCard)return 'stale';
  if(artworkTopOwnedTier(artworkId)<baseCard.tier)return 'stale';
  if((save.keys||[]).includes(baseCard.key))return 'stale';
  const price=unlockPortraitPrice(art);
  if(save.wallet<price)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=price;
    ensureCardCopy(baseCard);
    collectCard(baseCard);
  });
  return committed?'unlocked':'storage';
}

const TARGETED_SSR_PLUS_COST=300;
function targetedSsrPlusPool(){
  const ownedArts=ownedArtworkIds();
  const ownedKeys=new Set(save.keys||[]);
  const unownedArtCards=[],unownedFoilCards=[],unownedArtIds=new Set();
  for(const art of NIKKE_ARTWORKS){
    if(art.retired||!art.file)continue;
    if(isLockedArtwork(art))continue;
    for(const {card,finish} of (cardVariantsByArtwork.get(art.id)||[])){
      if(finish.legacy||card.legacyFace||card.tier<3)continue;
      if(art.family==='cg'){
        if(!art.row.allowedTiers?.includes(card.tier)||art.row.baseTier>card.tier)continue;
      }else if(!art.allowedFinishes.includes(finish.code))continue;
      if(!ownedArts.has(art.id)){
        unownedArtCards.push(card);
        unownedArtIds.add(art.id);
      }else if(!ownedKeys.has(card.key)){
        unownedFoilCards.push(card);
      }
    }
  }
  return unownedArtCards.length
    ?{mode:'artwork',cards:unownedArtCards,uniqueArtCount:unownedArtIds.size}
    :{mode:'foil',cards:unownedFoilCards,uniqueArtCount:0};
}
function buyTargetedSsrPlus(rng=Math.random){
  if(save.wallet<TARGETED_SSR_PLUS_COST)return {result:'funds'};
  const pool=targetedSsrPlusPool();
  if(!pool.cards.length)return {result:'complete'};
  const ssrCards=pool.cards.filter(card=>card.tier===3);
  const urCards=pool.cards.filter(card=>card.tier===4);
  const chosenTier=urCards.length&&ssrCards.length?(rng()<0.25?4:3):(urCards.length?4:3);
  const tierCards=chosenTier===4?urCards:ssrCards;
  let picked;
  if(pool.mode==='artwork'){
    const byArt=new Map();
    for(const card of tierCards){
      if(!byArt.has(card.artworkId))byArt.set(card.artworkId,[]);
      byArt.get(card.artworkId).push(card);
    }
    picked=pick(pick([...byArt.values()],rng),rng);
  }else{
    picked=pick(tierCards,rng);
  }
  if(!picked)return {result:'complete'};
  const committed=commitSave(()=>{
    save.wallet-=TARGETED_SSR_PLUS_COST;
    recordCardCopy(picked);
    collectCard(picked);
    if(trophyReady)save.trophy.n.market=tn('market')+1;
  });
  return committed?{result:'bought',card:picked}:{result:'storage'};
}


function buyMarketOffer(index,expectedId,now=Date.now()){
  const state=settleMarketState(now);
  if(!state?.offers[index]||marketOfferId(state,index)!==expectedId)return 'stale';
  const offer=state.offers[index],price=marketPrice(offer);
  if(save.wallet<price)return 'funds';
  if(offer.type==='pack'&&(save.packs[offer.key]??0)>=Number.MAX_SAFE_INTEGER)return 'full';
  const committed=commitSave(()=>{
    if(offer.type==='card'){
      const offerCard=cardByUid.get(offer.key);
      recordCardCopy(offerCard);
      collectCard(offerCard);
    }
    else{
      save.packs[offer.key]=(save.packs[offer.key]??0)+1;
      if(!save.packs[save.currentPack])save.currentPack=offer.key;
    }
    save.wallet-=price;
    const offers=state.offers.slice();
    const others=offers.filter((_,slot)=>slot!==index);
    offers[index]=rollMarketOffer(index,others,offer);
    save.market={hour:state.hour,offers};
    if(trophyReady)save.trophy.n.market=tn('market')+1;
  });
  return committed?'bought':'storage';
}


function ownedPacks(){const keys=Object.keys(save.packs).filter(key=>save.packs[key]>0);return keys.includes('base:1')?['base:1',...keys.filter(k=>k!=='base:1')]:keys;}
const hasPack=()=>save.packs[save.currentPack]>0;

const chestCategoryPacks=NIKKE_PACK_KEYS.filter(key=>!PACK_KINDS[key].specialShopOnly&&key!=='other'&&marketGroup(key)==='category');
const chestThemePacks=NIKKE_PACK_KEYS.filter(key=>!PACK_KINDS[key].specialShopOnly&&marketGroup(key)==='theme');
const CHEST_SIZE_WEIGHTS_MID=[[60,1],[28,3],[12,5]];
const CHEST_SIZE_WEIGHTS_LATE=[[45,1],[37,3],[18,5]];
function rewardChestPack(rng=Math.random,lv=save?.level?.lv??1){
  const kind=rng();
  const themeCut=lv>=60?.92:lv>=25?.94:.96;
  const sizeWeights=lv>=60?CHEST_SIZE_WEIGHTS_LATE:lv>=25?CHEST_SIZE_WEIGHTS_MID:PACK_SIZE_WEIGHTS;
  const key=kind<.6?'base':pick(kind<themeCut?chestCategoryPacks:chestThemePacks,rng);
  return `${key}:${weighted(sizeWeights,rng)}`;
}

const MAX_BREAKTHROUGH_COPIES=11;
const burstAnimationCharacterCodes=new Set([...cardByUid.values()].filter(card=>card.family==='burst').map(card=>card.nikkeCode));
// Breakthrough mirrors the original game: only characters who exist as a burst
// unit have limit-break/core. Portrait-only story NPCs stay collection pieces and
// never accumulate breakthrough effects, no matter how many duplicates drop.
function artworkHasBurstAnimation(art){
  if(!art)return true;
  if(art.family==='burst')return true;
  const code=art.row?.characterCode;
  return !!code&&burstAnimationCharacterCodes.has(code);
}
function artworkSupportsBreakthrough(artworkId){
  return artworkHasBurstAnimation(artworkById.get(artworkId));
}
function artworkCopies(artworkId){
  return artworkSupportsBreakthrough(artworkId)?artworkRawCopies(artworkId):0;
}
function artworkRawCopies(artworkId){
  const recorded=save?.copies?.[artworkId];
  if(Number.isInteger(recorded)&&recorded>0)return recorded;
  let count=0;
  for(const key of save?.keys||[]){
    if(cardByUid.get(key)?.artworkId===artworkId)count++;
  }
  return count;
}
// 隐藏前置卡：条件未达成时，这些角色及其全部皮肤既不进卡池，也不出现在图鉴。
// 已经拥有其中任意一张的目标角色按“已解锁”处理，避免老存档的卡被隐藏。
// C260_03 在卡表中不存在，按约定用 C260_80「蝶恋花语」替代。
const CARD_UNLOCK_RULES={
  C018:[
    {artwork:'PORTRAIT_C291',minTier:1},
    {artwork:'PORTRAIT_C973'},
    {artwork:'PORTRAIT_C9018'},
    {artwork:'PORTRAIT_C9019'},
    {characterCopies:'C011',minCopies:11},
  ],
  C016:[
    {characterMaxTier:'C470',minTier:2},
    {characterMaxTier:'C263',minTier:2},
    {characterMaxTier:'C261',minTier:2},
    {artwork:'ILLUSTRATION_158',minTier:2},
    {characterMaxTier:'C994',minTier:2},
    {characterCopies:'C010',minCopies:11},
  ],
  C017:[
    {artwork:'PORTRAIT_C9003'},
    {anyArtwork:['PORTRAIT_C902','PORTRAIT_C902_01','PORTRAIT_C9023']},
    {artwork:'PORTRAIT_C9020'},
    {artwork:'PORTRAIT_C9020_01'},
    {artwork:'PORTRAIT_C9021'},
    {artwork:'PORTRAIT_C9021_01'},
    {artwork:'C441_00'},
    {artwork:'PORTRAIT_C961_01'},
    {artwork:'PORTRAIT_C9024'},
    {characterMaxTier:'C600',minTier:2},
    {characterMaxTier:'C601',minTier:2},
    {characterCopies:'C012',minCopies:11},
  ],
  C019:[
    {artwork:'PORTRAIT_C997'},
    {artwork:'PORTRAIT_C9041'},
    {artwork:'C260_00'},
    {artwork:'C260_01'},
    {artwork:'C260_02'},
    {artwork:'PORTRAIT_C260_80'},
    {characterCopies:'C013',minCopies:11},
  ],
};
const CARD_UNLOCK_CODES=new Set(Object.keys(CARD_UNLOCK_RULES));
let cardUnlockCache=null,cardUnlockSignature='';
function cardUnlockStateSignature(){
  const keys=save?.keys||[];
  let copies=0;
  for(const n of Object.values(save?.copies||{}))copies+=Number(n)||0;
  return keys.length+':'+copies;
}
function characterCopyTotal(code){
  let total=0;
  for(const art of artworkForCharacter.get(code)||[])total+=artworkRawCopies(art.id);
  return total;
}
function cardUnlockState(){
  if(!save)return {};
  const signature=cardUnlockStateSignature();
  if(cardUnlockCache&&cardUnlockSignature===signature)return cardUnlockCache;
  const ownedTier=new Map();
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card)continue;
    const previous=ownedTier.get(card.artworkId);
    if(previous===undefined||card.tier>previous)ownedTier.set(card.artworkId,card.tier);
  }
  const characterMaxTier=code=>{
    let max=-1;
    for(const art of artworkForCharacter.get(code)||[]){
      const tier=ownedTier.get(art.id);
      if(tier!==undefined&&tier>max)max=tier;
    }
    return max;
  };
  const requirementMet=req=>{
    if(req.artwork)return (ownedTier.get(req.artwork)??-1)>=(req.minTier??0);
    if(req.anyArtwork)return req.anyArtwork.some(id=>(ownedTier.get(id)??-1)>=(req.minTier??0));
    if(req.characterMaxTier)return characterMaxTier(req.characterMaxTier)>=(req.minTier??0);
    if(req.characterCopies)return characterCopyTotal(req.characterCopies)>=req.minCopies;
    return false;
  };
  const state={};
  for(const [code,requirements] of Object.entries(CARD_UNLOCK_RULES)){
    const ownsAny=(artworkForCharacter.get(code)||[]).some(art=>ownedTier.has(art.id));
    state[code]=ownsAny||requirements.every(requirementMet);
  }
  cardUnlockCache=state;
  cardUnlockSignature=signature;
  return state;
}
function isLockedCharacter(code){
  return CARD_UNLOCK_CODES.has(code)&&!cardUnlockState()[code];
}
function isLockedArtwork(art){
  return !!art&&isLockedCharacter(art.row?.characterCode);
}
function breakthroughInfo(copies){
  const count=Math.max(0,Number(copies)||0);
  if(count<=0)return {copies:0,stage:'none',stars:0,core:0,isMax:false,label:''};
  if(count<=4)return {copies:count,stage:count>=4?'mlb':'lb',stars:count-1,core:0,isMax:false,label:count>=4?'满破':(count>1?`${count-1}破`:'0破')};
  const core=Math.min(7,count-4),isMax=core>=7;
  return {copies:count,stage:isMax?'core_max':'core',stars:3,core,isMax,label:isMax?'核心满级':`核心 +${core}`};
}
function recordCardCopy(card){
  if(!card)return 0;
  if(!artworkSupportsBreakthrough(card.artworkId))return 0;
  save.copies??={};
  const current=artworkRawCopies(card.artworkId);
  const next=Math.min(999,current+1);
  save.copies[card.artworkId]=next;
  return next;
}
function ensureCardCopy(card){
  if(!card)return 0;
  if(!artworkSupportsBreakthrough(card.artworkId))return 0;
  save.copies??={};
  const current=artworkRawCopies(card.artworkId);
  const next=Math.max(1,current);
  save.copies[card.artworkId]=next;
  return next;
}

function collectCard(card){
  if(save.keys.includes(card.key))return false;
  save.keys.push(card.key);
  return true;
}

const tn=key=>save.trophy.n[key]??0;
// a rung is [goal, grade]; grade 0 white, 1 blue, 2 purple, 3 orange, 4 rainbow. Hard goals start on a higher grade.
const TW=0,TB=1,TP=2,TO=3,TX=4;
const TROPHY_COLLECTION_GRADES=[TW,TB,TP,TO,TX];
const trophyCollectionSteps=(total,milestones)=>[...new Set([...milestones.filter(goal=>goal<total),total])].sort((a,b)=>a-b).map((goal,i)=>[goal,TROPHY_COLLECTION_GRADES[Math.min(i,TROPHY_COLLECTION_GRADES.length-1)]]);
const NIKKE_CORPORATION_STEPS=trophyCollectionSteps(NIKKE_CORPORATION_CODES.size,[1,2,3,4,5]);
const NIKKE_TROPHY_VARIANT_ROSTER=NIKKE_VARIANT_ROSTER.filter(row=>
  artworkForCharacter.get(row.characterCode).filter(artwork=>artwork.family==='burst'&&!artwork.retired).length>1
);
const NIKKE_VARIANT_STEPS=trophyCollectionSteps(NIKKE_TROPHY_VARIANT_ROSTER.length,[1,3,6,12,28]);
const NIKKE_SQUAD_STEPS=trophyCollectionSteps(NIKKE_COMPLETE_SQUADS.length,[1,3,5,10,40]);
const NIKKE_TETRA_CHARACTER_CODES=NIKKE_CARD_ROSTER
  .filter(row=>!row.isIllustration&&row.corporation?.code==='TETRA'&&(artworkForCharacter.get(row.characterCode)||[]).some(artwork=>!artwork.retired))
  .map(row=>row.characterCode);
const NIKKE_TETRA_COMPLETE_SQUADS=(()=>{
  const groups=new Map();
  for(const row of window.NIKKE_CARD_DATA?.characters||[]){
    const code=row.squad?.code;if(!code)continue;
    const group=groups.get(code)||{members:[],allTetra:true,complete:true};
    if(row.corporation?.code!=='TETRA')group.allTetra=false;
    group.members.push(row.characterCode);
    const hasArt=(artworkForCharacter.get(row.characterCode)||[]).some(art=>!art.retired);
    if(!hasArt)group.complete=false;
    groups.set(code,group);
  }
  return [...groups.values()].filter(g=>g.allTetra&&g.complete&&g.members.length).map(g=>g.members);
})();
const NIKKE_MATIS_MEMBERS=NIKKE_CARD_ROSTER
  .filter(row=>!row.isIllustration&&row.squad?.code==='Matis'&&(artworkForCharacter.get(row.characterCode)||[]).some(art=>!art.retired))
  .map(row=>row.characterCode);
const HIDDEN_TROPHY_BONUS_STEP=0.05;
const HIDDEN_TROPHY_BONUS_CAP=0.50;
const TROPHY_ELEMENT_CODES=['Fire','Water','Wind','Electronic','Iron'];
const TROPHY_TRACKS=[
  {id:'open',name:'开包',goal:n=>`开启 ${n} 包`,steps:[[50,TW],[300,TB],[1000,TP],[2500,TO],[3600,TX]],value:s=>save.draws},
  {id:'cards',name:'收藏',goal:n=>`拥有 ${n} 张卡`,steps:[[50,TW],[300,TB],[1000,TP],[2500,TO],[3600,TX]],value:s=>save.keys.length},
  {id:'level',name:'等级',goal:n=>`升到 ${n} 级`,steps:[[10,TW],[30,TB],[80,TP],[110,TO],[160,TX]],value:s=>s.level},
  {id:'r',name:'R',goal:n=>`拥有 ${n} 张 R`,steps:[[10,TW],[100,TB],[300,TP],[800,TO],[1200,TX]],value:s=>s.tiers[1]},
  {id:'sr',name:'SR',goal:n=>`拥有 ${n} 张 SR`,steps:[[1,TW],[20,TB],[80,TP],[250,TO],[350,TX]],value:s=>s.tiers[2]},
  {id:'ssr',name:'SSR',goal:n=>`拥有 ${n} 张 SSR`,steps:[[1,TB],[5,TP],[15,TO],[25,TX]],value:s=>s.tiers[3]},
  {id:'ur',name:'UR',goal:n=>`拥有 ${n} 张 UR`,steps:[[1,TP],[3,TO],[6,TX]],value:s=>s.tiers[4]},
  {id:'rainbow',hidden:false,bonus:false,name:'全家福',goal:n=>`集齐 ${n} 种稀有度`,steps:[[5,TP]],value:s=>s.tiers.filter(Boolean).length},
  {id:'kinds',name:'尝鲜',goal:n=>`开过 ${n} 种卡包`,steps:[[3,TW],[6,TB],[9,TP],[12,TO],[15,TX],[18,TX]],value:s=>save.trophy.kinds.length},
  {id:'class_packs',name:'职业巡回',goal:n=>`开启 ${n} 个职业包`,steps:[[1,TW],[10,TB],[50,TP],[120,TO],[200,TX]],value:s=>tn('class')},
  {id:'ten',name:'大包装',goal:n=>`开启 ${n} 个 5 张卡包`,steps:[[1,TB],[5,TP],[20,TO],[30,TX]],value:s=>tn('ten')},
  {id:'gold',name:'主题收藏',goal:n=>`开启 ${n} 个兔女郎、泳装或朝圣者包`,steps:[[1,TW],[5,TB],[15,TP],[30,TO],[36,TX]],value:s=>tn('gold')},
  {id:'blue',name:'分类收藏',goal:n=>`开启 ${n} 个企业、爆裂、属性或职业包`,steps:[[3,TW],[15,TB],[50,TP],[120,TO],[150,TX]],value:s=>tn('blue')},
  {id:'twin',hidden:false,bonus:false,name:'双喜',goal:n=>`${n} 次在一包里开出 2 张以上 SR`,steps:[[1,TB],[5,TP],[15,TO],[24,TX]],value:s=>tn('twin')},
  {id:'hot',hidden:false,bonus:false,name:'欧气',goal:n=>`连续 ${n} 包都开出 R 以上`,steps:[[3,TW],[5,TB],[7,TP],[9,TO],[10,TX]],value:s=>tn('hotMax')},
  {id:'dry',hidden:false,bonus:false,name:'非酋',goal:n=>`连续 ${n} 包只开出 N`,steps:[[3,TB],[5,TP],[8,TX]],value:s=>tn('dryMax')},
  {id:'night',hidden:false,bonus:false,name:'夜猫子',goal:n=>`在凌晨 0–5 点开启 ${n} 包`,steps:[[1,TB],[20,TP],[60,TO],[90,TX]],value:s=>tn('night')},
  {id:'dawn',hidden:false,bonus:false,name:'早起',goal:n=>`在清晨 5–8 点开启 ${n} 包`,steps:[[1,TB],[20,TP],[60,TO],[90,TX]],value:s=>tn('dawn')},
  {id:'streak',name:'常来',goal:n=>`连续 ${n} 天开包`,steps:[[2,TW],[4,TB],[7,TP],[14,TO],[20,TX]],value:s=>tn('streak')},
  {id:'market',name:'常客',goal:n=>`在商店购买 ${n} 件商品`,steps:[[10,TW],[40,TB],[100,TP],[250,TO],[300,TX]],value:s=>tn('market')},
  {id:'fav',name:'心头好',goal:n=>`收藏 ${n} 张卡`,steps:[[5,TW],[20,TB],[50,TP],[100,TO],[120,TX]],value:s=>save.favorites.length},
  {id:'nikke_corp',name:'企业档案',goal:n=>`收集来自 ${n} 家不同企业的妮姬`,steps:NIKKE_CORPORATION_STEPS,value:s=>s.nikkeCorporations},
  {id:'nikke_roles',name:'全职集结',goal:n=>`收集 ${n} 种职业的妮姬`,steps:[[1,TW],[2,TB],[3,TX]],value:s=>s.nikkeRoles},
  {id:'nikke_elements',name:'五色共鸣',goal:n=>`收集 5 种属性的妮姬各 ${n} 名`,steps:[[1,TW],[3,TB],[5,TP],[8,TO],[10,TX]],value:s=>s.nikkeElementMin},
  {id:'nikke_same',name:'同角色再遇',goal:n=>`同一角色累计拥有 ${n} 张卡`,steps:[[2,TW],[4,TB],[8,TP],[16,TO],[32,TX]],value:s=>s.nikkeSameMax},
  {id:'nikke_forms',name:'同角色全造型',goal:n=>`集齐 ${n} 名有多张卡图的角色的全部造型`,steps:NIKKE_VARIANT_STEPS,value:s=>s.nikkeVariantSets},
  {id:'nikke_squad',name:'部队集结',goal:n=>`集齐 ${n} 支当前卡图齐全的小队`,steps:NIKKE_SQUAD_STEPS,value:s=>s.nikkeCompleteSquads},
  {id:'hidden_tetra_all',hidden:false,bonus:false,name:'泰特拉全星图鉴',goal:n=>`集齐泰特拉全部 ${n} 位角色（各1张即可）`,steps:[[NIKKE_TETRA_CHARACTER_CODES.length,TX]],value:s=>s.tetraOwnedCount},
  {id:'hidden_andersen',hidden:true,bonus:true,name:'传奇指挥官-安德森',goal:()=>'获得传奇指挥官-安德森',steps:[[1,TX]],value:s=>s.hasLegendAndersen},
  {id:'hidden_ceos',hidden:true,bonus:true,name:'三大企业CEO',goal:n=>`获得 ${n} 位企业CEO（舒恩、马士丁、英格丽）`,steps:[[3,TX]],value:s=>s.ceoCount},
  {id:'hidden_pretty',hidden:true,bonus:true,name:'方舟偶像普丽缇',goal:()=>'获得方舟偶像普丽缇',steps:[[1,TX]],value:s=>s.hasPretty},
  {id:'hidden_enikk',hidden:true,bonus:true,name:'方舟AI-阿尼克',goal:()=>'获得方舟AI-阿尼克',steps:[[1,TX]],value:s=>s.hasEnikk},
  {id:'hidden_unlock_c016',hidden:true,bonus:true,name:'拉毗：小红帽',goal:()=>'解锁“拉毗：小红帽”',steps:[[1,TX]],value:s=>s.hasUnlockC016},
  {id:'hidden_unlock_c017',hidden:true,bonus:true,name:'阿妮斯：超级巨星',goal:()=>'解锁“阿妮斯：超级巨星”',steps:[[1,TX]],value:s=>s.hasUnlockC017},
  {id:'hidden_unlock_c018',hidden:true,bonus:true,name:'尼恩：透视之眼',goal:()=>'解锁“尼恩：透视之眼”',steps:[[1,TX]],value:s=>s.hasUnlockC018},
  {id:'hidden_unlock_c019',hidden:true,bonus:true,name:'玛丽安：女王',goal:()=>'解锁“玛丽安：女王”',steps:[[1,TX]],value:s=>s.hasUnlockC019},
  {id:'hidden_goddess',hidden:true,bonus:true,name:'女神部队',goal:()=>'获得插画“GODDESS, READY”或“最璀璨的时光”',steps:[[1,TX]],value:s=>s.hasGoddessArt},
  {id:'hidden_old_tales',hidden:true,bonus:true,name:'远古故事',goal:()=>'获得插画“再出发”',steps:[[1,TX]],value:s=>s.hasOldTalesArt},
  {id:'apple_tree',hidden:true,bonus:true,name:'苹果树摇晃',goal:n=>`摇晃苹果树 ${n} 次`,steps:[[150,TX]],value:s=>tn('appleTree')},
  {id:'hidden_full_archive',hidden:true,bonus:false,name:'皇冠王国·完全典藏',goal:()=>'集齐全部卡面并解锁其余全部隐藏珍宝',steps:[[1,TX]],value:s=>s.hasFullArchive},
  {id:'total',name:'奖杯',goal:n=>`获得 ${n} 个奖杯`,steps:[[20,TW],[45,TB],[70,TP],[95,TO],[121,TX]],value:s=>s.total},
];
const HIDDEN_TROPHY_TRACKS=TROPHY_TRACKS.filter(track=>track.hidden);
const BONUS_TROPHY_TRACKS=HIDDEN_TROPHY_TRACKS.filter(track=>track.bonus!==false);
function hiddenTrophyUnlockedCount(){
  const seen=save.trophy?.seen||{};
  return BONUS_TROPHY_TRACKS.reduce((n,track)=>{
    const unlocked=track.id==='apple_tree'?(save.trophy?.n?.appleTree??0)>=150:(seen[track.id]??0)>0;
    return n+(unlocked?1:0);
  },0);
}
function hiddenTrophyHighRarityMultiplier(){
  return 1+Math.min(HIDDEN_TROPHY_BONUS_CAP,hiddenTrophyUnlockedCount()*HIDDEN_TROPHY_BONUS_STEP);
}
const ACTIVE_TROPHY_IDS=new Set(TROPHY_TRACKS.map(track=>track.id));
const ACTIVE_TROPHY_COUNTERS=new Set(['ten','gold','blue','class','twin','hot','dry','hotMax','dryMax','night','dawn','streak','market','appleTree','packCards','packSsr','packUr']);
const pruneTrophyValues=(values,allowed)=>Object.fromEntries(Object.entries(values&&typeof values==='object'?values:{}).filter(([key,value])=>allowed.has(key)&&Number.isSafeInteger(value)&&value>=0));

const stepGoal=(track,k)=>track.steps[k][0],stepGrade=(track,k)=>k<0?-1:track.steps[k][1];
const trophyMemo=new Map();
function trophyStats(){
  const s={tiers:[0,0,0,0,0],total:0};
  const ownedNikkes=new Set(),corporations=new Set(),roles=new Set(),elements=new Set(),nikkeCopies=new Map(),ownedArtByCharacter=new Map();
  const maxTierByCode=new Map(),burstSrCodes=new Set(),ownedArtworkIds=new Set();
  const elementCounts=new Map(TROPHY_ELEMENT_CODES.map(code=>[code,0]));
  const unlockState=cardUnlockState();
  let hasLegendAndersen=0;
  for(const key of save.keys){
    let m=trophyMemo.get(key);
    if(!m){
      try{
        const person=loadCollectedPerson(key),nikke=nikkeForPerson(person);
        const artwork=nikkeArtwork(nikke,person);
        const form=artwork?.family==='burst'?artwork.id:artwork?.burstArtworkId||'';
        const tier=Number.isInteger(person.tier)&&person.tier>=0&&person.tier<5?person.tier:0;
        m={tier,nikkeCode:nikke?.characterCode||'',nikkeCorporation:nikke?.corporation?.code||'',form,family:artwork?.family||'',artworkId:artwork?.id||'',artworkFile:artwork?.file||''};
      }catch{m={tier:0,nikkeCode:'',nikkeCorporation:'',form:'',family:'',artworkId:'',artworkFile:''};}
      trophyMemo.set(key,m);
    }
    s.tiers[m.tier]++;
    if(m.artworkId)ownedArtworkIds.add(m.artworkId);
    if(m.artworkId==='PORTRAIT_C942_01'||/(?:^|\/)c942_01\.(?:webp|avif)$/i.test(m.artworkFile))hasLegendAndersen=1;
    if(m.nikkeCode&&!NIKKE_BY_CODE.get(m.nikkeCode)?.isIllustration){
      ownedNikkes.add(m.nikkeCode);
      maxTierByCode.set(m.nikkeCode,Math.max(maxTierByCode.get(m.nikkeCode)||0,m.tier));
      if(m.family==='burst'&&m.tier>=2)burstSrCodes.add(m.nikkeCode);
      if(m.nikkeCorporation)corporations.add(m.nikkeCorporation);
      const tags=NIKKE_BY_CODE.get(m.nikkeCode)?.tags;
      for(const code of tags?.role||[])roles.add(code);
      for(const code of new Set(tags?.element||[])){
        elements.add(code);
        if(elementCounts.has(code))elementCounts.set(code,elementCounts.get(code)+1);
      }
      nikkeCopies.set(m.nikkeCode,(nikkeCopies.get(m.nikkeCode)||0)+1);
      if(m.form){const forms=ownedArtByCharacter.get(m.nikkeCode)||new Set();forms.add(m.form);ownedArtByCharacter.set(m.nikkeCode,forms);}
    }
  }
  s.nikkeCorporations=corporations.size;
  s.nikkeRoles=roles.size;
  s.nikkeElements=elements.size;
  s.nikkeElementMin=Math.min(...TROPHY_ELEMENT_CODES.map(code=>elementCounts.get(code)||0));
  s.nikkeSameMax=Math.max(0,...nikkeCopies.values());
  s.nikkeVariantSets=NIKKE_TROPHY_VARIANT_ROSTER.filter(row=>{
    const owned=ownedArtByCharacter.get(row.characterCode);
    return owned&&artworkForCharacter.get(row.characterCode)
      .filter(artwork=>artwork.family==='burst'&&!artwork.retired)
      .every(artwork=>owned.has(artwork.id));
  }).length;
  s.nikkeCompleteSquads=NIKKE_COMPLETE_SQUADS.filter(members=>members.every(code=>ownedNikkes.has(code))).length;
  s.tetraOwnedCount=NIKKE_TETRA_CHARACTER_CODES.filter(code=>ownedNikkes.has(code)).length;
  s.hasLegendAndersen=hasLegendAndersen;
  s.ceoCount=(ownedNikkes.has('C901')||ownedNikkes.has('C9031')?1:0)
    +(ownedNikkes.has('C902')||ownedNikkes.has('C9023')?1:0)
    +(ownedNikkes.has('C900')?1:0);
  s.hasPretty=ownedNikkes.has('C9020')?1:0;
  s.hasEnikk=ownedNikkes.has('C904')?1:0;
  s.hasUnlockC016=unlockState.C016?1:0;
  s.hasUnlockC017=unlockState.C017?1:0;
  s.hasUnlockC018=unlockState.C018?1:0;
  s.hasUnlockC019=unlockState.C019?1:0;
  s.hasGoddessArt=(ownedArtworkIds.has('ILLUSTRATION_003')||ownedArtworkIds.has('ILLUSTRATION_049'))?1:0;
  s.hasOldTalesArt=ownedArtworkIds.has('ILLUSTRATION_138')?1:0;
  s.hasUrChime=save.starterUrSeen===true||save.keys.some(k=>{const c=loadCollectedPerson(k);return c?.nikkeCode==='C331'&&c.tier>=4;});
  s.hasCrown=((maxTierByCode.get('C330')||0)>=2)?1:0;
  s.hasPilgrim=corporations.has('PILGRIM')?1:0;
  s.hasTetraSquad=NIKKE_TETRA_COMPLETE_SQUADS.some(members=>members.every(code=>ownedNikkes.has(code)))?1:0;
  s.hasMatisAll=NIKKE_MATIS_MEMBERS.length>0&&NIKKE_MATIS_MEMBERS.every(code=>ownedNikkes.has(code))?1:0;
  const ownsAll=codes=>codes.every(code=>ownedNikkes.has(code));
  // 女神部队（初代）：UR 桃乐丝 + 重装白雪公主 + 长发公主圣域 + 红莲弑神 + 女神部队指挥官
  s.goddessFirst=((maxTierByCode.get('C233')||0)>=4&&ownsAll(['C471','C473','C472'])&&ownedArtworkIds.has('PORTRAIT_C942'))?1:0;
  // 旧童话小队：小美人鱼、灰姑娘、格拉维、汉塞尔、葛丽特
  s.oldTalesAll=ownsAll(['C511','C513','C514','C980','C981'])?1:0;
  // 女神部队（二代）：桃乐丝、纯真年代白雪公主、纯洁恩典长发公主、暗影红莲、女神部队指挥官、莉莉维丝
  s.goddessSecond=(ownsAll(['C233','C224','C226','C225','C943'])&&ownedArtworkIds.has('PORTRAIT_C942'))?1:0;
  // 拉毗的约会名单：15 人各有一张 SR 以上的爆裂卡面
  s.datingAll=['C200','C095','C093','C282','C280','C281','C112','C170','C010','C012','C011','C171','C270','C271','C130'].every(code=>burstSrCodes.has(code))?1:0;
  const allOtherHidden=s.hasLegendAndersen>0&&s.ceoCount>=3&&s.hasPretty>0&&s.hasEnikk>0&&s.hasUnlockC016>0&&s.hasUnlockC017>0&&s.hasUnlockC018>0&&s.hasUnlockC019>0&&s.hasGoddessArt>0&&s.hasOldTalesArt>0&&tn('appleTree')>=150;
  let fullArchive=0;
  if(allOtherHidden){
    const col=showcaseCollectionStats();
    if(col.totalArts>0&&col.ownedArts>=col.totalArts)fullArchive=1;
  }
  s.hasFullArchive=fullArchive;
  return s;
}
function trophyStates(shownLevel=levelShown.lv){
  const stats={...trophyStats(),level:shownLevel},state=track=>{
    const value=track.value(stats)||0;
    const current=track.steps.filter(([n])=>value>=n).length;
    const seen=track.id==='apple_tree'?Math.min(save.trophy.seen[track.id]??0,current):save.trophy.seen[track.id]??0;
    const reached=Math.max(current,Math.min(seen,track.steps.length));
    const done=reached>=track.steps.length,level=Math.min(reached,track.steps.length-1),target=stepGoal(track,level);
    return {track,value,reached,done,level,target,ratio:done?1:Math.min(1,value/target)};
  };
  const rest=TROPHY_TRACKS.filter(t=>t.id!=='total').map(state);
  stats.total=rest.reduce((n,s)=>n+s.reached,0);
  return [...rest,state(TROPHY_TRACKS.find(t=>t.id==='total'))];
}

function trophyDay(date=new Date()){ // called when a pack is opened
  const today=dayKey(date),t=save.trophy;if(!t?.n||t.day===today)return;
  const y=new Date(date);y.setDate(y.getDate()-1);
  t.n.streak=t.day===dayKey(y)?tn('streak')+1:1;t.day=today;
}
function trophyOnPack(packKey,people,date=new Date()){ // counted at the tear; banners wait for the last card
  const t=save.trophy;if(!t?.n)return;
  const name=String(packKey).split(':')[0],kind=packKind(packKey),n=t.n,add=k=>{n[k]=(n[k]??0)+1;};
  if(!t.kinds.includes(name))t.kinds.push(name);
  if(packCards(packKey)===5)add('ten');if(kind.isTheme)add('gold');if((kind.nikkeFilter||name==='other')&&!kind.isTheme)add('blue');
  if(kind.nikkeFilter?.field==='role')add('class');
  if(people.filter(p=>p.tier>=2).length>=2)add('twin');
  if(people.every(p=>p.tier===0)){add('dry');n.dryMax=Math.max(n.dryMax??0,n.dry);n.hot=0;}else{add('hot');n.hotMax=Math.max(n.hotMax??0,n.hot);n.dry=0;}
  const h=date.getHours();if(h<5)add('night');else if(h<8)add('dawn');
  n.packCards=(n.packCards??0)+people.length;
  const ssrInPack=people.filter(p=>p.tier===3).length,urInPack=people.filter(p=>p.tier===4).length;
  if(ssrInPack)n.packSsr=(n.packSsr??0)+ssrInPack;
  if(urInPack)n.packUr=(n.packUr??0)+urInPack;
}

function settlePack(now=Date.now()){
  const pack=save.currentPack,size=packCards(pack),kind=packKind(pack),pityProgress=packPityProgress();
  const seal=(size===5||kind.ssrPlus)?(packGuaranteeInfo(pack,pityProgress.lv)?.minimumTier??0):0;
  const date=new Date(now);
  const knownArts=ownedArtworkIds();
  let gotNewArt=false;
  const people=[];
  const results=[];
  const slotXps=[];
  for(let slot=0;slot<size;slot++){
    const forceStarterChime=kind.ssrPlus&&slot===size-1&&!save.starterUrSeen;
    const starterCard=forceStarterChime?starterChimeUrCard():null;
    const card=starterCard||drawPackCard(pack,pityProgress,slot);
    if(starterCard)save.starterUrSeen=true;
    people.push(card);
    if(!knownArts.has(card.artworkId)){gotNewArt=true;knownArts.add(card.artworkId);}
    const copyAfter=recordCardCopy(card);
    const credit=collectCard(card)?0:DUPLICATE_VOUCHERS[card.tier];
    if(credit)creditCurrency(credit);
    results.push([card.key,credit,copyAfter]);
    const xpUnits=starterCard?STARTER_UR_XP:(LEVEL_CHARGE[card.tier]??0);
    slotXps.push([card.tier,xpUnits]);
    const slotPoolKey=kind.themeEnding&&slot<size-1?'baseWithoutOther':(packType(pack)==='ssr_plus'||packType(pack)==='ur')?'baseWithoutOther':packType(pack);
    const canAdvanceUr=!starterCard&&variantPoolWeights({poolKey:slotPoolKey},4).length>0;
    advancePackPity(pityProgress,card.tier,canAdvanceUr,!starterCard,xpUnits);
  }
  save.dryNewArts=gotNewArt?0:Math.min(999,(save.dryNewArts||0)+1);
  save.urPity=pityProgress.urPity;
  save.draws++;
  trophyDay(date);
  trophyOnPack(pack,people,date);
  pityAfterPack(people);
  for(const [tier,xpUnits] of slotXps)gainExpUnits(xpUnits,tier);
  save.reveal={cards:results,index:0,seal,unsealed:false};
  if(--save.packs[pack]===0){
    delete save.packs[pack];
    save.currentPack=ownedPacks()[0]??'base:1';
    limitFirstSupplyWait(now);
  }
  return people;
}

function settlePackBatch(count=1,now=Date.now()){
  const pack=save.currentPack;
  const available=save.packs[pack]??0;
  if(packCards(pack)!==1||available<1)return null;
  const total=Math.max(1,Math.min(5,Math.floor(count),available));
  const allPeople=[],allResults=[];
  for(let i=0;i<total;i++){
    if(i>0)save.currentPack=pack;
    const people=settlePack(now);
    allPeople.push(...people);
    allResults.push(...save.reveal.cards);
  }
  save.reveal={cards:allResults,index:0,seal:0,unsealed:false};
  return allPeople;
}

function settleChest(){
  const packs=[];
  const rewards=Math.min(24,save.chests);
  for(let i=0;i<rewards;i++)packs.push(rewardChestPack());
  save.chests-=rewards;
  for(const key of packs)save.packs[key]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[key]??0)+1);
  return packs;
}

function settleTrophies(quiet=false,shownLevel=levelShown.lv){
  const states=trophyStates(shownLevel), awards=[];
  for(const state of states){
    const {track,reached}=state,seen=save.trophy.seen[track.id]??0;
    if(reached<=seen)continue;
    save.trophy.seen[track.id]=reached;
    const tiers=[];
    let upgraded=false;
    if(!quiet){
      for(let step=seen;step<reached;step++){
        const tier=stepGrade(track,step),before=save.level.lv;
        gainExpUnits(TROPHY_XP[tier]??1,tier);
        upgraded||=save.level.lv>before;
        tiers.push(tier);
      }
    }
    awards.push({track,level:reached-1,tiers,upgraded});
  }
  return {states,awards};
}

const SKY_WISH_SPECIAL_PACKS=[
  'missilis:1','elysion:1','tetra:1','pilgrim:1',
  'b1:1','b2:1','b3:1',
  'elementFire:1','elementWater:1','elementWind:1','elementElectronic:1','elementIron:1',
  'attacker:1','defender:1','supporter:1',
  'bunny:1','swimsuit:1',
];
function characterGroupCollectionStats(albumGroup){
  if(!albumGroup||typeof albumGroup!=='string')return {ownedArts:0,totalArts:0,ownedFoils:0,totalFoils:0,ratio:0};
  const arts=NIKKE_ARTWORKS.filter(art=>art.albumGroup===albumGroup&&!art.row?.isIllustration&&!isLockedArtwork(art));
  if(!arts.length)return {ownedArts:0,totalArts:0,ownedFoils:0,totalFoils:0,ratio:0};
  const ownedByArt=new Map();
  for(const key of save.keys){
    const card=loadCollectedPerson(key);
    if(!card)continue;
    let set=ownedByArt.get(card.artworkId);
    if(!set){set=new Set();ownedByArt.set(card.artworkId,set);}
    set.add(card.finishCode);
  }
  let ownedArts=0,ownedFoils=0,totalFoils=0;
  for(const art of arts){
    if(art.retired&&!art.file&&!ownedByArt.has(art.id))continue;
    const owned=ownedByArt.get(art.id);
    if(owned?.size)ownedArts++;
    const slots=new Set(art.allowedFinishes||[]);
    if(owned)for(const code of owned)slots.add(code);
    totalFoils+=slots.size;
    if(owned)ownedFoils+=owned.size;
  }
  const ratio=totalFoils>0?clamp(ownedFoils/totalFoils,0,1):0;
  return {ownedArts,totalArts:arts.length,ownedFoils,totalFoils,ratio};
}
function castleWindowVoucherReward(ratio){
  return clamp(Math.max(1,Math.ceil(ratio*10)),1,10);
}
function claimSkyWishPack(){
  const pool=Math.random()<.5?SKY_WISH_SPECIAL_PACKS.filter(validPackKey):[];
  const packKey=pool.length?pool[Math.floor(Math.random()*pool.length)]:'base:1';
  if((save.packs[packKey]??0)>=Number.MAX_SAFE_INTEGER)return {result:'full'};
  const saved=commitSave(()=>{
    save.packs[packKey]=(save.packs[packKey]??0)+1;
    if(!save.packs[save.currentPack])save.currentPack=packKey;
  });
  return saved?{result:'claimed',packKey}:{result:'storage'};
}
const APPLE_TREE_MILESTONES=[10,30,50,100,150];
function shakeAppleTree(){
  let count=0,milestone=0,vouchers=0,packKey='';
  const saved=commitSave(()=>{
    if(!save.trophy||typeof save.trophy!=='object')save.trophy={seen:{},n:{},kinds:[],day:''};
    save.trophy.n??={};
    save.trophy.seen??={};
    save.commsSeen??=[];
    const prev=counter(save.trophy.n.appleTree);
    count=Math.min(999999,prev+1);
    save.trophy.n.appleTree=count;
    for(const m of APPLE_TREE_MILESTONES){
      const commId=`apple_${m}`;
      if(count>=m&&!save.commsSeen.includes(commId)){
        save.commsSeen.push(commId);
        milestone=m;
        vouchers=m===150?0:1;
        if(vouchers)creditCurrency(vouchers);
        if(m===150){
          packKey='ur:1';
          save.packs[packKey]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[packKey]??0)+1);
        }
        break;
      }
    }
  });
  return saved?{result:'ok',count,milestone,vouchers,packKey}:{result:'storage'};
}
function claimCastleWindowGift(albumGroup){
  const stats=characterGroupCollectionStats(albumGroup);
  if(stats.ownedArts<1)return {result:'unowned'};
  const vouchers=castleWindowVoucherReward(stats.ratio);
  const pct=Math.max(1,Math.round(stats.ratio*100));
  const saved=commitSave(()=>{creditCurrency(vouchers);});
  return saved?{result:'claimed',vouchers,pct,albumGroup}:{result:'storage'};
}
