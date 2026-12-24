const $=id=>document.getElementById(id);
const f=$('film'),d=$('realtime'),v=$('video'),poster=$('poster'),mount=$('mount'),box=$('loading'),seek=$('seek');
let scene=null,pending=null,live=false,running=false,pos=0,prev=-1,epoch,rate=1,request=0,bad=false;
const view={azimuth:0,elevation:0,hideCaptions:false},clamp=(a,min,max)=>Math.max(min,Math.min(a,max)),last=959;
const current=()=>live?pos:clamp(Math.round((v.currentTime||0)*30),0,last);
function showMode(on){
 live=on;
 f.setAttribute('aria-pressed',String(!on));d.setAttribute('aria-pressed',String(on));
 mount.hidden=!(on&&scene);$('tools').hidden=mount.hidden;
 v.hidden=on||!v.hasAttribute('src');poster.hidden=on||!v.hidden;
 box.hidden=!on||!!scene;
 $('tip').textContent=on?'拖动舞台调整视角，轻点播放或暂停':'无声短片　·　1440 × 1080　·　30 帧/秒';
}
function paint(force=false){
 if(!scene||!live||(!force&&prev===pos))return;
 scene.draw(pos/30);prev=pos;seek.value=pos;
 $('time').textContent='00:'+String(Math.floor(pos/30)).padStart(2,'0');
 seek.setAttribute('aria-valuetext',(pos/30).toFixed(2)+' 秒');
}
function syncClock(){epoch=performance.now()-pos*1000/(30*rate)}
function tick(now){
 if(!running||!live)return;
 pos=Math.min(last,Math.max(0,Math.floor((now-epoch)*.03*rate)));paint();
 if(pos===last){play(false);return}
 request=requestAnimationFrame(tick)
}
function play(start){
 cancelAnimationFrame(request);running=Boolean(start&&live&&scene&&!document.hidden);
 const text=running?'暂停':pos===last?'重播':'播放';$('play').textContent=text;$('play').setAttribute('aria-label',text);
 if(!running)return;
 if(pos===last)pos=0;syncClock();request=requestAnimationFrame(tick)
}
function movie(frame=0,start=false){
 play(false);
 if(!v.hasAttribute('src')&&(start||frame>0))v.src='./midnight.mp4';
 showMode(false);
 if(v.hasAttribute('src'))v.currentTime=frame/30;
 if(start)v.play().catch(()=>{});else v.pause();
}
function fail(){
 play(false);box.hidden=!live;bad=true;
 $('message').textContent='舞台加载失败。可以返回原片观看，或刷新页面重试。';$('progress').hidden=true;
}
function preload(){
 const meter=$('progress');let received=0;
 async function getModel(name){
  const res=await fetch('./'+name+'.glb');if(!res.ok)throw Error('model '+res.status);
  if(!res.body)return res.arrayBuffer();
  const reader=res.body.getReader(),parts=[];
  for(;;){let {value,done}=await reader.read();if(done)break;parts.push(value);received+=value.length;meter.value=Math.min(.97,received/5205904*.97)}
  return new Blob(parts).arrayBuffer()
 }
 return Promise.all([import('./engine.js'),import('./stage.js')]).then(([,m])=>m.makeScene(mount,view,getModel)).then(s=>{
  scene=s;meter.value=1;gestures(s.canvas)
 })
}
let intent=0;
async function realtime(frame,start,peek=false){
 const id=++intent;pos=frame;v.pause();play(false);showMode(true);if(bad)return fail();
 try{
  if(!pending)pending=preload();await pending;
  if(!live||intent!==id)return;
  if(peek){view.azimuth=0;view.elevation=.025}
  showMode(true);paint(true);play(start)
 }catch(e){console.error(e);fail()}
}
function jump(frame){if(live)realtime(frame,true);else movie(frame,true);scrollStage()}
function scrollStage(){
 let b=$('player').getBoundingClientRect();
 if(b.top<0||b.top>innerHeight*.37)$('player').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
}
function turn(x,y){view.azimuth=clamp(x,-1.13,1.13);view.elevation=clamp(y,-.056,.295);paint(true)}
function gestures(c){
 let grip=null;
 c.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;grip={x:e.clientX,y:e.clientY,a:view.azimuth,b:view.elevation,id:e.pointerId,moved:false};c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!grip||grip.id!==e.pointerId)return;
   const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
   if(Math.abs(dx)+Math.abs(dy)<5&&!grip.moved)return;
   grip.moved=true;turn(grip.a-dx/c.clientWidth*2.65,grip.b+dy/c.clientHeight*.78)
 };
 c.onpointerup=e=>{if(grip?.id!==e.pointerId)return;if(!grip.moved)play(!running);grip=null};
 c.onlostpointercapture=c.onpointercancel=()=>{grip=null}
}
mount.addEventListener('lost',fail);
f.onclick=()=>{if(live)movie(pos,running);else if(!poster.hidden)movie(0,true)};
poster.onclick=()=>movie(0,true);
d.onclick=()=>{if(!live)realtime(current(),!v.paused||!poster.hidden)};
$('back').onclick=()=>movie(pos,false);
$('peek').onclick=()=>{realtime(597,false,true);scrollStage()};
$('play').onclick=()=>play(!running);
$('captions').onclick=e=>{view.hideCaptions=!view.hideCaptions;e.currentTarget.textContent=view.hideCaptions?'字幕关':'字幕开';e.currentTarget.setAttribute('aria-pressed',String(!view.hideCaptions));paint(true)};
$('reset').onclick=()=>turn(0,0);$('left').onclick=()=>turn(view.azimuth-.3,view.elevation);$('right').onclick=()=>turn(view.azimuth+.3,view.elevation);
$('speed').onclick=e=>{rate=rate===1?.5:rate===.5?.25:1;e.currentTarget.textContent=rate+'×';syncClock()};
seek.oninput=()=>{pos=+seek.value;play(false);paint()};
document.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>jump(+b.dataset.frame));
document.addEventListener('visibilitychange',()=>{if(document.hidden){play(false);v.pause()}});
document.addEventListener('keydown',e=>{
 if(!live||!scene||e.target.matches('a,button,input')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space')play(!running);
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){pos=clamp(pos+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?30:1),0,last);play(false);paint()}
 else return;e.preventDefault()
});
if(location.hash==='#3d')realtime(0,true);
