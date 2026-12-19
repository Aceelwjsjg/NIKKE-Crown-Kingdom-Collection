/* ---------- album ---------- */
const BINDER_PAGE=12;
const binderList=byId('binderList'),binderPager=byId('binderPager');
const binderFilters=byId('binderFilters'),binderFamilyFilters=byId('binderFamilyFilters'),binderSearch=byId('binderSearch');
const corporationFilter=byId('corporationFilter'),binderFinishes=byId('binderFinishes');
const binderOverview=byId('binderOverview'),binderDetail=byId('binderDetail');
const binderLayers=byId('binderLayers'),binderRelated=byId('binderRelated'),binderDetailStatus=byId('binderDetailStatus');
const characterFinishSlots=[...NIKKE_ALL_FINISHES].sort((a,b)=>a.editionIndex-b.editionIndex||(a.code==='foil_flat'?-1:b.code==='foil_flat'?1:0));
const cgFinishSlots=[...NIKKE_ALL_CG_FINISHES].sort((a,b)=>a.cgTier-b.cgTier);
const finishSlotsForArt=art=>{
  if(!art)return [];
  const owned=binderCollection.get(art.id);
  const hidden=new Set([...(art.hiddenFinishes||[]),...(art.retiredFinishes||[])]);
  if(art.family==='portrait'&&art.retired&&!art.file)return characterFinishSlots.filter(finish=>owned?.has(finish.code)&&!hidden.has(finish.code));
  // 爆裂卡只认 SR–UR 这一档：平卡/银字等旧面即便老存档拥有也彻底不显示。
  if(art.family==='burst')return characterFinishSlots.filter(finish=>art.allowedFinishes.includes(finish.code));
  if(art.family!=='cg')return characterFinishSlots.filter(finish=>!hidden.has(finish.code)&&(art.allowedFinishes.includes(finish.code)||owned?.has(finish.code)));
  return cgFinishSlots.filter(finish=>!hidden.has(finish.code)&&(finish.legacy
    ?owned?.has(finish.code)
    :art.allowedFinishes.includes(finish.code)||owned?.has(finish.code)));
};
const binderCollection=new Map();
let binderIndexedCards=0,binderFilter='owned',binderFamily='all',binderCorporation='',binderPage=0;
let binderMode='character',binderSort='default',binderSquad='',binderPreviewTier=0;
let binderArt=null,binderOverviewScroll=0,binderSelectedFinish='',binderFoilsCollapsed=false;
let binderNameMeasureFrame=0;
// 默认排序用的企业优先级与「三大企业 CEO」：各家图鉴把自己老板排在最前面。
const BINDER_CORPORATION_RANK=new Map([['ELYSION',1],['MISSILIS',2],['TETRA',3],['PILGRIM',4],['ABNORMAL',5],['OTHER',6],['ILLUSTRATION',7]]);
const BINDER_CEOS=new Set(['舒恩','英格丽','马士丁','Shuen','Ingrid','Mustang','C900','C901','C902']);
function binderGroupCorporation(group){
  return group.arts.find(art=>art.albumCorporation)?.albumCorporation||group.arts[0].row?.corporation?.code||'OTHER';
}
function binderGroupCeo(group){
  return group.arts.some(art=>{
    const meta=art.albumCatalog;
    return BINDER_CEOS.has(meta?.albumCharacter)||BINDER_CEOS.has(meta?.displayName)||
      BINDER_CEOS.has(art.row?.name)||BINDER_CEOS.has(art.row?.nameEn)||BINDER_CEOS.has(art.row?.characterCode);
  });
}
const BINDER_TIERS=[
  {tier:1,min:0,next:0.30,name:'纸质手札册'},
  {tier:2,min:0.30,next:0.55,name:'银纹精装册'},
  {tier:3,min:0.55,next:0.75,name:'皇家蓝金典藏册'},
  {tier:4,min:0.75,next:0.92,name:'皇冠黑金压纹册'},
  {tier:5,min:0.92,next:null,name:'圣辉电子典藏册'},
];
const BINDER_CREST_SVGS={
  1:`<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="60" cy="60" r="46" stroke-dasharray="3 4"/><circle cx="60" cy="60" r="34"/><path d="M60 18 L66 54 L102 60 L66 66 L60 102 L54 66 L18 60 L54 54 Z"/><circle cx="60" cy="60" r="6"/></svg>`,
  2:`<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><polygon points="60,12 92,30 104,60 92,90 60,108 28,90 16,60 28,30"/><polygon points="60,24 84,60 60,96 36,60"/><path d="M60 12 V108 M16 60 H104" stroke-opacity=".45"/></svg>`,
  3:`<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M24 22 H96 V64 C96 89 79 104 60 111 C41 104 24 89 24 64 Z"/><path d="M54 32 A24 24 0 1 0 77 70 A18 18 0 1 1 68 37 A24 24 0 0 0 54 32 Z" fill="currentColor" fill-opacity=".22"/><path d="M60 28 L64 52 L84 56 L64 60 L60 84 L56 60 L36 56 L56 52 Z"/></svg>`,
  4:`<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M22 80 L30 34 L48 52 L60 24 L72 52 L90 34 L98 80 Z"/><rect x="26" y="84" width="68" height="9" rx="3"/><path d="M60 36 L65 55 L82 60 L65 65 L60 80 L55 65 L38 60 L55 55 Z" fill="currentColor" fill-opacity=".2"/></svg>`,
  5:`<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="60" cy="60" r="48" stroke-dasharray="10 5 2 5"/><circle cx="60" cy="60" r="36" stroke-opacity=".55"/><path d="M10 60 H26 M94 60 H110 M60 10 V26 M60 94 V110"/><path d="M54 36 A22 22 0 1 0 76 72 A16 16 0 1 1 67 41 Z" fill="currentColor" fill-opacity=".24"/><path d="M60 30 L64 55 L88 60 L64 65 L60 90 L56 65 L32 60 L56 55 Z"/></svg>`,
};
function updateBinderTier(visibleArtworks){
  const groups=binderGroupsFor(visibleArtworks);
  const total=groups.length;
  let owned=0;
  for(const group of groups){
    if(group.arts.some(art=>binderCollection.has(art.id)))owned++;
  }
  const ratio=total?owned/total:0;
  let current=BINDER_TIERS[0];
  for(const tier of BINDER_TIERS){
    if(ratio>=tier.min)current=tier;
  }
  const unlocked=current.tier;
  if(binderPreviewTier>unlocked)binderPreviewTier=0;
  const activeTier=binderPreviewTier>=1?binderPreviewTier:unlocked;
  const shownTier=BINDER_TIERS.find(t=>t.tier===activeTier)||current;
  const view=byId('binderView'),badge=byId('binderTierBadge'),pips=byId('binderTierPips');
  if(view){
    view.dataset.binderTier=String(activeTier);
    const crest=view.querySelector('.binder-crest');
    if(crest&&crest.dataset.crestTier!==String(activeTier)){
      crest.dataset.crestTier=String(activeTier);
      crest.innerHTML=BINDER_CREST_SVGS[activeTier]||'';
    }
  }
  if(badge){
    badge.textContent=tr(shownTier.name);
    if(current.next!==null&&total){
      const nextNeed=Math.max(1,Math.ceil(current.next*total)-owned);
      badge.title=`${tr('距离下阶')}: ${number(nextNeed)}`;
    }else{
      badge.title=tr('最高阶典藏卡册');
    }
  }
  if(pips){
    pips.innerHTML=BINDER_TIERS.map(t=>{
      const isUnlocked=t.tier<=unlocked;
      const isSelected=t.tier===activeTier;
      const tip=isUnlocked
        ?`${tr(t.name)} · ${tr('点击切换已解锁材质')}`
        :`${tr(t.name)} · ${Math.round(t.min*100)}% ${tr('解锁')}`;
      return `<button type="button" class="binder-tier-pip${isUnlocked?' is-unlocked':' is-locked'}" data-tier-pip="${t.tier}" aria-pressed="${String(isSelected)}" ${isUnlocked?'':'disabled'} title="${safe(tip)}">${t.tier}</button>`;
    }).join('');
  }
}

function measureBinderName(node){
  const text=node.querySelector('.binder-name-text');
  const style=getComputedStyle(node);
  const padding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight);
  const overflow=text?Math.ceil(text.scrollWidth-(node.clientWidth-padding)):0;
  node.classList.toggle('is-overflowing',overflow>1);
  if(overflow>1)node.style.setProperty('--binder-name-start',`${-overflow}px`);
  else node.style.removeProperty('--binder-name-start');
}
function scheduleBinderNameMeasure(){
  if(binderNameMeasureFrame)cancelAnimationFrame(binderNameMeasureFrame);
  binderNameMeasureFrame=requestAnimationFrame(()=>{
    binderNameMeasureFrame=0;
    binderList.querySelectorAll('.album-name').forEach(measureBinderName);
    measureBinderName(byId('binderArtName'));
  });
}
window.addEventListener('resize',scheduleBinderNameMeasure,{passive:true});

function resetBinderCollection(){
  binderCollection.clear();
  binderIndexedCards=0;
}
function updateBinderCollection(){
  if(binderIndexedCards===save.keys.length)return;
  const favorites=new Set(save.favorites);
  for(let i=binderIndexedCards;i<save.keys.length;i++){
    const person=loadCollectedPerson(save.keys[i]);
    if(!person)continue;
    // 隐藏款式（爆裂卡的平卡/银字、特殊立绘的 N 面）保留 UID，但不进图鉴收集。
    const hiddenArt=artworkById.get(person.artworkId);
    const retiredOrHidden=hiddenArt&&[...(hiddenArt.hiddenFinishes||[]),...(hiddenArt.retiredFinishes||[])].includes(person.finishCode);
    if(retiredOrHidden){
      // 历史平卡 / 已退役闪箔（如稀有度升级后裁掉的 N/R 款）不再算作该闪箔，
      // 但卡面本身仍视为已收录，否则只拥有旧卡的玩家会整张卡面从图鉴里消失。
      if(!binderCollection.has(hiddenArt.id))binderCollection.set(hiddenArt.id,new Map());
      continue;
    }
    const art=nikkeArtwork(nikkeForPerson(person),person);
    if(!art)continue;
    if(!binderCollection.has(art.id))binderCollection.set(art.id,new Map());
    const finishes=binderCollection.get(art.id),finish=nikkeFinishForPerson(person);
    finishes.set(finish.code,{person,active:favorites.has(person.key),tier:person.tier});
  }
  binderIndexedCards=save.keys.length;
}
function renderBinderFilters(){
  if(!corporationFilter.firstElementChild){
    // 企业顺序：极乐净土 → 米西利斯 → 泰特拉 → 朝圣者 → 反常 → 特殊 → 插画
    const chipOf=corp=>({
      code:corp.code,
      name:corp.name,
      logo:corp.rows.find(row=>row.corporation?.logoFile)?.corporation.logoFile||'',
    });
    const laidOut=[];
    for(const corp of NIKKE_CORPORATION_OPTIONS){
      if(corp.code==='ILLUSTRATION')continue;
      laidOut.push(chipOf(corp));
    }
    laidOut.push({code:'OTHER',name:'特殊'});
    for(const corp of NIKKE_CORPORATION_OPTIONS){
      if(corp.code!=='ILLUSTRATION')continue;
      laidOut.push(chipOf(corp));
    }
    const options=[{code:'',name:'全部'},...laidOut];
    corporationFilter.innerHTML=options.map(({code,name,logo})=>logo
      ?`<button type="button" class="corporation-chip has-logo" data-company="${safe(code)}" title="${safe(name)}" aria-label="${safe(name)}"><img src="${safe(nikkeAssetUrl(logo))}" alt="${safe(name)}" loading="lazy" decoding="async"></button>`
      :`<button type="button" class="corporation-chip" data-company="${safe(code)}">${safe(name)}</button>`
    ).join('');
  }
  for(const button of corporationFilter.children){
    button.setAttribute('aria-pressed',String(button.dataset.company===binderCorporation));
  }
  for(const button of binderFilters.children){
    button.setAttribute('aria-pressed',String(button.dataset.binderFilter===binderFilter));
  }
  if(binderFamilyFilters){
    for(const button of binderFamilyFilters.children){
      button.setAttribute('aria-pressed',String(button.dataset.binderFamily===binderFamily));
    }
  }
}
function setBinderProgress(id,owned,total){
  const bar=byId(id);
  bar.max=total||1;
  bar.value=owned;
}
function artMatchesSearch(art,query){
  return [localizedArtworkName(art),art.displayName,art.displayNameEn,art.row.name,art.row.nameEn,...Object.values(window.NIKKE_CARD_DATA?.localizedNames?.characters?.[art.row.characterCode]||{}),art.id,art.row.characterCode].some(value=>
    value?.normalize('NFKC').toLowerCase().includes(query)
  );
}
function binderGroupName(group,lang=LANG){
  const meta=group.meta;
  if((lang==='zh'||lang==='zh-Hant')&&meta?.albumGroup){
    return meta.albumGroup.replace(/^(?:极乐净土|泰特拉|米西利斯|朝圣者|反常|异常|特殊|其他)-/,'');
  }
  const rep=group.representative;
  return rep?localizedArtworkName(rep,lang):tr('未收录卡面',lang);
}
function binderGroupMatchesSearch(group,query){
  const name=binderGroupName(group).normalize('NFKC').toLowerCase();
  return name.includes(query)||group.arts.some(art=>artMatchesSearch(art,query));
}
function binderGroupsFor(artworks){
  const groups=new Map();
  for(const art of artworks){
    const key=art.albumGroup||art.row.characterCode;
    if(!groups.has(key))groups.set(key,{key,arts:[],meta:null,representative:null});
    const group=groups.get(key);
    group.arts.push(art);
    if(!group.meta&&art.albumCatalog)group.meta=art.albumCatalog;
  }
  for(const group of groups.values()){
    // The outer thumbnail follows ownership: owned burst first, then owned
    // portrait. A portrait-only character therefore never gets a burst thumb.
    const owned=group.arts.filter(art=>binderCollection.has(art.id)&&art.file);
    const available=group.arts.filter(art=>art.file);
    group.representative=
      owned.find(art=>art.family==='burst')||owned.find(art=>art.family==='portrait')||
      available.find(art=>art.family==='burst')||available.find(art=>art.family==='portrait')||
      group.arts[0];
  }
  return [...groups.values()];
}
function binderGroupStats(group){
  let owned=0,ownedFoils=0,totalFoils=0,ownedArts=0;
  for(const art of group.arts){
    const finishes=binderCollection.get(art.id),slots=finishSlotsForArt(art).length;
    totalFoils+=slots;
    if(finishes){
      ownedArts++;
      ownedFoils+=finishes.size;
    }
  }
  const totalArts=group.arts.length;
  if(ownedArts)owned=1;
  return {owned,ownedArts,totalArts,ownedFoils,totalFoils,perfect:totalFoils>0&&ownedFoils>=totalFoils};
}
function binderArtworkTile(group){
  const rep=group.representative;
  const {file}=rep;
  const stats=binderGroupStats(group);
  const displayName=binderGroupName(group);
  const label=stats.owned?displayName:tr('未收录卡面');
  const isPortrait=rep.family==='portrait'&&binderCollection.has(rep.id);
  const pocket=stats.owned&&file?nikkeArtworkMarkup(nikkeAssetUrl(file),true,isPortrait):'<span class="album-placeholder" aria-hidden="true"></span>';
  const pocketStyle=isPortrait?` style="--nikke-accent:${nikkeElementAccent(rep.row)}"`:'';
  const nameMarkup=stats.owned
    ?`<span class="album-name"><span class="binder-name-text">${safe(displayName)}</span></span>`
    :'<span class="album-name" aria-hidden="true"></span>';
  const formsComplete=stats.owned&&stats.totalArts>1&&stats.ownedArts>=stats.totalArts;
  const cardClasses=['album-card'];
  if(!stats.owned)cardClasses.push('album-empty');
  if(formsComplete)cardClasses.push('is-forms-complete');
  if(stats.perfect)cardClasses.push('is-foils-complete');
  let badgeText='';
  if(stats.owned&&stats.totalArts>1){
    badgeText=`${stats.ownedArts}/${stats.totalArts}${stats.perfect?'♛':formsComplete?'★':''}`;
  }else if(stats.ownedFoils){
    badgeText=`${stats.ownedFoils}/${stats.totalFoils}${stats.perfect?'♛':''}`;
  }
  const maxCopies=stats.owned?Math.max(0,...group.arts.map(a=>artworkCopies(a.id))):0;
  const btBadge=maxCopies>=2?`<span class="album-bt-badge" aria-hidden="true">${breakthroughBadgeMarkup(maxCopies,{compact:true})}</span>`:'';
  const crownTag=stats.perfect?`<span class="album-mastery-crown album-prism-fx" aria-hidden="true"><i class="prism-rim"></i><i class="prism-star s1"></i><i class="prism-star s2"></i><i class="prism-star s3"></i></span>`:'';
  return `<button type="button" data-localized-name class="${cardClasses.join(' ')}" data-artwork="${safe(rep.id)}" aria-label="${safe(label)}">
    <span class="album-pocket${isPortrait?' portrait-tile':''}"${pocketStyle}>${pocket}${btBadge}${crownTag}${badgeText?`<span class="album-foil-count" aria-hidden="true">${safe(badgeText)}</span>`:''}</span>
    ${nameMarkup}
  </button>`;
}
function setBinderDetailStatus(message=''){
  if(!binderDetailStatus)return;
  binderDetailStatus.hidden=!message;
  binderDetailStatus.textContent=message;
}
function squadProgressCounts(squadCode){
  const members=NIKKE_CARD_ROSTER.filter(row=>!row.isIllustration&&row.squad?.code===squadCode&&!isLockedCharacter(row.characterCode));
  let collected=0;
  for(const row of members){
    const hasAny=(artworkForCharacter.get(row.characterCode)||[]).some(a=>binderCollection.has(a.id));
    if(hasAny)collected++;
  }
  return {collected,total:members.length};
}
function binderDetailGroupArts(art){
  if(art.row.isIllustration)return [art];
  return NIKKE_ARTWORKS.filter(item=>item.albumGroup===art.albumGroup)
    .filter(item=>!item.retired||item.file||binderCollection.has(item.id))
    .filter(item=>!isLockedArtwork(item))
    .sort((a,b)=>(a.family==='burst'?0:1)-(b.family==='burst'?0:1));
}
function binderFinishKind(art){
  return art.family==='burst'?'爆裂':art.family==='portrait'?'立绘':'CG';
}
function binderFinishCardMarkup(art,finish){
  const finishes=binderCollection.get(art.id),owned=finishes?.size??0;
  const entry=finishes?.get(finish.code),label=safe(localizedFinishName(finish));
  const title=`<span class="binder-finish-edition">${finish.edition}</span><span class="binder-finish-name">${label}</span>`;
  if(!entry){
    const canCoat=owned>0&&!art.retired&&!!art.file&&!finish.legacy;
    const targetCard=canCoat?cardByUid.get(JSON.stringify([art.id,finish.code])):null;
    // 只能买同一卡面、稀有度不高于已拥有的款式。
    if(targetCard&&typeof canCoatMissingFoil==='function'&&canCoatMissingFoil(art,targetCard)){
      const price=foilCoatPrice(targetCard);
      return `<div class="binder-finish finish-missing finish-coatable">${title}<button type="button" class="binder-finish-coat" data-coat="${safe(finish.code)}" data-artwork="${safe(art.id)}" ${save.wallet<price?'disabled':''}>${safe(tr('镀膜'))} ${walletMarkup(price)}</button></div>`;
    }
    return `<div class="binder-finish finish-missing">${title}<span class="binder-finish-status">${safe(tr('未收录'))}</span></div>`;
  }
  const rarity=CARD_RARITIES[entry.tier];
  return `<button type="button" class="binder-finish finish-owned finish-${finish.visualEffect||finish.code}" data-artwork="${safe(art.id)}" data-finish="${finish.code}" data-person="${safe(entry.person.key)}">
    ${title}<span class="binder-finish-status"><span class="rarity ${rarity.key}">${rarityGlyphMarkup(rarity.key,rarity.label)}</span></span>
  </button>`;
}
function binderFinishSectionMarkup(art){
  const finishes=binderCollection.get(art.id),owned=finishes?.size??0,slots=finishSlotsForArt(art);
  let emptyNote='';
  if(!owned){
    if(art.family==='portrait'&&!art.retired&&!!art.file&&typeof unlockPortraitBaseCard==='function'){
      const baseCard=unlockPortraitBaseCard(art);
      const topTier=typeof artworkTopOwnedTier==='function'?artworkTopOwnedTier(art.id):-1;
      if(baseCard&&topTier>=0&&topTier>=baseCard.tier&&!binderCollection.get(art.id)?.has(baseCard.key)){
        const price=unlockPortraitPrice(art);
        emptyNote=`<div class="binder-unlock-banner">
          <span>${safe(tr('已拥有该卡面同等或更高稀有度，可补录更低稀有度的款式'))}</span>
          <button type="button" class="binder-unlock-art" data-unlock-art="${safe(art.id)}" ${save.wallet<price?'disabled':''}>${safe(tr('定向补录'))} ${walletMarkup(price)}</button>
        </div>`;
      }else{
        emptyNote=`<p class="binder-finish-empty-note">${safe(tr('获得同一卡面同等或更高稀有度的版本后，才能补录该卡面更低稀有度的款式'))}</p>`;
      }
    }else{
      emptyNote=`<p class="binder-finish-empty-note">${safe(tr('该形态尚未收录'))}</p>`;
    }
  }
  return `<section class="binder-finish-group" data-finish-group="${safe(art.id)}">
    <header class="binder-finish-group-head">
      <h3>${safe(tr(binderFinishKind(art)))} · ${safe(localizedArtworkName(art))}</h3>
      <div class="binder-finish-group-meta">
        <b>${number(owned)} / ${number(slots.length)}</b>
        <button type="button" class="binder-finish-toggle" data-toggle-foils aria-expanded="${String(!binderFoilsCollapsed)}">${safe(tr(binderFoilsCollapsed?'展开闪箔':'收起闪箔'))}</button>
      </div>
    </header>
    <div class="binder-finish-body"${binderFoilsCollapsed?' hidden':''}>
      ${emptyNote}
      <div class="binder-finish-grid">${slots.map(finish=>binderFinishCardMarkup(art,finish)).join('')}</div>
    </div>
  </section>`;
}
function renderBinderDetail(){
  const art=binderArt,finishes=binderCollection.get(art.id),groupArts=binderDetailGroupArts(art);
  const isPortrait=art.family==='portrait'&&!!finishes;
  const groupOwnedArts=groupArts.filter(item=>binderCollection.has(item.id)).length;
  const groupStats=binderGroupStats({arts:groupArts});
  setBinderDetailStatus('');
  const detailTitle=finishes?localizedArtworkName(art):(groupArts.length>1?`${tr(binderFinishKind(art))} · ${tr('未收录')}`:tr('未收录卡面'));
  byId('binderArtName').innerHTML=`<span class="binder-name-text" data-localized-name>${safe(detailTitle)}</span>`;
  const tagsBox=byId('binderDetailTags');
  if(tagsBox){
    const tags=[];
    if(finishes&&artworkHasBurstAnimation(art)){
      const copies=artworkCopies(art.id);
      const bt=breakthroughInfo(copies);
      const cap=bt.core?MAX_BREAKTHROUGH_COPIES:4;
      tags.push(`<span class="binder-tag binder-bt-pill${bt.core?' is-core':''}">${breakthroughBadgeMarkup(copies,{showZero:true,compact:true})}<span>${safe(tr(bt.label))} (${number(copies)}/${number(cap)})</span></span>`);
    }
    if(groupStats.perfect)tags.push(`<span class="binder-tag tag-crown">♛ ${safe(tr('誓约满破认证'))}</span>`);
    else if(groupStats.totalArts>1&&groupStats.ownedArts>=groupStats.totalArts)tags.push(`<span class="binder-tag tag-complete">★ ${safe(tr('档案完整'))}</span>`);
    if(art.oneTime)tags.push(`<span class="binder-tag tag-complete">${safe(tr('一次性角色'))}</span>`);
    tagsBox.hidden=!tags.length;
    tagsBox.innerHTML=tags.join('');
  }
  const preview=byId('binderArtPreview');
  preview.classList.toggle('album-empty',!finishes);
  preview.classList.toggle('portrait-tile',isPortrait);
  preview.classList.toggle('is-foils-complete',!!groupStats.perfect);
  preview.classList.toggle('is-forms-complete',!groupStats.perfect&&groupStats.totalArts>1&&groupStats.ownedArts>=groupStats.totalArts);
  if(isPortrait)preview.style.setProperty('--nikke-accent',nikkeElementAccent(art.row));
  else preview.style.removeProperty('--nikke-accent');
  const prismOverlay=groupStats.perfect?`<span class="album-prism-fx" aria-hidden="true"><i class="prism-rim"></i><i class="prism-star s1"></i><i class="prism-star s2"></i><i class="prism-star s3"></i></span>`:'';
  preview.innerHTML=(finishes?nikkeArtworkMarkup(nikkeAssetUrl(art.file),true,isPortrait):'<span class="album-placeholder" aria-hidden="true"></span>')+prismOverlay;
  const bestOwned=finishes?[...finishes.values()].sort((a,b)=>b.tier-a.tier)[0]:null;
  const binderVoiceBtn=byId('binderVoiceButton');
  if(binderVoiceBtn){
    // Only SR and above carry voice lines; N/R archive entries stay silent.
    const hasVoice=!!bestOwned&&bestOwned.tier>=2&&typeof voiceClipsForArtwork==='function'&&voiceClipsForArtwork(art).some(c=>resolveVoiceClip(c));
    binderVoiceBtn.hidden=!hasVoice;
    binderVoiceBtn.classList.toggle('is-playing',hasVoice&&!!characterVoice);
  }
  const binderBgmBtn=byId('binderBgmButton');
  if(binderBgmBtn){
    const bgm=typeof illustrationBgmEntry==='function'?illustrationBgmEntry(art):null;
    const showBgm=!!bgm&&!!finishes;
    const playing=showBgm&&typeof isIllustrationBgmPlaying==='function'&&isIllustrationBgmPlaying(art.id);
    binderBgmBtn.hidden=!showBgm;
    binderBgmBtn.classList.toggle('is-playing',playing);
    binderBgmBtn.setAttribute('aria-label',playing?'暂停插画 BGM':'播放插画 BGM');
    binderBgmBtn.title=playing?'暂停插画 BGM':'播放插画 BGM';
  }
  if(bestOwned){
    preview.dataset.previewPerson=bestOwned.person.key;
    preview.dataset.previewFinish=bestOwned.person.finishCode;
    preview.setAttribute('role','button');
    preview.tabIndex=0;
    preview.setAttribute('aria-label',tr('查看卡牌详情'));
  }else{
    delete preview.dataset.previewPerson;
    delete preview.dataset.previewFinish;
    preview.removeAttribute('role');
    preview.removeAttribute('tabindex');
    preview.removeAttribute('aria-label');
  }
  const formCount=byId('binderFormCount');
  if(formCount){
    formCount.hidden=groupArts.length<=1;
    if(groupArts.length>1)formCount.textContent=`${tr('形态收集')} ${number(groupOwnedArts)} / ${number(groupArts.length)}`;
  }
  const ownedTotal=finishes?.size??0,totalTotal=finishSlotsForArt(art).length;
  byId('binderFinishCount').textContent=tr(`已收录 ${number(ownedTotal)} / ${number(totalTotal)} 款闪箔`);
  setBinderProgress('binderFinishProgress',ownedTotal,totalTotal);
  const squadBox=byId('binderArtSquad'),summary=squadBox?.parentElement,squad=groupOwnedArts>0&&art.row.squad?.code?art.row.squad:null;
  if(squadBox&&summary){
    summary.classList.toggle('has-squad',!!squad);
    squadBox.hidden=!squad;
    if(squad){
      const sp=squadProgressCounts(squad.code);
      const squadLogo=squad.logoFile?`<img src="${safe(nikkeAssetUrl(squad.logoFile))}" alt="" data-card-image decoding="async">`:'';
      squadBox.innerHTML=`${squadLogo}<span>${safe(squad.name||squad.code)}</span><b class="binder-squad-progress">${number(sp.collected)} / ${number(sp.total)}</b>`;
    }else{
      squadBox.innerHTML='';
    }
  }
  if(binderRelated){
    if(groupArts.length>1){
      binderRelated.hidden=false;
      binderRelated.innerHTML=`<span class="binder-related-label">${safe(tr('同角色卡面'))}</span>
        <div class="binder-related-cards">${groupArts.map(item=>{
          const itemFinishes=binderCollection.get(item.id),hasItem=!!itemFinishes,itemPortrait=item.family==='portrait'&&hasItem;
          const kind=tr(binderFinishKind(item));
          const name=hasItem?localizedArtworkName(item):`${kind} · ${tr('未收录')}`;
          const artwork=hasItem?nikkeArtworkMarkup(nikkeAssetUrl(item.file),true,itemPortrait):'<span class="album-placeholder" aria-hidden="true"></span>';
          const accent=itemPortrait?` style="--nikke-accent:${nikkeElementAccent(item.row)}"`:'';
          const itemSlots=finishSlotsForArt(item).length,itemBadge=hasItem?`<span class="album-foil-count" aria-hidden="true">${itemFinishes.size}/${itemSlots}</span>`:'';
          return `<button type="button" class="binder-related-card${item===art?' is-current':''}${hasItem?'':' is-missing'}" data-related-art="${safe(item.id)}" aria-pressed="${String(item===art)}">
            <span class="album-pocket${itemPortrait?' portrait-tile':''}${hasItem?'':' album-empty'}"${accent}>${artwork}${itemBadge}</span>
            <span class="binder-related-caption">${safe(name)}</span>
          </button>`;
        }).join('')}</div>`;
    }else{
      binderRelated.hidden=true;
      binderRelated.innerHTML='';
    }
  }
  binderFinishes.innerHTML=binderFinishSectionMarkup(art);
  if(typeof renderLoreBox==='function')renderLoreBox(byId('binderLoreBox'),art.row,art);
  scheduleBinderNameMeasure();
}
function binderRecencyMap(){
  const artOrder=new Map();
  const keys=save.keys||[];
  for(let i=keys.length-1;i>=0;i--){
    const card=cardByUid.get(keys[i]);
    if(card&&!artOrder.has(card.artworkId))artOrder.set(card.artworkId,i);
  }
  return artOrder;
}
function binderSquadCatalog(query){
  const squads=new Map();
  for(const row of NIKKE_CARD_ROSTER){
    if(row.isIllustration||!row.squad?.code)continue;
    if(isLockedCharacter(row.characterCode))continue;
    const code=row.squad.code;
    if(!squads.has(code))squads.set(code,{code,name:row.squad.name||code,logoFile:row.squad.logoFile||'',corp:row.corporation?.nameZhCN||'',members:[]});
    squads.get(code).members.push(row);
  }
  const recency=binderSort==='recent'?binderRecencyMap():null;
  const list=[];
  for(const sq of squads.values()){
    let collected=0,ownedArts=0,totalArts=0,recentRank=-1;
    const memberNames=[];
    for(const row of sq.members){
      const arts=(artworkForCharacter.get(row.characterCode)||[]).filter(a=>!a.retired||a.file||binderCollection.has(a.id)).filter(a=>!isLockedArtwork(a));
      totalArts+=arts.length;
      let memberOwned=false;
      for(const a of arts){
        if(binderCollection.has(a.id)){
          ownedArts++;memberOwned=true;
          if(recency){const idx=recency.get(a.id)??-1;if(idx>recentRank)recentRank=idx;}
        }
      }
      if(memberOwned)collected++;
      memberNames.push(localizedCharacterName(row));
    }
    if(query){
      const hay=[sq.name,sq.code,sq.corp,...memberNames].join(' ').normalize('NFKC').toLowerCase();
      if(!hay.includes(query))continue;
    }
    list.push({...sq,collected,total:sq.members.length,ownedArts,totalArts,recentRank,memberNames});
  }
  if(binderSort==='recent'){
    list.sort((a,b)=>(b.recentRank-a.recentRank)||(b.collected-a.collected));
  }else if(binderSort==='progress'){
    list.sort((a,b)=>((b.total?b.collected/b.total:0)-(a.total?a.collected/a.total:0))||(b.collected-a.collected));
  }else{
    list.sort((a,b)=>(b.collected>0?1:0)-(a.collected>0?1:0)||(a.code.localeCompare(b.code)));
  }
  return list;
}
function renderBinder(){
  updateBinderCollection();
  // 已从素材库移除、无图且 retired 的历史卡面不再进入图鉴与达成率统计（旧存档仍保留其 UID，只是不再占分母）。
  const visibleArtworks=NIKKE_ARTWORKS.filter(art=>art.file||!art.retired).filter(art=>!isLockedArtwork(art));
  updateBinderTier(visibleArtworks);
  binderOverview.hidden=!!binderArt;
  binderDetail.hidden=!binderArt;
  if(binderArt){renderBinderDetail();return;}
  if(typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  const modeTabs=byId('binderModeTabs');
  if(modeTabs){
    for(const btn of modeTabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.binderMode===binderMode));
  }
  const sortEl=byId('binderSortSelect');
  if(sortEl&&sortEl.value!==binderSort)sortEl.value=binderSort;
  const query=binderSearch.value.trim().normalize('NFKC').toLowerCase();
  const activeSquadEl=byId('binderActiveSquad');
  if(activeSquadEl){
    if(binderSquad){
      const row=NIKKE_CARD_ROSTER.find(r=>!r.isIllustration&&r.squad?.code===binderSquad&&!isLockedCharacter(r.characterCode));
      const sqName=row?.squad?.name||binderSquad;
      activeSquadEl.hidden=false;
      activeSquadEl.innerHTML=`<span>${safe(tr('当前小队'))}: <b>${safe(sqName)}</b></span><button type="button" data-clear-squad>${safe(tr('查看全部角色'))}</button>`;
    }else{
      activeSquadEl.hidden=true;
      activeSquadEl.innerHTML='';
    }
  }
  const showSquadView=binderMode==='squad'&&!binderSquad;
  binderFilters.hidden=showSquadView;
  if(binderFamilyFilters)binderFamilyFilters.hidden=showSquadView;
  corporationFilter.hidden=showSquadView;
  if(showSquadView){
    const squads=binderSquadCatalog(query);
    const totalSq=squads.length,doneSq=squads.filter(s=>s.total&&s.collected>=s.total).length;
    const pctFmt=new Intl.NumberFormat(LANG,{style:'percent',maximumFractionDigits:1});
    byId('binderCount').textContent=tr(`已集齐 ${number(doneSq)} / ${number(totalSq)} 支小队`);
    byId('binderPercent').textContent=pctFmt.format(totalSq?doneSq/totalSq:0);
    setBinderProgress('binderProgress',doneSq,totalSq);
    if(binderLayers){
      const started=squads.filter(s=>s.collected>0).length;
      binderLayers.innerHTML=`<div class="binder-layer-item"><span>${safe(tr('整编小队'))}</span><b>${number(doneSq)} / ${number(totalSq)}</b></div>
        <div class="binder-layer-item"><span>${safe(tr('已激活小队'))}</span><b>${number(started)} / ${number(totalSq)}</b></div>`;
    }
    binderPager.hidden=true;
    binderList.className='binder-list squad-album-grid';
    binderList.innerHTML=squads.length?squads.map(sq=>{
      const complete=sq.total&&sq.collected>=sq.total;
      const logo=sq.logoFile?`<img class="squad-album-logo" src="${safe(nikkeAssetUrl(sq.logoFile))}" alt="" loading="lazy" decoding="async">`:'';
      const pct=sq.total?Math.round(100*sq.collected/sq.total):0;
      return `<button type="button" class="squad-album-card${sq.collected?' is-active':''}${complete?' is-complete':''}" data-squad-pick="${safe(sq.code)}">
        <div class="squad-album-head">${logo}<div class="squad-album-meta"><strong>${safe(sq.name)}</strong><span>${safe(sq.corp||sq.code)}</span></div><b>${number(sq.collected)} / ${number(sq.total)}</b></div>
        <div class="squad-album-bar"><i style="width:${pct}%"></i></div>
        <p class="squad-album-members">${safe(sq.memberNames.slice(0,4).join(' · '))}</p>
      </button>`;
    }).join(''):`<p class="empty">${safe(tr('暂无匹配小队'))}</p>`;
    return;
  }
  binderList.className='binder-list';
  const familyArtworks=binderFamily==='all'?visibleArtworks:visibleArtworks.filter(art=>art.family===binderFamily);
  const groups=binderGroupsFor(familyArtworks).filter(group=>{
    if(binderSquad&&!group.arts.some(art=>art.row.squad?.code===binderSquad))return false;
    const corporation=group.arts.find(art=>art.albumCorporation)?.albumCorporation||group.arts[0].row.corporation?.code||'';
    // “特殊”收纳一切没有企业归属的卡面：不论是剧情立绘、无爆裂卡的 NPC 还是单独成册的特殊角色。
    const isOther=!corporation;
    if(binderCorporation==='OTHER'&&!isOther)return false;
    if(binderCorporation&&binderCorporation!=='OTHER'&&(isOther||corporation!==binderCorporation))return false;
    if(query&&!binderGroupMatchesSearch(group,query))return false;
    return true;
  });
  const slots=groups.filter(group=>{
    const stats=binderGroupStats(group);
    if(binderFilter==='favorite')return group.arts.some(art=>{
      const finishes=binderCollection.get(art.id);
      return finishes&&[...finishes.values()].some(entry=>entry.active);
    });
    if(binderFilter==='missing')return !stats.ownedArts;
    return binderFilter!=='owned'||!!stats.ownedArts;
  });
  if(binderSort==='recent'){
    const recency=binderRecencyMap();
    const rankOf=g=>Math.max(-1,...g.arts.map(a=>recency.get(a.id)??-1));
    slots.sort((a,b)=>rankOf(b)-rankOf(a));
  }else if(binderSort==='progress'){
    slots.sort((a,b)=>{
      const sa=binderGroupStats(a),sb=binderGroupStats(b);
      const ra=sa.totalArts?sa.ownedArts/sa.totalArts:0,rb=sb.totalArts?sb.ownedArts/sb.totalArts:0;
      const fa=sa.totalFoils?sa.ownedFoils/sa.totalFoils:0,fb=sb.totalFoils?sb.ownedFoils/sb.totalFoils:0;
      return (rb-ra)||(fb-fa)||(sb.ownedFoils-sa.ownedFoils);
    });
  }else{
    // 默认排序：先按企业顺序分块，块内三大 CEO 置顶，其余保持原有卡面顺序。
    const catalogIndex=new Map(groups.map((group,index)=>[group,index]));
    slots.sort((a,b)=>{
      const ra=BINDER_CORPORATION_RANK.get(binderGroupCorporation(a))??9;
      const rb=BINDER_CORPORATION_RANK.get(binderGroupCorporation(b))??9;
      return (ra-rb)||((binderGroupCeo(a)?0:1)-(binderGroupCeo(b)?0:1))||(catalogIndex.get(a)-catalogIndex.get(b));
    });
  }
  renderBinderFilters();
  let ownedGroups=0,ownedArts=0,totalArts=0,ownedFoils=0,totalFoils=0;
  const totalGroups=groups.length;
  for(const group of groups){
    const stats=binderGroupStats(group);
    if(stats.owned)ownedGroups++;
    ownedArts+=stats.ownedArts;
    totalArts+=stats.totalArts;
    ownedFoils+=stats.ownedFoils;
    totalFoils+=stats.totalFoils;
  }
  const pctFmt=new Intl.NumberFormat(LANG,{style:'percent',maximumFractionDigits:1});
  byId('binderCount').textContent=tr(`已收录 ${number(ownedGroups)} / ${number(totalGroups)} 个图鉴`);
  byId('binderPercent').textContent=pctFmt.format(totalGroups?ownedGroups/totalGroups:0);
  setBinderProgress('binderProgress',ownedGroups,totalGroups);
  if(binderLayers){
    binderLayers.innerHTML=`<div class="binder-layer-item"><span>${safe(tr('图鉴收录'))}</span><b>${number(ownedGroups)} / ${number(totalGroups)}</b></div>
      <div class="binder-layer-item"><span>${safe(tr('卡面收录'))}</span><b>${number(ownedArts)} / ${number(totalArts)}</b></div>
      <div class="binder-layer-item"><span>${safe(tr('闪箔收集'))}</span><b>${number(ownedFoils)} / ${number(totalFoils)} (${pctFmt.format(totalFoils?ownedFoils/totalFoils:0)})</b></div>`;
  }
  const pages=Math.max(1,Math.ceil(slots.length/BINDER_PAGE));
  binderPage=Math.min(binderPage,pages-1);
  binderPager.hidden=pages<=1;
  binderPager.innerHTML=pages>1?`<button type="button" data-page="-1" aria-label="${safe(tr('上一页'))}" ${binderPage?'':'disabled'}>${icon('back')}</button><span><b>${binderPage+1}</b> / ${pages}</span><button type="button" data-page="1" aria-label="${safe(tr('下一页'))}" ${binderPage<pages-1?'':'disabled'}>${icon('arrow')}</button>`:'';
  const shown=slots.slice(binderPage*BINDER_PAGE,(binderPage+1)*BINDER_PAGE);
  const emptyLabel=query||binderCorporation||binderFamily!=='all'?'暂无匹配卡面':binderFilter==='favorite'?'暂无收藏':binderFilter==='missing'?'已全部收录':binderFilter==='owned'?'尚未收录卡面，去开启卡包开始收藏吧':'尚未收录卡面';
  binderList.innerHTML=shown.length?shown.map(binderArtworkTile).join(''):`<p class="empty">${safe(tr(emptyLabel))}</p>`;
  scheduleBinderNameMeasure();
}
function showBinder(){
  binderVisited=true;
  byId('binderButton')?.classList.remove('nudge');
  renderBinder();show('binder');
}
function showBinderCardList(){
  showBinder();
  const button=binderFinishes.querySelector(`[data-finish="${binderSelectedFinish}"]`);
  (button??byId('binderArtName')).focus({preventScroll:true});
}
function changeBinderFilter(){
  binderPage=0;
  renderBinder();
  mainViewport.scrollTop=0;
}
binderFilters.addEventListener('click',event=>{
  const button=event.target.closest('[data-binder-filter]');
  if(!button||button.dataset.binderFilter===binderFilter)return;
  sfx('tick');binderFilter=button.dataset.binderFilter;changeBinderFilter();
});
binderFamilyFilters?.addEventListener('click',event=>{
  const button=event.target.closest('[data-binder-family]');
  if(!button||button.dataset.binderFamily===binderFamily)return;
  sfx('tick');binderFamily=button.dataset.binderFamily;changeBinderFilter();
});
binderRelated?.addEventListener('click',event=>{
  const button=event.target.closest('[data-related-art]');
  if(!button)return;
  const nextArt=artworkById.get(button.dataset.relatedArt);
  if(!nextArt||nextArt===binderArt)return;
  if(typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  sfx('flip');binderArt=nextArt;setBinderDetailStatus('');renderBinderDetail();
});
byId('binderVoiceButton')?.addEventListener('click',()=>{
  if(!binderArt||typeof replayVoiceFor!=='function')return;
  replayVoiceFor(binderArt);
});
byId('binderBgmButton')?.addEventListener('click',()=>{
  if(!binderArt||typeof toggleIllustrationBgm!=='function')return;
  toggleIllustrationBgm(binderArt);
});
document.addEventListener('nikke-bgm-state',()=>{
  if(!binderArt)return;
  const button=byId('binderBgmButton');
  if(!button||button.hidden)return;
  const playing=typeof isIllustrationBgmPlaying==='function'&&isIllustrationBgmPlaying(binderArt.id);
  button.classList.toggle('is-playing',playing);
  button.setAttribute('aria-label',playing?'暂停插画 BGM':'播放插画 BGM');
  button.title=playing?'暂停插画 BGM':'播放插画 BGM';
});
byId('binderArtPreview')?.addEventListener('click',()=>{
  const preview=byId('binderArtPreview'),personKey=preview?.dataset.previewPerson;
  if(!personKey)return;
  if(typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  sfx('flip');binderSelectedFinish=preview.dataset.previewFinish||'';
  renderPerson(loadCollectedPerson(personKey),'binder');
});
byId('binderArtPreview')?.addEventListener('keydown',event=>{
  if(event.key!=='Enter'&&event.key!==' ')return;
  const preview=byId('binderArtPreview');
  if(!preview?.dataset.previewPerson)return;
  event.preventDefault();
  preview.click();
});
binderSearch.addEventListener('input',changeBinderFilter);
corporationFilter.addEventListener('click',event=>{
  const button=event.target.closest('[data-company]');
  if(!button||button.dataset.company===binderCorporation)return;
  sfx('tick');binderCorporation=button.dataset.company;changeBinderFilter();
});
binderPager.addEventListener('click',event=>{
  const button=event.target.closest('[data-page]');
  if(!button||button.disabled)return;
  sfx('tick');binderPage+=Number(button.dataset.page);renderBinder();
  mainViewport.scrollTop=0;
  byId('binderTitle').focus({preventScroll:true});
});
binderList.addEventListener('click',event=>{
  const squadCard=event.target.closest('[data-squad-pick]');
  if(squadCard){
    sfx('tick');
    binderSquad=squadCard.dataset.squadPick||'';
    binderMode='character';
    binderFilter='all';
    binderPage=0;
    renderBinder();
    mainViewport.scrollTop=0;
    return;
  }
  const button=event.target.closest('[data-artwork]');
  if(!button)return;
  sfx('flip');
  binderOverviewScroll=mainViewport.scrollTop;
  if(typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  binderArt=artworkById.get(button.dataset.artwork);
  renderBinder();mainViewport.scrollTop=0;
  byId('binderArtName').focus({preventScroll:true});
});
byId('binderModeTabs')?.addEventListener('click',event=>{
  const btn=event.target.closest('[data-binder-mode]');
  if(!btn)return;
  const next=btn.dataset.binderMode||'character';
  if(next===binderMode&&!binderSquad)return;
  sfx('tick');
  binderMode=next;
  if(next==='squad')binderSquad='';
  changeBinderFilter();
});
byId('binderSortSelect')?.addEventListener('change',event=>{
  sfx('tick');
  binderSort=event.target.value||'default';
  changeBinderFilter();
});
byId('binderActiveSquad')?.addEventListener('click',event=>{
  if(!event.target.closest('[data-clear-squad]'))return;
  sfx('tick');
  binderSquad='';
  changeBinderFilter();
});
byId('binderTierPips')?.addEventListener('click',event=>{
  const btn=event.target.closest('[data-tier-pip]');
  if(!btn||btn.disabled)return;
  const tier=Number(btn.dataset.tierPip);
  if(!tier)return;
  sfx('tick');
  binderPreviewTier=binderPreviewTier===tier?0:tier;
  renderBinder();
});
binderFinishes.addEventListener('click',async event=>{
  const toggle=event.target.closest('[data-toggle-foils]');
  if(toggle){
    sfx('tick');
    binderFoilsCollapsed=!binderFoilsCollapsed;
    const body=binderFinishes.querySelector('.binder-finish-body');
    if(body)body.hidden=binderFoilsCollapsed;
    toggle.setAttribute('aria-expanded',String(!binderFoilsCollapsed));
    toggle.textContent=tr(binderFoilsCollapsed?'展开闪箔':'收起闪箔');
    return;
  }
  const unlockButton=event.target.closest('[data-unlock-art]');
  const unlockArt=unlockButton?artworkById.get(unlockButton.dataset.unlockArt):null;
  if(unlockButton&&unlockArt){
    if(unlockButton.disabled)return;
    const result=rankedApi
      ?(await rankedPlay.action({type:'unlockPortrait',artworkId:unlockArt.id}))?.result??'storage'
      :unlockMissingPortrait(unlockArt.id);
    if(result==='unlocked'){
      sfx('fav');
      resetBinderCollection();
      updateBinderCollection();
      renderBinderDetail();
      counters();
      if(trophyReady)checkTrophies();
    }else{
      const statuses={funds:'兑换券不足',stale:'无法补录该卡面',storage:'保存失败，请重试'};
      setBinderDetailStatus(tr(statuses[result]||'无法补录该卡面'));
    }
    return;
  }
  const coatButton=event.target.closest('[data-coat]');
  const coatArt=coatButton?artworkById.get(coatButton.dataset.artwork):null;
  if(coatButton&&coatArt){
    if(coatButton.disabled)return;
    const finishCode=coatButton.dataset.coat;
    const result=rankedApi
      ?(await rankedPlay.action({type:'coat',artworkId:coatArt.id,finishCode}))?.result??'storage'
      :coatMissingFoil(coatArt.id,finishCode);
    if(result==='coated'){
      sfx('fav');
      resetBinderCollection();
      updateBinderCollection();
      renderBinderDetail();
      counters();
      if(trophyReady)checkTrophies();
    }else{
      const statuses={funds:'兑换券不足',stale:'无法解锁该闪箔',tier:'只能补录稀有度不高于已拥有卡面的款式',storage:'保存失败，请重试'};
      setBinderDetailStatus(tr(statuses[result]||'无法解锁该闪箔'));
    }
    return;
  }
  const button=event.target.closest('[data-person]');
  if(!button)return;
  sfx('flip');binderSelectedFinish=button.dataset.finish;
  renderPerson(loadCollectedPerson(button.dataset.person),'binder');
});
byId('binderBack').addEventListener('click',()=>{
  const previous=binderArt?.id;
  if(typeof stopIllustrationBgm==='function')stopIllustrationBgm();
  sfx('nav');binderArt=null;renderBinder();
  mainViewport.scrollTop=binderOverviewScroll;
  const button=[...binderList.querySelectorAll('[data-artwork]')].find(item=>item.dataset.artwork===previous);
  (button??byId('binderTitle')).focus({preventScroll:true});
});
