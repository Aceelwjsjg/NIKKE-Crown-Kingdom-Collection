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


