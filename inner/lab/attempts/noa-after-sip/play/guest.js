/* The date and the soda chapter share a single camera, audio transport and character rig.
   Only an explicit, consented action uses the guest API. */
'use strict';
function WindowTalk({draw,sound,motion:M,hasAudio,full,stopGame,backToGame,readCup,collect}){
 const $=id=>document.getElementById(id),show=(id,yes)=>{$(id).hidden=!yes};
 const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
 const press=(id,f)=>$(id).addEventListener('click',f);
 const view=$('view'),stage=$('meet'),draft=$('draft'),panel=$('diary');
 const {scene,trail,captions,reset,match}=WindowLines();
 const names=['樱桃','青柠','香橙'];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const embedded=window.parent!==window&&new URLSearchParams(location.search).has('film');
 const frameOwner=embedded?window.frameElement:null;
 const isFile=location.protocol==='file:';
 const unit=x=>Math.min(1,Math.max(0,x)),ease=x=>unit(x)**2*(3-2*unit(x));
 const now=()=>performance.now()/1000,enc=new TextEncoder();
 let active=false,suspended=false,wasPlaying=false,hiddenByFilm=!!frameOwner?.hidden;
 let session='',since=0,expiry=0,waiting='',pending=null,history=[],turns=[];
 let ai=false,work='talk',keyBefore='',outage=false;
 let speech=null,seq=0,utter=null,synthVoice=null,lastTalk=null,tap=-8;
 let current='start',pick=[],localPick=[],starters=[],cut=null,clock=0,air=0,prev=0,lastDraw=-10,first=true;
 let mood='warm',gaze=0,side=0,cardNo=0,feedbackTimer=0;
 const host='https://noa-pet-api-643360244067.asia-east1.run.app';
 const key='yluna-noa-session-v1';
 const topics=[
  {name:'樱桃',group:'相处',lines:[
   '第一次见面，站长更喜欢提前约好行程，还是走到哪儿算哪儿？',
   '遇到一件特别开心的事，站长会怎么和喜欢的人分享？',
   '忙碌的一天结束后，站长喜欢怎样被关心？',
   '两个人不说话也很自在，站长喜欢这样的相处吗？',
   '如果彼此意见不一样，站长更希望怎么把事情说开？',
   '如果两个人的爱好很不一样，站长会怎么安排一起度过的时间？'
  ]},
  {name:'青柠',group:'日常',lines:[
   '如果周六下午完全空下来，站长通常会怎么过？',
   '最近有什么不起眼的小事，能让站长开心一整天？',
   '累的时候，站长通常做什么让自己放松下来？',
   '如果只是安静地坐一会儿，站长会选一个什么样的地方？',
   '苏州有哪些地方，是站长愿意带朋友去第二次的？',
   '冬天和朋友出门，站长最期待的一件小事是什么？'
  ]},
  {name:'香橙',group:'好奇心',lines:[
   '如果只给我看一件作品，站长会选什么？',
   '站长最近学会了什么，特别想和别人分享？',
   '不赶进度的时候，站长喜欢慢慢琢磨什么？',
   '如果两个人一起学点新东西，站长会想尝试什么？',
   '站长怎么会想到做一个能碰杯的汽水铺？',
   '站长最近对什么问题特别好奇？'
  ]}
 ];
 // Second deck invites a reflection, without guessing anything about the visitor.
 const questions=[
  ['怎样才能自然地聊起彼此想要的相处方式？','如果想把好消息分享给对方，怎样开场比较自然？','怎么和对方说，疲惫的时候我更希望有人听我说？','如果两个人都喜欢安静，怎么让第一次见面更自在？','在一段关系里，怎样聊彼此需要的独处时间？','我想先从朋友做起。怎样把这句话说清楚？'],
  ['想一起度过一个简单的周末，可以从聊什么开始？','我想聊聊能让人开心的小事，你会怎么问我？','怎么告诉对方，忙完后我偶尔需要自己放空一下？','安静坐一会儿也是约会吗？我想聊聊这个。','我想聊聊两个人各自喜欢的日常节奏。','第一次一起散步，怎样让对方自在地选条路线？'],
  ['我想和对方分享自己的兴趣，从哪里聊起比较自然？','我最近有个小小的收获。愿意先听我讲讲吗？','两个人都很忙时，怎样给共同的爱好留点时间？','我想和喜欢的人一起学点东西。有什么自然的开场？','如果兴趣不同，怎么找到两个人都想尝试的事？','我想聊聊自己对未来的好奇心，你会从哪儿问起？']
 ];

 const encoder=enc;
 function brief(t){
  let out='',n=0;
  for(const ch of t){const size=encoder.encode(ch).length;if(n+size>700)break;out+=ch;n+=size}
  return out;
 }
 function requestID(){
  if(crypto.randomUUID)return crypto.randomUUID();
  const a=crypto.getRandomValues(new Uint8Array(16));
  a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;
  return Array.from(a,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('');
 }
 async function post(path,value,bearer){
  if(!['/v1/session','/v1/intro/guest/start','/v1/intro/guest/chat','/v1/intro/guest/withdraw'].includes(path))throw Error('route');
  const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),60000);
  const headers={'Content-Type':'application/json'};
  if(bearer)headers.Authorization='Bearer '+bearer;
  try{
   const r=await fetch(host+path,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
    referrerPolicy:'no-referrer',headers,body:JSON.stringify(value),signal:ctl.signal});
   const data=await r.json().catch(()=>null);
   if(!r.ok||!data)throw Object.assign(Error('visitor_service'),{status:r.status,code:data?.code});
   return data;
  }finally{clearTimeout(timeout)}
 }
 async function start(){
  let token='';
  try{token=localStorage.getItem(key)||''}catch{}
  for(let i=0;i<2;i++){
   if(!token){
    const info=await post('/v1/session',{});
    if(!info.token||typeof info.token!=='string')throw Error('session');
    token=info.token;try{localStorage.setItem(key,token)}catch{}
   }
   try{
    const r=await post('/v1/intro/guest/start',{adult:true,agreedToChat:true},token);
    if(typeof r.session!=='string'||!r.session)throw Error('start');
    return r.session;
   }catch(err){
    if(i||err.status!==401||err.code!=='invalid_session')throw err;
    try{if(localStorage.getItem(key)===token)localStorage.removeItem(key)}catch{}
    token='';
   }
  }
 }

 const isHere=()=>active&&!hiddenByFilm&&!document.hidden&&!panel.open;
 const add=(who,msg,kind)=>{
  if(!msg)return;
  turns.push({who,msg,kind});if(turns.length>64)turns.shift();
 };
 function tell(msg,ms=0){
  clearTimeout(feedbackTimer);text('notice',msg);show('notice',!!msg);
  if(msg&&ms)feedbackTimer=setTimeout(()=>tell(''),ms);
 }
 function wrapDraft(){
  // Fit two complete lines in the same footprint; keep the caret visible on longer drafts.
  const saved=draft.scrollTop;
  draft.classList.remove('wrapped');
  if(!draft.value||!draft.clientWidth)return;
  if(draft.scrollHeight>draft.clientHeight+1){
   draft.classList.add('wrapped');
   draft.scrollTop=document.activeElement===draft&&draft.selectionEnd===draft.value.length?draft.scrollHeight:saved;
  }
 }
 function resize(){
  const v=visualViewportAvailable();
  const h=Math.round(v?.height||innerHeight),width=innerWidth;
  const top=Math.round(v?.offsetTop||0);
  const typing=document.activeElement===draft;
  const narrow=h<530&&width>=540&&width>h*1.17;
  const keyboard=h<530&&!narrow;
  const root=document.documentElement;
  root.style.setProperty('--visibleHeight',h+'px');
  root.style.setProperty('--topInset',top+'px');
  root.classList.toggle('wideDate',narrow&&!keyboard);
  root.classList.toggle('tinyDate',keyboard);
  root.classList.toggle('slimDate',h<=660);
  root.classList.toggle('writingDate',typing);
  // Reserve space for input and caption even when the software keyboard
  // changes the visual viewport. The image is only cropped at its sides.
  const safe=getComputedStyle(document.body);
  const outer=Math.max(240,width-(width<700?18:36)-Math.ceil(parseFloat(safe.paddingLeft)+parseFloat(safe.paddingRight)));
  // Anchor the camera to the viewport. Cards, speech and controls have different heights.
  const reserve=narrow?55:keyboard?(typing?session?201:173:260):width<=730?(h<=660?268:286):h<=660?273:301;
  let side=0,w,hpic;
  if(narrow&&!keyboard){
   side=Math.min(384,Math.max(265,Math.round(outer*.39)));
   hpic=Math.round(Math.min(h-55,Math.max(1,outer-side)*1.045));
   w=Math.min(outer,Math.floor(hpic*16/9)+side);
  }else{
   hpic=Math.floor(Math.min(outer*1.025,719,Math.max(102,h-reserve)));
   w=Math.min(outer,Math.floor(hpic*16/9));
   if(w<Math.min(outer,350)||keyboard){
    w=Math.min(outer,Math.max(308,Math.floor(hpic*16/9)));
    if(keyboard&&typing)w=Math.min(outer,520);
   }
  }
  root.style.setProperty('--dateTop',Math.max(0,Math.floor((h-hpic-reserve)/2))+'px');
  root.classList.toggle('compactTitle',w<630);
  root.style.setProperty('--dateWidth',w+'px');
  root.style.setProperty('--dateHeight',hpic+'px');
  root.style.setProperty('--dateSide',side+'px');
  wrapDraft();
  if(typing){
   requestAnimationFrame(()=>{
    if(document.activeElement!==draft||!active)return;
    const box=draft.getBoundingClientRect();
    if(box.bottom>h+top-3||box.top<top)draft.scrollIntoView({block:'nearest',inline:'nearest'});
   });
  }
 }
 function visualViewportAvailable(){return window.visualViewport}
 function detectVoice(){
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined')return;
  try{
   const list=speechSynthesis.getVoices().filter(v=>v.localService&&/^zh([_-](CN|Hans|TW))?$/i.test(v.lang));
   synthVoice=list.find(v=>/huihui|yaoyao|xiaoxiao|ting.?ting|meijia|hanhan|晓晓|慧慧|婷婷/i.test(v.name))||list[0]||null;
   show('readOption',!!synthVoice);
  }catch{}
 }
 function stopVoice(){
  if(utter){utter.onend=utter.onerror=utter.onboundary=null;utter=null;try{speechSynthesis.cancel()}catch{}}
 }
 function localVoice(s){
  if(!synthVoice||!synthVoice.localService||!$('readAloud').checked||s.kind==='你'||s.pose==='hush'||s.pause||sound.muted||!isHere())return;
  try{
   const vocal=new SpeechSynthesisUtterance(s.str);
   utter=vocal;vocal.voice=synthVoice;vocal.lang=synthVoice.lang;vocal.rate=1;vocal.pitch=1.03;
   vocal.onboundary=e=>{if(utter===vocal&&s===speech&&e.name==='word'){
    const index=Array.from(s.str.slice(0,e.charIndex)).length;
    s.sync={at:clock,pos:s.spans[index]?.at||0};
   }};
   vocal.onend=vocal.onerror=()=>{if(utter===vocal){utter=null;s.sync=null;s.duration=Math.min(s.duration,clock-s.start+.15)}};
   speechSynthesis.speak(vocal);
  }catch{utter=null}
 }
 // Divide at punctuation first. Long unbroken answers and emoji remain readable.
 function pages(value){
  const size=Math.min(43,Math.max(22,Math.floor((stage.clientWidth-58)/17)*2-3));
  const glyphs=Array.from(value.trim()),parts=[];
  let a=0;
  while(a<glyphs.length){
   let b=Math.min(a+size,glyphs.length),cutAt=-1;
   if(b<glyphs.length){
    for(let i=b-1;i>=a+Math.floor(size*.48);i--)if(/[。！？!?；\n]/.test(glyphs[i])){cutAt=i+1;break}
    if(cutAt<0)for(let i=b-1;i>=a+Math.floor(size*.58);i--)if(/[，、：,\s]/.test(glyphs[i])){cutAt=i+1;break}
    if(cutAt>0)b=cutAt;
    if(/[」”’）。，！？]/.test(glyphs[b]||''))b++;
   }
   const page=glyphs.slice(a,b).join('').trim();if(page)parts.push(page);
   a=b;
  }
  return parts.length?parts:['…'];
 }
 function emphasis(msg){
  if(/抱歉|累|慢慢|辛苦|压力|难过|不开心|害怕|别急|烦恼/.test(msg))return 'soft';
  if(/好奇|怎么|愿意|想不想|[？?]$/.test(msg))return 'curious';
  if(/开心|真好|笑|太好了|快乐|很棒/.test(msg))return 'happy';
  if(/喜欢|约会|心动|见面/.test(msg))return 'shy';
  return 'warm';
 }
 function syllables(str){
  const spans=[];let time=.14;
  for(const [i,ch] of Array.from(str).entries()){
   const stop=/[ …，。、：；！？，.!?;:—\s「」“”]/.test(ch);
   const hold=stop?(/[。…！？!?]/.test(ch)?.29:.16):/[a-zA-Z0-9]/.test(ch)?.083:.143+.013*Math.sin(i*3.89);
   const group=stop?0:/[杯不朋碰吗满慢明没每吧么陪别门把闭猫边本美秘怕]/.test(ch)?1:
    /[哦我多有又和都坐过说好手后候诺你呢小口走喝或雪]/.test(ch)?2:/[一里起你喜气听记见心第是去星已天边]/.test(ch)?3:4;
   spans.push({at:time,end:time+hold,ch,group});time+=hold;
  }
  return {spans,total:time};
 }
 function drawText(who,msg,kind){
  text('speaker',who);text('sourceMark',kind);
  text('dialogue',msg);
  stage.dataset.source=kind==='AI 回复'?'answer':kind==='本地剧情'?'local':kind==='原声'?'voice':kind==='等候'?'thinking':'other';
 }
 function page(s,i){
  stopVoice();
  const str=s.pages[i],{spans,total}=syllables(str);
  Object.assign(s,{str,i,start:clock,spans,total,duration:Math.max(1.3,total+.06),sync:null,done:false});
  drawText('诺亚',str,s.kind);
  show('nextLine',s.pages.length>1);
  show('replayLine',s.pages.length===1);
  if(s.pages.length>1){$('nextLine').querySelector('span').textContent=(i+1)+' / '+s.pages.length;
   $('nextLine').setAttribute('aria-label',i===s.pages.length-1?'从头重看':'下一句')}
  stage.dataset.page=String(i+1);stage.dataset.count=String(s.pages.length);
  if(!reduce.matches)$('dialogue').animate?.([{opacity:.48,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:190});
  localVoice(s);
 }
 function reply(msg,pose='warm',kind='本地剧情',log=true){
  stopVoice();
  mood=pose;const s={pages:pages(msg),kind,pose,id:++seq,msg};
  if(log)add('诺亚',msg,kind);
  speech=s;lastTalk={msg,pose,kind};
  page(s,0);lastDraw=-10;
 }
 function suggestions(msg=''){
  const direct=/周末|放假|休息日|假期/.test(msg);
  const work=/作品|项目|创作|动画|游戏/.test(msg);
  const social=/相处|恋爱|约会|关心|一起|关系/.test(msg);
  const first=direct?['约他出门','如果想约站长一起出门，怎样开口比较自然？']:
   work?['聊聊灵感','站长做这个作品的灵感来自哪里？']:
   social?['聊聊日常',topics[1].lines[0]]:['他的周末',topics[1].lines[0]];
  const second=social?['他的兴趣',topics[2].lines[1]]:
   trail.date?['试着邀约','如果想约对方'+({walk:'沿河散步',book:'逛书店',film:'看场电影'})[trail.date]+'，该怎么开口？']:
   ['聊聊相处',topics[0].lines[0]];
  return [first,second];
 }
 function choices(opts=localPick){
  localPick=opts.slice(0,3);
  if(ai){
   starters=suggestions(history.at(-2)?.content);
   pick=['askFirst','askSecond','toast'];
  }else pick=localPick;

  for(let i=0;i<3;i++){
   const id='option'+i,k=pick[i];show(id,!!k);
   if(!k)continue;
   const sample=ai&&i<2?starters[i]:null;
   $(id).dataset.action=k;text(id,sample?sample[0]:captions[k]||k);
   if(sample)$(id).title='填入草稿：'+sample[1];else $(id).removeAttribute('title');
   $(id).classList.toggle('special',/^(drink|toast|celebrate|askCard|invite)$/.test(k));
  }
 }
 // Direction changes before head motion. The hands stay on the glass.
 function acting(typing){
  const s=speech,age=s?clock-s.start:0,thinking=waiting==='chat';
  const phase=s?.sync?Math.min(s.total,s.sync.pos+(clock-s.sync.at)*.85):age;
  const timed=!thinking&&s&&!s.done&&age>=0&&age<s.duration&&phase<=s.total;
  const pose=thinking?'think':typing?'read':mood;
  const still=reduce.matches;
  const slow=still?0:Math.sin(air*1.11);
  const attack=ease(age/.18),release=1-ease((age-(s?.duration||0))/.64);
  const g=timed?attack:!thinking&&s?attack*release:0;
  const shy=pose==='shy',soft=pose==='soft'||pose==='hush',joy=pose==='happy',q=pose==='curious';
  const nod=SnowNotes.beat(age,.08,.38,.55,.93)+(timed?.28*SnowNotes.beat(age,1.42,1.72,1.9,2.25):0);
  const glance=SnowNotes.beat(age,.02,.13,.35,.76);
  const pulse=SnowNotes.beat(clock-tap,0,.16,.28,.67);
  const smile=joy?.35:shy?.18:soft?-.08:q?.04:.1;
  const lookDown=thinking?1:typing?.75:shy?.85*glance:0;
  const blink=Math.max(SnowNotes.pulse(clock-tap,.034),s&&pose!=='hush'?SnowNotes.pulse(age,s.duration+.026):0);
  const zero=[0,0,0,0,0];let lips=zero;
  if(timed&&pose!=='hush'&&!s.pause){
   const j=s.spans.findIndex(a=>a.end>phase),a=s.spans[j];
   if(a&&a.group>0&&phase>a.at){
    const f=(phase-a.at)/(a.end-a.at),close=a.group===1;
    const open=Math.sin(Math.PI*(close?unit((f-.25)/.75):f))**.85;
    const shape=a.group===2?.64:a.group===3?.56:1;
    const amount=(.15+.27*open)*shape*(soft?.74:1)*(joy?1.11:1)*(j%4===0?1.1:1);
    lips=[(close&&f<.3?0:amount)*g,a.group===2?.62:.1,a.group===3?.52:.08,a.group===2?.39:0,close?.3:0];
   }
  }
  if(still)return {x:0,y:0,dx:0,dy:0,tilt:0,blink:0,grin:smile*.4,blush:0,lips:zero};
  return {x:-2.35*lookDown+g*glance*(q?1.23:-1.06)+.25*slow+gaze,
   y:3.23*lookDown+(soft?.82:0)*g+.71*nod-.43*g,
   tilt:(q?1.19:shy?-.97:soft?.85:joy?.65:.26)*g+.36*nod-.8*lookDown+1.04*pulse,
   dx:.72*slow+(shy?-1.63:q?1.13:-.68)*g-.96*lookDown,
   dy:2.25*lookDown+nod*(joy?3.43:2.13)+.8*slow+.7*pulse-.54*g,
   grin:smile*(.21+.79*g)+.27*pulse-(thinking?.23:0),blush:(shy?.72:joy?.37:.13)*g,blink,lips};
 }
 function viewMode(){
  stage.dataset.path=current;stage.dataset.mode=ai?'ai':'local';
  stage.dataset.session=session?'open':'none';
  stage.dataset.waiting=waiting||'idle';
  document.documentElement.dataset.scene=active?'story':'soda';
  const busy=!!waiting,gate=work==='allow',cards=work==='cards',talk=work==='talk',playing=!!cut;
  stage.dataset.panel=work;
  if(talk&&!playing)choices();
  show('choices',talk&&!playing);show('talkDock',talk&&!playing);
  show('permission',gate);show('deck',cards);
  show('watchBar',playing);
  show('replayLine',!gate&&!cards&&!playing&&!busy&&!!speech&&speech.pages.length===1);
  show('nextLine',!gate&&!cards&&!playing&&!busy&&!!speech&&speech.pages.length>1);
  show('captionBox',talk||playing);
  $('goBack').disabled=busy;
  $('backlog').disabled=busy;$('rules').disabled=busy;
  for(const id of ['connect','adult','agree','neverMind','option0','option1','option2','cards','modeSwitch','restartDate'])$(id).disabled=busy;
  draft.readOnly=busy;
  $('send').disabled=busy||!draft.value.trim();
  $('withdraw').disabled=busy||playing;
  $('draft').placeholder=ai?'发给 AI…':'写给诺亚…';
  $('modeSwitch').querySelector('span').textContent=ai?'回剧情':session?'继续 AI':'AI 对话';
  $('modeSwitch').title=ai?'回到本地剧情':'切换到 AI 对话';
  $('modeSwitch').setAttribute('aria-pressed',String(ai));
  $('talkOpen').classList.toggle('hasSession',!!session);text('meetLabel',session?'继续聊聊':'恋爱先聊聊');
  text('connect',waiting==='start'?'正在连接…':'开启 AI 对话');
  text('withdraw',waiting==='exit'?'撤回中…':'结束并撤回');
  show('withdraw',!!session&&!playing);show('localContinue',talk&&outage&&!!draft.value.trim()&&!busy&&!playing);
  show('sceneFoot',!playing);
  text('statusNote',cards?'只填草稿，不会自动发送。':outage?'':busy?waiting==='chat'?'等候 AI 回复…':'正在处理…':ai?'AI 对话 · 点发送才会提交':session?'本地剧情 · 会话保留中':'轻点诺亚，或碰一下你手边的杯子');
  $('voice').setAttribute('aria-pressed',String(!sound.muted));
  $('voice').title=sound.muted?'开启原声':'静音';
  $('voice').setAttribute('aria-label',$('voice').title);
  $('voice').querySelector('use').setAttribute('href',sound.muted?'#ic-mute':'#ic-sound');
  $('voice').disabled=!hasAudio;
  for(const id of ['respond','cheers'])show(id,active&&talk&&!busy&&!playing);
  $('cheers').classList.toggle('call',current==='raise');
  show('filmLink',!embedded&&!isFile);
  $('restartDate').disabled=!!session||!!cut||busy;
  $('restartDate').title=session?'结束并撤回后可以重玩':'从开场重玩';
  if(playing)text('clipPause',cut.paused?'继续':'暂停');
  if(active)resize();
 }
 function startClip(type){
  stopVoice();speech=null;work='talk';tell('');
  const from=type==='sip'?4.39:type==='greet'?.03:35.58;
  const to=type==='sip'?14.98:type==='greet'?2.2:39.55;
  cut={type,from,to,t:from,paused:false,route:null,pre:current};
  sound.go(0,from,to,1);
  drawText('诺亚',type==='sip'?'三、二、一……':type==='greet'?'老师，晚上好。':'对了，今天过得怎么样？','原声');
  text('clipSkip',type==='sip'?'回到对话':'跳过这句');
  viewMode();lastDraw=-10;
 }
 function finishClip(){
  if(!cut)return;
  const {type,route}=cut;cut=null;sound.stop();
  if(type==='sip'){
   if(route!==null){trail.form=route===1?'D':'Q';go('after',false)}
   else go('laterDrink',false);
  }else if(type==='greet'){
   add('诺亚','老师，晚上好。','原声');go('hello',false);
  }else{
   const s=scene.day();current='day';choices(s.options);
   add('诺亚',s.text,'原声');lastTalk={msg:s.text,pose:s.pose,kind:'原声'};speech=null;
   drawText('诺亚',s.text,'原声');mood=s.pose;viewMode();
  }
  lastDraw=-10;
 }
 function toggleCut(yes){
  if(!cut||cut.paused===yes)return;
  if(yes){cut.t=sound.time();sound.stop();cut.paused=true}
  else if(cut.t<cut.to-.001){cut.paused=false;sound.go(cut.route??0,cut.t,cut.to,1)}
  else finishClip();
  viewMode();
 }
 function position(id,pos,max=.93){
  const xy=M.project(pos),el=$(id);
  el.style.left=Math.max(.08,Math.min(.92,xy[0]))*100+'%';
  el.style.top=Math.max(.12,Math.min(max,xy[1]))*100+'%';
 }
 function tick(time){
  if(!active)return;
  if(!isHere()){prev=time;return}
  if(time-lastDraw<(cut&&!cut.paused?1/62:reduce.matches?1/12:speech&&!speech.done?1/36:1/24))return;
  const dt=Math.min(.20,Math.max(0,time-(prev||time)));clock+=dt;prev=lastDraw=time;
  if(!reduce.matches)air+=dt;
  const speaking=speech&&!speech.done;
  if(cut&&!cut.paused){
   cut.t=sound.time();
   if(cut.type==='sip'&&cut.route===null&&cut.t>=M.deal){
    cut.route=M.roll();sound.branch(cut.route);
   }
   if(cut.t>=cut.to-.00001)finishClip();
  }
  let s;
  if(cut){
   const c=cut,short=c.type==='sip';
   s=draw(c.t,{route:c.route??0,cameo:short,flavor:trail.flavor,choice:1,air,live:0});
   if(short){
    // Only the third line belongs to the sip; leave the adjacent film cues in the full chapter.
    const spoken=s.line===2?s.words:'';
    const line=spoken||(c.t<5.02?'三、二、一……':c.t<8.48?'叮。':c.t<10.88?'她抿了一小口。':c.t<12.52?'杯底还剩一个小气泡。':c.t<14.55?c.route===1?'桌上多了一团雪。':'杯子忽然变得好大。':'诺亚又坐回你对面。');
    drawText(spoken?'诺亚':'窗边',line,spoken?'原声':'本地剧情');
    if(s.actions.length)collect(s,c.route??0,trail.flavor);
   }
   stage.dataset.phase=c.paused?'pause':c.type;
   stage.dataset.clip=String(c.t.toFixed(3));stage.dataset.route=c.route===null?'pending':String(c.route);
  }else{
   const linger=utter&&speech&&clock-speech.start<speech.duration*2+4;
   if(speaking&&speech&&clock-speech.start>=speech.duration&&!linger)speech.done=true;
   if(speech?.done&&speech.i+1<speech.pages.length&&clock-speech.start>speech.duration+.88)page(speech,speech.i+1);
   const typing=document.activeElement===draft&&!waiting;
   const expression=acting(typing);
   s=draw(39.55,{route:trail.form==='D'?1:0,flavor:trail.flavor,quiet:true,
    air,live:reduce.matches?0:air,answer:0,performance:expression,
    tap:reduce.matches?0:SnowNotes.pulse(clock-tap,.065)});
   position('respond',s.target,.8);position('cheers',s.g.attach(0,-83),.902);
   stage.dataset.phase=waiting==='chat'?'thinking':typing?'listening':speech&&!speech.done&&mood!=='hush'?'speaking':'idle';
   stage.dataset.clip='';stage.dataset.route=trail.form==='D'?'1':trail.form==='Q'?'0':'pending';
  }
  stage.dataset.form=s.form;stage.dataset.viseme=Number(s.lips[0]).toFixed(3);
  stage.dataset.pose=mood;
 }
 function go(k,record=true){
  if(waiting||cut||!active)return;
  if(ai&&(k==='askFirst'||k==='askSecond')){
   putDraft(starters[k==='askFirst'?0:1][1]);return;
  }
  if(record&&captions[k])add('你',captions[k],'选择');
  if(k==='askCard'){openDeck(true);return}
  if(k==='toast'){startClip('sip');return}
  if(k==='day'&&!reduce.matches){current='day';startClip('day');return}
  const flavor=['cherry','lime','orange'].indexOf(k);
  if(flavor>=0){trail.flavor=flavor;k='raise'}
  if(!Object.prototype.hasOwnProperty.call(scene,k))k='free';
  current=k;const line=scene[k]();work='talk';
  choices(line.options);reply(line.text,line.pose);
  tap=clock-.04;
  if(!outage)tell('');viewMode();
 }
 function react(){
  if(cut||waiting||work!=='talk')return;
  if(clock-tap<.44)return;tap=clock;
  if(current==='start'&&!reduce.matches){startClip('greet');return}
  if(!speech||speech.done){
   const word=trail.care==='quiet'?'我在这里。':trail.mood==='tired'?'嗯，我听着。':trail.date?'又想起'+({walk:'那条河边小路',book:'那家旧书店',film:'那场电影'})[trail.date]+'了吗？':'嗯？叫我吗？';
   reply(word,'shy');
  }
 }
 function openDeck(owner=false){
  if(waiting||cut)return;
  if(owner)side=0;
  work='cards';fillDeck();viewMode();
  if(!outage)tell('');
 }
 function fillDeck(){
  const f=trail.flavor;
  text('cardFlavor',names[f]+'汽水');
  $('askOwner').setAttribute('aria-pressed',String(!side));$('tellMe').setAttribute('aria-pressed',String(!!side));
  text('topicText',(side?questions[f]:topics[f].lines)[cardNo]);
  $('takeCard').disabled=!!draft.value.trim();
  if(draft.value.trim())tell('已有草稿，先送出或清空再来抽吧。');
 }
 function dryRun(raw){
  const msg=raw.trim();if(!msg)return;
  ai=false;outage=false;draft.value='';tell('');
  add('你',msg,'本地剧情');go(match(msg,current),false);
 }
 function demoAI(){
  if(waiting||cut)return;
  if(!session){work='allow';tell('');stopVoice();viewMode();return}
  ai=!ai;
  if(!outage)tell('');
  viewMode();
  if(ai)draft.focus({preventScroll:true});
 }
 function forget(msg){
  clearTimeout(expiry);stopVoice();
  session='';pending=null;history=[];since=0;waiting='';outage=false;ai=false;
  turns=[];draft.value='';$('permission').reset();$('transcript').replaceChildren();
  cardNo=side=0;work='talk';reset(readCup());current='start';
  if(cut){cut=null;sound.stop()}
  const a=scene.start();choices(a.options);reply(a.text,a.pose,'本地剧情',false);
  viewMode();tell(msg);
 }
 function valid(){
  if(!session||waiting)return !!session;
  if(Date.now()-since<1800000)return true;
  forget('AI 会话已到时，聊天和草稿已清空。');return false;
 }
 function problem(e,start=false){
  if(e.status===429)return '发送过快或今日共享额度已用完。';
  if(e.status===503)return 'AI 暂时没有接通（503）。';
  if(e.status===400)return '这句话没被接受，请缩短或改写。';
  if(e.code==='origin_denied')return '请从网站正式地址打开。';
  if(e.name==='AbortError')return '等候超时。';
  return start?'暂时无法开始 AI 对话。':'暂时没有收到 AI 回复。';
 }
 async function connect(e){
  e.preventDefault();if(waiting||session||work!=='allow'||!$('adult').checked||!$('agree').checked)return;
  if(isFile){tell('本地文件只演出剧情。请在正式网站开启 AI 对话。');return}
  waiting='start';tell('');viewMode();
  try{
   session=await start();since=Date.now();
   expiry=setTimeout(valid,1800100);pending=null;history=[];outage=false;
   $('permission').reset();ai=true;work='talk';
   reply(draft.value.trim()?'想好怎么说了吗？等你点发送。':'坐近一点吧。想了解站长，还是想说说你的期待？','curious','开场',false);
   tell(draft.value.trim()?'点发送才会把草稿交给 AI。':'选话题填入草稿，也可以自己写。',4100);
  }catch(e){tell(problem(e,true)+'可以回到本地剧情。')}
  finally{waiting='';viewMode()}
 }
 async function send(e){
  e.preventDefault();const msg=draft.value.trim();
  if(waiting||!active||!msg||cut||work!=='talk')return;
  if(encoder.encode(msg).length>1200){tell('消息太长啦，试着分两次说。');return}
  draft.blur();
  if(!ai){dryRun(msg);return}
  if(!valid())return;
  if(!pending||pending.message!==msg)pending={message:msg,requestId:requestID(),history:history.map(row=>({...row}))};
  waiting='chat';tell('');stopVoice();speech=null;outage=false;viewMode();
  drawText('诺亚','我在听。让我想一想……','等候');lastDraw=-10;
  try{
   const answer=await post('/v1/intro/guest/chat',pending,session);
   if(answer.duplicate)throw Object.assign(Error('duplicate'),{duplicate:true});
   if(typeof answer.reply!=='string'||!answer.reply.trim())throw Error('missing_reply');
   const result=answer.reply.trim();
   history.push({role:'user',content:brief(msg)},{role:'assistant',content:brief(result)});
   history=history.slice(-4);pending=null;draft.value='';
   add('你',msg,'AI 对话');choices(['care','drink','askCard']);
   reply(result,emphasis(result),'AI 回复');
  }catch(err){
   if(err.status===401){forget('访客会话已结束，请重新开启。');return}
   outage=true;
   const cause=err.duplicate?'这句话之前已提交过。':problem(err);
   drawText('窗边',cause+'草稿还在，不会自动重发。','未收到回复');
   tell('');
  }finally{waiting='';valid();viewMode()}
 }
 async function withdraw(){
  if(waiting||!session||cut)return;
  waiting='exit';stopVoice();tell('');viewMode();
  try{
   const r=await post('/v1/intro/guest/withdraw',{},session);
   if(r.withdrawn!==true)throw Error('unconfirmed');
   forget('本轮已结束并撤回，对话和草稿已清空。');
  }catch{tell('还未收到撤回确认。请再试一次。')}
  finally{waiting='';viewMode()}
 }
 function recent(){
  const box=$('transcript');box.replaceChildren();
  for(const row of turns){
   const entry=document.createElement('div'),b=document.createElement('b'),p=document.createElement('p');
   b.textContent=row.who+' · '+row.kind;p.textContent=row.msg;
   entry.className=row.who==='你'?'sent':'received';entry.append(b,p);box.append(entry);
  }
  if(!turns.length)box.textContent='还没有对话。';
 }
 function hold(){
  stopVoice();
  if(cut&&!cut.paused){toggleCut(true);suspended=true}
 }
 function unhold(){
  prev=now();lastDraw=-10;
  if(suspended&&cut&&isHere()){suspended=false;toggleCut(false)}
  if(!cut)suspended=false;
 }
 function diary(isRules){
  if(waiting||panel.open)return;
  hold();text('diaryTitle',isRules?'玩法和设置':'回看这一晚');
  show('terms',isRules);show('transcript',!isRules);
  if(!isRules)recent();else detectVoice();
  panel.showModal();
  if(!isRules)$('transcript').scrollTop=$('transcript').scrollHeight;
  else $('terms').scrollTop=0;
 }
 function closeDiary(){
  if(!panel.open)return;
  panel.close();$('transcript').replaceChildren();unhold();
 }
 function enter(){
  if(active)return;
  const c=readCup(),entryTag=[c.state,c.t,c.flavor,c.form,c.answer].join('-');
  wasPlaying=stopGame();active=true;
  document.body.classList.add('atTable');show('dateNav',true);show('meet',true);
  if(embedded)document.documentElement.classList.add('fromFilm');
  if(!first)valid();
  if(first||(!session&&!outage&&!draft.value.trim()&&(entryTag!==keyBefore)&&(c.state==='end'||c.form!=='N'||c.flavor!==trail.flavor))){
   const initial=first;
   first=false;work='talk';reset(c);current='start';cardNo=c.answer||0;
   if(c.answer){
    current=['start','good','tired','stay'][c.answer];
    go(current,false);
   }else if(c.form!=='N')go('after',false);
   else{
    const line=scene.start();choices(line.options);
    reply(initial&&c.state==='home'?line.text:'你那杯'+names[c.flavor]+'汽水还在。我们从哪儿聊起？',line.pose);
   }
  }
  keyBefore=entryTag;
  text('returnLabel',embedded?'回原片':c.state==='home'?'碰杯篇':'回到游戏');
  if(!embedded&&window.location.protocol==='file:')show('filmLink',false);
  window.addEventListener('resize',resize);
  window.visualViewport?.addEventListener('resize',resize);
  window.visualViewport?.addEventListener('scroll',resize);
  viewMode();unhold();tick(prev);
 }
 function leave(){
  if(waiting||!active)return;
  if(embedded&&frameOwner){frameOwner.dispatchEvent(new CustomEvent('return-to-movie'));return}
  if(panel.open)closeDiary();
  if(cut)finishClip();stopVoice();active=false;draft.blur();
  show('respond',false);show('cheers',false);show('dateNav',false);show('meet',false);
  window.visualViewport?.removeEventListener('resize',resize);
  window.visualViewport?.removeEventListener('scroll',resize);window.removeEventListener('resize',resize);
  document.body.classList.remove('atTable');
  document.documentElement.dataset.scene='soda';
  document.documentElement.classList.remove('wideDate','tinyDate','slimDate','writingDate','compactTitle');
  backToGame(wasPlaying,trail.flavor);$('talkOpen').focus({preventScroll:true});
 }
 function advanceText(){
  const s=speech;if(!s||cut||waiting)return;
  page(s,s.i===s.pages.length-1?0:s.i+1);
 }
 for(let i=0;i<3;i++)press('option'+i,()=>{if(work==='talk'&&pick[i])go(pick[i])});
 press('talkOpen',enter);press('goBack',leave);
 press('modeSwitch',demoAI);
 press('neverMind',()=>{work='talk';$('permission').reset();tell('');viewMode()});
 press('respond',react);
 press('cheers',()=>go('toast'));
 press('voice',()=>{
  sound.mute(!sound.muted);if(sound.muted)stopVoice();viewMode();
  if(cut&&!cut.paused){toggleCut(true);toggleCut(false)}
 });
 press('nextLine',advanceText);
 press('replayLine',()=>{if(lastTalk&&!cut&&!waiting)reply(lastTalk.msg,lastTalk.pose,lastTalk.kind,false)});
 press('clipSkip',finishClip);press('clipPause',()=>{if(cut)toggleCut(!cut.paused)});
 press('rules',()=>diary(true));press('backlog',()=>diary(false));press('closeDiary',closeDiary);
 press('restartDate',()=>{
  if(waiting||cut||session)return;
  closeDiary();turns=[];work='talk';ai=false;reset(readCup());side=cardNo=0;
  go('start',false);
 });
 panel.addEventListener('cancel',e=>{e.preventDefault();closeDiary()});
 panel.addEventListener('click',e=>{if(e.target===panel){
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDiary();
 }});
 press('cards',()=>openDeck());
 press('askOwner',()=>{side=0;fillDeck()});press('tellMe',()=>{side=1;fillDeck()});
 press('nextCard',()=>{cardNo=(cardNo+1)%6;fillDeck()});
 press('closeDeck',()=>{work='talk';if(!outage)tell('');viewMode()});
 function putDraft(content){
  if(waiting)return;
  if(draft.value.trim()){tell('已有草稿，先送出或清空再选吧。',2700);return}
  draft.value=content;work='talk';viewMode();
  tell(ai?'草稿可以改。点发送才交给 AI。':'当前走本地剧情，问 AI 请先切换。',4200);
  draft.focus({preventScroll:true});draft.setSelectionRange(0,0);draft.scrollTop=0;
 }
 press('takeCard',()=>putDraft($('topicText').textContent));
 $('permission').addEventListener('submit',connect);
 $('compose').addEventListener('submit',send);
 press('withdraw',withdraw);
 press('localContinue',()=>{if(!waiting&&outage)dryRun(draft.value)});
 draft.addEventListener('input',()=>{
  wrapDraft();
  if(!waiting){$('send').disabled=!draft.value.trim();
   if(outage&&draft.value.trim()!==pending?.message){
    outage=false;tell('');
    if(!speech)drawText('诺亚','嗯，我在。等你想好再说。','本地剧情');
    viewMode();
   }
   if(!outage)tell('');
  }
 });
 draft.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();$('compose').requestSubmit()}
 });
 draft.addEventListener('focus',resize);
 draft.addEventListener('blur',()=>requestAnimationFrame(()=>{if(active)resize()}));
 document.addEventListener('keydown',e=>{
  if(!active||e.isComposing||e.repeat||e.ctrlKey||e.altKey||e.metaKey||panel.open)return;
  if(e.key==='Escape'){
   if(e.target===draft){draft.blur();return}
   if(waiting)return;
   if(work!=='talk'){work='talk';$('permission').reset();tell('');viewMode();return}
   if(cut){finishClip();return}leave();return;
  }
  if(e.target.closest?.('input,textarea,select,[contenteditable]')||waiting)return;
  if(work==='talk'&&!cut&&['1','2','3'].includes(e.key)){e.preventDefault();go(pick[Number(e.key)-1]);return}
  if(e.key===' '&&!e.target.closest?.('button,a')){
   e.preventDefault();if(cut)toggleCut(!cut.paused);else if(speech?.pages.length>1)advanceText();
  }
 });
 function watchVisibility(){
  if(!active)return;
  if(hiddenByFilm||document.hidden)hold();else{valid();resize();unhold()}
 }
 if(frameOwner)frameOwner.addEventListener('movie-visibility',()=>{hiddenByFilm=frameOwner.hidden;watchVisibility()});
 document.addEventListener('visibilitychange',watchVisibility);
 window.addEventListener('pagehide',()=>{
  stopVoice();if(active)hold();
  if(!waiting){if(active)forget('');else{session='';pending=null;history=[];turns=[];draft.value='';first=true;clearTimeout(expiry)}}
 });
 window.addEventListener('pageshow',()=>{if(active){resize();unhold()}});
 return {enter,tick};
}
