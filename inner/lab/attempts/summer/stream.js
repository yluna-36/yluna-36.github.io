// The movie and the download share exactly the same H.264 samples.
const url=i=>'./film/s'+String(i).padStart(2,'0')+'.m4s';
const mime='video/mp4; codecs="avc1.640028"';
const chunks=new Map();
async function load(path,signal){
 let r=await fetch(path,{signal});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r.arrayBuffer()
}
function fetchPart(i){
 if(!chunks.has(i))chunks.set(i,load(url(i)).finally(()=>chunks.delete(i)));
 return chunks.get(i)
}
export function saveAs(blob,name){
 const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),90000)
}
export async function original(update){
 const response=await fetch('./film/original.json');
 if(!response.ok)throw Error('index missing');
 const {slices,head,end,size}=await response.json();
 const bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
 const parts=new Array(slices.length);let cursor=0,done=0;
 async function worker(){
  while(cursor<slices.length){
   let i=cursor++,a=await fetchPart(i),[offset,len]=slices[i];
   if(a.byteLength!==len)throw Error('incomplete fragment '+i);
   parts[i]=new Blob([new Uint8Array(a,offset)]);
   update(++done,slices.length)
  }
 }
 await Promise.all([worker(),worker()]);
 const result=new Blob([bytes(head),...parts,bytes(end)],{type:'video/mp4'});
 if(result.size!==size)throw Error('incomplete film');
 return result
}
export function attach(v,notice){
 let target=0,intent=false,source,buffer,busy=false,halted=false,combined=false,initial=false;
 const supported=window.MediaSource&&MediaSource.isTypeSupported(mime);
 const want=()=>initial||v.readyState>0?v.currentTime:target;
 const has=i=>{for(let j=0;j<v.buffered.length;j++)if(v.buffered.start(j)<i*6+.5&&v.buffered.end(j)>i*6+5.5)return true;return false};
 function append(b){return new Promise((resolve,reject)=>{
   const clean=()=>{buffer.removeEventListener('updateend',end);buffer.removeEventListener('error',err)};
   function end(){clean();resolve()}
   function err(){clean();reject(Error('append failed'))}
   buffer.addEventListener('updateend',end);buffer.addEventListener('error',err);
   try{buffer.appendBuffer(b)}catch(e){clean();reject(e)}
 })}
 async function fallback(){
  if(combined){notice('播放失败，请下载原片或切换到实时 3D。');return}
  combined=halted=true;
  if(v.currentTime)target=v.currentTime;
  try{let blob=await original((a,b)=>notice('正在准备完整原片  '+a+' / '+b));
   v.src=URL.createObjectURL(blob);v.currentTime=target;notice('');
   if(intent)v.play().catch(()=>{})
  }catch(e){notice('加载未完成，请检查网络后刷新页面，或切换到实时 3D。')}
 }
 async function pump(){
  if(halted||!initial||busy||!source||source.readyState==='closed')return;
  let cur=Math.min(11,Math.floor(want()/6));
  let i=cur;while(i<12&&has(i))i++;
  if(i===12){
   if(cur===11&&source.readyState==='open'&&!buffer.updating)source.endOfStream();
   return
  }
  if(i>cur+2||(v.paused&&has(cur)))return;
  busy=true;let again=false;
  try{
   let part=await fetchPart(i);if(halted)return;
   if(source.readyState!=='closed'&&!has(i))await append(part);
   again=true
  }catch(e){console.warn(e);fallback()}
  finally{busy=false;if(again)pump()}
 }
 function init(){
  v.addEventListener('error',fallback);
  if(v.canPlayType('application/vnd.apple.mpegurl')&&!supported){v.src='./film/index.m3u8';return}
  if(!supported){fallback();return}
  source=new MediaSource();
  source.addEventListener('sourceopen',async()=>{
   if(halted)return;
   try{
    buffer=source.addSourceBuffer(mime);source.duration=72;
    await append(await load('./film/init.mp4'));initial=true;
    if(target)v.currentTime=target;pump()
   }catch(e){console.warn(e);fallback()}
  },{once:true});
  for(let ev of ['play','seeking','timeupdate','waiting'])v.addEventListener(ev,pump);
  v.src=URL.createObjectURL(source)
 }
 v.addEventListener('loadedmetadata',()=>{if(target&&!initial)v.currentTime=target});
 return {
  move(seconds,start){
   target=seconds;intent=start;
   if(!v.hasAttribute('src'))init();
   if(v.hasAttribute('src')){
    v.currentTime=seconds;
    if(start)v.play().catch(()=>{});else v.pause();
    pump()
   }
  },
  stop(){intent=false;v.pause()},
  position(){return v.readyState?v.currentTime:target}
 }
}
