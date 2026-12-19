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
