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
