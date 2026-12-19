const privateReview=document.documentElement.hasAttribute('data-private-review');
const trialStore=window.NIKKE_CARD_DATA?.trialSaveKey;
const STORE=privateReview?'ark-card-archive-review-save':typeof trialStore==='string'&&trialStore?trialStore:'nikke-card-archive-v3';
const STORE_SIG=`${STORE}-sig`;
const rankedApi=document.documentElement.dataset.rankedApi||'';
const RANKED_SETTINGS=privateReview?'ark-card-archive-review-ranked-settings':'nikke-card-archive-ranked-settings-v1';
let storageIssue=false;
let storageNeedsRewrite=false;
let lastSavedPayload=null;
let saveTampered=false;

function saveSignature(payload){
  if(typeof payload!=='string'||!payload)return '';
  let h1=0x811c9dc5,h2=0x9e3779b1;
  const salt='CrownKingdom#2026!v3';
  for(let i=0;i<salt.length;i++){
    const c=salt.charCodeAt(i);
    h1=Math.imul(h1^c,0x01000193)>>>0;
    h2=Math.imul(h2^c,0x85ebca6b)>>>0;
  }
  for(let i=0;i<payload.length;i++){
    const c=payload.charCodeAt(i);
    h1=Math.imul(h1^c,0x01000193)>>>0;
    h2=Math.imul(h2^(c+(i&255)),0x85ebca6b)>>>0;
  }
  return `${h1.toString(16).padStart(8,'0')}${h2.toString(16).padStart(8,'0')}`;
}
function checkSaveInvariants(draws,keys){
  if(!Array.isArray(keys))return false;
  let urCount=0;
  for(const k of keys)if(cardByUid.get(k)?.tier===4)urCount++;
  if(draws===0&&urCount>10)return false;
  if(urCount>draws*5+35)return false;
  if(keys.length>draws*5+80)return false;
  return true;
}

function readPity(raw,cap,hasCards){
  if(!raw||typeof raw!=='object')return {off:hasCards,boost:0};
  return {off:raw.off===true,boost:raw.off?0:clamp(Number(raw.boost)||0,0,cap)};
}
function readReveal(raw,owned){
  // The voucher amount was settled when the pack opened, even if the catalogue later regrades its UID.
  if(!Array.isArray(raw?.cards)||raw.cards.length<1||raw.cards.length>5||
    !raw.cards.every(entry=>Array.isArray(entry)&&(entry.length===2||(entry.length===3&&Number.isInteger(entry[2])&&entry[2]>=1))&&owned.has(entry[0])&&
      (entry[1]===0||DUPLICATE_VOUCHERS.includes(entry[1])||DUPLICATE_VOUCHERS.some(v=>v*2===entry[1])))||
    !Number.isInteger(raw.index)||raw.index<0||raw.index>=raw.cards.length)return null;
  const seal=[2,3].includes(raw.seal)?raw.seal:0;
  return {cards:raw.cards,index:raw.index,seal,unsealed:seal>0&&raw.index===raw.cards.length-1&&raw.unsealed===true};
}
function sanitizeShowcase(raw,owned){
  const bgKey=typeof raw?.bgKey==='string'&&cardByUid.has(raw.bgKey)&&(!owned||owned.has(raw.bgKey))?raw.bgKey:'';
  const bgStyle=['soft','vivid','obsidian'].includes(raw?.bgStyle)?raw.bgStyle:'soft';
  const cards=Array.isArray(raw?.cards)?[...new Set(raw.cards.filter(k=>typeof k==='string'&&cardByUid.has(k)&&(!owned||owned.has(k))))].slice(0,3):[];
  const medals=Array.isArray(raw?.medals)?[...new Set(raw.medals.filter(id=>typeof id==='string'))].slice(0,6):[];
  const stickers=Array.from({length:4},(_,i)=>typeof raw?.stickers?.[i]==='string'?raw.stickers[i]:'');
  const medalPos={};
  if(raw?.medalPos&&typeof raw.medalPos==='object')for(const [k,v] of Object.entries(raw.medalPos).slice(0,24)){if(k.length<64&&Array.isArray(v)&&Number.isFinite(v[0])&&Number.isFinite(v[1]))medalPos[k]=[Math.min(94,Math.max(6,+v[0])),Math.min(94,Math.max(6,+v[1]))];}
  return {bgKey,bgStyle,cards,medals,stickers,medalPos};
}
function load(){
  const fresh=freshGameState();
  if(rankedApi){
    try{
      const settings=JSON.parse(localStorage.getItem(RANKED_SETTINGS));
      fresh.sound=settings?.sound!==false;
      fresh.guideSeen=settings?.guideSeen===true;
      fresh.batchStageMode=settings?.batchStageMode!==false;
      fresh.playSeconds=counter(settings?.playSeconds);
      fresh.showcase=sanitizeShowcase(settings?.showcase,null);
    }catch{}
    return fresh;
  }
  try{
    lastSavedPayload=localStorage.getItem(STORE);
    const raw=JSON.parse(lastSavedPayload);
    if(!raw||typeof raw!=='object'||Array.isArray(raw)){
      storageNeedsRewrite=true;
      return fresh;
    }
    const storedSig=localStorage.getItem(STORE_SIG);
    if(storedSig&&storedSig!==saveSignature(lastSavedPayload))saveTampered=true;
    if(upgradeDiagonalShardUids(raw))storageNeedsRewrite=true;
    const keys=Array.isArray(raw.keys)?[...new Set(raw.keys.filter(key=>cardByUid.has(key)))]:[];
    if(!checkSaveInvariants(counter(raw.draws),keys))saveTampered=true;
    const owned=new Set(keys);
    const copies={};
    const rawCopies=raw.copies&&typeof raw.copies==='object'&&!Array.isArray(raw.copies)?raw.copies:null;
    if(rawCopies){
      for(const [artId,count] of Object.entries(rawCopies)){
        if(artworkById.has(artId)&&Number.isSafeInteger(count)&&count>0)copies[artId]=Math.min(999,count);
      }
    }
    for(const key of keys){
      const artId=cardByUid.get(key)?.artworkId;
      if(!artId)continue;
      if(!rawCopies)copies[artId]=Math.min(999,(copies[artId]||0)+1);
      else if(!copies[artId])copies[artId]=1;
    }
    const favorites=Array.isArray(raw.favorites)?[...new Set(raw.favorites.filter(key=>owned.has(key)))]:[];
    const packs=Object.fromEntries(Object.entries(raw.packs??{}).filter(([key,count])=>validPackKey(key)&&counter(count)>0));
    const L=raw.level;
    const level=L&&Number.isSafeInteger(L.lv)&&L.lv>=1&&Number.isInteger(L.charge)&&L.charge>=0&&L.charge<levelXpRequired(L.lv)
      ? {lv:L.lv,charge:L.charge,tints:Array.isArray(L.tints)?L.tints.slice(0,Math.min(L.charge,10)).map(t=>validTier(t)?t:0):[]}
      : fresh.level;
    const ownedUr=keys.some(key=>cardByUid.get(key)?.tier===4);
    const starterUrSeen=raw.starterUrSeen===true||(raw.starterUrSeen===undefined&&(ownedUr||(L?.lv??1)>=10));
    const corpWishlist=WISHLIST_CORPS.includes(raw.corpWishlist)?raw.corpWishlist:'';
    return {
      ...fresh,foilMigrationRevision:raw.foilMigrationRevision,starterSupply:raw.starterSupply===true,
      starterUrSeen,batchStageMode:raw.batchStageMode!==false,corpWishlist,
      keys,copies,favorites,packs,level,reveal:readReveal(raw.reveal,owned),
      currentPack:validPackKey(raw.currentPack)&&packs[raw.currentPack]?raw.currentPack:(Object.keys(packs)[0]??'base:1'),
      market:normalizeMarket(raw.market),freeMarket:normalizeFreeMarket(raw.freeMarket),
      trophy:raw.trophy&&typeof raw.trophy==='object'?raw.trophy:null,
      draws:counter(raw.draws),sound:raw.sound!==false,guideSeen:raw.guideSeen===true,
      chests:counter(raw.chests),wallet:counter(raw.wallet),
      pity:readPity(raw.pity,.8,keys.length>0),pitySR:readPity(raw.pitySR,.5,keys.length>0),
      urPity:Number.isInteger(raw.urPity)&&raw.urPity>=0?Math.min(UR_PITY_CAP,raw.urPity):0,
      playSeconds:counter(raw.playSeconds),
      showcase:sanitizeShowcase(raw.showcase,owned),
      commsSeen:Array.isArray(raw.commsSeen)?[...new Set(raw.commsSeen.filter(id=>typeof id==='string'))]:[],
      dryNewArts:counter(raw.dryNewArts),
      drySupplyStep:Math.min(3,counter(raw.drySupplyStep)),
    };
  }catch{
    storageIssue=true;
    storageNeedsRewrite=false;
    if(typeof toyCloud!=='undefined')toyCloud.scheduleSave();
    if(typeof toyRank!=='undefined')toyRank.scheduleSubmit();
    return fresh;
  }
}
let save=load();
const loadCollectedPerson=key=>cardByUid.get(key);
function storeSave(){
  if(rankedApi){
    const {sound,guideSeen,batchStageMode,playSeconds,showcase}=save;
    try{localStorage.setItem(RANKED_SETTINGS,JSON.stringify({sound,guideSeen,batchStageMode,playSeconds,showcase}));}catch{}
    return true;
  }
  try{
    if(localStorage.getItem(STORE)!==lastSavedPayload)throw new Error('Save changed in another tab');
    const payload=JSON.stringify(save);
    localStorage.setItem(STORE,payload);
    if(!saveTampered)localStorage.setItem(STORE_SIG,saveSignature(payload));
    lastSavedPayload=payload;
    storageIssue=false;
    storageNeedsRewrite=false;
    if(typeof toyCloud!=='undefined')toyCloud.scheduleSave();
    if(typeof toyRank!=='undefined')toyRank.scheduleSubmit();
    return true;
  }catch{
    storageIssue=true;
    return false;
  }
}
function commitSave(update){
  if(rankedApi)return false;
  const previous=structuredClone(save);
  try{
    update();
    if(storeSave())return true;
  }catch(error){
    save=previous;
    throw error;
  }
  save=previous;
  return false;
}
