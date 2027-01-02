/* A reply owns its drawing, independent of subtitle playback, the current
   bubble, and the order in which images arrive. Never persist visitor media. */
'use strict';
function NoaPictures({$,valid,seat,notify,refresh,change}){
 const badge=$('moment'),label=badge.querySelector('span'),skip=$('skipMoment');
 const viewer=$('folio'),image=viewer.querySelector('img'),settings=$('artPrompt');
 const drawings=new Map();
 let focus=null,viewed=null,serial=0,newArt=false;
 function dismiss(){
  if(viewer.open)viewer.close();
  viewed=null;image.removeAttribute('src');$('sceneText').textContent='';
  if(settings.open)settings.close();
 }
 function update(){
  const x=focus;
  badge.disabled=!!x&&!x.url;
  label.textContent=x?(x.url?'看插画':'绘图中…'):newArt?'回看插画':seat()?.art?'配图已开':'配图';
  badge.title=x?(x.url?'打开这张插画':'可以继续聊天'):newArt?'在回看中找这张插画':'设置本次聊天的插画';
  badge.classList.toggle('ready',!!x?.url||newArt);
  skip.hidden=!x||!!x.url;
  $('backlog').classList.toggle('newPainting',newArt);
 }
 function release(x){
  drawings.delete(x.row);if(focus===x)focus=null;
  if(viewed===x)dismiss();
  if(x.url)URL.revokeObjectURL(x.url);
  else x.job?.cancel();
  x.url=null;x.job=null;
 }
 function validJob(x){return x.generation===serial&&drawings.get(x.row)===x&&valid(x.row,x.lane)}
 function leave(){
  ++serial;
  for(const x of drawings.values())if(!x.url)release(x);
  dismiss();newArt=false;focus=null;update();
 }
 function clear(lane){
  for(const x of drawings.values())if(!lane||x.lane===lane)release(x);
  if(!lane||seat()?.mode===lane){newArt=false;dismiss()}
  update();
 }
 function inspect(x){
  if(!x?.url||!valid(x.row,x.lane)||viewer.open)return;
  viewed=x;image.src=x.url;$('sceneText').textContent=x.row.msg;
  viewer.showModal();
 }
 function options(){
  const client=seat();if(!client||settings.open)return;
  $('artChoice').textContent=client.art?'关闭并清除本次插画':'同意并开启配图';
  settings.showModal();
 }
 badge.addEventListener('click',()=>{
  if(focus?.url)inspect(focus);
  else if(newArt)$('backlog').click();
  else options();
 });
 skip.addEventListener('click',()=>{if(focus&&!focus.url)release(focus);update();refresh()});
 $('closeScene').addEventListener('click',dismiss);
 $('closeArt').addEventListener('click',dismiss);
 $('artChoice').addEventListener('click',()=>{
  const c=seat();if(!c)return;
  c.art=!c.art;
  if(!c.art){clear(c.mode);refresh()}
  dismiss();change();update();
 });
 $('sceneOptions').addEventListener('click',()=>{dismiss();options()});
 for(const box of [settings,viewer]){
  box.addEventListener('click',e=>{if(e.target===box)dismiss()});
  box.addEventListener('close',()=>{
   if(box===viewer&&!viewer.open){viewed=null;image.removeAttribute('src');$('sceneText').textContent=''}

  });
 }
 async function attach(lane,row,job){
  if(!job||!valid(row,lane)){job?.cancel();return}
  const x={lane,row,job,generation:serial,url:null};
  drawings.set(row,x);focus=x;update();refresh();
  let url;
  try{
   const blob=await job.read();
   if(!validJob(x))return;
   url=URL.createObjectURL(blob);
   const im=new Image();im.src=url;await im.decode();
   if(im.naturalWidth!==960||im.naturalHeight!==704)throw Error('size');
   if(!validJob(x))return;
   x.url=url;url=null;x.job=null;
   if(focus!==x)newArt=true;
   update();refresh();
  }catch{
   if(validJob(x)){
    const current=x===focus;
    release(x);update();refresh();
    if(current)notify('这次没能画好，聊天可以继续。',4200);
   }
  }finally{
   if(url)URL.revokeObjectURL(url);
   if(!x.url&&drawings.get(row)===x)release(x);
  }
 }
 function render(row,entry){
  const x=drawings.get(row);if(!x||!valid(row,x.lane))return;
  const b=document.createElement('button');b.type='button';b.className='seeArt';
  b.textContent=x.url?'查看这一幕 ›':'绘图中，点此取消';
  b.addEventListener('click',()=>{if(x.url)inspect(x);else{release(x);update();refresh()}});
  entry.append(b);
 }
 return {clear,leave,attach,render,
  seen(){newArt=false;update()},
  releaseRow(row){const x=drawings.get(row);if(x){release(x);update()}},
  next(){focus=null;update()},
  sync(active,busy){
   $('vignettes').hidden=!active;
   update();
   if(busy&&!focus)badge.disabled=true;
  },
  get open(){return settings.open||viewer.open}
 };
}

