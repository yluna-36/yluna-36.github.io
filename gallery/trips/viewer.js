'use strict';
const jp=A.code==='J',ink=A.ink,ivory=jp?'#fbf3e2':'#faf2da',red=jp?'#b83a22':'#a64325',gold=jp?'#ecbc8f':'#f2cd80',pale=jp?'#e1e8e9':'#deeadb';
const pad=n=>String(n).padStart(2,'0'),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const C='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif',L='Baskerville,"Times New Roman",serif',S='"Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
const layers=A.scenes,photos=A.images,stop=A.duration;
function at(t){let i=0;while(i<layers.length-1&&t>=layers[i+1].cue)i++;return i}
const canvas=document.getElementById('movie'),extra=document.createElement('canvas');
const low={},cache=new Map(),front=canvas.getContext('2d',{alpha:false}),back=extra.getContext('2d',{alpha:false});
let ctx=front,H=1080,W=1920,vertical=false,epoch=0,hot=[],boxes=[];
function size(p){vertical=p;W=p?1080:1920;H=p?1350:1080;for(const c of [extra,canvas]){c.width=W;c.height=H}for(const c of [front,back])c.imageSmoothingQuality='high'}
function get(n) {
 if(!cache.has(n)){
  let im=new Image();im.decoding='async';im.src=photos[n].hi;cache.set(n,im);
  im.decode().then(()=>{if(!playing&&ready)draw()}).catch(()=>{});
 }
 return cache.get(n);
}
function preload(i){
 if(epoch===i+1)return;
 epoch=i+1;
 const next=new Set(layers.slice(Math.max(0,i-1),i+3).filter(s=>s.type!=='end').flatMap(s=>s.ids));
 for(const k of cache.keys())if(!next.has(k))cache.delete(k);
 for(const k of next)get(k);
}
function text(s,x,y,px,col=ink,font=C,weight=700,spacing=0,anchor='left',maxW=0){
 ctx.save();ctx.fillStyle=col;ctx.font=weight+' '+px+'px '+font;ctx.textBaseline='alphabetic';ctx.textAlign=anchor;ctx.letterSpacing=spacing+'px';
 if(maxW)ctx.fillText(s,x,y,maxW);else ctx.fillText(s,x,y);ctx.restore();
}
function fill(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
function rule(x,y,z,Y,col,w=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(z,Y);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()}
function disc(x,y,r,c,edge=0){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(edge){ctx.strokeStyle=c;ctx.lineWidth=edge;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
function appear(a,dy,op){if(a<=0)return;ctx.save();ctx.globalAlpha*=clamp(a);ctx.translate(0,dy*(1-a));op();ctx.restore()}
function emblem(x,y,r,c){
 ctx.save();ctx.translate(x,y);ctx.scale(r/50,r/50);ctx.fillStyle=c;
 if(jp){disc(0,0,46,c);ctx.globalCompositeOperation='source-over';for(let j=-1;j<=1;j++){ctx.beginPath();ctx.strokeStyle=ivory;ctx.lineWidth=3;ctx.arc(j*60,39,30,Math.PI,2*Math.PI);ctx.stroke();}}
 else{for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(0,-5);ctx.quadraticCurveTo(-28,-30,0,-49);ctx.quadraticCurveTo(24,-36,0,-5);ctx.fill();ctx.rotate(Math.PI/3)}disc(0,0,3,c)}
 ctx.restore();
}
function waves(x,y,w,h,col,dim){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.strokeStyle=col;ctx.lineWidth=2.4;
 for(let i=0;i<h/(dim*.5)+2;i++)for(let j=-1;j<w/(dim*2)+2;j++){
  const xx=x+j*dim*2+(i%2)*dim,yy=y+dim*(1+i*.5);
  if(jp){
   ctx.save();ctx.beginPath();ctx.moveTo(xx-dim,yy);ctx.lineTo(xx-dim*.875,yy-dim*.5);ctx.lineTo(xx,yy-dim*.14);ctx.lineTo(xx+dim*.875,yy-dim*.5);ctx.lineTo(xx+dim,yy);ctx.lineTo(xx+dim,yy-1.1*dim);ctx.lineTo(xx-dim,yy-1.1*dim);ctx.clip();
   for(let r=.3;r<=1.02;r+=.17){ctx.beginPath();ctx.arc(xx,yy,r*dim,Math.PI,2*Math.PI);ctx.stroke()}ctx.restore()
  }else if(i%2===0)emblem(xx+(i%4?dim:0),yy-.47*dim,dim*.51,col)
 }ctx.restore();
}
function stamp(x,y,r,a){
 if(a<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(-.18-.26*(1-a));ctx.scale(r/126*(1.28-.28*a),r/126*(1.28-.28*a));ctx.globalAlpha*=a;
 disc(0,0,126,ivory);disc(0,0,118,red,3);ctx.setLineDash([2,6]);disc(0,0,108,red,3);ctx.setLineDash([]);
 rule(-110,-36,110,-36,red,3);rule(-110,36,110,36,red,3);text('VOYAGE',1,-54,24,red,L,700,3,'center');text(A.mon,0,19,56,red,L,700,2,'center');text(A.year,3,82,36,red,L,700,4,'center');disc(-87,0,5,red);disc(87,0,5,red);ctx.restore();
}
function pic(n,x,y,w,h,u,zoom=1,fx=.5,fy=.5,tiny=false){
 let im=tiny?low[n]:cache.get(n);if(!im||!im.complete||!im.naturalWidth)im=low[n];
 if(!im){fill(x,y,w,h,ink);text('载入中',x+w/2,y+h/2,30,ivory,S,400,1,'center',w);return}
 const z=zoom*(tiny?1:1.004+.047*(photos[n].num%2?u:1-u));
 
 const k=Math.max(w/im.naturalWidth,h/im.naturalHeight)*z;
 const sw=w/k,sh=h/k;
 ctx.drawImage(im,(im.naturalWidth-sw)*fx,(im.naturalHeight-sh)*fy,sw,sh,x,y,w,h);
 boxes.push({n,x,y,w,h});
}
function gradient(y,h){let g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(3,15,20,0)');g.addColorStop(.64,'rgba(3,15,20,.62)');g.addColorStop(1,'rgba(2,12,16,.92)');fill(0,y,W,h,g)}
function cover(t,u){
 const v=vertical,edge=v?1080:794,r=v?1.2:1;
 fill(0,0,W,H,ivory);
 if(v){pic(A.hero,0,586,W,H-586,u,1,.56,.56);fill(0,0,W,42,ink);waves(0,0,W,42,ivory,42)}
 else {pic(A.hero,edge,0,W-edge,H,u,1,.56,.5);fill(0,0,64,H,ink);ctx.save();ctx.translate(64,0);ctx.rotate(Math.PI/2);waves(0,0,H,64,ivory,54);ctx.restore()}
 const x=v?64:129,right=v?1016:732,mid=(x+right)/2,yr=v?132:159;
 text('旅 行 手 记　 /　'+A.edition,x,yr-23,v?34:29,ink,S,600,2);
 text(A.dates,right,yr-23,v?34:29,ink,S,600,2,'right');
 rule(x,yr,right,yr,ink,2);rule(x,yr+7,right,yr+7,ink,1);
 appear(ease((t-.05)/.92),19,()=>{
   if(!v)emblem(mid,273,57,red);
   text(A.headline,mid+10,v?353:555,jp?(v?208:220):(v?190:181),red,C,900,jp?24:12,'center',right-x+20);
   text(A.en,mid+7,v?426:664,v?55:56,ink,L,500,12,'center',right-x);
 });
 appear(ease((t-.66)/1.03),28,()=>{
   if(!v)rule(x,753,right,753,ink,1.6);
   text(A.season,mid+5,v?530:859,v?50:53,ink,C,700,7,'center',right-x);
   if(!v)waves(x,965,right-x,85,red,66);
 });
 stamp(v?943:809,v?606:851,v?113:124,ease((t-1.39)/.68))
}
function caption(s,x,y,sz,col,maximum,anchor='left'){
 text(s.caption,x,y,sz,col,C,700,1,anchor,maximum)
}
function openDay(s,day,u,a,b){
 const v=vertical,n=s.ids[0],i=day.day,z=i%3===2,dark=z?ivory:ink,accent=z?gold:red;
 fill(0,0,W,H,z?ink:i%3===1?ivory:pale);
 const left=!v&&i%2===0;
 let x=v?62:left?1298:68,right=v?1018:left?1852:622;
 if(v)pic(n,0,0,W,783,u,1,.5,.47);else pic(n,left?0:692,0,1228,H,u,1,.48,.48);
 const y=v?858:125;
 text('DAY   '+pad(i),x,y,v?38:34,dark,S,600,4);if(v)text(s.place,W/2,y,37,dark,C,700,3,'center',505);text(day.date,right,y,41,dark,L,'italic 400',1,'right');rule(x,y+32,right,y+32,dark,1.5);
 appear(a,32,()=>{
 if(!v)emblem(x+46,295,48,accent);
 text(day.title,x,v?1031:487,v?91:85,accent,C,900,2,'left',right-x);
 text(v?day.en+'   /   '+photos[n].time:day.en,x,v?1099:560,v?36:37,dark,L,'italic 400',1,'left',right-x);
 });
 appear(b,17,()=>{
  if(v){rule(x,1144,right,1144,dark,1);caption(s,x,1247,45,dark,right-x)}
  else{
   let a=s.caption,lines=[];
   if(a.length>12){
    const at=a.indexOf('，'),cut=at>=6&&at<=13?at+1:Math.ceil(a.length/2);lines=[a.slice(0,cut),a.slice(cut)]
   }else lines=[a];
   lines.forEach((line,j)=>text(line,x,709+j*71,42,dark,C,600,1,'left',right-x));
   rule(x,918,right,918,dark,1.5);text(s.place,x,987,34,dark,C,700,4,'left',395);text(photos[n].time,right,987,36,dark,S,500,1,'right')
  }
 })
}
function ribbon(s,d,idx,x,y,r,fg,accent){
 const tm=s.ids.map(n=>photos[n].time).join('  /  ');
 text('DAY '+pad(s.day)+'   ·   '+d.date,x,y,vertical?34:32,accent,S,600,2);
 rule(x+320,y-29,x+320,y+2,accent);
 text(s.place,x+361,y,vertical?37:39,fg,C,700,3,'left',r-x-368-(vertical?300:395));
 text(tm,r,y,vertical?32:35,fg,S,500,1,'right');
}
function picture(s,d,u,a,b,idx){
 const v=vertical,[n,m]=s.ids;
 const col=idx%3===0?ink:idx%3===2?pale:ivory,fg=col===ink?ivory:ink,ac=col===ink?gold:red;
 if(s.type==='w'){
   if(!v){
    pic(n,0,0,W,H,u,1,.50,.44);
    gradient(558,522);appear(a,12,()=>ribbon(s,d,idx,88,808,1835,ivory,gold));rule(88,855,1835,855,'#fff8dd88',1.5);
    appear(b,23,()=>caption(s,85,981,78,ivory,1754));return
   }
   fill(0,0,W,H,ink);
   pic(n,0,0,W,962,u,1,.5,.46);
   appear(a,16,()=>ribbon(s,d,idx,58,1068,1022,ivory,gold));rule(58,1119,1022,1119,'#fff4cc88');
   appear(b,24,()=>caption(s,56,1246,52,ivory,968));return
 }
 fill(0,0,W,H,col);
 if(s.type==='v'&&!m){
   if(v){
     pic(n,180,26,720,961,u,1,.50,.40);
     waves(0,0,125,990,ac,57);waves(955,0,125,990,ac,57)
   }else{
     pic(n,152,0,810,1080,u,1,.5,.43);
     waves(0,0,110,H,ac,51);
     text('DAY '+pad(d.day)+'   /   '+d.date,1075,155,36,ac,S,600,4);
     rule(1075,210,1813,210,fg,1);emblem(1141,394,66,ac);
     appear(a,22,()=>text(s.place,1073,584,91,fg,C,900,6,'left',740));
     appear(b,25,()=>caption(s,1072,717,47,fg,745));
     rule(1075,934,1813,934,fg,1);text(photos[n].time,1075,999,35,fg,S,500,2);text(A.en,1813,999,36,fg,L,'italic 400',4,'right',515);return
   }
 }else if(v){
    if(s.type==='v'){
      pic(n,24,25,506,957,u,1,.48,.48);pic(m,550,25,506,957,u,1,.49,.45)
    }else if(s.type==='m'){
      const l=photos[n].v?427:582;
      {pic(n,20,73,l,861,u,1,.5,.43);pic(m,37+l,73,1023-l,861,u,1,.5,.43)}
    }else{
      pic(n,22,19,1036,477,u,1,.5,.45);pic(m,22,515,1036,477,u,1,.5,.48)
    }
 }else{
   const l=s.type==='m'?(photos[n].v?642:1170):906;
   if(s.type==='v'){
     waves(0,0,209,803,ac,67);waves(1711,0,209,803,ac,67);
     pic(n,263,18,687,808,u,1,.5,.31);pic(m,970,18,687,808,u,1,.5,.29)
   }else{
     pic(n,45,43,l,766,u,1,.5,.44);pic(m,63+l,43,1812-l,766,u,1,.5,.44)
   }
 }
 appear(a,12,()=>ribbon(s,d,idx,v?53:58,v?1072:884,v?1027:1862,fg,ac));
 rule(v?53:58,v?1119:918,v?1027:1862,v?1119:918,fg,1.3);
 appear(b,21,()=>caption(s,v?52:55,v?1240:1020,v?54:65,fg,v?976:1799))
}
function ending(s,t,u){
 const v=vertical;
 fill(0,0,W,H,ink);waves(0,0,W,70,gold,56);waves(0,H-62,W,65,gold,56);
 const x=W/2;
 appear(ease((t-.1)/1),24,()=>{
  text(A.en+'   /   '+A.year,x+4,v?173:190,36,gold,L,500,7,'center');
  text(A.name,x+8,v?325:349,v?112:129,ivory,C,900,12,'center')
 });
 for(let i=0;i<s.ids.length;i++){
  let x=v?46+251*(i%4+(4-Math.min(4,s.ids.length-4*Math.floor(i/4)))*.5):61+(i+(8-s.ids.length)*.5)*226,y=v?400+260*Math.floor(i/4)+(s.ids.length<=4?120:0):448,w=v?236:215,h=v?243:249;
  appear(ease((t-.18-.141*i)/.74),30,()=>{fill(x,y,w,h,ivory);pic(s.ids[i],x+6,y+6,w-12,h-12,u,1,.5,.45,true)})
 }
 appear(ease((t-.83)/.97),19,()=>{
  text(A.route,x,v?1010:827,v?47:49,ivory,C,700,4,'center',W-109);
  text(A.dates+'    /    '+A.count+' PHOTOS',x,v?1130:934,35,gold,S,500,3,'center');
  if(v)emblem(x,1221,38,gold)
 })
}
function frame(i,t){
 const s=layers[i],age=t-s.cue,len=s.len,u=clamp((age+.68)/(len+1.36)),day=A.days[s.day-1],a=ease((age+.14)/.94),b=ease((age-.18)/1.11);
 boxes=[];ctx.save();
 if(i===0)cover(t,u);else if(s.type==='end')ending(s,age,u);else if(s.type==='o')openDay(s,day,u,a,b);else picture(s,day,u,a,b,i);
 ctx.restore();return boxes;
}
function render(t){
 let i=at(t);preload(i);
 const k=.66;
 if(i>0&&t<layers[i].cue+k)i--;
 ctx=front;hot=frame(i,t);
 if(i+1<layers.length&&t>=layers[i+1].cue-k){
  let alpha=ease((t-layers[i+1].cue+k)/(k*2));
  ctx=back;let tgt=frame(i+1,t);ctx=front;if(alpha>=.5)hot=tgt;
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(extra,0,0);ctx.restore()
 }
 let overlay=Math.min(ease(t/.77),looping?ease((stop-t)/1.10):1);
 if(overlay<1)appear(1-overlay,0,()=>fill(0,0,W,H,ink))
}

const $=id=>document.getElementById(id);
const book=$('player'),view=$('view'),seek=$('seek'),toggle=$('toggle'),dialog=$('catalog'),light=$('light'),allIds=Object.keys(photos).map(Number).sort((x,y)=>photos[x].num-photos[y].num);
let t=0,playing=false,ready=false,looping=false,rate=1,last=0,raf=0,wake=0,restore=false,visibleIntent=false,lastPaint=-1,focusAt=0;
function breathe(){
 book.classList.remove('quiet');clearTimeout(wake);
 if(playing)wake=setTimeout(()=>{if(playing&&!dialog.open&&!light.open)book.classList.add('quiet')},2100)
}
function updateIcon(){
 const a=playing?'暂停':t>=stop?'重播':'播放';
 toggle.title=a;toggle.setAttribute('aria-label',a);
 $('symbol').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z');
}
function draw(){
 if(!ready)return;
 render(t);
 seek.value=t;$('filled').style.transform='scaleX('+(t/stop)+')';
 $('elapsed').textContent=pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
 let s=layers[at(t)];
 $('where').textContent=s.day?'第 '+s.day+' 天　·　'+s.place:(t<10?A.name:'尾声');
 lastPaint=t
}
function tick(now){
 if(!playing)return;
 t=Math.min(stop,t+Math.max(0,now-last)*rate/1000);last=now;
 if(t>=stop){
   if(looping)t=0;
   else{play(false);draw();return}
 }
 if(t-lastPaint>.022||t<lastPaint)draw();
 raf=requestAnimationFrame(tick)
}
function play(on){
 if(!ready)return;
 cancelAnimationFrame(raf);playing=on;
 if(on){
  if(t>=stop)t=0;
  last=performance.now();draw();raf=requestAnimationFrame(tick)
 }
 updateIcon();breathe()
}
function jump(x){t=Math.min(stop,Math.max(0,x));last=performance.now();draw();updateIcon();breathe()}
function move(d){const i=Math.max(0,Math.min(layers.length-1,at(t)+d));jump(layers[i].cue+(playing ? .48:2.7))}
function togglePlay(){play(!playing)}
toggle.onclick=togglePlay;
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('speed').onclick=()=>{const rates=[1,1.25,1.5,.75];rate=rates[(rates.indexOf(rate)+1)%rates.length];$('speed').textContent=rate+'×';breathe()};
$('loop').onclick=()=>{looping=!looping;$('loop').setAttribute('aria-pressed',String(looping));breathe()};
let held=false,continuePlay=false;
seek.onpointerdown=e=>{held=true;continuePlay=playing;play(false);seek.setPointerCapture(e.pointerId)};
seek.oninput=()=>{jump(+seek.value);if(+seek.value===stop&&!looping)play(false)};
function release(){if(!held)return;held=false;if(continuePlay&&t<stop)play(true)}
seek.onpointerup=release;seek.onpointercancel=release;seek.onlostpointercapture=release;
const screenBtn=$('fullscreen');
if(!document.fullscreenEnabled)screenBtn.hidden=true;
screenBtn.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await book.requestFullscreen()}catch{screenBtn.hidden=true}breathe()};
document.addEventListener('fullscreenchange',()=>{screenBtn.title=document.fullscreenElement?'退出全屏':'全屏阅读';screenBtn.setAttribute('aria-label',screenBtn.title);breathe();resize()});
$('showAll').onclick=()=>{
 restore=playing;play(false);
 [...$('parts').children].forEach((b,i)=>b.classList.toggle('active',i+1===layers[at(t)].day));
 dialog.showModal();
 const el=dialog.querySelector('.active');if(el)el.scrollIntoView({block:'center'});else dialog.scrollTop=0
};
$('close').onclick=()=>dialog.close();dialog.onclose=()=>play(restore);
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
let selected=null,initial=null;
function zoom(n){
 if(!ready)return; if(!light.open){initial=n;restore=playing;play(false);light.showModal()}
 selected=n;const p=photos[n],s=layers[p.scene];focusAt=p.num-1;
 $('large').src=p.hi;$('large').alt=s.caption;
 $('counter').textContent=pad(p.num)+' / '+A.count;
 $('moment').textContent=p.date+'　'+p.time+'　'+s.place;
 $('picLabel').textContent=s.caption;
}
function stepPhoto(d){zoom(allIds[(focusAt+d+A.count)%A.count])}
$('focuspic').onclick=()=>zoom(layers[at(t)].ids[0]);
$('backPhoto').onclick=()=>stepPhoto(-1);$('forwardPhoto').onclick=()=>stepPhoto(1);
$('dismiss').onclick=()=>light.close();light.onclose=()=>{
 $('large').removeAttribute('src');
 if(initial!==selected)jump(layers[photos[selected].scene].cue+2.2);
 play(restore)
};
let muteUntil=0;
function swipe(el,fn){
 let p;el.addEventListener('touchstart',e=>p=e.touches.length===1?e.touches[0]:null,{passive:true});
 el.addEventListener('touchcancel',()=>p=null);
 el.addEventListener('touchend',e=>{
 if(!p||e.touches.length||window.visualViewport?.scale>1.05)return;
 const dx=e.changedTouches[0].clientX-p.clientX,dy=e.changedTouches[0].clientY-p.clientY;p=null;
 if(Math.abs(dx)>43&&Math.abs(dx)>Math.abs(dy)*1.25){muteUntil=performance.now()+370;fn(dx<0?1:-1)}
 },{passive:true})
}
swipe(view,move);swipe($('large'),stepPhoto);
view.onclick=e=>{
 if(!ready||performance.now()<muteUntil)return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.x)/r.width*W,y=(e.clientY-r.y)/r.height*H;
 let hit=hot.find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h);
 if(hit)zoom(hit.n);else togglePlay()
};
$('large').onclick=()=>{if(performance.now()>=muteUntil)light.close()};
document.addEventListener('keydown',e=>{
 if((e.target instanceof HTMLButtonElement&&e.key===" ")||dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(light.open){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepPhoto(e.key==='ArrowLeft'?-1:1)}return}
 const m={'ArrowLeft':()=>move(-1),'ArrowRight':()=>move(1),'Home':()=>jump(playing?0:2.7),'End':()=>{play(false);jump(stop)},' ':togglePlay,f:()=>screenBtn.click()};
 if(Object.hasOwn(m,e.key)){e.preventDefault();m[e.key]()}
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){visibleIntent=playing;play(false)}
 else if(visibleIntent&&!dialog.open&&!light.open){visibleIntent=false;play(true)}
});
book.addEventListener('pointermove',breathe);book.addEventListener('focusin',breathe);
function resize(){
 const want=matchMedia('(orientation:portrait) and (max-aspect-ratio:9/8)').matches;
 if(want!==vertical||canvas.width!==W)size(want);
 if(ready)draw();
}
window.addEventListener('resize',resize);
async function begin(){
 resize();
 for(const d of A.days){
  const b=document.createElement('button');b.className='jump';
  const it=new Image();it.src=photos[d.photos[0]].low;it.alt='';
  const word=document.createElement('span'),title=document.createElement('b'),e=document.createElement('em');
  title.textContent=d.date;word.append(title,document.createTextNode(d.title));e.textContent=d.region+'　·　'+d.photos.length+' 张';
  b.append(it,word,e);$('parts').append(b);b.onclick=()=>{jump(layers[d.scene].cue+(restore ? .71:2.63));dialog.close()};
  const mark=document.createElement('div');mark.className='gap';mark.style.left=layers[d.scene].cue/stop*100+'%';$('progress').append(mark)
 }
 const first=get(A.hero);
 const hero = new Image();
 hero.src=photos[A.hero].low;
 const preview = hero.decode().then(()=>hero);
 const full = first.decode().then(()=>first);
 const fallback=await Promise.any([preview,full]);
 for(const n of allIds) {
   low[n]=n===A.hero?fallback:null;
   const im=new Image();
   im.src=photos[n].low;
   im.decode().then(()=>{low[n]=im;if(ready&&!playing)draw()}).catch(()=>{});
 }
 $('ready').hidden=true;ready=true;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){jump(2.7)}else if(document.hidden){visibleIntent=true;jump(2.7)}else play(true)
}
begin().catch(()=>{$('ready').textContent='照片加载失败，请刷新后重试'});
