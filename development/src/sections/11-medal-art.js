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