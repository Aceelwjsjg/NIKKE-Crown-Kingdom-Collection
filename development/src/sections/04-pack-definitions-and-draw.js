const LEVEL_100_WEIGHTS=[580,290,100,25,5];
const NIKKE_PACK_SIZES=[1,3,5];
const PACK_SIZE_WEIGHTS=[[76,1],[18,3],[6,5]];
const UR_PITY_UNLOCK_LV=30;
const UR_PITY_SOFT=90;
const UR_PITY_CAP=130;
// 5 张包末位 SSR 升档封顶：44–54 券的包不能给到 100%，否则 SSR+ 包与单卡定价失效。
const FIVE_PACK_SSR_CAP=.35;
// SSR+ 典藏包末位的 UR 占比：140–240 券的价位要能对上 130 抽天井。
const SSR_PLUS_UR_CHANCE=.20;
const rollNikkePackSize=(rng=Math.random)=>weighted(PACK_SIZE_WEIGHTS,rng);
const NIKKE_PACK_KEYS=['base'];
const PACK_KINDS={base:{name:'普通包',shelf:'normal',nikkeFilter:null,themeEnding:false,isTheme:false,finalCardGuarantee:false}};
function defineNikkePack(key,name,nikkeFilter=null,options=false){
  const opts=typeof options==='boolean'?{themeEnding:options,isTheme:options,finalCardGuarantee:options}:(options||{});
  const themeEnding=opts.themeEnding===true;
  const isTheme=opts.isTheme??themeEnding;
  const finalCardGuarantee=opts.finalCardGuarantee??(themeEnding||isTheme);
  PACK_KINDS[key]={name,shelf:'normal',nikkeFilter,themeEnding,isTheme,finalCardGuarantee,...opts};
  NIKKE_PACK_KEYS.push(key);
}
defineNikkePack('missilis','米西利斯包',{field:'corporation',code:'MISSILIS'});
defineNikkePack('elysion','极乐净土包',{field:'corporation',code:'ELYSION'});
defineNikkePack('tetra','泰特拉包',{field:'corporation',code:'TETRA'});
// 朝圣者包整包都只出朝圣者卡面，末位仍保底 SR 以上。
defineNikkePack('pilgrim','朝圣者包',{field:'corporation',code:'PILGRIM'},{themeEnding:false,isTheme:true,finalCardGuarantee:true});
defineNikkePack('b1','B1角色包',{field:'burst',code:'I'});
defineNikkePack('b2','B2角色包',{field:'burst',code:'II'});
defineNikkePack('b3','B3角色包',{field:'burst',code:'III'});
for(const [code,label] of [['Fire','火'],['Water','水'],['Wind','风'],['Electronic','电'],['Iron','铁']])
  defineNikkePack('element'+code,`${label}属性包`,{field:'element',code});
defineNikkePack('attacker','攻击型包',{field:'role',code:'Attacker'});
defineNikkePack('defender','防御型包',{field:'role',code:'Defender'});
defineNikkePack('supporter','辅助型包',{field:'role',code:'Supporter'});
defineNikkePack('other','其他包');
defineNikkePack('bunny','兔女郎包',{field:'themeArtwork',code:'bunny'},{themeEnding:false,isTheme:true,finalCardGuarantee:true});
defineNikkePack('swimsuit','泳装包',{field:'themeArtwork',code:'swimsuit'},{themeEnding:false,isTheme:true,finalCardGuarantee:true});
defineNikkePack('ssr_plus','SSR+典藏包',null,{themeEnding:false,isTheme:false,finalCardGuarantee:true,ssrPlus:true,specialShopOnly:true});
defineNikkePack('ur','UR典藏包',null,{themeEnding:false,isTheme:false,finalCardGuarantee:true,urPack:true,specialShopOnly:true});
const packType=key=>String(key).split(':')[0];
const packKind=key=>PACK_KINDS[packType(key)]??PACK_KINDS.base;
const packCards=key=>Number(String(key).split(':')[1])||1;
function rollCardTier(weights,rng=Math.random){
  let remaining=rng()*weights.reduce((sum,weight)=>sum+weight,0);
  for(let tier=0;tier<weights.length;tier++){
    remaining-=weights[tier];
    if(remaining<0)return tier;
  }
  return weights.findLastIndex(weight=>weight>0);
}

const CG_TIER_SHARES=[0,0,.25,.30,.30];
const foilClassWeights=NIKKE_FOIL_EDITIONS.map(edition=>NIKKE_FOIL_CONFIG.editionWeights[edition]);
const cardByUid=new Map(),cardVariantsByArtwork=new Map();
for(const artwork of NIKKE_ARTWORKS){
  const retiredCodes=new Set(artwork.retiredFinishes||[]);
  const hiddenCodes=new Set(artwork.hiddenFinishes||[]);
  // 退役款式 + 隐藏款式都保留 UID，只是不再出货、不进图鉴。
  const finishes=artwork.family==='cg'
    ?NIKKE_ALL_CG_FINISHES.filter(finish=>artwork.allowedFinishes.includes(finish.code)||retiredCodes.has(finish.code))
    :NIKKE_ALL_FINISHES.filter(finish=>artwork.allowedFinishes.includes(finish.code)||retiredCodes.has(finish.code)||hiddenCodes.has(finish.code));
  const variants=finishes.map(finish=>{
    const key=JSON.stringify([artwork.id,finish.code]);
    const allowed=artwork.allowedFinishes.includes(finish.code);
    const legacyFace=!allowed;
    let tier;
    if(artwork.family==='cg')tier=finish.cgTier; // CG rarity is custom per illustration; never the character-card ladder.
    else if(artwork.family==='portrait'){
      const configuredTier=artwork.rarityTier??artwork.tierByFinish?.[finish.code];
      if(configuredTier!==undefined&&(!Number.isInteger(configuredTier)||configuredTier<0||configuredTier>=RARITIES.length)){
        throw new Error(`立绘稀有度配置无效：${artwork.id} / ${finish.code}`);
      }
      // 定档立绘（rarityTier）的闪箔池已经被裁到该档，档位就是定档值；
      // 未定档的立绘沿用 N/R：平卡/银字 N，其余 11 款 R。
      tier=configuredTier??(artwork.advanced?1:(finish.code==='foil_flat'||finish.code==='foil_silver_text'?0:1));
    }else if(allowed){
      // Burst faces: 8 SR foils, 4 SSR foils, 2 UR foils. UR applies to advanced artworks (Pilgrim / Overspec / Costume Gacha).
      if(finish.edition==='III')tier=2;
      else if(finish.edition==='IV')tier=3;
      else if(finish.edition==='V')tier=artwork.advanced?4:3;
      else tier=Math.min(artwork.maxTier,artwork.baseTier+finish.bonus);
    }else tier=Math.min(artwork.maxTier,artwork.baseTier+finish.bonus);
    const publicUid=window.NIKKE_CARD_DATA?.publicUids?.[artwork.id]?.[finish.code];
    const card=Object.freeze({key,publicUid,tier,nikkeCode:artwork.row.characterCode,
      artworkId:artwork.id,finishCode:finish.code,family:artwork.family,legacyFace});
    cardByUid.set(key,card);
    return {card,finish};
  });
  cardVariantsByArtwork.set(artwork.id,variants);
}

function buildArtworkPool(rows,includeArtwork=()=>true){
  const groups=RARITIES.map(()=>NIKKE_FOIL_EDITIONS.map(()=>({entries:[],total:0})));
  const cgGroups=RARITIES.map(()=>({entries:[],total:0}));
  const addEntry=(group,card,weight)=>{
    if(!Number.isFinite(weight)||weight<=0)return;
    group.total+=weight;
    group.entries.push({limit:group.total,card,weight});
  };
  for(const row of rows){
    const artworks=artworkForCharacter.get(row.characterCode).filter(artwork=>!artwork.retired&&includeArtwork(artwork));
    const roleWeight=(row.corporation?.code==='PILGRIM'||overspecCodes.has(row.characterCode))?1:4;
    if(row.isIllustration){
      const cgArtworks=artworks.filter(artwork=>artwork.family==='cg');
      for(const artwork of cgArtworks){
        const artworkWeight=roleWeight/cgArtworks.length;
        for(const {card,finish} of cardVariantsByArtwork.get(artwork.id)){
          if(finish.legacy||card.legacyFace||!row.allowedTiers.includes(card.tier)||row.baseTier>card.tier)continue;
          addEntry(cgGroups[card.tier],card,artworkWeight*finish.weight);
        }
      }
      continue;
    }
    const candidates=new Map();
    for(const artwork of artworks){
      for(const {card,finish} of cardVariantsByArtwork.get(artwork.id)){
        if(finish.legacy||card.legacyFace||!artwork.allowedFinishes.includes(finish.code))continue;
        const key=`${card.tier}:${finish.editionIndex}`;
        if(!candidates.has(key))candidates.set(key,{tier:card.tier,editionIndex:finish.editionIndex,artworks:new Map()});
        const group=candidates.get(key);
        if(!group.artworks.has(artwork.id))group.artworks.set(artwork.id,[]);
        group.artworks.get(artwork.id).push({card,finish});
      }
    }
    for(const {tier,editionIndex,artworks:artCandidates} of candidates.values()){
      const artworkWeight=roleWeight/artCandidates.size;
      const group=groups[tier][editionIndex];
      for(const variants of artCandidates.values()){
        const finishTotal=variants.reduce((sum,variant)=>sum+variant.finish.weight,0);
        for(const {card,finish} of variants){
          addEntry(group,card,artworkWeight*finish.weight/finishTotal);
        }
      }
    }
  }
  return groups.map((tierGroups,tier)=>{
    const options=[];
    let charWeight=0;
    for(const [editionIndex,group] of tierGroups.entries()){
      if(!group.total)continue;
      const weight=foilClassWeights[editionIndex];
      charWeight+=weight;
      options.push([weight,{group,editionIndex,isCg:false}]);
    }
    const group=cgGroups[tier],share=CG_TIER_SHARES[tier];
    if(group.total&&share){
      const weight=charWeight?charWeight*share/(1-share):1;
      options.push([weight,{group,editionIndex:-1,isCg:true}]);
    }
    return options;
  });
}

const packArtworkPools=new Map();
const themeArtworkSets=Object.fromEntries(
  Object.entries(window.NIKKE_CARD_DATA?.themeArtworks||{}).map(([theme,ids])=>[theme,new Set(ids)])
);
for(const key of NIKKE_PACK_KEYS){
  if(key==='ssr_plus')continue;
  const filter=PACK_KINDS[key].nikkeFilter;
  const themeSet=filter?.field==='themeArtwork'?themeArtworkSets[filter.code]:null;
  const rows=filter
    ?(filter.field==='themeArtwork'
      ?(themeSet?.size
        ?NIKKE_CARD_ROSTER.filter(row=>artworkForCharacter.get(row.characterCode).some(art=>themeSet.has(art.id)))
        :NIKKE_CARD_ROSTER.filter(row=>row.tags?.theme?.includes(filter.code)))
      :NIKKE_CARD_ROSTER.filter(row=>row.tags?.[filter.field]?.includes(filter.code)))
    :NIKKE_CARD_ROSTER;
  const includeArtwork=key==='base'
    ?()=>true
    :key==='other'
      ?artwork=>artwork.category==='other'||artwork.row?.isIllustration===true
      :themeSet?.size
        ?artwork=>artwork.category!=='other'&&themeSet.has(artwork.id)
        :artwork=>artwork.category!=='other';
  const tiers=buildArtworkPool(rows,includeArtwork);
  if(key==='base'&&tiers.some(options=>!options.length))throw new Error('普通卡池必须覆盖五个基础概率档。');
  if(key==='other'&&!tiers.some(options=>options.length))throw new Error('其他卡池没有可抽取的卡面。');
  if(key!=='other'&&!tiers.slice(3).some(options=>options.length)){
    throw new Error(`卡池无法满足保底：${PACK_KINDS[key].name}`);
  }
  packArtworkPools.set(key,tiers);
}
packArtworkPools.set('baseWithoutOther',buildArtworkPool(NIKKE_CARD_ROSTER,artwork=>artwork.category!=='other'));
packArtworkPools.set('ssr_plus',packArtworkPools.get('baseWithoutOther'));
packArtworkPools.set('ur',packArtworkPools.get('baseWithoutOther'));

function starterChimeUrCard(){
  return cardByUid.get(JSON.stringify(['C331_00','foil_ghost_white']))
    ||cardByUid.get(JSON.stringify(['C331_00','pokemon_swsh_trainer_gallery_holo']))
    ||[...cardByUid.values()].find(card=>card.nikkeCode==='C331'&&card.tier===4)
    ||null;
}

function packGuaranteeInfo(packKey,startLv){
  if(packType(packKey)==='other')return null;
  const kind=packKind(packKey),size=packCards(packKey);
  if(kind.urPack){
    return {slot:size-1,minimumTier:4,ssrChance:1,urChance:1,themed:false,urPack:true};
  }
  if(kind.ssrPlus){
    return {slot:size-1,minimumTier:3,ssrChance:1,urChance:SSR_PLUS_UR_CHANCE,themed:false,ssrPlus:true};
  }
  const guaranteed=kind.finalCardGuarantee;
  if(size!==5&&!guaranteed)return null;
  const ssrChance=size===5?clamp((startLv-40)/40,0,1)*FIVE_PACK_SSR_CAP:0;
  return {slot:size-1,minimumTier:ssrChance>=1?3:2,ssrChance,themed:kind.themeEnding||kind.isTheme};
}

function variantPoolWeights({poolKey},tier){
  return activePoolTier(poolKey,tier);
}

const oneTimeCharacters=new Set(window.NIKKE_CARD_DATA?.oneTimeCharacterCodes||[]);
let oneTimeOwnedCache=null,oneTimeOwnedCacheSize=-1;
function ownedOneTimeCharacters(){
  if(!oneTimeCharacters.size)return new Set();
  const keys=save?.keys||[];
  if(oneTimeOwnedCache&&oneTimeOwnedCacheSize===keys.length)return oneTimeOwnedCache;
  const owned=new Set();
  for(const key of keys){
    const card=cardByUid.get(key);
    if(card&&oneTimeCharacters.has(card.nikkeCode))owned.add(card.nikkeCode);
  }
  oneTimeOwnedCache=owned;
  oneTimeOwnedCacheSize=keys.length;
  return owned;
}
/* 一次性角色获得任意一张后，整个角色的所有卡面都退出随机卡池，避免继续出重复卡。
   带前置条件的隐藏角色在条件达成前也整体退出随机卡池。 */
function activePoolTier(poolKey,tier){
  const base=packArtworkPools.get(poolKey)?.[tier]||[];
  const lockedCodes=new Set([...CARD_UNLOCK_CODES].filter(code=>isLockedCharacter(code)));
  const owned=ownedOneTimeCharacters();
  if(!owned.size&&!lockedCodes.size)return base;
  return base.flatMap(option=>{
    const [weight,choice]=option;
    const entries=choice.group.entries.filter(entry=>{
      const code=entry.card.nikkeCode;
      if(oneTimeCharacters.has(code)&&owned.has(code))return false;
      return !lockedCodes.has(code);
    });
    if(!entries.length)return [];
    if(entries.length===choice.group.entries.length)return [option];
    let total=0;
    const adjusted=entries.map(entry=>{
      total+=entry.weight;
      return {...entry,limit:total};
    });
    return [[weight,{...choice,group:{...choice.group,entries:adjusted,total}}]];
  });
}

function fitPoolWeights(weights,poolKey,minimumTier=0){  const options=packArtworkPools.get(poolKey);
  for(const [tier,weight] of weights.entries()){
    if(!weight||activePoolTier(poolKey,tier).length)continue;
    // Preserve the remaining tier budgets, and keep a guaranteed draw within its floor.
    const lower=options.findLastIndex((group,index)=>index>=minimumTier&&index<tier&&activePoolTier(poolKey,index).length);
    const fallback=lower>=0?lower:options.findIndex((group,index)=>index>=minimumTier&&index>tier&&activePoolTier(poolKey,index).length);
    if(fallback<0)throw new Error(`卡池没有符合保底条件的候选：${poolKey}，最低稀有度 ${minimumTier}`);
    weights[tier]=0;
    weights[fallback]+=weight;
  }
  return weights;
}

function rollVariant(options,rng){
  const {group:{entries,total}}=weighted(options,rng);
  const value=rng()*total;
  return (entries.find(entry=>value<entry.limit)??entries.at(-1)).card;
}

function pityWeights(weights){
  if(!weights[0])return weights;
  const total=weights.reduce((sum,weight)=>sum+weight,0),adjusted=weights.slice();
  // Beginner boosts move weight from N to R or SR for the whole pack.
  for(const [pity,tier] of [[save.pity,1],[save.pitySR,2]]){
    if(!pity||pity.off||!pity.boost)continue;
    const move=Math.min(adjusted[0],total*pity.boost);
    adjusted[0]-=move;
    adjusted[tier]+=move;
  }
  return adjusted;
}

// Repeatable UR soft-pity after UR_PITY_UNLOCK_LV; resets to 0 when a UR drops.
function urPityWeights(weights,lv,misses){
  if(lv<UR_PITY_UNLOCK_LV||misses<UR_PITY_SOFT)return weights;
  const total=weights.reduce((sum,weight)=>sum+weight,0),ur=weights[4],other=total-ur;
  if(other<=0)return weights;
  const span=UR_PITY_CAP-UR_PITY_SOFT+1;
  const progress=Math.min(1,(misses-UR_PITY_SOFT+1)/span);
  const move=Math.min(other,total*progress*progress),scale=(other-move)/other;
  return weights.map((weight,tier)=>tier===4?ur+move:weight*scale);
}

function packPityProgress(){
  return {
    lv:save.level.lv,startLv:save.level.lv,charge:save.level.charge,
    urPity:Math.max(0,save.urPity||0),
    hiddenBonus:typeof hiddenTrophyHighRarityMultiplier==='function'?hiddenTrophyHighRarityMultiplier():1,
  };
}

function advancePackPity(progress,tier,canAdvanceUr=true,resetUr=true,xpUnits=null){
  if(tier===4){
    if(resetUr)progress.urPity=0;
  }else if(canAdvanceUr&&progress.lv>=UR_PITY_UNLOCK_LV){
    progress.urPity=Math.min(UR_PITY_CAP,Math.max(0,progress.urPity)+1);
  }
  progress.charge+=xpUnits??LEVEL_CHARGE[tier];
  let required=levelXpRequired(progress.lv);
  while(progress.charge>=required){
    progress.charge-=required;
    progress.lv++;
    required=levelXpRequired(progress.lv);
  }
}

function pityAfterPack(people){
  const best=Math.max(...people.map(person=>person.tier));
  for(const [field,tier,step,cap] of [['pity',1,.2,.8],['pitySR',2,.02,.5]]){
    const pity=save[field];
    if(!pity||pity.off)continue;
    if(best>=tier)save[field]={off:true,boost:0};
    else if(save.draws>=2)pity.boost=Math.min(cap,(pity.boost??0)+step);
  }
}

const isStarterSlot=(packKey,slot)=>packKind(packKey)===PACK_KINDS.base&&!save.draws&&!save.keys.length&&slot===0;

function packSlotWeights(packKey,{lv,urPity,startLv=lv,hiddenBonus=1},slot){
  const kind=packKind(packKey);
  const last=slot===packCards(packKey)-1;
  const poolKey=kind.themeEnding&&!last?'baseWithoutOther':packType(packKey);
  const starter=isStarterSlot(packKey,slot);
  const guarantee=last?packGuaranteeInfo(packKey,startLv):null;
  // Foils allocate the tier budget among fixed combinations in that tier.
  const baseWeights=starter?[1,0,0,0,0]:pityWeights(levelWeights(lv));
  const weights=!starter&&hiddenBonus>1
    ?[baseWeights[0],baseWeights[1],baseWeights[2]*hiddenBonus,baseWeights[3]*hiddenBonus,baseWeights[4]*hiddenBonus]
    :baseWeights;
  const canDropUr=variantPoolWeights({poolKey},4).length>0;
  const adjusted=canDropUr?urPityWeights(weights,lv,urPity):weights;
  if(guarantee){
    if(guarantee.minimumTier===4){
      adjusted[0]=adjusted[1]=adjusted[2]=adjusted[3]=0;
      adjusted[4]=1;
    }else{
      const {ssrChance}=guarantee;
      const urShare=canDropUr?(guarantee.urChance??0):0;
      const atLeastSR=adjusted[0]+adjusted[1]+adjusted[2];
      adjusted[0]=adjusted[1]=0;
      adjusted[2]=atLeastSR*(1-ssrChance);
      const upgradedTier=activePoolTier(poolKey,3).length?3:4;
      adjusted[upgradedTier]+=atLeastSR*ssrChance*(1-urShare);
      if(urShare)adjusted[4]+=atLeastSR*ssrChance*urShare;
    }
  }
  return {poolKey,weights:fitPoolWeights(adjusted,poolKey,guarantee?.minimumTier)};
}

function ownedArtworkIds(){
  const owned=new Set();
  for(const key of (typeof save!=='undefined'?save?.keys:null)||[]){
    const card=cardByUid.get(key);
    if(card)owned.add(card.artworkId);
  }
  return owned;
}

function pickCardEntry(entries,total,allowHighBias,tier,rng){
  const highBias=allowHighBias?(tier===4?.60:tier===3?.40:0):0;
  if(highBias>0&&typeof save!=='undefined'&&save?.keys?.length&&rng()<highBias){
    const ownedArts=ownedArtworkIds();
    const ownedKeys=new Set(save.keys);
    let missing=entries.filter(entry=>!ownedArts.has(entry.card.artworkId));
    if(!missing.length)missing=entries.filter(entry=>!ownedKeys.has(entry.card.key));
    if(missing.length){
      const mTotal=missing.reduce((sum,entry)=>sum+entry.weight,0);
      let pickWeight=rng()*mTotal;
      for(const entry of missing){
        pickWeight-=entry.weight;
        if(pickWeight<0)return entry.card;
      }
      return missing.at(-1).card;
    }
  }
  let pickWeight=rng()*total;
  for(const entry of entries){
    pickWeight-=entry.weight;
    if(pickWeight<0)return entry.card;
  }
  return entries.at(-1).card;
}

function drawPackCard(packKey,progress,slot,rng=Math.random){
  const state=packSlotWeights(packKey,progress,slot);
  const tier=rollCardTier(state.weights,rng);
  const options=variantPoolWeights(state,tier);
  if(packType(packKey)==='other'&&rng()<.65){
    const ownedArts=ownedArtworkIds();
    const {group:{entries}}=weighted(options,rng);
    const missing=entries.filter(entry=>!ownedArts.has(entry.card.artworkId));
    if(missing.length){
      const total=missing.reduce((sum,entry)=>sum+entry.weight,0);
      return pickCardEntry(missing,total,false,tier,rng);
    }
  }
  const wishCorp=tier>=3&&typeof save!=='undefined'&&save?.corpWishlist?save.corpWishlist:'';
  if(wishCorp){
    const wishOptions=[],otherOptions=[];
    for(const [optWeight,opt] of options){
      if(opt.isCg){otherOptions.push([optWeight,opt]);continue;}
      const wEntries=[],oEntries=[];
      let wTotal=0,oTotal=0;
      for(const entry of opt.group.entries){
        const corp=NIKKE_BY_CODE.get(entry.card.nikkeCode)?.corporation?.code||'';
        if(corp===wishCorp){wEntries.push(entry);wTotal+=entry.weight;}
        else{oEntries.push(entry);oTotal+=entry.weight;}
      }
      if(wTotal>0)wishOptions.push([optWeight*(wTotal/opt.group.total),{group:{entries:wEntries,total:wTotal}}]);
      if(oTotal>0)otherOptions.push([optWeight*(oTotal/opt.group.total),{group:{entries:oEntries,total:oTotal}}]);
    }
    if(wishOptions.length){
      const pool=rng()<.60||!otherOptions.length?wishOptions:otherOptions;
      const {group:{entries,total}}=weighted(pool,rng);
      return pickCardEntry(entries,total,true,tier,rng);
    }
  }
  const highBias=tier===4?.60:tier===3?.40:0;
  if(highBias>0&&typeof save!=='undefined'&&save?.keys?.length){
    const {group:{entries,total}}=weighted(options,rng);
    return pickCardEntry(entries,total,true,tier,rng);
  }
  return rollVariant(options,rng);
}

function shopCardProbability(card,lv){
  const weights=fitPoolWeights(levelWeights(lv),'baseWithoutOther');
  const options=variantPoolWeights({poolKey:'baseWithoutOther'},card.tier);
  const isCg=card.family==='cg';
  const finish=isCg?nikkeCgFinishByCode.get(card.finishCode):nikkeFinishByCode.get(card.finishCode);
  let total=0,matching=0;
  for(const [weight,{group,editionIndex,isCg:optCg}] of options){
    total+=weight;
    if(optCg?isCg:(!isCg&&editionIndex===finish.editionIndex)){
      const entryWeight=group.entries.find(entry=>entry.card.key===card.key)?.weight??0;
      matching+=weight*entryWeight/group.total;
    }
  }
  return total?weightShares(weights)[card.tier]*matching/total:0;
}

function drawShopCard(lv,rng=Math.random){
  const weights=fitPoolWeights(levelWeights(lv),'baseWithoutOther');
  const tier=rollCardTier(weights,rng);
  const options=variantPoolWeights({poolKey:'baseWithoutOther'},tier);
  const card=rollVariant(options,rng);
  return {card,probability:shopCardProbability(card,lv)};
}

function packSlotOdds(packKey){
  const odds=[],last=packCards(packKey)-1;
  let states=[{progress:packPityProgress(),chance:1}];
  for(let slot=0;slot<=last;slot++){
    const totals=RARITIES.map(()=>0),next=new Map();
    for(const {progress,chance} of states){
      const shares=weightShares(packSlotWeights(packKey,progress,slot).weights);
      for(const [tier,share] of shares.entries()){
        if(!share)continue;
        const probability=chance*share;
        totals[tier]+=probability;
        if(slot===last)continue;
        const advanced={...progress};
        const canAdvanceUr=packType(packKey)!=='other'||variantPoolWeights({poolKey:'other'},4).length>0;
        advancePackPity(advanced,tier,canAdvanceUr);
        const key=`${advanced.lv}:${advanced.charge}:${advanced.urPity}`;
        // Paths with the same progress use the same weights on the next card.
        const existing=next.get(key);
        if(existing)existing.chance+=probability;
        else next.set(key,{progress:advanced,chance:probability});
      }
    }
    odds.push(totals);
    states=next.values();
  }
  return odds;
}

