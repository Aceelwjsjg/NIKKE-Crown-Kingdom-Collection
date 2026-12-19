function openDialog(title,html){
  const heading=byId('dialogTitle');
  heading.textContent=title;
  byId('dialogBody').innerHTML=html;
  if(!dialog.open){
    returnFocus=document.activeElement;
    dialog.showModal();
    heading.focus({preventScroll:true});
    sfx('sheet');
  }
  dialog.scrollTop=0;
}
const cardStack=byId('cardStack');
function renderCardStack(total,faceDown=false,company=null){
  const hasStack=total>1,behind=hasStack?revealQueue.length:0;
  cardStage.classList.toggle('with-stack',hasStack);
  cardStage.classList.toggle('stack-pending',hasStack&&faceDown);
  if(!hasStack){
    cardStage.style.removeProperty('--stack-overhang');
    cardStack.replaceChildren();
    return;
  }
  const stepX=Math.min(8,28/(total-1)),stepY=Math.min(12,40/(total-1));
  cardStage.style.setProperty('--stack-step-x',`${stepX}px`);
  cardStage.style.setProperty('--stack-step-y',`${stepY}px`);
  cardStage.style.setProperty('--stack-overhang',`${behind*stepY}px`);
  const sheets=Array.from({length:behind},(_,i)=>{
    const sheet=document.createElement('div');
    sheet.className='stack-sheet';
    sheet.style.setProperty('--stack-depth',behind-i);
    return sheet;
  });
  if(faceDown){
    const cover=document.createElement('div');
    cover.className='stack-cover';
    if(company?.code)cover.dataset.company=company.code;
    cover.innerHTML=cardBackContents(company);
    sheets.push(cover);
  }
  cardStack.replaceChildren(...sheets);
}

function canAdvanceResult(){
  return screen==='result'&&resultSource!=='binder'&&!dialog.open&&
    !rankedPlay?.busy&&!fastOpenBusy&&!ctaRow.classList.contains('waiting')&&!cardStage.classList.contains('advancing');
}
function resetCardSwipe(settle=false){
  card.classList.toggle('swipe-reset',settle);
  card.classList.remove('swiping');
  for(const property of ['--swipe-x','--swipe-y','--swipe-angle'])card.style.removeProperty(property);
}
async function advanceResult(direction=-1){
  if(!canAdvanceResult())return;
  if(resultSource==='npc-gift'){
    sfx('commonReward');
    const cb=typeof npcGiftOnDone==='function'?npcGiftOnDone:null;
    if(typeof npcGiftOnDone!=='undefined')npcGiftOnDone=null;
    if(typeof npcGiftButtonText!=='undefined')npcGiftButtonText='';
    endCeremony();clearCardHolo();renderCardStack(0);
    if(cb)cb();else show('home');
    return;
  }
  if(resultSource==='stage-reveal'){sfx('tick');returnToRoyalStage();return;}
  if(resultSource==='summary'){
    sfx('tick');
    if(royalStage){
      revealEpoch++;endCeremony();clearCardHolo();renderCardStack(0);cardStage.hidden=true;
      for(const id of ['resultRarity','cardSideButton','cardVoiceButton','cardVoiceWave','favoriteButton','resultReward','resultLoreBox']){const el=byId(id);if(el)el.hidden=true;}
      summaryActive=true;viewed=null;resultSource='home';ctaRow.hidden=false;renderRoyalStage();renderPackRecap();show('result');
    }else renderPackSummaryGrid();
    return;
  }
  if(royalStage&&summaryActive){
    if(royalStage.phase==='wait'){sfx('tick');await royalStageRevealHighCard(royalStage.pendingIndex);return;}
    if(royalStage.phase==='done'){await againFromRoyalStage();return;}
    return;
  }
  if(summaryActive){sfx('tick');prepareNext();return;}
  if(fastOpenMode&&!isSealedGuarantee()){sfx('nextCard');await advanceFastOpen();return;}
  if(isSealedGuarantee()){
    const revealed=rankedApi
      ? (await rankedPlay.action({type:'reveal',draws:save.draws,index:save.reveal.index}))?.changed
      : commitSave(()=>{save.reveal.unsealed=true;});
    if(!revealed){counters();return;}
    const uid=save.reveal.cards[save.reveal.index][0];
    const cardResult=loadCollectedPerson(uid);
    displayPackReveal(cardResult.tier>=3);
    if(cardResult.tier<3){
      if(!motion.matches){
        const renderedPerson=viewed;
        clearCardHolo();
        ctaRow.classList.add('waiting');
        for(const id of ['resultRarity','cardSideButton','favoriteButton','resultReward'])byId(id).hidden=true;
        card.classList.add('guarantee-turn');
        sfx('flip');
        await new Promise(resolve=>setTimeout(resolve,900));
        if(screen!=='result'||viewed!==renderedPerson)return;
        card.classList.remove('guarantee-turn');
        byId('favoriteButton').hidden=false;
        presentCardSurface({showcase:true});
        ctaRow.classList.remove('waiting');
      }
      sfx('reveal',cardResult.tier,true);
      playCharacterVoice(cardResult);
      if(!motion.matches&&typeof cardCenter==='function'){
        const [x,y,r]=cardCenter(),colors=TIER_COLORS[cardResult.tier];
        slash(x,y,{color:colors[0],width:innerWidth*.95,duration:.6});
        ripples(x,y,colors,3,Math.max(innerWidth,innerHeight)*.7,1.6,.2);
        emit(x,y,28,{colors,spread:TAU,speed:[140,420],life:[.6,1.3],size:[1.4,3],gravity:40,drag:2,jitter:r.width*.3,streak:true});
      }
    }
    return;
  }
  if(!revealQueue.length&&resultSource!=='home'){sfx('tick');if(resultSource==='market')returnToMarket();else if(resultSource==='trophy')showTrophies();else prepareNext();return;}
  cardStage.classList.add('advancing');
  const epoch=revealEpoch;
  const isThreeOrFivePack=[3,5].includes(save.reveal?.cards.length);
  sfx(revealQueue.length&&isThreeOrFivePack?'nextCard':revealQueue.length?'flip':'tick');
  try{
    if(!motion.matches&&typeof card.animate==='function'){
      const start=getComputedStyle(card).transform;
      const exit=direction*(innerWidth+card.offsetWidth)/2;
      const r=card.getBoundingClientRect();
      if(revealQueue.length&&typeof emit==='function')emit(r.x+r.width/2,r.y+r.height/2,10,{colors:TIER_COLORS[Math.min(nikkeCardTier(viewed),4)],angle:direction>0?0:Math.PI,spread:1.1,speed:[90,260],life:[.35,.65],size:[1.2,2.4],gravity:40,drag:2.4,streak:true});
      const slide=card.animate([
        {transform:start==='none'?'perspective(900px)':start,opacity:1},
        {transform:`perspective(900px) translate3d(${exit}px,-18px,40px) rotateY(${direction*24}deg) rotateZ(${direction*13}deg) scale(.88)`,opacity:0},
      ],{duration:240,easing:'cubic-bezier(.22,.72,.35,1)',fill:'forwards'});
      try{await slide.finished;}catch{}finally{slide.cancel();}
    }
  }finally{
    resetCardSwipe();
    cardStage.classList.remove('advancing');
    if(screen==='result'&&epoch===revealEpoch){
      if(revealQueue.length){
        const advanced=rankedApi
          ? (await rankedPlay.action({type:'next',draws:save.draws,index:save.reveal.index}))?.changed
          : commitSave(()=>{save.reveal.index++;});
        if(!advanced||epoch!==revealEpoch){counters();return;}
        displayPackReveal(true);
      }
      else prepareNext();
    }
  }
}
byId('againButton').addEventListener('click',()=>advanceResult());
card.addEventListener('click',()=>{if(isSealedGuarantee()&&canAdvanceResult())advanceResult();});
{
  const view=views.result;
  let gesture=null,blockClickUntil=0;
  view.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!canAdvanceResult())return;
    blockClickUntil=0;
    resetCardSwipe();
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,horizontal:false};
  },{passive:true});
  window.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.horizontal){
      if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
      if(Math.abs(dx)<=Math.abs(dy)*1.25){gesture=null;return;}
      gesture.horizontal=true;
    }
    if(motion.matches)return;
    card.classList.add('swiping');
    card.style.setProperty('--swipe-x',`${dx}px`);
    card.style.setProperty('--swipe-y',`${dy*.25}px`);
    card.style.setProperty('--swipe-angle',`${clamp(dx*.075,-12,12)}deg`);
  },{passive:true});
  const endSwipe=e=>{
    if(gesture?.id!==e.pointerId)return;
    const {x,y,horizontal}=gesture,dx=e.clientX-x,dy=e.clientY-y;
    gesture=null;
    const horizontalRelease=e.type==='pointerup'&&Math.abs(dx)>Math.abs(dy)*1.5;
    if(horizontal||horizontalRelease&&Math.abs(dx)>50)blockClickUntil=performance.now()+400;
    if(horizontalRelease&&Math.abs(dx)>50&&canAdvanceResult())advanceResult(Math.sign(dx));
    else resetCardSwipe(horizontal);
  };
  window.addEventListener('pointerup',endSwipe,{passive:true});
  window.addEventListener('pointercancel',endSwipe,{passive:true});
  view.addEventListener('click',e=>{
    if(e.detail&&performance.now()<blockClickUntil){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  const fastClicks=[];
  view.addEventListener('click',event=>{
    if(screen!=='result'||dialog.open||rankedPlay?.busy)return;
    if(event.target.closest('button,a,input,dialog,.pack-summary-tile,.trophy-toast'))return;
    if(typeof skipLowTierCeremony==='function'&&skipLowTierCeremony()){
      // Count this tap toward double-click fast-open when skipping low-tier reveal.
      if(resultSource==='home'&&!summaryActive&&(save.reveal?.cards?.length||0)>1){
        fastClicks.push({t:performance.now(),x:event.clientX,y:event.clientY});
      }
      return;
    }
    if(resultSource!=='home'||summaryActive||fastOpenBusy)return;
    if((save.reveal?.cards?.length||0)<=1)return;
    const now=performance.now();
    const prev=fastClicks.at(-1);
    if(prev&&(now-prev.t>380||Math.hypot(event.clientX-prev.x,event.clientY-prev.y)>50))fastClicks.length=0;
    fastClicks.push({t:now,x:event.clientX,y:event.clientY});
    if(event.detail>=2||fastClicks.length>=2){
      fastClicks.length=0;
      triggerFastOpen();
    }
  });
  document.addEventListener('keydown',event=>{
    if(event.repeat||dialog.open||(typeof levelDialog!=='undefined'&&!levelDialog.hidden)||chestBusy)return;
    const tag=document.activeElement?.tagName;
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
    if(event.key==='Escape'){
      if(screen==='result'&&resultSource==='summary'){event.preventDefault();advanceResult();}
      else if(screen==='result'&&resultSource==='stage-reveal'){event.preventDefault();sfx('nav');returnToRoyalStage();}
      else if(screen==='result'&&summaryActive){event.preventDefault();sfx('nav');prepareNext();}
      return;
    }
    if(event.key!==' '&&event.key!=='Enter')return;
    if(tag==='BUTTON'||tag==='A')return;
    if(screen==='home'&&!opening&&!swapping&&hasPack()){
      event.preventDefault();autoTear(event);
    }else if(screen==='result'){
      event.preventDefault();
      if(typeof skipLowTierCeremony==='function'&&skipLowTierCeremony())return;
      if(canAdvanceResult())advanceResult();
    }
  });
}
byId('packSummaryView')?.addEventListener('click',event=>{
  const tile=event.target.closest('[data-summary-index]');
  if(royalStage){
    if(!tile)return;
    const idx=Number(tile.dataset.summaryIndex);
    if(royalStage.phase==='wait'){
      if(idx===royalStage.pendingIndex)royalStageRevealHighCard(idx);
      return;
    }
    if(royalStage.phase==='done'&&royalStage.up[idx]){
      const entry=save.reveal?.cards?.[idx];
      const cardItem=entry?loadCollectedPerson(entry[0]):null;
      if(!cardItem)return;
      sfx('nav');
      renderPerson(cardItem,'summary',false);
    }
    return;
  }
  if(!tile)return;
  const idx=Number(tile.dataset.summaryIndex);
  const entry=save.reveal?.cards?.[idx];
  if(!entry)return;
  const cardItem=loadCollectedPerson(entry[0]);
  if(!cardItem)return;
  sfx('nav');
  renderPerson(cardItem,'summary',false);
});
byId('resultBack').addEventListener('click',()=>{sfx('nav');if(resultSource==='binder')showBinderCardList();else if(resultSource==='stage-reveal')returnToRoyalStage();else if(resultSource==='summary')advanceResult();else if(resultSource==='market')returnToMarket();else if(resultSource==='trophy')showTrophies();else prepareNext();});
byId('homeButton').addEventListener('click',()=>{if(opening||chestBusy||screen==='home')return;sfx('nav');prepareNext();});
byId('binderButton').addEventListener('click',()=>{
  if(opening||chestBusy||screen==='binder')return;
  sfx('nav');showBinder();
});
byId('favoriteButton').addEventListener('click',async event=>{
  if(!viewed)return;
  await toggleFavorite(personKey(viewed),event.currentTarget);
  favoriteState();
  resetBinderCollection();
});
byId('soundButton').addEventListener('click',()=>{
  save.sound=!save.sound;storeSave();updateSound();counters();
  if(save.sound){startGameAudio();sfx('tick');}
  else stopGameAudio();
});
byId('bgmButton').addEventListener('click',()=>{
  const enabled=toggleBgm();
  if(enabled&&save.sound)sfx('tick');
});
dialog.addEventListener('click',event=>{
  if(dialog.dataset.clickAnywhereClose==='1'&&!event.target.closest('a,button,input,select,textarea,[data-keep-dialog]')){
    sfx('tick');dialog.close();return;
  }
  if(event.target!==dialog)return;
  const bounds=dialog.getBoundingClientRect();
  if((event.clientX===0&&event.clientY===0)||event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
  delete dialog.dataset.clickAnywhereClose;
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
});

if(!initPack3d())showPackFallback();
document.fonts?.load('750 16px Archive','普通包 5张').then(()=>{paintPackTextures();wakePack();}).catch(()=>{});
document.documentElement.style.setProperty('--paper-tex',`url(${paperTexture(1)})`);
document.documentElement.style.setProperty('--desk-tex',`url(${paperTexture(.55)})`);
sizeFx();fx.hidden=true;
addEventListener('resize',()=>{sizeFx();wakePack();});
stage.addEventListener('pointerdown',wakePack,{capture:true});stage.addEventListener('pointerenter',wakePack);
motion.addEventListener?.('change',wakePack);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakePack();});
packWrap.classList.toggle('has-interacted',save.guideSeen);
setTear(progress);updateSound();counters();

/* ---------- next / next card button ---------- */
function updateAgain(source){
  const label=byId('againLabel'),dots=byId('againDots');
  const hint=byId('fastOpenHint');
  byId('resultBack').style.visibility=((source==='home'&&!summaryActive)||source==='npc-gift')?'hidden':''; // cards from a pack move on with the button below or a swipe
  if(source==='npc-gift'){
    if(hint)hint.hidden=true;
    byId('againButton').classList.remove('pack-progress');
    byId('resultProgress').hidden=true;
    label.textContent=tr((typeof npcGiftButtonText!=='undefined'&&npcGiftButtonText)||'收下卡牌');dots.innerHTML='';
    return;
  }
  if(source==='home'&&summaryActive)byId('resultBackLabel').textContent=tr('返回开包');
  if(source==='stage-reveal'){
    if(hint)hint.hidden=true;
    byId('againButton').classList.remove('pack-progress');
    byId('resultProgress').hidden=true;
    const moreLeft=!!royalStage?.up?.some((v,i)=>!v&&i!==royalStage.pendingIndex);
    label.textContent=tr(moreLeft?'继续展开':'返回总览');dots.innerHTML='';
    return;
  }
  if(source==='summary'){
    if(hint)hint.hidden=true;
    byId('againButton').classList.remove('pack-progress');
    byId('resultProgress').hidden=true;
    label.textContent=tr('返回合集');dots.innerHTML='';
    return;
  }
  if(royalStage&&summaryActive){
    if(hint)hint.hidden=true;
    byId('againButton').classList.remove('pack-progress');
    byId('resultProgress').hidden=true;
    dots.innerHTML='';
    if(royalStage.phase==='beam'||royalStage.phase==='fly'||royalStage.phase==='flip'){
      ctaRow.hidden=true;
      return;
    }
    ctaRow.hidden=false;
    if(royalStage.phase==='wait'){
      label.textContent=tr('点击翻开');
    }else{
      const {key,batch}=lastStagePack,stock=shownCount(key);
      if(batch>1&&packCards(key)===1&&stock>=2)label.textContent=`${tr('再来')} ×${Math.min(5,stock)}`;
      else if(stock>=1)label.textContent=tr('再来一包');
      else label.textContent=tr('返回开包');
    }
    return;
  }
  if(summaryActive){
    if(hint)hint.hidden=true;
    byId('againButton').classList.remove('pack-progress');
    byId('resultProgress').hidden=true;
    label.textContent=tr('返回开包');dots.innerHTML='';
    return;
  }
  const multiCard=source==='home'&&revealTotal>1;
  if(hint)hint.hidden=!(multiCard&&!fastOpenMode);
  byId('againButton').classList.toggle('pack-progress',multiCard);
  const progress=byId('resultProgress');
  progress.hidden=!multiCard;
  if(multiCard){
    const shown=revealTotal-revealQueue.length;
    progress.textContent=`${shown} / ${revealTotal}`;
    if(fastOpenMode){
      label.textContent=tr(isSealedGuarantee()?'揭开卡片':findNextFastSsrIndex()!==-1?'下一张':'查看合集');
    }else{
      label.textContent=tr(isSealedGuarantee()?'揭开卡片':revealQueue.length?'下一张':'返回开包');
    }
    dots.innerHTML=Array.from({length:revealTotal},(_,i)=>`<i class="${i<shown?'on':''}"></i>`).join('');
    return;
  }
  label.textContent=tr(source==='market'?'返回商店':source==='trophy'?'返回展馆':'返回开包');dots.innerHTML='';
}

/* ---------- entries ---------- */
const ENTRY_ICONS={
  home:`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12l-1 3v10.5l1 2.5H6l1-2.5V7z"/><path d="M7 7h10M12 10.5l1.1 2.4 2.4 1.1-2.4 1.1L12 17.5l-1.1-2.4L8.5 14l2.4-1.1z"/></svg>`,
  binder:`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 4.5h11.5a1.5 1.5 0 0 1 1.5 1.5v12.5a1.5 1.5 0 0 1-1.5 1.5H5.5z"/><path d="M8.5 4.5v15.5M10.5 13l1-3.4 1.8 1.9L15 8.8l1.7 2.7 1.8-1.9 1 3.4z"/></svg>`,
  market:`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9l1.8-4.5h13.4L20.5 9c0 1.4-1.1 2.5-2.5 2.5S15.5 10.4 15.5 9c0 1.4-1.1 2.5-2.5 2.5S10.5 10.4 10.5 9c0 1.4-1.1 2.5-2.5 2.5S5.5 10.4 5.5 9"/><path d="M5.5 11.5v8h13v-8M10 19.5V15h4v4.5"/></svg>`,
  trophy:`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16v2.5H4zM4.5 14.5l1.5-7 3.8 3.5L12 5l2.2 6L18 7.5l1.5 7z"/></svg>`,
};
for(const el of document.querySelectorAll('[data-entry]'))el.innerHTML=ENTRY_ICONS[el.dataset.entry];

