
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

