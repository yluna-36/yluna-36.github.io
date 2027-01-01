/* Only the Japanese sentence from the current reply can leave the chat service.
   Decode in RAM, sync the existing rig to the playback clock, and drop it on exit. */
'use strict';
function WinterVoice({$,show,text,press,tell,draft,view,quiet,here,stopReading}){
 const prompt=$('sipPrompt'),button=$('sipRead');
 const samples={
  daily:{line:'先生、おかえりなさい。',sub:'老师，欢迎回来。',path:'./art/welcome-ja.wav'},
  intro:{line:'もう少し、お話ししませんか？',sub:'再聊一会儿，好吗？',path:'./art/stay-ja.wav'}
 };
 const prefix='请用简短的日语回答。';
 let ctx,task,confirming,repeat,expiry;
 const Ctx=window.AudioContext||window.webkitAudioContext;
 function choice(){
  const v=view();
  if(!v.ok||!v.speech)return;
  if(v.speech.kind==='开场')return samples[v.lane];
  if(v.speech.kind==='AI 回复'&&v.voice&&v.speech.msg.includes(v.voice.line))return v.voice;
 }
 function refresh(){
  const v=view(),line=choice(),cached=line&&repeat?.line===line;
  const available=!!(Ctx&&line&&(line.path||line.valid||cached||task));
  show('sipRead',available);
  show('sipAsk',!!(v.ok&&!task&&!v.outage&&(!line||line.path||!available)));
  if(!available)return;
  const label=task?(task.node?'停止播放':'取消配音'):cached?'再听一次':line.path?'听日语问候':'听诺亚说';
  text('sipLabel',label);button.title=label;
  button.dataset.active=task?'true':'false';button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(!!task));
 }
 function forget(){
  clearTimeout(expiry);repeat=null;
 }
 function stop(discard=false){
  if(prompt.open)prompt.close();
  confirming=null;
  const t=task;task=null;
  if(t){
   if(t.timer)clearTimeout(t.timer);
   t.ctl.abort();
   if(t.requested&&!t.buffer)t.line.cancel();
   if(t.node){
    t.node.onended=null;
    try{t.node.stop();t.node.disconnect()}catch{}
   }
   if(view().speech===t.speech&&t.restore){
    text('dialogue',t.restore);text('sourceMark',t.speech.kind);
   }
   $('meet').removeAttribute('data-japanese');tell('');
  }
  if(discard)forget();
  refresh();
 }
 function openingContext(){
  if(!ctx||ctx.state==='closed')ctx=new Ctx();
  // Resume on the trusted click, before any network wait, including on iOS.
  return ctx.resume();
 }
 async function play(line){
  if(!line||choice()!==line||!here()||task)return;
  if(quiet()){tell('先点右上角的小喇叭开启声音。',4000);return}
  const t=task={line,speech:view().speech,ctl:new AbortController()};
  const cached=repeat?.line===line?repeat.buffer:null;
  stopReading();t.speech.done=true;
  refresh();
  try{
   t.timer=setTimeout(()=>t.ctl.abort(),114000);
   await openingContext();
   if(task!==t)return;
   let buffer=cached;
   if(!buffer){
    const status=msg=>{
     if(task===t)tell(msg+'… 文字可以继续看。');
    };
    let raw;
    if(line.path){
     const r=await fetch(line.path,{signal:t.ctl.signal,credentials:'omit',redirect:'error'});
     if(!r.ok)throw Error('sample');
     raw=await r.arrayBuffer();
    }else{
     if(!line.valid)throw Error('expired');
     t.requested=true;status('等候配音');
     raw=await line.request(t.ctl.signal,status);
    }
    if(task!==t)return;
    buffer=await ctx.decodeAudioData(raw);
   }
   if(task!==t)return;
   if(t.ctl.signal.aborted||!here()||quiet()||choice()!==line||view().speech!==t.speech||!buffer.duration||buffer.duration>16.1)throw Error('stopped');
   clearTimeout(t.timer);
   t.buffer=buffer;
   if(!cached){
    forget();repeat={line,buffer};expiry=setTimeout(()=>{forget();refresh()},60000);
   }
   if(ctx.state!=='running')throw Error('tap');
   t.node=ctx.createBufferSource();t.node.buffer=buffer;
   t.node.connect(ctx.destination);
   t.node.onended=()=>{if(task===t)stop()};
   t.restore=$('dialogue').textContent;
   text('dialogue',line.sub||line.line);text('sourceMark',line.path?'日语问候':'日语配音');
   $('meet').dataset.japanese='playing';
   t.start=ctx.currentTime;
   t.node.start();tell('');refresh();
  }catch(e){
   if(task!==t)return;
   if(['busy','offline'].includes(e.message))t.requested=false;
   stop();
   const note={expired:'这句的配音时间已过。',busy:'诺亚正在给另一位访客配音，稍后再试吧。',offline:'配音电脑暂时没连上。',tap:'请再点一下播放。'};
   tell(note[e.message]||'这次没能播放，文字还在。',5500);
  }
 }
 function lips(){
  if(!task)return null;
  if(!task.node||ctx.state!=='running')return [0,0,0,0,0];
  const {buffer,start}=task,pcm=buffer.getChannelData(0),rate=buffer.sampleRate;
  const time=ctx.currentTime-start;
  let energy=0,count=0;
  for(let i=Math.max(0,Math.floor((time-.025)*rate));i<Math.min(pcm.length,(time+.025)*rate);i+=4){energy+=pcm[i]*pcm[i];count++}
  const rms=Math.sqrt(energy/(count||1)),amount=Math.min(.43,Math.max(0,Math.log1p(rms*56)-.21)*.19);
  return [amount,amount*.44,amount*.32,amount*.1,0];
 }
 press('sipRead',()=>{
  if(task){stop();return}
  const line=choice();
  if(!line)return;
  if(quiet()){tell('先点右上角的小喇叭开启声音。',4000);return}
  if(line.path||repeat?.line===line){void play(line);return}
  if(!line.valid){refresh();tell('这句的配音时间已过。',3500);return}
  stopReading();confirming=line;
  text('sipLine',line.line);prompt.showModal();
 });
 press('sipAccept',()=>{
  const line=confirming;confirming=null;prompt.close();text('sipLine','');
  if(line&&line===choice())void play(line);
 });
 press('sipDismiss',()=>prompt.close());
 prompt.addEventListener('close',()=>{confirming=null;text('sipLine','')});
 prompt.addEventListener('keydown',e=>e.stopPropagation());
 press('sipAsk',()=>{
  const v=view();if(!v.ok)return;
  if(!draft.value.startsWith(prefix))draft.value=prefix+draft.value;
  draft.dispatchEvent(new Event('input'));draft.focus({preventScroll:true});draft.setSelectionRange(draft.value.length,draft.value.length);
  tell('已写进草稿。加上想问的话，确认后再发送。',3800);
 });
 return {refresh,stop,forget,lips,get held(){return !!task||prompt.open},get playing(){return !!task?.node}};
}
