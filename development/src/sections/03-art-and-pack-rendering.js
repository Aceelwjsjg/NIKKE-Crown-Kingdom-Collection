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

