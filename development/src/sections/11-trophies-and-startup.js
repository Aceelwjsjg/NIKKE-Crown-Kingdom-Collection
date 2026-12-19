/* ---------- trophies: ladders of goals. Reaching a rung shows a banner; nothing to claim. ---------- */
const TROPHY_GRADES=[['#f6f8fb','#8d98ac'],['#6aa8ff','#1d4fc0'],['#b98cff','#5a2ac0'],['#ffb347','#c96a08'],['#ffffff','#7a3fe0']]; // white, blue, purple, orange, rainbow
var trophyReady=false;
const trophyRaw=save.trophy&&typeof save.trophy==='object'&&!Array.isArray(save.trophy)?save.trophy:null;
const trophyMap=value=>value&&typeof value==='object'&&!Array.isArray(value);
const trophyFirstRun=!trophyRaw||!trophyMap(trophyRaw.n)&&!trophyMap(trophyRaw.legacy);
{const old=trophyRaw??{};
  const n=trophyMap(old.n)?old.n:trophyMap(old.legacy)?old.legacy:{};
  save.trophy={seen:trophyMap(old.seen)?old.seen:{},n,kinds:Array.isArray(old.kinds)?old.kinds:[],day:typeof old.day==='string'?old.day.slice(0,12):''};}
{
  const before=JSON.stringify({seen:save.trophy.seen,n:save.trophy.n,kinds:save.trophy.kinds});
  save.trophy.seen=pruneTrophyValues(save.trophy.seen,ACTIVE_TROPHY_IDS);
  save.trophy.n=pruneTrophyValues(save.trophy.n,ACTIVE_TROPHY_COUNTERS);
  save.trophy.kinds=[...new Set(save.trophy.kinds.filter(key=>typeof key==='string'&&NIKKE_PACK_KEYS.includes(key)))];
  if(before!==JSON.stringify({seen:save.trophy.seen,n:save.trophy.n,kinds:save.trophy.kinds}))storeSave();
}
let cupSeq=0;
const cupIcon=level=>{
  const g=Math.min(Math.max(level,0),TROPHY_GRADES.length-1),rainbow=g===4,id='cupg'+(++cupSeq),[a,b]=TROPHY_GRADES[g],fill=rainbow?`url(#${id})`:a,line=rainbow?'#8a63d2':b;
  // rainbow cups use the UR look: the holo colours slide across, with a sweep of light
  const defs=rainbow?`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0" spreadMethod="repeat">${['#ff3d7f','#ff9f0a','#f5c400','#18c98f','#2f9bff','#a855f7','#ff3d7f'].map((c,i)=>`<stop offset="${(i/6).toFixed(3)}" stop-color="${c}"/>`).join('')}<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="-1 0" dur="2.6s" repeatCount="indefinite"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".46" stop-color="#fff" stop-opacity=".72"/><stop offset=".52" stop-color="#fff" stop-opacity=".25"/><stop offset=".66" stop-color="#fff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1.2 0;1.2 0" keyTimes="0;.6;1" dur="2.6s" repeatCount="indefinite"/></linearGradient></defs>`:'';
  const crown='M8.5 5.2l2.6 2.7 4.9-4.1 4.9 4.1 2.6-2.7v3.8h-15z';
  const bowl='M9 9h14v4.6a7 7 0 0 1-14 0z',base='M11.200 24.4h9.600a1.200 1.200 0 0 1 1.200 1.200v1.200a1.200 1.200 0 0 1-1.200 1.200h-9.600a1.200 1.200 0 0 1-1.200-1.200v-1.200a1.200 1.200 0 0 1 1.200-1.200z';
  const shine=rainbow?`<path d="${crown}" fill="url(#${id}s)"/><path d="${bowl}" fill="url(#${id}s)"/><path d="${base}" fill="url(#${id}s)"/>`:'';
  return `<svg class="cup${rainbow?' rainbow':''}" viewBox="0 0 32 32" aria-hidden="true">${defs}<path d="M9 10.5H5.500c0 3.6 1.600 5.800 4.600 6.300M23 10.5h3.500c0 3.6-1.600 5.800-4.600 6.300" fill="none" stroke="${line}" stroke-width="2" stroke-linecap="round"/><path d="${crown}" fill="${fill}" stroke="${line}" stroke-width="1" stroke-linejoin="round"/><path d="${bowl}" fill="${fill}" stroke="${line}" stroke-width="1"/><path d="M14.200 20.200h3.600l.7 4.200h-5z" fill="${line}"/><path d="${base}" fill="${fill}" stroke="${line}" stroke-width="1"/>${shine}<path d="M12 10.800v3.200a4 4 0 0 0 1.600 2.800" fill="none" stroke="#ffffffc0" stroke-width="1.400" stroke-linecap="round"/></svg>`;
};
// ---- banner ----
const trophyBanner=byId('trophyBanner');let bannerQueue=[],bannerBusy=false;var dockCharges=[];
// trophies charge the level bar too: from the banner when the player is home, otherwise from the trophy entry on the way back
function dockToQueue(){flushTrophyExp();}
function nextBanner(){
  if(bannerBusy||!bannerQueue.length)return;
  if(npcCommBusy())return; // a story beat owns the screen; the banner waits its turn
  const {track,level}=bannerQueue.shift();bannerBusy=true; // notification timing is independent of experience
  const goalText=track.goal(stepGoal(track,level));
  const subtitle=track.hidden&&track.bonus!==false&&level===0?`${goalText} · ${tr('高级卡+5%')}`:goalText;
  trophyBanner.innerHTML=`${cupIcon(stepGrade(track,level))}<span class="tb-text"><b>${safe(tr(track.hidden?'隐藏成就 · '+track.name:track.name))}</b><i>${safe(subtitle)}</i></span>`;
  trophyBanner.hidden=false;void trophyBanner.offsetWidth;trophyBanner.classList.add('in');sfx('trophy');
  setTimeout(()=>{trophyBanner.classList.remove('in');setTimeout(()=>{trophyBanner.hidden=true;bannerBusy=false;nextBanner();},420);},2600);
}
trophyBanner.addEventListener('click',()=>{if(!opening&&(screen!=='result'||!revealQueue.length))showTrophies();});
function checkTrophies(quiet=false){
  if(!trophyReady)return null;
  if(rankedApi){
    if(!quiet)checkNpcComms();
    return trophyStates();
  }
  const {states,awards}=settleTrophies(quiet);
  for(const {track,level,tiers,upgraded} of awards){
    if(upgraded)trophyUpgradePending=true;
    for(const tier of tiers)dockCharges.push(chargeItem(tier,'dock','奖杯',TROPHY_XP[tier]??1));
    if(!quiet)bannerQueue.push({track,level});
  }
  if(awards.length){storeSave();nextBanner();flushTrophyExp();}
  if(!quiet)checkNpcComms();
  if(screen==='trophy')renderTrophies(states);
  return states;
}
function showRankedAwards(previous){
  for(const track of TROPHY_TRACKS){
    const before=previous.trophy?.seen?.[track.id]??0;
    const after=save.trophy.seen[track.id]??0;
    if(after<=before)continue;
    for(let step=before;step<after;step++){
      const tier=stepGrade(track,step);
      dockCharges.push(chargeItem(tier,'dock','奖杯',TROPHY_XP[tier]??1));
    }
    bannerQueue.push({track,level:after-1});
    if(save.level.lv>previous.level.lv)trophyUpgradePending=true;
  }
  nextBanner();
  flushTrophyExp();
  checkNpcComms();
}
// ---- playtime, personal showcase, medal wall & NPC encouragement comms ----
let trophyTab='medals',medalCategory='all',playSecondsDirty=0;
function formatPlayTime(seconds){
  const total=Math.max(0,Math.floor(seconds||0));
  const h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;
  if(h>0)return `${number(h)}${tr('小时')} ${number(m)}${tr('分')}`;
  if(m>0)return `${number(m)}${tr('分')} ${number(s)}${tr('秒')}`;
  return `${number(s)}${tr('秒')}`;
}
setInterval(()=>{
  if(document.hidden)return;
  save.playSeconds=(save.playSeconds||0)+1;
  playSecondsDirty++;
  if(screen==='trophy'){
    const el=byId('showcasePlayTime');
    if(el)el.textContent=formatPlayTime(save.playSeconds);
  }
  if(!opening&&!chestBusy&&playSecondsDirty>=30){
    playSecondsDirty=0;
    storeSave();
  }
},1000);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&playSecondsDirty>0&&!opening&&!chestBusy){
    playSecondsDirty=0;
    storeSave();
  }
});

function showcaseCollectionStats(){
  updateBinderCollection();
  const visibleArtworks=NIKKE_ARTWORKS.filter(art=>art.file||!art.retired).filter(art=>!isLockedArtwork(art));
  const groups=binderGroupsFor(visibleArtworks);
  let ownedGroups=0,ownedArts=0,totalArts=0,ownedFoils=0,urCount=0,mlbCount=0;
  for(const group of groups){
    const st=binderGroupStats(group);
    if(st.owned)ownedGroups++;
    ownedArts+=st.ownedArts;
    totalArts+=st.totalArts;
    ownedFoils+=st.ownedFoils;
    for(const art of group.arts){
      if(artworkCopies(art.id)>=4)mlbCount++;
    }
  }
  for(const key of save.keys){
    if(cardByUid.get(key)?.tier===4)urCount++;
  }
  const ratio=groups.length?ownedGroups/groups.length:0;
  let currentTier=BINDER_TIERS[0];
  for(const tier of BINDER_TIERS){
    if(ratio>=tier.min)currentTier=tier;
  }
  return {visibleArtworks,groups,ownedGroups,totalGroups:groups.length,ownedArts,totalArts,ownedFoils,urCount,mlbCount,ratio,currentTier};
}

function buildMedalCatalog(states,collectionInfo){
  const medals=[];
  const {visibleArtworks,groups}=collectionInfo;
  // 1. Corporations
  for(const corp of NIKKE_CORPORATION_OPTIONS){
    const corpGroups=groups.filter(g=>{
      const c=g.arts.find(a=>a.albumCorporation)?.albumCorporation||g.arts[0].row.corporation?.code||'';
      return c===corp.code;
    });
    if(!corpGroups.length)continue;
    const owned=corpGroups.filter(g=>g.arts.some(a=>binderCollection.has(a.id))).length;
    const ratio=owned/corpGroups.length;
    const grade=ratio>=1?3:ratio>=0.5?2:ratio>=0.25?1:0;
    const logoFile=corp.rows.find(r=>r.corporation?.logoFile)?.corporation?.logoFile||'';
    medals.push({
      id:`corp:${corp.code}`,category:'corp',shelf:'corp',name:tr(corp.name),
      icon:logoFile?nikkeAssetUrl(logoFile):'',
      owned,total:corpGroups.length,unlocked:grade>0,grade,
      desc:`${number(owned)} / ${number(corpGroups.length)}`,
    });
  }
  // 2. Squads (reusing logo/nikke-squad-icons/)
  const squadMap=new Map();
  for(const row of NIKKE_CARD_ROSTER){
    if(row.isIllustration||!row.squad?.code||!row.squad?.logoFile)continue;
    if(isLockedCharacter(row.characterCode))continue;
    if(!squadMap.has(row.squad.code)){
      squadMap.set(row.squad.code,{code:row.squad.code,name:row.squad.name||row.squad.code,logoFile:row.squad.logoFile,members:[]});
    }
    squadMap.get(row.squad.code).members.push(row);
  }
  const squadMedals=[];
  // 女神部队 / 远古故事部队 已升级为独立隐藏珍宝，不再在军团盾徽里重复出现
  squadMap.delete('Goddess');squadMap.delete('OldTales');
  for(const sq of squadMap.values()){
    let owned=0;
    for(const row of sq.members){
      const hasAny=(artworkForCharacter.get(row.characterCode)||[]).some(a=>binderCollection.has(a.id));
      if(hasAny)owned++;
    }
    const unlocked=sq.members.length>0&&owned>=sq.members.length;
    squadMedals.push({
      id:`squad:${sq.code}`,category:'squad',shelf:'squad',name:sq.name,
      icon:nikkeAssetUrl(sq.logoFile),
      owned,total:sq.members.length,unlocked,grade:unlocked?3:0,
      desc:`${number(owned)} / ${number(sq.members.length)}`,
    });
  }
  squadMedals.sort((a,b)=>(b.unlocked-a.unlocked)||((b.owned/b.total)-(a.owned/a.total))||(b.total-a.total));
  medals.push(...squadMedals);
  // 3. Elements, Roles, Bursts (reusing logo/native/)
  const traitGroups=[
    {field:'element',items:[['Fire','火属性','logo/native/element/fire.webp',1],['Water','水属性','logo/native/element/water.webp',1],['Wind','风属性','logo/native/element/wind.webp',1],['Electronic','电击属性','logo/native/element/electric.webp',1],['Iron','铁甲属性','logo/native/element/iron.webp',1]]},
    {field:'role',items:[['Attacker','火力型','logo/native/class/attacker.webp',3],['Defender','防御型','logo/native/class/defender.webp',3],['Supporter','支援型','logo/native/class/supporter.webp',3]]},
    {field:'burst',items:[['I','爆裂 I','logo/native/burst/burst-1.webp',3],['II','爆裂 II','logo/native/burst/burst-2.webp',3],['III','爆裂 III','logo/native/burst/burst-3.webp',3]]},
  ];
  const activeRows=NIKKE_CARD_ROSTER.filter(row=>!row.isIllustration&&!isLockedCharacter(row.characterCode)&&(artworkForCharacter.get(row.characterCode)||[]).some(a=>!a.retired||a.file||binderCollection.has(a.id)));
  for(const {field,items} of traitGroups){
    for(const [code,label,iconPath,minUnlock] of items){
      const matched=activeRows.filter(row=>row.tags?.[field]?.includes(code));
      if(!matched.length)continue;
      let owned=0;
      for(const row of matched){
        if((artworkForCharacter.get(row.characterCode)||[]).some(a=>binderCollection.has(a.id)))owned++;
      }
      const ratio=owned/matched.length;
      const grade=ratio>=1?3:ratio>=0.5?2:owned>=minUnlock?1:0;
      medals.push({
        id:`trait:${field}:${code}`,category:'trait',shelf:field,hue:code,name:tr(label),
        icon:nikkeAssetUrl(iconPath),
        owned,total:matched.length,unlocked:grade>0,grade,
        desc:`${number(owned)} / ${number(matched.length)}`,
      });
    }
  }
  // 4. Hidden achievements
  for(const track of HIDDEN_TROPHY_TRACKS){
    const state=states.find(s=>s.track.id===track.id);
    const unlocked=(state?.reached||0)>0;
    medals.push({
      id:`hidden:${track.id}`,category:'hidden',shelf:'hidden',
      name:unlocked?tr(track.name):'？？？',
      icon:'',isHidden:true,bonus:track.bonus!==false,
      owned:unlocked?1:0,total:1,unlocked,grade:unlocked?4:0,
      desc:unlocked?tr(track.goal(state.target)):'？？？',
    });
  }
  return medals;
}

function resolveShowcaseBackdropKey(){
  const savedKey=save.showcase?.bgKey;
  if(savedKey&&save.keys.includes(savedKey)){
    const card=cardByUid.get(savedKey);
    const art=card?artworkById.get(card.artworkId):null;
    if(art?.file)return savedKey;
  }
  let bestKey='',bestScore=-1;
  for(const key of save.keys){
    const card=cardByUid.get(key);
    const art=card?artworkById.get(card.artworkId):null;
    if(!art?.file)continue;
    const famWeight=art.family==='burst'?20:art.family==='cg'?15:5;
    const score=(card.tier||0)*100+famWeight;
    if(score>bestScore){bestScore=score;bestKey=key;}
  }
  return bestKey;
}

const SHOWCASE_STICKERS=[
  {id:'crown_gold',name:'皇冠金印',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 25l3-13 6 5 4-9 4 9 6-5 3 13z" fill="#ffd978" stroke="#8a5a10" stroke-width="1.6" stroke-linejoin="round"/><rect x="6" y="26.5" width="24" height="3.5" rx="1.5" fill="#f2b840" stroke="#8a5a10" stroke-width="1.3"/></svg>'},
  {id:'star_sparkle',name:'星芒双辉',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M16 4l2.7 8.3L27 15l-8.3 2.7L16 26l-2.7-8.3L5 15l8.3-2.7z" fill="#9cecff" stroke="#226d99" stroke-width="1.3"/><path d="M27 21l1.2 3.3 3.3 1.2-3.3 1.2L27 30l-1.2-3.3-3.3-1.2 3.3-1.2z" fill="#ffe694"/></svg>'},
  {id:'laurel_gold',name:'荣耀桂冠',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M14 29c-5.5-2.5-8-8.5-6.5-15 2 2 3.5 4.2 4 6.5-2-4-1.5-8.5 1-12 1.8 2.4 2.5 5 2 7.5M22 29c5.5-2.5 8-8.5 6.5-15-2 2-3.5 4.2-4 6.5 2-4 1.5-8.5-1-12-1.8 2.4-2.5 5-2 7.5" fill="none" stroke="#ffd46a" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="18" r="4.2" fill="#ff9e44" stroke="#ffeab0" stroke-width="1.2"/></svg>'},
  {id:'ark_seal',name:'方舟纹章',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><polygon points="18,4 30,11 30,25 18,32 6,25 6,11" fill="#1e2b48" stroke="#7fd8ff" stroke-width="1.8"/><polygon points="18,9 25,18 18,27 11,18" fill="#7fd8ff" opacity=".85"/></svg>'},
  {id:'ribbon_heart',name:'誓约之心',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 30s-10.5-6.6-10.5-14.2A6.2 6.2 0 0 1 18 11.4a6.2 6.2 0 0 1 10.5 4.4C28.5 23.4 18 30 18 30z" fill="#ff6b9d" stroke="#ffd4e5" stroke-width="1.5"/></svg>'},
  {id:'burst_bolt',name:'全爆裂闪电',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M20 4L9 20h8l-2 12 12-17h-8z" fill="#ffca4f" stroke="#fff3c4" stroke-width="1.4" stroke-linejoin="round"/></svg>'},
  {id:'rose_crest',name:'蔷薇徽记',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="17" r="9.5" fill="#9a2042" stroke="#ffb3c8" stroke-width="1.5"/><path d="M18 10c4 0 6 3 5 6-1 3-5 5-5 5s-4-2-5-5c-1-3 1-6 5-6z" fill="#ff668e"/><path d="M18 26.5v5" stroke="#5dd39e" stroke-width="2" stroke-linecap="round"/></svg>'},
  {id:'prism_gem',name:'棱彩宝石',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><polygon points="12,7 24,7 30,15 18,30 6,15" fill="#82e6ff" stroke="#ffffff" stroke-width="1.4"/><polygon points="12,7 24,7 18,15" fill="#d9f7ff"/><polygon points="18,15 30,15 18,30" fill="#6a9eff" opacity=".75"/></svg>'},
  {id:'wings_silver',name:'白银之翼',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M17 24C10 23 5 17 4 9c5 3 9 4 13 3M19 24c7-1 12-7 13-15-5 3-9 4-13 3" fill="none" stroke="#dcebff" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="18" r="3" fill="#ffd978"/></svg>'},
  {id:'ssr_stamp',name:'典藏火漆',imageFile:null,svg:'<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="12" fill="#b8243c" stroke="#f5c96b" stroke-width="1.8"/><circle cx="18" cy="18" r="8.2" fill="none" stroke="#ffdba1" stroke-width="1" stroke-dasharray="2 1.5"/><text x="18" y="21" text-anchor="middle" fill="#fff2cc" font-size="8.5" font-weight="800" font-family="sans-serif">SSR</text></svg>'},
];
const showcaseStickerById=new Map(SHOWCASE_STICKERS.map(s=>[s.id,s]));
function stickerMarkup(stickerId,medals){
  if(!stickerId)return '';
  const builtIn=showcaseStickerById.get(stickerId);
  if(builtIn){
    return builtIn.imageFile
      ?`<img src="${safe(nikkeAssetUrl(builtIn.imageFile))}" alt="${safe(tr(builtIn.name))}" decoding="async">`
      :builtIn.svg;
  }
  if(stickerId.startsWith('medal:')){
    const medalId=stickerId.slice(6);
    const medal=medals.find(m=>m.id===medalId);
    if(medal?.icon)return `<img src="${safe(medal.icon)}" alt="${safe(medal.name)}" decoding="async">`;
    if(medal?.isHidden)return cupIcon(medal.unlocked?4:0);
  }
  return '';
}

function showcaseCabinetKeys(){
  const saved=(save.showcase?.cards||[]).filter(k=>save.keys.includes(k)&&artworkById.get(cardByUid.get(k)?.artworkId)?.file);
  if(saved.length)return {keys:saved.slice(0,3),auto:false};
  const bestByArt=new Map();
  for(const key of save.keys){
    const card=cardByUid.get(key);
    const art=card?artworkById.get(card.artworkId):null;
    if(!art?.file)continue;
    const prev=bestByArt.get(art.id);
    if(!prev||(card.tier||0)>(prev.tier||0))bestByArt.set(art.id,{key,tier:card.tier||0,fam:art.family});
  }
  const famOrder=f=>f==='burst'?0:f==='cg'?1:2;
  const autoKeys=[...bestByArt.values()]
    .sort((a,b)=>(b.tier-a.tier)||(famOrder(a.fam)-famOrder(b.fam)))
    .slice(0,3)
    .map(x=>x.key);
  return {keys:autoKeys,auto:true};
}

function renderShowcase(states,collectionInfo,medals){
  const cardEl=byId('showcaseCard'),bgEl=byId('showcaseBg');
  if(!cardEl)return;
  cardEl.dataset.binderTier=String(collectionInfo.currentTier.tier);
  cardEl.dataset.bgStyle=save.showcase?.bgStyle||'soft';
  const tierEl=byId('showcaseTier'),levelEl=byId('showcaseLevel'),titlePlateEl=byId('guildTitlePlate');
  if(tierEl)tierEl.textContent=tr(collectionInfo.currentTier.name);
  if(levelEl)levelEl.textContent=`Lv.${number(levelShown.lv)}`;
  if(titlePlateEl){
    const titles=['新锐档案员','见习档案官','皇家档案官','资深档案收藏官','首席档案收藏官'];
    const idx=Math.min(Math.max((collectionInfo.currentTier.tier||1)-1,0),titles.length-1);
    titlePlateEl.textContent=`${tr('皇冠王国')} · ${tr(titles[idx])}`;
  }
  const bgKey=resolveShowcaseBackdropKey();
  const bgCard=bgKey?cardByUid.get(bgKey):null;
  const bgArt=bgCard?artworkById.get(bgCard.artworkId):null;
  if(bgEl){
    bgEl.innerHTML=bgArt?.file?`<img src="${safe(nikkeAssetUrl(bgArt.file))}" alt="" decoding="async">`:'';
    if(bgArt?.row&&!bgArt.row.isIllustration)cardEl.style.setProperty('--showcase-accent',nikkeElementAccent(bgArt.row));
    else if(bgArt?.row?.cgAccent)cardEl.style.setProperty('--showcase-accent',bgArt.row.cgAccent);
    else cardEl.style.removeProperty('--showcase-accent');
  }
  const stickersEl=byId('showcaseStickers');
  if(stickersEl){
    const slots=Array.from({length:4},(_,i)=>save.showcase?.stickers?.[i]||'');
    stickersEl.innerHTML=slots.map((sid,i)=>{
      const inner=stickerMarkup(sid,medals);
      return inner?`<span class="showcase-sticker slot-${i}">${inner}</span>`:'';
    }).join('');
  }
  const bgBtn=byId('showcaseBgButton');
  if(bgBtn)bgBtn.disabled=false;
  const unlockedMedals=medals.filter(m=>m.unlocked);
  const pctFmt=new Intl.NumberFormat(LANG,{style:'percent',maximumFractionDigits:1});
  const packCards=tn('packCards'),packSsr=tn('packSsr'),packUr=tn('packUr');
  let ssrRate=0,urRate=0;
  if(packCards>0){
    ssrRate=packSsr/packCards;
    urRate=packUr/packCards;
  }else if(save.draws>0&&save.keys.length>0){
    let ssrOwned=0;
    for(const k of save.keys)if(cardByUid.get(k)?.tier===3)ssrOwned++;
    ssrRate=ssrOwned/save.keys.length;
    urRate=collectionInfo.urCount/save.keys.length;
  }
  const statsEl=byId('showcaseStats');
  if(statsEl){
    const cells=[
      [tr('图鉴达成率'),pctFmt.format(collectionInfo.ratio)],
      [tr('卡面收录'),`${number(collectionInfo.ownedArts)} / ${number(collectionInfo.totalArts)}`],
      [tr('闪箔 · UR'),`${number(collectionInfo.ownedFoils)} · UR ${number(collectionInfo.urCount)} · ★3 ${number(collectionInfo.mlbCount)}`],
      [tr('累计游玩'),formatPlayTime(save.playSeconds),'showcasePlayTime'],
      [tr('开启卡包'),number(save.draws),null,`SSR ${pctFmt.format(ssrRate)} · UR ${pctFmt.format(urRate)}`],
      [tr('荣誉奖章'),`${number(unlockedMedals.length)} / ${number(medals.length)}`],
    ];
    statsEl.innerHTML=cells.map(([label,val,valId,sub])=>`<div class="showcase-stat"><span>${safe(label)}</span><b${valId?` id="${valId}"`:''}>${safe(val)}</b>${sub?`<small class="showcase-stat-sub">${safe(sub)}</small>`:''}</div>`).join('');
  }
  const cabinetEl=byId('showcaseCabinetRow');
  if(cabinetEl){
    const groupMap=new Map(collectionInfo.groups.map(g=>[g.key,g]));
    const {keys:cabKeys,auto}=showcaseCabinetKeys();
    const tiles=[];
    for(let i=0;i<3;i++){
      const key=cabKeys[i];
      const card=key?cardByUid.get(key):null;
      const art=card?artworkById.get(card.artworkId):null;
      if(card&&art?.file){
        const group=groupMap.get(art.albumGroup);
        const gst=group?binderGroupStats(group):null;
        const masteryCls=gst?.perfect?' is-foils-complete':(gst&&gst.totalArts>1&&gst.ownedArts>=gst.totalArts)?' is-forms-complete':'';
        const crown=gst?.perfect?'<span class="cabinet-crown album-prism-fx" aria-hidden="true"><i class="prism-rim"></i><i class="prism-star s1"></i><i class="prism-star s2"></i><i class="prism-star s3"></i></span>':'';
        const isPortrait=art.family==='portrait';
        const rar=CARD_RARITIES[card.tier];
        tiles.push(`<button type="button" class="showcase-cab-card${masteryCls}" data-cabinet-person="${safe(key)}" title="${safe(localizedArtworkName(art))}">
          <span class="album-pocket${isPortrait?' portrait-tile':''}"${isPortrait?` style="--nikke-accent:${nikkeElementAccent(art.row)}"`:''}>${nikkeArtworkMarkup(nikkeAssetUrl(art.file),true,isPortrait)}${crown}<span class="cabinet-rarity rarity ${rar.key}">${rarityGlyphMarkup(rar.key,rar.label)}</span></span>
          <span class="showcase-cab-name">${safe(localizedArtworkName(art))}</span>
        </button>`);
      }else if(!auto||i===0){
        tiles.push(`<button type="button" class="showcase-cab-slot" data-open-cabinet aria-label="${safe(tr('配置本命展柜'))}"><span>+</span></button>`);
      }
    }
    cabinetEl.innerHTML=tiles.join('');
  }
  renderMedalBoard(byId('showcaseFeaturedMedals'),medals);
  void refreshShowcaseProfile();
}

/* ---- B站头像与昵称：Toy 容器内、取得同意后显示在展馆顶部 ---- */
const TOY_PROFILE_KEY='nikke-card-archive-toy-profile-v1';
let toyProfileCache=null,toyProfileRequest=null,toyProfileMuted=false;
function toyProfileChoice(){
  try{
    const stored=localStorage.getItem(TOY_PROFILE_KEY);
    // 旧版本的“永久关闭”会让这一行再也回不来，读到 off 直接清掉，回到未选择状态。
    if(stored==='off'){localStorage.removeItem(TOY_PROFILE_KEY);return '';}
    return stored||'';
  }catch(e){return '';}
}
function setToyProfileChoice(value){try{if(value)localStorage.setItem(TOY_PROFILE_KEY,value);else localStorage.removeItem(TOY_PROFILE_KEY);}catch(e){}}
function readToyProfile(profile){
  const p=profile?.data&&typeof profile.data==='object'?profile.data:(profile||{});
  const name=p.nickname??p.nickName??p.name??p.uname??p.userName??p.user?.nickname??p.user?.name??'';
  const avatar=p.avatar??p.avatarUrl??p.face??p.headUrl??p.portrait??p.user?.avatar??p.user?.face??'';
  return {name:String(name||'').trim(),avatar:String(avatar||'')};
}
async function fetchToyProfile(toy){
  // 接口名在各版本 SDK 里不统一，按常见命名依次尝试，取第一个有内容的返回。
  const readers=[toy.getUserProfile,toy.getUserInfo,toy.getProfile,toy.getUserProfileInfo];
  for(const reader of readers){
    if(typeof reader!=='function')continue;
    try{
      const parsed=readToyProfile(await reader.call(toy));
      if(parsed.name||parsed.avatar)return parsed;
    }catch(e){}
  }
  return null;
}
function paintToyProfile(){
  const ask=byId('showcaseProfileAsk'),row=byId('showcaseProfileId'),wrap=byId('showcaseProfile');
  if(!ask||!row||!wrap)return;
  const name=toyProfileCache?.name||'';
  ask.hidden=!!name;
  row.hidden=!name;
  if(!name)return;
  wrap.hidden=false;
  byId('showcaseProfileName').textContent=name;
  const img=byId('showcaseProfileAvatar'),initial=byId('showcaseProfileInitial');
  initial.textContent=Array.from(name)[0]||'档';
  if(toyProfileCache.avatar){
    img.src=toyProfileCache.avatar;
    img.hidden=false;initial.hidden=true;
    img.onerror=()=>{img.hidden=true;initial.hidden=false;};
  }else{
    img.hidden=true;initial.hidden=false;
  }
}
async function refreshShowcaseProfile(){
  const wrap=byId('showcaseProfile');
  if(!wrap)return;
  const toy=await loadToySdk();
  // 不依赖 isSupport 的键名（各家版本不一致），只看 SDK 是否真的暴露了取资料的函数。
  if(!toy||![toy.getUserProfile,toy.getUserInfo,toy.getProfile,toy.getUserProfileInfo].some(fn=>typeof fn==='function')){
    wrap.hidden=true;return;
  }
  if(toyProfileMuted){wrap.hidden=true;return;}
  wrap.hidden=false;
  if(toyProfileChoice()!=='on'){toyProfileCache=null;paintToyProfile();return;}
  if(toyProfileCache){paintToyProfile();return;}
  if(!toyProfileRequest)toyProfileRequest=(async()=>{
    try{
      const parsed=await fetchToyProfile(toy);
      // 拿不到昵称也拿不到头像时，不伪造“档案员”，直接不显示这一行。
      toyProfileCache=parsed?{name:parsed.name||'档案员',avatar:parsed.avatar}:null;
    }finally{
      // 失败时清空进行中的请求，登录后重新点击同意行可以再次发起。
      if(!toyProfileCache)toyProfileRequest=null;
    }
  })();
  await toyProfileRequest;
  // 这一步失败（例如预览页里 SDK 报 not_logged_in）时把问题抛回给用户：
  // 重新显示同意行，而不是让这一行永久消失。
  if(!toyProfileCache){wrap.hidden=false;paintToyProfile();return;}
  paintToyProfile();
}
byId('showcaseProfileAsk')?.addEventListener('click',()=>{
  setToyProfileChoice('on');
  toyProfileMuted=false;
  void refreshShowcaseProfile();
});
byId('showcaseProfileOff')?.addEventListener('click',()=>{
  // 只在本次打开页面内收起，不清除已同意状态，刷新后仍会显示。
  toyProfileMuted=true;
  const wrap=byId('showcaseProfile');
  if(wrap)wrap.hidden=true;
});


let customizerTab='bg',customizerStickerSlot=0;
function renderShowcaseCustomizerBody(){
  const states=trophyStates(),col=showcaseCollectionStats(),medals=buildMedalCatalog(states,col);
  const ownedMap=new Map();
  for(const key of save.keys){
    const card=cardByUid.get(key);
    const art=card?artworkById.get(card.artworkId):null;
    if(!art?.file)continue;
    const prev=ownedMap.get(art.id);
    if(!prev||(card.tier||0)>(prev.tier||0))ownedMap.set(art.id,{key,art,tier:card.tier||0});
  }
  const famOrder=f=>f==='burst'?0:f==='cg'?1:2;
  const ownedList=[...ownedMap.values()].sort((a,b)=>(b.tier-a.tier)||(famOrder(a.art.family)-famOrder(b.art.family)));
  const tabs=[
    ['bg',tr('底版背景')],
    ['cards',tr('本命展柜')],
    ['stickers',tr('贴纸装扮')],
    ['medals',tr('精选奖章')],
  ];
  const tabsHtml=`<div class="binder-tabs showcase-customizer-tabs" role="group">${tabs.map(([id,label])=>`<button type="button" data-customizer-tab="${id}" aria-pressed="${String(customizerTab===id)}">${safe(label)}</button>`).join('')}</div>`;
  let body='';
  if(customizerTab==='bg'){
    const curBg=save.showcase?.bgKey||'',curStyle=save.showcase?.bgStyle||'soft';
    const styleOpts=[['soft',tr('柔和氛围')],['vivid',tr('清晰画廊')],['obsidian',tr('黑金典藏')]];
    const stylesHtml=`<div class="showcase-style-row">${styleOpts.map(([s,label])=>`<button type="button" class="showcase-style-btn" data-bg-style="${s}" aria-pressed="${String(curStyle===s)}">${safe(label)}</button>`).join('')}</div>`;
    const tiles=ownedList.length
      ?ownedList.map(({key,art})=>{
        const isCurrent=key===curBg,isPortrait=art.family==='portrait';
        return `<button type="button" class="showcase-pick-item${isCurrent?' is-current':''}" data-pick-bg="${safe(key)}">
          <span class="album-pocket${isPortrait?' portrait-tile':''}"${isPortrait?` style="--nikke-accent:${nikkeElementAccent(art.row)}"`:''}>${nikkeArtworkMarkup(nikkeAssetUrl(art.file),true,isPortrait)}</span>
          <span class="showcase-pick-name">${safe(localizedArtworkName(art))}</span>
        </button>`;
      }).join('')
      :`<p class="empty">${safe(tr('尚未收录卡面，去开启卡包开始收藏吧'))}</p>`;
    body=`${stylesHtml}<div class="showcase-picker-actions"><button type="button" class="showcase-pick-auto${!curBg?' is-current':''}" data-pick-bg="">${safe(tr('自动推荐最高稀有度'))}</button></div><div class="showcase-picker-grid">${tiles}</div>`;
  }else if(customizerTab==='cards'){
    const mounted=new Set(save.showcase?.cards||[]);
    const tiles=ownedList.length
      ?ownedList.map(({key,art})=>{
        const on=mounted.has(key),isPortrait=art.family==='portrait';
        return `<button type="button" class="showcase-pick-item${on?' is-current':''}" data-toggle-cabinet="${safe(key)}">
          <span class="album-pocket${isPortrait?' portrait-tile':''}"${isPortrait?` style="--nikke-accent:${nikkeElementAccent(art.row)}"`:''}>${nikkeArtworkMarkup(nikkeAssetUrl(art.file),true,isPortrait)}${on?'<span class="album-foil-count">✓</span>':''}</span>
          <span class="showcase-pick-name">${safe(localizedArtworkName(art))}</span>
        </button>`;
      }).join('')
      :`<p class="empty">${safe(tr('尚未收录卡面，去开启卡包开始收藏吧'))}</p>`;
    body=`<p class="medal-wall-hint">${safe(tr('选择最多 3 张已获取卡牌陈列在个人展柜'))} (${number(mounted.size)} / 3)</p><div class="showcase-picker-grid">${tiles}</div>`;
  }else if(customizerTab==='stickers'){
    const slots=save.showcase?.stickers||['','','',''];
    const slotNames=[tr('左上'),tr('右上'),tr('左下'),tr('右下')];
    const slotRow=`<div class="showcase-slot-row">${slotNames.map((label,i)=>`<button type="button" class="showcase-slot-btn${customizerStickerSlot===i?' is-current':''}" data-sticker-slot="${i}" aria-pressed="${String(customizerStickerSlot===i)}">${safe(label)}${slots[i]?' ●':''}</button>`).join('')}<button type="button" class="showcase-slot-clear" data-pick-sticker="">${safe(tr('清空此槽'))}</button></div>`;
    const activeSticker=slots[customizerStickerSlot]||'';
    const builtInBtns=SHOWCASE_STICKERS.map(s=>`<button type="button" class="sticker-pick-item${activeSticker===s.id?' is-current':''}" data-pick-sticker="${safe(s.id)}"><span class="sticker-preview">${s.svg}</span><span>${safe(tr(s.name))}</span></button>`).join('');
    const unlockedIcons=medals.filter(m=>m.unlocked&&m.icon).map(m=>{
      const sid=`medal:${m.id}`;
      return `<button type="button" class="sticker-pick-item${activeSticker===sid?' is-current':''}" data-pick-sticker="${safe(sid)}"><span class="sticker-preview"><img src="${safe(m.icon)}" alt=""></span><span>${safe(m.name)}</span></button>`;
    }).join('');
    body=`${slotRow}<div class="sticker-picker-grid">${builtInBtns}${unlockedIcons}</div>`;
  }else{
    const unlocked=medals.filter(m=>m.unlocked);
    const pinned=new Set(save.showcase?.medals||[]);
    const items=unlocked.length
      ?unlocked.map(m=>`<button type="button" class="sticker-pick-item${pinned.has(m.id)?' is-current':''}" data-toggle-medal="${safe(m.id)}"><span class="sticker-preview">${m.icon?`<img src="${safe(m.icon)}" alt="">`:cupIcon(4)}</span><span>${safe(m.name)}</span></button>`).join('')
      :`<p class="empty">${safe(tr('收集卡面或解锁隐藏成就即可获得荣誉奖章'))}</p>`;
    body=`<p class="medal-wall-hint">${safe(tr('点击已解锁奖章可固定到个人展示卡（最多 6 枚）'))} (${number(pinned.size)} / 6)</p><div class="sticker-picker-grid">${items}</div>`;
  }
  return `${tabsHtml}${body}`;
}
function openShowcaseCustomizer(tab='bg'){
  customizerTab=tab;
  openDialog(tr('装扮展板'),renderShowcaseCustomizerBody());
}
function openShowcaseBgPicker(){openShowcaseCustomizer('bg');}

function syncTrophyTabs(){
  const tabs=byId('trophyViewTabs'),medalSec=byId('medalWallSection'),listEl=byId('trophyList');
  if(tabs){
    for(const btn of tabs.querySelectorAll('[data-trophy-tab]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.trophyTab===trophyTab));
    }
  }
  if(medalSec)medalSec.hidden=trophyTab!=='medals';
  if(listEl)listEl.hidden=trophyTab!=='tracks';
  const catFilters=byId('medalCategoryFilters');
  if(catFilters){
    for(const btn of catFilters.querySelectorAll('[data-medal-cat]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.medalCat===medalCategory));
    }
  }
}

// 连续开包都没遇到新卡时的「补给」阶梯：第一次 20，之后 30、40，第四次起固定 50。
const DRY_SUPPLY_STEPS=[20,30,40,50];
function drySupplyStepIndex(){
  return Math.min(DRY_SUPPLY_STEPS.length-1,Math.max(0,Math.floor(Number(save.drySupplyStep)||0)));
}
function drySupplyNeed(){return DRY_SUPPLY_STEPS[drySupplyStepIndex()];}
function advanceDrySupplyStep(){
  save.drySupplyStep=Math.min(DRY_SUPPLY_STEPS.length-1,drySupplyStepIndex()+1);
}

const NPC_COMMS=[
  {
    id:'opening_maria',
    npc:'？？？',
    avatar:'卡面图3/c9041.webp',
    pages:[
      '「有没有哪里不舒…不，没事……」',
      '「我就长话短说吧……」',
      '「你昨天才从军校毕业，现在要去执行特别任务……」',
      '「为了保证你的安全，我给你安排了1名妮姬，她会负责把你安全送至目标地点，后续就要靠你自——」',
      '「已经没有时间了，要是能再见就好了」',
      '「……」',
      '「切，什么希望后宫环绕嘛……」',
    ],
    reward:{card:['C013_00','foil_silver_shard'],pack:'base:1',label:'玛丽安(SR) + 开场物资包'},
    check:()=>true,
  },
  {
    id:'chime_ur',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    pages:[
      '哈哈哈，欢迎来到王国大学——不对，是皇冠王国典藏卡。你小子被我的登场方式震惊到了吧。',
      '我们为各位指挥官准备了一本收藏手册、一个展示名片（装 X）的区域，另外还准备了 50 多个彩蛋。好好期待吧！',
    ],
    reward:{unlockDock:true,label:'开放商店与名片区域'},
    check:(st)=>st.hasUrChime,
  },
  {
    id:'tetra_squad',
    npc:'马士丁',
    avatar:'卡面图3/c902.webp',
    effect:'disco',
    dialogVoice:'voice/Npc_Comm/c902_Npc_Comm_1.ogg',
    pages:[
      '「Entertainment——！！！！恭喜you已经集齐了一个完整的girls小队」',
      '「继续 you 的旅途吧～」',
    ],
    reward:{pack:'bunny:5'},
    check:(st)=>st.hasTetraSquad>0,
  },
  {
    id:'first_pilgrim',
    npc:'安德森',
    avatar:'卡面图3/c903.webp',
    dialogVoice:'voice/Npc_Comm/c903_Npc_Comm_1.ogg',
    pages:[
      '「看来你已经和朝圣者接触了，要注意，朝圣者没有 N 卡。」',
      '「这预示着她们与其他的卡牌有所不同，简单来说…… 等下——」',
      '「喂，是我……好，我马上就来。」',
      '「虽然有些不好意思，但这次对话到此结束了，5 分钟我还有个会」',
      '「作为补偿的话，我这里还有一包卡给你」',
    ],
    reward:{pack:'pilgrim:5'},
    check:(st)=>st.hasPilgrim>0,
  },
  {
    id:'pct_15',
    npc:'英格丽',
    avatar:'卡面图3/c900.webp',
    dialogVoice:'voice/Npc_Comm/c900_Npc_Comm_1.wav',
    pages:['「图鉴收录已经达到 30% 了，档案室已经升级为银纹精装册。保持这个效率，战术官。」'],
    reward:{pack:'elysion:5'},
    check:(_,ratio)=>ratio>=0.30,
  },
  {
    id:'matis_all',
    npc:'舒恩',
    avatar:'卡面图3/c901.webp',
    dialogVoice:'voice/Npc_Comm/c901_Npc_Comm_1.ogg',
    pages:[
      '「哼！已经凑齐墨提斯小队了，你还算有点本事嘛。」',
      '「拿着，这算是对你的投资。」',
    ],
    reward:{pack:'ssr_plus:5'},
    check:(st)=>st.hasMatisAll>0,
  },
  {
    id:'pct_40',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    pages:['「干得真不错，已经收集 55% 了！我帮你升级了新的图鉴册的外观了呢。」'],
    reward:{wallet:30},
    check:(_,ratio)=>ratio>=0.55,
  },
  {
    id:'pct_70',
    npc:'伯朗宁',
    avatar:'卡面图3/c914.webp',
    pages:[
      '「恭…… 恭喜 75% 达…… 达成！真是很…… 不错。」',
      '「收藏册也已经升…… 升级了，收、收下奖励吧。」',
    ],
    reward:{card:['ILLUSTRATION_043','pokemon_swsh_v_star'],envelope:true,label:'Chap_47_01 (SSR)'},
    check:(_,ratio)=>ratio>=0.75,
  },
  {
    id:'got_enikk',
    npc:'阿尼克',
    avatar:'卡面图3/c904.webp',
    effect:'data',
    pages:[
      '「方舟演算系统开始接入…… 正在调整高稀有度角色出现概率」',
      '「3%……5% ……8% ……」',
      '「100%，系统 All Green…… 已完成概率调整」',
      '「下次见」',
    ],
    reward:{wallet:100},
    check:(st)=>st.hasEnikk>0,
  },
  {
    id:'dry_10',
    npc:'谢芙蒂',
    avatar:'卡面图3/c907.webp',
    pages:[
      '「连续开了好多包都没遇到新面孔呢……」',
      '「别灰心，已经向安德森副司令准备了一些补贴，应该马上就到账了。」',
    ],
    reward:{wallet:20},
    repeatable:true,
    check:()=>((save.dryNewArts||0)>=drySupplyNeed()),
  },
  {
    id:'first_crown',
    npc:'皇冠',
    avatar:'卡面图3/c330.webp',
    pages:[
      '「好酒…… 好久不见，您在呼唤您的王吗？」',
      '「玛丽安…… 你等待的人来接你了。」',
    ],
    reward:{card:['C260_01','pokemon_swsh_rainbow_holo'],label:'SSR 神罚 (burst_c260_01)'},
    check:(st)=>st.hasCrown>0,
  },
  {
    id:'goddess_first',
    npc:'安德森（女神部队）',
    avatar:'卡面图3/c942.webp',
    pages:['「感动的再会呢，桃乐丝——」'],
    reward:{card:['ILLUSTRATION_049','pokemon_swsh_trainer_gallery_holo'],label:'最璀璨的时光 (UR)'},
    check:(st)=>st.goddessFirst>0,
  },
  {
    id:'old_tales_all',
    npc:'艾比',
    avatar:'卡面图3/c979.webp',
    pages:['「感谢你，让我们有机会能够重写我们的故事」'],
    reward:{card:['ILLUSTRATION_138','pokemon_swsh_trainer_gallery_holo'],label:'再出发 (UR)'},
    check:(st)=>st.oldTalesAll>0,
  },
  {
    id:'goddess_second',
    npc:'女神部队-指挥官',
    avatar:'卡面图3/c942.webp',
    pages:['「全员都凑齐了呢」'],
    reward:{card:['ILLUSTRATION_003','pokemon_swsh_trainer_gallery_holo'],label:'GODDESS, READY (UR)'},
    check:(st)=>st.goddessSecond>0,
  },
  {
    id:'dating_all',
    npc:'拉毗',
    avatar:'卡面图3/c010.webp',
    pages:['「指挥官，你到底约了多少女孩？」'],
    reward:{card:['ILLUSTRATION_064','pokemon_swsh_trainer_gallery_holo'],label:'到底约了几个？ (UR)'},
    check:(st)=>st.datingAll>0,
  },
  {
    id:'full_archive',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    pages:[
      '「你这家伙！」',
      '「没想到还挺能坚持的，不知不觉已经完成了全卡面的收集呢。」',
      '「真是非常不错的子民呢~」',
      '「接下来请作为国王的小姐发言~」',
      '「恭洗…恭喜，真是很有毅力的皇冠王国的子民呢~」',
      '「后续的话应该也会有更多奇怪的游戏被制作产出吧，希望能够喜欢。」',
      '「为你送上象征着白骑士一员的奖章~」',
    ],
    pageSpeakers:{
      4:{npc:'皇冠',avatar:'卡面图3/c330_02.webp',voice:'voice/Gacha_Get/c330_Gacha_Get_1.wav'},
      5:{npc:'皇冠',avatar:'卡面图3/c330_02.webp'},
      6:{npc:'皇冠',avatar:'卡面图3/c330_02.webp'},
    },
    reward:{medal:'hidden:hidden_full_archive',label:'《皇冠王国·完全典藏》'},
    check:(st)=>st.hasFullArchive>0,
  },
];

/* 四组前置解锁完成时，用对应角色的一句台词提示“新角色已解锁”。
   优先于普通通讯检查；已拥有目标卡的旧存档不补播。 */
function unlockCommReady(code){
  if(!cardUnlockState()[code])return false;
  for(const key of save.keys||[]){
    if(cardByUid.get(key)?.nikkeCode===code)return false;
  }
  return true;
}
const NPC_UNLOCK_COMMS=[
  {
    id:'unlock_c018',
    npc:'尼恩',
    avatar:'卡面图3/c011.webp',
    dialogVoice:'voice/Npc_Comm/c011_unlock_Npc_Comm_1.ogg',
    pages:['师父，感觉火力可以继续上升了。'],
    reward:{unlock:true,label:'“尼恩：透视之眼”已解锁'},
    check:()=>unlockCommReady('C018'),
  },
  {
    id:'unlock_c016',
    npc:'拉毗',
    avatar:'卡面图3/c010.webp',
    dialogVoice:'voice/Party_Deploy/c016_01_Party_Deploy_1.wav',
    pages:[
      '指挥官，要不是小红帽的话，我肯定一事无成早就离开这个世界了，应该也就遇不到你了。',
      '不过现在……我不再想“成为”小红帽了，我想要变成跟她一样的人。',
      '这次我觉得可以做到，不，我一定会做到的。',
      '因为我有小红帽传给我的力量和使命，身边还有强大到无法想象她们死亡或者崩溃的同伴，以及引领我的指挥官——我没有失败的理由！',
    ],
    reward:{unlock:true,label:'“拉毗：小红帽”已解锁'},
    check:()=>unlockCommReady('C016'),
  },
  {
    id:'unlock_c017',
    npc:'阿妮斯',
    avatar:'卡面图3/c012.webp',
    dialogVoice:'voice/Npc_Comm/c017_unlock_Npc_Comm_1.wav',
    pages:['指挥官大人，我下定决心了，我要成为方舟的星星！'],
    reward:{unlock:true,label:'“阿妮斯：超级巨星”已解锁'},
    check:()=>unlockCommReady('C017'),
  },
  {
    id:'unlock_c019',
    npc:'玛丽安',
    avatar:'卡面图3/c260_02.webp',
    dialogVoice:'voice/Npc_Comm/c019_unlock_Npc_Comm_1.ogg',
    pages:['最初要回到的地方','最终要守护的地方','都是指挥官的身边'],
    reward:{unlock:true,label:'“玛丽安：女王”已解锁'},
    check:()=>unlockCommReady('C019'),
  },
];

const APPLE_TREE_COMMS={
  10:{
    id:'apple_10',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    alreadyCredited:true,
    pages:['「喂喂！别再摇这棵苹果树了！叶子都要被你晃没了！拿着这 1 张兑换券，快去开包吧！」'],
    reward:{wallet:1,label:'兑换券 ×1'},
  },
  30:{
    id:'apple_30',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    alreadyCredited:true,
    pages:[
      '「你这家伙！怎么还在摇啊？！这可是王国的景观树！」',
      '「算了算了，再给你 1 张兑换券，真的不许再摇了！」',
    ],
    reward:{wallet:1,label:'兑换券 ×1'},
  },
  50:{
    id:'apple_50',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    alreadyCredited:true,
    pages:[
      '「你这家伙！」',
      '「五十次了……王国的每一个棵树都是属于小姐的宝贵财产！」',
      '「拿好这 1 张兑换券，赶紧走吧！我可不会再给你 1 分钱了」',
    ],
    reward:{wallet:1,label:'兑换券 ×1'},
  },
  100:{
    id:'apple_100',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    alreadyCredited:true,
    pages:['「一百次了…… 你这家伙对苹果树到底有什么执念啊！拿好这 1 张兑换券，求你放过它吧！」'],
    reward:{wallet:1,label:'兑换券 ×1'},
  },
  150:{
    id:'apple_150',
    npc:'钟鸣',
    avatar:'卡面图3/c331.webp',
    dialogVoice:'voice/Npc_Comm/c331_Npc_Comm_1.ogg',
    alreadyCredited:true,
    pages:[
      '「够了够了！！整整一百五十次了，树叶都要掉光了！」',
      '「好好好，我服了你了…… 这个我珍藏的『UR 典藏包』就给你了！」',
      '「拿完这个就快走吧，再怎么摇也不会再掉任何东西了！」',
    ],
    reward:{pack:'ur:1',label:'UR典藏包 ×1'},
  },
};
function openAppleTreeMilestoneComm(milestone){
  const comm=APPLE_TREE_COMMS[milestone];
  if(!comm)return;
  if(npcDialog||npcCommModal)return;
  openNpcCommDialog(comm);
}

var activeNpcComm=null,npcDialog=null,npcCommModal=false,npcReturnFocus=null,npcGiftOnDone=null,npcGiftButtonText='',npcGiftActive=false;

/* A short line is broken into at most three pages, the way a galgame reads one line at a time. */
const NPC_COMM_PAGE_MAX=3;
function npcCommPages(comm){
  if(Array.isArray(comm?.pages)&&comm.pages.length)return comm.pages.map(line=>tr(line));
  const raw=String(tr(comm?.text??'')).trim();
  if(!raw)return [''];
  const marks=new Set(['。','！','？','；','!','?',';','.']);
  const chunks=[];
  let buffer='';
  for(const ch of raw){
    buffer+=ch;
    if(!marks.has(ch))continue;
    const piece=buffer.trim();buffer='';
    if(piece)chunks.push(piece);
  }
  const tail=buffer.trim();if(tail)chunks.push(tail);
  const pages=[];
  for(const chunk of chunks){
    const last=pages[pages.length-1];
    if(last&&(last.length<22||chunk.length<22))pages[pages.length-1]=last+chunk;
    else pages.push(chunk);
  }
  while(pages.length>NPC_COMM_PAGE_MAX){
    let at=0,smallest=Infinity;
    for(let i=0;i<pages.length-1;i++){
      const size=pages[i].length+pages[i+1].length;
      if(size<smallest){smallest=size;at=i;}
    }
    pages.splice(at,2,pages[at]+pages[at+1]);
  }
  return pages;
}
function npcCommRewardLabel(comm){
  if(!comm?.reward)return '';
  if(comm.reward.label)return tr(comm.reward.label);
  if(rankedApi)return '';
  if(comm.reward.wallet)return `+${number(comm.reward.wallet)} ${tr('兑换券')}`;
  if(comm.reward.pack)return `${tr(packKind(comm.reward.pack).name)} ×1`;
  return '';
}
function npcVoucherMarkup(amount){
  return `<span class="npc-reward-voucher"><img class="currency-icon" src="${safe(nikkeAssetUrl('logo/crown_voucher.svg'))}" alt=""><b>+${number(amount)}</b></span>`;
}
// Voucher rewards use the same emblem as the shop shelf instead of the word 兑换券;
// rewards that carry a card/pack label keep their text so names stay readable.
function npcCommRewardMarkup(comm){
  const reward=comm?.reward;
  if(!reward)return '';
  if(reward.wallet){
    const parts=[npcVoucherMarkup(reward.wallet)];
    if(reward.pack)parts.push(`<span class="npc-reward-pack">${safe(tr(packKind(reward.pack).name))} ×1</span>`);
    return parts.join(`<span class="npc-reward-plus" aria-hidden="true">+</span>`);
  }
  if(reward.label)return safe(tr(reward.label));
  if(rankedApi)return '';
  if(reward.pack)return `<span class="npc-reward-pack">${safe(tr(packKind(reward.pack).name))} ×1</span>`;
  return '';
}
function npcCommButtonLabel(comm,last){
  if(!last)return tr('继续');
  if(comm?.reward?.unlockDock)return tr('开启权限');
  if(comm?.reward?.envelope)return tr('拆开信件');
  if(comm?.id==='opening_maria')return tr('闭上眼睛');
  return tr('继续');
}
function npcFxMarkup(effect){
  if(effect==='disco'){
    const sparkles=Array.from({length:14},(_,i)=>`<i style="--i:${i}"></i>`).join('');
    return `<div class="npc-fx-disco" aria-hidden="true">
      <div class="disco-beams"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>
      <div class="disco-wire"></div>
      <div class="disco-ball"><div class="disco-facets"></div></div>
      <div class="disco-sparkles">${sparkles}</div>
    </div>`;
  }
  if(effect==='data'){
    const cols=Array.from({length:12},(_,i)=>`<span style="--c:${i}">01 PROB_SYNC SSR↑ UR↑ ALL_GREEN 100%</span>`).join('');
    return `<div class="npc-fx-data" aria-hidden="true" id="npcDataFx">
      <div class="data-grid"></div>
      <div class="data-scan"></div>
      <div class="data-streams">${cols}</div>
      <div class="data-hud"><span class="data-hud-tag">ARK COMPUTATION // RATE MATRIX</span><span class="data-hud-status" id="npcDataStatus">SYNCING...</span></div>
    </div>`;
  }
  return '';
}
function paintNpcCommPage(){
  const state=npcDialog;
  if(!state)return;
  const {comm,pages,index}=state,last=index>=pages.length-1;
  const speaker=comm.pageSpeakers?.[index];
  const nameEl=byId('npcCommName'),textEl=byId('npcCommText'),rewardEl=byId('npcCommReward'),
    dotsEl=byId('npcCommDots'),button=byId('npcCommClaim'),portraitEl=document.querySelector('#npcComm .npc-comm-portrait');
  if(nameEl)nameEl.textContent=tr(speaker?.npc||comm.npc);
  const avatarPath=speaker?.avatar||comm.avatar;
  if(portraitEl&&avatarPath&&portraitEl.dataset.avatar!==avatarPath){
    portraitEl.dataset.avatar=avatarPath;
    portraitEl.src=nikkeAssetUrl(avatarPath);
  }
  if(speaker?.voice&&index>0)playVoiceSequence(speaker.voice);
  if(rewardEl){
    rewardEl.textContent='';
    rewardEl.hidden=true;
  }
  if(textEl){
    textEl.textContent=pages[index]||'';
    textEl.classList.remove('is-fresh');
    void textEl.offsetWidth;
    textEl.classList.add('is-fresh');
  }
  if(dotsEl){
    dotsEl.innerHTML=pages.map((_,i)=>`<i${i===index?' class="on"':''}></i>`).join('');
    dotsEl.hidden=pages.length<2;
  }
  if(button){
    const label=npcCommButtonLabel(comm,last);
    button.textContent=label;
    button.setAttribute('aria-label',label);
  }
  if(comm.effect==='data'){
    const dataFx=byId('npcDataFx'),status=byId('npcDataStatus');
    const allGreen=index>=2||last;
    if(dataFx)dataFx.classList.toggle('is-green',allGreen);
    if(status)status.textContent=allGreen?'ALL GREEN · 100%':(index===1?'CALIBRATING... 3..5..8%':'ACCESSING ARK CORE...');
  }
}
function openNpcCommDialog(comm){
  const commEl=byId('npcComm');
  if(!commEl)return;
  npcReturnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  commEl.innerHTML=`<div class="npc-comm-scrim" data-comm-advance></div>
    ${npcFxMarkup(comm.effect)}
    <div class="npc-comm-stage" data-comm-advance>
      <div class="npc-comm-figure" aria-hidden="true"><img class="npc-comm-portrait" data-avatar="${safe(comm.avatar)}" src="${safe(nikkeAssetUrl(comm.avatar))}" alt="" decoding="async"></div>
      <div class="npc-comm-bubble" data-comm-advance>
        <span class="npc-comm-name" id="npcCommName"></span>
        <span class="npc-comm-reward" id="npcCommReward" hidden></span>
        <p class="npc-comm-text" id="npcCommText"></p>
        <div class="npc-comm-actions">
          <span class="npc-comm-dots" id="npcCommDots" aria-hidden="true"></span>
          <button type="button" class="npc-comm-claim" id="npcCommClaim" data-comm-claim></button>
        </div>
      </div>
    </div>`;
  npcDialog={comm,pages:npcCommPages(comm),index:0};
  npcCommModal=true;
  const frame=byId('frame');
  if(frame)frame.inert=true;
  commEl.hidden=false;
  paintNpcCommPage();
  byId('npcCommClaim')?.focus({preventScroll:true});
  if(comm.dialogVoice)playVoiceSequence(comm.dialogVoice);
}
function playDockUnlockAnimation(onDone){
  const trophyBtn=byId('trophyButton'),marketBtn=byId('marketButton'),dock=document.querySelector('.home-entries');
  if(!trophyBtn||!marketBtn||!dock){if(typeof renderDock==='function')renderDock();onDone?.();return;}
  if(typeof renderDock==='function')renderDock();
  trophyBtn.style.visibility='hidden';
  marketBtn.style.visibility='hidden';
  const stageEl=document.createElement('div');
  stageEl.className='dock-unlock-stage';
  stageEl.innerHTML=`
    <div class="dock-fly-tab" data-fly="trophy"><span class="entry-icon">${ENTRY_ICONS.trophy}</span><span>${safe(tr('展馆'))}</span></div>
    <div class="dock-fly-tab" data-fly="market"><span class="entry-icon">${ENTRY_ICONS.market}</span><span>${safe(tr('商店'))}</span></div>
  `;
  document.body.appendChild(stageEl);
  const flyTrophy=stageEl.querySelector('[data-fly="trophy"]');
  const flyMarket=stageEl.querySelector('[data-fly="market"]');
  const cx=window.innerWidth/2,cy=window.innerHeight/2;
  const setCenter=(el,dx)=>{
    el.style.left=`${cx+dx}px`;
    el.style.top=`${cy}px`;
  };
  setCenter(flyTrophy,-62);
  setCenter(flyMarket,62);
  sfx('reveal',4,true);
  requestAnimationFrame(()=>{
    stageEl.classList.add('is-spin');
    setTimeout(()=>{
      const tRect=trophyBtn.getBoundingClientRect();
      const mRect=marketBtn.getBoundingClientRect();
      const moveTo=(el,rect,fromDx)=>{
        const tx=(rect.left+rect.width/2)-(cx+fromDx);
        const ty=(rect.top+rect.height/2)-cy;
        el.style.transform=`translate(-50%,-50%) translate(${tx}px,${ty}px) scale(0.92) rotate(720deg)`;
        el.style.opacity='0.95';
      };
      stageEl.classList.add('is-flying');
      moveTo(flyTrophy,tRect,-62);
      moveTo(flyMarket,mRect,62);
      setTimeout(()=>{
        trophyBtn.style.visibility='';
        marketBtn.style.visibility='';
        trophyBtn.classList.add('is-slotted');
        marketBtn.classList.add('is-slotted');
        sfx('trophy');
        stageEl.classList.add('is-done');
        setTimeout(()=>{
          stageEl.remove();
          trophyBtn.classList.remove('is-slotted');
          marketBtn.classList.remove('is-slotted');
          onDone?.();
        },420);
      },680);
    },820);
  });
}
function openNpcCardGiftModal(card,comm,onDone,opts={}){
  const showRealCard=()=>{
    npcGiftActive=true;
    npcGiftButtonText=opts.buttonText||'收下卡牌';
    npcGiftVoiceOverride=opts.voice||null;
    npcGiftOnDone=()=>{
      npcGiftActive=false;
      onDone?.();
    };
    renderPerson(loadCollectedPerson(card.key),'npc-gift',true);
  };
  if(!comm?.reward?.envelope){
    showRealCard();
    return;
  }
  const modal=document.createElement('div');
  modal.className='npc-gift-modal';
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  modal.innerHTML=`<div class="npc-gift-scrim"></div>
    <div class="npc-gift-stage">
      <button type="button" class="npc-envelope" id="npcEnvelopeBtn">
        <div class="env-flap"></div>
        <div class="env-body"></div>
        <div class="env-seal">✦</div>
        <span class="env-label">${safe(tr('来自伯朗宁的信件 · 点击拆开'))}</span>
      </button>
    </div>`;
  document.body.appendChild(modal);
  const frame=byId('frame');
  if(frame)frame.inert=true;
  const envBtn=modal.querySelector('#npcEnvelopeBtn');
  envBtn?.addEventListener('click',()=>{
    if(envBtn.classList.contains('is-opening'))return;
    envBtn.classList.add('is-opening');
    sfx('tick');
    setTimeout(()=>{
      modal.remove();
      if(frame)frame.inert=false;
      showRealCard();
    },460);
  });
  envBtn?.focus({preventScroll:true});
}
function openNpcRewardModal(comm,onDone){
  const label=npcCommRewardLabel(comm);
  if(!label){onDone?.();return;}
  const modal=document.createElement('div');
  modal.className='npc-gift-modal';
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  const isPack=!!comm.reward?.pack;
  const hasVoucher=!!comm.reward?.wallet;
  const isUnlock=!!comm.reward?.unlock;
  const badge=isUnlock?tr('新角色解锁'):(isPack?tr('卡包补给'):tr('兑换券补给'));
  const crest=isUnlock?'':(hasVoucher?`<img class="npc-reward-crest-icon" src="${safe(nikkeAssetUrl('logo/crown_voucher.svg'))}" alt="">`:(isPack?`<div class="npc-reward-pack-art"><canvas id="npcRewardPackCanvas" aria-hidden="true"></canvas></div>`:'✦'));
  modal.innerHTML=`<div class="npc-gift-scrim"></div>
    <div class="npc-gift-stage">
      <div class="npc-reward-card${isUnlock?' is-unlock':''}">
        <span class="npc-reward-kicker">${safe(badge)}</span>
        <div class="npc-reward-crest${isPack?' is-pack':''}" aria-hidden="true">${crest}</div>
        <strong class="npc-reward-title" aria-label="${safe(label)}">${npcCommRewardMarkup(comm)}</strong>
        <p class="npc-reward-from">${safe(tr('来自'))} ${safe(tr(comm.npc))}</p>
        <button type="button" class="npc-comm-claim npc-reward-btn" id="npcRewardConfirm">${safe(isUnlock?tr('确认'):tr('收下'))}</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  const packCanvas=isPack?modal.querySelector('#npcRewardPackCanvas'):null;
  if(packCanvas&&typeof mountMiniPack==='function'){
    mountMiniPack(packCanvas,comm.reward.pack,0.85,0.04);
  }
  const frame=byId('frame');
  if(frame)frame.inert=true;
  const btn=modal.querySelector('#npcRewardConfirm');
  btn?.focus({preventScroll:true});
  if(comm.voice)playVoiceSequence(comm.voice);
  btn?.addEventListener('click',()=>{
    sfx('commonReward');
    if(packCanvas&&typeof unmountMiniPack==='function')unmountMiniPack(packCanvas);
    modal.remove();
    if(frame)frame.inert=false;
    onDone?.();
  });
}
function playSleepFadeToHome(onDone){
  const veil=document.createElement('div');
  veil.className='npc-sleep-blackout';
  document.body.appendChild(veil);
  requestAnimationFrame(()=>{
    veil.classList.add('is-dark');
    setTimeout(()=>{
      veil.classList.add('is-wake');
      setTimeout(()=>{
        veil.remove();
        onDone?.();
      },720);
    },580);
  });
}
function advanceNpcCommDialog(){
  const state=npcDialog;
  if(!state)return;
  if(state.comm?.id==='opening_maria'&&state.index===3&&!state.marianShown){
    state.marianShown=true;
    const marianCard=cardByUid.get(JSON.stringify(state.comm.reward.card));
    const commEl=byId('npcComm');
    if(marianCard){
      npcCommModal=false;
      npcGiftActive=true;
      const frame=byId('frame');
      if(frame)frame.inert=false;
      if(commEl)commEl.hidden=true;
      openNpcCardGiftModal(marianCard,state.comm,()=>{
        state.index=4;
        npcCommModal=true;
        show('home');
        const frame=byId('frame');
        if(frame)frame.inert=true;
        if(commEl){
          commEl.hidden=false;
          commEl.classList.add('is-drowsy');
        }
        paintNpcCommPage();
        byId('npcCommClaim')?.focus({preventScroll:true});
      },{buttonText:'继续',voice:'voice/Party_Deploy/c013_Party_Deploy_1.wav'});
      return;
    }
  }
  if(state.index<state.pages.length-1){
    state.index++;
    sfx('tick');
    paintNpcCommPage();
    return;
  }
  finishNpcCommDialog();
}
function finishNpcCommDialog(){
  const comm=npcDialog?.comm??activeNpcComm;
  if(!comm){hideNpcCommDialog();return;}
  let awardedCard=null;
  if(rankedApi){
    save.commsSeen??=[];
    if(!comm.repeatable&&!save.commsSeen.includes(comm.id))save.commsSeen.push(comm.id);
    if(comm.repeatable){save.dryNewArts=0;advanceDrySupplyStep();}
    sfx('tick');
  }else{
    const ok=commitSave(()=>{
      save.commsSeen??=[];
      if(!comm.repeatable&&!save.commsSeen.includes(comm.id))save.commsSeen.push(comm.id);
      if(comm.repeatable){save.dryNewArts=0;advanceDrySupplyStep();}
      if(!comm.alreadyCredited){
        if(comm.reward.wallet)creditCurrency(comm.reward.wallet);
        if(comm.reward.pack)save.packs[comm.reward.pack]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[comm.reward.pack]??0)+1);
        if(Array.isArray(comm.reward.card)){
          const card=cardByUid.get(JSON.stringify(comm.reward.card));
          if(card){recordCardCopy(card);collectCard(card);awardedCard=card;}
        }
      }
    });
    if(ok){
      if(awardedCard&&typeof updateBinderCollection==='function')updateBinderCollection();
      syncCurrentPack();counters();
    }
  }
  const resume=()=>{
    resumeLevelDialogAfterComm();
    if(typeof nextBanner==='function')nextBanner();
  };
  const wasOpeningMaria=comm.id==='opening_maria';
  hideNpcCommDialog(true);
  if(wasOpeningMaria){
    playSleepFadeToHome(resume);
  }else if(comm.reward?.unlockDock){
    playDockUnlockAnimation(resume);
  }else if(awardedCard){
    openNpcCardGiftModal(awardedCard,comm,()=>show('home'));
  }else if(comm.reward?.medal){
    sfx('trophy');
    openMedalDetail(comm.reward.medal);
  }else if(comm.reward?.unlock||((!rankedApi||comm.alreadyCredited)&&(comm.reward?.wallet||comm.reward?.pack))){
    openNpcRewardModal(comm,resume);
  }else{
    sfx('commonReward');
    resume();
  }
}
function hideNpcCommDialog(skipResume=false){
  if(npcGiftActive){
    const commEl=byId('npcComm');
    if(commEl)commEl.hidden=true;
    return;
  }
  const focus=npcReturnFocus;
  npcDialog=null;activeNpcComm=null;npcCommModal=false;npcReturnFocus=null;
  const commEl=byId('npcComm'),frame=byId('frame');
  if(frame)frame.inert=false;
  if(commEl){commEl.hidden=true;commEl.classList.remove('is-drowsy');commEl.replaceChildren();}
  if(focus?.isConnected)focus.focus({preventScroll:true});
  if(skipResume)return;
  // A level-up odds window held back by this dialogue gets its turn as soon as the page is home again.
  resumeLevelDialogAfterComm();
  if(typeof nextBanner==='function')nextBanner();
  if(typeof showVersionUpdateNotice==='function')setTimeout(()=>showVersionUpdateNotice(),0);
}
function resumeLevelDialogAfterComm(){
  if(typeof levelUpDialog!=='function')return;
  setTimeout(()=>{
    if(screen!=='home')return;
    const dialogEl=byId('levelDialog');
    if(!dialogEl||!dialogEl.hidden)return;
    if(typeof levelFrom==='undefined'||levelFrom===null)return;
    levelUpDialog();
  },0);
}
function levelDialogVisible(){
  const dialogEl=byId('levelDialog');
  return !!dialogEl&&!dialogEl.hidden;
}
function refreshNpcCommLanguage(){
  if(!npcDialog)return;
  const {comm,index}=npcDialog;
  const pages=npcCommPages(comm);
  npcDialog={comm,pages,index:Math.min(index,pages.length-1)};
  paintNpcCommPage();
}
function npcCommBusy(){return !!(npcDialog&&npcCommModal);}

function checkNpcComms(){
  const commEl=byId('npcComm');
  if(!commEl)return;
  if(npcDialog){
    if(screen==='home'&&!opening&&!chestBusy&&!save.reveal&&!dialog.open)return;
    hideNpcCommDialog();
    return;
  }
  if(screen!=='home'||opening||chestBusy||save.reveal||dialog.open||levelDialogVisible()){
    commEl.hidden=true;
    return;
  }
  updateBinderCollection();
  const visibleArtworks=NIKKE_ARTWORKS.filter(art=>art.file||!art.retired).filter(art=>!isLockedArtwork(art));
  const groups=binderGroupsFor(visibleArtworks);
  let ownedGroups=0;
  for(const g of groups)if(g.arts.some(a=>binderCollection.has(a.id)))ownedGroups++;
  const ratio=groups.length?ownedGroups/groups.length:0;
  const st=trophyStats();
  const seen=new Set(save.commsSeen||[]);
  const next=NPC_UNLOCK_COMMS.find(item=>!seen.has(item.id)&&item.check(st,ratio))
    ||NPC_COMMS.find(item=>(item.repeatable||!seen.has(item.id))&&item.check(st,ratio));
  if(!next){commEl.hidden=true;activeNpcComm=null;return;}
  activeNpcComm=next;
  openNpcCommDialog(next);
}

byId('npcComm')?.addEventListener('click',event=>{
  if(!npcDialog)return;
  const button=event.target.closest('[data-comm-claim]');
  const advance=event.target.closest('[data-comm-advance]');
  if(!button&&!advance)return;
  if(event.cancelable)event.preventDefault();
  if(button||npcDialog.index<npcDialog.pages.length-1)advanceNpcCommDialog();
});

/* Story dialogue is modal: while it is on screen the whole page under it is deaf to real input.
   Programmatic clicks stay on the same footing as the chest-collection lock. */
{
  const stop=event=>{
    if(!npcCommBusy()||!event.isTrusted)return;
    const el=event.target;
    if(el instanceof Element&&(byId('npcComm')?.contains(el)||el.closest('.npc-gift-modal')||(dialog.open&&(el===dialog||dialog.contains(el)))))return;
    if(event.cancelable)event.preventDefault();
    event.stopImmediatePropagation();
  };
  for(const type of ['pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','click','dblclick','contextmenu','wheel','keydown','keyup'])
    document.addEventListener(type,stop,{capture:true,passive:false});
}

// ---- the trophy & personal showcase screen ----
function renderTrophies(states=trophyStates()){
  const rows=states.slice().sort((a,b)=>{
    const aLocked=a.track.hidden&&!a.reached?1:0,bLocked=b.track.hidden&&!b.reached?1:0;
    return a.done-b.done||aLocked-bLocked||b.ratio-a.ratio||b.reached-a.reached;
  });
  const got=states.reduce((n,s)=>n+s.reached,0),all=states.reduce((n,s)=>n+s.track.steps.length,0);
  byId('trophyCount').innerHTML=`<b>${got}</b> / ${all}`;
  const bonusSummary=byId('trophyBonusSummary');
  if(bonusSummary){
    const unlocked=hiddenTrophyUnlockedCount(),totalHidden=BONUS_TROPHY_TRACKS.length;
    const bonusPct=Math.round((hiddenTrophyHighRarityMultiplier()-1)*100);
    const capped=bonusPct>=Math.round(HIDDEN_TROPHY_BONUS_CAP*100);
    bonusSummary.textContent=`${tr('隐藏成就已解锁')} ${number(unlocked)} / ${number(totalHidden)} · ${tr('高级卡出现概率永久额外')} +${number(bonusPct)}%${capped?' ('+tr('已达上限')+')':''}`;
    bonusSummary.hidden=false;
  }
  const collectionInfo=showcaseCollectionStats();
  const medals=buildMedalCatalog(states,collectionInfo);
  renderShowcase(states,collectionInfo,medals);
  renderMedalWall(medals);
  syncTrophyTabs();
  byId('trophyList').innerHTML=rows.map((s,i)=>{
    const {track}=s,pips=track.steps.map((_,k)=>`<i class="${k<s.reached?'on':''}"></i>`).join('');
    const hiddenLocked=!!track.hidden&&!s.reached;
    const title=hiddenLocked?'？？？':track.name;
    const goalText=hiddenLocked?'？？？':track.goal(s.target);
    const hiddenTag=track.hidden&&track.bonus!==false&&s.reached?`<span class="t-hidden-tag">${safe(tr('隐藏 · 高级卡+5%'))}</span>`:'';
    const rowCls=`trophy-row${s.done?' done':''}${s.reached?'':' none'}${hiddenLocked?' is-hidden-locked':''}`;
    return `<div class="${rowCls}" style="--i:${Math.min(i,14)}">${cupIcon(stepGrade(track,s.reached-1))}<div class="t-main"><div class="t-head"><b>${safe(title)}${hiddenTag}</b><span class="t-pips">${pips}</span></div><div class="t-goal">${safe(goalText)}</div>${s.done||hiddenLocked?'':`<div class="t-bar"><i style="width:${Math.round(s.ratio*100)}%"></i></div>`}</div>${s.done||hiddenLocked?'':`<span class="t-num">${number(Math.min(s.value,s.target))}/${number(s.target)}</span>`}</div>`;
  }).join('');
}
byId('trophyViewTabs')?.addEventListener('click',event=>{
  const btn=event.target.closest('[data-trophy-tab]');
  if(!btn||btn.dataset.trophyTab===trophyTab)return;
  sfx('tick');trophyTab=btn.dataset.trophyTab;syncTrophyTabs();
});
byId('medalCategoryFilters')?.addEventListener('click',event=>{
  const btn=event.target.closest('[data-medal-cat]');
  if(!btn||btn.dataset.medalCat===medalCategory)return;
  sfx('tick');medalCategory=btn.dataset.medalCat;
  const states=trophyStates(),col=showcaseCollectionStats();
  renderMedalWall(buildMedalCatalog(states,col));
  syncTrophyTabs();mdlEnterAnim();
});
byId('medalGrid')?.addEventListener('click',event=>{
  const toggle=event.target.closest('[data-toggle-shelf]');
  if(toggle){
    const key=toggle.dataset.toggleShelf;
    if(collapsedMedalShelves.has(key))collapsedMedalShelves.delete(key);
    else collapsedMedalShelves.add(key);
    sfx('tick');
    renderMedalWall(currentMedalCatalog());
    return;
  }
  const btn=event.target.closest('[data-medal-id]');
  if(!btn)return;
  sfx('flip');openMedalDetail(btn.dataset.medalId);
});
byId('showcaseBgButton')?.addEventListener('click',()=>{
  sfx('nav');
  openShowcaseCustomizer('bg');
});
byId('showcaseCabinetRow')?.addEventListener('click',event=>{
  const cardBtn=event.target.closest('[data-cabinet-person]');
  if(cardBtn){
    sfx('flip');
    renderPerson(loadCollectedPerson(cardBtn.dataset.cabinetPerson),'trophy');
    return;
  }
  if(event.target.closest('[data-open-cabinet]')){
    sfx('nav');
    openShowcaseCustomizer('cards');
  }
});
function showTrophies(){
  if(opening||chestBusy||screen==='trophy')return;
  sfx('nav');show('trophy');renderTrophies(checkTrophies());mdlEnterAnim();
}
byId('trophyButton').addEventListener('click',showTrophies);
document.body.dataset.screen??=screen;
trophyReady=true;
if(!save.reveal)checkTrophies(trophyFirstRun);
document.addEventListener('dragstart',event=>{
  if(event.target instanceof Element&&event.target.closest('img,svg,a,button,.card,.offer'))event.preventDefault();
});
document.addEventListener('keydown',event=>{if(event.key==='Tab')document.body.classList.add('kbd');});document.addEventListener('pointerdown',()=>document.body.classList.remove('kbd'));

/* Batch lock is intentionally active only for the chest collection sequence. */
{
  const stop=e=>{if(chestBusy&&e.isTrusted){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}};
  for(const type of ['pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','click','dblclick','contextmenu','wheel','keydown','keyup'])
    document.addEventListener(type,stop,{capture:true,passive:false});
}
/* Mobile home buttons: dispatch one click at touch-end, instead of depending on Safari's delayed/suppressed compatibility click. */
{
  const selector='#homeView button:not(#pouch),#themeButton,#soundButton,#bgmButton,#sharedDock button';
  let tap=null,lastTap=null;
  const eligible=b=>b instanceof HTMLButtonElement&&!b.disabled&&!b.closest('[hidden]')&&getComputedStyle(b).visibility==='visible';
  document.addEventListener('touchstart',e=>{
    tap=null;if(chestBusy||!Object.prototype.hasOwnProperty.call(tabIds,screen)||dialog.open||!levelDialog.hidden||e.touches.length!==1)return;
    const b=e.target.closest?.(selector);if(!eligible(b))return;
    const t=e.changedTouches[0];if(t)tap={b,id:t.identifier,x:t.clientX,y:t.clientY};
  },{capture:true,passive:true});
  document.addEventListener('touchmove',e=>{
    if(!tap)return;const t=[...e.touches].find(t=>t.identifier===tap.id);
    if(e.touches.length!==1||!t||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>14)tap=null;
  },{capture:true,passive:true});
  document.addEventListener('touchcancel',()=>{tap=null;},{capture:true,passive:true});
  document.addEventListener('touchend',e=>{
    const a=tap;tap=null;if(!a||chestBusy||!Object.prototype.hasOwnProperty.call(tabIds,screen)||dialog.open||!levelDialog.hidden||e.touches.length||!eligible(a.b))return;
    const t=[...e.changedTouches].find(t=>t.identifier===a.id);if(!t||Math.hypot(t.clientX-a.x,t.clientY-a.y)>14)return;
    const r=a.b.getBoundingClientRect();if(t.clientX<r.left-8||t.clientX>r.right+8||t.clientY<r.top-8||t.clientY>r.bottom+8)return;
    if(e.cancelable)e.preventDefault();
    lastTap={b:a.b,at:performance.now()};a.b.click();
  },{capture:true,passive:false});
  document.addEventListener('click',e=>{
    if(e.isTrusted&&lastTap&&performance.now()-lastTap.at<750&&e.target.closest?.(selector)===lastTap.b){lastTap=null;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true});
}
/* Game-only gesture guard: native single-finger taps/scroll remain untouched. */
{
  const stopDefault=e=>{if(e.cancelable)e.preventDefault();};
  for(const event of ['gesturestart','gesturechange','gestureend'])document.addEventListener(event,stopDefault,{capture:true,passive:false});
  for(const event of ['touchstart','touchmove'])document.addEventListener(event,e=>{if(e.touches.length>1)stopDefault(e);},{capture:true,passive:false});
}

/* ---------- the language button and switching ---------- */
const paintLangButton=()=>{byId('langButton').innerHTML=LANG_ICON+`<span>${LANGS.find(([c])=>c===LANG)?.[1]??''}</span>`;};
const paintAboutButton=()=>{
  const button=byId('aboutButton');
  button.innerHTML=icon('info');
  button.setAttribute('aria-label',tr('关于'));
};
Object.assign(I18N.en.words,{
  '关于':'About',
  '进度、收藏与设置保存在当前浏览器。清除站点数据会清空进度。':'Progress, favorites, and settings are saved in this browser. Clearing site data resets your progress.',
  '所有卡包均可在游戏内免费领取。':'All packs are free to claim in the game.',
});
document.addEventListener('langchange',paintLangButton);
document.addEventListener('langchange',paintAboutButton);
document.addEventListener('langchange',()=>{if(typeof updateThemeButton==='function')updateThemeButton();});
const rightsNotice='<p>本作品为《胜利女神：妮姬》非商业同人交流作品，相关角色、设定与原画版权均归原权利方所有。</p><p lang="en">This work is an unofficial fan creation and is not officially affiliated with or endorsed by SHIFT UP CORP. or its associated companies. All intellectual property rights to GODDESS OF VICTORY: NIKKE, including its characters, game graphics, CGs, and UI assets, belong to SHIFT UP CORP. and/or their respective rights holders.</p>';
const CHANGELOG_HISTORY=[
  {ver:'v1.5.0',date:'2026-12-20',notes:[
    '新增多国语言界面适配（简体中文 / 繁體中文 / 日語 / 韩语 / 英语），同步完善 4 语种配音支持',
    '排行榜升级：取消有效在线周榜每日上限（仅活跃操作状态计时），新增「闪箔收藏榜」与「收藏家等级榜」',
    '新增玩家「留言区」，支持服务端留言及 GitHub Discussions 静态模式',
    '公告与关于弹窗补充多语言语音征集入口与公平游戏说明',
  ]},
  {ver:'v1.4.1',date:'2026-12-16',notes:[
    '修复移动端 App 旋转卡面时图层穿插闪屏的问题（非翻面时锁定 2D 平面合成）',
    '修复无痕/首次进入时开场剧情与更新公告叠层导致无法关闭的死锁，支持点击“知道了”或任意空白处关闭',
    '左下角新增“低配版”开关：隐藏卡包星轨图、闪箔与粒子特效以提升流畅度，同时保留城堡彩蛋与星空/飞鸟帧率',
  ]},
  {ver:'v1.4.0',date:'2026-12-16',notes:[
    '新增中文与韩语语音包（仅角色），开启中/韩语时可自由开关日语候补',
    '修复诺伊斯 天后的错误语音',
    '对部分立绘进行了尺寸修整，并加强手机端与平板安全区适配',
  ]},
  {ver:'v1.3.x',date:'2026-12-14',notes:[
    '素材全面切换 WebP，修复 B 站 App WebView 下 AVIF 解码闪图问题',
    '补齐白金勋章徽记素材（c016-c019）',
    '优化云存档分片存储健壮性与 B 站个人资料/排行榜 SDK 识别',
  ]},
];
function renderVoiceCalloutMarkup(){
  const repo=typeof getGithubRepoUrl==='function'?getGithubRepoUrl():'https://github.com/YOUR_USERNAME/crown-kingdom-collection';
  const copy={
    zh:{
      title:'多语言语音与翻译征集',
      body:'因为本人的语言水平与精力有限，当前大部分插画（CG）仅适配了日语语音。如果您能提供中、日、韩、英等各语言的语音文件或本地化协助，就再好不过了！',
      contrib:'前往 GitHub 投稿语音',
      issue:'反馈问题 / Issue',
    },
    'zh-Hant':{
      title:'多語言語音與翻譯徵集',
      body:'因為本人的語言水平與精力有限，當前大部分插畫（CG）僅適配了日語語音。如果您能提供中、日、韓、英等各語言的語音檔案或本地化協助，就再好不過了！',
      contrib:'前往 GitHub 投稿語音',
      issue:'回報問題 / Issue',
    },
    ja:{
      title:'多言語ボイス・翻訳のご協力のお願い',
      body:'制作者の語学力と時間の都合により、現在ほとんどのイラスト（CG）は日本語ボイスのみの対応となっております。もし各言語（中・日・韓・英）のボイス素材や翻訳をご提供いただけましたら大変助かります！',
      contrib:'GitHub Discussions で投稿',
      issue:'不具合報告 / Issue',
    },
    ko:{
      title:'다국어 음성 및 번역 제보 안내',
      body:'제작자의 언어 능력과 시간 한계로 인해 현재 대부분의 일러스트(CG)는 일본어 음성만 지원하고 있습니다. 한국어·중국어·일본어·영어 등 각 언어의 음성 파일이나 번역을 제공해 주시면 정말 감사하겠습니다!',
      contrib:'GitHub Discussions에서 제보',
      issue:'버그 제보 / Issue',
    },
    en:{
      title:'Multilingual Voice & Translation Callout',
      body:'Due to limited language proficiency and time, most illustrations (CGs) currently only have Japanese voices. If you can contribute voice files or localization help in Chinese, Japanese, Korean, or English, it would be greatly appreciated!',
      contrib:'Contribute on GitHub Discussions',
      issue:'Report Issue',
    },
  }[LANG]||{};
  const c=copy.title?copy:{
    title:'Multilingual Voice & Translation Callout',
    body:'Due to limited language proficiency and time, most illustrations (CGs) currently only have Japanese voices. If you can contribute voice files or localization help in Chinese, Japanese, Korean, or English, it would be greatly appreciated!',
    contrib:'Contribute on GitHub Discussions',
    issue:'Report Issue',
  };
  return `<div class="notice-voice-callout"><strong>${safe(c.title)}</strong><p style="margin:0">${safe(c.body)}</p><div class="notice-callout-actions"><a class="guestbook-link-btn" href="${safe(repo)}/discussions" target="_blank" rel="noopener noreferrer">${safe(c.contrib)}</a><a class="guestbook-link-btn" href="${safe(repo)}/issues" target="_blank" rel="noopener noreferrer">${safe(c.issue)}</a></div></div>`;
}
function renderChangelogMarkup(){
  return '<details class="about-changelog"><summary>历史更新记录</summary><div class="about-changelog-list">'
    +CHANGELOG_HISTORY.map(item=>`<div class="about-ver-item"><div class="about-ver-head">${safe(item.ver)} · ${safe(item.date)}</div><ul>${item.notes.map(n=>`<li>${safe(n)}</li>`).join('')}</ul></div>`).join('')
    +'</div></details>';
}
function showAbout(){
  const fairPlay=LANG==='en'
    ?'<p>Fair Play: Rankings only count verified actions and active foreground play time. Automated play or save tampering is excluded.</p>'
    :LANG==='ja'
    ?'<p>公平性について：ランキングは正規の操作および前面でのアクティブ時間のみを集計します。自動操作やデータ改ざんは対象外です。</p>'
    :LANG==='ko'
    ?'<p>공정 플레이 안내: 순위표는 정상적인 플레이와 실제 활동 시간만 집계하며, 자동화 및 데이터 변조는 제외됩니다.</p>'
    :'<p>公平游戏说明：排行榜仅统计合规游戏操作与前台真实活跃时长，自动脚本与存档篡改将被排除在榜单之外。</p>';
  openDialog('关于','<p>进度、收藏与设置保存在当前浏览器。清除站点数据会清空进度。</p><p>所有卡包均可在游戏内免费领取。</p>'+fairPlay+renderVoiceCalloutMarkup()+rightsNotice+renderChangelogMarkup());
}
function showPrivateReviewNotice(){
  if(!privateReview)return;
  const key='ark-card-archive-review-intro';
  try{if(sessionStorage.getItem(key))return;}catch{}
  openDialog('Crown Kingdom Collection · Private Review',
    '<p lang="en">Playable prototype for internal review by SHIFT UP. The game is free and has no advertising or in-game purchases.</p>'+
    rightsNotice+'<form method="dialog" class="private-review-actions"><button type="submit" class="primary" id="reviewContinue">Continue to game</button></form>');
  try{sessionStorage.setItem(key,'1');}catch{}
}
const UPDATE_NOTICE_VER='v1.5.0';
const UPDATE_NOTICE_KEY='nikke-update-notice-ver-v1';
function showVersionUpdateNotice(){
  if(privateReview||dialog.open||(typeof npcCommBusy==='function'&&npcCommBusy()))return;
  try{if(localStorage.getItem(UPDATE_NOTICE_KEY)===UPDATE_NOTICE_VER)return;}catch{}
  const noticeCopy={
    en:{
      title:`Update Notice · ${UPDATE_NOTICE_VER}`,
      spoiler:'This game follows the latest Global server progress and may contain spoilers!',
      items:[
        'Added full UI localization for Chinese (Simplified/Traditional), Japanese, Korean, and English, alongside 4-language voice options.',
        'Upgraded Rankings: removed the daily cap on Weekly Active Time (now strictly counts active foreground play) and added Foil Collection & Collector Level boards.',
        'Added a Player Guestbook in the top bar for leaving messages and connecting via GitHub Discussions.',
        'Low-Spec mode is available at the bottom-left to disable heavy background and foil shaders for smoother performance.',
      ],
      ok:'Got it',
    },
    ja:{
      title:`アップデート情報 · ${UPDATE_NOTICE_VER}`,
      spoiler:'本作はグローバル版の最新進行に準拠しているため、一部ネタバレが含まれる場合があります！',
      items:[
        '多言語UI対応（簡体字・繁体字・日本語・韓国語・英語）および4言語ボイス設定に対応しました。',
        'ランキングを強化：週間プレイ時間の1日上限を撤廃（前面操作中のみ計測）し、「箔加工コレクション」「レベル」ランキングを追加しました。',
        '画面上部に「掲示板」を追加しました。感想やメッセージを残せます。',
        '画面左下の「軽量版」スイッチで演出を抑えて動作を軽くできます。',
      ],
      ok:'了解',
    },
    ko:{
      title:`업데이트 안내 · ${UPDATE_NOTICE_VER}`,
      spoiler:'본 게임은 글로벌 서버 최신 진행도를 반영하고 있어 일부 스포일러가 포함될 수 있습니다!',
      items:[
        '다국어 UI(중국어 간체/번체, 일본어, 한국어, 영어) 및 4개국어 음성 설정을 지원합니다.',
        '순위표 개편: 주간 활동 시간 일일 상한을 폐지(실제 조작 중일 때만 집계)하고 「포일 컬렉션」 및 「레벨」 순위표를 추가했습니다.',
        '상단에 플레이어 「방명록」을 추가하여 메시지를 남길 수 있습니다.',
        '좌측 하단 「저사양」 스위치로 배경 및 포일 효과를 줄여 더 부드럽게 실행할 수 있습니다.',
      ],
      ok:'확인',
    },
    'zh-Hant':{
      title:`版本更新說明 · ${UPDATE_NOTICE_VER}`,
      spoiler:'本遊戲目前同步國際服最新進度，可能有部分劇透內容存在！',
      items:[
        '新增多國語言介面適配（簡體中文 / 繁體中文 / 日語 / 韓語 / 英語）與 4 語種配音支援。',
        '排行榜升級：取消有效在線週榜每日上限（僅在前台活躍操作狀態時計時），並新增「閃箔收藏榜」與「收藏家等級榜」。',
        '頂欄新增「留言區」，歡迎玩家留下足跡與交流。',
        '左下角提供「低配版」開關，可關閉動態背景、粒子與閃箔特效以提升流暢度。',
      ],
      ok:'知道了',
    },
  }[LANG]||{
    title:`版本更新说明 · ${UPDATE_NOTICE_VER}`,
    spoiler:'本游戏目前同步国际服最新进度，可能有部分剧透内容存在！',
    items:[
      '新增多国语言界面适配（简体中文 / 繁體中文 / 日语 / 韩语 / 英语），完善 4 语种配音支持。',
      '排行榜升级：取消有效在线周榜每日上限（仅在前台活跃操作状态时计时），并新增「闪箔收藏榜」与「收藏家等级榜」。',
      '顶栏新增「留言区」，欢迎玩家留下足迹与建议。',
      '左下角提供“低配版”开关，可关闭动态背景、粒子与闪箔特效以提升流畅度；进度保存在本地浏览器，请注意勿随意清除站点数据。',
    ],
    ok:'知道了',
  };
  openDialog(noticeCopy.title,
    `<p class="update-spoiler-tip">${safe(noticeCopy.spoiler)}</p>`
    +`<ul class="update-notes">${noticeCopy.items.map(x=>`<li>${safe(x)}</li>`).join('')}</ul>`
    +renderVoiceCalloutMarkup()
    +`<div class="private-review-actions"><button type="button" class="primary" data-dialog-close>${safe(noticeCopy.ok)}</button></div>`);
  dialog.dataset.clickAnywhereClose='1';
  try{localStorage.setItem(UPDATE_NOTICE_KEY,UPDATE_NOTICE_VER);}catch{}
}
const LOW_SPEC_KEY='nikke-low-spec-v1';
function paintLowSpecButton(){
  const btn=byId('lowSpecButton'),lbl=byId('lowSpecLabel');
  if(!btn||!lbl)return;
  const on=document.documentElement.dataset.lowSpec==='1';
  btn.classList.toggle('is-on',on);
  btn.setAttribute('aria-pressed',String(on));
  const text=LANG==='en'?(on?'Low-Spec: ON':'Low-Spec')
    :LANG==='ja'?(on?'軽量版: ON':'軽量版')
    :LANG==='ko'?(on?'저사양: ON':'저사양')
    :LANG==='zh-Hant'?(on?'低配版: 開':'低配版')
    :(on?'低配版: 开':'低配版');
  lbl.textContent=text;
  btn.setAttribute('aria-label',text);
}
function applyLowSpecMode(on,persist=true){
  if(on)document.documentElement.dataset.lowSpec='1';
  else delete document.documentElement.dataset.lowSpec;
  if(persist){try{localStorage.setItem(LOW_SPEC_KEY,on?'1':'0');}catch{}}
  paintLowSpecButton();
  if(typeof startSky==='function')startSky();
  if(typeof clearCardHolo==='function'&&screen==='result'&&viewed&&!cardSideButton.hidden&&!card.classList.contains('show-back')){
    clearCardHolo();
    setupCardHolo(nikkeFinishForPerson(viewed),false);
  }
}
byId('lowSpecButton')?.addEventListener('click',()=>{
  sfx('tick');
  applyLowSpecMode(document.documentElement.dataset.lowSpec!=='1',true);
});
document.addEventListener('langchange',paintLowSpecButton);
byId('aboutButton').addEventListener('click',()=>{
  sfx('nav');
  showAbout();
});
function renderLangDialogBody(){
  const vLang=getVoiceLang(),fb=getVoiceKrFallback();
  const voiceTitle=LANG==='en'?'Voice Language':LANG==='ja'?'ボイス言語':LANG==='ko'?'음성 언어':LANG==='zh-Hant'?'語音語言':'语音语言';
  const jaLabel=LANG==='en'?'Japanese':LANG==='ja'?'日本語':LANG==='ko'?'일본어':LANG==='zh-Hant'?'日語':'日语';
  const koLabel=LANG==='en'?'Korean':LANG==='ja'?'韓国語':LANG==='ko'?'한국어':LANG==='zh-Hant'?'韓語':'韩语';
  const zhLabel=LANG==='en'?'Chinese':LANG==='ja'?'中国語':LANG==='ko'?'중국어':LANG==='zh-Hant'?'中文':'中文';
  const enLabel=LANG==='en'?'English':LANG==='ja'?'英語':LANG==='ko'?'영어':LANG==='zh-Hant'?'英語':'英语';
  const note=LANG==='en'?'Note: Some portraits still use Japanese voice.':LANG==='ja'?'※ 一部立ち絵は日本語ボイスのままです。':LANG==='ko'?'※ 일부 스탠딩은 일본어 음성이 적용됩니다.':LANG==='zh-Hant'?'提示：部分立繪依然採用日語語音。':'提示：部分立绘依然采用日语';
  const fbLabel=LANG==='en'?'Fallback to Japanese when missing':LANG==='ja'?'未収録ボイスを日本語で代用':LANG==='ko'?'미수록 음성 일본어로 대체':vLang==='zh'?(LANG==='zh-Hant'?'缺失中文時使用日語替代':'缺失中文时使用日语替代'):vLang==='en'?(LANG==='zh-Hant'?'缺失英文時使用日語替代':'缺失英文时使用日语替代'):(LANG==='zh-Hant'?'缺失韓語時使用日語替代':'缺失韩语时使用日语替代');
  const fbState=fb?(LANG==='en'?'ON':LANG==='ko'?'켜짐':'开启'):(LANG==='en'?'OFF':LANG==='ko'?'꺼짐':'关闭');
  return `<div class="lang-list">${LANGS.map(([code,name])=>`<button type="button" class="lang-item${code===LANG?' on':''}" data-lang="${code}" lang="${code}">${name}</button>`).join('')}</div>`
    +`<div class="voice-section"><div class="voice-section-title">${voiceTitle}</div>`
    +`<div class="lang-list voice-lang-list"><button type="button" class="lang-item${vLang==='ja'?' on':''}" data-voice-lang="ja">${jaLabel}</button><button type="button" class="lang-item${vLang==='ko'?' on':''}" data-voice-lang="ko">${koLabel}</button><button type="button" class="lang-item${vLang==='zh'?' on':''}" data-voice-lang="zh">${zhLabel}</button><button type="button" class="lang-item${vLang==='en'?' on':''}" data-voice-lang="en">${enLabel}</button></div>`
    +`<p class="voice-note">${note}</p>`
    +(vLang!=='ja'?`<button type="button" class="voice-fallback-btn${fb?' on':''}" data-voice-fallback="1"><span>${fbLabel}</span><span>${fbState}</span></button>`:'')
    +`</div>`;
}
byId('langButton').addEventListener('click',()=>{
  sfx('nav');
  openDialog('语言',renderLangDialogBody());
});
byId('dialogBody').addEventListener('click',async event=>{
  if(event.target.closest('[data-dialog-close]')){sfx('tick');dialog.close();return;}
  const wishBtn=event.target.closest('[data-pick-wishlist]');
  if(wishBtn){
    const corp=wishBtn.dataset.pickWishlist||'';
    if(rankedApi)await rankedPlay.action({type:'setWishlist',corp});
    else commitSave(()=>{save.corpWishlist=WISHLIST_CORPS.includes(corp)?corp:'';});
    sfx('fav');dialog.close();
    if(typeof renderPityLine==='function')renderPityLine();
    return;
  }
  const tabBtn=event.target.closest('[data-customizer-tab]');
  if(tabBtn){
    sfx('tick');customizerTab=tabBtn.dataset.customizerTab;
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    return;
  }
  const styleBtn=event.target.closest('[data-bg-style]');
  if(styleBtn){
    save.showcase??={bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']};
    save.showcase.bgStyle=styleBtn.dataset.bgStyle||'soft';
    storeSave();sfx('tick');
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    if(screen==='trophy')renderTrophies();
    return;
  }
  const cabBtn=event.target.closest('[data-toggle-cabinet]');
  if(cabBtn){
    save.showcase??={bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']};
    const key=cabBtn.dataset.toggleCabinet;
    const list=Array.isArray(save.showcase.cards)?save.showcase.cards.slice():[];
    const idx=list.indexOf(key);
    if(idx>=0)list.splice(idx,1);
    else{if(list.length>=3)list.shift();list.push(key);}
    save.showcase.cards=list;
    storeSave();sfx('fav');
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    if(screen==='trophy')renderTrophies();
    return;
  }
  const slotBtn=event.target.closest('[data-sticker-slot]');
  if(slotBtn){
    sfx('tick');customizerStickerSlot=Number(slotBtn.dataset.stickerSlot)||0;
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    return;
  }
  const stickerBtn=event.target.closest('[data-pick-sticker]');
  if(stickerBtn){
    save.showcase??={bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']};
    const stickers=Array.from({length:4},(_,i)=>save.showcase.stickers?.[i]||'');
    stickers[customizerStickerSlot]=stickerBtn.dataset.pickSticker||'';
    save.showcase.stickers=stickers;
    storeSave();sfx('fav');
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    if(screen==='trophy')renderTrophies();
    return;
  }
  const medalBtn=event.target.closest('[data-toggle-medal]');
  if(medalBtn){
    save.showcase??={bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']};
    const id=medalBtn.dataset.toggleMedal;
    const list=Array.isArray(save.showcase.medals)?save.showcase.medals.slice():[];
    const idx=list.indexOf(id);
    if(idx>=0)list.splice(idx,1);
    else{if(list.length>=6)list.shift();list.push(id);}
    save.showcase.medals=list;
    storeSave();sfx('fav');
    byId('dialogBody').innerHTML=renderShowcaseCustomizerBody();
    if(screen==='trophy')renderTrophies();
    return;
  }
  const bgBtn=event.target.closest('[data-pick-bg]');
  if(bgBtn){
    save.showcase??={bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']};
    save.showcase.bgKey=bgBtn.dataset.pickBg||'';
    storeSave();
    sfx('fav');
    dialog.close();
    if(screen==='trophy')renderTrophies();
    return;
  }
  const vlBtn=event.target.closest('[data-voice-lang]');
  if(vlBtn){
    sfx('tick');setVoiceLang(vlBtn.dataset.voiceLang);
    byId('dialogBody').innerHTML=renderLangDialogBody();
    if(typeof syncCardVoiceButton==='function')syncCardVoiceButton();
    if(screen==='binder')renderBinder();
    return;
  }
  const vfBtn=event.target.closest('[data-voice-fallback]');
  if(vfBtn){
    sfx('tick');setVoiceKrFallback(!getVoiceKrFallback());
    byId('dialogBody').innerHTML=renderLangDialogBody();
    if(typeof syncCardVoiceButton==='function')syncCardVoiceButton();
    if(screen==='binder')renderBinder();
    return;
  }
  const b=event.target.closest('[data-lang]');if(!b)return;
  sfx('tick');dialog.close();setLang(b.dataset.lang);
});
document.addEventListener('langchange',()=>{ // pictures with words in them are painted again
  packThumbs.clear();miniCache.clear();packLabels.clear();
  if(miniPack.gl)for(const pair of miniPack.tex.values())for(const t of pair)miniPack.gl.deleteTexture(t);
  miniPack.tex.clear();if(typeof chestResetTex==='function')chestResetTex();
  if(swap3d.layers)for(const layer of swap3d.layers)layer.key=null;
  try{paintPackTextures();wakePack();}catch{}
  for(const item of miniPack.items)item.drawnAt=0;kickMini();
  renderTray();renderLevel();
  if(screen==='market')renderMarket();
  if(screen==='trophy')renderTrophies();
  if(screen==='binder')renderBinder();
  if(screen==='home'){if(npcDialog)refreshNpcCommLanguage();else checkNpcComms();}
  if(screen==='result'&&viewed)renderPerson(viewed,resultSource);
});
paintAboutButton();
// the title keeps clear of the language button in long-word languages
function fitTitle(){
  const h=byId('gameTitle');h.style.fontSize='';
  const room=document.documentElement.clientWidth-32,r=document.createRange();r.selectNodeContents(h);
  let size=parseFloat(getComputedStyle(h).fontSize);
  for(let n=0;n<30&&r.getBoundingClientRect().width>room&&size>18;n++){size-=1;h.style.fontSize=size+'px';}
}
document.addEventListener('langchange',()=>requestAnimationFrame(fitTitle));
addEventListener('resize',fitTitle);
// dock labels shrink to stay inside their buttons, so long words never touch the screen edges
function fitDock(){
  const entries=[...document.querySelectorAll('.home-entries .entry:not([hidden])')];
  entries.forEach(e=>e.style.fontSize='');
  if(!entries.length)return;
  let size=parseFloat(getComputedStyle(entries[0]).fontSize);
  const over=()=>entries.some(e=>e.scrollWidth>e.clientWidth+1);
  for(let n=0;n<14&&over()&&size>9;n++){size-=.5;entries.forEach(e=>e.style.fontSize=size+'px');}
}
document.addEventListener('langchange',()=>requestAnimationFrame(fitDock));
addEventListener('resize',fitDock);
for(const [code,label] of Object.entries({en:'Home',ja:'ホーム',ko:'홈'}))I18N[code].words['主页']=label;
updateSharedDock(screen);
try{applyLowSpecMode(localStorage.getItem(LOW_SPEC_KEY)==='1',false);}catch{paintLowSpecButton();}
setLang(detectLang(),false);paintLangButton();
if(typeof updateThemeButton==='function')updateThemeButton();
fitTitle();
fitDock();
restorePackReveal();
if(typeof scheduleHomeEasterEggs==='function'&&screen==='home')scheduleHomeEasterEggs(true);
if(storageNeedsRewrite)storeSave();
rankedPlay.init();
showPrivateReviewNotice();
showVersionUpdateNotice();
})();
