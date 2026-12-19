const PACK_GLOW=[[.72,.78,.9],[.25,.5,1],[.6,.35,1],[1,.62,.15],[1,.55,.8]];
function setTear(value){
  progress=clamp(value,0,1);
  const p=progress;
  packWrap.classList.toggle('torn',p>0);
  packWrap.style.setProperty('--tear',(p*100).toFixed(3)+'%');
  const tier=glowTier();
  const glow=Math.min(tier>=2?1:.72,p*3.2);
  packWrap.dataset.tier=String(tier);
  packWrap.style.setProperty('--shine',glow.toFixed(3));
  pack3d.glow=PACK_GLOW[tier];
  wakePack();
}
function tearPoint(){
  const rect=pouch.getBoundingClientRect();
  return [rect.x+rect.width*progress,rect.y+rect.height*.125];
}
// The wrapper gives no hint about cards until the opening has been committed.
const glowTier=()=>0;
function cancelTearFrame(){
  if(tearFrame)cancelAnimationFrame(tearFrame);
  tearFrame=0;
}
function springBack(){
  cancelTearFrame();
  if(progress===0||motion.matches){setTear(0);return;}
  const start=performance.now();
  const distance=progress;
  const frequency=16;
  function tick(now){
    const time=Math.max(0,(now-start)/1000);
    const left=distance*(1+frequency*time)*Math.exp(-frequency*time);
    if(left<.0015||time>.56){
      tearFrame=0;
      setTear(0);
      return;
    }
    setTear(left);
    tearFrame=requestAnimationFrame(tick);
  }
  tearFrame=requestAnimationFrame(tick);
}
function dismissGuide(){
  if(save.guideSeen)return;
  save.guideSeen=true;
  packWrap.classList.add('has-interacted');
  storeSave();
}
function beginGrip(event){
  if(opening||swapping||dialog.open||screen!=='home'||grip||event.button!==0||!event.isPrimary)return;
  if(!hasPack())return; // nothing left to open
  if(chestBusy&&shownCount(save.currentPack)<1)cancelChestFlights();
  cancelTearFrame();
  clickBlocked=false;
  dismissGuide();
  const control=event.currentTarget;
  const width=control.getBoundingClientRect().width;
  grip={id:event.pointerId,x:event.clientX,y:event.clientY,start:progress,control,active:false,
    travel:clamp(width*.72,92,170)};
  control.setPointerCapture(event.pointerId);
  control.classList.add('dragging');
  packWrap.classList.add('gripped');
  wakePack();
  audio();
}
function clearGrip(){
  const {control,id}=grip;
  grip=null;
  tearStop();
  control.classList.remove('dragging');
  packWrap.classList.remove('gripped');
  if(control.hasPointerCapture(id))control.releasePointerCapture(id);
}
function gripProgress(clientX){
  const distance=grip.start*grip.travel+clientX-grip.x;
  return distance>=grip.travel-3?1:clamp(distance/grip.travel,0,1);
}
function moveGrip(event){
  if(grip?.id!==event.pointerId||opening)return;
  const dx=event.clientX-grip.x,dy=event.clientY-grip.y;
  if(Math.hypot(dx,dy)>=dragThreshold)clickBlocked=true;
  if(!grip.active){
    if(Math.abs(dx)<dragThreshold||Math.abs(dx)<Math.abs(dy)*.58)return;
    if(dx<0&&grip.start===0)return;
    grip.active=true;
    tearStart();
  }
  const value=gripProgress(event.clientX);
  const delta=value-progress;
  tearDrive(Math.abs(delta),value);
  if(delta>.004){
    const [x,y]=tearPoint();
    emit(x,y,delta>.03?3:1,{colors:TIER_COLORS[glowTier()],angle:-Math.PI/2.4,spread:1.9,speed:[40,220],life:[.3,.7],size:[.7,1.9],gravity:380,drag:2.2});
  }
  if(value>=1){
    cancelTearFrame();
    setTear(1);
    clearGrip();
    finishPack();
    return;
  }
  cancelTearFrame();
  tearFrame=requestAnimationFrame(()=>{
    tearFrame=0;
    setTear(value);
  });
}
function endGrip(event){
  if(grip?.id!==event.pointerId)return;
  const released=event.type==='pointerup';
  const tap=released&&!grip.active&&Math.hypot(event.clientX-grip.x,event.clientY-grip.y)<10;
  if(!tap)clickBlocked=true;
  if(released&&grip.active)setTear(gripProgress(event.clientX));
  clearGrip();
  if(progress>=1){cancelTearFrame();finishPack();}
  else if(tap){clickBlocked=false;autoTear(event);}
  else springBack();
}
function autoTear(event){
  if(opening||swapping||grip||dialog.open||screen!=='home'||(event.detail>0&&clickBlocked))return;
  if(!hasPack())return;
  dismissGuide();
  cancelTearFrame();
  animateTear();
}
function animateTear(batchCount=1){
  sfx('tear');
  opening=true;
  pouch.setAttribute('aria-busy','true');
  const from=progress;
  const started=performance.now();
  const duration=(motion.matches?240:760)*(1-from);
  let sparkAt=0;
  function animate(now){
    try{
    const linear=duration>0?clamp((now-started)/duration,0,1):1;
    const step=linear<.5?2*linear*linear:1-Math.pow(-2*linear+2,2)/2;
    setTear(from+(1-from)*step);
    if(now-sparkAt>28){
      sparkAt=now;
      const [x,y]=tearPoint();
      emit(x,y,2,{colors:TIER_COLORS[glowTier()],angle:-Math.PI/2.4,spread:1.9,speed:[50,240],life:[.3,.7],size:[.7,1.9],gravity:380,drag:2.2});
    }
    if(linear<1){
      tearFrame=requestAnimationFrame(animate);
      return;
    }
    tearFrame=0;
    opening=false;
    finishPack(batchCount);
    }catch(e){console.warn('Pack animation interrupted',e);recoverPackInput();}
  }
  tearFrame=requestAnimationFrame(animate);
}
function autoBatchTear(){
  if(opening||swapping||grip||dialog.open||screen!=='home'||!hasPack())return;
  if((save.level?.lv??1)<BATCH_OPEN_UNLOCK_LV)return;
  if(packCards(save.currentPack)!==1||shownCount(save.currentPack)<2)return;
  const count=Math.min(5,shownCount(save.currentPack));
  dismissGuide();
  cancelTearFrame();
  animateTear(count);
}
byId('openBatchButton')?.addEventListener('click',autoBatchTear);
pouch.addEventListener('click',autoTear);
pouch.addEventListener('pointerdown',beginGrip);
pouch.addEventListener('pointermove',moveGrip);
pouch.addEventListener('pointerup',endGrip);
pouch.addEventListener('pointercancel',endGrip);
pouch.addEventListener('lostpointercapture',endGrip);
let fastOpenMode=false,fastOpenBusy=false,fastOpenShownSsr=new Set(),summaryActive=false;
let royalStage=null,lastStagePack={key:'base:5',batch:1};
function clearRoyalStageTimers(){
  if(!royalStage)return;
  for(const id of royalStage.timers)clearTimeout(id);
  royalStage.timers.clear();
}
function royalStageCleanup(){
  clearRoyalStageTimers();
  const beam=byId('royalStageBeam');
  if(beam){beam.className='royal-stage-beam';beam.hidden=true;}
  const summaryEl=byId('packSummaryView');
  if(summaryEl)summaryEl.classList.remove('is-royal-stage');
  royalStage=null;
}
function royalStageTimer(ms,run){
  if(!royalStage)return 0;
  const mine=royalStage;
  const id=setTimeout(()=>{
    if(royalStage!==mine)return;
    mine.timers.delete(id);
    run();
  },ms);
  mine.timers.add(id);
  return id;
}
function isRoyalStageEligible(packKey,batchCount){
  if(batchCount>1)return (save.level?.lv??1)>=BATCH_OPEN_UNLOCK_LV&&save.batchStageMode!==false;
  const stageUnlocked=(save.draws||0)>=5||save.starterUrSeen===true;
  return stageUnlocked&&save.batchStageMode!==false&&packCards(packKey)===5;
}
function royalStageHeaderMarkup(r){
  if(!royalStage)return '';
  const revealed=royalStage.up.filter(Boolean).length;
  const status=royalStage.phase==='done'
    ?`${safe(tr('共'))} ${number(r.cards.length)} ${safe(tr('张'))} · ${safe(tr('点击卡片可查看详情'))}`
    :royalStage.phase==='wait'
      ?safe(tr('检测到高阶档案 · 点击封印卡揭晓'))
      :`${safe(tr('档案展开中'))} · ${number(revealed)} / ${number(r.cards.length)}`;
  return `<div class="pack-summary-head"><b>${safe(tr('皇冠典藏展开'))}</b><span>${status}</span></div>`;
}
function packTileBreakthroughBadge(copyAfter,art){
  if(!artworkHasBurstAnimation(art))return '';
  if(!Number.isInteger(copyAfter)||copyAfter<2||copyAfter>MAX_BREAKTHROUGH_COPIES)return '';
  return `<span class="album-bt-badge" aria-hidden="true">${breakthroughBadgeMarkup(copyAfter,{compact:true})}</span>`;
}
function royalStageTilesMarkup(r,justRevealed=-1){
  return r.cards.map(([uid,credit,copyAfter],i)=>{
    const cardItem=loadCollectedPerson(uid);
    if(!cardItem)return '';
    const nikke=nikkeForPerson(cardItem),artwork=nikkeArtwork(nikke,cardItem);
    const tier=nikkeCardTier(cardItem,nikke,nikkeFinishForPerson(cardItem));
    const isUp=!!royalStage?.up[i];
    if(!isUp){
      const waiting=royalStage?.phase==='wait'&&royalStage.pendingIndex===i;
      const isFakeSsr=!!royalStage?.fakeSsrIndices?.has(i);
      const apparentTier=tier>=4&&!isFakeSsr?4:tier>=3?3:tier;
      const glowCls=apparentTier>=4?' is-glow-rainbow':apparentTier===3?' is-glow-orange':'';
      const company=nikke?.corporation;
      const companyCode=company?.code||'NIKKE';
      const prompt=waiting
        ?`<span class="royal-wait-badge">${safe(tr('点击翻开'))}</span>`
        :'';
      return `<button type="button" class="pack-summary-tile royal-stage-card is-down${waiting?' is-waiting-high'+glowCls:''}" data-summary-index="${i}" data-company="${safe(companyCode)}" aria-label="${safe(tr(waiting?'点击翻开':'待揭晓档案'))}">
        <span class="royal-card-back" data-company="${safe(companyCode)}">${cardBackContents(company)}</span>
        ${prompt}
      </button>`;
    }
    const isPortrait=artwork?.family==='portrait'||artwork?.family==='other';
    const finish=nikkeFinishForPerson(cardItem);
    const grade=CARD_RARITIES[tier].key,rarityLabel=CARD_RARITIES[tier].label;
    const artUrl=nikkeAssetUrl(artwork?.file);
    const pocket=artUrl?nikkeArtworkMarkup(artUrl,true,isPortrait):'<span class="album-placeholder" aria-hidden="true"></span>';
    const tag=credit
      ?`<span class="pack-summary-credit" aria-label="${safe(tr('券'))} +${number(credit)}"><img class="currency-icon" src="${safe(nikkeAssetUrl('logo/crown_voucher.svg'))}" alt="" aria-hidden="true"><b aria-hidden="true">+${number(credit)}</b></span>`
      :`<span class="pack-summary-new">NEW</span>`;
    const btBadge=packTileBreakthroughBadge(copyAfter,artwork);
    const tierCls=tier>=4?' is-ur':tier===3?' is-ssr':'';
    const landCls=justRevealed===i?' just-landed':'';
    return `<button type="button" class="pack-summary-tile royal-stage-card is-up${tierCls}${landCls}" data-summary-index="${i}">
      <span class="album-pocket${isPortrait?' portrait-tile':''}">${pocket}${btBadge}</span>
      <span class="pack-summary-badge"><span class="rarity ${grade}">${rarityGlyphMarkup(grade,rarityLabel)}</span>${tag}</span>
      <span class="pack-summary-name">${safe((artwork&&typeof cardFaceName==='function'?cardFaceName(artwork):'')||localizedCharacterName(nikke))}</span>
      <span class="pack-summary-meta"><span>${safe(localizedFinishName(finish))}</span></span>
    </button>`;
  }).join('');
}
function renderRoyalStage(justRevealed=-1){
  const r=save.reveal,summaryEl=byId('packSummaryView');
  if(!r?.cards?.length||!summaryEl||!royalStage)return;
  summaryEl.classList.add('is-royal-stage');
  summaryEl.innerHTML=`${royalStageHeaderMarkup(r)}<div class="pack-summary-grid royal-stage-grid" data-count="${r.cards.length}">${royalStageTilesMarkup(r,justRevealed)}</div>`;
  summaryEl.hidden=false;
  updateAgain('home');
}
function startRoyalStage(skipBeam=false,newCharIndices=new Set()){
  const r=save.reveal,summaryEl=byId('packSummaryView');
  if(!r?.cards?.length||!summaryEl){displayPackReveal(true);return;}
  royalStageCleanup();
  revealEpoch++;
  summaryActive=true;viewed=null;resultSource='home';
  revealTotal=r.cards.length;revealQueue=[];
  endCeremony();clearCardHolo();renderCardStack(0);
  cardStage.hidden=true;
  for(const id of ['resultRarity','cardSideButton','cardVoiceButton','cardVoiceWave','favoriteButton','resultReward','packRecap','fastOpenHint','resultLoreBox']){
    const el=byId(id);if(el)el.hidden=true;
  }
  const fakeSsrIndices=new Set();
  let apparentBestTier=0;
  r.cards.forEach(([uid],i)=>{
    const t=Math.min(4,nikkeCardTier(loadCollectedPerson(uid)));
    if(t>=4&&Math.random()<0.30){
      fakeSsrIndices.add(i);
      apparentBestTier=Math.max(apparentBestTier,3);
    }else{
      apparentBestTier=Math.max(apparentBestTier,t);
    }
  });
  const bestTier=apparentBestTier;
  royalStage={phase:skipBeam||motion.matches?'fly':'beam',up:r.cards.map(()=>false),timers:new Set(),pendingIndex:-1,doneAt:0,bestTier,newCharIndices,fakeSsrIndices};
  ctaRow.classList.remove('waiting');ctaRow.hidden=false;
  show('result');
  if(motion.matches){
    for(let i=0;i<r.cards.length;i++){
      const item=loadCollectedPerson(r.cards[i][0]);
      if((!item||nikkeCardTier(item)<3)&&!newCharIndices.has(i))royalStage.up[i]=true;
    }
    renderRoyalStage();
    royalStageFlipNext();
    return;
  }
  if(skipBeam){
    renderRoyalStage();
    royalStageFlyIn();
    return;
  }
  summaryEl.classList.add('is-royal-stage');
  summaryEl.innerHTML=`${royalStageHeaderMarkup(r)}<div class="pack-summary-grid royal-stage-grid is-beam-pre" data-count="${r.cards.length}">${royalStageTilesMarkup(r)}</div>`;
  summaryEl.hidden=false;
  updateAgain('home');
  const beam=byId('royalStageBeam'),grade=CARD_RARITIES[bestTier].key;
  if(beam){beam.hidden=false;beam.className='royal-stage-beam '+grade;void beam.offsetWidth;beam.classList.add('go');}
  dimTo(.72);
  sfx('swell',bestTier,true);
  const cx=innerWidth/2,cy=innerHeight*.44,colors=TIER_COLORS[bestTier];
  if(typeof converge==='function')converge(cx,cy,32,{colors,radius:Math.min(innerWidth,innerHeight)*.42,duration:.5,swirl:2.2});
  if(typeof emit==='function')emit(cx,cy,22,{colors,spread:TAU,speed:[90,320],life:[.5,1.1],size:[1.4,3.2],gravity:-30,drag:2,shard:true});
  royalStageTimer(500,()=>{
    if(typeof slash==='function')slash(cx,cy,{color:colors[0],width:innerWidth*.95,duration:.5});
    if(typeof ripples==='function')ripples(cx,cy,colors,2,Math.max(innerWidth,innerHeight)*.52,1.2,.18);
    if(beam)beam.classList.add('out');
    dimTo(0);
    royalStageFlyIn();
  });
}
function royalStageFlyIn(){
  if(!royalStage)return;
  royalStage.phase='fly';
  const beam=byId('royalStageBeam');
  if(beam)beam.className='royal-stage-beam';
  renderRoyalStage();
  const tiles=[...byId('packSummaryView').querySelectorAll('.royal-stage-card')];
  const rects=tiles.map(t=>t.getBoundingClientRect());
  const cx=innerWidth/2,cy=innerHeight*.44;
  tiles.forEach((tile,i)=>{
    const r=rects[i],dx=cx-(r.x+r.width/2),dy=cy-(r.y+r.height/2),tilt=(i-(tiles.length-1)/2)*7;
    const delay=i*55;
    if(typeof tile.animate==='function'){
      tile.animate([
        {transform:`translate(${dx}px,${dy}px) scale(.35) rotate(${tilt}deg)`,opacity:0},
        {opacity:1,offset:.25},
        {transform:'translate(0,-4px) scale(1.04)',offset:.76},
        {transform:'none',opacity:1},
      ],{duration:340,delay,easing:'cubic-bezier(.22,.7,.3,1)',fill:'backwards'});
    }
    royalStageTimer(delay+240,()=>sfx('cell',i));
  });
  royalStageTimer(tiles.length*55+360,()=>{
    if(!royalStage)return;
    royalStage.phase='flip';
    royalStageFlipNext();
  });
}
function royalStageBurstTile(i,tier){
  const tile=byId('packSummaryView')?.querySelector(`[data-summary-index="${i}"]`);
  if(!tile||motion.matches||typeof emit!=='function')return;
  const r=tile.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,colors=TIER_COLORS[Math.min(tier,4)];
  emit(x,y,tier>=2?16:8,{colors,spread:TAU,speed:[50,tier>=2?210:120],life:[.35,.8],size:[1.1,2.5],gravity:30,drag:2.1,jitter:r.width*.3,shard:tier>=2});
  if(tier>=2&&typeof ripples==='function')ripples(x,y,colors,2,Math.max(r.width,r.height)*1.4,.9,.16);
}
function royalStageFlipNext(){
  const r=save.reveal;
  if(!royalStage||!r?.cards?.length)return;
  const next=royalStage.up.findIndex(v=>!v);
  if(next===-1){royalStageComplete();return;}
  const cardItem=loadCollectedPerson(r.cards[next][0]);
  const tier=cardItem?nikkeCardTier(cardItem):0;
  if(tier>=3){
    royalStage.phase='wait';
    royalStage.pendingIndex=next;
    renderRoyalStage();
    const isFakeSsr=!!royalStage.fakeSsrIndices?.has(next);
    const apparentTier=tier>=4&&!isFakeSsr?4:3;
    sfx('guaranteePreReveal',apparentTier,true);
    const tile=byId('packSummaryView')?.querySelector(`[data-summary-index="${next}"]`);
    if(tile&&!motion.matches&&typeof ripples==='function'){
      const rect=tile.getBoundingClientRect();
      ripples(rect.x+rect.width/2,rect.y+rect.height/2,TIER_COLORS[apparentTier],2,Math.max(rect.width,rect.height)*1.6,1.2,.2);
    }
    byId('againButton')?.focus({preventScroll:true});
    return;
  }
  if(royalStage.newCharIndices?.has(next)){
    if(motion.matches){royalStageRevealHighCard(next);return;}
    royalStageTimer(180,()=>royalStageRevealHighCard(next));
    return;
  }
  royalStage.up[next]=true;
  renderRoyalStage(next);
  sfx(tier===2?'reveal':'flip',tier,true);
  royalStageBurstTile(next,tier);
  royalStageTimer(150,royalStageFlipNext);
}
async function royalStageRevealHighCard(index){
  const r=save.reveal;
  if(!royalStage||!r?.cards?.[index])return;
  clearRoyalStageTimers();
  royalStage.phase='inspect';
  royalStage.pendingIndex=index;
  const unseal=!!r.seal&&index===r.cards.length-1;
  if(!(await syncRevealCursorTo(index,unseal))){counters();return;}
  const cardItem=loadCollectedPerson(r.cards[index][0]);
  if(!cardItem){returnToRoyalStage();return;}
  const ssrToUr=!!royalStage.fakeSsrIndices?.has(index);
  renderPerson(cardItem,'stage-reveal',true,{ssrToUr});
}
function returnToRoyalStage(){
  const r=save.reveal;
  if(!royalStage||!r?.cards?.length){prepareNext();return;}
  const revealedIdx=royalStage.pendingIndex;
  if(revealedIdx>=0&&revealedIdx<royalStage.up.length)royalStage.up[revealedIdx]=true;
  royalStage.pendingIndex=-1;
  revealEpoch++;
  endCeremony();clearCardHolo();renderCardStack(0);
  cardStage.hidden=true;
  summaryActive=true;viewed=null;resultSource='home';
  for(const id of ['resultRarity','cardSideButton','cardVoiceButton','cardVoiceWave','favoriteButton','resultReward','fastOpenHint','resultLoreBox']){
    const el=byId(id);if(el)el.hidden=true;
  }
  ctaRow.classList.remove('waiting');ctaRow.hidden=false;
  const moreLeft=royalStage.up.some(v=>!v);
  royalStage.phase=moreLeft?'flip':'done';
  show('result');
  renderRoyalStage(revealedIdx);
  if(revealedIdx>=0){
    const item=loadCollectedPerson(r.cards[revealedIdx][0]);
    if(item)royalStageBurstTile(revealedIdx,nikkeCardTier(item));
  }
  if(moreLeft)royalStageTimer(260,royalStageFlipNext);
  else royalStageComplete();
}
function royalStageComplete(){
  if(!royalStage)return;
  clearRoyalStageTimers();
  royalStage.phase='done';
  royalStage.doneAt=performance.now();
  renderRoyalStage();
  renderPackRecap();
  checkTrophies();
  byId('againButton')?.focus({preventScroll:true});
}
async function againFromRoyalStage(){
  if(!royalStage||royalStage.phase!=='done')return;
  if(performance.now()-royalStage.doneAt<450)return;
  const {key,batch}=lastStagePack;
  await prepareNext();
  if(opening||swapping||grip||dialog.open||screen!=='home')return;
  const stock=shownCount(key);
  if(batch>1&&packCards(key)===1&&stock>=2){
    save.currentPack=key;syncCurrentPack();
    animateTear(Math.min(5,stock));
  }else if(stock>=1){
    save.currentPack=key;syncCurrentPack();
    animateTear(1);
  }
}
async function prepareNext(){
  if(opening)return;
  revealEpoch++;
  royalStageCleanup();
  if(save.reveal){
    const closed=rankedApi
      ? (await rankedPlay.action({type:'close',draws:save.draws,index:save.reveal.index}))?.changed
      : commitSave(()=>{save.reveal=null;});
    if(!closed){counters();return;}
  }
  fastOpenMode=false;fastOpenBusy=false;fastOpenShownSsr.clear();summaryActive=false;
  cardStage.hidden=false;
  const summaryEl=byId('packSummaryView');if(summaryEl)summaryEl.hidden=true;
  const hintEl=byId('fastOpenHint');if(hintEl)hintEl.hidden=true;
  endCeremony();
  revealQueue=[];
  renderCardStack(0);
  show('home');
  syncCurrentPack();checkTrophies();if(trophyReady){dockToQueue();updateMarketDot();}setTimeout(playCharge,350);
  cancelTearFrame();
  setTear(0);
  if(!mobileRender)pouch.focus({preventScroll:true});
}
function isSealedGuarantee(){
  const r=save.reveal;
  return !!r?.seal&&r.index===r.cards.length-1&&!r.unsealed;
}
function displayPackReveal(animate=false){
  const r=save.reveal;
  if(!r)return;
  revealTotal=r.cards.length;
  revealQueue=r.cards.slice(r.index+1).map(([uid])=>loadCollectedPerson(uid));
  if(isSealedGuarantee()){renderGuaranteeSeal(loadCollectedPerson(r.cards[r.index][0]),r.seal);return;}
  renderPerson(loadCollectedPerson(r.cards[r.index][0]),'home',animate);
}
function restorePackReveal(){displayPackReveal();}
function findNextFastSsrIndex(){
  const r=save.reveal;
  if(!r?.cards?.length)return -1;
  const start=isSealedGuarantee()?r.index:r.index+1;
  for(let i=start;i<r.cards.length;i++){
    if(fastOpenShownSsr.has(i))continue;
    const cardItem=loadCollectedPerson(r.cards[i][0]);
    if(cardItem&&(cardItem.tier>=3||nikkeCardTier(cardItem)>=3))return i;
  }
  return -1;
}
async function syncRevealCursorTo(targetIndex,unseal=false){
  const r=save.reveal;
  if(!r?.cards?.length)return false;
  const clamped=Math.max(r.index,Math.min(targetIndex,r.cards.length-1));
  if(rankedApi){
    let guard=save.reveal.cards.length+1;
    while(save.reveal&&save.reveal.index<clamped&&guard-->0){
      const res=await rankedPlay.action({type:'next',draws:save.draws,index:save.reveal.index});
      if(!res?.changed)return false;
    }
    if(!save.reveal||save.reveal.index<clamped)return false;
    if(unseal&&isSealedGuarantee()){
      const res=await rankedPlay.action({type:'reveal',draws:save.draws,index:save.reveal.index});
      if(!res?.changed)return false;
    }
    return true;
  }
  return commitSave(()=>{
    save.reveal.index=clamped;
    if(unseal&&save.reveal.seal&&clamped===save.reveal.cards.length-1)save.reveal.unsealed=true;
  });
}
function renderPackSummaryGrid(){
  const r=save.reveal;
  const summaryEl=byId('packSummaryView');
  if(!r?.cards?.length||!summaryEl){prepareNext();return;}
  revealEpoch++;
  royalStageCleanup();
  summaryActive=true;viewed=null;resultSource='home';
  revealTotal=r.cards.length;revealQueue=[];
  endCeremony();clearCardHolo();renderCardStack(0);
  cardStage.hidden=true;
  for(const id of ['resultRarity','cardSideButton','cardVoiceButton','cardVoiceWave','favoriteButton','resultReward','fastOpenHint','resultLoreBox']){
    const el=byId(id);if(el)el.hidden=true;
  }
  ctaRow.classList.remove('waiting');ctaRow.hidden=false;
  const tiles=r.cards.map(([uid,credit,copyAfter],i)=>{
    const cardItem=loadCollectedPerson(uid);
    if(!cardItem)return '';
    const nikke=nikkeForPerson(cardItem),artwork=nikkeArtwork(nikke,cardItem);
    const isPortrait=artwork?.family==='portrait'||artwork?.family==='other';
    const finish=nikkeFinishForPerson(cardItem),tier=nikkeCardTier(cardItem,nikke,finish);
    const grade=CARD_RARITIES[tier].key,rarityLabel=CARD_RARITIES[tier].label;
    const artUrl=nikkeAssetUrl(artwork?.file);
    const pocket=artUrl?nikkeArtworkMarkup(artUrl,true,isPortrait):'<span class="album-placeholder" aria-hidden="true"></span>';
    const tag=credit
      ?`<span class="pack-summary-credit" aria-label="${safe(tr('券'))} +${number(credit)}"><img class="currency-icon" src="${safe(nikkeAssetUrl('logo/crown_voucher.svg'))}" alt="" aria-hidden="true"><b aria-hidden="true">+${number(credit)}</b></span>`
      :`<span class="pack-summary-new">NEW</span>`;
    const btBadge=packTileBreakthroughBadge(copyAfter,artwork);
    const tierCls=tier>=4?' is-ur':tier===3?' is-ssr':'';
    return `<button type="button" class="pack-summary-tile${tierCls}" data-summary-index="${i}">
      <span class="album-pocket${isPortrait?' portrait-tile':''}">${pocket}${btBadge}</span>
      <span class="pack-summary-badge"><span class="rarity ${grade}">${rarityGlyphMarkup(grade,rarityLabel)}</span>${tag}</span>
      <span class="pack-summary-name">${safe((artwork&&typeof cardFaceName==='function'?cardFaceName(artwork):'')||localizedCharacterName(nikke))}</span>
      <span class="pack-summary-meta"><span>${safe(localizedFinishName(finish))}</span></span>
    </button>`;
  }).join('');
  summaryEl.innerHTML=`<div class="pack-summary-head"><b>${safe(tr('本次获得'))}</b><span>${safe(tr('共'))} ${number(r.cards.length)} ${safe(tr('张'))} · ${safe(tr('点击卡片可查看详情'))}</span></div><div class="pack-summary-grid">${tiles}</div>`;
  summaryEl.hidden=false;
  renderPackRecap();
  updateAgain('home');
  checkTrophies();
  show('result');
  byId('againButton').focus({preventScroll:true});
}
async function advanceFastOpen(){
  if(fastOpenBusy||!save.reveal?.cards?.length)return;
  fastOpenBusy=true;
  try{
    fastOpenMode=true;
    const nextSsr=findNextFastSsrIndex();
    if(nextSsr!==-1){
      const unseal=!!save.reveal.seal&&nextSsr===save.reveal.cards.length-1;
      if(!(await syncRevealCursorTo(nextSsr,unseal))){counters();return;}
      displayPackReveal(true);
      return;
    }
    if(!(await syncRevealCursorTo(save.reveal.cards.length-1,true))){counters();return;}
    renderPackSummaryGrid();
  }finally{
    fastOpenBusy=false;
  }
}
async function triggerFastOpen(){
  const r=save.reveal;
  if(screen!=='result'||resultSource!=='home'||summaryActive||dialog.open||rankedPlay?.busy||fastOpenBusy||cardStage.classList.contains('advancing')||!r?.cards?.length||r.cards.length<=1)return;
  const cur=r.cards[r.index]?loadCollectedPerson(r.cards[r.index][0]):null;
  const curTier=cur?Math.max(cur.tier||0,nikkeCardTier(cur)):0;
  const curPlayingSsr=!isSealedGuarantee()&&curTier>=3&&ctaRow.classList.contains('waiting');
  if(curPlayingSsr){
    fastOpenMode=true;
    fastOpenShownSsr.add(r.index);
    const hint=byId('fastOpenHint');if(hint)hint.hidden=true;
    return;
  }
  revealEpoch++;
  cardStage.classList.remove('advancing');
  resetCardSwipe();
  await advanceFastOpen();
}
function recoverPackInput(){
  cancelTearFrame();opening=false;clickBlocked=false;
  if(grip){try{clearGrip();}catch{grip=null;}}
  stage.classList.remove('opening');pack3d.flyStart=0;pouch.removeAttribute('aria-busy');
  try{setTear(0);}catch(e){console.warn('Pack visual recovery interrupted',e);}
}
async function finishPack(batchCount=1){
  if(opening||progress<1||save.reveal||!hasPack())return;
  fastOpenMode=false;fastOpenBusy=false;fastOpenShownSsr.clear();summaryActive=false;
  const openedPack=save.currentPack;
  const hadStarterUr=save.starterUrSeen===true;
  const ownedGroupsBefore=new Set();
  for(const key of save.keys||[]){
    const c=cardByUid.get(key);
    const a=c?artworkById.get(c.artworkId):null;
    if(a&&!a.row?.isIllustration&&a.albumGroup)ownedGroupsBefore.add(a.albumGroup);
  }
  const count=batchCount>1&&packCards(openedPack)===1?Math.min(5,batchCount,save.packs[openedPack]??0):1;
  opening=true;
  pouch.setAttribute('aria-busy','true');
  let people;
  try{
    let opened;
    if(rankedApi){
      const payload=count>1
        ?{type:'open',pack:openedPack,draws:save.draws,count}
        :{type:'open',pack:openedPack,draws:save.draws};
      const result=await rankedPlay.action(payload);
      opened=result?.changed;
      if(opened&&save.reveal)people=save.reveal.cards.map(([uid])=>cardByUid.get(uid));
    }else opened=commitSave(()=>{people=count>1?settlePackBatch(count):settlePack();});
    if(!opened||!people){
      recoverPackInput();
      counters();
      return;
    }
  }catch(error){
    console.error('Pack settlement interrupted',error);
    recoverPackInput();
    return;
  }
  const settledPack=openedPack;
  const newCharIndices=new Set();
  for(let i=0;i<people.length;i++){
    const a=artworkById.get(people[i].artworkId);
    if(a&&!a.row?.isIllustration&&a.albumGroup&&!ownedGroupsBefore.has(a.albumGroup)){
      ownedGroupsBefore.add(a.albumGroup);
      newCharIndices.add(i);
    }
  }
  const useRoyalStage=isRoyalStageEligible(settledPack,count)&&people.length>=2;
  if(useRoyalStage)lastStagePack={key:settledPack,batch:count};
  const starterSlot=!hadStarterUr&&save.starterUrSeen===true?people.length-1:-1;
  people.forEach((card,idx)=>{
    const xpUnits=idx===starterSlot?STARTER_UR_XP:(LEVEL_CHARGE[card.tier]??0);
    chargeQueue.push(chargeItem(card.tier,'pack',undefined,xpUnits));
  });
  counters();
  const rect=pouch.getBoundingClientRect();
  stage.classList.add('opening');
  pack3d.flyStart=performance.now();wakePack();
  window.setTimeout(()=>{
    stage.classList.remove('opening');
    pack3d.flyStart=0;
    opening=false;
    pouch.removeAttribute('aria-busy');
    try{
      setTear(0);
      if(useRoyalStage)startRoyalStage(false,newCharIndices);
      else displayPackReveal(true);
    }
    catch(error){
      console.error('Card presentation interrupted',error);
      recoverPackInput();
    }
  },motion.matches?45:470);
  const bestTier=Math.min(4,Math.max(0,...people.map(card=>nikkeCardTier(card))));
  try{burstFx(rect,bestTier);sfx('burst',bestTier);}catch(error){console.warn('Pack burst interrupted',error);}
}
