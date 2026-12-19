/* ---------- interface ---------- */
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const CARD_RARITIES=[...RARITIES.map(({key})=>({key,label:key})),{key:'URP',label:'UR+'}];
function cardGrade(card){
  const {key:grade,label}=CARD_RARITIES[nikkeCardTier(card)];
  return `<span class="rarity card-grade ${grade}" aria-label="${tr('综合稀有度')} ${label}">${label}</span>`;
}
const serial=p=>`<span class="serial">${safe(p.nikkeCode||'NIKKE')}</span>`;
const views={home:byId('homeView'),result:byId('resultView'),binder:byId('binderView'),market:byId('marketView'),trophy:byId('trophyView')};
const stage=byId('stage'),pouch=byId('pouch'),card=byId('nikkeCard'),cardStage=byId('cardStage'),dialog=byId('dialog'),packWrap=byId('packWrap');
const cardSideButton=byId('cardSideButton');
let cardHoloEffect=null;
function resetCardMouseTilt(){
  card.classList.remove('mouse-tilting');
  card.style.removeProperty('--card-mouse-x');
  card.style.removeProperty('--card-mouse-y');
}
function clearCardHolo(){
  if(cardHoloEffect){cardHoloEffect.destroy();cardHoloEffect=null;}
  card.classList.remove('tilting');card.style.removeProperty('--mx');
  resetCardMouseTilt();
}
card.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||motion.matches||screen!=='result'||cardSideButton.hidden||dialog.open||cardStage.classList.contains('advancing'))return;
  const rect=card.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const x=clamp((event.clientX-rect.left)/rect.width*2-1,-1,1);
  const y=clamp((event.clientY-rect.top)/rect.height*2-1,-1,1);
  card.classList.add('mouse-tilting');
  card.style.setProperty('--card-mouse-x',`${(-y*7).toFixed(2)}deg`);
  card.style.setProperty('--card-mouse-y',`${(x*10).toFixed(2)}deg`);
});
card.addEventListener('pointerleave',resetCardMouseTilt);
card.addEventListener('pointercancel',resetCardMouseTilt);
function setupCardHolo(finish,showcase){
  if(motion.matches||typeof window.NikkeHoloCards?.attachHoloCard!=='function')return;
  const target=card.querySelector('.nikke-face');if(!target)return;
  const interactive=matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
  if(!interactive&&!showcase)return;
  cardHoloEffect=window.NikkeHoloCards.attachHoloCard(target,{
    effect:finish.code,textureSeed:finish.seed,interactive,gyroscope:false,
    showcase:showcase?{delay:120,duration:1050,speed:.65,intensity:.72,respectReducedMotion:true}:false,
    physics:{maxTilt:3,parallax:.28,glareRange:.25},
    visual:{saturate:1,shineOpacity:.32,glareOpacity:.09},
  });
}
function presentCardSurface({showcase=false}={}){
  const finish=nikkeFinishForCard(viewed);
  const tier=nikkeCardTier(viewed),rarity=CARD_RARITIES[tier],label=byId('resultRarity');
  card.classList.remove('reveal-'+Math.min(tier,4));
  label.className='result-rarity '+rarity.key;
  label.textContent=rarity.label;
  label.setAttribute('aria-label',tr('综合稀有度')+' '+rarity.label);
  label.hidden=false;
  cardSideButton.hidden=false;
  setupCardHolo(finish,showcase);
  if(!dialog.open)byId('nikkeName').focus({preventScroll:true});
}
motion.addEventListener?.('change',()=>{
  if(motion.matches)clearCardHolo();
  else if(screen==='result'&&viewed&&!cardSideButton.hidden&&!card.classList.contains('show-back'))setupCardHolo(nikkeFinishForCard(viewed),false);
});
cardSideButton.addEventListener('click',()=>{
  if(!viewed)return;
  const back=card.classList.toggle('show-back');
  const label=back?'查看卡面':'查看卡背';
  cardSideButton.setAttribute('aria-label',tr(label));cardSideButton.title=tr(label);
  card.querySelector('.card-inner').setAttribute('aria-hidden',String(back));
  card.querySelector('.card-back').setAttribute('aria-hidden',String(!back));
  if(back)clearCardHolo();
  else setupCardHolo(nikkeFinishForCard(viewed),false);
  sfx('flip');
});
let screen='home',viewed=null,resultSource='home',binderReturn=null,opening=false,binderFilter=false,binderCorporation=null,binderTier=null,binderPage=0,returnFocus=null;
const BINDER_PAGE=20;
const tierFilter=byId('tierFilter'),tierOfKey=new Map();
tierFilter.innerHTML=CARD_RARITIES.map((rarity,tier)=>`<button type="button" class="rarity ${rarity.key}" data-tier="${tier}" aria-pressed="false">${rarity.label}</button>`).join('');
const corporationFilter=document.createElement('div');
corporationFilter.id='corporationFilter';corporationFilter.className='corporation-filter';
corporationFilter.setAttribute('role','group');corporationFilter.setAttribute('aria-label','按企业筛选');
tierFilter.insertAdjacentElement('afterend',corporationFilter);
function keyTier(key){
  if(!tierOfKey.has(key))tierOfKey.set(key,nikkeCardTier(loadCollectedNikkeCard(key)));
  return tierOfKey.get(key);
}
const savedPending=()=>save.pending?loadNikkeCard(save.pending.cards[0]):null;
let pending=savedPending(),revealQueue=[],revealTotal=1;
let progress=0,tearFrame=0;
const dragThreshold=6;
let grip=null,clickBlocked=false;

const mainViewport=document.querySelector('#frame>main'),sharedDock=byId('sharedDock');
const tabIds={home:'homeButton',binder:'binderButton',trophy:'trophyButton',market:'marketButton'};
const tabScroll={home:0,binder:0,trophy:0,market:0};
function updateSharedDock(target){
  const isTab=Object.prototype.hasOwnProperty.call(tabIds,target);
  document.documentElement.classList.toggle('tab-layout',isTab);
  sharedDock.hidden=!isTab;
  for(const [key,id] of Object.entries(tabIds)){
    const button=byId(id),active=key===target;
    button.classList.toggle('selected',active);
    if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
}
function show(target){
  const previous=screen;
  if(previous==='result'&&target!=='result')clearCardHolo();
  if(target!==previous&&Object.prototype.hasOwnProperty.call(tabIds,previous))tabScroll[previous]=mainViewport.scrollTop;
  if(target!==screen){clearTransientFx();if(screen==='home'){clearTrophyText();swap3d.finish?.();clearMouthFx();if(typeof cancelChestFlights==='function')cancelChestFlights();}if(screen==='result')endCeremony();}
  if(screen==='home'&&target!=='home'){
    views.home.classList.add('home-entered');
    for(const slot of tray.children)slot.classList.remove('tray-new','landed');
    clearTimeout(labelWarmTimer);
  }
  if(target==='home'&&screen!=='home'){pack3d.spin=1;pack3d.flyStart=0;}
  screen=target;document.body.dataset.screen=target;
  for(const key of Object.keys(views))views[key].hidden=key!==target;
  updateSharedDock(target);
  if(target!==previous){window.scrollTo(0,0);mainViewport.scrollTop=tabScroll[target]??0;}
  if(target==='home')wakePack();
  kickMini();
}
function updateSound(){
  const button=byId('soundButton');
  const label='音效';
  button.innerHTML=icon(save.sound?'sound':'mute');
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(save.sound));
  button.title=save.sound?'关闭音效':'开启音效';
}
let freshTimer=0;
function counters(){
  const count=`已开启 <strong>${number(save.draws)}</strong> 包`;
  const suffix=storageIssue?' · 当前浏览器未能保存进度':'';
  byId('homeCount').innerHTML=count+suffix;
  {const fresh=!save.draws&&!save.keys.length,body=document.body.classList; // a new player's home fills in two seconds after the first pack opens
    if(fresh)body.add('fresh');else if(body.contains('fresh')&&!freshTimer)freshTimer=setTimeout(()=>body.remove('fresh'),2000);}
}
function updateFavoriteButton(button,active){
  const label=active?'取消收藏':'收藏档案';
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',label);
  button.title=label;
}
function favoriteState(){
  const button=byId('favoriteButton');
  updateFavoriteButton(button,!!viewed&&save.favorites.includes(savedCardKey(viewed)));
}
function toggleFavorite(key,button){
  const index=save.favorites.indexOf(key);
  const active=index===-1;
  if(active){
    save.favorites.push(key);sfx('fav');
    if(button){
      button.classList.remove('pop');void button.offsetWidth;button.classList.add('pop');
      const r=button.getBoundingClientRect();
      emit(r.x+r.width/2,r.y+r.height/2,12,{colors:['#ff8fb4','#ffd0e0','#ffffff'],spread:TAU,speed:[40,170],life:[.35,.75],size:[.8,1.8],gravity:120,drag:2.4});
    }
  }else{save.favorites.splice(index,1);sfx('unfav');}
  storeSave();counters();
  return active;
}
function fitCardText(){
  const name=card.querySelector('.nikke-name h2'),footer=card.querySelector('.nikke-footer');
  if(!name||!footer)return;
  const english=card.querySelector('.nikke-name-en');
  name.style.removeProperty('font-size');
  const baseSize=parseFloat(getComputedStyle(name).fontSize)||16;
  const footerStyle=getComputedStyle(footer);
  const available=footer.clientHeight-(parseFloat(footerStyle.paddingTop)||0)-(parseFloat(footerStyle.paddingBottom)||0);
  const fits=scale=>{
    name.style.fontSize=`${(baseSize*scale).toFixed(2)}px`;
    return name.scrollHeight+(english?english.offsetHeight+5:0)<=available+1;
  };
  if(fits(1)){name.style.removeProperty('font-size');return;}
  let low=.58,high=1;
  for(let i=0;i<8;i++){
    const mid=(low+high)/2;
    if(fits(mid))low=mid;else high=mid;
  }
  fits(low);
}
let revealTimers=[];
const UR_MOTES=Array.from({length:16},(_,i)=>{const r=randomFor(77+i,0x51);return `<i class="${r()<.35?'star':''}" style="--x:${(4+r()*92).toFixed(1)}%;--d:${(5+r()*5).toFixed(2)}s;--t:${(-r()*10).toFixed(2)}s;--s:${(.6+r()*.9).toFixed(2)};--h:${Math.floor(r()*360)}deg;--w:${((r()-.5)*24).toFixed(1)}px"></i>`;}).join('');
const NIKKE_CORPORATION_ORDER=['MISSILIS','ELYSION','TETRA','PILGRIM'];
const NIKKE_CORPORATION_GROUPS=new Map(NIKKE_CORPORATION_ORDER.map(code=>[code,[]]));
for(const row of NIKKE_CARD_ROSTER){
  const code=row.corporation?.code;if(!code)continue;
  if(!NIKKE_CORPORATION_GROUPS.has(code))NIKKE_CORPORATION_GROUPS.set(code,[]);
  NIKKE_CORPORATION_GROUPS.get(code).push(row);
}
const NIKKE_CORPORATION_OPTIONS=[...NIKKE_CORPORATION_GROUPS]
  .filter(([,rows])=>rows.length)
  .map(([code,rows])=>({code,rows,name:rows[0].corporation?.nameZhCN||code}));
function weightedNikke(pool,rng=Math.random){
  const rarityIndex={R:0,SR:1,SSR:2};
  // Apply rarity weights per character. Dividing by each tier's roster size made
  // the four available SR characters dominate a pool with over 150 SSRs.
  return weighted(pool.map(row=>{
    const tier=rarityIndex[row.rarity];
    return [(BASE_CARD_WEIGHTS[tier]||0)*(row.corporation?.code==='PILGRIM' ? 0.25 : 1),row];
  }),rng);
}
function nikkeForPack(key,slot=0,rng=Math.random){
  const kind=packKind(key),filter=kind.themeGuarantee&&slot>0?null:kind.nikkeFilter;
  const pool=filter?NIKKE_CARD_ROSTER.filter(row=>row.tags?.[filter.field]?.includes(filter.code)):NIKKE_CARD_ROSTER;
  if(!pool.length)throw new Error(`NIKKE 卡包没有匹配角色：${kind.name}`);
  return weightedNikke(pool,rng);
}
const NIKKE_CORPORATION_CODES=new Set(NIKKE_CARD_ROSTER.map(row=>row.corporation?.code).filter(Boolean));
const NIKKE_VARIANT_ROSTER=NIKKE_CARD_ROSTER.filter(row=>(row.artwork?.files?.length||0)>1);
const NIKKE_COMPLETE_SQUADS=(()=>{
  const groups=new Map();
  for(const row of window.NIKKE_ROLE_MAP?.characters||[]){
    const code=row.squad?.code;if(!code)continue;
    const group=groups.get(code)||{members:[],complete:true};
    group.members.push(row.characterCode);
    if(!row.artwork?.hasLocalArtwork||!row.artwork.files?.length)group.complete=false;
    groups.set(code,group);
  }
  return [...groups.values()].filter(group=>group.complete&&group.members.length).map(group=>group.members);
})();
function cardBackContents(company){
  const logo=nikkeAssetUrl(company?.logoFile);
  const label=company?.nameZhCN||company?.code||'方舟卡册';
  const fallbackMark=safe(label.replace(/[^A-Za-z0-9\u4e00-\u9fff]/g,'').slice(0,2)||'NK');
  const monogram=`<span class="back-monogram"${logo?' hidden':''}>${fallbackMark}</span>`;
  const mark=logo?`${monogram}<img src="${safe(logo)}" alt="" data-card-image decoding="async">`:monogram;
  return `<span class="back-emblems">${mark}</span><span class="back-name">${safe(label)}</span>`;
}
function nikkeArtworkMarkup(url,thumbnail=false){
  const fallback=`<span class="nikke-artwork-empty" ${url?'hidden':''}>${safe(tr('暂无卡图'))}</span>`;
  if(!url)return fallback;
  return fallback+`<img class="nikke-artwork" src="${safe(url)}" alt="" data-card-image decoding="async" ${thumbnail?'loading="lazy"':'fetchpriority="high"'}>`;
}
frame.addEventListener('error',event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||!image.hasAttribute('data-card-image'))return;
  image.hidden=true;
  const fallback=image.previousElementSibling;
  if(fallback?.classList.contains('nikke-artwork-empty')||fallback?.classList.contains('back-monogram'))fallback.hidden=false;
},true);
function renderNikkeCard(p,source,animate=false){
  viewed=p;resultSource=source;
  endCeremony();
  const reveal=animate&&!motion.matches;
  const nikke=nikkeForCard(p);
  const cardName=LANG==='en'?(nikke?.nameEn||nikke?.name):LANG==='zh-Hant'?(nikke?.nameZhTW||nikke?.nameZhCN||nikke?.name):(nikke?.nameZhCN||nikke?.name||'NIKKE');
  const artUrl=nikkeAssetUrl(nikkeArtworkFile(nikke,p));
  const squadUrl=nikkeAssetUrl(nikke?.squad?.logoFile);
  const companyUrl=nikkeAssetUrl(nikke?.corporation?.logoFile);
  const squadMark=squadUrl?`<img class="nikke-squad-logo" src="${safe(squadUrl)}" alt="${safe(nikke.squad.name||'小队')}" data-card-image decoding="async">`:'';
  const companyMark=companyUrl?`<img class="nikke-company-logo" src="${safe(companyUrl)}" alt="${safe(nikke.corporation.nameZhCN||'企业')}" data-card-image decoding="async">`:'';
  const finish=nikkeFinishForCard(p),tier=nikkeCardTier(p,nikke,finish),grade=CARD_RARITIES[tier].key;
  const company=nikke?.corporation;
  cardStage.className='card-stage '+grade+' finish-'+finish.code+(reveal?'':' lit');
  clearCardHolo();
  byId('resultRarity').hidden=true;
  cardSideButton.hidden=true;
  cardSideButton.setAttribute('aria-label',tr('查看卡背'));cardSideButton.title=tr('查看卡背');
  card.className=`card rarity-frame ${grade} finish-${finish.code}${reveal?' hold':''}`;
  renderCardStack(source==='home'&&revealTotal>1?revealTotal:0,reveal,company);
  card.innerHTML=`<div class="card-body">${[1,2,3].map(z=>`<i class="edge" style="--z:-${z}px"></i>`).join('')}<div class="card-back" aria-hidden="true" data-company="${safe(company?.code||'')}">${cardBackContents(company)}</div><div class="card-inner">
    <div class="nikke-face holo-card"><div class="holo-card__rotator"><div class="holo-card__front">
    <div class="portrait">${nikkeArtworkMarkup(artUrl)}</div>
    <div class="nikke-header"><span class="nikke-finish">${safe(nikkeFinishLabel(finish))}</span>${squadMark}</div>
    <div class="nikke-footer"><div class="nikke-name"><h2 id="nikkeName" tabindex="-1">${safe(cardName)}</h2>${nikke?.nameEn?`<div class="nikke-name-en">${safe(nikke.nameEn)}</div>`:''}</div>${companyMark}</div>
    <div class="holo-card__shine" aria-hidden="true"></div><div class="holo-card__glare" aria-hidden="true"></div></div></div></div></div></div>`;
  if(LANG!=='zh')trNode(card);
  byId('resultBackLabel').textContent=source==='binder'?'返回图鉴':source==='gift'?'返回':'返回开包';
  updateAgain(source);
  ctaRow.hidden=source==='binder'||source==='gift';
  byId('shareRow').hidden=source!=='binder';
  favoriteState();counters();show('result');
  fitCardText();
  setupTwinkles();
  ctaRow.classList.toggle('waiting',reveal);
  if(reveal)ceremony(p);
  else {
    presentCardSurface();
    if(animate)sfx('reveal',Math.min(tier,4),true);
    if(source==='home'&&!revealQueue.length)checkTrophies();
  }
}
if(typeof ResizeObserver==='function')new ResizeObserver(fitCardText).observe(card);
else addEventListener('resize',fitCardText);
document.fonts?.addEventListener('loadingdone',fitCardText);
// Lenticular frame follows the card's turn (--mx runs from 130% at rest to below 0% fully turned).
let lentBox=null;
function startLenticular(box){
  const first=!lentBox;lentBox=box;
  if(!first)return;
  const step=()=>{
    if(!lentBox?.isConnected||screen!=='result'){lentBox=null;return;}
    const body=lentBox.closest('.card-body');
    const mx=parseFloat(getComputedStyle(body).getPropertyValue('--mx'));
    const t=Number.isFinite(mx)?clamp((105-mx)/85,0,1):0;
    lentBox.style.setProperty('--lt',t.toFixed(3));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
