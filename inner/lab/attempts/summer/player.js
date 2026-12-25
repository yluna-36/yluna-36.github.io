import {attach,original,saveAs} from './stream.js';
const $=id=>document.getElementById(id),f=$('film'),d=$('realtime'),v=$('video'),poster=$('poster'),mount=$('mount'),box=$('loading'),seek=$('seek'),stage=$('player');
const starts=[0,504,972,1692,2160],cues=Array.from(document.querySelectorAll('[data-frame]'));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),last=2159,chapter=i=>i<504?0:i<972?1:i<1692?2:3;
const view={yaw:0,pitch:0,zoom:1,sub:true};
let pos=0,running=false,live=false,pending=null,scene,rate=1,request=0,prev=-1,repeat=false,intent=0,epoch,bad=false;
function notice(text){$('status').hidden=!text;$('status').textContent=text}
const stream=attach(v,notice),current=()=>live?pos:clamp(Math.round(stream.position()*30),0,last);
function highlight(i){cues.forEach((c,j)=>c.setAttribute('aria-current',String(chapter(i)===j)))}
function show(on){
 live=on;d.setAttribute('aria-pressed',String(on));f.setAttribute('aria-pressed',String(!on));
 mount.hidden=!(on&&scene&&!bad);$('tools').hidden=mount.hidden;
 v.hidden=on||!v.hasAttribute('src');poster.hidden=on||!v.hidden;
 box.hidden=!on||!!scene&&!bad;
 $('tip').textContent=on?'拖动转向 · 滚轮缩放 · 轻点暂停':'无声短片　·　1440 × 1080　·　30 帧/秒';
 highlight(current());
 let hash=on?'#3d':'';if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)
}
function paint(force=false){
 if(!scene||!live||(!force&&prev===pos))return;
 scene.draw(pos/30);if(chapter(prev)!==chapter(pos)||force)highlight(pos);prev=pos;seek.value=pos;
 let s=Math.floor(pos/30);$('time').textContent=(s>=60?'01:':'00:')+String(s%60).padStart(2,'0');
 seek.setAttribute('aria-valuetext',(pos/30).toFixed(2)+' 秒')
}
function clock(){epoch=performance.now()-pos*1000/(30*rate)}
function tick(now){
 if(!running||!live)return;let c=chapter(pos),next=Math.max(0,Math.floor((now-epoch)*.03*rate));
 if(repeat&&next>=starts[c+1]){pos=starts[c];clock()}else pos=Math.min(last,next);
 paint();if(pos===last&&!repeat){play(false);return}
 request=requestAnimationFrame(tick)
}
function play(start){
 cancelAnimationFrame(request);running=Boolean(start&&live&&scene&&!document.hidden);
 let text=running?'暂停':pos===last?'重播':'播放';$('play').textContent=text;$('play').setAttribute('aria-label',text);
 if(!running)return;if(pos===last)pos=repeat?1692:0;clock();request=requestAnimationFrame(tick)
}
v.ontimeupdate=()=>{if(!live)highlight(current())};
function movie(frame,start){
 ++intent;play(false);notice('');
 if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
 stream.move(frame/30,start);show(false)
}
function fail(){
 play(false);bad=true;show(live);
 $('message').textContent='舞台未能加载。可以返回原片观看，或用支持 WebGL 2 的浏览器重试。';$('progress').hidden=true;
}
async function preload(){
 const meter=$('progress');let received=0;
 async function getModel(name){
  const res=await fetch('./'+name+'.glb');if(!res.ok)throw Error('model '+res.status);
  if(!res.body)return res.arrayBuffer();
  const reader=res.body.getReader(),parts=[];
  for(;;){let {value,done}=await reader.read();if(done)break;parts.push(value);received+=value.length;meter.value=Math.min(.97,received/8525516*.97)}
  return new Blob(parts).arrayBuffer()
 }
 const [,m]=await Promise.all([import('./engine.js'),import('./stage.js')]);
 scene=await m.makeScene(mount,view,getModel);meter.value=1;gestures(scene.canvas)
}
async function realtime(frame,start){
 let id=++intent;pos=frame;stream.stop();play(false);notice('');show(true);
 if(bad)return fail();
 try{
  if(!pending)pending=preload();await pending;
  if(!live||id!==intent)return;
  show(true);paint(true);play(start)
 }catch(e){console.error(e);fail()}
}
function scrollStage(){
 let b=stage.getBoundingClientRect();
 if(b.top<0||b.top>innerHeight*.34)stage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
}
function reset(){Object.assign(view,{yaw:0,pitch:0,zoom:1});paint(true)}
function gestures(c){
 let p;
 c.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;p={x:e.clientX,y:e.clientY,a:view.yaw,b:view.pitch,id:e.pointerId,moved:false};c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!p||p.id!==e.pointerId)return;
   let dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)+Math.abs(dy)<5&&!p.moved)return;
   p.moved=true;view.yaw=clamp(p.a-dx/c.clientWidth*2.31,-.57,.57);view.pitch=clamp(p.b+dy/c.clientHeight*.77,-.14,.34);paint(true)
 };
 c.onpointerup=e=>{if(p?.id!==e.pointerId)return;if(!p.moved)play(!running);p=null};
 c.onlostpointercapture=c.onpointercancel=()=>{p=null};c.ondblclick=reset;
 c.addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(e.deltaY*.0012),.74,1.23);paint(true)},{passive:false})
}
async function snap(){
 if(!scene||!live)return;
 let frame=pos,blob=await scene.snapshot();
 if(!blob){notice('照片生成失败，请重试。');return}
 saveAs(blob,'茶话会-夏日-'+Math.round(frame*1000/30)+'.png');$('snap').textContent='已拍照';setTimeout(()=>$('snap').textContent='拍照 ↓',1400)
}
$('save').onclick=async e=>{
 let b=e.currentTarget;b.disabled=true;notice('');let text=b.innerHTML;b.textContent='正在准备原片…';
 try{let blob=await original((i,n)=>b.textContent='准备原片 '+i+'/'+n);saveAs(blob,'圣三一茶话会-按下夏天.mp4')}
 catch(err){notice('下载中断，请重试。')}
 finally{b.disabled=false;b.innerHTML=text}
};
mount.addEventListener('lost',fail);
f.onclick=()=>{if(live)movie(pos,running);else if(!poster.hidden)movie(0,true)};
poster.onclick=()=>movie(0,true);
d.onclick=()=>{if(!live)realtime(current(),!v.paused||!poster.hidden)};
$('back').onclick=()=>movie(pos,false);
$('peek').onclick=()=>{reset();realtime(2133,false);scrollStage()};
$('play').onclick=()=>play(!running);$('snap').onclick=snap;
$('captions').onclick=e=>{view.sub=!view.sub;e.currentTarget.textContent=view.sub?'字幕开':'字幕关';e.currentTarget.setAttribute('aria-pressed',String(view.sub));paint(true)};
$('repeat').onclick=e=>{repeat=!repeat;e.currentTarget.setAttribute('aria-pressed',String(repeat))};
$('reset').onclick=reset;
$('speed').onclick=e=>{rate=rate===1?.5:rate===.5?1.5:1;e.currentTarget.textContent=rate+'×';clock()};
$('full').hidden=!stage.requestFullscreen;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{$('full').hidden=true}};
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'退出':'全屏'};
seek.oninput=()=>{pos=+seek.value;play(false);paint()};
cues.forEach(b=>b.onclick=()=>{let t=+b.dataset.frame;if(live){reset();realtime(t,true)}else movie(t,true);scrollStage()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){play(false);stream.stop()}});
document.addEventListener('keydown',e=>{
 if(!live||!scene||e.target.matches('a,button,input')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space')play(!running);
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){pos=clamp(pos+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?30:1),0,last);play(false);paint()}
 else if(e.code==='KeyP')snap();else if(e.code==='KeyR')reset();else return;e.preventDefault()
});
if(location.hash==='#3d')realtime(0,true);else highlight(0);
