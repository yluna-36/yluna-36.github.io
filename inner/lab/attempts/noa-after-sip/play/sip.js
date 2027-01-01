/* Only the Japanese sentence from the current reply can leave the chat service.
   Decode in RAM, sync the existing rig to the playback clock, and drop it on exit. */
'use strict';
function WinterVoice({$,show,text,press,tell,draft,view,quiet,here,stopReading}){
 const prompt=$('sipPrompt'),button=$('sipRead');
 const samples={
  daily:{line:'先生、おかえりなさい。',sub:'老师，欢迎回来。',path:'./art/welcome-ja.wav',cues:'xnnnnneeeeennnnnneeeeeeeeeeeeeeeexxxxxxxxxxxxxxxxxxxxxxxxxxxooooonnnaaaaeeeenniiinnaaannnnaaaaaiiiixxxxxxxxxxxxxxxx'},
  intro:{line:'もう少し、お話ししませんか？',sub:'再聊一会儿，好吗？',path:'./art/stay-ja.wav',cues:'xxxmmoooooooooonnnnuxxnoooonnnnnniiiiiiooooonnnnnaaaaaaannnaaannnnniiiiinnnnnniiiimmaaanxnneeeeeennnnnnxxxxxxxxxxxxxxxx'}
 };
 const prefix='请只用日语回答，第一句尽量在二十字以内。';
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
   clearInterval(t.elapsed);t.ctl.abort();
   if(t.requested&&!t.buffer)t.line.cancel();
   if(t.node){
    t.node.onended=null;
    try{t.node.stop();t.node.disconnect()}catch{}
   }
   if(view().speech===t.speech&&t.restore){
    text('dialogue',t.restore);text('sourceMark',t.speech.kind);
   }
   $('meet').removeAttribute('data-japanese');$('meet').removeAttribute('data-lip-sync');tell('');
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
   t.timer=setTimeout(()=>t.ctl.abort(),229000);
   await openingContext();
   if(task!==t)return;
   let buffer=cached;
   t.cues=cached?repeat.cues:(line.cues||'');
   if(!buffer){
    const status=msg=>{
     t.status=msg;
     if(task===t)tell(msg+' · '+Math.floor((performance.now()-t.asked)/1000)+' 秒');
    };
    let raw;
    if(line.path){
     const r=await fetch(line.path,{signal:t.ctl.signal,credentials:'omit',redirect:'error'});
     if(!r.ok)throw Error('sample');
     raw=await r.arrayBuffer();
    }else{
     if(!line.valid)throw Error('expired');
     t.requested=true;t.asked=performance.now();status('等待接单');
     t.elapsed=setInterval(()=>{if(task===t&&here())status(t.status)},1000);
     const clip=await line.request(t.ctl.signal,status);
     raw=clip.audio;t.cues=clip.cues;
    }
    if(task!==t)return;
    buffer=await ctx.decodeAudioData(raw);
   }
   if(task!==t)return;
   if(t.ctl.signal.aborted||!here()||quiet()||choice()!==line||view().speech!==t.speech||!buffer.duration||buffer.duration>16.1)throw Error('stopped');
   clearTimeout(t.timer);clearInterval(t.elapsed);
   if(Math.abs(t.cues.length-buffer.duration*50)>1)t.cues='';
   t.buffer=buffer;
   if(!cached){
    forget();repeat={line,buffer,cues:t.cues};expiry=setTimeout(()=>{forget();refresh()},60000);
   }
   if(ctx.state!=='running')throw Error('tap');
   t.node=ctx.createBufferSource();t.node.buffer=buffer;
   t.node.connect(ctx.destination);
   t.node.onended=()=>{if(task===t)stop()};
   t.restore=$('dialogue').textContent;
   text('dialogue',line.sub||line.line);text('sourceMark',line.path?'日语问候':'日语配音');
   $('meet').dataset.japanese='playing';
   $('meet').dataset.lipSync=t.cues?'phones':'volume';
   t.start=ctx.currentTime;
   t.node.start();tell('');refresh();
  }catch(e){
   if(task!==t)return;
   if(['busy','offline'].includes(e.message))t.requested=false;
   stop();
   const note={expired:'这句的配音时间已过。',busy:'诺亚正在给另一位访客配音，稍后再试吧。',offline:'配音电脑暂时没连上。',timeout:'等候配音超时，文字已保留。',tap:'请再点一下播放。'};
   tell(note[e.message]||'这次没能播放，文字还在。',5500);
  }
 }
 // Five Japanese vowels, a transitional shape, a bilabial closure and rest.
 // Entries are relative opening, width, rounding, visible teeth and lip seal.
 const shapes={
  a:[1.12,.24,.03,.14,0],i:[.55,.84,.01,.46,0],u:[.56,.02,.58,0,.04],
  e:[.80,.62,.02,.34,0],o:[.93,.04,.68,0,0],n:[.51,.2,.16,.04,.1],
  m:[.035,.05,.05,0,.78],x:[0,0,0,0,.18]
 };
 const rest=[0,0,0,0,0];
 function mouthAt(cues,time,rms){
  const level=Math.min(.45,Math.max(0,Math.log1p(rms*56)-.21)*.19);
  if(!level||time<0)return rest;
  if(!cues)return [level,level*.44,level*.32,level*.1,0];
  const at=Math.floor(time*50),mix=[0,0,0,0,0];
  // Blend adjoining phones over 60 ms to keep the expression gentle.
  for(let j=at-2;j<=at+2;j++){
   const f=shapes[cues[j]]||shapes.x;
   const w=Math.max(0,1-Math.abs(j+.5-time*50)*.5)*.5;
   for(let k=0;k<5;k++)mix[k]+=w*f[k];
  }
  const amount=Math.min(1,level*3.7);
  return [Math.min(.49,level*mix[0]),mix[1]*amount,mix[2]*amount,mix[3]*amount,mix[4]*amount];
 }
 function lips(){
  if(!task)return null;
  if(!task.node||ctx.state!=='running')return rest;
  const {buffer,start,cues}=task,pcm=buffer.getChannelData(0),rate=buffer.sampleRate;
  const time=ctx.currentTime-start;
  let energy=0,count=0;
  for(let i=Math.max(0,Math.floor((time-.025)*rate));i<Math.min(pcm.length,(time+.025)*rate);i+=4){energy+=pcm[i]*pcm[i];count++}
  return mouthAt(cues,time,Math.sqrt(energy/(count||1)));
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
 prompt.addEventListener('close',()=>{if(prompt.open)return;confirming=null;text('sipLine','')});
 prompt.addEventListener('keydown',e=>e.stopPropagation());
 press('sipAsk',()=>{
  const v=view();if(!v.ok)return;
  if(!draft.value.startsWith(prefix))draft.value=prefix+draft.value;
  draft.dispatchEvent(new Event('input'));draft.focus({preventScroll:true});draft.setSelectionRange(draft.value.length,draft.value.length);
  tell('已写进草稿。加上想问的话，确认后再发送。',3800);
 });
 return {refresh,stop,forget,lips,get held(){return !!task||prompt.open},get playing(){return !!task?.node}};
}
