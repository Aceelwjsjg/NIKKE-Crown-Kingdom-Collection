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
