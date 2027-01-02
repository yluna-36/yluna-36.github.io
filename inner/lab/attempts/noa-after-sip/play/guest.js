/* The date and the soda chapter share a single camera, audio transport and character rig.
   Only an explicit, consented action sends a message to one selected service. */
'use strict';
// Resolve once per subtitle. A serious turn stays quiet even if a later line is labelled happy.
function chooseNoaReaction({lane,prompt='',zh='',mood='warm',index=0,previous}){
 const all=prompt+'\n'+zh, last=previous?.form;
 const normal=act=>({form:'N',act});
 if(previous?.act==='listen'||/去世|失去|病了|生病|住院|难过|难受|孤独|痛苦|害怕|压力|焦虑|委屈|伤心|失恋|分手|感情结束|拒绝|被拒|离婚|失望|不开心|不高兴|哭|眼泪|吵架|争吵|矛盾|冷战|生气|不愿|不想见|不同意|不舒服|不喜欢|不想谈|别卖萌|不要变|不想多待|不想再待|不想靠近|没什么好庆祝|没心情|别开玩笑|不心动|不想牵手|不要碰|不想碰|不愿意|别再|不要卖萌|自杀|伤害|暴力|骚扰|别碰|边界|不合适|求助|つらい|悲しい|別れ/.test(all))return normal('listen');
 if(/安静|静静|累了|好累|很累|有点累|疲惫|困了|晚安|不想说话|陪.{0,5}坐|休息一会|おやすみ|疲れた/.test(all)||last==='D')
  return index?{form:'D',act:index===1?'cozy':'settle'}:normal('cozy');
 if(/碰杯|干杯|乾杯/.test(all)&&!previous)return normal('toast');
 const playful=/好消息|庆祝|太棒|好开心|生日快乐|恭喜|赢了|好耶|成功了|太好了|哈哈哈|おめでとう/.test(all);
 const tender=/心动|脸红|害羞|牵手|牵.{1,3}手|喜欢你|好想你|舍不得走|多待|再待一会|もう少し一緒/.test(all)
  ||(lane==='intro'&&mood==='shy'&&/约会|浪漫|告白|表白/.test(all));
 if(!index&&(tender||mood==='shy'))return normal('blush');
 if(last==='Q'||(playful&&mood==='happy')||(index&&(tender||(previous?.act==='blush'&&mood==='happy'))&&mood!=='think')){
  const first=last!=='Q';
  const act=first?(tender?'note':'cheer'):mood==='think'?'think':
   (mood==='happy'||mood==='shy')&&previous.act!=='wink'?'wink':'nod';
  return {form:'Q',act};
 }
 if(/记得|笔记|记下|那次|小本子/.test(zh)&&previous?.act!=='note')return normal('note');
 if(/开玩笑|猜猜|保密|逗你|猜对/.test(zh)&&previous?.act!=='wink')return normal('wink');
 return normal(({curious:'curious',think:'think',shy:'blush',happy:'smile',soft:'soft'})[mood]||'nod');
}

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
 const services=WinterChats();
 const choose=new URLSearchParams(location.search);
 const home=isFile||choose.has('local')?'local':choose.has('intro')?'intro':'daily';
 let lane=home,ai=lane!=='local',prior=home==='intro'?'intro':'daily';
 let client=services[lane],waiting='',expiry=0,cooldown=0,turns=[],generation=0;
 const seats=new Map();
 let work='talk',keyBefore='',outage=false;
 let speech=null,seq=0,utter=null,synthVoice=null,lastTalk=null,tap=-8;
 let current='start',pick=[],localPick=[],starters=[],cut=null,clock=0,air=0,prev=0,lastDraw=-10,first=true;
 let mood='warm',gaze=0,side=0,cardNo=0,feedbackTimer=0;
 const topics=[
  {name:'樱桃',group:'相处',lines:[
   '他觉得，怎样的小事算浪漫？',
   '他以前容易被什么样的人吸引？',
   '他怎么看主动表白这件事？',
   '他在陪伴和独处之间怎么看？',
   '两个人意见不一时，他试过什么办法？',
   '他对婚礼有过什么想法？'
  ]},
  {name:'青柠',group:'日常',lines:[
   '站长周末喜欢做什么？',
   '站长提过哪些兴趣？',
   '什么开心的小事让他记了很久？',
   '他想过怎么做旅行纪念册？',
   '站长给小朋友折纸飞机时，发生了什么？',
   '他觉得两个人的家务该怎么分？'
  ]},
  {name:'香橙',group:'好奇心',lines:[
   '第一次见面，他是怎么跟人聊起来的？',
   '他最喜欢的动画里有哪些？',
   '他做手办会在意哪些细节？',
   '他以前对爱情的看法，后来怎么变了？',
   '他读过哪些让他重新思考关系的书？',
   '他为什么想让诺亚递汽水？'
  ]}
 ];
 // Second deck invites a reflection, without guessing anything about the visitor.
 const questions=[
  ['怎样才能自然地聊起彼此想要的相处方式？','如果想把好消息分享给对方，怎样开场比较自然？','怎么和对方说，疲惫的时候我更希望有人听我说？','如果两个人都喜欢安静，怎么让第一次见面更自在？','在一段关系里，怎样聊彼此需要的独处时间？','我想先从朋友做起。怎样把这句话说清楚？'],
  ['想一起度过一个简单的周末，可以从聊什么开始？','我想聊聊能让人开心的小事，你会怎么问我？','怎么告诉对方，忙完后我偶尔需要自己放空一下？','安静坐一会儿也是约会吗？我想聊聊这个。','我想聊聊两个人各自喜欢的日常节奏。','第一次一起散步，怎样让对方自在地选条路线？'],
  ['我想和对方分享自己的兴趣，从哪里聊起比较自然？','我最近有个小小的收获。愿意先听我讲讲吗？','两个人都很忙时，怎样给共同的爱好留点时间？','我想和喜欢的人一起学点东西。有什么自然的开场？','如果兴趣不同，怎么找到两个人都想尝试的事？','我想聊聊自己对未来的好奇心，你会从哪儿问起？']
 ];

 const smallTalk=[
  ['今天发生了件小事，想找你聊聊。','最近有点忙。你会怎么让自己放松？','我们玩个游戏吧，你来出第一题。','如果可以给今天起个名字，你会叫什么？','窗外下雪了，你最先想到的是什么？','你最近有什么开心的事？'],
  ['今天就聊点轻松的吧，你来挑个话题。','想听听你眼里的冬天。','如果周末只有半天，你想怎么过？','你觉得哪种天气最适合散步？','忙完以后，你喜欢一个人待一会儿吗？','想聊聊天，又不知怎么开口。你先问我一句？'],
  ['我们一起想一个很短的故事吧。','给窗边这杯汽水取个名字，好吗？','我想学一件新的事情，你会从什么开始？','如果写一张明信片，你会在上面写什么？','最近想找本书读，陪我挑一挑吧。','今天想听个冷笑话。']
 ];
 const curious=[
  '诺亚，你会怎么形容自己？','记下一个瞬间的时候，你最在意什么？','下雪的时候，你喜欢坐窗边吗？',
  '这三种汽水，你会选哪一杯？','如果换你问我问题，你想知道什么？','聊一件你觉得很可爱的小事吧。'
 ];

 const isHere=()=>active&&!hiddenByFilm&&!document.hidden&&!panel.open;
 const add=(who,msg,kind)=>{
  if(!msg)return;
  turns.push({who,msg,kind});if(turns.length>64)pictures.releaseRow(turns.shift());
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
  const reserve=narrow?55:work==='allow'?(width<440?415:width<750?390:365):keyboard?(typing?ai?201:173:260):width<=730?(h<=660?268:286):h<=660?273:301;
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
 const japanese=WinterVoice({$,show,text,press,tell,showBeat,changed:viewMode,here:isHere,quiet:()=>sound.muted,stopReading,
  view:()=>({streaming:waiting==='stream',ok:active&&ai&&(!waiting||waiting==='stream')&&!cut&&!outage&&work==='talk'&&!isFile,lane,speech,client,voice:client?.voice,outage})});
 function stopVoice(){stopReading();japanese.stop()}
 function stopReading(){
  if(utter){utter.onend=utter.onerror=utter.onboundary=null;utter=null;try{speechSynthesis.cancel()}catch{}}
 }
 function localVoice(s){
  if(s.kind==='AI 回复'||s.kind==='开场')return;
  if(!active||!synthVoice||!synthVoice.localService||!$('readAloud').checked||s.kind==='你'||s.pose==='hush'||s.pause||sound.muted||!isHere())return;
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
 function showBeat(s,i,duration){
  if(s!==speech||!s.beats||!s.beats[i])return;
  const b=s.beats[i];
  mood=b.mood;
  Object.assign(s,{str:b.sub,i,start:clock,duration,sync:null,done:true});
  direct(s,i);
  drawText('诺亚',b.sub,'AI 回复');
  show('nextLine',true);show('replayLine',false);
  $('nextLine').querySelector('span').textContent=(i+1)+' / '+(waiting==='stream'?'…':s.beats.length);
  $('nextLine').setAttribute('aria-label','第 '+(i+1)+' 句');
  lastDraw=-10;
 }
 function talkForm(){
  return !speech?.manual&&!reduce.matches&&speech?.cue?speech.cue.form:trail.form||'N';
 }
 function direct(s,i){
  if(!choose.has('pet')||!ai||s.kind!=='AI 回复'||s.manual)return;
  const cues=s.cues||(s.cues=[]);
  for(let j=cues.length;j<=i;j++){
   const b=s.beats?.[j];
   cues.push(chooseNoaReaction({lane,prompt:waiting==='stream'?client.attempted:client.last,
    zh:b?.sub||s.pages[j],mood:b?.mood||s.pose,index:j,previous:cues[j-1]}));
  }
  if(s.cue!==cues[i]||!s.done||!i&&clock-s.cueStarted>4)s.cueStarted=clock;
  s.cue=cues[i];formLabel();
 }
 function formLabel(){
  const form=talkForm();
  text('changeForm',({N:'原貌',Q:'Q 版',D:'团子'})[form]+'  ↻');
  $('changeForm').setAttribute('aria-label','切换形态，下一种为'+({N:'Q 版',Q:'团子',D:'原貌'})[form]);
 }
 press('changeForm',()=>{
  if(!active||waiting||cut||work!=='talk')return;
  trail.form=({N:'Q',Q:'D',D:'N'})[talkForm()];
  if(speech?.cue)speech.manual=true;
  formLabel();lastDraw=-10;
  if(!reduce.matches)$('world').animate?.([{opacity:.83},{opacity:1}],{duration:190});
 });

 function page(s,i){
  stopVoice();
  if(s.beats)mood=s.beats[i].mood;
  const str=s.pages[i],{spans,total}=syllables(str);
  Object.assign(s,{str,i,start:clock,spans,total,duration:Math.max(1.3,total+.06),sync:null,done:false});
  direct(s,i);
  drawText('诺亚',str,s.kind);
  show('nextLine',s.pages.length>1);
  show('replayLine',s.pages.length===1);
  if(s.pages.length>1){$('nextLine').querySelector('span').textContent=(i+1)+' / '+s.pages.length;
   $('nextLine').setAttribute('aria-label',i===s.pages.length-1?'从头重看':'下一句')}
  stage.dataset.page=String(i+1);stage.dataset.count=String(s.pages.length);
  if(!reduce.matches)$('dialogue').animate?.([{opacity:.48,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:190});
  localVoice(s);japanese.refresh();
 }
 function reply(msg,pose='warm',kind='本地剧情',log=true){
  stopVoice();
  mood=pose;const beats=kind==='AI 回复'&&client?.phrases?.map(p=>p.sub).join('')===msg?client.phrases:null;
  const s={beats,pages:beats?beats.map(b=>b.sub):pages(msg),kind,pose,id:++seq,msg};
  if(log)add('诺亚',msg,kind);
  speech=s;lastTalk={msg,pose,kind};
  page(s,0);lastDraw=-10;
 }
 function suggestions(msg=''){
  if(lane==='daily'){
   if(!msg)return [['聊聊今天',smallTalk[0][0]],['纸飞机的故事',topics[1].lines[4]]];
   if(/辛苦|忙|累|难过|心情/.test(msg))return [['听我说说','我想再说一会儿，你先听我说，好吗？'],['轻松一点',smallTalk[1][0]]];
   return [['接着聊','可以多和我说一点吗？'],['换个话题',smallTalk[2][0]]];
  }
  if(/他|站长|对方/.test(msg)&&/心动|浪漫|恋爱|相处|表白|喜欢什么样|吸引|感情|伴侣|陪伴|吵架|婚礼|家务/.test(msg))return [['再讲一点','还有呢？'],['聊聊日常',topics[1].lines[0]]];
  const direct=/周末|放假|休息日|假期/.test(msg);
  const work=/作品|项目|创作|动画|游戏/.test(msg);
  const social=/相处|恋爱|约会|关心|一起|关系/.test(msg);
  const first=direct?['约他出门','想从他的兴趣聊起，怎样邀他一起出门比较自然？']:
   work?['手办细节',topics[2].lines[2]]:
   social?['聊聊日常',topics[1].lines[0]]:['他的周末',topics[1].lines[0]];
  const second=social?['他的兴趣',topics[1].lines[1]]:
   trail.date?['试着邀约','如果想约对方'+({walk:'沿河散步',book:'逛书店',film:'看场电影'})[trail.date]+'，该怎么开口？']:
   ['他的浪漫',topics[0].lines[0]];
  return [first,second];
 }
 function choices(opts=localPick){
  localPick=opts.slice(0,3);
  if(ai){
   starters=suggestions(client.last);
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
  const timed=japanese.playing||!thinking&&s&&!s.done&&age>=0&&age<s.duration&&phase<=s.total;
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
  const lookDown=thinking?1:pose==='think'?.5*glance:typing?.75:shy?.85*glance:0;
  const blink=Math.max(SnowNotes.pulse(clock-tap,.034),s&&pose!=='hush'?SnowNotes.pulse(age,s.duration+.026):0);
  const zero=[0,0,0,0,0];let lips=zero;
  if(timed&&!japanese.held&&pose!=='hush'&&!s.pause){
   const j=s.spans.findIndex(a=>a.end>phase),a=s.spans[j];
   if(a&&a.group>0&&phase>a.at){
    const f=(phase-a.at)/(a.end-a.at),close=a.group===1;
    const open=Math.sin(Math.PI*(close?unit((f-.25)/.75):f))**.85;
    const shape=a.group===2?.64:a.group===3?.56:1;
    const amount=(.15+.27*open)*shape*(soft?.74:1)*(joy?1.11:1)*(j%4===0?1.1:1);
    lips=[(close&&f<.3?0:amount)*g,a.group===2?.62:.1,a.group===3?.52:.08,a.group===2?.39:0,close?.3:0];
   }
  }
  lips=japanese.lips()||lips;
  if(still)return {x:0,y:0,dx:0,dy:0,tilt:0,blink:0,grin:smile*.4,blush:0,lips:zero};
  const v={x:-2.35*lookDown+g*glance*(q?1.23:-1.06)+.25*slow+gaze,
   y:3.23*lookDown+(soft?.82:0)*g+.71*nod-.43*g,
   tilt:(q?1.19:shy?-.97:soft?.85:joy?.65:.26)*g+.36*nod-.8*lookDown+1.04*pulse,
   dx:.72*slow+(shy?-1.63:q?1.13:-.68)*g-.96*lookDown,
   dy:2.25*lookDown+nod*(joy?3.43:2.13)+.8*slow+.7*pulse-.54*g,
   grin:smile*(.21+.79*g)+.27*pulse-(thinking?.23:0),blush:(shy?.72:joy?.37:.13)*g,blink,lips};
  const act=!thinking&&!s?.manual&&s?.cue?.act;
  if(!act)return v;
  // Time offsets follow the active phrase. Never synthesize or override its phonemes.
  const elapsed=clock-s.cueStarted;
  const beat=(a,b,c,d)=>SnowNotes.beat(elapsed,a,b,c,d);
  const hear=beat(.02,.48,.83,1.85),feel=beat(.16,.79,1.28,2.24);
  const closeEyes=beat(.54,.72,.95,1.32);
  if(act==='listen'||act==='soft'||act==='cozy'||act==='settle'){
   const sleepy=act==='cozy'||act==='settle';
   v.grin=sleepy?.1*g:0;v.blush=.08*g;
   v.tilt=.26*slow+1.24*hear;v.y+=2*hear;v.dy+=2.4*hear;
   v.reach=-5*hear;v.wrist=.012*hear;
   v.curve=sleepy?closeEyes:0;
   v.blink=Math.max(v.blink,sleepy?closeEyes:.38*hear);
   if(act==='settle'){
    const rest=typing?0:s.cues[s.i-1]?.act==='settle'?1:ease(elapsed/1.18);
    v.tilt-=2.4*rest;v.dy+=(4+1.7*slow)*rest;v.blink=Math.max(v.blink,rest);
   }
  }else if(act==='blush'){
   v.x-=4.6*feel;v.y+=2.8*feel;v.tilt-=1.27*feel;
   v.dy+=3.2*feel;v.blink=Math.max(v.blink,.34*feel);
   v.blush=Math.max(v.blush,.93*feel);v.reach=-3.3*feel;v.wrist=.009*feel;
  }else if(act==='note'){
   v.x+=3.6*hear;v.y+=2.1*hear;v.dy+=3.2*hear;v.tilt-=1.54*hear;
   v.blush+=.42*feel;v.note=elapsed;
  }else if(act==='wink'){
   v.wink=v.curve=beat(.32,.48,.68,.91);v.tilt+=1.3*hear;v.grin+=.19*feel;
  }else if(act==='curious'||act==='think'){
   v.surprise=act==='curious'?.82*hear:0;v.dy-=2*v.surprise;
   v.x+=(act==='think'?-3:2)*hear;v.tilt+=.83*hear;
  }else if(act==='cheer'||act==='smile'){
   v.curve=closeEyes;v.blink=Math.max(v.blink,closeEyes);v.grin+=.24*hear;
   v.lift=beat(.05,.91,1.33,2.34);
  }else if(act==='toast')v.lift=beat(.04,.86,1.47,2.53);
  else v.blink=Math.max(v.blink,.36*nod);
  return v;
 }
 function updateSend(){
  clearTimeout(cooldown);
  const left=client?.remaining()||0,locked=left>0;
  $('send').disabled=!!waiting||locked||!draft.value.trim();
  text('seconds',locked&&left<100?left+'s':locked?Math.ceil(left/60)+'m':'');
  show('seconds',locked);
  $('send').setAttribute('aria-label',locked?left+' 秒后可发送':'发送');
  $('send').title=locked?'还有 '+left+' 秒可以再聊':ai&&!client.ready?'确认后发送':'发送';
  if(locked&&active)cooldown=setTimeout(updateSend,Math.min(left>120?15000:500,left*1000));
 }
 function viewMode(){
  stage.dataset.path=current;stage.dataset.mode=ai?'ai':'local';
  stage.dataset.lane=lane;
  stage.dataset.session=client?.ready?'open':'none';
  stage.dataset.waiting=waiting||'idle';
  document.documentElement.dataset.scene=active?'story':'soda';
  const busy=!!waiting,gate=work==='allow',cards=work==='cards',talk=work==='talk',playing=!!cut;
  stage.dataset.panel=work;
  if(talk&&!playing)choices();
  pictures.sync(active&&ai&&talk&&!playing&&!isFile,busy);
  show('choices',talk&&!playing);show('talkDock',talk&&!playing);
  show('permission',gate);show('deck',cards);
  show('watchBar',playing);
  show('replayLine',!gate&&!cards&&!playing&&!busy&&!!speech&&speech.pages.length===1);
  show('nextLine',!gate&&!cards&&!playing&&!busy&&!!speech&&speech.pages.length>1);
  show('captionBox',talk||playing);
  for(const id of ['goBack','backlog','rules','connect','textSend','adult','agree','neverMind','option0','option1','option2','cards','modeSwitch','restartDate'])$(id).disabled=busy;
  for(const item of ['daily','intro']){
   const tab=$(item+'Tab');
   tab.disabled=busy||playing;
   tab.setAttribute('aria-pressed',String(lane===item));
  }
  $('introTab').classList.toggle('hasSession',services.intro.ready);
  draft.readOnly=busy;updateSend();
  $('withdraw').disabled=$('clearDaily').disabled=busy||playing;
  draft.placeholder=lane==='daily'?'写给诺亚…':lane==='intro'?'问问站长…':'接着写剧情…';
  $('modeSwitch').querySelector('span').textContent=ai?'本地剧情':prior==='daily'?'回到日常':'回到恋爱';
  $('modeSwitch').title=ai?'切换到本地剧情，保留这里的草稿':'返回聊天，保留这里的草稿';
  $('modeSwitch').setAttribute('aria-pressed',String(!ai));
  $('talkOpen').classList.toggle('hasSession',!!client?.ready);
  text('meetLabel',client?.ready?'继续聊聊':'和诺亚聊聊');
  $('connect').disabled=busy||sound.muted||!japanese.supported;
  text('connect',!japanese.supported?'暂不支持配音':sound.muted?'静音中':'同意配音并发送');
  text('withdraw',waiting==='exit'?'撤回中…':'结束并撤回');
  show('withdraw',lane==='intro'&&client.ready&&!playing&&!gate);
  show('clearDaily',lane==='daily'&&!playing&&!gate&&(client.ready||!!turns.length||!!draft.value));
  show('localContinue',talk&&outage&&!!draft.value.trim()&&!busy&&!playing);
  show('sceneFoot',!playing);
  const hint=lane==='daily'?client.ready?'日常聊天 · 仅清空本页':'日常聊天 · 首次发送前需确认':
   lane==='intro'?client.ready?'恋爱先聊聊 · 可撤回':'恋爱先聊聊 · 聊聊站长':'本地剧情 · 不联网';
  const format=client?.ready?(client.auto&&!sound.muted?'日语配音 · 中文字幕':'仅文字'):'日语配音 · 中文字幕';
  text('statusNote',cards?'选中只填草稿。':outage?'':waiting==='stream'?format:busy?waiting==='chat'?'在等诺亚回应…':'正在处理…':ai?format:hint);
  $('voice').setAttribute('aria-pressed',String(!sound.muted));
  $('voice').title=sound.muted?'开启原声':'静音';
  $('voice').setAttribute('aria-label',$('voice').title);
  $('voice').querySelector('use').setAttribute('href',sound.muted?'#ic-mute':'#ic-sound');
  $('voice').disabled=!hasAudio;
  formLabel();show('changeForm',active&&talk&&!busy&&!playing);
  for(const id of ['respond','cheers'])show(id,active&&talk&&!busy&&!playing);
  $('cheers').classList.toggle('call',current==='raise');
  show('filmLink',!embedded&&!isFile);
  show('restartDate',!ai);
  $('restartDate').disabled=ai||!!cut||busy;
  if(playing)text('clipPause',cut.paused?'继续':'暂停');
  japanese.refresh();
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
   if(!japanese.held&&speech?.done&&speech.i+1<speech.pages.length&&clock-speech.start>speech.duration+.88)page(speech,speech.i+1);
   const typing=document.activeElement===draft&&!waiting;
   const expression=acting(typing);
   const form=talkForm();
   const still=form==='Q'?13.03+2.24*(expression.lift||0):form==='D'?13.93:39.55;
   s=draw(still,{route:form==='D'?1:0,flavor:trail.flavor,quiet:true,
    air,live:reduce.matches?0:air,answer:0,performance:expression,
    blend:choose.has('pet')&&ai&&!reduce.matches&&!speech?.manual,
    tap:reduce.matches?0:SnowNotes.pulse(clock-tap,.065)});
   position('respond',s.target,.8);position('cheers',s.g.attach(0,-83),.902);
   stage.dataset.phase=japanese.playing?'speaking':waiting==='chat'?'thinking':typing?'listening':speech&&!speech.done&&mood!=='hush'?'speaking':'idle';
   stage.dataset.clip='';stage.dataset.route=form==='D'?'1':form==='Q'?'0':'pending';
  }
  const reaction=!cut&&!reduce.matches&&!speech?.manual&&speech?.cue?.act;
  stage.dataset.reaction=reaction||'rest';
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
  if(cut||waiting||work!=='talk'||japanese.held)return;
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
  stopVoice();work='cards';fillDeck();viewMode();
  if(!outage)tell('');
 }
 function fillDeck(){
  const f=trail.flavor;
  text('cardFlavor',names[f]+'汽水');
  $('askOwner').setAttribute('aria-pressed',String(!side));$('tellMe').setAttribute('aria-pressed',String(!!side));
  const daily=lane==='daily';
  text('askOwner',daily?'聊聊今天':'了解站长');text('tellMe',daily?'问问诺亚':'我的期待');
  text('topicText',(daily?(side?curious:smallTalk[f]):(side?questions[f]:topics[f].lines))[cardNo]);
  $('takeCard').disabled=!!draft.value.trim();
  if(draft.value.trim())tell('已有草稿，先送出或清空再来抽吧。');
 }
 function dryRun(raw){
  const msg=raw.trim();if(!msg)return;
  if(ai)return;
  outage=false;draft.value='';tell('');
  add('你',msg,'本地剧情');go(match(msg,current),false);
 }
 function resetGate(){
  work='talk';$('permission').reset();text('draftPreview','');tell('');
 }
 function remember(){
  const {flavor,form,...memory}=trail;
  seats.set(lane,{value:draft.value,turns,lastTalk,localPick,current,memory,side,cardNo,outage,
   failed:outage?$('dialogue').textContent:''});
 }
 function restore(){
  const seat=seats.get(lane);
  const {flavor,form}=trail;
  reset({flavor,form});Object.assign(trail,seat?.memory||{});
  turns=seat?.turns||[];outage=!!seat?.outage;
  current=seat?.current||'start';side=seat?.side||0;cardNo=seat?.cardNo||0;
  draft.value=seat?.value||'';speech=null;lastTalk=null;
  const initial=scene.start();
  localPick=seat?.localPick||initial.options;
  if(outage)drawText('窗边',seat.failed,'未收到回复');
  else if(seat?.lastTalk){
   const t=seat.lastTalk;reply(t.msg,t.pose,t.kind,false);
  }else opening();
  if(active)viewMode();
 }
 const pictures=NoaPictures({$,seat:()=>client,notify:tell,change:viewMode,
  valid:(row,mode)=>active&&mode===lane&&turns.includes(row),
  refresh:()=>{if(panel.open&&!$('transcript').hidden)recent()}
 });
 function opening(){
  if(lane==='daily')reply('你来啦。今天，有什么想跟我说的吗？','warm','开场',false);
  else if(lane==='intro')reply('想听一件他觉得很浪漫的小事，还是先聊聊你喜欢的相处方式？','curious','开场',false);
  else{const line=scene.start();reply(line.text,line.pose,'本地剧情',false)}
 }
 function changeLane(next){
  if(waiting||cut||!active)return;
  if(isFile&&next!=='local'){tell('这是离线剧情，请从网站打开 AI 聊天。');return}
  expireIfNeeded();
  const gate=work==='allow';resetGate();
  if(lane===next){viewMode();if(gate)draft.focus();return}
  pictures.leave();stopVoice();japanese.forget();draft.blur();remember();
  lane=next;ai=next!=='local';client=services[next];if(ai)prior=next;
  restore();lastDraw=-10;
  $('transcript').replaceChildren();
 }
 function erase(){
  pictures.clear(lane);
  stopVoice();japanese.forget();resetGate();
  if(cut){cut=null;sound.stop()}
  seats.delete(lane);$('transcript').replaceChildren();restore();
 }
 function resetPage(){
  pictures.clear();
  generation++;stopVoice();clearTimeout(expiry);clearTimeout(cooldown);
  services.intro.clear();services.daily.clear();seats.clear();
  waiting='';first=true;
  if(panel.open)panel.close();
  erase();
 }
 function expireIfNeeded(){
  clearTimeout(expiry);
  const t=services.intro;
  if(!t.ready)return;
  if(!t.expired()){expiry=setTimeout(expireIfNeeded,t.expiresIn+50);return}
  if(lane==='intro'&&waiting)return;
  t.clear();pictures.clear('intro');seats.delete('intro');
  $('introTab').classList.remove('hasSession');
  if(lane==='intro'){
   erase();tell('恋爱会话已到时。聊天和草稿已清空。');
   if(panel.open&&!$('transcript').hidden)recent();
  }
 }
 function problem(e){
  if(e.duplicate)return e.state==='pending'?'这句话还在处理中。':'这句话已经提交过了。';
  if(e.code==='origin_denied')return '请从网站正式地址打开。';
  if(e.code==='expired')return '这期日常聊天服务已到期。';
  if(e.code==='invalid_context')return '上文未被接受。可以先清空再聊。';
  if(e.status===401)return '会话凭证已到期。';
  if(e.status===400)return '这句话没被接受，请缩短或改写。';
  if(e.name==='AbortError'||e.code==='upstream_timeout')return '等候回复超时。';
  if(lane==='daily'){
   if(e.code==='user_day_limit')return '今天的 10 次日常聊天已用完。';
   if(e.code==='ip_day_limit')return '所在网络今天的次数已用完。';
   if(e.code==='monthly_call_limit'||e.code==='lifetime_call_limit')return '这期聊天额度已用完。';
   if(e.code==='daily_call_limit')return '全站今天的次数已用完。';
   if(e.status===429)return '发送较快或额度已用完。';
   if(e.status===503)return '日常聊天暂时连不上（503）。';
   if(e.code==='upstream_failed')return '聊天服务暂时没有回应。';
  }else{
   if(e.status===429)return '发送较快或共享额度已用完。';
   if(e.status===503)return '恋爱先聊聊暂时连不上（503）。';
  }
  return '暂时没收到回复。';
 }
 function prepareChat(){
  if(ai&&work==='allow'&&isHere()&&!isFile&&$('adult').checked&&$('agree').checked)client.prepare?.();
 }
 for(const box of ['adult','agree'])$(box).addEventListener('change',prepareChat);
 function requestConsent(msg){
  work='allow';stopVoice();$('permission').reset();tell('');
  $('allowArt').checked=client.art;
  text('draftPreview',msg);
  text('gateName',lane==='daily'?'日常聊天':'恋爱先聊聊');
  text('gateNote',lane==='daily'?'每天 10 次，间隔 15 秒。附页面路径，无法撤回。请勿填写隐私。':
   '全站每天共享 1 美元额度，可结束并撤回。请勿填写隐私。');
  viewMode();$('adult').focus({preventScroll:true});
  $('draftPreview').scrollTop=0;
  requestAnimationFrame(()=>{if(work==='allow')$('connect').scrollIntoView({block:'nearest'})});
 }
 async function connect(e){
  e.preventDefault();
  if(waiting||!active||!ai||work!=='allow'||!$('adult').checked||!$('agree').checked)return;
  const msg=draft.value.trim();
  if(!msg||msg!==$('draftPreview').textContent||enc.encode(msg).length>1200){
   resetGate();viewMode();tell('草稿有变，请重新确认。');return;
  }
  // Only the named consent button grants automatic speech for this seat.
  client.art=$('allowArt').checked;
  client.auto=e.submitter===$('connect')&&!sound.muted&&japanese.supported;
  resetGate();
  await submitAI(msg,true);
 }
 function send(e){
  e.preventDefault();const msg=draft.value.trim();
  if(waiting||!active||!msg||cut||work!=='talk')return;
  if(enc.encode(msg).length>1200){tell('消息太长啦，试着分两次说。');return}
  draft.blur();
  if(!ai){dryRun(msg);return}
  if(client.expired()){expireIfNeeded();return}
  if(client.remaining()){updateSend();return}
  if(!client.ready){requestConsent(msg);return}
  return submitAI(msg,false);
 }
 async function submitAI(msg,consent){
  if(isFile||waiting||!active||!ai||client.remaining()||cut)return;
  const turn=generation;
  if(client.auto&&!sound.muted)japanese.prime();
  pictures.next();waiting='chat';tell('');stopVoice();japanese.forget();speech=null;outage=false;viewMode();
  drawText('诺亚','我在听。让我想一想……','等候');lastDraw=-10;
  let preview;
  function update(msg){
   if(turn!==generation||!client?.phrases)return;
   if(!preview){
    waiting='stream';
    reply(msg,client.phrases[0].mood,'AI 回复',false);
    preview=speech;viewMode();
    show('replayLine',false);
    if(client.voice)japanese.answer();
   }else{
    preview.msg=msg;preview.pages=client.phrases.map(p=>p.sub);
    stage.dataset.count=String(preview.pages.length);
   }
  }
  try{
   const result=await client.submit(msg,consent,update,()=>turn===generation&&isHere()&&!sound.muted&&japanese.supported);
   if(turn!==generation)return;
   draft.value='';
   add('你',msg,lane==='daily'?'日常聊天':'恋爱先聊聊');
   if(preview){
    update(result);
    add('诺亚',result,'AI 回复');
    lastTalk={msg:result,pose:preview.pose,kind:'AI 回复'};
    const i=preview.i||0;
    $('nextLine').querySelector('span').textContent=(i+1)+' / '+preview.pages.length;
    $('nextLine').setAttribute('aria-label',i===preview.pages.length-1?'从头重看':'下一句');
    if(!client.voice){stopVoice();if(client.auto)tell('这段配音不完整，仍可翻看全文。',4800)}
   }else reply(result,emphasis(result),'AI 回复');
   void pictures.attach(lane,turns.at(-1),client.takePicture());
  }catch(err){
   if(turn!==generation)return;
   if(preview){stopVoice();speech=null;lastTalk=null}
   if(err.status===401&&lane==='intro'&&client.ready){
    client.clear();erase();tell('访客会话已结束，请重新开启。');return;
   }
   outage=true;lastTalk=null;mood='soft';
   if(preview){drawText('窗边','刚才的回复中断了。草稿还在，不会自动重发。','回复中断');return}
   drawText('窗边',problem(err)+'草稿还在，不会自动重发。','未收到回复');
  }finally{
   if(turn===generation){waiting='';expireIfNeeded();viewMode()}
  }
  if(!preview&&turn===generation&&!outage&&client?.ready&&speech?.kind==='AI 回复')japanese.answer();
 }
 async function withdraw(){
  if(waiting||lane!=='intro'||!client.ready||cut)return;
  const turn=generation;
  waiting='exit';stopVoice();tell('');viewMode();
  try{
   await client.end();
   if(generation===turn){erase();tell('恋爱会话已撤回，聊天和草稿已清空。')}
  }catch{if(generation===turn)tell('还未收到撤回确认。请再试一次。')}
  finally{if(generation===turn){waiting='';expireIfNeeded();viewMode()}}
 }
 function clearDaily(){
  if(lane!=='daily'||waiting||cut)return;
  client.clear();erase();tell('已清空本页日常对话和草稿。',3600);
 }
 function recent(){
  pictures.seen();
  const box=$('transcript');box.replaceChildren();
  for(const row of turns){
   const entry=document.createElement('div'),b=document.createElement('b'),p=document.createElement('p');
   b.textContent=row.who+' · '+row.kind;p.textContent=row.msg;
   entry.className=row.who==='你'?'sent':'received';entry.append(b,p);box.append(entry);pictures.render(row,entry);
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
  if(!first)expireIfNeeded();
  if(first||(!ai&&!outage&&!draft.value.trim()&&(entryTag!==keyBefore)&&(c.state==='end'||c.form!=='N'||c.flavor!==trail.flavor))){
   const initial=first;
   first=false;work='talk';reset(c);current='start';cardNo=c.answer||0;
   if(ai){localPick=scene.start().options;opening()}
   else if(c.answer){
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
  pictures.leave();
  if(embedded&&frameOwner){frameOwner.dispatchEvent(new CustomEvent('return-to-movie'));return}
  if(panel.open)closeDiary();
  if(cut)finishClip();stopVoice();japanese.forget();active=false;draft.blur();
  show('changeForm',false);show('respond',false);show('cheers',false);show('dateNav',false);show('meet',false);
  window.visualViewport?.removeEventListener('resize',resize);
  window.visualViewport?.removeEventListener('scroll',resize);window.removeEventListener('resize',resize);
  document.body.classList.remove('atTable');
  document.documentElement.dataset.scene='soda';
  document.documentElement.classList.remove('wideDate','tinyDate','slimDate','writingDate','compactTitle');
  backToGame(wasPlaying,trail.flavor);$('talkOpen').focus({preventScroll:true});
 }
 function advanceText(){
  const s=speech;if(!s||cut||waiting||japanese.held)return;
  page(s,s.i===s.pages.length-1?0:s.i+1);
 }
 for(let i=0;i<3;i++)press('option'+i,()=>{if(work==='talk'&&pick[i])go(pick[i])});
 press('talkOpen',enter);press('goBack',leave);
 press('dailyTab',()=>changeLane('daily'));
 press('introTab',()=>changeLane('intro'));
 press('modeSwitch',()=>changeLane(ai?'local':prior));
 press('clearDaily',clearDaily);
 press('neverMind',()=>{resetGate();viewMode();draft.focus({preventScroll:true})});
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
  if(waiting||cut||ai)return;
  closeDiary();seats.delete('local');turns=[];work='talk';reset(readCup());side=cardNo=0;draft.value='';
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
  tell(ai?'草稿可以改。点发送才交给 AI。':'只在本地接话，不会发给 AI。',4200);
  draft.focus({preventScroll:true});draft.setSelectionRange(0,0);draft.scrollTop=0;
 }
 press('takeCard',()=>putDraft($('topicText').textContent));
 $('permission').addEventListener('submit',connect);
 $('compose').addEventListener('submit',send);
 press('withdraw',withdraw);
 press('localContinue',()=>{
  if(waiting||!outage||cut||!draft.value.trim())return;
  const line=draft.value,prev=seats.get('local')?.value||'';
  changeLane('local');dryRun(line);draft.value=prev;viewMode();
 });
 draft.addEventListener('input',()=>{
  wrapDraft();
  if(!waiting){
   updateSend();
   show('clearDaily',lane==='daily'&&(client.ready||!!turns.length||!!draft.value));
   if(outage&&draft.value.trim()!==client?.attempted){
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
 draft.addEventListener('focus',()=>{
  resize();
  if(ai&&work==='talk'&&isHere()&&!isFile&&!sound.muted&&japanese.supported&&(!client.ready||client.auto))client.warm?.();
 });
 draft.addEventListener('blur',()=>requestAnimationFrame(()=>{if(active)resize()}));
 document.addEventListener('keydown',e=>{
  if(pictures.open||!active||e.isComposing||e.repeat||e.ctrlKey||e.altKey||e.metaKey||panel.open)return;
  if(e.key==='Escape'){
   if(e.target===draft){draft.blur();return}
   if(waiting)return;
   if(work!=='talk'){resetGate();viewMode();return}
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
  if(hiddenByFilm||document.hidden){pictures.leave();hold();japanese.forget()}else{expireIfNeeded();updateSend();resize();unhold()}
 }
 if(frameOwner)frameOwner.addEventListener('movie-visibility',()=>{hiddenByFilm=frameOwner.hidden;watchVisibility()});
 document.addEventListener('visibilitychange',watchVisibility);
 window.addEventListener('pagehide',()=>{
  stopVoice();if(active)hold();
  resetPage();
 });
 window.addEventListener('pageshow',()=>{if(active){resize();unhold()}});
 return {enter,tick};
}
