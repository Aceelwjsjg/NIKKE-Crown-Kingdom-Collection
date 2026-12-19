const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const number=value=>Number(value||0).toLocaleString(typeof LANG==='string'?LANG:'en');
const byId=id=>document.getElementById(id);
const TAU=Math.PI*2;
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixHex=(a,b,t)=>{const x=hexRgb(a),y=hexRgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const rgba=(h,a)=>{const [r,g,b]=hexRgb(h);return `rgba(${r},${g},${b},${a})`;};
function spacedText(ctx,text,x,y,track){const chars=[...text],widths=chars.map(char=>ctx.measureText(char).width);let px=x-(widths.reduce((a,b)=>a+b,0)+track*(chars.length-1))/2;ctx.textAlign='left';chars.forEach((char,i)=>{ctx.fillText(char,px,y);px+=widths[i]+track;});}
function paperTexture(strength){const canvas=document.createElement('canvas');canvas.width=canvas.height=180;const ctx=canvas.getContext('2d'),img=ctx.createImageData(180,180),rng=randomFor(20261112,0x5eed);for(let i=0;i<img.data.length;i+=4){const v=rng();img.data[i]=img.data[i+1]=img.data[i+2]=v<.5?70:255;img.data[i+3]=Math.floor(rng()*22*strength);}ctx.putImageData(img,0,0);return canvas.toDataURL();}
const RARITIES=[
  {key:'R',label:'R',short:'R'},
  {key:'SR',label:'SR',short:'SR'},
  {key:'SSR',label:'SSR',short:'SSR'},
  {key:'UR',label:'UR',short:'UR'},
];
const BASE_RARITIES=RARITIES.slice(0,3);
const NIKKE_FINISHES=[
  {code:'holo',label:'全息闪箔',edition:'I',bonus:0,limit:55},
  {code:'glitter',label:'闪粉全息',edition:'II',bonus:1,limit:80},
  {code:'cosmos',label:'星河闪箔',edition:'III',bonus:2,limit:95},
  {code:'rainbow',label:'彩虹秘藏',edition:'IV',bonus:3,limit:100},
];
const NIKKE_OVERSPEC_CODES=new Set(['C016','C017','C018','C162']);
const NIKKE_GACHA_OUTFITS=new Set([
  'C016_01','C017_01','C043_02','C101_01','C112_02','C162_01','C170_04','C191_02','C200_01','C222_01',
  'C223_01','C225_01','C233_01','C260_02','C262_01','C270_03','C272_01','C281_02','C321_01','C330_01',
  'C352_02','C354_01','C430_02','C450_02','C470_02','C511_01','C513_01','C513_03','C580_01',
]);
function randomFor(seed,salt=0){
  let value=typeof seed==='number'?seed|0:hashText(String(seed));
  value^=salt|0;
  return ()=>{value=(Math.imul(value,1664525)+1013904223)|0;return (value>>>0)/4294967296;};
}
function hashText(value){let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return hash>>>0;}
const pick=(items,rng=Math.random)=>items[Math.floor(rng()*items.length)];
function weighted(items,rng=Math.random){
  const total=items.reduce((sum,item)=>sum+item[0],0);
  if(!items.length||total<=0)return items.at(-1)?.[1];
  let value=rng()*total;
  for(const [weight,item] of items)if((value-=weight)<0)return item;
  return items.at(-1)[1];
}
const nikkeCardKey=card=>card?.key||savedCardKey(card);
function nikkeAssetUrl(file){return file?`../${String(file).split('/').map(encodeURIComponent).join('/')}`:'';}
function nikkeDisplayName(row){
  if(!row)return 'NIKKE';
  if(LANG==='en')return row.nameEn||row.name||row.nameZhCN;
  if(LANG==='zh-Hant')return row.nameZhTW||row.nameZhCN||row.name;
  return row.nameZhCN||row.name;
}
function nikkeRecordHash(card){return hashText(nikkeCardKey(card));}
function nikkeForCard(card){return NIKKE_BY_CODE.get(card?.nikkeCode)||NIKKE_BY_CODE.get(String(card?.key||'').split(':')[1])||null;}
function nikkeArtworkFile(row,card){
  if(card?.artworkFile&&row?.artwork?.files?.includes(card.artworkFile))return card.artworkFile;
  const files=row?.artwork?.files||[];return files.length?files[nikkeRecordHash(card)%files.length]:'';
}
function nikkePremiumCard(row,artwork){
  if(!row)return false;
  const outfit=String(artwork||'').match(/_(c\d{3}_\d{2})\.webp$/i)?.[1]?.toUpperCase();
  return row.corporation?.code==='PILGRIM'||NIKKE_OVERSPEC_CODES.has(row.characterCode)||NIKKE_GACHA_OUTFITS.has(outfit);
}
function nikkeFinishForCard(card){
  const seed=nikkeRecordHash(card),roll=seed%100;
  return {...(NIKKE_FINISHES.find(finish=>roll<finish.limit)||NIKKE_FINISHES[0]),seed};
}
function nikkeCardTier(card,row=nikkeForCard(card),finish=nikkeFinishForCard(card)){
  const base={R:0,SR:1,SSR:2}[row?.rarity]??0;
  return Math.min(nikkePremiumCard(row,nikkeArtworkFile(row,card))?4:3,base+finish.bonus);
}
const nikkeFinishLabel=finish=>`${finish.edition} · ${tr(finish.label)}`;
const savedCardKey=card=>card?.key||'';
function loadNikkeCard(key){
  const source=NIKKE_CARD_BY_KEY.get(String(key));
  if(!source)throw new Error(`Unknown NIKKE card key: ${key}`);
  const card={...source,row:source.row,baseTier:({R:0,SR:1,SSR:2}[source.row.rarity]??0)};
  card.tier=nikkeCardTier(card,source.row);
  return card;
}
function drawNikkeCard(packKey='base:1',slot=0,rng=Math.random){
  const row=nikkeForPack(packKey,slot,rng);
  const variants=NIKKE_VARIANTS_BY_CODE.get(row.characterCode)||[];
  if(!variants.length)throw new Error(`NIKKE artwork missing: ${row.characterCode}`);
  return loadNikkeCard(pick(variants,rng).key);
}
