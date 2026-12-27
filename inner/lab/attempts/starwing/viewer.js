import * as T from './three.js'
import {style,loadData,getPair} from './mesh.js'
const $=sel=>document.querySelector(sel),$$=sel=>Array.from(document.querySelectorAll(sel)),clamp=T.MathUtils.clamp
const main=$('main'),canvas=$('canvas'),swap=$('#divider')
const signal=(button,state)=>button.setAttribute('aria-pressed',String(state))
const select=(k,value)=>$$('button[data-'+k+']').forEach(el=>signal(el,el.dataset[k]===String(value)))
const views={
 bust:[635,499,120,141,127,0,0],face:[691,449,260,46,42,0,0],
 left:[268,555,162,61,105,-8,0],right:[1056,559,140,60,109,8,0],
 turn:[679,403,204,73,74,32,4],back:[672,372,98,84,81,177,7],
 body:[636,1038,0,146,253,0,0],
 bare:[690,489,288,35,32,0,0], side:[666,488,140,89,124,90,0]
}
let gl,cam,scene,models,sky,key,fill,edge,rim
let gray=true,nofringe=false,layout='pair',version=1,view='bust',mix=.5,zoom=1,yaw=0,pitch=0,stageW=0,stageH=0,w,h,stack=false,heightMM,ratio,target=new T.Vector3()
let requested=false,fast=false,settle
function lighting(){
 sky.intensity=gray?1.22:2.02;sky.color.set(gray?0xf7faff:0xfff8fa);sky.groundColor.set(gray?0xcfc6df:0xffeef8)
 key.intensity=gray?2.39:1.29;key.position.set(...(gray?[-239,350,337]:[-180,397,360]))
 key.color.set(gray?0xfffaf2:0xfff8f7);edge.intensity=gray?1.74:1.18;fill.intensity=gray?.49:.7;rim.intensity=gray?.81:.47
}
function project(){
 ratio=w/h;const spec=views[view]
 const space=layout==='one'&&view==='body'&&w<700?Math.max(1, (h/(Math.max(120,h-91)))):1
 heightMM=Math.max(spec[3]/ratio,spec[4]*space) / zoom
 cam.left=-heightMM*ratio/2;cam.right=-cam.left;cam.top=heightMM/2;cam.bottom=-cam.top
 cam.position.copy(target).add(new T.Vector3().setFromSphericalCoords(500,Math.PI/2-pitch,yaw))
 cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function frame(){
 if(!models)return
 project()
 gl.setScissorTest(false);gl.clear(true,true,true);gl.setScissorTest(true)
 function render(i,x,y,sx,sw){
  models[0].visible=i===0;models[1].visible=i===1
  for(const m of models[i].children)style(m,gray,fast,nofringe)
  gl.setViewport(x,y,w,h);gl.setScissor(sx,y,sw,h)
  gl.render(scene,cam)
 }
 if(layout==='pair'){
  render(0,0,stack?h:0,0,w);render(1,stack?0:w,0,stack?0:w,w)
 }else if(layout==='slide'){
  const seam=Math.round(mix*w)
  render(0,0,0,0,seam);render(1,0,0,seam,w-seam)
 }else render(version,0,0,0,w)
 gl.setScissorTest(false);
 canvas.dataset.detail=fast?'motion':'full'
}
function draw(){
 if(requested)return; requested=true;requestAnimationFrame(()=>{requested=false;frame()})
}
function motion(){
 fast=true;draw();clearTimeout(settle)
 settle=setTimeout(()=>{fast=false;draw()},155)
}
function size(){
 if(!models)return
 stageW=main.clientWidth;stageH=main.clientHeight
 stack=layout==='pair'&&matchMedia('(max-width:700px) and (orientation: portrait)').matches
 w=stageW/(layout==='pair'&&!stack?2:1);h=stageH/(stack?2:1)
 gl.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(5000000/Math.max(1,stageW*stageH))))
 gl.setSize(stageW,stageH,false);project();draw()
}
function focus(k){
 view=k;main.dataset.view=k
 const [x,y,z,_a,_b,u,v]=views[k]
 zoom=1;yaw=u*Math.PI/180;pitch=v*Math.PI/180
 target.set((x-637)*.11,(2105-y)*.11,z*.11)
 select('view',k);fast=false;project();draw()
}
function tone(on){gray=on;lighting();select('tone',gray?'gray':'paint');draw()}
function setLayout(mode){
 layout=mode;main.dataset.layout=mode;select('layout',mode);select('show',version)
 swap.hidden=mode!=='slide';$('#tabs').hidden=mode!=='one'
 $('#before').hidden=mode==='one'&&version===1
 $('#after').hidden=mode==='one'&&version===0
 $('#sync').textContent=mode==='pair'?'视角联动':mode==='slide'?'拖动中线':'同角度切换'
 size()
}
function pan(dx,dy){
 const fx=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),fy=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1)
 target.addScaledVector(fx,-dx*heightMM/h).addScaledVector(fy,dy*heightMM/h)
}
function place(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.x,e.clientY-r.y]}
function scale(factor,pt){
 project();const z=clamp(zoom*factor,.19,21),q=1-zoom/z
 if(pt)pan((w*.5-(pt[0]%w))*q,(h*.5-(pt[1]%h))*q)
 zoom=z;project()
}
function slide(v){mix=clamp(v,.01,.99);swap.style.left=(100*mix)+'%';swap.setAttribute('aria-valuenow',String(Math.round(mix*100)));motion()}
const touch=new Map()
function listen(){
 const begin=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,{p:place(e),pan:e.button>0||e.shiftKey})}
 const end=e=>{touch.delete(e.pointerId);if(!touch.size&&fast){clearTimeout(settle);fast=false;draw()}}
 const drag=e=>{
  const cur=touch.get(e.pointerId)
  if(!cur)return
  const [x0,y0]=cur.p,[x,y]=place(e)
  if(x===x0&&y===y0)return
  project()
  if(touch.size===2){
   const [ox,oy]=Array.from(touch.values()).find(t=>t!==cur).p
   const ratio=Math.hypot(ox-x,oy-y)/Math.max(.1,Math.hypot(ox-x0,oy-y0))
   scale(ratio,[(x+ox)/2,(y+oy)/2]);pan((x-x0)/2,(y-y0)/2)
  }else if(cur.pan) pan(x-x0,y-y0)
  else {
   let s=2.91/Math.max(270,Math.min(w,h))
   yaw-=(x-x0)*s;pitch=clamp(pitch+(y-y0)*s,-1.53,1.53)
  }
  cur.p=[x,y];motion()
 }
 canvas.addEventListener('pointerdown',begin);canvas.addEventListener('pointermove',drag);for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,end)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.ondblclick=()=>focus(view)
 canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.037:e.ctrlKey?.009:.00137),-1.2,1.2)),place(e));motion()},{passive:false})
 swap.onpointerdown=e=>{swap.setPointerCapture(e.pointerId);slide(place(e)[0]/w)}
 swap.onpointermove=e=>{if(swap.hasPointerCapture(e.pointerId))slide(place(e)[0]/w)}
 swap.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();slide(mix+(e.key==='ArrowLeft'?-.04:.04))}}
 $$('button[data-view]').forEach(b=>b.onclick=()=>focus(b.dataset.view))
 $$('button[data-tone]').forEach(b=>b.onclick=()=>tone(b.dataset.tone==='gray'))
 $$('button[data-layout]').forEach(b=>b.onclick=()=>{if(b.dataset.layout==='one')version=1;setLayout(b.dataset.layout)})
 $$('button[data-show]').forEach(b=>b.onclick=()=>{version=+b.dataset.show;setLayout('one')})
 $('#plus').onclick=()=>{scale(1.29);draw()}
 $('#minus').onclick=()=>{scale(1/1.29);draw()}
 $('#reset').onclick=()=>focus(view)
 $('#bangs').onclick=()=>{nofringe=!nofringe;signal($('#bangs'),nofringe);$('#bangs span').textContent=nofringe?'显示刘海':'隐藏刘海';draw()}
 window.addEventListener('keydown',e=>{
 if(e.key==='+'||e.key==='=')$('#plus').click()
 if(e.key==='-')$('#minus').click()
 if(e.key==='0')focus(view)
 if(e.key==='1'||e.key==='2'){version=e.key==='1'?0:1;setLayout('one')}
 if(e.key==='3')setLayout('pair')
 })
 new ResizeObserver(size).observe(main)
}
async function init(){
 gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 gl.autoClear=false
 cam=new T.OrthographicCamera(-100,100,100,-100,1,1400);scene=new T.Scene()
 sky=new T.HemisphereLight(0xfffdfc,0xeae6f5,1);scene.add(sky)
 const add=(col,x,y,z)=>{const light=new T.DirectionalLight(col,1);light.position.set(x,y,z);scene.add(light);return light}
 key=add(0xfff8ee,-235,326,277);fill=add(0xd8e8ff,365,159,105);edge=add(0xf3efff,220,240,-230);rim=add(0xfff1f7,-200,20,-320)
 const bin=await getPair((pct)=>{
  $('#wait progress').value=pct
  $('#wait span').textContent='加载两版手办 · '+pct+'%'
 })
 $('#wait span').textContent='正在还原第三版…'
 const a=await loadData('prev',bin)
 $('#wait span').textContent='正在读取第四版…'
 const b=await loadData('next',bin);models=[a,b];scene.add(a,b)
 size();setLayout('pair');tone(true);focus('bust');listen();frame();$('#wait').remove()
 window.compare={models,scene,gl,focus,tone,frame,setLayout,cam,target,state:()=>({yaw,pitch,zoom,w,h,stack,mix,fast,view,layout,version,nofringe,gray})};window.ready=true
}
init().catch(error=>{
 console.error(error)
 const hint=$('#wait span')
 if(hint){
  hint.textContent=(!window.WebGL2RenderingContext||!gl||!window.DecompressionStream)?'当前浏览器无法显示互动模型，建议使用新版 Safari 或 Chrome。':'模型加载中断，请检查网络后重试。'
  $('#wait progress').hidden=true
  $('#retry').hidden=false
 }
})
