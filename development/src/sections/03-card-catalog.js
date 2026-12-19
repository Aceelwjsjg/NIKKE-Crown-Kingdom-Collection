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
