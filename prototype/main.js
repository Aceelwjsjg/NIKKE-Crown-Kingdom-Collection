(()=>{
const assetRoot=document.documentElement.dataset.assetRoot;
const number = n => n.toLocaleString('zh-CN');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const randomFor = (id, salt = 0) => {
  const mix = seed => {
    let x = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return x ^ (x >>> 15);
  };
  const high = Math.floor(id / 4294967296);
  let a=mix((id|0)^salt), b=mix(high^salt^0x85ebca6b);
  let c=mix((id|0)^0x9e3779b9), d=mix(high^0x6d2b79f5);
  return () => {
    const value=(a+b+d)|0;
    d=(d+1)|0;
    a=b^(b>>>9);
    b=(c+(c<<3))|0;
    c=(((c<<21)|(c>>>11))+value)|0;
    return (value>>>0)/4294967296;
  };
};
const pick = (items, rng) => items[Math.floor(rng()*items.length)];
function weighted(items, rng){
  let value = rng() * items.reduce((sum, item) => sum + item[0], 0);
  for(const [weight, item] of items){
    if((value -= weight) < 0) return item;
  }
  return items.at(-1)[1];
}

const RARITIES = [
  {key:'N',label:'常见'}, {key:'R',label:'稀有'}, {key:'SR',label:'超稀有'}, {key:'SSR',label:'极稀有'}, {key:'UR',label:'至臻'},
];
const RARITY_GLYPHS = {
  N: [
    'M10 2 H20.5 L34.5 30.2 H23 L14 14.5 V45.5 L6.5 53 H3 V9 Z',
    'M36 2 H42 L47 7 V30.2 H36 Z',
    'M24.2 32 H47 V44 L40 51 H35.2 Z',
  ],
  U: [
    'M10 2 H14.5 V39.5 H36 V35.5 L39.5 32 H47 V44 L40 51 H10 L3 44 V9 Z',
    'M36 2 H42 L47 7 V30.2 H36 Z',
  ],
  S: [
    'M10 2 H48 V6 L40.5 13.5 H15.5 V19 H29 L32 22 H45 L48 25 V30.2 H10 L4 24.2 V8 Z',
    'M40.5 32 H48 V45 L42 51 H2 V47 L9.5 39.5 H36.5 V36 Z',
  ],
  R: [
    'M10 2 H41 L46 7 V20 L38 28 H17 V24 L22 19 H31.5 L33 17.5 V13.5 H13.5 V45.5 L6.5 53 H3 V9 Z',
    'M21 30 H33 L50 47 V51 H39 L21 33 Z',
  ],
  '+': [
    'M18.5 9 H23.5 L26 11.5 V21.5 H36 L38.5 24 V29 L36 31.5 H26 V41.5 L23.5 44 H18.5 L16 41.5 V31.5 H6 L3.5 29 V24 L6 21.5 H16 V11.5 Z',
  ],
};
const RARITY_THEMES = {
  N: {stops:[['0%','#f4f7fc'],['52%','#b8c6d8'],['100%','#7d8fa6']],shadow:'#cbd8e8',shadowOpacity:.34},
  R: {stops:[['0%','#52dfff'],['48%','#39c7f7'],['100%','#1096f7']],shadow:'#0bc7f7',shadowOpacity:.3},
  SR: {stops:[['0%','#e472f7'],['48%','#cb52ef'],['100%','#8e1dde']],shadow:'#e77df7',shadowOpacity:.28},
  SSR: {stops:[['0%','#ffb914'],['38%','#ff8800'],['100%','#ff4d00']],shadow:'#ff9500',shadowOpacity:.58},
  UR: {stops:[['0%','#ff5ba6'],['34%','#ffd166'],['68%','#4ee8ff'],['100%','#9b6bff']],shadow:'#ffaee4',shadowOpacity:.45,animated:true},
};
let raritySvgSeq=0;
function rarityGlyphMarkup(key,label=key){
  const letters=key==='URP'||label==='UR+'?'UR+':key;
  const themeKey=key==='URP'?'UR':key;
  const theme=RARITY_THEMES[themeKey]||RARITY_THEMES.N;
  const id=`rg_${themeKey}_${++raritySvgSeq}`;
  const step=49,width=letters.endsWith('+')?(letters.length-1)*step+44:letters.length*step+7;
  const parts=[];
  for(let i=0;i<letters.length;i++){
    const ch=letters[i],dx=i*step;
    for(const d of RARITY_GLYPHS[ch]||[])parts.push({dx,d});
  }
  const stops=theme.stops.map(([offset,color])=>`<stop offset="${offset}" stop-color="${color}"/>`).join('');
  const anim=theme.animated&&(typeof motion==='undefined'||!motion.matches)
    ?'<animateTransform attributeName="gradientTransform" type="translate" values="-0.25 0;0.25 0;-0.25 0" dur="3.6s" repeatCount="indefinite"/>':'';
  const shadows=parts.map(p=>`<path transform="translate(${p.dx+3.5},3.5)" d="${p.d}"/>`).join('');
  const mains=parts.map(p=>`<path transform="translate(${p.dx},0)" d="${p.d}"/>`).join('');
  const escLabel=String(label).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  return `<span class="sr-only">${escLabel}</span><svg class="rarity-glyph" aria-hidden="true" viewBox="0 0 ${width} 58" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">${stops}${anim}</linearGradient></defs><g fill="${theme.shadow}" fill-opacity="${theme.shadowOpacity}">${shadows}</g><g fill="url(#${id})">${mains}</g></svg>`;
}
const validTier = tier => Number.isInteger(tier) && tier >= 0 && tier < RARITIES.length;
const personKey = card => card.key;
const byId = id => document.getElementById(id);
const TAU=Math.PI*2;
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixHex=(a,b,t)=>{const x=hexRgb(a),y=hexRgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const rgba=(h,a)=>{const [r,g,b]=hexRgb(h);return `rgba(${r},${g},${b},${a})`;};


function paperTexture(strength){
  const c=document.createElement('canvas');c.width=c.height=180;
  const ctx=c.getContext('2d'),img=ctx.createImageData(180,180),rng=randomFor(20261112,0x5eed);
  for(let i=0;i<img.data.length;i+=4){const v=rng();img.data[i]=img.data[i+1]=img.data[i+2]=v<.5?70:255;img.data[i+3]=Math.floor(rng()*22*strength);}
  ctx.putImageData(img,0,0);
  ctx.lineCap='round';
  for(let i=0;i<220;i++){
    const x=rng()*180,y=rng()*180,a=rng()*TAU,l=3+rng()*9;
    ctx.strokeStyle=rng()<.5?`rgba(90,70,40,${.1*strength})`:`rgba(255,255,255,${.3*strength})`;ctx.lineWidth=.4+rng()*.5;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.cos(a)*l*.5+rng()*2,y+Math.sin(a)*l*.5+rng()*2,x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();
  }
  return c.toDataURL();
}



const NIKKE_CHARACTER_ROSTER=(window.NIKKE_CARD_DATA?.characters||[]).filter(row=>
  row.artwork?.hasLocalArtwork&&row.artwork.files?.length||row.portraitArtwork?.hasLocalArtwork&&row.portraitArtwork.files?.length
);
const ILLUSTRATION_CARD_ROSTER=window.NIKKE_CARD_DATA?.illustrations||[];
const NIKKE_CARD_ROSTER=[...NIKKE_CHARACTER_ROSTER,...ILLUSTRATION_CARD_ROSTER];
const NIKKE_BY_CODE=new Map(NIKKE_CARD_ROSTER.map(row=>[row.characterCode,row]));
// The album workbook is the authority for album groups, display names and
// corporation ownership; technical character rows remain the save-compat key.
const NIKKE_ALBUM_CATALOG=window.NIKKE_CARD_DATA?.albumCatalog?.artworks||{};
const nikkeAlbumMeta=id=>NIKKE_ALBUM_CATALOG[id]||null;
const nikkeBurstIdFromFile=file=>file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i)?.[1]?.toUpperCase();
function nikkeArtIdsForRow(row){
  return [
    ...(row.artwork?.files||[]).map(nikkeBurstIdFromFile).filter(Boolean),
    ...(row.portraitArtwork?.files||[]).map(entry=>entry.artworkId).filter(Boolean),
  ];
}
const nikkeCorporationTemplates=new Map();
for(const row of NIKKE_CARD_ROSTER){
  const corporation=row.corporation;
  if(corporation?.code&&!nikkeCorporationTemplates.has(corporation.code))nikkeCorporationTemplates.set(corporation.code,corporation);
}
const nikkeRowAlbumGroups=new Map();
for(const row of NIKKE_CARD_ROSTER){
  const group=nikkeArtIdsForRow(row).map(nikkeAlbumMeta).find(meta=>meta?.albumGroup)?.albumGroup;
  if(group)nikkeRowAlbumGroups.set(row.characterCode,group);
}
for(const row of NIKKE_CARD_ROSTER){
  if(row.isIllustration)continue;
  const metas=nikkeArtIdsForRow(row).map(nikkeAlbumMeta).filter(Boolean);
  if(!metas.length)continue;
  const corporationMeta=metas.find(meta=>meta.corporation);
  if(corporationMeta){
    const template=nikkeCorporationTemplates.get(corporationMeta.corporation);
    row.corporation={
      ...(row.corporation||{}),
      code:corporationMeta.corporation,
      nameZhCN:corporationMeta.corporationName||template?.nameZhCN||corporationMeta.corporation,
      logoFile:row.corporation?.logoFile||template?.logoFile||null,
    };
    row.tags={...(row.tags||{}),corporation:[corporationMeta.corporation]};
  }
  const baseMeta=metas.find(meta=>meta.materialType==='爆裂卡'&&/_00$/.test(meta.artworkId))||
    metas.find(meta=>meta.albumCharacter)||metas[0];
  if(baseMeta?.albumCharacter)row.name=baseMeta.albumCharacter;
  if(!row.nameEn&&baseMeta?.displayNameEn)row.nameEn=baseMeta.displayNameEn;
}
const NIKKE_CORPORATION_ORDER=['ELYSION','MISSILIS','TETRA','PILGRIM','ABNORMAL'];
const NIKKE_CORPORATION_GROUPS=new Map(NIKKE_CORPORATION_ORDER.map(code=>[code,[]]));
for(const row of NIKKE_CARD_ROSTER){
  const code=row.corporation?.code;if(!code)continue;
  if(!NIKKE_CORPORATION_GROUPS.has(code))NIKKE_CORPORATION_GROUPS.set(code,[]);
  NIKKE_CORPORATION_GROUPS.get(code).push(row);
}
const NIKKE_CORPORATION_OPTIONS=[...NIKKE_CORPORATION_GROUPS]
  .filter(([,rows])=>rows.length)
  .map(([code,rows])=>({code,rows,name:rows[0].corporation?.nameZhCN||code,
    logo:rows.find(row=>row.corporation?.logoFile)?.corporation.logoFile||''}));
const NIKKE_CORPORATION_CODES=new Set(NIKKE_CHARACTER_ROSTER.map(row=>row.corporation?.code).filter(Boolean));
const NIKKE_VARIANT_ROSTER=NIKKE_CHARACTER_ROSTER.filter(row=>(row.artwork?.files?.length||0)>1);
const NIKKE_COMPLETE_SQUADS=(()=>{
  const groups=new Map();
  for(const row of window.NIKKE_CARD_DATA?.characters||[]){
    const code=row.squad?.code;if(!code)continue;
    const group=groups.get(code)||{members:[],complete:true};
    group.members.push(row.characterCode);
    const available=row.artwork?.files?.some(file=>{
      const id=file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i)?.[1]?.toUpperCase();
      return id&&!row.artwork.missingIds?.includes(id);
    });
    if(!available)group.complete=false;
    groups.set(code,group);
  }
  return [...groups.values()].filter(group=>group.complete&&group.members.length).map(group=>group.members);
})();
function nikkePersonHash(p){
  const key=personKey(p);let hash=2166136261;
  for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
  return hash>>>0;
}
const NIKKE_FOIL_CONFIG=window.NIKKE_CARD_FOIL_CONFIG;
const NIKKE_FOIL_EDITIONS=['I','II','III','IV','V'];
const NIKKE_FINISH_CONFIG=(NIKKE_FOIL_CONFIG?.effects||[]).filter(effect=>effect.inGame);
const NIKKE_LEGACY_FINISH_CONFIG=(NIKKE_FOIL_CONFIG?.effects||[]).filter(effect=>effect.legacy);
const NIKKE_FINISH_COUNTS=NIKKE_FINISH_CONFIG.reduce((counts,effect)=>{
  counts[effect.edition]=(counts[effect.edition]||0)+1;
  return counts;
},{});
const NIKKE_FINISHES=NIKKE_FINISH_CONFIG.map(effect=>{
  return {
    ...effect,
    editionIndex:NIKKE_FOIL_EDITIONS.indexOf(effect.edition),
    bonus:effect.rarityBonus,
    weight:NIKKE_FOIL_CONFIG.editionWeights[effect.edition]/NIKKE_FINISH_COUNTS[effect.edition],
  };
});
const NIKKE_LEGACY_FINISHES=NIKKE_LEGACY_FINISH_CONFIG.map(effect=>({
  ...effect,
  editionIndex:NIKKE_FOIL_EDITIONS.indexOf(effect.edition),
  bonus:effect.rarityBonus,
  weight:0,
  legacy:true,
}));
const NIKKE_ALL_FINISHES=[...NIKKE_FINISHES,...NIKKE_LEGACY_FINISHES];
const nikkeFinishByCode=new Map(NIKKE_ALL_FINISHES.map(finish=>[finish.code,finish]));
const NIKKE_CG_FINISHES=(NIKKE_FOIL_CONFIG?.cgEffects||[]).map(({code,label,publicCode,tier,weight})=>({
  code,label,publicCode,edition:RARITIES[tier].key,cgTier:tier,weight,
}));
const NIKKE_LEGACY_CG_FINISHES=(NIKKE_FOIL_CONFIG?.legacyCgEffects||[]).map(({code,label,publicCode,tier,weight})=>({
  code,label,publicCode,edition:RARITIES[tier].key,cgTier:tier,weight,legacy:true,
}));
const NIKKE_ALL_CG_FINISHES=[...NIKKE_CG_FINISHES,...NIKKE_LEGACY_CG_FINISHES];
const nikkeCgFinishByCode=new Map(NIKKE_ALL_CG_FINISHES.map(finish=>[finish.code,finish]));
// Card-face ladder: one rarity = one foil band, counted by the base foil weights
// (I 8 / II 5 / III 8 / IV 4 / V 2). Burst cards run SR–UR; a portrait without an
// explicit rank keeps the historical N/R split (2 basics + 11 R = 13 faces).
const NIKKE_PORTRAIT_BASIC_FINISHES=['foil_flat','foil_silver_text'];
const NIKKE_PORTRAIT_R_FINISHES=NIKKE_FINISHES
  .filter(finish=>['I','II'].includes(finish.edition)&&!NIKKE_PORTRAIT_BASIC_FINISHES.includes(finish.code))
  .map(finish=>finish.code);
const NIKKE_PORTRAIT_FINISHES=[...NIKKE_PORTRAIT_BASIC_FINISHES,...NIKKE_PORTRAIT_R_FINISHES];
const NIKKE_BURST_SR_FINISHES=NIKKE_FINISHES.filter(finish=>finish.edition==='III').map(finish=>finish.code);
const NIKKE_BURST_SSR_FINISHES=NIKKE_FINISHES.filter(finish=>finish.edition==='IV').map(finish=>finish.code);
const NIKKE_BURST_UR_FINISHES=NIKKE_FINISHES.filter(finish=>finish.edition==='V').map(finish=>finish.code);
const NIKKE_BURST_FINISHES=[...NIKKE_BURST_SR_FINISHES,...NIKKE_BURST_SSR_FINISHES,...NIKKE_BURST_UR_FINISHES];
const NIKKE_BURST_NON_UR_FINISHES=[...NIKKE_BURST_SR_FINISHES,...NIKKE_BURST_SSR_FINISHES];
// 立绘档位阶梯：定档之后只保留该档对应的闪箔，改档就换整套卡面。
const NIKKE_PORTRAIT_RANK_FINISHES=[
  NIKKE_PORTRAIT_BASIC_FINISHES, // N  平卡 / 银字，2 款
  NIKKE_PORTRAIT_R_FINISHES,     // R  I+II 其余 11 款
  NIKKE_BURST_SR_FINISHES,       // SR III 8 款
  NIKKE_BURST_SSR_FINISHES,      // SSR IV 4 款
  NIKKE_BURST_UR_FINISHES,       // UR V 2 款
];
const nikkePortraitFinishesForRank=rank=>
  NIKKE_PORTRAIT_RANK_FINISHES[rank]??NIKKE_PORTRAIT_FINISHES;
const nikkeFinishMeta=code=>nikkeFinishByCode.get(code)??nikkeCgFinishByCode.get(code);
function nikkeFinishForPerson(p){
  const isCg=!!NIKKE_BY_CODE.get(p.nikkeCode)?.isIllustration;
  const base=isCg?(nikkeCgFinishByCode.get(p.finishCode)??nikkeFinishByCode.get(p.finishCode)):nikkeFinishMeta(p.finishCode);
  return {...base,seed:nikkePersonHash(p)};
}
const nikkeForPerson=p=>NIKKE_BY_CODE.get(p.nikkeCode)??null;
const overspecCodes=new Set(window.NIKKE_CARD_DATA?.characterRarity?.overspecCharacterCodes);
const costumeGachaIds=new Set(window.NIKKE_CARD_DATA?.characterRarity?.costumeGachaArtworkIds);
const advancedBurstIds=new Set(window.NIKKE_CARD_DATA?.characterRarity?.advancedBurstArtworkIds);
const retiredArtworkIds=new Set(window.NIKKE_CARD_DATA?.retiredArtworkIds);
const NIKKE_PAST_FORM_IDS=new Set(['PORTRAIT_C994','PORTRAIT_C9023','PORTRAIT_C9031','PORTRAIT_C9021','PORTRAIT_C9021_01']);
// Keep the technical character row, but allow a curated album identity to merge
// duplicate rows and split skins into their own album category. The workbook
// values win; these aliases are only the fallback for cards not in the workbook.
const NIKKE_ALBUM_CHARACTER_ALIASES=new Map([
  ['C010','极乐净土-拉毗'],
  ['C989','极乐净土-拉毗'],
  ['C990','极乐净土-拉毗'],
  ['C992','极乐净土-拉毗'],
  ['C994','极乐净土-拉毗'],
  ['C016','极乐净土-拉毗：小红帽'],
]);
const NIKKE_ALBUM_ARTWORK_ALIASES=new Map([
  ['C016_01','极乐净土-拉毗：小红帽：红色风情'],
  ['PORTRAIT_C016_01','极乐净土-拉毗：小红帽：红色风情'],
  ['C016_02','极乐净土-拉毗：小红帽：挚爱之红'],
  ['PORTRAIT_C016_02','极乐净土-拉毗：小红帽：挚爱之红'],
  ['C016_03','极乐净土-拉毗：小红帽'],
  ['PORTRAIT_C016_03','极乐净土-拉毗：小红帽'],
]);
const nikkeAlbumGroup=(row,artworkId)=>nikkeAlbumMeta(artworkId)?.albumGroup||
  NIKKE_ALBUM_ARTWORK_ALIASES.get(artworkId)||
  NIKKE_ALBUM_CHARACTER_ALIASES.get(row.characterCode)||
  nikkeRowAlbumGroups.get(row.characterCode)||row.characterCode;
const artworkForCharacter=new Map(NIKKE_CARD_ROSTER.map(row=>{
  if(row.isIllustration){
    // 插画只保留它自己档位里能抽到的 CG 闪箔：档位写成 UR 就只剩 2 款。
    const cgTiers=Array.isArray(row.allowedTiers)&&row.allowedTiers.length?row.allowedTiers:null;
    const cgFinishes=(cgTiers?NIKKE_ALL_CG_FINISHES.filter(finish=>cgTiers.includes(finish.cgTier)):NIKKE_ALL_CG_FINISHES)
      .map(finish=>finish.code);
    return [row.characterCode,(row.artwork?.files||[]).map(file=>{
      const meta=nikkeAlbumMeta(row.characterCode);
      return {
        id:row.characterCode,displayName:meta?.displayName||row.name,displayNameEn:meta?.displayNameEn||row.nameEn,file,row,family:'cg',
        allowedFinishes:cgFinishes,retiredFinishes:Array.isArray(row.artwork?.retiredFinishes)?row.artwork.retiredFinishes:[],retired:retiredArtworkIds.has(row.characterCode),
        albumGroup:nikkeAlbumGroup(row,row.characterCode),albumCatalog:meta,
        albumCorporation:meta?.corporation??row.corporation?.code??null,
        albumCorporationName:meta?.corporationName??row.corporation?.nameZhCN??null,
      };
    })];
  }
  const burstArt=(row.artwork?.files||[]).map(file=>{
    const match=file.match(/_(c\d{3,4}_\d{2})\.(?:avif|webp)$/i);
    const id=match?.[1]?.toUpperCase()??file;
    const meta=nikkeAlbumMeta(id);
    const isPilgrim=row.corporation?.code==='PILGRIM';
    const advanced=isPilgrim||overspecCodes.has(row.characterCode)||costumeGachaIds.has(id)||advancedBurstIds.has(id);
    const availableFile=row.artwork?.missingIds?.includes(id)?'':file;
    const burstAllowed=advanced?NIKKE_BURST_FINISHES:NIKKE_BURST_NON_UR_FINISHES;
    // 爆裂卡只跑 SR–UR；其余旧面（平卡/银字、普通角色用不上的 UR）留着 UID，但彻底不进图鉴。
    const burstHidden=NIKKE_ALL_FINISHES.filter(finish=>!burstAllowed.includes(finish.code)).map(finish=>finish.code);
    return {id,displayName:meta?.displayName||window.NIKKE_CARD_DATA?.artworkDisplayNames?.[id]||row.name,
      displayNameEn:meta?.displayNameEn||row.nameEn,file:availableFile,row,family:'burst',
      allowedFinishes:burstAllowed,hiddenFinishes:burstHidden,advanced,baseTier:2,maxTier:advanced?4:3,
      retired:retiredArtworkIds.has(id),isPastForm:NIKKE_PAST_FORM_IDS.has(id),isStoryNpc:false,
      albumGroup:nikkeAlbumGroup(row,id),albumCatalog:meta,
      albumCorporation:meta?.corporation??row.corporation?.code??null,
      albumCorporationName:meta?.corporationName??row.corporation?.nameZhCN??null};
  });
  const portraitArt=(row.portraitArtwork?.files||[]).map(entry=>{
    const meta=nikkeAlbumMeta(entry.artworkId);
    const advanced=!!entry.advanced||(entry.category!=='other'&&(row.corporation?.code==='PILGRIM'||overspecCodes.has(row.characterCode)||costumeGachaIds.has(entry.burstArtworkId||entry.sourceArtworkId)));
    const corpCode=meta?.corporation??row.corporation?.code??null;
    const rank=Number.isInteger(entry.rarityTier)?entry.rarityTier:null;
    return {
      id:entry.artworkId,sourceArtworkId:entry.sourceArtworkId,burstArtworkId:entry.burstArtworkId,
      displayName:meta?.displayName||entry.displayName||row.name,
      displayNameEn:meta?.displayNameEn||entry.displayNameEn||row.nameEn,file:entry.file,row,family:'portrait',
      category:entry.category||'',tierByFinish:entry.tierByFinish||{},
      rarityTier:rank===null?undefined:rank,
      oneTime:entry.oneTime===true,
      // 定档的立绘只留该档闪箔；没定档时普通角色仍是 N/R 十三款，
      // 特殊角色（朝圣者/超标准/转盘皮肤）起点为 R，只留 11 款。
      allowedFinishes:rank===null?(advanced?NIKKE_PORTRAIT_R_FINISHES:NIKKE_PORTRAIT_FINISHES):nikkePortraitFinishesForRank(rank),
      // 特殊角色立绘的平卡/银字：UID 保留，图鉴不再出现。
      hiddenFinishes:rank===null&&advanced?[...NIKKE_PORTRAIT_BASIC_FINISHES]:[],
      // 收窄前的旧款式：只为老存档保留，不再出货。
      retiredFinishes:Array.isArray(entry.retiredFinishes)?entry.retiredFinishes:[],
      advanced,resourceCategory:entry.resourceCategory,
      baseTier:rank===null?(advanced?1:0):rank,maxTier:rank===null?1:rank,retired:retiredArtworkIds.has(entry.artworkId),
      isPastForm:NIKKE_PAST_FORM_IDS.has(entry.artworkId),
      isStoryNpc:entry.category==='other'&&!!corpCode,
      albumGroup:nikkeAlbumGroup(row,entry.artworkId),albumCatalog:meta,
      albumCorporation:corpCode,
      albumCorporationName:meta?.corporationName??row.corporation?.nameZhCN??null,
    };
  });
  return [row.characterCode,[...burstArt,...portraitArt]];
}));
const NIKKE_ARTWORKS=NIKKE_CARD_ROSTER.flatMap(row=>artworkForCharacter.get(row.characterCode));
const artworkById=new Map(NIKKE_ARTWORKS.map(art=>[art.id,art]));
function nikkeArtwork(row,p){
  const art=artworkById.get(p.artworkId);
  return art?.row===row?art:null;
}
const nikkeArtworkFile=(row,p)=>nikkeArtwork(row,p)?.file??'';
const nikkeCardTier=p=>p.tier;
// 签名是爆裂卡的高稀有度档案标记：普通卡最高 SSR，SSR 仍签名；
// 能升到 UR 的卡只给 UR 版本签名，SSR 版本保持无签名。
const nikkeBurstHasSignature=(artwork,tier)=>
  artwork?.family==='burst'&&tier>=3&&(tier>=4||artwork.maxTier<4);

// Names are selected by stable character and artwork IDs; save keys remain language independent.
function localizedCharacterName(row,lang=LANG){
  if(!row)return tr('未匹配角色',lang);
  if(row.isIllustration)return tr(row.name,lang);
  if(lang==='zh')return row.name;
  return window.NIKKE_CARD_DATA?.localizedNames?.characters?.[row.characterCode]?.[lang]||row.nameEn||row.name;
}
function localizedArtworkName(art,lang=LANG){
  if(art.row.isIllustration)return tr(art.displayName,lang);
  if(lang==='zh'||lang==='zh-Hant')return art.displayName||art.row.name;
  if(art.family==='portrait')return art.displayNameEn||localizedCharacterName(art.row,lang);
  if(lang==='en'&&art.displayNameEn)return art.displayNameEn;
  const name=localizedCharacterName(art.row,lang);
  const skin=window.NIKKE_CARD_DATA?.localizedNames?.artworks?.[art.id]?.[lang==='zh-Hant'?'zh-TW':lang];
  return skin?`${name} ${skin}`:name;
}
// A card face belongs to one artwork, not to the character row: the four
// "企鹅" portraits are 企鹅一号..四号, and skins must read 拉毗 白色诺言
// instead of a bare 拉毗. Base artworks keep the character name.
function cardFaceName(art,lang=LANG){
  if(!art)return '';
  if(art.row.isIllustration)return localizedCharacterName(art.row,lang);
  if(lang==='zh'||lang==='zh-Hant'){
    const name=art.displayName||art.row.name;
    return lang==='zh'?name:tr(name,lang);
  }
  return localizedCharacterName(art.row,lang);
}
function characterLoreFor(row,artwork){
  const table=window.NIKKE_CARD_DATA?.characterLore;
  if(!table)return null;
  const entry=(artwork?.id&&table[artwork.id])||(row?.characterCode&&table[row.characterCode])||null;
  if(!entry)return null;
  const quote=typeof entry.quote==='string'?entry.quote.trim():'';
  const kingdomNote=typeof entry.kingdomNote==='string'?entry.kingdomNote.trim():'';
  const kingdomSpeaker=typeof entry.kingdomSpeaker==='string'?entry.kingdomSpeaker.trim():'';
  if(!quote&&!kingdomNote)return null;
  return {quote,kingdomNote,kingdomSpeaker};
}

// Pack cover SVGs (base64 data URIs) generated by development/卡包封面方案/生成封面.py
const NIKKE_COVER_URLS={"base":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzI0MWMzMiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U0YmU2YSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlNGJlNmEiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTRiZTZhIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U0YmU2YSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U0YmU2YSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48Zz4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ic21GaWVsZCIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM0Nzc0YjAiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWYzOTYzIi8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJzbVJpbSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmY0Y2UiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIuNDUiIHN0b3AtY29sb3I9IiNlNGJlNmEiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYTE3NDI4Ii8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8cGF0aCBkPSJNMTg4IDI3MiBMMzAwIDI0OCBMNDEyIDI3MiBWMzk0IEM0MTIgNDY4IDM1OCA1MTggMzAwIDU0NiBDMjQyIDUxOCAxODggNDY4IDE4OCAzOTQgWiIgZmlsbD0idXJsKCNzbUZpZWxkKSIgc3Ryb2tlPSJ1cmwoI3NtUmltKSIgc3Ryb2tlLXdpZHRoPSIxMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIvPgogIDxwYXRoIGQ9Ik0yMDQgMjg1IEwzMDAgMjY0IEwzOTYgMjg1IFYzOTIgQzM5NiA0NTYgMzUwIDQ5OSAzMDAgNTI0IEMyNTAgNDk5IDIwNCA0NTYgMjA0IDM5MiBaIiBmaWxsPSJub25lIiBzdHJva2U9InJnYmEoMjU1LDI0NCwyMDYsLjM1KSIgc3Ryb2tlLXdpZHRoPSIyLjUiLz4KICA8ZyBmaWxsPSIjZjZmMGU0IiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMDAgMjg2KSBzY2FsZSgyKSI+CiAgICA8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik00OSAxNiBBMzUgMzUgMCAxIDAgNzkuOCA2Ny41IEEyNyAyNyAwIDEgMSA2Ny41IDIxLjggQTM1IDM1IDAgMCAwIDQ5IDE2IFoiLz4KICAgIDxwYXRoIGQ9Ik01NCA4IEw1Ny40IDQwLjUgTDcyIDI4IEw2MC4yIDQ0LjYgTDg5IDQ4IEw2MC4yIDUxLjQgTDcyIDY4IEw1Ny40IDU1LjUgTDU0IDg3IEw1MC42IDU1LjUgTDM2IDY4IEw0Ny44IDUxLjQgTDEwIDQ4IEw0Ny44IDQ0LjYgTDM2IDI4IEw1MC42IDQwLjUgWiIvPgogIDwvZz4KPC9nPgo8dGV4dCB4PSIzMDAiIHk9IjYzNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U0YmU2YSIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIGxldHRlci1zcGFjaW5nPSI1Ij5TVEFOREFSRCAvIDAxPC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2U0YmU2YSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","missilis":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzQ0MzUxMyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U0YmU2YSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlNGJlNmEiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTRiZTZhIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U0YmU2YSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U0YmU2YSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFDb0FBQUJqQ0FZQUFBRHRsSkwvQUFBQ0dFbEVRVlI0bk9YYnZXNFRRUlRGOGIrUFhDTnFLRW5FQy9BR0ZMRnBlUTBNSGJ3Q1pmaDRERHBFVEVGQlEwa05NcWFqemdzUSs2QXhrMkF0anJ4eEhOdEgva2xYMnQyNXNxOTJablpucGQyT2JSS0lFSnJiZmc4Y3NUc09nT09MdmRMMU5iN1ovbTE3YVB2TzNQRnR4TEh0aWUzdjU4Zm1HOHZCTS8vejNQYnREUmM0c0gwNlY4UFhOb1VXWTl1OURSVFlzejN5Lzc2YzV5eWJUUGVBRStCREhUTTM0UlV3QkE3WE1ldjd3QWg0QXR4YVQzMjhCRTZCcDYyeWwzUjlNVzNFeUJQM1BER3p1SG8zUDdUOXkrMjA3dnFpMDRoRE5PdXFFNlpYR2c0SGRSaDlBdTZ5c1F1KzZOUGxCekJva1QyQVdXNS85Yis3dnRkMS9QWVd0QjNWdHBLekU3ZlFNbVBMY0hoWHJ4UWxQZ01mbDgzbXRycXMxK01hYXhlNUtObHBJb1FJSVVLSUVDS0VDQ0ZDaUJCaVR3cDlDN3hwa1Rlc3NiVkN5NlBFTStCUlhXODIvYXhyME12YU45NzFaVGwzdi9IODh3SjRVTnUydnN6emdxRXdyTnZqQmJuVFZVL09PdGFqeldMSDNJQzltZlViSTBLSUVDS0VDQ0ZDaUJBaWhBZ2hRb2dRSW9RSUlVS0lFQ0tFQ0NGQ2lCQWloQWdoUW9nUUlvUUlJVUtJRUNLRUNDRkNpQkFpaEFnaFFvZ1FJb1FJSVVLSUVDS0VDQ0ZDaUJBaWhBZ2hRb2dRSW9RSUlVS0lFQ0tFQ0NGQ2lCQWloQWdoUW9nUUlvVFlrMEluU3pPbU5mNStCcWZkUGFQVGkwS3Y5VjdwM25UOXhuUVdmRjlmeHRMbHpocXZDaTk3K2Zpc3NkOWQ3ZmNYRmJxVHRPMEMydm9EQW1SaVF3Und2eFVBQUFBQVNVVk9SSzVDWUlJPSIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZTRiZTZhIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPk1JU1NJTElTIC8gMDI8L3RleHQ+PHRleHQgeD0iMzAwIiB5PSI3NDkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNkOGNmYzAiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjEzIiBsZXR0ZXItc3BhY2luZz0iMyI+Q09MTEVDVElCTEUgQ0FSRCBQQUNLPC90ZXh0Pgo8cGF0aCBkPSJNODYgMTgwIFYyMzAgTTUxNCAxODAgVjIzMCBNODYgNTgwIFY2MzAgTTUxNCA1ODAgVjYzMCIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPC9nPjxwYXRoIGQ9Ik0zOCA3NiBINTYyIE00OCA3ODQgSDU1MiIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuNiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTQ5IDg0IEw2MiA3NzQgTTU1MSA4NCBMNTM4IDc3NCIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuMSIgc3Ryb2tlLXdpZHRoPSI0Ii8+PC9zdmc+","elysion":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzE1MzQ1NCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzdhYjZlOCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3YWI2ZTgiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN2FiNmU4IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN2FiNmU4IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjN2FiNmU4IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjN2FiNmU4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjN2FiNmU4IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzdhYjZlOCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzdhYjZlOCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFGNEFBQUJlQ0FZQUFBQ3EwcU51QUFBRkxFbEVRVlI0bk8yZHNaTGJOaEJBVjhxTnkzZ21uV2R5VHFOMDU4NlhIL0FQK0Vmb3owZ2ZYcHRmU0pkQmNaK1ErQU04c3F2MExseWVSZDVtZUJMdktBb0FBUkM3MktWdVp6REhNUVZLZkZ3L1FRQUlybUJHSUNLY2M2eFdxK1M2NjlTSzV3NTlMb1BIUy9ZTWt2ZC9TWExHRjRxcXl4Rkg2ZmFwQ1UzZ0t3Q29QZnRyVGZCbGc3OFBodDVIRGZkUVBkUjdxaXN5WklPUGc3NlB0WTdNdndCcGNYKzBYUjFBMnVMbThQYzlBRndlN2VucU5JZlhTRSt0cmxVam9yU1BwVUozL0lxSXEwTzVSc1QvcksvYUh3TWtGWm5nMjhkdEgvVHJBZlMrZEJjQ25mRDdpMW42L0lTRHJ3SXpQUjUrNmZNVEJiNGRsRjB5OUNGOHUzWjJNdUJMQkYvTmhLN0MrVExBdDhGT0g5WWJneDRmVjdUenkwUEhZS2Zid0habGV5aXUvV0tkWHdaNnZOUEJBcllEM3NjWXZncm5hM0E2RE1yTEVYUWJmQlhPNTRjK3orbGJUNzFiUlB4UmkvTzFPWDBxYnJVNFg2UFRwMEtGODdVNmZTckVPNThlT3AzVHAwSzA4N1U3WGEzemwrQjBsYzVmaXRQVk9UOC85SEpPVDNWK1Z6YmN6cWNBNzRPK3NkUmJNVUQzT1Q4Y3Zpanc0VTYzUVFkRzZIMThtb0RQNHZ5YzRGT2d2MlNHM2tVN0FaL0YrZXZaTXdLNkk2eTlzd0YrQTRBdmpuM2ZQUHNvdy9lZUh3SGduWFhQT3VPOG5RTHRkTENveGlCZi9CM3dlY2piK1NYYTZaZU9FK1dBYnh6bjlUTjNPNzlFTy8xZlJQekRjYUtVOEkwakVmNUN4SDhHOEZuYStTbHF5ZFZPcngyRDFZWVF1dSs5V1B0MlN2ZTkxRU1RVGR0UXdEZWpZL3ZlZzYxdlIwTGZTMDJZK1NiaHdyTDA3WEE0UGFTZFhoUEFEOUZMc2I0ZFRxZHp3amNaamtYcWZHNm5UMFdkd2ZreFRwOEtNdWVYY0RwbDVxYzRmU3BJbkYvSzZSVHdjK2lGemZtdUt5S2hQNzJPQUVrSmZaN3o5eXlEd0pjY0kwMXhmazZuMHpqZkFqOFdPb1hUNTJRK2hkTnBuRCtDUDRZb1pZdzBGRDYxWHZJNlB3TDhWNHZUaDRWekVLTVdBbjNzZk52bmNHbm5JaFQ4NzBLZ2g4RG5oQjRDdi91c1R2Q1Q5N2wrYjc4L2JyLzQ0VVcvdVlFeXNZR2xoRGZqZC9pMWFaczNkODBkZEdYMDJnM3VXTFBlbkpOcThLNjUyelp0czdHQTc4b3JKdmhtNlYrdWxRLytDZmdkUytZYlR6dWRveitmcFRucGE4dHZENUQzd0hjajdkQjgyWm9Bc0p3aldXUS9vQ1l6SHhHdkxPQXBNdDlFQUsyWDBHWGd6L3pkSVBQcG5HOFNRTlpMNkNRTGcwL2pmT054K2xUVWVydUZ5enJmWkFDWE0vTVpCMExpTXorWDgwMUdZTFh1b1Q4KzV4c0NQOWQ2Qjd0NW5HOW1PSjNDK1VLbWQ5QTYzekQ4QUlySmZFRVRtbkk2L3hpK1lmemhVK3Vld2pmWCtlM0RDWHhHeEQ4ZHg2VDhxZC9EVnpocE5SYitLZmp1N3k4Rm9BL2hLNTJtbmNmNVVBQjZIOE1wNHNEbGRBcndxYzZIQXRCRDRKTTRuUXA4cXZOL0tqU0VhRnRTaS9YbXM1emdwK0dmZ2dkc3licVVVNkFydXQxU2RuLytnbTh3anMvOEs2YisvRE82cFg1KzM4NGxFZnlGTHlJUkN4OVp4bkRQWk5tVVVQaUkyNGN2MXVGOC9Qek9QNk9GZ3VMZ0k3YjQxdUhRdVpsL3hrdGpoY0pINXlJVHJ4UGhpM042U2ZEeDhIZEptUy9TNmFYQnAyYis1bm5CVDNyNDEwNzQvc3dYN2ZUeUdUOXZZYUhYRHZqaW5TNEpQRVF2cFdWM3ZncW5uNEMzVE5YbXZRZzR5L2w2Ris1M3pKUG5CQS9KenJmL3UwaW5XNkVYei9vMjJmbHFuQzRaUE14WVBsRzgwK1dCeDJ3TGhvcDF1aGJ3a0hCTHYxaW42d0NQNS9PUVJYblA3TDQvMnE3Z0l1R3hvbDAwOEFIVzhoNHIyait6V3g3NDA1VmM0eDZrdTYvM1FlcXpYRFU5TFAwRzRBRmtISFRoSWU4SnhzTjRTb3NlNUZUbTcvV2lJRFJrZkdqbXE4ajBQbVE3Zm9GeDh1VWFHODhYNmhna20ycFMzM0JKc1pyQjRIKzlVOWRMUE1Ia3BnQUFBQUJKUlU1RXJrSmdnZz09IiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM3YWI2ZTgiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+RUxZU0lPTiAvIDAzPC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iIzdhYjZlOCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","tetra":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRmMjAzNyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U4OGFhZSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlODhhYWUiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTg4YWFlIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTg4YWFlIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTg4YWFlIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTg4YWFlIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTg4YWFlIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U4OGFhZSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U4OGFhZSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFFb0FBQUJQQ0FZQUFBQk1IVlBDQUFBQ0gwbEVRVlI0bk8yY3NTNEVVUlNHdngwS2IwQkJoMUlVOUVwYlNtZzBHbzFpNlJYaUNTUW9QSUpHbENKUmlGWTBXcXVRU0JRcUQ3QnJaSVZraXpYN3oreVl2YTcvU3liWlpNL2RPZmx5enV5ZHllNnBwV21LNlU4aXhKZ0JSVTBBYVdUSDFXK0lPaVkrTnNvV3RReXNFaGZid010UGI5YUVpM210Ni9WMzhBTXdRencwZ2Rtc2dDSVZkUmlacE85cW9reFJ5OHFIL2pHT2dNdCtRVXJyZFhNUHpCRVByOEM0RXBpbm9ocVJTZXF3cXdhcUZUWDlkY0dMaVJ0Z1NRMU9jdlJ4VER3Qm0za1dKT0lGdkU1Y0hBQ1BlUllvcmZmdzMvWk1SU3JxWCs2WjhsYlVJbkJMWEJ3Qk8yV0xPZ01XS0pjUllMTGcybWZnZmFDenQ1aG5sTGNpUy9OdU9BZWw4M1Y4WFhCdHA4THZHQkorY0NkaVVTSVdKV0pSSWhZbFlsRWlGaVZpVVNJV0pXSlJJaFlsWWxFaUZpVmlVU0lXSldKUkloWWxZbEVpRmlWaVVTSVdKV0pSSWhZbFlsRWlGaVZpVVNJV0pXSlJJaFlsWWxFaUZpVmlVU0lXSldKUkloWWxZbEVpRmlWaVVZR0tHaHRnYmFIZmg1ZUZLMHJFb2dMOTU4S2Z4UlVsWWxFaUZpVmlVU0lXSldKUkloWWxNaXJFbkFOVFZEZVBZQzNFZlBxSjJnZFdxSTZ0WVBQcDdNeC9PS2JUYWpuTXlHWG8rV1Rkd2xRNUdLSXBERzBZYWo1SnhtU2ZtWUNHTmpTR25rOFFKZDVPK1R4Q2Fia2UrZlJxdllzS2g5WTBoWllMSXAra1I0blhBMnU1T2dIazAxMVJWUS9UT3FYRmVzWUdKYWg4dWl2cXBLcU1nR2I3dmIzWEp5YW9mUHlFVThUM2VtaDhBTjY3eG1DWTRVT1FBQUFBQUVsRlRrU3VRbUNDIiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNlODhhYWUiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+VEVUUkEgTElORSAvIDA0PC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2U4OGFhZSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","pilgrim":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzNkMWMyYiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2YyZGRiMCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmMmRkYjAiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjJkZGIwIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjJkZGIwIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZjJkZGIwIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZjJkZGIwIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZjJkZGIwIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2YyZGRiMCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2YyZGRiMCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFGWUFBQUJvQ0FZQUFBQnJKZ2NxQUFBR05VbEVRVlI0bk9XZHo0c2pSUlRIdittMHdaT3NDT0lmTU9ONjhPYS9JR3ppZ0NJTWV2SXFJMjYzaWdjSC9RT2NhektMS3g2OWVGQllGSndFMGFNWDBYOWdrN2tyaWc0b3VNVHVsRlJTdmVucFRmcm5xM3F2a3kvVUpKbDBWM1Y5OHVwVnBmS3F1b01hVWtwaG45VHBkQ3FmNDFVOVlkK2cxcTF6cDBYQSt1WnhnaFpZZDJXTFpkSXhnTEZKQ1dEUmtnMDJXdjROQUh5WitxK0crNFo1VDZ4a2cvV1hVRWNiM3ZuY3ZDZFdrbjFzMzFobm5nYlNmSzUwSDN0Y0Fpb2srMXc1WUJkYmZXcVIxajUza1VyTWtnTTIzNmNXU1p6UGxlTmpGK2pESzlYODgvSlkrMXhQZ0k5bGh3cWNOSWFxdGNxRDFYSVRsaDBCVUlPYXpUOVBid0g0Rkh2c1l3TUxVTFh1Y2x1dXQ0TlFFNDA0NFhLNWdoTmpWUzRVQWpqSEhsaHM0QkJxWXJuNmc5eHBzSUhsNWkvRzUzcDdBSlhGNTdvQ2U1c1pxbk80THNBR1JKM0hpT2pEMFhtY3dyYjBxTUJpQ2hTTkFzdDVrcWUyUVVWYjROcUNldXFnNGk3S0VBVTJJS3J3cWJDeVdNRnlOTkdBb1V5bllEa3JHRENXYlJXc0JIOTNLdUFhU01FT0JmbTVnT2hhUHVZR094VG8zd0tpYXhweWdaVUlGVkxnMXIxdzNWUmNRejB6cWV6eEo1eHdPUzMxcEdhWlF3YkxQYk1ObHFQNUR6ZWN6d0cza3VXMkVXb3I0RXIycVVQS2lycjJ1VzN3cVVVUzZYUGIxdnhiNHhaMkFhcEl1TnNLdmt0VWNOOFIxRHB3anduSzIxcm05WC84UjJxcHJ6bUdtdWhjS2VXWExGZC84QlQ2eExEYmFyRlVGVHhpZ3BxR0M4ZHdyMWx1TnNTSUl0NW9CdUE1QUhHSll5L01PZ0liMGlHZEw1VTg5ajZBUThwNDQrelAzMU9DekE5S3JndXdDUlVtYjExR2tmcEVVSyt6czlRc0xwVlNuV3lLNGloNWZxSGNhYXlVNnFiS3pxYjdST1c4V0RRcW9LcjBhRXRGWEVKTnc5MTBMZm9hS1hTUjViZ3BqUE9BeUNWb1BXdDhicUp2TFRmL0lwOTdsS21uOXEwVU9zelVjMk9JMGN6RWxGSm9tSG5PQlJXbTdPejFVQ2pNUXMwTFBINEN3TTlFVG4xZzRsTmZnUXg5YmRZbk5GOU1zbXJadWxWV2lPaW1XQjVFcThUYXBWM1RwR3EwNFVSUUpRYnplRDdSaWRtZHBEWE9XOGViWjdFNkhjQW42OGpxYW9BSWszbG4vdkFmdlc1UGp6Mi9BZkFZK1BSSWgxWE9ZdlU3L3ZKRUhVL0tzUUxrQVlCYlM2dndsekFmSm1NcEw0TlBPdDcza21MVmpMYmY2anZPTkZHRVcvRHhYY0V4ZmZnczdpb3hTTlUwb3B0cStGVk8wZEtQNWtOZGFXS09kYW1RZXAwWDFVUkZ2bGFnVnAyQ1gzaHNJbTI1OXdBOERydlMvYzNOMU92R0Z1dkNhaDhzZmFxLzhxbUZVTFdTNC9RNXdLdXdyOURBVEJJb3dOb2Rma1hMTHhCbG1qK1hXOGdkWGpWZDhrazVqL0JvOHk5anBjV3V3VmFIbGp1OGFyb2NLUmwrMmZHcE5Fb3NWN3NXS3AxVmdkcGtrZklmQUo0Q2pjKzZrM3F0QkM2RTNqb2ZZR01CM2V1Z1VRQjdlcHNvbjFxZGRsMndQd0Q0RVRSKzZ6Ym85U2FBNTRtc2RlSjZ2NElYek5TaWsyOHlGZlVYZ0J0dzNHRlJyYVg5aGF3aml6QkVSQUExTW5uUlFQMnNMbFNxSFRab3JDekNvWm4wYVpJSDVXemMwd0IrNTF6OVRmT056Q2V3Zm9vOFZucTNDVlRLUFdHbzVoRUdEY2EwWlRhWnBBNDRzUTZXcWxMVHNwTWNXODdWM3d5Yml1UUxDOVZHRUZUekNJYzFoMThCRWRSSzh3R3V0b2VpbkVmd3pHUFppNk9xUk8zaGxjMnRTeWpuRVE0c0hadW5FUlZVV3h1YUxkTDVPN0FjcXBieUpJQXJDTjVzSjBUN0ZGSkN0UVgyanBVNVczdWEydGlpejliMlVFZG9qOG9HSjRzQU8rUFlxSkc3dzNLMW9kazU1TXZhTmRvRU94UGVrVzBNdjJ6TEZuem5RanV5UzlzdHlzWGVoaUhreWNhdkZzN0JUZ1NGZzVMT0Iwalk1alNFSERtNUZsZGdaNW1mdVhkdWVNVzkrYmxpbkN1NE12TUJPN2xIZHdnK2ZlQ3lNTGRnSTdiaDEwL21WOWNkM3E1L3dXSzFIN2t1a0FQc0JBdDhNWS9YaXpWc3laUXhuc2Z6NzEzZlk1SG5saWdlM3R0MXY4NEROc0p2dlc3dmZkdkY5THE5Y0I3UG5ReXZ4TnpFSjE3RU9zVFNacVduOFNKbW0yRnpDOVpmcDY3WC9kZHlHT2VIWGErN1hodldORnE4b3J3Nk53eHZ3VHpDR01CWFlKSm15bjJqTkZ1ZEMvdmN4QklzczlYT2lOYzFPSnNQMktTRXBaUzdmTjRBOEdmcTljMEszOUN5TzJWMFU4L1Z2dDlKK1FyQU93VDVVT1JCSWlsZ0tlSVJwa0ttSnNXQlRRSitPYzRsbCtQUlhhNlVHU2JweGNaL283eitNZWRJK3ZsSFRPZVYxalBtOFZmWU9kN3RxQ0FyUWFCRmE5dFFkYXVQWlI3Ym9nM0tZL1Evdy8rRThpT1lOajhBQUFBQVNVVk9SSzVDWUlJPSIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZjJkZGIwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPlBJTEdSSU0gLyAwNTwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiNmMmRkYjAiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","b1":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRiMzMxOSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U2YzE3NCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlNmMxNzQiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTZjMTc0IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFzU0FBQUxFZ0hTM1g3OEFBQVRnMGxFUVZSNG5PMmRmMnhUVjViSEgyRGdBUUVNRFJCK0xFMEdacFlRU0RHSkF4N1lXa1BWcFdYSDQ4MGJFaXV2elVaREo3dDBVTHJwcElHQUI2Y01UTFcwS1R0TXMyZ25teVV0NnlYSU1RM0tsb2FtTlZCR21hWmlSRWVEMU9tV0pXR0Z0UDREclNJMWFxMGxHdC9WZmJuSE9lLzYyWWxEN0RqSnZkRlgvaVAyZTNuMzQzUHVPZWUrdkNOSllvZ2hoaGpqTVdZd2lURUpJTTJRSkdsbURPSDNDS0JwQUd3bTBxd1J4SU1VWTRMR1RDWVQwMnhKa3ViRzBHejJIZ0V2allETlpab25TZElDcEF3aytqdVphUTc3SExWQzRUcFQ2QlpOeUxvQTFrS214WklrTFdWNmpNa3NTZElpSmdweGZoeUF3b1dPSXpEUUxEYlpjempyTWpNdHc1SmxXU2YwdXd3RUVLd1Z1MUVCY0J5Qm1SQ3dlV3ppS2F6bFRHc3d0QjhVLzZCSVZkVkRzaXhiRWJqSE9TMDBnTWNERkNOQllCQWxtamhvR2N3ZExrYkF2c1drQVdzNTE5TFVQOUIvbHhBeTZQZjd2MVJWdFpRQ05BQ1hLVW5TRWc0Z3VFOFJ4Q1JvWlh6Z2dkMGlRRnNtU2RKS0RDMXJUVmFoczloNW1BTHJIK2duVkJRY3lPLzNmN0JyeDY3aTVabkxjeEc0MVpJa3JXQUFZWTJjRndPZ2NKOGpBQU5vNEw0aTY1aHNraC9US1VQT2xqTmt1MXF1VnJTOTIzWXROQmdpV0dSUS94TjZHTHJYM3RGK0lpYzdaM2RPZGs2dVpKS1c2elJzZlFCd05oUGtnU0tBWVlPdmJ2Q2h2UzdvNE1HcDVhcWRBaU9FOUZIekNnMkd3bGpEOWpha0NOU0hvWHY3WDl4L1FqSkpSUnk0VmN6OUxtRmF3S0pQQUdpYTd0YkhsNmRtY2VGOUJndmR6Y2d0cmtYUUNwclBOcDhCWURBd3RQWkw3ZUhhZzdXazYwcFhORGdtWDV2dmd4SlhpU3NDY01oOUFqd0F1TWdBSU1DanI5Tm1HQUhEMGVJaU5tR1pETmdRTkZuZVFJRXB4VXB0OEVId2krQ0Q0UDloYUFDT0F0di90L3RKenBvY1lpbTBhS0lBamNDQkxmcmFmUCtzQVpTa0RXajlXNFhXUHdBSStSOVlINVRScHQwNmhvRkI4b3lWRFZJVXBhTG5SczkxTWtpK0FZVkNJUUs2L041bGNxRHFBTEYvejA1eU4rVnFzbXl5UktRVUs2VGpVZ2NKRFlTR1JWZTlZZlcxbm0rdGQ1VzQ3TEpKenFaQ2lUd0k0TTJQa3o1TUdSZHFWTFdmdzc2NUVBakFXcmFSRXdWbTkzcTlMYUZRcUM5cXpRb05RYXY1YVEyeGJMRlFXR0VzeXlhTFRoUm0xVXRWd3dBNUMyVEg2M09WdU9wbGsydzNBQWNDZUZBTW1GTDVYN3g4VEVZSnRKbTVvOVVZbXQxdWY5cnI5ZGJUaVFSQVBMakw3MTNXZ0lGR0F3NUVBWFpkN1RJQ3A2bjFmT3MxaDhQeDk1SWtXUkN3VlV6WUFoZHc4R1pOWm9DeDZvb3krNmJpZFd3MVdsYzBZQjZQNTJlQnE0SFA4RVJpY0QyLzZTRnFpYXFEbGlnNHFsMVA3eUtlWXg1RGNGVEJZUEJCVTFQVFJZZkQ4ZGNNRkNUNkFBL3FvQXRRRVp0Zi95YUYrK1JkSWtSaE1sZXQxNzY1c2l4amZWY3BWc3E2dTdzN0k4RUdONUczUHJ0Rktpc3JJNkR5OC9QMWVpSS9QSUlJRmh4bjc5NjlwUGxzTTAwZjRHZm9TOExHRi8vNXhiMkdVdzF2bVRQTU84d1o1dFVnQm5FUlY4Q0dIUWlqSERCdGg5RTZCdEFXSTFlakErY3FjNm10dnRaL0lZUUVkVkVpZ2xaVlZVVW5PWXlWSHcwdUlYRVdHNjZ0cVNWZG5jUHBnMEhVR2loL3J2eG5BQkJaSU1qTXdadWI3dkNNb2tVTWpMcVY1UWJndnVzcWM3bERnNkgvQ2cyRy9oUTFVYUVRNmVqbzBLRGxic2hOTmpnQ2lnQ01CZ2Y1SHdYNHZBRzRGY2g5WnJEcnh4dTVhYkgvWjdTT3plSFdNUUJHYzdFL1E5QnlEMVFlcUduMXRXckFRSGlTdXJ1N0k4QkFxUUpuWVdvNDFVRGRaQlE0cHQ3R000MXZXN1phdm8vQTRmcm5ZK3hMQ3lVN1hQK2NrUEladjkwQ2UyVHpHRERJd1RMWkJVUWtMNUR6MUhMMTc5cmViYnRCQ0xrWENvWCtoRVVucDZ1cmk5VFcxbzUyRFNQakt1NThOSUNwZkxHU3ZIUCtuWER2L2Q1d2xBa09FbXFaOTErcGVlV1hsaTJXdjVCTTBrcWRodVlnazRNM0lmbmZTUHRqQUEwc0t3TE40WEJzOTcvcjkxSmdzWUlQQUJZbitFaXU4cVBCZ1NqQXdOVkFGRGpRQjUwZmZLS1VLb2NsazJRekFBZmk5Ly80KzJDU0FpL2UvbGdHbCtkQWVLOEJhMnBxT2hJTUJ1OGFyV0ZVN1pmYXlmNmY3STl5VmVrRUxuZFRMckh0dElYZFI5M2hDTURvSXZhZzk0SzNTeWxWeWpTQWt2VG5URHc4RE5BSTNveGtRSnVEdGx2QXlpaTBsVGdmTTV2Tld4d09SMWt3R1B3b0dBelNuQ2pLMHdDd25QVTVtaVlET0JzVEJXZ0VEbjY4Rjd4TnRwMDJCd2R2TmJkNW01RU1nQkI4WUF2RCsyT0xaVmxlaWhXcEsvNVFxZkMyZXErUlFmSy8vTVd4ZFVHTDNHemJiU1IvYy82d2tnM21pVWNHRzhhcXJxb203ZSsyay83K2ZrMzgvaC9kdmFpc3JEeVdsWlgxVkZaVzFub0Qxd2xMQzl5RnhtL2VqZ3MweUV2Z1pDdDRjTW9QRmJ1MzFkdUNOaktqUklGRkxHcHpmbGluaVFielJHSVdDUVZzQUJoMXZXeDBkSFJjcjZ5czNDZEprcFVEUjczVVVqU25mUGxzNXFPRStYT1lPZVBnZ3dZY2p5Tm9XMVZWYmFRVmRtNEhPcUxPOXp0MTBLWVNPQXVUKzdDYkJMb0NNUlA0bHBhV0Q1MU9wd3VCeTJid2xyTjVYY2pCUzhqeXNMWHhCZUVJTk1ra3JXZkFYdkg3L1o5cnNVYjByUU1hc09xWHE0ZTJXZmcxTEFGd0phVWw1TlEvbmlMSGp4OG52M2p0RitNdWVseDZmSHFlc1lLanJwK0tBalFDeDF6cTNaYVdsaWFuMDJsRjIxWXJrZlZoZUxOSEM0K3Y1c3RJOU1CWklFVlIxSGZlZnVjU0lXUWdJcnlPWGVrYW9CY3dRcEliSHEwYTNtalE4cWlIRHg5RzUxUGpNT0M0OUR5ai9ac2lBQTJ1VFMxVFNkZUgwZFVYR0QyZjlOeXAyRmZoTm1lYWJlWk1jeFlWU3ExQS9PMFNNUWZlbVo1ckJFNVJGSnZYNjIwT2hVSzlVWDhOckdNSGE0ZDJuNk12bG94VnI3Lyt1bmFLcjcvK21rN3l1SXNlbHc1Nm5rZjRPL1hYUzNmZkQ5WEdCZGgrcVQzQUFCcUJtenRhcThQV2hzR3RYTGQrM1VaRlVkd1VXR1NiaFJ2MC9vNEl0SEVHOThZYmI0QmxrR1FNT0M0OXozaUNpOXcrY2FpV1dsazhnTTI3LzNMM1V4dzR2Tk1lMStvQUhBUWtFWEFIcWc2OEdyVS94c2J2UC9zOXFYbTVaaGlZQUJmbXdWRlI5M242bDZkakF2ejg5dWQvbENUcE8xdzFDbHZkaU9EbU1uQ3dRMjArOGZNVC84U2Y2TmJOVytUWFozNGRXWndOL1AzMHRyZ3R4dThyZjc2Y1hINy9NazdZdFdBdWVELzRnQVo4c2l4blVyRmdFTmE2bU50Q09EREJrZVE2S2g1YzU0ZWRwUEpIbGZySTZoSEFUQkZ3SkJHd3V0MzMyT0NnT0QwaXVObWpBZGZZMUJnVkRndHdsb1RBMFZzblJnQzNaQ3pnNElaVUFXN0xoSUpiaU5hNXVPQWdNSUc3aUxVaXFmdW8rNHpPNHM0MGtyeU5lVW0xTXF5VC8zQlNPKzlYWDMxRnZ2bm1HNTBTZFovMC9md3g2SEhwb09kSmhhdWt0YzQ5VCsvUjM1dzBCRzY3TE11cnFkaG1iQWFxcE1RRVowb0FYRGh2WTk2b2s5VkgxVmJMMXJDMTBLcVRiYnROKzkyeFY0K05Lam1IMzlQMzA4L1J6L1BIcE9kSnhmVk1HM0JHc2haYWh4WjVqeWNoY1BUOStQTVRvUVRCMGFWTGdQTk1VWEN6a2NWQmJYSmpsTVUxTlliek5uTVdaMG10ckZhcjlqb21pME9mVDVrNGVIdWVuVGh3K2tqSllpR3BsTlZxMVY0OUhrOGs2QmdCblBaSzM0OC9uekxwd1JFQnppUEFDWXV6Q0lzVHJ0SWlYS1ZZNHlRUm5CQVJuSWlva29pb1VxUURKRlY1SEJFV1o1bVVGaWZBV1FRNFVUa0pwY2ppbXB1YTRSNlRZZlBmbWxwWmk2emFxNmMrd1ZwbHZVZjMrWlJKWDd1Y1VIRDZ3dWxXQzBtbHJFVlc3ZFZUbjJESnE5NmorM3pLeEJXZEJiaDZBVTVZM0ZaaGNjSlZiaFd1VXF4eGtnaE9pQWhPUkZSSkptVlVtWmVmUi8reFlWamkxZ1V5d2h6bzdqOUpKM0RpWmlITDZHOGNFdUE4aytRdXIzUnhsZm1XZkwzRmlaSlhPSkh5MTRTQjQrdVRCUVVGS2RXMmJkdTAxL3I2K29Rc2pyNGZmejVWU2lkd2hBTkhVcWx0MjdacHIvWDE5YnBhWkJ4dzJpdDlQLzU4cXNTQm03Z2lzd0JYSU1BSml3c0ppNHMxaEtzVXJwS0lOVTRFSjBRRUp3OUZWQ21peWdLUkRvZzhyc0F3ajV2Z0JCeVZ2RVRscENCKzVZUXJ5QXR3OVpPazVKVkVjTkNJYng1cUltdjQxQVZXWk5aWlhHRmhZZEpFSy9sMG9yRjI3TmloL2U3NDhlTUpnYVB2cDUram4rZVBTYytUckdzWUpiZ2lXWmF6cUJDNFVUOVpLQkZ3RVJVV0ZpWk44THpLZ1lFQjNZTmw2QVdQNVFFMTlIUDRPUFM0ZE5EekpPc2FVZ1Z1SVdxSVB1SGczbnp6emNpa0oyUEFjZWw1MGdpY09Tbmc4dkx6QkxqQzlBRUh6NnVFcCtkcERYK08xQjE1QzRPNy9ZZmJ0SUdDVHZ5RE5hZTd4Vm40WjNsaGNJV1c4SW1mbjlBOUtiNjNyL2VCYkpLM3lpWTVrMnEwejZ1TSs2QlJIaHdkdEZXSis2ZzdIamgrZ1o3cTRNSzZZQ1FhbkthYWd6WGs4cFhMVVgwS0RNQXRUQlFjZnA2WEp2ZGg5NnV4TGhvQUNuQ0ZJNEtqd0dJMTFPanQ2LzBkQjI1Qm9vLzJoWWRwUjhEbGJzajlsdnV3dS9iMkgyNy9NUmJBaTc2TFJIMU9GUlpYcUFmMzdMUFBhbDlzREkwSGQ5RjM4YnpUNFN3R2FBd2NQQWw5MW1qQVFiTUkzSTVsTVZzc04rL1pzMmRQWTJQamlkNiszanRHOEhvKzdTR24zenBOMUhJTm9ENTNlWVExc0tHaElTV1ByMjlvYUVnazJPQVZkYjM0OGZWR0R5UDN0L203VkpkNmtGb2FDLyt4NU5FMmlzY0JDa1NYT0tlajFyY1pBTGEzdDErTFpYMDluL1o4UlgyNXdjV055U0xUY1kwcjJsNmtFNzYybXRxYXFINERITGcrQUNhYlpETVZhOVd5aEQyZE42R0dFUmdlM3lOdU1YS2RHanl6Mlp4ZFVWRlJFUXNnZFFmVVBjUUNtQWc0VlZYSjZkT255V3V2dlVaT25qdzU3cUxIcGNlbjV4a0xPSHhkMmhQT0Rmb3lBRERha0o0MnBzZlFHRGdNRGZvTmpPZ21qYXdPdDlIRURkZk5BSTdKWGxGUlVmL0pwNS9jNXNHQktFRDYzUDFrUloyRkV5QU1iTmYzZG1sV0J0QU13QTE0dmQ1cmlxSlVRRThkREkyQnc5QWdra3lva3lNUER4NndEVzZUS2dzMTlSbnFHMWVzMkx6bnZNMmhnUkRSWk5DQTNlM1dwUSs2TmFISVdrVFNTUmJPUTBEVEl4QTBCS3g2dVlwMHZOOFJzdzJaMys4UHFLcnF6c3JLc25CemxvWGppQmhOQUJOdUFNZzNTREp5blV2WjJyY0dkV1d5S2NXSzZqM25EVkMzd0lPakNud1kwQUR5RXpQWndGVXhZREg3NVJIU1M0SEpzbXhqd1IwQVc4WG1iU25YK0ErYXZtTmdZKzdhaUFITzRlQXRRUEJXY3JJcGlySXZGQXBkNThHQjJ2K2puVlRYVkU5S2NPNGpicjY5Tkw2Mi8vWmQ4UDI3cXFvcWxLOFlPQUJtMUtrUjk0d2J0MWJUUnVzZWJ0SU9BSGw0NnhWRmVjcnI5UjZqMXNlRDZ4L28xd1FBMHhxY3hSSUJGdmhvcUxtdEVUZ0tyS1MwNUs4a2s3UVpRMlBnbG5GdUVlWnhWako3ZytOT2pueGp3SG5RTjVVcEFnNWsyV0o1MnRmbU8wdmRSOFQ1Y3lDUEhUMFczclZ6RndHTmxQY1ZqVE1vVzZGTkwyUmhkWWZxeUkyUGIvRE5iTEd1dmxENVFsMU9UczVHMXNSMk5lNjN4d1FsckpTMms0NEZjQllIRUs5L21XejlvMW92bWFTMUphNlN2L0cxK2E0YWdhUGordFhyRkdBc2NMb290Q2o1NExUZUJKMmRuWWF1bmdIcmRaVzVQTElzUDBsdjhVRFFWblByMlB3NERkeFRPakJBaUR4eFEvZkZxQmZvRUR5VHRCWlU0aXJ4QkxvQ1BVWlJHQUNzZXFscVFzSFZIYW9MR3dWWFRQL1Q2bXM5NnlwelBTbkw4bG9xRGxvR0FnYlFIcm5yOEhqQzR3SHlBVXhHQkNBQ1IyWGJick83RDd0UEI3b0M5NDE2aWdidkIrbWFFUUdZS25CVkwxYlJYbTZHNlF6VmpZOXZ2TC9Ic2FjVWdISGc0SnI1SHQrNDgyTFMzZUpvQjE1VStjUjlBZlB0OU51M2x0TzNxUW9MQ3AzTlRjMy9GdFhWbUkwN1g5NGhqYjlxcEpNYXhySndyclRBV2hCWFVWR2lmajh4L0VMNUMrVG1iMjhPdTBMSVI1a0NnY0F0ajhkejFHNjNiMmExUlA1Nm9QS0JyUXduMG1rRHpHaGdnTFBaSHc4QXdYMDhodXB5M3dhVlAxZGU0V3Z6WGVQQndlaTgwa25xRHRaRkxNTUFYRGllNG9IcnZOSVpqbHJEaHFIMWVjOTVXK3gyK3pOUTdtUFhzQXExZ29id1h1WjZlZVBxUjlwQ3d3UERBNERRbHc0dWRBbUdaODR3WjVzenpQYnk1OHJyUTRPaHFQb25BTzFrQUtNUytLS2ljRHdaZ2FzN1VrZmRJRjNMak1CcHdKUml4YTYxME5aREEyRmdHTnJNeVFZTUQrdzZBU0J1TExnRWk0RUQyUnQvMVhqcXpwZDNJdWtEbnpjMW4yMG1lMTE3RXdhMys1bmRXazlYYW1VQWpRZDM4N2MzdTVSaXJhNzRPQksvN1FKcm1Xd1EycWUxV3h4TDlRWFhQdUhDQVo2dTlpbEpVcjdUNmZ4K1MwdkwrZjcrL3Z0UkNTOGhwTHU3VzJ1UHFSUXJVYlZQZmszTTNaQkxxbCtxSnAzdmRRS2dNRll3R0NUQllQQ3V3K0U0TEVsU0VRY05nNE9pQSs4V3B3UXdmdkRSSjA3ZzV6T0FpOUNkWlRTRnlBYzVuYzZmdEY1b3ZXb1V2QURBNnA5VzYxMGhGOTRqWUViZ2VwdWFtcG9jRG9lTFFWdkdZRUhGQXdLUEJhaE1OV25Yc1VjRmFESUF1SWhORW16Y21nR2ViSktmZEpXNlBEVHBOUXBlK3Z2N2FUL3RDRUFBNWo3azFncmJVUWsvZythNzRIdTdwTFRrS1FRTWxJV0FMVEtvSzA0TFlQSHlQd0FJZDVjQlFMei9SOEd0cFhLVnVwNXN2ZEJLeTJkQkhoeUlBb3dBZzhHQjgxM3dYU3NwTGRrbm1iU3F6bm9PMmpJRWpIZUxVMllkRyt2Z1MyZnczMElBRUtKUDdEN1hVSm5ONWsycVMzWDUyL3dmRVVMdUdvRXhza2ltM3BhV2xxTTUyVGsyWEU5bENYUW0rckxBWFZaODlYN0NLeC9wTkdaeWQxTkRBRE1mSmZDMDdyZUN3Y3VSVGZJeTJTUVhSUUNPREk0QysxZW4wN2t6VWo4ZFNweFhNQUd3aGROMUhSc1BGd3JXSjNNQWw4SkVNM0NnSXJWTXJTZURaSGo3YUhqY2E3L1VmczdwZEQ2UHJSWkJNd0tHMTdHa2JMZE10V0ZVUHNNQUZ3SkFEdHd5V1phejFUTFY3dmY1V3pTQWhOQzE3dU9LZlJVL05tZWF2OE5CVzRPQXdibzZoOXNqRThER2NmOXZMdnFubENWb0J3Slg1bGZiZHRxZU9mRGlnVmZXclZ1M0RlMFA4dUFtZEg5c09nT2Nqd0F1WVc1MEtRTEk3OGpEL2hqT3g5SnF1MlVxanBIU2g0WHNGZURoV3lsd2ltRlU5UkRBVWdCdlJneUFHR0lzd1RxWnR2dGoweEhnYk9SQ2pUVEhBSllBbG1aSnZNbEFlRE1UMWpGaFpXa2F5TXdVbGpYNXhneGhVV0tJSVlZMEx1UC9BV0NCandONDFHNUFBQUFBQUVsRlRrU3VRbUNDIiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNlNmMxNzQiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+QlVSU1QgSSAvIDA2PC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","b2":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRiMzMxOSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U2YzE3NCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlNmMxNzQiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTZjMTc0IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFzU0FBQUxFZ0hTM1g3OEFBQVVUMGxFUVZSNG5PMmRmMndUWjVySEJ6QXdRQUJEQTRRZlI1T0YzU01FVWt3Y2d4ZXUxbEoxYWJsNmZaa2xXSEdiaTQ1ZTd1aUd0TEJwSU1GTFdBcUxWTFdGcE9TcTIxeU90SnlQSUNjMEtGY2FtalpBT2JGTnhZbXVGcW5iSzBmZ2hIVCtBNTBpTmFMV0pWcS9wMmZ5UHBOblhvK1RHSnpFSWZPaXIyd3hlUHpPKy9IenZNLzd2TU04a21RMnM1bk5iSWxvazdqTU5nNGdUWklrYVhJTTBYOWpBazBDWUpPSnBnd2hFYVRaeHFoTjVySndUWlVrYVhvTVRlWC94b1NYUk1DbWM4MlFKR2tXVVFvUkhKTzVwdkhQZ1JXYXJuTVUzYUtGV0JmQ21zMDFWNUtrK1Z4UGNGa2xTWnJEQlJCbkRnTFFkS0VKQklhYXdnZDdtbUJkVnE0RlZMSXM2MFNPcFJDQWFLM1VqWm9BRXdqTVFvRE40QU1Qc0JaeUxhUFFmcGIzTTRmUDU5c3Z5M0l1QWZla29Oa0c4RVNBWm9zVEdFYUpGZ0ZhQ25lSGN3bXdIM0Nwd0JwT045UjE5M1RmWm96MU5UYzNmK3Z6K1hZQVFBTndxWklrelJNQW92czBnNWc0clV3TVBLaGJSR2dMSkVsYVRLR2xMVXV6ZS9JOGxRQ3N1NmViZ1FBY3FybTUrWk10bTdia0xVeGRtRW5BTFpVa2FSRUhpSFBrakJnQVRmYzVCRENFaHU1TG04ZGtpL3lFVGlseXVwd2l1M3lGdnFLbUQ1c3VoL3ZDaklyMTZmK0VlOE4zVzFwYmptYWtaMnpOU00vSWxDelNRcDBHckE4QlR1WENkYUFad1BBbVpqZkUwRjRYZElqZ2ZJVStGd0Jqak4wQjh3cjNoU05VQS9iV0x3MXFiL2p1cmxkMkhaVXNra01BdDRTNzMzbGNzM2owaVFBdEU5MzZ4UFRVRkNHOFQrR2h1NVc0eGVVRVdrNzlxZnIzRUJnMkNxM2xmRXVrZkY4NWE3L1lIZzJPSzlnVS9DVGZtKy9WQVBhN1Q0U0hBT2NZQUVSNDhEcGhtaEV3R2kzTzRRT1d5b0gxUTVQbFZRQk15VlBLUS9kRDM0VHVoLzZQUWtOd0FHelgzKzFpR2NzeW1NMXVVd1VBamNDaExRYWJnditvQXBTa1ZXVCtXMExtUHdTSTZ6KzBQa3lqVGJoNWpBTER4VE5WT2twUmxLTE9xNTFYV0IvN0hoVU9oeG5xd2tjWFdFbHBDWFA5eE1VeTEyU3FzcTJ4YVZMeUZOWjZ2cFdGZThJRGdsbHZRSGNhenpRZTh1WjdYYkpGVGdlUmhUd0s0YzBjWlBudzJMaFFvNno5TlA3THhVQUE1N0xWZ2dDWUt4QUlOSVRENFR0UmMxYTRIMXJaTDh1WWJaME5ZRVdvYkd0c09nSE0wbGRMQndBS0ZzalBkOGViN3owa1cyU1hBVGdVd3NOa3dHTzEvaHRzUFNhVEJiU1Z1Nk9sRkpyTDVYbzJFQWdjZ29GRVFDSzRDeDlkVUlHaGhnTU9CUURiTDdVYmdWUFZlS2J4c3R2dGZrMlNKQnNCdG9TTFd1QXNBZDZVOFF3d1ZsNVI1cjlVT284dEpmT0tDcXlxcXVwWEhaYzZ2cUlEU2NGMS9uc244K1g3ZE5EaUJRZmE4dXdXVm5XNHloQWNLQlFLM2ErcnF6dm5kcnYvaW9QQ2hUN0N3enpvTEpMRUZ1ZS9jZUUrUlplSVVaZ3NaT3ZWWDY0c3kxUS9WdktVZ212WHJyVnB3WVl3a0RlK3VzR0tpNHMxVU5uWjJYbzlsUjBaUW93S3o3TjkrM1pXZjZvZWxnLzRwLzlId3RzMy8vbk4zYmVQdjMzU21tTGRaRTJ4TGtWeGlIT0VCRGJ1UUJpdEFaTzJHYzFqQ0cwdWNUVTZjTjRDcjY4eDJQaFBqTEdRTGtvazBFcExTMkdRSTFUWjBlRGlrbUN4a2ZLeWN0YmVOckI4TUloYU93cGZMUHdWQWlRV2lMSUs4S1luT3p5amFKRUNBN2V5MEFEY2o3MEZYbis0TC94ZjRiN3duNklHS2h4bXJhMnRLclRNVlprakRZNmhOSURSNEhEOUJ3QmZNZ0MzaUxqUEZINzlkQ00zS2ZiL2pPYXhhY0k4aHNCZ0xmWm5CRnBtU1hGSldXT3dVUVdHb29OMDdkbzFEUmhxdE1EWnVONCsvamE0eVNod1hGMjE3OVcrYjF0dmU0R0FvL25QSi9pUEZsTjJOUDg1SnVremNic0Y5OGhtY0dDNEJrdmxGNkJKbmlWbitRcDlmOS8wWWROVnh0amRjRGo4SnlvWW5QYjJkbFplWGo3Y09Zd2xWTUwzUVFCVC9Fb3grK0RNQjVHdWUxMlJLQlBzWTJDWjkxNHZlNzNhdHM3MkY1SkZXcXhUL3hpa0N2REdaUDAzMVA0WVFrUEwwcUM1M2U2TnpSODJCd0JZck9BRGdRMFNmSXlzc3FQQm9RQmd4NldPS0hDb1Q5bysrVUxab1ZSS0ZzbHBBQTRsN3YrSjk4R01DTHpCOXNkU2hIVU9odmNxc0xxNnVnT2hVT2kyMFJ3R2FqbmZ3bmI5WWxlVXEwb21jSmxyTXBsenN6UGlQK2lQYUFDams5aDlnYk9CZG1XSFVxQUNsS1EvNXhMaFVZQkc4Q2FOQkxScFpMc0ZyUXlnTGFick1hdlZ1czd0ZGhlRVFxSFBRcUVRckltaVBBMEN5MWlab1dvOGdITnlBVUFqY1BnbmNEWlE1OXpzZEF2d2xncWJ0eWtqQVJDREQycGhkSDlzcml6TDg2bTB2T0xQbGFKQVkrQXk2MlAvSzE0Y254ZlV5TTI1MGNteTEyWVBhS1RCUFBYSVlDTlVlMHIzc0pZUFcxaDNkN2NxY2Y4UGRpK0tpNHNQcDZXbFBaT1dscmJTd0hYaTFJSjNvWW1idHdtQmh1c1MvTEpGSWpqbDU0b3IwQmhvSUJ1WlVRSmdta1d0elk3b05OWmdub3JQSWpHQmpRQ2pycGUzMXRiV0s4WEZ4VHNsU2NvVndJR1htay9HVkV5ZlRYNlVNSDhhTjJjYWZFREE4U1NCdHQ3bjg5VkNobDNZZ2RiVTluR2JEdHJqQk03RzVhLzBzNDcyanBnTCtJYUdoazg5SG8rWGdFdm44QmJ5Y1owdHdJdkw4cWkxaVFsaERacGtrVlp5WUs4M056ZC9yY1lhMGJjT3FNRDI3TjNUdjgwaXptRnJzeVB1Rjl5UjQrOGNqeHg1NDBqa044ZCt3NUpaUjQ0Y1llKzg4dzV6dTkyRzRNRDFnd0NnRVRqdVVtODNORFRVZVR5ZVhMSnR0WmhZSDRVM2Riand4R3krVEFRblRrTXBpdUw3NFAwUHpqUEdlalRSZWV4aWV3OWN3QkNMM0VobFphVzZQdXJ0N1kxZUp5Vlo2K1Y5aEQ3VEJJRFJ0ZmtLZkt6OTAranNDN2JPTHpwdkZlMHM4bHRUclU1cnFqVU5SSlpXS1BGMmlaaU43a3hQTndLbktJb3pFQWpVaDhQaHJxamU0RHkycjd4LzkxbklkQmhkNFA1OSs5V1BQbmp3QUFZbXFmWGd3UU8xcjlEbldEOUVuV0QzZlgvNW9BQmJ6cmQwY0lCRzRLWVAxK3FvdFZGd2kxZXNYTEZhVVJRL0FOTzJXWVFHOTNkbzBJWUpyckt5RW4vTkxObGJMKzhqOUhtNDRMVGJKL2FYZzVYRlBIZkwrWmI2clQvZCtvd0FqdTYwRDJwMUNBNERFZzFjU1duSnI2UDJ4M2o3L1ZlL1oyVjd5d2FBbWVBaUlqZ1F1TSthNnBxWUFMKysrZlVmSlVuNmtaQ05vbFkzSkxqcEhCenVVRnVQdm5IMEg4UXZ1bkg5QnZ2dGU3L1ZKbWNEZnoreExXNmQ4ZHhlK0ZJaHUvRHhCYnBnVjRPNTBMM1FmUWo0WkZsT0JmRmdFT2U2bU50Q05EQ2hrZVFLa0FpdTdkTTJWdnczeGZySWFvaHMrd1FBeDRZS3hxaDB1Kyt4d1dGeWVraHdVNGNEcnJhdU5pb2NOc0haNGdJSHQwNE1BVzdldzREREcxSk5jR01MYmphWjV3WUZoNEVKM2tXc0prbjlCLzF3NTdEV2F0K3JaVm1yc3g3MkFqVHRLOStubnUrNzc3NWozMy8vdlU3eHVzL2UzdDZvY3lUeVhOQkhhTkRuUndVSHVjNXR6MjdUMzV6VUQyNmpMTXRMUVh3ek5vVmtVbUtDczhRQkxwSzFPa3Vjak9QV2V0djZTSzQ5VjZlTkd6YXF4MTU3OWJWaExjNTcrZkYzYTk1VlArZmM2TlRPQmUvaDcrQllQT2VDNzRiUFFWL0Uva0dmSC9XNnh6MDRJOWx6N09ycjdwTGRjUTMyaVJNbjFNL0I0T0s1OEQwY2krZGM4TjIwTDRsV25PQmc2akxCc2NjVTNGUmljWmliWEIxbGNYVzFrYXkxZ3NYWkVpTzczYTYrN3Q3OUVCWm5zMFZ5YzNPMWMrSDd1QzF1OTI1ZFh4SWlBZDYyNThjT25ENVNzdGxZSW1TMzI5WFhrcElTSE16Qnhwcmg4Uk1uVHFpZnk4M04xYzZGNytGWVBPZUM3Nlo5U1lpRXhia0pydGNFWjFwY3IybHhwcXUwbWE3U25PTWtNemhoWm5CaVJwWE1qQ3JONVFBYnJYVWNNeTNPTmk0dHpnUm5NOEdabVpQd0tGbGNmVjA5M21NeVlQN3JFeU43cmwxOWpUdFhXWDFDL1Z5dUkxYzdGNzZIWTNIbktrbGZFaUo5N25KTXdla1RwK3R0TEJHeTU5clYxNUxkY2VZcXEwK29uOHQxNUdybnd2ZHdMSjV6d1hmVHZpUkVRdExaQk5kcmdqTXRydGUwT05OVnJqZGRwVG5IU1dad3dzemd4SXdxMmJpTUtyT3lzK0EvTmd6SXZIV0JEVEVHdXZ0UGtnbWNlYk9RYmZnM0Rwbmdlc2ZKWFY3SjRpcXpiZGw2aXpOVFhwRjQwbDlqQms3TVQrYms1Q1JFRG9kRGZTMHRMWTNMU3FxcnE5WFBiZGl3UVRzWHZvZGo4WndMdnB2MkpSRktKbkJNQU1jU0lZZkRvYjdDMC9QNFlBNDIxZ3lQVjFkWHE1L2JzR0dEZGk1OEQ4ZmlPUmQ4TisxTElpU0FHN3Nrc3drdXh3Um5XbHpZdExnTnBxczBYYVhEbk9QTTRNUm1CaWY2WmthVlpsVEp6T1dBdVk1alE2emp4bmdCVGxKZVp1WWtaL0RNaVpDUU44SDFqcE9VMXdpQ3cwSjhNMGdSV2NPbkx2QWtzODdpSUpNZXJ5QjdENE5MdFduVEp2WFkzcjE3MVVIczYrc2IxbUNmUEhsUy9kem16WnUxYzhGNytEczROaHh3K0YzdzNmQTU2SXZZUCtqencxenJNTUU1WkZsT0F4Rnd3MzZ5VUR6Z05NSC9sNDVYRlJVVjZ2bDZlbnAwRDRPQkM0bjNvVEo5ZlgzcTU4UUh5OERmd2JGNEdueTNlQzdvSXpUbzg4TmM2MmlCbTAwS29vOFlPTC9mcncxVXNyZGUza2ZvOHlpQnM0NEl1S3pzTEJPY1BYbkE0Zk1xOGVsNWFzR2ZBeFVIVGxKd04vOXdFd29vNkNRK1dIT2lXNXhOZkpZWEJXZTNSWTYrY1ZUM3BQaXVPMTMzWll1OFhyYklxYURoUHE5eTBBZU5pdUNnUWFrUy8wSC9ZT0RFQ2ZweEJ4ZlJCU1BSNEZTVjdTdGpGeTVlaUtwVFlBQnVkcnpnNlBPOFZQa3IvYitPZFVFSTBBUm5IeEljQUl0VlVLUHJUdGQvQ09CbXhmdG9YM3lZdGdZdWMxWG1EL3lWL3ZLYmY3ajV4MWdBendYUE1kK0xQdFBpN0hwd3p6Ly92UHJEcHRCRWNPZUM1ODU0M0o0OGhNYkI0WlBRcHd3SEhCYUxvT1ZZNXZMSmN1MjJiZHUyMWRiV0h1MjYwM1hMQ0Y3bmw1MnM1bVFOOHhXcUFQVnJGNE01RUIvdE81NGVYMTlaV1luQmhxaW82NldQcnpkNkdIbHpVM083eit2YkI1Ykd3MzhxZWJpRjRtbUFndEVsWGRPQjlhMUZnQzB0TFpkaldWL25sNTNmZ1M4M3VEaWRSZnI5L3ZGVU1JTFJPYzZ4MGFFVHZiYXk4cktvZWdNQ3VEc0lUTGJJVmhBdjFUS1BQNTAzcm9JUkZKNVlJMjR1Y1owcVBLdlZtbDVVVkZRVUN5QzRBM0FQc1FBQ09FVlJJalUxTlpGang0NUYzbnp6VFpiTU9uYnNHS3VwcVdHS29rU0JvOWVsUHVIY29DNERBb09DOUZDWW5rTGo0Q2cwckRjd3BKczBzanBhUnBNV1hMY2lPQzVYVVZIUm9TKysvT0ttQ0E0RkFPRzUrL0ZHbmNrc0J3RzI1U2RiVkN0RGFBYmdlZ0tCd0dWRlVZcXdwZzZGeHNGUmFCaEp4bFhKVVlTSEQ5aEd0d2xLSTBWOSt1dkc1U25Pd09sQWZiZ256RlFaRkdBSE4wT1dEN281d1pIcllNa2ttK0Foc09nUkNnc0NsdTR0WmEwZnQ4WXNROWJjM056aDgvbjhhV2xwTm1ITTBtZ2NFYU1JWU53RkFNVUNTVWF1Y3o2Zis1YVJxa3hPSlUveEJVNEhPc0F0aU9CQUhaOTJxQURGZ1JsdjRFbzVzSmoxOGhqckFtQ3lMRHQ1Y0lmQWx2QnhteThVL3NPaTd4VFlRMWR0cEFDbkNmQm1FWGlMQlRrVlJka1pEb2V2aU9CUUxmL1d3dmFVN1JtWDRQd0gvR0o1YVhwdC94MDhHL3hYbjgvbncvUVZCNGZBakNvMTBwcHhDU3MxYlRUdjBTTHRDRkNFdDFKUmxHY0NnY0Joc0Q0UlhIZFB0eW9FbU5UZ2JEWU5XTWRuL2NWdGpjQUJzUHdkK1g4cFdhUzFGQm9IdDBCd2l6aU9VMGF5TmppdDVDZ1dCcHlCZFZPNU5IQW8yenJiczhHbTRDbHdINXJ6RjBBZVBuZzRzbVh6Rm9ZYUt2ZnBTREFvcDkycEY3R3dpdjBWN09yblY4Vml0bFNYWGk1K3VTSWpJMk0xTDJLN2xOYmI0OElVMXFpV2s0NEZjSW9Ba001L3FYeitBNjJVTE5MeWZHLytYd2ViZ3BlTXdFRzdjdWtLQUl3RlRoZUZPa1llbkZxM29LMnR6ZERWYzJCZDNnSnZsU3pMVDhNdEhnVGFVbUVlbXpsSUFmZFJiUlFnUnA2MG9QdGNVZ3UwSDU1RldvN0s5K1pYZGJSM2RCcEZZUWl3OU5YU01RVlhzYjhpWWhSY2NmMVBZN0R4bExmQSs3UXN5OHRCQXJRVUFneWhQWExWNFVUQ0V3R0tBVXlLQnBDQUF6azNPbDMrU245TlIzdkhQYU9hb3FGN0laZ3pOSUNqQmE3MGxWS281V2E0bkFGZC9menF4OXZjMjNZZ01BRWNYck5ZNDV0V1hoeHh0empjUmlkVmNlRStpL3QyK1BVdEYvUkRrRDNIN3FtdnEvK1hxS3JHdk4zNjloYXJmYmNXQmpWQ1pSTmNhVTV1enFDS2loTDErNG1SbHd0Zlp0ZC9kMzNBRmVKNmxLdWpvK05HVlZYVlFaZkx0WmJuRXNYcndjd0h0VEs2a0U0YVlFYU5BcHpLTzQ4QTBYMDhRZkp5UDBRVnZsaFlGR3dLWGhiQllXdTcyTVlxOWxWb2xtRUFMaktZQmdQWGRyRXRFaldIRFVDN0V6Z2RhSEM1WE05aHVvOWZ3eEpTQ2hyRGUxbW81VTJ6SDBrTGpUWUtEd0ZpWFRxODBIa1VualhGbW01TnNib0tYeXc4Rk80TFIrVS9FV2diQnhpMWdIYzRJb1BKQ0Z6RmdRcHdnekNYR1lGVGdTbDVpa3N0b2EySGhxTEFLTFRKNHcwWWJkUjFJa0JhV0hBZUZRZUhjdFcrVzN2ODFyZTN0T1dEdUc2cVAxWFB0bnUzeHcxdTYzTmIxWnF1WUdVSVRRUjMvWGZYMjVVOE5hLzRKSkc0N1lKem1Xd1EyaWUxVzN5WTdBdk5mZUtGSXp4ZDdsT1NwR3lQeC9OQ1EwUERtZTd1N250UkMxN0cyTFZyMTloYmI3M0ZsRHdsS3ZjcHpvbVpxekxabmxmM3NMYVAyaEJRaENvVUNyRlFLSFRiN1haWFNwTGtFS0JSY0poMEVOM2lZd0ZNYkdMMFNSZndNem5BT2VUT01saENaS004SHM4dkdzODJYaklLWGhEZ25sL3UwYnRDSWJ3bndJekFkZFhWMWRXNTNXNHZoN2FBdzhLTUJ3WWVzMGlhYXR6T1k0OEswR0lBY0E0ZkpOeTR0U0k4MlNJLzdkM2hyWUpGcjFIdzB0M2REZlcwTllBSXpML2ZyeWEyb3hiOEhGcndiUEQ5L0IzNXp4QmdxRFFDYkk1QlhuRkNBQnRzL1ljQThlNHlCRWozL3dEY2NwQjNoL2ZweHJPTmtENExpZUJRQUZBRGhrMEFGendidkp5L0kzK25aRkd6T2lzRmFBc0lNTkV0UGpiejJNTTJNWFdHLzFzSUFXTDBTZDNuTXBEVmFsM2o4L3E4elUzTm56SEdiaHVCTWJKSXJxNkdob2FER2VrWlRwcFA1UXZvVlBKandidXN4T3o5bUdjK2txbE5GdTZteGdCbUpsbkFROTV2RVllWElWdmtCYkpGZG1nQWh3WUh3UDdaNC9GczF2S24vUXZuUlZ3SWJQWkVuY2NTNFVMUittUUI0SHdjYUE0TzVmQVYrQTZ4UGphd2ZUVFE3cmFjYnpudDhYaGVvbFpMb0JrQm8vUFlpR3kzUEc3TktIMUdBYzVHZ0FLNEJiSXNwL3NLZks3bVlIT0RDcEF4bU9zK0w5cFo5TGZXVk91UEJHakxDRENjVjZjSmUyUW1zQVR1LzAwbi95bGxIdG1Cb0puNXBjN056dWRLWGlsNWZjV0tGUnZJL3FBSWJrejN4eVl5d0prRTREenVSdWNUZ09LT1BPNlAwZlZZVW0yM1BJNXRxT1hEYlA2SzhPaXRGSFNKWVpUMU1JR05BcnhKTVFCU2lMR0U4MlRTN285TlJJQlRpUXMxMGpRRFdDYXdKRnZFV3d4RU56TnhIak90TEVrRG1jbW1aWTIvTnNtMEtMT1p6V3hTUXRyL0EvNU5SbCsrU0NjZ0FBQUFBRWxGVGtTdVFtQ0MiIHg9IjE4MCIgeT0iMjcyIiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjI0MCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCIvPgo8dGV4dCB4PSIzMDAiIHk9IjYzNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U2YzE3NCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIGxldHRlci1zcGFjaW5nPSI1Ij5CVVJTVCBJSSAvIDA3PC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","b3":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRiMzMxOSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2U2YzE3NCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlNmMxNzQiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTZjMTc0IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTZjMTc0IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2U2YzE3NCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFzU0FBQUxFZ0hTM1g3OEFBQVVoVWxFUVZSNG5PMmRmMnhUVjViSEgyRGdBUUVNRFJCK0xFMEdacFlRU092OEFnOXNyYUhxMGpMajhlUU53Y29MYWJxMGJtQlF1c3lrNFpjSHA3UXdxQU9xaG1tMnM4Mm1wQ1V1UVk0aFRMWTBOSzJCc21LYWlvcU9oaFYweXhKWUlhMy9RS3RJR3dtcjhZN3Y2cjdjODNMZTliTmpRMEtjNUYzMGxhUEV2dmE5SDU5N3p6bjM4WTRnR00xb1JqUGFZTFJ4VEVZYkFaREdDWUl3UG9id2N3eWdLUUJzUE5LRUFjU0ROTm93dGZGTUpxYUpnaUJNanFHSjdEa0d2QlFDTnBscGlpQUkwNURTa09qZlJLWko3SFhVQ28ybDh4RXVpeVprWFFCck90Tk1RUkJtTXozR1pCWUVZUVlUaFRnMURrQmpDUjFFWUtBSmJMSW5jZFpsWnBxREpZcWlSdWh2YVFnZ1dDdGVSZzJBZ3dqTWhJQk5ZUk5QWWMxbFdvU2gvYlQ0cDBXeUxPOFNSYkVRZ1h1YzAzUWRlRHhBb3lVSkRMeEVFd2N0alMySE14R3c3ekVwd0JxUE45WjM5M1RmSW9TRS9YNy90N0lzYjZJQWRjQ2xDNEl3aXdNSXk2Zmh4Q1JwWmJ6amdaZEZnRFpIRUlUNUdGckdvb3dDUjdGakR3WFczZE5OcUNnNGtOL3YvMlRkbW5YRmM5UG5aaU53Q3dWQm1NY0F3aDQ1SlFaQVkva2NBQmhBZytWTDNjZEVrL2lZUm1saXBwZ20ydVJ5dWFMbGRNdUZVRGhFc0VoWSt5L1VHN3JUMnRaNklDc3phMzFXWmxhMllCTG1hdFJ2ZlFCd0loUEVnWVlEd3hxZjNlQmRlNDNUd1lPVHkyVWJCVVlJdVUzTkt4UU9SYkQ2N2ExUEt0VGUwSjJ0MjdZZUVFeENFUWR1QVZ0K1p6Rk5ZOTRuQURTTmRldmowMU1UT1BjK2pibnVaclFzTGtiUThodU9OYndEd0tCaGFLMW5XaU0xTzJ0SXg3bU9hSEJNdmhiZkp5WE9FcWNLc0cvNUJIZ0FjSVlPUUlCSEg4ZE0wd09HdmNVWmJNTFNHYkErYUtLNGpBS1RpcVdhNEwzZ044Rjd3ZTh3TkFCSGdXMTllU3ZKV3BSRkxBVVdSUlNnSGppd1JWK0w3NThWZ0lLd0RPMS9DOUQrQndBaC9nUHJnelRhbU52SE1EQUluckV5UVpJa1ZYUmU2cnhJd3VRK0tCUUtFZERaajg2UzdWWGJpZTFITnBLOUlsdVJaWVZGbFZRc2tiWXpiU1RVRStvWDNmWDZkYnY1UkhPdHM4UnBFMDFpSmhVSzVFRUFiMnFjOEdIVUxLRjZXZnRKN0pzTGpnRHNaY3M1VVdBMnI5ZmJHQXFGYmtmdFdhRSthTlcvcWlhV0p5MFVWZ1RMc3NLaUVZVlo5VXBWUDBET0FsbC90NTBsemxyUkpOcDB3SUVBSGlRRFJsWDhGeThlRTFFQWJXYkwwVUlNeldhelBlUDFlbXZwUkFJZ0h0elpqODRxd0VDSmdBTlJnQjNuTy9UQUtXbyswWHpCYnJmL295QUlGZ1JzQVJPMndHa2N2QWtqR1dDc3ZLTEl2cWw0SDF1STloVUZtTWZqK1hYZ2ZPQnJQSkVZWE9lL2RSSzVSTlpBU3hZYzFicG4xaEhQZm84dU9LcGdNSGl2dnI3K2xOMXUveGtEQllFK3dJTTg2RFNVeE9iM3Z4R3hmUEpMSW5oaElwZXRWNzY1b2loaS9WQXFsa292WDc3Y3Jqb2IzRVJlL2ZvcWNibGNLcWpjM0Z5dG5zaU5EQ0NDQmYxczNMaVJOQnhyb09FRC9PdjdrckQyelg5OGMrZklXMGZlTnFlWjE1alR6QXRCRE9JTUxvRU5KeEI2TVdES05yMTlES0ROUkV1TkJweXoxQ2szKzVyL2hSQVMxSGlKQ0ZwVlZSV2Q1QWhXYmpTNHBNUlpiS1NtdW9aMHRQZUhEenBlYTZDOHJQelhBQkJaSU1qTXdadWM2dkQwdkVVTWpDNHJjM1hBL2RCWjZuU0h3cUgvRElWRGY0MmFxRkNJdExXMUtkQ3lsMlVQTlRnQ1VnRkdnNFA0andMY3JBTnVIbG8rMDlqNDhVRnVTcHovNmUxams3aDlESURSV094dkVMVHM3YTd0MWMyK1pnVVlDRS9TNWN1WFZXQ2dSd1hPd25Ua3JTTjBtWXdDeDlSVjkwN2QrNVk4eTA4UU9Kei9mSXg5YVNGbGgvT2Z3NUkrNDQ5YjRJeHNDZ01HTVZnNkc0QXFjWnFZSTVmTGxTMm5XeTRSUXU2RVFxRy9ZdEhKNmVqb0lEVTFOWW51WVdSUXhiMGZkV0JjMjF6a2d4TWZSTHJ1ZGtXaVREQk1xR1hlZmJYNjFkOVpuclQ4bldBUzVtdlVOd2ZwSEx4aGlmOEdPaDhEYUdCWktqUzczYjdhZjlydnBjQmlPUjhBTEk3ek1iVEtqUVlIb2dBRDV3TlI0RUNmdEgveWhiUkoyaU9ZQktzT09CQi8vc2RmQnpNazhPS2RqNlZ4Y1E2NDl3cXcrdnI2dmNGZzhKYmVIa2JWZXFhVmJQM0YxcWlsS3BYQVphL0lKdGExMW9oN256dWlBb3hPWW9lOUo3MGQwaWFwVkFFb0NIL0x4TVBEQVBYZ2pSc0thSlBRY1F0WUdZVTJIOGRqWnJQNVNidmRYaG9NQmo4TEJvTTBKb3BhYVFCWTF0SXNSU01CbkpXSkF0UURCLys4SjczMTFyVldPd2R2SVhkNG16WVVBTUg1d0JhR3o4ZG1pcUk0RzB2TksvNWNxdkEyZXkrUU1Qa2ZmbkJzWDFBOE4rdHFLOGxkbWR1dm9RYnp4RU9EaldEdHFOcEJXaysza3U3dWJrWDgrUjg5dlhDNVhQc3pNaktlenNqSVdLcXpkTUxXQWxlaDhZZTNnd0lONGhKNHMzazhPT25ua3MzYjdHMUVCNWxSb3NCVWkxcVpHOUZvdU1FOGtaeEZRZ0liQUVhTmw3VzJ0cmFMTHBkcml5QUloUnc0dWtyTlJuUEtwOC9HUDR5YlA0bVpNM1krcU1QeE9JS1dKOHR5SGMyd2N5ZlFxdG8vYnRkQUcwM2dMRXp1UFc0UzZBakVET0FiR3hzL2RUZ2NUZ1F1azhHYnkrWjFPZ2N2S2N2RDFzWW5oRlZvZ2tsWXlvQzk2dmY3cnl1K0JwZHRqNFFqNU1hTkd6UmdKYThmZUowYytzMGhqUTRlUEJqUjZEY0hTVXJyb0ZhSERoelM2TWpoSTRyK2VPYVBoUHdmSVpHSU5vSmdTK3F0eHNiR2VvZkRVWWlPcmVZajY4UHdKaVlLajgvbWkwaTA0d3lRSkVueUIrOS9jSVlRMHFNSzcyUG5PbnJlYTNoUCtjQzl2YjFrTExWZU50NnZ2dm9xNW5NNnYraThXYkdsd20xT04xdk42ZVlNS2hSYWdmakxKV0kyZkRJOVdRK2NKRWxXcjlmYkVBcUZ1cUkrRGV4ak8ydVVrMmZYU3k3bEszZi8vdjFJYjI4dkZSbmxpbERSOGRKeHV5cGRwR1pYRGVuNE5EcDlCcTMxVEd1QUFkUUROemxScThQV2hzSE5YN0oweVhKSmt0d1VtSHJNd2pWNmZRZEFvNnA4dVZJWkFCME1HVU90bDQyM2NsdGwvK1VUdTJxb2xjVjhUZXVaMW9iMWY3LythUTRjUG1tUGEzVUFEaHdTRmR6MnF1MnZSWjJQc2ZibnIvOU1xbjlaclg1SUExeHZGRGdxdVZRbVIzOTNOQ2JBNjlldTN4QUU0UWRjTmdwYjNZRGdKak53Y0VKdFB2RDZnWC9pMytqcWxhdmszWGZlVmIwcXhkTkNYdU9ZdDdpWEszV1QxK1dieThuWmo4L2lnRjF4NW9KM2cvZW93eWVLWWpvVmN3WmhyNHQ1TElRZEUreEpMcUhpd2JWLzJrNWMvK0RTdXNUY0I2UWZuQzBkWkN5MVhqWmVIWENhMHczTjZYdHNjSkNjSGhEY3hFVEExZFhYUmNVeEJyamt3TkZMSndZQU4rdEJ3TUVGcVFhNDRRVTNIZTF6Y2NHQll3SlhFU3RKVXZjK043MXlXRzExNzlTUm5PVTVjUThpWFMrNWxPZjI5UFRRa0VDajc3Nkx1cDQxYmd1SHcxRjkzR2RLZGltbXo0L1ZGMzJmWkJvZEI5OEhIUzl0ZFB5eHdORmM1NFpuTm1ndlR1b0R0MW9VeFlWVTdEQTJEV1ZTWW9JekpRRXVrck04Ui9NTjBsTmhRYUZHUllWRnl1K2ZMMzllOGJ6QzRYQWtFZGY2d3c4L1ZGNW5YVzFWKzZJLzA5L3RmMjEvUW1FSC9KMCtQMVpmOUgwUzZRcytOeDBIZlIwZEZ6L1dlUE9TOHVCNDVWbnlsTWN5dVN3cGNFMU5UZW9Yd1lLK0ZNb203L0VrQlk0K1AxWmY5SDJTQVVmSGdjZVZxSklFUjdjdUE1eG5sSUtiaUN3T2NwUExveXl1dmk2U3M1S3pPTXZBeXN2TFV4N0x5aDdBNGl5V1NHRmhvZG9YL1B4QUZoZWpyNlRCbFpWcHhoVlhITHdOencwZk9LMm5aTEdRZ1pTWGw2YzhscFdWd1FURW14L1Y4V2hxYWxKZVYxaFlxUFlGUDNzOEhzMXpCK3FMUGo5V1gvUjlFdWtMUGpjZEJ4NVhYR25CRVFPY3h3Qm5XRnlUWVhIR1Vta3hsa3BqanhNTTU0UVl6b25oVlJMRHF6VENBZktvNGpoaVdCd1prUlpuZ0NNR09DTnpFbnBFRnRkUTN3RFhtUFNiZjk3QXlzdlBVeDZUemxWNm01VFhGUllWcW4zQno1N2FKSE9WdFo2WWZkSDNTVHBYaWNZVlY5cmM1YkNDMHlaTzh5eGtJT1hsNXltUFNlY3F2VTNLNndxTEN0Vys0R2RQYlpJcHIxcFB6TDdvK3lTZHEwVGppaXN1Nld5QXF6WEFHUmJuTlN6T1dDcnpqS1hTMk9NRXd6a2hobk5pZUpWa1JIcVZPYms1RVV1QnBWL0dwUXRrZ0RuUVhIK1NTdUNNaTRVc2ljMkRBYzR5Z3E3eVNwV2xNdGVTcTdVNEkrVVZTV1FPSVAwMWJPRDQvR1IrZnY2QUtpZ29VQjQzYjk2Y1ZLN1M2L1VxcjF1MWFwWGFGL3hjVzF1YmxNWFI1OGZxaTc1UE1oWkh4NEhIRlUrcEJJNXc0TWhBS2lnb1VCNDNiOTRNRXhCdmZ0U2NvZGZyVlY2M2F0VXF0Uy80dWJhMlZ2UGNnZnFpejQvVkYzMmZSUHFDejAzSGdjY1ZUeHk0NFVzeUcrQ0lBYzZ3dUpCaGNiR2FzVlFhU3lVeDlqakRPU0dHYzlKcmVKV0dWOWxyaEFOR0hKZXZHOGNOY3dDT1VsNUc1aVEvZnVhRVM4Z2I0R3BIU01wckNNRkJJYjRwcUlpczdsMFhXSkpaWTNIMHcvT2lFNEpsdFZxVjM3L3d3Z3NKNVNyaDd5ZE9uRkJldDNidFdyV3ZOV3ZXS0w5NzQ0MDNrZ0pIbjA5ZlIxOFBmZEYrNmUvbyt5VHp1ZWc0Nk92b3VQaXg4bk9SSUxnaVVSUXpxQkM0aE84c2xBdzRWVFJmaDFWWldUbW9ONmloZytQN0NZVkNEM1NEbWxoOURlWU5hdWo0OFh3OEtuRFRVVUgwQndLM2JkczJkZExIVWd1ejhkTHhQeVE0ODVDQXk4bk5NY0NsRURpNFh5WGNQVThwK0xOMzk5NjM4WWU3OXBkcnRJQ0NSdnlOUnNlNnhWWHlOMkhENEFvc2tRT3ZIOURjS2I3cmR0YzkwU1RtaVNZeG5TclIrMVhHdmRFb0Q0NDJXcXJFdmM4ZEQxeENHLzFvYTJFMlhoMXdpcXAzVnBPejU4NUcxU25RQVRjOVdYRDRmbDZLM0h2Y3I4WDZvQURRQURjd09Bb3NWa0dOcnR0ZFgzSGdwaVY3YTErNG1iWUtMbnRaOXZmY2U5dzExLzV5N1FhSjBVNzVUaEc1VERZc0xxd0Y5OXh6enlsZmJBeU5CM2ZLZCtxRXcrNG9CbWdNSE53SmZVSWk0S0JZQkM3SE1wTnRsaXMzYk5pd29hNnU3a0RYN2E2YmV2QTZ2K3drUjk4K1N1UnltZDYrM2JoOS9hNysyOWZyM1l6YzMrTHZrSjN5VG1wcHpQM0hFaE10Rkk4ZEZQQXVjVXhIclc4bEFHeHRiYjBReS9vNnYrejgzeis4K3dmbDU5N3dHTHNuYzFpL1lBUUg3allBRTAyaW1ZcVZhcG5GN3M2YlZNRUlESSt2RVRjVExaMEtQTFBabkZsUlVWRVJDeUJkRHE1L2M1MzRUL3ZKb1RjUFJlbk5OOStNY0NJalNiODkvRnRWZUZ6WC92MmFFdVR6SlZvQUdDMUlUd3ZUWTJnTUhJWUc5UVlHWENiMXJBNlgwY1FGMTgwQWpzbFdVVkZSKzhXWFgxemp3WUhvK2s3dnU4OEY3SHhhaUl3a0ZhMHVVc2V5N2tmclNIVk5kZDl0NmZVTGF2UjR2ZDRMa2lSVlFFMGRESTJCdzlEQWsweXFraU1QRDI2d0Rjc21WUVlxNnROWE42NVlzbnFQZXh0Q1BTR2lTS2NBdTl1dENSODBjVTFSWVJGSkpWbTQ4SWJXdThPQ2dvQlZ2NndpYlIrM3hTeEQ1dmY3QTdJc3V6TXlNaXpjbkdWZ1B5SkdFY0NrQ3dEeUJaTDBsczdaYk85YmhLb3lXYVZpU2ZZZTl3Ym9zc0NEb3dwOEdsQUE4aE16MHNCVk1XQXg2K1VSMGtXQmlhSm9aYzRkQUZ2QTVtMDJWL2dQaXI1allBOWN0UkVEbk1UQm00Ymd6ZWRrbFNScFN5Z1V1c2lEQTdYK2F5dlpVYjFqUklKejczWHo1YVh4MlA3TGQ5TDNvU3pMTXFTdkdEZ0FwbGVwRWRlTUc3UlMwM3I3SGk3U0RnQjVlRXNsU1hyYTYvWHVwOWJIZyt2dTZWWUVBRk1hbk1XaUFndDgxbGZjVmc4Y0JWYXlxZVRIZ2tsWWlhRXhjSE80WlJIbWNjSlExZ2JIbFJ6NXdvQlRvRzRxa3dvT1pIblM4b3l2eFhlTUxoL3E0cytCM0w5dmYyVGQyblVFeEgvam81eUR3c0VGWlMyd2FvVXNiUGV1M2VUUzU1ZjRZclpZNTE5MHZiZzdLeXRyT1N0aXV4RFgyMk9DRk5ZakxTY2RDK0FFRGlEZS85TFova2UxVkRBSmkwdWNKYy83V256bjljRFJkdkg4UlFvd0ZqaU5GMW8wOU9DVWVnVHQ3ZTI2U3owRDF1VXNkWHBFVVh5S1h1S0JvQzNrOXJHcGNRcTRQOUtHQVlMbmlRdTZ6MFMxUVB2Z21ZVEZvQkpuaVNmUUVlalU4OElBWU5VclZjTUtidmV1M1JFOTU0cnB2NXQ5emNlY3BjNm5SRkZjVE1WQlMwUEFBTnBEVngwZVRIZzhRTjZCU1ZNQkluQlUxdFZXbTN1UCsyaWdJM0JYcnhoczhHNlE3aGtxd0VjRnJtcGJGYTNscGh2T1VGMzYvTkxIRyt3Yk5nRXdEaHlNbWEveGpTc3ZEdm15bUdqRG15b2Z1RTlqYXp2OTlpM205SDJxZ3Z3Q1IwTjlRMU5VVldQV2JuNTdrOVQ5dm81T2FnVEx3aTJsK1lYNWNSWGxKV3JQRXlNdmxyOUlydnpwU3Y5U0NQRW9VeUFRdU9yeGVQYlpiTGFWTEpmSWp3Y3lIOWpLY0NDZE1zRDBHZ1k0a1gxNEFBakx4Mk1vTC9kOVVIbFplWVd2eFhlQkJ3ZXQvVnc3MmIxenQyb1pPdUFpOFJRUFhQdTU5a2pVSHRZUDdiYjN1TGZSWnJNOUMraytOb1lGcUJRMHVQY2lWOHNiWno5U0ZocHVHQjRBaExwME1OQlpHSjQ1elp4cFRqUGJ5c3ZLYTBQaFVGVCtFNEMyTTRCUkFYeFJVU1NlOU1EdDNydWJMb04wTDlNRHB3Q1RpaVdiVWtKYkN3MkVnV0ZvNDBjYU1OencwZ2tBY1dIQldWZ01ITWhXOS91NnQyNStlMU1OSC9pNHFlRllBOW5vM0pnMHVQWFBybGRxdWxJckEyZzh1Q3QvdXRJaEZTdDV4Y2VSK0dNWDJNdEVIZGMrcFpmRkI4bSs0TnduREJ6Z2FYS2ZnaURrT2h5T256UTJOcDdvN3U2K0d4WHdFa0l1WDc1TURoOCtUS1JpS1NyM3llK0oyY3V5eVk1WGRwRDJqOW9CVUFRckdBeVNZREI0eTI2Mzd4RUVvWWlEaHNGQjBvRmZGa2NGTUw3eDNpY080S2N5Z0RQUWxXVTBoTWdGT1J5T1h6U2ZiRDZ2NTd3QXdCMi8ycUZkQ2puM0hnSFRBOWRWWDE5ZmI3ZmJuUXphSEFZTE1oN2dlRXhEYWFvUnU0ODlMRUNURHNBWmJKTGc0TllNOEVTVCtKUnprOU5EZzE0OTU2Vzd1NXZXMDFZQkFqRDNMcmVTMkk0SytCazAzMG5mK3lXYlNwNUd3RUFaQ05nTW5iemltQUFXTC80RGdIQjFHUURFNTM4VTNHSXE1eWJuVTgwbm0ybjZMTWlEQTFHQUtqQm9IRGpmU2QrRmtrMGxXd1NUa3RWWnlrR2JnNER4eStLbzJjY2V0UEdwTS9qZlFnQVF2RSs4ZkM2aU1wdk5LMlNuN1BTMytEOGpoTnpTQTZObmtVeGRqWTJOKzdJeXM2dzRuOG9DNkhUMFpZR3JyUGpzL2JCblBsS3BqZWV1cGdZSFppb0s0R25lYng2RGx5V2F4RG1pU1N4U0FRNE1qZ0o3eitGd3JGWHpwMzJCOHp3bUFEWjlyTzVqZzdHRWd2V0pITURaTU5FTUhLaElMcFZyU1pqMEh4LzF0enV0WjFxUE94eU96ZGhxRVRROVlIZ2ZHNUxqbHRIVzlOSm5HT0IwQU1pQm15T0tZcVpjS3R2OFBuK2pBcEFRdXRkOVhyR2w0aVZ6dXZrSEhMUkZDQmpzcTVPNE16SUQyQ0NlLzAxRy95bGxGanFCd0puNWhkYTExbWUzYjl2KzZwSWxTMWFoODBFZTNMQ2VqNDFsZ0ZNUndGbHNHWjJOQVBJbjhuQStodU94bERwdUdZMXRvUEJoT25zRWVQaFNDaHhpNkdVOURHQ1BBTjY0R0FBeHhGaUNmVEpsejhmR0lzQ0phQW5WMHlRZFdBYXdGQXZpVFRyQ2g1bXdqeGxXbHFLT3pIakRza1plRzJkWWxOR01aalJoVU5yL0EvNUMraXRjbDhCV0FBQUFBRWxGVGtTdVFtQ0MiIHg9IjE4MCIgeT0iMjcyIiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjI0MCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCIvPgo8dGV4dCB4PSIzMDAiIHk9IjYzNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U2YzE3NCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIGxldHRlci1zcGFjaW5nPSI1Ij5CVVJTVCBJSUkgLyAwODwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiNlNmMxNzQiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","elementFire":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzU0MjAxZiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2VlNmQ1ZiIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlZTZkNWYiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZWU2ZDVmIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZWU2ZDVmIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZWU2ZDVmIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZWU2ZDVmIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZWU2ZDVmIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2VlNmQ1ZiIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2VlNmQ1ZiIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFQb0FBQUQ2QUcxZTFKckFBQVc0a2xFUVZSNG5PMmRDNUFjMVhXRy81N3U2ZTRadlZaQ0FvRUlTQVk3Qm9MQ0lyRmlzYzNHRUllbnNrWkdLR3dBcFNBRTJ4UjVHUUpZUmdKRHFweUFiU2lCWXhBV0pMSlZsb1VWazJDbGhBVUNGMlZpWWdjWExreUNMWUZEV1U1aUI4ZFFiTHk3b2p0MWVzNFpuYm02UFRQZE03dmFIVTFYblJxdGRxWm4rMzU5M3JmdkJicEg5K2dlM2FNZGg4UFNQYVlBSkFkQUlVWDBlN3BBSndHd2doSzNnWmdndThkQk9nb3NIa3NSUUpBaVJYNVBGOTRrQWhhd2xBQk1VekpkQ2YwdVpQSDVjNlNGWGRNNWdXYlJVOW9sc0dhd3pBSXdoK1V3bGg0QU0xa0lZcmtPd0s0SmJTTXdFWmNIMnplMHE0ZGxucGJRRVBXNzZRcWdhS3MybzEyQWJRVG1LV0FsSG5pQ2RUakwwUnJhNzhMdEc0SjNZd2ljcHNBZGE4Z01DendUWVBmSUNFeWlSTStBTnAzTjRTd0Y3QjBzQ2JDTjhCOTRIYVhkRWNwalcrRy9QQVR2RWdKb0FUY1h3R3dEb0pqUGJoQ1RVY3ZNd0VPYlJZRTJEOENSR3RwOE9Fc0g0ZDVNd0Y1SEtTWWhjQ0piNGU4NEMrNUZoOE01UVlGYkFPQUlCaWcrc3BRQ3NHcytHd0FUYUdLK3FuNHNCQTR6WkdFSURBekJXNzBWd2E1aGxHTXRHaHpKTU1xdmJrTnd4eUk0NXl5cUFEemNrTmtHd0NLTDVJSGRBSVlQczdwaGh2WTFRWWNKYmdqZUFBR0xVSDRscXNDS3RORC9hVkZRWC8wd3ZEc0E5Qm5namxJQVovTU5FeXFBM3FHdWZXWjV5alhDKytrY3V2Y29zM2lNZ3Jaa0EvelBDVEFGcGdwdEc0TG9CaFRqSFFoczRCTFpBbi9IU3JpckZNQmpGVHdCT05NQ1VPRFI2eUZ6MklEcGFIRW1EOWhjQmliUTNrM0FWc0M5NFNjby9kdGVsRVlzR3BVQSt6QzhlQkdjdUJlRlJBaWdEWnlZMEMwSVBzOEEzNjM4MzFISy93bEF5ZjlFKzZTTWRzajVNUTFNa21jdEMwVld3RjM5TFlSUFJTZ1BpMmdJanlHSXI0VVhENkFRbjhEU3EyUUYzUGhSQkNhOFVTV3ZiRWF3YmhYY0FmYWRDMVVpTHlMd3luWFNoNDR4b2JhcXZjOTNyZ1FDNHN0T05JU0FEV3lDL3hBTmJKclAraGlLQ1p3VFVJaTA5QnBDTUsrRFp3T281WlZWY05kUjBHTUJKeUx3cEJqUVVmbGZ2WHdzVkFsMEQ1dWpCUnJhQUFvZjJBUi9IUTJrTW0wMThoaUNHcTFxQnB3SUFkeFJCK0JtQkx1V3cvMFRBTDBLMkZFc1dnT25HZkRjcVF3d3JhNFk4cDJxL2RnQzVWY1NZR3RSL01STytNOWJmRklpenlLTWgrRFZRTXNLanVRc3VQRmFGRlBoN1VYcFovZkQvK3B5dUI5a1VKTG9DenlwZzA1VFJXelQvMDBKODJtYVJJbkNRcU5hbjl5NVlhMmNzUUx1cGM4Zy9LZTBLUEM3Q09PckZiREZCMHJVUUdyZUwrZTVHRzY4QVg2a2NyNGF6WDRKNGF0M29yaStCODU3ZXVBc0VHR0lNNDBDdG5RZ2JEbmdwRDFzZmt5Z3pWS21wZ2JjS3JoRG0rRnZpRkQrYVVyZWxaZzJVNE1XMitFMUxZYkdIcEErV0h6cUU1ZkQrNFFBVkJvbzBtUEFDeVk3UEZ1MHFJSE5VUW11Qm5mR0tyaHJobEgrMFRES2I5dUNEd29rQ0JwSGllTUpMdGJwZ3czZy92d3ZJSUNYV2NBZG9jem5kTDUrM2NpZEZQMC9teC96RFQ4bXdDZ1grelVGN1lScjRYMXNNNElFbUlnZXBHY1FWb0dwOEQ0SE9DZitUVGpKdnk5Q0lWN1dCRGlSTzFFa00ybTFBRytodkdjOS9JZDdVYmhRZ2RQMXo4UDRwcFdTbmE1L0hwVHltZGx1a1I1WmlZRkpEamFYTDZBcUlYRFNFTHhydGlMNFpvVHlxeHFhZ0tNN25lNzRKbjFZWEU4STJDa003UTU0OFNoSzhTRGM2dThhZlo1dUZ2S3BEOE9QZHFOMFFBbU4vOTdYcmtmeDdsNFUzcWNLQmlKeldUUzhnNUwvTmVxUENUVFJyQ3EwNVhCUDM0cmdpd1FzTGZnUVlIV0NqNmJsRkFaektwejR5eWpHTWFiRnp5Q29hbUV6NTlEYVRnQjMxdkYvTytBL3V3THV6UUQ2TGVCRXpQNmZPUTltWE9EVjY0OU5OL0ljQ2U4VFlQZkQvL2plU24vTTZqTzJJWWlwVEdXYXFsYWh2UitGK0Y4UUpOQmlsT01iVWF6NWZSWndKUDBvUkd0UWpOSUFEcU04dGduKzR4UWRNOEJmWnpIaGFZQTJlTTU0UVBOVnUwVzBiQTdmWWRWOHJBZk9LY3ZoWHJvWHBaMTdVYUtjNklBTEZXQlVWOVMxeFZiQTlUSVVDdkYvakRDQlJ0LzFNNFR4KzVUZnl3dE9oQURhd0lsc2d2OUFQd3JMRFhnTGpPYnQ5UEVBS01HSDFqRGRINXNWQW5PMDZMcmlKdmpVYnZtZkZMK1FtTVgrRnMzaDRoUm9WTFA4SlVvSnRGL3g2N2NSTnUzYjZraU5qLzFUZU1uTloydmNzcnh5TmJ6YjVzTTVlejZjNHkybVUxeUx6RUl6bTdkdGdTWjVpWHpaRVNZNFZWZTBscWdpdzQ5bERUYlN4YWtKUWlLVTRuMG9KY0hJS0lON0ZING1NOW5jalZJUkFaam0veDVGOE5UVjhLNUVaZnFFQmtkV2FvNGFVN044Vm1nbHpQZFpuWFh3UVFISHNRcmFxVVB3N3RWMVJSUGNkaFV0dGhlY1U0VnhieEtFbEJOWVkyeWFSeGpjbDhjUm5NZ2FGT3NHTUJ2aGYyT3cwajRTY0FzWjN1RThyak1NZUprMFQydWJXUkN1UWdOd1BBTzcvaXNJZmhDaC9IKzIyaUlCb3p2U2JMTzBCNXhUTlgxZmdwOEFHbUZ0azhFU2pmdkhDUURYejBJQWJlRFlwTzZteVV5RGNFOVRiYXNqbGZacGVNVm00Wm5WL0ZBSm5YaSt5QXE0UXcraitMVUk1VGVWYUQvMkpsMUFneVEzeWl1bndvbDY0U1N2ajhHUENNNG9TdEUrSTkraS82UGZQWWRRZlM3Lzk5b0tBTFpyb3lKNHZmTFpzd2gvdUJyZW1oNDQvVDF3NXBPbzFFckVuQzZSZXVqT2RHQUR0d0p1L3liNEQxTGxJTzJQVWliUnZOaTRIWElxUjZDbndZbS93ZUUrYVpidGJ5SHRJL1A1QzRSSmVsQTV4NEVSYkp2a2dPdHRWUC9jaHVBSkJtZ0RGelNyZFZyYk5MZ2pqNE56NGdxNGF3aFlXdkNocXg3akJVNURlNklCTkpFeGhrY21tejY3WkFMQmlkQzRVRHVxRHNBSHo0Rjd0Z0ZPZDlycmFwMkFrNENrQ3U1YWVMZW05Y2VlUjFqdFFqZDdJYTFEODZzK3JSNDA3ZWNlZzMvUXdJbjV2QnQrS3NBWEViNEU0RjFHTlVwclhVTndBWU9URG5YUDdTamVaMzRSOWNjK3o0UFJhN2YzYlFTM0g5cVRyR25OUU5QbThnMkU4WVhHVFRDUjRFUXVoNWQwNzFYQ1htM2NVc0FYQW5OSk9CZ1VYNWZhRnRLQmlZNGtqeU14d1ZHMHFKdWE0eXRPVlV1K25oRmFaR2pkRjhkZjY1b0dhM2JmVThCSmNib2h1R0l6NE5ZclRSdHZrVUgrV3k0V2o2QVV2NTBCbXRhNllaVGlENDJ2MWpVTmpxWk9OQUEzT3crNG1aTUIzRkllM004b2FGRkdhS2JXa2FtZFF1Qm1LRDlYRjV3RUpqS0xPQ21TcmtIeGN5YTRreVpJMDI2RWwyakxtSkZjUjduaGxlTmIyTXpMalRIUjRLamdjTDRkM09raHNJQ0VtN0hUVlNVbEZaeVhBVngwVXBzU1dac3M0VVI1Q0c3MFpwSkVKK2JPMnN5TXNwbk01RnkvUUJoOUVHN2JrL0lNeVhzbmdxc001RmtvUlArQk1Cbm8wVFpBaS9aclhYTE81eEZFZlZWb3ptUUdGMDRKY0tJQk94RWs1YXFSTmtLTFdPaWNkTzZ2d0svUjhLa01ycWpBU1czeXhJa0NKd1A0Vi9ER0RWcGt3THNieGVRN2wwNHd2SU1Kem95VVduTGVFdVZkQ2pkK2k0T1FQTUhJYUpOQkRMMUh5bUczd0oySVlLVm1yRG9FbkZNZE9DcWhOVk9Eak9wRWpkUk1iVEpZcVFMODgvR1BORHNQbklUK24wNUMvK3o1Mmo2VXFrM1RwK0hITHlVVmxrb0swZWl6OGg1NnZXNTg0WFVXT0RHUjU2TVEveTlyVEZZVE9jYlF2c3FGZ2Zzekp1d0NqK2FvL1BINHdldE1jSCtmb2VJZldldVErenNVbDhQTmZBTklnayt2TjR3UHZNNEJKOUIrRDI3VnAyVVo3QkZyeTZaeXpoY3ptTXRhemF0TU1ycXAvZkE2QjV6NHRrZHphTnNZbTlVZklZamZ3K2VoRzBITytWazJsMW1ESERxdm1ON2JXSXZiQks4endJbTJyVUFoQ2Yrem1MWjliTmJvTXg4eE90dmFaNzdSZ3MrVUcyTk4renJua3dKYzNDbzRHWWdIZUZwZEZtMGJyWnJJd0Rxbzh2TS81UFNiQXU5dE5wdlh0QWRlWjRBajZZTVQ3OG5vaS9heEp0Q0FydUxFMld6UnlNOVh3TTBNekdhTy94dGhmSUZ4N2tNYTNOVWMvWTNsMExadmNrQ1NOcER5LzQxbWdqVVhBTkdVT2xrc1lBcUQyOEFUVEZ1dDF6MklZdWFhNUNqWEdOZHlqVEd0UUN6RjZpdmdSaEhQdWN6YkdwSzY1bDBOdmpPREhGUndCL3d4V2VVN2JDWkhNNXJKdDFDS2x6ZGh1dVIzbEM2MG9uVjZmdVo1MWZObjFyeURYMlJ1QnpoNjdJbDhSNWFvVDN6T0Q0dzFUaHFCRzBTQm4rREpWN2plYnpLbnhadnlUempxREhEMFRQYXZNZzZtK0xldk4vQnZXbVNBNzJseDNvcG8zZXNJNDk5dTNjZE5YWEJYNVFoTTVLN2ZtQ2t4ZHFvUjdBdXM0WGxOcHR3NHR6WitMcUp6d1ZIaW5OWHZDTGo3TWxZMFJET0g0Q1phTGhxVUZ4dzlUdFVGTndIZ2V0Vjc3MnpCWklxNS9FK1U0ak1PVlIvM0J6a3ErQUp1UTg0YW9tZ2VQYUNTdCs4blZaNFBjZkkvNWNCWjVweGt1aEFLNTkvS0dGV0txZnBhN3NpdThuNHFTbjgvWjZkZEl0cy95ajRGZjlLQ3l5VEw0RVEvNGFseVkwMG14bVA4L2hjUjVQNWVTY3pQVmRQL212MSt2bm1TWlB3ajhGcTYvaWtMam1RSFQ4RnJkdDZrVEdoOUUyRjBuZ0VpaTBqbFl6WGNhQ1RqaEZ1Wmwzbk5WQVZuOFhHWjVWTThEUy9MaE5kUkhyaWJlT0R5bHA5a09oNU56MnYyYjlCd0wrV1owRk1PM0lGM2NYWlpqa0pFMnBQOWpwOFc3MEtRbklNQTVQbHVBazZ2Tkp2NXBVVHpHNXRNMGZpZkkweG1XbWY1dnNrRXJnYmVraVJZYUY0b0lseWlJcnlzOWNvUmxPS1ZjR3ZPbFZYb1FVbDZ2Vms5V05JNE9LS0hPb1BNM3pWcGlzeXRncE5CbzJXaDhyWjJIb0dmbktNdkp6aUtTdW4xOUNiN2dwS09ySWQzNklMVEE3Y3JoOWJ0NC9kZXlWb25OMEpXRWVnMFM2eGVicWMxL2VJYzM5TlI0TVRFL1g2T1dWNWpQSkEwbTR2eU1uMGo1TkY4bXNsYzcrYlJEMGJxdi8yUUJLY0g3Z3M1U2xFamFzbW52Q1pUQUZBbFJMcmR0cHRITk83cW5CcmVjZUMwbjNraFJ6VmpsT0Y5bHYxT2RuaVY5NStKUXZ4ZlhNa3gvZHlJYWlmbGdkYWg0UGJmOWZTa2pqUThzMDVralRFdC9oVER5emF3bGZkUzBYaXY1YnZGSlArY0p3emxNWk1kQzA0UE5rMy9sc0hMTXZOcjFOQzg1dUZWM3RkdkFVZXJPOGg1YVg1bFhtM3JhSERhek4zRmdVS1dCL2IzcVJuSTkyUWE1TXA3ZmlkNTZLUzI2QzBtY25NTEpqSUYzS1JLd05zaXAzRkY0Mi9VRExCbXF5cGpLRVZTaUw0T1hzMzVHbjBmelFhVENzN2JhbWJYVS9DNXlpS1M3N282SGh3Tmpnem1mUW04Y21aNE1jcnhhelZscWZRQmwrKzZYZDBvQXUyN0NLUDNWaitiSDlwNGc1T04rRXBxRTFucncvdTJlWlZMMnlwT1VrT2tmOStyQ3RITnRsOUdlT0Ezb0ppY1E4NWxFL25kZGw3M2NwZy8renpDNkxmNFBRUzMxV3RxRWx4ZkNNd25VZUNhWGxrb0N6ZzFOYURkNHNUTDRDVC8va3NPV0NRSWlUSk1NWGcvbjRQT1ovdU9wZXpmS0dxa3p4SzBieUZJcGc4dVpiL1dqdXVaS0hBejFJYm9Cd2xjUlFRZVZUWm9MYTY0eVFkRXBDQk1uMXZLZ1UvYXVTczNSbVYvZ20zdytiMU8yNkRsQk5jekx1Qk9taUJ3ZW9Bdmc4c2hlK01LaTBTRUQ2RlljdzVUMnloL2t6MEs3dUwzbnRabWFCTUJUdGFybE5YemtnMS9QbzdpZWowb1ZPR1F4YU5GRHB4Vk5UN3d6a1VoL2g1WDh1dkIwMVBwYkJvblA5TlNpTFNoeEdxNDZ2OWJoOVpvenNudHhxTGJ1M091VjFsM29WRVRIQWtOQ0MyWVhRZWM2YUJiSG93K3BTV1BjMGNoTFVrWGNMUk5pOVl3MFNoNi9TaTg1Qm02QWY3WlprNHppQm1NV0NjTjBXcTY5RnlmK2ZkYXdNM0lDazR2QzVYSUdoUnZUYnV6QmVCRWdEUE4ySk4xcHRrSnVHOWJ3QzNsMmlnOWU3NnNQZENhQXNjcnd5WmlBZmNkQTl5MHJFdjd5bUxhVlhBbm9QQ09OU2plOEFMQ2w5SUFQb0tnWnUvUzhRSzNWR2tNYWNxL3AyaWVmbzZ1SHBnMitqTXJ1UFBnSmplMmhtYUNld1QrNWtHNEZ3azBCaWNyb2J2TmdKUE5JdlIyTExQWVdaNThQdHp6MThPL1l6ZEtQN1RCbzRXaWFjRm9CbWptTG0zMWdYMDgyTlRMRTQzVDViRVJ0ZmFKUFRocExkUnY1TVBNNWVzMU5BRzNGY0hqUS9EK2dqU053Mzh0WWJNYnhlc0FSYUpMbmRPUjlwMHNBTGNoMkpXbWZjOGlmQ05sWmZTMmF1UXlIdmo3TEUxUTBiaFBjcVRZQmxObzNEaTFZdm94Yzc4QkE5d3JBaXdFZWtoNHE1Ylp2RHB2cGcwak5EeHpqN2haeW5RbThIcmdMRndOYjNVYVFQb0R5VHlrQVd5UEtYV1NWK3FBdjZ6bWpPaHBCcGR3dE5qdThENE5tcGhFMjNnUU1ObzRpamFRMHRBWW5JWW0rdzAwTkpNMnJkUGJhT29OMTNzRUhNdkFhbmpybmtYNC9iUTdqQzdHM0x1N1hUNndqNEZRMjBVZW9aTGsrM3NJMndyTEJDZlhRdXNyUzdTWUVueThTVnV6MFJadHNxZU9oc2JnTkRTSkpEUHQ1R2pDa3dXMnhXeVN6RmViK3NpK2NjbjJMYVl0MXhkaXBBODFQc0UwUGMyTGs3eStSODNVa24zamFCSHVQdTYxWlQydmFTSE12RlUyQktTRjIyajM1RFMzc1JYQkUwUHcxc3lIMDJ1TTJYd2RSNlJzQXBoNUEwQnpneVNiNlp6RHZ1OW90U3RUUDIyWXRBbitFMm5ia3FXbEQvbkJGWkxRbmw0L3pmTld5RlQra2p2V2Zld0wydzFPZ0tXRjl4SEtld2hZQ1BSemNDZkFqdUp4bTJOcy9DZWJ2bXRndVhkdDFBQjlBOTQwQmMvY2taY0FYam1NOGxOcEYwYWI1Y2wrTjYyQzYyTXdnOVZtYUdWUk5nMjFuZURveHJOWmxJcVVmcndGd1plRzRBMUorWXJCQ1REYlRvMTZ6N2lXb0tWcG53WW9tN1FMUUJQZThTdmducjBKL20ya2ZTWTQyYUpTQUxZR3JsRFZxdWNRSkVISkJRYlVkb0RUbS92WndCR3dsWEF2b0JoQVEyTnc4d3l6S09NbzQ5bzJZRFo0NW02TzR2dVNmVk5acXVCRWVsSDR3QmI0RzhsOHBQbUNXMUZNTmxFUWFaVDM5YVdZUzZydVA1UkQyL3JyeUUwb3hrOGJteGtaNEo2OEN0NU5pK0NjeUp2WUx0RDc3YkZJQ1d0Q3Q1Tk9BK2dhQUxYL204dis3MmdHZU14S3VGZHNRZkJrR3J4ZENKTUg0MVBBR1EzUWd0VmMvaG04WkZXRXJCcG1BWmJzUUx5OVRuaFAyN0t0Z3JzMkJNNmttUUlLMmdMRGo1WHJiT0Erb1ljR0tKR24zdEI5bHRvTFZPQWRJN0lTN3RxZENQNjVIa0JaWnJkNWNJVUVYaVdDekc0ZUxWb1dwWldvSXBUM2JvYS9jUlhjTTBQZ0dCSUQyblFGVEtDMXZPdHdPK0daQU0wQVpyb0NlSXlXZmhRRzFxQjR6MDRFcjluZ1VkOXRDd0sxVG5JejRBcTVSVWVMTHlKTURUNmVScmo5ZkJRdUVXQUdPTGxtYzQ5dnZmUGl1SnZGWmcvdFZNM0VmUnJiOWxrbU9BRHZKRm1Ld3VBRytKdlMwb2VYVVVvV2ZkTWJxUGRiYXA5TlRJK3JGOTVIVjhHanZWVFRmQmdGSmYrNkZzVmJCbEE0bVd1SjV2Vkk1VU5ybVU2a0p3MHcyNkVCRnZtUEY0QmlQZzVUZGJsM2lsd09iL1VXQkx2UzBnZnlOVGZWNmY4dGFUekxLaFhjZGdRSFRFSWFOc3BVQXlpY0srVSt2b2FqMUZiUUV0Nkh4bDdldXZveGFhSHBROE1UZ0xJdm5Wem9iQTFQeW1lWHcxczNqUEt1dElIY3pnQXRDWHhVVDJ6ZzZEekRLSk12czRHcjFoVjVDMjBOVFVRRDA5QUtVdzJZUHJUcEZJQjZZOEhaV2xUdE13RzRIdjVuWGtacFQ1cnAyZ0EvdmxoRm44MkNPNGZyaXFSbEFzMEU5eHpDeDdtdWVLd1NzKzBpdml5MGhQYVQyaXptcWI3bzJxZGN1TUNycVgwQ1dEd0k5OEtOOERlL2p0SnJ0bURoR1lUeFg2TVlyNmdBcktsOW1qNlI2b3FVNkpQR01xQklDd1ZEZTFIYXZSenV6UUQ2REdnYW5CUWRUTFBZRWNETXc0dytkUUpmWm9BejFjd3lTaDhXaXd6Qy9laG1CRSttaGVmUElLd3BuOWxxaXdxWURkeWUrK0Uvc0J6dUtvWTJqMkZKeFVNQ2oybXFURFZsL1ZpckFEMEx3Sms4U05LNDdSRjRsT1JTc3ZzVzcwVnVLNkhwK21lL3BVeGxBN2NGd2NNckszdHdDekNSK1FyWVRFdGQ4WkFBVmkvL0U0QXl1MHdBNnY3ZllzbVhWc0U5azVMZkNPV2YybXFmQXJBT01La3I3bG9KOTBwVm1wdG5pQUF6eldMSCtMRzhoMWs2azRkT0JLQkVuOXA4SGszU0ErYzNodUN0MmdwL1o0VHk3alE0S1dEM2JJUi95eUk0L2JxZXlnbjBYSFd6eUN3cnMzcC8wQ3Nmaytrb0dMT3BKWUFwcXdTZTZuNUhNTHhGSVRDUFp2NHFnSTNBRWJBdkRNSjlyNjZmOGptUFVNQm1IS3ArckIwbVZMUXZOQURPa1lGbWNQTVV3SFdScFgwVW9menFOZ1IvTndqM01xMjFDcG9ObVBaajQ5SnU2YlREVmo3VEFHY0lRQU1jeWNJaGVBTmJFVHdrQUxjaGVIbzF2RC9zZ2ZNdUE5clJDcGo0VmQvb2tYV0J0YkgvRjZpSFVtYXJBcmF1ekMvb1IrSGNhK0ZkZnh5Y1phby9hSUk3cVAyeFF4bGdXUUdjeldaMGpnSm9kdVNsUDZienNVblZidW5FbzFINk1JTmZCWjZlU3FGVERGdlZvd3RzQXVBNUtRQTF4RFFSUHpscCsyT0hJc0NpTXFFMjhTMnd1c0FtV1JMdldVUTNNOFdQZGJWc2tnWXloYTVtVGIzRDZXcFU5K2dlM1FOdE9mNGY0d21USjJnVis3OEFBQUFBU1VWT1JLNUNZSUk9IiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNlZTZkNWYiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+RklSRSAvIDA5PC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2VlNmQ1ZiIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","elementWater":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzE4NDA1YyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzZiYjhlYSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM2YmI4ZWEiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNmJiOGVhIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNmJiOGVhIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjNmJiOGVhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjNmJiOGVhIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjNmJiOGVhIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzZiYjhlYSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzZiYjhlYSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFQb0FBQUQ2QUcxZTFKckFBQVkvVWxFUVZSNG5PMmRDM3hVMVozSGZ3NGhqQkJnZU9aRklBZ2tKQ0ZJbmhBZ3BJb0lnaUV3SVlRRU1EekVDaWhHWGlhVEMwSEY5ck4xUDd0MmFkMGlGaC9ac3N1bTByVjEyUThLZ3J1MmJMdnR1cnBidFZvZSszR0xhMjNaclM2cGtIalBmczQ5NTh5Y2UrYk9NNVBKSkpuNytmdytFeVdadWZkODcvOTV6dHdEeEkvNEVUL2lSeVNPbTdqaVJ4K0FkQk1BbXcvSnZ4TUhHZ1BBYkpJR0JaQUtNbjcwMG1IalN1QWFER0NJRHczbXZ4T0hGMFBBaG5EZERHQ1lwQ1JKOU4vc1hJbjg3NmdWeGwxbkZOMWlnbVJkQXRad3JwRUFSbk9ONFhJQUdNRkZJUTcxQXpEdVFpTUlUR2dRSCt4RXhib2NYT05NU3JDYjVmbTNKQW1nc0ZiWmpjWUJSaEJZZ2dUc1pqN3dGTlo0cmdrbWFObkxTekdqL2hFazJFc2tjSk1VRGJlQXB3S01IeUVDRTFsaWdnSXRpYnZEa1JLd1c3Z1lzS3FqejJEdjFRdlE5RTZzYXY4QU0rcFhHd0M5d1kwRk1Fb0JLTnhuUElrSjBjclV4RU4yaXdMYU9BQ3BKbWdqVW9xUlhkVnNBTnQ3bFJpaTRJUld0WjlDeHUwck1YUjhqZ1F1SFVBeUJ5aGk1TTArQU1iZFp3QmdBcHB3WDU0NFpyT1BNU25Sbm9sRWV3WHk2eHRRMDM0V3JnNWlsdDVwVnNkbDFKNDRDTWZreFhCTXpvRU40MDN5V0o4QU9KaEwxSUh4QklZZmFuZERUZTNOU1ljS0xyKyt3Z0NtNlplZzZSU1diaGI5ZjdMY1VDK2o2UDZEc0tGVUFaZkczZThvcm1FOCt4UUFFd2E2OWFudHFVRktlcC9FVTNlSDVCWW5TdENLVUhua2FUY3dJUm5hNmhNNnl2WVExSjJ5QXNkVWZmd1VjbXRxM1FDWit4VHdCTUFSRmdBRlBQbzZZQTRyWUhLMk9JSVAyRmdPakVGTHNFODNnR1U3OTJEbmI5N0h6aXZYVGRBRU9BcXM4SDZDRVpNSlVndVlLRUFyY0NMK1ZSLy9qZ0VRbUM3RnZ6UXAvZ21Bb3Y0VDFpZmFhQU11anNuQVJQRXNLOU90NmM0R05QemtIRng2aDF0TkhjU3ROYThRbEd3bnlLd2dHSmZEVmVCUnRwTmc5Y3NFZXpzOGNuWGNrSFFKSzQrMUlxZTJBalo3cGlGUElTOGs0QTMxVXo3MEd4ZHExYlZQNUhldVNBUkVMTXRWUklGVllFWGJjMmpxdU9RVnM1bzR0Tm03Q0pJcG9CemRyQUpGT1FRbEQzb0FxaGJJM3U4U2NtcGJZYk5YV0lBVEV2QkVNNkJmMVgvKzZqRzdWRUE3dUR0S04wR2JWTEVJSzlwYWpZRVVnRlJ3YTE1aHdJU0NBU2RFQWE0N1pRV09hZVd4czVoYStSQ0FBZ2xZR3Bkc2djTVVlSVA2TWtCZmZVVTd2MVBsT0pZdXhSVUdySHkvaG5XbjN6SU5wQXl1NFR4QlRyMFpXcWpncUc2NW5hQml2elU0cXNZcm4yTFo0WmN3clhJRkJ5VUtmUUZQOUVHSFNVMXNOZjcxQ2ZlcHVrU1JoZG1WYmoyN2N4UHNzdVlpMjFtSERXLytnenZaVUFkeXl5OElDclo0UUkyZmFWYnlURDJBaUZuOGZYSldFVlFlMGFXYWo5MGc0ankydlhjWmk1NDhoRVRIUENRNjB0MWlFRWNvRFd3eEEyRlZBOGJzWVJYSEJMU1JrcXN4Zzh1cnJVZjFzU1BROUk5TldhSU1qYnEyNUFMZHBQRmU0RUtVeVdKMXpGSEtCKytzOVF6eTFtdHVnQjRMRkhJbzhJYkVPanlyYkZFR1J0M0tlQXR3YzVGWDJ3Slh4Ni9oNnZqU2E2QW9zTnFYR2JReE9UME5qcmdsQUhxREUvWGZHY3hZdjg0Q1hMTGtQcFA0OWNzVHVURXgvMmNWeHhLVk9DYUEwVm9zUTRLV2c0THR1MUI5akFFVGtnZHB3NXNlWUVKdVlBVk00M29Jbk5DaUo2bWI5QVpuNk5wRkxQbUw1NUU4NjI0Sm5Oei9ITU52V3RHeWsvdWZ2ZEkrVTZkYnhCelp6UnlZcU1IRzhndndhTEE5RC9uMVgwVk4rejlDMHkranFlTkxrK2pnMUo5aUJiTy9HRFpsaVk2eVhUeG0zUm9HTUI5U1A0OG1NRVZiQ0ZZK3IyUEhCZDEwWTdWOHlkeHAzYW1QTUdmM1UwZ3VLSWNOcVNheE1SaXJ3T3VWK2kvUS9KaUFKaXpMQTIxYTVSelV0UCtWQWN4WDhpR0ErVW8rVW1heEFhNTRsR0Q3KytiQjdpbHdRaFRndXRNZWNQczRPRU5mVW9EbmtldHNoZzFsRnVDRTFQay9kUjFNajhEek56K1dwTlE1SXIxbndKWWRkcUh4eWdYTEdFYTErZ1JCOGYzZXJzckw0cmgxYmZneHdVRkNrRmRMSW1wMS9zQlJUWnl2bzd4Rng3YjNDZjZFTUt0ck5qV3hPK0ZzZXhXNXpqb0RJSkROcGNLVEFWckJ1Nmtub0NWSzB5M0N5aWkwVkZNOVpuZk13clRLT2p4MDVUUWFyOUNheUR2WUMyQ2pKelA1QmNldExYOHRnYXVUNEhGQ1VQTURQdWl6b2dNdW8weEhWcVdPUFovbzJFY0lIdVB3WkhCQ3pyWm5rRkZXcWNCTFZ5WnZrM29Db0VnK1pBdVQ1OGRHSXNFKzJpUzVyN2l5N1N4Yyt1KzlwMWFNdU1BeXQvU3lFSklMYmxXclgySUQ1dW9pYVBxY1lPclN5RnFkVDgyaTU2aGp4ZmQwdzlxYnY5RFJTZ2dlK1l4ZzExV0MzVmVwOVpubi8ranNSY0dXUjVHVXNoQkpLVk10WEtjSUxXSVZtanA1R3hGb29pNFJINWJzQlk3MkZWZTJQU2ROWkhxTEF2TllsRzVTSUdoVDd5TFljNVZnUHgyNDY4eGRMbnVhL1p1SWZ6MGkvdmw1OVFRdFgzZzhCajJISndqQjJ0TUVOU2NVdHlsNWx0cVh6NkZneXlZQUpRbzQ2cVZHUzJPcXRzOXMzVW56RTdrNXk4a0hUVGdtU2RBS01hUCtXMGFIM1R3RExWblpTVE8wa01CeEtKWFBNeGZaZkoxWkhBVzQ2NzhKTW0vdk9hdVR2Y0hHbi9EUHY4RXp5eTRDalZyZEZ3Ulpxd2ptdFJEVW4vWmR3RmNlZlExWlZiVVN1RXdPYnp3ZjErRUt2SkFzVDdZMnRTSHNnV2JEVkE1c04xYjk3YnZROUQ5YUxCMWd3R1kzc2hqaEhjT0NBQ2RiMi84eVdLNHVmc2ZmNkhtckUrODUzOFZkTklmbXRyb2JET1k5NTVqcnA2SUFyY0JSZDdyNzZnVlVIbjBHV1ZVbDByUlZxbVI5TXJ6QndjSlR1L2wyU2ZTTlU5eWE3cXpIOHVmL0Rwcit1VnZtT1BhNWNRSCtpMXc5c0lyWTYvSVhlR3k1NGFtblhGMDZzN3JmNnBoOFp4RHZGYVl5eW5VMGZzUmltcXZUWE04WjU5SEpvSXB5SnFXSXVkVzFGdDBYb1kzblA4U3NoaFlNZFpSaHFDUEZrS2UwRWxLWFMvZzg1Sm5wSVpiZ3BqdkxzS0x0V1RSZHUraDlBVnowQXVqTXMvY2drTkJVeUY2blZoTHNWYXhOMHhXck8rd1p0SkEveDRkU2l0a3JmZThuSkJkcEJlNEFJWGpnVnpyUzVucTZPM1FNNXU3eEQzRDFpVE1jb0JXNEljRmFuV3h0TXJoVWpKNlNpK25PRmdPWXFML1VrNkRab29BV0VYQWNndk52UExITmE5QzZHRkNhdEV5NXl3eThXK0x2a1Z0SDBQeC94RWovalpqbUE0QndtWXNQZVR5RkdBY0JjT041ZndDZnhTMkxGeXJnNUpsMnYxWW53SW1FeEFPdVpQc0JyMDZIK05BdGI3RlphUGxFdXcyT0QxejJTb0ltUG5DcXRXblNvRkdMV0g3VWJDbVIwUG96NW9URWwraTUwWFBjKzVtT2FTdlk5YVlXbXNlRHVzODduL0lOOEt1L2ZBOUFsdEtOa3EwdUlMZ2hISnlZb1hhZzR2RnZlMzNRNWw4UTNQVWR6N29PSS92eUc4TkNCMWYzOTRFSHJvVVBHcTNyc2xaRXdPcTRwZE5GUjQ4YWNjMC9ORTk1d09Md3FoL3c2L1Z4RHZuckNlcGVrUXQybHN6dHVQS3BrZkFsMk1jYVlzbWdpSFUrcDRYa3hFVE9KS2NZVXNHdFBVbHc2eGJ6Z3B4STNlVmk0RzdkU0xDZlc1ay9ONlZKcm1yTmo4enZFYXJHYzlHZk4vK2Nnd3RnYmVvTjFIS0RZSWFZb1MvMGZTUExzKysrd1lubWRFQndnNE1DdCt5UUdWcEV3ZkdMdmVjc3k5YWFReGk0L1RyQnpFM2RnTWYvcG1RSFN6aUN0VGFQMWJFYmlDNUlDZ1NPTHAzd0QyNVVPT0JHOUE0NFBuQ2xENFUrY00wM0dPZ04vOVQ5bTJiZDJlQmltNjlZOThnMWdtbkwxZmNQQjl4d0tjNzVCU2NTRTdHS21EVkp5MXVlTnAzZ1hZY0l4dVpGME1va0Y1VTJoMkRydTZIRkYwME1ISWMzMXhXRzFYRm9VNWF5Z1ErVVNmcXpPaHJybG56TE56amFjTGhscVRuWlkrRG1JTUdlYm9oTnhpWkpuUlNmNEJKQ0FLZGpiRjVrQzkwVVhtd3YvRk5lYkYvM0xuWURndXZVRFV2ZFNtdXEyWjZhS3BUUEw5ZDAxaVd4S0xhRHUzbDA0NmJiZU43M1ovVXJjRlNaaTNUcy9KUjFSTUlkdU9icmJPRHYvS2E1K3hJUVhERjdYZkhYT25lVFlZTHJZbDJXblovb1NDdU5CRGg3RElNVHJhMFgrYUNGWVcyYVpIVmVyYkRDNE1HdGFnL2Y0Z1U0MWhUd1dIMFV3QTJXd0luZVpLNFh1R1dIZEl4WHdLV0VxMEwyT3QycDQ1RnJiSktTWG55NDREUnVkZlFHcUhxQnZYZHFVZUR6U0MxbXIwdSt6ZjZXdXJ4d2J4ekRYWC9BM0s5NGZ4WGVsTjREWnc2NEtiUnJFWTRLMld2OXlmQXlPYzN5cm1mSlJmTTExbjJSUHlmUWVkQUNtYm5xY0c4YTFzbForWUw1L2MzZ1NCOEhWOFJlWjIxbU5SaDk3M0F5T2MxUFVVNXZpR0RBSll2WFFvS3RiN09zTnRTYmlKNDd2V2xvakN2YzBvL0JpVlQ1M3AveVlqdk11MXp6WTNsMEVJdTJtbStVUURkUzJXNVAxOFJYajlTZnRkRmxodDdYMmwvQThVRmEwQnBhaDBRTDBlcm9lOS83bHFkT0MvYThxbDRrK0RxRmR6MklKbk9uQjlxT0N3U1RGdlpUY0dJQU04b0pHditMV1VXNE1VVUwwbVZXUEJhazFVbGEvZ0xyNElobUFMVkFDb2krcDdHRWdxcVRZSi9Pb05FYmhDNWdzbkxOL1FLY0dMeGx6L2llYTR1WXUreGtOMGJqYndnbTNSN0NqY1VIdnZBK2d2dmU0UUIxZHI1VXRHUjRUR2NXdmZNVGdxV0gyZElGWC9HMGY0Q2pKNzZZcmNPd210bU91TlZkNTIyb1EreXpVNHVDaE1kL0wzMDJ3YTBiMkRUVzJ0Y0lOdjZVb09GTmdwcVhDT2J2SThpOFRRTG1Jd25xKytENGhUbVA5N3kxYWVwTStlOTl1eksvM2lHSTM2VTNnNzhZR2lQZ1NIamcrQURrcldIeElkeEdyaFptcktOVzV6d1dlcXdUdjU5YXpFU3ZnNEl5Zmc3eWZmb0ZPRHBmRlMxcjA5U1o4czhJc3FwQ3RMb0lxTytDa3pvVDFOcTBLRnFicGxoZFRYdVlWdGZud1IwUmEweEM3MVUydk82OVJqSjZWcWV6bVBlRmp0eGFjNjgwdXVwVmNHcVRPVUNBTHlBbzJFeXdqN2VGb20xdG1tSjFkVCtLdHRXWjRmVU5jRndid2x3U0VPbFlweEVDN1RwTGtxSVg2L29hdUVKUEk1bCtrOU05ZUwwRVR1czFxK3VqNEdnbTJWTTlTUzBNcTNOUCt6aWpaWFY5Q1J3ZmpOeGVxTnUwSUt6dThlN1VkZjBhSEIrTWxjZVlhNHBtM2FZRjJVM1orenZXZm91N1NnVmU1a0tDWGIrTFRrOVMwOE5id0xyb3o0UHZZZlo5aTh1ajMwanhTRDFSb3gxVVFMRHdHN0ZuYlpyeUZhbHRIeEtrbGJMelRZNEN1T1RZQW1ldGJlK3hkWWJoTHJmcmVYaTZBYTk0S3ovbklCWVdkVmV4QzQ1M0kyN2RvS1BsUzkzVXRZZzFOZDlncTdycVQwYTNrOUpyNEZKbStnWW5sc05WUHRlOU5ZclJzcmhXUXZEd0ZSMlRGa1N2N2RWcjRKSXRZSmxVckdQYmg4d054YXFiMUJTcm0vc0lPL2UwRW92cjZhWmlDSnc1NEJyelU1TG9kOFJhWXF4MjAzeUM0MDhyT3VHWloxT3ZwN3VLbVNaeklIQjNQQm03MmFUbUk3dmMvbXMrWVZvMGdNRlZ0L2NoY0Yyc3p0ejlCNEtzeXA2eHVqNERic3UvaGZjZHQ5NVFTNWZINm9xM3MvTlBLeG1BNE5MbkVEejhDVjh2R2VQeFRlTVNDMXJwVTRRTWNLVURFTnlFTW9MZC85UDN3QjBrQkY4NU9JQXRqb0xiMVVmQjNmYkVRQWYzdTc3cEtzdTFBZXdxcWU1L043eEhUdlNXWERkWU1rV2YrTkR6RnRmTEJiamM4bEk3Qld0ZjY5NTNxYU1Lcll0OUU3YnBqenBtclBWMGZpTGFQVkhhZ3pFTGJ0bGhIVjh6dnFiVUI4QjFzbjVsNDhjNkppN2dMYXFpUGdOT2JNUjNzN1NKclBXWDkxbVRXUUZYYk5ic1hmd1pqMTE2ek00TWFHNDN5WjdVc09ISC9QeEx2SytuMndvS1hDa1M3Q21HUE9DQ2ZySlFLT0FrRlpzMTZiYm9mUnRIaTFCR1NkdDB4dm1YZWw5UHR4VWRjTU9sRGRIREEwZEY5MmpyN1hXVVdwRHJMR2x5a3IrT24zdEpMSUJ6OUF3NCt0MEJYK0NNVkxxWVlHNno5Yk9NWXpHYjNIaStCMkJGRDV4NFhxVjRlaDdiOEdlZTY1RHBZdWszTkRQS3pKSWhpalVuOUxsY0Qvd3F0c3NDRi8rZXVQRjBXK21tNjY3VVo0V1o4Z0g2Mk1QSHpVK0tmK0RDcDdEWkMyR3pqelVVNVBNcS9UOW9WQVZIUmZlYUtXK3hCbWVvbEFYbGlzZFo0STlGZCtucVpOWjIzOXVSaUd2bVpNUWJITjhsZVJkLzBLZ2VDTnp3VU1FbGVvTnJPZUR6NGdWQUwzRDhBbEpLZEd4OW15MFlpalY0TGo0alVQcHdKSktTd09EWWsyR3ROOVI0NE1MUEZYRERRbjIwcjNpWXRnZmNtSnhiTUs5bEQrNTc1ejJmZzFEOWZUYnJiUUxIcmE3Z1B2SDQ5OWlaRFcvbWF5clgvREJTQ1lrMU9QcVFiM3BqbTZBcDRLcS9md3pUcWxhNm9URnc0a25vZzRJQkp6YUxrTGRqR2NtRFpUNm1MbDJLSlljT1l2dUZEeTBIWTlONWdzVlBFZVFiQUxrL0wyU3ZkeC9oajRHUGdZbFZGMzhTdys1UFdNOHdMSENxaDFGaW1QcjRlamtSb1RKdTl2WlhrVnUvMTdBMGx2N0xzZ2U3VWJ5Y29JanNVcTdwcVBYbHV3SFduRGpyYzJBMm5mL004T1h1WklWK2gyQVd3ZnB6ckY0eXZwSGFpOUQyMGE5WmRSRE11amQ4YTBzdk5VdUdTSzlkM1cvQURPNlNHNWpON2pERXRtb1p4Wi9PRzlLR0VUSThkWSs0a1pMclpQRHNqa3pNYkdqd0NaQzZBK29lWklDWlh5SFkraCs4dHV1RmxWOHVtdGwyc2JpMjRFRDM0cG92YVBTYWhVVjVnN3RrYkVoUE41Q1NvVEZ3TWpTeDMwQkFOMmxsZGZJMm12S0c2dzQzT0tZS3pHeG94YWJ6Lys0RlRvaGVUTjVhZG1HVDd5QzQvNWRpUFVyMDJtSE5OOWdUZ0ZvbGFHbXp3NDlwTWpDNk1aUElGbVZYNk5IbldORjIxdGlpVGV5cEkwTmo0R1JvSXBNTWFTZEhGWjU0d0xad20xUXAwcVkrVE5uT01sUzFQWXU5SGNTUTZ0TnBFSjZ2c2RKaHlwMEU5N3loR3pHdjVZWWU5ck1odFNCRWt5SDZjTGZIK040RWMzYXpXbzB1cjZDdnZxVEdNTEhwa1pEWUVIRDJnd1IxTDN0bmllTHpWN1dmd1l6NkZpU2xGQ2hqbG1MS0k2dzNBUXg1QTBCMWd5UXIxem1heDc0SjBxNU1aY2gyMXFPcTdZemhGbFJ3VkhTL05icGhFaDBNMm9GcDFUMlBHSXhra2Q1Q2dkRlkyc21Tb2kzdkVFeGZGUnkwWU1DNWdmbEk3elg5b2dFc3dWN0drenNCTEkyUDIyaGw0eit4NmJzTUxPeGRHMldBaVFxOFlSSzhWRVZsbU83Y2hLYU9jMTdnaE9oV20zTWFDV1p0WUs2VHhqMEtrVnFIMkNNdUhGZ3UvdmYwditsNzBzKysrN3NFR2ZNNGxDQ2dCUUpuYkRWbXNlMGEwMy9DZWZ4N21GRmY3MjVmTVhBQ21OVk9qZktlY2QyQzVzdjZaSUJpazNZQlVJVTNGZE9kQzdHaTdWSEQrbFJ3ZTYreXpZeHFLY0NkQkxkOWplQ0J5OHo2Nk1QT3hGTmF4V01IalorcHVpVEpUN1RqcTZZcC9JTWMyT29mRWt5djVqQm1jNVdHRG82MjhBUXc2akhVR0M3QVVXQzVOY3RnUTc0SkdnTTNUbkdMWWh6RnVFWU1tQlU4ZFRkSEVmdll2cWxNSG5CQ3lRV0xVSDM4cU9FKzNNbUxvdklET2lZdEpwaS9uMkRkT1lJOWYyRFpIM1Z6MUhMb3ovc1YwVVRqTWVsM21xNFRiSDJQNEs2L0pNaGV3UUZ3YUttQlFKV1pKVnZZM0NZYWs1VnpscUExZDd5T2dzMU5jRXpPNVp2WXBwdjIyMk1TTGF5b2JpZnRDK0FnQmFBYy84YnkrRWMxRlRaTVJHN05QYWcrL3JvWE9McS9LUDEvZEllTjhnTUVHYmV6MG9GYVl1VlJ0bDBMM1V2ZzRkL3EyUE1aRTUzcjIzR1pZUE8vRUt4NmllQzJyeFBrMUNpQVpvZmdHcjNBNllib3JwTldydDZBZHUwaThtcjNJOEcrd0ZncDRJR1dyc1N4b1g0MmNJL3FJUU1VbWFlOG9mdElhUzlRQm8rQ0U4cXQyWSs2MC8vc2xZVzFTQUJMSGpTN0svb28rSXg1T2pJV01FMnNJSmd3MXhxQ2tYeUU0QmF0d00xdDBpMlRLNllycUQ1MkZIbTFDNUJnbjJqSURDMUpBaWFnZFh2WDRVakNVd0dxQ1V5U0c2QU1qaXE5ckFMeldyNkordE1mV2U0cHV1TUtlelNpRzZEU0Mwd0xBVW9vNElvZXBIdTVXWmN6Vk92Zk9JbHBTMWU3Z1puQmlXdFc5L2lXZDE3c2NiY1k3Q0VIVmJWd0g4WjlPNzM3SmlxYVppaTF1QXJManJSNTdXb3NBRzc3Z082RVNBZFZONnRBc2NnaS8xSi8zenlmcUNOL004R0duMG5KVTRkWjYwNy9LOHIzNzhPa2luemVTMVN2UjNRK1pDdVRDK21ZQVdaMXlBQUg4NU1YQUlYN0dDUDE1YWE1TldOOUE2cVBuL1VDSjBSalRWbVQ1TTY4d09sKzVROWMzVW5kTyt0MVE3dUVxcmJuTUtsaWlidmR4NjRoVGRvS1dxVDNkbVV2YjduN0ViUFE1RU9HSndDS2ZlbkVoWTR5d1V0MFpDTFJVWUVaNjF2aDZ2RHVmN3JiWnljNVFCVmNxZTVYVnVEbU5WRTNTR09aRlRnR0xOdFpZV3loYllZbUpBT1RvZG42R2pENWtGMm5BQ2h2TERqS0pBWk9xQUtMRC8wWnRuMGdsUTlLM1ZSNWhDQjNWZWpnNk1ObzZKNnUxTW9FTkJYY2hwKzlpbXlqcnpoSmtqcnRJbUtaM1NLMWoybTNHRTczUmU1OWlnc1g4TXk5VDJBbXNxcnVSdVhSWTloOTlTTXZjQm9kNERjSjd2Z0dleDZYMTN5WUVoUEg1QkNVTkJLc09Ta0E2U1kxWGlGb3ZISUIweXFiQVpRcTBHUndvdW1ndXNWK0FVdzkxT3hUTHVDSGNvQWpwSlZsdElTWTZWWlcxVFk0ajcxdW1ieG9IT0RzUnNWOUt1bTlCNWdWdUl0WWR2Z1pUS3VzNWRER2NWaWk0eUVTajJGU202clB4ckh1QWt5d0FEaUNENUtZdUhXNDRkbnNDNUJidTk4b2VxMlNGMXFRMC82bkc2Q294M2lieXF1QTV0Q2N4NTlIYnMxQ0NaaFFpZ1JzaEVWZmNVQUE4MWYvQ1lCaWRaa0FLTS8vVVhBVERlWFdMb0R6R0cyZmZld0ZUb2dDRk1COHRkaWN4ODhpdDJZVGJFWlhaNm9DYlp3RVRIV0wvU2FPaFh1b3JUUHhwUk1CVUdTZnN2dWNZTWp1bUlIYytscFV0NStHcGwrd0JHTmxrVXdYVVhsMEh4eVR5MHo5VkZaQWo1VnVGckhLU3UzZTkzcm5JNVlPbTdLYVdpUXdRNlVDbnZiOWtqbTh5YkRaeDhGbUwzVUREQXlPQXZzdXNxcm11L3VuckhCTzVoTEFoZy9VT0JZSkZ5cXN6NjRBSE8wZWFBWk9xQlI1OWExdzZaN3BJdysweTFoOTRrVmtWYTB6V2EwSG1oVXdPWTcxeUhSTGZ6dXMybWN5d09GdWdHWnc0NUJnejBSZWZRV3EyNTh6QUZKb05TZmV3S3lHZXpIVWthVkFteUFCRTNFMVVaa2ppd09MNFB6ZkVPbExLYU9rR1FpNU01K09qTElsS05xK0c2T216SmJtQjFWd3ZUby9OcEFCRHBVQWp1SnVkTFFFVUoyUkYvTmpjajBXVTlNdC9mRUlWRDRNNTY4Q25yeVVRaTR4ckxvZWNXQlJnSGVURDRBeVJGOFNjVEptNThjR0lzREJrZ3UxVXFJRnJEaXdHQ3ZpRXl3a1QyYUtPQmEzc2hoTlpHeHh5K3A3eDAxeGk0b2Y4U04rSUNMSC93TXRuVVJqdFFFYzFBQUFBQUJKUlU1RXJrSmdnZz09IiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM2YmI4ZWEiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+V0FURVIgLyAxMDwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiM2YmI4ZWEiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","elementWind":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzFhNDkzZSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzgyZDZiMCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM4MmQ2YjAiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjODJkNmIwIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjODJkNmIwIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjODJkNmIwIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjODJkNmIwIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjODJkNmIwIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzgyZDZiMCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzgyZDZiMCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFQb0FBQUQ2QUcxZTFKckFBQVowVWxFUVZSNG5PMmRDM1JkVlpuSC8vUW1iV2lUNWlaTm1uZWF2aC8wbGNlOVNkclF0SlErUXB1VW16YUpLV0FGUmFjb3ppQWdWb1NDNGpndUhaYUtzbHdkcEN5bVlsZUxXTkVSS0krS0NvclBVWnpCRWFFNGRVMW5wcU80cG1NTHplclpzNzZ6OTNmUGQvWTlONDgyajN2VGU5YjZyNVBjbkh0enovbWQ3OXZmOSsxOTlnWXlXMmJMYkpsdE9MYUxqREpiR2tDNkNNQ0VKSkxIWklDbUFMQUpRcUVCWklQTWJHTzBUVERLTXNvR01DbUpzczB4R1hncEJHeVMwY1VBcGdqbEN0SGZjb3dtbXZlUkZXWmM1eWk2eFN4aFhRd3J6eWdmUUtIUk5LTXdnS2xHQkhGeVB3QXpMblFZZ2JGQzVtSlB0S3dyYkZUc1UwN0lMKzl2dVFJZ1c2dDBveG1Bd3dnc1N3QzcyRng0Z2pYZHFOSUhMVllXeGZhcTI1QVRpZ2h3TXl6bEJjQ3pBV2EySVFMaktESExncFpyM0dHK0FEYkxTQU43dUg0UFRtNStEU3JXaDBjYmY0dnRsZDB1d0VSd1JRQUtMSURzUGpOQnpCQ3R6QTQ4cEZ0a2FNVUF5bnpRS25NYUVDdmI1UUk3dVZtNUluQ3NSeHVmd3NyaUdJb21MUlRnS2dDVUdJRGNSbDZjQkdER2ZRNEFqS0d4Ky9MYXNhelFOSjl5UXpYSURiWGltcW9kZUt6eENQbzZsRit4UHAvT2RMeUJ4NXZ1UWMza0RhaVp2QkJabU82VFozME1NTnVJODhCTUFHTTJ1N3BoaC9iK29NTUdkMDFWcXd0TXhZNUN4UWlXNHhlOUptV0FFc0NkTSs5QkZxSVd1SExqZmd1TXBwam9rd0ZtWGVqV1o1ZW5RbFo0bjJ0Qzk3QndpOVVDV2owZXJMcy9Eb3dsb1IxcWN2RGh1UXBQcmt3RXh6b1lmUW85RlQxeGdOcDlNandHT0RVQUlNT2ovUVd6QlFHVDBlSlVjOEdLRERBTkxTZTB3QVVXSzc4Vko5cCtneE50Yi91Z01UZ0M5dDZaQ3BXVEZSckNXZ1F3Q0J5M2Z3ZWpYM1lCQWd0RSsxY3UyajhHeVBrZld4K1gwUzY0ZGt3QzQrUlpxaWF1enZJZCtON3E3Nkl2ZGlxdTB4MHFybTgzSzl3NFMyRk5rY0xpUEtPd3AxaTV3cUZtaFpNZG52bzZ6Z2dkeFNPUjNlaXFiRVZXcU1hVmw4aXpHTjdrZnRLSGNlTkNnNnIyRTgyZHk0RUF0MldMTEJHd1Z1eHIySXZUSFVjVDJxelRCdHFINWlvc0owQjVqbDloUzNrS0g1enRBYlF0VUgvZVVYUlY3a1pXcURVQUhJdmhjVEZnWE9WLy9lVmpPU0tCRGh0M1ZPR0QxbHEwRHZzYWRyc1hrZ0haNEw3ZHJJR3hCZ09PUlFDZld4a0VUdXVSeUJHMGwvNDFnRm9Cck54SVd1QVVDMTRvblFFbXF5dm1tRHRWdG1NVm9sM1J3TzVjOERFOHQvSVh2Z3Nwd1gxL3RVSlhsUi9hVU1HUjFoVXIzTDBnR0J6cGVOc0o3S245T3RwTHJ6U2dPTkZuZUZ3SG5TS0sySGI3bHhidTAzYUpISVhsV05WNmZlZm1oS1JXSUZiZWl4ZGFuNGdIRy9hRi9NVWFoZXRyUEZCTDgvMWFsdThNSU9VVGY4NjJDb1VINnh5Ujgra2JoTC9IdjYxN0EvY3V2Zys1MlN1Um0xMFJsNFk0MVNwZ2N3OUVVQTZZc2x0UU84YlE4b1dyOFlQcnJkeU9BNUYvZ0lvZDkwV0pFdHFOcytraU96NHRUUUEzTlBrdDFzSE5jeFdlRU9sRFl0VDZMSzZxL2xnY29HZUJyTEFGYjFLcXd3dUtGaVV3Y2l2VEE4Q3RRRy9sN2VqcitCMzZPczRtWENnQzlqaEZpN01WRnVTTk5EZ1ZGd05NQk1mNUh3RzhPZ0JjaVhDZnVlYjhaVWR1U3ZUL0JiVmpFNjEyaklGUkxsWWxvQzNFOWJOdXhvR0lCc2FTRittRlZnOFlhN1RBTFRlNmR6RzV5VVJ3V3Evai9tVVBvUzY4V1lDVDljOXA1cWJsa3Ayc2Y0NUorY3p1YnVFK3Nvc05NTTdCaXN3SmVKb3k0UkpjVS9VK1BOYjRQYWpZR3pqZGNkWW51amlIVnlyY09uZXdiWmdhVnRuL2p3S1luVFVLajlRN09MYkJTYlRBR0ZubU1kdzg5M05ZSHI0VVdTanpTVitESWd2ZW1PUi9BL1dQTVRTMkxBOWFlMmtUSG92dWM0RWxDejRZV1BMZ1kyUzFOQUFjaXdBKzE1SUlqdlhFeWgraXUzd1hzdEFjQUk1bDkvL1o0MkJHQkY1Ly9XTzVWcDdENGIwR3RxZjJvemplOWxwZ0cwWTYxS1J3dzh4RVY1Vks0QmJuS2JRVU9yaGp2aE1IbUZqRTdzUCtoc1BvTHU5MUFRTHpqV3g0RW1BUXZJdEdBdHBFMGQzQ1ZrYlF5bno1V0RoN09kcExlM0c4N1JrY2I2T2NLTEd4WjJCekptdWxBN2dXSXdJWUJJNjF2MkVQV2dyYkxYZ1ZWdWR0N2tnQTVPQkRXcGpzSDh0SFRxalFKNjRyYmkzZmdhODFIRUZmN0krSkorZTZGUjI1TlJVcUxNbjNOTkpnbHAwM1dNZW5HK2NvUE5hazhPWm1MYnYvajNvdnJxKzVHNlU1YTFHYU15ZkFkWExUd3FQUTdNN2JZWUhHZVFuL3M1SUVjRnZMVy9HMWhyMmlJek5SQkl3dGFrbSs0OU5ZZzFrMlZJczBCV3dHYUo4cmU1YkhtNytMNjJ1dUF4Q3h3SkdYS2hUWDFDNmZUVGlmTUgraU1XY1pmRkRBTVVOQXE4UDJxaSs2RlhaL0Q3U243Nnp3UXh0UDRCWWI3WnF2Y0xnbGVRSy90LzVwYkNudEVlQnFETHpwNXJybVdmQ0daSG5TMnV5Q3NBY3RDM01Nc0Z2d2FPTy9Rc1ZPQnd3ZDBNQnVtcVBiQ0xzTkcyL2dtZ3ExQ0dBUU9PMVNYOFBlK2ozWVVoWVIzVlpsd3Zva3ZPekJ3ck9yK1RsQzlNR2xjWFdXYmNkRDlZZWdZaWZqa2hiMjVNcVQ3Z24wbitRNmFhMmxCbURRdWZWV0tUd2RVSDFoL1hEMXE3aXUrbllVWlRlaktMdlVsWmRhc2V6aEVrazMyVE05S1JCY1oza3o5alU4Z05NZHJ3Y21wQ1RxY2FhZTU4U1RWY09xdXJCQ3JmaTl0VWhoYTRWQ2Q0VkNSNm0rKytXeHl3ZFJMVGsvK2MrWHJzRnRjL3NIZUtqcFdRTXdDTnlrd1ZxZHREWUpyZ3h6cGl4Q1ovbnRMakRPdit3dlFlTTdHTnBJZzZzeis0WUNoVjN6RkY1c1ZmampGUXBucjFSUVd4WGUzcUx3aDQwSzMycFNlTmNNZmF5RVBGcmdXQVR3aDZ2N0EvZ0ExcGVzdGNESm52WityWTdCY1VEaWdidHgxbDBKbFE3K3A3KzRUT0VtQVd5a3dkV1pmVStGd2l1WEs2aHVCV2ViZ3VwVWNLN1VvcDhKb05PbG9MWXBmTE5SWWVXMGtRYVlIRnlEY1orZlc1b2M0TXVYdndKZ25sV05rbFkzSUxoSkJoejNVSWZ4OFVWZlN2aEhQMW1qY0grdDF6Z24rdnZoQjhmUWJwaXA4QmU2ZWJvVStyWm9uV1ZvTWIwL2ExNG5xUjZGWDY5VnVLellmTmFJdU0zQm5lL1YxUXJmYVpZSnV3N21qcldkY0FPK25GQ1JLeDBNY2x1WHRGdElCaVl5a3B6dHlnYjM5QXFGYTJ2OFVkWEl1aUhQVWpyTEZmNlBZR3psMFZvZXJENEpTN3graG83clVmanBHb1g2OEJEZzVldmo2ODFOSTFVL1pPdjFnNVc5NzhuQmNYRjZRSERaZ3dLM1oxbGlPTHg4bFBUak5jYlNCRFN5THJkOUk5ZllyZDBqdmNZV1NHSjQ5eTN6VzI5L3dBWjdROVdkQXpnYU90RS91SUp6QVRjMXBjRHhoZm1iMlo1N2pGdVVzYjdUVnlxOHNFcmhtMDBLdjZHMmI1dUNJNzR6dDMxLzNOUy95NndWcnpkUFUzai9MSVVIYW5YdndJOWFGVjVjcGZEMXFNSW5GdW5vTmVoOXd3Y3VUN1J6L1lMandJUkhFZXNpNlIzemFlU3dkeEh1WDZhd2FPcm9XUm03cEtjb3RPNzJ3SkZWRWFBL3RDbjBWdnFQdld1aFFwOW84OXlVaFk3djFrbHlrTlh4NzQyRkN2Y3VVZmpQamZwR2NkaVN1OHp2RkF4MUs1elpvdkNEU3hXMlZ3MG03WkE1b0lOMXBmNWdUNE5yUWs2b3dwWHVqTTBWbFpTazRMS0dBTTdCb3FtamxPem02MzE5Z1lQZlU0Zm1WZ0xtd0xuUzY5eTh0c1ljWTFSbjN2dmw1WTRCclk5MTk5MDAvTUE3bnY4UHYrZGRNeHo4ZnIzanVsV24wM0gvVjE4U3VkK2hTK0Zzek1IRGRlWXo4cjN2bkR4NXZ3REExWnFMc0w3RXdaODNPeWJzMXhlVXJPM2x0ZWE0QUFnZFpRN09kR2hvOUI0WFhCZTVWUDlOd2NmZk5OdkJXd1JqbXg3U2ZsYmNIUFIrbG56TmhVaXY5ZEJZVFFlUkF2OW5ueis0bkRRRlovWnRwUTVPQmtCNGFtVWlPTDVvNjBvY3ZDbGc4M3Qrdk5vN2pxRmRPOFBCMjUwT25KZzVqZ01mOHo0WEdPV0h4bkxsTWZRMzl3WjVoOEszbXYwMzNDaUJ5eGJndURhNUtBSGNubVVPbGxqZ2FvY2ljOEdHSW5yZlR5OXpvSHJOaGFNTDJhdnd5VVg2YnhGeExOMzE5TnJPbVo1cmxhN3ltWlg2NytRcWFiOXFtb09qRzR5bFNXZ0VMS2JmUS91MzJqMzRPa2p5ajBVNVE3LzNlTitKUDk5M1U4VnZ4REVENTI5d0tTZ1lVUGxlalhFbzR2ZTBsK3FCc1JUYW4rcFErR3E5L2t6N2Y5QStVcUR3ejVmcDRJV0RHVTdHOTlUcVk2SUZlditWT3YwNkJSc3l4U0E0YjdicnFQTHFLb1YxMHhXdUxGTzRmYjdDejAxYTRxWWg4ajFiRmY1cms4THFhZjd2NVFlbjBnOGM3Uzh2VnRoVW9uREZFTFM1VkwrdnZWU25CZSt0VVZoYnJOQldvajlyWTRsQ1I1a08wZjlxcHNJditjTGFxVU9ud281cTd6dTFUdE1YMmkyUldkSHFxK3YxNThudkx2V2xaU1puRlBENDV2ajdKZU1CbkRscHFoZCtxMW5oTDVzVlRyVXJ2RFZFVWZINEREMG10VmwvQnYzTWY2UGY0L21kcVZGS2FPN2ZxSDFibzc4TDFROXBmOHRjZjI3SStkNmZOdXViaEsyM1RuZ01yai9TM3g2SitGTVUvajgvdTJ3Y2dPUHkwRmNiRk5SMmsxOTFqb0JpbnNYSUpKMHJLOVR0OUs1cUR3YnQ5OVVIWFBodWhTOHQ5eCtYekgxZlBsMTNrdHBGN2o5djFxNDFmY0hsZSszSkcyMm14bWpLVVNNbFpkY3Y2YlZ1aGIrN3hMdVIrTUkvZjZsbmNmeGVBazM5ZWhKUWYvRGNQamNEM3kxd20rNmxhMmVrTXppaGw2a1UxYVZkWHQ4bzZLeHhXMzJkQ3A5ZTdMZCt2cUhjdGxEV05qc1YvbWVUN3BoTjFyYXgyRjFTc0NPREc3YmFuYlBTSEJ4ZnJJL05NLzFuWERicUdpRjFtLzhUVS9qWmFoMFIrcUJKaTJ2VngzTDdTUkIvdDE0QUd3UzRCMDFVYXJkejc2dEpjM0R5QWxCRStPeEtYUkQrL2lwZDZ4c09mWCtWd291WEt2eTRWZUdKRlRyaXU2clMrNzhTbXZ5ZGlzaHVRWm9zazZEM0tIeEt1TlQrem9uaC80eDdMS3dlaWQ2S2xBT256aTBkR0FQVjlRZkFRTDEraHI2WnZuZXBIbjR4a0tXUkltWlAxbnpXNnNDbDl1Mi8yeFJhcHFVaE9CazJTMUdRUW9xTW9Cb0xGUnJOejBIZlFTb1NBQ2t5d0h2NFJsZ3h6YlRiSXZYZzlvMENGdm1aYVFIdVhLb2phYU44dmFlZStKZlhKdllQY3Z0R0V3U2tIcmc2SG1QaXI4aTdNblhJcXlvZDNMVmcvR2ozQWdjZlgramc4MHNjSEZucDRKVHBuZUE2YUx3VzJxWHc4OHVDYTYyZXhoU2N2MmdxeDJQUTA1dzh5c3FoQ0s5bkhLbmJkS2JHRXBOOGV1MU1UT0dkVlY3Ynl0ZkVMclNuSERpcTdaMHlOVUVLcjBjalgrc2JBOG5vTVo3a2R5bmN0Y0JyMyt2U0Nad2JYbmVabkNnMlB1V1lDazE4UkJuMVFNVDB2Q2xCME5JQ1hIdUp3aWxUOGhtdkZuZldlQlFlZS9McTVRcnZucUhQUHhJQUxTM0FrVDV6aVduanVzZGZHK2VZNFgvVXUwSEpQdlhOVWVxUnpOTFNCNXpwK3FBaDRwOWNwSERQT05TTnMzVC9INThyN1lNR3phWVh1Q1FqZjhlajZ2dHhqYWtMYmlvOTJPQnBNSlVUcm15NFNXd0txdDU4eDRHcUxySmJhUER5ano5SklYQUREeERpZlhPaGd4WFRVay8xMW5mbU1acTF3NnkwQWNjbnY2M0N3VXV0ZXNqY256YnBmYXJvVDVzY3ZMYk93WkVXQjUrK3hFRmJpWGVqMlVDSFEyTUdqazVJZ2tzNnRNNlV3RllVbWlGdzc5QWpmeW5xVERsdG8ycVBIbzUzcXNQQmdZaUR0Y1g2Ky9kN2p1Y3cxSERNd1BucWsyTDR0NjJJMmI5L2xuK0VzSk9DT2l1SGw5UE4xYU53NGdvSE44ejBuOHU1S0lYQUtRdWNDbFRFN0tuUGk4YzRjaEtiYW5MczhTb2RwcERRcWZ2cDVQa01WWDV3S3ZYQjFadG9MUnBXK0JWMWcvUXFuRFZ1S2VYVWFXNHFlNXhrcDM2TTY1cEtmUzRORndRNEFZOEd0QjZNNm5rZzZmbnRWTktybDVzMWVicXBEUTRlazBtZHBnMzhsR3IraFFDT1QzU0lKenZhV2o5ZDRXOFhtWEdTUVFOcXV4WHVYbmh1TGpOOXdSbDRFUWx4aE5VUTFONG1PMTVZVVVlSnd0R05mbmc4TFAxZjFsNG9iZHhZS1YvdnU4cjF5TEpOcGY3WGcwU2dxV3BDUDlNSXNiYzYvQ09VT1hoNVI0VjNmQWJjQ0VEYlcyZUdwbmRwQ0x2bkQrNkNONXI5TjZMQnc5TS9zZEFMdURMZ2hnbGF4T3lwZ2s5NW1Qdk1nQm5vK3VjdENodW1EMng1L0JtM3pQRVBCbkwzUGZxR3lJQWJaaGNaTmZzdkxqUFdZbnJpdWFmNkE3UDljUG9EUjUyajdvT1Jvc2Vid0gydDRYekJqWEVDTGt0ZTlTbWlxTmwvZm1uQWcvdGQ1QzRIcm9MdzMyNmthbzk0OHRUZDl5ZzhWT2YvWDRPUlhkZk5nQXNIWC9UYjVnWFB1SENvY2VDTDNtajJlK3VDUCtPemw2UVVPRjZJNzJLeGlHend3L3U2eU95M3VJYUMxRkRFN0trbjRtMHpRMEo4dGdTcWdIUTQyRnF1ajJrTWVEKy90ckhFd1lsTi9tZkkzZjFXaFhmWDZHT2lRL2x1Z3dJWFJVNm8xSlVIYnRBekN3MEZuRkJCNnVuWDZ3SnlNUnF3dWthUDYzZVBFOFBpK1R4b3Jzc2ZyUElISnZ4TXdMOXZVRmhSNkwxMzBOOW5kTURsaVFYUjB3OWNvOWwvK2hKL09DL0xWMVIybytmSTNlY0VCSVIzVml2OE10blE4aDZGKzVmcjQxelFCU01KTGp3eTRKWk9UVjF3RGViNzBEUG52ek1WRUh2VXNkdjMxcW53NmpxRkoxY28vRk96d2l0cjlVT1Fkcm1MclkybW5xTGxQSWRzYlNNUGp1ZXI1Tm56OUlJL0g1bC9udzhjVmZsYkN2MUtHSnN4eHZDaVpyOXpwb2JoNW5PV0JibTlBR1pzWkh6V1BldTQrUFBrWFdZRzNFRmFtejJYbHk4ZUNEdjQrQ0wvVFBGSE41eEFWcWdPV2FFaVY0T2NyN0wvaVVadGNDU2FUZTZPK2YyQnN4dm9zWVAzcVVWbTZneHJ2TDg5eDJYU29lWDBNUC9TZ2FENXp6Y1JuTGRLOHBQTmllc1VKSUxMR3lvNE9TMlUxcTc1ZHlVZGpzMEFVeEZjZzdqUU5LYi9MV001YkVWQm5hZSttV1hOOCtPZlhhdy93eDM1ZFI3Z1hHQkpGdFE0dXVHbkZyZ3BRNTNhbHlmVDlzQXR5SnVGWGZOdnhhL1d2cElVNElGR2hhdXFVZzljZzRCSGczUi9zdHA3ZE5nZFp5S251WWlKdVp5NzlIVEFOTDNHNE54ak1EaWFRSWR1YkI4MEM5eUJ4a2ZRWGhhTFE5UGdlQ2IwMEdEQThXSVJjam1XZk5OWUxzRVZwVmZnaTh2dXdkRU5yd2JDZTJtMXduMUxGYTZwU3ZUcFk5MEdSdm5uc01KN1ppZzgzcVJ3YktNZVN1NU9TTHBWRjZML3NFRUhLeCtZNVVXbmdkQVN4bHNtbnErY3ZqNW9NdktEMGNQb3FmcXdhMms2L0pmS0dleEM4VEpBNGVoUzVuUmtmVXZpQUwvUmRDU3A5YjIwK245OVU5a0hhZ3dzTW1xNU84ckg2TEV3c2tTYXFIUkxtWTVFK2UrUmZpeXR5Wkk4dDFzRDFodndnenNhQjVZVkNydlNTN1VVbU5sNWg3UmdoSVJucnhHWEwxeW5oaGZPcnNHT3FoMUpBWkk3SVBlUUZHQUt1ZEtHYzFBeWFEVER1WnplM3cvdXFMc2dQUzFNTDZGcGNCSWFyemN3b0pzTXNqcTVqS1pjY0QwY0I2ZlZpaDNWdS9IUzZwY1R3TEVJSU0yN1A5N0FOWmh6V1ZPc3JZeWhKWUk3aVgwTlI5Qlp2aU8rcG82RXBzRkphQnhKRG1rbFJ4c2VUN0ROYnBOVUtoYjEwWXFWTitQaGhnZHdraVpKQzFnUW5ScmgyMzNwZzc5TkdNbFpHQ0xuSU50RDhLSkhMRjRROEtiWlpoMkJKTXVRUGRyNExMWlgzWTdTbkZycm1wWDY0b2pnUlFDSHZBQ2d2VUJTa09zc05HMWZwVmlWcVJteHN1MTR1UDVaMXkzWTRFaFB0MmlBeVI0SVNSZHdOekd3Sk9HOWlyM3VBc3NKTlp2Z2pvR1ZtK3RXYUMzOHg0dStTMkRudkdxakJEalJnamRGd0N1ejFJek84dXR3dXVPN0NlQll0TzdOelhQU0U5eEhhYW14Z0dYWHRINlAvZEd2WW52VjluajVTb05qWUVFck5jbzE0ODRMV2pMcmt3QjVrWFlHYU1PYmc4N3l0ZGpYY0xkcmZUWTRHc05JWW9DcERLNDI3QUY3aGhlM0RRQkh3TG9yTmlFTFMzelFOTGhpeXkzeWRlVHJPbXpBZ3VEWnF6bHkyNmZYVGRYeXdMR1doOWZoWU9SQjEzM0VneGRMZHl4MDBGS3M0aG9vNzRzTU42aEN2NlNGM1RaUDRmbFY5bUsyVXMvaCtoa2Z3Y3pKaTh3aXRoVys5ZmEwdUlRMXFzdEpKd01Zc2dESzlxL0l0SCtrT2NoQ05Yb3Ezb21EMGVjQ3dibmxzMHNKWURKd2RvZXBHbUZ3aml1YTBDM0kxV3RncjZPMzhrN2toRmE1UXp3OGFCVldPemE1bndYY1IzV1RBRG55bEF1NjU0dTFRRFU4QXNmcXFiZ1RoMXQrRkJpRk1VQ2FVbWtzd2QwMnp3a01yclQrQXdjaUQ2SzNjaFZ5UXRXdS9OQnlCVENHZHQ2ckRnOG5QQnVnSGNEa3hnRktjS1Ntd2xic212OTVIRzQ1RnJpbTZMRTJhak1Fd0ZFQ3QzTzJma1lnS0owaFBiL3FPMmd2Nlk0RDg0UGpjN2JYK0pZckw0NjRXeHpzSmh0Vk8zR2ZZbnc3M1gzVmx1YTZxaS9ZZ2oyMS81aXdxakVEL08xNmhTOHNvNHZxK0JXMjBva0JaQi92NzA5MGNNME1oUmRYaStDcHc2OW5XMzZPT3hmY2dkYWlKYWFXYUo4UFZ6NmtsY2xFT21XQUJXMFNZTGI1OGd5UTNjYzBVWmViRzlkVlZUdHdNSG9rQVJ5TENyOGZuaWZjV1FJNHAxLzFCKzdKRlU1aTFCdUhkaFFQTit4RmE5SEdlTGxQbjBPNVdBcWF3L3NjYXkxdldmMUlXV2h5ay9BWUlLOUx4eWRhNElPWG0xMkQzT3hXWEZXOUczMGRpZlhQZVBsc2hRRm9nYUFSVi8wcENOeEg1K2xSWDZSRWNCcFlyTHpWWFVMYkQ0MGxnVWxvRTlJTm1OeWs2MlNBY21IQkFwODBPRllydnJEc1h2eDJ2VWdmckx6cHdUcGQxUjhxT0pwWWh0WjBKU3RqYURhNEYxY2ZSc3l0Szg0UXNydGR1QzNMQ1FqdFU5b3Rua3YxUmRZKytjUVpuci8yQ1N6RmxyTE4yRnYzQ043Y2ZDd0JuSW9wdk5DcThKbkZDckh5Z1A0d3EwMWNrS2Z3d1RrSzMxN0JnQnlmanJjcEhHOTdEZTJsdXdCRUxXZ1NIQmNkYkxjNExvRFpteDE5eWdSK3NnRTRWWXdzb3hSaWFWeGJ5bTdBL3NoemdjR0xNZ0EvSk1wbnJxenczZ01XQk81MTdLbmRnL2JTSGdPdDJNRGlpZ2NISGxORW1TcHQyN0h6QlpnVkFIQ3F1VWpjY1J1T3c4c0tyVUozNVoxdTBoc1V2TkJUcEllYUJFRE94K2Jyd25aQ0FtMmc3WTgraE82S3RRSVlxMVFBbXhwUVY3d2dnUFdYL3pGQUhsM0dBR1gvSDRHcmR0VmR1UXI3M2ZMWjhRUndMQUxJd0pLVjJQWkhqNkM3NGpwa3VWV2RPUmEwWWdITWRvdmpwaDA3MTgwdW5mSFRRZ3lRbzAvcFBpdGRoYk1YbzZlcUJ3Y2JuNEdLdlphMGhCWU05blhzcmI4RE5aT2JmZlZVblVBWGladUZSMW5aMWZzeHIzeWswamJCR2szTkFjeGtrY0JUM2EvRXdKdUpyRkF4c2tMUk9NQ0J3Ukd3cjJCTFdVdThmcW9UNXhJakJwWjNvYlpqdytGQzJmcHlMSUNGOFF1dHdiR2k2SzNhamI2WTEzM2tRWHNEaDVvZXhwYXlxMzFXNjBFTEFpYmJzUkhwYmhsdlcxRDVUQUxNaXdQMGd5dEdUcWdHdlZXdE9CRGQ2d0lrYUllYW5zZDExZTlCVWZZOEMxcWxBTWJ0NmtTcmp5d0RiQmo3L3lhSmgxSUtSQStFck14WG9LVndJM2JPdWdXekp6ZUsva0ViM0pqMmoxM0lBQ2NMZ0FYR2pSWUtnSGFQUFBlUHlYd3NwYnBieHVNMlVQcVFaL1lNVHc2bGtDbEdVTlVqQTJ3VTRGMlVCS0NFbUV6Y1RxWnMvOWlGQ0RCYnVOQWdUUXlBbFFHV1lrbDhWb0JrWnlhM1l4a3JTOUZBWmtMR3N0SnZ1eWhqVVprdHMyVTJETXYyL3pYTkcxVGJQVEozQUFBQUFFbEZUa1N1UW1DQyIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjODJkNmIwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPldJTkQgLyAxMTwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiM4MmQ2YjAiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","elementElectronic":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzRmM2QxNiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2UxYmY2OSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlMWJmNjkiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTFiZjY5IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTFiZjY5IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZTFiZjY5IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZTFiZjY5IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZTFiZjY5IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2UxYmY2OSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2UxYmY2OSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFQb0FBQUQ2QUcxZTFKckFBQVZaa2xFUVZSNG5PMmRDM1JWMVpuSC8vSTh2QzhJR3NYUm9MWURPQ0lRRWhKUk1rcVZoNUNZa01jazVWR2xPZ3F0YlVkdHBhSGdhODJhMFZrekRrd3RENGtnQ0Y2Q1dLblZCWUlvaWppZHRqNm9Ud1pRV1lOMkdHMDFFb1RRYzJaOW0vMWR2cnV6ejMwazkwVnl6MXIvZFZqaDV1YWU4enZmYysrN041QTlza2YyeUI2Sk9NN1F5aDZuQWFRekFIVHlrWHhORm1nR0FPc2sxRG1LVEpEWkkwMUhKNjB1V2wwQmRQZFJWLzJhTEx3TUF0WmRxd2VBWGtLOWhlai9ISzF1K3ZmSUNyT3VNNFZ1c1l1d0xvYlZSNnNmZ0FGYVoyb0ZBUFRWSW9nOUl3RE11dEFFQW1OMTFqZTdtMkZkQWExQlVnNmNNSW4vNnkwQXNyVktONW9GbUVCZ1hRU3dIdnJHRTZ5enRNNlQwRXBRVWxDTG1wODRjUElGdUFzTTliSEFNd0ZtanppQmNaYll4WURXVzd2RGZnTFloVm9LV0QxV0x2OGNoL2U1YUc1dVFQQ0RXdFJVRVVBTHVJRUEraHNBMlgxbWs1ZzRyY3hNUEtSYlpHaURBSndqb2VVZ1owd3BTdVlUc005eDJDTVJPRllEZ2x1dXhsVmxaK0dzWVFMY1lBQm5hNEFjSTN2NEFNeTZ6eWpBR0JxN3IxQWNjK0NjYVNqWGdWTmNpNXJaRFFqdWFFS2pKeVhCa1pyUStPRW1iTHgvQ0hJbkRrSHVNT0ZtV2YwTmdGMjF1QTdNSmpENk1Mc2JabW9mbG5TWTRHcFJVMHpBWERRZmNORk1zRndwK3BtVWdQcmhMYmo1ZmdBRkJyaHpCY0QrK29GeEJNQXVIZDM2elBaVVp5Tzk3NjFUOTRCd2krY0xhSGtyc1B4aEJpYkFoS0J0d2tiM1R0enViY0Z6Tm5CS1FhemZVb21LYWdId0FnR1BBZmExQUdSNGRPNHdodzJZekJiNzZoczJVQU5qYUVNSldEbks3dndmSEh6dkVBNGVzMWlVQW5ZTGJ2YUdJTmNiaFpGS0JOQUdqbDFvRU91WGFvQkRSZnc3VjhRL0JzajFIMXNmdDlFNlhCeVR3TGg0bHNwbGxhTnM5cXZZOWFLTDVpYVdoUEFNTm52emNLdFhqUEhlTUF4VlluQ2tjcFI1VCtNcEU5NXhvUVByc0haUk5hcUtkZXpNRllVOGkrSDFqRkErdEJzWGF1dmFkOU5QTGljQ0hNdUdHeUpneFd1dytsRzZzWDR4NjNiOFNNRVpocUd1MUNpTURCUEIvRDdtMlFCS0hhaEcxU0pLZWl6Z1dBeVBtd0h0cXY2TFZJODVvb0FPYUhjMFdFSXJ4dmhyMW1EMUlycVJ3cldGNlJsc0RyT3FXTUN4Q0NERlB6K0E2N0IyeHpSTS9RR0FVUUxZdVZyU0Fuc1o4RHFmemdEOStvcU9mbEpsSEJzczRvb0N0aEFMRm16RDF0Y3RNVWxwTjNaNXRhZ0pneFl2T05MVnVNcGJpQVcrOEE3aDRPRmxXUHJrTkV5OVhvUGlRcC9oY1IrMGwyaGltL0h2dEhDZnBrdmtMTXd4dXZYcXlYWGdTRjFlanJLYVY3RHpPYjhzOEhmNEwrOG16QW1CR29GTFRibFJGUFo2ZnA4S1RQZFdZTGtyYXI0d3kzNFhiMy80SUI1WUVrQmdYQUNCd1N3TnNhL1J3T1lSQ0ZzTm1MR0hMWTR4dEg3QzFZU0JxMFpWN1Rxc1hlR2krUk9mdWt1NU50T0NSclFFRjVjTWkyMVJQbGhpNnZhWm1MR0FBUW9MWkFVTWVOMHpIWjR0VzVUQUJvZ0NWNEs3dkJwVmRVMW8vTzhtTlA3RmxueFFJa0hRZEphWVRIQ2VMQjlzQUVYOVJ3Qm5XTUNkTGR4bmIzMzljaUEzSThiL2JIR3NteEhIR0JqVlluOGxvQTJiaDF0dlg0ZTFDaGhMM3FSWHNETUVUS1QzclFaWGhFS3ZFaFV4Z1dNOWlBZklUVm85d0JFMDdsK0N4YXRHWWVSVUFVNzJQOC9VRHkyMzdHVC9NeTN0TTNPNGhjZkllbWhnWElNTjFCY1FrZ1Bua2xyVS9IMERnanRkSFA5UVFtTnc5S1RURXg5akRQT2lhU1F1VStlMWVNdzdnUDF4V1NROUxCUlRWNkhlM1llOUxWcG8rdk1ldkFPM1B6UUtJNjhVRFFQV1FDMEpMeTMxWDdUeE1ZYkdsaFdDTmcxVEN4c1FYRXZBL0pJUEJoWWgrWWhMbDJHRU9wZWgxUFBnZVh2d1p0emdXQVJ3RzdiNnhyOHRlRzUzT2NybUF5aXlnR09aNDMvbVBKaWt3SXMwUHRiYnFITTR2VmZBbG1IcFR3L2g0RDYvbUxFSkd6MXFVNW11S2xIZ051TnBCZTVsdkJqMjgzakFrWXBRNk5aaHZ1c0hzQW1Oeld1d2VpdGx4eHJnWDJ1WjhDUkFHN3d6a2dHdG14aHVZU3Nib0ord1VEMFdRR0RrTkV5dE9ZU0QydzdoSU5WRUxTNlVnVkZmVWZZV0V3SHVNZzJuRXRPOXI5R2t3RkdpSTkxbmE4Q3hDS0FOSEdzTlZpOHZRdUUwQTk1Z1kvQzJkeklBY3ZJaExVeU9qL1Z6NEF5UWtuM0ZOVmhOd3kyZitiZ1Y1UllwWVdpclZZMkkwZHBJeS9DTHVNQkZpN0UveEczcTRiTU4zR29kdUFsejdzbEJ6b1FjNUZ4c2NaMGNXbmdXbWpsNG14Qm9YSmZ3SHp2YkJDZjZpdFlXRlVuR3NkWWtHL0ZBcTBhVjE0eGozakZ0Y2ZmaWJ2WHpSTGhoZmg4U0EvU0xmMC9qcVJkdndwd2JBZVFiNE1oTERSRDMxR3lmZFdwTG10OU5tN05NUGlqaHVFQkFHMTJMbXYrUWZVVVQzTE40eHBaOEpBWGNTRzFSVCtGSkJleHJIRkhuMnpDdnJSWm5CY2Vxdy95SUNVdzlWajVmaXBKcUFTNVh3enRMMzljK0JyeTRMRTlhbTlrUURrRURjTEVHZHNjR1BQR09pK2FqdHQ0aUFhTW4waHhtU1JhNHk3UzFUVWU1aW0zMEdVN2dtT2ZoTDk2M1VSdjJta1NESTlkUElvQTJjTnFsN3FQSlRLVW95UmZEVnVjSTY1UHd1c1lLeit6bU8wTDB4am1zY3BUVnJrTDlMMTAwTndySk9OWklGeENseUhVVHJkRVlwYzdQNEZjdVdka3hOTGtFN1NpK2NpZGpZdGhyMmlvL2dDUnFna2RxbiszR3JyMnpNYXN1Z0VCUkFJRWNraWl0V09aMENkOURqa3gzdDRFclIxblJHcXgraERvSGZoOUt1RVR6WXIxa2FqUkdxWE1WS3J4ak9LbytTek8rVm03eWYvR0pkeVhHSmZYdjI2NDNXdjl6RXpadTF3QnQ0THJIYW5YUzJpUzRjeTdDaGNQTFVWWkh3UHlTRDluMVNBZTRQSXhXNTZld1NjR2lwT1M0QnZjZTNnbUJUU1U0RnQwWEdvNktBUENSaWJoMmdnRk9qclJIdERvR3h3bEpDTnc4M0hxMzMvalk2L2hkYUJRNjFndEpsclZOUjVsM1ZHV1JKMVJzNDR5U2ltOEpOOVhnMkgwK2hIL3pCZmcyOXJ3TDRKdEdOMHBhWFZSdzNUVTRIcUVPM0lkN2YyNytJUm9mVzRwZmhENll4ZCtuREZ5ZUJrSkZOb0U2cmhNVEJ2Y3IvREx0NEZnek1VT04zb3VDUFRSd1N3bWZBMmNnU1NlREhPdDhoNFZrWWlJenlZdElKampLRnVXZ1pqbzFXbHNiOVNUcEJyQzFTWEFyc0V5OVpnenkwdmxadzhDYW8rOCs0TGc1SFJWYzExakFMY0hpdEFNYlpWamJrOWdZaW0zOE9SbmNmYmduNDhEUjFJa280UHEzQmx6ZjB3SGM2RkJzSy9lYThGV1l0WkdPNDZnQ1I3V2toSHdhZ2VzajRseEVjSnlZOEN4aTFTU3R3L3lIVFhDWFlIamF3ZVZwRUJzUWJHRnRCSkNMNzVuNGRoam9kSU9qaHNNVVRMYUJLM1RnRENicHdkamVvcFBpQzY1TEhPRGNTekE4NFFWMGE0cnRjcFM1VGZoS0Zkb25jQ3pVdGFkLzA4L28veVpqVWtLTDd3UVU3eDBYWEI1R3EvTUdQQkhxa3NqUGVCS2M1LzBSbjdoWDRQSzB3Mm9ET0tmZGdCdXRMZWQ2bExoZjRjc1cxcWE3SmdyYyszZ25CTGs5ZytzcXdIRnZjbmltZ2N2VElJSllaN1Uyblppby8zc1ZyNFRCemhTbEU1eVpLYVc4YnZzS1g2cmtRMmFTWmltd09UWEZkN3hacGRmaHdPVnBBRTlnWFl0TTBnYnVFU3pQaEJxdVk0TmphN3NlSmQ2UkNOWW13UzNDd2l5NGRJTmphd3RpZlVScms4WDNqL0REc04vTldseUt3YkcxbFdDYTE0Zy9SN1EyL3JrSDE1dUptVmx3NmJTNGVLenRoTzZZSE1VUkZVc2srS3pGcFJDY3RMWWpVV0xiS1hBMDh2MnBOdzZYcHh0WXgwMU8yTm9leDJOUnJVMFgzK3AxNytQZFVEWko3MEVQUUx4cWIrQzhWSUhqbXpjVjErblk1a2EwTnBtWTdNTE9USEdUSFE4Y1c5dmFHSzNORmVCZXhnNTFnNnBScWFhang2TUtsS3RKdFlVWW13WFhXbmgwODcrSTBkcGNJOWExUmd4K0Q5NUlaQm1SZm90YmdlVTh4eVFsUGNsVmVGVDFIWTliZXBKdURLSUIxbmpFRGVxZjRNNWtYVnRhd2JYNE1NbUliZE53bmZkbEs2ek5iYVhGc2JXOWhUZVRtWnk0N1JZY3U2alZXQlZ6YkhNVElBWjNCLzRoN0hOa3djVnhFeWJpR3U4ei9GK3JyTTF0QTdUWDhmdGtKRnJ0MytMNEthL0h5cFJhVzdPdS8yN0Q5eEp0YlIwREhPbGFmRXRibTVkU2E5dU5WNU5oYmUwZkhEL2xOSTRtWnlXbnl0cm00dFprV0Z2N0IzZlMycTd4UGsrRHRiMkczY215dHN3Qlo1bHprbkJyUzNWc200dGJrbVZ0R1EwdUlib2FWN21mNDdDYXVVVVRmcWdZamxVbmpKbGVNVnFiS3JaZnhzNmtOaFBhUGJoSFVhOXVaRE9hMVRrK3VaNkw0M0dCNC9tWE4yR08rdnVwbXNxWFNUR3V6UnFIeTkzWHNNdDlGMis3ZS9DbSt3ZThGWlBleGg3M1Riemhmb1FEMWptVzBheHRaNHF0TGEzZ3pBOUNUMnBibFk4eFN2SCtYZ0h5MVhrQjZuem5XZG9zamFlcDM0Z2IxTytQUVY1Q3JzT21UQUlYQm84Q2VycFVnSHgxWG95SDRoajZPVGtMN0hrOHIzNlhCbHlUK1JrenBzbWNpZUNDVWVaYUNtdlRaY1lKN3p1WW5RV1hMbkQ1R0tQT3RFRE1TWEJIWTdLMnJkaVNFbWhaaTR0eWMxN0hiM1czeFI4Y0YvUzBJc01NMUdiQnBkTlY1bUcwV3RYbkkreFg0S2lnOWdQSE01eC9qVituREZyVzRpTGNtQW00eXZzQ2Y0bzRCSFRxUy8xSHZWcjhYUlpjT3BPVE1kcGlya2VwdHFidzc0SGJyRzB6Tm9mRnhxekZwUUZjdnI3NU4rSTdvYWEwRGR6SlNiSW4xSmY4SzFHWlVtdkx1c29JNE83RTdSRVRFN2EyQm14SXViVlp3R1ZVQVo0V0ZlaXV5VC9oSDMyN0p0d2hvYThkMDVmOWs5MGxPZDA2SjJrRlY0K1Z2dUJPTG45STFoWlVyMjFOV3kyVHdmRkdmRDNFSnJMV0wrL2I1bFhTRTV3T0ZTQmZuWjhWYTFUYXJLMFJYeWhybzljU3VGUi96aGpCRlRod2NrZ0NYTXdyQzhVRExpUUs5T2xRUHNhbzgzOWl0elhHY1d5anIyZlI2Nmc5bG83UG1TcHdmY1NHNkJrTmJveUdSMnRTbXVCT1pwS3UrcklJZmYxWWdqNE53QVdTQXM1Y0VpcWQ0SW94bmhhaWFkRTFZV3Q3SEd2U2FtMnBBTWZyVmZMcWVXckRuNS9pcmlVUzNGdDRJN1I0Tk11Y1k1SEtteklGay9TU2g2ZSs4TWpXOWlkODVrM0ZsSFNBaWpqbjVEN2NHK2JTOTJGdnE5YXJqTGpRcUFtT1JKMTRXakE3QWpnelFDZjg1dVJydDBlTHJGRnhIZDdXT21sdEsvR0llczFZRkNRYmxwbU1XQ2NOMFdxNnROQ29lVDh0NFByRUMwNHVDNlZVaC9sMyt6VnRHV0E2d0JWbzEwZkxHcktiUExWcW5xZVdqSitFaWFteXNxamc5TXF3MWpXdDkySHZidzF3dmVKZDJwY1gwdzZCRzRhaEY5WmgvcDF2NFkxMy9RQnV4SWF3dlV0VEFXNnN0cUo3c1Noc0FQWFU0alRMVW1WdHZ1QW1ZNUo2c0NVMEU5eEdiRmhYaXBJeWhxYkI4VXJvbldNQng1dEZ5TzFZK3VsZ2Vla1VUSjZ5Qkl2djM0ZTllMjN3YUtGb1dqQmFBelJybDRUSHdMRWF5TVA0ZVFnY3o1RThqRS9WeE5wMHhUQnorWHJiWXVRTkNHNnRSYzJQeWRKMCtpL2x4THBSdkV4UU9MdVVOUjFaMzZVTWNCTWFkdmhaMzI3cyt0Sm5aZlNFV21TQmRwVlBvaUUwOHMzV3Rqekoxa1ovVzhxTVkrWitBd2E0QXd6TWdSTWc2YTFhK3V2VmVlUGFNRUxDTS9lSTZ5ZGNwNElYUUNCM05tYk45Z05JSDVEY2d4L0FSSUo3Q1MrRUxPNmt0ZjFSZlVVcm1hN1JEeHE3Uk52OUlHQzBjUlJ0SUNXaGFYQVNHdTgzRU5WTjJxeE9icU1wTjF3UE1EaXQ0dG1ZdFdnM2R1M3hlOExvWXN5OXV4TVpBLytBTjhNMlFDTFhtVXhyWTNCOExiUytNbWVMUHNsSEkyM05SbHUwOFo0NkVwb0dKNkZ4SmhuWFRvNG1QRjVnbTkwbUtVZHM2c1A3eHFudFcweGZMaS9FS0IvQ1lvTHBlbUxWbFJqbmZZd0RvWm5NbitJVDlSV3QxcjZmellwSVp0M0tHd0xTSnJ5MDM0RmYyR2hBY0hzdGF1cHlrRFBLdUdjNU1vL3cyUVF3N2cwQXpRMlNiSzV6Z0k1OTU0bGRtWXBvdzZRMVdMM2RiMXN5di9LaHRUZjRXNWpnL1JtZnFmY21lTFNVQi8yY2JtNHl3VEV3di9UZVJmTitBdWJBS2RMSkhRTTdWOSszQWNiR2Y3enB1d1RXNmwwYkpjQnVCcnhlQXA2NUl5OEJ2TEVKalMvNlhSaHRsc2ZMeXJjRzNGZ1VxRE90UmNKZmsvb1lIM3QvaStJMlcxczBjUFRnMlR5SzFrZEJySCs4RmpXMTNMN1M0QmlZYmFkR3VXZGN3cmFhdHNVOXVVazdBelRoWFZ5T3NnbHJzUG9lc2o0VEhHOVJ5UURqdmJHRkdLdk9OK083ZXBrTHovc1hQSmdRYS9NREp6ZjNzNEVqWUpXb3VJNXlBQWxOZ3h0a3VFVytqNTJUdVRlNDNNblIzQml3QisrYnFoVUN4eHFGa2RjRXNiNmUzSWRmTExnYmk5UW1DcXhvZFYraEJ2Y0RmRjlCK3dEdmUxZGdYS3RCbWE1UTZpNzgySHNKT3lLbDl5L013UTEzRFVIdWNMMko3V0M1MzU0V3Q3QlN1cDIwSDhET0JrQVovd2JxK0hlZUJuaCtKU3BtQmJIK0JUOTRPN0NkQVBxQkM4dENDelc0dVppcndIMFBjOE1zTVFIZzFBN0V0SStRWDNwUDI3SlZvMnFoQTJjOHpSUVEwQVliY2F4bmhBM2NVM3BJZ0p4NXlnM2QrNG05UUJuZStheEtWQ3pjaHEydlJRSkl3VDhTdUFKOXd5bW16Y2FzTnJ0R2k1VzVmaTBxRjgySDFtRnRmVFdxeGp0d3ppY1owSG9MWUF5dHpic09KeEtlQ2RCTVlIb0xnT2RMRmFHd3VBN3ovMzBidGg2MHdhTzl3Mm5VbWdINmdTdElrR1MyK0RiMitDWWZMMkhIczFNd3VZcUJHZUQ0bXMwOXZ1WE9pMGwzaTdFZU1xaWFoWHN2N2R2N21lQUFmSU0wQm5tbEs3QjhqVi81OEFIZVV5bSszRUM5Q0lVdGVwOHhUSStMbE42N2MzQ0Q5eHU4NWhmREtDbjUvVUlzK0ZreHhsK3FlNG5tOVhEblExcVpMS1F6QnBqdGtBQzc2Zy9QQU5sOW5DbjZjdDlnemNTTTJVR3MzK0ZYUGxDc29TU2h5R2Y4TDRaWlZyN2duc1V6TFdhR3liNGl0YW1LTVg0U3QvdjBOWndydG9MbTlONHg5dktXM1krTWhTWVBDWThCOHI1MGZLSDlKVHh1bjgzRWpFVk5hTnpoZHlPZjFRQXRCYndiU1RadzlENU5hS1JZWmdNWDZpdnFMYlFsTkpZRUpxRjFPdDJBeVVPNlRnWW9OeGJzTHlWNm53cmdFaXorMXcvdzNuNC8xN1VDeTcwS1RJOGIzRVJjcS9xS1pHVU16UVQzRzd5MlZmY1ZMeEF5aDEwNGxqbVcxRDZqM1dKcnVpK3k5OGtYenZEQ2VwOEFScFNpWkdvOVZxNzdISWNQMnBLRlY3RFRld0QvN0pXanJFWHYwNHlKMUZla1FwOHNWZ055cFNnWk9vU0QrNlpoNm53QUJRWTBDWTZiRHFaYmJCZkF6TVBNUG1VQjMxTUQ3Q3RtbGxINU1JSlZpcEs1NjdEMkJiLzAvQlhzREd1ZjJYcUxBcGdOM1A1bFdMcDhHcVpXYTJpRE5DenVlSERpMFV1MHFVN2JPTlpXZ0Ywc0FQdnFtOFFEdHdHR1IwVXVGYnRIOUY3a3RoYWE3SC9LdmlLM3FXemdnbGkvcWhJVkV3UXdWbzRBMXRmU1Yrd1F3Q0xWZnd5UVo1Y3hRRG4rTjRMcnBXcFVqYWZpMTBYeko3YmVKd09NQUl6N2lqc3FVWEdqYU0wTk1zVEFUTGZZYnVKWWF3K3pkY1pmT21HQW5IMUs5M2tlS1lEQTM5U2lwcm9Cd1cwdW12ZjV3ZkVCdTc4ZUszODJCTGxGc3ArcUMraUI0bUhoV1ZabTl6N3RuWTlNT2pvWnM2azVnZWtwQ25qcSs1MnQ0UTF4NEF5aW1iOENZRFJ3Qkd4bEtVcXVrUDFUL1o1bkMyQjlPbW9jUzRRTFpldHpESUFEK0VacmNJTUV3RVV1bWxzTUg3azQvdUVtYkh5c0ZDVXpwTlVLYURaZ01vNGxaYmlsdlIyMjlwa0UySWNCR3VCSXViV29LVzVBOEZFR3VBa05MODNHck84R0VQaW1BZTA4QVl6amFqZGpqQ3dMTElIamY5M0ZsMUw2aXdhMjdNd1BMa0xocEhtNDlZNkxjT0ZZTVQ1b2drdnIrRmhIQnRoVEFPeXYzZWdBQWRBY2tlZnhNVm1QWmRSd1MzczhvcFVQZmZTWjRjbXBGTExFc0hVOXNzQlNBTzhNSDRBU29wODRUbWJzK0ZoSEJOaFZ1RkNidWxsZ1pZRmxXQkhmeFNJNW1NbHhMR3RsR1pySWRNcGExdWwzbkpHMXFPeVJQYklIRW5MOFA1YjhyTDFJZWhuT0FBQUFBRWxGVGtTdVFtQ0MiIHg9IjE4MCIgeT0iMjcyIiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjI0MCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCIvPgo8dGV4dCB4PSIzMDAiIHk9IjYzNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2UxYmY2OSIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIGxldHRlci1zcGFjaW5nPSI1Ij5FTEVDVFJJQyAvIDEyPC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2UxYmY2OSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","elementIron":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzNhMmY0OCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2NjYmRlMiIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNjY2JkZTIiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjY2NiZGUyIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjY2NiZGUyIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjY2NiZGUyIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjY2NiZGUyIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjY2NiZGUyIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2NjYmRlMiIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2NjYmRlMiIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHNEFBQUI2Q0FZQUFBQmVIR1oyQUFBQUNYQklXWE1BQUFQb0FBQUQ2QUcxZTFKckFBQVkxRWxFUVZSNG5PMmREWEJVVlpiSC96YUVOTjhCUVNCZkJBaXNJQ1IwdmlRSVJMNUdCb1ZvQklGZ0NDRElsd2lLcm1JVTFFWEFRU1FFMEFIaTRFZVVLZ2FMS2F0Y1NzYUk0NjQ3Vk0ydXUxWHVxcXNydW1YVlVMTzRROVZhWmNRVTcyNmQ5KzdwUHUvMjZ5UWRPaC9BZTFYL1NxZlQ2WGZ2L2IxN3pybm4zdmN1NEIvKzRSLytrWWpqT2kzL3VBSWdYUWNnRUVQeU16N1FUZ0FzSU5TbEdaa2cvYU9Eam9CV1Y2MGtBTWt4bEtRLzQ4UHJSTUNTdGJvRDZDblVTNGorRnRUcXB2K1BlcUZ2T3R2UkxIWVZ2WXRoOWRicUM2Qy8xdlZhS1FENmFCSEVIazBBOUUxb0FvR3h1dWpHN21iMHJoU3RnVkxCSkxmRTMzb0pnTnhicFJuMUFTWVFXRmNCckx0dWVJSjFnMWE2aERZM0IwWGxCWGdzbUlSQ0FXNm9vZDRlOEV5QS9oRW5NSTRTdXhyUWVtbHoyRmNBRzY1bEF6dFNnVU1YZHVGclZZUEc0OHZ4WlhrQjdpR0FIdUFHQU9obkFHVHo2UWN4Y2ZZeU0vQ1FacEdoRFFRd1JFSWJuSUtDMGh4c0ptQVhka0dSQ0J6citISzhOMjA0N3JxaEowWUxjR2tBQm1tQTdDTzd4d0RvbTg5bWdERTBObDloUHhZTTRIcVhrcEVWVEVaSmVTRXFmN3NDcHh1cW9hUlVOUnFsR3FyeDdZbjdzVzFZZjl3MnJEOUdJNEFiWElyMFBnYVlwTVhqUUQrQTBZZVozVEJEZTFmUVlZSXJMMFFKQVZNMStFYlYyTEFzS2VYQUMwdEEvWGIxSkd4REFFVUd1RlJ0ZnZ0cDlkVFJKd1BzZXEzM1BqTTkxY1VJNzN2cDBEMUZtTVZNQVMyL3Rod3ZNVENXaEhaaUpheEhaMENkV3VNSnp0YXg1WGh2ZmdnTHdnQWQ4OG53R0dBZkQ0QU1qMzVlTTRjWE1Ca3Q5dEVOTmtBRGM2QWw0VVlDVnBhRFI4L3R3QmZuZHVDaWhNYmdDTmpxaVZERFVxQkNtWTRJb0JjNDluL0hsdVBYTmtEZ1J1SC9Vb1gvWTRBOC91UGV4Mm0wYTg2UFNXQThlSmJLWXBYbG92TE1SbnlvcXZFanEyRTNGT3ZkVlZEcnBrQ1ZqSVFhUGNSUlNLZ3NCK3FkbFZBTnU0U3E4YlBRTjBjcnNYVkJDQ1hCQUxKSVlpRFBZbmc5bWhnK1hEVW0xQ3RyMzAxZnVSd0lzQzhiWTRpQWxkUXR3WkdHM2ZnbXltZnRkclJwS2xRb3pZWmxTWVVNRWN6MUpRS2cyUXVkNy90bVFRaGJnd0dVZUlCak1UeE9CbHhWNDcrbXhtTkJNWUJPMGVZb1RVSXJ5Y2JNdWlYWVNnM0pnRXh3NzY1eWdMRmFBbzVGQUUrdDl3Um42MmdsVHM4Wml3MEFRZ0pZcXBic2dUME5lRjJ1WklDeDhvcEJmYVZLUDVZbS9Jb05iTXNzUEZtL0h2OHFHMUtDTzdNUnFqemtoaFl2T05LMEc2RzJ6UFlHUnpxM0RlY1BMY1RiYzhiaVRnMktCL29Nai9PZ1BVVVMyL1IvVjRUNU5FMGlSMkZCSTF0dlg3bkJya0pKbUZpV2cwVWZQNFNUNFdERGFNaFBIb05hT1RFQ0tpZlZVQnFzWnFTaytIdm1qWWVxTGJlSER6em1jeTRTWFk0dm5zUzNMOXlGZlNuSnVDVWxHV2tzRGJHUGtjRG1HUWl2TVdDblBiejhHRVBySzB5TkM5eUNmSlFmWFliRHFnYm5YRkdpZ0xaK2l0M0lsbFJPTkxpNFpQUlk2OUZwN3VHRFI5UmFYMUdBSnhtZzZJR3NGQU5lY21lSDV4VXRTbUJrVm02SUFwZUVpUXZ5VWRWUWpmOXFxTWFscUliYURmWE8vUTYwMFlQYUhKeGloUUZHZytQeEh3Rzgxd1BjSUdFK2UrbjZ5NG5jVGpILzUrWEh1aGwraklIUldDeERRQnU5YmlJMkhWM21BR1BKUnZyNG9RZ3dWbnVCQzJtOWNKZHRKcVBBYVozZGZ3OWVEV1hnRGdGTzVqK3YxeGN0cCt4ay9yTkQwbWZtZEF2UGtYWFh3SGdNTmtCWElLeGdNbTRxTDhTcTM5NkhqMVFOdm0zWWpVdFMxRGluMWtJOU9yM0ZQa3dsVk1iNUtJQlpPUW5xdFVwWVo1K0ZaZlpBTXFlbjF1QzdSNmFoT3BTR3lRaGdpRXRPR3d3dzRIWEkrSys1K1RHR3hqMHJERzNPV0V3NHZnSjFCQ3hXOE1IQW1nZysybGFwMGVCWUJMQitmVFE0MW50cjhNZXlFRFlqZ0dJUGNDeHovczljQjlNbThKcWFIK3RsakhNNHZMZUJIVnFJSjg1dHMrZkhvbndZNmNSS3FOV1RvMDFWWndJM2VnaFU4WEJZVmJOZ2hRRkdKN0ViNjViaVZObDRMTElCQW4ralpjS1RBTDNnWGRjVzBMcUo2UmJ1WlFSdGlCeVBwWFRIK0RsanNlamNOcngvYnBzOUpvcHk5Z3hzeEVDbzRRTWRXTGNNZzVxYUhRRTNQcTM5d1kzWHJ3bldMY09oOG9jNnJ5ZU9nSFhMY0ZnTTBBc2NxMjRwRGhVUHh4d0RYcG94ZWR1ckxRQnk4Q0Y3bUp3ZjZ4dE1RbitwY0Y1eFBDcnJsdUswMm9QL05TdW4vWUlkdVUzTWNvTlpNd25xc3lxb0N6dWhkczZCeXN0d0duUjh1cU8yQmpkZW5DY3YweWtEbGVYTEo1Mnk1YVRhQVpFMVBnMVdiaXFzalZPZ1RxeUF1dkM4STNQK2oyWXZWazdFTTRQN1lQcmdQc2oyTUozc1duZ1Ztamw1bXhCb1BDN2hrdzB5d1pXTlIwbmRVaHdSRTVsUkltQ2hWS2o4ZEtoYzNSQnp4OEk2L1FBczlXc282eVVvYXgrVU9nejE1Vk5RYXlhN0d6YTNEWURsNnUvbTMrbWNkRzRxQTVXRnlrUmwrM0E5MUozam5Jc3NsK3FRNmlTd0dXQlVmYlZsZWVkK2ZMaHlJcFlEOXZJSkNZNnNWSC9ScG1iNkxIQTVZWDQzM1oxbDhFRUJ4MUFCTGErOEFQc3B3MjdNUUlkMWNyVURqWURsYVI4MmVRU3N1Z3BZUDlLazV5R294ajFRamRWUWwvWTZyNjJYb2RUTFVCODlDRlUyM2cwd0p4R21NOVVOak01QjU2Snowcm1wREhaWnFwM1hWTWFmcXFIcUtxQW1qWENnNVEySkFLeWFDVlcvTnZZQS9zaGkvTDUwbkQxOXhPQ3lOTHdiZEx2Mk51REYxZk5rYnpNVHdtRm9DQ0JiQTN2aytESjhwbXJRNExGMHdBYTJjU3JVVFVNaXdJb3lvYmJmRHZYOWRsaXFGdXJTUGxpTmUyQlplOTBWdFVIcUJ2dTVCdXFOQ3FpU2JORkxMc2NzNnUrZzEvU2RSNWRBWGFReUh4S2dSRm1vYkRaSXNnYTFVUCt6SGVyWjI2QUsweUlBYjhtQ0tzNXlBSHFCMHliMTZ5T0xjYWgwbk4zN2VOcHFpT2g5RWw1U1MrR1oyZnlnRUgzeFlGWlpMc3BmdXhlL1V6WDRJU3kzSC91QktrQ2dxSmVSZWFUWHE0cWgvck5LbTZIOXNCcGZoR1ZWZTR5UklnMW1RNzFVNDBEKzYvT3ducDhEcXpEVEdZVG5rZExkQS9PbVJKL04wNjhMTTJEOWFnNnM3M2RHWFVDeHkxT3R5N3dmRnRYaGl5cW90Wk4wSkt4ZEFMMHV6NGM2dGM3N08waG5Ic1pYbFJOUWxkSVR4U2s5TUpna2hsWXNjN2xFekVQT1RDZDdnU3ZMUlhIZEV0UTI3TVpacndHcDdjZG1RSVV5N0VxRUcrbnVYRmdmVVJpdC9RV2JvVmdWOHdEby9NOStCL3JYVzZBZWRQS1g0WXVEZTdTWDZHL2NxS1FOVThRRnRFK2I1ampLdythYzZrS2l1bEVkK1dLaXVsTWIyTXNubWdCNFlpWHFiWURlNEpKYjJ1dGtiNVBnaG93WWlERmx1YWdpWU9GcEZxTVFkclNvb1ZGVVJwV1lTbjdzWGxnL3N4L3pNRVB4aUgyT3BTK0FmM2pRYnJBd0hDOTQ4bjM2TFAyUEhRaTlIUEdwclMwUCsyV3EyOFZxV0srV3c1cVdyUUZTRzJSRWxrK2NlYmhKZ0xXMzNZanBCamc1MDk1a3IyTndISkNFd2EyYmdxZWo1c2YwU2YvdE1UMExuUmxSd1ZDbzdYZkErbjZIeXd5MXVvRmlOdGhCeHplOVZRRTFiV1RzSGtkL08xb0I5Uk5CU3NBRjVGVWVOdWRrZW5mY0FhdHdxTHROeUh6dUxZc044TFBOK0J6QUtDTWJKWHRkcytDU05UaWVvVTdaTmhzSHpCTjk4Z2pVd1hzaTZ6b29TcU5HbWpFSzZuTXlRNGUwSDJ2R2I3UldGcHRQK3YydzQvekpoNXE5N1A0SmVweDEyUGxzdkdZeGp2TFkvdS9TQWNmL2ZmNEUxRFNkVEpDcUtJUjZkN1Zyd0c0SGMrZWV4WGtLK0lKSkdFRFN3U0Q3dXBqVFFqSXdrWkhrQ0pJSjd1UTZxSlVUM0F0eXVHQ0xDcURVSy9IN3NWWTNXRFhVeFJlZzFCR29Bd3NqUG85OTJyNEZ6dDh1dnRnMndHTDZ2MWVjdHBCemZsS3UyZmZZNERnNTNTeTRwSmFBMjA4TlpLeWs0Z0l1REVHcEErMERUYkdwMG42bXBpd2FITDNINXJHOXltUFgvWURURnJIQTBkS0pac0QxYXcyNFBxMEZ0eWpQR2NTMk83akRVUHZ1OXVoeGR6dC9hM2R3THp0dGNabmdlZ3MvMXlRNERreDRGYkdkSksyYVphOGNqb0M3QitxbXdkNkJnQThPellLalZOL3NHNDNGU1E2NENjRWtwSkgwWkd3dmtVbUpDYTVySE9Dc213WjdEM0lYNWNIU1BjNXF4eDVuVWEvYVA4OHBBNDJqN0xGVUdpeDZUL2U0ZGl1UFhYY0huR2NiK2VCcXJnbHc1THI4SHFldVVuQkp3bFJ5Ym5KTWxLbGNDT3VtVktOQWRJV253MXFVMzhHbU1oMVdmb1lqZXQyaFBTNC8waTRtdk5sak9nNmNPMUtpS0M3ZExtekhSWlh6bkRMa1U2NlUwazNwem5zZEZsWG1PMld3NVFhbmZIQTFQamkveDlYNFBjNDNsUy83cHRMM2NmQ0RFK1VISjM1VXFhNnVxSktTelB2Yk4veHUxSk9xTVljREJ6dWdQQWM2SnpnVkV4ek54eDJCYXVSbEJtMDhubXZjQS9VenpYKzk0Y3k5UllHaitiZzY1ek9KblBXT09ibExzK3RVNXlONlB1NUtBWGR6RnRScmk1MDFpRHp3YllzR3V5VFhYOUw2a3cxT1k0UWJTdXYybTV5L2hkZVp0TkVFcjF4T2VIR3Ywd2IyOG9VckJSenJybHlvMDdUQ1NUZHM0NHVKYVRCTFh3aVhEdWdWejFWUTYyaUpISy9pTXNyQjc5Rm5lR1VYL1MrVkp4SFd3TFhpNjJXb0R4OXc2dTVSam80SFY3c3d2TVlrVWhqS0RlcjhZSDVtNVBmVmsyQjlYdVhrQ3kveFdzcFc1REh0TlIyMHJuRnZaRkhPVGxwam1lV2NoM0tUZVZ3R29Uek9XMmJZQzNqcy8rRkZUSTM2TzF0ZG5qMWlqVWtWckRXVGpEWndsdW1GM3hQcVVIRHV4Q241RktFODlqTVpVQVg2Sm9yejI1MlZ3UEV1MmpITjBPdUxvYWFPRXVmaHBYQmE5SHY0L1hUM2UvU2EvdmZOSlpGVlgrRmVFKzhpcFZxblRsUTNxcU45SGwwbXN6ME1jRmFuQldjMklyMitkYVN6bER5OFRLNlpnTUZ1MEJjakMwLy9RT3NvUTdHQjVjVm9OUGs1YW1EK3pEeDl2d0N2MDJ6T25JZkxleGpxcHoxT1hhaE9zY3B6UllQVGhYWlZpaHJzOUFNUklHYkFFUFpqdEhLNUZ1cXJKNTFIUG5sZERDRUpSL2V1VlpPZy91VlJxRjJsa2ZQYVBVRy9ObnZqMnNuT09XeHJjRUJiZytyWUs1Yy9XQWRWbXVOOTdxc0xYSXdHcG5YM256MFJ2cGNnZkVXekdmcCtCOVRPdVRvNjh3S1c3cjRnN3N4eGJvZXlEa0JaQjUxZTNSUjAyVXZvSE0vUGhmcnJUcmM1dDRNWXZmU2Qxb3V1bSt4OTdtWjFwWU1MbXpUUllNL1IzVHM3bk1heDc4N1o2L2lncWRJTU5XR0NKMmREdmJvWTZrYzlCSkczUjdFWkpKTklQZDNyQXBKK2ljNUo1Nll5ME1DZHZvL0tSbVdNZVFGZEsrQzhHbi9LU0tpM2xrRDk0MFlkVHNjd1EzbEcwTFA5RGczZFdlb2U1VFBsY25XQ3diZHJSVjBRUmcraU10RDQ3OWl5eU9mdGdYMDh2ZXhxQmVlQ1k3N1hqSmxkTlFucVB6YTd6V3hUVWFwY3JrNlI0SzlLSXowb3oraEJNYzk5R1hYc05PRHNOU2VaUXVhQU0wN2xTV1c0QjlDMktkTy8zemtPNnYyMU9sQTRHRjhtSkJ6SzY4SDd2MitHV2pIQit6ejhtblc1OVhPQlMrdGM0Qkl1K3g0Ny9ib2syN21ONmNjOWtjVS9OQUJ1WmJiRCtWK0MveEpVL1RwWWM4YzU1Nkh6OFVLak50UFZEbzVYYkQzelMxaC9lYTdsZDQ2cUZzck9mTkQzSElLaUM0SXVqRnRIdERHMGpqYVZPZWtHdUl6RTY3NkpJbDEyUUtlbnFoTy96STYrbHk0SWZYKzM5ZFJ0YlZNZm1mN3FNSEN1L0tUT0J5WktCZnJuNllkaHFWZWhmcWI3enRwNG5hYkZwdmNnMVBrWFlOMmFuZGc2ZFNad3lnQ25FcVVDL2ZQM2F5TUJTRnRDVXhGNDlpVHduN2M1cWF4RTFza0FwNjVxY08rdmkrUTAyL08rdHI4ODU0emRmSEErT09YM3VCcS94L21tc3NZM2xiNlB5L0NERXo4NFNmS2pTdVZIbGY1d1FDVndITmZCQTNDUjhtcUx6TW43OUFCU1p4elhMbmVUWHFMc2pET09zNVBhQ2MyY0dIbGRIMXlORDQ0MzR1c3VOcEgxZkZ5R1RqSzdlbHhCQWxXb2Y5WjNZSSs3ZFdSaTY5VENIbGNVVE1KZ2tqQ1ZMWDZ5VUR6Z0lrL01TNkFLOWMvM0graTRsTmV0SXhOYnAvWUMxMXRzaU82RHkrd1FjQ2x0QXM2K2Q2Q05lMXlIekE0Y2NQWkp1TkxBOGZNcStlbDU5b1kvVDh6RVBsbkJUeCszZDc1d1NVSU1KUWpjaC9SUXp0cjJlMlJoSTEwZ0I2QytmOEY1T09sbGdUS2ZjMmI0dVcyejNVK0tQL3MwemdjRHlBc0dNSURVMHVkVk52bWdVUk1jaWJZcXFaclZKRGpUUWNjTjdvVlNxTVo5YmZOVVZ4WHJscTJEVUw5YkVTa0RUVEcxc056dVlDUWFuSzFOTTZEZWxmdlV4UWJYTzE1dzhrRnN0cXBtNHVsWWxXYUFpUVFuUll0WVAzaWc1ZXY3VlR6QWFveVZ5azlBclo0VU43QVdneU5nc1RiVU9QczAvdGtBMXpQZVIvdnl3N1RENEVZUHd2Q3FtWGowMDhmeGVheEdlSHNaVkhsQllzR0ZyL3BNWjdtNi9jamd3M29kNVdYYzdXcnVJMEJSNU4vZDd0eVVTZWNxU2lDNFg0NXhMbXdKelFUMzlqSzhWVG9XZHpFMERZNmZoTjZsSmVCNHN3aTVIVXRmN1N6SHpSNkQyZnZuWTl2WnAvR1ZWNE9jMlFTMWR4NVVlV0cwVFcrdER5UjRSVU9kMTlTd3o4K0ZPdC9FeXVXVytERitvdXlQZTV5ZE8raTJLL05jTFFnMlRFWFZWejYrM3V0aDVNZVg0MVI1SHY2V2Vwb08vNldDTGQwb1hnWW9IRjNLTVIzMXZuRU04TVFLbkk3Vk9HYzI0Zi9JbG50VXJ0VTlraHFVZStEMFVWQ3YzK3ZjSzlkUy8yZmVjVU4zQzkyVll3Q0xvNWNWWmJrbDY3WnBldlIrQXdhNGJ4aFlNSUFVa3Q2cXBaOStPbTljRzBaSWVPWWVjWDJGNmJUaHBYUkhWbVVSS21NQkpITkE1aUVXd05hYTBpSUJjRDdmcnNXM0szdnNJMkRmc2xVZDhXTzBlcG51dUpIZjF4b3pIZ3VhL1lSemozMFpHQmh0U0U4YjAwdG9HcHlFeHZzTk5Hc212WHFkM0VaVGJyaWV3dUMwU2lxTHNQV1BtL0NwQ1k1RkFPbTUrd21MT2pQY1BZUkFVR0FoN3lPNFpQcXg3VkRQM1JFQkpTK0Exb0xqdXREUWdYb1pRL01BOTBOZEJVNlg1YUtTOTlTUjBEUTRDWTBqeWJoMmNqVGg4UU8yMld5U0JvdE5mWng5NDNKUVhGZUIyb1pkVUxZOE5tQ3Yrb1ZyK09EeUNSUVF4S3ViTTZFbTZOZTBIOTBPNDg0ZE1xTU5lNkRldkJkcXhranhQME9iLzI3VFF0Q0dSMUs4aytQNnFWRHZySTY5RGRueDVhZ3ZMMERWNE40SUdXMDJXTVlSTVRZQmpIc0RRSE9ESkMvVDJWLzd2blN4SzFOeFdRN0s2eXBRVDJiQkJFZXFYK2NBTkJ1bTZESTBZV2dFeGk5R1FiMVY2UXphLzJrRDFQeGNBMWhHeTc2ek9YQU1MT1orZVRVNFM4Q0NTU2pXd1IwRFM5WHQxdC9ZK0k4M2ZaZkFXcjFyb3dUWXpZRFhVOEFiWW9nQUxtL1lqUTlOY0t3VDkwTnRuSllZY0VXa0REZVkyOGM0RFd5RGJjWDNOUVdPTGp5dmJkZTAvdnZZVXJ4Wm5vOXlUbDlwY0F6TWE2ZEd1V2Rjd3JhYTl2SjdjcE4yQm1qQ3l5N0x4ZlM2SlhpR2VwOEo3c0l1Und6d3NzRmxKbFl1Y09rUllQVVBlTzRMYnRlSmdNMFA0WFlFTUU1QzArQUdHbWFSMjdGTFcrNE5MbmR5TkRjRzdNNzdwbXFGd2JGQ2FaaDViRGwrUStZajdMQU5rTS9NZ2pWdE9CU3J1WEZmVVlKVmJFcjBzTWRuUUgyMElXb3pXNmtQN3B1SXg0ZGRqekY2RTlzMHVkK2VGcWV3Mm5VNzZWZ0F1eGdBcGY4Ym9QMGZLUnNCWk03UHc1Smp5L0dCRnpoNmoyNjhmMlpXVEhDdUtMU283Y0ZacEpOcnZFMjlCbloyUVQ2MkJKTXdoWlo0Q0docGhoL3IwY1FHN3UxNlNJQWNlY29OM2Z1S3ZVQWRlQUZrc3VibllVdjlXcHp4aXNJWTRQcVNqZ1gzK0F4WVhzR1YxcCtQTHNOdkZ1UmpTakFKbVNRRFdpOEJqS0ZkOXE3RGlZUm5BalFEbUY1aGdBSWNxVGdMSlZVenNiZCtMYjd6MmxQMDNMTzJ6d2dEYkM5dzYra1JIcHU5aHpPa2p6Ymc3MmVQeFQwTXpBREhkVGIzK0pZN0w3YTVXV3pwSVoycU9YRHZxVzA3WFgyWmhrYVNDakpRV3JzUWIwVHRhcXdCZnZXVXZaOEFOYW9sRlRKTWFYNHppb29TM2ZPSjFuMkZVSDk2U0pqQ1hXN1ZyOGNuVzJiaHFaSnNPM04wdlVkOU9QTWhlNWtjU0hjYVlGNkhCSmlrQzg4QTJYeGNML0p5STFrVkJhZzh0aHluVFhBczhqVVVKQlRybnVFQnptcEtUWUU3dVFaV2xBK0xRUHVtcmdKSFNySXhpOU45dWc2cFlpdG9EdStEeGw3ZU12dlJhYUhKUThKamdMd3ZIVmUwbjRTWGtveXNsR1NVVkJSZ2EwTjFkUDZUZ1o3VUFLTUc4RU5oTlNVdmNJL1RlR3kzN2N1OHdObkF5bkpRWW0raDdZYkdrc0FrdE1DVkJrd2UwblF5UUxteFlEOHBEWTVWc244ZVh2enFxY2p3d1J3MzFaWkR6Y3VMSDl4dG81MDlYYW1YTVRRVDNKOGV3cW15SER1dk9GVEluSFpoWHhiMENPMDd0VmxzVGZaRjVqNjU0Z3pQbGZzRWtGTTZEbmNjV1l5M0xqeVA3NklHdkRWUUh6OEV0ZXRPcUxLYzZOeW42Uk5IRDRMYVdBSjFjbFVZa0NWRkM0VE9iY1BYYzhaaU00QWlBNW9FeDBrSDB5eGVGY0RNdzR3KzVRQytod2JZUjZ3c295RkVEcXQwSE5ZZVhZb1B2SUlYcFFGdU5IWkdOc043QWN3TDNObERDM0ZvemxnczBOQUdhbGljOGVEQW82ZElVMTJ4ZnV4eUFYYjFBTmhITnhKUDNLWXd2R0FBVXhhRXNJVUd2VjdCQyswOGZHSmxCQ0FEcTVyaEpMYWpCdndhMnJHbGVIVit5TjZEbTRHeEJndGdmVHp5aXRjRXNLYkdmd3lRVjVjeFFEbi9SK0F5U1F0Q21ISjBxWjArTzJlQ1l4SEFNTEFZS2JaalMzRjZmZ2pMRWJDek90a0d0SUVDbUdrV3J4by8xdHJEVEozeDNVSU1rS05QYVQ3VFNTbmRNYlk4aEFYSGwrRjlWWU92WTZYUVlvQTllMlF4bmhyV0g4VXluNm9IMEFQRXhjS3JyTXpzZllkblBqclRFVEJXVTNNQTAwTU00Q252TjBqREd4WU1ZR0F3Z0tJd3dPYkJFYkJYU3NkaFVqaC82Z3ljQjJreHNON1hxaDlMaEFubDNoYzBBUGJuaHRiZ1dFWGwrZGlxcXNYMFVRVGF0eWRXNHZYU2NiaFg5bG9CelF1WTlHTnRNdDF5dFIxZTZUTUpzRGNETk1BTkRDWWhxendmSmNlWDRZZ05zTWIyZFgrb25JQVZLVDB4eW9DV0xvQ3hYKzFtekpINXdCSTQvNWNzYmtycEoyWWdaR1krclhnNFpxMmJoRWRHRE1ETlluN1FCTmVoODJQWE1zQWVBbUEvYlViN0M0RG1qRHpQajhueFdLZWFicmthaithR0Q3MzFUNFlubDFMSUlZWlgxc01IMWc3d3Jvc0JVRUtNSmZhVG5YWis3Rm9FbUNSTXFKZTZlY0R5Z1hXeVFYeFhEOG5KVFBaamZpL3JwSUZNd085WlY5NXhuZCtqL01NLy9BTUpPZjRmeWZPeER0STJBd0lBQUFBQVNVVk9SSzVDWUlJPSIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjY2NiZGUyIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPklST04gLyAxMzwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiNjY2JkZTIiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","bunny":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzUwMjEzNyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2VjOTZiNyIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNlYzk2YjciIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZWM5NmI3IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZWM5NmI3IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZWM5NmI3IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZWM5NmI3IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZWM5NmI3IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2VjOTZiNyIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2VjOTZiNyIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48ZyBmaWxsPSIjZmZmNWY4Ij48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0yNzggMzc4IEwyNDQgMjkyIEwyNTYgMjcwIEwyODIgMjk2IEwyOTYgMzcwIFogTTI2MiAzMDAgTDI3NiAzMTQgTDI4NCAzNTggTDI3MiAzNTggWiIvPjxwYXRoIGQ9Ik0zMDUgMzcwIEwzMTggMzE4IEwzNDIgMzA2IEwzMjQgMzc4IFogTTMyMCAzMDggTDM0OCAyNzQgTDM4MiAyOTggTDM2OCAzMjggTDM0NCAzMDAgWiIvPjxwYXRoIGQ9Ik0zMDAgNDE0IEwzMTggNDM0IEwzMDAgNDU0IEwyODIgNDM0IFogTTI3NiA0MzAgTDIxOCAzOTggTDIwNiA0MzQgTDIxOCA0NzAgTDI3NiA0MzggWiBNMzI0IDQzMCBMMzgyIDM5OCBMMzk0IDQzNCBMMzgyIDQ3MCBMMzI0IDQzOCBaIE0yODQgNDUyIEwyNjIgNDk2IEwyODIgNDk2IEwyOTYgNDYyIFogTTMxNiA0NTIgTDMzOCA0OTYgTDMxOCA0OTYgTDMwNCA0NjIgWiIvPjwvZz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNlYzk2YjciIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+QlVOTlkgLyAxNDwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiNlYzk2YjciIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","swimsuit":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzFiNDk1NiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzdkZDRkYyIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3ZGQ0ZGMiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN2RkNGRjIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN2RkNGRjIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjN2RkNGRjIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjN2RkNGRjIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjN2RkNGRjIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzdkZDRkYyIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzdkZDRkYyIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48ZyBmaWxsPSIjZjJmZmZmIj48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0zMDAgMzA2IEwzMjUgMzE3IEwzMzYgMzQyIEwzMjUgMzY3IEwzMDAgMzc4IEwyNzUgMzY3IEwyNjQgMzQyIEwyNzUgMzE3IFogTTMwMCAzMjEgTDMwNiAzMzYgTDMyMSAzNDIgTDMwNiAzNDggTDMwMCAzNjMgTDI5NCAzNDggTDI3OSAzNDIgTDI5NCAzMzYgWiIvPjxwYXRoIGQ9Ik0zMDAgMjY0IEwzMDkgMjg2IEwzMDAgMjk2IEwyOTEgMjg2IFogTTMwMCA0MTYgTDMwOSAzOTYgTDMwMCAzODggTDI5MSAzOTYgWiBNMjIyIDM0MiBMMjQ0IDMzMyBMMjU0IDM0MiBMMjQ0IDM1MSBaIE0zNzggMzQyIEwzNTYgMzMzIEwzNDYgMzQyIEwzNTYgMzUxIFogTTI0NiAyODggTDI2OCAyOTggTDI2NiAzMDggTDI1NiAzMTAgWiBNMzU0IDI4OCBMMzMyIDI5OCBMMzM0IDMwOCBMMzQ0IDMxMCBaIE0yNDYgMzk2IEwyNjggMzg2IEwyNjYgMzc2IEwyNTYgMzc0IFogTTM1NCAzOTYgTDMzMiAzODYgTDMzNCAzNzYgTDM0NCAzNzQgWiIvPjxwYXRoIGQ9Ik0yMDIgNDQyIEwyMzYgNDI0IEwyNjggNDQyIEwzMDAgNDI0IEwzMzIgNDQyIEwzNjQgNDI0IEwzOTggNDQyIEwzODggNDU2IEwzNjQgNDQyIEwzMzIgNDYwIEwzMDAgNDQyIEwyNjggNDYwIEwyMzYgNDQyIEwyMTIgNDU2IFogTTIxNiA0NzQgTDI0NCA0NTggTDI3MiA0NzQgTDMwMCA0NTggTDMyOCA0NzQgTDM1NiA0NTggTDM4NCA0NzQgTDM3NCA0ODggTDM1NiA0NzYgTDMyOCA0OTIgTDMwMCA0NzYgTDI3MiA0OTIgTDI0NCA0NzYgTDIyNiA0ODggWiIvPjwvZz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM3ZGQ0ZGMiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+U1VNTUVSIC8gMTU8L3RleHQ+PHRleHQgeD0iMzAwIiB5PSI3NDkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNkOGNmYzAiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjEzIiBsZXR0ZXItc3BhY2luZz0iMyI+Q09MTEVDVElCTEUgQ0FSRCBQQUNLPC90ZXh0Pgo8cGF0aCBkPSJNODYgMTgwIFYyMzAgTTUxNCAxODAgVjIzMCBNODYgNTgwIFY2MzAgTTUxNCA1ODAgVjYzMCIgc3Ryb2tlPSIjN2RkNGRjIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPC9nPjxwYXRoIGQ9Ik0zOCA3NiBINTYyIE00OCA3ODQgSDU1MiIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuNiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTQ5IDg0IEw2MiA3NzQgTTU1MSA4NCBMNTM4IDc3NCIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuMSIgc3Ryb2tlLXdpZHRoPSI0Ii8+PC9zdmc+","attacker":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzUyMmEyMSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2YwOGU2MiIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmMDhlNjIiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjA4ZTYyIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjA4ZTYyIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjZjA4ZTYyIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjZjA4ZTYyIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjZjA4ZTYyIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2YwOGU2MiIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2YwOGU2MiIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHSUFBQUJyQ0FZQUFBQ01xbGZHQUFBTkRFbEVRVlI0bk8xZGI0eGNWUlgvN2V4YWdoTEtZcXZZVWloMUJvTWhVVk9NUkEwMVNzMHNrUThTK1dDaUVDS1dVcnBiTUZaUm94LzhDeUVCdWd0aUZhS3BmejVnUVQvUTNZMG9ncUFTd1VTRGlYWjNDa0prUVdzdDJnWXRPelBIM0puelp1L2N1WC9mdlBmbXZWMSt5Y25PN0h2dnZ2ZnU3NTV6N2ozMzNEdERSSVJYTVhpVUJ2MEFyMkw1RUZFR1VFWEJVWFFpMWdHWVpCbEhnVEdDWXBPd0Q4QUgrTHNnUStCdUFQOUZ3VEJTWUhNMERhQ2kvUDhyL0hjS0JVTVJUVlBWUUlMQWF0YU1QU2dZaGdyV2ZkMEM0RHNHRWxRSVFuYWhJTWlyUmd4SklwUHdQVThTQkNaWU05Wm95czRkOHVvalNLbTRLbGZxeHNCeWR2RDFzbWJrMGdUa1ZTTms3R1FTVEpvd0QyREcwdEJFdC9ZQU8vajhRdmlJSE1zMnN1TXhJcXJ5dWVPT2M2ZUpxSktEZDlKSzNrbDR5VUhDWnVVYVFjWnhCeG5uSzllME9peURsb0UvZ0VaV0U5RnVaK3R1VUprYWhKYTBLek1TWDgySXpoLzArK2FXaU4xQkpQUVNBVnBza1RGbktXTk9JbVBRNzV0TEltNjNVckJJRHhJcEpPaUk4Q2RqYktVVG9WWmNtVW1vYTZ1czBaSzlSRFRLbGR3dHZjUkVJaHo1c3c0eUx0VTgyNG9oUXBaUm9sWWxtL0FLRWQybW1CNlZCTmxmcUZMMTFJeUIrb3hCa3lBMDRVR3lReWFobTRpR1pJSWFWRFVRNFVNR1NXU3NPQ0xLM0lPeDRUTUtDVXRFdEVuWVRvdWRjOXRrMk8vbkltTjh1Uk9oOHdrK0pKd21ycWszNmgyaGVxZk03ZFNnWThvMW9xSzNPc2dRNHc4ekZ1a0dnNzlaRmtUSWNnRVIvZHBTRlVlSjZCcVp2QzRpaUVhSWFGZkxnZXV4WktiMEZlblRDRExYakt4SktEdEltRHRSUDlGRmdrd0VmN2VSMEVzR3hTWmp6M0lsd3QxN1dXeTFSTlVueUNSY0svbUVOaGJwcjdSSWp4akpvTDdKV0Z0a0lsU2ZFTlNGckV1bXFJc0VmUnpwYW1yUXVVUWFNaFpiNWI3WFFjWStCeGw3RlRKUzZWbGxvUWtmSWFJRnk0dk9FOUZGOG90cWZZSWUwOUoxRjdOLzZTWEQ3VE5FeTIreW1PNlQ2amdqYlJLcURoTG1GQktnOVFsbXlLWm5FeEU5R2ROblFDSmpJR0gwTkVsd1JVSG51RFZDUjRUUkozUlhUTWo4aGN0blJHUWNkcEN4dmhoRUxJMTJ5ZkZDT2hJZ21RQ1RUN0IxTVlWV1BHTzh3dTB6aEh6T1FjWXZGRElTTVZkcGFNS05qaGNSSVkxMVhjUlJEeEYySXR0QndIWjhxWnM4SWZkWXIxVjlobDUyVW9PYUxja29qSjQwQ1Q2cXZVU0Nub2h4YTBXMmlSQnpFakFROFRIbjlSUkFocTJNQkgxRzBpU0VtNk5HMEJ4MVJNUWVDeEhDOUR5ZEVCbHhPaHVaRXFHT0Uxd2s3SkZKcURmcUhaRmlSOXUwM1U4ZDZsMU9kMFNSTTRub0lhOXlJcCtoem05MHYrdGxnZDN2VXB3NlRTTFQ3MTRBbDF1T2Z3dkFsd0FjanY3UmFEWTZCNGRMd3lMbDVUb0F0d2ZjMDVRK0U2SHNuWWhXeHp4R01JRTZabzNaWGsxVVVXcGxEdHBTZXE0SFdtVTBFUWQ5cUZQc0VFRkhHOXJmZDlIZ0lUU2phdEFJMlV5NXd1aVh4SzNQdUJvaFdweG9JV054Y2srRlJneVhoc1hIYlFEMkJ0NTdIblZGSTBaUVU4NFpjenlidmx5d1p2UnFSSVF5U3EyMHovZFl5cmtHd0xmVDBnalpKd1NIa1dXZklHbUN2MDl3RCtSVUVhMDNEbng4eGpzY2N4b2lGK3ZtdEoyMUlPRUp4OHZzNE53a0xSR08ySkVQOXFkSVJLK1owcG1xc0ltdHhJbUlQZFdZc0UvWTcvR3M3ckZJUHo0ampJeEVpZkJ4Vk1ZNGptS08rc1ZVeWhyUlM0YTljZDd0a2Z3UW00aVNKRDV6Q2E1Z1dqOCtnVGpmU2NpUmdLUXdWMnROeW1lYzRTQmpVU0ZER3hieGFWbnpqZ2ZkbW9HcGlIQ3JWM3luM2QzVXowK2s0elBBQ1hJTlI0eXRuU0FYU0lSTHZYMDFJU2tTQks0S0lNSTJQNUdHejRqSXNLR2RNaHBBUk55NUJKMDVvbVZBaEsvUEVISW54WWk1eVhiTE42MDloSVFrVE1NU0Z1a3FqNHFJVEVqU1JFUUpEaGM2N244eUVYMHFnSXoyb0ZvcDVEcEg1ZmxPRnlacGp1SVNjUllSL1ptU2h6d1hNZFJIUTR3YWRLdU1rcktTLzhNQVRqTU13bWQ0cGFZSUJkZ3dMdTBDc0J4UjhWeVRKOEljbjNXVTB5bERKbUlCd0U4Y0pLZ3hIUlhibGprSmNjalliVGcyTDllbnVxcjBkd0NlMTF3MDZVbkN6Vmc1cURBWkZ6ak9FOU1BUHpNMGJsR25KQk1STFM1L0VzQjl5Z1dQQUhqS3d4enR0WmkxUVdBb2czWGtnb3dmOFY5MWdYNkU0d0J1MC94L3hyWE9XcDEwdWMrZ0pTdkZKeVJocG1hVmVoV2ZaMTFFeUJlSnYvZGJickJTZkVJU1pFemFaaGdqSWtnUytjUVppelprN3hOS0xTbWgzcHJpTkV2N3ZMejVqS2lCYTNkS01OblFSd0hzQi9EalhKbWpFazVDczhjUHJWSyt2OEovMXpqb0VQNFFIczQyanMrNHhOQzUrUUdBODNUSFRGT2xaL0RmRjFNa0llcStQY2JmUHdGZ2srT2Fmd0Q0dS9JLzFVRytWdnBzSzA5MDE2OW1LMURocVZYL3BBUDN1K25JT0FYQW0zUmpzZEE1NjA5eXZ6ak93eDVpZVVBaVFjZ2JBZnhRMmhMT2hlTXQ4MlBHS1FGOUphRVZINVVxck13U3pYbFhVaUJEaXhBaUJBazNBVGpkNDl6ajNIS2Y0aFovU0pLWGxYTS9EK0JybnM5d0I1cjRwWkt3b2xZN1lRUlBzemJjNUtGbHBpU0hpSlIzQW5nWGdBc0J2Rjd5UWhGTTNWYXdML2dpZ044NzM4d2piaVJrWnlmajFCNDdtZWJjMThzNUlYalVJeVoxTkNET3M0T1RuTzBTUGpua1dqTjNLaEc5bStOSEI0am9ZR2M5aFhzWm1TM2h1aU0rR2hIdGx4UWhhZzJSZVlsNkFaR3A2WGVEUkJzZVJoUDNlL2FJSWhQalcvNlkycmQzbE4wdXY0a0ttaWhqeEhvZnA1bHlFWEVGZ085S2hkWFl2TVNwK05DOHFLd1JaTk03YUhJbTRCQXFHTUlZU3ExZTBjYlE4bTFFZkJEQWxad3FPZHRueGF2WXcwSEV2R0VHd01jQkhPbWpETkhJemdad0VlOUR1TVhIWjlpSUVGM1kvL0JtdGtudWd5Y3k0YjRNNEEzSUp5WVQzQjFUakhrMmM0L3dIQUFYczBXNUFjQnY1Uk45Zk1SUWdrU0lUUkp2QVhBKzhvMkpsRGJ4RllTOGpUL2ZPaWdpOHVnWDdIbXcvczY3Yi9qMFB5aWhmVnZIQTBob1NsTGpDTEFZbThUQlFnemZWdUZHazluT21HbUZ4dVFnb2lCakhNMGc1MXhpVzNvOWszY2pnQmRpUG91SW1iMmZJd0pSZk1tWGpLOGpLM2dPNlBxUk1WNlo0NHRwSG1DVkU4cmMrN1JVeGdZdU82U3NURFpJU2ZzR2F3TmVlcG9UMWt5alVOZnlNQjJPODRoWVYxNlZ5M3pPbzV4cWtZa1FKTnpsZU1HalhCblZsRkowNWxrTFhOc1czZUlnUk03bEt0eGVIT09PRjRzV09BNTdsaGNubC9XQVI3d3JFa0hZZG9zR3p3UThhMjZJcUZvSVVPMy9zR2VabTJJUWNVOGZ6ejl0V0JKd2RsR0kwQzFvMFJFUVNnUmlwRkR1VEtCQlRTa1o4VmNXZ1lqVlNrdHlPV0NkREZtTzNjdnJEWHl3d0ZzVTlmdE9vcUc4aFZjNnpmTmVIMXM4bjlkYmtzNzcyY0hoaTMwY3RYMDQ4UHF5WS9CVkMxakhMS1lrLzJDSURManVJME1zQ2ovSThsTUFsd0hZeXBOZS8wSlNTRkFiTnZQT0x1K0xhUUttV1d6TzlVTkVkTUpUSStZTUxUWmFBZFcxRzBLZ25KNW5qUkRUazk4SU9QL05IR3EvVkFwOWlCalBLSUNqaG11T2NLakRaN3EyWmhreFJ6TEdvZW1laEM4SGt0TUVScEpFbUNyUFJNQzFiQ0pPbG81Vk9DdGRrR29pNGtWUElxTGNJWjFaa3U4blpJSmpTek9jU3ZSeVFLeU5pdlliUTlIVTVSV1dYS0pGQUdzdFpiekF0dnF0SHZmVExSOFFrLzhiRE9kUDhFVFliemdFbmxua0ZSbmx3NVY1Um02YVc1MHRvZXMxbkRGaHdqRkhIcTZQYWJKbGRhem14akxOV1h0aXZqNFRwS2tSMVpqNVFlc2R4OFhTQVJlNjFoNUkyTUI1VkQ2SW5uMmNOU1NhcHk4VUVmM01TWi9wT1A0OGk0MHdVNFd0NFd5N09ITVRxVTRXcFdXYVhQc3AyYkRlTVNIem5DWkpUWVZwZWRuYll4QVJJY25raWN5SW1PMURJeW9KVklpcElaZ2N0UXVSTmhTT0NMQmRqWnVzWEhZY2R5Mm9OSkd3SVk4a1pORnJtdUt3UUNqR0hNZHJNUnkxd0ZrQllZMEdEOXd5NmNxbVRVUU5UZXh1N1p1WExPWXR4dzRhaURpSmM0eDhNTXdpMWpQY2dXVXlqcWloaEFrMGdzaW9PTXMwa05Gb05rVFdoZzZoR1JreldmNE1jellMbkpxWXhUQ21BdlovTE1kTVpXazBxR0ZLZ1E4WnkwVHJ5ckY4aUNoMVJpdFRMYzFvMjE0WEt0TG5JVWZQU1M3djJLcmhWWEUwUWs3L1VaMXpKais3blBXU1AyRno3L1E4dCtMNEVmQTVucHRvYlpmSkVJdGovbUlwenljaDdndHA5NUR5UU1SUnRycytBNzZ5NC9pc3dWRWZqbGtlV0JOTUN6aVg1UStMKzJ5dVVuRWNyeG5DNVAvVy9OOW5rZUprU29uSHVTYWk1a0ZHMldHamRUMG5ZYTU2VVhkcXc4d2dTUmdrRVpGcDZVcE5WM0FlVHlLWnNJN2pUakwrcVBNcmpWTERwZzJQbzRsdGFMYkdQQ3VTaUdqbmxrbkxjYkh5eG9RRkpTUnVIRkVQbDRaTkdqR1BabXZSeU44d1lBeWFDTER6bm94QmhNQkN3RHkxL3Q1TlBJNGNJQTlFUUpwNGtiR1JpYkE5NHhQUzU5bkF3V0Y3Ym1GRTJydGpnTFdSRnlKcXZEaDlUak9SWTdQY1I3akwydVJyZFk1OVZjOStIYzFPRHlsYXZ6Rnc1SVVJZ1Y4QitLcGlYb1N6UGhWbS9GTTYzeS9pMnNRTVN0bkZrSXBJaE1EM0FYd1RTN0QxbXNDclhuMklpSHpObzRFcmwxWXNFUUozS1dTY0N6dlU4WVJxbmlJU25tMHR4U3IxRUpaSkxLbUlSUHlQZjNQb0FYYll1bFg4TWc3enZvTzZFZlhydU1mMEVxK0htODNsRytlVWlBaGlJV1BOWTNlWlA3SG9Za3lqZlAzZVdEODNreUh5VE1RaEpnTWVtMms5WkRnbU1qWit6cXRTYzQwa2Z2NHNiWndENEptWTE0NnltSEpwYzRNaUVMRWlrR2ZUaEpXRS93TnBzb3FCL1JxWlpBQUFBQUJKUlU1RXJrSmdnZz09IiB4PSIxODAiIHk9IjI3MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIG1lZXQiLz4KPHRleHQgeD0iMzAwIiB5PSI2MzUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNmMDhlNjIiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iNSI+QVRUQUNLRVIgLyAxNjwvdGV4dD48dGV4dCB4PSIzMDAiIHk9Ijc0OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Q4Y2ZjMCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTMiIGxldHRlci1zcGFjaW5nPSIzIj5DT0xMRUNUSUJMRSBDQVJEIFBBQ0s8L3RleHQ+CjxwYXRoIGQ9Ik04NiAxODAgVjIzMCBNNTE0IDE4MCBWMjMwIE04NiA1ODAgVjYzMCBNNTE0IDU4MCBWNjMwIiBzdHJva2U9IiNmMDhlNjIiIHN0cm9rZS1vcGFjaXR5PSIuNDIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L2c+PHBhdGggZD0iTTM4IDc2IEg1NjIgTTQ4IDc4NCBINTUyIiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii42IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNNDkgODQgTDYyIDc3NCBNNTUxIDg0IEw1MzggNzc0IiBzdHJva2U9IiNmZmY0ZDYiIG9wYWNpdHk9Ii4xIiBzdHJva2Utd2lkdGg9IjQiLz48L3N2Zz4=","defender":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzE5Mzk1MiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzc1YjdlYyIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NWI3ZWMiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNzViN2VjIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNzViN2VjIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjNzViN2VjIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjNzViN2VjIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjNzViN2VjIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzc1YjdlYyIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzc1YjdlYyIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFGQUFBQUJxQ0FZQUFBQXI4TlptQUFBTlBVbEVRVlI0bk8xZFc0eVZWeFgrem44T0k3MW9hY0FXcXEwRlp1QkJFK1ZGMDhSb090bzRRR0pxYUVNNlNoTUVUUTB6MENiVmFPeWJmY0lZZ2FtdDJ0b0hOVDVVVXhNTEE2alEyRDdwQzlyVUtETUR0YVdoRkxGRnk2Vmx6am5MN0ptMVljMmFmZnN2dzV5aC9aS1ZPZWY4KzdMMjkrKzk5bjFOallqUVlhaEZubmVVd3Rsc0t6RFg4UjZCVnpDQjZ3QTh6MkkrZHlRYUhXZnptcmdSR1RhaGpVMW9ZQ24vZGhNeXJFUWJQME1EcjNlU1RheDFRQ2RTRTUrL0FPQ2JBSG85WVE4QytENkEvZUszOXdqRUpMWUEyQUdnSGlHOEJlQitBRC9xQkFJN3dRWXVCL0FNa3pjVmJaYnAyTUZ4VEZ5OG01dndBSUJ2QWJoWi9OYmt2Mk1BSGhIaHVoMTIreGlBN1NMYzVZY2hjQmFrbTRoMkUxR0xwbU9jaUo0aG91VWkvSEwrelR6VGFIRmEzYk5SbHRrZ2I0Q0kvc2tGMXdTK1FrUmJBbkczY0JoTllJdlRITGlTQ2Z3b0VUMG1DcXdKZklxSWJrdEk1ellPcXdtMDhoam5OV2NKckNscEVORmFJaG9sTjE0am9vY2Q4V0x5TU1kMVlaVHpiRGppelNrQ2U0aG9pUHpZUzBTOUFaSUdXSHpQZXprTkg0WlloemxKNEdvaUdvNFV6bFZEck93Z29pYkxqa0M0UnVRbERiTXVjNHJBd1VDQlpQTnlFV2g3NktZUzI5TzZDSXlaQ1dLZE9wTEFoaXJFUWFWNFc4aE9JbG9XU01zUWRDQkFnbm0yZ29neUlUTCtNczVENWlseFVMMjhSaWNRdUpLSXRnWGV2aW5FWWRHTWZPbjBFZEVJeFdIQ3JQRVFhRnZBYXM1VEUyZ3h5anF2bkMwQ3U5bTQ3MDRvOEI1bHlNdVE1eUxSUmFEdHdFemVNZXptc2hRYWlPY0ovSEVpMnVxd1R6NjhUa1QzSlF3anVpT2RqUS9ERVFLdDNNZTYrS0R0N0ZZdWF4SXZFNW1vMlozOGJ1YWZuK1hsSlNNM0pNd094d0Q4Q2NEUEFUeVhPS1A4TUlDN1dUNFZDZnRuQUw5bWVUVXgvYzhBdUpmTFl1ZlVJWnprcGJPRFhCWlRKb3NwaXdjdUFuczRFenVCTjk5akdPVk05Z0w0SFlDWFVReUd5QytweFFPb3hZWGY1aUJPNHlNQXZnaGdkWUd5UGNKL3pmZExVRFpqRjlzWFh5K21zWitIQjFWTzVLMCtnOXdSSEJaRGtDcUhJZDJjcmlsRENKS0xFZWJvb2syWE5kQzg5VjJPQmNxYXF0cC9CZkFIbHFNQTN2Szh1UTFjRTE4QjhKOUF1Sm5hMW53L2dJVUFidUdhOTR0QXVHVUE3bUQ1aERKVkxqNjIyaVcwaGdoQXZIeXBGMW5QQURnaVNQc0xnTk1xUVJmdTRhWmlTSDlSeUhPY25seGh6a09RemsrdVlDOW5lL2N4SVRld2FmbWxKejN6WXYvRzhnU0FUd295VFhyWHF2QnQxcEZTTnBVZUIvQWJKaTYxZ0JvM2lFN0lZb3hsSDRBUjhUMFB1bGxXQU9nVDM4dmd0S2dvWUJMdkF2QTFYNFFRZ2FaNWZoZkFxWUxLakFXZTJjS2Fna3REYmVTblhGTmRNRFhxNnlKK1R3VzZoR0NJUEFUZ2M5ek1aMnhiOHhidTNVNEhta29JUFlLTXF3RnM5b1F6bTBtYlVBNWZBYkNBUnd2R1BwZENwbXpSTzhyV3hBanVBL0FEQU05eUI3UksyQWYvbGxBWUc1bk1tcEllZnBZWDFtWmxMS3RZMTJkWmQ5c0tmSGlmc3J2dlNMc3RDWktHUFFUYjlQcTRrNUF2d2J6WnNzM0dqZ2p1ZC94V0ZFY2NPcHBOK3djQWJPTk9aaDlMQ2c5SGlqYmhMd040S0dCN0ZxQWEyRTdCdmdScEw4dkNwZU5xRm1PTHZ3ZmdWek8xTDN4SERzTmRCcG93UzJoUnBMWUdVN2JQNTBrNEV6YkcySXJ6NnRsQ1lkT012Q0ZzU2VaNEFZdEVlbVo0OG5ZZVpVUytHZHE0YytLY2pCSGdUazkrS1hpYjk1cXRUVjdrek8rU25GWmxYcUR5UGMvcFRKU3o2c05GOHl0TEtVTXYydWhsSStNN0t6TzdPaW9iYU1aOU1mdzc4dnlxQXAyU0grYVVWalU0NHRHeFNCbW5jSlVsak8veTRDcmZnTE53TGF5MjlpMUxJREFYQnhtYW9BbVpiTzhYVk8wY2Q3d2RlM2JGaFd2RTJLL05Ock5zelNsYmswOHBuWXlPUG93N2F1QzRhcW1HbzBuT21xQkxOWEQ2a1BkRGpneitHeGtjMThYbmY2RThmc3hTRmxLWDBQRzVOcGN4eklWZ29FZ25ZbXBnbCtkWkhjQ3RRdUdYZUpHMEtPUWlSaFhrM1JvaE1OUzZuSWpad0p2VTkvOUZNbW1nT3Z5ZWpmVlIvbHdWUWpvMnVZd2hEandFWmhQek83bk9CMGR6ZlN0Q1lGME5FMTVEY1F3RE9NZGlQaGZGQ2ZGNWZxUUd0aHhOV0hOd21ybWFRTjZCNmZtRUdyZ1k1V0hYQ2kzMmxaeGJXeXhPcUlGeU1oRkZqRUF6QzVCNE0wSmdGbmo3ZWFBSjA0VG13WWtjWlc0NldxSG1JSmpZeTRuVEloL21WVlFEWFdSVlFlQmkxdEdIWnNMMGN3cEhHUnFvVGNqa2VXT3ptQ21oTXlQZUl3bmgycHl6RzljMndoNjJSMUwyOExPOE9PZlJ6UVZYMlRRSGhxTmpscmU4TnRDOG9iTUY0cVJpTHkrWCtmQVFoMGxGM21ISjJieHg4aExZVW0vVUJia2xlTkl4bS9GaEZNMko3VUlUeDRlVEhHYnE1cllmNHlxOTJNbUtjNDVkd2x3RTZoMS9zNXdsMFV3Z1VPSmtva0tXdkpTZWRpd0hpYTNJQzlFNDU2aUJDME1jWmExMkMwWThtS2YyQThZVENMeE9yS1dkVFZ3VEhFSUQrOWtXUzB6ZnFweTBQZWFxMTFCQ3VpM1d3ZXBqZEF2aHJHb3h0VWlua3pSek1MWFVNdHppb1V4VklON2gzeWRXblpjN3RpM2x0dWNSTWF3WjRyMFMzK1orcXZtd01HVnI1VEZ4VXdoc3RWc242dG1VZ2ZwMVNqblhiRVhqWmxYZFF6VzJ6Y1FOcXQ5QzI1NnlVS01jdmg0ZzhGV1BiaTZjVmdUV1lyWDJvaklUVFptY1RWa3FYR1Nic2hsNFZpKzV4OUlUbVpybG1sVTR5cGpGQnVhTmVsYS9lRlNqam5yTGNmQkdLNmp2NjA3QmhkWUY2cXAzTlVSbWI4N2lCY2czV0lkRzRyRVUzZUhVbVFPSmxrd25xN3BBOVZwOUtTOGJXYVNleXBvSnlMeU5UcE1YdU5PUmxRMXdqU05Nc0FiV3A5clFUaUl3QmJwc1dXUUZleG81cm9ORXNRdlFNY1NtZmpPSnNubTd5bjRxTkl6UkJsLzN3aWxLZllCdGhMV25lYWQrVmVLTTBJTll0MWg0UkhyaFpwNG1IRnVBOUVIZUpDOTZQSzRLeUx5TDNHN1hDOFRUb0FsOE0ySG1jSXdsRloxQ0lDb28xOXQ2VkpGU0F6dkJOY3Bzb1pHM0JwNVZBOG41bmwydTBCVHBLajUyYStlZmYrZHpNaGZQRmM4d2JENG16MytJN3lzaW0rcmpucTFZeVlFK1B4U3RnWTNBRm1ZcTl2RVp2TlFscUNvd3lua1dYY1cyNklxMXdDeXk2emF2QWdMQkJWbWJ1SUpTRmtPY1Yxbnl3R1dYcXpGTlBiWk1tV1dZSTY1NXNkcHowOGpVaW0vUFVNZHlpdFBlNWxoWDdHYWQ4aUphZGszZ09XVURYZWVrejBhYVl3M0FHZ0JQOFJVQmplMThiNjNLSmozS2FacTBOZTVpWGRaRUx2R01Pc2FzRFJXbnJjZUtMZ0piYWh5a041cFNzWW9QY3c4RW1uU2UvUTBmOWdhYXJMMTlaWFFwZ3F2Vk9IamFsb2FyQ2VzVkdSZUJxU2VtbHJDYnB0MmVKcjIycE5laFJ6Z05WNVBkelhrYkhWTGdLcE11KzdUMXZpeXlmbFoySG16Unh3VnlIUlIvZ0UvazV6bDVNTVp4VE53OGVSV0I1aUE0akRtdnpnak9jK3lsWHNpNXNGcG5XUW5nSjd6NkxPOS90TGlaYldCbml4U1I1em5zTG80cjB4cmtQRmFLZkZQUlZtVUhyd1hPVTJQRklJRTZBUitLRGhGdTRXYTF3M09SdWo4eTFCbmlNQ2FzaGswMzc2bmF2R1dheXBHNlE3dUVpSTZLdTdMdkVORUdGYWJPc2piaVppUjIvM2FZUFhDNFhBSU1xSHU2YmVFWFM0ZGZ3V21sM0c4T3VXR3g1WkpsdlplSXpvaXdMekZIWHA4SlMvaUNjd3FCZGZaNjhYUkJBdTBGNW5VZW53cDk0c0oxbjhjbndycWNGOFExbnVZeTFBTUVHZzRzUm1JRWZwQ0l4bFFtd3hHdkd6Vyt4VjBVTGVWMVRSSzBsTVZGOElESGZWNHFkZ1hLWTIvd2EyY1locHZGZVFuVUpQb3lYSjNUZFltRjlicm04MHprODJ6a2NwK1hncEdJS3lnZmVaYkFSU0VDdTRqbzBVakdJVGNqUFE3UFJha0VXaCtBdHdmSXUxMzVIc3hMNE1FRVoyU2hpdkFvYytRbDBNaTFSUFJnUUludkVOSDFBVDh0TnhQUmt3VUpiTEdEeFkyT2REZnlNNS8vd1JpZVpOMThmbXl1NTdMNThDQnpNNFd2a0ZlTGZpSjZ3WkdROVlIVkhmR0s4VlVpT3U3b1RWUHhPQkhkeUdJK3AwTG5kNXgxaVhud3NENjNORjVnTHB4eFk2NUJQdTJ3QlZheFBRa2szaTU4V0JYcEpmL0lrZ2N5cjhPc1E0eThQUjc5aHBrREZDVlF2aDJmZ3IyUitOYUhWZEZ4V2w3SUY5d1QwYTAzOElKVFdsa3UzMW1EbmlaeWtvZzJCK0paVzdQek1oSzRNOEZSejJiVzNXVmlCbE41eVVPZ2tmV0JIdW9KSG1TR25JMzFGeHpxcEdMRVlhKzBQa3RZVjEvODlYazR5VXRnek52YWdZUmhRbEZ2YlRFTWU1cWNIbVlkeUJtL2NnSmpKQnhPOEZtcTdXcFpoT3lWSE9nZnJwSzhNZ1JhMmVsUXhvN1BVbnlXRHZJd295aU9KOWdyNjhqTU4yN2NXWWFEc2dSMnNYSnV1elpPMnhNY01FcDNuU21kakJ3QnhHWkdOZGJCaFJIV3ZXczJDVVRDUERobE1VSU9kVklJbEc1RmZRVDY1ck9XdkpoUDE4dEtZSzJFd3JMRzdBeDRKeWQrSm9jb3RSbDRvYk5HWUsxZ2s5SHg3eUdpUTQ3NGgvaFp5Q1JVWVZJdU80R1lBYU10Ly8yRmRNSWRlNEZsTzdXT0liQld3YkRCa1BoRGRnTWZDaXR0YUt2Z3NLb2pDYXpOeE1EVklUMU1rcXZHcHd6c081ckFHaStCVnpaMVVySmVrU2NKZklMenJzMDFBakdUay9jS0ZqZm1MSUdvWXZtb2d1VzFPVTBnU2k1Z2xsM2d2U0lJUkdRSi9VWFBFbm8vUHl1NnhYQkZFWWpnSnM3NHhQYWgzY1NaM09TYS9DMWxrK3V5eWtTdk5Ndm80NE5DVTI5dFRyb0VmNHcvZjhOeEVNOGNpTnhhMFZIZXd1Z0VBdTE1dmwwNWp1R2FRNVdwTGdLdStQK3RDU2JDRUxJM2VIQ3UzVm5rZFJLQllFTDZrVTA3M25icGJHQTJVVXY3TzRXOFRtckNFalUrMnp6SWRwSFkzZzNONmo4aG5XTUVRdmhTV0Y3UnBabDNIWUVXSGFlZ1JDZGVKQ1RNSVhSU0o0SzVpUDhEWFBrQTYzSGI5YndBQUFBQVNVVk9SSzVDWUlJPSIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjNzViN2VjIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPkRFRkVOREVSIC8gMTc8L3RleHQ+PHRleHQgeD0iMzAwIiB5PSI3NDkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNkOGNmYzAiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjEzIiBsZXR0ZXItc3BhY2luZz0iMyI+Q09MTEVDVElCTEUgQ0FSRCBQQUNLPC90ZXh0Pgo8cGF0aCBkPSJNODYgMTgwIFYyMzAgTTUxNCAxODAgVjIzMCBNODYgNTgwIFY2MzAgTTUxNCA1ODAgVjYzMCIgc3Ryb2tlPSIjNzViN2VjIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPC9nPjxwYXRoIGQ9Ik0zOCA3NiBINTYyIE00OCA3ODQgSDU1MiIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuNiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTQ5IDg0IEw2MiA3NzQgTTU1MSA4NCBMNTM4IDc3NCIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuMSIgc3Ryb2tlLXdpZHRoPSI0Ii8+PC9zdmc+","supporter":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzM4Mjc1MCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iI2MzOGVlOCIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNjMzhlZTgiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYzM4ZWU4IiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYzM4ZWU4IiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjYzM4ZWU4IiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjYzM4ZWU4IiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjYzM4ZWU4IiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2MzOGVlOCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iI2MzOGVlOCIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48aW1hZ2UgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFHb0FBQUJxQ0FZQUFBQlVJY1NYQUFBTHpFbEVRVlI0bk8yZFhhZ2tSeFdBei95d3dSOWlaSTJ1VVRlYXpGVmpCSTFSSVNwS1NKQys1a0Y4TUJCaFdjeG1GZlgyM1JjeEtPSmo4QWNrTTljZmpDdkJCd2trRWhGMzV5WWtZTVRrS1k4SnJqdHpvMlFGVjhpNkJ2WGw3dlRNa1pvK2RhZHZULzJjN3E3cW4vRWVPT3pzN2IrcStxck9xYTQ2VmQxQ1JEaVEra3U3NmdRY0NFOE9RRFZFVmhGVUNBQjlBRGdDS3lSZFdEMUlJUUNzQWNCMTlQc2ZzQUxTYW14bllyYjAreDdvd2cvM3RhUUl0cUVMbXhEQlR0T3I1NnFBQ3FBTER5dk5uUXBXQTBHdGdvOEtvUXNEclUvcXdqck1ZQURkWnZ1c3BvTUtvYjNuay9UU25zUGFhaktzNXBpK0djTW4yYVRCUHF1cExTb3dRQm9Ed0xiV0RFWnpNOWlEaGtsN3hYelNHR0RlWWpZQjRCY3I1Yk9FNld1RVR1Y2FJdUlJMVNMK0h1QUVnZlFJSXA3V25JczR4Y2NROGNqOFhLeS8xaDFNckpPNTNvT0lGdzJRN2xMY3A0ZUlmUzJzQ1E3bjV5emd4bHAxM2hzTUtyQkFDZ3ozRWlDeXdWcEJVRmVUK2dRVkdzMWRETkYyUHdIaUlZTVpITzZaUVgrZ3Jxa2ExRWxFdk0wVEtEdWtDZU5lOFRsdnNzRHk1Yk5FR1oxQXhJOVhDVXJvUnhEeDZYbWhKbnpLYnJTN3A0eDd0QlI2TElkUEFvdjY4bGt0dy9QT0lPS0RpUGlhcWtFSi9ScGx0WS9UT0tNRlFZVUZmQkpZWWJuM1dTcFFHNGo0WjlKZTBUSjJCZXE2UkUyZEYyUTBqZktDY3VHVG9HU2ZsUVRWb3hZMEpRM3ExZXNUTFdsL0FYOFhFUTluQk9YQ0p4MmFGM0s1UGt1Q0NxZ0ZTVWdicnNyWEZTaFowT3VwN0E3cGJ5M0c5ZWxyOC9xa1hvWUNNdm1zS2ZrWDduM3VUMTMvYTJ1RnFSQ1UwSUdpa0VQRzlXc0VWZ1VweUpBVzZSdHVMZ2hyU2liTWRuMmdTUGRMaUhpTEswaStRT2tLUEhiUzJVRG42VGljb1VLK084TTFJbDFKTS9nVTg3azZVMzIvUzBpK1FFa3pwc3FBcm5XcHJoL21nTlJMK0lpZnNxK1RQaXVHOVJEOU5sMXpxNll5Q3ZrWklyNnhycUJVQlMrQXFPUlZ5c3hhQ2s3NkhubEdQTUpVcGNqYUxYNHRJbDVsOGFtMmdlSENYZkd5UWJVTXRVNW1TblkwYkowTllHcjZlWG03eHEzTUw4dkZubGM1cURWRDdaTXlvUE9LUHJPbmVGYmZFYWc3R2ZuSSs2eGFnREtad0tTSWxuQjd3V2VHRGsyUkJIVUR2UTlldHFUL2FWOG16emVvcEY1TFBza21zcU9SSjhOdlJjVGZGakpIcWZtdmFCcDlBbkgrMHF1U1dVcTltYnd5UVFHOTA0eVJKNlp1UEdqMFE0ajRuMEltS1FscWl1RnV0UHMzUXhxVGtKeU5QdFFCRk5ESUFsZEU2L3BTaG50L3gzSXZPL2dZa0Rodk9PL2NtMFZDT3V2YjVGVUJxb09JV3hsZy9ZdWNPQlF3ZTFJQ0ZpaHpMelVONm54WmtJU1dHWVVrb3ZFRzJsQ3VaYmtHQUc3U0hHc2w5UFdHODZSODFuZzBtcWZ1SFFEd1htYmF4SE4vQUpDSUQ1d2xORXFwQS9FRktnQlF4czZKakcxUldCZEhlc3huclZuTytRd0EzQXp1UkZTMlJ3M2hiTTdqQm4yQTJnQ0FJYTFSVWlYNENZTDFYMGZQVzJlYzh3WUdxSGNDd0xzWTk0cGpCd0grclRnbXdxc0hGT1I1cE02Z05paXhzZ0RsYnhXc3B4ajNFeTJsWnpndWp2V1lvRzVuZ09LSWdMU2pTVXVZaXNoMUI2dUV1THNndzBoQ1ZvY2RJbDlNdlQveGd2c05SZ2VpYitqUWlKZGViM0dEN1JKaXdVVU5CSU8vTXNtYUE3UEhiWjAzZ04wdjZkTDdLUUM0dzJlc3U0dDFETUo1aG9aWWNOSFQwNG5zV0loQ2ZIZktuTjFJeDNvR1U1TUZGTkQ1d3V5YTVDVUErQXYxMThhSloyOXIwaUhrRHdCd0dnRHVNOFM2M3d0UmdXV3EzbVBCczcxblNYMFBtYW5BWUs3Q0RHYlBadjVhTkxvaE5VK3c1SnNSOGVlKzRnWjkrS1FpY1hkY2ZSc2kvaDd6aWM5eE9XK3g3bFhFZ3J2UWp5TGlwWnlndkU1SCtJcDF6d09xakxnN200WTVJY1ZwOUQvMDR6eld2WnBZOE9yTW5oUmJWRlF4OVJEcjNoU2ZCT1RreFpUQ3MxaGMva296eSt1SjJJMWErNnk2K3lRWlRIa1dFVjkyQUVpWC9vR2xoMW01ejZxalQwckNTVTdRbFNFaW42SlFSWjZPMXNsbjFjRW5YVTFScFJMT2VjVlU5d3pMbHhjcE52QUxCSzFicGMrcTBpZEpuL01JbWJVcVlIQkVUUEdmaTZaUjM0RjV6TzJ6eXZaSklxR2lsUTQ5K2h5dnNodnRKczFqcnhSWUdsQXVoNFZrd2tUTEdUSmk0NW9tbzV3K0xSM3JucFlsbjVWdkh3ZjcrcVFQRUp3ekZBc2U0ZXJMQzRqNGs0UlBzL3NzTTZ6SGt6NXJNWHJlM2h1UjFrMHQ3Q3p0SWFTVzE5SDArQW5HTkVXVFpaYjYvMDJrUndIZ01nQmNNRjRkd1NYb3d1TUFjRkp6eG0wd2cvZnRiUXlwYUpLbVNKdytUdGgyV1k1KzkxZlE1R0ZpVmFGYzhDWXNDSzlzNGxZU1dLelhDYlhweXdJcnV4TmROV2d2WjRhelg0OWJJSVg2enNSeXdRb2JxUk5SNEc4cDBQTUxLTXo1QlZxRzB4UTRqMUN2OWRhY2VaZVF4QkNXU2tZNDNiZWZrd1hVaE5HeTRtR1J1QnRaTEM3OWJucXhyTHFselZJNklmMGRiYzl3Uys1ZGFoYUZiakozRjNlajNSTzZ4ZW5tRzNOaDVRZFZKL000UzRVcUN6ZzNPc21iSGRKSVFzb0hxbnhZVlVHN1FIRHkraHdiS0xOUG1tQmcyMERGRG1yaTNXZFY1ZE11SU9KemlMaUppQi8ybEhhMlQ4b0hxanFmWmRQckxSbm55b0QyY0xyS1N6b2QrS1Q4b0tvemc2RFFod3RBR2psYWl1clZKeFVEVlI5WXh3MEwxMnd5OURpajY4d25GUWRWdmM4Q01vSG5jb0lLUFlOeTRwUHlnVktCNDQ1ZzZIelc4dnhYMW0zWEJqbTczcXJXM25FQXlMUVJTbWFmbE5aOEc5VEx4Vmx4VFBYQUVGbzhvTERsSGN1Rzh6STJPLzYzdXk5T2ZFdHhmWXNHZnNYeUhvNWdJaXo1THNYeERnQjhOUlUrblF4bjVneEdyOU5TSTlWQTlQaks5TXIzNUJiZmh6cUhtTWxPNWlCdmkrTDZMRjNBWTNMTmJGd0xkVFd4cDZtOW5EMHMwaTFLdHpDNlk1ak1HMUVhSHpDVXlaMnVmWkw3MVJ6eDFJZFlzZkdiek5lMjkxcmptcTRtR3E3ZVlRVDhwOFYwdnE3VnJGRWFUeXBYYk1SeVNmUDNNY3ptWlpNMW5jdml3RGJyV3RhVUFsV1c0dWJtdFdxSzMyS3NQaDlabmgwZ1g1NmduVHAxOTdxMzBOWUs4WjY2Y2E1anViZzNWZUdnak4yQldvWTExZTExRkUwajBmUGh4STRQTGMvdVpUQi9YN0hjNnc3bWk3VEpsTXV0RDVibWs0cXEyNldoQ3pNb25QYVBORTIrMTJsM05xRUxoeGwzdEMzSzNtR3VzbjhGQUo0SE43SkpIUm5kc1hqQlc2VDVOa2hlY2RxaTl0ZWc5QjU4OHUrMkhicXl4b2dIRHN5ZWJKM2NvU25SWXQ3djhIV2pwQmJWVFNuVmdaUUMxY1JOYmgxS1hHZVNQMTJaWG5uUmVBYkFXUUQ0dStGNGkxWWFuZ09laUc2ODZHNHZwSjFRZFhrVWtqSTNCSkh2WEZ6Wlp2YVdMblJhblQ4YWp1dS9KNlYrSm5jUGpIWGFCYUFVS1JPVS9STjNDeEZBVHpGZk5LSFQ3anhyMkxkaWgzc2Y4cXVuTW9BTkRmNEs2dWVqN1BybERMWS9UeFR1VWNQWUg4ZlBwZjNwR29VSHZNcWNEZlkrWTFBR0pGMFhPaDJqOEt1Q0E3bjkxUDNsVzAyUlF0eElMRm93eVFPckFFbzN2Q1FCbmFjQ0tUcmFIaFRZWU41VzBVU3JNY2svZmE5YnJuS3RyV3V6MFV1MVhLZWZYTERzem95dVBwWlNCU2pURE9kbFQ0RWsvUlFvMS9kWGZUVWc2NWNIS2dXbGNzYlBhRExFMlhqZXRoa0lhSjRmMElJRW9VOHlYbkxUOStDczZUMU1QcW5VaGR5K1FPa205VGpUOU1ueFF1NjBmb3RVZmtrZ1lvenRwVlZPK25HK0pXS3lHRjYyUi9BQlN2WFZtbWNLZk91aXo4aDQ4dmtQRXFnc0lXREhGTS9sK0UvZG9yUmgwVzhhK2dhbCtvREtMNWxSUDJHQkdJeFd5dnlkeVdEMmptbDJrSmFkSGNoWndiNWVSMUJTazdWclRJVndQZk5hVjNHRFJ4SHgwNFhqN2liNENpTGVseUh2NmZRNzNkYkJKYVJraXhBSi9tU09lNVFUaWpheFFocG5oSlF1aHhGelBxMTBVQjlNSks1b3I4Yy9ySWt4N203c1lNVi9zaHZ2WkpNc0Y1REU1K0VlZGR6VWZjWU5IamZNT3dsSXB3cnRLYkZmKzY3S0plK0Z5ZmVNTDlLSFJ0N3VLSFB1WTkwbkdYeVMrOWo1enlQaWo0dVdUMUZRNHVYdlk0NHo1ajU4ZW1LRk5OcUQ1R2VSdzdXMEFVcGxvUHlvNjFqM1NmWTFzM1hUK29NcUh1dCszQmdMbm9hMFlxREsxVW5HV1BkRmdWZmhrLzdQUVUweXdzSktmWkp6emJkSW9HeUpFcjk1Q3hPMjZWOWRtTFNJdTF0c051OG9Vc2luTkEvVUF0YjNBZUJ6a0UyV0ljWDNxNzAwQTVRS25MMWxxZlllK2laRWNMb0pZS29NRndPUDRkTm1pV0M4QjZtaDBseFFTVmlSRVphQXROVmtTTTBISldGMTU3QWVBNjVQYXFBMDAwZnhmSmJZNSs3YjgxVVZEZlJKcXdzSzlzR0tnL2psMHBjRFVEVjl6NXJOZGJIQTRBQlVUU1N5SEQ4QWRTQlFrdndQblQ0TDg0YWtJcFlBQUFBQVNVVk9SSzVDWUlJPSIgeD0iMTgwIiB5PSIyNzIiIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBtZWV0Ii8+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjYzM4ZWU4IiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPlNVUFBPUlRFUiAvIDE4PC90ZXh0Pjx0ZXh0IHg9IjMwMCIgeT0iNzQ5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZDhjZmMwIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgbGV0dGVyLXNwYWNpbmc9IjMiPkNPTExFQ1RJQkxFIENBUkQgUEFDSzwvdGV4dD4KPHBhdGggZD0iTTg2IDE4MCBWMjMwIE01MTQgMTgwIFYyMzAgTTg2IDU4MCBWNjMwIE01MTQgNTgwIFY2MzAiIHN0cm9rZT0iI2MzOGVlOCIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjwvZz48cGF0aCBkPSJNMzggNzYgSDU2MiBNNDggNzg0IEg1NTIiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00OSA4NCBMNjIgNzc0IE01NTEgODQgTDUzOCA3NzQiIHN0cm9rZT0iI2ZmZjRkNiIgb3BhY2l0eT0iLjEiIHN0cm9rZS13aWR0aD0iNCIvPjwvc3ZnPg==","other":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNjAwIiBoZWlnaHQ9Ijg2NSIgdmlld0JveD0iMCAwIDYwMCA4NjUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyMjFiMmQiLz48c3RvcCBvZmZzZXQ9Ii40OCIgc3RvcC1jb2xvcj0iIzIxMmI0OCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBkMGExMiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJmb2lsIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIHN0b3AtY29sb3I9IiM3YzU4MWUiLz48c3RvcCBvZmZzZXQ9Ii4xOCIgc3RvcC1jb2xvcj0iI2ZmZjJjOCIvPjxzdG9wIG9mZnNldD0iLjM5IiBzdG9wLWNvbG9yPSIjOWQ3MzI5Ii8+PHN0b3Agb2Zmc2V0PSIuNjYiIHN0b3AtY29sb3I9IiNmN2U0YWQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3NTUyMWEiLz48L2xpbmVhckdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iaGFsbyI+PHN0b3Agc3RvcC1jb2xvcj0iIzhjYjRlYSIgc3RvcC1vcGFjaXR5PSIuMjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM4Y2I0ZWEiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHBhdHRlcm4gaWQ9InNlYW0iIHdpZHRoPSIxMyIgaGVpZ2h0PSI4IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNMSAwVjgiIHN0cm9rZT0iIzE4MTIwYyIgc3Ryb2tlLW9wYWNpdHk9Ii4zOCIgc3Ryb2tlLXdpZHRoPSIzIi8+PC9wYXR0ZXJuPjxwYXR0ZXJuIGlkPSJsYXR0aWNlIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0yMiAwIEw0NCAyMiBMMjIgNDQgTDAgMjIgWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOGNiNGVhIiBzdHJva2Utb3BhY2l0eT0iLjA2IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PGNsaXBQYXRoIGlkPSJmYWNlIj48cGF0aCBkPSJNMzIgNzYgTDU2OCA3NiBMNTUzIDc4NCBMNDcgNzg0WiIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8cGF0aCBkPSJNMTkgMjYgTDU4MSAyNiBMNTY4IDc2IEw1NTMgNzg0IEw1NzcgODM5IEwyMyA4MzkgTDQ3IDc4NCBMMzIgNzZaIiBmaWxsPSIjMGQwYTEyIiBzdHJva2U9IiNkOGIyNjMiIHN0cm9rZS13aWR0aD0iMyIvPgo8cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjZm9pbCkiLz48cGF0aCBkPSJNMTkgMjYgSDU4MSBMNTY4IDc2IEgzMlogTTQ3IDc4NCBINTUzIEw1NzcgODM5IEgyM1oiIGZpbGw9InVybCgjc2VhbSkiLz4KPGcgY2xpcC1wYXRoPSJ1cmwoI2ZhY2UpIj48cmVjdCB4PSIzMCIgeT0iNzUiIHdpZHRoPSI1NDAiIGhlaWdodD0iNzEwIiBmaWxsPSJ1cmwoI2JnKSIvPjxyZWN0IHg9IjMwIiB5PSI3NSIgd2lkdGg9IjU0MCIgaGVpZ2h0PSI3MTAiIGZpbGw9InVybCgjbGF0dGljZSkiLz48ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMzg1IiByeD0iMjgwIiByeT0iMzAwIiBmaWxsPSJ1cmwoI2hhbG8pIi8+PHBhdGggZD0iTTYwIDkxIEg1NDAgVjc3MCBINjBaIiBmaWxsPSJub25lIiBzdHJva2U9IiNlNGJlNmEiIHN0cm9rZS1vcGFjaXR5PSIuNjgiIHN0cm9rZS13aWR0aD0iMi4yIi8+PHBhdGggZD0iTTcyIDEwMyBINTI4IFY3NTggSDcyWiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOGNiNGVhIiBzdHJva2Utb3BhY2l0eT0iLjI4IiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNODQgOTEgTDYwIDExNSBNNTE2IDkxIEw1NDAgMTE1IE04NCA3NzAgTDYwIDc0NiBNNTE2IDc3MCBMNTQwIDc0NiIgc3Ryb2tlPSIjZTRiZTZhIiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjgyIi8+PHBhdGggZD0iTTc2IDE1OCBINTI0IE03NiA2NTUgSDUyNCIgc3Ryb2tlPSIjOGNiNGVhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPHRleHQgeD0iODIiIHk9IjEzOCIgZmlsbD0iI2Y2ZjBlNCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSIzIj5DUk9XTiBLSU5HRE9NPC90ZXh0Pjx0ZXh0IHg9IjUxOCIgeT0iMTM4IiBmaWxsPSIjOGNiNGVhIiB0ZXh0LWFuY2hvcj0iZW5kIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMS41IiBmb250LXdlaWdodD0iNzAwIiBsZXR0ZXItc3BhY2luZz0iMiI+Uk9ZQUwgRURJVElPTjwvdGV4dD4KPHBhdGggZD0iTTEyMyAyMjIgSDE4MSBNNDE5IDIyMiBINDc3IE0xMjMgNTkwIEgxODEgTTQxOSA1OTAgSDQ3NyIgc3Ryb2tlPSIjOGNiNGVhIiBzdHJva2Utd2lkdGg9IjMiIG9wYWNpdHk9Ii43MiIvPjxwYXRoIGQ9Ik0zMDAgMjA2IEw0NTggMjk4IFY0ODAgTDMwMCA1NzIgTDE0MiA0ODAgVjI5OFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzhjYjRlYSIgc3Ryb2tlLW9wYWNpdHk9Ii40MiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMwMCAyMzEgTDQzNSAzMDkgVjQ2OCBMMzAwIDU0NiBMMTY1IDQ2OCBWMzA5WiIgZmlsbD0iIzBkMGExMiIgZmlsbC1vcGFjaXR5PSIuMzIiIHN0cm9rZT0iIzhjYjRlYSIgc3Ryb2tlLW9wYWNpdHk9Ii4yIiBzdHJva2Utd2lkdGg9IjEiLz48ZyBmaWxsPSIjZjJmNmZjIj48cGF0aCBkPSJNMzAwIDI4MiBMMzQ0IDMxOCBMMzI4IDMzMCBMMzAwIDMwNiBMMjcyIDMzMCBMMjU2IDMxOCBaIE0zMDAgNDk0IEwzNDQgNDU4IEwzMjggNDQ2IEwzMDAgNDcwIEwyNzIgNDQ2IEwyNTYgNDU4IFogTTIwNCAzODggTDI0MiAzNDIgTDI1NCAzNTYgTDIyOCAzODggTDI1NCA0MjAgTDI0MiA0MzQgWiBNMzk2IDM4OCBMMzU4IDM0MiBMMzQ2IDM1NiBMMzcyIDM4OCBMMzQ2IDQyMCBMMzU4IDQzNCBaIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMzAwIDMyNiBMMzU0IDM4OCBMMzAwIDQ1MCBMMjQ2IDM4OCBaIE0zMDAgMzUyIEwzMTAgMzc4IEwzMzYgMzg4IEwzMTAgMzk4IEwzMDAgNDI0IEwyOTAgMzk4IEwyNjQgMzg4IEwyOTAgMzc4IFoiLz48L2c+Cjx0ZXh0IHg9IjMwMCIgeT0iNjM1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOGNiNGVhIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgbGV0dGVyLXNwYWNpbmc9IjUiPk9USEVSIC8gMTk8L3RleHQ+PHRleHQgeD0iMzAwIiB5PSI3NDkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNkOGNmYzAiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjEzIiBsZXR0ZXItc3BhY2luZz0iMyI+Q09MTEVDVElCTEUgQ0FSRCBQQUNLPC90ZXh0Pgo8cGF0aCBkPSJNODYgMTgwIFYyMzAgTTUxNCAxODAgVjIzMCBNODYgNTgwIFY2MzAgTTUxNCA1ODAgVjYzMCIgc3Ryb2tlPSIjOGNiNGVhIiBzdHJva2Utb3BhY2l0eT0iLjQyIiBzdHJva2Utd2lkdGg9IjIiLz4KPC9nPjxwYXRoIGQ9Ik0zOCA3NiBINTYyIE00OCA3ODQgSDU1MiIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuNiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTQ5IDg0IEw2MiA3NzQgTTU1MSA4NCBMNTM4IDc3NCIgc3Ryb2tlPSIjZmZmNGQ2IiBvcGFjaXR5PSIuMSIgc3Ryb2tlLXdpZHRoPSI0Ii8+PC9zdmc+"};

const nikkeCoverImages=new Map();
const refreshedCoverKinds=new Set();
const coverKind=key=>String(key).split(':',1)[0];
let coverRefreshTimer=0;
function refreshNikkeCover(kind){
  refreshedCoverKinds.add(kind);
  if(coverRefreshTimer)return;
  coverRefreshTimer=setTimeout(()=>{
    coverRefreshTimer=0;
    const changed=key=>key&&refreshedCoverKinds.has(coverKind(key));
    for(const cache of [packThumbs,miniCache,packLabels]){
      for(const key of cache.keys())if(changed(key))cache.delete(key);
    }
    for(const [key,textures] of miniPack.tex){
      if(!changed(key))continue;
      for(const texture of textures)miniPack.gl.deleteTexture(texture);
      miniPack.tex.delete(key);
    }
    for(const flight of chestFx.flights){
      if(!changed(flight.key))continue;
      chestReleaseTex(flight);
      if(flight.img)flight.img.src=packThumb(flight.key);
    }
    for(const layer of swap3d.layers||[])if(changed(layer.key))layer.key=null;
    if(changed(pack3d.packKey)){paintPackTextures();wakePack();}
    for(const item of miniPack.items)if(changed(item.key))item.drawnAt=0;
    refreshedCoverKinds.clear();
    kickMini();
  },40);
}
function nikkeCover(key){
  const id=coverKind(key),url=NIKKE_COVER_URLS[id]||NIKKE_COVER_URLS.base;
  if(!url)return null;
  if(!nikkeCoverImages.has(id)){
    const img=new Image();nikkeCoverImages.set(id,img);
    img.onload=()=>refreshNikkeCover(id);img.src=url;
  }
  const img=nikkeCoverImages.get(id);
  return img.complete&&img.naturalWidth?img:null;
}
function paintSsrPlusCover(ctx,packKey,kind){
  const g=ctx.createLinearGradient(0,0,104,150);
  g.addColorStop(0,'#1c1224');g.addColorStop(.48,'#2c1426');g.addColorStop(1,'#0d0a12');
  ctx.fillStyle=g;ctx.fillRect(0,0,104,150);
  // Subtle diamond filigree
  ctx.strokeStyle='rgba(228,190,106,.08)';ctx.lineWidth=.7;
  for(let y=12;y<140;y+=16){
    for(let x=10;x<98;x+=16){
      ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath();ctx.stroke();
    }
  }
  // Royal radial halo
  const halo=ctx.createRadialGradient(52,68,4,52,68,44);
  halo.addColorStop(0,'rgba(255,216,120,.32)');halo.addColorStop(.55,'rgba(200,50,72,.18)');halo.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=halo;ctx.fillRect(6,12,92,126);
  // Outer and inner gold frames
  ctx.strokeStyle='rgba(242,208,128,.82)';ctx.lineWidth=1.4;ctx.strokeRect(8,11,88,128);
  ctx.strokeStyle='rgba(200,50,72,.68)';ctx.lineWidth=.8;ctx.strokeRect(11.5,14.5,81,121);
  // Header text
  ctx.fillStyle='#f8e7b8';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='800 4.8px Archive,sans-serif';ctx.fillText('CROWN KINGDOM',52,22);
  ctx.strokeStyle='rgba(228,190,106,.45)';ctx.lineWidth=.6;
  ctx.beginPath();ctx.moveTo(18,28);ctx.lineTo(86,28);ctx.moveTo(18,112);ctx.lineTo(86,112);ctx.stroke();
  // Crimson wax seal medallion
  const seal=ctx.createRadialGradient(50,62,2,52,64,23);
  seal.addColorStop(0,'#ef536c');seal.addColorStop(.65,'#9e1c32');seal.addColorStop(1,'#4c0b18');
  ctx.fillStyle=seal;ctx.beginPath();ctx.arc(52,64,22,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#f6d482';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(52,64,22,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='rgba(255,244,214,.42)';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(52,64,18.5,0,Math.PI*2);ctx.stroke();
  // Crown crest & SSR+ emblem inside medallion
  ctx.fillStyle='#fff4d6';
  ctx.beginPath();ctx.moveTo(41,57);ctx.lineTo(43.5,49);ctx.lineTo(48,53);ctx.lineTo(52,46);ctx.lineTo(56,53);ctx.lineTo(60.5,49);ctx.lineTo(63,57);ctx.closePath();ctx.fill();
  ctx.font='850 10.5px Archive,sans-serif';ctx.fillStyle='#ffe6a3';ctx.fillText('SSR+',52,70);
  ctx.font='700 4.5px Archive,sans-serif';ctx.fillStyle='#f8d9c0';ctx.fillText('GUARANTEED',52,96);
  // Title & count pill
  const title=tr(kind.name);ctx.fillStyle='#fff6dc';
  let size=7.8;ctx.font=`750 ${size}px Archive,sans-serif`;
  while(ctx.measureText(title).width>77&&size>4){size-=.3;ctx.font=`750 ${size}px Archive,sans-serif`;}
  ctx.fillText(title,52,123.1);
  const count=tr(packCards(packKey)+'张');ctx.font='750 4.4px Archive,sans-serif';
  const w=ctx.measureText(count).width+5;ctx.fillStyle='rgba(18,14,26,.92)';ctx.beginPath();ctx.roundRect(97-w,13.6,w,7.2,1.3);ctx.fill();
  ctx.strokeStyle='rgba(228,190,106,.75)';ctx.lineWidth=.45;ctx.stroke();
  ctx.fillStyle='#fff4d6';ctx.fillText(count,97-w/2,17.2);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  return true;
}
function paintUrPackCover(ctx,packKey,kind){
  const g=ctx.createLinearGradient(0,0,104,150);
  g.addColorStop(0,'#1d1130');g.addColorStop(.5,'#35153a');g.addColorStop(1,'#100a1c');
  ctx.fillStyle=g;ctx.fillRect(0,0,104,150);
  ctx.strokeStyle='rgba(255,216,130,.12)';ctx.lineWidth=.7;
  for(let y=12;y<140;y+=16){
    for(let x=10;x<98;x+=16){
      ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath();ctx.stroke();
    }
  }
  const halo=ctx.createRadialGradient(52,68,4,52,68,46);
  halo.addColorStop(0,'rgba(255,232,140,.42)');halo.addColorStop(.5,'rgba(255,91,166,.22)');halo.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=halo;ctx.fillRect(6,12,92,126);
  ctx.strokeStyle='rgba(255,222,138,.9)';ctx.lineWidth=1.5;ctx.strokeRect(8,11,88,128);
  ctx.strokeStyle='rgba(255,112,184,.72)';ctx.lineWidth=.8;ctx.strokeRect(11.5,14.5,81,121);
  ctx.fillStyle='#fff2c8';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='800 4.8px Archive,sans-serif';ctx.fillText('CROWN KINGDOM',52,22);
  ctx.strokeStyle='rgba(255,216,128,.5)';ctx.lineWidth=.6;
  ctx.beginPath();ctx.moveTo(18,28);ctx.lineTo(86,28);ctx.moveTo(18,112);ctx.lineTo(86,112);ctx.stroke();
  const seal=ctx.createRadialGradient(50,62,2,52,64,23);
  seal.addColorStop(0,'#ff8dc8');seal.addColorStop(.55,'#b8297a');seal.addColorStop(1,'#4d0c3a');
  ctx.fillStyle=seal;ctx.beginPath();ctx.arc(52,64,22,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffe28a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(52,64,22,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='rgba(255,248,224,.5)';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(52,64,18.5,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#fff6d6';
  ctx.beginPath();ctx.moveTo(41,57);ctx.lineTo(43.5,49);ctx.lineTo(48,53);ctx.lineTo(52,46);ctx.lineTo(56,53);ctx.lineTo(60.5,49);ctx.lineTo(63,57);ctx.closePath();ctx.fill();
  ctx.font='850 11.5px Archive,sans-serif';ctx.fillStyle='#fff0b8';ctx.fillText('UR',52,70.5);
  ctx.font='700 4.5px Archive,sans-serif';ctx.fillStyle='#ffd6ef';ctx.fillText('GUARANTEED',52,96);
  const title=tr(kind.name);ctx.fillStyle='#fff6dc';
  let size=7.8;ctx.font=`750 ${size}px Archive,sans-serif`;
  while(ctx.measureText(title).width>77&&size>4){size-=.3;ctx.font=`750 ${size}px Archive,sans-serif`;}
  ctx.fillText(title,52,123.1);
  const count=tr(packCards(packKey)+'张');ctx.font='750 4.4px Archive,sans-serif';
  const w=ctx.measureText(count).width+5;ctx.fillStyle='rgba(18,14,26,.92)';ctx.beginPath();ctx.roundRect(97-w,13.6,w,7.2,1.3);ctx.fill();
  ctx.strokeStyle='rgba(255,216,128,.8)';ctx.lineWidth=.45;ctx.stroke();
  ctx.fillStyle='#fff4d6';ctx.fillText(count,97-w/2,17.2);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  return true;
}
function paintNikkeCover(ctx,packKey,kind){
  if(coverKind(packKey)==='ssr_plus')return paintSsrPlusCover(ctx,packKey,kind);
  if(coverKind(packKey)==='ur')return paintUrPackCover(ctx,packKey,kind);
  const image=nikkeCover(packKey);
  if(!image)return false;
  ctx.clearRect(0,0,104,150);ctx.drawImage(image,0,0,104,150);
  const title=tr(kind.name);ctx.fillStyle='#f8f7ee';ctx.textAlign='center';ctx.textBaseline='middle';
  let size=7.8;ctx.font=`750 ${size}px Archive,sans-serif`;
  while(ctx.measureText(title).width>77&&size>4){size-=.3;ctx.font=`750 ${size}px Archive,sans-serif`;}
  ctx.fillText(title,52,123.1); // editable/localized title, above lower seal
  const count=tr(packCards(packKey)+'张');ctx.font='750 4.4px Archive,sans-serif';
  const w=ctx.measureText(count).width+5;ctx.fillStyle='rgba(18,14,26,.88)';ctx.beginPath();ctx.roundRect(97-w,13.6,w,7.2,1.3);ctx.fill();
  ctx.strokeStyle='rgba(228,190,106,.65)';ctx.lineWidth=.45;ctx.stroke();
  ctx.fillStyle='#fff4d6';ctx.fillText(count,97-w/2,17.2);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';return true;
}
function paintLabel(canvas,back,key=pack3d.packKey){
  const ctx=canvas.getContext('2d'),scale=canvas.width/104;
  ctx.setTransform(scale,0,0,scale,0,0);
  if(back){ctx.save();ctx.translate(104,0);ctx.scale(-1,1);}
  const painted=paintNikkeCover(ctx,key,packKind(key));
  if(back)ctx.restore();
  if(painted)return;
  ctx.fillStyle='#111b2c';
  ctx.fillRect(0,0,104,150);
  ctx.fillStyle='#edf0f5';
  ctx.textAlign='center';
  ctx.font='700 8px Archive,sans-serif';
  ctx.fillText(tr(packKind(key).name),52,75);
  ctx.fillText(tr(packCards(key)+'张'),52,93);
}
const PACK_VS=`
attribute vec3 aP;
uniform mat3 uM;uniform float uTear,uPass,uFly,uAspect,uKappa,uScale;
varying vec2 vUV;varying float vSide,vTheta;
const float HH=1.4423;const float V0=.118;
float pillow(vec2 uv){float x=abs(uv.x*2.-1.);float fu=pow(max(1.-x*x*x,0.),.7);float gv=smoothstep(.085,.22,uv.y)*smoothstep(.915,.78,uv.y);return .17*fu*gv+.004;}
void main(){
  vec2 uv=aP.xy;
  vec3 p=vec3(uv.x*2.-1.,(1.-2.*uv.y)*HH,aP.z*pillow(uv));
  float th=0.;
  if(uPass>.5){
    float px=uTear*2.-1.,yl=(1.-2.*V0)*HH,d=max(0.,px-p.x),k=max(uKappa,.001),h=p.y-yl;
    th=k*d;
    if(d>0.){p.xy=vec2(px,yl)+vec2(-sin(th)/k,(1.-cos(th))/k)+h*vec2(sin(th),cos(th));p.z+=d*.24;}
    p.xy+=uFly*vec2(1.5,2.4);p.z+=uFly*.9;
  }
  vTheta=th;vUV=uv;vSide=aP.z;
  vec3 q=uM*(p*uScale);
  float w=9.-q.z;
  gl_Position=vec4(q.x*4.333/uAspect,q.y*4.333,-q.z*.3,w);
}`;
const PACK_STAGE_GLOW={
  base:['rgba(228,190,106,.28)','rgba(110,159,224,.18)'],
  missilis:['rgba(235,180,68,.3)','rgba(255,140,40,.14)'],
  elysion:['rgba(68,185,245,.32)','rgba(110,235,255,.16)'],
  tetra:['rgba(235,98,168,.3)','rgba(170,95,255,.16)'],
  pilgrim:['rgba(242,221,176,.34)','rgba(200,50,72,.20)'],
  b1:['rgba(235,175,78,.28)','rgba(255,215,120,.14)'],
  b2:['rgba(225,155,65,.28)','rgba(255,195,95,.14)'],
  b3:['rgba(215,145,58,.28)','rgba(255,185,90,.14)'],
  elementFire:['rgba(245,78,68,.32)','rgba(255,155,55,.16)'],
  elementWater:['rgba(55,155,255,.32)','rgba(105,225,255,.16)'],
  elementWind:['rgba(48,215,145,.3)','rgba(140,245,195,.15)'],
  elementElectronic:['rgba(185,95,255,.32)','rgba(245,125,255,.16)'],
  elementIron:['rgba(240,145,52,.3)','rgba(205,180,145,.15)'],
  attacker:['rgba(242,138,92,.34)','rgba(255,194,137,.18)'],
  defender:['rgba(88,174,238,.34)','rgba(158,220,255,.18)'],
  supporter:['rgba(190,132,232,.34)','rgba(237,190,255,.18)'],
  bunny:['rgba(245,90,165,.34)','rgba(255,185,220,.18)'],
  swimsuit:['rgba(45,205,235,.32)','rgba(120,245,255,.18)'],
  other:['rgba(128,168,228,.28)','rgba(228,190,106,.16)'],
};
function updateStageAtmosphere(packKey){
  if(typeof stage==='undefined'||!stage)return;
  const [g1,g2]=PACK_STAGE_GLOW[coverKind(packKey)]||PACK_STAGE_GLOW.base;
  stage.style.setProperty('--stage-glow',g1);
  stage.style.setProperty('--stage-glow-2',g2);
}
const PACK_FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex,uTexB;uniform mat3 uM;uniform float uTear,uPass,uTime,uAlpha;uniform vec3 uGlow;
varying vec2 vUV;varying float vSide,vTheta;
const float HH=1.4423;const float V0=.118;
float tri(float x){return abs(fract(x)-.5)*2.;}
float pillow(vec2 uv){float x=abs(uv.x*2.-1.);float fu=pow(max(1.-x*x*x,0.),.7);float gv=smoothstep(.085,.22,uv.y)*smoothstep(.915,.78,uv.y);return .17*fu*gv+.004;}
float height(vec2 uv,float side){
  float h=pillow(uv);
  float seal=1.-smoothstep(.083,.092,uv.y)*smoothstep(.917,.908,uv.y);
  h+=seal*.0062*sin(uv.x*276.46);
  float dS=min(abs(uv.y-.09),abs(uv.y-.91));
  h+=(1.-seal)*.0028*sin(uv.x*58.+sin(uv.y*9.)*1.6)*exp(-dS*11.);
  h+=.0038*sin(uv.x*7.+uv.y*5.+sin(uv.y*11.)*2.);
  return h;
}
void main(){
  vec2 uv=vUV;
  float zz=.011*tri(uv.x*26.);
  if(uv.y<zz||uv.y>1.-zz)discard;
  float jag=V0+.008*(tri(uv.x*23.7)-.5)+.005*(tri(uv.x*61.3+.3)-.5);
  bool strip=uv.y<jag;
  if(uPass<.5){if(strip&&uv.x<uTear)discard;}else{if(!strip||uv.x>uTear)discard;}
  float e=.0022;
  float hx=(height(uv+vec2(e,0.),vSide)-height(uv-vec2(e,0.),vSide))/(4.*e);
  float hy=-(height(uv+vec2(0.,e),vSide)-height(uv-vec2(0.,e),vSide))/(4.*e*HH);
  vec3 N=normalize(vec3(-hx,-hy,1.));
  if(uPass>.5){float c=cos(vTheta),s=sin(vTheta);N.xy=vec2(N.x*c+N.y*s,-N.x*s+N.y*c);}
  if(vSide<0.)N=-N;
  vec3 Nw=normalize(uM*N);
  bool inner=Nw.z<0.;
  if(inner)Nw=-Nw;
  vec3 alb=vSide>0.?texture2D(uTex,uv).rgb:texture2D(uTexB,vec2(1.-uv.x,uv.y)).rgb;
  float sealZone=1.-smoothstep(.083,.098,uv.y)*smoothstep(.917,.902,uv.y);
  vec3 L1=normalize(vec3(-.52,.78,.82)),L2=normalize(vec3(.78,.18,.52)),V=vec3(0.,0.,1.);
  float diff=.52+.48*max(dot(Nw,L1),0.)+.16*max(dot(Nw,L2),0.);
  float specPow=mix(62.,96.,sealZone);
  float sp=pow(max(dot(Nw,normalize(L1+V)),0.),specPow)*(1.05+sealZone*.45)+pow(max(dot(Nw,normalize(L2+V)),0.),24.)*.28;
  vec3 R=reflect(-V,Nw);
  float env=pow(.5+.5*sin(R.y*7.5+R.x*3.8+1.2),6.5)*.3+pow(.5+.5*sin(R.x*5.4-R.y*2.2+3.),9.)*.15;
  float fres=pow(1.-Nw.z,2.8);
  vec3 irid=.5+.5*cos(vec3(0.,2.1,4.2)+Nw.x*2.4+Nw.y*1.8+uTime*.45);
  vec3 col=alb*diff+(sp+env)*vec3(1.,.98,.94)+fres*(vec3(.58,.76,1.)*.32+irid*.18);
  if(inner)col=vec3(.76,.8,.92)*(.28+.48*diff)+uGlow*.95+sp*.35;
  float seamDist=abs(uv.y-jag);
  float edge=smoothstep(.006,.0,seamDist)*step(uv.x,uTear+.005);
  float bleed=smoothstep(.038,.0,seamDist)*step(uv.x,uTear+.012)*(1.-smoothstep(.0,1.,uPass));
  col+=uGlow*bleed*.65;
  col=mix(col,mix(vec3(1.),uGlow,.35),edge*.92);
  gl_FragColor=vec4(col*uAlpha,uAlpha);
}`;
// Bounded rendering caches and mobile GPU budget; no changes to card or reward generation.
const mobileRender=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const renderDpr=()=>Math.min(devicePixelRatio||1,mobileRender?1.25:2,Math.sqrt((mobileRender?1100000:3500000)/Math.max(1,innerWidth*innerHeight)));
const PACK_GL_OPTIONS={alpha:true,antialias:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true};
function cachePut(map,key,value,limit,dispose){if(map.has(key))map.delete(key);map.set(key,value);while(map.size>limit){const k=map.keys().next().value;const old=map.get(k);map.delete(k);if(dispose)dispose(old);}return value;}
function cacheGet(map,key){if(!map.has(key))return undefined;const v=map.get(key);map.delete(key);map.set(key,v);return v;}
const pack3d={packKey:'base:1',ok:false,gl:null,face:0,spin:1,fly:0,flyStart:0,glow:[.5,.55,.8],tx:0,ty:0,aimX:0,aimY:0,last:0,raf:0,count:0};
function bindPackHover(){
  if(mobileRender||typeof stage==='undefined'||!stage||stage._hoverTiltBound)return;
  stage._hoverTiltBound=true;
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||motion.matches||grip||progress>0||opening||swapping)return;
    const r=packWrap.getBoundingClientRect();
    if(!r.width||!r.height)return;
    pack3d.aimX=clamp((e.clientX-(r.left+r.width/2))/(r.width*.9),-1,1);
    pack3d.aimY=clamp((e.clientY-(r.top+r.height/2))/(r.height*.9),-1,1);
    wakePack();
  },{passive:true});
  stage.addEventListener('pointerleave',()=>{pack3d.aimX=0;pack3d.aimY=0;wakePack();});
}
function initPack3d(){
  const canvas=byId('pack3d');
  bindPackHover();
  try{
    const gl=canvas.getContext('webgl',{...PACK_GL_OPTIONS,preserveDrawingBuffer:true});
    if(!gl)return false;
    const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
    const prog=gl.createProgram();
    gl.attachShader(prog,compile(gl.VERTEX_SHADER,PACK_VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,PACK_FS));
    gl.bindAttribLocation(prog,0,'aP');gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const NU=mobileRender?30:44,NV=mobileRender?48:72,verts=[];
    for(const side of [1,-1])for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){
      const u0=i/NU,u1=(i+1)/NU,v0=j/NV,v1=(j+1)/NV;
      verts.push(u0,v0,side,u1,v0,side,u1,v1,side,u0,v0,side,u1,v1,side,u0,v1,side);
    }
    pack3d.count=verts.length/3;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    pack3d.u={};
    for(const name of ['uM','uTear','uPass','uFly','uAspect','uKappa','uScale','uTime','uAlpha','uGlow','uTex','uTexB'])pack3d.u[name]=gl.getUniformLocation(prog,name);
    pack3d.tex=[gl.createTexture(),gl.createTexture()];
    gl.uniform1i(pack3d.u.uTex,0);gl.uniform1i(pack3d.u.uTexB,1);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    pack3d.gl=gl;pack3d.canvas=canvas;pack3d.ok=true;
    paintPackTextures();
    if(!canvas._recoverBound){canvas._recoverBound=true;canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();pack3d.ok=false;showPackFallback();});canvas.addEventListener('webglcontextrestored',()=>{if(initPack3d()){hidePackFallback();wakePack();}});}
    return true;
  }catch(error){pack3d.ok=false;return false;}
}
// Painted pack labels (front, back), kept for the packs the player owns so a swap never has to paint mid-animation.
const packLabels=new Map();
function packLabelPair(key){
  let pair=cacheGet(packLabels,key);
  if(!pair){
    const size=mobileRender?512:1024;
    pair=[false,true].map(back=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      paintLabelSquare(canvas,back,key);
      return canvas;
    });
    cachePut(packLabels,key,pair,mobileRender?3:6);
  }
  return pair;
}
let labelWarmTimer=0;
function warmPackLabels(keys){
  clearTimeout(labelWarmTimer);
  if(document.hidden||mobileRender||!pack3d.ok)return;
  const warm=[pack3d.packKey,...keys.filter(k=>k!==pack3d.packKey)].slice(0,4);
  const next=()=>{
    if(document.hidden||screen!=='home')return;
    if(opening||grip||swapping||chestBusy||dialog.open||performance.now()<miniInputUntil){labelWarmTimer=setTimeout(next,300);return;}
    const key=warm.find(k=>!packLabels.has(k));
    if(key){packLabelPair(key);labelWarmTimer=setTimeout(next,220);return;}
  };
  labelWarmTimer=setTimeout(next,1000);
}
function uploadPackTexture(gl,tex,source){
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
}
function paintPackTextures(){
  updateStageAtmosphere(pack3d.packKey);
  if(!pack3d.ok){if(pack3d.fallback)showPackFallback();return;}
  const gl=pack3d.gl,pair=packLabelPair(pack3d.packKey);
  pair.forEach((canvas,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    uploadPackTexture(gl,pack3d.tex[i],canvas);
  });
}
function paintLabelSquare(square,back,key=pack3d.packKey){
  const label=document.createElement('canvas');label.width=Math.round(square.width*.8125);label.height=Math.round(square.width*1.171875);
  paintLabel(label,back,key);
  square.getContext('2d').drawImage(label,0,0,square.width,square.height);
}
function showPackFallback(){const c=byId('pack3d');if(!pack3d.fallback){const img=document.createElement('img');img.className='pack-fallback';img.alt='';c.insertAdjacentElement('afterend',img);pack3d.fallback=img;}pack3d.canvas=c;pack3d.fallback.src=packThumb(pack3d.packKey);pack3d.fallback.hidden=false;c.style.visibility='hidden';}
function hidePackFallback(){if(pack3d.fallback){pack3d.fallback.remove();pack3d.fallback=null;}byId('pack3d').style.visibility='';}
function sizePack3d(){
  if(!pack3d.ok)return;
  const c=pack3d.canvas,dpr=renderDpr();
  const w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
  if(w&&h&&(c.width!==w||c.height!==h)){c.width=w;c.height=h;}
}
function drawPack3d(now){
  const gl=pack3d.gl,u=pack3d.u,c=pack3d.canvas;
  sizePack3d();
  if(!c.width||!c.height)return;
  const t=now/1000,dt=Math.min(.05,Math.max(0,(now-pack3d.last)/1000));pack3d.last=now;
  const still=motion.matches;
  const target=grip||progress>0||opening?1:0;
  pack3d.face+=(target-pack3d.face)*(still?1:1-Math.exp(-dt*11));
  pack3d.spin*=still?0:Math.exp(-dt*3.4);
  if(pack3d.spin<.001)pack3d.spin=0;
  const aimX=target||still?0:pack3d.aimX,aimY=target||still?0:pack3d.aimY;
  const smooth=still?1:1-Math.exp(-dt*9);
  pack3d.tx+=(aimX-pack3d.tx)*smooth;
  pack3d.ty+=(aimY-pack3d.ty)*smooth;
  const loose=1-pack3d.face;
  const tension=!still&&progress>0&&!pack3d.flyStart?Math.sin(t*46)*progress*.022*(1+(typeof glowTier==='function'?glowTier():0)*.3):0;
  const yaw=((still?0:.36*Math.sin(t*.85))+pack3d.tx*.28)*loose-6.2*pack3d.spin*pack3d.spin+tension;
  const pitch=((still?0:.075*Math.sin(t*.6+1)-.04)-pack3d.ty*.18)*loose;
  const roll=-.055*loose+tension*.4;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  // M = Ry * Rx * Rz, column-major
  const m=[cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz, -cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz, sy*cx,-sx,cy*cx];
  pack3d.fly=pack3d.flyStart?Math.min(1,Math.pow((now-pack3d.flyStart)/430,1.4)):0;
  gl.viewport(0,0,c.width,c.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(u.uM,false,m);
  gl.uniform1f(u.uAspect,c.width/c.height);gl.uniform1f(u.uTear,progress);gl.uniform1f(u.uKappa,.55+1.25*progress);
  gl.uniform1f(u.uScale,(1-.45*pack3d.spin)*(1+pack3d.fly*.06));gl.uniform1f(u.uTime,t);
  const shine=Math.min(1,progress*3)+pack3d.fly*.75;
  gl.uniform3f(u.uGlow,pack3d.glow[0]*shine,pack3d.glow[1]*shine,pack3d.glow[2]*shine);
  gl.uniform1f(u.uPass,0);gl.uniform1f(u.uFly,0);gl.uniform1f(u.uAlpha,1);
  gl.drawArrays(gl.TRIANGLES,0,pack3d.count);
  if(progress>0&&pack3d.fly<1){
    gl.uniform1f(u.uPass,1);gl.uniform1f(u.uFly,pack3d.fly);gl.uniform1f(u.uAlpha,1-pack3d.fly);
    gl.drawArrays(gl.TRIANGLES,0,pack3d.count);
  }
}
/* volumetric light shafts, plasma seam and directional sparks pouring out of the torn mouth */
const MOUTH_COLORS=[['#c9d6ee','#eef4ff','#9eb4d6'],['#3588ff','#7fc4ff','#cbe8ff'],['#9a5eff','#c89cff','#ff7ee2'],['#ffa61c','#ffd866','#ff7a1a'],['#ff4988','#ff9f1c','#ffd647','#2be0a5','#45a8ff','#b270ff']];
let motes=[],moteLast=0,moteBurst=0;
function drawMouthLight(now){
  const c=byId('ribbons'),ctx=c.getContext('2d'),dpr=renderDpr();
  const w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,c.clientWidth,c.clientHeight);
  const dt=Math.min(.05,Math.max(0,(now-moteLast)/1000));moteLast=now;
  if(motion.matches||(progress<=0&&!motes.length))return;
  const box=c.getBoundingClientRect(),pr=pouch.getBoundingClientRect();
  const colors=MOUTH_COLORS[glowTier()],burst=pack3d.flyStart?Math.min(1,(now-pack3d.flyStart)/430):0,eb=1-Math.pow(1-burst,3);
  const x0=pr.x-box.x+pr.width*.04,x1=pr.x-box.x+pr.width*Math.max(.1,progress*.97),y=pr.y-box.y+pr.height*.135;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(progress>0){
    const shine=Math.min(1,progress*3)*(1-burst*.45),rays=13,span=x1-x0;
    for(let i=0;i<rays;i++){
      const f=(i+.5)/rays,bx=x0+span*f,color=colors[i%colors.length];
      const angle=-Math.PI/2+(f-.5)*(.6+eb*1.6)+Math.sin(now*.0017+i*2.1)*.08;
      const length=pr.height*(.34+.62*progress)*(1+.28*Math.sin(now*.0032+i*1.7))+eb*innerHeight*.95;
      const dx=Math.cos(angle),dy=Math.sin(angle),near=span/rays*.75,far=near+length*(.085+eb*.06);
      const g=ctx.createLinearGradient(bx,y,bx+dx*length,y+dy*length);
      g.addColorStop(0,rgba(color,.52*shine));g.addColorStop(.28,rgba(color,.22*shine));g.addColorStop(1,rgba(color,0));
      ctx.fillStyle=g;ctx.beginPath();
      ctx.moveTo(bx+dy*near,y-dx*near);ctx.lineTo(bx+dx*length+dy*far,y+dy*length-dx*far);ctx.lineTo(bx+dx*length-dy*far,y+dy*length+dx*far);ctx.lineTo(bx-dy*near,y+dx*near);
      ctx.closePath();ctx.fill();
    }
    const cxm=(x0+x1)/2,glow=ctx.createRadialGradient(cxm,y,0,cxm,y,span*.8+28);
    glow.addColorStop(0,`rgba(255,255,255,${.92*shine})`);glow.addColorStop(.28,rgba(colors[0],.55*shine));glow.addColorStop(.65,rgba(colors[1%colors.length],.18*shine));glow.addColorStop(1,rgba(colors[0],0));
    ctx.fillStyle=glow;ctx.fillRect(x0-80,y-90,span+160,150);
    // Razor seam flare
    const seam=ctx.createLinearGradient(x0,y,x1,y);
    seam.addColorStop(0,rgba(colors[0],0));seam.addColorStop(.5,`rgba(255,255,255,${.95*shine})`);seam.addColorStop(1,rgba(colors[0],.7*shine));
    ctx.strokeStyle=seam;ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
    let spawn=dt*(34+95*progress)*(grip||opening?1:.42);
    if(pack3d.flyStart&&moteBurst!==pack3d.flyStart){moteBurst=pack3d.flyStart;spawn+=120;}
    for(let n=Math.floor(spawn)+(Math.random()<spawn%1?1:0);n>0;n--){
      const fast=!!pack3d.flyStart,a=-Math.PI/2+(Math.random()-.5)*(fast?2.3:1.1),v=(fast?280:85)+Math.random()*(fast?660:190);
      motes.push({x:x0+Math.random()*span,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:0,life:.45+Math.random()*.85,size:1.1+Math.random()*3.1,color:colors[Math.floor(Math.random()*colors.length)],star:Math.random()<.24,streak:fast||Math.random()<.45});
    }
  }
  motes=motes.filter(m=>(m.age+=dt)<m.life);if(motes.length>(mobileRender?120:250))motes.splice(0,motes.length-(mobileRender?120:250));
  for(const m of motes){
    m.vx*=Math.exp(-1.7*dt);m.vy=m.vy*Math.exp(-1.7*dt)+55*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;
    const t=m.age/m.life,alpha=t<.14?t/.14:Math.pow(1-(t-.14)/.86,1.2),r=m.size*(1.15-.5*t),spd=Math.hypot(m.vx,m.vy);
    ctx.globalAlpha=alpha;
    if(m.streak&&spd>65){
      const len=Math.min(32,spd*.042);
      const nx=m.vx/spd,ny=m.vy/spd;
      ctx.strokeStyle=m.color;ctx.lineWidth=Math.max(1,r*.9);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-nx*len,m.y-ny*len);ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(m.x,m.y,r*.55,0,TAU);ctx.fill();
    }else if(m.star){
      const k=r*2.5;ctx.fillStyle=m.color;ctx.beginPath();
      ctx.moveTo(m.x,m.y-k);ctx.quadraticCurveTo(m.x,m.y,m.x+k,m.y);ctx.quadraticCurveTo(m.x,m.y,m.x,m.y+k);ctx.quadraticCurveTo(m.x,m.y,m.x-k,m.y);ctx.quadraticCurveTo(m.x,m.y,m.x,m.y-k);
      ctx.fill();
    }else{
      ctx.fillStyle=m.color;ctx.beginPath();ctx.arc(m.x,m.y,r,0,TAU);ctx.fill();
    }
  }
  ctx.restore();
}
function packFrame(now){
  pack3d.raf=0;
  if(screen!=='home'||document.hidden)return;
  const targetFace=grip||progress>0||opening?1:0;
  const spinning=pack3d.spin>.001||Math.abs(pack3d.face-targetFace)>.002;
  const hovering=Math.abs(pack3d.aimX)>.01||Math.abs(pack3d.aimY)>.01||Math.abs(pack3d.tx)>.005||Math.abs(pack3d.ty)>.005;
  const idle=!hovering&&!spinning&&progress<=0&&!grip&&!motes.length&&!stage.classList.contains('opening')&&!stage.classList.contains('swapping');
  if(!idle)pack3d.active=now;
  if(now-(pack3d.drawn??0)<(idle?40:mobileRender?30:0)){
    pack3d.raf=requestAnimationFrame(packFrame);
    return;
  }
  pack3d.drawn=now;
  if(pack3d.ok&&!stage.classList.contains('swapping'))drawPack3d(now);
  if(progress>0||motes.length||pack3d.mouthDirty){drawMouthLight(now);pack3d.mouthDirty=progress>0||motes.length>0;}
  const settle=pack3d.ok&&!motion.matches&&now-pack3d.active<2400;
  if(!idle||settle)pack3d.raf=requestAnimationFrame(packFrame);
}
function wakePack(){
  pack3d.active=performance.now();
  if(!pack3d.raf&&screen==='home'&&!document.hidden)pack3d.raf=requestAnimationFrame(packFrame);
}

// Flat pictures of a pack's front, for the tray and the market shelf.
const packThumbs=new Map();
function packThumb(key){
  const cached=cacheGet(packThumbs,key);
  if(cached)return cached;
  const canvas=document.createElement('canvas');
  canvas.width=312;canvas.height=450;
  paintLabel(canvas,false,key);
  return cachePut(packThumbs,key,canvas.toDataURL(),mobileRender?18:36);
}

/* Small packs (tray, market) use the same foil shader: one hidden WebGL canvas draws each of them in turn. */
const miniPack={ok:false,items:new Set(),tex:new Map(),raf:0,W:mobileRender?192:300,H:mobileRender?256:400};
function initMiniPack(){
  if(miniPack.tried)return miniPack.ok;miniPack.tried=true;
  try{
    const canvas=miniPack.canvas||document.createElement('canvas');canvas.width=miniPack.W;canvas.height=miniPack.H;
    const gl=canvas.getContext('webgl',PACK_GL_OPTIONS);
    if(!gl)return false;
    const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
    const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,PACK_VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,PACK_FS));
    gl.bindAttribLocation(prog,0,'aP');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const NU=30,NV=48,verts=[];
    for(const side of [1,-1])for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const u0=i/NU,u1=(i+1)/NU,v0=j/NV,v1=(j+1)/NV;verts.push(u0,v0,side,u1,v0,side,u1,v1,side,u0,v0,side,u1,v1,side,u0,v1,side);}
    miniPack.count=verts.length/3;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    miniPack.u={};for(const name of ['uM','uTear','uPass','uFly','uAspect','uKappa','uScale','uTime','uAlpha','uGlow','uTex','uTexB'])miniPack.u[name]=gl.getUniformLocation(prog,name);
    gl.uniform1i(miniPack.u.uTex,0);gl.uniform1i(miniPack.u.uTexB,1);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    Object.assign(miniPack,{ok:true,gl,canvas});
    if(!canvas._recoverBound){canvas._recoverBound=true;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();miniPack.ok=false;miniPack.tex.clear();});
    canvas.addEventListener('webglcontextrestored',()=>{miniPack.tried=false;miniPack.ok=false;miniPack.tex.clear();if(initMiniPack()){for(const item of miniPack.items)if(item.fallback||!item.drawnAt)item.drawnAt=0;kickMini();}});}
    return true;
  }catch(error){miniPack.ok=false;return false;}
}
function miniTextures(key){
  if(miniPack.tex.has(key))return cacheGet(miniPack.tex,key);
  const gl=miniPack.gl,pair=[false,true].map(back=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=mobileRender?256:512;
    paintLabelSquare(canvas,back,key);
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    uploadPackTexture(gl,texture,canvas);
    return texture;
  });
  cachePut(miniPack.tex,key,pair,mobileRender?8:16,old=>old.forEach(t=>gl.deleteTexture(t)));return pair;
}
function drawMini(item,now,w,h,cacheKey){
  const gl=miniPack.gl,u=miniPack.u,t=now/1000,ph=item.phase,still=motion.matches;
  const [front,back]=miniTextures(item.key);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,front);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,back);
  const lift=item.canvas.matches?.(':hover')?1:0;
  const yaw=still?0:.38*Math.sin(t*.8+ph),pitch=still?0:.08*Math.sin(t*.55+ph*1.7)-.05,roll=item.roll;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  gl.viewport(0,0,miniPack.W,miniPack.H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(u.uM,false,[cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,-cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,sy*cx,-sx,cy*cx]);
  gl.uniform1f(u.uAspect,miniPack.W/miniPack.H);gl.uniform1f(u.uTear,0);gl.uniform1f(u.uKappa,.55);gl.uniform1f(u.uScale,1.32+lift*.05);gl.uniform1f(u.uTime,t+ph*3);
  gl.uniform3f(u.uGlow,0,0,0);gl.uniform1f(u.uPass,0);gl.uniform1f(u.uFly,0);gl.uniform1f(u.uAlpha,1);
  gl.drawArrays(gl.TRIANGLES,0,miniPack.count);
  const c=item.canvas,ctx=item.ctx;
  resizeMiniCanvas(c,w,h);
  ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(miniPack.canvas,0,0,c.width,c.height);
  // keep the finished picture, so the tray can be rebuilt without reading the GPU again
  const keep=document.createElement('canvas');
  resizeMiniCanvas(keep,w,h);
  keep.getContext('2d').drawImage(c,0,0);
  cachePut(miniCache,cacheKey,keep,mobileRender?24:48);
}
function resizeMiniCanvas(canvas,w,h){
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
}
// Small packs are rendered once each (a 3D render copied off the GPU every frame was what made phones hot);
// their gentle sway is a CSS animation on the finished picture. A pack is redrawn only when it first shows or changes size.
const miniSeen=new WeakMap(),miniWatch='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries)miniSeen.set(e.target,e.isIntersecting);kickMini();}):null;
const miniCache=new Map();
// Let touch/click processing run before optional thumbnail work. This is independent of the chest lock.
let miniInputUntil=0,miniInputTimer=0;
for(const event of ['touchstart','touchend','pointerdown','pointerup'])document.addEventListener(event,()=>{miniInputUntil=performance.now()+160;},{capture:true,passive:true});
function kickMini(){if(!miniPack.raf&&miniPack.items.size&&!document.hidden)miniPack.raf=requestAnimationFrame(miniLoop);}
function miniVisible(c){
  if(miniSeen.get(c)===true)return true;
  const r=c.getBoundingClientRect();
  return r.width>0&&r.height>0&&r.bottom>-80&&r.top<innerHeight+80&&r.right>-80&&r.left<innerWidth+80;
}
function miniLoop(){
  miniPack.raf=0;let left=false,rendered=0,more=false;
  if(document.hidden)return;
  const dpr=Math.min(devicePixelRatio||1,mobileRender?1.25:2);
  for(const item of [...miniPack.items]){
    if(!item.canvas.isConnected){miniPack.items.delete(item);miniWatch?.unobserve(item.canvas);continue;}
    const c=item.canvas;
    // Hidden views are not measured, painted, or used to invalidate a previously drawn canvas.
    if(c.closest('[hidden]'))continue;
    if(miniSeen.get(c)===false&&!miniVisible(c)){left=true;continue;}
    const w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
    if(c.offsetParent===null||!w||!h){left=true;continue;}
    const size=w+'x'+h;
    if(item.drawnAt===size)continue;
    if(performance.now()<miniInputUntil){clearTimeout(miniInputTimer);miniInputTimer=setTimeout(kickMini,Math.ceil(miniInputUntil-performance.now())+1);continue;}
    const cacheKey=[item.key,item.phase,item.roll,size].join('|');
    const kept=cacheGet(miniCache,cacheKey);
    if(kept){
      resizeMiniCanvas(c,w,h);
      item.ctx.clearRect(0,0,w,h);item.ctx.drawImage(kept,0,0);
      item.fallback=false;item.pendingImage=null;
    }
    else if(rendered>=(mobileRender?1:2)){more=true;continue;}
    else{
      rendered++;if(!miniPack.tried)initMiniPack();
      if(miniPack.ok&&!miniPack.gl.isContextLost()){
        drawMini(item,(item.phase*1.3+.6)*1000,w,h,cacheKey);
        item.fallback=false;item.pendingImage=null;
      }else{
        const image=new Image(),key=item.key;
        item.fallback=true;item.pendingImage=image;
        image.onload=()=>{
          if(item.pendingImage!==image||item.drawnAt!==size||!c.isConnected||c.dataset.mini!==key)return;
          item.pendingImage=null;
          resizeMiniCanvas(c,w,h);
          item.ctx.clearRect(0,0,w,h);item.ctx.drawImage(image,w*.1,h*.05,w*.8,h*.9);
        };
        image.src=packThumb(key);
      }
    }
    item.drawnAt=size;
  }
  if(more)kickMini();
  if(left&&!miniWatch&&!document.hidden){clearTimeout(miniPack.retry);miniPack.retry=setTimeout(kickMini,400);} // IntersectionObserver wakes visible items
}
document.addEventListener('visibilitychange',kickMini);
addEventListener('resize',kickMini);
document.querySelector('#frame>main')?.addEventListener('scroll',kickMini,{passive:true});
function unmountMiniPack(canvas){
  if(!canvas)return;
  for(const item of miniPack.items)if(item.canvas===canvas){miniPack.items.delete(item);miniWatch?.unobserve(canvas);break;}
}
function mountMiniPack(canvas,key,phase=0,roll=0){
  miniPack.items.add({canvas,ctx:canvas.getContext('2d'),key,phase,roll});miniWatch?.observe(canvas);
  canvas.classList.add('mini-sway');canvas.style.setProperty('--ph',(-phase*1.7%5).toFixed(2)+'s');
  kickMini();
}

/* Pack swap: both packs stay real 3D the whole way. Each flies on its own full-screen layer with the same shader,
   starting from exactly the pose it had and ending on exactly the pose it will have, so the hand-off is invisible. */
const swap3d={layers:null,busy:false};
function swapLayer(forChest=false){
  const canvas=document.createElement('canvas');canvas.className='swap-layer';canvas.hidden=true;document.body.appendChild(canvas);
  const gl=canvas.getContext('webgl',PACK_GL_OPTIONS);
  if(!gl){canvas.remove();return null;}
  try{
  const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
  const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,PACK_VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,PACK_FS));
  gl.bindAttribLocation(prog,0,'aP');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const NU=44,NV=72,verts=[];
  for(const side of [1,-1])for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const u0=i/NU,u1=(i+1)/NU,v0=j/NV,v1=(j+1)/NV;verts.push(u0,v0,side,u1,v0,side,u1,v1,side,u0,v0,side,u1,v1,side,u0,v1,side);}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  const u={};for(const name of ['uM','uTear','uPass','uFly','uAspect','uKappa','uScale','uTime','uAlpha','uGlow','uTex','uTexB'])u[name]=gl.getUniformLocation(prog,name);
  gl.uniform1i(u.uTex,0);gl.uniform1i(u.uTexB,1);
  const tex=[gl.createTexture(),gl.createTexture()];
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(forChest){cancelChestFlights();canvas.remove();chestFx.layer=null;}else{const old=swap3d.layers;if(!Array.isArray(old)||!old.some(L=>L.canvas===canvas))return;swap3d.finish?.();swap3d.layers=null;for(const L of old)L.canvas.remove();}});
  return {canvas,gl,u,tex,key:null};
  }catch(error){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
}
function initSwap3d(){
  if(swap3d.layers===null){let a=null,b=null;try{a=swapLayer();b=a&&swapLayer();swap3d.layers=a&&b?[a,b]:false;}catch(e){swap3d.layers=false;}if(!swap3d.layers){a?.canvas.remove();b?.canvas.remove();}}
  return swap3d.layers||null;
}
function swapLayerKey(layer,key){
  if(layer.key===key)return;
  const gl=layer.gl,pair=packLabelPair(key);
  pair.forEach((c,i)=>{gl.activeTexture(gl.TEXTURE0+i);uploadPackTexture(gl,layer.tex[i],c);});
  layer.key=key;
}
// Poses, matching drawPack3d (big) and drawMini (tray) exactly.
const bigPose=t=>({yaw:.36*Math.sin(t*.85),pitch:.075*Math.sin(t*.6+1)-.04,roll:-.055,scale:1,time:t});
const miniPose=(t,mini,lift)=>({yaw:.38*Math.sin(t*.8+mini.phase),pitch:.08*Math.sin(t*.55+mini.phase*1.7)-.05,roll:mini.roll,scale:1.32+lift*.05,time:t+mini.phase*3});
function drawSwapLayer(layer,rect,aspect,pose,key){
  const {gl,u,canvas}=layer,dpr=canvas.width/innerWidth;
  const {yaw,pitch,roll}=pose,cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.viewport(Math.round(rect.x*dpr),Math.round(canvas.height-(rect.y+rect.h)*dpr),Math.max(1,Math.round(rect.w*dpr)),Math.max(1,Math.round(rect.h*dpr)));
  gl.uniformMatrix3fv(u.uM,false,[cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,-cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,sy*cx,-sx,cy*cx]);
  gl.uniform1f(u.uAspect,aspect);gl.uniform1f(u.uTear,0);gl.uniform1f(u.uKappa,.55);gl.uniform1f(u.uScale,pose.scale);gl.uniform1f(u.uTime,pose.time);
  gl.uniform3f(u.uGlow,0,0,0);gl.uniform1f(u.uPass,0);gl.uniform1f(u.uFly,0);gl.uniform1f(u.uAlpha,1);
  gl.drawArrays(gl.TRIANGLES,0,6*44*72*2);
}
const SWAP_SHADOW_BIG=[0,20,22,.65,'4,8,18'],SWAP_SHADOW_TRAY=[0,8,8,.58,'4,8,18'];
function swapShadow(k){
  const a=SWAP_SHADOW_BIG,b=SWAP_SHADOW_TRAY,l=i=>a[i]+(b[i]-a[i])*k,rgb=a[4].split(',').map((v,i)=>Math.round(+v+(+b[4].split(',')[i]-v)*k));
  return `drop-shadow(0 ${l(1).toFixed(1)}px ${l(2).toFixed(1)}px rgba(${rgb},${l(3).toFixed(3)}))`;
}
/* outKey leaves the big spot for trayCanvas; inKey leaves trayRect for the big spot. bigCanvas is #pack3d. */
function runPackSwap({outKey,inKey,bigCanvas,trayCanvas,trayRect,fromMini,toMini,onStart,onEnd}){
  const layers=initSwap3d();if(!layers)return false;
  const [outL,inL]=layers;
  swap3d.busy=true;
  const finish=()=>{if(!swap3d.busy)return;swap3d.busy=false;swap3d.finish=null;for(const L of layers){L.canvas.hidden=true;L.canvas.style.filter='';L.canvas.width=L.canvas.height=1;}onEnd();};
  swap3d.finish=finish;
  try{swapLayerKey(outL,outKey);swapLayerKey(inL,inKey);}catch(e){finish();return false;}
  const dpr=renderDpr();
  for(const L of layers){const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(L.canvas.width!==w||L.canvas.height!==h){L.canvas.width=w;L.canvas.height=h;}}
  const start=performance.now(),total=swap3d.total||760;
  const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  const box=r=>({x:r.x,y:r.y,w:r.width,h:r.height});
  const lerpRect=(a,b,e,side)=>{const x=a.x+(b.x-a.x)*e,y=a.y+(b.y-a.y)*e,w=a.w+(b.w-a.w)*e,h=a.h+(b.h-a.h)*e,arc=Math.sin(Math.PI*e)*side;return {x:x+arc,y,w,h};};
  const lerpPose=(a,b,e,turn)=>({yaw:a.yaw+(b.yaw-a.yaw)*e+turn*Math.PI*2*e,pitch:a.pitch+(b.pitch-a.pitch)*e,roll:a.roll+(b.roll-a.roll)*e,scale:a.scale+(b.scale-a.scale)*e,time:a.time+(b.time-a.time)*e});
  let started=false;
  const staticShadow='drop-shadow(0 14px 16px rgba(4,8,18,.6))';
  const frame=now=>{
    if(swap3d.finish!==finish)return;
    if(screen!=='home'||document.hidden||layers.some(L=>L.gl.isContextLost())){finish();return;}
    try{
    const T=swap3d.forceT??Math.min(1,(performance.now()-start)/total),e=ease(T),t=now/1000;
    const big=box(bigCanvas.getBoundingClientRect()),bigAspect=big.w/big.h,tray=box(trayCanvas.getBoundingClientRect()),lift=trayCanvas.matches(':hover')?1:0;
    const side=Math.min(90,innerWidth*.18);
    // outgoing: big -> tray
    drawSwapLayer(outL,lerpRect(big,tray,e,-side),bigAspect+(.75-bigAspect)*e,lerpPose(bigPose(t),miniPose(t,toMini,lift),e,-1),outKey);
    // incoming: tray slot -> big
    drawSwapLayer(inL,lerpRect(box(trayRect),big,e,side),.75+(bigAspect-.75)*e,lerpPose(miniPose(t,fromMini,0),bigPose(t),e,1),inKey);
    if(!started){started=true;for(const L of layers){L.canvas.style.filter=staticShadow;L.canvas.hidden=false;}onStart();}
    if(T<1){requestAnimationFrame(frame);return;}
    // the real packs take over on this same frame
    finish();
    }catch(e){console.warn('Pack swap interrupted',e);finish();}
  };
  requestAnimationFrame(frame);
  return true;
}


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


/* Game rules shared by the browser and the ranked server. Rendering and persistence stay in their adapters. */

const DUPLICATE_VOUCHERS=[1,3,8,20,50];

// Versioned migration: discard the old diagonal variants, then rename the retained character UID.
function upgradeDiagonalShardUids(state){
  if(!state||typeof state!=='object')return false;
  if(state.foilMigrationRevision===1)return false;
  const remap=uid=>{
    if(typeof uid!=='string')return uid;
    try{
      const parsed=JSON.parse(uid);
      if(!Array.isArray(parsed)||parsed.length!==2)return uid;
      const art=artworkById.get(parsed[0]);
      if(!art)return uid;
      if(parsed[1]==='foil_diagonal_shard')return null;
      if(!art.row.isIllustration&&parsed[1]==='pokemon_p151_poke_ball_holo')return JSON.stringify([parsed[0],'foil_diagonal_shard']);
      return uid;
    }catch{return uid;}
  };
  for(const field of ['keys','favorites']){
    if(!Array.isArray(state[field]))continue;
    state[field]=[...new Set(state[field].map(remap).filter(uid=>uid!==null))];
  }
  const reveal=state.reveal;
  if(Array.isArray(reveal?.cards)){
    const before=reveal.cards,removedBefore=before.slice(0,reveal.index).filter(entry=>Array.isArray(entry)&&remap(entry[0])===null).length;
    const entries=before.map(entry=>Array.isArray(entry)?[remap(entry[0]),...entry.slice(1)]:entry);
    const cards=entries.filter(entry=>!Array.isArray(entry)||entry[0]!==null);
    if(!cards.length)state.reveal=null;
    else{
      const index=Math.min(Math.max(0,reveal.index-removedBefore),cards.length-1);
      const lastRetained=!Array.isArray(entries.at(-1))||entries.at(-1)[0]!==null;
      const seal=lastRetained?reveal.seal:0;
      state.reveal={...reveal,cards,index,seal,unsealed:!!seal&&index===cards.length-1&&reveal.unsealed===true};
    }
  }
  const offers=state.market?.offers;
  if(Array.isArray(offers)&&offers[5]?.type==='card'){
    const mapped=remap(offers[5].key);
    if(mapped===null){
      const seq=offers[5].seq;
      offers[5]={type:'pack',key:'base:1',seq:Number.isSafeInteger(seq)&&seq>=0&&seq<Number.MAX_SAFE_INTEGER?seq+1:0};
    }else offers[5].key=mapped;
  }
  state.foilMigrationRevision=1;
  return true;
}

function validPackKey(key){
  if(typeof key!=='string')return false;
  const [kind,cards,extra]=key.split(':');
  return extra===undefined&&Object.hasOwn(PACK_KINDS,kind)&&String(Number(cards))===cards&&
    NIKKE_PACK_SIZES.includes(Number(cards));
}
const counter=value=>Number.isSafeInteger(value)&&value>=0?value:0;
function creditCurrency(amount){
  save.wallet=Math.min(Number.MAX_SAFE_INTEGER,save.wallet+amount);
}

const LEVEL_START=[7500,2000,420,70,10],LEVEL_FULL=LEVEL_100_WEIGHTS,LEVEL_REFERENCE=100,LEVEL_CELLS=10,LEVEL_CHARGE=[1,2,5,10,50],STARTER_UR_XP=10,TROPHY_XP=[1,2,3,5,10];
function originalLevelWeights(lv){
  const k=.045,t=(1-Math.exp(-k*(lv-1)))/(1-Math.exp(-k*(LEVEL_REFERENCE-1)));
  return LEVEL_START.map((a,i)=>a**(1-t)*LEVEL_FULL[i]**t);
}
function weightShares(weights){
  const total=weights.reduce((sum,w)=>sum+w,0);
  return weights.map(w=>w/total);
}
const LEVEL_REFERENCE_SHARES=weightShares(LEVEL_FULL);
const LEVEL_NEXT_SHARES=weightShares(originalLevelWeights(LEVEL_REFERENCE+1));
// Keep the original first step past 100, then taper toward each target.
const HIGH_LEVEL_CURVES=[.14,.04,.008].map((target,i)=>{
  const tier=i+2,start=LEVEL_REFERENCE_SHARES[tier],gap=target-start;
  const rate=Math.log1p(-(LEVEL_NEXT_SHARES[tier]-start)/gap);
  return {start,gap,rate};
});
function levelWeights(lv){
  const weights=originalLevelWeights(lv),extra=lv-LEVEL_REFERENCE;
  if(extra<=0)return weights;
  const rare=weightShares(weights)[1];
  const high=HIGH_LEVEL_CURVES.map(({start,gap,rate})=>start-gap*Math.expm1(rate*extra));
  return [1-rare-high.reduce((sum,p)=>sum+p,0),rare,...high];
}


function levelXpRequired(lv){
  if(lv<10)return 10;
  if(lv<30)return 12;
  if(lv<55)return 15;
  if(lv<80)return 17;
  if(lv<100)return 19;
  return 21;
}
function economyStarterPacks(){
  const packs={'base:1':10};
  const guaranteed=Number(window.NIKKE_CARD_DATA?.initialGuaranteedPacks);
  const threeCard=Number(window.NIKKE_CARD_DATA?.initialThreeCardPacks);
  if(Number.isInteger(guaranteed)&&guaranteed>0)packs['base:5']=Math.min(guaranteed,20);
  if(Number.isInteger(threeCard)&&threeCard>0)packs['base:3']=Math.min(threeCard,20);
  return packs;
}
const WISHLIST_CORPS=['','ELYSION','MISSILIS','TETRA','PILGRIM'];
function freshGameState(){
  const packs=economyStarterPacks();
  return {
    foilMigrationRevision:1,starterSupply:true,starterUrSeen:false,batchStageMode:true,corpWishlist:'',
    keys:[],copies:{},favorites:[],reveal:null,draws:0,sound:true,guideSeen:false,packs,
    chests:0,wallet:0,pity:{off:false,boost:0},pitySR:{off:false,boost:0},urPity:0,
    currentPack:packs['base:5']?'base:5':'base:1',
    market:null,freeMarket:null,trophy:null,level:{lv:1,charge:0,tints:[]},
    playSeconds:0,showcase:{bgKey:'',bgStyle:'soft',cards:[],medals:[],stickers:['','','','']},commsSeen:[],dryNewArts:0,drySupplyStep:0,
  };
}
const LEVEL_VOUCHER_REWARDS={2:18,10:20,20:25,40:30,60:35,80:40,100:45};
function levelVoucherReward(lv){
  if(LEVEL_VOUCHER_REWARDS[lv])return LEVEL_VOUCHER_REWARDS[lv];
  if(lv>100&&lv%20===0)return 35;
  return 0;
}
const LEVEL_PACK_REWARDS={
  5:'ssr_plus:5',
  15:'base:5',
  25:'elysion:5',
  40:'missilis:5',
  55:'tetra:5',
  70:'bunny:5',
  85:'swimsuit:5',
  100:'pilgrim:5',
};
const POST_100_CYCLE_PACKS=['elysion:5','missilis:5','tetra:5','bunny:5','swimsuit:5','pilgrim:5'];
function levelPackReward(lv){
  if(LEVEL_PACK_REWARDS[lv])return LEVEL_PACK_REWARDS[lv];
  if(lv>100&&lv%50===0)return 'ssr_plus:3';
  if(lv>100&&lv%20===0)return POST_100_CYCLE_PACKS[Math.floor((lv-120)/20)%POST_100_CYCLE_PACKS.length];
  return null;
}

const xpFill=level=>Math.floor(level.charge*LEVEL_CELLS/levelXpRequired(level.lv));
function stepExperience(level,tier){
  const before=xpFill(level);
  level.charge++;
  if(level.charge===levelXpRequired(level.lv)){
    level.lv++;
    level.charge=0;
    level.tints=[];
    return true;
  }
  const after=xpFill(level);
  for(let slot=before;slot<after;slot++)level.tints[slot]=tier;
  return false;
}
// Earned experience settles immediately. The view catches up as its particles arrive.
function gainExpUnits(units,tier){
  const level=save.level;
  level.tints??=[];
  for(let n=units;n>0;n--){
    if(!stepExperience(level,tier))continue;
    const vouchers=levelVoucherReward(level.lv);
    if(vouchers)creditCurrency(vouchers);
    const bonusPack=levelPackReward(level.lv);
    if(bonusPack)save.packs[bonusPack]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[bonusPack]??0)+1);
    save.chests++;
  }
}
function gainExp(tier){
  gainExpUnits(LEVEL_CHARGE[tier]??0,tier);
}

const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const SHELF_INTERVAL=60*60*1000;
const shelfOf=key=>packKind(key).shelf??'normal';
const MARKET_PACK_PRICES={basic:[8,20,44],category:[8,21,46],theme:[16,26,48]};
const MARKET_PILGRIM_PACK_PRICES=[24,38,64];
const MARKET_SSR_PLUS_PACK_PRICES=[140,190,240];
const MARKET_OTHER_PACK_PRICES=[6,15,22];
const MARKET_CARD_PRICES=[8,16,45,140,500];
const MARKET_REFRESH_COST=5;
// 图鉴指定买卡（同卡面补录）：必须高于商店随机卡价，否则玩家会绕开商店直购。
const COAT_FOIL_PRICES=[10,20,60,180,460];
const BATCH_OPEN_UNLOCK_LV=40;
const MARKET_COLUMNS=['basic','category','category','category','theme','mixed'];
const FREE_SHELF_INTERVAL=12*60*1000;
const FREE_BASE_INTERVAL=4*60*1000;
const FREE_BASE_COUNT=6;
const FREE_BASE_FIRST_INTERVAL=3*60*1000;
const FREE_BASE_FIRST_COUNT=6;
const FREE_BASE_FIRST_EMPTY_WAIT=120*1000;
const LEGACY_FREE_BASE_INTERVAL=5*60*1000;
const FREE_GOLD_PACKS=['bunny:1','swimsuit:1'];
const shelfSlot=now=>Math.floor(now/SHELF_INTERVAL);
const marketUnlocked=()=>save.level.lv>=2;
const marketOfferId=(market,index)=>`${market.hour}:${index}:${market.offers[index].seq}`;
const marketGroup=key=>packKind(key)===PACK_KINDS.base?'basic':packKind(key).isTheme?'theme':'category';

// Called while loading the save, before this section's constants are initialized.
function normalizeMarket(raw){
  if(!raw||!Number.isSafeInteger(raw.hour)||raw.hour<0||!Array.isArray(raw.offers)||raw.offers.length!==6)return null;
  const offers=raw.offers.map((offer,index)=>{
    if(!offer||!Number.isSafeInteger(offer.seq)||offer.seq<0)return null;
    const {type,key,seq}=offer;
    if(type==='pack'&&validPackKey(key))return {type,key,seq};
    if(index!==5||type!=='card'||!cardByUid.has(key))return null;
    const {probability,level}=offer;
    if(!(probability>0&&probability<=1)||!Number.isSafeInteger(level)||level<1)return null;
    return {type,key,seq,probability,level};
  });
  return offers.every(Boolean)?{hour:raw.hour,offers}:null;
}

function normalizeFreeMarket(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const validShelf=Number.isSafeInteger(raw.slot)&&raw.slot>=0&&
    Array.isArray(raw.offers)&&raw.offers.length===6&&raw.offers.every(validPackKey);
  const claimed=validShelf&&Array.isArray(raw.claimed)
    ? [...new Set(raw.claimed.filter(index=>Number.isInteger(index)&&index>=0&&index<6))] : [];
  return {
    slot:validShelf?raw.slot:-1,offers:validShelf?raw.offers.slice():[],claimed,
    baseAt:counter(raw.baseAt),baseReadyAt:counter(raw.baseReadyAt),baseFirstCycle:raw.baseFirstCycle===true,
    shelfUntil:validShelf?counter(raw.shelfUntil):0,
    goldClaimLevel:Number.isSafeInteger(raw.goldClaimLevel)&&raw.goldClaimLevel>=0
      ? Math.floor(raw.goldClaimLevel/10)*10 : 0,
  };
}

function rollMarketPack(group,otherOffers,seq,rng){
  const taken=new Set(otherOffers.filter(offer=>offer.type==='pack').map(offer=>offer.key));
  const kinds=NIKKE_PACK_KEYS.filter(kind=>!PACK_KINDS[kind].specialShopOnly&&marketGroup(kind)===group);
  // Keep size odds intact when another shelf slot carries the same pack.
  const size=rollNikkePackSize(rng);
  const available=kinds.filter(kind=>!taken.has(kind+':'+size));
  const displayedKinds=new Set(otherOffers.filter(offer=>offer.type==='pack').map(offer=>offer.key.split(':')[0]));
  const distinct=available.filter(kind=>!displayedKinds.has(kind));
  const candidates=distinct.length?distinct:available;
  const kind=pick(candidates.length?candidates:kinds,rng);
  return {type:'pack',key:kind+':'+size,seq};
}

function rollMixedMarketPack(otherOffers,seq,rng){
  const group=weighted([[25,'basic'],[55,'category'],[20,'theme']],rng);
  return rollMarketPack(group,otherOffers,seq,rng);
}

function rollMarketOffer(index,otherOffers,previous=null,rng=Math.random){
  const seq=previous?previous.seq+1:0;
  const group=MARKET_COLUMNS[index];
  if(group==='theme'&&(save?.level?.lv??1)>=5&&!otherOffers.some(offer=>offer.type==='pack'&&packType(offer.key)==='ssr_plus')&&rng()<0.03){
    const size=weighted([[75,1],[20,3],[5,5]],rng);
    return {type:'pack',key:`ssr_plus:${size}`,seq};
  }
  if(group!=='mixed')return rollMarketPack(group,otherOffers,seq,rng);
  const level=save.level.lv;
  const {card,probability}=drawShopCard(level,rng);
  if(!save.keys.includes(card.key))return {type:'card',key:card.key,seq,probability,level};
  // Prefer an unowned variant at this tier (or nearby tiers) so the mixed slot helps fill gaps.
  const owned=new Set(save.keys);
  const tiers=[card.tier,...[0,1,2,3,4].filter(t=>t!==card.tier)];
  for(const tier of tiers){
    const unowned=[];
    for(const [,{group:optGroup}] of variantPoolWeights({poolKey:'baseWithoutOther'},tier)){
      for(const entry of optGroup.entries){
        if(!owned.has(entry.card.key))unowned.push(entry.card);
      }
    }
    if(unowned.length){
      const picked=pick(unowned,rng);
      return {type:'card',key:picked.key,seq,probability:shopCardProbability(picked,level)||probability,level};
    }
  }
  return rollMixedMarketPack(otherOffers,seq,rng);
}

function rollFreeMarketShelf(rng=Math.random){
  const kindsByGroup={
    basic:['base'],
    category:NIKKE_PACK_KEYS.filter(kind=>!PACK_KINDS[kind].specialShopOnly&&kind!=='other'&&marketGroup(kind)==='category'),
    theme:FREE_GOLD_PACKS.map(packType),
  };
  const offers=[];
  const used=new Set();
  for(let i=0;i<6;i++){
    const group=weighted([[60,'basic'],[36,'category'],[4,'theme']],rng);
    const kinds=kindsByGroup[group],unused=kinds.filter(kind=>!used.has(kind));
    const kind=pick(unused.length?unused:kinds,rng);
    offers.push(kind+':'+rollNikkePackSize(rng));
    used.add(kind);
  }
  return offers;
}

function settleFreeMarketState(now=Date.now()){
  if(!marketUnlocked())return null;
  const slot=Math.floor(now/FREE_SHELF_INTERVAL),previous=save.freeMarket;
  if(previous&&freeMarketShelfEndsAt(previous)>now)return previous;
  const next={slot,offers:rollFreeMarketShelf(),claimed:[],
    baseAt:previous?.baseAt??0,baseReadyAt:previous?.baseReadyAt??0,baseFirstCycle:previous?.baseFirstCycle===true,
    shelfUntil:save.starterSupply===true&&!previous?now+FREE_SHELF_INTERVAL:0,
    goldClaimLevel:previous?.goldClaimLevel??0};
  return commitSave(()=>{save.freeMarket=next;})?next:null;
}

function freeMarketShelfEndsAt(state){
  return state.shelfUntil||(state.slot+1)*FREE_SHELF_INTERVAL;
}

const isFirstBaseSupply=state=>save.starterSupply===true&&!state.baseAt;
const freeMarketBaseCount=state=>isFirstBaseSupply(state)?FREE_BASE_FIRST_COUNT:FREE_BASE_COUNT;

function freeMarketBaseLeft(state,now){
  if(!state.baseAt)return 0;
  return Math.max(0,(state.baseReadyAt||state.baseAt+LEGACY_FREE_BASE_INTERVAL)-now);
}

function freeMarketGoldNeed(state){
  return state.goldClaimLevel+10;
}

function limitFirstSupplyWait(now){
  const state=save.freeMarket;
  if(!state?.baseFirstCycle||save.chests||ownedPacks().length||
      freeMarketShelfEndsAt(state)<=now||state.claimed.length<state.offers.length||
      save.level.lv>=freeMarketGoldNeed(state))return;
  state.baseReadyAt=Math.min(state.baseReadyAt,now+FREE_BASE_FIRST_EMPTY_WAIT);
}

function freeMarketGoldPack(level){
  return FREE_GOLD_PACKS[(level/10-1)%FREE_GOLD_PACKS.length];
}

function freeMarketOfferId(state,kind,index){
  if(kind==='base')return `base:${state.baseAt}`;
  if(kind==='gold')return `gold:${freeMarketGoldNeed(state)}`;
  return `shelf:${state.slot}:${index}`;
}

function claimFreeMarketOffer(kind,expectedId,index,now=Date.now()){
  const state=settleFreeMarketState(now);
  if(!state)return marketUnlocked()?'storage':'stale';
  if(freeMarketOfferId(state,kind,index)!==expectedId)return 'stale';
  let key,count=1,firstBase=false;
  const goldLevel=freeMarketGoldNeed(state);
  if(kind==='base'){
    if(freeMarketBaseLeft(state,now))return 'stale';
    key='base:1';
    count=freeMarketBaseCount(state);
    firstBase=isFirstBaseSupply(state);
  }else if(kind==='gold'){
    if(save.level.lv<goldLevel)return 'stale';
    key=freeMarketGoldPack(goldLevel);
  }else if(kind==='shelf'){
    if(!Number.isInteger(index)||!state.offers[index]||state.claimed.includes(index))return 'stale';
    key=state.offers[index];
  }else return 'stale';
  const previousCount=save.packs[key]??0;
  if(previousCount>Number.MAX_SAFE_INTEGER-count)return 'full';
  return commitSave(()=>{
    save.packs[key]=previousCount+count;
    if(!save.packs[save.currentPack])save.currentPack=key;
    if(kind==='base'){
      state.baseAt=Math.max(1,now);
      state.baseFirstCycle=firstBase;
      state.baseReadyAt=state.baseAt+(firstBase?FREE_BASE_FIRST_INTERVAL:FREE_BASE_INTERVAL);
    }
    else if(kind==='gold')state.goldClaimLevel=goldLevel;
    else state.claimed.push(index);
  })?'claimed':'storage';
}

function settleMarketState(now=Date.now()){
  if(!marketUnlocked())return null;
  const hour=shelfSlot(now),previous=save.market;
  let next;
  if(!previous||hour>previous.hour){
    const offers=[];
    for(let i=0;i<MARKET_COLUMNS.length;i++)offers.push(rollMarketOffer(i,offers));
    next={hour,offers};
  }else{
    const offers=previous.offers.slice(),mixed=offers.at(-1);
    if(mixed.type!=='card'||!save.keys.includes(mixed.key))return previous;
    offers[5]=rollMixedMarketPack(offers.slice(0,5),mixed.seq+1,Math.random);
    next={hour:previous.hour,offers};
  }
  return commitSave(()=>{save.market=next;})?next:previous;
}

function marketPrice(offer){
  if(offer.type==='card')return MARKET_CARD_PRICES[cardByUid.get(offer.key).tier];
  const sizeIndex=NIKKE_PACK_SIZES.indexOf(packCards(offer.key));
  const kind=packType(offer.key);
  if(kind==='ssr_plus')return MARKET_SSR_PLUS_PACK_PRICES[sizeIndex];
  if(kind==='pilgrim')return MARKET_PILGRIM_PACK_PRICES[sizeIndex];
  if(kind==='other')return MARKET_OTHER_PACK_PRICES[sizeIndex];
  return MARKET_PACK_PRICES[marketGroup(offer.key)][sizeIndex];
}

function refreshMarketShelf(now=Date.now()){
  const state=settleMarketState(now);
  if(!state)return marketUnlocked()?'storage':'stale';
  if(save.wallet<MARKET_REFRESH_COST)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=MARKET_REFRESH_COST;
    const offers=[];
    for(let i=0;i<MARKET_COLUMNS.length;i++)offers.push(rollMarketOffer(i,offers,state.offers[i]));
    save.market={hour:state.hour,offers};
  });
  return committed?'refreshed':'storage';
}

function foilCoatPrice(card){
  return COAT_FOIL_PRICES[card?.tier]??COAT_FOIL_PRICES[0];
}

// 指定买卡的统一口径：只能买同一张卡面（同一 artworkId），
// 且目标款式稀有度不得高于该卡面已拥有的最高稀有度。
function artworkTopOwnedTier(artworkId){
  let top=-1;
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card||card.artworkId!==artworkId)continue;
    if(card.tier>top)top=card.tier;
  }
  return top;
}
function canCoatMissingFoil(art,card){
  if(!art||!card)return false;
  return card.tier<=artworkTopOwnedTier(art.id);
}

function coatMissingFoil(artworkId,finishCode){
  const art=artworkById.get(artworkId);
  if(!art||art.retired||!art.file)return 'stale';
  const card=cardByUid.get(JSON.stringify([artworkId,finishCode]));
  if(!card)return 'stale';
  const finish=nikkeFinishMeta(finishCode);
  if(!finish||finish.legacy)return 'stale';
  const allowed=art.family==='cg'
    ?art.row.allowedTiers.includes(finish.cgTier)
    :art.allowedFinishes.includes(finishCode);
  if(!allowed)return 'stale';
  const hasOwnedArt=save.keys.some(key=>cardByUid.get(key)?.artworkId===artworkId);
  if(!hasOwnedArt||save.keys.includes(card.key))return 'stale';
  if(!canCoatMissingFoil(art,card))return 'tier';
  const price=foilCoatPrice(card);
  if(save.wallet<price)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=price;
    ensureCardCopy(card);
    collectCard(card);
  });
  return committed?'coated':'storage';
}

function hasGroupSrOrHigher(albumGroup){
  if(!albumGroup)return false;
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card||card.tier<2)continue;
    if(artworkById.get(card.artworkId)?.albumGroup===albumGroup)return true;
  }
  return false;
}
function unlockPortraitBaseCard(art){
  if(!art||art.family!=='portrait')return null;
  const flat=cardByUid.get(JSON.stringify([art.id,'foil_flat']));
  if(flat&&art.allowedFinishes.includes('foil_flat'))return flat;
  const list=cardVariantsByArtwork.get(art.id)||[];
  // 定档到 SR 以上的立绘没有 N/R 卡面，取池里最低档的那张当底卡。
  const found=list.find(({card,finish})=>!finish.legacy&&art.allowedFinishes.includes(finish.code)&&card.tier<=1)
    ??list.find(({card,finish})=>!finish.legacy&&art.allowedFinishes.includes(finish.code));
  return found?.card??null;
}
function unlockPortraitPrice(art){
  const base=unlockPortraitBaseCard(art);
  return COAT_FOIL_PRICES[base?.tier]??COAT_FOIL_PRICES[0];
}
function unlockMissingPortrait(artworkId){
  const art=artworkById.get(artworkId);
  if(!art||art.retired||!art.file||art.family!=='portrait')return 'stale';
  // 只允许补录同一张卡面（同一 artworkId）里稀有度不高于已拥有的款式；
  // 同角色别的卡面（例如爆裂卡）不再作为补录依据。
  const baseCard=unlockPortraitBaseCard(art);
  if(!baseCard)return 'stale';
  if(artworkTopOwnedTier(artworkId)<baseCard.tier)return 'stale';
  if((save.keys||[]).includes(baseCard.key))return 'stale';
  const price=unlockPortraitPrice(art);
  if(save.wallet<price)return 'funds';
  const committed=commitSave(()=>{
    save.wallet-=price;
    ensureCardCopy(baseCard);
    collectCard(baseCard);
  });
  return committed?'unlocked':'storage';
}

const TARGETED_SSR_PLUS_COST=300;
function targetedSsrPlusPool(){
  const ownedArts=ownedArtworkIds();
  const ownedKeys=new Set(save.keys||[]);
  const unownedArtCards=[],unownedFoilCards=[],unownedArtIds=new Set();
  for(const art of NIKKE_ARTWORKS){
    if(art.retired||!art.file)continue;
    if(isLockedArtwork(art))continue;
    for(const {card,finish} of (cardVariantsByArtwork.get(art.id)||[])){
      if(finish.legacy||card.legacyFace||card.tier<3)continue;
      if(art.family==='cg'){
        if(!art.row.allowedTiers?.includes(card.tier)||art.row.baseTier>card.tier)continue;
      }else if(!art.allowedFinishes.includes(finish.code))continue;
      if(!ownedArts.has(art.id)){
        unownedArtCards.push(card);
        unownedArtIds.add(art.id);
      }else if(!ownedKeys.has(card.key)){
        unownedFoilCards.push(card);
      }
    }
  }
  return unownedArtCards.length
    ?{mode:'artwork',cards:unownedArtCards,uniqueArtCount:unownedArtIds.size}
    :{mode:'foil',cards:unownedFoilCards,uniqueArtCount:0};
}
function buyTargetedSsrPlus(rng=Math.random){
  if(save.wallet<TARGETED_SSR_PLUS_COST)return {result:'funds'};
  const pool=targetedSsrPlusPool();
  if(!pool.cards.length)return {result:'complete'};
  const ssrCards=pool.cards.filter(card=>card.tier===3);
  const urCards=pool.cards.filter(card=>card.tier===4);
  const chosenTier=urCards.length&&ssrCards.length?(rng()<0.25?4:3):(urCards.length?4:3);
  const tierCards=chosenTier===4?urCards:ssrCards;
  let picked;
  if(pool.mode==='artwork'){
    const byArt=new Map();
    for(const card of tierCards){
      if(!byArt.has(card.artworkId))byArt.set(card.artworkId,[]);
      byArt.get(card.artworkId).push(card);
    }
    picked=pick(pick([...byArt.values()],rng),rng);
  }else{
    picked=pick(tierCards,rng);
  }
  if(!picked)return {result:'complete'};
  const committed=commitSave(()=>{
    save.wallet-=TARGETED_SSR_PLUS_COST;
    recordCardCopy(picked);
    collectCard(picked);
    if(trophyReady)save.trophy.n.market=tn('market')+1;
  });
  return committed?{result:'bought',card:picked}:{result:'storage'};
}


function buyMarketOffer(index,expectedId,now=Date.now()){
  const state=settleMarketState(now);
  if(!state?.offers[index]||marketOfferId(state,index)!==expectedId)return 'stale';
  const offer=state.offers[index],price=marketPrice(offer);
  if(save.wallet<price)return 'funds';
  if(offer.type==='pack'&&(save.packs[offer.key]??0)>=Number.MAX_SAFE_INTEGER)return 'full';
  const committed=commitSave(()=>{
    if(offer.type==='card'){
      const offerCard=cardByUid.get(offer.key);
      recordCardCopy(offerCard);
      collectCard(offerCard);
    }
    else{
      save.packs[offer.key]=(save.packs[offer.key]??0)+1;
      if(!save.packs[save.currentPack])save.currentPack=offer.key;
    }
    save.wallet-=price;
    const offers=state.offers.slice();
    const others=offers.filter((_,slot)=>slot!==index);
    offers[index]=rollMarketOffer(index,others,offer);
    save.market={hour:state.hour,offers};
    if(trophyReady)save.trophy.n.market=tn('market')+1;
  });
  return committed?'bought':'storage';
}


function ownedPacks(){const keys=Object.keys(save.packs).filter(key=>save.packs[key]>0);return keys.includes('base:1')?['base:1',...keys.filter(k=>k!=='base:1')]:keys;}
const hasPack=()=>save.packs[save.currentPack]>0;

const chestCategoryPacks=NIKKE_PACK_KEYS.filter(key=>!PACK_KINDS[key].specialShopOnly&&key!=='other'&&marketGroup(key)==='category');
const chestThemePacks=NIKKE_PACK_KEYS.filter(key=>!PACK_KINDS[key].specialShopOnly&&marketGroup(key)==='theme');
const CHEST_SIZE_WEIGHTS_MID=[[60,1],[28,3],[12,5]];
const CHEST_SIZE_WEIGHTS_LATE=[[45,1],[37,3],[18,5]];
function rewardChestPack(rng=Math.random,lv=save?.level?.lv??1){
  const kind=rng();
  const themeCut=lv>=60?.92:lv>=25?.94:.96;
  const sizeWeights=lv>=60?CHEST_SIZE_WEIGHTS_LATE:lv>=25?CHEST_SIZE_WEIGHTS_MID:PACK_SIZE_WEIGHTS;
  const key=kind<.6?'base':pick(kind<themeCut?chestCategoryPacks:chestThemePacks,rng);
  return `${key}:${weighted(sizeWeights,rng)}`;
}

const MAX_BREAKTHROUGH_COPIES=11;
const burstAnimationCharacterCodes=new Set([...cardByUid.values()].filter(card=>card.family==='burst').map(card=>card.nikkeCode));
// Breakthrough mirrors the original game: only characters who exist as a burst
// unit have limit-break/core. Portrait-only story NPCs stay collection pieces and
// never accumulate breakthrough effects, no matter how many duplicates drop.
function artworkHasBurstAnimation(art){
  if(!art)return true;
  if(art.family==='burst')return true;
  const code=art.row?.characterCode;
  return !!code&&burstAnimationCharacterCodes.has(code);
}
function artworkSupportsBreakthrough(artworkId){
  return artworkHasBurstAnimation(artworkById.get(artworkId));
}
function artworkCopies(artworkId){
  return artworkSupportsBreakthrough(artworkId)?artworkRawCopies(artworkId):0;
}
function artworkRawCopies(artworkId){
  const recorded=save?.copies?.[artworkId];
  if(Number.isInteger(recorded)&&recorded>0)return recorded;
  let count=0;
  for(const key of save?.keys||[]){
    if(cardByUid.get(key)?.artworkId===artworkId)count++;
  }
  return count;
}
// 隐藏前置卡：条件未达成时，这些角色及其全部皮肤既不进卡池，也不出现在图鉴。
// 已经拥有其中任意一张的目标角色按“已解锁”处理，避免老存档的卡被隐藏。
// C260_03 在卡表中不存在，按约定用 C260_80「蝶恋花语」替代。
const CARD_UNLOCK_RULES={
  C018:[
    {artwork:'PORTRAIT_C291',minTier:1},
    {artwork:'PORTRAIT_C973'},
    {artwork:'PORTRAIT_C9018'},
    {artwork:'PORTRAIT_C9019'},
    {characterCopies:'C011',minCopies:11},
  ],
  C016:[
    {characterMaxTier:'C470',minTier:2},
    {characterMaxTier:'C263',minTier:2},
    {characterMaxTier:'C261',minTier:2},
    {artwork:'ILLUSTRATION_158',minTier:2},
    {characterMaxTier:'C994',minTier:2},
    {characterCopies:'C010',minCopies:11},
  ],
  C017:[
    {artwork:'PORTRAIT_C9003'},
    {anyArtwork:['PORTRAIT_C902','PORTRAIT_C902_01','PORTRAIT_C9023']},
    {artwork:'PORTRAIT_C9020'},
    {artwork:'PORTRAIT_C9020_01'},
    {artwork:'PORTRAIT_C9021'},
    {artwork:'PORTRAIT_C9021_01'},
    {artwork:'C441_00'},
    {artwork:'PORTRAIT_C961_01'},
    {artwork:'PORTRAIT_C9024'},
    {characterMaxTier:'C600',minTier:2},
    {characterMaxTier:'C601',minTier:2},
    {characterCopies:'C012',minCopies:11},
  ],
  C019:[
    {artwork:'PORTRAIT_C997'},
    {artwork:'PORTRAIT_C9041'},
    {artwork:'C260_00'},
    {artwork:'C260_01'},
    {artwork:'C260_02'},
    {artwork:'PORTRAIT_C260_80'},
    {characterCopies:'C013',minCopies:11},
  ],
};
const CARD_UNLOCK_CODES=new Set(Object.keys(CARD_UNLOCK_RULES));
let cardUnlockCache=null,cardUnlockSignature='';
function cardUnlockStateSignature(){
  const keys=save?.keys||[];
  let copies=0;
  for(const n of Object.values(save?.copies||{}))copies+=Number(n)||0;
  return keys.length+':'+copies;
}
function characterCopyTotal(code){
  let total=0;
  for(const art of artworkForCharacter.get(code)||[])total+=artworkRawCopies(art.id);
  return total;
}
function cardUnlockState(){
  if(!save)return {};
  const signature=cardUnlockStateSignature();
  if(cardUnlockCache&&cardUnlockSignature===signature)return cardUnlockCache;
  const ownedTier=new Map();
  for(const key of save.keys||[]){
    const card=cardByUid.get(key);
    if(!card)continue;
    const previous=ownedTier.get(card.artworkId);
    if(previous===undefined||card.tier>previous)ownedTier.set(card.artworkId,card.tier);
  }
  const characterMaxTier=code=>{
    let max=-1;
    for(const art of artworkForCharacter.get(code)||[]){
      const tier=ownedTier.get(art.id);
      if(tier!==undefined&&tier>max)max=tier;
    }
    return max;
  };
  const requirementMet=req=>{
    if(req.artwork)return (ownedTier.get(req.artwork)??-1)>=(req.minTier??0);
    if(req.anyArtwork)return req.anyArtwork.some(id=>(ownedTier.get(id)??-1)>=(req.minTier??0));
    if(req.characterMaxTier)return characterMaxTier(req.characterMaxTier)>=(req.minTier??0);
    if(req.characterCopies)return characterCopyTotal(req.characterCopies)>=req.minCopies;
    return false;
  };
  const state={};
  for(const [code,requirements] of Object.entries(CARD_UNLOCK_RULES)){
    const ownsAny=(artworkForCharacter.get(code)||[]).some(art=>ownedTier.has(art.id));
    state[code]=ownsAny||requirements.every(requirementMet);
  }
  cardUnlockCache=state;
  cardUnlockSignature=signature;
  return state;
}
function isLockedCharacter(code){
  return CARD_UNLOCK_CODES.has(code)&&!cardUnlockState()[code];
}
function isLockedArtwork(art){
  return !!art&&isLockedCharacter(art.row?.characterCode);
}
function breakthroughInfo(copies){
  const count=Math.max(0,Number(copies)||0);
  if(count<=0)return {copies:0,stage:'none',stars:0,core:0,isMax:false,label:''};
  if(count<=4)return {copies:count,stage:count>=4?'mlb':'lb',stars:count-1,core:0,isMax:false,label:count>=4?'满破':(count>1?`${count-1}破`:'0破')};
  const core=Math.min(7,count-4),isMax=core>=7;
  return {copies:count,stage:isMax?'core_max':'core',stars:3,core,isMax,label:isMax?'核心满级':`核心 +${core}`};
}
function recordCardCopy(card){
  if(!card)return 0;
  if(!artworkSupportsBreakthrough(card.artworkId))return 0;
  save.copies??={};
  const current=artworkRawCopies(card.artworkId);
  const next=Math.min(999,current+1);
  save.copies[card.artworkId]=next;
  return next;
}
function ensureCardCopy(card){
  if(!card)return 0;
  if(!artworkSupportsBreakthrough(card.artworkId))return 0;
  save.copies??={};
  const current=artworkRawCopies(card.artworkId);
  const next=Math.max(1,current);
  save.copies[card.artworkId]=next;
  return next;
}

function collectCard(card){
  if(save.keys.includes(card.key))return false;
  save.keys.push(card.key);
  return true;
}

const tn=key=>save.trophy.n[key]??0;
// a rung is [goal, grade]; grade 0 white, 1 blue, 2 purple, 3 orange, 4 rainbow. Hard goals start on a higher grade.
const TW=0,TB=1,TP=2,TO=3,TX=4;
const TROPHY_COLLECTION_GRADES=[TW,TB,TP,TO,TX];
const trophyCollectionSteps=(total,milestones)=>[...new Set([...milestones.filter(goal=>goal<total),total])].sort((a,b)=>a-b).map((goal,i)=>[goal,TROPHY_COLLECTION_GRADES[Math.min(i,TROPHY_COLLECTION_GRADES.length-1)]]);
const NIKKE_CORPORATION_STEPS=trophyCollectionSteps(NIKKE_CORPORATION_CODES.size,[1,2,3,4,5]);
const NIKKE_TROPHY_VARIANT_ROSTER=NIKKE_VARIANT_ROSTER.filter(row=>
  artworkForCharacter.get(row.characterCode).filter(artwork=>artwork.family==='burst'&&!artwork.retired).length>1
);
const NIKKE_VARIANT_STEPS=trophyCollectionSteps(NIKKE_TROPHY_VARIANT_ROSTER.length,[1,3,6,12,28]);
const NIKKE_SQUAD_STEPS=trophyCollectionSteps(NIKKE_COMPLETE_SQUADS.length,[1,3,5,10,40]);
const NIKKE_TETRA_CHARACTER_CODES=NIKKE_CARD_ROSTER
  .filter(row=>!row.isIllustration&&row.corporation?.code==='TETRA'&&(artworkForCharacter.get(row.characterCode)||[]).some(artwork=>!artwork.retired))
  .map(row=>row.characterCode);
const NIKKE_TETRA_COMPLETE_SQUADS=(()=>{
  const groups=new Map();
  for(const row of window.NIKKE_CARD_DATA?.characters||[]){
    const code=row.squad?.code;if(!code)continue;
    const group=groups.get(code)||{members:[],allTetra:true,complete:true};
    if(row.corporation?.code!=='TETRA')group.allTetra=false;
    group.members.push(row.characterCode);
    const hasArt=(artworkForCharacter.get(row.characterCode)||[]).some(art=>!art.retired);
    if(!hasArt)group.complete=false;
    groups.set(code,group);
  }
  return [...groups.values()].filter(g=>g.allTetra&&g.complete&&g.members.length).map(g=>g.members);
})();
const NIKKE_MATIS_MEMBERS=NIKKE_CARD_ROSTER
  .filter(row=>!row.isIllustration&&row.squad?.code==='Matis'&&(artworkForCharacter.get(row.characterCode)||[]).some(art=>!art.retired))
  .map(row=>row.characterCode);
const HIDDEN_TROPHY_BONUS_STEP=0.05;
const HIDDEN_TROPHY_BONUS_CAP=0.50;
const TROPHY_ELEMENT_CODES=['Fire','Water','Wind','Electronic','Iron'];
const TROPHY_TRACKS=[
  {id:'open',name:'开包',goal:n=>`开启 ${n} 包`,steps:[[50,TW],[300,TB],[1000,TP],[2500,TO],[3600,TX]],value:s=>save.draws},
  {id:'cards',name:'收藏',goal:n=>`拥有 ${n} 张卡`,steps:[[50,TW],[300,TB],[1000,TP],[2500,TO],[3600,TX]],value:s=>save.keys.length},
  {id:'level',name:'等级',goal:n=>`升到 ${n} 级`,steps:[[10,TW],[30,TB],[80,TP],[110,TO],[160,TX]],value:s=>s.level},
  {id:'r',name:'R',goal:n=>`拥有 ${n} 张 R`,steps:[[10,TW],[100,TB],[300,TP],[800,TO],[1200,TX]],value:s=>s.tiers[1]},
  {id:'sr',name:'SR',goal:n=>`拥有 ${n} 张 SR`,steps:[[1,TW],[20,TB],[80,TP],[250,TO],[350,TX]],value:s=>s.tiers[2]},
  {id:'ssr',name:'SSR',goal:n=>`拥有 ${n} 张 SSR`,steps:[[1,TB],[5,TP],[15,TO],[25,TX]],value:s=>s.tiers[3]},
  {id:'ur',name:'UR',goal:n=>`拥有 ${n} 张 UR`,steps:[[1,TP],[3,TO],[6,TX]],value:s=>s.tiers[4]},
  {id:'rainbow',hidden:false,bonus:false,name:'全家福',goal:n=>`集齐 ${n} 种稀有度`,steps:[[5,TP]],value:s=>s.tiers.filter(Boolean).length},
  {id:'kinds',name:'尝鲜',goal:n=>`开过 ${n} 种卡包`,steps:[[3,TW],[6,TB],[9,TP],[12,TO],[15,TX],[18,TX]],value:s=>save.trophy.kinds.length},
  {id:'class_packs',name:'职业巡回',goal:n=>`开启 ${n} 个职业包`,steps:[[1,TW],[10,TB],[50,TP],[120,TO],[200,TX]],value:s=>tn('class')},
  {id:'ten',name:'大包装',goal:n=>`开启 ${n} 个 5 张卡包`,steps:[[1,TB],[5,TP],[20,TO],[30,TX]],value:s=>tn('ten')},
  {id:'gold',name:'主题收藏',goal:n=>`开启 ${n} 个兔女郎、泳装或朝圣者包`,steps:[[1,TW],[5,TB],[15,TP],[30,TO],[36,TX]],value:s=>tn('gold')},
  {id:'blue',name:'分类收藏',goal:n=>`开启 ${n} 个企业、爆裂、属性或职业包`,steps:[[3,TW],[15,TB],[50,TP],[120,TO],[150,TX]],value:s=>tn('blue')},
  {id:'twin',hidden:false,bonus:false,name:'双喜',goal:n=>`${n} 次在一包里开出 2 张以上 SR`,steps:[[1,TB],[5,TP],[15,TO],[24,TX]],value:s=>tn('twin')},
  {id:'hot',hidden:false,bonus:false,name:'欧气',goal:n=>`连续 ${n} 包都开出 R 以上`,steps:[[3,TW],[5,TB],[7,TP],[9,TO],[10,TX]],value:s=>tn('hotMax')},
  {id:'dry',hidden:false,bonus:false,name:'非酋',goal:n=>`连续 ${n} 包只开出 N`,steps:[[3,TB],[5,TP],[8,TX]],value:s=>tn('dryMax')},
  {id:'night',hidden:false,bonus:false,name:'夜猫子',goal:n=>`在凌晨 0–5 点开启 ${n} 包`,steps:[[1,TB],[20,TP],[60,TO],[90,TX]],value:s=>tn('night')},
  {id:'dawn',hidden:false,bonus:false,name:'早起',goal:n=>`在清晨 5–8 点开启 ${n} 包`,steps:[[1,TB],[20,TP],[60,TO],[90,TX]],value:s=>tn('dawn')},
  {id:'streak',name:'常来',goal:n=>`连续 ${n} 天开包`,steps:[[2,TW],[4,TB],[7,TP],[14,TO],[20,TX]],value:s=>tn('streak')},
  {id:'market',name:'常客',goal:n=>`在商店购买 ${n} 件商品`,steps:[[10,TW],[40,TB],[100,TP],[250,TO],[300,TX]],value:s=>tn('market')},
  {id:'fav',name:'心头好',goal:n=>`收藏 ${n} 张卡`,steps:[[5,TW],[20,TB],[50,TP],[100,TO],[120,TX]],value:s=>save.favorites.length},
  {id:'nikke_corp',name:'企业档案',goal:n=>`收集来自 ${n} 家不同企业的妮姬`,steps:NIKKE_CORPORATION_STEPS,value:s=>s.nikkeCorporations},
  {id:'nikke_roles',name:'全职集结',goal:n=>`收集 ${n} 种职业的妮姬`,steps:[[1,TW],[2,TB],[3,TX]],value:s=>s.nikkeRoles},
  {id:'nikke_elements',name:'五色共鸣',goal:n=>`收集 5 种属性的妮姬各 ${n} 名`,steps:[[1,TW],[3,TB],[5,TP],[8,TO],[10,TX]],value:s=>s.nikkeElementMin},
  {id:'nikke_same',name:'同角色再遇',goal:n=>`同一角色累计拥有 ${n} 张卡`,steps:[[2,TW],[4,TB],[8,TP],[16,TO],[32,TX]],value:s=>s.nikkeSameMax},
  {id:'nikke_forms',name:'同角色全造型',goal:n=>`集齐 ${n} 名有多张卡图的角色的全部造型`,steps:NIKKE_VARIANT_STEPS,value:s=>s.nikkeVariantSets},
  {id:'nikke_squad',name:'部队集结',goal:n=>`集齐 ${n} 支当前卡图齐全的小队`,steps:NIKKE_SQUAD_STEPS,value:s=>s.nikkeCompleteSquads},
  {id:'hidden_tetra_all',hidden:false,bonus:false,name:'泰特拉全星图鉴',goal:n=>`集齐泰特拉全部 ${n} 位角色（各1张即可）`,steps:[[NIKKE_TETRA_CHARACTER_CODES.length,TX]],value:s=>s.tetraOwnedCount},
  {id:'hidden_andersen',hidden:true,bonus:true,name:'传奇指挥官-安德森',goal:()=>'获得传奇指挥官-安德森',steps:[[1,TX]],value:s=>s.hasLegendAndersen},
  {id:'hidden_ceos',hidden:true,bonus:true,name:'三大企业CEO',goal:n=>`获得 ${n} 位企业CEO（舒恩、马士丁、英格丽）`,steps:[[3,TX]],value:s=>s.ceoCount},
  {id:'hidden_pretty',hidden:true,bonus:true,name:'方舟偶像普丽缇',goal:()=>'获得方舟偶像普丽缇',steps:[[1,TX]],value:s=>s.hasPretty},
  {id:'hidden_enikk',hidden:true,bonus:true,name:'方舟AI-阿尼克',goal:()=>'获得方舟AI-阿尼克',steps:[[1,TX]],value:s=>s.hasEnikk},
  {id:'hidden_unlock_c016',hidden:true,bonus:true,name:'拉毗：小红帽',goal:()=>'解锁“拉毗：小红帽”',steps:[[1,TX]],value:s=>s.hasUnlockC016},
  {id:'hidden_unlock_c017',hidden:true,bonus:true,name:'阿妮斯：超级巨星',goal:()=>'解锁“阿妮斯：超级巨星”',steps:[[1,TX]],value:s=>s.hasUnlockC017},
  {id:'hidden_unlock_c018',hidden:true,bonus:true,name:'尼恩：透视之眼',goal:()=>'解锁“尼恩：透视之眼”',steps:[[1,TX]],value:s=>s.hasUnlockC018},
  {id:'hidden_unlock_c019',hidden:true,bonus:true,name:'玛丽安：女王',goal:()=>'解锁“玛丽安：女王”',steps:[[1,TX]],value:s=>s.hasUnlockC019},
  {id:'hidden_goddess',hidden:true,bonus:true,name:'女神部队',goal:()=>'获得插画“GODDESS, READY”或“最璀璨的时光”',steps:[[1,TX]],value:s=>s.hasGoddessArt},
  {id:'hidden_old_tales',hidden:true,bonus:true,name:'远古故事',goal:()=>'获得插画“再出发”',steps:[[1,TX]],value:s=>s.hasOldTalesArt},
  {id:'apple_tree',hidden:true,bonus:true,name:'苹果树摇晃',goal:n=>`摇晃苹果树 ${n} 次`,steps:[[150,TX]],value:s=>tn('appleTree')},
  {id:'hidden_full_archive',hidden:true,bonus:false,name:'皇冠王国·完全典藏',goal:()=>'集齐全部卡面并解锁其余全部隐藏珍宝',steps:[[1,TX]],value:s=>s.hasFullArchive},
  {id:'total',name:'奖杯',goal:n=>`获得 ${n} 个奖杯`,steps:[[20,TW],[45,TB],[70,TP],[95,TO],[121,TX]],value:s=>s.total},
];
const HIDDEN_TROPHY_TRACKS=TROPHY_TRACKS.filter(track=>track.hidden);
const BONUS_TROPHY_TRACKS=HIDDEN_TROPHY_TRACKS.filter(track=>track.bonus!==false);
function hiddenTrophyUnlockedCount(){
  const seen=save.trophy?.seen||{};
  return BONUS_TROPHY_TRACKS.reduce((n,track)=>{
    const unlocked=track.id==='apple_tree'?(save.trophy?.n?.appleTree??0)>=150:(seen[track.id]??0)>0;
    return n+(unlocked?1:0);
  },0);
}
function hiddenTrophyHighRarityMultiplier(){
  return 1+Math.min(HIDDEN_TROPHY_BONUS_CAP,hiddenTrophyUnlockedCount()*HIDDEN_TROPHY_BONUS_STEP);
}
const ACTIVE_TROPHY_IDS=new Set(TROPHY_TRACKS.map(track=>track.id));
const ACTIVE_TROPHY_COUNTERS=new Set(['ten','gold','blue','class','twin','hot','dry','hotMax','dryMax','night','dawn','streak','market','appleTree','packCards','packSsr','packUr']);
const pruneTrophyValues=(values,allowed)=>Object.fromEntries(Object.entries(values&&typeof values==='object'?values:{}).filter(([key,value])=>allowed.has(key)&&Number.isSafeInteger(value)&&value>=0));

const stepGoal=(track,k)=>track.steps[k][0],stepGrade=(track,k)=>k<0?-1:track.steps[k][1];
const trophyMemo=new Map();
function trophyStats(){
  const s={tiers:[0,0,0,0,0],total:0};
  const ownedNikkes=new Set(),corporations=new Set(),roles=new Set(),elements=new Set(),nikkeCopies=new Map(),ownedArtByCharacter=new Map();
  const maxTierByCode=new Map(),burstSrCodes=new Set(),ownedArtworkIds=new Set();
  const elementCounts=new Map(TROPHY_ELEMENT_CODES.map(code=>[code,0]));
  const unlockState=cardUnlockState();
  let hasLegendAndersen=0;
  for(const key of save.keys){
    let m=trophyMemo.get(key);
    if(!m){
      try{
        const person=loadCollectedPerson(key),nikke=nikkeForPerson(person);
        const artwork=nikkeArtwork(nikke,person);
        const form=artwork?.family==='burst'?artwork.id:artwork?.burstArtworkId||'';
        const tier=Number.isInteger(person.tier)&&person.tier>=0&&person.tier<5?person.tier:0;
        m={tier,nikkeCode:nikke?.characterCode||'',nikkeCorporation:nikke?.corporation?.code||'',form,family:artwork?.family||'',artworkId:artwork?.id||'',artworkFile:artwork?.file||''};
      }catch{m={tier:0,nikkeCode:'',nikkeCorporation:'',form:'',family:'',artworkId:'',artworkFile:''};}
      trophyMemo.set(key,m);
    }
    s.tiers[m.tier]++;
    if(m.artworkId)ownedArtworkIds.add(m.artworkId);
    if(m.artworkId==='PORTRAIT_C942_01'||/(?:^|\/)c942_01\.(?:webp|avif)$/i.test(m.artworkFile))hasLegendAndersen=1;
    if(m.nikkeCode&&!NIKKE_BY_CODE.get(m.nikkeCode)?.isIllustration){
      ownedNikkes.add(m.nikkeCode);
      maxTierByCode.set(m.nikkeCode,Math.max(maxTierByCode.get(m.nikkeCode)||0,m.tier));
      if(m.family==='burst'&&m.tier>=2)burstSrCodes.add(m.nikkeCode);
      if(m.nikkeCorporation)corporations.add(m.nikkeCorporation);
      const tags=NIKKE_BY_CODE.get(m.nikkeCode)?.tags;
      for(const code of tags?.role||[])roles.add(code);
      for(const code of new Set(tags?.element||[])){
        elements.add(code);
        if(elementCounts.has(code))elementCounts.set(code,elementCounts.get(code)+1);
      }
      nikkeCopies.set(m.nikkeCode,(nikkeCopies.get(m.nikkeCode)||0)+1);
      if(m.form){const forms=ownedArtByCharacter.get(m.nikkeCode)||new Set();forms.add(m.form);ownedArtByCharacter.set(m.nikkeCode,forms);}
    }
  }
  s.nikkeCorporations=corporations.size;
  s.nikkeRoles=roles.size;
  s.nikkeElements=elements.size;
  s.nikkeElementMin=Math.min(...TROPHY_ELEMENT_CODES.map(code=>elementCounts.get(code)||0));
  s.nikkeSameMax=Math.max(0,...nikkeCopies.values());
  s.nikkeVariantSets=NIKKE_TROPHY_VARIANT_ROSTER.filter(row=>{
    const owned=ownedArtByCharacter.get(row.characterCode);
    return owned&&artworkForCharacter.get(row.characterCode)
      .filter(artwork=>artwork.family==='burst'&&!artwork.retired)
      .every(artwork=>owned.has(artwork.id));
  }).length;
  s.nikkeCompleteSquads=NIKKE_COMPLETE_SQUADS.filter(members=>members.every(code=>ownedNikkes.has(code))).length;
  s.tetraOwnedCount=NIKKE_TETRA_CHARACTER_CODES.filter(code=>ownedNikkes.has(code)).length;
  s.hasLegendAndersen=hasLegendAndersen;
  s.ceoCount=(ownedNikkes.has('C901')||ownedNikkes.has('C9031')?1:0)
    +(ownedNikkes.has('C902')||ownedNikkes.has('C9023')?1:0)
    +(ownedNikkes.has('C900')?1:0);
  s.hasPretty=ownedNikkes.has('C9020')?1:0;
  s.hasEnikk=ownedNikkes.has('C904')?1:0;
  s.hasUnlockC016=unlockState.C016?1:0;
  s.hasUnlockC017=unlockState.C017?1:0;
  s.hasUnlockC018=unlockState.C018?1:0;
  s.hasUnlockC019=unlockState.C019?1:0;
  s.hasGoddessArt=(ownedArtworkIds.has('ILLUSTRATION_003')||ownedArtworkIds.has('ILLUSTRATION_049'))?1:0;
  s.hasOldTalesArt=ownedArtworkIds.has('ILLUSTRATION_138')?1:0;
  s.hasUrChime=save.starterUrSeen===true||save.keys.some(k=>{const c=loadCollectedPerson(k);return c?.nikkeCode==='C331'&&c.tier>=4;});
  s.hasCrown=((maxTierByCode.get('C330')||0)>=2)?1:0;
  s.hasPilgrim=corporations.has('PILGRIM')?1:0;
  s.hasTetraSquad=NIKKE_TETRA_COMPLETE_SQUADS.some(members=>members.every(code=>ownedNikkes.has(code)))?1:0;
  s.hasMatisAll=NIKKE_MATIS_MEMBERS.length>0&&NIKKE_MATIS_MEMBERS.every(code=>ownedNikkes.has(code))?1:0;
  const ownsAll=codes=>codes.every(code=>ownedNikkes.has(code));
  // 女神部队（初代）：UR 桃乐丝 + 重装白雪公主 + 长发公主圣域 + 红莲弑神 + 女神部队指挥官
  s.goddessFirst=((maxTierByCode.get('C233')||0)>=4&&ownsAll(['C471','C473','C472'])&&ownedArtworkIds.has('PORTRAIT_C942'))?1:0;
  // 旧童话小队：小美人鱼、灰姑娘、格拉维、汉塞尔、葛丽特
  s.oldTalesAll=ownsAll(['C511','C513','C514','C980','C981'])?1:0;
  // 女神部队（二代）：桃乐丝、纯真年代白雪公主、纯洁恩典长发公主、暗影红莲、女神部队指挥官、莉莉维丝
  s.goddessSecond=(ownsAll(['C233','C224','C226','C225','C943'])&&ownedArtworkIds.has('PORTRAIT_C942'))?1:0;
  // 拉毗的约会名单：15 人各有一张 SR 以上的爆裂卡面
  s.datingAll=['C200','C095','C093','C282','C280','C281','C112','C170','C010','C012','C011','C171','C270','C271','C130'].every(code=>burstSrCodes.has(code))?1:0;
  const allOtherHidden=s.hasLegendAndersen>0&&s.ceoCount>=3&&s.hasPretty>0&&s.hasEnikk>0&&s.hasUnlockC016>0&&s.hasUnlockC017>0&&s.hasUnlockC018>0&&s.hasUnlockC019>0&&s.hasGoddessArt>0&&s.hasOldTalesArt>0&&tn('appleTree')>=150;
  let fullArchive=0;
  if(allOtherHidden){
    const col=showcaseCollectionStats();
    if(col.totalArts>0&&col.ownedArts>=col.totalArts)fullArchive=1;
  }
  s.hasFullArchive=fullArchive;
  return s;
}
function trophyStates(shownLevel=levelShown.lv){
  const stats={...trophyStats(),level:shownLevel},state=track=>{
    const value=track.value(stats)||0;
    const current=track.steps.filter(([n])=>value>=n).length;
    const seen=track.id==='apple_tree'?Math.min(save.trophy.seen[track.id]??0,current):save.trophy.seen[track.id]??0;
    const reached=Math.max(current,Math.min(seen,track.steps.length));
    const done=reached>=track.steps.length,level=Math.min(reached,track.steps.length-1),target=stepGoal(track,level);
    return {track,value,reached,done,level,target,ratio:done?1:Math.min(1,value/target)};
  };
  const rest=TROPHY_TRACKS.filter(t=>t.id!=='total').map(state);
  stats.total=rest.reduce((n,s)=>n+s.reached,0);
  return [...rest,state(TROPHY_TRACKS.find(t=>t.id==='total'))];
}

function trophyDay(date=new Date()){ // called when a pack is opened
  const today=dayKey(date),t=save.trophy;if(!t?.n||t.day===today)return;
  const y=new Date(date);y.setDate(y.getDate()-1);
  t.n.streak=t.day===dayKey(y)?tn('streak')+1:1;t.day=today;
}
function trophyOnPack(packKey,people,date=new Date()){ // counted at the tear; banners wait for the last card
  const t=save.trophy;if(!t?.n)return;
  const name=String(packKey).split(':')[0],kind=packKind(packKey),n=t.n,add=k=>{n[k]=(n[k]??0)+1;};
  if(!t.kinds.includes(name))t.kinds.push(name);
  if(packCards(packKey)===5)add('ten');if(kind.isTheme)add('gold');if((kind.nikkeFilter||name==='other')&&!kind.isTheme)add('blue');
  if(kind.nikkeFilter?.field==='role')add('class');
  if(people.filter(p=>p.tier>=2).length>=2)add('twin');
  if(people.every(p=>p.tier===0)){add('dry');n.dryMax=Math.max(n.dryMax??0,n.dry);n.hot=0;}else{add('hot');n.hotMax=Math.max(n.hotMax??0,n.hot);n.dry=0;}
  const h=date.getHours();if(h<5)add('night');else if(h<8)add('dawn');
  n.packCards=(n.packCards??0)+people.length;
  const ssrInPack=people.filter(p=>p.tier===3).length,urInPack=people.filter(p=>p.tier===4).length;
  if(ssrInPack)n.packSsr=(n.packSsr??0)+ssrInPack;
  if(urInPack)n.packUr=(n.packUr??0)+urInPack;
}

function settlePack(now=Date.now()){
  const pack=save.currentPack,size=packCards(pack),kind=packKind(pack),pityProgress=packPityProgress();
  const seal=(size===5||kind.ssrPlus)?(packGuaranteeInfo(pack,pityProgress.lv)?.minimumTier??0):0;
  const date=new Date(now);
  const knownArts=ownedArtworkIds();
  let gotNewArt=false;
  const people=[];
  const results=[];
  const slotXps=[];
  for(let slot=0;slot<size;slot++){
    const forceStarterChime=kind.ssrPlus&&slot===size-1&&!save.starterUrSeen;
    const starterCard=forceStarterChime?starterChimeUrCard():null;
    const card=starterCard||drawPackCard(pack,pityProgress,slot);
    if(starterCard)save.starterUrSeen=true;
    people.push(card);
    if(!knownArts.has(card.artworkId)){gotNewArt=true;knownArts.add(card.artworkId);}
    const copyAfter=recordCardCopy(card);
    const credit=collectCard(card)?0:DUPLICATE_VOUCHERS[card.tier];
    if(credit)creditCurrency(credit);
    results.push([card.key,credit,copyAfter]);
    const xpUnits=starterCard?STARTER_UR_XP:(LEVEL_CHARGE[card.tier]??0);
    slotXps.push([card.tier,xpUnits]);
    const slotPoolKey=kind.themeEnding&&slot<size-1?'baseWithoutOther':(packType(pack)==='ssr_plus'||packType(pack)==='ur')?'baseWithoutOther':packType(pack);
    const canAdvanceUr=!starterCard&&variantPoolWeights({poolKey:slotPoolKey},4).length>0;
    advancePackPity(pityProgress,card.tier,canAdvanceUr,!starterCard,xpUnits);
  }
  save.dryNewArts=gotNewArt?0:Math.min(999,(save.dryNewArts||0)+1);
  save.urPity=pityProgress.urPity;
  save.draws++;
  trophyDay(date);
  trophyOnPack(pack,people,date);
  pityAfterPack(people);
  for(const [tier,xpUnits] of slotXps)gainExpUnits(xpUnits,tier);
  save.reveal={cards:results,index:0,seal,unsealed:false};
  if(--save.packs[pack]===0){
    delete save.packs[pack];
    save.currentPack=ownedPacks()[0]??'base:1';
    limitFirstSupplyWait(now);
  }
  return people;
}

function settlePackBatch(count=1,now=Date.now()){
  const pack=save.currentPack;
  const available=save.packs[pack]??0;
  if(packCards(pack)!==1||available<1)return null;
  const total=Math.max(1,Math.min(5,Math.floor(count),available));
  const allPeople=[],allResults=[];
  for(let i=0;i<total;i++){
    if(i>0)save.currentPack=pack;
    const people=settlePack(now);
    allPeople.push(...people);
    allResults.push(...save.reveal.cards);
  }
  save.reveal={cards:allResults,index:0,seal:0,unsealed:false};
  return allPeople;
}

function settleChest(){
  const packs=[];
  const rewards=Math.min(24,save.chests);
  for(let i=0;i<rewards;i++)packs.push(rewardChestPack());
  save.chests-=rewards;
  for(const key of packs)save.packs[key]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[key]??0)+1);
  return packs;
}

function settleTrophies(quiet=false,shownLevel=levelShown.lv){
  const states=trophyStates(shownLevel), awards=[];
  for(const state of states){
    const {track,reached}=state,seen=save.trophy.seen[track.id]??0;
    if(reached<=seen)continue;
    save.trophy.seen[track.id]=reached;
    const tiers=[];
    let upgraded=false;
    if(!quiet){
      for(let step=seen;step<reached;step++){
        const tier=stepGrade(track,step),before=save.level.lv;
        gainExpUnits(TROPHY_XP[tier]??1,tier);
        upgraded||=save.level.lv>before;
        tiers.push(tier);
      }
    }
    awards.push({track,level:reached-1,tiers,upgraded});
  }
  return {states,awards};
}

const SKY_WISH_SPECIAL_PACKS=[
  'missilis:1','elysion:1','tetra:1','pilgrim:1',
  'b1:1','b2:1','b3:1',
  'elementFire:1','elementWater:1','elementWind:1','elementElectronic:1','elementIron:1',
  'attacker:1','defender:1','supporter:1',
  'bunny:1','swimsuit:1',
];
function characterGroupCollectionStats(albumGroup){
  if(!albumGroup||typeof albumGroup!=='string')return {ownedArts:0,totalArts:0,ownedFoils:0,totalFoils:0,ratio:0};
  const arts=NIKKE_ARTWORKS.filter(art=>art.albumGroup===albumGroup&&!art.row?.isIllustration&&!isLockedArtwork(art));
  if(!arts.length)return {ownedArts:0,totalArts:0,ownedFoils:0,totalFoils:0,ratio:0};
  const ownedByArt=new Map();
  for(const key of save.keys){
    const card=loadCollectedPerson(key);
    if(!card)continue;
    let set=ownedByArt.get(card.artworkId);
    if(!set){set=new Set();ownedByArt.set(card.artworkId,set);}
    set.add(card.finishCode);
  }
  let ownedArts=0,ownedFoils=0,totalFoils=0;
  for(const art of arts){
    if(art.retired&&!art.file&&!ownedByArt.has(art.id))continue;
    const owned=ownedByArt.get(art.id);
    if(owned?.size)ownedArts++;
    const slots=new Set(art.allowedFinishes||[]);
    if(owned)for(const code of owned)slots.add(code);
    totalFoils+=slots.size;
    if(owned)ownedFoils+=owned.size;
  }
  const ratio=totalFoils>0?clamp(ownedFoils/totalFoils,0,1):0;
  return {ownedArts,totalArts:arts.length,ownedFoils,totalFoils,ratio};
}
function castleWindowVoucherReward(ratio){
  return clamp(Math.max(1,Math.ceil(ratio*10)),1,10);
}
function claimSkyWishPack(){
  const pool=Math.random()<.5?SKY_WISH_SPECIAL_PACKS.filter(validPackKey):[];
  const packKey=pool.length?pool[Math.floor(Math.random()*pool.length)]:'base:1';
  if((save.packs[packKey]??0)>=Number.MAX_SAFE_INTEGER)return {result:'full'};
  const saved=commitSave(()=>{
    save.packs[packKey]=(save.packs[packKey]??0)+1;
    if(!save.packs[save.currentPack])save.currentPack=packKey;
  });
  return saved?{result:'claimed',packKey}:{result:'storage'};
}
const APPLE_TREE_MILESTONES=[10,30,50,100,150];
function shakeAppleTree(){
  let count=0,milestone=0,vouchers=0,packKey='';
  const saved=commitSave(()=>{
    if(!save.trophy||typeof save.trophy!=='object')save.trophy={seen:{},n:{},kinds:[],day:''};
    save.trophy.n??={};
    save.trophy.seen??={};
    save.commsSeen??=[];
    const prev=counter(save.trophy.n.appleTree);
    count=Math.min(999999,prev+1);
    save.trophy.n.appleTree=count;
    for(const m of APPLE_TREE_MILESTONES){
      const commId=`apple_${m}`;
      if(count>=m&&!save.commsSeen.includes(commId)){
        save.commsSeen.push(commId);
        milestone=m;
        vouchers=m===150?0:1;
        if(vouchers)creditCurrency(vouchers);
        if(m===150){
          packKey='ur:1';
          save.packs[packKey]=Math.min(Number.MAX_SAFE_INTEGER,(save.packs[packKey]??0)+1);
        }
        break;
      }
    }
  });
  return saved?{result:'ok',count,milestone,vouchers,packKey}:{result:'storage'};
}
function claimCastleWindowGift(albumGroup){
  const stats=characterGroupCollectionStats(albumGroup);
  if(stats.ownedArts<1)return {result:'unowned'};
  const vouchers=castleWindowVoucherReward(stats.ratio);
  const pct=Math.max(1,Math.round(stats.ratio*100));
  const saved=commitSave(()=>{creditCurrency(vouchers);});
  return saved?{result:'claimed',vouchers,pct,albumGroup}:{result:'storage'};
}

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
/* ---------- languages: the game is written in Chinese and translated where it is shown ----------
   Every text node and label is passed through tr() as it appears: exact phrases first, then patterns
   (numbers, 「国家 · 时期」 lines, trophy goals), each captured piece translated in turn. */
const LANGS=[['zh','简体中文'],['zh-Hant','繁體中文'],['ja','日本語'],['ko','한국어'],['en','English']];
const I18N={}; // lang -> {words:{zh:text}, pats:{id:template}}
// patterns: id, regex over the Chinese text. $1.. in a language's template are filled with the (translated) captures.
const I18N_PATS=[
  ['lv',/^([\d,]+) 级$/],
  ['lvSplash',/^([\d,]+)级$/],
  ['cards',/^([\d,]+)张$/],
  ['times',/^([\d,]+) ?次$/],
  ['countX',/^×([\d,]+)$/],
  ['collected',/^已收录 ([\d,]+) \/ ([\d,]+) 张卡面$/],
  ['collectedGroups',/^已收录 ([\d,]+) \/ ([\d,]+) 个图鉴$/],
  ['collectedFoils',/^已收录 ([\d,]+) \/ ([\d,]+) 款闪箔$/],
  ['shelfReset',/^货架重置$/],
  ['goldLv',/^([\d,]+)级可免费领取$/],
  ['g_open',/^开启 ([\d,]+) 包$/],
  ['g_cards',/^拥有 ([\d,]+) 张卡$/],
  ['g_level',/^升到 ([\d,]+) 级$/],
  ['g_tier',/^拥有 ([\d,]+) 张 (R|SR|SSR|UR)$/],
  ['g_rainbow',/^集齐 ([\d,]+) 种稀有度$/],
  ['g_kinds',/^开过 ([\d,]+) 种卡包$/],
  ['g_ten',/^开启 ([\d,]+) 个 5 张卡包$/],
  ['g_gold',/^开启 ([\d,]+) 个兔女郎、泳装或朝圣者包$/],
  ['g_blue',/^开启 ([\d,]+) 个企业、爆裂、属性或职业包$/],
  ['g_classPacks',/^开启 ([\d,]+) 个职业包$/],
  ['g_nikkeRoles',/^收集 ([\d,]+) 种职业的妮姬$/],
  ['g_nikkeElements',/^收集 ([\d,]+) 种属性的妮姬$/],
  ['g_nikkeElementsEach',/^收集 5 种属性的妮姬各 ([\d,]+) 名$/],
  ['g_twin',/^([\d,]+) 次在一包里开出 2 张以上 SR$/],
  ['g_hot',/^连续 ([\d,]+) 包都开出 R 以上$/],
  ['g_dry',/^连续 ([\d,]+) 包只开出 N$/],
  ['g_night',/^在凌晨 0–5 点开启 ([\d,]+) 包$/],
  ['g_dawn',/^在清晨 5–8 点开启 ([\d,]+) 包$/],
  ['g_streak',/^连续 ([\d,]+) 天开包$/],
  ['g_market',/^在商店购买 ([\d,]+) 件商品$/],
  ['g_fav',/^收藏 ([\d,]+) 张卡$/],
  ['g_tetraAll',/^集齐泰特拉全部 ([\d,]+) 位角色（各1张即可）$/],
  ['g_hiddenCeos',/^获得 ([\d,]+) 位企业CEO（舒恩、马士丁、英格丽）$/],
  ['g_total',/^获得 ([\d,]+) 个奖杯$/],
  ['expGain',/^(.+) exp\+([\d,]+)$/],
  ['packN',/^(.+包) ([\d,]+)张$/],
  ['pack',/^(.+)包$/],
];
let LANG='zh';
const LANG_KEY=privateReview?'ark-card-archive-review-lang':'archive-lang';
function langReady(code){return code==='zh'||!!I18N[code]?.ready;}
function detectLang(){
  const supported=code=>LANGS.some(([available])=>available===code)&&langReady(code);
  try{
    const saved=localStorage.getItem(LANG_KEY);
    if(supported(saved))return saved;
  }catch{}
  if(privateReview)return 'en';
  const preferred=navigator.languages?.length?navigator.languages:[navigator.language];
  for(const locale of preferred){
    if(!locale)continue;
    const [base,variant]=locale.toLowerCase().split(/[-_]/);
    const code=base==='zh'&&['hant','tw','hk','mo'].includes(variant)?'zh-Hant':base;
    if(supported(code))return code;
  }
  return 'en';
}
const HAN=/[一-鿿]/;
function trIn(lang,s){
  const pack=I18N[lang];if(!pack)return null;
  const hit=pack.words[s];if(hit!==undefined)return hit;
  for(const [id,re] of I18N_PATS){
    const m=s.match(re);if(!m)continue;
    const tpl=pack.pats[id];if(tpl===undefined)continue;
    const num=x=>/^\d{1,3}(,\d{3})+$/.test(x)?Number(x.replace(/,/g,'')).toLocaleString(lang==='zh-Hant'?'zh':lang):x; // grouped numbers follow the language
    return typeof tpl==='function'?tpl(...m.slice(1).map(x=>x===undefined?x:HAN.test(x)?tr(x,lang):(/^[\d,]+$/.test(x)?x.replace(/,/g,''):x))):tpl.replace(/\$(\d)/g,(_,i)=>{const x=m[i]??'';return HAN.test(x)?tr(x,lang):num(x);});
  }
  if(s.includes(' · ')){const parts=s.split(' · ').map(p=>tr(p,lang));return parts.join(' · ');}
  return null;
}
// translate one piece of Chinese text into the current language (English, then the original, when a phrase is missing)
function tr(s,lang=LANG){
  if(lang==='zh'||!s||!HAN.test(s))return s;
  if(lang==='zh-Hant')return I18N[lang].words[s]??toHant(s);
  const t=s.trim();if(!t)return s;
  let out=trIn(lang,t)??(lang!=='en'?trIn('en',t):null);
  if(out===null)return s;
  const post=I18N[lang]?.post;if(post)out=post(out);
  return t===s?out:s.replace(t,out);
}
// ---- the page: every text node and label goes through tr() as it appears ----
const I18N_ATTRS=['aria-label','title','placeholder','alt'];
const i18nSrc=new WeakMap();
function trNode(node){
  if(node.nodeType===3){
    if(node.parentElement?.closest('[data-localized-name]'))return;
    const v=node.nodeValue,known=i18nSrc.get(node);
    if(known&&v===known.out)return;
    const src=known&&v===known.out?known.src:v;
    if(!HAN.test(src)&&!known){return;}
    const out=tr(src);i18nSrc.set(node,{src,out});
    if(out!==v)node.nodeValue=out;
  }else if(node.nodeType===1){
    if(node.closest('script,style,[data-localized-name]'))return;
    for(const a of I18N_ATTRS){
      const v=node.getAttribute(a);if(!v)continue;
      const key='__i18n_'+a,known=node[key];
      if(known&&v===known.out)continue;
      if(!HAN.test(v))continue;
      const out=tr(v);node[key]={src:v,out};if(out!==v)node.setAttribute(a,out);
    }
    const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,I18N_SKIP);let n=w.nextNode();
    while(n){if(n.nodeType===3)trNode(n);else if(n!==node)for(const a of I18N_ATTRS)if(n.hasAttribute(a))trAttrs(n);n=w.nextNode();}
  }
}
function trAttrs(el){
  if(el.closest('[data-localized-name]'))return;
  for(const a of I18N_ATTRS){
    const v=el.getAttribute(a);if(!v)continue;
    const key='__i18n_'+a,known=el[key];
    if(known&&v===known.out)continue;
    if(!HAN.test(v))continue;
    const out=tr(v);el[key]={src:v,out};if(out!==v)el.setAttribute(a,out);
  }
}
// the game's own <script> text is never page text: skipping it saves converting megabytes on a language change
const I18N_SKIP={acceptNode:n=>n.nodeName==='SCRIPT'||n.nodeName==='STYLE'||n.hasAttribute?.('data-localized-name')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT};
let i18nObserver=null;
function i18nWatch(){
  i18nObserver?.disconnect();
  if(LANG==='zh')return;
  trNode(document.body);
  i18nObserver=new MutationObserver(list=>{
    for(const m of list){
      if(m.type==='characterData')trNode(m.target);
      else if(m.type==='attributes')trAttrs(m.target);
      else for(const n of m.addedNodes)if(n.nodeType===3||n.nodeType===1&&!n.closest?.('script,style'))trNode(n);
    }
  });
  i18nObserver.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:I18N_ATTRS});
}
// put every node back to its Chinese source, then translate again (used when the language changes)
function i18nRestore(){
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,I18N_SKIP);let n=w.currentNode;
  while(n){
    if(n.nodeType===3){const k=i18nSrc.get(n);if(k&&n.nodeValue===k.out)n.nodeValue=k.src;i18nSrc.delete(n);}
    else for(const a of I18N_ATTRS){const k=n['__i18n_'+a];if(k&&n.getAttribute(a)===k.out)n.setAttribute(a,k.src);delete n['__i18n_'+a];}
    n=w.nextNode();
  }
}
function setLang(code,save=true){
  i18nObserver?.disconnect();i18nRestore();
  LANG=code;document.documentElement.lang=code;
  byId('gameTitle').textContent=tr('皇冠王国典藏卡');
  document.title=tr('皇冠王国典藏卡');
  if(save)try{localStorage.setItem(LANG_KEY,code);}catch{}
  i18nWatch();
  document.dispatchEvent(new Event('langchange'));
}
const LANG_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="3.5" width="12" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.6 12.6 8.5 6.3l2.9 6.3M6.6 10.5h3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="9.5" y="8.5" width="12" height="12" rx="3" fill="var(--bg-1,#181422)" stroke="currentColor" stroke-width="1.5"/><text x="15.5" y="18.3" text-anchor="middle" font-size="8.6" font-weight="700" fill="currentColor" font-family="system-ui,sans-serif">文</text></svg>';

I18N.en={ready:true,words:{
  '皇冠王国典藏卡':'Crown Kingdom Collection',
  '开启卡包':'Open pack',
  '库存':'In stock',
  '开包结果':'Pack result',
  '音效':'Sound',
  '查看卡背':'View card back',
  '查看卡面':'View card front',
  '稀有度':'Rarity',
  '暂无卡图':'Artwork unavailable',
  '全息闪箔':'Holographic',
  '斜碎':'Diagonal Shard',
  '闪粉全息':'Glitter foil',
  '星河闪箔':'Cosmos foil',
  '彩虹秘藏':'Rainbow foil',
  '当前等级的单张基础权重':'Base rates per card at your current level',
  '普通包的新存档首张固定为 N；兔女郎、泳装和朝圣者包的最后一抽保证对应主题且原始稀有度为 SR 或以上。新手 R 和 SR 加成、30 级起可循环 UR 保底会调整实抽概率。包内升级后，下一张使用新等级的权重。':'In a new save, the first card in a standard pack is always N. Bunny, swimsuit, and Pilgrim packs guarantee SR or higher on the final card. Beginner boosts and repeatable UR pity from Lv.30 adjust actual odds. Cards after a level-up use the new level’s rates.',
  '普通混合池中，每名朝圣者的权重是其他角色的四分之一。朝圣者包的每一抽都从朝圣者中等权抽选，末张稀有度至少为 SR。':'Each Pilgrim has one quarter the weight of another character in a mixed pool. Every card in a Pilgrim pack is equally selected from Pilgrims, and the final card is SR or higher.',
  '兔女郎、泳装与朝圣者包全卡位均出自对应主题卡面池，其中朝圣者包的末张稀有度至少为 SR。':'Bunny, swimsuit, and Pilgrim packs draw every card from their theme pools; a Pilgrim pack’s final card is SR or higher.',
  '其他包不设 SR 或 SSR 保底，卡池为「特殊」类卡面与插画。':'Other Packs have no SR or SSR guarantee; their pool holds Special-type artworks and illustrations.',
  '图鉴':'Collection',
  '奖杯':'Trophies',
  '市场':'Market',
  '已开启':'Opened',
  '包':'packs',
  '返回':'Back',
  '返回开包':'Back to packs',
  '返回图鉴':'Collection',
  '下一包':'Next pack',
  '下一张':'Next card',
  '全部':'All',
  '已收藏':'Favorites',
  '收藏':'Favorite',
  '取消收藏':'Unfavorite',
  '升级':'Level up',
  '游戏菜单':'Game menu',
  '关闭音效':'Sound off',
  '开启音效':'Sound on',
  '抽卡几率':'Drop rates',
  '太棒了！':'Awesome!',
  '点击开包，或向右拖动封口':'Tap to open, or drag the seal right',
  '普通包':'Standard Pack',
  '其他包':'Other Pack',
  '其他':'Other',
  '米西利斯包':'Missilis Pack',
  '极乐净土包':'Elysion Pack',
  '泰特拉包':'Tetra Line Pack',
  '朝圣者包':'Pilgrim Pack',
  'B1角色包':'Burst I Pack',
  'B2角色包':'Burst II Pack',
  'B3角色包':'Burst III Pack',
  '火属性包':'Fire Pack',
  '水属性包':'Water Pack',
  '风属性包':'Wind Pack',
  '电属性包':'Electricity Pack',
  '铁属性包':'Iron Pack',
  '兔女郎包':'Bunny Pack',
  '泳装包':'Swimsuit Pack',
  '大包装':'Big Pack',
  '主题收藏':'Theme Collector',
  '分类收藏':'Pack Collector',
  '卡包包含 1、3、5 张卡片。点击卡包，或向右拖动封口即可撕开。':'Packs contain 1, 3, or 5 cards. Tap a pack or drag its seal to the right to tear it open.',
  '我的卡包':'My packs',
  '入口':'Menu',
  '收藏档案':'Collection',
  '翻页':'Pages',
  '上一页':'Previous page',
  '下一页':'Next page',
  '免费领取':'Free',
  '已领取':'Claimed',
  '领取':'Claim',
  '确认领取':'Claim',
  '粘贴代码':'Paste code',
  '开包说明':'How to open',
  '无':'None',
  '女':'Female',
  '普通卡':'Common card',
  '稀有卡':'Rare card',
  '超稀有卡':'Super-rare card',
  'SSR卡':'SSR card',
  'UR卡':'UR card',
  '等级':'Level',
  '语言':'Language',
  '级':'Lv',
  '货架重置':'Shelf resets',
  '· 当前浏览器未能保存进度':'· this browser could not save progress',
  '基础':'Basic',
  '稀有':'Rare',
  '超稀有':'Super Rare',
  '开包':'Opener',
  '全家福':'Full House',
  '尝鲜':'Taster',
  '双喜':'Double Luck',
  '欧气':'Hot Streak',
  '非酋':'Cold Streak',
  '夜猫子':'Night Owl',
  '早起':'Early Bird',
  '常来':'Regular',
  '常客':'Shopper',
  '心头好':'Favorites',
},pats:{
  lv:'Lv $1',
  lvSplash:'Lv $1',
  cards:'$1 cards',
  times:'×$1',
  countX:'×$1',
  packN:'$1 · $2 cards',
  pack:'$1 Pack',
  collected:'$1 / $2 artworks collected',
  collectedGroups:'$1 / $2 album entries collected',
  collectedFoils:'$1 / $2 foils collected',
  shelfReset:'Shelf resets',
  g_open:'Open $1 packs',
  g_cards:'Own $1 cards',
  g_level:'Reach level $1',
  g_tier:'Own $1 $2 cards',
  g_rainbow:'Collect all $1 rarities',
  g_kinds:'Open $1 kinds of packs',
  g_ten:'Open $1 five-card packs',
  g_gold:'Open $1 bunny, swimsuit, or Pilgrim packs',
  g_blue:'Open $1 manufacturer, burst, element, or role packs',
  g_classPacks:'Open $1 role packs',
  g_nikkeRoles:'Collect Nikkes from $1 roles',
  g_nikkeElements:'Collect Nikkes from $1 elements',
  g_nikkeElementsEach:'Collect $1 Nikkes of each of the 5 elements',
  g_twin:'2+ SR in one pack, $1 times',
  g_hot:'R or better in $1 packs in a row',
  g_dry:'Only N in $1 packs in a row',
  g_night:'Open $1 packs between 0 and 5 am',
  g_dawn:'Open $1 packs between 5 and 8 am',
  g_streak:'Open packs $1 days in a row',
  g_market:'Buy $1 items in the Shop',
  g_fav:'Favorite $1 cards',
  g_tetraAll:'Collect all $1 Tetra Nikkes (1 copy each)',
  g_hiddenCeos:'Obtain all $1 Corporate CEOs (Syuen, Mustang, Ingrid)',
  g_total:'Earn $1 trophies',
  expGain:'$1 exp+$2',
}};

// singular after a lone 1: "1 card", "1 pack"
I18N.en.post=s=>s.replace(/(^|[^\d.,])1 (card|pack|time|friend|trophie|level)s\b/g,(m,a,w)=>a+'1 '+(w==='trophie'?'trophy':w)).replace(/(^|[^\d.,])1 people\b/g,(m,a)=>a+'1 person');



// Traditional Chinese: converted from the Simplified text as it is shown.
const S2T={"专": "專", "业": "業", "东": "東", "丝": "絲", "丢": "丟", "两": "兩", "个": "個", "临": "臨", "为": "為", "丽": "麗", "义": "義", "乌": "烏", "乐": "樂", "乔": "喬", "习": "習", "乡": "鄉", "书": "書", "买": "買", "乱": "亂", "争": "爭", "亏": "虧", "亚": "亞", "产": "產", "亩": "畝", "亲": "親", "亿": "億", "从": "從", "仑": "侖", "仓": "倉", "仪": "儀", "们": "們", "众": "眾", "会": "會", "伟": "偉", "传": "傳", "伤": "傷", "伦": "倫", "侬": "儂", "债": "債", "储": "儲", "兰": "蘭", "关": "關", "兴": "興", "兹": "茲", "养": "養", "内": "內", "冈": "岡", "册": "冊", "写": "寫", "军": "軍", "农": "農", "冯": "馮", "冲": "衝", "决": "決", "况": "況", "净": "淨", "凑": "湊", "凤": "鳳", "凯": "凱", "击": "擊", "刘": "劉", "则": "則", "刚": "剛", "创": "創", "别": "別", "剂": "劑", "剑": "劍", "剧": "劇", "办": "辦", "务": "務", "动": "動", "劳": "勞", "势": "勢", "勋": "勳", "匀": "勻", "区": "區", "医": "醫", "华": "華", "协": "協", "单": "單", "卖": "賣", "卢": "盧", "卤": "滷", "卧": "臥", "卫": "衛", "却": "卻", "历": "歷", "厉": "厲", "压": "壓", "厨": "廚", "参": "參", "双": "雙", "发": "發", "变": "變", "叙": "敘", "叶": "葉", "号": "號", "吕": "呂", "启": "啟", "吴": "吳", "员": "員", "咙": "嚨", "响": "響", "团": "團", "园": "園", "围": "圍", "国": "國", "图": "圖", "圆": "圓", "场": "場", "块": "塊", "坚": "堅", "坟": "墳", "堕": "墮", "墙": "牆", "壮": "壯", "声": "聲", "壳": "殼", "处": "處", "备": "備", "够": "夠", "头": "頭", "奖": "獎", "奥": "奧", "妈": "媽", "姗": "姍", "娄": "婁", "娅": "婭", "娴": "嫻", "婴": "嬰", "孙": "孫", "学": "學", "宝": "寶", "实": "實", "审": "審", "宪": "憲", "宫": "宮", "宽": "寬", "宾": "賓", "对": "對", "寻": "尋", "导": "導", "寿": "壽", "将": "將", "尔": "爾", "尝": "嘗", "尧": "堯", "尽": "盡", "属": "屬", "岁": "歲", "岚": "嵐", "岛": "島", "帅": "帥", "师": "師", "带": "帶", "帮": "幫", "广": "廣", "庆": "慶", "库": "庫", "应": "應", "庞": "龐", "废": "廢", "开": "開", "弃": "棄", "张": "張", "弥": "彌", "弹": "彈", "强": "強", "归": "歸", "当": "當", "录": "錄", "彦": "彥", "彻": "徹", "径": "徑", "忆": "憶", "态": "態", "总": "總", "恒": "恆", "恺": "愷", "悦": "悅", "惯": "慣", "戏": "戲", "战": "戰", "户": "戶", "执": "執", "扩": "擴", "扬": "揚", "抢": "搶", "护": "護", "担": "擔", "拥": "擁", "择": "擇", "挝": "撾", "挡": "擋", "挣": "掙", "挤": "擠", "挥": "揮", "捞": "撈", "损": "損", "捡": "撿", "换": "換", "掷": "擲", "摄": "攝", "摊": "攤", "撑": "撐", "攒": "攢", "数": "數", "斋": "齋", "断": "斷", "无": "無", "旧": "舊", "时": "時", "显": "顯", "晋": "晉", "晓": "曉", "晕": "暈", "暂": "暫", "术": "術", "杂": "雜", "权": "權", "条": "條", "来": "來", "杨": "楊", "枣": "棗", "标": "標", "栋": "棟", "树": "樹", "样": "樣", "档": "檔", "桥": "橋", "桨": "槳", "梦": "夢", "检": "檢", "楼": "樓", "榄": "欖", "榈": "櫚", "橱": "櫥", "欢": "歡", "欧": "歐", "毕": "畢", "汇": "匯", "汉": "漢", "汤": "湯", "沟": "溝", "没": "沒", "沧": "滄", "泽": "澤", "浅": "淺", "浆": "漿", "浇": "澆", "测": "測", "济": "濟", "浏": "瀏", "浓": "濃", "涧": "澗", "涨": "漲", "渊": "淵", "渐": "漸", "渔": "漁", "温": "溫", "湾": "灣", "湿": "濕", "满": "滿", "滩": "灘", "澜": "瀾", "灯": "燈", "灵": "靈", "炉": "爐", "点": "點", "炼": "煉", "烦": "煩", "烧": "燒", "烨": "燁", "热": "熱", "焕": "煥", "爱": "愛", "爷": "爺", "牵": "牽", "状": "狀", "犹": "猶", "独": "獨", "狱": "獄", "猎": "獵", "猫": "貓", "献": "獻", "玛": "瑪", "环": "環", "现": "現", "琼": "瓊", "瑶": "瑤", "电": "電", "画": "畫", "畅": "暢", "疯": "瘋", "盐": "鹽", "监": "監", "盖": "蓋", "着": "著", "矿": "礦", "码": "碼", "砖": "磚", "础": "礎", "礼": "禮", "禄": "祿", "禅": "禪", "积": "積", "稣": "穌", "稳": "穩", "窍": "竅", "窑": "窯", "窝": "窩", "竞": "競", "笃": "篤", "笔": "筆", "筹": "籌", "简": "簡", "篮": "籃", "类": "類", "粮": "糧", "紧": "緊", "纠": "糾", "红": "紅", "纤": "纖", "约": "約", "级": "級", "纪": "紀", "纫": "紉", "纬": "緯", "纱": "紗", "纳": "納", "纵": "縱", "纷": "紛", "纸": "紙", "纹": "紋", "纺": "紡", "纽": "紐", "线": "線", "练": "練", "组": "組", "细": "細", "织": "織", "终": "終", "绍": "紹", "经": "經", "结": "結", "绘": "繪", "给": "給", "络": "絡", "统": "統", "绢": "絹", "绣": "繡", "继": "繼", "绪": "緒", "绫": "綾", "续": "續", "绮": "綺", "绳": "繩", "维": "維", "绿": "綠", "缅": "緬", "缓": "緩", "编": "編", "缘": "緣", "缝": "縫", "缪": "繆", "罗": "羅", "聂": "聶", "职": "職", "联": "聯", "聪": "聰", "胆": "膽", "脑": "腦", "脚": "腳", "脱": "脫", "腾": "騰", "艺": "藝", "节": "節", "芦": "蘆", "苇": "葦", "苍": "蒼", "苏": "蘇", "荣": "榮", "荫": "蔭", "药": "藥", "莱": "萊", "莲": "蓮", "获": "獲", "萝": "蘿", "营": "營", "萧": "蕭", "萨": "薩", "蒋": "蔣", "蓝": "藍", "虚": "虛", "衔": "銜", "补": "補", "衬": "襯", "装": "裝", "见": "見", "观": "觀", "规": "規", "视": "視", "览": "覽", "觉": "覺", "誉": "譽", "计": "計", "认": "認", "让": "讓", "训": "訓", "议": "議", "记": "記", "讲": "講", "讷": "訥", "许": "許", "论": "論", "设": "設", "访": "訪", "证": "證", "诃": "訶", "识": "識", "诉": "訴", "诊": "診", "词": "詞", "译": "譯", "试": "試", "诗": "詩", "诚": "誠", "话": "話", "询": "詢", "该": "該", "详": "詳", "语": "語", "误": "誤", "说": "說", "请": "請", "诸": "諸", "诺": "諾", "读": "讀", "课": "課", "谁": "誰", "调": "調", "谅": "諒", "谈": "談", "谋": "謀", "谐": "諧", "谔": "諤", "谟": "謨", "谢": "謝", "谦": "謙", "谭": "譚", "谱": "譜", "贝": "貝", "贞": "貞", "负": "負", "贡": "貢", "财": "財", "贤": "賢", "败": "敗", "账": "賬", "货": "貨", "质": "質", "贩": "販", "贯": "貫", "贴": "貼", "贵": "貴", "贸": "貿", "费": "費", "贺": "賀", "贽": "贄", "贾": "賈", "资": "資", "赋": "賦", "赖": "賴", "赚": "賺", "赛": "賽", "赞": "讚", "赢": "贏", "赵": "趙", "踪": "蹤", "车": "車", "轨": "軌", "轩": "軒", "转": "轉", "轮": "輪", "软": "軟", "轻": "輕", "轼": "軾", "载": "載", "辅": "輔", "辆": "輛", "辈": "輩", "辉": "輝", "辑": "輯", "输": "輸", "辩": "辯", "边": "邊", "辽": "遼", "达": "達", "迁": "遷", "过": "過", "迈": "邁", "运": "運", "还": "還", "这": "這", "进": "進", "远": "遠", "连": "連", "迟": "遲", "迹": "跡", "选": "選", "逊": "遜", "递": "遞", "逻": "邏", "遗": "遺", "邓": "鄧", "邮": "郵", "邻": "鄰", "郑": "鄭", "酿": "釀", "释": "釋", "鉴": "鑑", "銮": "鑾", "针": "針", "钓": "釣", "钟": "鐘", "钦": "欽", "钰": "鈺", "钱": "錢", "钵": "缽", "铁": "鐵", "铃": "鈴", "铉": "鉉", "铎": "鐸", "铜": "銅", "铭": "銘", "银": "銀", "铸": "鑄", "铺": "鋪", "链": "鏈", "铿": "鏗", "销": "銷", "锐": "銳", "错": "錯", "锡": "錫", "锤": "錘", "锦": "錦", "锻": "鍛", "镀": "鍍", "镇": "鎮", "镜": "鏡", "镰": "鐮", "长": "長", "门": "門", "闪": "閃", "闭": "閉", "问": "問", "间": "間", "闵": "閔", "闷": "悶", "闹": "鬧", "闻": "聞", "阁": "閣", "阇": "闍", "阎": "閻", "阔": "闊", "队": "隊", "阳": "陽", "阵": "陣", "阶": "階", "际": "際", "陆": "陸", "陈": "陳", "险": "險", "随": "隨", "难": "難", "雾": "霧", "静": "靜", "韦": "韋", "韧": "韌", "韩": "韓", "韵": "韻", "页": "頁", "顶": "頂", "项": "項", "顺": "順", "顾": "顧", "顿": "頓", "颂": "頌", "预": "預", "领": "領", "颇": "頗", "颐": "頤", "频": "頻", "颖": "穎", "题": "題", "颜": "顏", "额": "額", "颠": "顛", "颢": "顥", "风": "風", "飞": "飛", "饭": "飯", "饰": "飾", "饱": "飽", "饲": "飼", "饵": "餌", "饼": "餅", "饿": "餓", "馈": "饋", "马": "馬", "驭": "馭", "驮": "馱", "驱": "驅", "驳": "駁", "驶": "駛", "驼": "駝", "驾": "駕", "驿": "驛", "验": "驗", "骏": "駿", "骑": "騎", "骞": "騫", "骠": "驃", "骤": "驟", "骧": "驤", "鱼": "魚", "鲁": "魯", "鲍": "鮑", "鲜": "鮮", "鸟": "鳥", "鸠": "鳩", "鸾": "鸞", "鸿": "鴻", "鹤": "鶴", "鹭": "鷺", "鹰": "鷹", "麦": "麥", "黄": "黃", "齐": "齊", "龄": "齡", "龙": "龍", "龚": "龔", "并": "並", "杰": "傑", "确": "確", "庄": "莊", "丰": "豐", "几": "幾", "么": "麼", "于": "於", "后": "後", "复": "復", "网": "網", "体": "體", "虫": "蟲", "宁": "寧", "价": "價", "坏": "壞", "筑": "築", "佣": "傭", "适": "適", "云": "雲", "扑": "撲", "与": "與", "优": "優", "儿": "兒", "厂": "廠", "听": "聽", "圣": "聖", "岭": "嶺", "异": "異", "怀": "懷", "愿": "願", "扰": "擾", "据": "據", "挂": "掛", "晒": "曬", "机": "機", "构": "構", "极": "極", "柜": "櫃", "气": "氣", "洁": "潔", "种": "種", "胜": "勝", "腊": "臘", "赶": "趕"};
const S2T_PHRASES={"头发": "頭髮", "白发": "白髮", "理发": "理髮", "发型": "髮型", "长发": "長髮", "发髻": "髮髻", "干净": "乾淨", "干活": "幹活", "干旱": "乾旱", "干粮": "乾糧", "干燥": "乾燥", "干部": "幹部", "能干": "能幹", "晒干": "曬乾", "干了": "幹了", "干的活": "幹的活", "干完": "幹完", "干重活": "幹重活", "关系": "關係", "联系": "聯繫", "轻松": "輕鬆", "放松": "放鬆", "其余": "其餘", "余下": "餘下", "业余": "業餘", "多余": "多餘", "剩余": "剩餘", "余生": "餘生", "稻谷": "稻穀", "谷物": "穀物", "谷仓": "穀倉", "五谷": "五穀", "谷场": "穀場", "晒谷": "曬穀", "制作": "製作", "制造": "製造", "制成": "製成", "缝制": "縫製", "制石": "製石", "制弓": "製弓", "制陶": "製陶", "制绳": "製繩", "制篮": "製籃", "制革": "製革", "准备": "準備", "标准": "標準", "周末": "週末", "采集": "採集", "采蜜": "採蜜", "采药": "採藥", "采摘": "採摘", "采果": "採果", "采石": "採石", "采到": "採到", "手表": "手錶", "特征": "特徵", "象征": "象徵", "舍不得": "捨不得", "精致": "精緻", "日历": "日曆", "历法": "曆法", "收获": "收穫", "皇后": "皇后", "太后": "太后", "王后": "王后", "后羿": "后羿", "天后": "天后", "影后": "影后", "战斗": "戰鬥", "奋斗": "奮鬥", "打斗": "打鬥", "斗争": "鬥爭", "恢复": "恢復", "复杂": "複雜", "重复": "重複", "回复": "回覆", "反复": "反覆", "面条": "麵條", "面包": "麵包", "面粉": "麵粉", "杂志": "雜誌", "胡子": "鬍子", "胡须": "鬍鬚", "游戏": "遊戲", "旅游": "旅遊", "游牧": "遊牧", "游历": "遊歷", "游客": "遊客", "周游": "周遊", "游荡": "遊蕩", "游玩": "遊玩", "游学": "遊學", "游侠": "遊俠", "一只": "一隻", "两只": "兩隻", "几只": "幾隻", "范围": "範圍", "示范": "示範", "模范": "模範", "规范": "規範", "伙伴": "夥伴", "伙计": "夥計", "老板": "老闆", "涂抹": "塗抹", "冲泡": "沖泡", "钟表": "鐘錶", "信息": "訊息", "视频": "影片", "网络": "網路", "质量": "品質", "默认": "預設", "屏幕": "螢幕", "软件": "軟體", "台风": "颱風", "尽管": "儘管", "尽量": "儘量", "秋千": "鞦韆", "松树": "松樹", "松林": "松林", "松鼠": "松鼠", "松子": "松子", "冬至": "冬至", "出租车": "計程車", "外卖": "外送", "网约车": "網約車", "快递": "快遞", "土豆": "馬鈴薯", "自行车": "腳踏車", "一干二净": "一乾二淨", "里程": "里程", "公里": "公里", "英里": "英里", "千里": "千里", "万里": "萬里", "邻里": "鄰里", "乡里": "鄉里", "计划": "計劃", "规划": "規劃", "策划": "策劃"};
const S2T_RE=new RegExp(Object.keys(S2T_PHRASES).sort((a,b)=>b.length-a.length).join('|')+'|(?<=[这那哪家心村城夜屋手梦眼地田水山林河院锅嘴怀肚脑队店厂园营库包箱袋镇宫寺庙子窑洞壶碗杯桶车船海湖池井泉巷街路房楼厅床柜窗门坑圈群这])里','g');
const s2tChars=s=>{let o='';for(const ch of s)o+=S2T[ch]??ch;return o;};
const S2T_CACHE=new Map();
function toHant(s){
  let out=S2T_CACHE.get(s);if(out!==undefined)return out;
  {
    out='';let last=0;
    for(const m of s.matchAll(S2T_RE)){out+=s2tChars(s.slice(last,m.index))+(m[0]==='里'?'裡':S2T_PHRASES[m[0]]);last=m.index+m[0].length;}
    out+=s2tChars(s.slice(last));
  }
  if(S2T_CACHE.size>20000)S2T_CACHE.clear();
  S2T_CACHE.set(s,out);return out;
}
I18N['zh-Hant']={ready:true,words:{
  '皇冠王国典藏卡':'皇冠王國典藏卡',
},pats:{

}};

// ja: generated by gen_lang.py
I18N['ja']={ready:true,words:{
  '皇冠王国典藏卡':'クラウン王国コレクション',
  "图鉴": "図鑑",
  "奖杯": "トロフィー",
  "市场": "マーケット",
  "已开启": "開封済み",
  "包": "パック",
  "返回": "戻る",
  "返回开包": "戻る",
  "返回图鉴": "図鑑へ",
  "下一包": "次のパック",
  "下一张": "次のカード",
  "全部": "すべて",
  "已收藏": "お気に入り",
  "收藏": "お気に入り",
  "取消收藏": "お気に入り解除",
  "升级": "レベルアップ",
  "游戏菜单": "ゲームメニュー",
  "关闭音效": "効果音オフ",
  "开启音效": "効果音オン",
  "抽卡几率": "排出率",
  "太棒了！": "最高！",
  "点击开包，或向右拖动封口": "タップで開封、または封を右へドラッグ",
  "我的卡包": "マイパック",
  "入口": "メニュー",
  "收藏档案": "図鑑",
  "翻页": "ページ",
  "上一页": "前のページ",
  "下一页": "次のページ",
  "免费领取": "無料で受取",
  "已领取": "受取済み",
  "领取": "受け取る",
  "确认领取": "受け取る",
  "粘贴代码": "コードを貼り付け",
  "开包说明": "開封のしかた",
  "无": "なし",
  "女": "女",
  "普通卡": "ノーマル",
  "稀有卡": "レア",
  "超稀有卡": "スーパーレア",
  "SSR卡": "SSR",
  "UR卡": "UR",
  "等级": "レベル",
  "语言": "言語",
  "级": "Lv",
  "货架重置": "棚のリセット",
  "· 当前浏览器未能保存进度": "・このブラウザでは進行を保存できません",
  "基础": "ベーシック",
  "稀有": "レア",
  "超稀有": "スーパーレア",
  "开包": "開封",
  "全家福": "大家族",
  "尝鲜": "お試し",
  "双喜": "ダブル",
  "欧气": "神引き",
  "非酋": "爆死",
  "夜猫子": "夜ふかし",
  "早起": "早起き",
  "常来": "常連",
  "常客": "お得意様",
  "心头好": "推し",
},pats:{
  lv:'Lv $1',
  lvSplash:'Lv $1',
  cards:'$1 枚',
  times:'×$1',
  countX:'×$1',
  packN:'$1・$2 枚',
  pack:'$1パック',
  collected:'カードイラスト $1 / $2 枚収録',
  collectedGroups:'図鑑 $1 / $2 件収録',
  collectedFoils:'箔加工 $1 / $2 種を収録',
  shelfReset:'棚のリセット',
  g_open:'$1 パック開封',
  g_cards:'カードを $1 枚所持',
  g_level:'Lv $1 に到達',
  g_tier:'$2 カードを $1 枚所持',
  g_rainbow:'$1 種類のレア度をそろえる',
  g_kinds:'$1 種類のパックを開封',
  g_ten:'5枚入りパックを $1 個開封',
  g_gold:'バニー、水着、ピルグリムパックを $1 個開封',
  g_blue:'メーカー、バースト、属性または職業パックを $1 個開封',
  g_classPacks:'職業パックを $1 個開封',
  g_nikkeRoles:'$1 種類のロールのニケを収集',
  g_nikkeElements:'$1 種類の属性ニケを収集',
  g_twin:'1パックでSR 2枚以上を $1 回',
  g_hot:'$1 パック連続でR以上',
  g_dry:'$1 パック連続でNのみ',
  g_night:'0〜5時に $1 パック開封',
  g_dawn:'5〜8時に $1 パック開封',
  g_streak:'$1 日連続で開封',
  g_market:'ショップで商品を $1 個購入',
  g_fav:'$1 枚をお気に入り',
  g_tetraAll:'テトラの全 $1 キャラを収集（各1枚で達成）',
  g_hiddenCeos:'$1 人の企業CEO（シュエン、マスタング、イングリッド）を入手',
  g_total:'トロフィーを $1 個獲得',
  expGain:'$1 exp+$2',
}};

// ko: generated by gen_lang.py
I18N['ko']={ready:true,words:{
  '皇冠王国典藏卡':'크라운 킹덤 컬렉션',
  "图鉴": "도감",
  "奖杯": "트로피",
  "市场": "마켓",
  "已开启": "개봉",
  "包": "팩",
  "返回": "뒤로",
  "返回开包": "뒤로",
  "返回图鉴": "도감으로",
  "下一包": "다음 팩",
  "下一张": "다음 카드",
  "全部": "전체",
  "已收藏": "즐겨찾기",
  "收藏": "즐겨찾기",
  "取消收藏": "즐겨찾기 해제",
  "升级": "레벨 업",
  "游戏菜单": "게임 메뉴",
  "关闭音效": "효과음 끄기",
  "开启音效": "효과음 켜기",
  "抽卡几率": "뽑기 확률",
  "太棒了！": "최고예요!",
  "点击开包，或向右拖动封口": "탭해서 개봉하거나 봉인을 오른쪽으로 드래그",
  "我的卡包": "내 카드팩",
  "入口": "메뉴",
  "收藏档案": "도감",
  "翻页": "페이지",
  "上一页": "이전 페이지",
  "下一页": "다음 페이지",
  "免费领取": "무료 받기",
  "已领取": "받음",
  "领取": "받기",
  "确认领取": "받기",
  "粘贴代码": "코드 붙여넣기",
  "开包说明": "개봉 방법",
  "无": "없음",
  "女": "여",
  "普通卡": "노멀",
  "稀有卡": "레어",
  "超稀有卡": "슈퍼레어",
  "SSR卡": "SSR",
  "UR卡": "UR",
  "等级": "레벨",
  "语言": "언어",
  "级": "Lv",
  "货架重置": "진열대 초기화",
  "· 当前浏览器未能保存进度": "· 이 브라우저에 진행 상황을 저장할 수 없어요",
  "基础": "베이직",
  "稀有": "레어",
  "超稀有": "슈퍼레어",
  "开包": "첫 개봉",
  "全家福": "대가족",
  "尝鲜": "맛보기",
  "双喜": "겹경사",
  "欧气": "금손",
  "非酋": "똥손",
  "夜猫子": "올빼미",
  "早起": "아침형",
  "常来": "단골",
  "常客": "VIP",
  "心头好": "최애",
},pats:{
  lv:'Lv $1',
  lvSplash:'Lv $1',
  cards:'$1장',
  times:'×$1',
  countX:'×$1',
  packN:'$1 · $2장',
  pack:'$1 팩',
  collected:'카드 일러스트 $1 / $2장 수록',
  collectedGroups:'도감 $1 / $2개 수록',
  collectedFoils:'포일 $1 / $2종 수록',
  shelfReset:'진열대 초기화',
  g_open:'팩 $1개 개봉',
  g_cards:'카드 $1장 보유',
  g_level:'Lv $1 달성',
  g_tier:'$2 카드 $1장 보유',
  g_rainbow:'희귀도 $1종 모으기',
  g_kinds:'팩 $1종 개봉',
  g_ten:'5장 팩 $1개 개봉',
  g_gold:'버니, 수영복 또는 필그림 팩 $1개 개봉',
  g_blue:'제조사, 버스트, 속성 또는 직업 팩 $1개 개봉',
  g_classPacks:'직업 팩 $1개 개봉',
  g_nikkeRoles:'$1가지 역할의 니케 수집',
  g_nikkeElements:'$1가지 속성의 니케 수집',
  g_twin:'한 팩에서 SR 2장 이상 $1회',
  g_hot:'$1팩 연속 R 이상',
  g_dry:'$1팩 연속 N만',
  g_night:'0~5시에 $1팩 개봉',
  g_dawn:'5~8시에 $1팩 개봉',
  g_streak:'$1일 연속 개봉',
  g_market:'상점에서 상품 $1개 구매',
  g_fav:'카드 $1장 즐겨찾기',
  g_tetraAll:'테트라 전체 $1명 캐릭터 수집(각 1장)',
  g_hiddenCeos:'기업 CEO $1명(슈엔, 머스탱, 잉그리드) 획득',
  g_total:'트로피 $1개 획득',
  expGain:'$1 exp+$2',
}};

// es: generated by gen_lang.py

// pt: generated by gen_lang.py

// fr: generated by gen_lang.py

// de: generated by gen_lang.py

// it: generated by gen_lang.py

// ru: generated by gen_lang.py

// ar: generated by gen_lang.py

// hi: generated by gen_lang.py

// id: generated by gen_lang.py

// tr: generated by gen_lang.py

// vi: generated by gen_lang.py

// th: generated by gen_lang.py

/* places, roles and a few labels found missing by a full sweep */
if(I18N["en"])Object.assign(I18N["en"].words,{
  "暂无收藏": "No favorites yet",
  "暂无卡片": "No cards yet",
  "宝箱": "Chest",
});
if(I18N["ja"])Object.assign(I18N["ja"].words,{
  "暂无收藏": "お気に入りはまだありません",
  "暂无卡片": "カードはまだありません",
  "宝箱": "宝箱",
});
if(I18N["ko"])Object.assign(I18N["ko"].words,{
  "暂无收藏": "즐겨찾기가 없습니다",
  "暂无卡片": "카드가 없습니다",
  "宝箱": "보물상자",
});

// small patterns added after the language files
if(I18N['en'])I18N['en'].pats.goldLv="Free at level $1";
if(I18N['ja'])I18N['ja'].pats.goldLv="レベル$1で無料";
if(I18N['ko'])I18N['ko'].pats.goldLv="$1레벨에 무료";

const albumAndOddsPhrases=[
  ['已收录','Collected','収録済み','수록 완료'],
  ['未收录','Missing','未収録','미수록'],
  ['尚未收录卡面','No artworks collected','収録済みカードがありません','수록된 카드가 없습니다'],
  ['暂无匹配卡面','No matching artworks','一致するカードがありません','일치하는 카드가 없습니다'],
  ['搜索卡面','Search artworks','カードを検索','카드 검색'],
  ['按收录状态筛选','Filter by collection status','収録状況で絞り込む','수록 상태별 필터'],
  ['按企业筛选','Filter by manufacturer','メーカーで絞り込む','제조사별 필터'],
  ['全部','All','すべて','전체'],
  ['特殊','Special','特殊','특수'],
  ['全部企业','All manufacturers','全メーカー','모든 제조사'],
  ['米西利斯','Missilis','ミシリス','미실리스'],
  ['极乐净土','Elysion','エリシオン','엘리시온'],
  ['泰特拉','Tetra','テトラ','테트라'],
  ['朝圣者','Pilgrim','ピルグリム','필그림'],
  ['插画','Illustrations','イラスト','일러스트'],
  ['未收录卡面','Undiscovered artwork','未収録のイラスト','미수록 일러스트'],
  ['等级常规概率','Standard odds at this level','現在レベルの通常確率','현재 레벨 기본 확률'],
  ['当前包首张','First card','最初の1枚','첫 카드'],
  ['当前包末张','Last card','最後の1枚','마지막 카드'],
  ['当前包概率按尚未开包计算，计入新手加成、首次 UR 保底和包内升级。兔女郎、泳装与朝圣者包的末张保证来自对应主题，且至少为 SR。',
    'Pack odds before opening include beginner bonuses, the first UR guarantee and level-ups within the pack. The last card in Bunny, Swimsuit and Pilgrim packs matches the theme and is SR or higher.',
    '開封前の確率には初心者ボーナス、初回UR天井、開封中のレベルアップが反映されます。バニー、スイムウェア、ピルグリムパックの最後の1枚はテーマに対応するSR以上のカードです。',
    '개봉 전 확률에는 초보자 보너스, 첫 UR 천장, 팩 내 레벨업이 반영됩니다. 바니, 수영복, 필그림 팩의 마지막 카드는 해당 테마의 SR 이상 카드입니다.'],
  ['表中为加上闪箔后的最终稀有度。I、II 类不加档，III 至 V 类依次加 1 至 3 档，最高为 UR。插画按加分前的基础稀有度进入卡池。',
    'The table shows final rarity with the foil bonus. Classes I and II add 0 tiers, and Classes III to V add 1 to 3 tiers, capped at UR. Illustration eligibility uses the base rarity.',
    '表には箔の加算後のレアリティが表示されます。I・IIは加算なし、III〜Vの箔で1〜3段階上がり、上限はURです。イラストの抽選対象は加算前のレアリティで決まります。',
    '표에는 포일 보너스가 반영된 최종 레어도가 표시됩니다. I·II 등급은 0단계, III~V 등급은 1~3단계를 더하며 상한은 UR입니다. 일러스트는 보너스 전 기본 레어도로 결정됩니다.'],
];
for(const [source,...labels] of albumAndOddsPhrases){
  ['en','ja','ko'].forEach((language,index)=>{I18N[language].words[source]=labels[index];});
}

const exchangeTerms=[
  ['商店','Shop','ショップ','상점','商店'],
  ['返回商店','Back to shop','ショップへ','상점으로','返回商店'],
  ['揭开卡片','Reveal card','カードをめくる','카드 공개','揭開卡片'],
  ['重复兑换','Duplicate exchange','重複交換','중복 교환','重複兌換'],
  ['兑换券余额','Voucher balance','交換券残高','교환권 잔액','兌換券餘額'],
  ['兑换券不足','Not enough vouchers','交換券が不足しています','교환권이 부족합니다','兌換券不足'],
  ['购买','Buy','購入','구매','購買'],
  ['购买成功','Purchased','購入しました','구매 완료','購買成功'],
  ['末张保底','Last card guarantee','最後の1枚の確定枠','마지막 카드 확정','末張保底'],
  ['保底升档至 SSR 的机会','Chance to upgrade the guarantee to SSR','確定枠がSSRに昇格する確率','확정 슬롯이 SSR로 상승할 확률','保底升檔至 SSR 的機會'],
  ['来自对应主题','From this theme','対象テーマから抽選','해당 테마에서 등장','來自對應主題'],
  ['可领取','Ready to claim','受け取り可能','수령 가능','可領取'],
  ['免费补给','Free supplies','無料補給','무료 보급','免費補給'],
  ['升级奖励','Level rewards','レベル報酬','레벨 보상','升級獎勵'],
  ['下次免费补给','Next free supplies','次回の無料補給','다음 무료 보급','下次免費補給'],
  ['免费卡包','Free packs','無料パック','무료 팩','免費卡包'],
  ['兑换货架','Voucher shop','引換ショップ','교환 상점','兌換貨架'],
  ['基础补给','Basic supplies','基本補給','기본 보급','基礎補給'],
  ['高级卡包','Premium pack','プレミアムパック','고급 팩','高級卡包'],
  ['领取成功','Claimed successfully','受け取りました','수령 완료','領取成功'],
  ['保存失败，请重试','Could not save. Try again.','保存できませんでした。もう一度お試しください。','저장에 실패했습니다. 다시 시도해 주세요.','儲存失敗，請重試'],
  ['每升一级可领取一个宝箱','Earn one chest per level','レベルが上がるたびに宝箱を1個獲得','레벨이 오를 때마다 상자 1개 획득','每升一級可領取一個寶箱'],
  ['其他包不设 SR 或 SSR 保底，实际可抽取的稀有度以当前概率表为准。',
    'Other Packs have no SR or SSR guarantee. The odds table shows the available rarities.',
    'その他パックにSR・SSR確定枠はありません。排出されるレアリティは確率表をご確認ください。',
    '기타 팩에는 SR 또는 SSR 확정이 없습니다. 획득 가능한 희귀도는 확률표를 확인하세요.',
    '其他包不設 SR 或 SSR 保底，實際可抽取的稀有度以當前機率表為準。'],
  ['暂无卡包','No packs available','開けられるパックがありません','보유 팩이 없습니다','暫無卡包'],
  ['免费补给可领取','Free supplies available','無料補給を受け取れます','무료 보급을 받을 수 있습니다','免費補給可領取'],
  ['平卡','Matte','ノーマル','노멀','平卡'],
  ['当前包概率计入新手加成、首次 UR 保底和包内升级。5 张包的末张从 SR 起保，40 至 80 级 SSR 概率由 0 升到 35%。',
    'Pack odds include beginner bonuses, the first UR guarantee and level-ups in the pack. The last card of a five-card pack is SR or higher; its SSR chance rises from 0 at Lv.40 to 35% at Lv.80.',
    '開封確率には初心者ボーナス、初回UR天井、パック内のレベルアップを反映します。5枚パックの最後はSR以上で、Lv.40から80にかけてSSR確率が0から35%まで上昇します。',
    '팩 확률에 신규 보너스, 첫 UR 확정, 팩 내 레벨업이 반영됩니다. 5장 팩의 마지막은 SR 이상이며 40~80레벨에서 SSR 확률이 0에서 35%까지 상승합니다.',
    '當前包機率計入新手加成、首次 UR 保底和包內升級。5 張包的末張從 SR 起保，40 至 80 級 SSR 機率由 0 升到 35%。'],
  ['表中为角色卡与插画卡合计的最终稀有度。角色卡中，只有朝圣者、超标准妮姬和转盘皮肤可达 UR。',
    'The odds combine the final rarities of character and illustration cards. Character UR is limited to Pilgrims, Overspec Nikkes, and Costume Gacha outfits.',
    '表はキャラクターカードとイラストカードを合わせた最終レアリティの確率です。キャラクターのURはピルグリム、オーバースペック、コスチュームガチャ衣装に限られます。',
    '표는 캐릭터 카드와 일러스트 카드의 최종 희귀도를 합산한 확률입니다. 캐릭터 UR은 필그림, 오버스펙 니케, 코스튬 뽑기 의상에서만 등장합니다.',
    '表中為角色卡與插畫卡合計的最終稀有度。角色卡中，只有朝聖者、超標準妮姬和轉盤造型可達 UR。'],
  ['整点换货','Hourly restock','毎時更新','매시간 갱신','整點換貨'],
  ['典藏映像','MEMORIAL CG','メモリアル映像','컬렉션 영상','典藏映像'],
  ['连开','Multi-Open','まとめて開封','연속 개봉','連開'],
  ['一键领取补给','Claim free supplies','無料補給を受け取る','무료 보급 받기','一鍵領取補給'],
  ['前往商店','Go to shop','ショップへ','상점으로 이동','前往商店'],
  ['换一批','Refresh','更新','새로고침','換一批'],
  ['兑换券','Vouchers','交換券','교환권','兌換券'],
  ['本包收获','Pack Summary','パック結果','팩 결산','本包收穫'],
  ['新卡','New','新規','신규','新卡'],
  ['经验','EXP','EXP','EXP','經驗'],
  ['UR 保底进度','UR Guarantee','UR天井進捗','UR 천장 진행','UR 保底進度'],
  ['新手保底','Beginner Boost','初心者ボーナス','초보자 보너스','新手保底'],
  ['生效中','Active','有効','적용 중','生效中'],
  ['未解锁','Locked','未解放','미해금','未解鎖'],
  ['级开启','Lv unlock','Lv解放','레벨 해금','級開啟'],
  ['其他包不设 SR 或 SSR 保底，且会优先抽取未收录立绘。',
    'Other Packs have no SR or SSR guarantee, and prioritize undiscovered portraits.',
    'その他パックにSR・SSR確定枠はありません。未収録の立ち絵が優先して排出されます。',
    '기타 팩에는 SR 또는 SSR 확정이 없으며 미수록 스탠딩을 우선 획득합니다.',
    '其他包不設 SR 或 SSR 保底，且會優先抽取未收錄立繪。'],
  ['特殊档案','Special','特別アーカイブ','특수 아카이브','特殊檔案'],
  ['未收录','Missing','未収録','미수록','未收錄'],
  ['全类型','All types','全タイプ','전체 유형','全類型'],
  ['按卡面类型筛选','Filter by card type','カード種別で絞り込む','카드 유형별 필터','按卡面類型篩選'],
  ['爆裂','Burst','バースト','버스트','爆裂'],
  ['立绘','Portrait','立ち絵','스탠딩','立繪'],
  ['图鉴收录','Album entries','図鑑収集','도감 수집','圖鑑收錄'],
  ['卡面收录','Artworks','イラスト収集','아트워크 수집','卡面收錄'],
  ['闪箔收集','Foils','箔収集','포일 수집','閃箔收集'],
  ['满闪箔卡面','Complete','コンプ','완성 아트워크','滿閃箔卡面'],
  ['已全部收录','All collected','すべて収録済み','모두 수집됨','已全部收錄'],
  ['同角色卡面','Same character','同キャラ別カード','동일 캐릭터 카드','同角色卡面'],
  ['镀膜','Coat','加工','코팅','鍍膜'],
  ['无法解锁该闪箔','Cannot unlock this foil','この箔は解放できません','이 포일은 해금할 수 없습니다','無法解鎖該閃箔'],
  ['双击屏幕可快速开卡','Double-click screen to fast-open','画面を2回タップで高速開封','화면을 두 번 탭해 빠른 개봉','雙擊螢幕可快速開卡'],
  ['查看合集','View summary','結果一覧を見る','요약 보기','查看合集'],
  ['返回合集','Back to summary','一覧へ戻る','요약으로','返回合集'],
  ['本次获得','Pack Pulls','今回の獲得カード','이번 획득 카드','本次獲得'],
  ['共','Total','計','총','共'],
  ['张','cards','枚','장','張'],
  ['点击卡片可查看详情','Click a card to inspect','カードをクリックして詳細表示','카드를 눌러 자세히 보기','點擊卡片可查看詳情'],
  ['券','Vouchers','交換券','교환권','券'],
  ['隐藏成就','Hidden Achievement','隠し実績','숨겨진 업적','隱藏成就'],
  ['隐藏 · 高级卡+5%','Hidden · High-Rarity +5%','隠し・高レア+5%','숨김 · 고급 카드+5%','隱藏 · 高級卡+5%'],
  ['高级卡+5%','High-Rarity +5%','高レア+5%','고급 카드+5%','高級卡+5%'],
  ['隐藏成就已解锁','Hidden achievements unlocked','隠し実績解除済み','숨겨진 업적 해금','隱藏成就已解鎖'],
  ['隐藏成就已解锁，但不提供高级卡加成。','Hidden achievement unlocked. No high-rarity bonus.','隠し実績を解除しましたが、高レアボーナスはありません。','숨겨진 업적을 해금했지만 고급 카드 보너스는 없습니다.','隱藏成就已解鎖，但不提供高級卡加成。'],
  ['高级卡出现概率永久额外','Permanent bonus to all high-rarity card odds','高レアカードの出現率が永久追加','고급 카드 등장 확률 영구 추가','高級卡出現機率永久額外'],
  ['隐藏成就加成','Hidden Achievement Boost','隠し実績ボーナス','숨겨진 업적 보너스','隱藏成就加成'],
  ['高级卡','High-Rarity','高レア','고급 카드','高級卡'],
  ['当前包概率计入新手加成、隐藏成就加成与包内升级。5张包末张从SR起保，40至80级SSR概率由0升到35%。',
    'Pack odds include beginner bonuses, hidden achievement bonuses, and level-ups. Five-card packs guarantee SR+ on the last card; its SSR chance rises from 0 at Lv.40 to 35% at Lv.80.',
    '開封確率には初心者ボーナス、隠し実績ボーナス、開封中のレベルアップを反映します。5枚パックの最後はSR以上で、Lv.40〜80でSSR確率が0から35%まで上昇します。',
    '팩 확률에 신규 보너스, 숨겨진 업적 보너스, 팩 내 레벨업이 반영됩니다. 5장 팩 마지막은 SR 이상이며 40~80레벨에서 SSR 확률이 0에서 35%까지 상승합니다.',
    '當前包機率計入新手加成、隱藏成就加成與包內升級。5張包末張從SR起保，40至80級SSR機率由0升到35%。'],
  ['泰特拉全星图鉴','Tetra All-Stars','テトラ全キャラ制覇','테트라 올스타즈','泰特拉全星圖鑑'],
  ['传奇指挥官-安德森','Legendary Commander - Andersen','伝説の指揮官・アンダーソン','전설의 지휘관 - 앤더슨','傳奇指揮官-安德森'],
  ['获得传奇指挥官-安德森','Obtain Legendary Commander Andersen','伝説の指揮官アンダーソンを入手','전설의 지휘관 앤더슨 획득','獲得傳奇指揮官-安德森'],
  ['三大企业CEO','The Big Three CEOs','三大企業のCEO','3대 기업 CEO','三大企業CEO'],
  ['方舟偶像普丽缇','Ark Idol Pretty','アークのアイドル・プリティ','방주 아이돌 프리티','方舟偶像普麗緹'],
  ['获得方舟偶像普丽缇','Obtain Ark Idol Pretty','アークのアイドル・プリティを入手','방주 아이돌 프리티 획득','獲得方舟偶像普麗緹'],
  ['方舟AI-阿尼克','Ark AI - Enikk','방주 AI - 에닉','방주 AI - 에닉','方舟AI-阿尼克'],
  ['获得方舟AI-阿尼克','Obtain Ark AI Enikk','アークAI・エニックを入手','방주 AI - 에닉 획득','獲得方舟AI-阿尼克'],
  ['拉毗：小红帽','Rapi: Red Hood','ラピ：レッドフード','라피: 레드 후드','拉毗：小紅帽'],
  ['解锁“拉毗：小红帽”','Unlock Rapi: Red Hood','ラピ：レッドフードを解除','라피: 레드 후드 해금','解鎖「拉毗：小紅帽」'],
  ['阿妮斯：超级巨星','Anis: Superstar','アニス：スーパースター','아니스: 슈퍼스타','阿妮斯：超級巨星'],
  ['解锁“阿妮斯：超级巨星”','Unlock Anis: Superstar','アニス：スーパースターを解除','아니스: 슈퍼스타 해금','解鎖「阿妮斯：超級巨星」'],
  ['尼恩：透视之眼','Neon: Blue Ocean','ニオン：ブルーオーシャン','니온: 블루 오션','尼恩：透視之眼'],
  ['解锁“尼恩：透视之眼”','Unlock Neon: Blue Ocean','ニオン：ブルーオーシャンを解除','니온: 블루 오션 해금','解鎖「尼恩：透視之眼」'],
  ['玛丽安：女王','Marian: Queen','マリアン：クイーン','마리안: 퀸','瑪麗安：女王'],
  ['解锁“玛丽安：女王”','Unlock Marian: Queen','マリアン：クイーンを解除','마리안: 퀸 해금','解鎖「瑪麗安：女王」'],
  ['女神部队','Goddess Squad','女神部隊','여신부대','女神部隊'],
  ['获得插画“GODDESS, READY”或“最璀璨的时光”','Obtain the artwork “GODDESS, READY” or “The Brightest Days”','イラスト「GODDESS, READY」または「最も輝かしい時間」を入手','일러스트 “GODDESS, READY” 또는 “가장 눈부신 시간” 획득','獲得插畫「GODDESS, READY」或「最璀璨的時光」'],
  ['远古故事','Old Tales','古き物語','옛날 이야기','遠古故事'],
  ['获得插画“再出发”','Obtain the artwork “Set Off Again”','イラスト「再出発」を入手','일러스트 “다시 출발” 획득','獲得插畫「再出發」'],
  ['战术档案夹','Tactical Dossier','タクティカルファイル','전술 파일','戰術檔案夾'],
  ['银纹精装册','Silverline Binder','シルバーバインダー','실버라인 바인더','銀紋精裝冊'],
  ['皇家蓝金典藏册','Royal Sapphire Edition','ロイヤルサファイア','로열 사파이어','皇家藍金典藏冊'],
  ['皇冠黑金压纹册','Crown Obsidian Edition','クラウンオブシディアン','크라운 옵시디언','皇冠黑金壓紋冊'],
  ['圣辉幻彩终极册','Radiant Sovereign Folio','ラディアントソブリン','래디언트 소버린','聖輝幻彩終極冊'],
  ['距离下阶','Next tier','次のランクまで','다음 등급까지','距離下階'],
  ['最高阶典藏卡册','Highest Archive Tier','最高ランクバインダー','최고 등급 바인더','最高階典藏卡冊'],
  ['往昔','Past Form','過去','과거','往昔'],
  ['剧情角色','Story NPC','ストーリーキャラ','스토리 캐릭터','劇情角色'],
  ['形态收集','Forms','フォーム','폼 수집','形態收集'],
  ['收起闪箔','Hide Foils','箔を畳む','포일 접기','收起閃箔'],
  ['展开闪箔','Show Foils','箔を開く','포일 펼치기','展開閃箔'],
  ['该形态尚未收录','This form has not been collected yet','このフォームはまだ未収録です','이 폼은 아직 수록되지 않았습니다','該形態尚未收錄'],
  ['查看卡牌详情','Inspect card','カード詳細を見る','카드 상세 보기','查看卡牌詳情'],
  ['尚未收录卡面，去开启卡包开始收藏吧','No cards collected yet — open packs to start your archive','まだ収録されていません。パックを開けて集めましょう','아직 수록된 카드가 없습니다. 팩을 열어 수집을 시작해 보세요','尚未收錄卡面，去開啟卡包開始收藏吧'],
  ['展馆','Showcase','ギャラリー','전시관','展館'],
  ['个人展馆','Personal Showcase','マイギャラリー','개인 전시관','個人展館'],
  ['在展馆页显示您的 B 站头像和昵称？可随时关闭','Show your bilibili avatar and nickname on the showcase page? You can turn this off anytime.','ギャラリーページにbilibiliのアイコンとニックネームを表示しますか？いつでもオフにできます','전시관 페이지에 bilibili 아바타와 닉네임을 표시할까요? 언제든 끌 수 있습니다','在展館頁顯示您的 B 站頭像和暱稱？可隨時關閉'],
  ['关闭','Close','閉じる','닫기','關閉'],
  ['更换底版','Backdrop','背景変更','배경 변경','更換底版'],
  ['精选奖章','Featured Medals','お気に入り勲章','대표 훈장','精選獎章'],
  ['荣誉奖章','Medals','勲章ウォール','명예 훈장','榮譽獎章'],
  ['里程碑奖杯','Milestones','実績トラック','업적 트랙','里程碑獎盃'],
  ['企业','Corp','企業','기업','企業'],
  ['小队','Squad','部隊','스쿼드','小隊'],
  ['属性与职业','Traits','属性・クラス','속성·클래스','屬性與職業'],
  ['隐藏彩蛋','Secrets','隠し実績','히든 업적','隱藏彩蛋'],
  ['图鉴达成率','Completion','図鑑達成率','도감 달성률','圖鑑達成率'],
  ['卡面收录','Artworks','イラスト収集','일러스트 수집','卡面收錄'],
  ['闪箔 · UR','Foils · UR','箔・UR','포일 · UR','閃箔 · UR'],
  ['累计游玩','Play Time','プレイ時間','플레이 시간','累計遊玩'],
  ['开启卡包','Packs Opened','開封数','개봉 팩','開啟卡包'],
  ['已解锁','Unlocked','解除済み','해금됨','已解鎖'],
  ['点击已解锁奖章可固定到个人展示卡（最多 6 枚）','Tap any unlocked medal to pin up to 6 on your showcase card.','解除済みの勲章をタップすると最大6個まで展示カードに固定できます。','해금된 훈장을 눌러 최대 6개까지 전시 카드에 고정할 수 있습니다.','點擊已解鎖獎章可固定到個人展示卡（最多 6 枚）'],
  ['收集卡面或解锁隐藏成就即可获得荣誉奖章','Collect artworks or discover secrets to earn medals.','カード収集や隠し実績の解除で勲章を獲得できます。','카드를 수집하거나 히든 업적을 달성해 훈장을 획득하세요.','收集卡面或解鎖隱藏成就即可獲得榮譽獎章'],
  ['选择展示卡面底版','Choose Showcase Backdrop','背景カードを選択','전시 배경 카드 선택','選擇展示卡面底版'],
  ['自动推荐最高稀有度','Auto (Highest Rarity)','自動（最高レア優先）','자동 (최고 희귀도 우선)','自動推薦最高稀有度'],
  ['已达上限','Max Cap','上限到達','최대치 도달','已達上限'],
  ['小时','h','時間','시간','小時'],
  ['分','m','分','분','分'],
  ['秒','s','秒','초','秒'],
  ['火属性','Fire','灼熱','작열','火屬性'],
  ['水属性','Water','水冷','수냉','水屬性'],
  ['风属性','Wind','風圧','풍압','風屬性'],
  ['电击属性','Electric','電撃','전격','電擊屬性'],
  ['铁甲属性','Iron','鉄甲','철갑','鐵甲屬性'],
  ['火力型','Attacker','火力型','화력형','火力型'],
  ['防御型','Defender','防御型','방어형','防禦型'],
  ['支援型','Supporter','支援型','지원형','支援型'],
  ['爆裂 I','Burst I','バースト I','버스트 I','爆裂 I'],
  ['爆裂 II','Burst II','バースト II','버스트 II','爆裂 II'],
  ['爆裂 III','Burst III','バースト III','버스트 III','爆裂 III'],
  ['已购入','Purchased','購入完了','구매 완료','已購入'],
  ['领取补给','Claim Supply','補給を受け取る','보급 수령','領取補給'],
  ['收下鼓励','Acknowledge','受け取る','확인','收下鼓勵'],
  ['继续','Continue','続ける','계속','繼續'],
  ['谢芙蒂','Shifty','シフティー','시프티','謝芙蒂'],
  ['马士丁','Mustang','マスティ','머스탱','馬士丁'],
  ['安德森','Andersen','アンダーソン','앤더슨','安德森'],
  ['英格丽','Ingrid','イングリッド','잉그리드','英格麗'],
  ['阿尼克','Enikk','エニック','에닉','阿尼克'],
  ['首次收录到 SR 档案啦！带语音的战术档案很有分量吧，收下这笔补给券继续加油~',
    'First SR archive logged! Voiced tactical dossiers hit differently — take these vouchers and keep going!',
    '初のSRアーカイブ登録おめでとう！ボイス付き資料は格別でしょう？補給券を受け取ってね！',
    '첫 SR 아카이브 등록 완료! 보이스가 담긴 전술 자료는 특별하죠. 보급 교환권을 받아가세요!',
    '首次收錄到 SR 檔案啦！帶語音的戰術檔案很有份量吧，收下這筆補給券繼續加油~'],
  ['Entertainment——！如此耀眼的 SSR 签名档案，泰特拉的舞台也为你喝彩！',
    'ENTERTAINMENT!! What a dazzling signed SSR dossier — Tetra’s stage cheers for you!',
    'エンターテインメント！眩いサイン入りSSRアーカイブに、テトラのステージも拍手喝采だ！',
    '엔터테인먼트!! 눈부신 사인 SSR 아카이브군요! 테트라의 무대도 당신에게 박수를 보냅니다!',
    'Entertainment——！如此耀眼的 SSR 簽名檔案，泰特拉的舞台也為你喝采！'],
  ['干得不错，指挥官。首份 UR 级核心档案已经入库，这是一份额外的五连补给包。',
    'Good work, Commander. Your first UR core archive is secured — take this extra 5-card supply pack.',
    'よくやったな指揮官。初のURコアアーカイブ確保だ。特別に5枚入り補給パックを送ろう。',
    '잘했네, 지휘관. 첫 UR 핵심 아카이브를 확보했군. 특별 5장 보급 팩을 보내주지.',
    '幹得不錯，指揮官。首份 UR 級核心檔案已經入庫，這是一份額外的五連補給包。'],
  ['「图鉴收录已经达到30%了，档案室已经升级为银纹精装册。保持这个效率，战术官。」',
    '30% archive completion reached — your binder has upgraded to Silverline. Keep up the tactical pace.',
    '図鑑達成率30%突破、バインダーがシルバーに昇格したわ。この調子で頼むわよ。',
    '도감 달성률 30% 돌파. 바인더가 실버라인으로 승격되었어. 이 페이스를 유지하게.',
    '「圖鑑收錄已經達到30%了，檔案室已經升級為銀紋精裝冊。保持這個效率，戰術官。」'],
  ['「干得真不错，已经收集 55% 了！皇家蓝金典藏册的光泽真漂亮，可以给我看看吗。」',
    '55% collected already! That Royal Sapphire binder gleams — may I take a look?',
    '55%達成！ロイヤルサファイアの輝きが素敵だね、見せてもらってもいい？',
    '벌써 55% 달성! 로열 사파이어 바인더 광택이 멋지네요. 잠깐 볼 수 있을까요?',
    '「幹得真不錯，已經收集 55% 了！皇家藍金典藏冊的光澤真漂亮，可以給我看看嗎。」'],
  ['「恭……恭喜75% 达……达成！真是很……不错。」',
    'C-congrats on reaching 75%! That is... really impressive.',
    '75%た、達成おめでとうございます！ほんとうに…すごいです。',
    '75% 달…달성 축하드려요! 정말… 대단해요.',
    '「恭……恭喜75% 達……達成！真是很……不錯。」'],
  ['方舟全量档案 100% 同步完毕。你记录下了每一位妮姬与方舟的记忆，致敬。',
    '100% Ark archive synchronization complete. Every Nikke and memory has been preserved. Salute.',
    'アーク全アーカイブ100%同期完了。すべてのニケと記憶を記録したことに敬意を表します。',
    '방주 전체 아카이브 100% 동기화 완료. 모든 니케와 기억을 기록한 노고에 경의를 표합니다.',
    '方舟全量檔案 100% 同步完畢。你記錄下了每一位妮姬與方舟的記憶，致敬。'],
  ['连续开了好多包都没遇到新面孔呢……别灰心，后勤部给你准备了一点兑换券去商店直购补缺吧！',
    'Quite a streak without a new face… Don’t lose heart! Grab these vouchers to pick up missing cards in the shop.',
    'しばらく新規カードが出てないみたいだね……元気出して、交換券でショップを覗いてみよう！',
    '한동안 새로운 카드가 안 나왔군요… 힘내세요! 교환권으로 상점에서 빈 카드를 채워보세요!',
    '連續開了好多包都沒遇到新面孔呢……別灰心，後勤部給你準備了一點兌換券去商店直購補缺吧！'],
  ['装扮展板','Customize','ボード装飾','보드 꾸미기','裝扮展板'],
  ['本命展柜','Card Cabinet','推しショーケース','최애 진열장','本命展櫃'],
  ['贴纸装扮','Stickers','ステッカー','스티커 꾸미기','貼紙裝扮'],
  ['底版背景','Backdrop','背景','배경','底版背景'],
  ['柔和氛围','Soft Glow','ソフト','소프트','柔和氛圍'],
  ['清晰画廊','Vivid Gallery','ビビッド','선명한 갤러리','清晰畫廊'],
  ['黑金典藏','Obsidian Gold','オブシディアン','옵시디언 골드','黑金典藏'],
  ['清空此槽','Clear Slot','スロット消去','슬롯 비우기','清空此槽'],
  ['左上','Top-L','左上','좌상단','左上'],
  ['右上','Top-R','右上','우상단','右上'],
  ['左下','Bot-L','左下','좌하단','左下'],
  ['右下','Bot-R','右下','우하단','右下'],
  ['配置本命展柜','Configure Card Cabinet','ショーケース設定','진열장 설정','配置本命展櫃'],
  ['选择最多 3 张已获取卡牌陈列在个人展柜','Pick up to 3 owned cards for your showcase cabinet','所持カードを最大3枚までショーケースに飾れます','보유한 카드 중 최대 3장을 진열장에 전시하세요','選擇最多 3 張已獲取卡牌陳列在個人展櫃'],
  ['誓约满破认证','Max Foil Mastery','完全コンプ認定','풀 포일 마스터리','誓約滿破認證'],
  ['档案完整','All Forms Complete','全フォーム収集','모든 폼 완성','檔案完整'],
  ['定向补录','Recruit Portrait','立ち絵補録','스탠딩 보충','定向補錄'],
  ['已拥有该角色 SR+，可直接定向补录此立绘','SR+ owned for this character — recruit this portrait directly','このキャラのSR+所持済み。立ち絵を直接解放できます','이 캐릭터의 SR+ 보유 중 — 스탠딩을 바로 보충할 수 있습니다','已擁有該角色 SR+，可直接定向補錄此立繪'],
  ['获得该角色 SR 及以上卡面后，可用兑换券定向补录此立绘','Obtain an SR or higher card for this character to unlock portrait recruitment with vouchers.','このキャラのSR以上を入手すると、交換券で立ち絵を直接解放できるようになります。','이 캐릭터의 SR 이상 카드를 획득하면 교환권으로 스탠딩을 직접 보충할 수 있습니다.','獲得該角色 SR 及以上卡面後，可用兌換券定向補錄此立繪'],
  ['无法补录该卡面','Cannot recruit this portrait','この立ち絵は補録できません','이 스탠딩은 보충할 수 없습니다','無法補錄該卡面'],
  ['已拥有该卡面同等或更高稀有度，可补录更低稀有度的款式','Same face owned at equal or higher rarity — lower-rarity versions can be recruited','同じ絵柄の同レア以上を所持済み。低レア版を補録できます','같은 일러스트의 동일 이상 등급 보유 중 — 낮은 등급을 보충할 수 있습니다','已擁有該卡面同等或更高稀有度，可補錄更低稀有度的款式'],
  ['获得同一卡面同等或更高稀有度的版本后，才能补录该卡面更低稀有度的款式','Own this same face at equal or higher rarity before recruiting its lower-rarity versions','同じ絵柄の同レア以上を入手すると、その低レア版を補録できます','같은 일러스트의 동일 이상 등급을 획득해야 낮은 등급을 보충할 수 있습니다','獲得同一卡面同等或更高稀有度的版本後，才能補錄該卡面更低稀有度的款式'],
  ['只能补录稀有度不高于已拥有卡面的款式','Only versions at or below your owned rarity can be recruited','所持レア以下のみ補録できます','보유 등급 이하만 보충할 수 있습니다','只能補錄稀有度不高於已擁有卡面的款式'],
  ['高阶未收录档案征集','Unowned SSR+ Recruitment','未収録SSR+確定徴集','미보유 SSR+ 확정 징집','高階未收錄檔案徵集'],
  ['必得 1 张尚未收录的 SSR 或 UR 级档案','Guaranteed 1 unowned SSR or UR artwork','未収録のSSRまたはURイラストを1枚確定で獲得','미보유 SSR 또는 UR 아트워크 1장 확정 획득','必得 1 張尚未收錄的 SSR 或 UR 級檔案'],
  ['必得 1 张尚未收录的高阶闪箔','Guaranteed 1 unowned high-rarity foil','未収録の高レア箔を1枚確定で獲得','미보유 고급 포일 1장 확정 획득','必得 1 張尚未收錄的高階閃箔'],
  ['定向征集','Recruit SSR+','確定徴集','확정 징집','定向徵集'],
  ['所有高阶 SSR / UR 档案已全部收录','All SSR & UR archives are already collected','すべてのSSR・URアーカイブをコンプリート済みです','모든 SSR 및 UR 아카이브를 이미 수집했습니다','所有高階 SSR / UR 檔案已全部收錄'],
  ['已全部收录','All Collected','コンプ済み','모두 수집됨','已全部收錄'],
  ['无法完成定向征集','Unable to complete recruitment','徴集を完了できませんでした','징집을 완료할 수 없습니다','無法完成定向徵集'],
  ['返回展馆','Showcase','展覧室へ','전시관으로','返回展館'],
  ['剩余','Remaining','残り','남음','剩餘'],
  ['皇冠金印','Royal Crown','クラウン金印','로열 크라운','皇冠金印'],
  ['星芒双辉','Twin Stars','双星きらめき','트윈 스타','星芒雙輝'],
  ['荣耀桂冠','Gold Laurel','栄光の月桂冠','영광의 월계관','榮耀桂冠'],
  ['方舟纹章','Ark Crest','アーク紋章','방주 문장','方舟紋章'],
  ['誓约之心','Oath Heart','誓いのハート','서약의 하트','誓約之心'],
  ['全爆裂闪电','Full Burst','フルバースト','풀 버스트','全爆裂閃電'],
  ['蔷薇徽记','Rose Crest','ローズ紋章','로즈 문장','薔薇徽記'],
  ['棱彩宝石','Prism Gem','プリズム宝石','프리즘 젬','棱彩寶石'],
  ['白银之翼','Silver Wings','白銀の翼','백은의 날개','白銀之翼'],
  ['典藏火漆','SSR Seal','SSR封蝋','SSR 실링','典藏火漆'],
  ['SSR+典藏包','SSR+ Collection Pack','SSR+コレクションパック','SSR+ 컬렉션 팩','SSR+典藏包'],
  ['皇冠王国 · SSR+ 必出 SSR / UR','Crown Kingdom · SSR+ Guaranteed SSR/UR','クラウン王国 · SSR+ 確定','크라운 왕국 · SSR+ 확정','皇冠王國 · SSR+ 必出 SSR / UR'],
  ['必定含有一张 SSR 或 UR','Guaranteed 1+ SSR or UR','SSRまたはURが1枚以上確定','SSR 또는 UR 1장 이상 확정','必定含有一張 SSR 或 UR'],
  ['SSR+ 珍稀补给','Rare SSR+ Supply','希少SSR+補給','희귀 SSR+ 보급','SSR+ 珍稀補給'],
  ['快速','Fast','クイック','빠른','快速'],
  ['切换为逐张揭示','Switch to single-card reveal','1枚ずつめくるに切替','한 장씩 공개로 전환','切換為逐張揭示'],
  ['切换为快速总览','Switch to fast overview','クイック表示に切替','빠른 요약으로 전환','切換為快速總覽'],
  ['五连舞台','5-Card Stage','5連ステージ','5연 스테이지','五連舞台'],
  ['逐张','Single','単発','단일','逐張'],
  ['30 级解锁循环 UR 保底','Repeatable UR pity unlocks at Lv.30','Lv.30でUR天井ループ解放','Lv.30 달성 시 UR 천장 루프 해금','30 級解鎖循環 UR 保底'],
  ['UR 保底','UR Pity','UR天井','UR 천장','UR 保底'],
  ['均衡','Balanced','均等','균형','均衡'],
  ['企业倾向','Corp Wishlist','企業ピックアップ','기업 위시리스트','企業傾向'],
  ['企业倾向愿望单','Corporation Wishlist','企業ピックアップ設定','기업 위시리스트','企業傾向願望單'],
  ['均衡（不设倾向）','Balanced (No Preference)','均等（指定なし）','균형 (지정 없음)','均衡（不設傾向）'],
  ['设定倾向企业后，卡包开出的 SSR / UR 档案将有 60% 概率优先出自所选企业（仅限包含该企业卡池）。',
    'Once set, 60% of SSR / UR pulls will prioritize the chosen corporation (in pools that contain it).',
    '設定すると、排出されるSSR・URの60%が指定企業から優先選出されます（該当企業を含むパック限定）。',
    '설정 시 SSR / UR 획득의 60%가 선택한 기업에서 우선 등장합니다 (해당 기업 포함 풀 한정).',
    '設定傾向企業後，卡包開出的 SSR / UR 檔案將有 60% 機率優先出自所選企業（僅限包含該企業卡池）。'],
  ['60% 倾斜','60% Focus','60% ピックアップ','60% 집중','60% 傾斜'],
  ['均衡权重','Balanced Odds','均等確率','균형 확률','均衡權重'],
  ['返回总览','Back to Overview','一覧へ戻る','요약으로','返回總覽'],
  ['返回舞台','Back to Stage','ステージへ','스테이지로','返回舞台'],
  ['再生一包','Open Another','もう1パック開ける','1팩 더 열기','再生一包'],
  ['全部揭开','Reveal All','すべてめくる','모두 열기','全部揭開'],
  ['前往结果合集','View Summary','結果まとめへ','결과 요약으로','前往結果合集'],
  ['揭开下一张','Reveal Next','次をめくる','다음 카드 열기','揭開下一張'],
  ['双击屏幕可快速开卡','Double-click to fast-open','ダブルクリックで高速開封','더블클릭으로 빠른 개봉','雙擊螢幕可快速開卡'],
  ['播放语音','Play Voice','ボイス再生','음성 재생','播放語音'],
  ['确认兑换','Confirm','交換確認','교환 확인','確認兌換'],
  ['再次点击确认兑换','Click again to confirm','もう一度クリックして確定','한 번 더 클릭하여 확정','再次點擊確認兌換'],
  ['再次点击确认兑换单卡','Click again to confirm card exchange','もう一度クリックしてカード交換を確定','한 번 더 클릭하여 카드 교환 확정','再次點擊確認兌換單卡'],
  ['再次点击确认定向征集','Click again to confirm targeted recruit','もう一度クリックして確定徴集を確定','한 번 더 클릭하여 확정 징집 확인','再次點擊確認定向徵集'],
  ['按角色','By Character','キャラ別','캐릭터별','按角色'],
  ['按小队','By Squad','部隊別','스쿼드별','按小隊'],
  ['默认顺序','Default Order','標準順','기본순','預設順序'],
  ['最新获得','Recently Obtained','入手順','최근 획득','最新獲得'],
  ['进度优先','By Progress','進捗順','진행도순','進度優先'],
  ['当前小队','Active Squad','選択中の部隊','선택한 스쿼드','當前小隊'],
  ['查看全部角色','All Characters','すべて表示','전체 캐릭터','查看全部角色'],
  ['整编小队','Completed Squads','編制完了部隊','완성된 스쿼드','整編小隊'],
  ['已激活小队','Started Squads','解放済み部隊','해금된 스쿼드','已激活小隊'],
  ['暂无匹配小队','No matching squads','一致する部隊がありません','일치하는 스쿼드가 없습니다','暫無匹配小隊'],
  ['皇冠王国档案批注','Crown Kingdom Note','クラウン王国注釈','크라운 왕국 주석','皇冠王國檔案批註'],
  ['主公亲启！皇冠王国的先锋已经就位，这份五连王室秘匣请您查收。',
    'My Liege! The vanguard of the Crown Kingdom stands ready—please accept this 5-card Royal Mystery Pack!',
    '主君へ！クラウン王国の先鋒は準備万端でございます。こちらの5連王室秘匣をお受け取りください！',
    '주군께! 크라운 왕국의 선봉이 대기 중입니다. 이 5장 왕실 비밀 팩을 받아주세요!',
    '主公親啟！皇冠王國的先鋒已經就位，這份五連王室秘匣請您查收。'],
  ['钟鸣','Chime','チャイム','차임','鐘鳴'],
  ['五连王室秘匣已送达，点击卡牌或右下角按钮依次揭晓','5-card Royal Mystery Pack ready — click cards or the button below to reveal','5連王室秘匣の準備完了 — カードまたは右下のボタンで順番に開封','5장 왕실 팩 준비 완료 — 카드 또는 우측 하단 버튼으로 차례로 개봉','五連王室秘匣已送達，點擊卡牌或右下角按鈕依序揭曉'],
  ['点击右下角「再生一包」再开一份五连，或先细看本次收获',
    'Click "Open Another" below to draw another 5-card pack, or inspect your pulls',
    '右下のボタンでもう1パック開封するか、今回の収穫を確認できます',
    '아래 버튼으로 한 팩 더 열거나 이번 획득 카드를 확인하세요',
    '點擊右下角「再生一包」再開一份五連，或先細看本次收穫'],
  ['纸质手札册','Field Parchment','羊皮紙手帖','양피지 수첩','紙質手札冊'],
  ['圣辉电子典藏册','Sacred Digital Archive','聖輝電子アーカイブ','성휘 전자 아카이브','聖輝電子典藏冊'],
  ['图鉴材质阶位','Binder Material Tiers','バインダー素材ランク','도감 재질 등급','圖鑑材質階位'],
  ['获得里程碑补给','Milestone Supply Unlocked','マイルストーン補給獲得','마일스톤 보급 획득','獲得里程碑補給'],
  ['点击切换已解锁材质','Click to preview unlocked material','クリックで解放済み素材を切替','클릭하여 해금된 재질 전환','點擊切換已解鎖材質'],
  ['解锁','Unlock','解放','해금','解鎖'],
  ['突破进阶','Limit Break','限界突破','한계 돌파','突破進階'],
  ['0破','LB 0','無凸','0돌','0破'],
  ['1破','LB 1','1凸','1돌','1破'],
  ['2破','LB 2','2凸','2돌','2破'],
  ['满破','Max LB','完凸','풀돌','滿破'],
  ['核心 +1','Core +1','コア強化 +1','코어 강화 +1','核心 +1'],
  ['核心 +2','Core +2','コア強化 +2','코어 강화 +2','核心 +2'],
  ['核心 +3','Core +3','コア強化 +3','코어 강화 +3','核心 +3'],
  ['核心 +4','Core +4','コア強化 +4','코어 강화 +4','核心 +4'],
  ['核心 +5','Core +5','コア強化 +5','코어 강화 +5','核心 +5'],
  ['核心 +6','Core +6','コア強化 +6','코어 강화 +6','核心 +6'],
  ['核心 MAX','Core MAX','コア MAX','코어 MAX','核心 MAX'],
  ['核心满级','Core Max','コア最大','코어 최대','核心滿級'],
  ['继续展开','Continue Reveal','続けてめくる','계속 공개','繼續展開'],
  ['等待期间 · 翻看图鉴','Browse Binder While Waiting','待機中に図鑑を見る','대기 중 도감 보기','等待期間 · 翻看圖鑑'],
  ['解锁单包连开','Batch Opening Unlocked','連続開封解放','연속 개봉 해금','解鎖單包連開'],
  ['昼夜主题','Day/Night Theme','昼夜テーマ','주간/야간 테마','晝夜主題'],
  ['自动','Auto','自動','자동','自動'],
  ['白天','Day','昼','주간','白天'],
  ['黑夜','Night','夜','야간','黑夜'],
  ['自动（跟随本地时间 · 当前白天）','Auto (Local Time · Day)','自動（現地時間・昼）','자동 (현지 시각 · 주간)','自動（跟隨本地時間 · 當前白天）'],
  ['自动（跟随本地时间 · 当前黑夜）','Auto (Local Time · Night)','自動（現地時間・夜）','자동 (현지 시각 · 야간)','自動（跟隨本地時間 · 當前黑夜）'],
  ['白天 · 晨曦白石','Day · Sunlit Alabaster','昼・白石の城','주간 · 백석 성채','白天 · 晨曦白石'],
  ['黑夜 · 圣殿黑曜','Night · Royal Obsidian','夜・黒曜の聖殿','야간 · 흑요 성전','黑夜 · 聖殿黑曜'],
  ['许愿流星','Wishing Star','流れ星','별똥별','許願流星'],
  ['流星许愿成功！获得','Wish granted! Received','流れ星に願いが届いた！獲得：','별똥별 소원 성취! 획득:','流星許願成功！獲得'],
  ['窗边彩蛋','Window Cameo','窓辺の訪問者','창가 깜짝 방문','窗邊彩蛋'],
  ['收集','Collection','収集率','수집률','收集'],
  ['路过窗边，赠予','strolled past the window and gifted','が窓辺を通りかかり贈ってくれた：','창가를 지나가며 선물했습니다:','路過窗邊，贈予'],
  ['UR典藏包','UR Collection Pack','URコレクションパック','UR 컬렉션 팩','UR典藏包'],
  ['苹果树摇晃','Apple Tree Shaker','リンゴの木揺らし','사과나무 흔들기','蘋果樹搖晃'],
  ['摇晃苹果树 10 次','Shake the apple tree 10 times','リンゴの木を10回揺らす','사과나무를 10회 흔들기','搖晃蘋果樹 10 次'],
  ['摇晃苹果树 50 次','Shake the apple tree 50 times','リンゴの木を50回揺らす','사과나무를 50회 흔들기','搖晃蘋果樹 50 次'],
  ['摇晃苹果树 100 次','Shake the apple tree 100 times','リンゴの木を100回揺らす','사과나무를 100회 흔들기','搖晃蘋果樹 100 次'],
  ['摇晃苹果树 150 次','Shake the apple tree 150 times','リンゴの木を150回揺らす','사과나무를 150회 흔들기','搖晃蘋果樹 150 次'],
  ['小鸟送来一份惊喜！获得','A little bird brought a gift! Received','小鳥がサプライズを運んできた！獲得：','작은 새가 선물을 가져왔습니다! 획득:','小鳥送來一份驚喜！獲得'],
  ['兑换券 ×1','Voucher ×1','引換券 ×1','교환권 ×1','兌換券 ×1'],
  ['兑换券 ×1 + UR典藏包 ×1','Voucher ×1 + UR Collection Pack ×1','引換券 ×1 + URコレクションパック ×1','교환권 ×1 + UR 컬렉션 팩 ×1','兌換券 ×1 + UR典藏包 ×1'],
  ['「喂喂！别再摇这棵苹果树了！树上的苹果都要被你晃晕了！拿着这 1 张兑换券，快去开包吧！」',
    '"Hey! Stop shaking that apple tree! Even the apples are getting dizzy! Take this 1 Voucher and go open some packs!"',
    '「ちょっと！もうリンゴの木を揺らすのはやめてください！リンゴまで目が回ってしまいます！この引換券1枚を差し上げますから、パックを開けに行ってください！」',
    '"이봐요! 그만 좀 흔드세요! 사과까지 어지러워하잖아요! 교환권 1장을 드릴 테니 얼른 팩이나 여세요!"',
    '「喂喂！別再搖這棵蘋果樹了！樹上的蘋果都要被你晃暈了！拿著這 1 張兌換券，快去開包吧！」'],
  ['「怎么还在摇啊？！这可是王国庭院的景观树！算了算了，再给你 1 张兑换券，真的不许再摇了！」',
    '"You\'re STILL shaking it?! That\'s a royal courtyard tree! Fine, fine, here\'s another 1 Voucher—now really stop!"',
    '「まだ揺らしているんですか！？王宮庭園の景観樹なんですよ！もう、あと1枚だけ引換券をあげますから、本当にもうやめてくださいね！」',
    '"아직도 흔들고 계신 건가요?! 이건 왕국 정원의 조경수라고요! 알겠어요, 교환권 1장 더 드릴 테니 정말 그만하세요!"',
    '「怎麼還在搖啊？！這可是王國庭院的景觀樹！算了算了，再給你 1 張兌換券，真的不許再搖了！」'],
  ['「一百次了……你这家伙对苹果树到底有什么执念啊！拿好这 1 张兑换券，求你放过它吧！」',
    '"One hundred times... What is your obsession with this apple tree?! Take this 1 Voucher and please spare it!"',
    '「100回ですよ……一体この木にどんな執着があるんですか！この引換券1枚を持って、どうか見逃してください！」',
    '"백 번이나… 도대체 이 사과나무에 무슨 집착이 있는 건가요! 이 교환권 1장 받으시고 제발 놓아주세요!"',
    '「一百次了……你這傢伙對蘋果樹到底有什麼執念啊！拿好這 1 張兌換券，求你放過它吧！」'],
  ['「够了够了！！整整一百五十次了，树叶都要掉光了！」',
    '"Enough, enough!! A full 150 times—every leaf is going to fall off!"',
    '「もう十分です！！150回も揺らして、葉っぱが全部落ちてしまいます！」',
    '"그만하면 됐어요!! 무려 150번이나 흔들어서 잎이 다 떨어지겠어요!"',
    '「夠了夠了！！整整一百五十次了，樹葉都要掉光了！」'],
  ['「好好好，我服了你了……这是 1 张兑换券，还有这包『UR典藏包』也送给你！」',
    '"Alright, alright, you win... Here is 1 Voucher, and this UR Collection Pack is yours too!"',
    '「分かりました、参りました……引換券1枚と、この『URコレクションパック』も差し上げます！」',
    '"알겠어요, 두 손 두 발 다 들었습니다… 교환권 1장과 이 『UR 컬렉션 팩』도 드릴게요!"',
    '「好好好，我服了你了……這是 1 張兌換券，還有這包『UR典藏包』也送給你！」'],
  ['「拿完这个就快走吧，再怎么摇也不会再掉任何东西了！」',
    '"Take this and move along—no matter how much more you shake it, nothing else will ever drop!"',
    '「これを受け取ったら行ってください。これ以上揺らしても、もう何も落ちてきませんからね！」',
    '"이거 받고 얼른 가세요. 더 흔들어도 이제 아무것도 안 나오니까요!"',
    '「拿完這個就快走吧，再怎麼搖也不會再掉任何東西了！」'],
];
for(const [original,en,ja,ko,hant] of exchangeTerms){
  for(const [code,label] of [['en',en],['ja',ja],['ko',ko],['zh-Hant',hant]]){
    if(I18N[code]?.words)I18N[code].words[original]=label;
  }
}

const packTrophyTerms={
  en:{words:{'攻击型包':'Attacker Pack','防御型包':'Defender Pack','辅助型包':'Supporter Pack','职业巡回':'Role Pack Tour','全职集结':'All Roles Assembled','五色共鸣':'Elemental Resonance'}},
  ja:{words:{'攻击型包':'火力型パック','防御型包':'防御型パック','辅助型包':'支援型パック','职业巡回':'職業パック巡り','全职集结':'全職編成','五色共鸣':'五色共鳴'}},
  ko:{words:{'攻击型包':'공격형 팩','防御型包':'방어형 팩','辅助型包':'지원형 팩','职业巡回':'직업 팩 순례','全职集结':'전 직업 집결','五色共鸣':'오색 공명'}},
};
for(const [language,terms] of Object.entries(packTrophyTerms))Object.assign(I18N[language].words,terms.words);

const extraMultilangTerms=[
  ['商店','Shop','ショップ','상점','商店'],
  ['免费补给','Free Supply','無料補給','무료 보급','免費補給'],
  ['兑换货架','Exchange Shelf','交換棚','교환 진열대','兌換貨架'],
  ['免费卡包','Free Packs','無料パック','무료 팩','免費卡包'],
  ['高阶未收录档案征集','High-Tier Missing Archive Recruit','高レア未収録アーカイブ募集','고등급 미수록 아카이브 모집','高階未收錄檔案徵集'],
  ['与店长对话','Talk to Shopkeeper','店員と話す','상점 주인과 대화','與店長對話'],
  ['兑换券余额','Voucher Balance','引換券残高','교환권 잔액','兌換券餘額'],
  ['个人展馆','Personal Showcase','個人展示館','개인 전시관','個人展館'],
  ['装扮展板','Decorate Showcase','展示ボード装飾','전시 보드 꾸미기','裝扮展板'],
  ['本命展柜','Favorite Cabinet','推しショーケース','최애 진열장','本命展櫃'],
  ['精选荣誉勋章','Featured Medals','厳選名誉勲章','엄선 명예 훈장','精選榮譽勳章'],
  ['荣誉奖章','Honor Medals','名誉勲章','명예 훈장','榮譽獎章'],
  ['里程碑奖杯','Milestone Trophies','マイルストーントロフィー','마일스톤 트로피','里程碑獎盃'],
  ['白金','Platinum','プラチナ','플래티넘','白金'],
  ['纪念章','Badges','記念章','기념장','紀念章'],
  ['勋章','Medals','勲章','훈장','勳章'],
  ['纪念币','Coins','記念コイン','기념 주화','紀念幣'],
  ['盾徽','Emblems','エンブレム','방패 문장','盾徽'],
  ['按角色','By Character','キャラ別','캐릭터별','按角色'],
  ['按小队','By Squad','部隊別','스쿼드별','按小隊'],
  ['默认顺序','Default Order','デフォルト順','기본 순서','預設順序'],
  ['最新获得','Recently Obtained','獲得順','최신 획득순','最新獲得'],
  ['进度优先','By Progress','進捗順','진행도순','進度優先'],
  ['全类型','All Types','すべて','전체 유형','全類型'],
  ['爆裂','Burst','バースト','버스트','爆裂'],
  ['立绘','Portrait','立ち絵','스탠딩','立繪'],
  ['搜索卡面','Search artworks','カードを検索','카드 검색','搜尋卡面'],
  ['播放语音','Play Voice','ボイス再生','음성 재생','播放語音'],
  ['播放插画 BGM','Play Illustration BGM','イラストBGM再生','일러스트 BGM 재생','播放插畫 BGM'],
  ['查看卡背','View Card Back','裏面を見る','카드 뒷면 보기','查看卡背'],
  ['双击屏幕可快速开卡','Double-tap screen for fast reveal','画面をダブルタップで高速開封','화면을 두 번 탭하여 빠르게 개봉','雙擊螢幕可快速開卡'],
  ['主页','Home','ホーム','홈','主頁'],
  ['展馆','Showcase','展示館','전시관','展館'],
  ['低配版','Low-Spec','軽量版','저사양','低配版'],
  ['开启 BGM','Enable BGM','BGMをオン','BGM 켜기','開啟 BGM'],
  ['关闭 BGM','Disable BGM','BGMをオフ','BGM 끄기','關閉 BGM'],
  ['背景音乐已关闭','BGM Off','BGMオフ','BGM 꺼짐','背景音樂已關閉'],
  ['背景音乐已开启','BGM On','BGMオン','BGM 켜짐','背景音樂已開啟'],
  ['历史更新记录','Changelog','更新履歴','업데이트 기록','歷史更新記錄'],
  ['知道了','Got it','了解','확인','知道了'],
  ['关闭','Close','閉じる','닫기','關閉'],
  ['关于','About','このゲームについて','정보','關於'],
  ['进度、收藏与设置保存在当前浏览器。清除站点数据会清空进度。','Progress, favorites, and settings are saved in this browser. Clearing site data resets your progress.','進行状況・お気に入り・設定はこのブラウザに保存されます。サイトデータを消去するとリセットされます。','진행 상황, 즐겨찾기, 설정은 현재 브라우저에 저장됩니다. 사이트 데이터를 삭제하면 초기화됩니다.','進度、收藏與設定保存在當前瀏覽器。清除網站資料會清空進度。'],
  ['所有卡包均可在游戏内免费领取。','All packs are free to claim in the game.','すべてのパックはゲーム内で無料入手できます。','모든 카드팩은 게임 내에서 무료로 받을 수 있습니다.','所有卡包均可在遊戲內免費領取。'],
  ['在展馆页显示您的 B 站头像和昵称？可随时关闭','Show your Bilibili avatar and nickname in Showcase? You can turn this off anytime.','展示館にBilibiliアイコンとニックネームを表示しますか？いつでもオフにできます。','전시관에 빌리빌리 프로필과 닉네임을 표시할까요? 언제든 끌 수 있습니다.','在展館頁顯示您的 B 站頭像和暱稱？可隨時關閉'],
  ['皇冠王国 · 档案收藏官','Crown Kingdom · Archivist','クラウン王国 · アーキビスト','크라운 왕국 · 아키비스트','皇冠王國 · 檔案收藏官'],
  ['留言区','Guestbook','掲示板','방명록','留言區'],
  ['关闭留言区','Close guestbook','掲示板を閉じる','방명록 닫기','關閉留言區'],
  ['昵称（选填）','Nickname (optional)','ニックネーム（任意）','닉네임 (선택)','暱稱（選填）'],
  ['说点什么吧…','Leave a message…','メッセージを書く…','메시지를 남겨주세요…','說點什麼吧…'],
  ['发送留言','Post','投稿する','등록','發送留言'],
  ['正在载入留言…','Loading messages…','読み込み中…','불러오는 중…','正在載入留言…'],
  ['暂无留言，来抢个沙发吧！','No messages yet. Be the first to say hi!','まだ投稿がありません。最初のメッセージを残しましょう！','아직 방명록이 비어 있습니다. 첫 글을 남겨보세요!','暫無留言，來搶個沙發吧！'],
  ['留言载入失败，请重试。','Could not load messages. Try again.','読み込みに失敗しました。再試行してください。','메시지를 불러오지 못했습니다. 다시 시도해 주세요.','留言載入失敗，請重試。'],
  ['留言内容不能为空','Please enter a message.','メッセージを入力してください。','내용을 입력해 주세요.','留言內容不能為空'],
  ['发送过于频繁，请稍后再试','Too many messages. Please wait a moment.','連続投稿の制限中です。少し待ってからお試しください。','너무 자주 전송했습니다. 잠시 후 다시 시도해 주세요.','發送過於頻繁，請稍後再試'],
  ['前往 GitHub Discussions 留言','Open GitHub Discussions','GitHub Discussions で投稿','GitHub Discussions에서 남기기','前往 GitHub Discussions 留言'],
  ['当前为静态离线预览模式，留言与讨论已托管至 GitHub Discussions。','Static preview mode: messages and discussions are hosted on GitHub Discussions.','静的プレビューモードのため、投稿と議論は GitHub Discussions で管理されています。','정적 미리보기 모드에서는 방명록과 토론이 GitHub Discussions에 연동됩니다.','當前為靜態離線預覽模式，留言與討論已託管至 GitHub Discussions。'],
];
for(const [original,en,ja,ko,hant] of extraMultilangTerms){
  for(const [code,label] of [['en',en],['ja',ja],['ko',ko],['zh-Hant',hant]]){
    if(I18N[code]?.words&&I18N[code].words[original]===undefined)I18N[code].words[original]=label;
  }
}

/* ===================== presentation layer: sound, motion, interface ===================== */
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const shapes={
  star:'<path fill="currentColor" stroke="none" d="M12 1c.7 5.6 4.4 9.3 11 11-6.6 1.7-10.3 5.4-11 11-.7-5.6-4.4-9.3-11-11C7.6 10.3 11.300 6.600 12 1Z"/>',
  arrow:'<path d="M4 12h15m-5.500-5.500L19 12l-5.500 5.500"/>',
  back:'<path d="M20 12H5m5.500 5.500L5 12l5.500-5.500"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.300 9.200a2.800 2.800 0 0 1 5.500.700c0 1.900-2.800 2.200-2.800 4.100m0 2.900h.010"/>',
  book:'<rect x="4.500" y="3.500" width="15" height="17" rx="2"/><path d="M8.500 3.500v17m3-12.500h4.500m-4.500 3.500h3.500"/>',
  heart:'<path d="M20.500 8.700c0 4.300-8.500 9.800-8.500 9.800s-8.500-5.500-8.500-9.800A4.300 4.300 0 0 1 12 7.100a4.300 4.300 0 0 1 8.500 1.600Z"/>',
  sound:'<path d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4Zm11.500 0a4 4 0 0 1 0 5m2.700-7.300a7.500 7.500 0 0 1 0 9.600"/>',
  mute:'<path d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4Zm12 .500 4 4m0-4-4 4"/>',
  shield:'<path d="M12 3 4 6v6c0 4.5 4 7.5 8 9 4-1.5 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 10.300v5.200m0-8.100h.010"/>',
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

/* ---------- sound ---------- */
const MAX_SOUND_SOURCES=64;
const AUDIO_NOISE=randomFor(91831,47269);
const PACKAGED_SOUND_ACTIONS={
  tick:['button','tick'],
  nav:['button','nav'],
  shopPurchase:['shopPurchase','claim'],
  advancedPack:['advancedPack','claim'],
  trophy:['trophy','fav'],
  commonReward:['commonReward','trophy'],
  nextCard:['nextStep','flip'],
  guaranteePreReveal:['guaranteePreReveal','tick'],
};
const packagedSoundPlayers=new Set();
const isIosAudio=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let audioEngine=null,tearNodes=null,revealAudioVersion=0,characterVoice=null,audioNeedsRebuild=false,voiceReplayOffset=0,npcGiftVoiceOverride=null,voiceSequenceToken=0;
function notifyVoiceUi(playing){
  document.dispatchEvent(new CustomEvent('nikke-voice-state',{detail:{playing}}));
}
function stopCharacterVoice(){
  voiceSequenceToken++;
  if(!characterVoice)return;
  characterVoice.pause();characterVoice=null;
  notifyVoiceUi(false);
}
function voiceClipsForArtwork(artwork){
  const voices=window.NIKKE_CARD_DATA?.voices;
  if(!voices||!artwork)return [];
  const candidates=[];
  if(artwork.family==='burst'||artwork.family==='cg')candidates.push(artwork.id);
  if(artwork.family==='portrait'){
    if(artwork.burstArtworkId)candidates.push(artwork.burstArtworkId);
    if(artwork.sourceArtworkId)candidates.push(artwork.sourceArtworkId);
    if(artwork.row?.characterCode)candidates.push(artwork.row.characterCode+'_00');
  }
  for(const rawId of candidates){
    const direct=String(rawId||'').toLowerCase();
    if(voices[direct]?.length)return voices[direct];
    const match=String(rawId||'').match(/^(c\d{3,4})(?:_(\d{2}))?$/i);
    if(!match)continue;
    const id=match[1].toLowerCase()+(!match[2]||match[2]==='00'?'':'_'+match[2]);
    if(voices[id]?.length)return voices[id];
  }
  return [];
}
function voiceClipsForPerson(person){
  if(!person)return [];
  const artwork=nikkeArtwork(nikkeForPerson(person),person);
  return voiceClipsForArtwork(artwork);
}
const VOICE_LANG_KEY='nikke-voice-lang-v1';
const VOICE_KR_FALLBACK_KEY='nikke-voice-kr-fallback-v1';
function expandVoiceSet(g){const s=new Set();for(const[k,v]of Object.entries(g)){const p=k.endsWith(':1'),d=p?k.slice(0,-2):k;for(const c of v.split(','))if(c)s.add(p?`${d}/${c}_${d}_1.ogg`:`${d}/${c}.ogg`);}return s;}
const KO_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017,c018,c019_01,c019,c022,c023,c030,c032,c033,c034,c040,c041,c043_02,c043,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c103,c104,c105,c110,c111,c112_02,c112,c113,c121,c130,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514,c515,c520,c521,c522,c530,c532,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600,c601,c610,c620,c850_03,c850,c851,c852,c901,c907,c993","Npc_Comm:1":"c900,c902","Npc_Comm":"c017_unlock_Npc_Comm_1","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017,c018,c019_01,c019,c022,c023,c030,c032,c033,c034,c040,c041,c043_02,c043,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c103,c104,c105,c110,c111,c112_02,c112,c113,c121,c130,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514,c515,c520,c521,c522,c530,c532,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600,c601,c610,c620,c850_03,c850,c851,c852,c901,c907,c993","Shop_Buy":"c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Buy:1":"c907_CON,c928_CON","Shop_Enter":"c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Enter:1":"c907_CON,c928_CON","Shop_Touch":"c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3","Shop_Touch:1":"c907_CON,c928_CON"});
const ZH_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c022,c030,c032,c033,c040,c043_02,c043,c062,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c110,c111,c112_02,c112,c121,c130,c131,c132,c140,c141,c142,c143,c150,c160,c162_01,c162,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c321_01,c321,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c411,c430_02,c430,c431,c432,c450_02,c450,c451,c470_01,c470_02,c470,c500,c501,c502,c511_01,c511,c513_01,c513,c514,c520,c521,c550,c551,c580_01,c580,c590,c620,c8004,c8005,c850_03,c850,c851,c852,c901,c907","Npc_Comm:1":"c900,c902,c901","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c022,c030,c032,c033,c040,c043_02,c043,c062,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c110,c111,c112_02,c112,c121,c130,c131,c132,c140,c141,c142,c143,c150,c160,c162_01,c162,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c321_01,c321,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c411,c430_02,c430,c431,c432,c450_02,c450,c451,c470_01,c470_02,c470,c500,c501,c502,c511_01,c511,c513_01,c513,c514,c520,c521,c550,c551,c580_01,c580,c590,c620,c8004,c8005,c850_03,c850,c851,c852,c901,c907","Shop_Buy":"c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Buy:1":"c907_CON,c928_CON","Shop_Enter":"c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Enter:1":"c907_CON,c928_CON","Shop_Touch":"c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3","Shop_Touch:1":"c907_CON,c928_CON"});
const EN_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017_02,c017,c018,c019_01,c019,c020,c022,c023,c030_03,c030,c032,c033,c034,c040,c041,c043_02,c043,c060,c061,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082_01,c082_02,c082,c090_01,c090,c091_01,c091,c092,c093,c094_01,c094,c095,c100,c101_01,c101_02,c101,c102,c103_01,c103,c104,c105,c110,c111,c112_02,c112_03,c112,c113_01,c113,c120,c121,c130_01,c130,c131_01,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c161,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_01,c191_02,c191,c192_02,c192,c193,c194,c195,c200_01,c200,c201,c202,c203,c210_01,c210,c212,c220_01,c220,c221,c222_01,c222,c223_01,c223_02,c223,c224,c225_01,c225,c226,c230_01,c230,c231_01,c231,c232,c233_01,c233_02,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_01,c270_02,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290_01,c290,c291,c300,c301,c302,c303,c304,c305,c306,c307,c308,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330_02,c330,c331,c350_02,c350,c351_01,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391_01,c391,c392,c400_01,c400,c401_01,c401,c402,c403_01,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451_03,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514_01,c514,c515,c520_01,c520,c521,c522,c530,c532,c550_01,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600_01,c600,c601_01,c601,c610,c620,c841,c842,c850_03,c850,c851,c852,c860,c861,c862,c901,c907,c993","Npc_Comm:1":"c017_unlock,c019_unlock,c900,c901,c902","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017_02,c017,c018,c019_01,c019,c020,c022,c023,c030_03,c030,c032,c033,c034,c040,c041,c043_02,c043,c060,c061,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082_01,c082_02,c082,c090_01,c090,c091_01,c091,c092,c093,c094_01,c094,c095,c100,c101_01,c101_02,c101,c102,c103_01,c103,c104,c105,c110,c111,c112_02,c112_03,c112,c113_01,c113,c120,c121,c130_01,c130,c131_01,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c161,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_01,c191_02,c191,c192_02,c192,c193,c194,c195,c200_01,c200,c201,c202,c203,c210_01,c210,c212,c220_01,c220,c221,c222_01,c222,c223_01,c223_02,c223,c224,c225_01,c225,c226,c230_01,c230,c231_01,c231,c232,c233_01,c233_02,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_01,c270_02,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290_01,c290,c291,c300,c301,c302,c303,c304,c305,c306,c307,c308,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330_02,c330,c331,c350_02,c350,c351_01,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391_01,c391,c392,c400_01,c400,c401_01,c401,c402,c403_01,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451_03,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514_01,c514,c515,c520_01,c520,c521,c522,c530,c532,c550_01,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600_01,c600,c601_01,c601,c610,c620,c841,c842,c850_03,c850,c851,c852,c860,c861,c862,c901,c907,c993","Shop_Buy":"c907_CON_Shop_Buy_1,c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_1,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Enter":"c907_CON_Shop_Enter_1,c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_1,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Touch":"c907_CON_Shop_Touch_1,c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_1,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3"});
function getVoiceLang(){
  try{const v=localStorage.getItem(VOICE_LANG_KEY);return v==='ko'||v==='zh'||v==='en'?v:'ja';}catch{return 'ja';}
}
function setVoiceLang(v){
  try{localStorage.setItem(VOICE_LANG_KEY,v==='ko'||v==='zh'||v==='en'?v:'ja');}catch{}
}
function getVoiceKrFallback(){
  try{return localStorage.getItem(VOICE_KR_FALLBACK_KEY)!=='0';}catch{return true;}
}
function setVoiceKrFallback(on){
  try{localStorage.setItem(VOICE_KR_FALLBACK_KEY,on?'1':'0');}catch{}
}
window.NIKKE_VOICE_API={getVoiceLang,setVoiceLang,getVoiceKrFallback,setVoiceKrFallback,resolveVoiceClip}; // 调试/测试用句柄
function resolveVoiceClip(clip){
  if(!clip)return '';
  const toM4a=p=>String(p).replace(/\.(?:wav|ogg)$/i,'.m4a');
  const lang=getVoiceLang();
  if(lang==='ja')return toM4a(clip);
  const raw=String(clip).replace(/^voice\//,'');
  const rel=raw.replace(/\.(?:wav|m4a)$/i,'.ogg');
  // 统一压制为 .m4a (AAC)，兼容 PC / Android / iOS Safari 全端网页播放。
  if(lang==='ko'&&KO_VOICE_FILES.has(rel))return `voice-ko/${toM4a(rel)}`;
  if(lang==='zh'&&ZH_VOICE_FILES.has(rel))return `voice-zh/${toM4a(rel)}`;
  if(lang==='en'&&EN_VOICE_FILES.has(rel))return `voice-en/${toM4a(rel)}`;
  return getVoiceKrFallback()?toM4a(clip):'';
}
function startVoiceClip(clip){
  const resolved=resolveVoiceClip(clip);
  if(!resolved)return false;
  stopCharacterVoice();
  const voice=new Audio(nikkeAssetUrl(resolved));
  characterVoice=voice;
  notifyVoiceUi(true);
  voice.onended=voice.onerror=()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}};
  voice.play().catch(()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}});
  return true;
}
/* 一条台词由多段音频拼成时按顺序播放（如马士丁的「Entertainment / And entertainment」）。 */
function playVoiceSequence(clips){
  const list=(Array.isArray(clips)?clips:[clips]).filter(path=>typeof path==='string'&&path).map(resolveVoiceClip).filter(Boolean);
  if(!list.length||!save.sound||document.hidden)return false;
  stopCharacterVoice();
  const token=voiceSequenceToken;
  const step=index=>{
    if(token!==voiceSequenceToken||index>=list.length)return;
    const voice=new Audio(nikkeAssetUrl(list[index]));
    characterVoice=voice;
    notifyVoiceUi(true);
    voice.onended=()=>{
      if(token!==voiceSequenceToken)return;
      if(index+1>=list.length){
        if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}
        return;
      }
      step(index+1);
    };
    voice.onerror=()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}};
    voice.play().catch(()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}});
  };
  step(0);
  return true;
}
function playCharacterVoice(person){
  const voices=window.NIKKE_CARD_DATA.voices;
  if(!voices||!save.sound||document.hidden||nikkeCardTier(person)<2)return;
  if(npcGiftVoiceOverride){
    const clip=npcGiftVoiceOverride;npcGiftVoiceOverride=null;
    if(Array.isArray(clip))playVoiceSequence(clip);
    else startVoiceClip(clip);
    return;
  }
  const artwork=nikkeArtwork(nikkeForPerson(person),person);
  if(!artwork)return;
  if(artwork.family==='cg'){
    // 插画也有自己的内置语音：翻出/开包时和爆裂卡一样自动播放。
    if(!voiceClipsForArtwork(artwork).length)return;
  }else if(artwork.family!=='burst'){
    // 立绘卡默认不出声；没有对应爆裂卡的角色才在翻出时播放自己的语音（如真·马士丁 C9022、马士丁 NPC 立绘）。
    if(artwork.burstArtworkId)return;
  }
  const rawClips=voiceClipsForArtwork(artwork);
  const clips=getVoiceLang()!=='ja'&&!getVoiceKrFallback()?rawClips.filter(c=>resolveVoiceClip(c)):rawClips;
  if(!clips?.length)return;
  // SR+ burst cards use the two available voice lines; one is chosen at random.
  startVoiceClip(pick(clips.slice(0,2),Math.random));
}
function replayVoiceFor(personOrArtwork){
  if(!personOrArtwork||document.hidden)return false;
  const rawClips=personOrArtwork.key
    ?voiceClipsForPerson(personOrArtwork)
    :voiceClipsForArtwork(personOrArtwork);
  const clips=getVoiceLang()!=='ja'&&!getVoiceKrFallback()?rawClips.filter(c=>resolveVoiceClip(c)):rawClips;
  if(!clips.length)return false;
  const clip=clips[voiceReplayOffset%clips.length];
  voiceReplayOffset++;
  return startVoiceClip(clip);
}
/* 插画 CG 的 BGM：由工作台写入 illustrationBgm，图鉴里手动播放/暂停。 */
let illustrationBgm=null,illustrationBgmId=null,illustrationBgmToken=0,illustrationBgmFade=0;
function illustrationBgmEntry(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  return id?window.NIKKE_CARD_DATA?.illustrationBgm?.[id]||null:null;
}
function isIllustrationBgmPlaying(id){
  return !!illustrationBgm&&(!id||illustrationBgmId===id)&&!illustrationBgm.paused;
}
function notifyBgmUi(){
  document.dispatchEvent(new CustomEvent('nikke-bgm-state',{detail:{id:illustrationBgmId,playing:isIllustrationBgmPlaying()}}));
}
function stopIllustrationBgm(){
  const player=illustrationBgm,wasPlaying=!!player&&!player.paused;
  illustrationBgm=null;illustrationBgmId=null;illustrationBgmToken++;
  clearInterval(illustrationBgmFade);illustrationBgmFade=0;
  if(player){
    player.pause();
    player.removeAttribute('src');
    player.load?.();
  }
  if(wasPlaying)notifyBgmUi();
}
function playIllustrationBgm(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  const entry=illustrationBgmEntry(id);
  if(!id||!entry?.file||!save.sound||document.hidden)return false;
  stopIllustrationBgm();
  const player=new Audio(nikkeAssetUrl(entry.file));
  player.loop=entry.loop!==false;
  player.volume=0;
  player.preload='auto';
  illustrationBgm=player;illustrationBgmId=id;
  const token=++illustrationBgmToken;
  const rawVolume=Number(entry.volume);
  const target=Number.isFinite(rawVolume)?Math.max(0,Math.min(1,rawVolume)):0.7;
  const fail=()=>{
    if(token!==illustrationBgmToken)return;
    illustrationBgm=null;illustrationBgmId=null;
    clearInterval(illustrationBgmFade);illustrationBgmFade=0;
    notifyBgmUi();
  };
  player.onerror=fail;
  player.onended=()=>{
    if(token!==illustrationBgmToken)return;
    illustrationBgm=null;illustrationBgmId=null;
    clearInterval(illustrationBgmFade);illustrationBgmFade=0;
    notifyBgmUi();
  };
  player.play().then(()=>{
    if(token!==illustrationBgmToken)return;
    const started=performance.now();
    notifyBgmUi();
    clearInterval(illustrationBgmFade);
    illustrationBgmFade=setInterval(()=>{
      if(token!==illustrationBgmToken||!illustrationBgm){clearInterval(illustrationBgmFade);illustrationBgmFade=0;return;}
      const progress=Math.min(1,(performance.now()-started)/650);
      illustrationBgm.volume=target*progress;
      if(progress>=1){clearInterval(illustrationBgmFade);illustrationBgmFade=0;}
    },30);
  }).catch(fail);
  return true;
}
function toggleIllustrationBgm(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  if(isIllustrationBgmPlaying(id)){stopIllustrationBgm();return false;}
  return playIllustrationBgm(id);
}
function makeAudioBus(engine){
  const {context,mix,impulse,active}=engine;
  const output=context.createGain(),reverb=context.createConvolver(),returnGain=context.createGain(),sources=new Set();
  output.connect(mix);
  reverb.buffer=impulse;returnGain.gain.value=.24;
  reverb.connect(returnGain);returnGain.connect(output);
  function play(source,start,end,gain,filter=null,wet=0,offset){
    const send=wet?context.createGain():null;
    if(send){send.gain.value=wet;gain.connect(send);send.connect(reverb);}
    gain.connect(output);
    if(filter){source.connect(filter);filter.connect(gain);}
    else source.connect(gain);
    sources.add(source);active.add(source);
    source.onended=()=>{
      sources.delete(source);active.delete(source);
      source.disconnect();filter?.disconnect();gain.disconnect();send?.disconnect();
    };
    if(offset===undefined)source.start(start);
    else source.start(start,offset);
    if(end!==null)source.stop(end);
  }
  function envelope(gain,t,attack,release,volume){
    const level=gain.gain;
    level.setValueAtTime(.0001,t);
    level.exponentialRampToValueAtTime(volume,t+attack);
    level.exponentialRampToValueAtTime(.0001,t+attack+release);
  }
  function tone(type,from,to,t,duration,volume,wet=0,attack=.008){
    if(active.size>=MAX_SOUND_SOURCES)return;
    const source=context.createOscillator(),gain=context.createGain();
    source.type=type;source.frequency.setValueAtTime(from,t);
    source.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(gain,t,attack,duration-attack,volume);
    play(source,t,t+duration+.018,gain,null,wet);
  }
  function bell(frequency,t,duration,volume,wet=.32){
    tone('sine',frequency,frequency,t,duration,volume,wet,.004);
    if(active.size<42&&frequency<2500&&volume>=.035){
      tone('sine',frequency*2.76,frequency*2.76,t,duration*.6,volume*.19,wet,.004);
    }
  }
  function pad(notes,t,duration,volume){
    for(const n of notes){
      tone('triangle',NOTE[n],NOTE[n],t,duration,volume,.45,duration*.23);
    }
  }
  function hiss(t,duration,volume,{type='bandpass',from=2000,to=from,q=1,attack=.009,wet=.16}={}){
    if(active.size>=MAX_SOUND_SOURCES)return;
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=engine.noise;source.loop=true;
    filter.type=type;filter.Q.value=q;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(gain,t,attack,duration-attack,volume);
    play(source,t,t+duration+.018,gain,filter,wet,AUDIO_NOISE()*.75);
  }
  function thump(t,from,to,duration,volume){
    tone('sine',from,to,t,duration,volume,0,.007);
  }
  return {output,sources,play,tone,bell,pad,hiss,thump};
}
function createAudioEngine(context){
  const mix=context.createBiquadFilter(),compressor=context.createDynamicsCompressor(),output=context.createGain();
  mix.type='highpass';mix.frequency.value=58;mix.Q.value=.707;
  compressor.threshold.value=-17;compressor.knee.value=12;compressor.ratio.value=5;
  compressor.attack.value=.003;compressor.release.value=.14;
  output.gain.value=.76;
  mix.connect(compressor);compressor.connect(output);output.connect(context.destination);
  // A short impulse keeps the tactile cues clear and limits processing on phones.
  const samples=Math.ceil(context.sampleRate*.48),impulse=context.createBuffer(2,samples,context.sampleRate);
  for(let channel=0;channel<impulse.numberOfChannels;channel++){
    const data=impulse.getChannelData(channel);
    for(let i=0;i<samples;i++){
      const decay=1-i/samples;
      data[i]=(AUDIO_NOISE()*2-1)*decay*decay*decay*Math.min(1,i/280);
    }
  }
  const noise=context.createBuffer(1,context.sampleRate,context.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=AUDIO_NOISE()*2-1;
  const engine={context,mix,output,impulse,noise,active:new Set(),resume:null,reveal:null};
  engine.ui=makeAudioBus(engine);
  return engine;
}
function stopPackagedSounds(){
  for(const player of packagedSoundPlayers){player.pause();player.removeAttribute('src');packagedSoundPlayers.delete(player);}
}
function playPackagedSound(file){
  if(!file||typeof Audio==='undefined'||typeof nikkeAssetUrl!=='function')return false;
  const player=new Audio(nikkeAssetUrl(file));
  player.preload='auto';player.volume=.8;packagedSoundPlayers.add(player);
  const cleanup=()=>packagedSoundPlayers.delete(player);
  player.addEventListener('ended',cleanup,{once:true});player.addEventListener('error',cleanup,{once:true});
  player.play().catch(cleanup);
  return true;
}
function stopGameAudio(immediate=false){
  stopIllustrationBgm();
  stopCharacterVoice();
  stopPackagedSounds();
  if(!audioEngine)return;
  const {context,output}=audioEngine;
  audioEngine=null;tearNodes=null;
  const close=()=>{if(context.state!=='closed')context.close().catch(()=>{});};
  if(immediate||context.state!=='running'){close();return;}
  output.gain.setTargetAtTime(0,context.currentTime,.008);
  setTimeout(close,45);
}
function startGameAudio(){
  if(!save.sound||document.hidden)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(audioNeedsRebuild){audioNeedsRebuild=false;stopGameAudio(true);}
  if(['closed','interrupted'].includes(audioEngine?.context.state))stopGameAudio(true);
  if(!audioEngine){
    let context;
    try{
      context=new Context();audioEngine=createAudioEngine(context);
    }catch{
      if(context&&context.state!=='closed')context.close().catch(()=>{});
      return;
    }
  }
  const engine=audioEngine;
  if(engine.context.state!=='running'&&!engine.resume){
    engine.resume=engine.context.resume().catch(()=>{}).finally(()=>{engine.resume=null;});
  }
}
function audio(){
  const context=audioEngine?.context;
  return save.sound&&!document.hidden&&context?.state==='running'?context:null;
}
function stopRevealAudio(){
  stopCharacterVoice();
  revealAudioVersion++;
  const engine=audioEngine,bus=engine?.reveal;
  if(!bus)return;
  engine.reveal=null;
  const end=engine.context.currentTime+.045;
  bus.output.gain.setTargetAtTime(0,engine.context.currentTime,.008);
  for(const source of bus.sources)source.stop(end);
  setTimeout(()=>bus.output.disconnect(),55);
}
const NOTE={D3:146.83,A3:220,D4:293.66,E4:329.63,Fs4:369.99,A4:440,Cs5:554.37,D5:587.33,E5:659.25,Fs5:739.99,A5:880,Cs6:1108.73,D6:1174.66,E6:1318.51,Fs6:1479.98,A6:1760,D7:2349.32};
let lastCellSound=-Infinity;
function sfx(kind,tier=0,reveal=false){
  if(!save.sound||document.hidden)return;
  const packagedAction=PACKAGED_SOUND_ACTIONS[kind];
  if(packagedAction){
    const file=window.NIKKE_CARD_DATA?.soundEffects?.[packagedAction[0]]||(kind==='commonReward'?'sfx/common_reward.ogg':'');
    if(file&&playPackagedSound(file))return;
    kind=packagedAction[1];
  }
  const engine=audioEngine;
  if(!engine)return;
  const calledAt=performance.now(),version=revealAudioVersion;
  const play=()=>{
    if(engine!==audioEngine||!audio()||(reveal&&version!==revealAudioVersion))return;
    if(kind==='cell'){
      if(calledAt-lastCellSound<45)return;
      lastCellSound=calledAt;
    }
    try{
      const bus=reveal?(engine.reveal??=makeAudioBus(engine)):engine.ui;
      playSoundEffect(bus,kind,tier,engine.context.currentTime+.014);
    }catch(e){console.warn('Sound effect interrupted',e);}
  };
  if(audio())play();
  else engine.resume?.then(()=>{if(performance.now()-calledAt<160)play();});
}
function playSoundEffect({bell,pad,hiss,thump,tone},kind,tier,t){
  const arp=(notes,step,volume,decay,offset=0)=>notes.forEach((n,i)=>bell(NOTE[n],t+offset+i*step,decay,volume*(1-i*.035)));
  if(kind==='tick'){bell(1350,t,.067,.044,.12);}
  else if(kind==='fav'){arp(['D6','A6'],.085,.073,.23);}
  else if(kind==='unfav'){bell(NOTE.A5,t,.16,.048,.14);}
  else if(kind==='sheet'){hiss(t,.13,.05,{type:'lowpass',from:1900,to:640});bell(NOTE.A5,t,.18,.042,.15);}
  else if(kind==='nav'){hiss(t,.09,.062,{from:650,to:1450,q:.74});}
  else if(kind==='claim'){
    thump(t,176,95,.16,.22);hiss(t,.18,.11,{from:1350,to:3700,q:.86});
    arp(['A5','D6','Fs6'],.084,.102,.42,.044);
  }else if(kind==='cell'){
    const step=[0,2,4,7,9,12,14,16,19,21][tier%10];
    bell(587*Math.pow(2,step/12),t,.146,.062,.13);
  }else if(kind==='levelParty'){
    thump(t,168,68,.26,.25);pad(['D4','A4','Fs5'],t,.85,.034);
    arp(['D5','Fs5','A5','D6','Fs6','A6'],.092,.096,.52,.045);
    bell(NOTE.D7,t+.67,.88,.076);
  }else if(kind==='levelUp'){
    thump(t,155,82,.3,.23);hiss(t,.36,.079,{from:700,to:5700,attack:.24});
    arp(['D5','Fs5','A5','D6','Fs6'],.069,.079,.42);
  }else if(kind==='tear'){
    const duration=motion.matches ? .19 : .64,count=motion.matches?4:11;
    hiss(t,duration,.24,{from:1150,to:3450,q:.95,attack:.02,wet:.04});
    for(let i=0;i<count;i++){
      const at=t+duration*.88*Math.pow(i/count,.78);
      hiss(at,.043,.093+AUDIO_NOISE()*.06,{from:2200+AUDIO_NOISE()*3200,q:2.7,wet:.06});
    }
    thump(t,195,102,.09,.123);
  }else if(kind==='burst'){
    thump(t,166,67,.31+tier*.025,.26+tier*.038);
    hiss(t,.29,.19,{from:1900+tier*265,to:710,attack:.02,wet:.095});
    for(let i=0;i<1+tier;i++)bell(1850+i*330,t+.05+i*.039,.25,.028+tier*.006,.27);
  }else if(kind==='flip'){
    hiss(t,.18,.126,{from:730,to:3800,q:.83,attack:.044,wet:.08});
    hiss(t+.115,.11,.052,{type:'lowpass',from:2700,to:900,wet:.08});
  }else if(kind==='swell'){
    hiss(t,1.18,.125,{from:420,to:2050,q:.64,attack:.77,wet:.36});
    pad(['D3','A3','D4'],t,1.42,.043);
    tone('sine',185,370,t+.4,.73,.053,.28,.48);
  }else if(kind==='ssrIntro'){
    hiss(t,.38,.13,{from:860,to:6700,attack:.3,wet:.38});
    thump(t+.33,143,60,.68,.32);
    pad(['D3','A3','D4','Fs4'],t+.34,1.76,.045);
    arp(['A4','D5','Fs5','A5','D6','Fs6'],.067,.073,.7,.42);
  }else if(kind==='urBuild'){
    const starts=[.45,1.2,1.8,2.25],pitches=['D4','Fs4','A4','D5'];
    hiss(t,1.98,.13,{from:560,to:6300,q:.74,attack:1.62,wet:.42});
    tone('sine',147,293,t,1.98,.114,.26,1.65);
    starts.forEach((start,i)=>{
      thump(t+start,144+i*11,65,.3,.23+i*.061);
      bell(NOTE[pitches[i]],t+start+.045,.38,.084+i*.013,.47);
    });
    arp(['D5','Fs5','A5','D6','E6','Fs6'],.067,.088,.42,1.46);
  }else if(kind==='urDrop'){
    thump(t,182,61,.58,.67);
    hiss(t,.83,.215,{type:'lowpass',from:5700,to:350,wet:.45});
    pad(['D3','A3','D4','Fs4','A4','Cs5'],t,2.05,.06);
    arp(['D7','A6','Fs6','D6','A5','Fs5'],.066,.14,.79,.055);
    for(let wave=0;wave<4;wave++){
      const start=.9+wave*.95;
      arp(wave<2?['D5','Fs5','A5','D6']:['Fs5','A5','D6'],.075,.071,.38,start);
      thump(t+start+.42,156,70,.24,.19);
    }
  }else if(kind==='urShimmer'){
    hiss(t,1.07,.105,{type:'highpass',from:2800,to:5400,attack:.3,wet:.42});
    arp(['Fs6','D7','A6','E6','D7','Fs6'],.135,.06,.43,.05);
  }else if(kind==='urLand'){
    thump(t,166,69,.45,.44);hiss(t,.44,.13,{from:3500,to:760,wet:.37});
    pad(['D3','A3','D4','Fs4','A4'],t,1.48,.061);
    arp(['D5','Fs5','A5','D6','A6','D7'],.061,.12,.88,.056);
  }else if(kind==='reveal'){
    if(tier===0){bell(NOTE.A5,t,.24,.074,.19);hiss(t,.07,.045,{from:2300,to:960,wet:.05});}
    else if(tier===1){arp(['D5','A5','D6'],.079,.103,.4);}
    else if(tier===2){
      thump(t,158,73,.26,.25);pad(['D4','A4','Fs4'],t,.86,.036);
      arp(['D5','Fs5','A5','D6','Fs6'],.076,.118,.54,.029);
    }else if(tier===3){
      thump(t,181,66,.35,.36);pad(['D3','A3','D4','Fs4','A4'],t,1.18,.05);
      arp(['D5','Fs5','A5','D6','Fs6','A6'],.07,.13,.68,.041);
      bell(NOTE.D7,t+.48,.75,.11,.49);
    }else{
      thump(t,187,63,.48,.49);pad(['D3','A3','D4','Fs4','A4'],t,1.48,.061);
      arp(['D5','E5','Fs5','A5','Cs6','D6','Fs6','A6','D7'],.058,.13,.84,.027);
    }
  }
}
function tearStart(){
  if(!audio()||tearNodes||audioEngine.active.size>=MAX_SOUND_SOURCES)return;
  const {context,noise,ui}=audioEngine;
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
  source.buffer=noise;source.loop=true;
  filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=1.05;
  gain.gain.value=0;
  ui.play(source,context.currentTime,null,gain,filter);
  tearNodes={source,filter,gain,lastGrain:-Infinity};
}
function tearDrive(speed,p){
  if(!audio())return;
  if(!tearNodes)tearStart();
  if(!tearNodes)return;
  const t=audioEngine.context.currentTime,{gain,filter}=tearNodes;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(Math.min(.25,speed*5.5),t,.015);
  gain.gain.setTargetAtTime(0,t+.065,.04);
  filter.frequency.setTargetAtTime(1500+p*2500,t,.025);
  if(speed>.005&&t-tearNodes.lastGrain>=.045){
    audioEngine.ui.hiss(t,.045,.09+Math.min(speed,.1)*.45,{from:2300+AUDIO_NOISE()*2800,q:2.65,wet:.07});
    tearNodes.lastGrain=t;
  }
}
function tearStop(){
  if(!tearNodes)return;
  const {source,gain}=tearNodes,t=audioEngine.context.currentTime;tearNodes=null;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0,t,.012);source.stop(t+.065);
}
function onAudioGesture(event){
  if(!event.isTrusted||(event.type==='pointerdown'&&event.pointerType!=='mouse'))return;
  startGameAudio();
  if(typeof startBgm==='function')startBgm();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(isIosAudio&&audioEngine)audioNeedsRebuild=true;stopGameAudio(true);}});
window.addEventListener('pagehide',()=>stopGameAudio(true));
// Pointer release unlocks audio on touch devices where pointer-down does not grant activation.
for(const event of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(event,onAudioGesture,{capture:true,passive:true});
}

/* ---------- 主题 BGM：顶部胶囊按钮单独控制，不跟音效开关联动 ---------- */
const BGM_STORAGE_KEY='nikke-card-archive-bgm-v1';
const BGM_FILE='bgm/card_theme.ogg';
const BGM_VOLUME=.16;
let bgmElement=null,bgmWanted=false,bgmFadeTimer=0;
try{bgmWanted=localStorage.getItem(BGM_STORAGE_KEY)==='1';}catch(e){}
function bgmEnabled(){return bgmWanted;}
function bgmAudio(){
  if(bgmElement)return bgmElement;
  const audio=new Audio(nikkeAssetUrl(BGM_FILE));
  audio.loop=true;audio.preload='auto';audio.volume=0;
  // 浏览器拒绝自动播放时会抛错，等下一次点击/按键再重试。
  audio.addEventListener('playing',()=>bgmFadeTo(BGM_VOLUME,900));
  bgmElement=audio;
  return audio;
}
function bgmFadeTo(target,ms=420){
  if(!bgmElement)return;
  clearInterval(bgmFadeTimer);
  const audio=bgmElement,from=audio.volume,steps=Math.max(1,Math.round(ms/40));
  let step=0;
  bgmFadeTimer=setInterval(()=>{
    step++;
    const k=step/steps;
    audio.volume=Math.max(0,Math.min(1,from+(target-from)*Math.min(1,k)));
    if(k>=1)clearInterval(bgmFadeTimer);
  },40);
}
function startBgm(){
  if(!bgmWanted||document.hidden)return;
  const audio=bgmAudio();
  if(!audio.paused)return;
  audio.volume=0;
  const played=audio.play();
  if(played&&typeof played.catch==='function')played.catch(()=>{});
}
function stopBgm(){
  if(!bgmElement||bgmElement.paused)return;
  bgmFadeTo(0,320);
  const audio=bgmElement;
  setTimeout(()=>{if(audio!==bgmElement||bgmWanted)return;audio.pause();},360);
}
function updateBgmButton(){
  const button=byId('bgmButton');
  if(!button)return;
  button.setAttribute('aria-pressed',String(bgmWanted));
  button.classList.toggle('bgm-on',bgmWanted);
  button.title=bgmWanted?'关闭 BGM':'开启 BGM';
  button.setAttribute('aria-label',bgmWanted?'背景音乐播放中':'背景音乐已关闭');
}
function toggleBgm(){
  if(bgmWanted){bgmWanted=false;stopBgm();}
  else{bgmWanted=true;startBgm();}
  try{localStorage.setItem(BGM_STORAGE_KEY,bgmWanted?'1':'0');}catch(e){}
  updateBgmButton();
  return bgmWanted;
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(bgmElement)bgmElement.pause();}
  else startBgm();
});
window.addEventListener('pagehide',()=>{if(bgmElement)bgmElement.pause();});
updateBgmButton();
startBgm();

const sprites=new Map();

/* ---------- Crown Kingdom Natural-Time Day / Dusk / Night Theme ---------- */
function resolveSkyState(nowMs=Date.now()){
  const d=new Date(nowMs);
  const h=d.getHours()+d.getMinutes()/60;
  const theme=h>=5.5&&h<18.5?'day':'night';
  let phase='night',castleThemeKey='night';
  if(h>=6&&h<16.5){phase='day';castleThemeKey='day';}
  else if((h>=5.5&&h<6)||(h>=16.5&&h<18.5)){phase=h<6?'dawn':'dusk';castleThemeKey='dusk';}
  return {theme,phase,castleThemeKey};
}
let currentTheme='night',currentSkyPhase='night',castleThemeKey='night',easterEggsBooted=false;
function updateThemeButton(){}
function applyTheme(nowMs=Date.now()){
  const st=resolveSkyState(nowMs);
  currentTheme=st.theme;
  currentSkyPhase=st.phase;
  castleThemeKey=st.castleThemeKey;
  const root=document.documentElement;
  root.dataset.themeMode='auto';
  root.dataset.theme=st.theme;
  root.dataset.skyPhase=st.phase;
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',currentTheme==='day'?'#f4ede0':'#121017');
  if(typeof sky!=='undefined'&&sky.width)drawSky(performance.now());
}

/* ---------- Crown Kingdom atmospheric sky motes ---------- */
const sky=byId('sky'),skyCtx=sky.getContext('2d');
let sunMotes=[],sparkles=[],nightStars=[],bokeh=[],skyDpr=1,skyRaf=0,skyDrawnAt=0;
applyTheme(Date.now());
function sizeSky(){
  skyDpr=Math.min(window.devicePixelRatio||1,mobileRender?1.25:1.75);
  sky.width=Math.max(1,Math.round(innerWidth*skyDpr));
  sky.height=Math.max(1,Math.round(innerHeight*skyDpr));
  const rng=randomFor(1000,0x57a2);
  const moteCount=mobileRender?18:32;
  sunMotes=Array.from({length:moteCount},()=>{
    const depth=rng();
    return {x:rng(),y:rng(),vx:(rng()-.5)*.0045,vy:-.0035-rng()*.0065,r:(1.1+depth*2.2)*skyDpr,a:.16+depth*.35,speed:.5+rng()*1.1,phase:rng()*TAU,tint:rng()};
  });
  const spCount=mobileRender?8:14;
  sparkles=Array.from({length:spCount},()=>{
    const depth=rng();
    return {x:.06+rng()*.88,y:.05+rng()*.54,r:(2.4+depth*3.8)*skyDpr,a:.2+depth*.4,speed:.65+rng()*1.1,phase:rng()*TAU,warm:rng()<.72};
  });
  drawSky(performance.now());
}
function drawDiamondGlint(ctx,x,y,r){
  ctx.beginPath();
  ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r,y);
  ctx.quadraticCurveTo(x,y,x,y-r);ctx.closePath();ctx.fill();
}
function drawSky(now){
  const w=sky.width,h=sky.height,t=now/1000,isDay=currentTheme==='day';
  skyCtx.setTransform(1,0,0,1,0,0);
  skyCtx.globalCompositeOperation=isDay?'source-over':'lighter';
  skyCtx.clearRect(0,0,w,h);
  for(const m of sunMotes){
    const mx=((m.x+t*m.vx)%1+1)%1*w,my=((m.y+t*m.vy)%1+1)%1*h;
    const shimmer=motion.matches?1:.52+.48*Math.sin(t*m.speed+m.phase);
    skyCtx.globalAlpha=m.a*(isDay?.4:.45)*shimmer;
    skyCtx.fillStyle=isDay?(m.tint<.55?'#c48e28':m.tint<.85?'#e2b254':'#fffaf0'):(m.tint<.65?'#f2cc78':'#ffeeb8');
    skyCtx.beginPath();skyCtx.arc(mx,my,m.r*(isDay?1:.8),0,TAU);skyCtx.fill();
  }
  for(const sp of sparkles){
    const twinkle=motion.matches?1:.4+.6*Math.sin(t*sp.speed+sp.phase);
    skyCtx.globalAlpha=sp.a*(isDay?.38:.5)*twinkle;
    skyCtx.fillStyle=isDay?(sp.warm?'#b98120':'#ffffff'):(sp.warm?'#ffe9ad':'#dce8ff');
    drawDiamondGlint(skyCtx,sp.x*w,sp.y*h,sp.r*(.82+.18*twinkle));
  }
  skyCtx.globalAlpha=1;skyCtx.globalCompositeOperation='source-over';
}

/* ---------- 2D Cel-Shaded Castle Background & Interactive Easter Eggs ---------- */
const castleCanvas=byId('castleCanvas');
const castleCtx=castleCanvas?castleCanvas.getContext('2d'):null;
const easterToast=byId('easterToast');
const CASTLE_VIRTUAL_W=1280,CASTLE_VIRTUAL_H=720,CASTLE_SCENE_SCALE=0.8;
const CASTLE_THEMES={
  day:{
    outline:'#3e2f2b',outlineFar:'#7b8798',skyTop:'#82b4e6',skyBottom:'#c8e3f8',
    cloudLit:'#ffffff',cloudShade:'#d6e4f2',mountainFar:'#a5b7cf',mountainNear:'#94a8c4',
    farTowerLit:'#dedfe3',farTowerShade:'#c6cbd4',farTowerSlit:'#9ca5b3',
    keepWallLit:'#c8948c',keepWallShade:'#ad7870',keepTrim:'#e2d8d0',keepTrimShade:'#c7bbb2',
    keepRoof:'#9aa0a8',keepRoofShade:'#7d838c',sageAccent:'#9bbba8',gold:'#f5d469',goldDark:'#c99b38',
    wallLit:'#c6b8aa',wallShade:'#99897b',wallCrack:'#877669',wallCap:'#a85e4d',
    bastionLit:'#d4c7ba',bastionShade:'#b0a193',shieldBlue:'#3f5473',shieldBlueLit:'#547099',
    gateRedLit:'#ac5d4b',gateRedShade:'#8d483a',turretDark:'#5a4033',turretDarkShade:'#422d23',
    nicheDark:'#4a352c',doorBlue:'#56647a',doorBlueShade:'#3d4859',
    grassTop:'#a7af64',grassBottom:'#8b954d',road:'#bfa178',roadShade:'#a6875f',
    wood:'#6e513e',woodShade:'#523b2c',treeTrunkLit:'#7d5840',treeTrunkShade:'#593d2b',
    treeLeafLit:'#8eb868',treeLeafMid:'#6f9c52',treeLeafShade:'#527841',
    appleRed:'#d94c43',appleHighlight:'#ffd6cf',spark:'#ffe24a',windowGlow:null,overlayTint:null
  },
  dusk:{
    outline:'#362324',outlineFar:'#8a6f7a',skyTop:'#566494',skyBottom:'#f2a97e',
    cloudLit:'#ffe1c2',cloudShade:'#d49aa0',mountainFar:'#9c7d96',mountainNear:'#836782',
    farTowerLit:'#d9bec2',farTowerShade:'#b599a3',farTowerSlit:'#876d78',
    keepWallLit:'#cc8278',keepWallShade:'#a35f59',keepTrim:'#e6cfc2',keepTrimShade:'#bfa599',
    keepRoof:'#8a7f91',keepRoofShade:'#695f70',sageAccent:'#94a698',gold:'#ffd666',goldDark:'#c4862d',
    wallLit:'#c4a998',wallShade:'#94786a',wallCrack:'#7d6357',wallCap:'#a85343',
    bastionLit:'#d1b7a7',bastionShade:'#a68c7e',shieldBlue:'#3b4a6b',shieldBlueLit:'#4f628c',
    gateRedLit:'#ad5342',gateRedShade:'#853a2e',turretDark:'#52352b',turretDarkShade:'#3b241d',
    nicheDark:'#402923',doorBlue:'#4f5770',doorBlueShade:'#373c52',
    grassTop:'#96944e',grassBottom:'#757539',road:'#b58d65',roadShade:'#96714d',
    wood:'#5e4031',woodShade:'#422c21',treeTrunkLit:'#6b4737',treeTrunkShade:'#4a2f24',
    treeLeafLit:'#879c52',treeLeafMid:'#667d42',treeLeafShade:'#495e34',
    appleRed:'#cc453b',appleHighlight:'#ffc4b8',spark:'#ffe24a',
    windowGlow:'rgba(255, 224, 130, 0.75)',overlayTint:'rgba(255, 140, 70, 0.08)'
  },
  night:{
    outline:'#1d1c26',outlineFar:'#3d4761',skyTop:'#182442',skyBottom:'#394f7a',
    cloudLit:'#60769e',cloudShade:'#3f5278',mountainFar:'#324263',mountainNear:'#273552',
    farTowerLit:'#5f6c85',farTowerShade:'#48546b',farTowerSlit:'#2d374a',
    keepWallLit:'#6f5c6e',keepWallShade:'#544454',keepTrim:'#8b8a9c',keepTrimShade:'#6c6c7d',
    keepRoof:'#4c546b',keepRoofShade:'#373e52',sageAccent:'#587570',gold:'#ffe17d',goldDark:'#b38d32',
    wallLit:'#6c6b78',wallShade:'#504f5c',wallCrack:'#3d3c47',wallCap:'#6e4547',
    bastionLit:'#787785',bastionShade:'#5a5966',shieldBlue:'#2a3c5c',shieldBlueLit:'#3b527a',
    gateRedLit:'#6e4142',gateRedShade:'#522f31',turretDark:'#362b30',turretDarkShade:'#241c20',
    nicheDark:'#211c24',doorBlue:'#354057',doorBlueShade:'#232a3b',
    grassTop:'#455447',grassBottom:'#334036',road:'#635b57',roadShade:'#4d4643',
    wood:'#3d312e',woodShade:'#29201e',treeTrunkLit:'#473936',treeTrunkShade:'#302624',
    treeLeafLit:'#486b58',treeLeafMid:'#365446',treeLeafShade:'#263d35',
    appleRed:'#8c383b',appleHighlight:'#d98b8b',spark:'#ffe866',
    windowGlow:'rgba(255, 220, 120, 0.92)',overlayTint:'rgba(20, 35, 75, 0.14)'
  }
};
const CASTLE_CLOUDS=[
  {x:40,y:80,s:1.15,speed:6,puffs:[[-45,5,42],[0,-14,52],[48,2,40]]},
  {x:110,y:230,s:.95,speed:4,puffs:[[-55,6,32],[-10,-8,38],[45,4,30]]},
  {x:350,y:195,s:1.25,speed:7,puffs:[[-60,8,44],[-10,-18,56],[48,-4,46],[86,12,30]]},
  {x:640,y:78,s:1.45,speed:5,puffs:[[-85,8,48],[-25,-20,62],[45,-12,54],[98,6,42]]},
  {x:960,y:215,s:.9,speed:6.5,puffs:[[-42,6,28],[4,-10,36],[48,4,26]]},
  {x:1170,y:120,s:1.25,speed:5.5,puffs:[[-58,10,42],[-4,-14,52],[56,-2,44]]},
  {x:1030,y:330,s:.85,speed:3.8,puffs:[[-46,5,26],[0,-8,32],[46,5,24]]}
];
const CASTLE_STARS=Array.from({length:46},(_,i)=>({
  x:((i*197+73)%1240)+20,y:((i*113+31)%340)+18,r:(i%3===0)?2.1:1.3,phase:i*.7
}));

const SKY_CD_PREFIX='castle_sky_hour_';
const memoryHourCooldowns={bird:'',shootingStar:''};
function currentHourBucket(nowMs=Date.now()){
  const d=new Date(nowMs);
  return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}-${d.getHours()}`;
}
function getCooldownBucket(type){
  let stored='';
  try{stored=localStorage.getItem(SKY_CD_PREFIX+type)||'';}catch{}
  return stored||memoryHourCooldowns[type]||'';
}
function setHourCooldown(type){
  const bucket=currentHourBucket();
  memoryHourCooldowns[type]=bucket;
  try{localStorage.setItem(SKY_CD_PREFIX+type,bucket);}catch{}
  return bucket;
}
function isInSkyCooldown(type){
  return getCooldownBucket(type)===currentHourBucket();
}

const ambientBird={active:false,cooldown:2.2,x:-45,y:160,baseY:160,vx:110,vy:-6,dir:1,scale:1,age:0,flapPhase:0,flapSpeed:9.5,bobAmp:10,bobFreq:1.5};
const shootingStar={active:false,cooldown:2.0,t:0,duration:1.75,startX:0,startY:0,endX:0,endY:0,x:0,y:0,trail:[],sparkles:[],sparkTimer:0};
const clickEffects=[];
// Positioned at x=468 so >70% of the tree remains visible inside centered 9:16 mobile viewports while sitting on the left lawn in 16:9.
const appleTree={x:468,y:684,isShaking:false,shakeTime:0,shakeDuration:.9,leaves:[]};

let castleScale=1,castleOffsetX=0,castleOffsetY=0,castleDpr=1,castleTime=0,castleDrawnAt=0;
let lastPointerVirtual=null,skyTargetClaiming=false,easterToastTimer=0;

function sizeCastleCanvas(){
  if(!castleCanvas)return;
  const vw=innerWidth,vh=innerHeight;
  castleDpr=Math.min(window.devicePixelRatio||1,mobileRender?1.5:2);
  castleCanvas.width=Math.max(1,Math.round(vw*castleDpr));
  castleCanvas.height=Math.max(1,Math.round(vh*castleDpr));
  castleScale=Math.max(vw/CASTLE_VIRTUAL_W,vh/CASTLE_VIRTUAL_H);
  castleOffsetX=(vw-CASTLE_VIRTUAL_W*castleScale)/2;
  castleOffsetY=(vh-CASTLE_VIRTUAL_H*castleScale)/2;
}
function getVirtualCoords(clientX,clientY){
  const vx=(clientX-castleOffsetX)/castleScale;
  const vy=(clientY-castleOffsetY)/castleScale;
  return {
    x:CASTLE_VIRTUAL_W/2+(vx-CASTLE_VIRTUAL_W/2)/CASTLE_SCENE_SCALE,
    y:CASTLE_VIRTUAL_H+(vy-CASTLE_VIRTUAL_H)/CASTLE_SCENE_SCALE,
  };
}
function virtualToScreenCoords(vx,vy){
  const cx=CASTLE_VIRTUAL_W/2+(vx-CASTLE_VIRTUAL_W/2)*CASTLE_SCENE_SCALE;
  const cy=CASTLE_VIRTUAL_H+(vy-CASTLE_VIRTUAL_H)*CASTLE_SCENE_SCALE;
  return {x:castleOffsetX+cx*castleScale,y:castleOffsetY+cy*castleScale};
}
function canRunHomeEasterEgg(){
  if(typeof screen==='undefined'||screen!=='home')return false;
  if(typeof opening!=='undefined'&&opening)return false;
  if(typeof chestBusy!=='undefined'&&chestBusy)return false;
  if(typeof dialog!=='undefined'&&dialog.open)return false;
  if(typeof levelDialog!=='undefined'&&!levelDialog.hidden)return false;
  const npc=byId('npcComm');
  if(npc&&!npc.hidden)return false;
  return !document.hidden;
}
function showEasterToast(text){
  if(!easterToast||!text)return;
  clearTimeout(easterToastTimer);
  easterToast.textContent=text;
  easterToast.hidden=false;
  easterToast.classList.remove('is-in');
  void easterToast.offsetWidth;
  easterToast.classList.add('is-in');
  easterToastTimer=setTimeout(()=>{
    easterToast.classList.remove('is-in');
    setTimeout(()=>{if(!easterToast.classList.contains('is-in'))easterToast.hidden=true;},260);
  },3400);
}

function setStroke(c,color,lw=2){c.strokeStyle=color;c.lineWidth=lw;c.lineJoin='round';c.lineCap='round';}
function fillStrokeRect(c,x,y,w,h,fillColor,strokeColor,lw=2){
  if(fillColor){c.fillStyle=fillColor;c.fillRect(x,y,w,h);}
  if(strokeColor){setStroke(c,strokeColor,lw);c.strokeRect(x,y,w,h);}
}
function drawCrenellations(c,startX,endX,baseY,merlonW,gapW,merlonH,fillColor,strokeColor,lw=1.8){
  const step=merlonW+gapW;
  for(let x=startX;x+merlonW<=endX+.5;x+=step)fillStrokeRect(c,x,baseY-merlonH,merlonW,merlonH,fillColor,strokeColor,lw);
}
function drawGothicWindow(c,cx,topY,w,h,fillColor,trimColor,strokeColor,glowColor){
  const trace=(xc,ys,wd,ht)=>{
    const hw=wd/2,archH=Math.min(ht*.45,wd*.85),sy=ys+archH,by=ys+ht;
    c.beginPath();c.moveTo(xc-hw,by);c.lineTo(xc-hw,sy);
    c.quadraticCurveTo(xc-hw,ys+archH*.25,xc,ys);
    c.quadraticCurveTo(xc+hw,ys+archH*.25,xc+hw,sy);
    c.lineTo(xc+hw,by);c.closePath();
  };
  if(trimColor){trace(cx,topY-3,w+6,h+3);c.fillStyle=trimColor;c.fill();setStroke(c,strokeColor,1.5);c.stroke();}
  trace(cx,topY,w,h);c.fillStyle=glowColor||fillColor;c.fill();setStroke(c,strokeColor,1.6);c.stroke();
}
function drawDiamondStar(c,cx,cy,rx,ry,fillColor,strokeColor,lw=1.2){
  const irx=rx*.34,iry=ry*.34;
  c.beginPath();c.moveTo(cx,cy-ry);
  c.quadraticCurveTo(cx+irx*.5,cy-iry*.5,cx+rx,cy);
  c.quadraticCurveTo(cx+irx*.5,cy+iry*.5,cx,cy+ry);
  c.quadraticCurveTo(cx-irx*.5,cy+iry*.5,cx-rx,cy);
  c.quadraticCurveTo(cx-irx*.5,cy-iry*.5,cx,cy-ry);
  c.closePath();c.fillStyle=fillColor;c.fill();
  if(strokeColor){setStroke(c,strokeColor,lw);c.stroke();}
}
function drawSparkleStar(c,cx,cy,outerR,innerR,fillColor,rot=0){
  c.save();c.translate(cx,cy);c.rotate(rot);c.beginPath();
  for(let i=0;i<4;i++){
    const a0=(i*Math.PI)/2,aMid=a0+Math.PI/4;
    const xOut=Math.cos(a0)*outerR,yOut=Math.sin(a0)*outerR;
    const xIn=Math.cos(aMid)*innerR,yIn=Math.sin(aMid)*innerR;
    const xNext=Math.cos(a0+Math.PI/2)*outerR,yNext=Math.sin(a0+Math.PI/2)*outerR;
    if(i===0)c.moveTo(xOut,yOut);else c.lineTo(xOut,yOut);
    c.quadraticCurveTo(xIn*.75,yIn*.75,xNext,yNext);
  }
  c.closePath();c.fillStyle=fillColor;c.fill();c.restore();
}
function drawStarMoonEmblem(c,cx,cy,r,color){
  c.save();c.translate(cx,cy);
  const outerR=r,offsetAngle=-Math.PI*.28;
  c.rotate(offsetAngle);
  c.beginPath();
  c.arc(0,0,outerR,.56,Math.PI*2-.56,false);
  const tipX=Math.cos(.56)*outerR,tipY=Math.sin(.56)*outerR,innerCX=r*.36;
  const dx=tipX-innerCX,dy=tipY,dist=Math.hypot(dx,dy);
  c.arc(innerCX,0,dist,Math.atan2(-dy,dx),Math.atan2(dy,dx),true);
  c.closePath();c.fillStyle=color;c.fill();
  c.rotate(-offsetAngle);
  const sx=Math.cos(offsetAngle)*(r*.1),sy=Math.sin(offsetAngle)*(r*.1);
  c.strokeStyle=color;c.lineCap='round';
  for(let i=0;i<8;i++){
    const ang=(i*Math.PI)/4,isMain=i%2===0;
    const len=isMain?r*.98:r*.72;
    c.lineWidth=Math.max(1.1,r*(isMain?.105:.075));
    c.beginPath();c.moveTo(sx,sy);
    c.lineTo(sx+Math.cos(ang)*len,sy+Math.sin(ang)*len);c.stroke();
  }
  c.beginPath();c.arc(sx,sy,Math.max(1.3,r*.14),0,Math.PI*2);c.fillStyle=color;c.fill();
  c.restore();
}
function drawMiniShield(c,cx,cy,w,h,theme,hasStar=true){
  const hw=w/2,hh=h/2;
  c.save();c.translate(cx,cy);
  c.beginPath();c.moveTo(-hw,-hh);c.lineTo(hw,-hh);c.lineTo(hw,hh*.2);
  c.quadraticCurveTo(hw*.85,hh*.8,0,hh);c.quadraticCurveTo(-hw*.85,hh*.8,-hw,hh*.2);c.closePath();
  c.fillStyle=theme.keepTrim;c.fill();setStroke(c,theme.outline,1.6);c.stroke();
  const ihw=hw-3,ihh=hh-3;
  c.beginPath();c.moveTo(-ihw,-ihh);c.lineTo(ihw,-ihh);c.lineTo(ihw,ihh*.18);
  c.quadraticCurveTo(ihw*.82,ihh*.78,0,ihh);c.quadraticCurveTo(-ihw*.82,ihh*.78,-ihw,ihh*.18);c.closePath();
  c.fillStyle=theme.shieldBlue;c.fill();setStroke(c,theme.outline,1.3);c.stroke();
  if(hasStar)drawDiamondStar(c,0,-1,ihw*.45,ihh*.45,theme.gold,null);
  c.restore();
}

function spawnBird(force=false){
  if(!force&&(castleThemeKey!=='day'||!canRunHomeEasterEgg()||ambientBird.active||isInSkyCooldown('bird')))return false;
  const fromLeft=Math.random()<.5;
  ambientBird.active=true;
  ambientBird.dir=fromLeft?1:-1;
  ambientBird.x=fromLeft?-45:CASTLE_VIRTUAL_W+45;
  ambientBird.baseY=95+Math.random()*145;
  ambientBird.y=ambientBird.baseY;
  ambientBird.vx=(95+Math.random()*45)*ambientBird.dir;
  ambientBird.vy=(Math.random()-.5)*14;
  ambientBird.scale=.85+Math.random()*.25;
  ambientBird.age=0;
  ambientBird.flapPhase=Math.random()*Math.PI*2;
  ambientBird.flapSpeed=8.5+Math.random()*2.5;
  ambientBird.bobAmp=7+Math.random()*8;
  ambientBird.bobFreq=1.2+Math.random()*.6;
  return true;
}
function spawnShootingStar(force=false){
  if(!force&&(castleThemeKey!=='night'||!canRunHomeEasterEgg()||shootingStar.active||isInSkyCooldown('shootingStar')))return false;
  const fromRight=Math.random()<.55;
  const startX=fromRight?CASTLE_VIRTUAL_W*(.58+Math.random()*.18):CASTLE_VIRTUAL_W*(.24+Math.random()*.18);
  const startY=42+Math.random()*85;
  const travelX=(320+Math.random()*180)*(fromRight?-1:1);
  const travelY=135+Math.random()*85;
  shootingStar.active=true;
  shootingStar.t=0;
  shootingStar.duration=1.85+Math.random()*.45;
  shootingStar.startX=startX;shootingStar.startY=startY;
  shootingStar.endX=startX+travelX;shootingStar.endY=startY+travelY;
  shootingStar.x=startX;shootingStar.y=startY;
  shootingStar.trail=[];shootingStar.sparkTimer=0;
  return true;
}
function updateAmbientEffects(dt){
  if(castleThemeKey==='day'&&canRunHomeEasterEgg()){
    if(!ambientBird.active){
      if(!isInSkyCooldown('bird')){
        ambientBird.cooldown-=dt;
        if(ambientBird.cooldown<=0)spawnBird(false);
      }
    }else{
      ambientBird.age+=dt;
      ambientBird.x+=ambientBird.vx*dt;
      ambientBird.baseY+=ambientBird.vy*dt;
      ambientBird.y=ambientBird.baseY+Math.sin(ambientBird.age*ambientBird.bobFreq)*ambientBird.bobAmp;
      ambientBird.flapPhase+=dt*ambientBird.flapSpeed;
      if(ambientBird.x<-90||ambientBird.x>CASTLE_VIRTUAL_W+90){
        ambientBird.active=false;
        ambientBird.cooldown=7.5+Math.random()*6.5;
      }
    }
  }else{
    ambientBird.active=false;
  }

  if(castleThemeKey==='night'&&canRunHomeEasterEgg()){
    for(let i=shootingStar.sparkles.length-1;i>=0;i--){
      const sp=shootingStar.sparkles[i];
      sp.age+=dt;sp.x+=sp.vx*dt;sp.y+=sp.vy*dt;
      if(sp.age>=sp.life)shootingStar.sparkles.splice(i,1);
    }
    if(!shootingStar.active){
      if(!isInSkyCooldown('shootingStar')){
        shootingStar.cooldown-=dt;
        if(shootingStar.cooldown<=0)spawnShootingStar(false);
      }
    }else{
      shootingStar.t+=dt;
      const p=Math.min(shootingStar.t/shootingStar.duration,1);
      shootingStar.x=shootingStar.startX+(shootingStar.endX-shootingStar.startX)*p;
      shootingStar.y=shootingStar.startY+(shootingStar.endY-shootingStar.startY)*p;
      shootingStar.trail.push({x:shootingStar.x,y:shootingStar.y,t:shootingStar.t});
      while(shootingStar.trail.length>0&&shootingStar.t-shootingStar.trail[0].t>.36)shootingStar.trail.shift();
      shootingStar.sparkTimer+=dt;
      if(p>.06&&p<.88&&shootingStar.sparkTimer>=.055){
        shootingStar.sparkTimer=0;
        const colors=['#fffef2','#ffe98a','#d6f0ff'];
        shootingStar.sparkles.push({
          x:shootingStar.x+(Math.random()-.5)*14,y:shootingStar.y+(Math.random()-.5)*14,
          vx:(Math.random()-.5)*14,vy:8+Math.random()*14,r:2.6+Math.random()*3.4,
          rot:Math.random()*Math.PI,age:0,life:.5+Math.random()*.4,
          color:colors[Math.floor(Math.random()*colors.length)]
        });
      }
      if(shootingStar.t>=shootingStar.duration){
        shootingStar.active=false;shootingStar.trail=[];shootingStar.cooldown=6+Math.random()*6;
      }
    }
  }else{
    shootingStar.active=false;shootingStar.trail=[];shootingStar.sparkles=[];
  }

  for(let i=clickEffects.length-1;i>=0;i--){
    const fx=clickEffects[i];
    fx.age+=dt;
    fx.particles.forEach(pt=>{pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy+=45*dt;pt.vx*=.97;pt.rot+=pt.vRot*dt;});
    if(fx.age>=fx.duration)clickEffects.splice(i,1);
  }
}

async function onAppleTreeShakeFinished(){
  const res=rankedApi
    ?(await rankedPlay.action({type:'appleShake'}))??{result:'storage'}
    :shakeAppleTree();
  if(res.result!=='ok')return;
  if(typeof checkTrophies==='function')checkTrophies(false);
  if(typeof syncCurrentPack==='function')syncCurrentPack();
  if(typeof counters==='function')counters();
  if(typeof updateMarketDot==='function')updateMarketDot();
  if(res.milestone&&typeof openAppleTreeMilestoneComm==='function'){
    openAppleTreeMilestoneComm(res.milestone);
  }
}
function updateAppleTree(dt){
  for(let i=appleTree.leaves.length-1;i>=0;i--){
    const lf=appleTree.leaves[i];
    lf.age+=dt;
    lf.x+=(lf.vx+Math.sin(lf.age*5.2+lf.phase)*16)*dt;
    lf.y+=lf.vy*dt;lf.rot+=lf.vRot*dt;
    if(lf.age>=lf.life)appleTree.leaves.splice(i,1);
  }
  if(!appleTree.isShaking)return;
  appleTree.shakeTime+=dt;
  if(appleTree.shakeTime>=appleTree.shakeDuration){
    appleTree.isShaking=false;
    appleTree.shakeTime=0;
    onAppleTreeShakeFinished();
  }
}
function triggerAppleTreeShake(){
  if(appleTree.isShaking||!canRunHomeEasterEgg())return false;
  appleTree.isShaking=true;
  appleTree.shakeTime=0;
  if(typeof sfx==='function')sfx('tick');
  const leafCount=3+Math.floor(Math.random()*2);
  for(let i=0;i<leafCount;i++){
    appleTree.leaves.push({
      x:appleTree.x+(Math.random()-.5)*68,y:appleTree.y-102-Math.random()*34,
      vx:(Math.random()-.5)*14,vy:24+Math.random()*14,
      rot:Math.random()*Math.PI,vRot:(Math.random()-.5)*3.5,
      phase:Math.random()*Math.PI*2,age:0,life:1.15+Math.random()*.35
    });
  }
  return true;
}

function drawAppleTree(c,theme){
  const outline=theme.outline,baseX=appleTree.x,baseY=appleTree.y;
  let wave=0;
  if(appleTree.isShaking){
    const p=Math.min(appleTree.shakeTime/appleTree.shakeDuration,1);
    wave=Math.sin(p*Math.PI*7)*Math.pow(1-p,1.8);
  }
  const trunkAngle=wave*.032,crownAngle=wave*.068;
  c.save();
  c.fillStyle='rgba(26, 36, 16, 0.24)';
  c.beginPath();c.ellipse(baseX+2,baseY+2,54,9.5,0,0,Math.PI*2);c.fill();

  c.save();c.translate(baseX,baseY);c.rotate(trunkAngle);
  c.beginPath();
  c.moveTo(-21,0);c.quadraticCurveTo(-13,-12,-11,-38);c.quadraticCurveTo(-10,-68,-22,-96);
  c.lineTo(-12,-102);c.quadraticCurveTo(-3,-84,1,-76);c.quadraticCurveTo(6,-86,15,-102);
  c.lineTo(24,-95);c.quadraticCurveTo(11,-68,11,-38);c.quadraticCurveTo(13,-12,22,0);c.closePath();
  c.fillStyle=theme.treeTrunkLit;c.fill();

  c.save();c.clip();
  c.beginPath();c.moveTo(2,-104);c.lineTo(26,-104);c.lineTo(26,2);c.lineTo(4,2);c.quadraticCurveTo(1,-48,2,-104);c.closePath();
  c.fillStyle=theme.treeTrunkShade;c.fill();c.restore();

  c.beginPath();
  c.moveTo(-21,0);c.quadraticCurveTo(-13,-12,-11,-38);c.quadraticCurveTo(-10,-68,-22,-96);
  c.lineTo(-12,-102);c.quadraticCurveTo(-3,-84,1,-76);c.quadraticCurveTo(6,-86,15,-102);
  c.lineTo(24,-95);c.quadraticCurveTo(11,-68,11,-38);c.quadraticCurveTo(13,-12,22,0);c.closePath();
  setStroke(c,outline,2.2);c.stroke();

  setStroke(c,outline,1.4);
  c.beginPath();c.moveTo(-4,-14);c.quadraticCurveTo(-5,-34,-3,-52);c.moveTo(3,-24);c.quadraticCurveTo(2,-42,4,-58);c.stroke();

  c.translate(0,-86);c.rotate(crownAngle);
  const puffs=[[-38,-20,32],[38,-18,31],[0,-10,35],[-22,-48,33],[22,-46,32],[0,-62,31]];
  const tracePuffs=(dx,dy,shrink=0)=>{
    c.beginPath();
    puffs.forEach(([px,py,pr])=>{const r=Math.max(4,pr-shrink);c.moveTo(px+dx+r,py+dy);c.arc(px+dx,py+dy,r,0,Math.PI*2);});
  };
  tracePuffs(0,0,0);setStroke(c,outline,4.4);c.stroke();
  c.fillStyle=theme.treeLeafShade;c.fill();
  tracePuffs(-2,-5,3);c.fillStyle=theme.treeLeafMid;c.fill();
  c.beginPath();
  [[-20,-52,24],[18,-50,22],[0,-66,23],[-36,-25,20]].forEach(([px,py,pr])=>{c.moveTo(px+pr,py);c.arc(px,py,pr,0,Math.PI*2);});
  c.fillStyle=theme.treeLeafLit;c.fill();
  setStroke(c,outline,1.5);
  c.beginPath();c.arc(-18,-26,16,Math.PI*.15,Math.PI*.85);c.stroke();
  c.beginPath();c.arc(16,-24,15,Math.PI*.15,Math.PI*.85);c.stroke();

  const apples=[{x:-38,y:-18,r:6.2},{x:-18,y:-46,r:6},{x:6,y:-58,r:6.3},{x:35,y:-20,r:6.1},{x:22,y:-40,r:5.8},{x:-6,y:-12,r:6.4},{x:15,y:-14,r:5.9}];
  const appleSwing=-wave*.16;
  apples.forEach(ap=>{
    c.save();c.translate(ap.x,ap.y);c.rotate(appleSwing);
    setStroke(c,outline,1.5);c.beginPath();c.moveTo(0,-ap.r+1);c.lineTo(1.5,-ap.r-4.5);c.stroke();
    c.beginPath();c.ellipse(4.5,-ap.r-2.5,3.6,1.9,-.45,0,Math.PI*2);c.fillStyle=theme.treeLeafLit;c.fill();setStroke(c,outline,1.1);c.stroke();
    c.beginPath();c.arc(0,0,ap.r,0,Math.PI*2);c.fillStyle=theme.appleRed;c.fill();setStroke(c,outline,1.6);c.stroke();
    c.beginPath();c.arc(-ap.r*.34,-ap.r*.32,ap.r*.26,0,Math.PI*2);c.fillStyle=theme.appleHighlight;c.fill();
    c.restore();
  });
  c.restore();c.restore();

  appleTree.leaves.forEach(lf=>{
    const p=lf.age/lf.life,alpha=p<.7?1:(1-p)/.3;
    c.save();c.globalAlpha=Math.max(0,alpha);c.translate(lf.x,lf.y);c.rotate(lf.rot);
    c.beginPath();c.ellipse(0,0,5.2,2.8,0,0,Math.PI*2);c.fillStyle=theme.treeLeafMid;c.fill();setStroke(c,outline,1.3);c.stroke();
    c.restore();
  });
  c.restore();
}

function spawnRewardBurst(type,x,y){
  const isStar=type==='shootingStar';
  const colors=isStar?['#fffef2','#ffe678','#bfe4ff','#ffd166']:['#ffffff','#ffe678','#f5b873','#ffd6e0'];
  const pts=[];
  for(let i=0;i<14;i++){
    const ang=(Math.PI*2*i)/14+(Math.random()-.5)*.35,spd=55+Math.random()*85;
    pts.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd-20,r:4+Math.random()*4.5,rot:Math.random()*Math.PI,vRot:(Math.random()-.5)*5,color:colors[i%colors.length]});
  }
  clickEffects.push({type,x,y,age:0,duration:1.35,particles:pts});
}
function drawClickEffects(c,theme){
  if(!clickEffects.length)return;
  clickEffects.forEach(fx=>{
    const p=Math.min(fx.age/fx.duration,1);
    c.save();
    if(p<.45){
      const rp=p/.45;
      c.beginPath();c.arc(fx.x,fx.y,8+rp*44,0,Math.PI*2);
      c.strokeStyle=fx.type==='shootingStar'?`rgba(255,240,160,${(1-rp)*.85})`:`rgba(255,255,255,${(1-rp)*.85})`;
      c.lineWidth=Math.max(1,(1-rp)*4);c.stroke();
    }
    fx.particles.forEach(pt=>{
      const pa=Math.max(0,1-p*1.15);
      if(pa<=0)return;
      c.save();c.globalAlpha=pa;drawSparkleStar(c,pt.x,pt.y,pt.r,pt.r*.25,pt.color,pt.rot);c.restore();
    });
    c.restore();
  });
}

function drawAmbientBird(c,theme){
  if(theme!==CASTLE_THEMES.day||!ambientBird.active)return;
  const b=ambientBird,cycle=(b.age*1.05)%2.4,isGliding=cycle>1.75;
  const wingLift=isGliding?-5:Math.sin(b.flapPhase)*13,farWingLift=isGliding?-4:Math.sin(b.flapPhase-.35)*12;
  c.save();c.translate(b.x,b.y);c.scale(b.dir*b.scale,b.scale);c.rotate(Math.cos(b.age*b.bobFreq)*.08);
  c.beginPath();c.moveTo(1,-2);c.quadraticCurveTo(-4,-9+farWingLift,-12,-5+farWingLift*1.15);c.quadraticCurveTo(-5,-1+farWingLift*.45,-2,1);c.closePath();
  c.fillStyle='#dce4ed';c.fill();setStroke(c,theme.outline,1.5);c.stroke();
  c.beginPath();c.moveTo(-13,3);c.lineTo(-7,-2);c.quadraticCurveTo(0,-6.5,7,-4.5);c.quadraticCurveTo(10.5,-3.5,10.5,-.5);
  c.quadraticCurveTo(10,3.5,4,4.5);c.quadraticCurveTo(-3,5,-7,2.5);c.lineTo(-12,5.5);c.closePath();
  c.fillStyle='#fffdf8';c.fill();setStroke(c,theme.outline,1.6);c.stroke();
  c.beginPath();c.moveTo(10,-2.5);c.lineTo(14.5,-1);c.lineTo(10,.5);c.closePath();
  c.fillStyle='#f0a64b';c.fill();setStroke(c,theme.outline,1.2);c.stroke();
  c.beginPath();c.arc(7.2,-1.8,1.1,0,Math.PI*2);c.fillStyle=theme.outline;c.fill();
  c.beginPath();c.moveTo(2,-1);c.quadraticCurveTo(-2,-11+wingLift,-14,-7+wingLift*1.25);c.quadraticCurveTo(-6,1+wingLift*.45,-3,2.5);c.closePath();
  c.fillStyle='#ffffff';c.fill();setStroke(c,theme.outline,1.6);c.stroke();
  c.restore();
}
function drawShootingStar(c,theme){
  if(theme!==CASTLE_THEMES.night)return;
  if(!shootingStar.active&&!shootingStar.sparkles.length)return;
  c.save();
  shootingStar.sparkles.forEach(sp=>{
    const r=sp.age/sp.life,a=r<.25?r/.25:1-(r-.25)/.75,sc=.65+.45*Math.sin(r*Math.PI);
    c.save();c.globalAlpha=Math.max(0,a*.92);
    drawSparkleStar(c,sp.x,sp.y,sp.r*sc,sp.r*sc*.24,sp.color,sp.rot+sp.age*2.2);c.restore();
  });
  if(shootingStar.active){
    const p=Math.min(shootingStar.t/shootingStar.duration,1);
    const fade=p<.14?p/.14:(p>.76?(1-p)/.24:1),alpha=Math.max(0,Math.min(1,fade));
    const trail=shootingStar.trail;
    if(trail.length>=2){
      c.lineCap='round';c.lineJoin='round';
      for(let i=1;i<trail.length;i++){
        const frac=i/(trail.length-1),p0=trail[i-1],p1=trail[i];
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);
        c.strokeStyle=`rgba(255,236,168,${(frac*frac*.34*alpha).toFixed(3)})`;c.lineWidth=Math.max(1,frac*11);c.stroke();
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);
        c.strokeStyle=`rgba(255,248,212,${(frac*.78*alpha).toFixed(3)})`;c.lineWidth=Math.max(.8,frac*4.8);c.stroke();
        if(frac>.35){
          c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);
          c.strokeStyle=`rgba(255,255,255,${((frac-.35)*1.4*alpha).toFixed(3)})`;c.lineWidth=Math.max(.6,frac*2.1);c.stroke();
        }
      }
    }
    const hx=shootingStar.x,hy=shootingStar.y,pulse=.92+.18*Math.sin(shootingStar.t*16);
    c.globalAlpha=alpha;
    const halo=c.createRadialGradient(hx,hy,1,hx,hy,26*pulse);
    halo.addColorStop(0,'rgba(255,255,245,0.95)');halo.addColorStop(.28,'rgba(255,236,150,0.58)');
    halo.addColorStop(.62,'rgba(182,224,255,0.22)');halo.addColorStop(1,'rgba(182,224,255,0)');
    c.fillStyle=halo;c.beginPath();c.arc(hx,hy,26*pulse,0,Math.PI*2);c.fill();
    const rot=shootingStar.t*2.8;
    drawSparkleStar(c,hx,hy,13.5*pulse,3*pulse,'#ffea8a',rot);
    drawSparkleStar(c,hx,hy,9.2*pulse,2.2*pulse,'#ffffff',rot);
  }
  c.restore();
}

function drawSkyAndClouds(c,theme,time){
  const skyGrad=c.createLinearGradient(0,-200,0,CASTLE_VIRTUAL_H*.78);
  skyGrad.addColorStop(0,theme.skyTop);skyGrad.addColorStop(1,theme.skyBottom);
  c.fillStyle=skyGrad;c.fillRect(-240,-240,CASTLE_VIRTUAL_W+480,CASTLE_VIRTUAL_H+480);
  if(theme===CASTLE_THEMES.night){
    CASTLE_STARS.forEach(st=>{
      const tw=motion.matches?.8:.45+.55*Math.sin(time*2.4+st.phase);
      c.save();c.globalAlpha=tw;c.fillStyle='#fff9d6';c.beginPath();c.arc(st.x,st.y,st.r,0,Math.PI*2);c.fill();c.restore();
    });
  }
  CASTLE_CLOUDS.forEach(cl=>{
    const drift=motion.matches?0:((time*cl.speed)%(CASTLE_VIRTUAL_W+360));
    let cx=cl.x+drift;if(cx>CASTLE_VIRTUAL_W+180)cx-=(CASTLE_VIRTUAL_W+360);
    c.save();c.translate(cx,cl.y);c.scale(cl.s,cl.s);
    c.fillStyle=theme.cloudShade;c.beginPath();
    cl.puffs.forEach(([px,py,pr])=>{c.moveTo(px+pr,py+7);c.arc(px,py+7,pr,0,Math.PI*2);});
    c.fillRect(-55,8,110,22);c.fill();
    c.fillStyle=theme.cloudLit;c.beginPath();
    cl.puffs.forEach(([px,py,pr])=>{c.moveTo(px+pr,py);c.arc(px,py,pr,0,Math.PI*2);});
    c.fillRect(-52,2,104,20);c.fill();
    c.restore();
  });
  drawAmbientBird(c,theme);
  drawShootingStar(c,theme);
}
function drawMountains(c,theme){
  c.beginPath();c.moveTo(-220,560);c.lineTo(-220,455);c.lineTo(0,445);c.lineTo(130,395);c.lineTo(255,442);c.lineTo(410,345);
  c.lineTo(540,395);c.lineTo(685,225);c.lineTo(815,340);c.lineTo(975,395);c.lineTo(1130,355);
  c.lineTo(1280,415);c.lineTo(1500,400);c.lineTo(1500,560);c.closePath();c.fillStyle=theme.mountainFar;c.fill();
  c.beginPath();c.moveTo(-220,560);c.lineTo(-220,480);c.lineTo(0,470);c.lineTo(95,430);c.lineTo(215,472);c.lineTo(360,412);
  c.lineTo(510,460);c.lineTo(765,420);c.lineTo(920,465);c.lineTo(1070,422);c.lineTo(1210,468);
  c.lineTo(1280,440);c.lineTo(1500,455);c.lineTo(1500,560);c.closePath();c.fillStyle=theme.mountainNear;c.fill();
}
function drawFarTowers(c,theme){
  const outline=theme.outline,farOutline=theme.outlineFar;
  fillStrokeRect(c,138,415,76,105,theme.farTowerLit,farOutline,1.8);
  fillStrokeRect(c,192,415,22,105,theme.farTowerShade,farOutline,1.8);
  drawCrenellations(c,136,216,415,13,6,11,theme.farTowerLit,farOutline,1.6);
  [154,170,186].forEach(sx=>{fillStrokeRect(c,sx,432,5,16,theme.farTowerSlit,null);fillStrokeRect(c,sx,462,5,16,theme.farTowerSlit,null);});
  fillStrokeRect(c,1066,415,76,105,theme.farTowerLit,farOutline,1.8);
  fillStrokeRect(c,1120,415,22,105,theme.farTowerShade,farOutline,1.8);
  drawCrenellations(c,1064,1144,415,13,6,11,theme.farTowerLit,farOutline,1.6);
  [1082,1098,1114].forEach(sx=>{fillStrokeRect(c,sx,432,5,16,theme.farTowerSlit,null);fillStrokeRect(c,sx,462,5,16,theme.farTowerSlit,null);});
  fillStrokeRect(c,274,345,58,175,theme.keepWallLit,outline,1.8);
  fillStrokeRect(c,314,345,18,175,theme.keepWallShade,outline,1.8);
  fillStrokeRect(c,270,340,66,8,theme.keepTrim,outline,1.6);
  fillStrokeRect(c,270,392,66,7,theme.keepTrim,outline,1.6);
  drawGothicWindow(c,296,356,12,26,theme.nicheDark,theme.keepTrim,outline,theme.windowGlow);
  c.beginPath();c.moveTo(270,340);c.lineTo(303,282);c.lineTo(336,340);c.closePath();
  c.fillStyle=theme.keepRoof;c.fill();setStroke(c,outline,1.8);c.stroke();
  c.beginPath();c.moveTo(303,282);c.lineTo(303,246);setStroke(c,outline,1.8);c.stroke();
  c.beginPath();c.moveTo(640,260);c.quadraticCurveTo(678,256,704,285);c.lineTo(704,304);
  c.quadraticCurveTo(676,276,640,280);c.closePath();c.fillStyle=theme.farTowerLit;c.fill();setStroke(c,outline,1.6);c.stroke();
  fillStrokeRect(c,700,242,42,265,theme.farTowerLit,outline,1.8);
  fillStrokeRect(c,728,242,14,265,theme.farTowerShade,outline,1.8);
  fillStrokeRect(c,696,238,50,8,theme.keepTrim,outline,1.6);
  drawDiamondStar(c,715,318,5,8,theme.gold,outline,1.1);
  c.beginPath();c.moveTo(697,238);c.lineTo(721,182);c.lineTo(745,238);c.closePath();
  c.fillStyle=theme.keepWallLit;c.fill();setStroke(c,outline,1.8);c.stroke();
  c.beginPath();c.moveTo(721,182);c.lineTo(721,144);setStroke(c,outline,1.6);c.stroke();
}
function drawMainCastle(c,theme){
  const outline=theme.outline;
  fillStrokeRect(c,766,345,146,175,theme.keepWallLit,outline,1.9);
  fillStrokeRect(c,878,345,34,175,theme.keepWallShade,outline,1.9);
  fillStrokeRect(c,762,338,154,9,theme.keepTrim,outline,1.8);
  drawCrenellations(c,764,914,338,11,6,9,theme.keepTrim,outline,1.5);
  [786,838,886].forEach(px=>fillStrokeRect(c,px,347,10,165,theme.keepTrim,outline,1.5));
  drawGothicWindow(c,814,376,16,36,theme.nicheDark,theme.keepTrim,outline,theme.windowGlow);
  drawGothicWindow(c,814,428,16,36,theme.nicheDark,theme.keepTrim,outline,theme.windowGlow);
  drawMiniShield(c,862,392,22,28,theme,true);
  [{x:786,topY:252,spireY:205},{x:888,topY:238,spireY:184}].forEach(sp=>{
    fillStrokeRect(c,sp.x-13,sp.topY+46,26,48,theme.keepWallLit,outline,1.7);
    fillStrokeRect(c,sp.x-16,sp.topY+43,32,6,theme.keepTrim,outline,1.5);
    drawDiamondStar(c,sp.x,sp.topY+68,4.5,7.5,theme.gold,outline,1.1);
    c.beginPath();c.moveTo(sp.x-15,sp.topY+43);c.lineTo(sp.x,sp.topY);c.lineTo(sp.x+15,sp.topY+43);c.closePath();
    c.fillStyle=theme.keepWallLit;c.fill();setStroke(c,outline,1.7);c.stroke();
    c.beginPath();c.moveTo(sp.x,sp.topY);c.lineTo(sp.x,sp.spireY);setStroke(c,outline,1.6);c.stroke();
  });
  fillStrokeRect(c,512,218,132,265,theme.keepWallLit,outline,2);
  fillStrokeRect(c,610,218,34,265,theme.keepWallShade,outline,2);
  fillStrokeRect(c,506,214,16,268,theme.keepTrim,outline,1.8);
  fillStrokeRect(c,634,214,16,268,theme.keepTrimShade,outline,1.8);
  fillStrokeRect(c,550,218,12,250,theme.keepTrim,outline,1.6);
  fillStrokeRect(c,594,218,12,250,theme.keepTrim,outline,1.6);
  [216,296,362].forEach(ly=>fillStrokeRect(c,504,ly,148,8,theme.keepTrim,outline,1.7));
  drawCrenellations(c,506,650,214,10,6,9,theme.keepTrim,outline,1.5);
  drawGothicWindow(c,578,236,24,46,theme.nicheDark,theme.keepTrim,outline,theme.windowGlow);
  drawGothicWindow(c,578,310,24,44,theme.nicheDark,theme.keepTrim,outline,theme.windowGlow);
  [256,326].forEach(sy=>{
    drawDiamondStar(c,534,sy,4.5,8,theme.gold,outline,1.1);
    drawDiamondStar(c,622,sy,4.5,8,theme.gold,outline,1.1);
  });
  drawStarMoonEmblem(c,540,412,16,theme.keepTrim);
  fillStrokeRect(c,534,164,88,52,theme.keepWallLit,outline,1.9);
  fillStrokeRect(c,600,164,22,52,theme.keepWallShade,outline,1.9);
  fillStrokeRect(c,530,158,96,8,theme.keepTrim,outline,1.7);
  fillStrokeRect(c,532,148,18,10,theme.sageAccent,outline,1.5);
  fillStrokeRect(c,606,148,18,10,theme.sageAccent,outline,1.5);
  fillStrokeRect(c,548,102,60,56,theme.keepWallLit,outline,1.9);
  fillStrokeRect(c,592,102,16,56,theme.keepWallShade,outline,1.9);
  fillStrokeRect(c,544,96,68,8,theme.keepTrim,outline,1.7);
  drawDiamondStar(c,578,128,6,11,theme.nicheDark,theme.keepTrim,1.4);
  c.beginPath();c.moveTo(544,96);c.lineTo(564,58);c.lineTo(592,58);c.lineTo(612,96);c.closePath();
  c.fillStyle=theme.keepRoof;c.fill();setStroke(c,outline,1.9);c.stroke();
  c.beginPath();c.moveTo(564,58);c.lineTo(578,36);c.lineTo(592,58);c.closePath();
  c.fillStyle=theme.keepTrim;c.fill();setStroke(c,outline,1.8);c.stroke();
  drawDiamondStar(c,578,20,8,15,theme.gold,outline,1.3);
  fillStrokeRect(c,584,384,112,70,theme.keepWallLit,outline,1.9);
  fillStrokeRect(c,672,384,24,70,theme.keepWallShade,outline,1.9);
  fillStrokeRect(c,580,378,120,7,theme.keepTrim,outline,1.7);
  drawCrenellations(c,582,698,378,10,6,8,theme.keepTrim,outline,1.5);
  fillStrokeRect(c,628,396,24,28,theme.keepTrim,outline,1.6);
  fillStrokeRect(c,632,400,16,20,theme.shieldBlueLit,outline,1.4);
  drawDiamondStar(c,640,410,4.5,6.5,theme.gold,null);
  [584,696].forEach(tx=>{
    fillStrokeRect(c,tx-8,365,16,85,theme.keepTrim,outline,1.7);
    drawDiamondStar(c,tx,414,4,7,theme.gold,outline,1.1);
    c.beginPath();c.moveTo(tx-10,365);c.lineTo(tx,326);c.lineTo(tx+10,365);c.closePath();
    c.fillStyle=theme.keepWallLit;c.fill();setStroke(c,outline,1.7);c.stroke();
    c.beginPath();c.moveTo(tx,326);c.lineTo(tx,298);setStroke(c,outline,1.5);c.stroke();
  });
}
function drawOuterWallsAndBastions(c,theme){
  const outline=theme.outline,wallTopY=508,groundY=668,wallH=groundY-wallTopY;
  [{x:-220,w:520},{x:396,w:140},{x:744,w:140},{x:980,w:520}].forEach(seg=>{
    fillStrokeRect(c,seg.x,wallTopY,seg.w,wallH,theme.wallLit,outline,2);
    fillStrokeRect(c,seg.x,wallTopY,seg.w,12,theme.wallCap,outline,1.8);
    fillStrokeRect(c,seg.x,groundY-18,seg.w,18,theme.wallCap,outline,1.8);
    drawCrenellations(c,seg.x+6,seg.x+seg.w-6,wallTopY,18,10,12,theme.wallLit,outline,1.8);
    setStroke(c,theme.wallCrack,1.3);
    for(let sx=seg.x+28;sx<seg.x+seg.w-24;sx+=56){
      c.beginPath();c.moveTo(sx,wallTopY+14);c.lineTo(sx+12,wallTopY+52);c.lineTo(sx-6,wallTopY+95);c.lineTo(sx+10,groundY-20);
      c.moveTo(sx+12,wallTopY+52);c.lineTo(sx+44,wallTopY+62);c.moveTo(sx-6,wallTopY+95);c.lineTo(sx+38,wallTopY+106);c.stroke();
    }
  });
  [348,932].forEach(bx=>{
    const hw=54,lx=bx-hw,rx=bx+hw;
    fillStrokeRect(c,lx,518,hw*2,groundY-518,theme.bastionLit,outline,2);
    fillStrokeRect(c,bx+18,518,hw-18,groundY-518,theme.bastionShade,outline,2);
    c.beginPath();c.moveTo(bx-18,518);c.lineTo(bx-18,groundY);setStroke(c,outline,1.8);c.stroke();
    fillStrokeRect(c,lx,groundY-18,hw*2,18,theme.wallCap,outline,1.8);
    fillStrokeRect(c,lx-3,474,hw*2+6,44,theme.turretDark,outline,2);
    fillStrokeRect(c,bx+18,474,hw-15,44,theme.turretDarkShade,outline,2);
    [bx-34,bx,bx+34].forEach(sx=>drawDiamondStar(c,sx,496,4.5,9,theme.gold,outline,1.2));
    fillStrokeRect(c,lx-6,434,hw*2+12,40,theme.bastionLit,outline,2);
    fillStrokeRect(c,bx+18,434,hw-12,40,theme.bastionShade,outline,2);
    drawCrenellations(c,lx-4,rx+4,434,15,7,11,theme.bastionLit,outline,1.8);
    drawMiniShield(c,bx-34,454,18,22,theme,false);
    drawMiniShield(c,bx,454,20,24,theme,false);
    drawMiniShield(c,bx+34,454,18,22,theme,false);
  });
}
function drawGatehouse(c,theme){
  const outline=theme.outline,cx=640,groundY=668;
  fillStrokeRect(c,548,448,184,groundY-448,theme.gateRedLit,outline,2.2);
  fillStrokeRect(c,686,448,46,groundY-448,theme.gateRedShade,outline,2.2);
  fillStrokeRect(c,542,440,196,10,theme.keepTrim,outline,2);
  fillStrokeRect(c,578,450,10,95,theme.gateRedShade,outline,1.6);
  fillStrokeRect(c,692,450,10,95,theme.gateRedShade,outline,1.6);
  c.save();c.translate(cx,488);
  c.beginPath();c.moveTo(-25,-24);c.lineTo(25,-24);c.lineTo(25,4);c.quadraticCurveTo(21,22,0,29);c.quadraticCurveTo(-21,22,-25,4);c.closePath();
  c.fillStyle=theme.keepTrim;c.fill();setStroke(c,outline,2.2);c.stroke();
  c.beginPath();c.moveTo(-19,-18);c.lineTo(19,-18);c.lineTo(19,3);c.quadraticCurveTo(16,17,0,23);c.quadraticCurveTo(-16,17,-19,3);c.closePath();
  c.fillStyle=theme.shieldBlueLit;c.fill();setStroke(c,outline,1.6);c.stroke();
  drawStarMoonEmblem(c,0,1,13.5,'#eaf2ff');c.restore();

  const archCY=584,archR=54;
  c.save();
  c.beginPath();c.moveTo(cx-archR,groundY);c.lineTo(cx-archR,archCY);c.arc(cx,archCY,archR,Math.PI,0,false);c.lineTo(cx+archR,groundY);c.closePath();c.clip();
  c.fillStyle=theme.nicheDark;c.fillRect(cx-archR,archCY-archR,archR*2,groundY-(archCY-archR));
  fillStrokeRect(c,cx-44,578,66,90,theme.keepWallLit,outline,1.6);
  fillStrokeRect(c,cx-44,608,66,6,theme.keepTrim,outline,1.4);
  c.beginPath();c.moveTo(cx-24,groundY);c.lineTo(cx-24,642);c.arc(cx-11,642,13,Math.PI,0,false);c.lineTo(cx+2,groundY);c.closePath();
  c.fillStyle=theme.keepTrim;c.fill();setStroke(c,outline,1.5);c.stroke();
  c.beginPath();c.moveTo(cx-20,groundY);c.lineTo(cx-20,643);c.arc(cx-11,643,9,Math.PI,0,false);c.lineTo(cx-2,groundY);c.closePath();
  c.fillStyle=theme.doorBlueShade;c.fill();
  c.beginPath();c.moveTo(cx+14,548);c.lineTo(cx+54,534);c.lineTo(cx+54,groundY);c.lineTo(cx+14,groundY);c.closePath();
  c.fillStyle=theme.doorBlue;c.fill();setStroke(c,outline,1.8);c.stroke();
  fillStrokeRect(c,cx+10,548,5,groundY-548,theme.doorBlueShade,outline,1.5);
  setStroke(c,theme.doorBlueShade,1.4);
  [24,34,44].forEach(dx=>{c.beginPath();c.moveTo(cx+dx,544-(dx-14)*.32);c.lineTo(cx+dx,groundY);c.stroke();});
  setStroke(c,outline,2.2);
  c.beginPath();c.moveTo(cx+12,622);c.lineTo(cx+52,616);c.moveTo(cx+12,642);c.lineTo(cx+52,637);c.stroke();
  setStroke(c,outline,1.5);
  c.beginPath();c.arc(cx+22,617,4,0,Math.PI*1.5);c.moveTo(cx+26,638);c.arc(cx+22,637,4,0,Math.PI*1.5);c.stroke();
  const gateBY=588;setStroke(c,outline,3.2);
  [546,566,584].forEach(gy=>{c.beginPath();c.moveTo(cx-archR,gy);c.lineTo(cx+archR,gy);c.stroke();});
  [-40,-24,-8,8,24,40].forEach(gx=>{
    const bx=cx+gx;c.beginPath();c.moveTo(bx,526);c.lineTo(bx,gateBY);c.stroke();
    c.beginPath();c.moveTo(bx-3.5,gateBY);c.lineTo(bx,gateBY+11);c.lineTo(bx+3.5,gateBY);c.closePath();
    c.fillStyle=theme.turretDark;c.fill();setStroke(c,outline,1.4);c.stroke();
  });
  c.restore();

  const outerR=66;
  c.beginPath();c.moveTo(cx-outerR,groundY);c.lineTo(cx-outerR,archCY);c.arc(cx,archCY,outerR,Math.PI,0,false);c.lineTo(cx+outerR,groundY);
  c.lineTo(cx+archR,groundY);c.lineTo(cx+archR,archCY);c.arc(cx,archCY,archR,0,Math.PI,true);c.lineTo(cx-archR,groundY);c.closePath();
  c.fillStyle=theme.keepTrim;c.fill();setStroke(c,outline,2.2);c.stroke();
  setStroke(c,outline,1.6);
  for(let i=1;i<=7;i++){
    const ang=Math.PI+(Math.PI*i)/8;
    c.beginPath();c.moveTo(cx+Math.cos(ang)*archR,archCY+Math.sin(ang)*archR);
    c.lineTo(cx+Math.cos(ang)*outerR,archCY+Math.sin(ang)*outerR);c.stroke();
  }
  [608,636].forEach(jy=>{
    c.beginPath();c.moveTo(cx-outerR,jy);c.lineTo(cx-archR,jy);c.moveTo(cx+archR,jy);c.lineTo(cx+outerR,jy);c.stroke();
  });
  [548,732].forEach(tx=>{
    const hw=26;
    fillStrokeRect(c,tx-hw,522,hw*2,groundY-522,theme.gateRedLit,outline,2);
    fillStrokeRect(c,tx+8,522,hw-8,groundY-522,theme.gateRedShade,outline,2);
    c.beginPath();c.moveTo(tx-8,522);c.lineTo(tx-8,groundY);setStroke(c,outline,1.6);c.stroke();
    fillStrokeRect(c,tx-hw-3,groundY-14,hw*2+6,14,theme.keepTrim,outline,2);
    fillStrokeRect(c,tx-hw-2,480,hw*2+4,42,theme.turretDark,outline,2);
    fillStrokeRect(c,tx+8,480,hw-6,42,theme.turretDarkShade,outline,2);
    [tx-16,tx,tx+16].forEach(sx=>drawDiamondStar(c,sx,501,3.8,8,theme.gold,outline,1.1));
    c.beginPath();c.moveTo(tx-hw-8,480);c.quadraticCurveTo(tx-hw+2,466,tx-8,446);c.lineTo(tx+8,446);
    c.quadraticCurveTo(tx+hw-2,466,tx+hw+8,480);c.closePath();c.fillStyle=theme.keepTrim;c.fill();setStroke(c,outline,2);c.stroke();
    c.beginPath();c.moveTo(tx-6,446);c.lineTo(tx,376);c.lineTo(tx+6,446);c.closePath();
    c.fillStyle=theme.gold;c.fill();setStroke(c,outline,1.8);c.stroke();
  });
}
function drawForeground(c,theme){
  const outline=theme.outline,groundY=668;
  const gg=c.createLinearGradient(0,groundY,0,CASTLE_VIRTUAL_H);
  gg.addColorStop(0,theme.grassTop);gg.addColorStop(1,theme.grassBottom);
  c.fillStyle=gg;c.fillRect(-240,groundY,CASTLE_VIRTUAL_W+480,CASTLE_VIRTUAL_H-groundY+40);
  c.beginPath();c.moveTo(-240,groundY);c.lineTo(CASTLE_VIRTUAL_W+240,groundY);setStroke(c,outline,2.2);c.stroke();
  c.beginPath();c.moveTo(576,groundY);c.lineTo(704,groundY);c.lineTo(780,CASTLE_VIRTUAL_H);c.lineTo(500,CASTLE_VIRTUAL_H);c.closePath();
  c.fillStyle=theme.road;c.fill();
  c.fillStyle=theme.roadShade;
  c.beginPath();c.moveTo(576,groundY);c.lineTo(590,groundY);c.lineTo(526,CASTLE_VIRTUAL_H);c.lineTo(500,CASTLE_VIRTUAL_H);c.closePath();c.fill();
  c.beginPath();c.moveTo(690,groundY);c.lineTo(704,groundY);c.lineTo(780,CASTLE_VIRTUAL_H);c.lineTo(754,CASTLE_VIRTUAL_H);c.closePath();c.fill();
  drawAppleTree(c,theme);
}
function renderCastleScene(time){
  if(!castleCtx)return;
  const theme=CASTLE_THEMES[castleThemeKey]||CASTLE_THEMES.night;
  castleCtx.save();
  castleCtx.setTransform(1,0,0,1,0,0);
  castleCtx.clearRect(0,0,castleCanvas.width,castleCanvas.height);
  castleCtx.setTransform(castleScale*castleDpr,0,0,castleScale*castleDpr,castleOffsetX*castleDpr,castleOffsetY*castleDpr);
  castleCtx.translate(CASTLE_VIRTUAL_W/2,CASTLE_VIRTUAL_H);
  castleCtx.scale(CASTLE_SCENE_SCALE,CASTLE_SCENE_SCALE);
  castleCtx.translate(-CASTLE_VIRTUAL_W/2,-CASTLE_VIRTUAL_H);
  drawSkyAndClouds(castleCtx,theme,time);
  drawMountains(castleCtx,theme);
  drawFarTowers(castleCtx,theme);
  drawMainCastle(castleCtx,theme);
  drawOuterWallsAndBastions(castleCtx,theme);
  drawGatehouse(castleCtx,theme);
  drawForeground(castleCtx,theme);
  drawClickEffects(castleCtx,theme);
  if(theme.overlayTint){
    castleCtx.fillStyle=theme.overlayTint;
    castleCtx.fillRect(-240,-240,CASTLE_VIRTUAL_W+480,CASTLE_VIRTUAL_H+480);
  }
  castleCtx.restore();
}

function distToSegment(px,py,x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1,lenSq=dx*dx+dy*dy;
  if(lenSq===0)return Math.hypot(px-x1,py-y1);
  const t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/lenSq));
  return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
}
function hitTestSkyTarget(vx,vy){
  if(castleThemeKey==='day'&&ambientBird.active&&Math.hypot(vx-ambientBird.x,vy-ambientBird.y)<=42){
    return {type:'bird',x:ambientBird.x,y:ambientBird.y};
  }
  if(castleThemeKey==='night'&&shootingStar.active){
    if(Math.hypot(vx-shootingStar.x,vy-shootingStar.y)<=48)return {type:'shootingStar',x:shootingStar.x,y:shootingStar.y};
    const tr=shootingStar.trail;
    if(tr.length>=2){
      const p0=tr[Math.floor(tr.length*.45)],p1=tr[tr.length-1];
      if(distToSegment(vx,vy,p0.x,p0.y,p1.x,p1.y)<=30)return {type:'shootingStar',x:shootingStar.x,y:shootingStar.y};
    }
  }
  return null;
}
function hitTestAppleTree(vx,vy){
  if(appleTree.isShaking)return false;
  const inCrown=Math.hypot(vx-appleTree.x,vy-(appleTree.y-120))<=68;
  const inTrunk=Math.abs(vx-appleTree.x)<=24&&vy>=appleTree.y-96&&vy<=appleTree.y+6;
  return inCrown||inTrunk;
}
async function claimSkyTarget(hit){
  if(skyTargetClaiming)return;
  skyTargetClaiming=true;
  if(hit.type==='shootingStar'){shootingStar.active=false;shootingStar.trail=[];shootingStar.sparkles=[];}
  else{ambientBird.active=false;}
  setHourCooldown(hit.type);
  spawnRewardBurst(hit.type,hit.x,hit.y);
  const {x:sx,y:sy}=virtualToScreenCoords(hit.x,hit.y);
  if(typeof ring==='function')ring(sx,sy,'#ffe885',Math.min(innerWidth,innerHeight)*.22,.9);
  if(typeof emit==='function')emit(sx,sy,22,{colors:['#fffbe2','#ffe074','#9ad8ff','#ffffff'],spread:TAU,speed:[85,240],life:[.55,1.2],size:[2,4],gravity:90,drag:1.9,shard:true});
  try{
    const res=rankedApi
      ?(await rankedPlay.action({type:'skyWish'}))??{result:'storage'}
      :claimSkyWishPack();
    if(res.result==='claimed'){
      if(typeof sfx==='function')sfx('advancedPack');
      if(typeof chestLaunch==='function'&&!motion?.matches&&typeof chestIncoming!=='undefined'){
        chestIncoming[res.packKey]=(chestIncoming[res.packKey]??0)+1;
        chestLaunch(res.packKey,{x:sx-12,y:sy-16,w:24,h:32});
      }
      if(typeof syncCurrentPack==='function')syncCurrentPack();
      if(typeof counters==='function')counters();
      if(typeof updateMarketDot==='function')updateMarketDot();
      const packTitle=typeof packKind==='function'?tr(packKind(res.packKey).name):res.packKey;
      const msg=hit.type==='shootingStar'
        ?`✦ ${tr('流星许愿成功！获得')} ${packTitle} ×1`
        :`🎁 ${tr('小鸟送来一份惊喜！获得')} ${packTitle} ×1`;
      showEasterToast(msg);
    }else if(res.result==='full'){
      showEasterToast(tr('卡包库存已满'));
    }
  }finally{
    skyTargetClaiming=false;
  }
}

function isInteractiveForegroundTarget(target){
  return target instanceof Element&&!!target.closest('button,a,input,select,textarea,dialog,#packWrap,.tray,.shared-dock,.level-row,.topbar');
}
document.addEventListener('pointermove',event=>{
  if(!canRunHomeEasterEgg()||isInteractiveForegroundTarget(event.target)){
    document.body.style.cursor='';
    return;
  }
  const pt=getVirtualCoords(event.clientX,event.clientY);
  lastPointerVirtual=pt;
  const hit=hitTestSkyTarget(pt.x,pt.y)||hitTestAppleTree(pt.x,pt.y);
  document.body.style.cursor=hit?'pointer':'';
});
document.addEventListener('pointerdown',event=>{
  if(event.button&&event.button!==0)return;
  if(!canRunHomeEasterEgg()||isInteractiveForegroundTarget(event.target))return;
  const pt=getVirtualCoords(event.clientX,event.clientY);
  lastPointerVirtual=pt;
  const hit=hitTestSkyTarget(pt.x,pt.y);
  if(hit){claimSkyTarget(hit);return;}
  if(hitTestAppleTree(pt.x,pt.y))triggerAppleTreeShake();
});

let lastSkyTick=performance.now();
const isSkyHomeScreen=()=>!document.body?.dataset?.screen||document.body.dataset.screen==='home';
function skyLoop(now){
  skyRaf=0;
  if(document.hidden)return;
  if(!isSkyHomeScreen())return;
  const dt=Math.min((now-lastSkyTick)/1000,.05);
  lastSkyTick=now;
  if(!motion.matches){
    castleTime+=dt;
    updateAmbientEffects(dt);
  }
  updateAppleTree(dt);
  const interval=mobileRender?45:24;
  if(!(typeof dialog!=='undefined'&&dialog.open)&&now-castleDrawnAt>=interval){
    castleDrawnAt=now;
    drawSky(now);
    renderCastleScene(castleTime);
  }
  skyRaf=requestAnimationFrame(skyLoop);
}
function isLowSpec(){return document.documentElement.dataset.lowSpec==='1';}
function startSky(){
  lastSkyTick=performance.now();
  if(!skyRaf&&!document.hidden&&isSkyHomeScreen())skyRaf=requestAnimationFrame(skyLoop);
}
sizeSky();sizeCastleCanvas();renderCastleScene(castleTime);startSky();
addEventListener('resize',()=>{sizeSky();sizeCastleCanvas();renderCastleScene(castleTime);startSky();});
setInterval(()=>applyTheme(Date.now()),30000);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(skyRaf){cancelAnimationFrame(skyRaf);skyRaf=0;}
    clearHomeEasterEggs();
  }else{
    applyTheme(Date.now());
    drawSky(performance.now());
    renderCastleScene(castleTime);
    startSky();
  }
});
motion.addEventListener?.('change',()=>{
  drawSky(performance.now());
  renderCastleScene(castleTime);
  startSky();
});

function clearHomeEasterEggs(){
  ambientBird.active=false;
  shootingStar.active=false;
  shootingStar.trail=[];
  shootingStar.sparkles=[];
  document.body.style.cursor='';
}
function scheduleHomeEasterEggs(){
  easterEggsBooted=true;
}
window.__crownEaster={
  spawnWishStar:()=>spawnShootingStar(true),
  spawnBird:()=>spawnBird(true),
  shakeAppleTree:()=>triggerAppleTreeShake(),
  syncCelestial:nowMs=>{
    const st=resolveSkyState(nowMs??Date.now());
    currentTheme=st.theme;currentSkyPhase=st.phase;castleThemeKey=st.castleThemeKey;
    const root=document.documentElement;
    root.dataset.theme=st.theme;root.dataset.skyPhase=st.phase;
    if(sky.width)drawSky(performance.now());
    renderCastleScene(castleTime);
    return st;
  },
};

/* ---------- particles & cinematic VFX engine ---------- */
const fx=byId('fx'),fxCtx=fx.getContext('2d'),flash=byId('flash');
const TIER_COLORS=[['#b8c7de','#dce6f6','#8f9fb8'],['#3588ff','#7fc4ff','#cbe8ff'],['#9a5eff','#c89cff','#ff7ee2','#6c38e0'],['#ffa61c','#ffd866','#ff7a1a','#ffe9a6'],['#ff4988','#ff9f1c','#ffd647','#2be0a5','#45a8ff','#b270ff']];
let fxDpr=1,particles=[],rings=[],fxRunning=false,fxLast=0,fxRaf=0;
let bubbles=[],bands=[],flyers=[],slashes=[],raysList=[],converges=[],fxHooks=[];
function sprite(color){
  let c=sprites.get(color);
  if(!c){
    c=document.createElement('canvas');c.width=c.height=64;
    const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#ffffff');g.addColorStop(.18,color);g.addColorStop(.45,rgba(color,.45));g.addColorStop(1,rgba(color,0));
    x.fillStyle=g;x.fillRect(0,0,64,64);sprites.set(color,c);
  }
  return c;
}
function sizeFx(){fxDpr=renderDpr();const w=Math.max(1,Math.round(innerWidth*fxDpr)),h=Math.max(1,Math.round(innerHeight*fxDpr));if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h;}}
function clearFxSurface(){fxCtx.setTransform(1,0,0,1,0,0);fxCtx.globalAlpha=1;fxCtx.globalCompositeOperation='source-over';fxCtx.clearRect(0,0,fx.width,fx.height);}
function clearTransientFx(){
  particles.length=0;rings.length=0;bubbles.length=0;bands.length=0;flyers.length=0;
  slashes.length=0;raysList.length=0;converges.length=0;
  clearFxSurface();flash.classList.remove('go');
  if(!fxHooks.length){if(fxRaf)cancelAnimationFrame(fxRaf);fxRaf=0;fxRunning=false;fx.hidden=true;}
}
function clearMouthFx(){motes.length=0;pack3d.mouthDirty=false;const c=byId('ribbons'),ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,c.width,c.height);c.width=c.height=1;}
let chestEffectOwner=null;
function emit(x,y,count,{colors,angle=-Math.PI/2,spread=Math.PI,speed=[80,400],life=[.5,1.2],size=[1.5,4],gravity=420,drag=2,delay=0,jitter=0,confetti=false,streak=false,shard=false}={}){
  if(motion.matches||document.hidden)return;
  if(mobileRender)count=Math.ceil(count*.62);
  for(let i=0;i<count;i++){
    const a=angle+(Math.random()-.5)*spread,v=speed[0]+Math.random()*(speed[1]-speed[0]);
    particles.push({
      x:x+(Math.random()-.5)*jitter,y:y+(Math.random()-.5)*jitter*.3,
      vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:-delay-Math.random()*.08,
      life:life[0]+Math.random()*(life[1]-life[0]),size:size[0]+Math.random()*(size[1]-size[0]),
      gravity,drag,color:colors[Math.floor(Math.random()*colors.length)],
      spin:Math.random()*TAU,star:Math.random()<.22,confetti,
      streak:streak||(!confetti&&!shard&&v>240&&Math.random()<.55),
      shard:shard||confetti,owner:chestEffectOwner,
      turn:(Math.random()-.5)*14,flip:6+Math.random()*10,
    });
  }
  const cap=mobileRender?240:600;if(particles.length>cap)particles.splice(0,particles.length-cap);
  startFx();
}
function startFx(){if(isLowSpec())return;if(!fxRunning){fxRunning=true;fxLast=performance.now();sizeFx();fx.hidden=false;fxRaf=requestAnimationFrame(fxLoop);}}
function ring(x,y,color,radius,span,delay=0){
  if(motion.matches)return;
  rings.push({x,y,color,radius,span,age:-delay,owner:chestEffectOwner});if(rings.length>(mobileRender?12:32))rings.shift();startFx();
}
function ripples(x,y,colors,count,radius,span=1.6,gap=.28){for(let i=0;i<count;i++)ring(x,y,colors[i%colors.length],radius*(1-i*.08),span,i*gap);}
function bubble(x,y,count,{colors,spreadX=60,spreadY=16,size=[3,10],rise=[30,90],life=[1.8,3.2],window=.8}={}){
  if(motion.matches)return;
  for(let i=0;i<count;i++)bubbles.push({x:x+(Math.random()-.5)*2*spreadX,y:y+(Math.random()-.5)*2*spreadY,r:size[0]+Math.random()*(size[1]-size[0]),vy:-(rise[0]+Math.random()*(rise[1]-rise[0])),amp:4+Math.random()*10,freq:.7+Math.random()*1.3,phase:Math.random()*TAU,age:-Math.random()*window,life:life[0]+Math.random()*(life[1]-life[0]),color:colors[Math.floor(Math.random()*colors.length)]});
  const cap=mobileRender?55:130;if(bubbles.length>cap)bubbles.splice(0,bubbles.length-cap);
  startFx();
}
function slash(x,y,{color='#ffe49e',width=innerWidth*1.1,duration=.7,delay=0,angle=0}={}){
  if(motion.matches)return;
  slashes.push({x,y,color,width,duration,age:-delay,angle});if(slashes.length>8)slashes.shift();startFx();
}
function godrays(x,y,{colors=['#ffe49e'],beams=10,radius=Math.max(innerWidth,innerHeight)*.55,duration=2.4,alpha=.42,spin=.32,delay=0}={}){
  if(motion.matches)return;
  raysList.push({x,y,colors,beams,radius,duration,alpha,spin,age:-delay,phase:Math.random()*TAU});if(raysList.length>6)raysList.shift();startFx();
}
function converge(x,y,count,{colors,radius=Math.min(innerWidth,innerHeight)*.45,duration=.65,delay=0,swirl=2.1}={}){
  if(motion.matches)return;
  if(mobileRender)count=Math.ceil(count*.65);
  for(let i=0;i<count;i++){
    const a=Math.random()*TAU,r=radius*(.55+Math.random()*.55);
    converges.push({
      tx:x,ty:y,a0:a,r0:r,swirl:(Math.random()<.5?1:-1)*swirl*(.7+Math.random()*.6),
      age:-delay-Math.random()*.18,life:duration*(.75+Math.random()*.35),
      size:1.3+Math.random()*2.3,color:colors[Math.floor(Math.random()*colors.length)],
    });
  }
  const cap=mobileRender?90:180;if(converges.length>cap)converges.splice(0,converges.length-cap);
  startFx();
}
function band(){/* retired PPT gradient ribbon; volumetric godrays/slashes replace it */}
function mote(x,y,r,color,alpha,star){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(r)||!Number.isFinite(alpha)||r<=0||alpha<=0)return;
  const a=Math.min(1,alpha);
  fxCtx.globalAlpha=a*.48;
  const gs=r*3.4,sp=sprite(color);
  fxCtx.drawImage(sp,x-gs,y-gs,gs*2,gs*2);
  fxCtx.globalAlpha=a;fxCtx.fillStyle=star?'#fff':color;fxCtx.beginPath();
  if(star){const k=r*2.2;fxCtx.moveTo(x,y-k);fxCtx.quadraticCurveTo(x,y,x+k,y);fxCtx.quadraticCurveTo(x,y,x,y+k);fxCtx.quadraticCurveTo(x,y,x-k,y);fxCtx.quadraticCurveTo(x,y,x,y-k);}
  else fxCtx.arc(x,y,r,0,TAU);
  fxCtx.fill();
}
const easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function fxLoop(now){
  fxRaf=0;
  if(mobileRender&&now-fxLast<30&&!document.hidden){fxRaf=requestAnimationFrame(fxLoop);return;}
  const ageDt=Math.max(0,(now-fxLast)/1000),dt=Math.min(.05,ageDt);fxLast=now;
  const t=now/1000;
  clearFxSurface();fxCtx.setTransform(fxDpr,0,0,fxDpr,0,0);
  fxCtx.globalCompositeOperation='lighter';
  // Volumetric rotating godrays
  raysList=raysList.filter(ry=>(ry.age+=ageDt)<ry.duration);
  for(const ry of raysList){
    if(ry.age<0)continue;
    const p=ry.age/ry.duration,env=p<.18?p/.18:Math.pow(1-(p-.18)/.82,1.4);
    const rot=ry.phase+ry.age*ry.spin,gradCache=[];
    for(let i=0;i<ry.beams;i++){
      const ang=rot+(i/ry.beams)*TAU,spread=TAU/(ry.beams*2.3),ci=i%ry.colors.length,c=ry.colors[ci];
      const x1=ry.x+Math.cos(ang-spread)*ry.radius,y1=ry.y+Math.sin(ang-spread)*ry.radius;
      const x2=ry.x+Math.cos(ang+spread)*ry.radius,y2=ry.y+Math.sin(ang+spread)*ry.radius;
      let g=gradCache[ci];
      if(!g){
        g=fxCtx.createRadialGradient(ry.x,ry.y,8,ry.x,ry.y,ry.radius);
        g.addColorStop(0,rgba(c,ry.alpha*env));g.addColorStop(.55,rgba(c,ry.alpha*.35*env));g.addColorStop(1,rgba(c,0));
        gradCache[ci]=g;
      }
      fxCtx.globalAlpha=1;fxCtx.fillStyle=g;fxCtx.beginPath();
      fxCtx.moveTo(ry.x,ry.y);fxCtx.lineTo(x1,y1);fxCtx.lineTo(x2,y2);fxCtx.closePath();fxCtx.fill();
    }
  }
  // Dual-pass luminous shockwaves
  rings=rings.filter(r=>(r.age+=ageDt)<r.span);
  for(const r of rings){
    if(r.age<0)continue;
    const p=r.age/r.span,e=1-Math.pow(1-p,3.6),a=Math.pow(1-p,1.6),rad=Math.max(1,r.radius*e);
    fxCtx.strokeStyle=r.color;
    fxCtx.globalAlpha=a*.22;fxCtx.lineWidth=Math.max(2,10*(1-p));fxCtx.beginPath();fxCtx.arc(r.x,r.y,rad,0,TAU);fxCtx.stroke();
    fxCtx.strokeStyle='#ffffff';
    fxCtx.globalAlpha=a*.65;fxCtx.lineWidth=Math.max(.7,2.4*(1-p));fxCtx.beginPath();fxCtx.arc(r.x,r.y,rad,0,TAU);fxCtx.stroke();
  }
  // Anamorphic horizon light slashes
  slashes=slashes.filter(s=>(s.age+=ageDt)<s.duration);
  for(const s of slashes){
    if(s.age<0)continue;
    const p=s.age/s.duration,w=s.width*(p<.18?p/.18:1+p*.25),a=p<.15?p/.15:Math.pow(1-(p-.15)/.85,1.8);
    fxCtx.save();fxCtx.translate(s.x,s.y);fxCtx.rotate(s.angle);
    const g=fxCtx.createLinearGradient(-w/2,0,w/2,0);
    g.addColorStop(0,rgba(s.color,0));g.addColorStop(.35,rgba(s.color,.65*a));g.addColorStop(.5,`rgba(255,255,255,${a})`);g.addColorStop(.65,rgba(s.color,.65*a));g.addColorStop(1,rgba(s.color,0));
    fxCtx.globalAlpha=1;fxCtx.fillStyle=g;
    fxCtx.fillRect(-w/2,-1.5*(1-p*.5),w,3*(1-p*.5));
    const core=sprite(s.color),cw=Math.max(18,52*(1-p*.4));
    fxCtx.globalAlpha=a*.9;fxCtx.drawImage(core,-cw,-cw*.35,cw*2,cw*.7);
    fxCtx.restore();
  }
  // Energy convergence streamlines
  converges=converges.filter(cv=>(cv.age+=ageDt)<cv.life);
  for(const cv of converges){
    if(cv.age<0)continue;
    const p=cv.age/cv.life,e=p*p,r=cv.r0*(1-e),a=cv.a0+cv.swirl*e;
    const x=cv.tx+Math.cos(a)*r,y=cv.ty+Math.sin(a)*r*.78;
    const prevE=Math.max(0,p-.08)**2,pr=cv.r0*(1-prevE),pa=cv.a0+cv.swirl*prevE;
    const px=cv.tx+Math.cos(pa)*pr,py=cv.ty+Math.sin(pa)*pr*.78;
    const alpha=(p<.2?p/.2:1-p*.6)*.9;
    fxCtx.globalAlpha=alpha;fxCtx.strokeStyle=cv.color;fxCtx.lineWidth=cv.size;fxCtx.lineCap='round';
    fxCtx.beginPath();fxCtx.moveTo(px,py);fxCtx.lineTo(x,y);fxCtx.stroke();
    fxCtx.fillStyle='#fff';fxCtx.beginPath();fxCtx.arc(x,y,cv.size*.55,0,TAU);fxCtx.fill();
  }
  // Rising luminous embers
  bubbles=bubbles.filter(b=>(b.age+=ageDt)<b.life);
  for(const b of bubbles){
    if(b.age<0)continue;
    const q=b.age/b.life,y=b.y+b.vy*b.age,x=b.x+Math.sin(b.age*b.freq*Math.PI+b.phase)*b.amp;
    const pop=q>.84?(q-.84)/.16:0,r=b.r*Math.min(1,b.age*3)*(1-pop*.4),a=(q<.15?q/.15:1)*(1-pop);
    if(r<=.2)continue;
    mote(x,y,Math.min(r,3.8),b.color,a*.85,b.r>7.2);
  }
  // Sparks, stretched streaks & tumbling foil shards
  particles=particles.filter(p=>(p.age+=ageDt)<p.life);
  for(const p of particles){
    if(p.age<0)continue;
    const damp=Math.exp(-p.drag*dt);
    p.vx*=damp;p.vy=p.vy*damp+p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    p.spin+=p.turn*dt;
    const t2=p.age/p.life,fade=t2<.14?t2/.14:Math.pow(1-t2,1.25),flicker=.78+.22*Math.sin(p.age*10+p.spin);
    const alpha=fade*flicker,spd=Math.hypot(p.vx,p.vy),rad=p.size*(1.12-.45*t2);
    if(p.shard){
      const w2=Math.max(.25,Math.abs(Math.cos(p.age*p.flip)))*rad*1.5,h2=rad*2.2;
      fxCtx.save();fxCtx.translate(p.x,p.y);fxCtx.rotate(p.spin);
      fxCtx.globalAlpha=alpha*.92;fxCtx.fillStyle=p.color;
      fxCtx.beginPath();fxCtx.moveTo(0,-h2);fxCtx.lineTo(w2,0);fxCtx.lineTo(0,h2);fxCtx.lineTo(-w2,0);fxCtx.closePath();fxCtx.fill();
      fxCtx.globalAlpha=alpha*.55;fxCtx.fillStyle='#fff';fxCtx.beginPath();fxCtx.moveTo(0,-h2*.5);fxCtx.lineTo(w2*.5,0);fxCtx.lineTo(0,h2*.5);fxCtx.lineTo(-w2*.5,0);fxCtx.closePath();fxCtx.fill();
      fxCtx.restore();
    }else if(p.streak&&spd>55){
      const len=Math.min(42,spd*.045),nx=p.vx/spd,ny=p.vy/spd;
      fxCtx.globalAlpha=alpha*.9;fxCtx.strokeStyle=p.color;fxCtx.lineWidth=Math.max(1,rad*.85);fxCtx.lineCap='round';
      fxCtx.beginPath();fxCtx.moveTo(p.x,p.y);fxCtx.lineTo(p.x-nx*len,p.y-ny*len);fxCtx.stroke();
      fxCtx.globalAlpha=alpha;fxCtx.fillStyle='#fff';fxCtx.beginPath();fxCtx.arc(p.x,p.y,rad*.5,0,TAU);fxCtx.fill();
    }else{
      mote(p.x,p.y,rad,p.color,alpha,p.star);
    }
  }
  // EXP spiral flyers
  flyers=flyers.filter(f=>(f.age+=ageDt)<f.life);
  for(const f of flyers){
    if(f.age<0)continue;
    const k=f.age/f.life,e=k*k*(3-2*k),r=f.rad*Math.sin(Math.PI*k)*(1-k*.4),a=f.phase+f.turn*TAU*e;
    mote(f.sx*(1-e)+f.tx*e+Math.cos(a)*r,f.sy*(1-e)+f.ty*e+Math.sin(a)*r*.7,f.size*(1.2-.45*k),f.color,Math.min(1,k*6)*(k>.9?(1-k)*10:1)*(.8+.2*Math.sin(f.age*9+f.phase)),f.star);
  }
  fxHooks=fxHooks.filter(hook=>{try{return hook(dt)!==false;}catch(e){console.warn('Effect interrupted',e);recoverChargeFx();return false;}});
  fxCtx.globalAlpha=1;fxCtx.globalCompositeOperation='source-over';
  if(particles.length||rings.length||bubbles.length||slashes.length||raysList.length||converges.length||flyers.length||fxHooks.length){
    fxRaf=requestAnimationFrame(fxLoop);
  }else{fxRunning=false;clearFxSurface();fx.hidden=true;}
}
const DOT_COLORS=MOUTH_COLORS;
function floatDots(x,y,tier,count,spread){emit(x,y,count,{colors:DOT_COLORS[tier],spread:TAU,speed:[22,150],life:[1.3,2.8],size:[1.3,3.5],gravity:-32,drag:1.4,jitter:spread});}
function burstFx(rect,tier){
  const x=rect.x+rect.width*.5,y=rect.y+rect.height*.14,colors=TIER_COLORS[tier];
  flash.className='flash '+RARITIES[tier].key;void flash.offsetWidth;flash.classList.add('go');
  slash(x,y,{color:colors[0],width:innerWidth*(.72+tier*.14),duration:.55+tier*.06});
  ripples(x,y,colors,2+Math.min(tier,2),Math.max(innerWidth,innerHeight)*(.32+tier*.09),1.35,.2);
  emit(x,y,24+tier*16,{colors:DOT_COLORS[tier],spread:2.3,speed:[140,460+tier*70],life:[.65,1.45+tier*.2],size:[1.2,3.2],gravity:-35,drag:2.1,jitter:rect.width*.5,streak:true});
  if(tier>=2)emit(x,y,10+tier*6,{colors:DOT_COLORS[tier],spread:2.6,speed:[90,290],life:[.8,1.5],size:[2,3.6],gravity:120,drag:1.7,jitter:rect.width*.45,shard:true});
}
const dim=byId('dim'),urSplash=byId('urSplash'),frame=byId('frame'),rays=byId('rays'),beat=byId('beat');
function dimTo(value){dim.style.opacity=String(value);}
function triggerShake(cls){
  if(motion.matches)return;
  frame.classList.remove('shake-1','shake-2','shake-3');
  void frame.offsetWidth;
  frame.classList.add(cls);
}
function endCeremony(){
  stopRevealAudio();
  currentCeremonyTier=-1;
  revealTimers.forEach(clearTimeout);revealTimers=[];ctaRow?.classList.remove('waiting');
  clearTransientFx();dimTo(0);urSplash.classList.remove('go');rays.classList.remove('go');beat.classList.remove('go');
  frame?.classList.remove('shake-1','shake-2','shake-3');
  card?.classList.remove('foil','dissolve');
}
function cardCenter(){const r=card.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r];}
const ctaRow=document.querySelector('.cta-row');
const REVEAL_DONE=[650,1250,2600,4700,7000];
let currentCeremonyTier=-1;
function skipLowTierCeremony(){
  if(screen!=='result'||!ctaRow?.classList.contains('waiting'))return false;
  if(currentCeremonyTier<0||currentCeremonyTier>=3)return false;
  endCeremony();
  cardStage.classList.remove('stack-pending');
  cardStage.classList.add('lit');
  card.classList.remove('hold','foil','dissolve','reveal-0','reveal-1','reveal-2');
  presentCardSurface({showcase:false});
  syncCardVoiceWave();
  if(!revealQueue.length)checkTrophies();
  return true;
}
function ceremony(person,playVoice=false,opts={}){
  const rank=nikkeCardTier(person),tier=Math.min(rank,4);
  const ssrToUr=tier>=4&&!!opts?.ssrToUr;
  currentCeremonyTier=tier;
  const colors=TIER_COLORS[tier],at=(ms,run)=>revealTimers.push(setTimeout(run,ms));
  const cue=(kind,grade=tier)=>sfx(kind,grade,true);
  at(REVEAL_DONE[tier],()=>{currentCeremonyTier=-1;presentCardSurface({showcase:true});ctaRow.classList.remove('waiting');syncCardVoiceWave();if(!revealQueue.length)checkTrophies();});
  const present=()=>{
    cardStage.classList.remove('stack-pending');
    cardStage.classList.add('lit');
    card.classList.remove('hold');
    card.classList.add('reveal-'+tier);
  };
  const big=Math.max(innerWidth,innerHeight);
  // N/R flip immediately without artificial hold beat.
  if(tier===0){
    present();cue('reveal');
    const [x,y,r]=cardCenter();
    floatDots(x,y,0,16,r.width*.75);
    return;
  }
  if(tier===1){
    present();cue('flip');
    at(620,()=>{
      cue('reveal');
      const [x,y,r]=cardCenter();
      ripples(x,y,colors,2,big*.52,1.5,.24);
      emit(x,y,26,{colors,spread:TAU,speed:[160,420],life:[.5,1.1],size:[1.2,2.6],gravity:0,drag:2.5,jitter:r.width*.3,streak:true});
      floatDots(x,y,1,24,r.width*.85);
    });
    return;
  }
  const showSplash=(text,cls,delay=0)=>{
    urSplash.querySelector('b').innerHTML=rarityGlyphMarkup(text==='UR+'?'URP':text,text);
    urSplash.className='ur-splash '+cls;void urSplash.offsetWidth;
    if(delay>0)at(delay,()=>urSplash.classList.add('go'));
    else urSplash.classList.add('go');
  };
  if(tier===2){
    dimTo(.58);cue('swell');
    const [cx,cy]=cardCenter();
    converge(cx,cy,38,{colors:['#ebd6ff','#a76bff','#ff7ee2'],radius:big*.36,duration:.68,swirl:2.4});
    bubble(cx,innerHeight+10,24,{colors,spreadX:innerWidth*.45,size:[2.5,8],rise:[110,230],life:[2,3],window:1});
    at(700,()=>{
      present();cue('flip');
      const [x,y]=cardCenter();
      godrays(x,y,{colors:['#b98cff','#ff7ee2'],beams:8,radius:big*.48,duration:2.2,alpha:.34});
    });
    at(2000,()=>{
      if(playVoice)playCharacterVoice(person);cue('reveal');
      const [x,y,r]=cardCenter();
      slash(x,y,{color:'#c89cff',width:innerWidth*.95,duration:.55});
      ripples(x,y,colors,3,big*.72,1.8,.25);
      emit(x,y,30,{colors,spread:TAU,speed:[140,420],life:[.6,1.3],size:[1.3,2.9],gravity:40,drag:2.1,jitter:r.width*.35,streak:true});
      emit(x,y,18,{colors,spread:TAU,speed:[70,240],life:[.9,1.7],size:[1.8,3.2],gravity:80,drag:1.6,jitter:r.width*.5,shard:true});
      floatDots(x,y,2,42,r.width*1.1);
    });
    at(5400,()=>dimTo(0));
    return;
  }
  if(tier===3){
    dimTo(.78);cue('ssrIntro');
    const gold=['#fff7d6','#ffd666','#f5a623','#ff8b26'];
    const [cx,cy]=cardCenter();
    converge(cx,cy,46,{colors:gold,radius:big*.42,duration:.35,swirl:2.8});
    at(330,()=>{
      const [x,y]=cardCenter();
      slash(x,y,{color:'#ffd666',width:innerWidth*1.2,duration:.78});
      ripples(x,y,gold,2,big*.6,1.3,.18);
      godrays(x,y,{colors:['#ffe496','#ffaa2b'],beams:10,radius:big*.55,duration:2.3,alpha:.36});
      bubble(innerWidth/2,innerHeight+10,44,{colors:gold,spreadX:innerWidth*.5,size:[2.8,9],rise:[130,290],life:[2.1,3.2],window:1.7});
    });
    showSplash('SSR','ssr',330);
    at(2600,()=>{
      present();cue('flip');
      const [x,y]=cardCenter();
      godrays(x,y,{colors:['#ffe9a6','#ffb838'],beams:12,radius:big*.62,duration:2.4,alpha:.42});
    });
    at(4100,()=>{
      if(playVoice)playCharacterVoice(person);cue('reveal');triggerShake('shake-2');
      const [x,y,r]=cardCenter();
      slash(x,y,{color:'#ffe28a',width:innerWidth*1.25,duration:.65});
      ripples(x,y,gold,4,big*.92,2.1,.22);
      emit(x,y,44,{colors:gold,spread:TAU,speed:[170,520],life:[.65,1.4],size:[1.4,3.1],gravity:25,drag:2,jitter:r.width*.35,streak:true});
      emit(x,y,26,{colors:gold,spread:TAU,speed:[80,280],life:[1,1.9],size:[2,3.6],gravity:85,drag:1.5,jitter:r.width*.5,shard:true});
      floatDots(x,y,3,64,r.width*1.3);
    });
    at(5500,()=>{const end=performance.now()+2300;const drift=()=>{if(performance.now()>end||screen!=='result')return;floatDots(Math.random()*innerWidth,innerHeight*(.3+Math.random()*.6),3,2,40);revealTimers.push(setTimeout(drift,140));};drift();});
    at(8400,()=>dimTo(0));
    return;
  }
  // UR / UR+: rhythmic heartbeat convergence -> chromatic drop crest -> veiled card arrival -> laser dissolve -> sovereign starfall
  if(ssrToUr){
    const holo=['#ff4988','#ff9f1c','#ffd647','#2be0a5','#45a8ff','#b270ff','#ff4988'];
    const gold=['#fff7d6','#ffd666','#f5a623','#ff8b26'];
    dimTo(.82);cue('ssrIntro',3);
    const [cx0,cy0]=cardCenter();
    converge(cx0,cy0,44,{colors:gold,radius:big*.4,duration:.35,swirl:2.8});
    at(320,()=>{
      const [x,y]=cardCenter();
      slash(x,y,{color:'#ffd666',width:innerWidth*1.15,duration:.7});
      ripples(x,y,gold,2,big*.56,1.2,.18);
      godrays(x,y,{colors:['#ffe496','#ffaa2b'],beams:10,radius:big*.52,duration:1.5,alpha:.34});
      showSplash('SSR','ssr',0);
    });
    at(1750,()=>{
      dimTo(.9);cue('urBuild',4);triggerShake('shake-2');
      rays.classList.remove('go');void rays.offsetWidth;rays.classList.add('go');
      const [x,y]=cardCenter();
      converge(x,y,36,{colors:holo,radius:big*.42,duration:.48,swirl:3.1});
      beat.classList.remove('go');void beat.offsetWidth;beat.classList.add('go');
    });
    at(2350,()=>{
      cue('urDrop');showSplash(CARD_RARITIES[rank].label,'ur',0);
      flash.className='flash UR';void flash.offsetWidth;flash.classList.add('go');
      const [x,y]=cardCenter();
      slash(x,y,{color:'#ff8ce0',width:innerWidth*1.35,duration:.88});
      ripples(x,y,holo,4,big*.95,1.9,.18);
      godrays(x,y,{colors:holo,beams:14,radius:big*.68,duration:2.2,alpha:.44});
      emit(x,y,38,{colors:holo,spread:TAU,speed:[180,540],life:[.7,1.4],size:[1.4,3],gravity:0,drag:2.1,streak:true});
      emit(x,y,28,{colors:holo,spread:TAU,speed:[90,320],life:[1,1.8],size:[2,3.8],gravity:60,drag:1.5,shard:true});
      bubble(innerWidth/2,innerHeight+10,36,{colors:holo,spreadX:innerWidth*.52,size:[2.8,9],rise:[140,300],life:[2.2,3.2],window:1.8});
    });
    at(4000,()=>{
      card.classList.add('foil');present();
      const [x,y]=cardCenter();
      godrays(x,y,{colors:holo,beams:12,radius:big*.6,duration:2.6,alpha:.38});
    });
    at(5100,()=>{
      cue('urShimmer');card.classList.add('dissolve');
      const r=card.getBoundingClientRect(),start=performance.now(),dur=1250;
      const shed=()=>{
        const k=(performance.now()-start)/dur;if(k>1||screen!=='result')return;
        const y=r.top+r.height*k;
        emit(r.left+r.width*.5,y,5,{colors:holo,angle:-Math.PI/2,spread:2.2,speed:[60,210],life:[.6,1.25],size:[1.3,2.8],gravity:-50,drag:1.7,jitter:r.width*.9,streak:true});
        if(Math.random()<.55)emit(r.left+r.width*Math.random(),y,2,{colors:holo,angle:-Math.PI/2,spread:1.8,speed:[50,150],life:[.8,1.4],size:[1.8,3],gravity:40,drag:1.4,shard:true});
        revealTimers.push(setTimeout(shed,34));
      };
      shed();
    });
    at(6400,()=>{
      if(playVoice)playCharacterVoice(person);
      cue('urLand');card.classList.remove('foil','dissolve');triggerShake('shake-3');
      const [x,y,r]=cardCenter();
      slash(x,y,{color:'#ffb6e6',width:innerWidth*1.35,duration:.78});
      ripples(x,y,colors,5,big*1.08,2.3,.2);
      emit(x,y,54,{colors:holo,spread:TAU,speed:[180,580],life:[.7,1.5],size:[1.4,3.2],gravity:20,drag:2,jitter:r.width*.35,streak:true});
      emit(x,y,34,{colors:holo,spread:TAU,speed:[90,340],life:[1.1,2.2],size:[2,4],gravity:90,drag:1.4,jitter:r.width*.55,shard:true});
      floatDots(x,y,4,68,r.width*1.35);
      for(let k=0;k<3;k++)at(k*240,()=>emit(innerWidth/2,-12,24,{colors:holo,spread:TAU,speed:[30,140],life:[2.5,3.7],size:[1.8,3.6],gravity:140,drag:1.1,jitter:innerWidth*.55,shard:true}));
    });
    at(7200,()=>{const end=performance.now()+2500;const drift=()=>{if(performance.now()>end||screen!=='result')return;floatDots(Math.random()*innerWidth,innerHeight*(.3+Math.random()*.6),4,2,40);revealTimers.push(setTimeout(drift,140));};drift();});
    at(10200,()=>{dimTo(0);rays.classList.remove('go');});
    return;
  }
  dimTo(.9);cue('urBuild');
  const holo=['#ff4988','#ff9f1c','#ffd647','#2be0a5','#45a8ff','#b270ff','#ff4988'];
  rays.classList.remove('go');void rays.offsetWidth;rays.classList.add('go');
  const [cx,cy]=cardCenter();
  const pulse=(k,scale,doConverge=false)=>{
    const [x,y]=cardCenter();
    ripples(x,y,[holo[k%6]],1,big*scale,.85,0);
    if(doConverge)converge(x,y,24,{colors:holo,radius:big*.36,duration:.45,swirl:2.6});
    beat.classList.remove('go');void beat.offsetWidth;beat.classList.add('go');
  };
  [0,750,1350,1800].forEach((d,i)=>at(d+450,()=>pulse(i,.34+i*.11,i<3)));
  at(2000,()=>{
    cue('urDrop');showSplash(CARD_RARITIES[rank].label,'ur',0);
    flash.className='flash UR';void flash.offsetWidth;flash.classList.add('go');
    const [x,y]=cardCenter();
    slash(x,y,{color:'#ff8ce0',width:innerWidth*1.35,duration:.88});
    ripples(x,y,holo,4,big*.95,1.9,.18);
    godrays(x,y,{colors:holo,beams:14,radius:big*.68,duration:2.2,alpha:.44});
    emit(x,y,38,{colors:holo,spread:TAU,speed:[180,540],life:[.7,1.4],size:[1.4,3],gravity:0,drag:2.1,streak:true});
    emit(x,y,28,{colors:holo,spread:TAU,speed:[90,320],life:[1,1.8],size:[2,3.8],gravity:60,drag:1.5,shard:true});
    bubble(innerWidth/2,innerHeight+10,36,{colors:holo,spreadX:innerWidth*.52,size:[2.8,9],rise:[140,300],life:[2.2,3.2],window:1.8});
  });
  for(let i=0;i<4;i++)at(2900+i*950+420,()=>pulse(i+4,.3,false));
  at(4000,()=>{
    card.classList.add('foil');present();
    const [x,y]=cardCenter();
    godrays(x,y,{colors:holo,beams:12,radius:big*.6,duration:2.6,alpha:.38});
  });
  at(5100,()=>{
    cue('urShimmer');card.classList.add('dissolve');
    const r=card.getBoundingClientRect(),start=performance.now(),dur=1250;
    const shed=()=>{
      const k=(performance.now()-start)/dur;if(k>1||screen!=='result')return;
      const y=r.top+r.height*k;
      emit(r.left+r.width*.5,y,5,{colors:holo,angle:-Math.PI/2,spread:2.2,speed:[60,210],life:[.6,1.25],size:[1.3,2.8],gravity:-50,drag:1.7,jitter:r.width*.9,streak:true});
      if(Math.random()<.55)emit(r.left+r.width*Math.random(),y,2,{colors:holo,angle:-Math.PI/2,spread:1.8,speed:[50,150],life:[.8,1.4],size:[1.8,3],gravity:40,drag:1.4,shard:true});
      revealTimers.push(setTimeout(shed,34));
    };
    shed();
  });
  at(6400,()=>{
    if(playVoice)playCharacterVoice(person);
    cue('urLand');card.classList.remove('foil','dissolve');triggerShake('shake-3');
    const [x,y,r]=cardCenter();
    slash(x,y,{color:'#ffb6e6',width:innerWidth*1.35,duration:.78});
    ripples(x,y,colors,5,big*1.08,2.3,.2);
    emit(x,y,54,{colors:holo,spread:TAU,speed:[180,580],life:[.7,1.5],size:[1.4,3.2],gravity:20,drag:2,jitter:r.width*.35,streak:true});
    emit(x,y,34,{colors:holo,spread:TAU,speed:[90,340],life:[1.1,2.2],size:[2,4],gravity:90,drag:1.4,jitter:r.width*.55,shard:true});
    floatDots(x,y,4,68,r.width*1.35);
    for(let k=0;k<3;k++)at(k*240,()=>emit(innerWidth/2,-12,24,{colors:holo,spread:TAU,speed:[30,140],life:[2.5,3.7],size:[1.8,3.6],gravity:140,drag:1.1,jitter:innerWidth*.55,shard:true}));
  });
  at(7200,()=>{const end=performance.now()+2500;const drift=()=>{if(performance.now()>end||screen!=='result')return;floatDots(Math.random()*innerWidth,innerHeight*(.3+Math.random()*.6),4,2,40);revealTimers.push(setTimeout(drift,140));};drift();});
  at(10200,()=>{dimTo(0);rays.classList.remove('go');});
}
function setupTwinkles(){/* replaced by canvas ambient motes */}

/* ---------- pointer click burst ----------
   Baked 30-frame atlas (halo, dot matrix, core, broken diamond, outer frame) plus four shards.
   Everything is painted at CB_SCALE = 0.5 of the designed size; the atlas is baked at the same
   half ratio so one device pixel stays one device pixel. Decoration only: no pointer events. */
const CB_SCALE=.5,CB_DURATION=400,CB_ALIVE=12;
const CB_CELL=220,CB_HALF=CB_CELL*.5,CB_FRAMES=30,CB_COLS=6,CB_ROWS=5;
const CB_DOT=10,CB_SHARD=64,CB_SHARD_R=20,SQRT2=Math.SQRT2,HALF_SQRT2=Math.SQRT1_2;
const CB_R_MID=[34,41,47,51,52.5,54,55.5,57,57,57.5,58];
const CB_BLADE_W=[3.7,4.5,4.95,5.15,5.25,5.2,5.1,4.9,4.55,4.3,4.1];
const CB_GAP=[2.7,3.1,3.45,3.65,3.75,3.85,3.95,4,4,4,4];
const CB_BLADE_A=[.92,.96,.98,.98,.98,.96,.92,.82,.28,.11,0];
const CB_GLOW_A=[.98,1,1,.98,.95,.9,.82,.64,.14,.03,0];
const CB_COOL=[0,0,0,0,0,.04,.1,.3,.98,1,1];
const CB_IN1_R=[16,21,25,27,29,31.5,33.5,35.5,37,38,38.5];
const CB_IN1_A=[.76,.8,.8,.72,.62,.5,.36,.16,.02,0,0];
const CB_IN2_R=[10.5,14,17.5,19.8,21.5,23,24,25,25.5,26,26];
const CB_IN2_A=[.54,.54,.48,.38,.26,.14,.05,0,0,0,0];
const CB_OUT_R=[40,44,49,58.5,62.5,66.5,69.5,72.5,73.5,75,75.5];
const CB_OUT_A=[0,0,.24,.54,.52,.46,.38,.26,.09,.02,0];
const CB_HALO_R=[82,85,88,90,92,93.5,95,96,96.5,97,97.5];
const CB_HALO_A=[.96,1,1,.98,.94,.86,.76,.58,.16,.04,0];
const CB_DOT_A=[.64,.64,.62,.58,.5,.4,.26,.1,.01,0,0];

const cbCanvas=byId('clickFx');
let cbCtx=null, cbBake=0, cbAtlas=null, cbDotSpr=null, cbShardSmall=null, cbShardLarge=null;
let cbPool=[], cbRaf=0, cbDpr=1, cbW=0, cbH=0;
const cbClamp=v=>v<0?0:v>1?1:v;
const cbLerp=(a,b,t)=>a+(b-a)*t;
const cbSmooth=(e0,e1,x)=>{const t=cbClamp((x-e0)/(e1-e0));return t*t*(3-2*t)};
const cbEaseC=t=>1-Math.pow(1-cbClamp(t),3);
const cbEaseQ=t=>1-(1-cbClamp(t))*(1-cbClamp(t));
/* Piecewise linear over the ten reference frames (t = 0.0 … 1.0). */
function cbKeys(keys,t){
  const f=cbClamp(t)*10,i=Math.min(keys.length-2,Math.floor(f));
  return cbLerp(keys[i],keys[i+1],f-i);
}
function cbDiamond(g,x,y,r){
  g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();
}
function cbOffscreen(cssW,cssH,scale){
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(cssW*scale));c.height=Math.max(1,Math.round(cssH*scale));
  const g=c.getContext('2d');g.setTransform(scale,0,0,scale,0,0);
  return {canvas:c,ctx:g};
}
function cbBakeDot(scale){
  const s=cbOffscreen(CB_DOT,CB_DOT,scale),g=s.ctx,mid=CB_DOT*.5;
  g.fillStyle='rgba(175,234,255,1)';
  g.shadowColor='rgba(100,210,255,.95)';g.shadowBlur=1.8;
  g.beginPath();g.arc(mid,mid,.9,0,Math.PI*2);g.fill();
  return s.canvas;
}
function cbBakeShard(scale,blur){
  const s=cbOffscreen(CB_SHARD,CB_SHARD,scale),g=s.ctx,mid=CB_SHARD*.5;
  g.translate(mid,mid);
  const grad=g.createLinearGradient(-CB_SHARD_R,-CB_SHARD_R,CB_SHARD_R,CB_SHARD_R);
  grad.addColorStop(0,'rgba(195,242,255,1)');grad.addColorStop(1,'rgba(125,198,255,.72)');
  g.fillStyle=grad;g.shadowColor='rgba(105,195,255,.65)';g.shadowBlur=blur;
  cbDiamond(g,0,0,CB_SHARD_R);g.fill();
  return s.canvas;
}
/* Layers 1-5 centred on (0,0) into one atlas cell. */
function cbCoreLayers(g,t,scale){
  g.save();g.globalCompositeOperation='lighter';
  const haloR=cbKeys(CB_HALO_R,t),haloA=cbKeys(CB_HALO_A,t);
  if(haloA>.005){
    const grad=g.createRadialGradient(0,0,0,0,0,haloR);
    grad.addColorStop(0,'rgba(135,240,255,'+(.48*haloA).toFixed(3)+')');
    grad.addColorStop(.24,'rgba(72,185,255,'+(.46*haloA).toFixed(3)+')');
    grad.addColorStop(.5,'rgba(42,132,255,'+(.38*haloA).toFixed(3)+')');
    grad.addColorStop(.76,'rgba(28,95,245,'+(.18*haloA).toFixed(3)+')');
    grad.addColorStop(1,'rgba(20,70,220,0)');
    g.fillStyle=grad;g.beginPath();g.arc(0,0,haloR,0,Math.PI*2);g.fill();
  }
  const dotA=cbKeys(CB_DOT_A,t);
  if(dotA>.005){
    const step=5.6,hazeA=dotA*(1-cbSmooth(.16,.5,t))*.13;
    if(hazeA>.003){g.fillStyle='rgba(70,155,255,'+hazeA.toFixed(3)+')';g.fillRect(-34,-34,68,68);}
    const fade=cbSmooth(.28,.68,t),dotHalf=CB_DOT*.5,dotSrcW=CB_DOT*scale;
    g.save();
    for(let gy=-6;gy<=6;gy++)for(let gx=-6;gx<=6;gx++){
      const radNorm=Math.min(1,Math.hypot(gx,gy)/7.2),boxNorm=Math.max(Math.abs(gx),Math.abs(gy))/6;
      const a=dotA*(1-Math.pow(radNorm,2.2)*.48)*(1-fade*Math.pow(boxNorm,1.4)*.78)*.36;
      if(a<=.01)continue;
      g.globalAlpha=a;
      g.drawImage(cbDotSpr,0,0,dotSrcW,dotSrcW,gx*step-dotHalf,gy*step-dotHalf,CB_DOT,CB_DOT);
    }
    g.restore();
  }
  const in1R=cbKeys(CB_IN1_R,t),in1A=cbKeys(CB_IN1_A,t);
  if(in1A>.005){
    const coreFillA=in1A*cbLerp(.54,.24,cbSmooth(.1,.6,t));
    const gradCore=g.createRadialGradient(0,0,0,0,0,in1R);
    gradCore.addColorStop(0,'rgba(180,252,255,'+(coreFillA*.88).toFixed(3)+')');
    gradCore.addColorStop(.55,'rgba(95,224,255,'+(coreFillA*.68).toFixed(3)+')');
    gradCore.addColorStop(1,'rgba(65,178,255,'+(coreFillA*.22).toFixed(3)+')');
    g.fillStyle=gradCore;cbDiamond(g,0,0,in1R);g.fill();
    const bloomA=(1-cbSmooth(.04,.4,t))*.56;
    if(bloomA>.005){
      const gradCenter=g.createRadialGradient(0,0,0,0,0,in1R*1.05);
      gradCenter.addColorStop(0,'rgba(225,255,255,'+bloomA.toFixed(3)+')');
      gradCenter.addColorStop(.45,'rgba(110,232,255,'+(bloomA*.55).toFixed(3)+')');
      gradCenter.addColorStop(1,'rgba(70,185,255,0)');
      g.fillStyle=gradCenter;g.beginPath();g.arc(0,0,in1R*1.05,0,Math.PI*2);g.fill();
    }
    g.save();
    g.strokeStyle='rgba(155,240,255,'+in1A.toFixed(3)+')';g.lineWidth=1.2;
    g.shadowColor='rgba(80,205,255,'+(in1A*.75).toFixed(3)+')';g.shadowBlur=4;
    cbDiamond(g,0,0,in1R);g.stroke();
    const dblA=in1A*cbSmooth(.1,.22,t)*(1-cbSmooth(.38,.62,t))*.42;
    if(dblA>.01){
      g.shadowBlur=0;g.strokeStyle='rgba(130,224,255,'+dblA.toFixed(3)+')';g.lineWidth=.85;
      cbDiamond(g,0,0,in1R+3.4);g.stroke();
    }
    g.restore();
  }
  const in2R=cbKeys(CB_IN2_R,t),in2A=cbKeys(CB_IN2_A,t);
  if(in2A>.005){
    g.save();g.strokeStyle='rgba(165,242,255,'+in2A.toFixed(3)+')';g.lineWidth=.9;
    cbDiamond(g,0,0,in2R);g.stroke();g.restore();
  }
  const rMid=cbKeys(CB_R_MID,t),wBar=cbKeys(CB_BLADE_W,t),gap=cbKeys(CB_GAP,t);
  const bladeA=cbKeys(CB_BLADE_A,t),glowA=cbKeys(CB_GLOW_A,t),cool=cbKeys(CB_COOL,t);
  if(bladeA>.005){
    const dR=wBar*SQRT2*.5,rOut=rMid+dR,rIn=rMid-dR;
    const segments=()=>{
      const signs=[[1,-1],[1,1],[-1,1],[-1,-1]];
      g.beginPath();
      for(const [sx,sy] of signs){
        g.moveTo(sx*gap,sy*(rOut-gap));g.lineTo(sx*(rOut-gap),sy*gap);
        g.lineTo(sx*(rIn-gap),sy*gap);g.lineTo(sx*gap,sy*(rIn-gap));g.closePath();
      }
    };
    if(glowA>.01){
      g.save();g.fillStyle='rgba(35,118,255,'+(.68*glowA).toFixed(3)+')';
      g.shadowColor='rgba(38,122,255,'+(.98*glowA).toFixed(3)+')';g.shadowBlur=24;
      segments();g.fill();g.restore();
      g.save();g.fillStyle='rgba(92,205,255,'+(.72*glowA).toFixed(3)+')';
      g.shadowColor='rgba(72,192,255,'+(.95*glowA).toFixed(3)+')';g.shadowBlur=10;
      segments();g.fill();g.restore();
    }
    const cr=Math.round(cbLerp(250,128,cool)),cg=Math.round(cbLerp(254,174,cool));
    g.save();
    g.fillStyle='rgba('+cr+','+cg+',255,'+bladeA.toFixed(3)+')';
    g.shadowColor='rgba('+Math.round(cbLerp(150,68,cool))+','+Math.round(cbLerp(232,128,cool))+',255,'+(.65*Math.max(glowA,bladeA*.65)).toFixed(3)+')';
    g.shadowBlur=cbLerp(4.2,4.5,cool);
    segments();g.fill();g.restore();
  }
  const outR=cbKeys(CB_OUT_R,t),outA=cbKeys(CB_OUT_A,t);
  if(outA>.005){
    const ringR=2.3,inset=ringR*HALF_SQRT2;
    g.save();
    g.strokeStyle='rgba(130,196,255,'+outA.toFixed(3)+')';g.lineWidth=1.05;
    g.shadowColor='rgba(75,165,255,'+(outA*.85).toFixed(3)+')';g.shadowBlur=4.5;
    g.beginPath();
    g.moveTo(inset,-outR+inset);g.lineTo(outR-inset,-inset);
    g.moveTo(outR-inset,inset);g.lineTo(inset,outR-inset);
    g.moveTo(-inset,outR-inset);g.lineTo(-outR+inset,inset);
    g.moveTo(-outR+inset,-inset);g.lineTo(-inset,-outR+inset);
    g.stroke();
    for(const [vx,vy] of [[0,-outR],[outR,0],[0,outR],[-outR,0]]){
      g.beginPath();g.arc(vx,vy,ringR,0,Math.PI*2);g.stroke();
    }
    g.restore();
  }
  g.restore();
}
function cbEnsure(){
  const scale=Math.max(.25,Math.round(cbDpr*CB_SCALE*100)/100);
  if(cbAtlas&&cbBake===scale)return true;
  cbBake=scale;
  cbDotSpr=cbBakeDot(scale);
  cbShardSmall=cbBakeShard(scale,3.5);
  cbShardLarge=cbBakeShard(scale,5.5);
  const atlas=cbOffscreen(CB_COLS*CB_CELL,CB_ROWS*CB_CELL,scale),g=atlas.ctx;
  for(let f=0;f<CB_FRAMES;f++){
    const ox=(f%CB_COLS)*CB_CELL,oy=Math.floor(f/CB_COLS)*CB_CELL;
    g.save();g.beginPath();g.rect(ox,oy,CB_CELL,CB_CELL);g.clip();
    g.translate(ox+CB_HALF,oy+CB_HALF);cbCoreLayers(g,f/CB_FRAMES,scale);g.restore();
  }
  cbAtlas=atlas.canvas;
  return true;
}
function cbResize(){
  if(!cbCtx)return;
  cbDpr=Math.min(devicePixelRatio||1,2);
  cbW=innerWidth;cbH=innerHeight;
  const w=Math.max(1,Math.round(cbW*cbDpr)),h=Math.max(1,Math.round(cbH*cbDpr));
  if(cbCanvas.width!==w||cbCanvas.height!==h){cbCanvas.width=w;cbCanvas.height=h;}
  cbEnsure();
}
function cbShards(){
  const base=Math.random()*Math.PI*2,offsets=[-.85,-.25,.35,1.45];
  const sizes=[7.4,8.8,13.2,15.8],alphas=[.86,.82,.62,.55],births=[0,.08,.08,0];
  for(let s=sizes.length-1;s>0;s--){
    const j=Math.floor(Math.random()*(s+1));
    [sizes[s],sizes[j]]=[sizes[j],sizes[s]];
    [alphas[s],alphas[j]]=[alphas[j],alphas[s]];
  }
  return offsets.map((offset,i)=>{
    const ang=base+offset+(Math.random()-.5)*.44,r0=47+Math.random()*10,drift=4.5+Math.random()*4;
    return {x:Math.cos(ang)*r0,y:Math.sin(ang)*r0,dx:Math.cos(ang)*drift,dy:Math.sin(ang)*drift,
      size:sizes[i]*(.92+Math.random()*.16),birth:births[i],peak:alphas[i]};
  });
}
function cbDraw(fx,t){
  const frame=Math.min(CB_FRAMES-1,Math.floor(t*CB_FRAMES));
  const col=frame%CB_COLS,row=(frame/CB_COLS)|0,srcCell=CB_CELL*cbBake;
  const shardSrc=CB_SHARD*cbBake,spriteBase=CB_SHARD/(CB_SHARD_R*2);
  cbCtx.save();
  cbCtx.translate(fx.x,fx.y);
  cbCtx.scale(CB_SCALE,CB_SCALE);
  cbCtx.globalAlpha=1;
  cbCtx.drawImage(cbAtlas,col*srcCell,row*srcCell,srcCell,srcCell,-CB_HALF,-CB_HALF,CB_CELL,CB_CELL);
  for(const sh of fx.shards){
    if(t<sh.birth)continue;
    const lt=(t-sh.birth)/(1-sh.birth);
    const alpha=sh.peak*cbSmooth(0,.08,lt)*(1-cbSmooth(.42,.82,lt));
    if(alpha<=.008)continue;
    const move=cbEaseQ(cbClamp(lt/.78));
    const sx=sh.x+sh.dx*move,sy=sh.y+sh.dy*move;
    const scale=cbLerp(.8,1,cbEaseC(cbClamp(lt/.12)));
    const size=sh.size*scale*2*spriteBase,half=size*.5;
    cbCtx.globalAlpha=alpha;
    cbCtx.drawImage(sh.size>12?cbShardLarge:cbShardSmall,0,0,shardSrc,shardSrc,sx-half,sy-half,size,size);
  }
  cbCtx.restore();
}
function cbLoop(now){
  cbRaf=0;
  if(!cbCtx||!cbAtlas)return;
  cbCtx.setTransform(cbDpr,0,0,cbDpr,0,0);
  cbCtx.clearRect(0,0,cbW,cbH);
  let write=0;
  if(cbPool.length){
    cbCtx.save();cbCtx.globalCompositeOperation='lighter';
    for(const fx of cbPool){
      if(fx.start==null)fx.start=now; // bake may finish late; the burst still starts at frame 0
      const t=(now-fx.start)/CB_DURATION;
      if(t<1){cbDraw(fx,cbClamp(t));cbPool[write++]=fx;}
    }
    cbCtx.restore();
    cbPool.length=write;
  }
  if(cbPool.length&&!document.hidden&&!motion.matches)cbRaf=requestAnimationFrame(cbLoop);
}
function cbSpawn(x,y){
  if(isLowSpec()||!cbCtx||!cbEnsure())return;
  if(cbPool.length>=CB_ALIVE)cbPool.shift();
  cbPool.push({x,y,start:null,shards:cbShards()});
  if(!cbRaf)cbRaf=requestAnimationFrame(cbLoop);
}
if(cbCanvas&&!cbCanvas.hidden){
  cbCtx=cbCanvas.getContext('2d');
  cbResize();
  addEventListener('resize',cbResize,{passive:true});
  // A tap anywhere leaves the same ink: window capture runs before the game's own handlers.
  addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button!==0)return;
    if(motion.matches||document.hidden)return;
    cbSpawn(event.clientX,event.clientY);
  },{capture:true,passive:true});
  // Bake the atlas and prime the canvas texture path ahead of time so the first click never pays for it.
  const warm=()=>{
    if(!cbCtx)return;
    if(!cbAtlas)cbEnsure();
    if(!cbAtlas)return;
    const w=cbCanvas.width,h=cbCanvas.height;
    cbCtx.setTransform(1,0,0,1,0,0);
    cbCtx.globalAlpha=1;
    cbCtx.drawImage(cbAtlas,0,0);
    cbCtx.drawImage(cbShardSmall,0,0);
    cbCtx.drawImage(cbShardLarge,0,0);
    cbCtx.clearRect(0,0,w,h);
  };
  setTimeout(warm,400);
  if(typeof requestIdleCallback==='function')requestIdleCallback(warm,{timeout:2000});
  motion.addEventListener?.('change',()=>{
    if(!motion.matches)return;
    if(cbRaf){cancelAnimationFrame(cbRaf);cbRaf=0;}
    cbPool.length=0;
    if(cbCtx){cbCtx.setTransform(1,0,0,1,0,0);cbCtx.clearRect(0,0,cbCanvas.width,cbCanvas.height);}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden||cbRaf||!cbPool.length||motion.matches)return;
    cbRaf=requestAnimationFrame(cbLoop);
  });
}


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

/* ---------- level: cards and trophies charge a ten-cell bar; every level improves the odds of the ordinary packs ---------- */
const levelRow=byId('levelRow'),levelBar=byId('levelBar'),levelNum=byId('levelNum');
levelBar.innerHTML='<i></i>'.repeat(LEVEL_CELLS);
save.level.tints??=[];
const levelShown={lv:save.level.lv,charge:save.level.charge,tints:save.level.tints.slice()};
const EXP_NAMES=['普通卡','稀有卡','超稀有卡','SSR卡','UR卡'];
const EXP_BASE=[['#9aa6ba'],['#2f7bff'],['#8b4dff'],['#ff9412'],['#ff3d7f','#ff9f0a','#f5c400','#18c98f','#2f9bff','#a855f7']];
// every rarity flies in many shades of its own colour
const EXP_SHADES=EXP_BASE.map(list=>list.flatMap(c=>[mixHex(c,'#ffffff',.5),mixHex(c,'#ffffff',.25),c,c,mixHex(c,'#000000',.18),mixHex(c,'#000000',.34)]));
const EXP_FILL=['linear-gradient(180deg,#e6ebf3,#aab4c6)','linear-gradient(180deg,#8cc0ff,#2f6fe0)','linear-gradient(180deg,#c9a3ff,#7a3fe0)','linear-gradient(180deg,#ffd27a,#f08a12)','linear-gradient(90deg,#ff3d7f,#ff9f0a,#f5c400,#18c98f,#2f9bff,#a855f7)'];
let chargeQueue=[],chargeBusy=false,chargeEpoch=0,activeChargeItems=[];
let fastTrophyItems=[],fastTrophyRunning=false,trophyUpgradePending=false,trophyFlushTimer=0;
const cellTimers=new Map();
function clearTint(cell){clearTimeout(cellTimers.get(cell));cellTimers.delete(cell);cell.style.background='';cell.classList.remove('tint','ur');}
const paintCell=(cell,tier)=>{cell.classList.toggle('ur',tier===4);cell.style.background=tier===4?'':EXP_FILL[tier];}; // rainbow cells take the UR look from the stylesheet
function isDockUnlocked(){
  const seen=save.commsSeen||[];
  return seen.includes('chime_ur')||seen.includes('starter_chime_ur');
}
function renderDock(){
  let changed=!renderDock.ready;
  const dockOpen=isDockUnlocked(),market=byId('marketButton'),trophy=byId('trophyButton');
  if(market&&market.hidden===dockOpen){changed=true;if(dockOpen&&renderDock.ready)market.classList.add('unlock');market.hidden=!dockOpen;}
  if(trophy&&trophy.hidden===dockOpen){changed=true;if(dockOpen&&renderDock.ready)trophy.classList.add('unlock');trophy.hidden=!dockOpen;}
  if(changed){
    const count=2+(dockOpen?2:0);
    document.querySelector('.home-entries').style.gridTemplateColumns=`repeat(${count},1fr)`;
    renderDock.ready=true;
    if(typeof fitDock==='function')requestAnimationFrame(fitDock);
  }
}
function renderLevel(){
  renderDock();renderChest();
  if(renderLevel.lastLv!==levelShown.lv){renderLevel.lastLv=levelShown.lv;levelNum.textContent=levelShown.lv+' 级';}
  const filled=xpFill(levelShown);
  levelBar.title=`${levelShown.charge} / ${levelXpRequired(levelShown.lv)} EXP`;
  [...levelBar.children].forEach((cell,i)=>{const on=i<filled;cell.classList.toggle('on',on);if(!cellTimers.has(cell)){cell.classList.remove('tint');if(on)paintCell(cell,levelShown.tints[i]??0);else{cell.style.background='';cell.classList.remove('ur');}}});
}
const chargeItem=(tier,from,name,units=LEVEL_CHARGE[tier]??0)=>({tier,from,units,label:(name??EXP_NAMES[tier])+' exp+'+units});
function levelUpFx(){
  levelRow.classList.remove('up');void levelRow.offsetWidth;levelRow.classList.add('up');sfx('levelUp');
  const bar=levelBar.getBoundingClientRect(),num=levelNum.getBoundingClientRect(),cx=bar.x+bar.width/2,cy=bar.y+bar.height/2,gold=['#ffe9a6','#f6c84e','#ffffff','#8fe07a','#35b04f'];
  for(let i=0;i<LEVEL_CELLS;i++)emit(bar.x+bar.width*(i+.5)/LEVEL_CELLS,cy,7,{colors:gold,angle:-Math.PI/2,spread:Math.PI*1.2,speed:[110,400],life:[.6,1.3],size:[1.5,3.8],gravity:340,drag:1.6,delay:i*.018,streak:true});
  ring(cx,cy,'#f6c84e',bar.width*.75,.8);ring(cx,cy,'#8fe07a',bar.width*1.1,1,.08);ring(num.x+num.width/2,num.y+num.height/2,'#ffe9a6',60,.7,.05);
  const splash=byId('levelSplash');splash.textContent=levelShown.lv+' 级';splash.classList.remove('go');void splash.offsetWidth;splash.classList.add('go');
}
function levelUnit(tier){
  const before=xpFill(levelShown);
  if(stepExperience(levelShown,tier)){
    for(const cell of levelBar.children)clearTint(cell);
    renderLevel();
    levelUpFx();
    return LEVEL_CELLS-1;
  }
  levelBar.title=`${levelShown.charge} / ${levelXpRequired(levelShown.lv)} EXP`;
  if(xpFill(levelShown)===before)return -1;
  const cell=levelBar.children[before];
  clearTint(cell);cell.classList.add('on','tint');paintCell(cell,tier);
  cell.classList.remove('pop');void cell.offsetWidth;cell.classList.add('pop');
  cellTimers.set(cell,setTimeout(()=>{cellTimers.delete(cell);cell.classList.remove('tint');},1000));
  return before;
}
const CHARGE_T={burst:.42,gather:.34,hold:.26,depart:.42,fly:.5,gap:.5};
// card exp rises from the collection entry, trophy exp from the trophy entry
const expStack=[]; // one column of slots for both entries, so bubbles never overlap
function chargeSource(from){
  const r=byId(from==='pack'?'binderButton':'trophyButton').getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,top:r.y};
}
function expBubble(item,src){ // a new bubble takes the lowest slot and lifts the ones before it
  const stack=expStack,el=document.createElement('div'),cut=item.label.lastIndexOf(' ');
  el.className='exp-tag t'+item.tier;el.innerHTML=`<i></i><span>${item.label.slice(0,cut)}</span><b>${item.label.slice(cut+1)}</b>`;
  document.body.appendChild(el);
  const half=el.offsetWidth/2+8;el.style.left=Math.max(half,Math.min(innerWidth-half,src.x))+'px';el.style.top=(src.top-8)+'px';
  stack.unshift(el);stack.forEach((bubble,i)=>bubble.style.setProperty('--slot',i));
  void el.offsetWidth;el.classList.add('in');
  item.el=el;item.stack=stack;
}
function expBubbleGone(item,quick){
  const el=item.el;if(!el)return;item.el=null;
  const i=item.stack.indexOf(el);if(i>=0)item.stack.splice(i,1);
  if(quick){el.remove();return;}
  el.classList.add('out');setTimeout(()=>el.remove(),460);
}
// Trophy text stays above its entry for the same reading time as card EXP.
const trophyTextItems=new Set();
function showTrophyText(item,src){
  const label={tier:item.tier,label:item.label};
  expBubble(label,src);label.el.classList.add('trophy-exp-tag');
  trophyTextItems.add(label);
  label.timer=setTimeout(()=>{
    trophyTextItems.delete(label);expBubbleGone(label);
  },(CHARGE_T.burst+CHARGE_T.gather+CHARGE_T.hold+CHARGE_T.depart)*1000);
}
function clearTrophyText(){
  for(const label of trophyTextItems){clearTimeout(label.timer);expBubbleGone(label,true);}
  trophyTextItems.clear();
  document.querySelectorAll('.trophy-exp-tag').forEach(el=>el.remove());
}
// the bar on screen is the save minus the exp still waiting to fly in, so nothing is played twice
function shownFromSave(){
  const L=save.level;let lv=L.lv,charge=L.charge,tints=(L.tints??=[]).slice();
  const pending=[...chargeQueue,...activeChargeItems,...dockCharges,...fastTrophyItems].filter(item=>!item.credited);
  for(const item of pending.reverse()){
    let units=Math.max(0,(item.units??LEVEL_CHARGE[item.tier]??0)-(item.filled??0));
    while(units>charge&&lv>1){units-=charge;lv--;charge=levelXpRequired(lv);tints=Array(LEVEL_CELLS).fill(0);}
    charge=Math.max(0,charge-units);
  }
  levelShown.lv=lv;levelShown.charge=charge;levelShown.tints=tints.slice(0,xpFill(levelShown));
}
// Trophy rewards are saved by gainExp once. Their fast visuals never block card exp.
function announceTrophyUpgrade(){
  if(!trophyUpgradePending||screen!=='home'||opening||grip)return;
  trophyUpgradePending=false;
  const before=levelShown.lv;
  // A trophy crossed a saved level boundary. Earlier earned card exp may still be in flight:
  // settle those units now as part of the same level, but let their original visuals finish.
  for(const item of [...chargeQueue,...activeChargeItems,...dockCharges,...fastTrophyItems]){
    item.credited=true;item.filled=item.units??LEVEL_CHARGE[item.tier]??0;
  }
  for(const cell of levelBar.children)clearTint(cell);
  shownFromSave();renderLevel();
  if(levelShown.lv>before){
    levelFrom=levelFrom===null?before:Math.min(levelFrom,before);
    levelUpFx();levelUpDialog();levelFrom=levelShown.lv;
  }else if(levelFrom!==null){levelUpDialog();}
}
function flushTrophyExp(){
  if(screen!=='home'||opening||typeof dockCharges==='undefined')return;
  if(!dockCharges.length&&!trophyUpgradePending)return;
  if(grip){if(!trophyFlushTimer)trophyFlushTimer=setTimeout(()=>{trophyFlushTimer=0;flushTrophyExp();},80);return;}
  clearTimeout(trophyFlushTimer);trophyFlushTimer=0;
  announceTrophyUpgrade();
  if(!dockCharges.length)return;
  const exp=dockCharges.splice(0);
  if(motion.matches){const before=levelShown.lv;shownFromSave();renderLevel();if(levelShown.lv>before){levelFrom??=before;levelUpFx();levelUpDialog();}return;}
  const now=performance.now(),src=chargeSource('dock');
  for(const item of exp){
    const units=item.units??LEVEL_CHARGE[item.tier]??0,count=Math.min(mobileRender?28:54,18+units*2),shades=EXP_SHADES[item.tier];
    item.start=now;item.filled=item.credited?units:0;item.arrived=0;
    item.parts=Array.from({length:count},(_,i)=>({sx:src.x+(Math.random()-.5)*src.w*.35,sy:src.y+(Math.random()-.5)*8,leave:CHARGE_T.depart*.5*i/count,bend:(Math.random()-.5)*110,size:(1.8+Math.random()*2.4)*(item.tier>=3?1.2:1),color:shades[Math.floor(Math.random()*shades.length)],star:i%3===0,hist:[],done:false}));
    showTrophyText(item,src);
    fastTrophyItems.push(item);
  }
  if(fastTrophyRunning)return;
  fastTrophyRunning=true;
  let cachedSlot=-1,cachedW=0,cachedRect=null;
  fxHooks.push(()=>{
    if(screen!=='home'){
      for(const item of fastTrophyItems)expBubbleGone(item,true);fastTrophyItems=[];fastTrophyRunning=false;shownFromSave();renderLevel();return false;
    }
    const time=performance.now();
    const slot=Math.min(LEVEL_CELLS-1,xpFill(levelShown)),barW=levelBar.offsetWidth;
    if(slot!==cachedSlot||barW!==cachedW){cachedSlot=slot;cachedW=barW;cachedRect=levelBar.children[slot].getBoundingClientRect();}
    const tx=cachedRect.x+cachedRect.width/2,ty=cachedRect.y+cachedRect.height/2;
    for(const item of fastTrophyItems){
      const t=(time-item.start)/1000,units=item.units??LEVEL_CHARGE[item.tier]??0;
      for(const p of item.parts){
        if(p.done||t<p.leave)continue;
        const k=Math.min(1,(t-p.leave)/(CHARGE_T.fly*.5)),e=easeInOut(k),u=1-e;
        const cx=(p.sx+tx)/2+p.bend,cy=Math.min(p.sy,ty)-60-Math.abs(p.bend)*.3;
        const x=u*u*p.sx+2*u*e*cx+e*e*tx,y=u*u*p.sy+2*u*e*cy+e*e*ty,size=p.size*(1-.5*e);
        if(k>=1){p.done=true;item.arrived++;continue;}
        p.hist.push(x,y);if(p.hist.length>8)p.hist.splice(0,2);
        for(let h=0;h<p.hist.length-2;h+=2){const f=(h/2+1)/(p.hist.length/2);mote(p.hist[h],p.hist[h+1],size*f*.7,p.color,f*.35,false);}
        mote(x,y,size,p.color,Math.min(1,k*8),p.star);
      }
      const due=Math.floor(item.arrived/item.parts.length*units+1e-6);
      while(item.filled<due){item.filled++;const slot=levelUnit(item.tier);if(slot>=0)sfx('cell',slot);}
      item.done=item.arrived>=item.parts.length;
    }
    fastTrophyItems=fastTrophyItems.filter(item=>!item.done);
    if(fastTrophyItems.length)return true;
    fastTrophyRunning=false;
    const before=levelShown.lv;shownFromSave();renderLevel();
    if(levelShown.lv>before){levelFrom??=before;levelUpFx();levelUpDialog();}
    return false;
  });
  startFx();
}
function playCharge(){
  flushTrophyExp();
  if(chargeBusy||opening)return; // a pack being torn: the exp waits until the player is back home
  if(!chargeQueue.length){if(levelFrom!==null&&levelDialog.hidden)levelUpDialog();return;} // a level-up skipped while opening fast is settled once the player is home
  levelFrom??=levelShown.lv;
  const settle=()=>{shownFromSave();renderLevel();checkTrophies();};
  if(motion.matches||screen!=='home'){chargeQueue=[];settle();levelUpDialog();return;}
  chargeBusy=true;const epoch=++chargeEpoch;
  if(save.level.lv>levelShown.lv)blockForLevel(true); // a level-up is coming: hold the player still until its window is closed
  const T=CHARGE_T,streamAt=T.burst+T.gather+T.hold,items=[];activeChargeItems=items;let clock=0;
  const take=()=>{const gap=chargeQueue.length>=3?T.gap*.35:T.gap; // a pile of exp at once (several trophies) streams in quicker
    while(chargeQueue.length){const item=chargeQueue.shift();items.push({...item,start:Math.max(clock,items.length?items.at(-1).start+gap:0),parts:null,done:false,filled:item.credited?(item.units??LEVEL_CHARGE[item.tier]??0):0,arrived:0});}};
  const finish=()=>{if(epoch!==chargeEpoch)return;for(const item of items)expBubbleGone(item,true);activeChargeItems=[];chargeBusy=false;settle();if(chargeQueue.length)playCharge();else levelUpDialog();};
  take();
  let last=performance.now(),cachedSlot=-1,cachedW=0,cachedRect=null;
  fxHooks.push(()=>{
    if(epoch!==chargeEpoch)return false;
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now; // real time, so a slow phone does not play it in slow motion
    clock+=dt;take();
    if(screen!=='home'){for(const item of items)expBubbleGone(item,true);activeChargeItems=[];chargeQueue=[];chargeBusy=false;settle();blockForLevel(false);return false;}
    const slot=Math.min(LEVEL_CELLS-1,xpFill(levelShown)),barW=levelBar.offsetWidth;
    if(slot!==cachedSlot||barW!==cachedW){cachedSlot=slot;cachedW=barW;cachedRect=levelBar.children[slot].getBoundingClientRect();}
    const tx=cachedRect.x+cachedRect.width/2,ty=cachedRect.y+cachedRect.height/2; // particles home in on the live tip of the bar
    for(const item of items){
      const t=clock-item.start;if(t<0||item.done)continue;
      if(!item.parts){ // born: a burst out of the entry, and its bubble above it
        const src=chargeSource(item.from),units=item.units??LEVEL_CHARGE[item.tier]??0,count=Math.min(54,18+units*2),shades=EXP_SHADES[item.tier];
        item.parts=Array.from({length:count},(_,i)=>{const ang=-Math.PI/2+(Math.random()-.5)*2.4;return {sx:src.x+(Math.random()-.5)*src.w*.4,sy:src.y,vx:Math.cos(ang),vy:Math.sin(ang),reach:40+Math.random()*60,
          spin:(Math.random()<.5?-1:1)*(1.2+Math.random()*1.4),phase:Math.random()*TAU,orbit:.75+Math.random()*.55,
          size:(1.8+Math.random()*2.4)*(item.tier>=3?1.2:1),color:shades[Math.floor(Math.random()*shades.length)],star:i%3===0,
          leave:streamAt+T.depart*(i/count)+Math.random()*.05,bend:(Math.random()-.5)*120,hist:[],done:false};});
        item.count=count;
        expBubble(item,src);
      }
      const tag=item.el?.getBoundingClientRect();if(tag){item.gx=tag.x+tag.width/2;item.gy=tag.y+tag.height/2;item.gw=tag.width*.56;}
      if(t>=streamAt&&item.el&&!item.el.classList.contains('drain'))item.el.classList.add('drain');
      const gw=item.gw??50;
      for(const p of item.parts){
        if(p.done)continue;
        // 1 burst up and out, 2 settle into a ring around the bubble, 3 stream into the bar one after another
        const k1=Math.min(1,t/T.burst),e1=1-Math.pow(1-k1,3);
        const ax=p.sx+p.vx*p.reach*e1,ay=p.sy+p.vy*p.reach*e1;
        const ao=p.phase+t*p.spin*2.2,bx=item.gx+Math.cos(ao)*gw*p.orbit,by=item.gy+Math.sin(ao)*14*p.orbit;
        let x=ax,y=ay,size=p.size,alpha=Math.min(1,t*8);
        if(t>T.burst){const k2=Math.min(1,(t-T.burst)/T.gather),e2=k2*k2*(3-2*k2);x=ax+(bx-ax)*e2;y=ay+(by-ay)*e2;}
        if(t>p.leave){
          if(p.fx===undefined){p.fx=x;p.fy=y;}
          const k3=Math.min(1,(t-p.leave)/T.fly),e3=k3<.5?4*k3*k3*k3:1-Math.pow(-2*k3+2,3)/2;
          const cx=(p.fx+tx)/2+p.bend,cy=Math.min(p.fy,ty)-60-Math.abs(p.bend)*.3; // a curved path, a little different for each mote
          const u=1-e3;x=u*u*p.fx+2*u*e3*cx+e3*e3*tx;y=u*u*p.fy+2*u*e3*cy+e3*e3*ty;size=p.size*(1-.5*e3);
          if(k3>=1){p.done=true;item.arrived++;continue;}
        }
        p.hist.push(x,y);if(p.hist.length>10)p.hist.splice(0,2);
        for(let h=0;h<p.hist.length-2;h+=2){const f=(h/2+1)/(p.hist.length/2);mote(p.hist[h],p.hist[h+1],size*f*.7,p.color,alpha*f*.35,false);}
        mote(x,y,size,p.color,alpha*(.85+.15*Math.sin(clock*10+p.phase)),p.star);
      }
      const units=item.units??LEVEL_CHARGE[item.tier]??0,due=Math.floor(item.arrived/item.count*units+1e-6);
      while(item.filled<Math.min(units,due)){
        item.filled++;
        const slot=levelUnit(item.tier);
        if(slot<0)continue;
        sfx('cell',slot);
        const c=levelBar.children[slot].getBoundingClientRect();
        emit(c.x+c.width/2,c.y+c.height/2,6,{colors:EXP_SHADES[item.tier],spread:TAU,speed:[40,140],life:[.25,.5],size:[1,2.4],gravity:40,drag:3});}
      if(item.el&&item.parts.every(p=>p.done||p.fx!==undefined))expBubbleGone(item); // the bubble fades once its last mote has left
      if(item.arrived>=item.count){while(item.filled<units){item.filled++;levelUnit(item.tier);}item.done=true;expBubbleGone(item);}
    }
    if(items.length&&items.every(item=>item.done)&&!chargeQueue.length){setTimeout(finish,1050);return false;}
  });
  startFx();
}
// while a level-up plays out, nothing else on the page can be touched
function blockForLevel(on){byId('levelBlock').hidden=true;} // only the visible upgrade window may intercept input
function recoverChargeFx(){
  clearTrophyText();
  if(!chargeBusy&&!fastTrophyRunning)return;
  fastTrophyItems=[];fastTrophyRunning=false;
  ++chargeEpoch;chargeBusy=false;chargeQueue=[];activeChargeItems=[];
  for(const el of expStack)el.remove();expStack.length=0;
  document.querySelectorAll('.exp-tag').forEach(el=>el.remove());
  blockForLevel(false);
  try{shownFromSave();renderLevel();checkTrophies();levelUpDialog();}catch(e){console.warn('Level visual recovery interrupted',e);}
}
function oddsPct(weights,i){
  const p=100*weights[i]/weights.reduce((a,b)=>a+b,0);
  const rounded=p.toFixed(4);
  return p>0&&rounded==='0.0000'?'&lt;0.0001%':rounded+'%';
}
// the level-up window: where the player was, where they are, and what each rarity's odds became
let levelFrom=null,levelDialogFrom=null,levelDialogTo=null;
const levelDialog=byId('levelDialog');
function levelUpDialog(){
  // The story comm is modal and sits under this window, so never stack the two: the odds window
  // waits until the dialogue is over instead of opening where its button cannot be pressed.
  if(typeof npcCommBusy==='function'&&npcCommBusy()){blockForLevel(false);return;}
  if(screen!=='home'||opening||grip){blockForLevel(false);return;} // shown the next time the player is home
  const open=!levelDialog.hidden&&levelDialogFrom!==null,from=open?levelDialogFrom:levelFrom,to=levelShown.lv;levelFrom=null;
  if(from===null||to<=from||(!open&&from>1&&Math.floor(from/20)===Math.floor(to/20))){if(!open)blockForLevel(false);return;}
  if(open&&to===levelDialogTo)return; // already showing this
  levelDialogFrom=from;levelDialogTo=to;
  const before=levelWeights(from),after=levelWeights(to);
  const milestonePacks=[];
  for(let lv=from+1;lv<=to;lv++){
    const key=levelPackReward(lv);
    if(key)milestonePacks.push(`Lv.${lv} ${tr(packKind(key).name)}×${packCards(key)}`);
    const v=levelVoucherReward(lv);
    if(v)milestonePacks.push(`Lv.${lv} +${number(v)}${tr('券')}`);
    if(lv===BATCH_OPEN_UNLOCK_LV)milestonePacks.push(`Lv.${lv} ${tr('解锁单包连开')}`);
  }
  const milestoneHtml=milestonePacks.length
    ?`<div class="lu-milestones">${safe(tr('获得里程碑补给'))}：<b>${milestonePacks.map(safe).join(' · ')}</b></div>`
    :'';
  byId('levelDialogBody').innerHTML=`<div class="lu-rays" aria-hidden="true"></div>
    <p class="lu-title">升级</p>
    <div class="lu-levels"><span class="lu-old">${from}</span><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 8h30M26 2l8 6-8 6" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="lu-new">${to}</span><i>级</i></div>
    <div class="lu-rows">${RARITIES.map((r,i)=>{const a=oddsPct(before,i),b=oddsPct(after,i),up=after[i]/after.reduce((x,y)=>x+y,0)>before[i]/before.reduce((x,y)=>x+y,0);
      return `<div class="lu-row${a===b?' same':up?' up':' down'}" style="--i:${i}"><span class="rarity ${r.key}">${rarityGlyphMarkup(r.key,r.key)}</span><span class="lu-a">${a}</span><svg viewBox="0 0 16 10" aria-hidden="true"><path d="M1 5h11M9 1.500l4 3.500-4 3.500" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg><b class="lu-b">${b}</b></div>`;}).join('')}</div>
    ${milestoneHtml}
    <button type="button" class="lu-ok" id="levelDialogOk">太棒了！</button>`;
  if(!open){levelDialog.hidden=false;void levelDialog.offsetWidth;levelDialog.classList.add('in');sfx('levelParty');}
  byId('levelDialogOk').focus({preventScroll:true});
}
levelDialog.addEventListener('click',event=>{
  if(!event.target.closest('#levelDialogOk')&&event.target.closest('#levelDialogBody'))return;
  sfx('nav');levelDialogFrom=levelDialogTo=null;levelDialog.classList.remove('in');levelDialog.hidden=true;blockForLevel(false);
  if(typeof checkNpcComms==='function')checkNpcComms(); // a story comm held back by this window may now play
});
function showOdds(){
  const {lv}=save.level,pack=save.currentPack,columns=[['等级常规概率',levelWeights(lv)]];
  const guarantee=hasPack()?packGuaranteeInfo(pack,lv):null;
  if(hasPack()){
    const odds=packSlotOdds(pack);
    columns.push(['当前包首张',odds[0]]);
    if(odds.length>1)columns.push(['当前包末张',odds.at(-1)]);
  }
  const sealNote=guarantee?`<p class="odds-note">${tr('末张保底')} ${RARITIES[guarantee.minimumTier].key}+${guarantee.ssrChance>0&&guarantee.ssrChance<1?` · ${tr('保底升档至 SSR 的机会')} ${Number((100*guarantee.ssrChance).toFixed(1))}%`:''}${guarantee.themed?` · ${tr('来自对应主题')}`:''}</p>`:'';
  const oddsNote=hasPack()&&packType(pack)==='other'
    ?'其他包不设 SR 或 SSR 保底，卡池为「特殊」类卡面与插画。'
    :'当前包概率计入新手加成、隐藏成就加成与包内升级。5张包末张从SR起保，40至80级SSR概率由0升到35%。';
  const hiddenUnlocked=typeof hiddenTrophyUnlockedCount==='function'?hiddenTrophyUnlockedCount():0;
  const hiddenTotal=typeof BONUS_TROPHY_TRACKS!=='undefined'?BONUS_TROPHY_TRACKS.length:0;
  const hiddenPct=Math.round((typeof hiddenTrophyHighRarityMultiplier==='function'?hiddenTrophyHighRarityMultiplier()-1:0)*100);
  const hiddenBonusText=hiddenPct>0
    ?`${tr('高级卡')} +${number(hiddenPct)}%（${number(hiddenUnlocked)} / ${number(hiddenTotal)}）`
    :`+0%（${number(hiddenUnlocked)} / ${number(hiddenTotal)}）`;
  const pityRows=[
    `<div class="odds-pity-row"><span>${safe(tr('隐藏成就加成'))}</span><b>${safe(hiddenBonusText)}</b></div>`,
  ];
  if(!save.pity?.off||!save.pitySR?.off){
    pityRows.push(`<div class="odds-pity-row"><span>${safe(tr('新手保底'))}</span><b>${safe(tr('生效中'))}</b></div>`);
  }
  sfx('nav');
  openDialog('抽卡几率',`<table class="odds-table">
    <thead><tr><th scope="col">${tr('稀有度')}</th>${columns.map(([label])=>`<th scope="col">${tr(label)}</th>`).join('')}</tr></thead>
    <tbody>${RARITIES.map((r,i)=>`<tr><th scope="row"><span class="rarity ${r.key}">${rarityGlyphMarkup(r.key,r.key)}</span></th>${columns.map(([,weights])=>`<td>${oddsPct(weights,i)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table><div class="odds-pity-box">${pityRows.join('')}</div>${sealNote}<p class="odds-note">${tr(oddsNote)}</p><p class="odds-note">${tr('表中为角色卡与插画卡合计的最终稀有度。角色卡中，只有朝圣者、超标准妮姬和转盘皮肤可达 UR。')}</p>`);
}
byId('levelInfo').addEventListener('click',showOdds);

/* ---------- level chests ---------- */
var levelChest=byId('levelChest'),chestBadge=byId('chestBadge'),chestSeen=null,chestBusy=false,chestUnlaunched=0;
const supplyStatus=document.createElement('p');
supplyStatus.className='supply-status';
supplyStatus.id='supplyStatus';
levelRow.after(supplyStatus);
levelChest.setAttribute('aria-describedby','supplyStatus');
function renderChest(){
  const n=save.chests+chestUnlaunched,ready=save.chests>0;
  const status=ready?`${tr('升级奖励')} ×${number(save.chests)}`:tr('每升一级可领取一个宝箱');
  if(supplyStatus.textContent!==status)supplyStatus.textContent=status;
  supplyStatus.classList.toggle('ready',ready);
  levelChest.title=status;
  if(n===chestSeen)return;
  levelChest.classList.toggle('has',n>0);chestBadge.hidden=!n;chestBadge.textContent=n;
  if(chestSeen!==null&&n>chestSeen){levelChest.classList.remove('got');void levelChest.offsetWidth;levelChest.classList.add('got');setTimeout(()=>levelChest.classList.remove('got'),620);}
  chestSeen=n;
}
// the pack rises out of the chest, spins, and flies down to where it will wait; several can be in the air at once
const chestFx={layer:null,flights:[],raf:0,queue:[],timer:0,nextAt:0,gap:180,flightMs:1250};
const CHEST_T=1250,CHEST_GAP=180;
const chestTier=key=>packKind(key).isTheme?3:packType(key)==='base'?0:1;
function chestLayer(){
  if(chestFx.layer===null){try{chestFx.layer=swapLayer(true)||false;}catch(e){chestFx.layer=false;}}
  return chestFx.layer||null;
}
// Each flight owns exactly two textures, released as soon as that flight lands.
function chestTex(L,f){
  if(!f.tex){const gl=L.gl;f.tex=[];try{packLabelPair(f.key).forEach((c,i)=>{const t=gl.createTexture();if(!t)throw new Error('Chest texture unavailable');f.tex.push(t);gl.activeTexture(gl.TEXTURE0+i);uploadPackTexture(gl,t,c);});}catch(e){chestReleaseTex(f);throw e;}}
  return f.tex;
}
function chestReleaseTex(f){const L=chestFx.layer;if(f.tex&&L){const gl=L.gl;for(let i=0;i<f.tex.length;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null);gl.deleteTexture(f.tex[i]);}}f.tex=null;}
function chestResetTex(){for(const f of chestFx.flights)chestReleaseTex(f);}
function chestWithFx(f,fn){const previous=chestEffectOwner;chestEffectOwner=f;try{return fn();}finally{chestEffectOwner=previous;}}
function chestReleaseFlight(f){chestReleaseTex(f);f.halo?.remove();f.img?.remove();f.halo=f.img=null;particles=particles.filter(p=>p.owner!==f);rings=rings.filter(r=>r.owner!==f);}
function chestHideLayer(){const L=chestFx.layer;if(L){L.canvas.hidden=true;L.canvas.width=L.canvas.height=1;}}
function chestDraw(L,rect,aspect,pose,f){
  const {gl,u,canvas}=L,dpr=canvas.width/innerWidth,pair=chestTex(L,f),key=f.key;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pair[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pair[1]);
  const {yaw,pitch,roll}=pose,cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.viewport(Math.round(rect.x*dpr),Math.round(canvas.height-(rect.y+rect.h)*dpr),Math.max(1,Math.round(rect.w*dpr)),Math.max(1,Math.round(rect.h*dpr)));
  gl.uniformMatrix3fv(u.uM,false,[cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,-cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,sy*cx,-sx,cy*cx]);
  gl.uniform1f(u.uAspect,aspect);gl.uniform1f(u.uTear,0);gl.uniform1f(u.uKappa,.55);gl.uniform1f(u.uScale,pose.scale);gl.uniform1f(u.uTime,pose.time);
  gl.uniform3f(u.uGlow,0,0,0);gl.uniform1f(u.uPass,0);gl.uniform1f(u.uFly,0);gl.uniform1f(u.uAlpha,1);;
  gl.drawArrays(gl.TRIANGLES,0,6*44*72*2);
}
// where a pack lands: the floating pack when it is the one on show, otherwise its tray slot
function chestTarget(key){
  if(key!==save.currentPack){
    const canvas=tray.querySelector(`[data-pack="${CSS.escape(key)}"] canvas`);
    if(canvas){const r=canvas.getBoundingClientRect(),mini=[...miniPack.items].find(m=>m.canvas===canvas)||{phase:0,roll:0};return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},pose:t=>miniPose(t,mini,0),slot:canvas.closest('[data-pack]')};}
  }
  const r=pack3d.canvas.getBoundingClientRect();return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},pose:t=>bigPose(t),big:true};
}
const lerpBox=(a,b,e)=>({x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e,w:a.w+(b.w-a.w)*e,h:a.h+(b.h-a.h)*e});
const chestEase=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,chestOut=x=>1-Math.pow(1-x,3);
function chestBurst(x,y,tier,big,density=1){ // blue and better packs make more of a show
  const colors=DOT_COLORS[tier];
  if(!tier){emit(x,y,Math.max(5,Math.round((big?18:14)*density)),{colors,spread:TAU,speed:[30,150],life:[.4,.9],size:[1,2.6],gravity:120,drag:2});return;}
  const k=(big?1:.7)*density;
  emit(x,y,Math.max(8,Math.round((30+tier*28)*k)),{colors,spread:TAU,speed:[60,220+tier*90],life:[.6,1.1+tier*.25],size:[1.2,3+tier*.5],gravity:60,drag:1.8});
  if(density>=0.5)ripples(x,y,TIER_COLORS[tier],1+tier,(70+tier*40)*k,1+tier*.15,.12);
  if(tier>=3)emit(x,y,Math.max(10,Math.round(40*k)),{colors:['#fff6d0','#ffe9a6','#ffffff'],spread:TAU,speed:[160,420],life:[.4,.8],size:[.8,2],gravity:0,drag:2.6});
}
function chestLoop(now){
  try{chestLoopFrame(now);}catch(e){console.warn('Chest animation interrupted',e);cancelChestFlights();}
}
function chestLoopFrame(now){
  chestFx.raf=0;const L=chestFx.layer||null,t=now/1000;
  if(document.hidden||screen!=='home'||(L&&L.gl.isContextLost())){cancelChestFlights();return;}
  if(L){const {gl,canvas}=L;gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}
  const flightMs=chestFx.flightMs||CHEST_T;
  const activeCount=chestFx.flights.length;
  const trailScale=activeCount>8?.35:activeCount>4?.6:1;
  for(const f of chestFx.flights.slice()){
    const p=chestFly.forceP??Math.min(1,Math.max(0,(now-f.start)/flightMs)),to=chestTarget(f.key),goal=to.pose(t);
    if(p>=1){chestFx.flights.splice(chestFx.flights.indexOf(f),1);chestReleaseFlight(f);chestLand(f.key,to,f.tier);continue;}
    let r,aspect=.75;
    if(p<.32)r=lerpBox(f.from,f.mid,chestOut(p/.32));
    else if(p<.5){r={...f.mid,y:f.mid.y-Math.sin((p-.32)/.18*Math.PI)*6};if(!f.peak){f.peak=true;if(f.tier){chestWithFx(f,()=>chestBurst(r.x+r.w/2,r.y+r.h/2,f.tier,true,trailScale));sfx('reveal',Math.min(4,f.tier+1));if(f.tier>=3&&activeCount<=6){flash.className='flash '+RARITIES[3].key;void flash.offsetWidth;flash.classList.add('go');}}}}
    else{const e=chestEase((p-.5)/.5);r=lerpBox(f.mid,to.rect,e);r.x+=Math.sin(Math.PI*e)*Math.min(70,innerWidth*.15)*f.side;aspect=.75+(to.rect.w/to.rect.h-.75)*e;}
    const k=Math.max(0,(p-.5)/.5);
    if(f.halo){const s=r.w*(1.9+f.tier*.25)*(p<.5?Math.min(1,p/.3):1-.55*k);f.halo.style.transform=`translate(${r.x+r.w/2-s/2}px,${r.y+r.h/2-s/2}px)`;f.halo.style.width=f.halo.style.height=s+'px';}
    if(f.img){const scale=.82+.18*Math.abs(Math.cos(TAU*chestOut(p)));f.img.style.width=r.w+'px';f.img.style.height=r.h+'px';f.img.style.transform=`translate(${r.x}px,${r.y}px) scaleX(${scale}) rotate(${Math.sin(p*Math.PI)*10*f.side}deg)`;}else if(L){try{chestDraw(L,r,aspect,{yaw:goal.yaw*p+TAU*3*chestOut(p),pitch:goal.pitch*k,roll:goal.roll*k,scale:1.32+(goal.scale-1.32)*k,time:goal.time},f);}catch(e){chestReleaseTex(f);const img=document.createElement('img');img.className='chest-flight';img.alt='';img.src=packThumb(f.key);document.body.appendChild(img);f.img=img;}}
    if(Math.random()<(f.tier?.42+.2*f.tier:.24)*trailScale)chestWithFx(f,()=>emit(r.x+r.w/2,r.y+r.h*.5,1+Math.round(f.tier*trailScale),{colors:DOT_COLORS[f.tier],spread:TAU,speed:[15,75],life:[.38,.85],size:[1,2.4+f.tier*.35],gravity:-18,drag:2,jitter:r.w*.3,streak:f.tier>=2&&trailScale>=0.6}));
  }
  if(L){if(chestFx.flights.length)L.canvas.hidden=false;else chestHideLayer();}
  if(chestFx.flights.length)chestFx.raf=requestAnimationFrame(chestLoop);
  else chestIdle();
}
function chestLand(key,to,tier){
  chestIncoming[key]=Math.max(0,(chestIncoming[key]??0)-1);
  if(to.slot){const c=to.slot.querySelector('.tray-count');c.textContent=packCountLabel(key);to.slot.style.visibility='';to.slot.classList.remove('landed');void to.slot.offsetWidth;to.slot.classList.add('landed');}
  else{if(pack3d.packKey!==save.currentPack)syncCurrentPack();else renderPile();}
  const density=chestFx.flights.length>8?.35:chestFx.flights.length>4?.6:1;
  chestBurst(to.rect.x+to.rect.w/2,to.rect.y+to.rect.h/2,tier,!!to.big,density);
  sfx('flip');
}
function setChestLock(on){chestBusy=on;document.body.classList.toggle('chest-collecting',on);if(on)levelChest.setAttribute('aria-busy','true');else levelChest.removeAttribute('aria-busy');}
function chestIdle(){if(chestFx.flights.length||chestFx.queue.length||chestFx.timer)return;chestFx.nextAt=0;chestUnlaunched=0;if(chestBusy){setChestLock(false);renderChest();}}
// One batch scheduler: dynamically spaces flights so up to 24 packs stay responsive and satisfying.
function chestSchedule(){
  if(chestFx.timer||!chestFx.queue.length)return;
  const next=chestFx.queue[0],at=Math.max(next.earliest,chestFx.nextAt),wait=at-performance.now();
  if(wait>0){chestFx.timer=setTimeout(()=>{chestFx.timer=0;chestSchedule();},Math.ceil(wait));return;}
  chestFx.queue.shift();chestUnlaunched=Math.max(0,chestUnlaunched-1);
  try{renderChest();chestLaunch(next.key);}
  catch(e){console.warn('Chest launch interrupted',e);cancelChestFlights();return;}
  chestFx.nextAt=performance.now()+(chestFx.gap||CHEST_GAP);chestSchedule();chestIdle();
}
function cancelChestFlights(){
  if(!chestBusy&&!chestFx.flights.length&&!chestFx.queue.length)return;
  if(chestFx.raf)cancelAnimationFrame(chestFx.raf);chestFx.raf=0;
  clearTimeout(chestFx.timer);chestFx.timer=0;chestFx.nextAt=0;
  for(const f of chestFx.flights)chestReleaseFlight(f);chestFx.flights.length=0;chestFx.queue.length=0;
  chestHideLayer();
  clearTimeout(chestLaunch.lid);levelChest.classList.remove('pop');chestIncoming={};chestUnlaunched=0;setChestLock(false);
  // All accepted rewards were already committed to the existing save before animation.
  renderTray();renderPile();renderChest();
}
function chestLaunch(key,customFrom=null){
  if(screen!=='home'){chestIncoming[key]=Math.max(0,(chestIncoming[key]??0)-1);renderTray();renderPile();chestIdle();return;}
  const isCustom=!!customFrom;
  const tier=chestTier(key),cr=isCustom?null:levelChest.getBoundingClientRect();
  const cx=isCustom?(customFrom.x+customFrom.w/2):(cr.x+cr.width/2);
  const from=isCustom?customFrom:{x:cx-11,y:cr.y+2,w:22,h:29};
  if(!isCustom){
    levelChest.classList.remove('pop');void levelChest.offsetWidth;levelChest.classList.add('pop');clearTimeout(chestLaunch.lid);chestLaunch.lid=setTimeout(()=>levelChest.classList.remove('pop'),500);
    sfx('claim');
  }
  const flight={key,tier,halo:null,img:null,tex:null,start:performance.now(),from};
  const launchDensity=chestFx.flights.length>8?.4:chestFx.flights.length>4?.65:1;
  chestWithFx(flight,()=>{emit(cx,from.y+(isCustom?from.h*.5:cr.height*.4),Math.max(6,Math.round((20+tier*14)*launchDensity)),{colors:DOT_COLORS[tier],angle:-Math.PI/2,spread:1.6,speed:[60,240+tier*60],life:[.5,1.1],size:[1.2,3.2],gravity:260,drag:1.8});
  if(tier&&launchDensity>=0.6)ripples(cx,from.y+(isCustom?from.h*.5:cr.height/2),TIER_COLORS[tier],tier,30+tier*12,.6,.1);});
  if(key!==save.currentPack&&!tray.querySelector(`[data-pack="${CSS.escape(key)}"]`))renderTray(); // a new kind gets its (still empty) slot now
  const L=motion.matches?null:chestLayer();
  if(motion.matches){chestReleaseFlight(flight);chestLand(key,chestTarget(key),tier);chestIdle();return;}
  if(L){const dpr=Math.min(2,devicePixelRatio||1),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(L.canvas.width!==w||L.canvas.height!==h){L.canvas.width=w;L.canvas.height=h;}L.canvas.style.filter=swapShadow(1);L.canvas.hidden=false;}
  let img=null;if(!L){img=document.createElement('img');img.className='chest-flight';img.alt='';img.src=packThumb(key);document.body.appendChild(img);}
  const n=chestFx.flights.length,mw=Math.min(170,innerWidth*.44),off=(n%3-1)*mw*.35; // packs in the air at once spread out a little
  let halo=null;if(tier){halo=document.createElement('i');halo.className='chest-halo t'+tier;document.body.appendChild(halo);}
  Object.assign(flight,{halo,img,start:performance.now(),mid:{x:innerWidth/2-mw/2+off,y:from.y+from.h+18+(n%2)*12,w:mw,h:mw/.75},side:n%2?-1:1});
  chestFx.flights.push(flight);
  if(!chestFx.raf)chestFx.raf=requestAnimationFrame(chestLoop);
}
function chestFly(){} // chestFly.forceP freezes every flight at one moment, for screenshots
async function openChest(){
  if(chestBusy||screen!=='home'||opening||grip||swapping||dialog.open||!levelDialog.hidden)return;
  if(!save.chests)return;
  const requestedAt=performance.now();
  let packs;
  // Grant the complete batch in one transaction. Only a few packs need to animate.
  if(rankedApi){
    const response=await rankedPlay.action({type:'chest',count:save.chests});
    if(response?.changed)packs=response.result;
  }else if(!commitSave(()=>{packs=settleChest();}))packs=null;
  if(!packs){counters();return;}
  const total=packs.length;
  chestFx.gap=total<=4?180:total<=10?115:75;
  chestFx.flightMs=total<=4?1250:total<=10?1000:880;
  setChestLock(true);chestUnlaunched=total;
  for(const key of packs){
    chestIncoming[key]=(chestIncoming[key]??0)+1;
    chestFx.queue.push({key,earliest:requestedAt});
  }
  try{renderChest();syncCurrentPack();chestSchedule();}
  catch(e){console.warn('Chest batch interrupted',e);cancelChestFlights();}
}
levelChest.addEventListener('click',openChest);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTrophyText();swap3d.finish?.();if(grip){try{clearGrip();cancelTearFrame();clickBlocked=false;setTear(0);}catch(e){recoverPackInput();}}cancelChestFlights();clearTransientFx();clearMouthFx();clearTimeout(labelWarmTimer);}else{sizeFx();if(fxRunning&&!fxRaf){fxRunning=false;startFx();}if(screen==='home')wakePack();kickMini();}});
renderLevel();


/* ---------- Bilibili Toy container ---------- */
let toySdkRequest;
let toySdkRef=null;
let toySafeAreaListening=false;

function applyToySafeArea(payload){
  const safeArea=payload?.safeArea||payload?.data?.safeArea||payload?.data||payload;
  if(!safeArea||typeof safeArea!=='object')return;
  const style=document.documentElement.style;
  let changed=false;
  for(const side of ['top','right','bottom','left']){
    const pixels=Number(safeArea[side]);
    if(Number.isFinite(pixels)&&pixels>=0){
      const next=`${pixels}px`;
      if(style.getPropertyValue(`--safe-${side}`)!==next){
        style.setProperty(`--safe-${side}`,next);
        changed=true;
      }
    }
  }
  if(changed){
    requestAnimationFrame(()=>{
      try{
        if(typeof sizeSky==='function')sizeSky();
        if(typeof sizeCastleCanvas==='function')sizeCastleCanvas();
        if(typeof sizePack3d==='function')sizePack3d();
        if(typeof fitTitle==='function')fitTitle();
        if(typeof fitDock==='function')fitDock();
      }catch{}
    });
  }
}

function listenToToySafeArea(toy){
  if(toySafeAreaListening||!toy)return;
  try{
    if(typeof toy.getSafeArea==='function'){
      Promise.resolve(toy.getSafeArea()).then(applyToySafeArea).catch(()=>{});
    }else if(typeof toy.getContainerInfo==='function'){
      Promise.resolve(toy.getContainerInfo()).then(applyToySafeArea).catch(()=>{});
    }
    if(typeof toy.onContainerChange==='function'){
      toy.onContainerChange(applyToySafeArea);
      toySafeAreaListening=true;
    }
  }catch{
    // Older App containers and standalone browsers use the CSS insets.
  }
}

function loadToySdk(){
  if(toySdkRef)return Promise.resolve(toySdkRef);
  if(window.toy){
    toySdkRef=window.toy;
    listenToToySafeArea(toySdkRef);
    return Promise.resolve(toySdkRef);
  }
  // 正式运行时游戏跑在 www.bilibilitoy.com 的 iframe 里；bilibili.com/toy/ 用于平台内预览。
  const host=location.hostname.toLowerCase();
  const toyRuntime=/(^|\.)bilibilitoy\.com$/.test(host)
    ||(/(^|\.)bilibili\.com$/.test(host)&&location.pathname.startsWith('/toy/'));
  if(location.protocol!=='https:'||!toyRuntime){
    return Promise.resolve(null);
  }
  if(toySdkRequest)return toySdkRequest;

  toySdkRequest=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
    script.async=true;
    function finish(toy){
      clearTimeout(timeout);
      script.onload=null;
      script.onerror=null;
      if(!toy)script.remove();
      resolve(toy);
    }
    const timeout=setTimeout(()=>finish(null),8000);
    script.onload=()=>finish(window.toy||null);
    script.onerror=()=>finish(null);
    document.head.append(script);
  }).then(toy=>{
    if(toy){toySdkRef=toy;listenToToySafeArea(toy);}
    else toySdkRequest=null;
    return toy;
  });
  return toySdkRequest;
}

void loadToySdk();

/* ---------- Bilibili Toy Cloud Save & Leaderboard ---------- */
const toyWeekInfo=(now=Date.now())=>{
  const DAY=86_400_000,BJ=8*3600_000;
  const day=Math.floor((now+BJ)/DAY);
  const start=day-(new Date(day*DAY).getUTCDay()+6)%7;
  return {key:new Date(start*DAY).toISOString().slice(0,10),endsAt:new Date((start+7)*DAY-BJ).toISOString()};
};
var toyCloud=(()=>{
  const CHUNK=900,STORE_WK='crown_toy_week_v1';
  let timer=0,busy=false,dirty=false,backoffMs=5000,nextAllowedAt=0,restored=false;
  const allUids=()=>[...cardByUid.keys()];
  function encodeIndices(list){
    const map=new Map(allUids().map((k,i)=>[k,i]));
    return list.map(k=>map.get(k)).filter(i=>i!==undefined).map(i=>i.toString(36)).join(',');
  }
  function decodeIndices(str){
    if(!str)return [];
    const uids=allUids();
    return str.split(',').map(s=>uids[parseInt(s,36)]).filter(Boolean);
  }
  function safeJsonParse(str,fallback){
    if(!str)return fallback;
    try{return JSON.parse(str);}catch{return fallback;}
  }
  function fitJsonArray(list,maxLen){
    const arr=Array.isArray(list)?[...list]:[];
    while(arr.length&&JSON.stringify(arr).length>maxLen)arr.shift();
    return JSON.stringify(arr);
  }
  function fitShowcaseJson(raw,maxLen){
    const obj=raw&&typeof raw==='object'?{...raw}:{};
    let s=JSON.stringify(obj);
    if(s.length<=maxLen)return s;
    if(obj.medalPos&&typeof obj.medalPos==='object'){
      const entries=Object.entries(obj.medalPos);
      while(entries.length&&s.length>maxLen){
        entries.pop();
        obj.medalPos=Object.fromEntries(entries);
        s=JSON.stringify(obj);
      }
    }
    if(s.length>maxLen&&Array.isArray(obj.stickers)){
      obj.stickers=obj.stickers.map(x=>typeof x==='string'?x.slice(0,24):'');
      s=JSON.stringify(obj);
    }
    return s.length<=maxLen?s:'{}';
  }
  function encodeChunks(prefix,str,items){
    if(!str){
      items[`ck_${prefix}n`]='0';
      return;
    }
    const chunks=[];
    for(let i=0;i<str.length;i+=CHUNK)chunks.push(str.slice(i,i+CHUNK));
    items[`ck_${prefix}n`]=String(chunks.length);
    chunks.forEach((c,i)=>{items[`ck_${prefix}${i}`]=c;});
  }
  function decodeChunks(data,prefix,legacyKey){
    const n=Math.max(0,parseInt(data[`ck_${prefix}n`]||'0',10)||0);
    if(n>0){
      let out='';
      for(let i=0;i<n;i++)out+=data[`ck_${prefix}${i}`]||'';
      return out;
    }
    return legacyKey&&typeof data[legacyKey]==='string'?data[legacyKey]:'';
  }
  function buildPayload(){
    const items={};
    const meta={
      v:1,draws:save.draws||0,wallet:save.wallet||0,chests:save.chests||0,
      lv:save.level?.lv||1,ch:save.level?.charge||0,urPity:save.urPity||0,
      wish:save.corpWishlist||'',ss:!!save.starterSupply,su:!!save.starterUrSeen,
      bm:save.batchStageMode!==false,snd:save.sound!==false,gs:!!save.guideSeen,
      ps:save.playSeconds||0,dn:save.dryNewArts||0,ds:save.drySupplyStep||0,cp:save.currentPack||'base:1',
      kc:save.keys?.length||0,at:Date.now(),
    };
    items.ck_meta=JSON.stringify(meta);
    items.ck_packs=JSON.stringify(save.packs||{});
    encodeChunks('f',encodeIndices(save.favorites||[]),items);
    items.ck_comms=fitJsonArray(save.commsSeen,1000);
    items.ck_show=fitShowcaseJson(save.showcase,1000);
    encodeChunks('k',encodeIndices(save.keys||[]),items);
    try{
      const wk=localStorage.getItem(STORE_WK);
      if(wk&&wk.length<=1000)items.ck_wk=wk;
    }catch{}
    return items;
  }
  async function flush(){
    clearTimeout(timer);timer=0;
    if(rankedApi||busy||!dirty)return;
    const toy=await loadToySdk();
    if(!toy||!toy.isSupport?.('setCloudStorage'))return;
    if(Date.now()<nextAllowedAt)return;
    busy=true;dirty=false;
    try{
      await toy.setCloudStorage(buildPayload());
      backoffMs=5000;
    }catch(e){
      dirty=true;
      if(e?.type==='http_error'&&e?.code===307044){
        nextAllowedAt=Date.now()+backoffMs;
        backoffMs=Math.min(60_000,backoffMs*2);
      }
    }finally{busy=false;}
  }
  function scheduleSave(){
    if(rankedApi)return;
    dirty=true;
    clearTimeout(timer);
    timer=setTimeout(()=>{void flush();},2500);
  }
  async function restore(){
    if(rankedApi||restored)return;
    restored=true;
    const toy=await loadToySdk();
    if(!toy||!toy.isSupport?.('getCloudStorage'))return;
    try{
      const data=await toy.getCloudStorage();
      if(!data?.ck_meta)return;
      const meta=JSON.parse(data.ck_meta);
      const cloudDraws=Number(meta.draws)||0,cloudKc=Number(meta.kc)||0;
      if(cloudDraws<=save.draws&&cloudKc<=save.keys.length&&(save.draws>0||save.keys.length>0))return;
      const keyStr=decodeChunks(data,'k');
      const keys=decodeIndices(keyStr);
      if(!keys.length&&cloudKc>0)return;
      const packs=safeJsonParse(data.ck_packs,save.packs);
      const favorites=decodeIndices(decodeChunks(data,'f','ck_favs'));
      const commsSeen=safeJsonParse(data.ck_comms,save.commsSeen);
      const showcase=safeJsonParse(data.ck_show,save.showcase);
      save={
        ...save,
        draws:cloudDraws,wallet:Number(meta.wallet)||0,chests:Number(meta.chests)||0,
        level:{lv:Math.max(1,Number(meta.lv)||1),charge:Math.max(0,Number(meta.ch)||0),tints:[]},
        urPity:Math.max(0,Number(meta.urPity)||0),corpWishlist:meta.wish||'',
        starterSupply:!!meta.ss,starterUrSeen:!!meta.su,batchStageMode:meta.bm!==false,
        sound:meta.snd!==false,guideSeen:!!meta.gs,playSeconds:Number(meta.ps)||0,
        dryNewArts:Number(meta.dn)||0,drySupplyStep:Math.min(3,Math.max(0,Math.floor(Number(meta.ds)||0))),currentPack:meta.cp||save.currentPack,
        keys,packs,favorites,commsSeen,showcase:sanitizeShowcase(showcase,new Set(keys)),
      };
      if(data.ck_wk)try{localStorage.setItem(STORE_WK,data.ck_wk);}catch{}
      upgradeDiagonalShardUids(save);
      saveTampered=!checkSaveInvariants(save.draws,save.keys);
      storeSave();
      if(typeof resetBinderCollection==='function')resetBinderCollection();
      if(typeof shownFromSave==='function')shownFromSave();
      if(typeof renderLevel==='function')renderLevel();
      if(typeof syncCurrentPack==='function')syncCurrentPack();
      if(typeof counters==='function')counters();
    }catch{}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)void flush();});
  addEventListener('pagehide',()=>{if(dirty)void flush();});
  void restore();
  return {scheduleSave,flush,restore,STORE_WK};
})();

var toyRank=(()=>{
  const BOARDS={collection:{board:1,period:'all'},ur:{board:2,period:'all'},active:{board:3,period:'week'}};
  const cache=new Map(),lastSent={};
  const sessionStartWall=Date.now(),sessionStartPerf=typeof performance!=='undefined'?performance.now():0;
  let submitTimer=0,backoffMs=5000,nextAllowedAt=0,activeSec=0,weekKey=toyWeekInfo().key,lastTick=Date.now(),lastInteractionAt=Date.now(),speedTampered=false;
  const markToyActive=()=>{lastInteractionAt=Date.now();};
  if(typeof addEventListener==='function'){
    addEventListener('pointerdown',markToyActive,{passive:true});
    addEventListener('keydown',markToyActive,{passive:true});
  }
  try{
    const saved=JSON.parse(localStorage.getItem(toyCloud.STORE_WK)||'null');
    if(saved&&saved.key===weekKey&&Number.isInteger(saved.sec)&&saved.sec>=0)activeSec=saved.sec;
  }catch{}
  function checkClockDrift(now){
    if(typeof performance==='undefined')return;
    const perfElapsed=performance.now()-sessionStartPerf;
    const wallElapsed=now-sessionStartWall;
    if(perfElapsed-wallElapsed>20_000)speedTampered=true;
  }
  function tickActive(){
    const now=Date.now(),cur=toyWeekInfo(now).key;
    checkClockDrift(now);
    if(cur!==weekKey){weekKey=cur;activeSec=0;}
    if(!document.hidden&&!speedTampered&&(now-lastInteractionAt<=60_000)){
      const delta=Math.min(20,Math.max(0,Math.round((now-lastTick)/1000)));
      activeSec+=delta;
      try{localStorage.setItem(toyCloud.STORE_WK,JSON.stringify({key:weekKey,sec:activeSec}));}catch{}
    }
    lastTick=now;
  }
  setInterval(tickActive,15_000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){tickActive();void submitScores();}});
  function computeScores(){
    const owned=new Set((save.keys||[]).filter(k=>cardByUid.has(k)));
    let ur=0;
    for(const k of owned)if(cardByUid.get(k)?.tier===4)ur++;
    return {collection:owned.size,ur,active:activeSec};
  }
  function canSubmitBoard(metric,vals){
    if(saveTampered||speedTampered)return false;
    if(metric==='active')return vals.active>0;
    const draws=counter(save.draws);
    if(draws<1||!checkSaveInvariants(draws,save.keys))return false;
    if(vals.ur>vals.collection||vals.collection>cardByUid.size)return false;
    return activeSec>=1||counter(save.playSeconds)>=1;
  }
  async function submitScores(){
    if(rankedApi||Date.now()<nextAllowedAt)return;
    tickActive();
    if(saveTampered||speedTampered)return;
    const toy=await loadToySdk();
    if(!toy||!toy.isSupport?.('submitScore'))return;
    const vals=computeScores();
    for(const [metric,cfg] of Object.entries(BOARDS)){
      if(!canSubmitBoard(metric,vals))continue;
      const score=Math.max(0,Math.min(16777215,Math.floor(vals[metric]||0)));
      if(score<=0||lastSent[cfg.board]===score)continue;
      try{
        await toy.submitScore({board:cfg.board,score});
        lastSent[cfg.board]=score;
        cache.delete(metric);
        backoffMs=5000;
      }catch(e){
        if(e?.type==='http_error'&&e?.code===307044){
          nextAllowedAt=Date.now()+backoffMs;
          backoffMs=Math.min(60_000,backoffMs*2);
        }
        break;
      }
    }
  }
  function scheduleSubmit(){
    if(rankedApi)return;
    markToyActive();
    tickActive();
    clearTimeout(submitTimer);
    submitTimer=setTimeout(()=>{void submitScores();},3000);
  }
  async function fetchBoard(metric){
    const toy=await loadToySdk();
    if(!toy||(!toy.isSupport?.('getRankInfo')&&!toy.isSupport?.('getRankList')))throw new Error('Toy leaderboard unavailable');
    const cfg=BOARDS[metric]||BOARDS.collection;
    let list=[];
    if(toy.isSupport?.('getRankInfo')){
      try{
        const info=await toy.getRankInfo({board:cfg.board,period:cfg.period,limit:100});
        list=info?.list||[];
      }catch(e){
        if(e?.type==='unsupported'&&toy.isSupport?.('getRankList')){
          list=(await toy.getRankList({board:cfg.board,period:cfg.period,limit:100}))||[];
        }else throw e;
      }
    }else{
      list=(await toy.getRankList({board:cfg.board,period:cfg.period,limit:100}))||[];
    }
    let self=null;
    if(toy.isSupport?.('getMyRank')){
      try{
        const mine=await toy.getMyRank({board:cfg.board,period:cfg.period});
        if(mine?.ranked)self={rank:mine.rank,score:mine.score};
      }catch{}
    }
    return {
      rows:list.map(r=>({rank:r.rank,name:r.nickname||'档案员',score:r.score})),
      self,
      catalog:{totalUids:cardByUid.size},
      week:metric==='active'?toyWeekInfo():null,
    };
  }
  async function getLeaderboard(metric,{reload=false}={}){
    const now=Date.now(),cached=cache.get(metric);
    if(!reload&&cached&&cached.expires>now)return cached.promise;
    const promise=fetchBoard(metric);
    const entry={expires:now+30_000,promise};
    cache.set(metric,entry);
    try{return await promise;}
    catch(e){if(cache.get(metric)===entry)cache.delete(metric);throw e;}
  }
  return {scheduleSubmit,submitScores,getLeaderboard};
})();

/* Ranked play uses a same-origin, server-issued account. Static and Toy builds stay local
   until a permitted platform authentication adapter is configured. */
var rankedPlay=(()=>{
  const enabled=!!rankedApi;
  const tab=enabled?crypto.randomUUID():'';
  let ready=false,loading=null,sending=false,uncertain=null,offset=0,status=null,nextMarketSync=0;
  const boards=new Map();

  async function request(path,body,keepalive=false){
    const url=new URL(rankedApi.replace(/\/$/,'')+path,location.href);
    const explicitHttps=/^https:\/\//i.test(rankedApi);
    if(url.origin!==location.origin&&!(explicitHttps&&url.protocol==='https:'))throw new Error('Ranked endpoint must be same-origin or HTTPS');
    const option={
      credentials:url.origin===location.origin?'same-origin':'omit',cache:'no-store',keepalive,
      signal:AbortSignal.timeout(6500),
    };
    if(body){
      option.method='POST';
      option.headers={'Content-Type':'application/json'};
      option.body=JSON.stringify(body);
    }
    const response=await fetch(url,option);
    if(!response.ok)throw Object.assign(new Error('Ranked service HTTP '+response.status),{status:response.status});
    return response.json();
  }

  function connectionMessage(message){
    if(!status)return;
    status.hidden=!message;
    status.querySelector('span').textContent=tr(message);
    status.querySelector('button').hidden=!!loading||sending||!message;
  }

  function renderCurrent(){
    shownFromSave();
    renderLevel();
    syncCurrentPack();
    counters();
    if(screen==='market')tickMarket();
    if(screen==='binder')renderBinder();
    if(screen==='trophy')renderTrophies();
    if(save.reveal)restorePackReveal();
    else if(screen==='result'&&resultSource==='home')show('home');
  }

  function accept(payload,preferences=save){
    const previous=save;
    const {state,now}=payload;
    const currentPack=Object.hasOwn(state.packs,preferences.currentPack)
      ?preferences.currentPack:state.currentPack;
    const owned=new Set(state.keys);
    const showcase=sanitizeShowcase(preferences.showcase,owned);
    save={...state,currentPack,sound:preferences.sound,guideSeen:preferences.guideSeen,playSeconds:preferences.playSeconds||0,showcase};
    if(now)offset=now-Date.now();
    if(previous.keys.length!==save.keys.length||previous.favorites.join()!==save.favorites.join())resetBinderCollection();
  }

  async function publish(body){
    const payload=await request('/action',body);
    const previous=save;
    accept(payload);
    if(payload.changed&&['close','buy','favorite'].includes(body.action.type))showRankedAwards(previous);
    uncertain=null;
    if(payload.changed){
      boards.delete('collection');
      boards.delete('ur');
      boards.delete('foil');
      boards.delete('level');
    }
    return payload;
  }

  function matchesResult(input){
    const {draws,reveal}=save;
    switch(input.type){
      case 'open':return draws===input.draws+1&&reveal?.index===0;
      case 'reveal':return draws===input.draws&&reveal?.index===input.index&&reveal.unsealed;
      case 'next':return draws===input.draws&&reveal?.index===input.index+1;
      case 'close':return draws===input.draws&&!reveal;
      default:return true;
    }
  }

  async function action(input,{refresh=false}={}){
    if(!ready||sending)return null;
    sending=true;
    let result=null;
    const signature=JSON.stringify(input);
    try{
      const previous=uncertain;
      if(previous&&previous.signature!==signature){
        await publish(previous.body);
        renderCurrent();
      }
      const body=uncertain?.body??{id:crypto.randomUUID(),tab,visible:document.visibilityState==='visible',action:input};
      uncertain={body,signature};
      result=await publish(body);
      // A replay can arrive after this account has already moved on in another tab.
      if(result.changed&&!matchesResult(input))result={...result,changed:false,result:'stale'};
      if(refresh||!result.changed&&result.result==='stale')renderCurrent();
    }catch(error){
      if(error.status>=400&&error.status<500)uncertain=null;
      if(error.status===401)ready=false;
      console.warn('Ranked action request failed',error);
    }finally{
      sending=false;
      connectionMessage(result?'':'排行榜连接异常，操作可重试。');
    }
    return result;
  }

  function syncMarket(){
    if(!ready||sending||uncertain||Date.now()<nextMarketSync)return;
    nextMarketSync=Date.now()+5000;
    void action({type:'sync'},{refresh:true});
  }

  function presence(keepalive=false,visible=document.visibilityState==='visible'){
    if(!ready)return;
    void request('/presence',{tab,visible},keepalive).catch(()=>{});
  }

  function connect(){
    if(loading)return loading;
    if(ready)return Promise.resolve(true);
    loading=(async()=>{
      try{
        accept(await request('/state'));
        ready=true;
        renderCurrent();
        presence();
        return true;
      }catch(error){
        console.warn('Ranked service unavailable',error);
        return false;
      }
    })();
    connectionMessage('正在连接排行榜存档…');
    const current=loading;
    void current.then(ok=>{
      loading=null;
      connectionMessage(ok?'':'无法读取排行榜存档，请重试。');
    });
    return current;
  }

  function init(){
    if(!enabled)return;
    status=document.createElement('p');
    status.className='ranked-connection';
    status.setAttribute('role','status');
    const message=document.createElement('span'), retry=document.createElement('button');
    retry.type='button';
    retry.textContent=tr('重试');
    retry.addEventListener('click',()=>{
      if(uncertain)void action(uncertain.body.action,{refresh:true});
      else void connect();
    });
    status.append(message,retry);
    byId('frame').querySelector('header').after(status);
    document.addEventListener('visibilitychange',()=>presence(true));
    addEventListener('pagehide',()=>presence(true,false));
    setInterval(()=>{if(!document.hidden)presence();},15_000);
    void connect();
  }

  async function getLeaderboard(metric,{reload=false}={}){
    if(!enabled||!await connect())throw new Error('Ranked service unavailable');
    const now=Date.now();
    const cached=boards.get(metric);
    if(!reload&&cached&&cached.expires>now)return cached.promise;
    const promise=request('/leaderboard?metric='+encodeURIComponent(metric));
    const entry={expires:now+30_000,promise};
    boards.set(metric,entry);
    try{return await promise;}
    catch(error){if(boards.get(metric)===entry)boards.delete(metric);throw error;}
  }

  async function getGuestbook(limit=50){
    if(!enabled)throw new Error('Ranked service unavailable');
    return request('/guestbook?limit='+encodeURIComponent(limit));
  }
  async function postGuestbook(payload){
    if(!enabled)throw new Error('Ranked service unavailable');
    return request('/guestbook',payload);
  }

  return {enabled,init,action,syncMarket,getLeaderboard,getGuestbook,postGuestbook,now:()=>Date.now()+offset,get busy(){return sending;}};
})();

/* ---------- rankings ---------- */
const GITHUB_REPO_URL='https://github.com/Aceelwjsjg/NIKKE-Crown-Kingdom-Collection';
function getGithubRepoUrl(){
  return (document.documentElement.dataset.githubUrl||GITHUB_REPO_URL).replace(/\/$/,'');
}
{
  const labels=[
    ['排行榜','Rankings','ランキング','순위표'],
    ['关闭排行榜','Close rankings','ランキングを閉じる','순위표 닫기'],
    ['榜单类型','Ranking categories','ランキングの種類','순위표 종류'],
    ['收集率总榜','Collection','収集率','수집률'],
    ['UR 总榜','UR cards','UR カード','UR 카드'],
    ['闪箔收藏榜','Foils','箔加工コレクション','포일 컬렉션'],
    ['收藏家等级榜','Level','レベル','레벨'],
    ['有效在线周榜','Weekly active time','週間プレイ時間','주간 활동 시간'],
    ['收集率','Collection','収集率','수집률'],
    ['收录 UR','UR collected','UR 収集数','수집 UR'],
    ['闪箔数','Foils','箔加工数','포일 수'],
    ['等级','Level','レベル','레벨'],
    ['有效时长','Active time','有効プレイ時間','유효 활동 시간'],
    ['榜单只统计联网档案。每种卡面和闪箔的组合计一次，分母为当前卡牌目录。','Rankings use online saves. Each artwork and foil combination counts once against the current catalog.','オンライン記録を集計。絵柄と箔の組み合わせを1種とし、現在のカードリストを基準にします。','온라인 기록을 집계합니다. 현재 카드 목록을 기준으로 카드 이미지와 포일 조합마다 한 번씩 반영합니다.'],
    ['按已收录的不同 UR 卡计算。重复兑换为券的卡不计入。','Each distinct UR card collected counts once. Duplicates converted into vouchers add no points.','収集した異なる UR カードを集計。チケットに変換された重複カードは対象外です。','서로 다른 UR 카드 수를 집계합니다. 교환권으로 바뀐 중복 카드는 포함되지 않습니다.'],
    ['按已收录的不同闪箔卡面计算（不含基础平卡与银字）。','Counts distinct foil finishes collected (excluding basic flat and silver text).','収集した箔加工カード（通常・銀文字を除く）の総数を集計します。','수집한 포일 카드 수를 집계합니다(기본 일반/은박 제외).'],
    ['按当前收藏家等级与经验进度排序。','Ranked by current collector level and EXP progress.','現在のコレクターレベルと経験値進捗で順位付けされます。','현재 수집가 레벨과 경험치 진행도 순으로 집계됩니다.'],
    ['无每日上限。仅在前台且处于活跃操作状态时计时（操作后 60 秒内有效），切后台、闲置或断线自动暂停；每周一按北京时间重置。','No daily cap. Counts only while the game is in the foreground and actively played (within 60s of an action). Pausing, switching tabs, or disconnecting stops the timer. Resets Monday, Beijing time.','1日の上限なし。前面表示かつ操作中（操作後60秒以内）のみ計測し、バックグラウンド・放置・切断時は自動停止します。毎週月曜（北京時間）にリセットします。','일일 상한 없음. 화면이 켜져 있고 실제로 조작 중인 동안(조작 후 60초 이내)만 집계되며, 백그라운드·대기·연결 해제 시 자동 정지됩니다. 베이징 시간 매주 월요일에 초기화됩니다.'],
    ['本周截止（北京时间）','Week ends (Beijing time)','今週の締切（北京時間）','이번 주 마감 (베이징 시간)'],
    ['我的排名','My rank','自分の順位','내 순위'],
    ['尚未上榜','Unranked','順位なし','순위 없음'],
    ['前 100 名','Top 100','上位100人','상위 100명'],
    ['刷新','Refresh','更新','새로고침'],
    ['重试','Retry','再試行','다시 시도'],
    ['排名','Rank','順位','순위'],
    ['玩家','Player','プレイヤー','플레이어'],
    ['正在载入榜单…','Loading rankings…','ランキングを読み込み中…','순위표 불러오는 중…'],
    ['榜单载入失败，请重试。','Could not load rankings. Try again.','ランキングを読み込めませんでした。もう一度お試しください。','순위표를 불러오지 못했습니다. 다시 시도해 주세요.'],
    ['榜上暂时没有成绩。','No scores yet.','まだ記録がありません。','아직 기록이 없습니다.'],
    ['当前为离线游玩。进入联网版后可以查看排行榜，离线进度留在本机。','You are playing offline. Open the online version to see rankings. Offline progress stays on this device.','オフラインでプレイ中です。ランキングはオンライン版で確認できます。オフラインの進行状況はこの端末に保存されます。','오프라인에서 플레이 중입니다. 온라인 버전에서 순위표를 확인할 수 있습니다. 오프라인 기록은 이 기기에 저장됩니다.'],
  ];
  for(const [index,language] of ['en','ja','ko'].entries()){
    for(const [source,...translations] of labels)I18N[language].words[source]=translations[index];
  }

  const rules={
    collection:'榜单只统计联网档案。每种卡面和闪箔的组合计一次，分母为当前卡牌目录。',
    ur:'按已收录的不同 UR 卡计算。重复兑换为券的卡不计入。',
    foil:'按已收录的不同闪箔卡面计算（不含基础平卡与银字）。',
    level:'按当前收藏家等级与经验进度排序。',
    active:'无每日上限。仅在前台且处于活跃操作状态时计时（操作后 60 秒内有效），切后台、闲置或断线自动暂停；每周一按北京时间重置。',
  };
  const columns={collection:'收集率',ur:'收录 UR',foil:'闪箔数',level:'等级',active:'有效时长'};
  const trigger=byId('rankButton'),modal=byId('rankDialog'),panel=byId('rankPanel');
  const tabList=byId('rankTabs'),tabs=[...tabList.querySelectorAll('[data-rank-metric]')];
  const rule=byId('rankRule'),week=byId('rankWeek'),self=byId('rankSelf');
  const selfPlace=byId('rankSelfPlace'),selfScore=byId('rankSelfScore');
  const listHead=byId('rankListHead'),refresh=byId('rankRefresh');
  const status=byId('rankStatus'),scroll=byId('rankScroll'),rows=byId('rankRows');
  const scoreLabel=byId('rankScoreLabel');
  let metric='collection',requestId=0,lastResult=null;

  function showStatus(message){
    status.hidden=!message;
    status.textContent=message;
  }

  function renderResults(result){
    const integer=new Intl.NumberFormat(LANG);
    const percent=new Intl.NumberFormat(LANG,{style:'percent',maximumFractionDigits:2});
    const timeUnits=metric==='active'?['hour','minute','second'].map(unit=>
      new Intl.NumberFormat(LANG,{style:'unit',unit,unitDisplay:'short'})):[];
    const total=result.catalog.totalUids;
    const totalFoil=result.catalog.totalFoil||total;
    const formatScore=score=>{
      if(metric==='collection')return `${percent.format(total?score/total:0)} (${integer.format(score)}/${integer.format(total)})`;
      if(metric==='foil')return `${integer.format(score)}/${integer.format(totalFoil)}`;
      if(metric==='level')return `Lv.${integer.format(Math.floor(score/1_000_000))}`;
      if(metric==='ur')return integer.format(score);
      const parts=[Math.floor(score/3600),Math.floor(score/60)%60,score%60];
      return parts.map((value,index)=>value||index===2?timeUnits[index].format(value):'').filter(Boolean).join(' ');
    };
    const weekEnd=metric==='active'&&result.week?.endsAt;
    week.hidden=!weekEnd;
    week.replaceChildren();
    if(weekEnd){
      const time=document.createElement('time');
      time.dateTime=weekEnd;
      time.textContent=new Intl.DateTimeFormat(LANG,{
        timeZone:'Asia/Shanghai',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
      }).format(new Date(weekEnd));
      week.append(tr('本周截止（北京时间）'),' ',time);
    }
    self.hidden=false;
    selfPlace.textContent=result.self?.rank?`#${integer.format(result.self.rank)}`:'尚未上榜';
    selfScore.textContent=result.self?formatScore(result.self.score):'';
    const fragment=document.createDocumentFragment();
    for(const {rank,name,score} of result.rows.slice(0,100)){
      const row=document.createElement('tr');
      if(rank<=3)row.dataset.podium='';
      const place=row.insertCell();
      place.textContent=integer.format(rank);
      const player=document.createElement('bdi');
      const nameText=document.createTextNode(name);
      i18nSrc.set(nameText,{src:name,out:name});
      player.append(nameText);
      row.insertCell().append(player);
      const value=row.insertCell();
      value.className='rank-score';
      if(metric==='collection'){
        value.textContent=percent.format(total?score/total:0);
        const count=document.createElement('small');
        count.textContent=`${integer.format(score)} / ${integer.format(total)}`;
        value.append(count);
      }else value.textContent=formatScore(score);
      fragment.append(row);
    }
    rows.replaceChildren(fragment);
    scroll.hidden=!result.rows.length;
    showStatus(result.rows.length?'':'榜上暂时没有成绩。');
  }

  async function showRankings(next,{reload=false}={}){
    const request=++requestId;
    metric=next;
    lastResult=null;
    for(const tab of tabs){
      const selected=tab.dataset.rankMetric===metric;
      tab.tabIndex=selected?0:-1;
      tab.setAttribute('aria-selected',String(selected));
      if(selected)panel.setAttribute('aria-labelledby',tab.id);
    }
    rule.textContent=rules[metric];
    scoreLabel.textContent=columns[metric];
    week.hidden=self.hidden=scroll.hidden=true;
    scroll.scrollTop=0;
    const useToy=!rankedPlay.enabled&&!!(await loadToySdk());
    listHead.hidden=!rankedPlay.enabled&&!useToy;
    panel.removeAttribute('aria-busy');
    if(!rankedPlay.enabled&&!useToy){
      showStatus('当前为离线游玩。进入联网版后可以查看排行榜，离线进度留在本机。');
      return;
    }
    panel.setAttribute('aria-busy','true');
    refresh.textContent='刷新';
    refresh.setAttribute('aria-disabled','true');
    showStatus('正在载入榜单…');
    try{
      const result=rankedPlay.enabled
        ?await rankedPlay.getLeaderboard(next,{reload})
        :await toyRank.getLeaderboard(next,{reload});
      if(request!==requestId||!modal.open)return;
      renderResults(result);
      lastResult=result;
    }catch{
      if(request!==requestId||!modal.open)return;
      showStatus('榜单载入失败，请重试。');
      refresh.textContent='重试';
    }finally{
      if(request===requestId&&modal.open){
        panel.removeAttribute('aria-busy');
        refresh.removeAttribute('aria-disabled');
      }
    }
  }

  trigger.addEventListener('click',()=>{
    if(modal.open||dialog.open||opening||chestBusy||!levelDialog.hidden||screen==='result')return;
    modal.showModal();
    byId('rankTitle').focus({preventScroll:true});
    sfx('sheet');
    showRankings(metric);
  });
  byId('rankClose').addEventListener('click',()=>modal.close());
  modal.addEventListener('close',()=>{
    if(modal.open)return;
    requestId++;
    lastResult=null;
    trigger.focus({preventScroll:true});
  });
  modal.addEventListener('click',event=>{
    if(event.target!==modal)return;
    const bounds=modal.getBoundingClientRect();
    if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)modal.close();
  });
  for(const tab of tabs)tab.addEventListener('click',()=>{
    if(tab.dataset.rankMetric===metric)return;
    sfx('tick');
    showRankings(tab.dataset.rankMetric);
  });
  tabList.addEventListener('keydown',event=>{
    const index=tabs.indexOf(event.target);
    if(index<0)return;
    const positions={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.hasOwn(positions,event.key))return;
    event.preventDefault();
    const tab=tabs[positions[event.key]];
    tab.focus();
    tab.click();
  });
  refresh.addEventListener('click',()=>{
    if(refresh.getAttribute('aria-disabled')!=='true')showRankings(metric,{reload:true});
  });
  document.addEventListener('langchange',()=>{
    if(modal.open&&lastResult)renderResults(lastResult);
  });
}

/* ---------- player guestbook ---------- */
{
  const trigger=byId('guestbookButton'),modal=byId('guestbookDialog');
  const form=byId('guestbookForm'),nickInput=byId('guestbookNick'),textInput=byId('guestbookInput');
  const countEl=byId('guestbookCount'),submitBtn=byId('guestbookSubmit'),refreshBtn=byId('guestbookRefresh');
  const statusEl=byId('guestbookStatus'),staticEl=byId('guestbookStatic'),listEl=byId('guestbookList');
  const NICK_KEY='nikke-guestbook-nick-v1';
  let loading=false,posting=false,giscusLoaded=false;

  try{const savedNick=localStorage.getItem(NICK_KEY);if(savedNick&&nickInput)nickInput.value=savedNick;}catch{}

  const syncCount=()=>{
    if(countEl&&textInput)countEl.textContent=`${textInput.value.length} / 300`;
  };
  textInput?.addEventListener('input',syncCount);

  function showGbStatus(msg){
    if(!statusEl)return;
    statusEl.hidden=!msg;
    statusEl.textContent=msg?tr(msg):'';
  }

  function renderMessages(messages){
    if(!listEl)return;
    const frag=document.createDocumentFragment();
    const fmt=new Intl.DateTimeFormat(LANG,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    for(const item of messages){
      const card=document.createElement('article');
      card.className='guestbook-item'+(item.isSelf?' is-self':'');
      const head=document.createElement('div');
      head.className='guestbook-item-head';
      const author=document.createElement('strong');
      author.textContent=item.nickname||'档案员';
      const time=document.createElement('time');
      time.textContent=fmt.format(new Date(item.createdAt||Date.now()));
      head.append(author,time);
      const body=document.createElement('p');
      body.className='guestbook-item-text';
      body.textContent=item.content||'';
      card.append(head,body);
      frag.append(card);
    }
    listEl.replaceChildren(frag);
    listEl.hidden=!messages.length;
    showGbStatus(messages.length?'':'暂无留言，来抢个沙发吧！');
  }

  async function loadGuestbook(){
    if(loading)return;
    if(!rankedPlay.enabled){
      form.hidden=true;
      listEl.hidden=true;
      showGbStatus('');
      staticEl.hidden=false;
      const rootDs=document.documentElement.dataset;
      if(rootDs.giscusRepo&&rootDs.giscusRepoId&&rootDs.giscusCategory&&rootDs.giscusCategoryId){
        if(!giscusLoaded){
          giscusLoaded=true;
          staticEl.replaceChildren();
          const s=document.createElement('script');
          s.src='https://giscus.app/client.js';
          s.async=true;
          s.crossOrigin='anonymous';
          s.dataset.repo=rootDs.giscusRepo;
          s.dataset.repoId=rootDs.giscusRepoId;
          s.dataset.category=rootDs.giscusCategory;
          s.dataset.categoryId=rootDs.giscusCategoryId;
          s.dataset.mapping='pathname';
          s.dataset.theme=rootDs.theme==='day'?'light':'dark';
          s.dataset.lang=LANG==='zh'?'zh-CN':LANG==='zh-Hant'?'zh-TW':LANG;
          staticEl.append(s);
        }
      }else{
        const p=document.createElement('p');
        p.style.margin='0';
        p.textContent=tr('当前为静态离线预览模式，留言与讨论已托管至 GitHub Discussions。');
        const actions=document.createElement('div');
        actions.className='guestbook-static-actions';
        const link=document.createElement('a');
        link.className='guestbook-link-btn';
        link.href=getGithubRepoUrl()+'/discussions';
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=tr('前往 GitHub Discussions 留言');
        actions.append(link);
        staticEl.replaceChildren(p,actions);
      }
      return;
    }
    staticEl.hidden=true;
    form.hidden=false;
    loading=true;
    showGbStatus('正在载入留言…');
    try{
      const data=await rankedPlay.getGuestbook(50);
      if(!modal.open)return;
      renderMessages(data.messages||[]);
    }catch{
      if(!modal.open)return;
      listEl.hidden=true;
      showGbStatus('留言载入失败，请重试。');
    }finally{
      loading=false;
    }
  }

  trigger?.addEventListener('click',()=>{
    if(!modal||modal.open||dialog.open||opening||chestBusy||!levelDialog.hidden||screen==='result')return;
    syncCount();
    modal.showModal();
    byId('guestbookTitle')?.focus({preventScroll:true});
    sfx('sheet');
    void loadGuestbook();
  });
  byId('guestbookClose')?.addEventListener('click',()=>modal.close());
  modal?.addEventListener('close',()=>{
    if(modal.open)return;
    trigger?.focus({preventScroll:true});
  });
  modal?.addEventListener('click',event=>{
    if(event.target!==modal)return;
    const bounds=modal.getBoundingClientRect();
    if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)modal.close();
  });
  refreshBtn?.addEventListener('click',()=>{
    sfx('tick');
    void loadGuestbook();
  });
  form?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(posting||!rankedPlay.enabled)return;
    const content=textInput.value.trim();
    if(!content){showGbStatus('留言内容不能为空');return;}
    const nickname=nickInput.value.trim();
    try{localStorage.setItem(NICK_KEY,nickname);}catch{}
    posting=true;
    submitBtn.disabled=true;
    try{
      await rankedPlay.postGuestbook({nickname,content,lang:LANG});
      textInput.value='';
      syncCount();
      sfx('fav');
      await loadGuestbook();
    }catch(error){
      showGbStatus(error?.status===429?'发送过于频繁，请稍后再试':'留言载入失败，请重试。');
    }finally{
      posting=false;
      submitBtn.disabled=false;
    }
  });
}

/* ---------- medal art: six different "objects" instead of one round badge ----------
   corp    -> trophy cup on a plinth        (荣誉奖杯)
   squad   -> crowned heraldic shield        (军团盾徽)
   element -> hex enamel pin with a charm loop (属性纪念章)
   role    -> eight-point order on a ribbon  (职业勋章)
   burst   -> milled challenge coin          (爆裂纪念币)
   hidden  -> cut gem under a crown          (隐藏珍宝)
   Every piece is inline SVG, so it can be tilted, spun, flipped and pinned. */
let mdlSeq=0;
const MDL_PAL=[
  {k:'lock',hi:'#7d8397',mid:'#474c5f',lo:'#1f2231',rim:'#626880',ink:'#14161f',enamel:'#2b2e3d'},
  {k:'bronze',hi:'#ffdcb4',mid:'#cf8a50',lo:'#6a3716',rim:'#ffbd85',ink:'#24120a',enamel:'#2b1a2e'},
  {k:'silver',hi:'#ffffff',mid:'#bfcce0',lo:'#5c6a82',rim:'#f1f7ff',ink:'#141c2a',enamel:'#1c2740'},
  {k:'gold',hi:'#fff6c0',mid:'#f2b93b',lo:'#8a5608',rim:'#ffe58f',ink:'#231603',enamel:'#2a1230'},
  {k:'prism',hi:'#ffffff',mid:'#9fe6ff',lo:'#6a4cc8',rim:'#e9fbff',ink:'#120f33',enamel:'#1a1747'},
];
const MDL_HUE={Fire:'#f0502f',Water:'#2e9bf2',Wind:'#2ccf90',Electronic:'#a95cf5',Iron:'#e89a2c',Attacker:'#e8454f',Defender:'#3f78f0',Supporter:'#35c58f'};
const MDL_SHELVES=[
  ['hidden','白金勋章','彩蛋'],['corp','荣誉奖杯','企业'],['element','属性纪念章','属性'],
  ['role','职业勋章','职业'],['burst','爆裂纪念币','爆裂'],['squad','军团盾徽','小队'],
];
const MDL_KIND_NAME={corp:'荣誉奖杯',squad:'军团盾徽',element:'属性纪念章',role:'职业勋章',burst:'爆裂纪念币',hidden:'白金勋章'};
const MDL_GRADE_NAME=['尚未获得','铜质','银质','金质','棱彩'];
const MDL_SIZE={corp:56,squad:48,element:52,role:40,burst:54,hidden:46};
const mdlHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const mdlSerial=id=>String(1000+mdlHash(id)%9000);
const mdlPoly=(cx,cy,ro,ri,n,rot)=>Array.from({length:n*2},(_,i)=>{const r=i%2?ri:ro,a=(rot+i*180/n)*Math.PI/180;return `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`;}).join(' ');

function mdlDefs(id,p){
  const prism=p.k==='prism';
  const metal=prism
    ?`<linearGradient id="${id}m" x1="0" y1="0" x2=".7" y2=".5" spreadMethod="repeat">${['#ff6aa8','#ffb04a','#f6e35a','#4fe3a8','#52b6ff','#a77bff','#ff6aa8'].map((c,i)=>`<stop offset="${(i/6).toFixed(3)}" stop-color="${c}"/>`).join('')}<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="-.7 -.5" dur="3.4s" repeatCount="indefinite"/></linearGradient>`
    :`<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.hi}"/><stop offset=".42" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>`;
  return `${metal}
  <linearGradient id="${id}r" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${p.hi}"/><stop offset=".5" stop-color="${p.lo}"/><stop offset="1" stop-color="${p.rim}"/></linearGradient>
  <radialGradient id="${id}v" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
}
// emblem (logo) or, on the back of a medal, an engraving
function mdlEmb(m,p,id,cx,cy,s,o){
  if(o.back){
    const nm=m.isHidden&&!m.unlocked?'？？？':String(m.name||'');
    const fs=Math.min(s*.3,s*1.2/Math.max([...nm].length,1));
    return `<g fill="${p.hi}" text-anchor="middle" font-family="Georgia,'Songti SC',serif"><text x="${cx}" y="${(cy-s*.3).toFixed(1)}" font-size="${(s*.12).toFixed(1)}" letter-spacing="1.2" opacity=".7">CROWN KINGDOM</text><text x="${cx}" y="${(cy+s*.04).toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700">${safe(nm)}</text><text x="${cx}" y="${(cy+s*.3).toFixed(1)}" font-size="${(s*.15).toFixed(1)}" letter-spacing="1" opacity=".85">No.${mdlSerial(m.id)}</text></g>`;
  }
  if(m.icon)return `<image class="mdl-emb" href="${safe(m.icon)}" x="${(cx-s/2).toFixed(1)}" y="${(cy-s/2).toFixed(1)}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
  return `<text class="mdl-emb" x="${cx}" y="${cy+s*.34}" text-anchor="middle" font-size="${s}" font-weight="800" fill="${p.hi}" font-family="Georgia,serif">${m.unlocked?'★':'?'}</text>`;
}
const mdlStars=m=>m.unlocked?'★'.repeat(Math.min(Math.max(m.grade,1),3)):'· · ·';

function mdlCup(m,p,id,o,en){
  const fld=(t,a)=>`<${t} ${a} fill="${en}"/><${t} ${a} fill="url(#${id}v)"/>`;
  const bowl='M23 26H77V44C77 65 64 79 50 79C36 79 23 65 23 44Z',st=`stroke="${p.lo}" stroke-width=".9"`;
  return {vb:'0 0 100 118',
    clip:`<path d="${bowl}"/><rect x="20" y="19" width="60" height="10" rx="5"/><path d="M43 78H57L60 94H40Z"/><rect x="28" y="93" width="44" height="8" rx="2"/><rect x="21" y="100" width="58" height="13" rx="3"/>`,
    body:`<path d="M24 32C6 31 5 58 29 62M76 32C94 31 95 58 71 62" fill="none" stroke="url(#${id}r)" stroke-width="6" stroke-linecap="round"/>
<path d="M43 78H57L60 94H40Z" fill="url(#${id}m)" ${st}/>
<rect x="28" y="93" width="44" height="8" rx="2" fill="url(#${id}r)" ${st}/>
<rect x="21" y="100" width="58" height="13" rx="3" fill="url(#${id}m)" ${st}/>
<rect x="32" y="103" width="36" height="7" rx="1.5" fill="${p.ink}" opacity=".85"/>
<text x="50" y="108.8" text-anchor="middle" font-size="6.4" fill="${p.rim}" letter-spacing="1.6">${mdlStars(m)}</text>
<path d="${bowl}" fill="url(#${id}m)" ${st}/>
<rect x="20" y="19" width="60" height="10" rx="5" fill="url(#${id}r)" ${st}/>
<circle cx="50" cy="49" r="18" fill="url(#${id}r)"/>
${fld('circle','cx="50" cy="49" r="15"')}
${mdlEmb(m,p,id,50,49,o.back?30:24,o)}
<path d="M30 34C28 50 34 63 44 71" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`};
}
function mdlShield(m,p,id,o,en){
  const out='M50 5L89 17V55C89 84 69 102 50 113C31 102 11 84 11 55V17Z',st=`stroke="${p.lo}" stroke-width="1"`;
  const sc=k=>`transform="translate(50 58) scale(${k}) translate(-50 -58)"`;
  const crown=m.unlocked&&m.grade>=3?`<path d="M33 9L36 -5L44 3L50 -9L56 3L64 -5L67 9Z" fill="url(#${id}m)" ${st} stroke-linejoin="round"/><circle cx="50" cy="-9" r="2" fill="${p.rim}"/>`:'';
  return {vb:'0 -12 100 128',clip:`<path d="${out}"/>`,
    body:`${crown}<path d="${out}" fill="url(#${id}m)" ${st}/>
<path d="${out}" ${sc(.9)} fill="url(#${id}r)"/>
<path d="${out}" ${sc(.81)} fill="${en}"/><path d="${out}" ${sc(.81)} fill="url(#${id}v)"/>
<path d="M31 76L50 87L69 76M36 83L50 92L64 83" fill="none" stroke="${p.rim}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
<text x="50" y="72" text-anchor="middle" font-size="7" fill="${p.rim}" letter-spacing="2">${mdlStars(m)}</text>
${mdlEmb(m,p,id,50,46,o.back?44:34,o)}
<path d="M18 22L50 11" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round"/>`};
}
function mdlPin(m,p,id,o,en){
  const hex='M50 6L88 28V72L50 94L12 72V28Z',sc=k=>`transform="translate(50 50) scale(${k}) translate(-50 -50)"`;
  const e=o.back?`url(#${id}m)`:(m.unlocked?(MDL_HUE[m.hue]||en):en);
  const lines=[[50,6],[88,28],[88,72],[50,94],[12,72],[12,28]].map(([x,y])=>`M50 50L${x} ${y}`).join('');
  const innerHex=o.back?'':`<path d="${hex}" ${sc(.46)} fill="rgba(12,6,14,.62)" stroke="${p.rim}" stroke-width="1.2" opacity=".88"/>`;
  return {vb:'0 -8 100 106',clip:`<path d="${hex}"/>`,
    body:`<circle cx="50" cy="-1" r="5.4" fill="none" stroke="url(#${id}r)" stroke-width="2.6"/>
<path d="${hex}" fill="url(#${id}m)" stroke="url(#${id}r)" stroke-width="5" stroke-linejoin="round"/>
<path d="${hex}" ${sc(.8)} fill="${e}"/><path d="${hex}" ${sc(.8)} fill="url(#${id}v)"/>
<path d="${lines}" ${sc(.8)} stroke="${p.rim}" stroke-width="1" opacity="${o.back?.28:.5}" fill="none"/>
${innerHex}
${mdlEmb(m,p,id,50,50,o.back?52:30,o)}
${o.back?'':`<text x="50" y="83" text-anchor="middle" font-size="6.4" fill="${p.rim}" letter-spacing="1.6">${mdlStars(m)}</text>`}
<path d="M22 32L50 16L78 32" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`};
}
function mdlOrder(m,p,id,o,en){
  const e=m.unlocked?(MDL_HUE[m.hue]||en):en,st=`stroke="${p.lo}" stroke-width="1" stroke-linejoin="round"`;
  const rib='M32 6H68V62L50 51L32 62Z';
  const centerFill=o.back?`url(#${id}m)`:en;
  return {vb:'0 0 100 132',
    clip:`<polygon points="${mdlPoly(50,87,41,28,8,-90)}"/><circle cx="50" cy="87" r="23"/>`,
    body:`<clipPath id="${id}b"><path d="${rib}"/></clipPath>
<g clip-path="url(#${id}b)"><rect x="32" y="0" width="36" height="66" fill="${e}"/><rect x="32" y="0" width="36" height="66" fill="url(#${id}v)"/><rect x="45" y="0" width="10" height="66" fill="#fff" opacity=".88"/><rect x="32" y="0" width="3.4" height="66" fill="${p.mid}"/><rect x="64.6" y="0" width="3.4" height="66" fill="${p.mid}"/></g>
<path d="${rib}" fill="none" stroke="${p.lo}" stroke-width=".8"/>
<rect x="26" y="2" width="48" height="9" rx="3" fill="url(#${id}m)" ${st}/>
<polygon points="${mdlPoly(50,87,42,28,8,-67.5)}" fill="url(#${id}r)" ${st}/>
<polygon points="${mdlPoly(50,87,41,28,8,-90)}" fill="url(#${id}m)" ${st}/>
<circle cx="50" cy="87" r="23" fill="url(#${id}r)"/>
<circle cx="50" cy="87" r="19" fill="${centerFill}"/><circle cx="50" cy="87" r="19" fill="url(#${id}v)"/>
${mdlEmb(m,p,id,50,87,o.back?36:26,o)}
<path d="M30 66L50 52" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round"/>`};
}
function mdlCoin(m,p,id,o,en){
  const code=m.hue||'I',ring=`${code} ✦ BURST ✦ ${code} ✦ BURST ✦ ${code} ✦ BURST ✦ `;
  const circ=2*Math.PI*33.2;
  return {vb:'0 0 100 100',clip:'<circle cx="50" cy="50" r="47"/>',
    body:`<circle cx="50" cy="50" r="47" fill="url(#${id}m)" stroke="${p.lo}" stroke-width="1.2"/>
<circle cx="50" cy="50" r="44.6" fill="none" stroke="${p.lo}" stroke-width="3.2" stroke-dasharray="1.5 1.9" opacity=".55"/>
<circle cx="50" cy="50" r="40" fill="none" stroke="url(#${id}r)" stroke-width="2.4"/>
<circle cx="50" cy="50" r="37.5" fill="${p.ink}" opacity=".9"/>
<path id="${id}t" d="M50 50m-33.2 0a33.2 33.2 0 1 1 66.4 0a33.2 33.2 0 1 1 -66.4 0" fill="none"/>
<text font-size="6.6" font-weight="700" fill="${p.rim}" font-family="Georgia,serif"><textPath href="#${id}t" textLength="${(circ-2).toFixed(1)}" lengthAdjust="spacing">${ring}</textPath></text>
<circle cx="50" cy="50" r="28" fill="url(#${id}r)"/>
<circle cx="50" cy="50" r="25.6" fill="${en}"/><circle cx="50" cy="50" r="25.6" fill="url(#${id}v)"/>
${mdlEmb(m,p,id,50,50,o.back?44:32,o)}
<text x="50" y="78.6" text-anchor="middle" font-size="5.2" fill="${p.rim}" letter-spacing="1.4">${mdlStars(m)}</text>
<path d="M18 34A34 34 0 0 1 40 14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/>`};
}
const MDL_GEM_SYM=['★','♛','♥','♪','☾','✦','♣','♠'];
function mdlGem(m,p,id,o,en){
  const hv=mdlHash(m.id),shape=hv%3,sym=MDL_GEM_SYM[(hv>>>3)%MDL_GEM_SYM.length];
  const cut=shape===1?'M28 32H72L90 52V84L72 106H28L10 84V52Z':shape===2?'M50 30A38 38 0 1 1 49.9 30Z':'M24 32H76L92 54L50 108L8 54Z',st=`stroke="${p.lo}" stroke-width="1" stroke-linejoin="round"`;
  const f=(pts,fill,op)=>`<polygon points="${pts}" fill="${fill}" opacity="${op}"/>`;
  const crown=`<path d="M30 24L33 6L43 17L50 1L57 17L67 6L70 24Z" fill="url(#${id}m)" ${st}/><circle cx="50" cy="1" r="2.2" fill="${p.rim}"/><circle cx="33" cy="6" r="1.8" fill="${p.rim}"/><circle cx="67" cy="6" r="1.8" fill="${p.rim}"/><rect x="29" y="22" width="42" height="8" rx="2.5" fill="url(#${id}r)" ${st}/>`;
  const cy=shape===2?68:64;
  const core=o.back?mdlEmb(m,p,id,50,cy,46,o):(m.unlocked?`<text x="50" y="${cy+8}" text-anchor="middle" font-size="24" fill="#fff" opacity=".92" style="paint-order:stroke" stroke="${p.lo}" stroke-width="1">${sym}</text>`:`<text x="50" y="68" text-anchor="middle" font-size="30" font-weight="800" fill="${p.hi}" opacity=".55" font-family="Georgia,serif">?</text>`);
  return {vb:'0 -3 100 114',clip:`<path d="${cut}"/>`,
    body:`${crown}<path d="${cut}" fill="url(#${id}m)" ${st}/>
${shape===0?`${f('24,32 76,32 64,54 36,54','#fff',.28)}${f('24,32 36,54 8,54','#000',.1)}${f('76,32 92,54 64,54','#000',.2)}
${f('8,54 36,54 50,108','#fff',.16)}${f('36,54 64,54 50,108','#fff',.34)}${f('64,54 92,54 50,108','#000',.16)}
<path d="M36 54L50 108L64 54M24 32L36 54M76 32L64 54M8 54H92" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>`
    :shape===1?`${f('28,32 72,32 60,48 40,48','#fff',.3)}${f('28,32 40,48 10,52','#000',.12)}${f('72,32 90,52 60,48','#000',.2)}${f('10,52 40,48 40,92 10,84','#fff',.14)}${f('60,48 90,52 90,84 60,92','#000',.2)}${f('40,92 60,92 72,106 28,106','#000',.28)}
<path d="M40 48V92H60V48M40 48L28 32M60 48L72 32M40 92L28 106M60 92L72 106M10 52L40 48M90 52L60 48M10 84L40 92M90 84L60 92" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".8"/>`
    :`<circle cx="50" cy="68" r="30" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1"/><circle cx="50" cy="68" r="21" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/><path d="M26 50C34 38 62 34 76 46" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>`}
${core}`};
}
const MDL_FORMS={corp:mdlCup,squad:mdlShield,element:mdlPin,role:mdlOrder,burst:mdlCoin,hidden:mdlGem};
const MDL_GRADE_KEY=['lock','bronze','silver','gold','prism'];
const MDL_ELEM_PAL={
  Fire:['#ff9f6e','#f0502f','#5c150c'],
  Water:['#7ce3ff','#1c78c8','#0e2c59'],
  Wind:['#8cf5c8','#24a875','#0d422d'],
  Electronic:['#d4a6ff','#8d42e0','#2f1059'],
  Iron:['#ffd685','#d9841e','#592c07'],
};
const MDL_CORP_ENAMEL={
  MISSILIS:['#3b5638','#112116','#c4e09b'],
  ELYSION:['#295975','#0e2234','#9ed9e6'],
  TETRA:['#6b2c4a','#210e1d','#f5c988'],
  PILGRIM:['#5c253f','#1a0c18','#f5dfb2'],
  ABNORMAL:['#384359','#0e121c','#d5dfec'],
  ILLUSTRATION:['#522848','#160c1d','#f5cf7a'],
};
const MDL_HIDDEN_META={
  hidden_andersen:{
    style:'astrolabe',tag:'传奇将星',backPalette:['#f5d98e','#8c621c','#cfa24a'],
    shape:'<circle cx="60" cy="60" r="36"/>',
    emblem:'<path d="M60 36L63.3 44.5L72.4 45L65.2 50.8L67.6 59.5L60 54.4L52.4 59.5L54.8 50.8L47.6 45L56.7 44.5Z" fill="url(#{p}_emblem)" stroke="#fff8dc" stroke-width="1" stroke-linejoin="round"/><path d="M44 61L60 69.5L76 61V66L60 74.5L44 66Z" fill="url(#{p}_emblem)" stroke="#fff8dc" stroke-width=".9" stroke-linejoin="round"/><path d="M48 70L60 76.5L72 70V74.5L60 81L48 74.5Z" fill="url(#{p}_silver)" stroke="#fff8dc" stroke-width=".8" stroke-linejoin="round"/>',
  },
  hidden_ceos:{
    style:'seal',tag:'三企皇冠',backPalette:['#e2e8f5','#5a4d78','#d4b26a'],
    shape:'<polygon points="60,14 100,32 95,82 60,106 25,82 20,32"/>',accent:'#ffd978',
    emblem:'<path d="M40 70L36 49L48 58L60 42L72 58L84 49L80 70Z" fill="url(#{p}_emblem)" stroke="#fff8dc" stroke-width="1" stroke-linejoin="round"/><circle cx="44" cy="44" r="2.3" fill="#6ecbff"/><circle cx="60" cy="37" r="2.6" fill="#c4e68c"/><circle cx="76" cy="44" r="2.3" fill="#ff9eb8"/><rect x="40" y="73" width="40" height="4.5" rx="2" fill="url(#{p}_emblem)"/>',
  },
  hidden_pretty:{
    style:'disco_idol',tag:'方舟偶像',
    backPalette:['#ffd6f0','#6a3b8e','#ff85c8'],
    shape:'<polygon points="60,12 94,28 102,60 94,92 60,108 26,92 18,60 26,28"/>',
  },
  hidden_enikk:{
    style:'seal',tag:'裁决天秤',backPalette:['#d6f4ff','#284a70','#8be8ff'],
    shape:'<polygon points="60,14 100,32 95,82 60,106 25,82 20,32"/>',accent:'#8be8ff',
    emblem:'<path d="M60 38V78M44 50H76M44 50L38 63H50ZM76 50L70 63H82Z" fill="none" stroke="url(#{p}_emblem)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="60" cy="42" r="3.4" fill="#8be8ff"/>',
  },
  hidden_unlock_c016:{
    style:'burst_relic',frame:'flame',tag:'炽红双核',
    logo:'logo/medals/c016.webp',
    imgBox:[16,16,88,88],
    pal:{
      aura1:'#ff5468',aura2:'#ffae42',
      ringHi:'#fff4d1',ringMid:'#ff6b72',ringLo:'#7a1426',
      discTop:'#471526',discMid:'#1e0b16',discBot:'#0c060c',
      m0:'#ffffff',m1:'#ffebd1',m2:'#ff6d6a',m3:'#b81834',
      bevel:'#4a0815',sheen:'#ffb8a8',s1:'#ffe599',s2:'#ff6b81',
    },
    backPalette:['#ffd6d9','#7d182b','#e64c64'],
    shape:'<circle cx="60" cy="60" r="42"/>',
  },
  hidden_unlock_c017:{
    style:'burst_relic',frame:'star_octa',tag:'闪耀巨星',
    logo:'logo/medals/c017.webp',
    imgBox:[15,15,90,90],
    pal:{
      aura1:'#ffd866',aura2:'#ff6ec4',
      ringHi:'#ffffff',ringMid:'#ffd873',ringLo:'#9c4a6b',
      discTop:'#3b234a',discMid:'#1c122e',discBot:'#0b0816',
      m0:'#ffffff',m1:'#fff5c2',m2:'#ffbb54',m3:'#e85aa8',
      bevel:'#521f42',sheen:'#fff0b8',s1:'#fff3b0',s2:'#8be8ff',
    },
    backPalette:['#fff0be','#8c4a6b','#ff85c8'],
    shape:'<polygon points="60,13 93,27 107,60 93,93 60,107 27,93 13,60 27,27"/>',
  },
  hidden_unlock_c018:{
    style:'burst_relic',frame:'tactical',tag:'透视之眼',
    logo:'logo/medals/c018.webp',
    imgBox:[26,18,74,74],
    pal:{
      aura1:'#64e8ff',aura2:'#ffd166',
      ringHi:'#f0fcff',ringMid:'#68d4ff',ringLo:'#23528f',
      discTop:'#15324d',discMid:'#0d1c33',discBot:'#070d1a',
      m0:'#ffffff',m1:'#dffaff',m2:'#6ce0ff',m3:'#387ae0',
      bevel:'#0f264f',sheen:'#b8f4ff',s1:'#ffd978',s2:'#8be8ff',
    },
    backPalette:['#d6f4ff','#284a70','#68d4ff'],
    shape:'<polygon points="60,13 100,34 96,84 60,106 24,84 20,34"/>',
  },
  hidden_unlock_c019:{
    style:'burst_relic',frame:'royal_halo',tag:'暗紫女皇',
    logo:'logo/medals/c019.webp',
    imgBox:[14,14,92,92],
    pal:{
      aura1:'#c77dff',aura2:'#72efdd',
      ringHi:'#f8ecff',ringMid:'#c58cff',ringLo:'#4f2482',
      discTop:'#341d57',discMid:'#180f2e',discBot:'#090614',
      m0:'#ffffff',m1:'#f5e6ff',m2:'#ca8cff',m3:'#7b3fe4',
      bevel:'#2b1054',sheen:'#e5c8ff',s1:'#f2d6ff',s2:'#9cf6ff',
    },
    backPalette:['#ecd6ff','#4b2a78','#c07bff'],
    shape:'<circle cx="60" cy="60" r="42"/>',
  },
  hidden_goddess:{
    style:'goddess',tag:'胜利之翼',
    logo:'logo/nikke-squad-icons/icn_goddess.webp',
    backPalette:['#fff6d1','#91641b','#e6be68'],
    shape:'<circle cx="60" cy="60" r="42"/>',
  },
  hidden_old_tales:{
    style:'oldtales',tag:'童话遗篇',
    logo:'logo/nikke-squad-icons/icn_oldtales.webp',
    backPalette:['#e8f6ff','#495a94','#a8c8f8'],
    shape:'<circle cx="60" cy="60" r="42"/>',
  },
  apple_tree:{
    style:'seal',tag:'圣树金果',backPalette:['#ffe7a1','#4e6e3a','#e4be6a'],
    shape:'<polygon points="60,14 100,32 95,82 60,106 25,82 20,32"/>',accent:'#6be6a0',
    emblem:'<path d="M60 51C54 46 44 49 44 60C44 71 52 79 57.5 78C59 77.6 61 77.6 62.5 78C68 79 76 71 76 60C76 49 66 46 60 51Z" fill="url(#{p}_emblem)" stroke="#fff8dc" stroke-width="1.1" stroke-linejoin="round"/><path d="M49.5 55.5C48 59 48.5 64 51 67" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".65"/><path d="M60 50C60 44 62 40 65 38" fill="none" stroke="#d49b4b" stroke-width="2.2" stroke-linecap="round"/><path d="M61 46C64 40 72 39 75 43C71 48 64 49 61 46Z" fill="#63e0a1" stroke="#d8ffe9" stroke-width=".9"/><path d="M44 45C46 42 50 42 51 45C48 47 45 47 44 45Z" fill="#ffd978" opacity=".85"/>',
  },
  hidden_full_archive:{
    style:'weissritter',tag:'王国之冠',
    logo:'logo/nikke-squad-icons/icn_weissritter.webp',
    flavor:'象征着收集完所有卡面的最高荣誉，希望将来无论是否继续游戏，都能记得自己曾经是高洁的白骑士中的一员。',
    backPalette:['#fff8e0','#6e162c','#e6be68'],
    shape:'<polygon points="60,11 75,25 95,25 95,45 109,60 95,75 95,95 75,95 60,109 45,95 25,95 25,75 11,60 25,45 25,25 45,25"/>',
  },
};
function medalUid(s){return String(s||'').replace(/[^a-zA-Z0-9_-]/g,'_');}
function medalCommonDefs(p,pal){
  return `<defs>
    <linearGradient id="${p}_gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.hi}"/><stop offset="38%" stop-color="${pal.mid}"/><stop offset="75%" stop-color="${pal.lo}"/><stop offset="100%" stop-color="${pal.rim}"/>
    </linearGradient>
    <linearGradient id="${p}_silver" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#c8daf2"/><stop offset="100%" stop-color="#5d7294"/>
    </linearGradient>
    <linearGradient id="${p}_emblem" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#fff0be"/><stop offset="100%" stop-color="#d4a246"/>
    </linearGradient>
    <radialGradient id="${p}_nebula" cx="50%" cy="34%" r="66%">
      <stop offset="0%" stop-color="#3c2a68"/><stop offset="56%" stop-color="#171430"/><stop offset="100%" stop-color="#0a0814"/>
    </radialGradient>
    <linearGradient id="${p}_aurora" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8be8ff"/><stop offset="36%" stop-color="#9e6bff"/><stop offset="70%" stop-color="#ff85c8"/><stop offset="100%" stop-color="#fff3c4"/>
    </linearGradient>
    <linearGradient id="${p}_glint" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/><stop offset="46%" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="54%" stop-color="#fff8dc" stop-opacity="0.15"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <filter id="${p}_sh" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.8"/>
    </filter>
    <filter id="${p}_glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;
}
function getHiddenMedalLayers(m,p,pal){
  const tid=String(m.id||'').replace(/^hidden:/,'');
  const cfg=MDL_HIDDEN_META[tid]||MDL_HIDDEN_META.hidden_andersen;
  const defs=medalCommonDefs(p,pal);
  const emb=cfg.emblem.replaceAll('{p}',p);
  if(cfg.style==='astrolabe'){
    return {
      z0:`${defs}<g class="anim-spin-cw"><circle cx="60" cy="60" r="52" fill="none" stroke="url(#${p}_gold)" stroke-width="2.6"/><circle cx="60" cy="60" r="47" fill="none" stroke="#fff3c4" stroke-width="0.9" stroke-dasharray="10 7" opacity="0.8"/><polygon points="60,2 63.5,10 60,13 56.5,10" fill="#fff8dc"/><polygon points="60,118 63.5,110 60,107 56.5,110" fill="#e4be6a"/><polygon points="2,60 10,56.5 13,60 10,63.5" fill="#e4be6a"/><polygon points="118,60 110,56.5 107,60 110,63.5" fill="#e4be6a"/></g><g class="anim-spin-ccw"><circle cx="60" cy="60" r="41" fill="none" stroke="url(#${p}_gold)" stroke-width="1.8" stroke-dasharray="22 6 5 6"/><circle cx="60" cy="19" r="2.6" fill="#8be8ff"/><circle cx="60" cy="101" r="2.6" fill="#fff3c4"/></g>`,
      z1:`${defs}<g filter="url(#${p}_sh)"><path d="M51 24L49 15L55 19L60 12L65 19L71 15L69 24Z" fill="url(#${p}_gold)" stroke="#fff8dc" stroke-width="0.8"/><circle cx="60" cy="60" r="33" fill="url(#${p}_gold)"/></g>`,
      z2:`${defs}<clipPath id="${p}_clip"><circle cx="60" cy="60" r="29"/></clipPath><circle cx="60" cy="60" r="29" fill="url(#${p}_nebula)"/><g clip-path="url(#${p}_clip)"><polygon points="60,31 80,60 60,89 40,60" fill="url(#${p}_aurora)" opacity="0.26"/><circle cx="60" cy="60" r="23" fill="none" stroke="#e4be6a" stroke-width="0.9" opacity="0.55"/><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.85"/></g>`,
      z3:`${defs}<g filter="url(#${p}_sh)">${emb}</g><path class="anim-star-glint" d="M92 22L94.2 27.5L99.8 29.5L94.2 31.5L92 37L89.8 31.5L84.2 29.5L89.8 27.5Z" fill="#fff8dc"/><path class="anim-star-glint d2" d="M26 86L27.6 90L31.6 91.5L27.6 93L26 97L24.4 93L20.4 91.5L24.4 90Z" fill="#8be8ff"/>`,
    };
  }
  if(cfg.style==='prism'){
    return {
      z0:`${defs}<polygon points="60,4 72,30 100,20 90,48 116,60 90,72 100,100 72,90 60,116 48,90 20,100 30,72 4,60 30,48 20,20 48,30" fill="url(#${p}_aurora)" opacity="0.22"/><path d="M32 22L18 14L24 34Z" fill="url(#${p}_gold)"/><path d="M88 22L102 14L96 34Z" fill="url(#${p}_gold)"/><path d="M32 98L18 106L24 86Z" fill="url(#${p}_gold)"/><path d="M88 98L102 106L96 86Z" fill="url(#${p}_gold)"/>`,
      z1:`${defs}<g filter="url(#${p}_sh)"><polygon points="60,11 94,28 102,60 94,92 60,109 26,92 18,60 26,28" fill="url(#${p}_gold)"/></g>`,
      z2:`${defs}<clipPath id="${p}_clip"><polygon points="60,16 89,31 96,60 89,89 60,104 31,89 24,60 31,31"/></clipPath><polygon points="60,16 89,31 96,60 89,89 60,104 31,89 24,60 31,31" fill="url(#${p}_nebula)"/><g clip-path="url(#${p}_clip)"><polygon class="anim-prism-1" points="60,16 89,31 60,60 31,31" fill="${cfg.c1}" opacity="0.38"/><polygon class="anim-prism-2" points="89,31 96,60 89,89 60,60" fill="${cfg.c2}" opacity="0.48"/><polygon class="anim-prism-3" points="31,89 24,60 31,31 60,60" fill="${cfg.c3}" opacity="0.32"/><polygon points="60,104 89,89 60,60 31,89" fill="#fff3c4" opacity="0.24"/><polygon points="60,28 80,40 85,60 80,80 60,92 40,80 35,60 40,40" fill="none" stroke="#fff8dc" stroke-width="1" opacity="0.6"/><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.9"/></g>`,
      z3:`${defs}<g filter="url(#${p}_sh)">${emb}</g><circle class="anim-dust" cx="28" cy="40" r="2" fill="#fff8dc"/><circle class="anim-dust d2" cx="92" cy="78" r="2.2" fill="${cfg.c2}"/><circle class="anim-dust d3" cx="84" cy="24" r="1.8" fill="${cfg.c1}"/>`,
    };
  }
  if(cfg.style==='wings'){
    return {
      z0:`${defs}<g class="anim-wing-l" filter="url(#${p}_sh)"><path d="M30 52C14 42 6 30 4 24C13 29 23 34 34 42Z" fill="url(#${p}_gold)"/><path d="M28 62C13 57 5 50 2 44C12 48 21 50 31 55Z" fill="url(#${p}_gold)" opacity="0.92"/><path d="M32 72C19 71 11 67 8 62C17 63 24 65 33 66Z" fill="url(#${p}_gold)" opacity="0.8"/></g><g class="anim-wing-r" filter="url(#${p}_sh)"><path d="M90 52C106 42 114 30 116 24C107 29 97 34 86 42Z" fill="url(#${p}_gold)"/><path d="M92 62C107 57 115 50 118 44C108 48 99 50 89 55Z" fill="url(#${p}_gold)" opacity="0.92"/><path d="M88 72C101 71 109 67 112 62C103 63 96 65 87 66Z" fill="url(#${p}_gold)" opacity="0.8"/></g>`,
      z1:`${defs}<g filter="url(#${p}_sh)"><polygon points="60,10 71,32 95,28 86,52 104,64 84,78 78,100 60,112 42,100 36,78 16,64 34,52 25,28 49,32" fill="url(#${p}_gold)"/></g>`,
      z2:`${defs}<clipPath id="${p}_clip"><polygon points="60,16 69,35 89,32 82,53 97,64 80,76 75,95 60,106 45,95 40,76 23,64 38,53 31,32 51,35"/></clipPath><polygon points="60,16 69,35 89,32 82,53 97,64 80,76 75,95 60,106 45,95 40,76 23,64 38,53 31,32 51,35" fill="url(#${p}_nebula)"/><g clip-path="url(#${p}_clip)"><circle class="anim-holy-pulse" cx="60" cy="60" r="24" fill="${cfg.aura}" opacity="0.3" filter="url(#${p}_glow)"/><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.85"/></g>`,
      z3:`${defs}<g filter="url(#${p}_sh)">${emb}</g><path class="anim-star-glint" d="M60 13L62 18L67 20L62 22L60 27L58 22L53 20L58 18Z" fill="#fff8dc"/>`,
    };
  }
  return {
    z0:`${defs}<g class="anim-seal-ring"><circle cx="60" cy="60" r="52" fill="none" stroke="url(#${p}_silver)" stroke-width="2" stroke-dasharray="14 5 3 5"/><circle cx="60" cy="60" r="46" fill="none" stroke="${cfg.accent}" stroke-width="0.9" stroke-dasharray="3 6" opacity="0.7"/></g><polygon points="60,4 66,18 54,18" fill="url(#${p}_gold)"/><polygon points="60,116 66,102 54,102" fill="url(#${p}_gold)"/>`,
    z1:`${defs}<g filter="url(#${p}_sh)"><polygon points="60,14 100,32 95,82 60,106 25,82 20,32" fill="url(#${p}_gold)"/></g>`,
    z2:`${defs}<clipPath id="${p}_clip"><polygon points="60,19 95,35 90,79 60,100 30,79 25,35"/></clipPath><polygon points="60,19 95,35 90,79 60,100 30,79 25,35" fill="#100d1a"/><g clip-path="url(#${p}_clip)"><circle cx="60" cy="60" r="28" fill="none" stroke="#e4be6a" stroke-width="0.9" opacity="0.4"/><polygon points="60,26 86,74 34,74" fill="none" stroke="${cfg.accent}" stroke-width="1" opacity="0.45"/><polygon class="anim-liquid-gold" points="60,19 95,35 90,79 60,100 30,79 25,35" fill="none" stroke="#fff8dc" stroke-width="3" stroke-linecap="round" filter="url(#${p}_glow)"/><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.8"/></g>`,
    z3:`${defs}<g filter="url(#${p}_sh)">${emb}</g><path class="anim-star-glint" d="M88 30L90 34L94 35.5L90 37L88 41L86 37L82 35.5L86 34Z" fill="#fff8dc"/>`,
  };
}
/* goddess squad: holy-halo base + logo masked into gilt relief (4 layers, ids isolated per g0..g3) */
function goddessMedalLayers(p,cfg){
  const logoUrl=safe(nikkeAssetUrl(cfg.logo||'logo/nikke-squad-icons/icn_goddess.webp'));
  return {
    z0:`<defs>
      <radialGradient id="${p}_g0_aura" cx="50%" cy="50%" r="52%">
        <stop offset="0%" stop-color="#8be8ff" stop-opacity=".42"/>
        <stop offset="56%" stop-color="#e4be6a" stop-opacity=".2"/>
        <stop offset="100%" stop-color="#e4be6a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_g0_ring" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff8dc"/><stop offset="45%" stop-color="#e4be6a"/><stop offset="100%" stop-color="#8a5a14"/>
      </linearGradient>
      <radialGradient id="${p}_g0_disc" cx="50%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#2c3563"/><stop offset="60%" stop-color="#141830"/><stop offset="100%" stop-color="#090a14"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#${p}_g0_aura)" class="anim-holy-pulse"/>
    <g class="anim-spin-cw">
      <circle cx="60" cy="60" r="47" fill="none" stroke="url(#${p}_g0_ring)" stroke-width="1.6" stroke-dasharray="14 6 3 6"/>
      <circle cx="60" cy="60" r="43" fill="none" stroke="#fff3c4" stroke-width=".7" stroke-opacity=".45" stroke-dasharray="2 5"/>
      <path d="M60 9L62 14L60 17L58 14ZM60 111L62 106L60 103L58 106ZM9 60L14 62L17 60L14 58ZM111 60L106 62L103 60L106 58Z" fill="#fff0be"/>
    </g>
    <circle cx="60" cy="60" r="39" fill="url(#${p}_g0_disc)" stroke="url(#${p}_g0_ring)" stroke-width="2.4"/>`,
    z1:`<defs>
      <linearGradient id="${p}_g1_arc" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#b8f2ff"/><stop offset="50%" stop-color="#fff0be"/><stop offset="100%" stop-color="#cfa044"/>
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="34.5" fill="none" stroke="#fff3c4" stroke-width=".9" stroke-opacity=".38"/>
    <g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="31.5" fill="none" stroke="url(#${p}_g1_arc)" stroke-width="1.2" stroke-dasharray="22 10 4 10" stroke-opacity=".82"/>
    </g>`,
    z2:`<defs>
      <linearGradient id="${p}_g2_metal" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="28%" stop-color="#fff4cc"/>
        <stop offset="68%" stop-color="#e7be62"/>
        <stop offset="100%" stop-color="#a87420"/>
      </linearGradient>
      <filter id="${p}_g2_sh" x="-22%" y="-22%" width="144%" height="144%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#050712" flood-opacity=".88"/>
      </filter>
      <mask id="${p}_g2_mask_b" maskUnits="userSpaceOnUse" x="14" y="14" width="92" height="92">
        <image href="${logoUrl}" x="19" y="20.8" width="82" height="82" preserveAspectRatio="xMidYMid meet"/>
      </mask>
      <mask id="${p}_g2_mask" maskUnits="userSpaceOnUse" x="14" y="14" width="92" height="92">
        <image href="${logoUrl}" x="19" y="19" width="82" height="82" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <rect x="19" y="20.8" width="82" height="82" fill="#4f2f08" opacity=".9" mask="url(#${p}_g2_mask_b)"/>
    <g filter="url(#${p}_g2_sh)">
      <rect x="19" y="19" width="82" height="82" fill="url(#${p}_g2_metal)" mask="url(#${p}_g2_mask)"/>
    </g>`,
    z3:`<defs>
      <linearGradient id="${p}_g3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="44%" stop-color="#ffffff" stop-opacity=".75"/>
        <stop offset="56%" stop-color="#b8f2ff" stop-opacity=".35"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="${p}_g3_mask" maskUnits="userSpaceOnUse" x="14" y="14" width="92" height="92">
        <image href="${logoUrl}" x="19" y="19" width="82" height="82" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <g mask="url(#${p}_g3_mask)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="64" height="140" transform="rotate(24 60 60)" fill="url(#${p}_g3_sheen)"/>
      </g>
    </g>
    <path d="M23 27L24.8 31.2L29 33L24.8 34.8L23 39L21.2 34.8L17 33L21.2 31.2Z" fill="#fff7d1" class="anim-star-glint"/>
    <path d="M97 29L98.5 32.5L102 34L98.5 35.5L97 39L95.5 35.5L92 34L95.5 32.5Z" fill="#b8f2ff" class="anim-star-glint d2"/>
    <circle cx="34" cy="88" r="1.4" fill="#fff3c4" class="anim-dust"/>
    <circle cx="88" cy="84" r="1.2" fill="#8be8ff" class="anim-dust d2"/>
    <circle cx="60" cy="14" r="1.3" fill="#ffffff" class="anim-dust d3"/>`,
  };
}
/* old tales: moonlit platinum-crystal halo + logo masked into chased relief (ids isolated per o0..o3) */
function oldtalesMedalLayers(p,cfg){
  const logoUrl=safe(nikkeAssetUrl(cfg.logo||'logo/nikke-squad-icons/icn_oldtales.webp'));
  return {
    z0:`<defs>
      <radialGradient id="${p}_o0_aura" cx="50%" cy="50%" r="52%">
        <stop offset="0%" stop-color="#8be8ff" stop-opacity=".44"/>
        <stop offset="56%" stop-color="#a78bfa" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_o0_ring" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#b8dcff"/><stop offset="100%" stop-color="#5a6fb8"/>
      </linearGradient>
      <radialGradient id="${p}_o0_disc" cx="50%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#292659"/><stop offset="58%" stop-color="#131632"/><stop offset="100%" stop-color="#080915"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#${p}_o0_aura)" class="anim-holy-pulse"/>
    <g class="anim-spin-cw">
      <circle cx="60" cy="60" r="47" fill="none" stroke="url(#${p}_o0_ring)" stroke-width="1.5" stroke-dasharray="18 7 3 7"/>
      <circle cx="60" cy="60" r="43" fill="none" stroke="#d8f0ff" stroke-width=".7" stroke-opacity=".48" stroke-dasharray="2 5"/>
      <path d="M60 9L62.2 13.5L60 17L57.8 13.5ZM60 111L62.2 106.5L60 103L57.8 106.5ZM9 60L13.5 62.2L17 60L13.5 57.8ZM111 60L106.5 62.2L103 60L106.5 57.8Z" fill="#e6f5ff"/>
    </g>
    <circle cx="60" cy="60" r="39" fill="url(#${p}_o0_disc)" stroke="url(#${p}_o0_ring)" stroke-width="2.4"/>`,
    z1:`<defs>
      <linearGradient id="${p}_o1_arc" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#8be8ff"/><stop offset="100%" stop-color="#c4a6ff"/>
      </linearGradient>
      <linearGradient id="${p}_o1_glass" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".16"/>
        <stop offset="48%" stop-color="#8be8ff" stop-opacity=".04"/>
        <stop offset="100%" stop-color="#c4a6ff" stop-opacity=".14"/>
      </linearGradient>
      <clipPath id="${p}_o1_clip"><circle cx="60" cy="60" r="35"/></clipPath>
    </defs>
    <g clip-path="url(#${p}_o1_clip)">
      <polygon points="20,26 78,20 48,100 18,86" fill="url(#${p}_o1_glass)"/>
    </g>
    <circle cx="60" cy="60" r="34.5" fill="none" stroke="#d8f0ff" stroke-width=".9" stroke-opacity=".4"/>
    <g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="31.5" fill="none" stroke="url(#${p}_o1_arc)" stroke-width="1.15" stroke-dasharray="20 9 3 9" stroke-opacity=".82"/>
    </g>`,
    z2:`<defs>
      <linearGradient id="${p}_o2_metal" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="30%" stop-color="#eaf7ff"/>
        <stop offset="68%" stop-color="#9fd4ff"/>
        <stop offset="100%" stop-color="#8b82e6"/>
      </linearGradient>
      <filter id="${p}_o2_sh" x="-22%" y="-22%" width="144%" height="144%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#050718" flood-opacity=".9"/>
      </filter>
      <mask id="${p}_o2_mask_b" maskUnits="userSpaceOnUse" x="14" y="18" width="92" height="81.6">
        <image href="${logoUrl}" x="19" y="22.6" width="82" height="92" preserveAspectRatio="xMidYMin meet"/>
      </mask>
      <mask id="${p}_o2_mask" maskUnits="userSpaceOnUse" x="14" y="18" width="92" height="80">
        <image href="${logoUrl}" x="19" y="21" width="82" height="92" preserveAspectRatio="xMidYMin meet"/>
      </mask>
    </defs>
    <rect x="18" y="18" width="84" height="82" fill="#1d2552" opacity=".92" mask="url(#${p}_o2_mask_b)"/>
    <g filter="url(#${p}_o2_sh)">
      <rect x="18" y="18" width="84" height="82" fill="url(#${p}_o2_metal)" mask="url(#${p}_o2_mask)"/>
    </g>`,
    z3:`<defs>
      <linearGradient id="${p}_o3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="44%" stop-color="#ffffff" stop-opacity=".8"/>
        <stop offset="56%" stop-color="#c8b6ff" stop-opacity=".4"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="${p}_o3_mask" maskUnits="userSpaceOnUse" x="14" y="18" width="92" height="80">
        <image href="${logoUrl}" x="19" y="21" width="82" height="92" preserveAspectRatio="xMidYMin meet"/>
      </mask>
    </defs>
    <g mask="url(#${p}_o3_mask)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="64" height="140" transform="rotate(24 60 60)" fill="url(#${p}_o3_sheen)"/>
      </g>
    </g>
    <path d="M22 30L23.8 34.2L28 36L23.8 37.8L22 42L20.2 37.8L16 36L20.2 34.2Z" fill="#eaf8ff" class="anim-star-glint"/>
    <path d="M98 31L99.5 34.5L103 36L99.5 37.5L98 41L96.5 37.5L93 36L96.5 34.5Z" fill="#d8beff" class="anim-star-glint d2"/>
    <circle cx="35" cy="87" r="1.4" fill="#b8f2ff" class="anim-dust"/>
    <circle cx="86" cy="85" r="1.2" fill="#e0c8ff" class="anim-dust d2"/>
    <circle cx="60" cy="14" r="1.3" fill="#ffffff" class="anim-dust d3"/>`,
  };
}
function getMedalLayerSVGs(m,p){
  const pal=MDL_PAL[m.unlocked?Math.min(Math.max(m.grade,1),4):0];
  if(m.shelf==='hidden'){
    const htid=String(m.id||'').replace(/^hidden:/,'');
    const hMeta=MDL_HIDDEN_META[htid];
    if(hMeta&&hMeta.style==='goddess')return goddessMedalLayers(p,hMeta);
    if(hMeta&&hMeta.style==='oldtales')return oldtalesMedalLayers(p,hMeta);
    if(hMeta&&hMeta.style==='weissritter'){
      const logoUrl=safe(nikkeAssetUrl(hMeta.logo||'logo/nikke-squad-icons/icn_weissritter.webp'));
      const star8='60,8 75,24 97,23 96,45 112,60 96,75 97,97 75,96 60,112 45,96 23,97 24,75 8,60 24,45 23,23 45,24';
      return {
        z0:`<defs>
      <radialGradient id="${p}_w0_aura" cx="50%" cy="50%" r="54%">
        <stop offset="0%" stop-color="#ff4d6d" stop-opacity=".42"/>
        <stop offset="50%" stop-color="#f5c96b" stop-opacity=".24"/>
        <stop offset="100%" stop-color="#f5c96b" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_w0_star" x1="12%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="32%" stop-color="#fff0be"/>
        <stop offset="68%" stop-color="#e4b44e"/>
        <stop offset="100%" stop-color="#7c4b10"/>
      </linearGradient>
      <linearGradient id="${p}_w0_ring" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fffaf0"/><stop offset="48%" stop-color="#e8c26c"/><stop offset="100%" stop-color="#8a5612"/>
      </linearGradient>
      <radialGradient id="${p}_w0_disc" cx="50%" cy="34%" r="68%">
        <stop offset="0%" stop-color="#4d1428"/><stop offset="58%" stop-color="#1f0a16"/><stop offset="100%" stop-color="#0b050b"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="57" fill="url(#${p}_w0_aura)" class="anim-holy-pulse"/>
    <g class="anim-spin-cw">
      <polygon points="${star8}" fill="url(#${p}_w0_star)" fill-opacity=".26" stroke="url(#${p}_w0_ring)" stroke-width="1.35" stroke-linejoin="round"/>
    </g>
    <circle cx="60" cy="60" r="41" fill="url(#${p}_w0_disc)" stroke="url(#${p}_w0_ring)" stroke-width="2.5"/>`,
        z1:`<defs>
      <radialGradient id="${p}_w1_velvet" cx="50%" cy="38%" r="66%">
        <stop offset="0%" stop-color="#7d1832"/>
        <stop offset="56%" stop-color="#300918"/>
        <stop offset="100%" stop-color="#11050d"/>
      </radialGradient>
      <radialGradient id="${p}_w1_ruby" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ff6b81" stop-opacity=".55"/>
        <stop offset="60%" stop-color="#e4be6a" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#e4be6a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_w1_goldflow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#ffe799"/><stop offset="100%" stop-color="#ff8fa3"/>
      </linearGradient>
      <linearGradient id="${p}_w1_arc" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#f3d284"/><stop offset="100%" stop-color="#c83248"/>
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="36.5" fill="url(#${p}_w1_velvet)" stroke="#fff0c2" stroke-width=".85" stroke-opacity=".42"/>
    <circle cx="59" cy="54" r="20" fill="url(#${p}_w1_ruby)" class="anim-holy-pulse"/>
    <circle cx="60" cy="60" r="38.2" fill="none" stroke="#fff0be" stroke-width=".75" stroke-opacity=".22"/>
    <circle cx="60" cy="60" r="38.2" pathLength="240" fill="none" stroke="url(#${p}_w1_goldflow)" stroke-width="2.2" stroke-linecap="round" class="anim-liquid-gold"/>
    <g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="32.5" fill="none" stroke="url(#${p}_w1_arc)" stroke-width="1.05" stroke-dasharray="18 10 3 10" stroke-opacity=".76"/>
    </g>`,
        z2:`<defs>
      <linearGradient id="${p}_w2_metal" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="28%" stop-color="#fff8e0"/>
        <stop offset="68%" stop-color="#ebd08a"/>
        <stop offset="100%" stop-color="#b8832c"/>
      </linearGradient>
      <filter id="${p}_w2_sh" x="-24%" y="-24%" width="148%" height="148%">
        <feDropShadow dx="0" dy="2.6" stdDeviation="2.2" flood-color="#090308" flood-opacity=".92"/>
      </filter>
      <mask id="${p}_w2_mb" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="15" y="15.8" width="90" height="90" preserveAspectRatio="xMidYMid meet"/>
      </mask>
      <mask id="${p}_w2_m" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="15" y="14" width="90" height="90" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <rect x="14" y="15" width="92" height="92" fill="#3d140c" opacity=".92" mask="url(#${p}_w2_mb)"/>
    <g filter="url(#${p}_w2_sh)">
      <rect x="14" y="13" width="92" height="92" fill="url(#${p}_w2_metal)" mask="url(#${p}_w2_m)"/>
    </g>`,
        z3:`<defs>
      <linearGradient id="${p}_w3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="44%" stop-color="#ffffff" stop-opacity=".82"/>
        <stop offset="56%" stop-color="#ffd978" stop-opacity=".42"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="${p}_w3_mask" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="15" y="14" width="90" height="90" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <g mask="url(#${p}_w3_mask)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="64" height="140" transform="rotate(24 60 60)" fill="url(#${p}_w3_sheen)"/>
      </g>
    </g>
    <path d="M23 23L25 27.6L29.6 29.6L25 31.6L23 36.2L21 31.6L16.4 29.6L21 27.6Z" fill="#fff8d6" class="anim-star-glint"/>
    <path d="M97 25L98.6 28.8L102.4 30.4L98.6 32L97 35.8L95.4 32L91.6 30.4L95.4 28.8Z" fill="#ffd6e0" class="anim-star-glint d2"/>
    <circle cx="29" cy="87" r="1.4" fill="#fff2b8" class="anim-dust"/>
    <circle cx="91" cy="85" r="1.3" fill="#ff9eb5" class="anim-dust d2"/>
    <circle cx="60" cy="11" r="1.4" fill="#ffffff" class="anim-dust d3"/>`,
      };
    }
    if(hMeta&&hMeta.style==='burst_relic'){
      const logoUrl=safe(nikkeAssetUrl(hMeta.logo||''));
      const [ix,iy,iw,ih]=hMeta.imgBox||[17,17,86,86];
      const P=hMeta.pal;
      let outerFrame='',innerDecor='';
      if(hMeta.frame==='flame'){
        outerFrame=`<g class="anim-spin-cw">
      <circle cx="60" cy="60" r="47" fill="none" stroke="url(#${p}_r0_ring)" stroke-width="1.6" stroke-dasharray="12 5 3 5"/>
      <path d="M60 8L62.5 15H57.5ZM60 112L62.5 105H57.5ZM8 60L15 62.5V57.5ZM112 60L105 62.5V57.5ZM23 23L29 26.5L26.5 29ZM97 97L91 93.5L93.5 91ZM97 23L93.5 29L91 26.5ZM23 97L26.5 91L29 93.5Z" fill="${P.s1}" opacity=".9"/>
    </g>
    <circle cx="60" cy="60" r="39" fill="url(#${p}_r0_disc)" stroke="url(#${p}_r0_ring)" stroke-width="2.4"/>`;
        innerDecor=`<circle cx="60" cy="60" r="34" fill="none" stroke="${P.ringHi}" stroke-width=".85" stroke-opacity=".38"/>
    <g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="30.5" fill="none" stroke="${P.aura1}" stroke-width="1.2" stroke-dasharray="18 8 4 8" stroke-opacity=".78"/>
    </g>`;
      }else if(hMeta.frame==='star_octa'){
        const oct='60,13 93,27 107,60 93,93 60,107 27,93 13,60 27,27';
        const octIn='60,21 87,33 99,60 87,87 60,99 33,87 21,60 33,33';
        outerFrame=`<polygon points="${oct}" fill="url(#${p}_r0_disc)" stroke="url(#${p}_r0_ring)" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="${octIn}" fill="none" stroke="${P.ringHi}" stroke-width=".9" stroke-opacity=".42"/>`;
        innerDecor=`<g class="anim-spin-cw">
      <circle cx="60" cy="60" r="35" fill="none" stroke="${P.aura2}" stroke-width="1.15" stroke-dasharray="14 9 3 9" stroke-opacity=".75"/>
    </g>
    <circle cx="60" cy="60" r="30" fill="none" stroke="${P.s1}" stroke-width=".9" stroke-opacity=".45"/>`;
      }else if(hMeta.frame==='tactical'){
        const hex='60,13 100,34 96,84 60,106 24,84 20,34';
        const hexIn='60,21 92,38 89,80 60,98 31,80 28,38';
        outerFrame=`<polygon points="${hex}" fill="url(#${p}_r0_disc)" stroke="url(#${p}_r0_ring)" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="${hexIn}" fill="none" stroke="${P.aura1}" stroke-width=".9" stroke-opacity=".45" stroke-dasharray="6 4"/>`;
        innerDecor=`<g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="35" fill="none" stroke="${P.aura1}" stroke-width="1.1" stroke-dasharray="16 10 2 10" stroke-opacity=".8"/>
      <path d="M60 21V26M60 94V99M21 60H26M94 60H99" stroke="${P.s1}" stroke-width="1.6" stroke-linecap="round"/>
    </g>`;
      }else{
        outerFrame=`<g class="anim-spin-cw">
      <circle cx="60" cy="60" r="47" fill="none" stroke="url(#${p}_r0_ring)" stroke-width="1.45" stroke-dasharray="22 8 3 8"/>
      <circle cx="60" cy="60" r="43" fill="none" stroke="${P.ringHi}" stroke-width=".7" stroke-opacity=".42" stroke-dasharray="2 5"/>
      <path d="M60 9L62.2 14L60 17.5L57.8 14ZM60 111L62.2 106L60 102.5L57.8 106ZM9 60L14 62.2L17.5 60L14 57.8ZM111 60L106 62.2L102.5 60L106 57.8Z" fill="${P.s1}"/>
    </g>
    <circle cx="60" cy="60" r="39" fill="url(#${p}_r0_disc)" stroke="url(#${p}_r0_ring)" stroke-width="2.3"/>`;
        innerDecor=`<circle cx="60" cy="60" r="34.5" fill="none" stroke="${P.ringHi}" stroke-width=".85" stroke-opacity=".35"/>
    <g class="anim-spin-ccw">
      <circle cx="60" cy="60" r="31" fill="none" stroke="${P.aura1}" stroke-width="1.15" stroke-dasharray="18 9 3 9" stroke-opacity=".75"/>
    </g>`;
      }
      return {
        z0:`<defs>
      <radialGradient id="${p}_r0_aura" cx="50%" cy="50%" r="54%">
        <stop offset="0%" stop-color="${P.aura1}" stop-opacity=".42"/>
        <stop offset="58%" stop-color="${P.aura2}" stop-opacity=".2"/>
        <stop offset="100%" stop-color="${P.aura2}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_r0_ring" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${P.ringHi}"/><stop offset="48%" stop-color="${P.ringMid}"/><stop offset="100%" stop-color="${P.ringLo}"/>
      </linearGradient>
      <radialGradient id="${p}_r0_disc" cx="50%" cy="32%" r="68%">
        <stop offset="0%" stop-color="${P.discTop}"/><stop offset="60%" stop-color="${P.discMid}"/><stop offset="100%" stop-color="${P.discBot}"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#${p}_r0_aura)" class="anim-holy-pulse"/>
    ${outerFrame}`,
        z1:`${innerDecor}`,
        z2:`<defs>
      <linearGradient id="${p}_r2_metal" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="${P.m0}"/>
        <stop offset="28%" stop-color="${P.m1}"/>
        <stop offset="68%" stop-color="${P.m2}"/>
        <stop offset="100%" stop-color="${P.m3}"/>
      </linearGradient>
      <filter id="${p}_r2_sh" x="-24%" y="-24%" width="148%" height="148%">
        <feDropShadow dx="0" dy="2.4" stdDeviation="2.2" flood-color="#05040d" flood-opacity=".9"/>
      </filter>
      <mask id="${p}_r2_mask_b" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="${ix}" y="${iy+1.6}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid meet"/>
      </mask>
      <mask id="${p}_r2_mask" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <rect x="${ix}" y="${iy+1.6}" width="${iw}" height="${ih}" fill="${P.bevel}" opacity=".9" mask="url(#${p}_r2_mask_b)"/>
    <g filter="url(#${p}_r2_sh)">
      <rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="url(#${p}_r2_metal)" mask="url(#${p}_r2_mask)"/>
    </g>`,
        z3:`<defs>
      <linearGradient id="${p}_r3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="44%" stop-color="#ffffff" stop-opacity=".78"/>
        <stop offset="56%" stop-color="${P.sheen}" stop-opacity=".38"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="${p}_r3_mask" maskUnits="userSpaceOnUse" x="10" y="10" width="100" height="100">
        <image href="${logoUrl}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid meet"/>
      </mask>
    </defs>
    <g mask="url(#${p}_r3_mask)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="64" height="140" transform="rotate(24 60 60)" fill="url(#${p}_r3_sheen)"/>
      </g>
    </g>
    <path d="M23 28L24.8 32.2L29 34L24.8 35.8L23 40L21.2 35.8L17 34L21.2 32.2Z" fill="${P.s1}" class="anim-star-glint"/>
    <path d="M97 30L98.5 33.5L102 35L98.5 36.5L97 40L95.5 36.5L92 35L95.5 33.5Z" fill="${P.s2}" class="anim-star-glint d2"/>
    <circle cx="33" cy="88" r="1.4" fill="${P.s1}" class="anim-dust"/>
    <circle cx="88" cy="85" r="1.2" fill="${P.s2}" class="anim-dust d2"/>`,
      };
    }
    if(hMeta&&hMeta.style==='disco_idol'){
      const oct='60,12 94,28 102,60 94,92 60,108 26,92 18,60 26,28';
      const octIn='60,19 88,33 95,60 88,87 60,101 32,87 25,60 32,33';
      return {
        z0:`<defs>
      <radialGradient id="${p}_d0_aura" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#ff7ac8" stop-opacity=".44"/>
        <stop offset="55%" stop-color="#7ce8ff" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#7ce8ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_d0_rim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff8e0"/><stop offset="35%" stop-color="#ff94d2"/><stop offset="70%" stop-color="#8be8ff"/><stop offset="100%" stop-color="#c07bff"/>
      </linearGradient>
      <radialGradient id="${p}_d0_bg" cx="50%" cy="34%" r="68%">
        <stop offset="0%" stop-color="#3c2263"/><stop offset="58%" stop-color="#191133"/><stop offset="100%" stop-color="#0b0718"/>
      </radialGradient>
      <clipPath id="${p}_d0_clip"><polygon points="${octIn}"/></clipPath>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#${p}_d0_aura)" class="anim-holy-pulse"/>
    <polygon points="${oct}" fill="url(#${p}_d0_bg)" stroke="url(#${p}_d0_rim)" stroke-width="2.6" stroke-linejoin="round"/>
    <g clip-path="url(#${p}_d0_clip)" class="anim-holy-pulse">
      <polygon points="22,18 46,18 96,102 72,102" fill="#ff7ac8" opacity=".16"/>
      <polygon points="74,18 98,18 48,102 24,102" fill="#7ce8ff" opacity=".15"/>
    </g>`,
        z1:`<polygon points="${octIn}" fill="none" stroke="#fff0d6" stroke-width=".95" stroke-opacity=".46"/>
    <g class="anim-spin-cw">
      <circle cx="54" cy="54" r="30" fill="none" stroke="#ff94d2" stroke-width="1" stroke-dasharray="10 8 2 8" stroke-opacity=".62"/>
    </g>
    <line x1="54" y1="20" x2="54" y2="34" stroke="#fff0be" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="54" cy="34" r="2.2" fill="#fff3c4"/>`,
        z2:`<defs>
      <radialGradient id="${p}_d2_sphere" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="32%" stop-color="#dff4ff"/>
        <stop offset="68%" stop-color="#9e87d6"/>
        <stop offset="100%" stop-color="#3a2868"/>
      </radialGradient>
      <linearGradient id="${p}_d2_mic" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#fff0be"/><stop offset="100%" stop-color="#d49635"/>
      </linearGradient>
      <clipPath id="${p}_d2_ball"><circle cx="54" cy="54" r="19.5"/></clipPath>
      <filter id="${p}_d2_sh" x="-22%" y="-22%" width="144%" height="144%">
        <feDropShadow dx="0" dy="2.4" stdDeviation="2" flood-color="#070414" flood-opacity=".86"/>
      </filter>
    </defs>
    <g filter="url(#${p}_d2_sh)">
      <circle cx="54" cy="54" r="19.5" fill="url(#${p}_d2_sphere)" stroke="#fff6e0" stroke-width="1.1"/>
      <g clip-path="url(#${p}_d2_ball)">
        <g fill="none" stroke="#251647" stroke-width=".95" stroke-opacity=".48">
          <line x1="34" y1="42" x2="74" y2="42"/><line x1="34" y1="50" x2="74" y2="50"/>
          <line x1="34" y1="58" x2="74" y2="58"/><line x1="34" y1="66" x2="74" y2="66"/>
          <ellipse cx="54" cy="54" rx="6.5" ry="20"/><ellipse cx="54" cy="54" rx="13.5" ry="20"/>
          <line x1="54" y1="34" x2="54" y2="74"/>
        </g>
        <rect x="42" y="42.5" width="5.8" height="7" fill="#ffffff" class="anim-prism-1"/>
        <rect x="54.5" y="42.5" width="5.8" height="7" fill="#ff85c8" class="anim-prism-2"/>
        <rect x="48" y="50.5" width="5.8" height="7" fill="#8be8ff" class="anim-prism-3"/>
        <rect x="61" y="50.5" width="5.8" height="7" fill="#ffe07d" class="anim-prism-1"/>
        <rect x="41.5" y="58.5" width="6" height="7" fill="#ff94d2" class="anim-prism-2"/>
        <rect x="54.5" y="58.5" width="5.8" height="7" fill="#ffffff" class="anim-prism-3"/>
        <rect x="48" y="35.5" width="5.8" height="6.5" fill="#fff4c4" class="anim-prism-2"/>
      </g>
    </g>
    <g transform="translate(75 72) rotate(28)" filter="url(#${p}_d2_sh)">
      <path d="M-6.2 -13C-6.2 -17.5 6.2 -17.5 6.2 -13V-1C6.2 2.4 3.4 4.2 2.9 4.5L2.1 17.5C2.1 19 -2.1 19 -2.1 17.5L-2.9 4.5C-3.4 4.2 -6.2 2.4 -6.2 -1Z" fill="#170d2e" stroke="#170d2e" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="-5.8" y="-15.5" width="11.6" height="17.5" rx="5.8" fill="url(#${p}_d2_mic)" stroke="#fffaf0" stroke-width=".9"/>
      <path d="M-4.6 -10H4.6M-5 -6.5H5M-4.4 -3H4.4" stroke="#5a2e5c" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-3.2 2H3.2L2.1 17.2C2 18.4 -2 18.4 -2.1 17.2Z" fill="url(#${p}_d2_mic)" stroke="#fff4d6" stroke-width=".75" stroke-linejoin="round"/>
      <circle cx="0" cy="8.5" r="1.4" fill="#ff6ec4"/>
    </g>`,
        z3:`<defs>
      <linearGradient id="${p}_d3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity=".68"/>
        <stop offset="56%" stop-color="#ff94d2" stop-opacity=".32"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${p}_d3_clip"><polygon points="${oct}"/></clipPath>
    </defs>
    <g clip-path="url(#${p}_d3_clip)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="60" height="140" transform="rotate(24 60 60)" fill="url(#${p}_d3_sheen)"/>
      </g>
    </g>
    <path d="M44 41L46 45.8L50.8 47.8L46 49.8L44 54.6L42 49.8L37.2 47.8L42 45.8Z" fill="#ffffff" class="anim-star-glint"/>
    <path d="M84 35L85.8 39L89.8 40.8L85.8 42.6L84 46.6L82.2 42.6L78.2 40.8L82.2 39Z" fill="#8be8ff" class="anim-star-glint d2"/>
    <circle cx="31" cy="76" r="1.5" fill="#ff85c8" class="anim-dust"/>
    <circle cx="89" cy="64" r="1.3" fill="#ffe382" class="anim-dust d2"/>
    <circle cx="64" cy="24" r="1.3" fill="#8be8ff" class="anim-dust d3"/>`,
      };
    }
    return getHiddenMedalLayers(m,p,pal);
  }
  const defs=medalCommonDefs(p,pal);
  const iconImg=m.icon?`<image href="${safe(m.icon)}" x="35" y="35" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`:`<text x="60" y="68" text-anchor="middle" font-size="28" font-weight="800" fill="${pal.hi}" font-family="Georgia,serif">★</text>`;
  if(m.shelf==='element'){
    const [e1,e2,e3]=MDL_ELEM_PAL[m.hue]||['#7ce3ff','#1c78c8','#0e2c59'];
    return {
      z0:'',
      z1:`${defs}<g filter="url(#${p}_sh)"><circle cx="60" cy="17" r="5" fill="none" stroke="url(#${p}_gold)" stroke-width="3"/><polygon points="60,22 89,34 100,63 87,91 60,103 33,91 20,63 31,34" fill="url(#${p}_gold)"/></g>`,
      z2:`${defs}<radialGradient id="${p}_el" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="${e1}"/><stop offset="60%" stop-color="${e2}"/><stop offset="100%" stop-color="${e3}"/></radialGradient><clipPath id="${p}_clip"><polygon points="60,28 84,38 93,63 82,86 60,96 38,86 27,63 36,38"/></clipPath><polygon points="60,28 84,38 93,63 82,86 60,96 38,86 27,63 36,38" fill="url(#${p}_el)"/><g clip-path="url(#${p}_clip)"><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.75"/></g>`,
      z3:`${defs}<g filter="url(#${p}_sh)"><image href="${safe(m.icon||'')}" x="36" y="38" width="48" height="48" preserveAspectRatio="xMidYMid meet"/></g>`,
    };
  }
  if(m.shelf==='role'){
    const ribHue=MDL_HUE[m.hue]||'#28427a';
    const roleImg=m.icon?`<image href="${safe(m.icon)}" x="44" y="58" width="32" height="32" preserveAspectRatio="xMidYMid meet"/>`:'';
    return {
      z0:`${defs}<rect x="44" y="12" width="32" height="40" rx="2" fill="${ribHue}" stroke="${pal.rim}" stroke-width="1.6"/><rect x="55" y="12" width="10" height="40" fill="#e2eeff" opacity="0.85"/>`,
      z1:`${defs}<g filter="url(#${p}_sh)"><circle cx="60" cy="74" r="30" fill="url(#${p}_gold)" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="7 3.5"/></g>`,
      z2:`${defs}<clipPath id="${p}_clip"><circle cx="60" cy="74" r="22"/></clipPath><circle cx="60" cy="74" r="22" fill="${pal.enamel}" stroke="url(#${p}_gold)" stroke-width="2"/><g clip-path="url(#${p}_clip)"><rect class="m-glint-sweep" x="20" y="34" width="80" height="80" fill="url(#${p}_glint)" opacity="0.7"/></g>`,
      z3:`${defs}<g filter="url(#${p}_sh)">${roleImg}</g>`,
    };
  }
  if(m.shelf==='burst'){
    return {
      z0:`${defs}<g filter="url(#${p}_sh)"><circle cx="60" cy="60" r="46" fill="url(#${p}_gold)"/></g><circle cx="60" cy="60" r="46" fill="none" stroke="${pal.rim}" stroke-width="1.4"/><circle cx="60" cy="60" r="44" fill="none" stroke="#fff8dc" stroke-width="1.6" stroke-dasharray="2.2 3.4" opacity="0.85"/><circle cx="60" cy="60" r="40.5" fill="none" stroke="${pal.rim}" stroke-width="1" opacity="0.62"/><polygon points="60,9 65.5,17.5 54.5,17.5" fill="url(#${p}_gold)"/><polygon points="60,111 65.5,102.5 54.5,102.5" fill="url(#${p}_gold)"/><polygon points="9,60 17.5,54.5 17.5,65.5" fill="url(#${p}_gold)"/><polygon points="111,60 102.5,54.5 102.5,65.5" fill="url(#${p}_gold)"/>`,
      z1:`${defs}<g filter="url(#${p}_sh)"><circle cx="60" cy="60" r="36" fill="#182233"/><circle cx="60" cy="60" r="36" fill="none" stroke="url(#${p}_gold)" stroke-width="2.6"/><circle cx="60" cy="60" r="31.5" fill="none" stroke="${pal.rim}" stroke-width="0.9" opacity="0.7"/></g>`,
      z2:`${defs}<circle cx="60" cy="60" r="30" fill="#10131f"/><circle cx="60" cy="60" r="30" fill="none" stroke="${pal.mid}" stroke-width="0.9" opacity="0.55"/><g filter="url(#${p}_sh)">${iconImg}</g>`,
      z3:`${defs}<clipPath id="${p}_coinclip"><circle cx="60" cy="60" r="36"/></clipPath><g clip-path="url(#${p}_coinclip)"><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.75"/></g>`,
    };
  }
if(m.shelf==='corp'){
    const grade=m.unlocked?Math.min(Math.max(m.grade||1,1),3):0;
    const pal=MDL_PAL[grade];
    const corpCode=String(m.id||'').replace(/^corp:/,'').toUpperCase();
    const [enTop,enBot,enAcc]=grade===3?(MDL_CORP_ENAMEL[corpCode]||MDL_CORP_ENAMEL.ILLUSTRATION):[pal.enamel,'#0c0a14',pal.rim];
    const stars=grade>0?'★'.repeat(grade):'·';
    const bowl='M30 29H90V50C90 71 76 84 60 84C44 84 30 71 30 50Z';
    const cupClip=`<path d="${bowl}"/><rect x="27" y="24" width="66" height="7.5" rx="3.75"/><path d="M52 83H68L70 97H50Z"/><rect x="37" y="96" width="46" height="6.5" rx="2"/><rect x="29" y="101.5" width="62" height="12.5" rx="3"/>${grade===3?'<path d="M48 22L45 12.5L53.5 16.5L60 9.5L66.5 16.5L75 12.5L72 22Z"/>':''}`;

    // Tier 2 (Silver): 3-leaf laurel branches; Tier 3 (Gold): 5-leaf full royal laurel wreath
    let laurel='';
    if(grade===2){
      const halfL=`<path d="M48 94Q26 88 20 68" fill="none" stroke="url(#${p}_c0_laurel)" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="38" cy="90" rx="5.2" ry="2.3" transform="rotate(-18 38 90)"/>
      <ellipse cx="29" cy="83" rx="5.4" ry="2.4" transform="rotate(-42 29 83)"/>
      <ellipse cx="22" cy="73" rx="5.1" ry="2.3" transform="rotate(-65 22 73)"/>`;
      laurel=`<g fill="url(#${p}_c0_laurel)" stroke="${pal.lo}" stroke-width=".55" opacity=".92">${halfL}<g transform="translate(120 0) scale(-1 1)">${halfL}</g></g>`;
    }else if(grade===3){
      const halfL=`<path d="M48 95Q22 87 18 56" fill="none" stroke="url(#${p}_c0_laurel)" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="39" cy="91" rx="5.5" ry="2.4" transform="rotate(-16 39 91)"/>
      <ellipse cx="30" cy="84" rx="5.7" ry="2.5" transform="rotate(-38 30 84)"/>
      <ellipse cx="23" cy="75" rx="5.7" ry="2.5" transform="rotate(-60 23 75)"/>
      <ellipse cx="19" cy="65" rx="5.4" ry="2.4" transform="rotate(-78 19 65)"/>
      <ellipse cx="20" cy="55" rx="4.7" ry="2.1" transform="rotate(-94 20 55)"/>`;
      laurel=`<g fill="url(#${p}_c0_laurel)" stroke="${pal.lo}" stroke-width=".55">${halfL}<g transform="translate(120 0) scale(-1 1)">${halfL}</g></g>`;
    }

    const crown=grade===3?`<g>
      <path d="M48 22.5L45 12.5L53.5 16.5L60 9.5L66.5 16.5L75 12.5L72 22.5Z" fill="url(#${p}_c1_metal)" stroke="${pal.lo}" stroke-width=".9" stroke-linejoin="round"/>
      <circle cx="60" cy="9.5" r="1.9" fill="#fff9d6"/>
      <circle cx="45" cy="12.5" r="1.4" fill="#fff3c4"/>
      <circle cx="75" cy="12.5" r="1.4" fill="#fff3c4"/>
      <polygon points="60,14.8 62.2,17.8 60,20.6 57.8,17.8" fill="${enAcc}" stroke="#fff8dc" stroke-width=".5"/>
    </g>`:'';

    const hasIcon=Boolean(m.icon);
    const iconUrl=hasIcon?safe(m.icon):'';
    const embDefs=hasIcon
      ?`<mask id="${p}_c2_mb" maskUnits="userSpaceOnUse" x="38" y="32" width="44" height="44"><image href="${iconUrl}" x="45" y="40.3" width="30" height="30" preserveAspectRatio="xMidYMid meet"/></mask>
      <mask id="${p}_c2_m" maskUnits="userSpaceOnUse" x="38" y="32" width="44" height="44"><image href="${iconUrl}" x="45" y="39" width="30" height="30" preserveAspectRatio="xMidYMid meet"/></mask>`
      :'';
    const embBody=hasIcon
      ?`<rect x="44" y="39" width="32" height="33" fill="#0d0812" opacity=".78" mask="url(#${p}_c2_mb)"/>
      <g filter="url(#${p}_c2_sh)"><rect x="44" y="38" width="32" height="32" fill="url(#${p}_c2_emb)" mask="url(#${p}_c2_m)"/></g>`
      :`<g transform="translate(0 1.2)" opacity=".72">
        <path d="M49 42H71L74 45V63L71 66H49L46 63V45Z" fill="none" stroke="#0d0812" stroke-width="2.7" stroke-linejoin="round"/>
        <path d="M50 62.5L56 54L60.8 59.2L65 55.2L70 62.5Z" fill="#0d0812"/>
        <path d="M65.2 45.2L66.5 48.3L69.6 49.6L66.5 50.9L65.2 54L63.9 50.9L60.8 49.6L63.9 48.3Z" fill="#0d0812"/>
      </g>
      <g filter="url(#${p}_c2_sh)">
        <path d="M49 42H71L74 45V63L71 66H49L46 63V45Z" fill="none" stroke="url(#${p}_c2_emb)" stroke-width="2.7" stroke-linejoin="round"/>
        <path d="M50 62.5L56 54L60.8 59.2L65 55.2L70 62.5Z" fill="url(#${p}_c2_emb)"/>
        <path d="M65.2 45.2L66.5 48.3L69.6 49.6L66.5 50.9L65.2 54L63.9 50.9L60.8 49.6L63.9 48.3Z" fill="url(#${p}_c2_emb)"/>
      </g>`;

    const aura=grade===3?`<circle cx="60" cy="58" r="54" fill="url(#${p}_c0_aura)" class="anim-holy-pulse"/>`:'';
    const sparkles=grade===3?`
    <path d="M24 23L25.8 27.2L30 29L25.8 30.8L24 35L22.2 30.8L18 29L22.2 27.2Z" fill="#fff7d1" class="anim-star-glint"/>
    <path d="M97 30L98.5 33.5L102 35L98.5 36.5L97 40L95.5 36.5L92 35L95.5 33.5Z" fill="${enAcc}" class="anim-star-glint d2"/>
    <circle cx="28" cy="84" r="1.3" fill="#fff3c4" class="anim-dust"/>
    <circle cx="92" cy="82" r="1.2" fill="${enAcc}" class="anim-dust d2"/>`:'';

    return {
      z0:`<defs>
      <radialGradient id="${p}_c0_aura" cx="50%" cy="48%" r="54%">
        <stop offset="0%" stop-color="${enAcc}" stop-opacity=".38"/>
        <stop offset="56%" stop-color="#e4be6a" stop-opacity=".18"/>
        <stop offset="100%" stop-color="#e4be6a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}_c0_metal" x1="12%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stop-color="${pal.hi}"/><stop offset="38%" stop-color="${pal.mid}"/><stop offset="76%" stop-color="${pal.lo}"/><stop offset="100%" stop-color="${pal.rim}"/>
      </linearGradient>
      <linearGradient id="${p}_c0_rim" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${pal.lo}"/><stop offset="32%" stop-color="${pal.hi}"/><stop offset="68%" stop-color="${pal.mid}"/><stop offset="100%" stop-color="${pal.lo}"/>
      </linearGradient>
      <linearGradient id="${p}_c0_laurel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.hi}"/><stop offset="55%" stop-color="${pal.mid}"/><stop offset="100%" stop-color="${pal.lo}"/>
      </linearGradient>
    </defs>
    ${aura}
    ${laurel}
    <path d="M31 35C12 35 12 58 26 65C30 67 34 66 36 63M89 35C108 35 108 58 94 65C90 67 86 66 84 63" fill="none" stroke="url(#${p}_c0_metal)" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M30 35C15 36 15 56 26 63M90 35C105 36 105 56 94 63" fill="none" stroke="${pal.hi}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
    <path d="M51 82H69L66 89H54Z" fill="url(#${p}_c0_rim)" stroke="${pal.lo}" stroke-width=".8"/>
    <path d="M54 88H66L70 97H50Z" fill="url(#${p}_c0_metal)" stroke="${pal.lo}" stroke-width=".8"/>
    <rect x="37" y="96" width="46" height="6.5" rx="2" fill="url(#${p}_c0_rim)" stroke="${pal.lo}" stroke-width=".8"/>
    <rect x="29" y="101.5" width="62" height="12.5" rx="3" fill="url(#${p}_c0_metal)" stroke="${pal.lo}" stroke-width=".9"/>
    <rect x="40" y="104.2" width="40" height="7.2" rx="1.8" fill="${pal.ink}" opacity=".9"/>
    <text x="60" y="110" text-anchor="middle" font-size="6.4" fill="${pal.rim}" letter-spacing="2.2">${stars}</text>
    <path d="${bowl}" fill="url(#${p}_c0_metal)" stroke="${pal.lo}" stroke-width="1"/>
    <rect x="27" y="24" width="66" height="7.5" rx="3.75" fill="url(#${p}_c0_rim)" stroke="${pal.lo}" stroke-width=".9"/>`,

      z1:`<defs>
      <linearGradient id="${p}_c1_metal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.hi}"/><stop offset="48%" stop-color="${pal.mid}"/><stop offset="100%" stop-color="${pal.lo}"/>
      </linearGradient>
      <radialGradient id="${p}_c1_enamel" cx="50%" cy="30%" r="72%">
        <stop offset="0%" stop-color="${enTop}"/><stop offset="68%" stop-color="${enBot}"/><stop offset="100%" stop-color="#07060d"/>
      </radialGradient>
    </defs>
    ${crown}
    <path d="M36 36C35 52 40 66 49 74" fill="none" stroke="#ffffff" stroke-opacity="${grade>=2?.46:.3}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="60" cy="54" r="22.5" fill="url(#${p}_c1_metal)" stroke="${pal.lo}" stroke-width=".9"/>
    <circle cx="60" cy="54" r="19.5" fill="url(#${p}_c1_enamel)" stroke="${pal.rim}" stroke-width=".9" stroke-opacity=".75"/>
    <circle cx="60" cy="54" r="17.2" fill="none" stroke="${enAcc}" stroke-width=".65" stroke-opacity="${grade===3?.55:.28}" stroke-dasharray="${grade>=2?'3 2.5':'none'}"/>`,

      z2:`<defs>
      <linearGradient id="${p}_c2_emb" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="50%" stop-color="${grade===3?'#fff3c4':pal.hi}"/>
        <stop offset="100%" stop-color="${grade===3?'#e8bc5e':pal.rim}"/>
      </linearGradient>
      <filter id="${p}_c2_sh" x="-24%" y="-24%" width="148%" height="148%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.8" flood-color="#05040d" flood-opacity=".86"/>
      </filter>
      ${embDefs}
    </defs>
    <g opacity="${grade===0?.45:1}">${embBody}</g>`,

      z3:grade===0?'':`<defs>
      <linearGradient id="${p}_c3_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="44%" stop-color="#ffffff" stop-opacity="${grade===3?.72:grade===2?.58:.42}"/>
        <stop offset="56%" stop-color="${enAcc}" stop-opacity="${grade===3?.34:.16}"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${p}_c3_clip">${cupClip}</clipPath>
    </defs>
    <g clip-path="url(#${p}_c3_clip)">
      <g class="m-glint-sweep">
        <rect x="-35" y="-10" width="60" height="140" transform="rotate(24 60 60)" fill="url(#${p}_c3_sheen)"/>
      </g>
    </g>
    ${sparkles}`,
    };
  }
  // squad
  const crown=m.unlocked&&m.grade>=3?`<path d="M44 17L47 8L54 14L60 5L66 14L73 8L76 17Z" fill="url(#${p}_gold)" stroke="#fff8dc" stroke-width="0.7"/>`:'';
  return {
    z0:'',
    z1:`${defs}<g filter="url(#${p}_sh)">${crown}<polygon points="60,16 97,27 97,74 60,104 23,74 23,27" fill="url(#${p}_gold)"/></g>`,
    z2:`${defs}<clipPath id="${p}_clip"><polygon points="60,22 91,31 91,71 60,97 29,71 29,31"/></clipPath><polygon points="60,22 91,31 91,71 60,97 29,71 29,31" fill="${pal.enamel}"/><g clip-path="url(#${p}_clip)"><rect class="m-glint-sweep" x="15" y="15" width="90" height="90" fill="url(#${p}_glint)" opacity="0.7"/></g>`,
    z3:`${defs}<g filter="url(#${p}_sh)"><image href="${safe(m.icon||'')}" x="32" y="34" width="56" height="48" preserveAspectRatio="xMidYMid meet"/></g>`,
  };
}
function renderMedal(m,{uidPrefix='wall',is3D=false}={}){
  const p=`${uidPrefix}_${medalUid(m.id)}`;
  const L=getMedalLayerSVGs(m,p);
  return `<div class="medal-unit${is3D?' is-3d':''}">${L.z0?`<div class="m-layer m-z0"><svg viewBox="0 0 120 120" aria-hidden="true">${L.z0}</svg></div>`:''}${L.z1?`<div class="m-layer m-z1"><svg viewBox="0 0 120 120" aria-hidden="true">${L.z1}</svg></div>`:''}${L.z2?`<div class="m-layer m-z2"><svg viewBox="0 0 120 120" aria-hidden="true">${L.z2}</svg></div>`:''}${L.z3?`<div class="m-layer m-z3"><svg viewBox="0 0 120 120" aria-hidden="true">${L.z3}</svg></div>`:''}</div>`;
}
function renderMedalBackplate(m,uidPrefix='stage'){
  const p=`${uidPrefix}_back_${medalUid(m.id)}`;
  const pal=MDL_PAL[m.unlocked?Math.min(Math.max(m.grade,1),4):0];
  const tid=String(m.id||'').replace(/^hidden:/,'');
  const hCfg=m.shelf==='hidden'?(MDL_HIDDEN_META[tid]||MDL_HIDDEN_META.hidden_andersen):null;
  const [c1,c2,c3]=hCfg?hCfg.backPalette:[pal.hi,pal.lo,pal.mid];
  let shape='<polygon points="60,17 98,28 98,78 60,105 22,78 22,28"/>';
  let innerRing='<circle cx="60" cy="60" r="30" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="0.9" stroke-dasharray="3 3"/>';
  let textY=60;
  if(hCfg){
    shape=hCfg.shape;
  }else if(m.shelf==='element'){
    shape='<polygon points="60,22 89,34 100,63 87,91 60,103 33,91 20,63 31,34"/>';
  }else if(m.shelf==='role'){
    shape='<circle cx="60" cy="74" r="30"/>';
    innerRing='<circle cx="60" cy="74" r="24" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="0.9" stroke-dasharray="3 3"/>';
    textY=74;
  }else if(m.shelf==='burst'){
    shape='<circle cx="60" cy="60" r="44"/>';
  }else if(m.shelf==='corp'){
    shape='<path d="M27 24H93V31H90V50C90 71 76 84 60 84C44 84 30 71 30 50V31H27ZM52 83H68L70 97H83V102H91V114H29V102H37V97H50Z"/>';
    innerRing='<circle cx="60" cy="54" r="22" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="0.9" stroke-dasharray="3 3"/>';
    textY=54;
  }else if(m.shelf==='squad'){
    shape='<polygon points="60,16 97,27 97,74 60,104 23,74 23,27"/>';
  }
  const cat=safe(tr(MDL_KIND_NAME[m.shelf]||'MEDAL'));
  const nm=safe(m.isHidden&&!m.unlocked?'？？？':String(m.name||''));
  const serial=`No.${mdlSerial(m.id)}`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <linearGradient id="${p}_bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${c1}"/><stop offset="50%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient>
      <pattern id="${p}_brush" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(135)"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.09)" stroke-width="1"/></pattern>
      <clipPath id="${p}_clip">${shape}</clipPath>
    </defs>
    <g clip-path="url(#${p}_clip)"><rect width="120" height="120" fill="url(#${p}_bg)"/><rect width="120" height="120" fill="url(#${p}_brush)"/></g>
    <g fill="none" stroke="rgba(255,248,220,0.65)" stroke-width="1.8">${shape}</g>
    ${innerRing}
    <text x="60" y="${textY-13}" text-anchor="middle" fill="rgba(20,14,8,0.75)" font-family="Georgia,serif" font-size="6.5" font-weight="800" letter-spacing="1.2">${cat}</text>
    <text x="60" y="${textY+2}" text-anchor="middle" fill="rgba(18,12,6,0.92)" font-family="Georgia,'Songti SC',serif" font-size="8" font-weight="800">${nm}</text>
    <text x="60" y="${textY+15}" text-anchor="middle" fill="rgba(20,14,8,0.78)" font-family="Georgia,serif" font-size="6.5" font-weight="700" letter-spacing="0.8">${serial}</text>
  </svg>`;
}
function medalRenderFront(m,opts){return renderMedal(m,opts);}
function medalRenderBack(m,uidPrefix){return renderMedalBackplate(m,uidPrefix);}
function applyAdaptiveMedalShapes(){}
const mdlSparkles=m=>m.unlocked?'<span class="medal-sparkles" aria-hidden="true"><i style="--sd:0s">✦</i><i style="--sd:.8s">✦</i><i style="--sd:1.6s">✦</i></span>':'';
function mdlHowto(m){
  const left=Math.max(m.total-m.owned,0);
  if(m.shelf==='hidden'){
    const hMeta=MDL_HIDDEN_META[String(m.id||'').replace(/^hidden:/,'')];
    if(m.unlocked&&hMeta?.flavor)return tr(hMeta.flavor);
    return m.unlocked?(m.bonus===false?tr('隐藏成就已解锁，但不提供高级卡加成。'):tr('隐藏成就已解锁：高级卡出现概率永久提升。')):tr('一枚神秘的珍宝。继续游玩，也许会在某个瞬间解锁它。');
  }
  if(m.shelf==='squad')return m.unlocked?tr('小队成员已全部到齐，授予金质盾徽。'):`${tr('集齐小队全部成员即可获得金质盾徽，还差')} ${number(left)}`;
  return m.unlocked&&m.grade>=3?tr('已全部收集，授予金质。'):tr('收集进度达标即可升级材质：铜 → 银（过半）→ 金（全收集）。');
}

/* ---------- the cabinet: one shelf per kind of medal (only unlocked medals shown) ---------- */
const collapsedMedalShelves=new Set();
function renderMedalWall(medals){
  const grid=byId('medalGrid'),summary=byId('medalWallSummary');
  if(!grid)return;
  const got=medals.filter(m=>m.unlocked).length;
  if(summary)summary.textContent=`${tr('已收藏')} ${number(got)} / ${number(medals.length)} · ${tr('点按奖章近距离把玩，已获得的可以佩戴到个人展板上')}`;
  const pinned=new Set(save.showcase?.medals||[]);
  const shelves=MDL_SHELVES.filter(([key])=>medalCategory==='all'||medalCategory===key);
  let n=0;
  const html=shelves.map(([key,title,sub])=>{
    const totalInShelf=medals.filter(m=>m.shelf===key).length;
    const list=medals.filter(m=>m.shelf===key&&m.unlocked);
    if(!list.length)return '';
    const collapsed=collapsedMedalShelves.has(key);
    const items=collapsed?'':list.map(m=>{
      const pct=m.total?Math.round(Math.min(m.owned/m.total,1)*100):0;
      const bar=m.grade<3?`<span class="mdl-bar"><i style="width:${m.shelf==='hidden'?0:pct}%"></i></span>`:'';
      const tid=m.shelf==='hidden'?String(m.id||'').replace(/^hidden:/,''):'';
      const tag=tid&&MDL_HIDDEN_META[tid]?`<span class="mdl-tag">${safe(tr(MDL_HIDDEN_META[tid].tag))}</span>`:'';
      return `<button type="button" class="mdl shelf-${key} grade-${m.grade} is-unlocked${pinned.has(m.id)?' is-pinned':''}" data-medal-id="${safe(m.id)}" style="--i:${n++};--sz:${MDL_SIZE[key]}px" aria-label="${safe(m.name)}">
        <span class="wall-pin-star" aria-hidden="true">★</span>
        <span class="mdl-art"><span class="mdl-card-stage"><span class="mdl-card-medal-box"><span class="mdl-obj">${medalRenderFront(m,{uidPrefix:'wall',is3D:false})}</span></span></span></span>
        <span class="wall-meta"><b>${safe(m.name)}</b><span>${safe(m.desc)}</span>${tag}${bar}</span>
      </button>`;
    }).join('');
    return `<section class="mdl-shelf${collapsed?' is-collapsed':''}" data-shelf="${key}"><header class="mdl-shelf-head"><b>${safe(tr(title))}</b><small>${safe(tr(sub))}</small><i>${number(list.length)} / ${number(totalInShelf)}</i><button type="button" class="mdl-shelf-toggle" data-toggle-shelf="${key}" aria-expanded="${String(!collapsed)}">${safe(tr(collapsed?'展开':'收起'))}</button></header><div class="mdl-row cell-${key}"${collapsed?' hidden':''}>${items}</div></section>`;
  }).join('');
  grid.innerHTML=html||`<p class="medal-wall-empty">${safe(tr('收集卡面或解锁隐藏成就即可获得荣誉奖章'))}</p>`;
  applyAdaptiveMedalShapes(grid);
}
function toggleMedalPin(id){
  save.showcase??={bgKey:'',medals:[]};
  const list=Array.isArray(save.showcase.medals)?save.showcase.medals.slice():[];
  const idx=list.indexOf(id);
  if(idx>=0)list.splice(idx,1);
  else{if(list.length>=6)list.shift();list.push(id);}
  save.showcase.medals=list;
  storeSave();
  return idx<0;
}
function mdlEnterAnim(){
  const grid=byId('medalGrid');if(!grid)return;
  grid.classList.remove('enter');void grid.offsetWidth;grid.classList.add('enter');
  clearTimeout(mdlEnterAnim.t);mdlEnterAnim.t=setTimeout(()=>grid.classList.remove('enter'),1400);
}
/* ---------- the guild-card rack on the personal card: 6 slots in a velvet tray ---------- */
function renderMedalBoard(el,medals){
  if(!el)return;
  const countEl=byId('showcaseFeaturedCount');
  const map=new Map(medals.map(m=>[m.id,m]));
  let list=(save.showcase?.medals||[]).map(id=>map.get(id)).filter(m=>m&&m.unlocked).slice(0,6);
  const auto=!list.length;
  if(auto)list=medals.filter(m=>m.unlocked).sort((a,b)=>b.grade-a.grade).slice(0,6);
  if(countEl){
    countEl.textContent=list.length
      ?(auto?`${tr('自动陈列')} ${number(list.length)} / 6`:`${tr('已陈列')} ${number(list.length)} / 6`)
      :`0 / 6`;
  }
  if(!list.length){
    el.innerHTML=`<span class="showcase-featured-empty">${safe(tr('收集卡面或解锁隐藏成就即可获得荣誉奖章'))}</span>`;
    el.classList.add('is-empty');return;
  }
  el.classList.remove('is-empty');
  const slots=[];
  for(let i=0;i<6;i++){
    const m=list[i];
    if(m){
      slots.push(`<button type="button" class="rack-slot board-medal shelf-${m.shelf} grade-${m.grade} is-unlocked${m.shelf==='hidden'?' is-hidden':''}" data-board-medal="${safe(m.id)}" title="${safe(m.name)}" aria-label="${safe(m.name)}"><span class="mdl-obj">${medalRenderFront(m,{uidPrefix:'tray',is3D:false})}</span><span class="rack-plate-label">${safe(m.name)}</span></button>`);
    }else{
      slots.push(`<div class="rack-slot is-empty" aria-hidden="true"><div class="rack-empty-socket">✦</div><span class="rack-plate-label is-empty-label">${safe(tr('空展位'))}</span></div>`);
    }
  }
  el.innerHTML=slots.join('');
  applyAdaptiveMedalShapes(el);
}
byId('showcaseFeaturedMedals')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-board-medal]');
  if(b){sfx('flip');openMedalDetail(b.dataset.boardMedal);}
});

/* ---------- close-up: drag to spin the medal, flip it to read the engraving ---------- */
let mdlSpinCtl=null;
function currentMedalCatalog(){return buildMedalCatalog(trophyStates(),showcaseCollectionStats());}
function openMedalDetail(id){
  const m=currentMedalCatalog().find(x=>x.id===id);if(!m)return;
  const pinned=(save.showcase?.medals||[]).includes(id);
  const g=m.unlocked?m.grade:0,pct=m.total?Math.round(Math.min(m.owned/m.total,1)*100):0;
  const html=`<div class="mdl-detail ${m.unlocked?'is-unlocked':'is-locked'} grade-${g}" data-detail-id="${safe(id)}">
    <div class="mdl-stage" id="mdlStage"><div class="mdl-spin" id="mdlSpin">
      <div class="mdl-face is-front">${medalRenderFront(m,{uidPrefix:'stage',is3D:true})}</div><div class="mdl-face is-backface">${medalRenderBack(m,'stage')}</div>
    </div><span class="mdl-floor"></span></div>
    <p class="mdl-hint">${safe(tr('拖动可旋转 · 翻到背面看专属刻字'))}</p>
    <div class="mdl-meta">
      <span class="mdl-kind">${safe(tr(MDL_KIND_NAME[m.shelf]||'奖章'))}</span>
      <span class="mdl-mat g${g}">${safe(tr(MDL_GRADE_NAME[g]))}</span>
      ${m.shelf==='hidden'?'':`<div class="mdl-progress"><span class="mdl-bar big"><i style="width:${pct}%"></i></span><b>${safe(m.desc)}</b></div>`}
      <p class="mdl-how">${safe(m.shelf==='hidden'&&m.unlocked?`${m.desc} · ${mdlHowto(m)}`:mdlHowto(m))}</p>
    </div>
    <div class="mdl-actions">
      <button type="button" data-mdl-flip>${safe(tr('翻转背面'))}</button>
      <button type="button" data-mdl-flick>${safe(tr('转一圈'))}</button>
      <button type="button" data-mdl-pin class="${pinned?'is-on':''}" ${m.unlocked?'':'disabled'}>${safe(tr(pinned?'取下':'佩戴'))}</button>
    </div></div>`;
  openDialog(m.unlocked||m.shelf!=='hidden'?m.name:'？？？',html);
  applyAdaptiveMedalShapes(byId('mdlStage'));
  initMedalSpin();
}
function initMedalSpin(){
  const stage=byId('mdlStage'),spin=byId('mdlSpin');if(!stage||!spin)return;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ty=-24,tx=10,vy=still?0:19,vx=0,down=false,lx=0,ly=0,raf=0,half=Math.floor((ty+90)/180);
  const apply=()=>{
    spin.style.setProperty('--ty',ty.toFixed(1)+'deg');spin.style.setProperty('--tx',tx.toFixed(1)+'deg');
    const mx=(.5+.5*Math.sin(ty*Math.PI/180));
    const my=(.5-(tx/40)*.35);
    spin.style.setProperty('--medal-mx',mx.toFixed(3));
    spin.style.setProperty('--medal-my',my.toFixed(3));
    const px=(20+mx*60).toFixed(1)+'%',py=(24+(.5-tx/56)*45).toFixed(1)+'%';
    spin.style.setProperty('--pointer-x',px);spin.style.setProperty('--pointer-y',py);
    spin.style.setProperty('--background-x',px);spin.style.setProperty('--background-y',py);
    spin.style.setProperty('--tilt-x',(ty%360).toFixed(1));
    const norm=((ty%360)+360)%360;
    spin.classList.toggle('is-showback',Math.abs(norm-180)<90);
    const h=Math.floor((ty+90)/180);if(h!==half){half=h;sfx('tick');}
  };
  const step=()=>{
    raf=0;if(!stage.isConnected)return;
    const face=Math.round(ty/180)*180;
    if(!down){
      if(Math.abs(vy)<3){ty+=(face-ty)*.14;vy*=.85;}else{ty+=vy;vy*=.965;}
      tx+=vx;vx*=.9;tx*=.93;
    }
    apply();
    if(down||Math.abs(vy)>.06||Math.abs(tx)>.15||Math.abs(face-ty)>.25)raf=requestAnimationFrame(step);
  };
  const kick=()=>{if(!raf)raf=requestAnimationFrame(step);};
  spin.classList.add('live');
  stage.addEventListener('pointerdown',e=>{down=true;lx=e.clientX;ly=e.clientY;vy=0;vx=0;stage.setPointerCapture(e.pointerId);stage.classList.add('grab');kick();});
  stage.addEventListener('pointermove',e=>{
    if(!down)return;
    const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;
    ty+=dx*.9;tx=Math.max(-28,Math.min(28,tx-dy*.4));vy=dx*.9;
  });
  const up=()=>{down=false;stage.classList.remove('grab');kick();};
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  mdlSpinCtl={
    flick(){vy=still?0:26;sfx('flip');kick();},
    flip(){
      vy=0;vx=0;
      const norm=((ty%360)+360)%360;
      ty=(norm>90&&norm<270)?0:180;
      tx=0;
      stage.classList.add('smooth');
      apply();
      setTimeout(()=>stage.classList.remove('smooth'),480);
      sfx('flip');
    }
  };
  apply();kick();
}
byId('dialogBody')?.addEventListener('click',event=>{
  const flip=event.target.closest('[data-mdl-flip]');
  if(flip){mdlSpinCtl?.flip();return;}
  const flick=event.target.closest('[data-mdl-flick]');
  if(flick){mdlSpinCtl?.flick();return;}
  const pin=event.target.closest('[data-mdl-pin]');
  if(pin&&!pin.disabled){
    const id=pin.closest('[data-detail-id]')?.dataset.detailId;if(!id)return;
    toggleMedalPin(id);
    sfx('fav');renderTrophies();
    byId('dialog')?.close();
  }
});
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
