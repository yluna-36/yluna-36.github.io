/* The visitor service used by YLUNA's 恋爱先聊聊. Game state never enters a request.
   A visitor can read the cards locally. Starting a session and sending are separate actions. */
'use strict';
function WindowTalk({paint,stopGame,backToGame,readCup}) {
 const $=id=>document.getElementById(id);
 const host='https://noa-pet-api-643360244067.asia-east1.run.app';
 const key='yluna-noa-session-v1';
 const timer=()=>performance.now()/1000;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const panel=$('meet'), draft=$('draft'), scroller=$('thread'), desk=$('desk');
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
 const encoder=new TextEncoder();
 let session='',pending=null,history=[],started=0,waiting='',wantCard=true;
 let draw=null,frame=0,paused=false,talkStart=-20,talkLength=0;
 let side=0,current=null,deal='',index=0,chosen='',mood='quiet',renderTime=0;
 let updateTimeout=0;
 const say=t=>{$('notice').textContent=t};
 const vh=()=>{
  const v=window.visualViewport;
  panel.style.setProperty('--win-h',Math.floor(v?.height||innerHeight)+'px');
  panel.style.setProperty('--win-top',Math.floor(v?.offsetTop||0)+'px');
  panel.classList.toggle('shortView',(v?.height||innerHeight)<541);
  panel.classList.toggle('writing',document.activeElement===draft&&(v?.height||innerHeight)<535);
 };
 const reveal=()=>{scroller.scrollTop=scroller.scrollHeight};
 const scrollToLast=()=>requestAnimationFrame(reveal);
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
 function cardText(){return (side?questions[current.flavor]:topics[current.flavor].lines)[index]}
 function fillCard(){
  const {flavor}=current,set=topics[flavor];
  $('askOwner').setAttribute('aria-pressed',String(!side));$('tellMe').setAttribute('aria-pressed',String(!!side));
  $('flavorName').textContent=set.name+'汽水 · '+set.group;
  $('drinkDot').className='sweet soda'+flavor;
  $('topicText').textContent=cardText();
  $('topicAction').textContent=chosen?'取消选择':'用这张';
  $('takeCard').setAttribute('aria-pressed',String(!!chosen));
  $('nextCard').disabled=!!waiting||!!chosen;
  $('consentNote').textContent=chosen?'开聊后会填入草稿，确认发送前可以修改或删除。':'任选一张话题卡，也可以自己写。请勿填写隐私信息。';
 }
 function setTable(){
  const c=readCup(),tag=[c.flavor,c.form,c.answer,c.raised].join('-');
  if(!session&&!waiting&&deal!==tag){
   chosen='';side=0;index=c.answer||(c.form==='D'?3:c.form==='Q'?4:0);
   deal=tag;current=c;
  }
  if(!current)current=c;
  const {flavor,form,answer}=current,fl=topics[flavor];
  const memory=(form==='Q'?'小诺亚的那一杯':form==='D'?'雪团子的那一杯':'窗边的座位');
  $('memento').textContent=memory+'  /  '+fl.name+'汽水';
  const greet=answer?['','好事也要和人分享呀。','辛苦啦，歇一会儿吧。','好呀，我们就坐在这里。'][answer]:
   form==='D'?'刚才藏在桌边，你还是找到我了。':form==='Q'?'刚才那只杯子，在我手里可真大呀。':'来，给你留了杯'+fl.name+'汽水。';
  $('greeting').textContent=greet+'我是诺亚。想听听站长的故事，还是聊聊你期待的相处方式？';
  fillCard();
 }
 function newLine(who,text){
  const item=document.createElement('div'),p=document.createElement('p'),label=document.createElement('b');
  label.textContent=who==='you'?'你':'诺亚';
  item.className='turn '+who;p.textContent=text;item.append(label,p);$('transcript').append(item);
  while($('transcript').children.length>60)$('transcript').firstElementChild.remove();
  scrollToLast();
 }
 function redraw(){
  const active=!!session,busy=!!waiting;
  $('meetLabel').textContent=active?'继续聊聊':'恋爱先聊聊';
  $('talkOpen').classList.toggle('hasSession',active);
  $('permission').hidden=active;$('compose').hidden=!active;
  $('deck').hidden=active&&(!wantCard||!!draft.value);
  $('recallCard').setAttribute('aria-expanded',String(!$('deck').hidden));
  $('recallCard').textContent=$('deck').hidden?'抽个话题':'收起话题';
  $('recallCard').disabled=busy||!!draft.value;
  draft.readOnly=busy;
  $('send').disabled=busy||!draft.value.trim();
  for(const name of ['connect','adult','agree','takeCard','withdraw','askOwner','tellMe'])$(name).disabled=busy;
  $('nextCard').disabled=busy||!!chosen;
  $('inking').hidden=waiting!=='chat';
  $('connect').textContent=waiting==='start'?'正在拉开椅子…':'开始和诺亚聊';
  $('send').textContent=waiting==='chat'?'等待中':'发送';
  $('withdraw').textContent=waiting==='exit'?'撤回中…':'结束并撤回';
  panel.classList.toggle('connected',active);
  $('recallCard').title=draft.value?'请先清空草稿':'';
 }
 function setWaiting(k){waiting=k;redraw();if(k==='chat')scrollToLast()}
 function forget(msg){
  session='';history=[];pending=null;started=0;deal='';chosen='';wantCard=true;
  $('compose').reset();$('permission').reset();draft.value='';$('transcript').replaceChildren();
  mood='quiet';talkLength=0;clearTimeout(updateTimeout);
  waiting='';setTable();redraw();say(msg);scroller.scrollTop=0;
 }
 function readyNote(){
  if(!session||waiting)return;
  if(Date.now()-started>=30*60000)forget('这轮对话已经到时，记录已清空。可以重新开始。');
 }
 function failure(e,kind){
  if(e.status===429)return '发得有些快，或今天的共享额度已用完。请稍后再试。';
  if(e.code==='origin_denied')return '请从 YLUNA 的正式网页打开聊天。';
  if(e.status===400&&kind==='chat')return '消息未被接受，请缩短或改写后再试。';
  if(e.code==='expired'||e.status===503)return '访客聊天暂时休息中。仍可回到游戏和诺亚碰杯。';
  return kind==='chat'?'这次没收到回复。保留了你的草稿，不会自动重发。':'暂时无法连接。可以稍后再试，或先回去碰杯。';
 }
 function gesture(reply){
  mood=/累|辛苦|不开心|难过|不舒服|紧张|担心|压力|别急|没关系/.test(reply)?'soft':
   /喜欢|有趣|开心|哈哈|太好|高兴|很棒|好耶/.test(reply)?'happy':reply.trim().endsWith('？')?'curious':'chat';
  talkStart=timer();talkLength=Math.max(1.1,Math.min(6,Array.from(reply).length*.088));
 }
 function act(now){
  if(panel.hidden||!panel.open||document.hidden||$('terms').hidden===false)return;
  const still=reduce.matches;
  if(!draw)draw=paint($('companion'));
  const s=now-talkStart,near=s>=0&&s<talkLength;
  const pose=waiting?'think':near?mood:'listen';
  const pulse=near?Math.min(1,s*4,(talkLength-s)*3):0;
  draw(39.55,{route:current.form==='D'?1:0,flavor:current.flavor,quiet:true,
   air:still?39.55:now,live:still?0:now,answer:still?0:pulse*.7,
   chat:{pose,beat:still?0:pulse,now:s,still}});
  $('companion').dataset.pose=pose;
 }
 function step(){
  if(!panel.open)return;
  const now=timer();
  if(now-renderTime>1/24){renderTime=now;act(now)}
  if(!reduce.matches)frame=requestAnimationFrame(step);
 }
 function reschedule(){
  cancelAnimationFrame(frame);renderTime=0;
  if(panel.open)step();
 }
 function showTerms(yes){
  $('terms').hidden=!yes;desk.hidden=yes;scroller.hidden=yes;
  $('rules').setAttribute('aria-expanded',String(yes));
  $('rules').textContent=yes?'返回':'说明';
  if(yes){$('terms').scrollTop=0;$('terms').focus({preventScroll:true})}
  else reschedule();
 }
 function hide(){
  if(!panel.open)return;
  panel.close();
  cancelAnimationFrame(frame);
  window.visualViewport?.removeEventListener('resize',vh);
  window.visualViewport?.removeEventListener('scroll',vh);
  window.removeEventListener('resize',vh);
  document.body.classList.remove('atTable');
  backToGame(paused);paused=false;
  $('talkOpen').focus({preventScroll:true});
 }
 $('talkOpen').onclick=()=>{
  if(panel.open)return;
  paused=stopGame();
  setTable();readyNote();redraw();
  $('terms').hidden=true;scroller.hidden=false;desk.hidden=false;
  $('rules').textContent='说明';$('rules').setAttribute('aria-expanded','false');
  document.body.classList.add('atTable');
  panel.showModal();vh();
  desk.scrollTop=0;panel.querySelector('.parlor').scrollTop=0;
  window.addEventListener('resize',vh);
  window.visualViewport?.addEventListener('resize',vh);
  window.visualViewport?.addEventListener('scroll',vh);
  if(!session&&!waiting)gesture($('greeting').textContent);
  reschedule();scrollToLast();
 };
 $('rules').onclick=()=>showTerms($('terms').hidden);
 $('understood').onclick=()=>{showTerms(false);$('rules').focus({preventScroll:true})};
 $('goBack').onclick=hide;
 panel.addEventListener('cancel',evt=>{evt.preventDefault();if($('terms').hidden)hide();else showTerms(false)});
 panel.addEventListener('keydown',evt=>{
  evt.stopPropagation();
  if(evt.isComposing)return;
  if(evt.key==='Escape'){evt.preventDefault();if($('terms').hidden)hide();else showTerms(false)}
 });
 function choose(i){
  if(waiting||draft.value||side===i)return;
  side=i;chosen='';fillCard();
 }
 $('askOwner').onclick=()=>choose(0);
 $('tellMe').onclick=()=>choose(1);
 $('nextCard').onclick=()=>{
  if(waiting||chosen||draft.value)return;
  index=(index+1)%topics[current.flavor].lines.length;fillCard();
  if(!reduce.matches)$('topicText').animate?.([{opacity:.33,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:210});
 };
 $('takeCard').onclick=()=>{
  if(waiting||draft.value)return;
  if(session){
   draft.value=cardText();wantCard=false;redraw();draft.focus({preventScroll:true});
  }else{chosen=chosen?'':cardText();fillCard()}
 };
 $('recallCard').onclick=()=>{
  if(waiting||draft.value)return;
  wantCard=!wantCard;redraw();if(wantCard){fillCard();desk.scrollTop=0}
 };
 $('permission').onsubmit=async e=>{
  e.preventDefault();
  if(waiting||session||!$('adult').checked||!$('agree').checked)return;
  setWaiting('start');say('');
  try{
   session=await start();started=Date.now();
   updateTimeout=setTimeout(readyNote,30*60000+100);
   $('permission').reset();
   history=[];pending=null;
   wantCard=false;draft.value=chosen;chosen='';
   fillCard();say(draft.value?'可以改写这张卡，点发送才会交给模型。':'请勿填写隐私信息。');
   scrollToLast();
  }catch(err){say(failure(err,'start'))}finally{setWaiting('');reschedule()}
 };
 draft.onfocus=vh;draft.onblur=()=>requestAnimationFrame(vh);
 draft.oninput=()=>{
  if(waiting)return;
  if(draft.value)wantCard=false;
  if(!pending)say('');redraw();
 };
 draft.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){
   e.preventDefault();$('compose').requestSubmit();
  }
 };
 $('compose').onsubmit=async e=>{
  e.preventDefault();readyNote();
  const msg=draft.value.trim();
  if(waiting||!session||!msg)return;
  if(encoder.encode(msg).length>1200){say('请把消息缩短到 400 个汉字以内。');return}
  // An explicit retry of an undelivered message reuses its id and history.
  if(!pending||pending.message!==msg)pending={message:msg,requestId:requestID(),history:history.map(row=>({...row}))};
  const one=pending;
  setWaiting('chat');say('');draft.blur();
  try{
   const r=await post('/v1/intro/guest/chat',one,session);
   if(r.duplicate){
    say(r.status==='pending'?'这句话还在处理中。':r.status==='completed'?'这条消息已处理，未再次扣费。若没有看到回复，请换句话问。':'上一条消息的结果还不确定，没有重复请求。');return;
   }
   if(typeof r.reply!=='string'||!r.reply.trim())throw Error('missing_reply');
   newLine('you',msg);newLine('noa',r.reply);
   history.push({role:'user',content:brief(msg)},{role:'assistant',content:brief(r.reply)});
   history=history.slice(-4);pending=null;draft.value='';say('');
   gesture(r.reply);
  }catch(err){
   if(err.status===401){forget('这轮会话已结束，请重新开始。');return}
   say(failure(err,'chat'));
  }finally{setWaiting('');readyNote();reschedule();scrollToLast()}
 };
 $('withdraw').onclick=async()=>{
  if(waiting||!session)return;
  setWaiting('exit');say('');
  try{
   const r=await post('/v1/intro/guest/withdraw',{},session);
   if(r?.withdrawn!==true)throw Error('unconfirmed');
   forget('本轮已结束并撤回，页面中的对话和草稿已清空。');
  }catch{say('还未收到撤回确认，请再试一次。')}finally{setWaiting('');reschedule()}
 };
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)paused=false;
  if(!document.hidden&&panel.open){readyNote();vh();reschedule()}
 });
 window.addEventListener('pagehide',()=>{
  paused=false;
  if(panel.open)hide();
  if(!waiting)forget('');
 });
 reduce.addEventListener?.('change',reschedule);
}
