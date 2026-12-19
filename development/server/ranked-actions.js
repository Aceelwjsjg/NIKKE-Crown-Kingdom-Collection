/* Ranked adapter for the shared rules. Only the server runs this script. */
let save;
const trophyReady=true;
const loadCollectedPerson=key=>cardByUid.get(key);
const commitSave=update=>{update();return true;};
Math.random=secureRandom;

function initialState(){
  return {...freshGameState(),trophy:{seen:{},n:{},kinds:[],day:''}};
}

function scores(state){
  const owned=new Set(state.keys.filter(key=>cardByUid.has(key)));
  let ur=0,foil=0;
  for(const key of owned){
    const card=cardByUid.get(key);
    if(card.tier===4)ur++;
    if(!NIKKE_PORTRAIT_BASIC_FINISHES.includes(card.finishCode))foil++;
  }
  const lv=Math.max(1,Math.floor(state.level?.lv||1));
  const charge=Math.min(999_999,Math.max(0,Math.floor(state.level?.charge||0)));
  return {collection:owned.size,ur,foil,level:lv*1_000_000+charge};
}

function refreshRankedMarket(now){
  const {market,freeMarket}=save;
  settleMarketState(now);
  settleFreeMarketState(now);
  return market!==save.market||freeMarket!==save.freeMarket;
}

function applyAction(state,action,now){
  save=state;
  const respond=(changed=false,activity=false,result)=>({state:save,changed,activity,result});
  const expectedReveal=()=>save.reveal&&save.draws===action.draws&&save.reveal.index===action.index;
  try{
    switch(action.type){
      case 'sync':
        return respond(refreshRankedMarket(now));
      case 'open':{
        if(save.reveal||save.draws!==action.draws||!validPackKey(action.pack)||!save.packs[action.pack])
          return respond(false,false,'stale');
        const count=action.count===undefined?1:action.count;
        if(!Number.isInteger(count)||count<1||count>5||(count>1&&(packCards(action.pack)!==1||save.packs[action.pack]<count)))
          return respond(false,false,'stale');
        save.currentPack=action.pack;
        if(count>1)settlePackBatch(count,now);
        else settlePack(now);
        return respond(true,true);
      }
      case 'reveal':
        if(!expectedReveal()||!save.reveal.seal||save.reveal.index!==save.reveal.cards.length-1||save.reveal.unsealed)
          return respond(false,false,'stale');
        save.reveal.unsealed=true;
        return respond(true,true);
      case 'next':
        if(!expectedReveal()||save.reveal.index+1>=save.reveal.cards.length)
          return respond(false,false,'stale');
        save.reveal.index++;
        return respond(true,true);
      case 'close':
        if(!expectedReveal())return respond(false,false,'stale');
        save.reveal=null;
        settleTrophies(false,save.level.lv);
        return respond(true);
      case 'buy':{
        if(!Number.isInteger(action.index)||action.index<0||action.index>=MARKET_COLUMNS.length)
          return respond(false,false,'stale');
        const result=buyMarketOffer(action.index,action.offerId,now);
        if(result==='bought')settleTrophies(false,save.level.lv);
        return respond(result==='bought',result==='bought',result);
      }
      case 'refresh':{
        const result=refreshMarketShelf(now);
        return respond(result==='refreshed',result==='refreshed',result);
      }
      case 'coat':{
        const result=coatMissingFoil(action.artworkId,action.finishCode);
        if(result==='coated')settleTrophies(false,save.level.lv);
        return respond(result==='coated',result==='coated',result);
      }
      case 'unlockPortrait':{
        const result=unlockMissingPortrait(action.artworkId);
        if(result==='unlocked')settleTrophies(false,save.level.lv);
        return respond(result==='unlocked',result==='unlocked',result);
      }
      case 'targetedSsr':{
        const res=buyTargetedSsrPlus();
        if(res.result==='bought')settleTrophies(false,save.level.lv);
        return {...respond(res.result==='bought',res.result==='bought',res.result),cardKey:res.card?.key||''};
      }
      case 'claim':{
        const result=claimFreeMarketOffer(action.kind,action.offerId,action.index,now);
        return respond(result==='claimed',result==='claimed',result);
      }
      case 'chest':
        if(!save.chests||save.chests!==action.count)return respond(false,false,'stale');
        return respond(true,true,settleChest());
      case 'skyWish':{
        const res=claimSkyWishPack();
        return {...respond(res.result==='claimed',false,res.result),packKey:res.packKey||''};
      }
      case 'appleShake':{
        const res=shakeAppleTree();
        if(res.result==='ok')settleTrophies(false,save.level.lv);
        return {...respond(res.result==='ok',false,res.result),count:res.count||0,milestone:res.milestone||0,vouchers:res.vouchers||0,packKey:res.packKey||''};
      }
      case 'windowGift':{
        const res=typeof action.albumGroup==='string'?claimCastleWindowGift(action.albumGroup):{result:'stale'};
        return {...respond(res.result==='claimed',false,res.result),vouchers:res.vouchers||0,pct:res.pct||0};
      }
      case 'setWishlist':{
        const corp=typeof action.corp==='string'&&WISHLIST_CORPS.includes(action.corp)?action.corp:'';
        if(save.corpWishlist===corp)return respond(false,false,corp);
        save.corpWishlist=corp;
        return respond(true,false,corp);
      }
      case 'favorite':{
        if(!save.keys.includes(action.uid)||typeof action.active!=='boolean')
          return respond(false,false,'stale');
        const index=save.favorites.indexOf(action.uid);
        if((index>=0)===action.active)return respond();
        if(action.active)save.favorites.push(action.uid);
        else save.favorites.splice(index,1);
        settleTrophies(false,save.level.lv);
        return respond(true);
      }
      default:
        throw Object.assign(new Error('Unknown ranked game action'),{status:400});
    }
  } finally {
    save=undefined;
  }
}

return {
  initialState,
  applyAction,
  scores,
  upgradeDiagonalShardUids,
  directory:()=>[...cardByUid].map(([key,card])=>[key,card.tier,!NIKKE_PORTRAIT_BASIC_FINISHES.includes(card.finishCode)]).sort(([left],[right])=>left<right?-1:left>right?1:0),
};
})();
