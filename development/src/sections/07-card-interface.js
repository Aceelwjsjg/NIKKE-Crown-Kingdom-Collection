/* ---------- interface ---------- */
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const CARD_RARITIES=[...RARITIES.map(({key})=>({key,label:key})),{key:'URP',label:'UR+'}];
const views={home:byId('homeView'),result:byId('resultView'),binder:byId('binderView'),market:byId('marketView'),trophy:byId('trophyView')};
const stage=byId('stage'),pouch=byId('pouch'),card=byId('personCard'),cardStage=byId('cardStage'),dialog=byId('dialog'),packWrap=byId('packWrap');
const cardSideButton=byId('cardSideButton');
const cardVoiceButton=byId('cardVoiceButton');
function syncCardVoiceButton(){
  if(!cardVoiceButton)return;
  // Lines belong to the archive: never during a draw reveal or a stage/summary view, and only SR+ cards.
  const fromArchive=resultSource==='binder';
  const hasVoice=fromArchive&&!!viewed&&nikkeCardTier(viewed)>=2&&typeof voiceClipsForPerson==='function'&&voiceClipsForPerson(viewed).some(c=>resolveVoiceClip(c));
  cardVoiceButton.hidden=!hasVoice;
  cardVoiceButton.classList.toggle('is-playing',hasVoice&&!!characterVoice);
}
cardVoiceButton?.addEventListener('click',()=>{
  if(!viewed||typeof replayVoiceFor!=='function')return;
  replayVoiceFor(viewed);
});
document.addEventListener('nikke-voice-state',event=>{
  const playing=!!event.detail?.playing;
  cardVoiceButton?.classList.toggle('is-playing',playing&&!cardVoiceButton.hidden);
  byId('binderVoiceButton')?.classList.toggle('is-playing',playing&&!byId('binderVoiceButton').hidden);
});
/* ---------- 卡面语音波形：卡与 CTA 之间的只读进度提示 ---------- */
const cardVoiceWave=byId('cardVoiceWave');
const cardVoiceWaveBars=(()=>{
  if(!cardVoiceWave)return [];
  const wave=document.createElement('div');
  wave.className='voice-wave';
  const list=[];
  for(let i=0;i<28;i++){
    const bar=document.createElement('i');
    bar.style.setProperty('--v',voiceWaveIdleHeight(i));
    wave.appendChild(bar);list.push(bar);
  }
  cardVoiceWave.appendChild(wave);
  cardVoiceWave.wave=wave;
  return list;
})();
let voiceWaveRaf=0,voiceWaveAudio=null,voiceWaveIdleTimer=0;
/* 静止态也要像一条波形，而不是一排等高小点 */
function voiceWaveIdleHeight(i){
  return (0.38+0.34*Math.abs(Math.sin(i*1.37))+0.18*Math.abs(Math.sin(i*0.41+1.2))).toFixed(2);
}
function voiceWavePaint(ratio){
  if(!cardVoiceWaveBars.length)return;
  const clamped=Math.min(1,Math.max(0,Number.isFinite(ratio)?ratio:0));
  const exact=clamped*cardVoiceWaveBars.length,head=Math.floor(exact),partial=clamped>0&&clamped<1;
  cardVoiceWaveBars.forEach((bar,i)=>{
    const played=clamped>=1||i<head;
    bar.classList.toggle('is-played',played);
    bar.classList.toggle('is-head',!played&&partial&&i===head);
  });
}
function voiceWaveStop(){
  if(voiceWaveRaf)cancelAnimationFrame(voiceWaveRaf);
  voiceWaveRaf=0;voiceWaveAudio=null;
  cardVoiceWave?.wave?.classList.remove('is-playing');
}
function voiceWaveClear(){
  clearTimeout(voiceWaveIdleTimer);voiceWaveIdleTimer=0;
  voiceWaveStop();
  cardVoiceWaveBars.forEach((bar,i)=>{bar.classList.remove('is-played','is-head');bar.style.setProperty('--v',voiceWaveIdleHeight(i));});
}
function voiceWaveFrame(){
  const audio=voiceWaveAudio;
  if(!audio){voiceWaveRaf=0;return;}
  const duration=audio.duration;
  voiceWavePaint(Number.isFinite(duration)&&duration>0?audio.currentTime/duration:0);
  voiceWaveRaf=!audio.paused&&!audio.ended?requestAnimationFrame(voiceWaveFrame):0;
}
function voiceWaveBind(audio){
  if(!cardVoiceWave||!audio)return;
  // 翻牌演出期间 CTA 还在 waiting，语音却已经开始：此时先让波形占位显示
  if(cardVoiceWave.hidden){
    cardVoiceWave.hidden=false;
    cardVoiceWave.classList.add('is-ready');
    voiceWavePaint(0);
  }
  voiceWaveAudio=audio;
  cardVoiceWave.wave?.classList.add('is-playing');
  if(!voiceWaveRaf)voiceWaveRaf=requestAnimationFrame(voiceWaveFrame);
}
/* 只有「这次翻牌真的会出声」的卡才占位：与 playCharacterVoice 的判定保持一致 */
function voicePlaysOnDraw(person){
  if(!person||!save.sound||document.hidden)return false;
  if(!['home','market','stage-reveal','npc-gift'].includes(resultSource))return false;
  if(nikkeCardTier(person)<2)return false;
  const artwork=nikkeArtwork(nikkeForPerson(person),person);
  if(!artwork)return false;
  if(artwork.family==='cg'){
    if(!voiceClipsForArtwork(artwork).some(c=>resolveVoiceClip(c)))return false;
  }else if(artwork.family!=='burst'){
    // 立绘卡只有在没有对应爆裂卡时才出声，与 playCharacterVoice 一致
    if(artwork.burstArtworkId)return false;
  }
  return voiceClipsForArtwork(artwork).some(c=>resolveVoiceClip(c));
}
function syncCardVoiceWave(){
  if(!cardVoiceWave)return;
  const ready=!!viewed&&!summaryActive&&!ctaRow?.classList.contains('waiting')&&voicePlaysOnDraw(viewed);
  if(!ready){
    if(!cardVoiceWave.hidden){cardVoiceWave.hidden=true;cardVoiceWave.classList.remove('is-ready');}
    voiceWaveClear();
    return;
  }
  if(cardVoiceWave.hidden){
    cardVoiceWave.hidden=false;
    voiceWavePaint(0);
    requestAnimationFrame(()=>cardVoiceWave.classList.add('is-ready'));
  }
}
document.addEventListener('nikke-voice-state',event=>{
  if(event.detail?.playing&&characterVoice){voiceWaveBind(characterVoice);return;}
  // 播完保留进度，只停掉律动；换卡时才归零
  voiceWaveStop();
});
cardStage.addEventListener('dragstart',event=>event.preventDefault());
let cardHoloEffect=null;
let sideFlipTimer=0,sideFlipCleanup=null;
let showcaseGuardUntil=0,showcaseGuardPos=null;
const CARD_MOUSE_STYLE_VARS=['--card-mouse-x','--card-mouse-y'];
function clearSideFlip(){
  clearTimeout(sideFlipTimer);sideFlipTimer=0;
  sideFlipCleanup?.();sideFlipCleanup=null;
  card.classList.remove('side-flipping');
}
function startSideFlip(){
  clearSideFlip();
  const body=card.querySelector('.card-body');
  if(!body||motion.matches)return;
  card.classList.add('side-flipping');
  const onEnd=event=>{if(event.target===body&&event.propertyName==='transform')clearSideFlip();};
  body.addEventListener('transitionend',onEnd);
  sideFlipCleanup=()=>body.removeEventListener('transitionend',onEnd);
  sideFlipTimer=setTimeout(clearSideFlip,820);
}
function forwardHoloPointer(type,event){
  if(!card.classList.contains('holo-card--interactive')||card.classList.contains('show-back'))return;
  const rotator=card.querySelector('.holo-card__rotator');
  if(!rotator)return;
  if(type==='pointermove'){
    if(event.target instanceof Node&&rotator.contains(event.target))return;
    rotator.dispatchEvent(new PointerEvent('pointermove',{
      clientX:event.clientX,clientY:event.clientY,pointerType:event.pointerType||'mouse',bubbles:false,
    }));
    return;
  }
  rotator.dispatchEvent(new PointerEvent(type,{pointerType:event.pointerType||'mouse',bubbles:false}));
}
function resetCardMouseTilt(){
  card.classList.remove('mouse-tilting');
  for(const name of CARD_MOUSE_STYLE_VARS)card.style.removeProperty(name);
}
function moveCardMouseTilt(event){
  if(isLowSpec()||motion.matches||screen!=='result'||dialog.open||cardStage.classList.contains('advancing')||card.classList.contains('swiping')||card.classList.contains('side-flipping')){resetCardMouseTilt();return;}
  if(card.classList.contains('holo-card--interactive')&&!card.classList.contains('show-back')){
    resetCardMouseTilt();
    forwardHoloPointer('pointermove',event);
    return;
  }
  if(event.pointerType!=='mouse'||cardSideButton.hidden)return;
  const rect=card.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const x=clamp((event.clientX-rect.left)/rect.width*2-1,-1,1);
  const y=clamp((event.clientY-rect.top)/rect.height*2-1,-1,1);
  const tiltX=y*5.2,tiltY=-x*6.5;
  card.classList.add('mouse-tilting');
  card.style.setProperty('--card-mouse-x',`${tiltX.toFixed(2)}deg`);
  card.style.setProperty('--card-mouse-y',`${tiltY.toFixed(2)}deg`);
}
function leaveCardPointer(event){
  resetCardMouseTilt();
  forwardHoloPointer(event.type==='pointercancel'?'pointercancel':'pointerleave',event);
}
card.addEventListener('pointermove',event=>{
  if(performance.now()>=showcaseGuardUntil)return;
  if(!showcaseGuardPos)showcaseGuardPos={x:event.clientX,y:event.clientY};
  if(Math.hypot(event.clientX-showcaseGuardPos.x,event.clientY-showcaseGuardPos.y)<10){
    event.stopImmediatePropagation();
  }else{
    showcaseGuardUntil=0;showcaseGuardPos=null;
  }
},{capture:true});
card.addEventListener('pointermove',moveCardMouseTilt);
card.addEventListener('pointerleave',leaveCardPointer);
card.addEventListener('pointercancel',leaveCardPointer);
function clearCardHolo(){
  showcaseGuardUntil=0;showcaseGuardPos=null;
  clearSideFlip();
  if(cardHoloEffect){cardHoloEffect.destroy();cardHoloEffect=null;}
  for(const key of ['effect','rarity','supertype','subtypes'])delete card.dataset[key];
  for(const cls of [...card.classList]){
    if(cls==='interactive'||cls==='foil-material'||cls.startsWith('foil-material--')||cls.startsWith('pokemon-css-'))card.classList.remove(cls);
  }
  resetCardMouseTilt();
  card.classList.remove('tilting');card.style.removeProperty('--mx');
}
function setupCardHolo(finish,showcase){
  if(typeof window.NikkeHoloCards?.attachHoloCard!=='function')return;
  if(!card.querySelector('.holo-card__rotator'))return;
  if(cardHoloEffect)clearCardHolo();
  const visualEffect=finish.visualEffect||finish.code;
  const isFlat=visualEffect==='foil_flat';
  const isPokemon=visualEffect.startsWith('pokemon_');
  const effect=isPokemon?'foil_flat':visualEffect;
  const {maxTilt,parallax,glareRange,...visual}={
    ...NIKKE_FOIL_CONFIG.visualDefaults,
    ...NIKKE_FOIL_CONFIG.physicsDefaults,
    ...NIKKE_FOIL_CONFIG.materialSettings[visualEffect],
  };
  const lowSpec=isLowSpec();
  const playShowcase=!lowSpec&&!isFlat&&showcase&&!motion.matches;
  if(playShowcase){showcaseGuardUntil=performance.now()+450;showcaseGuardPos=null;}
  else{showcaseGuardUntil=0;showcaseGuardPos=null;}
  const holoCard=window.NikkeHoloCards.attachHoloCard(card,{
    effect,textureSeed:finish.seed,interactive:!lowSpec&&!isFlat&&!motion.matches,gyroscope:false,
    showcase:playShowcase?{
      delay:60,duration:1900,speed:.075,intensity:24,spring:{stiffness:.065,damping:.52},respectReducedMotion:true,
    }:false,
    physics:{maxTilt,parallax,glareRange},visual,
  });
  if(isPokemon){
    const reference=window.NikkePokemonCssPreview?.effects?.find(item=>item.code===visualEffect);
    cardHoloEffect=reference?window.NikkePokemonCssPreview.attach(holoCard,reference):holoCard;
    return;
  }
  cardHoloEffect=window.NikkeFoilMaterials?.attach(holoCard,{
    effect:visualEffect,seed:finish.seed,visual,addLabels:false,restingLight:.36,
  })||holoCard;
}
function presentCardSurface({showcase=false}={}){
  const finish=nikkeFinishForPerson(viewed);
  const tier=nikkeCardTier(viewed),rarity=CARD_RARITIES[tier],label=byId('resultRarity');
  card.classList.remove('reveal-'+Math.min(tier,4));
  label.className='result-rarity '+rarity.key;
  label.innerHTML=rarityGlyphMarkup(rarity.key,rarity.label);
  label.setAttribute('aria-label',tr('综合稀有度')+' '+rarity.label);
  label.hidden=false;
  renderDuplicateCredit(viewed);
  cardSideButton.hidden=false;
  syncCardVoiceButton();
  setupCardHolo(finish,showcase);
  if(!dialog.open)byId('personName').focus({preventScroll:true});
}
motion.addEventListener?.('change',()=>{
  clearCardHolo();
  if(screen==='result'&&viewed&&!cardSideButton.hidden&&!card.classList.contains('show-back'))setupCardHolo(nikkeFinishForPerson(viewed),false);
});
cardSideButton.addEventListener('click',()=>{
  if(!viewed)return;
  const back=card.classList.toggle('show-back');
  const label=back?'查看卡面':'查看卡背';
  cardSideButton.setAttribute('aria-label',tr(label));cardSideButton.title=tr(label);
  card.querySelector('.card-inner').setAttribute('aria-hidden',String(back));
  card.querySelector('.card-back').setAttribute('aria-hidden',String(!back));
  if(back)clearCardHolo();
  else{
    resetCardMouseTilt();
    startSideFlip();
    setupCardHolo(nikkeFinishForPerson(viewed),false);
  }
  sfx('flip');
});
let screen='home',viewed=null,resultSource='home',opening=false,returnFocus=null,lastGuaranteeCueReveal=null,revealEpoch=0;
let revealQueue=[],revealTotal=1;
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
  if(target!=='binder'&&typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  const previous=screen;
  if(previous==='result'&&target!=='result')clearCardHolo();
  if(target!==previous&&Object.prototype.hasOwnProperty.call(tabIds,previous))tabScroll[previous]=mainViewport.scrollTop;
  if(target!==screen){clearTransientFx();if(screen==='home'){clearTrophyText();swap3d.finish?.();clearMouthFx();if(typeof cancelChestFlights==='function')cancelChestFlights();if(typeof clearHomeEasterEggs==='function')clearHomeEasterEggs();}if(screen==='result')endCeremony();}
  if(screen==='home'&&target!=='home'){
    views.home.classList.add('home-entered');
    for(const slot of tray.children)slot.classList.remove('tray-new','landed');
    clearTimeout(labelWarmTimer);
    const comm=byId('npcComm');
    if(typeof hideNpcCommDialog==='function')hideNpcCommDialog();else if(comm)comm.hidden=true;
  }
  if(target==='home'&&screen!=='home'){pack3d.spin=1;pack3d.flyStart=0;if(typeof checkNpcComms==='function')setTimeout(checkNpcComms,0);if(typeof scheduleHomeEasterEggs==='function')scheduleHomeEasterEggs(false);}
  screen=target;document.body.dataset.screen=target;
  if(target!=='market'&&typeof shopVoiceStop==='function')shopVoiceStop();
  for(const key of Object.keys(views))views[key].hidden=key!==target;
  updateSharedDock(target);
  if(target!==previous){window.scrollTo(0,0);mainViewport.scrollTop=tabScroll[target]??0;}
  if(target==='home'){wakePack();if(typeof startSky==='function')startSky();}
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
  if(typeof renderPityLine==='function')renderPityLine();
}
function updateFavoriteButton(button,active){
  const label=active?'取消收藏':'收藏档案';
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',label);
  button.title=label;
}
function favoriteState(){
  const button=byId('favoriteButton');
  updateFavoriteButton(button,!!viewed&&save.favorites.includes(personKey(viewed)));
}
async function toggleFavorite(key,button){
  const index=save.favorites.indexOf(key);
  const active=index===-1;
  if(rankedApi){
    if(!(await rankedPlay.action({type:'favorite',uid:key,active}))?.changed)return;
  }else if(active)save.favorites.push(key);
  else save.favorites.splice(index,1);
  if(active){
    sfx('fav');
    if(button){
      button.classList.remove('pop');void button.offsetWidth;button.classList.add('pop');
      const r=button.getBoundingClientRect();
      emit(r.x+r.width/2,r.y+r.height/2,12,{colors:['#ff8fb4','#ffd0e0','#ffffff'],spread:TAU,speed:[40,170],life:[.35,.75],size:[.8,1.8],gravity:120,drag:2.4});
    }
  }else sfx('unfav');
  storeSave();counters();
  return active;
}
let revealTimers=[];
const localizedFinishName=finish=>LANG==='zh'||LANG==='zh-Hant'?tr(finish.label):finish.publicCode;
const nikkeFinishLabel=finish=>`${finish.edition} · ${localizedFinishName(finish)}`;
const SIGNATURE_FONTS=[
  {key:'vibes',family:"'SigVibes',cursive",scale:1.05},
  {key:'allura',family:"'SigAllura',cursive",scale:1.08},
  {key:'dafoe',family:"'SigDafoe',cursive",scale:.94},
  {key:'windsong',family:"'SigWindSong',cursive",scale:.94},
  {key:'satisfy',family:"'SigSatisfy',cursive",scale:.90},
];
const SIGNATURE_INK_STOPS={
  'champagne-gold':['#b8893c','#f8e7b2','#fff7da','#d2a95c'],
  'rose-gold':['#b47068','#f4cbc0','#fff2ed','#cf9086'],
  'platinum-silver':['#98a6b8','#eef4fb','#ffffff','#b9c6d6'],
  'pearl-prism':['#b4c8e2','#f7dff0','#fffbe9','#bce6f6'],
};
const SIGNATURE_CURATED={
  C470:{font:'dafoe',pos:'rt'},
};
const SIGNATURE_FLOURISH_PATHS=[
  {d:'M8 18 C 52 24, 124 8, 212 10',accent:'M174 16 C 188 15, 200 13, 210 11',spark:false},
  {d:'M10 15 C 48 6, 94 24, 146 14 C 174 9, 194 12, 212 9',accent:'M22 20 C 56 17, 94 22, 128 19',spark:false},
  {d:'M12 20 C 62 21, 128 13, 198 8',accent:'M156 16 L 194 12',spark:true},
  {d:'M14 14 C 40 24, 58 6, 38 6 C 24 6, 36 20, 96 16 C 144 13, 182 11, 212 9',accent:'',spark:false},
  {d:'M10 17 Q 108 8, 212 13',accent:'M134 15 Q 172 13, 204 16',spark:false},
];
let sigGradSeq=0;
function hashString(text){
  let h=2166136261;
  const s=String(text||'');
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return h>>>0;
}
function parseSignatureName(nameEn){
  const trimmed=String(nameEn||'').trim();
  if(!trimmed)return null;
  const colon=trimmed.indexOf(':');
  if(colon>0){
    let primary=trimmed.slice(0,colon).trim();
    const subtitle=trimmed.slice(colon+1).trim();
    if(primary.length===1)primary+='.';
    return {primary,subtitle,isMonogram:false};
  }
  return {primary:trimmed,subtitle:'',isMonogram:trimmed.length<=2};
}
function signatureFlourishMarkup(index,ink,elementAccent){
  const spec=SIGNATURE_FLOURISH_PATHS[index%SIGNATURE_FLOURISH_PATHS.length];
  const id=`sigg_${++sigGradSeq}`;
  const stops=ink==='element-gold'
    ?[mixHex('#b68b3e',elementAccent,.26),mixHex('#f8e8b6',elementAccent,.2),mixHex('#fff8e0',elementAccent,.14),mixHex('#d2a95e',elementAccent,.22)]
    :(SIGNATURE_INK_STOPS[ink]||SIGNATURE_INK_STOPS['champagne-gold']);
  const grad=`<linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="${stops[0]}" stop-opacity=".68"/><stop offset="35%" stop-color="${stops[1]}"/><stop offset="62%" stop-color="${stops[2]}"/><stop offset="100%" stop-color="${stops[3]}" stop-opacity=".8"/></linearGradient>`;
  const accent=spec.accent?`<path d="${spec.accent}" fill="none" stroke="url(#${id})" stroke-width="1.05" stroke-linecap="round" opacity=".75"/>`:'';
  const spark=spec.spark?`<path d="M206 3 L207.8 7.2 L212 9 L207.8 10.8 L206 15 L204.2 10.8 L200 9 L204.2 7.2 Z" fill="url(#${id})" opacity=".92"/>`:'';
  return `<svg viewBox="0 0 220 28" preserveAspectRatio="none" aria-hidden="true"><defs>${grad}</defs><path d="${spec.d}" fill="none" stroke="url(#${id})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${accent}${spark}</svg>`;
}
function buildCharacterSignature(nikke,artwork,tier,elementAccent){
  const parsed=parseSignatureName(nikke?.nameEn||nikke?.name||'');
  if(!parsed)return null;
  const charRng=randomFor(hashString(nikke?.characterCode||parsed.primary),0x516a);
  const artRng=randomFor(hashString(artwork?.id||nikke?.characterCode||parsed.primary),0x7369);
  const curated=SIGNATURE_CURATED[nikke?.characterCode];
  const font=(curated?.font&&SIGNATURE_FONTS.find(f=>f.key===curated.font))||SIGNATURE_FONTS[Math.floor(charRng()*SIGNATURE_FONTS.length)];
  const flourishIdx=Math.floor(charRng()*SIGNATURE_FLOURISH_PATHS.length);
  const baseTilt=-8.5+charRng()*5;
  const pos=curated?.pos||weighted([[55,'br'],[25,'bc'],[20,'bl']],artRng);
  const fullNameLen=String(nikke?.nameEn||'').trim().length;
  const nameplateClearance=(fullNameLen>18?5.2:fullNameLen>13?2.4:0)+(parsed.subtitle?3.6:0);
  const bottomPct=25.8+nameplateClearance+artRng()*3.4;
  const tilt=pos==='rt'?(-15.5+artRng()*3):(baseTilt+(artRng()-.5)*2.2);
  const scaleNudge=.94+artRng()*.12;
  const ink=tier>=4
    ?weighted([[50,'pearl-prism'],[30,'platinum-silver'],[20,'champagne-gold']],artRng)
    :weighted([[50,'champagne-gold'],[25,'rose-gold'],[25,'element-gold']],artRng);
  const len=parsed.primary.length;
  const lenScale=parsed.isMonogram?1.42:len<=4?1.12:len<=8?1:len<=11?.84:Math.max(.58,9.2/len);
  const finalScale=(lenScale*font.scale*scaleNudge).toFixed(3);
  const tintVars=ink==='element-gold'
    ?`--sig-ink-lo:${mixHex('#b68b3e',elementAccent,.28)};--sig-ink-mid:${mixHex('#f9e9b8',elementAccent,.2)};--sig-ink-hi:${mixHex('#fff9e2',elementAccent,.14)};--sig-glow:${rgba(mixHex('#f3cb72',elementAccent,.35),.42)};`
    :'';
  const style=`--sig-font:${font.family};--sig-scale:${finalScale};--sig-bottom:${bottomPct.toFixed(1)}%;--sig-tilt:${tilt.toFixed(2)}deg;${tintVars}`;
  const monoTag=parsed.isMonogram?`<span class="sig-mono-tag">ARCHIVE NO.${safe(String(nikke?.characterCode||'000').replace(/^C/i,''))}</span>`:'';
  const subTag=parsed.subtitle?`<span class="sig-sub">${safe(parsed.subtitle)}</span>`:'';
  const markup=`<div class="nikke-signature pos-${pos} ink-${ink} font-${font.key}${parsed.isMonogram?' is-monogram':''}${parsed.subtitle?' has-sub':''}" aria-hidden="true" style="${style}"><span class="sig-main">${safe(parsed.primary)}</span>${monoTag}<span class="sig-flourish">${signatureFlourishMarkup(flourishIdx,ink,elementAccent)}</span>${subTag}</div>`;
  return {markup,ink,pos,font:font.key};
}
function nikkeAssetUrl(file){return file?assetRoot+file.split('/').map(encodeURIComponent).join('/'):'';}
function fitSquadWatermark(img){
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h)return;
  const ratio=w/h;
  let wPct,hPct;
  if(ratio>=3.2){
    wPct=Math.min(35,19+Math.sqrt(ratio)*4.8);
    hPct=Math.max(7.2,(wPct*.625)/ratio);
  }else if(ratio<=.8){
    hPct=14.5;
    wPct=Math.max(10.5,(hPct/.625)*ratio);
  }else{
    wPct=Math.min(28,Math.max(14,Math.sqrt(265*ratio*.625)));
    hPct=Math.min(15,(wPct*.625)/ratio);
  }
  img.style.setProperty('--sq-w',wPct.toFixed(1)+'%');
  img.style.setProperty('--sq-h',hPct.toFixed(1)+'%');
}
function cardBackEmblemSvg(code){
  if(code==='ILLUSTRATION'){
    return `<svg viewBox="0 0 120 120" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M60 10 L96 24 L110 60 L96 96 L60 110 L24 96 L10 60 L24 24 Z M60 22 L87 33 L98 60 L87 87 L60 98 L33 87 L22 60 L33 33 Z"/><path d="M60 14 L67 24 L60 32 L53 24 Z M60 88 L67 96 L60 106 L53 96 Z M26 42 L35 38 L29 60 L35 82 L26 78 L20 60 Z M94 42 L85 38 L91 60 L85 82 L94 78 L100 60 Z"/><path fill-rule="evenodd" d="M60 30 L68 52 L90 60 L68 68 L60 90 L52 68 L30 60 L52 52 Z M60 52 L65 60 L60 68 L55 60 Z"/></svg>`;
  }
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M18 20 L60 10 L102 20 V66 C102 93 81 110 60 117 C39 110 18 93 18 66 Z" fill="#2c4e82" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><path d="M26 27 L60 18 L94 27 V65 C94 87 77 101 60 108 C43 101 26 87 26 65 Z" fill="none" stroke="currentColor" stroke-opacity=".42" stroke-width="1.5"/><g fill="#f6f0e4" transform="translate(22 23) scale(0.76)"><path fill-rule="evenodd" d="M49 16 A35 35 0 1 0 79.8 67.5 A27 27 0 1 1 67.5 21.8 A35 35 0 0 0 49 16 Z"/><path d="M54 8 L57.4 40.5 L72 28 L60.2 44.6 L89 48 L60.2 51.4 L72 68 L57.4 55.5 L54 87 L50.6 55.5 L36 68 L47.8 51.4 L10 48 L47.8 44.6 L36 28 L50.6 40.5 Z"/></g></svg>`;
}
function cardBackContents(company){
  const code=company?.code||'';
  const isCg=code==='ILLUSTRATION';
  const logo=nikkeAssetUrl(company?.logoFile);
  const label=isCg?'典藏映像':(company?.nameZhCN||code||'皇冠王国典藏卡');
  const fallbackMark=safe(label.replace(/[^A-Za-z0-9\u4e00-\u9fff]/g,'').slice(0,2)||'NK');
  const monogram=`<span class="back-monogram"${logo?' hidden':''}>${fallbackMark}</span>`;
  const mark=logo
    ?`${monogram}<img src="${safe(logo)}" alt="" draggable="false" data-card-image decoding="async">`
    :`<span class="back-crest" aria-hidden="true">${cardBackEmblemSvg(code)}</span>`;
  return `<span class="back-emblems">${mark}</span><span class="back-name">${safe(label)}</span>`;
}
function nikkePictureMarkup(url,renderImage){
  // 卡面统一用 .webp 地址：B 站 App 手机端 WebView 对 AVIF 解码不稳，会闪图；也不再套 <picture>。
  // 包装层会改变卡面内部的绘制/层叠关系（爆裂卡人物图曾因此被判定为 visibility:hidden 而整张消失）。
  return renderImage(url);
}
const NIKKE_ELEMENT_ACCENTS={Fire:'#ff2a2a',Water:'#28a8ff',Electronic:'#b366ff',Wind:'#3be08c',Iron:'#f0a830'};
const nikkeElementAccent=row=>NIKKE_ELEMENT_ACCENTS[row?.tags?.element?.[0]]||'#7f9ab0';
function nikkePortraitRibbonMarkup(url){
  if(!url)return '';
  return `<div class="portrait-ribbon" aria-hidden="true">${nikkePictureMarkup(url,src=>`<img class="portrait-ribbon-art" src="${safe(src)}" alt="" decoding="async" loading="lazy" onerror="this.hidden=true">`)}</div>`;
}
function nikkeArtworkMarkup(url,thumbnail=false,portraitBackdrop=false){
  const fallback=`<span class="nikke-artwork-empty" ${url?'hidden':''}>${safe(tr('暂无卡图'))}</span>`;
  if(!url)return fallback;
  return (portraitBackdrop?nikkePortraitRibbonMarkup(url):'')+fallback+nikkePictureMarkup(url,src=>`<img class="nikke-artwork${thumbnail?'':' holo-card__image'}" src="${safe(src)}" alt="" data-card-image decoding="async" ${thumbnail?'loading="lazy"':'fetchpriority="high"'}>`);
}
frame.addEventListener('error',event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||!image.hasAttribute('data-card-image'))return;
  const picture=image.parentElement?.tagName==='PICTURE'?image.parentElement:null;
  const avifSource=picture?.querySelector('source[type="image/avif"]');
  if(avifSource&&!image.dataset.avifFallbackAttempted&&image.getAttribute('src')){
    image.dataset.avifFallbackAttempted='true';
    avifSource.remove();
    image.src=image.getAttribute('src');
    return;
  }
  image.hidden=true;
  if(picture)picture.hidden=true;
  const fallback=picture?.previousElementSibling||image.previousElementSibling;
  if(fallback?.classList.contains('nikke-artwork-empty')||fallback?.classList.contains('back-monogram'))fallback.hidden=false;
},true);
function fitPortraitArtwork(image){
  if(!(image instanceof HTMLImageElement)||!image.classList.contains('nikke-artwork'))return;
  const host=image.closest('.portrait-card,.portrait-tile');
  if(!host||!image.naturalWidth||!image.naturalHeight)return;
  const heightFrac=(image.naturalHeight/image.naturalWidth)/1.4;
  const scale=heightFrac>0&&heightFrac<0.86?Math.min(1.55,0.86/heightFrac):1;
  if(scale>1.01){
    const val=scale.toFixed(3);
    image.style.setProperty('--portrait-fit-scale',val);
    const ghost=host.querySelector('.foil-material__ghost-art');
    if(ghost)ghost.style.setProperty('--portrait-fit-scale',val);
  }else{
    image.style.removeProperty('--portrait-fit-scale');
  }
}
document.addEventListener('load',event=>fitPortraitArtwork(event.target),true);
function walletMarkup(amount){
  return `<span class="currency-amount"><img class="currency-icon" src="${nikkeAssetUrl('logo/crown_voucher.svg')}" alt=""><b>${number(amount)}</b></span>`;
}
function renderPackRecap(){
  const recap=byId('packRecap');
  if(!recap)return;
  if(resultSource!=='home'||(!summaryActive&&revealTotal<=1)||(!summaryActive&&revealQueue.length)||!save.reveal?.cards?.length){
    recap.hidden=true;
    return;
  }
  let newCount=0,vouchers=0,exp=0;
  for(const [uid,credit] of save.reveal.cards){
    if(!credit)newCount++;
    vouchers+=credit||0;
    const cardItem=loadCollectedPerson(uid);
    if(cardItem)exp+=LEVEL_CHARGE[cardItem.tier]??0;
  }
  recap.innerHTML=`<span>${safe(tr('本包收获'))}</span> · <span>${safe(tr('新卡'))} <b>${number(newCount)}</b></span> · <span>${safe(tr('兑换券'))} <b>+${number(vouchers)}</b></span> · <span>${safe(tr('经验'))} <b>+${number(exp)}</b></span>`;
  recap.hidden=false;
}
function breakthroughBadgeMarkup(copies,{showZero=false,compact=false}={}){
  const info=breakthroughInfo(copies);
  if(!info.copies||(info.copies===1&&!showZero))return '';
  if(info.core>0){
    const coreLabel=info.isMax?'MAX':String(info.core).padStart(2,'0');
    return `<span class="bt-badge bt-core${compact?' is-compact':''}${info.isMax?' is-max':''}" aria-label="${safe(tr(info.label))}"><img class="bt-core-bg" src="${safe(nikkeAssetUrl('logo/breakthrough/core-frame.webp'))}" alt="" aria-hidden="true"><b class="bt-core-num">${safe(coreLabel)}</b></span>`;
  }
  const starOn=nikkeAssetUrl('logo/breakthrough/star-filled.webp');
  const starOff=nikkeAssetUrl('logo/breakthrough/star-empty.webp');
  const stars=Array.from({length:3},(_,i)=>`<img class="bt-star${i<info.stars?' is-on':''}" src="${safe(i<info.stars?starOn:starOff)}" alt="" aria-hidden="true">`).join('');
  return `<span class="bt-badge bt-stars${compact?' is-compact':''}" aria-label="${safe(tr(info.label))}">${stars}</span>`;
}
function renderDuplicateCredit(p){
  const entry=resultSource==='home'?save.reveal?.cards[save.reveal.index]:null;
  const amount=entry?.[1]??0;
  const entryCard=entry?cardByUid.get(entry[0]):null;
  const entryArt=entryCard?artworkById.get(entryCard.artworkId):null;
  const copyAfter=artworkHasBurstAnimation(entryArt)?(entry?.[2]??0):0;
  const showBt=copyAfter>=2&&copyAfter<=MAX_BREAKTHROUGH_COPIES;
  const badge=byId('resultReward');
  if((!amount&&!showBt)||p!==viewed){badge.hidden=true;}
  else{
    const parts=[];
    if(amount){
      parts.push(`<span>${safe(tr('重复兑换'))}</span><span aria-hidden="true">+</span>${walletMarkup(amount)}`);
    }
    if(showBt){
      const btInfo=breakthroughInfo(copyAfter);
      const btPrefix=amount?'':`${safe(tr('突破进阶'))} · `;
      parts.push(`<span class="result-bt-pill${btInfo.core?' is-core':''}">${breakthroughBadgeMarkup(copyAfter,{compact:true})}<span>${btPrefix}${safe(tr(btInfo.label))}</span></span>`);
    }
    badge.innerHTML=parts.join('');
    badge.hidden=false;
  }
  renderPackRecap();
}
function renderGuaranteeSeal(person,minimumTier){
  revealEpoch++;
  viewed=null;resultSource='home';summaryActive=false;
  cardStage.hidden=false;
  const summaryEl=byId('packSummaryView');if(summaryEl)summaryEl.hidden=true;
  endCeremony();
  clearCardHolo();
  renderCardStack(0);
  const company=nikkeForPerson(person)?.corporation;
  const companyCode=company?.code||'NIKKE';
  cardStage.className=`card-stage ${RARITIES[minimumTier].key} guarantee-sealed lit`;
  card.className='card rarity-frame show-back';
  card.innerHTML=`<div class="card-body"><div class="card-back" data-company="${safe(companyCode)}">${cardBackContents(company)}</div></div>`;
  for(const id of ['resultRarity','cardSideButton','cardVoiceButton','cardVoiceWave','favoriteButton','resultReward','packRecap','resultLoreBox']){const el=byId(id);if(el)el.hidden=true;}
  ctaRow.hidden=false;
  updateAgain('home');
  byId('againLabel').textContent=tr('揭开卡片');
  show('result');
  byId('againButton').focus({preventScroll:true});
  if(lastGuaranteeCueReveal!==save.reveal){lastGuaranteeCueReveal=save.reveal;sfx('guaranteePreReveal',minimumTier,true);}
}
function renderLoreBox(el,row,artwork){
  if(!el)return;
  const lore=typeof characterLoreFor==='function'?characterLoreFor(row,artwork):null;
  if(!lore){el.hidden=true;el.innerHTML='';return;}
  const quoteHtml=lore.quote?`<blockquote class="lore-quote">“${safe(lore.quote)}”</blockquote>`:'';
  const speaker=lore.kingdomSpeaker||'皇冠王国档案批注';
  const noteHtml=lore.kingdomNote?`<div class="lore-kingdom-note"><span class="lore-note-label">${safe(tr(speaker))}</span><p>${safe(lore.kingdomNote)}</p></div>`:'';
  el.innerHTML=quoteHtml+noteHtml;
  el.hidden=false;
}
function renderPerson(p,source,animate=false,opts={}){
  revealEpoch++;
  viewed=p;resultSource=source;summaryActive=false;
  cardStage.hidden=false;
  const summaryEl=byId('packSummaryView');if(summaryEl)summaryEl.hidden=true;
  byId('resultReward').hidden=true;
  if(byId('packRecap'))byId('packRecap').hidden=true;
  byId('favoriteButton').hidden=false;
  endCeremony();
  const reveal=animate&&!motion.matches;
  const nikke=nikkeForPerson(p);
  const artwork=nikkeArtwork(nikke,p);
  const cardName=(artwork&&typeof cardFaceName==='function'?cardFaceName(artwork):'')||localizedCharacterName(nikke);
  const cnLongClass=/[\u3400-\u9fff]/.test(cardName)?(cardName.length>16?' is-xlong-cn':cardName.length>9?' is-long-cn':''):'';
  const illustrationCard=!!nikke?.isIllustration;
  const artUrl=nikkeAssetUrl(artwork?.file);
  const company=nikke?.corporation;
  const companyCode=company?.code||'NIKKE';
  const showCornerBadges=!nikke?.hideCornerBadges;
  const companyUrl=nikkeAssetUrl(company?.logoFile);
  const squadLogoUrl=nikkeAssetUrl(nikke?.squad?.logoFile);
  const cornerWatermark=showCornerBadges
    ?(squadLogoUrl
      ?`<img class="nikke-squad-watermark" src="${safe(squadLogoUrl)}" alt="" aria-hidden="true" data-card-image decoding="async">`
      :(companyUrl?`<img class="nikke-company-watermark" src="${safe(companyUrl)}" alt="" aria-hidden="true" data-card-image decoding="async">`:''))
    :'';
  const cardUid=String(p.publicUid).padStart(6,'0');
  const element=nikke?.tags?.element?.[0]||'';
  const elementPresentation={
    Fire:['fire','#ff2a2a','rgba(255,42,42,.55)'],
    Water:['water','#28a8ff','rgba(40,168,255,.55)'],
    Electronic:['electric','#b366ff','rgba(179,102,255,.55)'],
    Wind:['wind','#3be08c','rgba(59,224,140,.55)'],
    Iron:['iron','#f0a830','rgba(240,168,48,.55)'],
  }[element];
  const [elementFile,elementAccent,elementGlow]=elementPresentation||['','#a7c7d0','rgba(167,199,208,.45)'];
  const elementMark=elementFile?`<img class="nikke-element-icon" src="${safe(nikkeAssetUrl(`logo/native/element/${elementFile}.webp`))}" alt="${safe(element)}" data-card-image decoding="async">`:'';
  const squadCode=nikke?.squad?.code||'';
  const squadTag=squadCode?`<span class="nikke-squad-tag">${safe(squadCode.toUpperCase())}</span>`:'';
  const burst=nikke?.tags?.burst?.[0]||'';
  const finish=nikkeFinishForPerson(p),tier=nikkeCardTier(p,nikke,finish),grade=CARD_RARITIES[tier].key;
  if(source==='home'&&save.reveal&&(p.tier>=3||tier>=3))fastOpenShownSsr.add(save.reveal.index);
  const artCopies=artwork?.id?artworkCopies(artwork.id):0;
  const btMarkup=artCopies>=2?`<div class="nikke-card-bt">${breakthroughBadgeMarkup(artCopies)}</div>`:'';
  const isPortraitCard=artwork?.family==='portrait';
  const isSignedCharacter=!illustrationCard&&nikkeBurstHasSignature(artwork,tier);
  const sigInfo=isSignedCharacter?buildCharacterSignature(nikke,artwork,tier,elementAccent):null;
  const rawCgTitleEn=nikke?.nameEn||'';
  const cgTitleEn=rawCgTitleEn&&rawCgTitleEn.trim().toLowerCase()!==cardName.trim().toLowerCase()?rawCgTitleEn:'';
  let overlayMarkup;
  if(illustrationCard){
    const cgTheme=nikke?.cgTheme==='light'?'light':'dark';
    const cgAccent=nikke?.cgAccent||(cgTheme==='light'?'#e86a92':'#00f0c8');
    card.dataset.cgTheme=cgTheme;
    card.style.setProperty('--nikke-accent',cgAccent);
    card.style.setProperty('--nikke-accent-glow',rgba(cgAccent,.55));
    overlayMarkup=`<div class="nikke-hud-frame" aria-hidden="true"><i class="corner-bl"></i><i class="corner-br"></i></div>
      <div class="nikke-archive is-cg-minimal"><span class="nikke-uid">UID.${safe(cardUid)}</span>${btMarkup}</div>
      <div class="nikke-nameplate"><div class="nikke-name"><h2 id="personName" tabindex="-1" data-localized-name>${safe(cardName)}</h2>${cgTitleEn?`<div class="cg-title-en">${safe(cgTitleEn)}</div>`:''}</div><i class="nikke-accent-bar" aria-hidden="true"></i></div>`;
  }else{
    delete card.dataset.cgTheme;
    card.style.setProperty('--nikke-accent',elementAccent);
    card.style.setProperty('--nikke-accent-glow',elementGlow);
    const nameEn=nikke?.nameEn||'';
    const sameName=Boolean(nameEn)&&cardName.trim().toLowerCase()===nameEn.trim().toLowerCase();
    const primaryName=sameName?cardName:nameEn;
    const nameEnLen=primaryName.length;
    const nameEnClass=nameEnLen>26?' is-xxlong-name':nameEnLen>16?' is-xlong-name':nameEnLen>10?' is-long-name':'';
    const squadNameCn=nikke?.squad?.name||'';
    const nameEnMarkup=sameName
      ?`<h2 id="personName" class="nikke-name-en${nameEnClass}" tabindex="-1" data-localized-name>${safe(cardName)}</h2>`
      :(nameEn?`<div class="nikke-name-en${nameEnClass}">${safe(nameEn)}</div>`:'');
    const nameSubMarkup=sameName
      ?(LANG==='en'?`<h2 data-localized-name>${safe(localizedCharacterName(nikke,'ko'))}</h2>`:(squadNameCn?`<span class="nikke-name-sub">${safe(squadNameCn)}</span>`:''))
      :`<h2 id="personName" class="${cnLongClass.trim()}" tabindex="-1" data-localized-name>${safe(cardName)}</h2>`;
    if(tier===0){
      const nameSubRow=nameSubMarkup?`<div class="nikke-name-cn-row">${nameSubMarkup}</div>`:'';
      overlayMarkup=`<div class="nikke-archive is-plain"><span class="nikke-uid">UID.${safe(cardUid)}</span>${btMarkup}</div>
        <div class="nikke-nameplate is-plain">
          <div class="nikke-identity-row"><div class="nikke-name">${nameEnMarkup}${nameSubRow}</div></div>
        </div>`;
    }else if(tier===1){
      const nameSubRow=nameSubMarkup?`<div class="nikke-name-cn-row">${nameSubMarkup}</div>`:'';
      overlayMarkup=`<div class="nikke-hud-frame is-minimal" aria-hidden="true"><i class="corner-bl"></i><i class="corner-br"></i></div>
        <div class="nikke-archive is-plain"><span class="nikke-uid">UID.${safe(cardUid)}</span>${btMarkup}</div>
        <div class="nikke-nameplate is-compact">
          <div class="nikke-identity-row">${elementMark}<div class="nikke-name">${nameEnMarkup}${nameSubRow}</div></div>
        </div>`;
    }else{
      const nameSubRow=(nameSubMarkup||squadTag)?`<div class="nikke-name-cn-row">${nameSubMarkup}${squadTag}</div>`:'';
      const archiveLine=`${sigInfo?'SIGNED':'NIKKE ARCHIVE'}${burst?` // BURST ${burst}`:''}`;
      overlayMarkup=`<div class="nikke-hud-frame" aria-hidden="true"><i class="corner-bl"></i><i class="corner-br"></i></div>
        <div class="nikke-archive"><span class="nikke-corp-tag">${safe(companyCode)}</span><span class="nikke-uid">UID.${safe(cardUid)}</span>${btMarkup}</div>
        ${sigInfo?sigInfo.markup:''}
        <div class="nikke-nameplate">
          <div class="nikke-identity-row">${elementMark}<div class="nikke-name">${nameEnMarkup}${nameSubRow}</div></div>
          <div class="nikke-tactical-footer"><i class="nikke-accent-bar"></i><span>${safe(archiveLine)}</span></div>
        </div>`;
    }
  }
  const visualFinish=finish.visualEffect||finish.code;
  cardStage.className='card-stage '+grade+' finish-'+visualFinish+(reveal?'':' lit');
  clearCardHolo();
  byId('resultRarity').hidden=true;
  cardSideButton.hidden=true;
  if(cardVoiceButton)cardVoiceButton.hidden=true;
  if(byId('resultLoreBox'))byId('resultLoreBox').hidden=true;
  cardSideButton.setAttribute('aria-label',tr('查看卡背'));cardSideButton.title=tr('查看卡背');
  if(sigInfo){card.dataset.sigInk=sigInfo.ink;card.dataset.sigPos=sigInfo.pos;card.dataset.sigFont=sigInfo.font;}
  else{delete card.dataset.sigInk;delete card.dataset.sigPos;delete card.dataset.sigFont;}
  card.className=`card holo-card rarity-frame ${grade} finish-${visualFinish}${illustrationCard?' cg-card':''}${isPortraitCard?' portrait-card':''}${sigInfo?' character-signed':''}${reveal?' hold':''}`;
  renderCardStack(source==='home'&&revealTotal>1?revealTotal:0,reveal,company);
  card.innerHTML=`<div class="card-body"><div class="card-back" aria-hidden="true" data-company="${safe(companyCode)}">${cardBackContents(company)}</div><div class="foil-skin" aria-hidden="true"><i></i></div><div class="card-inner">
    <div class="nikke-face"><div class="holo-card__rotator"><div class="holo-card__front">
    <div class="portrait">${nikkeArtworkMarkup(artUrl,false,isPortraitCard)}</div>
    ${cornerWatermark}<div class="nikke-vignette" aria-hidden="true"></div>
    <div class="holo-card__shine" aria-hidden="true"></div><div class="holo-card__glare" aria-hidden="true"></div>
    <div class="nikke-card-overlay">${overlayMarkup}</div></div></div></div></div></div>`;
  const squadWatermark=card.querySelector('.nikke-squad-watermark');
  if(squadWatermark){
    if(squadWatermark.complete&&squadWatermark.naturalWidth)fitSquadWatermark(squadWatermark);
    else squadWatermark.addEventListener('load',()=>fitSquadWatermark(squadWatermark),{once:true});
  }
  if(LANG!=='zh')trNode(card);
  byId('resultBackLabel').textContent=source==='binder'?'返回图鉴':(source==='summary'?'返回合集':(source==='stage-reveal'?'返回总览':(source==='market'?'返回商店':'返回开包')));
  updateAgain(source);
  ctaRow.hidden=source==='binder';
  favoriteState();
  renderLoreBox(byId('resultLoreBox'),nikke,artwork);
  counters();show('result');
  setupTwinkles();
  ctaRow.classList.toggle('waiting',reveal);
  syncCardVoiceWave();
  if(reveal)ceremony(p,source==='home'||source==='market'||source==='stage-reveal'||source==='npc-gift',opts);
  else {
    presentCardSurface();
    if(animate){if(source==='home'||source==='market'||source==='stage-reveal'||source==='npc-gift')playCharacterVoice(p);sfx('reveal',Math.min(tier,4),true);}
    if((source==='home'||source==='market')&&!revealQueue.length)checkTrophies();
  }
}
