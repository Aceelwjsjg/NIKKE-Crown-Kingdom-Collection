/* ===================== presentation layer: sound, motion, interface ===================== */
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const shapes={
  star:'<path fill="currentColor" stroke="none" d="M12 1c.7 5.6 4.4 9.3 11 11-6.6 1.7-10.3 5.4-11 11-.7-5.6-4.4-9.3-11-11C7.6 10.3 11.300 6.600 12 1Z"/>',
  arrow:'<path d="M4 12h15m-5.500-5.500L19 12l-5.500 5.500"/>',
  back:'<path d="M20 12H5m5.500 5.500L5 12l5.500-5.500"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.300 9.200a2.800 2.800 0 0 1 5.500.700c0 1.900-2.800 2.200-2.800 4.100m0 2.900h.010"/>',
  book:'<rect x="4.500" y="3.500" width="15" height="17" rx="2"/><path d="M8.500 3.500v17m3-12.500h4.500m-4.500 3.500h3.500"/>',
  heart:'<path d="M20.500 8.700c0 4.300-8.500 9.800-8.500 9.800s-8.500-5.500-8.500-9.800A4.300 4.300 0 0 1 12 7.100a4.300 4.300 0 0 1 8.500 1.600Z"/>',
  sound:'<path d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4Zm11.500 0a4 4 0 0 1 0 5m2.700-7.300a7.500 7.500 0 0 1 0 9.600"/>',
  mute:'<path d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4Zm12 .500 4 4m0-4-4 4"/>',
  shield:'<path d="M12 3 4 6v6c0 4.5 4 7.5 8 9 4-1.5 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 10.300v5.200m0-8.100h.010"/>',
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

/* ---------- sound ---------- */
const MAX_SOUND_SOURCES=64;
const AUDIO_NOISE=randomFor(91831,47269);
const PACKAGED_SOUND_ACTIONS={
  tick:['button','tick'],
  nav:['button','nav'],
  shopPurchase:['shopPurchase','claim'],
  advancedPack:['advancedPack','claim'],
  trophy:['trophy','fav'],
  commonReward:['commonReward','trophy'],
  nextCard:['nextStep','flip'],
  guaranteePreReveal:['guaranteePreReveal','tick'],
};
const packagedSoundPlayers=new Set();
const isIosAudio=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let audioEngine=null,tearNodes=null,revealAudioVersion=0,characterVoice=null,audioNeedsRebuild=false,voiceReplayOffset=0,npcGiftVoiceOverride=null,voiceSequenceToken=0;
function notifyVoiceUi(playing){
  document.dispatchEvent(new CustomEvent('nikke-voice-state',{detail:{playing}}));
}
function stopCharacterVoice(){
  voiceSequenceToken++;
  if(!characterVoice)return;
  characterVoice.pause();characterVoice=null;
  notifyVoiceUi(false);
}
function voiceClipsForArtwork(artwork){
  const voices=window.NIKKE_CARD_DATA?.voices;
  if(!voices||!artwork)return [];
  const candidates=[];
  if(artwork.family==='burst'||artwork.family==='cg')candidates.push(artwork.id);
  if(artwork.family==='portrait'){
    if(artwork.burstArtworkId)candidates.push(artwork.burstArtworkId);
    if(artwork.sourceArtworkId)candidates.push(artwork.sourceArtworkId);
    if(artwork.row?.characterCode)candidates.push(artwork.row.characterCode+'_00');
  }
  for(const rawId of candidates){
    const direct=String(rawId||'').toLowerCase();
    if(voices[direct]?.length)return voices[direct];
    const match=String(rawId||'').match(/^(c\d{3,4})(?:_(\d{2}))?$/i);
    if(!match)continue;
    const id=match[1].toLowerCase()+(!match[2]||match[2]==='00'?'':'_'+match[2]);
    if(voices[id]?.length)return voices[id];
  }
  return [];
}
function voiceClipsForPerson(person){
  if(!person)return [];
  const artwork=nikkeArtwork(nikkeForPerson(person),person);
  return voiceClipsForArtwork(artwork);
}
const VOICE_LANG_KEY='nikke-voice-lang-v1';
const VOICE_KR_FALLBACK_KEY='nikke-voice-kr-fallback-v1';
function expandVoiceSet(g){const s=new Set();for(const[k,v]of Object.entries(g)){const p=k.endsWith(':1'),d=p?k.slice(0,-2):k;for(const c of v.split(','))if(c)s.add(p?`${d}/${c}_${d}_1.ogg`:`${d}/${c}.ogg`);}return s;}
const KO_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017,c018,c019_01,c019,c022,c023,c030,c032,c033,c034,c040,c041,c043_02,c043,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c103,c104,c105,c110,c111,c112_02,c112,c113,c121,c130,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514,c515,c520,c521,c522,c530,c532,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600,c601,c610,c620,c850_03,c850,c851,c852,c901,c907,c993","Npc_Comm:1":"c900,c902","Npc_Comm":"c017_unlock_Npc_Comm_1","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017,c018,c019_01,c019,c022,c023,c030,c032,c033,c034,c040,c041,c043_02,c043,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c103,c104,c105,c110,c111,c112_02,c112,c113,c121,c130,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514,c515,c520,c521,c522,c530,c532,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600,c601,c610,c620,c850_03,c850,c851,c852,c901,c907,c993","Shop_Buy":"c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Buy:1":"c907_CON,c928_CON","Shop_Enter":"c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Enter:1":"c907_CON,c928_CON","Shop_Touch":"c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3","Shop_Touch:1":"c907_CON,c928_CON"});
const ZH_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c022,c030,c032,c033,c040,c043_02,c043,c062,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c110,c111,c112_02,c112,c121,c130,c131,c132,c140,c141,c142,c143,c150,c160,c162_01,c162,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c321_01,c321,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c411,c430_02,c430,c431,c432,c450_02,c450,c451,c470_01,c470_02,c470,c500,c501,c502,c511_01,c511,c513_01,c513,c514,c520,c521,c550,c551,c580_01,c580,c590,c620,c8004,c8005,c850_03,c850,c851,c852,c901,c907","Npc_Comm:1":"c900,c902,c901","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c022,c030,c032,c033,c040,c043_02,c043,c062,c070,c071,c072,c073,c074,c075,c080,c082,c090,c091,c092,c093,c094,c095,c100,c101_01,c101,c102,c110,c111,c112_02,c112,c121,c130,c131,c132,c140,c141,c142,c143,c150,c160,c162_01,c162,c170,c171,c172,c180,c181,c182,c183,c190,c191_02,c191,c192,c194,c195,c200_01,c200,c201,c202,c203,c210,c212,c220,c221,c222_01,c222,c223_01,c223,c224,c225_01,c225,c226,c230,c231,c232,c233_01,c233,c234,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_03,c270,c271,c272_01,c272,c280,c281,c282,c283,c284,c290,c310,c311,c312,c313,c314,c315,c321_01,c321,c330_01,c330,c331,c350,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391,c392,c400,c401,c402,c403,c411,c430_02,c430,c431,c432,c450_02,c450,c451,c470_01,c470_02,c470,c500,c501,c502,c511_01,c511,c513_01,c513,c514,c520,c521,c550,c551,c580_01,c580,c590,c620,c8004,c8005,c850_03,c850,c851,c852,c901,c907","Shop_Buy":"c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Buy:1":"c907_CON,c928_CON","Shop_Enter":"c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Enter:1":"c907_CON,c928_CON","Shop_Touch":"c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3","Shop_Touch:1":"c907_CON,c928_CON"});
const EN_VOICE_FILES=expandVoiceSet({"Gacha_Get:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017_02,c017,c018,c019_01,c019,c020,c022,c023,c030_03,c030,c032,c033,c034,c040,c041,c043_02,c043,c060,c061,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082_01,c082_02,c082,c090_01,c090,c091_01,c091,c092,c093,c094_01,c094,c095,c100,c101_01,c101_02,c101,c102,c103_01,c103,c104,c105,c110,c111,c112_02,c112_03,c112,c113_01,c113,c120,c121,c130_01,c130,c131_01,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c161,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_01,c191_02,c191,c192_02,c192,c193,c194,c195,c200_01,c200,c201,c202,c203,c210_01,c210,c212,c220_01,c220,c221,c222_01,c222,c223_01,c223_02,c223,c224,c225_01,c225,c226,c230_01,c230,c231_01,c231,c232,c233_01,c233_02,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_01,c270_02,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290_01,c290,c291,c300,c301,c302,c303,c304,c305,c306,c307,c308,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330_02,c330,c331,c350_02,c350,c351_01,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391_01,c391,c392,c400_01,c400,c401_01,c401,c402,c403_01,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451_03,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514_01,c514,c515,c520_01,c520,c521,c522,c530,c532,c550_01,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600_01,c600,c601_01,c601,c610,c620,c841,c842,c850_03,c850,c851,c852,c860,c861,c862,c901,c907,c993","Npc_Comm:1":"c017_unlock,c019_unlock,c900,c901,c902","Party_Deploy:1":"c010,c011,c012,c013,c014,c015,c016_01,c016_02,c016,c017_01,c017_02,c017,c018,c019_01,c019,c020,c022,c023,c030_03,c030,c032,c033,c034,c040,c041,c043_02,c043,c060,c061,c062,c063,c070,c071,c072,c073,c074,c075,c080,c082_01,c082_02,c082,c090_01,c090,c091_01,c091,c092,c093,c094_01,c094,c095,c100,c101_01,c101_02,c101,c102,c103_01,c103,c104,c105,c110,c111,c112_02,c112_03,c112,c113_01,c113,c120,c121,c130_01,c130,c131_01,c131,c132,c140_03,c140,c141,c142,c143,c150,c160,c161,c162_01,c162,c170_04,c170,c171,c172,c180,c181,c182,c183,c190,c191_01,c191_02,c191,c192_02,c192,c193,c194,c195,c200_01,c200,c201,c202,c203,c210_01,c210,c212,c220_01,c220,c221,c222_01,c222,c223_01,c223_02,c223,c224,c225_01,c225,c226,c230_01,c230,c231_01,c231,c232,c233_01,c233_02,c233,c234,c240,c241,c242,c260_01,c260_02,c260,c261,c262_01,c262,c270_01,c270_02,c270_03,c270,c271,c272_01,c272,c280_02,c280,c281_02,c281,c282,c283,c284,c290_01,c290,c291,c300,c301,c302,c303,c304,c305,c306,c307,c308,c310,c311,c312,c313,c314,c315,c316,c321_01,c321,c322,c330_01,c330_02,c330,c331,c350_02,c350,c351_01,c351,c352_02,c352,c353,c354_01,c354,c355,c361,c380,c381,c382,c390,c391_01,c391,c392,c400_01,c400,c401_01,c401,c402,c403_01,c403,c404,c405,c411,c412,c430_02,c430,c431,c432,c441,c450_02,c450,c451_03,c451,c470_01,c470_02,c470,c471_01,c471,c472,c473,c500,c501,c502,c511_01,c511_03,c511,c513_01,c513_03,c513,c514_01,c514,c515,c520_01,c520,c521,c522,c530,c532,c550_01,c550,c551,c570,c580_01,c580,c581,c582,c583,c590,c600_01,c600,c601_01,c601,c610,c620,c841,c842,c850_03,c850,c851,c852,c860,c861,c862,c901,c907,c993","Shop_Buy":"c907_CON_Shop_Buy_1,c907_CON_Shop_Buy_2,c907_CON_Shop_Buy_3,c928_CON_Shop_Buy_1,c928_CON_Shop_Buy_2,c928_CON_Shop_Buy_3","Shop_Enter":"c907_CON_Shop_Enter_1,c907_CON_Shop_Enter_2,c907_CON_Shop_Enter_3,c928_CON_Shop_Enter_1,c928_CON_Shop_Enter_2,c928_CON_Shop_Enter_3","Shop_Touch":"c907_CON_Shop_Touch_1,c907_CON_Shop_Touch_2,c907_CON_Shop_Touch_3,c928_CON_Shop_Touch_1,c928_CON_Shop_Touch_2,c928_CON_Shop_Touch_3"});
function getVoiceLang(){
  try{const v=localStorage.getItem(VOICE_LANG_KEY);return v==='ko'||v==='zh'||v==='en'?v:'ja';}catch{return 'ja';}
}
function setVoiceLang(v){
  try{localStorage.setItem(VOICE_LANG_KEY,v==='ko'||v==='zh'||v==='en'?v:'ja');}catch{}
}
function getVoiceKrFallback(){
  try{return localStorage.getItem(VOICE_KR_FALLBACK_KEY)!=='0';}catch{return true;}
}
function setVoiceKrFallback(on){
  try{localStorage.setItem(VOICE_KR_FALLBACK_KEY,on?'1':'0');}catch{}
}
window.NIKKE_VOICE_API={getVoiceLang,setVoiceLang,getVoiceKrFallback,setVoiceKrFallback,resolveVoiceClip}; // 调试/测试用句柄
function resolveVoiceClip(clip){
  if(!clip)return '';
  const toM4a=p=>String(p).replace(/\.(?:wav|ogg)$/i,'.m4a');
  const lang=getVoiceLang();
  if(lang==='ja')return toM4a(clip);
  const raw=String(clip).replace(/^voice\//,'');
  const rel=raw.replace(/\.(?:wav|m4a)$/i,'.ogg');
  // 统一压制为 .m4a (AAC)，兼容 PC / Android / iOS Safari 全端网页播放。
  if(lang==='ko'&&KO_VOICE_FILES.has(rel))return `voice-ko/${toM4a(rel)}`;
  if(lang==='zh'&&ZH_VOICE_FILES.has(rel))return `voice-zh/${toM4a(rel)}`;
  if(lang==='en'&&EN_VOICE_FILES.has(rel))return `voice-en/${toM4a(rel)}`;
  return getVoiceKrFallback()?toM4a(clip):'';
}
function startVoiceClip(clip){
  const resolved=resolveVoiceClip(clip);
  if(!resolved)return false;
  stopCharacterVoice();
  const voice=new Audio(nikkeAssetUrl(resolved));
  characterVoice=voice;
  notifyVoiceUi(true);
  voice.onended=voice.onerror=()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}};
  voice.play().catch(()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}});
  return true;
}
/* 一条台词由多段音频拼成时按顺序播放（如马士丁的「Entertainment / And entertainment」）。 */
function playVoiceSequence(clips){
  const list=(Array.isArray(clips)?clips:[clips]).filter(path=>typeof path==='string'&&path).map(resolveVoiceClip).filter(Boolean);
  if(!list.length||!save.sound||document.hidden)return false;
  stopCharacterVoice();
  const token=voiceSequenceToken;
  const step=index=>{
    if(token!==voiceSequenceToken||index>=list.length)return;
    const voice=new Audio(nikkeAssetUrl(list[index]));
    characterVoice=voice;
    notifyVoiceUi(true);
    voice.onended=()=>{
      if(token!==voiceSequenceToken)return;
      if(index+1>=list.length){
        if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}
        return;
      }
      step(index+1);
    };
    voice.onerror=()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}};
    voice.play().catch(()=>{if(characterVoice===voice){characterVoice=null;notifyVoiceUi(false);}});
  };
  step(0);
  return true;
}
function playCharacterVoice(person){
  const voices=window.NIKKE_CARD_DATA.voices;
  if(!voices||!save.sound||document.hidden||nikkeCardTier(person)<2)return;
  if(npcGiftVoiceOverride){
    const clip=npcGiftVoiceOverride;npcGiftVoiceOverride=null;
    if(Array.isArray(clip))playVoiceSequence(clip);
    else startVoiceClip(clip);
    return;
  }
  const artwork=nikkeArtwork(nikkeForPerson(person),person);
  if(!artwork)return;
  if(artwork.family==='cg'){
    // 插画也有自己的内置语音：翻出/开包时和爆裂卡一样自动播放。
    if(!voiceClipsForArtwork(artwork).length)return;
  }else if(artwork.family!=='burst'){
    // 立绘卡默认不出声；没有对应爆裂卡的角色才在翻出时播放自己的语音（如真·马士丁 C9022、马士丁 NPC 立绘）。
    if(artwork.burstArtworkId)return;
  }
  const rawClips=voiceClipsForArtwork(artwork);
  const clips=getVoiceLang()!=='ja'&&!getVoiceKrFallback()?rawClips.filter(c=>resolveVoiceClip(c)):rawClips;
  if(!clips?.length)return;
  // SR+ burst cards use the two available voice lines; one is chosen at random.
  startVoiceClip(pick(clips.slice(0,2),Math.random));
}
function replayVoiceFor(personOrArtwork){
  if(!personOrArtwork||document.hidden)return false;
  const rawClips=personOrArtwork.key
    ?voiceClipsForPerson(personOrArtwork)
    :voiceClipsForArtwork(personOrArtwork);
  const clips=getVoiceLang()!=='ja'&&!getVoiceKrFallback()?rawClips.filter(c=>resolveVoiceClip(c)):rawClips;
  if(!clips.length)return false;
  const clip=clips[voiceReplayOffset%clips.length];
  voiceReplayOffset++;
  return startVoiceClip(clip);
}
/* 插画 CG 的 BGM：由工作台写入 illustrationBgm，图鉴里手动播放/暂停。 */
let illustrationBgm=null,illustrationBgmId=null,illustrationBgmToken=0,illustrationBgmFade=0;
function illustrationBgmEntry(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  return id?window.NIKKE_CARD_DATA?.illustrationBgm?.[id]||null:null;
}
function isIllustrationBgmPlaying(id){
  return !!illustrationBgm&&(!id||illustrationBgmId===id)&&!illustrationBgm.paused;
}
function notifyBgmUi(){
  document.dispatchEvent(new CustomEvent('nikke-bgm-state',{detail:{id:illustrationBgmId,playing:isIllustrationBgmPlaying()}}));
}
function stopIllustrationBgm(){
  const player=illustrationBgm,wasPlaying=!!player&&!player.paused;
  illustrationBgm=null;illustrationBgmId=null;illustrationBgmToken++;
  clearInterval(illustrationBgmFade);illustrationBgmFade=0;
  if(player){
    player.pause();
    player.removeAttribute('src');
    player.load?.();
  }
  if(wasPlaying)notifyBgmUi();
}
function playIllustrationBgm(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  const entry=illustrationBgmEntry(id);
  if(!id||!entry?.file||!save.sound||document.hidden)return false;
  stopIllustrationBgm();
  const player=new Audio(nikkeAssetUrl(entry.file));
  player.loop=entry.loop!==false;
  player.volume=0;
  player.preload='auto';
  illustrationBgm=player;illustrationBgmId=id;
  const token=++illustrationBgmToken;
  const rawVolume=Number(entry.volume);
  const target=Number.isFinite(rawVolume)?Math.max(0,Math.min(1,rawVolume)):0.7;
  const fail=()=>{
    if(token!==illustrationBgmToken)return;
    illustrationBgm=null;illustrationBgmId=null;
    clearInterval(illustrationBgmFade);illustrationBgmFade=0;
    notifyBgmUi();
  };
  player.onerror=fail;
  player.onended=()=>{
    if(token!==illustrationBgmToken)return;
    illustrationBgm=null;illustrationBgmId=null;
    clearInterval(illustrationBgmFade);illustrationBgmFade=0;
    notifyBgmUi();
  };
  player.play().then(()=>{
    if(token!==illustrationBgmToken)return;
    const started=performance.now();
    notifyBgmUi();
    clearInterval(illustrationBgmFade);
    illustrationBgmFade=setInterval(()=>{
      if(token!==illustrationBgmToken||!illustrationBgm){clearInterval(illustrationBgmFade);illustrationBgmFade=0;return;}
      const progress=Math.min(1,(performance.now()-started)/650);
      illustrationBgm.volume=target*progress;
      if(progress>=1){clearInterval(illustrationBgmFade);illustrationBgmFade=0;}
    },30);
  }).catch(fail);
  return true;
}
function toggleIllustrationBgm(artworkOrId){
  const id=typeof artworkOrId==='string'?artworkOrId:artworkOrId?.id;
  if(isIllustrationBgmPlaying(id)){stopIllustrationBgm();return false;}
  return playIllustrationBgm(id);
}
function makeAudioBus(engine){
  const {context,mix,impulse,active}=engine;
  const output=context.createGain(),reverb=context.createConvolver(),returnGain=context.createGain(),sources=new Set();
  output.connect(mix);
  reverb.buffer=impulse;returnGain.gain.value=.24;
  reverb.connect(returnGain);returnGain.connect(output);
  function play(source,start,end,gain,filter=null,wet=0,offset){
    const send=wet?context.createGain():null;
    if(send){send.gain.value=wet;gain.connect(send);send.connect(reverb);}
    gain.connect(output);
    if(filter){source.connect(filter);filter.connect(gain);}
    else source.connect(gain);
    sources.add(source);active.add(source);
    source.onended=()=>{
      sources.delete(source);active.delete(source);
      source.disconnect();filter?.disconnect();gain.disconnect();send?.disconnect();
    };
    if(offset===undefined)source.start(start);
    else source.start(start,offset);
    if(end!==null)source.stop(end);
  }
  function envelope(gain,t,attack,release,volume){
    const level=gain.gain;
    level.setValueAtTime(.0001,t);
    level.exponentialRampToValueAtTime(volume,t+attack);
    level.exponentialRampToValueAtTime(.0001,t+attack+release);
  }
  function tone(type,from,to,t,duration,volume,wet=0,attack=.008){
    if(active.size>=MAX_SOUND_SOURCES)return;
    const source=context.createOscillator(),gain=context.createGain();
    source.type=type;source.frequency.setValueAtTime(from,t);
    source.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(gain,t,attack,duration-attack,volume);
    play(source,t,t+duration+.018,gain,null,wet);
  }
  function bell(frequency,t,duration,volume,wet=.32){
    tone('sine',frequency,frequency,t,duration,volume,wet,.004);
    if(active.size<42&&frequency<2500&&volume>=.035){
      tone('sine',frequency*2.76,frequency*2.76,t,duration*.6,volume*.19,wet,.004);
    }
  }
  function pad(notes,t,duration,volume){
    for(const n of notes){
      tone('triangle',NOTE[n],NOTE[n],t,duration,volume,.45,duration*.23);
    }
  }
  function hiss(t,duration,volume,{type='bandpass',from=2000,to=from,q=1,attack=.009,wet=.16}={}){
    if(active.size>=MAX_SOUND_SOURCES)return;
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=engine.noise;source.loop=true;
    filter.type=type;filter.Q.value=q;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(gain,t,attack,duration-attack,volume);
    play(source,t,t+duration+.018,gain,filter,wet,AUDIO_NOISE()*.75);
  }
  function thump(t,from,to,duration,volume){
    tone('sine',from,to,t,duration,volume,0,.007);
  }
  return {output,sources,play,tone,bell,pad,hiss,thump};
}
function createAudioEngine(context){
  const mix=context.createBiquadFilter(),compressor=context.createDynamicsCompressor(),output=context.createGain();
  mix.type='highpass';mix.frequency.value=58;mix.Q.value=.707;
  compressor.threshold.value=-17;compressor.knee.value=12;compressor.ratio.value=5;
  compressor.attack.value=.003;compressor.release.value=.14;
  output.gain.value=.76;
  mix.connect(compressor);compressor.connect(output);output.connect(context.destination);
  // A short impulse keeps the tactile cues clear and limits processing on phones.
  const samples=Math.ceil(context.sampleRate*.48),impulse=context.createBuffer(2,samples,context.sampleRate);
  for(let channel=0;channel<impulse.numberOfChannels;channel++){
    const data=impulse.getChannelData(channel);
    for(let i=0;i<samples;i++){
      const decay=1-i/samples;
      data[i]=(AUDIO_NOISE()*2-1)*decay*decay*decay*Math.min(1,i/280);
    }
  }
  const noise=context.createBuffer(1,context.sampleRate,context.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=AUDIO_NOISE()*2-1;
  const engine={context,mix,output,impulse,noise,active:new Set(),resume:null,reveal:null};
  engine.ui=makeAudioBus(engine);
  return engine;
}
function stopPackagedSounds(){
  for(const player of packagedSoundPlayers){player.pause();player.removeAttribute('src');packagedSoundPlayers.delete(player);}
}
function playPackagedSound(file){
  if(!file||typeof Audio==='undefined'||typeof nikkeAssetUrl!=='function')return false;
  const player=new Audio(nikkeAssetUrl(file));
  player.preload='auto';player.volume=.8;packagedSoundPlayers.add(player);
  const cleanup=()=>packagedSoundPlayers.delete(player);
  player.addEventListener('ended',cleanup,{once:true});player.addEventListener('error',cleanup,{once:true});
  player.play().catch(cleanup);
  return true;
}
function stopGameAudio(immediate=false){
  stopIllustrationBgm();
  stopCharacterVoice();
  stopPackagedSounds();
  if(!audioEngine)return;
  const {context,output}=audioEngine;
  audioEngine=null;tearNodes=null;
  const close=()=>{if(context.state!=='closed')context.close().catch(()=>{});};
  if(immediate||context.state!=='running'){close();return;}
  output.gain.setTargetAtTime(0,context.currentTime,.008);
  setTimeout(close,45);
}
function startGameAudio(){
  if(!save.sound||document.hidden)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(audioNeedsRebuild){audioNeedsRebuild=false;stopGameAudio(true);}
  if(['closed','interrupted'].includes(audioEngine?.context.state))stopGameAudio(true);
  if(!audioEngine){
    let context;
    try{
      context=new Context();audioEngine=createAudioEngine(context);
    }catch{
      if(context&&context.state!=='closed')context.close().catch(()=>{});
      return;
    }
  }
  const engine=audioEngine;
  if(engine.context.state!=='running'&&!engine.resume){
    engine.resume=engine.context.resume().catch(()=>{}).finally(()=>{engine.resume=null;});
  }
}
function audio(){
  const context=audioEngine?.context;
  return save.sound&&!document.hidden&&context?.state==='running'?context:null;
}
function stopRevealAudio(){
  stopCharacterVoice();
  revealAudioVersion++;
  const engine=audioEngine,bus=engine?.reveal;
  if(!bus)return;
  engine.reveal=null;
  const end=engine.context.currentTime+.045;
  bus.output.gain.setTargetAtTime(0,engine.context.currentTime,.008);
  for(const source of bus.sources)source.stop(end);
  setTimeout(()=>bus.output.disconnect(),55);
}
const NOTE={D3:146.83,A3:220,D4:293.66,E4:329.63,Fs4:369.99,A4:440,Cs5:554.37,D5:587.33,E5:659.25,Fs5:739.99,A5:880,Cs6:1108.73,D6:1174.66,E6:1318.51,Fs6:1479.98,A6:1760,D7:2349.32};
let lastCellSound=-Infinity;
function sfx(kind,tier=0,reveal=false){
  if(!save.sound||document.hidden)return;
  const packagedAction=PACKAGED_SOUND_ACTIONS[kind];
  if(packagedAction){
    const file=window.NIKKE_CARD_DATA?.soundEffects?.[packagedAction[0]]||(kind==='commonReward'?'sfx/common_reward.ogg':'');
    if(file&&playPackagedSound(file))return;
    kind=packagedAction[1];
  }
  const engine=audioEngine;
  if(!engine)return;
  const calledAt=performance.now(),version=revealAudioVersion;
  const play=()=>{
    if(engine!==audioEngine||!audio()||(reveal&&version!==revealAudioVersion))return;
    if(kind==='cell'){
      if(calledAt-lastCellSound<45)return;
      lastCellSound=calledAt;
    }
    try{
      const bus=reveal?(engine.reveal??=makeAudioBus(engine)):engine.ui;
      playSoundEffect(bus,kind,tier,engine.context.currentTime+.014);
    }catch(e){console.warn('Sound effect interrupted',e);}
  };
  if(audio())play();
  else engine.resume?.then(()=>{if(performance.now()-calledAt<160)play();});
}
function playSoundEffect({bell,pad,hiss,thump,tone},kind,tier,t){
  const arp=(notes,step,volume,decay,offset=0)=>notes.forEach((n,i)=>bell(NOTE[n],t+offset+i*step,decay,volume*(1-i*.035)));
  if(kind==='tick'){bell(1350,t,.067,.044,.12);}
  else if(kind==='fav'){arp(['D6','A6'],.085,.073,.23);}
  else if(kind==='unfav'){bell(NOTE.A5,t,.16,.048,.14);}
  else if(kind==='sheet'){hiss(t,.13,.05,{type:'lowpass',from:1900,to:640});bell(NOTE.A5,t,.18,.042,.15);}
  else if(kind==='nav'){hiss(t,.09,.062,{from:650,to:1450,q:.74});}
  else if(kind==='claim'){
    thump(t,176,95,.16,.22);hiss(t,.18,.11,{from:1350,to:3700,q:.86});
    arp(['A5','D6','Fs6'],.084,.102,.42,.044);
  }else if(kind==='cell'){
    const step=[0,2,4,7,9,12,14,16,19,21][tier%10];
    bell(587*Math.pow(2,step/12),t,.146,.062,.13);
  }else if(kind==='levelParty'){
    thump(t,168,68,.26,.25);pad(['D4','A4','Fs5'],t,.85,.034);
    arp(['D5','Fs5','A5','D6','Fs6','A6'],.092,.096,.52,.045);
    bell(NOTE.D7,t+.67,.88,.076);
  }else if(kind==='levelUp'){
    thump(t,155,82,.3,.23);hiss(t,.36,.079,{from:700,to:5700,attack:.24});
    arp(['D5','Fs5','A5','D6','Fs6'],.069,.079,.42);
  }else if(kind==='tear'){
    const duration=motion.matches ? .19 : .64,count=motion.matches?4:11;
    hiss(t,duration,.24,{from:1150,to:3450,q:.95,attack:.02,wet:.04});
    for(let i=0;i<count;i++){
      const at=t+duration*.88*Math.pow(i/count,.78);
      hiss(at,.043,.093+AUDIO_NOISE()*.06,{from:2200+AUDIO_NOISE()*3200,q:2.7,wet:.06});
    }
    thump(t,195,102,.09,.123);
  }else if(kind==='burst'){
    thump(t,166,67,.31+tier*.025,.26+tier*.038);
    hiss(t,.29,.19,{from:1900+tier*265,to:710,attack:.02,wet:.095});
    for(let i=0;i<1+tier;i++)bell(1850+i*330,t+.05+i*.039,.25,.028+tier*.006,.27);
  }else if(kind==='flip'){
    hiss(t,.18,.126,{from:730,to:3800,q:.83,attack:.044,wet:.08});
    hiss(t+.115,.11,.052,{type:'lowpass',from:2700,to:900,wet:.08});
  }else if(kind==='swell'){
    hiss(t,1.18,.125,{from:420,to:2050,q:.64,attack:.77,wet:.36});
    pad(['D3','A3','D4'],t,1.42,.043);
    tone('sine',185,370,t+.4,.73,.053,.28,.48);
  }else if(kind==='ssrIntro'){
    hiss(t,.38,.13,{from:860,to:6700,attack:.3,wet:.38});
    thump(t+.33,143,60,.68,.32);
    pad(['D3','A3','D4','Fs4'],t+.34,1.76,.045);
    arp(['A4','D5','Fs5','A5','D6','Fs6'],.067,.073,.7,.42);
  }else if(kind==='urBuild'){
    const starts=[.45,1.2,1.8,2.25],pitches=['D4','Fs4','A4','D5'];
    hiss(t,1.98,.13,{from:560,to:6300,q:.74,attack:1.62,wet:.42});
    tone('sine',147,293,t,1.98,.114,.26,1.65);
    starts.forEach((start,i)=>{
      thump(t+start,144+i*11,65,.3,.23+i*.061);
      bell(NOTE[pitches[i]],t+start+.045,.38,.084+i*.013,.47);
    });
    arp(['D5','Fs5','A5','D6','E6','Fs6'],.067,.088,.42,1.46);
  }else if(kind==='urDrop'){
    thump(t,182,61,.58,.67);
    hiss(t,.83,.215,{type:'lowpass',from:5700,to:350,wet:.45});
    pad(['D3','A3','D4','Fs4','A4','Cs5'],t,2.05,.06);
    arp(['D7','A6','Fs6','D6','A5','Fs5'],.066,.14,.79,.055);
    for(let wave=0;wave<4;wave++){
      const start=.9+wave*.95;
      arp(wave<2?['D5','Fs5','A5','D6']:['Fs5','A5','D6'],.075,.071,.38,start);
      thump(t+start+.42,156,70,.24,.19);
    }
  }else if(kind==='urShimmer'){
    hiss(t,1.07,.105,{type:'highpass',from:2800,to:5400,attack:.3,wet:.42});
    arp(['Fs6','D7','A6','E6','D7','Fs6'],.135,.06,.43,.05);
  }else if(kind==='urLand'){
    thump(t,166,69,.45,.44);hiss(t,.44,.13,{from:3500,to:760,wet:.37});
    pad(['D3','A3','D4','Fs4','A4'],t,1.48,.061);
    arp(['D5','Fs5','A5','D6','A6','D7'],.061,.12,.88,.056);
  }else if(kind==='reveal'){
    if(tier===0){bell(NOTE.A5,t,.24,.074,.19);hiss(t,.07,.045,{from:2300,to:960,wet:.05});}
    else if(tier===1){arp(['D5','A5','D6'],.079,.103,.4);}
    else if(tier===2){
      thump(t,158,73,.26,.25);pad(['D4','A4','Fs4'],t,.86,.036);
      arp(['D5','Fs5','A5','D6','Fs6'],.076,.118,.54,.029);
    }else if(tier===3){
      thump(t,181,66,.35,.36);pad(['D3','A3','D4','Fs4','A4'],t,1.18,.05);
      arp(['D5','Fs5','A5','D6','Fs6','A6'],.07,.13,.68,.041);
      bell(NOTE.D7,t+.48,.75,.11,.49);
    }else{
      thump(t,187,63,.48,.49);pad(['D3','A3','D4','Fs4','A4'],t,1.48,.061);
      arp(['D5','E5','Fs5','A5','Cs6','D6','Fs6','A6','D7'],.058,.13,.84,.027);
    }
  }
}
function tearStart(){
  if(!audio()||tearNodes||audioEngine.active.size>=MAX_SOUND_SOURCES)return;
  const {context,noise,ui}=audioEngine;
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
  source.buffer=noise;source.loop=true;
  filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=1.05;
  gain.gain.value=0;
  ui.play(source,context.currentTime,null,gain,filter);
  tearNodes={source,filter,gain,lastGrain:-Infinity};
}
function tearDrive(speed,p){
  if(!audio())return;
  if(!tearNodes)tearStart();
  if(!tearNodes)return;
  const t=audioEngine.context.currentTime,{gain,filter}=tearNodes;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(Math.min(.25,speed*5.5),t,.015);
  gain.gain.setTargetAtTime(0,t+.065,.04);
  filter.frequency.setTargetAtTime(1500+p*2500,t,.025);
  if(speed>.005&&t-tearNodes.lastGrain>=.045){
    audioEngine.ui.hiss(t,.045,.09+Math.min(speed,.1)*.45,{from:2300+AUDIO_NOISE()*2800,q:2.65,wet:.07});
    tearNodes.lastGrain=t;
  }
}
function tearStop(){
  if(!tearNodes)return;
  const {source,gain}=tearNodes,t=audioEngine.context.currentTime;tearNodes=null;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0,t,.012);source.stop(t+.065);
}
function onAudioGesture(event){
  if(!event.isTrusted||(event.type==='pointerdown'&&event.pointerType!=='mouse'))return;
  startGameAudio();
  if(typeof startBgm==='function')startBgm();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(isIosAudio&&audioEngine)audioNeedsRebuild=true;stopGameAudio(true);}});
window.addEventListener('pagehide',()=>stopGameAudio(true));
// Pointer release unlocks audio on touch devices where pointer-down does not grant activation.
for(const event of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(event,onAudioGesture,{capture:true,passive:true});
}

/* ---------- 主题 BGM：顶部胶囊按钮单独控制，不跟音效开关联动 ---------- */
const BGM_STORAGE_KEY='nikke-card-archive-bgm-v1';
const BGM_FILE='bgm/card_theme.ogg';
const BGM_VOLUME=.16;
let bgmElement=null,bgmWanted=false,bgmFadeTimer=0;
try{bgmWanted=localStorage.getItem(BGM_STORAGE_KEY)==='1';}catch(e){}
function bgmEnabled(){return bgmWanted;}
function bgmAudio(){
  if(bgmElement)return bgmElement;
  const audio=new Audio(nikkeAssetUrl(BGM_FILE));
  audio.loop=true;audio.preload='auto';audio.volume=0;
  // 浏览器拒绝自动播放时会抛错，等下一次点击/按键再重试。
  audio.addEventListener('playing',()=>bgmFadeTo(BGM_VOLUME,900));
  bgmElement=audio;
  return audio;
}
function bgmFadeTo(target,ms=420){
  if(!bgmElement)return;
  clearInterval(bgmFadeTimer);
  const audio=bgmElement,from=audio.volume,steps=Math.max(1,Math.round(ms/40));
  let step=0;
  bgmFadeTimer=setInterval(()=>{
    step++;
    const k=step/steps;
    audio.volume=Math.max(0,Math.min(1,from+(target-from)*Math.min(1,k)));
    if(k>=1)clearInterval(bgmFadeTimer);
  },40);
}
function startBgm(){
  if(!bgmWanted||document.hidden)return;
  const audio=bgmAudio();
  if(!audio.paused)return;
  audio.volume=0;
  const played=audio.play();
  if(played&&typeof played.catch==='function')played.catch(()=>{});
}
function stopBgm(){
  if(!bgmElement||bgmElement.paused)return;
  bgmFadeTo(0,320);
  const audio=bgmElement;
  setTimeout(()=>{if(audio!==bgmElement||bgmWanted)return;audio.pause();},360);
}
function updateBgmButton(){
  const button=byId('bgmButton');
  if(!button)return;
  button.setAttribute('aria-pressed',String(bgmWanted));
  button.classList.toggle('bgm-on',bgmWanted);
  button.title=bgmWanted?'关闭 BGM':'开启 BGM';
  button.setAttribute('aria-label',bgmWanted?'背景音乐播放中':'背景音乐已关闭');
}
function toggleBgm(){
  if(bgmWanted){bgmWanted=false;stopBgm();}
  else{bgmWanted=true;startBgm();}
  try{localStorage.setItem(BGM_STORAGE_KEY,bgmWanted?'1':'0');}catch(e){}
  updateBgmButton();
  return bgmWanted;
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(bgmElement)bgmElement.pause();}
  else startBgm();
});
window.addEventListener('pagehide',()=>{if(bgmElement)bgmElement.pause();});
updateBgmButton();
startBgm();
