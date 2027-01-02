/* Only the Japanese dialogue from the current reply can leave the chat service.
   Decode in RAM, sync the existing rig to the playback clock, and drop it on exit. */
'use strict';
function WinterVoice({$,show,text,press,tell,view,quiet,here,stopReading,changed,showBeat}){
 const prompt=$('sipPrompt'),button=$('sipRead');
 const samples={
  daily:{line:'先生、おかえりなさい。',sub:'老师，欢迎回来。',path:'./art/welcome-ja.wav',cues:'xnnnnneeeeennnnnneeeeeeeeeeeeeeeexxxxxxxxxxxxxxxxxxxxxxxxxxxooooonnnaaaaeeeenniiinnaaannnnaaaaaiiiixxxxxxxxxxxxxxxx'},
  intro:{line:'もう少し、お話ししませんか？',sub:'再聊一会儿，好吗？',path:'./art/stay-ja.wav',cues:'xxxmmoooooooooonnnnuxxnoooonnnnnniiiiiiooooonnnnnaaaaaaannnaaannnnniiiiinnnnnniiiimmaaanxnneeeeeennnnnnxxxxxxxxxxxxxxxx'}
 };
 let ctx,task,confirming,repeat,expiry;
 const Ctx=window.AudioContext||window.webkitAudioContext;
 function choice(){
  const v=view();
  if(!v.ok||!v.speech)return;
  if(v.speech.kind==='开场')return samples[v.lane];
  if(v.speech.kind==='AI 回复'&&v.voice&&v.speech.msg===v.voice.sub)return v.voice;
 }
 function refresh(){
  const v=view(),line=choice(),cached=line&&repeat?.line===line;
  const available=!!(Ctx&&line&&(line.path||line.valid||cached||task));
  show('sipRead',available);
  const auto=!!v.client?.auto;
  show('sipAsk',!!(Ctx&&!v.streaming&&v.ok&&!v.outage&&v.client?.ready&&!task));
  $('sipAsk').setAttribute('aria-pressed',String(auto));
  $('sipAsk').title=auto?'关闭本次聊天的自动配音':'为本次聊天开启自动配音';
  text('sipAsk',auto?'自动配音':'开启配音');
  $('nextLine').disabled=!!task;
  if(!available)return;
  const label=task?((task.node||task.line.parts&&task.buffer)?'停止播放':'取消配音'):cached?'再听一次':line.path?'听日语问候':'听诺亚说';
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
   clearTimeout(t.gap);t.release?.();
   if(t.line.parts)t.pending?.cancel();else if(t.requested&&!t.buffer)t.line.cancel();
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
 // One synthesis in flight. Prepare the next clip while this one is sounding.
 async function playlist(t,line){
  const remembered=repeat?.line===line?repeat.clips:null;
  const clips=remembered||[];
  const more=i=>i<line.parts.length||!!line.open;
  const count=()=>line.open?'…':line.parts.length;
  const live=()=>task===t&&!t.ctl.signal.aborted&&here()&&!quiet()&&choice()===line&&view().speech===t.speech;
  const check=()=>{if(!live())throw Error('stopped')};
  const get=async i=>{
   if(clips[i])return clips[i];
   const part=line.at?await line.at(i,t.ctl.signal):line.parts[i];
   check();
   if(!part)return null;
   if(part.silent)return clips[i]={silent:true};
   if(!part.valid)throw Error('expired');
   t.requested=true;t.pending=part;
   const status=label=>{if(live()&&!t.node)tell(label+' · '+(i+1)+' / '+count())};
   status('正在配音');
   let data;
   try{data=await part.request(t.ctl.signal,status)}
   catch(e){if(['busy','offline'].includes(e.message))t.pending=null;throw e}
   t.pending=null;check();
   const buffer=await ctx.decodeAudioData(data.audio);
   check();
   if(!buffer.duration||buffer.duration>16.1)throw Error('audio');
   const cues=Math.abs(data.cues.length-buffer.duration*50)<=1?data.cues:'';
   return clips[i]={buffer,cues};
  };
  const prepare=i=>get(i).then(value=>({value}),error=>({error}));
  t.timer=setTimeout(()=>{if(task===t){stop();tell('配音超时，文字还在。',4800)}},260000);
  await openingContext();check();
  let next=prepare(0);
  for(let i=0;next;i++){
   if(i&&!clips[i]&&line.parts[i])tell('正在配音 · '+(i+1)+' / '+count());
   const r=await next;check();
   if(r.error)throw r.error;
   if(!r.value)break;
   if(r.value.silent){
    const delay=Math.max(1800,Math.min(5200,650+line.parts[i].sub.length*150));
    showBeat(t.speech,i,delay/1000);
    text('sourceMark','本句仅字幕');tell('本句仅字幕',delay);
    $('meet').dataset.japanese='caption';$('meet').removeAttribute('data-lip-sync');
    next=more(i+1)?prepare(i+1):null;
    await new Promise(resolve=>{t.release=resolve;t.gap=setTimeout(resolve,delay)});
    t.release=null;check();continue;
   }
   if(ctx.state!=='running')throw Error('tap');
   const {buffer,cues}=r.value;
   const node=ctx.createBufferSource();node.buffer=buffer;node.connect(ctx.destination);
   Object.assign(t,{buffer,cues,node,start:ctx.currentTime});
   const part=line.parts[i];
   showBeat(t.speech,i,buffer.duration);
   text('sourceMark','日语配音');
   $('meet').dataset.japanese='playing';
   $('meet').dataset.lipSync=cues?'phones':'volume';
   const finished=new Promise(resolve=>{node.onended=resolve;t.release=resolve});
   node.start(t.start);tell('');refresh();
   next=more(i+1)?prepare(i+1):null;
   await finished;check();
   node.onended=null;node.disconnect();t.node=null;t.release=null;
   $('meet').dataset.japanese='pause';$('meet').removeAttribute('data-lip-sync');
   if(next&&more(i+1)){
    await new Promise(resolve=>{t.release=resolve;t.gap=setTimeout(resolve,part.mood==='soft'||part.mood==='think'?270:160)});
    t.release=null;check();
   }
  }
  t.speech.done=true;
  if(!clips.some(c=>c.buffer)){stop();return}
  forget();repeat={line,clips};expiry=setTimeout(()=>{forget();refresh()},60000);
  stop();
 }

 async function play(line){
  if(!line||choice()!==line||!here()||task||quiet())return;
  if(quiet()){tell('先点右上角的小喇叭开启声音。',4000);return}
  const t=task={line,speech:view().speech,ctl:new AbortController()};
  const cached=repeat?.line===line?repeat.buffer:null;
  stopReading();t.speech.done=true;
  refresh();
  try{
   if(line.parts){await playlist(t,line);return}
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
   text('dialogue',line.sub);text('sourceMark',line.path?'日语问候':'日语配音');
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
  if(view().client?.auto){void play(line);return}
  confirmVoice(line,false);
 });
 function confirmVoice(line,session){
  const {client}=view();if(!client)return;
  stopReading();confirming={line,session,client};
  text('sipTitle',session?'开启这次聊天的日语配音？':'听诺亚说这段话');
  show('sipLine',!!line);text('sipLine',line?.line||'');
  text('sipInfo',session?'仅将诺亚的日语台词发到站长电脑临时合成。当前可读台词和后续回答会自动播放，仍显示中文字幕。随时可关闭。':'只将上面的日语台词逐句发到站长电脑临时合成。确认其中没有隐私后再播放。');
  text('sipAccept',session?'同意并开启':'同意并播放');
  prompt.showModal();
 }
 press('sipAccept',()=>{
  const c=confirming;confirming=null;prompt.close();text('sipLine','');
  if(!c||view().client!==c.client||!c.client.ready)return;
  if(c.session){c.client.auto=true;changed();prime()}
  if(c.line&&c.line===choice()&&c.line.valid)void play(c.line);
  else if(c.session)tell('接下来的回复将自动配音。',3500);
 });
 press('sipDismiss',()=>prompt.close());
 prompt.addEventListener('close',()=>{if(prompt.open)return;confirming=null;text('sipLine','')});
 prompt.addEventListener('keydown',e=>e.stopPropagation());
 press('sipAsk',()=>{
  const {client,ok}=view();if(!ok||!client?.ready||task)return;
  if(client.auto){
   client.auto=false;changed();tell('自动配音已关。仍可单独试听。',3800);return;
  }
  if(quiet()){tell('请先点右上角的小喇叭开启声音。',4000);return}
  const line=choice();confirmVoice(line?.valid?line:null,true);
 });
 function prime(){
  // Unlock Web Audio on the explicit send gesture, before the chat request.
  if(!Ctx||quiet()||!here())return;
  try{void openingContext().catch(()=>{})}catch{}
 }
 function answer(){
  const v=view();
  if(!v.ok||!v.client?.auto||!here()||task||v.speech?.kind!=='AI 回复')return;
  const line=choice();
  if(!line?.valid){tell('这次没有可播放的日语台词，已保留文字。',7500);return}
  if(quiet()){tell('已静音。打开小喇叭后可点「听诺亚说」。',5000);return}
  if(!ctx||ctx.state!=='running'){tell('浏览器暂停了声音，请点「听诺亚说」。',6000);return}
  void play(line);
 }
 return {refresh,stop,forget,lips,prime,answer,supported:!!Ctx,get held(){return !!task||prompt.open},get playing(){return !!task?.node}};
}
