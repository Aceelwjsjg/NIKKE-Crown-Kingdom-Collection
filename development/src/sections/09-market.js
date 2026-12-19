/* ---------- exchange shop ---------- */
const MARKET_BUY_PAUSE=400;
const marketBuyAfter=MARKET_COLUMNS.map(()=>0);
const marketNow=()=>rankedPlay?.now()??Date.now();

/* ---------- 商店的两个柜台：店长橱窗、台词与语音 ----------
   免费补给 = 谢芙蒂（c907），兑换货架 = 英克（c928）。
   台词按配音逐句对写（同一句的中文台本），不再用与口播无关的功能提示。
   语音一次只播一条，播完就解锁，不设冷却；只留对白之间的呼吸。 */
const SHOP_KEEPERS={
  free:{
    code:'c907',name:'谢芙蒂',tag:'SUPPLY · 补给柜台',watermark:'SUPPLY',
    idle:'指挥官，补给清单我放在这儿了，随时可以签收。',
    lines:{enter:[1,2,3],buy:[1,2,3],touch:[2,3]},
    say:{
      enter:{1:'你好，这里是中央政府综合电子补给系统。',2:'请慢慢看，指挥官。',3:'在找什么吗？我帮您检索。'},
      buy:{1:'补给发放完成。',2:'结算走电子收据就好。',3:'点数结算完成。'},
      touch:{2:'呃……这个月的加班费是……啊，抱歉，您在叫我吗？',3:'这里是国营卖场，所有商品一律免税。'},
    },
  },
  paid:{
    code:'c928',name:'英克',tag:'EXCHANGE · 兑换柜台',watermark:'EXCHANGE',
    idle:'想换什么跟我说，这里的货架我都熟。',
    lines:{enter:[1,2,3],buy:[1,2,3],touch:[1,2,3]},
    say:{
      enter:{1:'欢迎来到英克商店！',2:'这边这边，哥哥，你要买什么？',3:'慢慢逛吧，有喜欢的就告诉我。'},
      buy:{1:'物品传送完成！',2:'下次在模拟室再见吧。',3:'我偷偷给你打个折。'},
      touch:{1:'别的商店都在卖什么？这边货更全吧？',2:'这些东西我用不上，想拿什么就拿吧。',3:'怎么样，这里的东西也不差吧？'},
    },
  },
};
const SHOP_VOICE_RULES={buyChance:.35,maxLines:12};
const SHOP_VOICE={tab:'free',audio:null,token:0,playCount:0,cursor:{},cache:{},captionTimer:0,warmed:false};
window.NIKKE_SHOP_VOICE=SHOP_VOICE; // 只读调试/测试用句柄

function shopKeeper(counter=SHOP_VOICE.tab){return SHOP_KEEPERS[counter]||SHOP_KEEPERS.free;}
function shopVoiceFile(kind,counter,index){
  const keeper=SHOP_KEEPERS[counter],pool=keeper?.lines?.[kind];
  if(!pool?.length)return '';
  const n=pool[((index%pool.length)+pool.length)%pool.length];
  const group=kind==='enter'?'Shop_Enter':kind==='buy'?'Shop_Buy':'Shop_Touch';
  const tag=kind==='enter'?'Enter':kind==='buy'?'Buy':'Touch';
  const raw=`voice/${group}/${keeper.code}_CON_Shop_${tag}_${n}.m4a`;
  return typeof resolveVoiceClip==='function'?resolveVoiceClip(raw):raw;
}
function shopVoiceLine(kind,counter,index){
  const keeper=shopKeeper(counter),pool=keeper.lines[kind]||[],say=keeper.say?.[kind]||{};
  if(!pool.length)return '';
  return say[pool[((index%pool.length)+pool.length)%pool.length]]||'';
}
function shopVoiceAudio(file){
  if(SHOP_VOICE.cache[file])return SHOP_VOICE.cache[file];
  const audio=new Audio(nikkeAssetUrl(file));
  audio.preload='auto';
  SHOP_VOICE.cache[file]=audio;
  return audio;
}
// 进店前把那几条语音先解码好，避免第一句要等一拍才出声
function shopVoiceWarm(){
  if(SHOP_VOICE.warmed)return;
  SHOP_VOICE.warmed=true;
  Object.keys(SHOP_KEEPERS).forEach(counter=>{
    const keeper=SHOP_KEEPERS[counter];
    Object.keys(keeper.lines).forEach(kind=>{
      for(let i=0;i<keeper.lines[kind].length;i++){
        const file=shopVoiceFile(kind,counter,i);
        if(!file)continue;
        const audio=shopVoiceAudio(file);
        try{audio.load();}catch{}
      }
    });
  });
}
function shopVoiceNextIndex(kind,counter){
  const pool=shopKeeper(counter).lines[kind]||[];
  if(!pool.length)return -1;
  const key=counter+':'+kind,next=(SHOP_VOICE.cursor[key]??0)%pool.length;
  SHOP_VOICE.cursor[key]=next+1;
  return next;
}
function shopKeeperDots(count,active){
  const box=byId('shopInfoDots');if(!box)return;
  if(box.dataset.count!==String(count)){
    box.dataset.count=String(count);
    box.innerHTML='<i></i>'.repeat(count);
  }
  [...box.children].forEach((dot,index)=>dot.classList.toggle('on',index===active));
}
function shopKeeperCaption(text,counter,{index=-1,count=0,duration=0}={}){
  const keeper=shopKeeper(counter),textEl=byId('shopInfoText'),tagEl=byId('shopInfoTag');
  if(tagEl&&tagEl.textContent!==keeper.tag)tagEl.textContent=keeper.tag;
  shopKeeperDots(count||keeper.lines.enter.length,index);
  if(!textEl)return;
  clearInterval(SHOP_VOICE.captionTimer);
  const done=()=>{textEl.textContent=text;};
  if(!text||(typeof motion!=='undefined'&&motion.matches)){done();return;}
  const total=Number.isFinite(duration)&&duration>0?duration:Math.max(1.4,Math.min(8,text.length*.1));
  const step=Math.max(24,Math.min(140,total*1000*.85/Math.max(1,text.length)));
  textEl.textContent='';
  let length=0;
  SHOP_VOICE.captionTimer=setInterval(()=>{
    if(!textEl.isConnected){clearInterval(SHOP_VOICE.captionTimer);return;}
    length++;
    textEl.textContent=text.slice(0,length);
    if(length>=text.length)clearInterval(SHOP_VOICE.captionTimer);
  },step);
}
function shopKeeperIdle(){
  const keeper=shopKeeper();
  shopKeeperCaption(tr(keeper.idle),SHOP_VOICE.tab,{index:-1,count:keeper.lines.enter.length});
}
function shopVoiceStop(){
  SHOP_VOICE.token++;
  const audio=SHOP_VOICE.audio;
  SHOP_VOICE.audio=null;
  if(audio){
    audio.onended=null;audio.onerror=null;
    try{audio.pause();audio.currentTime=0;}catch{}
  }
  byId('shopHero')?.classList.remove('is-speaking');
}
function shopVoicePlay(kind,counter,index){
  const keeper=shopKeeper(counter),pool=keeper.lines[kind]||[];
  if(!pool.length)return false;
  const at=index==null?shopVoiceNextIndex(kind,counter):Math.max(0,Math.min(pool.length-1,index));
  const file=shopVoiceFile(kind,counter,at);
  if(!file)return false;
  shopVoiceStop();
  const token=SHOP_VOICE.token,audio=shopVoiceAudio(file);
  SHOP_VOICE.audio=audio;
  SHOP_VOICE.playCount++;
  byId('shopHero')?.classList.add('is-speaking');
  shopKeeperCaption(tr(shopVoiceLine(kind,counter,at)),counter,{index:at,count:pool.length,duration:audio.duration||0});
  const done=()=>{
    if(token!==SHOP_VOICE.token)return;
    if(SHOP_VOICE.audio===audio)SHOP_VOICE.audio=null;
    byId('shopHero')?.classList.remove('is-speaking');
    try{audio.currentTime=0;}catch{}
    // 播完就停在这句台词上，不切回 idle：文字不再跳一下，下一句来了直接接上
  };
  audio.onended=done;
  audio.onerror=done;
  try{audio.currentTime=0;}catch{}
  audio.play().catch(done);
  return true;
}
function shopVoiceTry(kind,counter=SHOP_VOICE.tab){
  if(!save.sound||document.hidden||screen!=='market')return false;
  if(typeof characterVoice!=='undefined'&&characterVoice)return false;
  if(SHOP_VOICE.playCount>=SHOP_VOICE_RULES.maxLines)return false;
  if(SHOP_VOICE.audio)return false; // 上一条必须播完，播完即可再说
  if(kind==='buy'&&Math.random()>SHOP_VOICE_RULES.buyChance)return false;
  return shopVoicePlay(kind,counter);
}
function shopKeeperTab(tab,{announce=false}={}){
  const next=tab==='paid'?'paid':'free',keeper=SHOP_KEEPERS[next];
  SHOP_VOICE.tab=next;
  const free=byId('marketFree'),paid=byId('marketPaid');
  if(paid)paid.hidden=next!=='paid';
  if(free)free.hidden=next!=='free';
  byId('marketTabs')?.querySelectorAll('[data-market-tab]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.marketTab===next));
  });
  const hero=byId('shopHero');
  if(hero)hero.dataset.shopNpc=next;
  const freeNpc=byId('shopNpcFree'),paidNpc=byId('shopNpcPaid');
  if(freeNpc)freeNpc.hidden=next!=='free';
  if(paidNpc)paidNpc.hidden=next!=='paid';
  const watermark=byId('shopHeroWatermark');
  if(watermark)watermark.textContent=keeper.watermark;
  // 换柜台：新店长直接开口；开不了口（静音/别的语音占着）才退回 idle 文案
  shopVoiceStop();
  if(!announce||!shopVoiceTry('enter',next))shopKeeperIdle();
}
byId('marketTabs')?.addEventListener('click',event=>{
  const button=event.target.closest('[data-market-tab]');
  if(!button||opening||chestBusy)return;
  const next=button.dataset.marketTab;
  if(next===SHOP_VOICE.tab)return;
  sfx('tick');
  shopKeeperTab(next,{announce:true});
});
byId('shopHeroNpcBtn')?.addEventListener('click',()=>{
  if(opening||chestBusy)return;
  shopVoiceTry('touch',SHOP_VOICE.tab);
});
byId('shopInfoBox')?.addEventListener('click',()=>{
  if(opening||chestBusy)return;
  shopVoiceTry('touch',SHOP_VOICE.tab);
});
function marketState(now=marketNow()){
  if(!rankedApi)return settleMarketState(now);
  if(!marketUnlocked())return null;
  if(!save.market||save.market.hour<shelfSlot(now))rankedPlay?.syncMarket();
  return save.market;
}
function freeMarketState(now=marketNow()){
  if(!rankedApi)return settleFreeMarketState(now);
  if(!marketUnlocked())return null;
  if(!save.freeMarket||freeMarketShelfEndsAt(save.freeMarket)<=now)rankedPlay?.syncMarket();
  return save.freeMarket;
}

function updateMarketDot(){
  const now=marketNow(),state=freeMarketState(now),button=byId('marketButton');
  let badge=button.querySelector('.entry-badge');
  if(!badge){
    badge=document.createElement('i');
    badge.className='entry-badge';
    button.querySelector('.entry-icon').appendChild(badge);
  }
  const free=state?state.offers.length-state.claimed.length+
    Number(freeMarketBaseLeft(state,now)===0)+Number(save.level.lv>=freeMarketGoldNeed(state)):0;
  if(badge.textContent!==String(free))badge.textContent=String(free);
  badge.hidden=!free;
  button.classList.toggle('nudge',free>0);
  if(screen==='home'&&!hasPack())renderEmptyPackStatus(state,now,free);
  else updateQuickSupplyButton(state,free);
  return free;
}

function marketNodes(){
  const marketBar=byId('marketBar')??byId('marketTimer').parentElement;
  let wallet=byId('marketWallet'),status=byId('marketStatus');
  if(!wallet){
    wallet=document.createElement('p');
    wallet.id='marketWallet';
    wallet.className='market-wallet';
    marketBar.prepend(wallet);
  }
  if(!status){
    status=document.createElement('p');
    status.id='marketStatus';
    status.className='market-status';
    status.setAttribute('role','status');
    status.hidden=true;
    const anchor=marketBar.closest('.market-section-heading')||marketBar;
    anchor.after(status);
  }
  return {wallet,status};
}

function setMarketStatus(message,free=false){
  const status=free?byId('freeMarketStatus'):marketNodes().status;
  status.hidden=!message;
  status.textContent=message;
}

function marketText(element,text){
  if(element.textContent!==text)element.textContent=text;
}

function marketCountdown(ms){
  const seconds=Math.ceil(Math.max(0,ms)/1000);
  return [Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60]
    .map(value=>String(value).padStart(2,'0')).join(':');
}

function marketTimerText(timer,label,ms){
  const text=tr(label)+' ',countdown=marketCountdown(ms),signature=text+countdown;
  if(timer.dataset.countdown===signature)return;
  timer.dataset.countdown=signature;
  timer.replaceChildren(text,document.createElement('b'));
  timer.lastChild.textContent=countdown;
}

function renderFreeMarketSpecial(id,kind,key,title,timerText,available,state){
  const card=byId(id);
  if(card.dataset.pack!==key){
    const old=card.querySelector('canvas');
    if(old)unmountMiniPack(old);
    card.dataset.pack=key;
    card.innerHTML=`<div class="offer-pack"><canvas aria-hidden="true"></canvas></div>
      <div class="free-side"><h4 class="offer-name"></h4><p class="offer-details"></p>
      <p class="market-timer"></p><button type="button" class="claim" data-free-claim="${kind}"></button></div>`;
    mountMiniPack(card.querySelector('canvas'),key,kind==='base'?1.1:.4,kind==='base'?.05:-.05);
  }
  marketText(card.querySelector('.offer-name'),title);
  marketText(card.querySelector('.offer-details'),tr(packKind(key).name)+' · '+tr(packCards(key)+'张'));
  const timer=card.querySelector('.market-timer'),button=card.querySelector('button');
  timer.hidden=!timerText;
  marketText(timer,timerText);
  card.classList.toggle(kind==='base'?'taken':'locked',!available);
  button.dataset.freeOfferId=freeMarketOfferId(state,kind);
  button.disabled=!available;
  const action=tr(kind==='base'&&!available?'已领取':'免费领取');
  marketText(button,action);
  button.setAttribute('aria-label',action+' · '+title);
}

function freeShelfMarkup(key,index){
  const size=packCards(key),group=marketGroup(key);
  const variant=group==='theme'?'shelf-gold':group==='category'?'shelf-blue':'shelf-normal';
  return `<article class="offer ${variant}" style="--i:${index}" tabindex="-1">
    <div class="offer-pack"><canvas data-mini="${safe(key)}" aria-hidden="true"></canvas></div>
    <div class="offer-copy"><div class="offer-name">${safe(packKind(key).name)}</div><div class="offer-details">${size}张</div></div>
    <button type="button" class="claim" data-free-claim="shelf" data-index="${index}"></button>
  </article>`;
}

function renderFreeMarket(state,now){
  const panel=byId('marketFree');
  panel.hidden=!state||SHOP_VOICE.tab!=='free';
  if(!state)return;
  const left=freeMarketBaseLeft(state,now),level=freeMarketGoldNeed(state);
  renderFreeMarketSpecial('baseOffer','base','base:1',tr('基础补给')+' ×'+freeMarketBaseCount(state),
    left?tr('下次免费补给')+' '+marketCountdown(left):'',!left,state);
  renderFreeMarketSpecial('goldOffer','gold',freeMarketGoldPack(level),tr('高级卡包'),
    tr(number(level)+'级可免费领取'),save.level.lv>=level,state);
  marketTimerText(byId('freeMarketTimer'),'货架重置',freeMarketShelfEndsAt(state)-now);
  const grid=byId('freeMarketGrid');
  const freeSig=`${state.slot}:${LANG}:${state.offers.join(',')}`;
  if(grid.dataset.slot!==freeSig){
    grid.querySelectorAll('canvas').forEach(unmountMiniPack);
    grid.dataset.slot=freeSig;
    grid.innerHTML=state.offers.map(freeShelfMarkup).join('');
    grid.querySelectorAll('canvas').forEach((canvas,index)=>
      mountMiniPack(canvas,canvas.dataset.mini,index*1.3,index%2?.06:-.06));
  }
  for(const [index,card] of [...grid.children].entries()){
    const claimed=state.claimed.includes(index),button=card.querySelector('button');
    card.classList.toggle('taken',claimed);
    button.disabled=claimed;
    button.dataset.freeOfferId=freeMarketOfferId(state,'shelf',index);
    const key=state.offers[index],action=tr(claimed?'已领取':'免费领取');
    marketText(button,action);
    button.setAttribute('aria-label',action+' · '+tr(packKind(key).name)+' · '+tr(packCards(key)+'张'));
  }
}

function marketOfferMarkup(market,index){
  const offer=market.offers[index],price=marketPrice(offer);
  let preview,details,name,variant,packClass='',packStyle='';
  if(offer.type==='card'){
    const card=cardByUid.get(offer.key),art=artworkById.get(card.artworkId);
    const finish=nikkeFinishMeta(card.finishCode);
    const tierLabel=CARD_RARITIES[nikkeCardTier(card)]?.label??RARITIES[card.tier].key;
    const isPortrait=art.family==='portrait',artUrl=art.file?nikkeAssetUrl(art.file):'';
    name=art.row.name;
    variant='offer-card shelf-gold';
    if(isPortrait){packClass=' portrait-tile';packStyle=` style="--nikke-accent:${nikkeElementAccent(art.row)}"`;}
    preview=artUrl
      ?(isPortrait?nikkePortraitRibbonMarkup(artUrl):'')+nikkePictureMarkup(artUrl,src=>`<img class="offer-card-image" src="${safe(src)}" alt="" data-card-image decoding="async">`)
      :'';
    details=`<span class="offer-card-meta">${safe(tierLabel)} · ${safe(localizedFinishName(finish))}</span>`;
  }else{
    const size=packCards(offer.key);
    name=packKind(offer.key).name;
    variant=packType(offer.key)==='ssr_plus'
      ?'shelf-gold shelf-ssrplus'
      :(marketGroup(offer.key)==='theme'?'shelf-gold':'shelf-'+shelfOf(offer.key));
    preview=`<canvas data-mini="${safe(offer.key)}" aria-hidden="true"></canvas>`;
    details=`<span>${size} 张</span>`;
  }
  const copy=offer.type==='card'
    ?`<div class="offer-name" title="${safe(name)}">${safe(name)}</div><div class="offer-details">${details}</div>`
    :`<div class="offer-copy"><div class="offer-name" title="${safe(name)}">${safe(name)}</div><div class="offer-details">${details}</div></div>`;
  const newBadge=offer.type==='card'&&!save.keys.includes(offer.key)
    ?'<span class="offer-new-badge">NEW</span>'
    :(offer.type==='pack'&&packType(offer.key)==='ssr_plus'?'<span class="offer-new-badge offer-ssrplus-badge">SSR+</span>':'');
  return `<article class="offer ${variant}" data-offer-id="${marketOfferId(market,index)}" data-offer-key="${safe(offer.key)}" data-offer-lang="${LANG}" style="--i:${index}" tabindex="-1">
    ${newBadge}<div class="offer-pack${packClass}"${packStyle}>${preview}</div>${copy}
    <button type="button" class="claim offer-price" data-buy="${index}" aria-label="${safe('购买 '+name+' '+price+' 兑换券')}">购买 ${walletMarkup(price)}</button>
  </article>`;
}

function renderMarketSlot(grid,market,index){
  const old=grid.children[index];
  if(old){
    const canvas=old.querySelector('canvas');
    if(canvas)unmountMiniPack(canvas);
    old.insertAdjacentHTML('afterend',marketOfferMarkup(market,index));
    old.remove();
  }else grid.insertAdjacentHTML('beforeend',marketOfferMarkup(market,index));
  const canvas=grid.children[index].querySelector('canvas');
  if(canvas)mountMiniPack(canvas,canvas.dataset.mini,index*1.3,index%2?.06:-.06);
}

const marketArmTimers=new WeakMap();
function clearMarketArming(scope=document){
  scope.querySelectorAll('.is-armed').forEach(el=>{
    el.classList.remove('is-armed');
    delete el.dataset.armedUntil;
    const t=marketArmTimers.get(el);
    if(t){clearTimeout(t);marketArmTimers.delete(el);}
  });
}
function armMarketConfirm(button,price,statusKey='再次点击确认兑换'){
  const until=Number(button.dataset.armedUntil||0);
  if(button.classList.contains('is-armed')&&performance.now()<until){
    clearMarketArming(document);
    return true;
  }
  clearMarketArming(document);
  button.classList.add('is-armed');
  button.dataset.armedUntil=String(performance.now()+3500);
  button.innerHTML=`${safe(tr('确认兑换'))} ${walletMarkup(price)}`;
  setMarketStatus(tr(statusKey));
  const timer=setTimeout(()=>{
    if(!button.classList.contains('is-armed'))return;
    button.classList.remove('is-armed');
    delete button.dataset.armedUntil;
    marketArmTimers.delete(button);
    if(screen==='market')tickMarket();
  },3500);
  marketArmTimers.set(button,timer);
  return false;
}
function renderTargetedRecruit(){
  const box=byId('targetedRecruit'),desc=byId('targetedRecruitDesc'),btn=byId('targetedRecruitButton');
  if(!box||!desc||!btn)return;
  if(!marketUnlocked()){box.hidden=true;return;}
  box.hidden=false;
  const title=byId('targetedRecruitTitle');
  if(title)title.textContent=tr('高阶未收录档案征集');
  const pool=targetedSsrPlusPool();
  if(!pool.cards.length){
    clearMarketArming(box);
    desc.textContent=tr('所有高阶 SSR / UR 档案已全部收录');
    btn.disabled=true;
    btn.innerHTML=safe(tr('已全部收录'));
    btn.title='';
    return;
  }
  desc.textContent=pool.mode==='artwork'
    ?`${tr('必得 1 张尚未收录的 SSR 或 UR 级档案')} · ${tr('剩余')} ${number(pool.uniqueArtCount)}`
    :`${tr('必得 1 张尚未收录的高阶闪箔')} · ${tr('剩余')} ${number(pool.cards.length)}`;
  const short=save.wallet<TARGETED_SSR_PLUS_COST;
  btn.disabled=short;
  const armed=btn.classList.contains('is-armed')&&performance.now()<Number(btn.dataset.armedUntil||0);
  if(!armed){
    btn.classList.remove('is-armed');
    delete btn.dataset.armedUntil;
    btn.innerHTML=`${safe(tr('定向征集'))} ${walletMarkup(TARGETED_SSR_PLUS_COST)}`;
  }
  btn.title=short?tr('兑换券不足'):'';
}

function refreshMarketBalance(grid,market){
  const {wallet}=marketNodes(),balance=String(save.wallet);
  if(wallet.dataset.balance!==balance){
    wallet.dataset.balance=balance;
    wallet.innerHTML=walletMarkup(save.wallet);
  }
  wallet.title=tr('兑换券余额');
  wallet.setAttribute('aria-label',`${tr('兑换券余额')} ${number(save.wallet)}`);
  grid.querySelectorAll('[data-buy]').forEach(button=>{
    const i=Number(button.dataset.buy);
    const short=save.wallet<marketPrice(market.offers[i]);
    button.disabled=short||performance.now()<marketBuyAfter[i];
    button.title=short?tr('兑换券不足'):'';
  });
  const refresh=byId('marketRefresh');
  if(refresh){
    const label=tr('换一批'),disabled=save.wallet<MARKET_REFRESH_COST;
    const sig=`${LANG}:${MARKET_REFRESH_COST}`;
    if(refresh.dataset.sig!==sig){
      refresh.dataset.sig=sig;
      refresh.innerHTML=`<span>${safe(label)}</span> ${walletMarkup(MARKET_REFRESH_COST)}`;
    }
    refresh.disabled=disabled;
    refresh.title=disabled?tr('兑换券不足'):'';
    refresh.setAttribute('aria-label',`${label} · ${MARKET_REFRESH_COST} ${tr('兑换券')}`);
  }
  renderTargetedRecruit();
}

function renderMarket(state=marketState(),now=marketNow()){
  renderFreeMarket(freeMarketState(now),now);
  const paidPanel=byId('marketPaid');
  if(paidPanel)paidPanel.hidden=!state||SHOP_VOICE.tab!=='paid';
  const grid=byId('marketGrid');
  if(!state){
    grid.querySelectorAll('canvas').forEach(unmountMiniPack);
    grid.replaceChildren();
    renderTargetedRecruit();
    setMarketStatus(marketUnlocked()?'无法保存货架，请重试':'达到 2 级后开放商店');
    return;
  }
  for(let i=0;i<state.offers.length;i++){
    if(grid.children[i]?.dataset.offerId!==marketOfferId(state,i)||grid.children[i]?.dataset.offerKey!==state.offers[i].key||grid.children[i]?.dataset.offerLang!==LANG)renderMarketSlot(grid,state,i);
  }
  refreshMarketBalance(grid,state);
}

function tickMarket(){
  const now=marketNow(),state=marketState(now);
  renderMarket(state,now);
  if(!state)return;
  marketTimerText(byId('marketTimer'),'整点换货',(state.hour+1)*SHELF_INTERVAL-now);
}

let marketTimer=0;
function showMarket(silent=false){
  if(opening||chestBusy||screen==='market'||!marketUnlocked())return;
  if(!silent)sfx('nav');
  setMarketStatus('');
  setMarketStatus('',true);
  tickMarket();
  show('market');
  if(updateMarketDot())mainViewport.scrollTop=0;
  shopVoiceWarm();
  SHOP_VOICE.playCount=0; // 每次进店重新给足台词额度
  shopKeeperTab('free',{announce:true});
  clearInterval(marketTimer);
  marketTimer=setInterval(()=>{if(screen==='market')tickMarket();else clearInterval(marketTimer);},1000);
}
function returnToMarket(){
  endCeremony();
  revealQueue=[];
  renderCardStack(0);
  showMarket(true);
}

async function claimFreeMarketButton(button){
  const kind=button.dataset.freeClaim,card=button.closest('.offer'),hadFocus=document.activeElement===button;
  const offerId=button.dataset.freeOfferId,index=Number(button.dataset.index);
  setMarketStatus('',true);
  const result=rankedApi
    ? (await rankedPlay.action({type:'claim',kind,offerId,index}))?.result??'storage'
    : claimFreeMarketOffer(kind,offerId,index);
  if(result==='claimed'){
    const rect=card.querySelector('.offer-pack').getBoundingClientRect();
    if(!motion.matches)floatDots(rect.x+rect.width/2,rect.y+rect.height/2,kind==='gold'?3:0,20,rect.width*.4);
    sfx(kind==='gold'?'advancedPack':'shopPurchase');
    syncCurrentPack();
    counters();
    shopVoiceTry('buy','free');
  }else{
    const statuses={stale:'商品已更换',full:'卡包库存已满',storage:'保存失败，请重试'};
    setMarketStatus(statuses[result],true);
  }
  tickMarket();
  updateMarketDot();
  if(hadFocus&&(button.disabled||!button.isConnected)&&card.isConnected)card.focus({preventScroll:true});
}

byId('marketRefresh')?.addEventListener('click',async()=>{
  if(opening||chestBusy)return;
  const button=byId('marketRefresh');
  if(button.disabled)return;
  setMarketStatus('');
  const result=rankedApi
    ?(await rankedPlay.action({type:'refresh'}))?.result??'storage'
    :refreshMarketShelf();
  if(result==='refreshed'){
    sfx('flip');
    counters();
  }else{
    const statuses={stale:'商品已更换',funds:'兑换券不足',storage:'保存失败，请重试'};
    setMarketStatus(statuses[result]);
  }
  tickMarket();
  updateMarketDot();
});
byId('targetedRecruitButton')?.addEventListener('click',async()=>{
  if(opening||chestBusy)return;
  const btn=byId('targetedRecruitButton');
  if(!btn||btn.disabled)return;
  if(!armMarketConfirm(btn,TARGETED_SSR_PLUS_COST,'再次点击确认定向征集'))return;
  setMarketStatus('');
  const res=rankedApi
    ?(await rankedPlay.action({type:'targetedSsr'}))??{result:'storage'}
    :buyTargetedSsrPlus();
  if(res.result==='bought'){
    const picked=rankedApi?cardByUid.get(res.cardKey):res.card;
    counters();
    tickMarket();
    updateMarketDot();
    if(picked){
      renderPerson(picked,'market',true);
    }else if(trophyReady){
      checkTrophies();
    }
  }else{
    const statuses={funds:'兑换券不足',complete:'所有高阶 SSR / UR 档案已全部收录',storage:'保存失败，扣款已撤回'};
    setMarketStatus(tr(statuses[res.result]||'无法完成定向征集'));
    tickMarket();
  }
});
byId('marketButton').addEventListener('click',()=>showMarket());
byId('marketView').addEventListener('keydown',event=>{
  if(event.repeat&&event.target.closest('[data-buy],[data-free-claim]')&&(event.key==='Enter'||event.key===' '))event.preventDefault();
});
byId('marketView').addEventListener('click',async event=>{
  const free=event.target.closest('[data-free-claim]');
  if(free){
    if(!free.disabled)claimFreeMarketButton(free);
    return;
  }
  const button=event.target.closest('[data-buy]');
  if(!button){
    if(!event.target.closest('#targetedRecruitButton'))clearMarketArming(byId('marketView'));
    return;
  }
  if(button.disabled)return;
  const slot=button.closest('[data-offer-id]'),index=Number(button.dataset.buy);
  if(!slot||performance.now()<marketBuyAfter[index])return;
  const hasFocus=document.activeElement===button;
  const offerId=slot.dataset.offerId;
  const boughtOffer=marketState()?.offers[index];
  setMarketStatus('');
  const result=rankedApi
    ? (await rankedPlay.action({type:'buy',index,offerId}))?.result??'storage'
    : buyMarketOffer(index,offerId);
  let revealedFromMarket=false;
  if(result==='bought'){
    marketBuyAfter[index]=performance.now()+MARKET_BUY_PAUSE;
    const boughtCard=boughtOffer?.type==='card'?cardByUid.get(boughtOffer.key):null;
    const boughtTier=boughtCard?nikkeCardTier(boughtCard):0;
    syncCurrentPack();
    counters();
    if(boughtCard&&boughtTier>=2){
      revealedFromMarket=true;
      renderPerson(boughtCard,'market',true);
    }else{
      const rect=slot.querySelector('.offer-pack').getBoundingClientRect();
      if(!motion.matches)floatDots(rect.x+rect.width/2,rect.y+rect.height/2,0,20,rect.width*.4);
      sfx('shopPurchase');
      shopVoiceTry('buy','paid');
      if(trophyReady)checkTrophies();
    }
    setTimeout(()=>{if(screen==='market')tickMarket();},MARKET_BUY_PAUSE+20);
  }else{
    const statuses={stale:'商品已更换',funds:'兑换券不足',full:'卡包库存已满',storage:'保存失败，扣款已撤回'};
    setMarketStatus(statuses[result]);
  }
  tickMarket();
  updateMarketDot();
  if(!revealedFromMarket&&hasFocus&&document.activeElement!==button)byId('marketGrid').children[index]?.focus({preventScroll:true});
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(typeof shopVoiceStop==='function')shopVoiceStop();return;}
  if(screen==='market')tickMarket();
  else if(screen==='home')updateMarketDot();
});
setInterval(()=>{if(screen==='home')updateMarketDot();},1000);
/* ---------- pack tray: the other packs wait in a shallow groove under the pack ---------- */
const tray=byId('tray'),trayWrap=byId('trayWrap');
var chestIncoming={}; // packs out of a chest that are still in the air
const shownCount=key=>Math.max(0,(save.packs[key]??0)-(chestIncoming[key]??0));
const packCountLabel=key=>'×'+shownCount(key);
function renderTray(){
  const others=ownedPacks().filter(key=>key!==save.currentPack),wanted=new Set(others);
  const existing=new Map([...tray.children].map(slot=>[slot.dataset.pack,slot]));
  let added=false;
  trayWrap.hidden=false;trayWrap.classList.toggle('tray-none',!others.length);
  // A removed pack is the only canvas we discard. Existing canvases keep their GPU-rendered pixels.
  for(const [key,slot] of existing){if(wanted.has(key))continue;
    const canvas=slot.querySelector('canvas');unmountMiniPack(canvas);slot.remove();existing.delete(key);
  }
  for(let i=0;i<others.length;i++){
    const key=others[i];let slot=existing.get(key);
    if(!slot){
      slot=document.createElement('button');slot.type='button';slot.className='tray-pack tray-new';slot.setAttribute('role','listitem');slot.dataset.pack=key;
      slot.setAttribute('aria-label',packKind(key).name+' '+packCards(key)+'张');
      slot.innerHTML=`<span class="tray-art"><canvas data-mini="${key}" aria-hidden="true"></canvas></span><b class="tray-count"></b>`;
      // Existing slots never restart their entrance. New ones keep the original animation.
      slot.addEventListener('animationend',e=>{if(e.target===slot&&e.animationName==='tray-pack-in')slot.classList.remove('tray-new');});
      slot.addEventListener('animationend',e=>{if(e.target===slot&&e.animationName==='tray-landed')slot.classList.remove('landed');});
      tray.insertBefore(slot,tray.children[i]||null);
      mountMiniPack(slot.querySelector('canvas'),key,i*1.7,i%2?.07:-.07);added=true;
    }else if(tray.children[i]!==slot){tray.insertBefore(slot,tray.children[i]||null);}
    if(slot.style.getPropertyValue('--i')!==String(i))slot.style.setProperty('--i',i);
    const count=slot.querySelector('.tray-count'),label=packCountLabel(key),visibility=shownCount(key)?'':'hidden';
    if(count.textContent!==label)count.textContent=label;
    if(slot.style.visibility!==visibility)slot.style.visibility=visibility;
  }
  // No warming/texture upload/thumbnail reconstruction just because the player returns home.
  if(added)warmPackLabels(ownedPacks());
  renderPile();kickMini();updateTrayEdges();
}
function updateTrayEdges(){
  if(!tray)return;
  const max=tray.scrollWidth-tray.clientWidth;
  tray.classList.toggle('more-left',tray.scrollLeft>4);
  tray.classList.toggle('more-right',max-tray.scrollLeft>4);
}
tray.addEventListener('scroll',updateTrayEdges,{passive:true});
addEventListener('resize',updateTrayEdges,{passive:true});
let binderVisited=false;
function updateQuickSupplyButton(state,available){
  const quick=byId('quickSupplyButton');
  const binderBtn=byId('binderButton');
  if(!quick)return;
  const total=shownCount(save.currentPack);
  if(total>=1){
    quick.hidden=true;
    binderBtn?.classList.remove('nudge');
    return;
  }
  if(available>0){
    quick.hidden=false;
    quick.dataset.quickAction='claim';
    quick.textContent=tr('一键领取补给');
    binderBtn?.classList.remove('nudge');
    return;
  }
  if(!binderVisited&&(save.keys?.length||0)>0){
    quick.hidden=false;
    quick.dataset.quickAction='binder';
    quick.textContent=tr('等待期间 · 翻看图鉴');
    binderBtn?.classList.add('nudge');
    return;
  }
  binderBtn?.classList.remove('nudge');
  if(marketUnlocked()&&save.wallet>=6){
    quick.hidden=false;
    quick.dataset.quickAction='market';
    quick.textContent=tr('前往商店');
    return;
  }
  quick.hidden=true;
}
// how many of the floating pack are left, shown beside it
function renderEmptyPackStatus(state,now,available){
  const status=byId('openPackSummary');
  if(!state)marketText(status,tr('暂无卡包'));
  else if(available)marketText(status,tr('暂无卡包')+' · '+tr('免费补给可领取'));
  else{
    const left=Math.min(freeMarketBaseLeft(state,now),freeMarketShelfEndsAt(state)-now);
    marketText(status,tr('暂无卡包')+' · '+tr('下次免费补给')+' '+marketCountdown(left));
  }
  updateQuickSupplyButton(state,available);
}
function renderPile(){
  const key=save.currentPack,total=shownCount(key),chip=byId('pileCount');
  chip.hidden=false;if(chip.textContent!=='×'+total)chip.textContent='×'+total;stage.classList.toggle('no-packs',total<1);
  const status=byId('openPackSummary');
  status.textContent=total?[tr(packKind(key).name),tr(packCards(key)+'张'),tr('库存')+' '+number(total)].join(' · '):tr('暂无卡包');
  byId('openPackButton').disabled=total<1;
  const stageToggleUnlocked=(save.draws||0)>=5||save.starterUrSeen===true;
  const batchUnlocked=(save.level?.lv??1)>=BATCH_OPEN_UNLOCK_LV;
  const batch=byId('openBatchButton');
  const canBatch=batchUnlocked&&total>=2&&packCards(key)===1;
  if(batch){
    batch.hidden=!canBatch;
    if(canBatch){
      const n=Math.min(5,total);
      batch.textContent=tr('连开')+' ×'+n;
      batch.disabled=opening||swapping||!!grip;
    }
  }
  const modeBtn=byId('batchModeToggle');
  if(modeBtn){
    const showMode=total>=1&&((stageToggleUnlocked&&packCards(key)===5)||canBatch);
    modeBtn.hidden=!showMode;
    if(showMode){
      const stageOn=save.batchStageMode!==false;
      modeBtn.setAttribute('aria-pressed',String(stageOn));
      modeBtn.textContent=tr(stageOn?'快速':'逐张');
      modeBtn.title=tr(stageOn?'切换为逐张揭示':'切换为快速总览');
    }
  }
  if(typeof renderPityLine==='function')renderPityLine();
  if(total<1){
    const now=marketNow(),state=freeMarketState(now);
    const free=state?state.offers.length-state.claimed.length+
      Number(freeMarketBaseLeft(state,now)===0)+Number(save.level.lv>=freeMarketGoldNeed(state)):0;
    renderEmptyPackStatus(state,now,free);
  }else{
    updateQuickSupplyButton(null,0);
  }
}
byId('quickSupplyButton')?.addEventListener('click',async()=>{
  if(opening||chestBusy||swapping)return;
  const button=byId('quickSupplyButton');
  if(button.dataset.quickAction==='binder'){sfx('nav');showBinder();return;}
  if(button.dataset.quickAction==='market'){sfx('nav');showMarket();return;}
  const now=marketNow(),state=freeMarketState(now);
  if(!state)return;
  let claimedAny=false;
  const tryClaim=async(kind,index)=>{
    const current=freeMarketState(marketNow());
    if(!current)return false;
    const id=freeMarketOfferId(current,kind,index);
    const res=rankedApi
      ?(await rankedPlay.action({type:'claim',kind,offerId:id,index}))?.result
      :claimFreeMarketOffer(kind,id,index);
    return res==='claimed';
  };
  if(freeMarketBaseLeft(state,now)===0)claimedAny=await tryClaim('base',null)||claimedAny;
  if(save.level.lv>=freeMarketGoldNeed(state))claimedAny=await tryClaim('gold',null)||claimedAny;
  for(let i=0;i<state.offers.length;i++){
    if(!state.claimed.includes(i))claimedAny=await tryClaim('shelf',i)||claimedAny;
  }
  if(claimedAny){
    sfx('shopPurchase');
    syncCurrentPack();
    counters();
    updateMarketDot();
  }else{
    showMarket();
  }
});
byId('openPackButton').addEventListener('click',()=>pouch.click());
byId('batchModeToggle')?.addEventListener('click',()=>{
  if(opening||swapping)return;
  sfx('tick');
  const next=save.batchStageMode===false;
  if(rankedApi)save.batchStageMode=next;
  else commitSave(()=>{save.batchStageMode=next;});
  renderPile();
});
function renderPityLine(){
  const line=byId('pityStatusLine'),textEl=byId('pityStatusText'),wishBtn=byId('wishlistButton');
  if(!line||!textEl)return;
  const lv=save.level?.lv??1;
  textEl.textContent='';
  textEl.hidden=true;
  if(wishBtn){
    const showWish=marketUnlocked();
    wishBtn.hidden=!showWish;
    line.hidden=!showWish;
    if(showWish){
      const code=save.corpWishlist||'';
      const corp=code?NIKKE_CORPORATION_OPTIONS.find(c=>c.code===code):null;
      const corpName=corp?tr(corp.name):tr('均衡');
      wishBtn.classList.toggle('is-active',!!code);
      wishBtn.textContent=code?`${tr('企业倾向')}: ${corpName} 60%`:`${tr('企业倾向')}: ${corpName}`;
    }
  }
}
byId('wishlistButton')?.addEventListener('click',()=>{
  if(!marketUnlocked())return;
  sfx('nav');
  const current=save.corpWishlist||'';
  const items=[{code:'',name:'均衡（不设倾向）',logo:''},...NIKKE_CORPORATION_OPTIONS.filter(c=>WISHLIST_CORPS.includes(c.code))];
  openDialog('企业倾向愿望单',`<p class="wishlist-desc">${safe(tr('设定倾向企业后，卡包开出的 SSR / UR 档案将有 60% 概率优先出自所选企业（仅限包含该企业卡池）。'))}</p>
    <div class="wishlist-grid">${items.map(item=>{
      const active=current===item.code;
      const logo=item.logo?`<img src="${safe(nikkeAssetUrl(item.logo))}" alt="" decoding="async">`:`<span class="wishlist-bal">★</span>`;
      return `<button type="button" class="wishlist-option${active?' is-selected':''}" data-pick-wishlist="${safe(item.code)}">
        <span class="wishlist-icon">${logo}</span>
        <span class="wishlist-label">${safe(tr(item.name))}</span>
        <span class="wishlist-rate">${safe(item.code?tr('60% 倾斜'):tr('均衡权重'))}</span>
      </button>`;
    }).join('')}</div>`);
});
function syncCurrentPack(){
  if(!save.packs[save.currentPack]){const next=ownedPacks()[0]??'base:1';if(next!==save.currentPack){save.currentPack=next;storeSave();}} // the next pack in the tray takes the empty spot
  if(pack3d.packKey!==save.currentPack){pack3d.packKey=save.currentPack;paintPackTextures();wakePack();}
  renderTray();
}
let swapping=false;
let trayDrag=null,traySuppressClickUntil=0;
tray.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.pointerType==='touch')return;
  if(tray.scrollWidth<=tray.clientWidth+2)return;
  trayDrag={id:event.pointerId,startX:event.clientX,startScroll:tray.scrollLeft,moved:false};
});
tray.addEventListener('pointermove',event=>{
  if(!trayDrag||event.pointerId!==trayDrag.id)return;
  const dx=event.clientX-trayDrag.startX;
  if(!trayDrag.moved&&Math.abs(dx)>=6){
    trayDrag.moved=true;
    tray.classList.add('is-dragging');
    try{tray.setPointerCapture(event.pointerId);}catch{}
  }
  if(trayDrag.moved){
    tray.scrollLeft=trayDrag.startScroll-dx;
    event.preventDefault();
  }
});
function endTrayDrag(event){
  if(!trayDrag||event.pointerId!==trayDrag.id)return;
  const moved=trayDrag.moved;
  trayDrag=null;
  tray.classList.remove('is-dragging');
  try{if(tray.hasPointerCapture?.(event.pointerId))tray.releasePointerCapture(event.pointerId);}catch{}
  if(moved)traySuppressClickUntil=performance.now()+280;
}
tray.addEventListener('pointerup',endTrayDrag);
tray.addEventListener('pointercancel',endTrayDrag);
tray.addEventListener('wheel',event=>{
  if(tray.scrollWidth<=tray.clientWidth+2)return;
  const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
  if(!delta)return;
  tray.scrollLeft+=delta;
  event.preventDefault();
},{passive:false});
tray.addEventListener('click',event=>{
  if(performance.now()<traySuppressClickUntil){event.preventDefault();event.stopPropagation();return;}
  const item=event.target.closest('[data-pack]');
  if(!item||swapping||opening||grip||progress>0)return;
  const key=item.dataset.pack,old=save.currentPack,trayCanvas=item.querySelector('canvas');
  swapping=true;sfx('flip');
  try{
  const fromMini=[...miniPack.items].find(m=>m.canvas===trayCanvas)||{phase:0,roll:0},trayRect=trayCanvas.getBoundingClientRect();
  // state changes now; the pictures follow when the flight lands
  save.currentPack=key;storeSave();
  const reveal=()=>{stage.classList.remove('swapping');trayCanvas.style.visibility='';swapping=false;};
  // the clicked slot becomes the outgoing pack, in place, so nothing else in the tray moves
  item.dataset.pack=old;trayCanvas.dataset.mini=old;
  item.querySelector('.tray-count').textContent=packCountLabel(old);
  item.setAttribute('aria-label',packKind(old).name+' '+packCards(old)+'张');
  if(fromMini.canvas){fromMini.key=old;fromMini.drawnAt=null;kickMini();}
  pack3d.packKey=key;paintPackTextures();wakePack();renderPile();
  const toMini=fromMini;
  const ok=!motion.matches&&pack3d.ok&&runPackSwap({outKey:old,inKey:key,bigCanvas:pack3d.canvas,trayCanvas,trayRect,fromMini:{...fromMini},toMini,
    onStart:()=>{stage.classList.add('swapping');trayCanvas.style.visibility='hidden';},onEnd:reveal});
  if(!ok)reveal();
  }catch(e){console.warn('Pack selection interrupted',e);swap3d.finish?.();swapping=false;stage.classList.remove('swapping');trayCanvas.style.visibility='';try{syncCurrentPack();}catch{}}
});
syncCurrentPack();updateMarketDot();
