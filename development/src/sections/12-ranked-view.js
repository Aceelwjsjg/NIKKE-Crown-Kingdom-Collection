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
