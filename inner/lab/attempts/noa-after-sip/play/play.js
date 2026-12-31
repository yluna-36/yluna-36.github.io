/* One room and a surprise after the sip. UI stops use the story clock. Breathing,
   drifting snow and the halo use a separate clock while waiting. */
(async function openShop(){
 'use strict';
 const $=id=>document.getElementById(id);
 const html=document.documentElement,view=$('view'),world=$('world');
 const make=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv};
 const L={motion:SnowBeat,notes:SnowNotes,brush:SodaBrush,face:SodaFace,arm:SodaArm,guest:GuestHand,glass:SodaGlass,score:AfterScore,atlas:SnowAtlas,noa:QuietNoa,dango:LittleDango};
 const M=L.score,F=L.notes,clock=()=>performance.now()/1000,clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const pad=n=>String(n).padStart(2,'0'),fmt=n=>Math.floor(n/60)+':'+pad(Math.floor(n%60));
 const long=n=>fmt(n)+'.'+pad(Math.floor(100*(n%1)+.00001));
 const on=(id,fn)=>$(id).addEventListener('click',fn);
 const say=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
 const visible=(id,ok)=>{if($(id).hidden===ok)$(id).hidden=!ok};
 const press=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
 const title=(id,t)=>{$(id).title=t;$(id).setAttribute('aria-label',t)};
 const icon=(id,name)=>$(id).querySelector('use').setAttribute('href','#ic-'+name);
 let toastTimer=0;
 function notify(text,ms=2100){
  clearTimeout(toastTimer);say('toast',text);visible('toast',true);
  toastTimer=setTimeout(()=>visible('toast',false),ms);
 }
 try{
  const art={},namesOfArt={Idle:'noa',Cafe:'window',Q:'chibi',D:'dango'};
  let loaded=0;
  const markLoaded=()=>{++loaded;if(loaded<5)$('loadText').textContent='正在准备汽水… '+loaded+' / 5'};
  const getVoice=async()=>{
   const ctrl=new AbortController(),id=setTimeout(()=>ctrl.abort(),28000);
   try{
    const r=await fetch('./art/soda.wav',{signal:ctrl.signal,credentials:'omit'});
    if(!r.ok)return null;
    const bytes=new Uint8Array(await r.arrayBuffer());
    if(bytes.byteLength!==2073644)return null;
    return bytes;
   }catch{return null}finally{clearTimeout(id);markLoaded()}
  };
  const [voice]=await Promise.all([getVoice(),...Object.keys(namesOfArt).map(id=>new Promise((ok,bad)=>{
   const img=new Image();
   img.onload=()=>{art[id]=img;markLoaded();ok()};
   img.onerror=bad;img.decoding='async';img.src='./art/'+namesOfArt[id]+'.webp';
  }))]);
  const paint=cv=>WinterTable(cv.getContext('2d',{alpha:false}),art,Path2D,make,L);
  const mini=innerWidth<=700||innerHeight<=500;
  world.width=mini?1152:innerWidth>=1670?1920:1536;world.height=world.width*9/16;
  const draw=paint(world);
  let route=null,flavor=2,selected=1,p=M.plan(0),t=0,z=0,live=0,answer=0;
  let speed=1,cc=true,manual=true,state='home',hold='',next=null,scene=null;
  let tapped=-5,replied=-5,glimmer=-5,lastUpdate=-5,lastFrame=-1,prevPhase=-1;
  let modal='',resumeAfter=false,prevFocus=null,shotRig=null;
  const sound=WinterTransport($('media'),(txt,ms)=>{showCC(true);notify(txt,ms)},M,voice);
  if(!voice){
   $('audio').disabled=true;
   sound.mute(true);
   notify('声音没能载入，先用字幕播放。可刷新后重试。',5200);
  }
  // Private memory book. Save the pose and drink locally, never the random
  // generator, play head, or next outcome. Skipped frames do not earn a stamp.
  const keyBook='noa.snow-chance.seen.v1',memories=new Map();
  let returnToBook=false,local=true,bookRig=null,bookId=0,bookTime=0,bookLast=0,bookPlaying=false,reel=null;
  try{
   const raw=JSON.parse(localStorage.getItem(keyBook)||'[]');
   if(Array.isArray(raw))for(const row of raw.slice(0,19)){
    if(!Array.isArray(row)||row.length!==4||!row.every(Number.isInteger))continue;
    const [id,path,flavor,choice]=row;
    if((path===0||path===1)&&flavor>=0&&flavor<=2&&[1,2].includes(choice)&&M.plan(path).windows.some(a=>a[0]===id))memories.set(id,{route:path,flavor,choice});
   }
  }catch{local=false}
  function countMemories(){
   const n=memories.size;
   say('seen',n+' / 19');say('endBook','雪夜相册　'+n+' / 19　›');view.dataset.seen=String(n);
   title('album','雪夜相册，已收集 '+n+' 个瞬间 (A)');
  }
  function remember() {
   let changed=false;
   for(const id of scene.actions){
    if(memories.has(id))continue;
    memories.set(id,{route:route??0,flavor,choice:selected});changed=true;
   }
   if(!changed)return;
   countMemories();
   if(local)try{
    localStorage.setItem(keyBook,JSON.stringify(Array.from(memories,([i,a])=>[i,a.route,a.flavor,a.choice])));
   }catch{local=false}
  }
  const names=['一口变团子','躲在桌沿','咦？','听你说','笑出声','晕乎乎','没气了','我知道了','偏一偏头','赢了一局','从旁边冒头','尝一口','说的就是你','再来一杯','化在桌上','碰一下','猜猜哪一杯','换个口味','雪夜来客'];
  const windows=[
   [12.04,13.16],[14.33,16.51],[13.01,14.53],[3.43,4.8],[18.03,19.72],
   [19.68,20.96],[20.69,21.79],[21.68,22.88],[12.86,15.87],[24.65,25.93],
   [29.12,31.66],[8.55,11.54],[26.73,28.31],[25.55,27.06],[26.45,29.07],
   [6.12,8.85],[21.41,23.6],[23.29,25.39],[28.46,31.94]];
  function bookFrame(){
   if(!bookRig)bookRig=paint($('print'));
   const at=reel.a+Math.min(bookTime,reel.b-reel.a);
   bookRig(at,{...reel.opts,quiet:true,air:at});
   $('memory').dataset.still=at.toFixed(3);
  }
  function playerIcon(){
   icon('revisit',bookPlaying?'pause':'play');
   title('revisit',bookPlaying?'暂停回放':'播放这个瞬间');
  }
  function showMemory(id){
   const known=memories.get(id);
   if(!known){bookId=0;reel={a:0,b:0,opts:{route:0,flavor}};bookTime=0;bookPlaying=false}
   else{
    bookId=id;const [a,b]=windows[id-1],anchor=M.plan(known.route).windows.find(f=>f[0]===id)[2];
    reel={a,b,opts:known,anchor};
    bookTime=matchMedia('(prefers-reduced-motion: reduce)').matches?anchor-a:0;
    bookPlaying=!matchMedia('(prefers-reduced-motion: reduce)').matches;
   }
   bookLast=clock();bookFrame();playerIcon();
   visible('revisit',!!bookId);
   say('memName',bookId?names[id-1]:'第一杯，留给你');
   say('memCount',memories.size+' / 19');
   say('memDesc',bookId?F.list[id-1].line:'一起碰个杯，遇见的小动作会留在这里。');
   for(const b of $('stamps').querySelectorAll('button:not(:disabled)'))b.setAttribute('aria-pressed',String(+b.dataset.id===id));
   $('memory').dataset.pose=String(bookId);
  }
  function animateBook(now){
   if(!bookPlaying||!reel||now-bookLast<1/32)return;
   bookTime+=Math.min(.12,now-bookLast)*.80;bookLast=now;
   if(bookTime>=reel.b-reel.a+.27){
    bookPlaying=false;bookTime=reel.anchor-reel.a;playerIcon();
   }
   bookFrame();
  }
  function openBook(){
   if(modal)return;
   openCard('book','雪夜相册');
   const cards=$('stamps');cards.replaceChildren();
   // Place found memories first, in the order you met them.
   const ids=[...memories.keys(),...F.list.map(f=>f.id).filter(id=>!memories.has(id))];
   for(const id of ids){
    const b=document.createElement('button'),hit=memories.has(id);
    b.type='button';b.id='memo'+id;b.dataset.id=String(id);b.disabled=!hit;
    const num=document.createElement('i');num.textContent=pad(id);
    b.append(num,hit?names[id-1]:'未遇见');
    if(hit)b.onclick=()=>showMemory(id);
    cards.append(b);
   }
   visible('gift',memories.size===19);
   say('localInfo',local?'只保存在当前浏览器。点亮的瞬间可以单独回看。':'当前浏览器未开放存储，本次打开期间可回看。');
   showMemory(bookId||[...memories.keys()].at(-1)||0);
  }
  on('revisit',()=>{
   if(modal!=='book'||!bookId)return;
   if(!bookPlaying&&(Math.abs(bookTime-(reel.anchor-reel.a))<.001||bookTime>=reel.b-reel.a))bookTime=0;
   bookPlaying=!bookPlaying;bookLast=clock();playerIcon();bookFrame();
  });
  countMemories();
  const stops=()=>[[p.meet,'offer'],[p.guess,'choice'],[p.find,'find']].filter(e=>e[0]!=null);
  const titleNow=()=>route==null||t<M.begin?'雪夜的汽水':p.name;
  const chaptersNow=()=>route==null?[...p.events.slice(0,4),[M.begin,'气泡里的秘密']]:p.events;
  const accent=n=>M.flavors[n][0];
  const leftTaste=()=>flavor===0?1:0;
  function showCC(v){cc=v;press('cc',cc);title('cc',cc?'隐藏字幕 (C)':'开启字幕 (C)');view.dataset.cc=String(cc);if(scene)caption()}
  function caption(){
   const line=scene.words;visible('line',!!line&&cc);
   if(line&&cc)say('words',line);
  }
  function place(id,pos,ly,hy){
   const [x,y]=M.project(pos),el=$(id);
   el.style.left=(x*100).toFixed(2)+'%';el.style.top=(clamp(y,ly,hy)*100).toFixed(2)+'%';
  }
  function glassPos(g,mirrored=false){
   const a=g.attach(0,-86);return [mirrored?2*g.x-a[0]:a[0],a[1]];
  }
  function targets(){
   const offer=hold==='offer',choice=hold==='choice',find=hold==='find';
   const target=scene.target;
   visible('noa',!find&&target[1]<893);
   if(!find)place('noa',target,.14,.85);
   visible('leftCup',choice);visible('rightCup',choice||offer);visible('halo',find);
   if(offer||choice)place('rightCup',glassPos(scene.g),.18,offer?.912:.855);
   if(choice&&scene.other)place('leftCup',glassPos(scene.other.g,true),.18,.855);
   if(find)place('halo',scene.crown,.12,.86);
  }
  function drawOpts(now){
   const reaction=Math.max(F.pulse(now-tapped,.055),F.pulse(now-replied,.11));
   return {route,flavor,choice:selected,air:z,quiet:state==='home'||state==='end',
    pet:F.beat(now-tapped,-.035,.15,.24,.57),tap:reaction,answer:answer?F.beat(now-replied,0,.49,2.41,3.92):0,live};
  }
  function mark(){
   const seek=$('seek');
   seek.value=String(t);seek.setAttribute('aria-valuetext',long(t)+' / '+long(p.D));
   $('marks').style.setProperty('--q',(100*t/p.D)+'%');
   say('now',fmt(t>=p.D-.00001?Math.ceil(p.D):t));
   const phase=M.frameAt(t,p);
   if(phase!==prevPhase){
    prevPhase=phase;const name=p.events[phase][1];say('chapter',name);
    title('chapters',name+' · 选择片段');view.dataset.phase=String(phase);
   }
  }
  function render(now=clock()){
   scene=draw(t,drawOpts(now));lastFrame=now;
   if(state!=='home')remember();
   if(hold==='find'||now-glimmer<.7){
    const a=now-glimmer;
    if(a>=0&&a<.7){
     const ctx=world.getContext('2d'),[x,y]=M.project(scene.crown);
     ctx.save();ctx.translate(world.width*x,world.height*y);ctx.scale(world.width/1672,world.height/941);
     ctx.globalAlpha=Math.sin(a/.7*Math.PI)*.88;ctx.fillStyle='#fff2c6';
     for(let i=0;i<6;i++){
      ctx.save();ctx.translate((i%2?1:-1)*(129+a*54),-11-56*a+35*Math.sin(i*2.25));
      ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(3,-2);ctx.lineTo(7,0);ctx.lineTo(2,2);ctx.lineTo(0,11);ctx.lineTo(-2,2);ctx.lineTo(-7,0);ctx.lineTo(-3,-2);ctx.closePath();ctx.fill();ctx.restore();
     }
     ctx.restore();
    }
   }
   targets();caption();mark();promptHere(now);
   Object.assign(view.dataset,{form:scene.form,time:t.toFixed(4),air:z.toFixed(3),engine:sound.engine,track:route==null?'shared':String(sound.channel),part:scene.actions.join(','),blink:(scene.kid?.blink??scene.blink).toFixed(2),mouth:scene.lips[0].toFixed(3),rim:scene.p.rim.map(n=>n.toFixed(1)).join(','),gap:scene.p.gap.toFixed(2)});
  }
  function marks(){
   $('marks').replaceChildren();prevPhase=-1;$('seek').max=String(p.D);
   say('duration',fmt(Math.ceil(p.D)));$('duration').title=long(p.D);
   for(const [at] of chaptersNow().slice(1)){
    const tick=document.createElement('i');tick.style.left=100*at/p.D+'%';
    if([p.q0,p.d0,p.end].includes(at))tick.className='hot';$('marks').append(tick);
   }
  }
  function pickLabel(id,which,label){
   const b=$(id);b.replaceChildren();const drop=document.createElement('i');
   drop.className='sweet soda'+which;b.append(drop,label+' · '+accent(which));
  }
  // These short observations live below the picture. The five spoken
  // lines keep their own subtitles in the original timing.
  function storyText(){
   if(t<4.78)return '她在窗边等你。';
   if(t<8.5)return '这一杯，敬今天的你。';
   if(t<10.74)return '只喝一小口。';
   if(t<M.begin)return '还有一颗气泡……';
   if(t>=p.end)return t<35.7?'窗边又坐着熟悉的她。':'这次，换她听你说。';
   const u=t-M.begin;
   if(u<8.91){
    if(route===1)return u<1.92?'一团雪抱住了杯子。':u<4.24?'她藏在桌沿后面。':u<6.83?'气泡飘到哪儿啦？':'她的小手跟着气泡走。';
    return u<2.2?'她歪着头看你。':u<5.45?'小小的她又举起了杯子。':u<7.37?'气泡挠了挠她的脸颊。':'她眨眨眼，气泡不见了。';
   }
   if(u<10.94)return '她看看左边，又看看右边。';
   if(u<12.56)return '她也看向了'+accent(selected===1?leftTaste():flavor)+'汽水。';
   if(route===1)return u<14.14?'猜中了，她眯起了眼。':u<16.23?'借桌沿睡一小会儿。':u<17.42?'光环还在，她去哪儿了？':'原来藏在右边呀。';
   return u<14.52?'她高兴得举起双手。':u<16?'说的就是你呀。':'灯光正好落在她脚边。';
  }
  function promptHere(now){
   if(state!=='play')return;
   const text=now-tapped<.87&&t>0?(scene.form==='N'?'她朝你眨了一下眼。':scene.form==='D'?'帽子轻轻抖了一下。':'她悄悄朝你偏了偏头。'):storyText();
   say('cue',text);
  }
  function controls(){
   const home=state==='home',end=state==='end',paused=state==='paused',running=state==='play';
   const wait=state==='hold',choice=hold==='choice',find=hold==='find',offer=hold==='offer';
   visible('recipe',home);visible('act',!home&&!end);visible('goodnight',end);
   visible('badge',paused);visible('photo',end&&!!answer);
   for(let i=0;i<3;i++){
    press('flavor'+i,i===flavor);visible('reply'+i,!answer);
   }
   say('tasteName',accent(flavor));
   $('visit').classList.toggle('finish',end);
   say('meetHint',end?answer?['','这件好事，想不想接着聊？','不着急，坐下来聊几句吧。','那就再陪你坐一会儿。'][answer]:'还想聊一会儿吗？':'想多了解站长一点吗？');
   say('closing',answer?SnowBeat.letters[route==null?0:route+1][answer-1][1]:'今天过得怎么样？');
   title('audio',!voice?'本次声音未载入，请刷新后重试':sound.muted?'打开声音 (M)':'静音 (M)');
   press('audio',!sound.muted);icon('audio',sound.muted?'mute':'sound');
   icon('play',running?'pause':'play');title('play',running?'暂停 (空格)':wait?'回应 (空格)':end?'重播 (空格)':'播放 (空格)');
   say('slow',speed===1?'1×':'0.5×');press('slow',speed!==1);
   if(!home&&!end){
    $('act').dataset.hold=hold;
    say('mode',(manual?'互动':'连播')+'   ·   '+titleNow()+'   /   '+accent(flavor)+'汽水');
    const cue=offer?'举起你的汽水，碰个杯吧。':choice?'她想让你举哪杯呢？':find?'她躲起来了，点一下光环。':
       paused?'停在这一刻。':storyText();
    if(!running)say('cue',cue);
    visible('second',choice);visible('fresh',!choice);say('auto',manual?'切到连播':'切到互动');
    if(choice){
     pickLabel('second',leftTaste(),'左杯');pickLabel('first',flavor,'右杯');
     title('leftCup','举左边的'+accent(leftTaste())+'汽水');title('rightCup','举右边的'+accent(flavor)+'汽水');
    }else{
     say('first',offer?'举杯':find?'叫她回来':paused?'继续播放':'暂停');
     if(offer)title('rightCup','一起碰杯');
    }
   }
   Object.assign(view.dataset,{status:state,hold,plan:route==null?'pending':String(route),flavor:String(flavor),answer:String(answer),choice:String(selected),manual:String(manual),speed:String(speed),cc:String(cc),muted:String(sound.muted)});
   render();
  }
  function clear(){
   sound.stop();t=z=live=answer=0;hold='';state='home';manual=true;next=null;tapped=replied=glimmer=-5;
   route=null;p=M.plan(0);selected=1;marks();visible('toast',false);lastUpdate=clock();
  }
  function home(){clear();controls()}
  // t is story time. A single uniform draw at the end of the sip belongs
  // to this cup. Pausing, rewinding and taking photographs keep the result.
  function reveal(){
   if(route!==null||t<M.deal)return;
   route=M.roll();p=M.plan(route);
   view.dataset.plan=String(route);
   marks();
   if(state==='play')sound.branch(route);
  }
  function advance(){
   if(state!=='play')return;
   const nb=sound.time(),dt=Math.max(0,nb-t);
   const before=t;z+=dt;live=0;t=nb;reveal();
   if(before<M.begin&&t>=M.begin)controls();
   if(next&&t>=next[0]-.00002){
    t=next[0];hold=next[1];next=null;sound.stop();state='hold';controls();
   }else if(t>=p.D-.00002){
    sound.stop();t=p.D;state='end';hold='';controls();
   }
  }
  function resume(){
   if(state==='end'||t>=p.D-.00001)clear();
   if(state==='hold'&&hold==='find')glimmer=clock();
   if((state==='hold'||state==='home')&&(scene?.kid?.blink??scene?.blink)>.5)tapped=clock()-.10;
   next=manual?stops().find(e=>e[0]>t+.00005):null;
   state='play';hold='';live=0;
   sound.go(route??0,t,next?.[0]??p.D,speed);lastUpdate=clock();controls();
  }
  function pause(){
   if(state!=='play')return;
   advance();if(state==='play'){sound.stop();state='paused';hold='';controls()}
  }
  function answerStop(n){
   if(state!=='hold')return;
   if(hold==='choice')selected=n||selected;
   resume();
  }
  function toggle(){
   if(state==='home'){manual=true;resume()}
   else if(state==='hold')answerStop();
   else if(state==='play')pause();
   else if(state==='end'){const mode=manual;clear();manual=mode;resume()}
   else resume();
  }
  function seek(to){
   // An unseen cup cannot be rerolled by dragging across the ending.
   // Seeking past its landing first brings the viewer to the sip.
   if(route===null&&to>=M.deal){
    to=9.43;notify('先陪她喝一口吧。按播放继续。',1900);
   }
   sound.stop();answer=0;t=clamp(to,0,p.D);z=t;live=0;next=null;hold='';
   state=t>=p.D-.00005?'end':'paused';tapped=replied=glimmer=-5;
   if(manual&&state!=='end'){
    const stop=stops().find(e=>Math.abs(e[0]-t)<.00035);
    if(stop){state='hold';hold=stop[1];t=stop[0]}
   }
   controls();
  }
  function change(fn){
   advance();const running=state==='play';
   fn();
   if(running||state==='hold'&&!manual)resume();else controls();
  }
  function tap(){
   if(hold==='find'){answerStop();return}
   if(tapped+.4<clock()){tapped=clock();render()}
  }
  function update(now){
   const dt=clamp(now-lastUpdate,0,.25);lastUpdate=now;
   if(state==='play')advance();
   else if(state!=='paused'){z+=dt;live+=dt}
  }
  let story;
  function loop(){
   const now=clock();requestAnimationFrame(loop);
   if(document.hidden)return;
   if(modal){if(modal==='book')animateBook(now);else if(modal==='chat')story?.tick(now);return}
   if(state==='paused'&&now-tapped>.61&&lastFrame-tapped>.58)return;
   const delay=state==='play'||now-tapped<.4||now-replied<3.95?1/65:1/26;
   if(now-lastFrame<delay)return;
   update(now);render(now);
  }
  function openCard(key,name){
   if(modal)return;
   prevFocus=document.activeElement;resumeAfter=state==='play';
   if(resumeAfter){pause();if(state!=='paused')resumeAfter=false}
   modal=key;visible('veil',true);say('cardTitle',name);
   for(const id of ['how','list','picture','book'])visible(id,key===id);
   $('card').classList.toggle('image',key==='picture');$('card').classList.toggle('journal',key==='book');$('card').scrollTop=0;
   $('dismiss').focus({preventScroll:true});
  }
  function closeCard(go=true){
   if(!modal)return;
   const restart=resumeAfter&&go;
   if(modal==='book')bookPlaying=false;
   if(modal==='picture'){$('image').removeAttribute('src');$('save').removeAttribute('href')}
   modal='';visible('veil',false);lastUpdate=clock();resumeAfter=false;
   if(prevFocus?.isConnected&&prevFocus!==document.body)prevFocus.focus({preventScroll:true});
   if(returnToBook&&go){
    returnToBook=false;openBook();resumeAfter=restart;
    $('gift').focus({preventScroll:true});return;
   }
   returnToBook=false;
   if(restart)resume();
  }
  function chapterMenu(){
   const list=$('list');list.replaceChildren();
   chaptersNow().forEach(([time,name],i)=>{
    const b=document.createElement('button'),e=document.createElement('i');
    b.type='button';b.id='chapter'+i;e.textContent=fmt(time);
    b.append(e,name);b.setAttribute('aria-current',String(i===scene.phase));
    b.onclick=()=>{closeCard(false);
     if(route===null&&time===M.begin){seek(9.04);resume()}
     else seek(time);$('play').focus({preventScroll:true})};list.append(b);
   });
   const album=document.createElement('button');album.type='button';album.id='listBook';
   album.textContent='雪夜相册　'+memories.size+' / 19　›';
   album.onclick=()=>{const shouldResume=resumeAfter;closeCard(false);openBook();resumeAfter=shouldResume};list.append(album);
   openCard('list',titleNow()+' · 选择片段');
  }
  on('gift',()=>{
   if(modal!=='book'||memories.size!==19)return;
   const wasPlaying=resumeAfter;closeCard(false);camera(true,true);resumeAfter=wasPlaying;
   if(modal==='picture')returnToBook=true;
   else if(wasPlaying)resume();
  });
  function camera(souvenir=false,together=false){
   if(modal)return;
   openCard('picture',together?'雪夜相册 · 十九个瞬间':souvenir?'这一晚的纪念照':'这一刻');
   try{
    if(!shotRig){const cv=make(1920,1080);shotRig={cv,ink:paint(cv)}}
    const {cv,ink}=shotRig;
    let image=cv;
    const detail=together?'窗边的约定     19 / 19':titleNow()+' · '+accent(flavor)+'汽水';
    let stamp=souvenir?detail:detail+' · '+long(t);
    if(!souvenir){
     ink(t,drawOpts(clock()));
    }else{
     // Rehearse the corresponding beats off screen. The saved portrait follows
     // the selected drink and the chosen hand without changing the live frame.
     const times=together?[7.80,16.84,13.68]:route===0?[7.80,16.84,30.38]:[7.80,13.68,27.91];
     const card=make(2288,1034),c=card.getContext('2d');image=card;
     c.fillStyle='#faf0dd';c.fillRect(0,0,card.width,card.height);c.imageSmoothingQuality='high';
     for(const [i,at] of times.entries()){
      ink(at,together?memories.get([16,9,3][i]):{route,flavor,choice:selected});
      const x=30+i*749;
      c.drawImage(cv,491,0,938,1080,x,30,730,840);
     }
     c.fillStyle='#413348';c.font='600 55px "Songti SC","SimSun",serif';c.fillText('雪夜的汽水',44,967);
     c.fillStyle='#8b6568';c.font='32px "Microsoft YaHei","PingFang SC",sans-serif';c.textAlign='right';c.fillText('诺亚的汽水铺      /      '+detail,2248,965);
     c.strokeStyle='#a87959';c.lineWidth=3.5;c.beginPath();c.ellipse(1144,951,78,16,-.12,0,Math.PI*2);c.stroke();
     c.beginPath();c.ellipse(1144,955,49,9,-.12,0,Math.PI);c.stroke();
    }
    const uri=image.toDataURL('image/jpeg',.97);
    if(uri.length<1000)throw Error('Encoder unavailable');
    $('image').src=uri;$('save').href=uri;
    $('save').download=together?'Noa-SnowChance-19.jpg':'Noa-SnowChance-'+(route===null?'evening':p.slug)+'-'+(souvenir?'postcard-'+flavor:Math.round(t*60)) +'.jpg';
    say('stamp',stamp);
   }catch(e){closeCard();notify('这个浏览器暂时不能保存照片。',2600)}
  }
  async function full(){
   try{
    const el=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement){
     await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    }else{
     await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
    }
   }catch{notify('浏览器没有开启全屏，可以横过来看。')}
  }
  function action(id,fn){on(id,e=>{if(!modal)fn(e)})}
  on('dismiss',()=>closeCard());on('veil',e=>{if(e.target===$('veil'))closeCard()});
  action('endBook',openBook);action('album',openBook);action('help',()=>openCard('how','冬夜小记'));
  action('chapters',chapterMenu);action('full',full);action('snap',()=>camera());action('photo',()=>camera(true));
  action('play',toggle);action('world',()=>{if(state!=='hold')toggle()});
  action('noa',tap);action('start',()=>{manual=true;resume()});
  action('watch',()=>{manual=false;resume()});action('reset',home);action('fresh',home);action('again',()=>{const mode=manual;clear();manual=mode;resume()});
  action('cc',()=>{showCC(!cc);controls()});
  action('audio',()=>change(()=>sound.mute(!sound.muted)));
  action('auto',()=>change(()=>manual=!manual));
  action('slow',()=>change(()=>speed=speed===1?.5:1));
  action('first',()=>state==='hold'?answerStop(2):toggle());action('second',()=>answerStop(1));
  action('rightCup',()=>answerStop(2));action('leftCup',()=>answerStop(1));action('halo',()=>answerStop());
  $('seek').addEventListener('input',e=>{if(!modal)seek(+e.target.value)});
  for(let i=0;i<3;i++){
   action('flavor'+i,()=>{flavor=i;controls()});
   action('reply'+i,()=>{answer=i+1;replied=clock();controls()});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();resumeAfter=false}else lastUpdate=clock()});
  document.addEventListener('keydown',e=>{
   if(modal==='chat'||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key===' '&&e.target.closest?.('#visit a,#visit button'))return;
   const key=e.key.toLowerCase();
   if(modal){
    if(key===' '&&modal==='book'&&bookId){e.preventDefault();$('revisit').click();return}
    if(key==='escape'){e.preventDefault();closeCard()}
    if(key==='tab'){
     const all=Array.from($('card').querySelectorAll('button,a')).filter(el=>el.offsetWidth);
     if(document.activeElement===all.at(-1)&&!e.shiftKey){e.preventDefault();all[0].focus()}
     else if(document.activeElement===all[0]&&e.shiftKey){e.preventDefault();all.at(-1).focus()}
    }
    return;
   }
   if(e.repeat&&!['arrowright','arrowleft'].includes(key))return;
   if(key===' '){e.preventDefault();toggle();return}
   if(key==='arrowleft'||key==='arrowright'){
    e.preventDefault();seek((Math.round(t*60)+(key==='arrowright'?1:-1)*(e.shiftKey?60:1))/60);return;
   }
   if(key==='1'||key==='2'||key==='3'){
    const i=Number(key)-1;
    if(state==='end'&&!answer)$('reply'+i).click();
    else if(hold==='choice'&&i<2)answerStop(i+1);
    return;
   }
   if(key==='a'){e.preventDefault();openBook();return}
   const shortcut={m:'audio',c:'cc',r:'reset',s:'slow',f:'full',p:'snap',n:'noa','?':'help',j:'chapters'}[key];
   if(shortcut){e.preventDefault();$(shortcut).click()}
  });
  story=WindowTalk({
   draw,sound,motion:M,hasAudio:!!voice,full,
   collect(frame,variant,drink){
    let added=false;
    for(const id of frame.actions){
     if(memories.has(id)||!M.plan(variant).windows.some(x=>x[0]===id))continue;
     memories.set(id,{route:variant,flavor:drink,choice:1});added=true;
    }
    if(!added)return;
    countMemories();
    if(local)try{localStorage.setItem(keyBook,JSON.stringify(Array.from(memories,([k,a])=>[k,a.route,a.flavor,a.choice])))}catch{local=false}
   },
   stopGame(){
    const wasRunning=state==='play';
    if(wasRunning)pause();
    modal='chat';visible('toast',false);return wasRunning&&state==='paused';
   },
   backToGame(again,chosen){
    if(state==='home'&&[0,1,2].includes(chosen))flavor=chosen;
    modal='';lastUpdate=clock();
    if(again&&state==='paused'&&!document.hidden)resume();
    else controls();
   },
   readCup(){
    const changed=route!==null&&t>=M.begin;
    return {state,t,flavor,form:changed?(route===1?'D':'Q'):'N',answer,raised:t>=7.8};
   }
  });
  home();visible('loading',false);view.dataset.ready='true';html.dataset.ready='true';$('shell').inert=false;
  if(!new URLSearchParams(location.search).has('soda'))story.enter();
  loop();
 }catch(e){
  html.dataset.ready='failed';$('shell').inert=false;
  $('loading').textContent='暂时没能载入场景。';
  const reload=document.createElement('button');reload.type='button';reload.className='gold';
  reload.textContent='重新载入';reload.onclick=()=>location.reload();$('loading').append(reload);console.error(e);
 }
})();
