/* The two existing site services accept different credentials and payloads.
   A change of seat, an animation or a draft must never issue a chat request. */
'use strict';
function WinterChats(){
 const host='https://noa-pet-api-643360244067.asia-east1.run.app';
 const key='yluna-noa-session-v1';
 const enc=new TextEncoder(),intro='/v1/intro/guest/';
 const bytes=s=>enc.encode(s).length;
 const shorten=(s,limit)=>{
  let used=0,result='';
  for(const c of s){used+=bytes(c);if(used>limit)break;result+=c}
  return result;
 };
 function requestID(){
  if(crypto.randomUUID)return crypto.randomUUID();
  const a=crypto.getRandomValues(new Uint8Array(16));
  a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;
  return Array.from(a,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('');
 }
 // Only the chat POST may yield a stream. A final result commits history.
 async function streamed(response,progress){
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let pending='',final,size=0;
  try{
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    if((size+=value.byteLength)>49152)throw Error('oversize');
    pending+=decoder.decode(value,{stream:true});
    let k;
    while((k=pending.indexOf('\n'))!==-1){
     const event=JSON.parse(pending.slice(0,k));pending=pending.slice(k+1);
     if(final||!event||event.failed)throw Error('interrupted');
     if(event.result)final=event.result;else progress(event);
    }
   }
   if(!final||(pending+decoder.decode()).trim())throw Error('incomplete');
   return final;
  }finally{reader.cancel().catch(()=>{})}
 }

 // Keep a single object for the whole turn, so completion never replays a prefix.
 function sequence(bearer){
  const seen=new Set(),parts=[],rows=[];
  let wake,closed=false,blocked=false;
  const update=()=>{wake?.();wake=null};
  const line={parts,get sub(){return rows.map(r=>r.sub).join('')},
   get line(){return parts.filter(p=>!p.silent).map(p=>p.line).join('\n')},
   get valid(){return !blocked&&(!!parts.length&&!closed||parts.some(p=>!p.silent))&&parts.every(p=>p.valid)},
   get open(){return !closed},
   cancel(){blocked=closed=true;update();parts.forEach(p=>p.cancel())},
   async at(i,signal){
    if(i>=parts.length&&!closed&&!blocked&&!signal.aborted){
     await new Promise(resolve=>{
      wake=()=>{signal.removeEventListener('abort',wake);resolve()};
      signal.addEventListener('abort',wake,{once:true});
     });
    }
    if(signal.aborted)throw Error('stopped');
    if(blocked)throw Error('audio');
    return parts[i];
   }
  };
  function push({index,beat,clip}){
   if(closed||index!==rows.length||index>=5||typeof beat?.sub!=='string'||beat.sub.length>48||
    !/[一-龯]/u.test(beat.sub)||/[ぁ-ヺ<>@\r\n]/u.test(beat.sub)||
    !['happy','soft','warm','shy','think','curious'].includes(beat.mood))throw Error('invalid_beat');
   rows.push({sub:beat.sub,mood:beat.mood});
   // A null offer with a valid caption is local to this beat. Never invent
   // speech or drop the remaining verified clips when one line is unavailable.
   if(clip==null)parts.push({silent:true,valid:true,sub:beat.sub,mood:beat.mood,cancel(){}});
   else{
    const p=listen(clip,bearer,beat.sub);
    if(!p||seen.has(clip.ticket)||clip.mood!==beat.mood)throw Error('inconsistent');
    seen.add(clip.ticket);parts.push(Object.assign(p,{mood:beat.mood}));
   }
   update();
  }
  function finish(data,beats){
   if(!beats||rows.length>beats.length||rows.some((r,i)=>r.sub!==beats[i].sub||r.mood!==beats[i].mood))throw Error('inconsistent');
   const clips=data.v15?.parts;
   if(!clips){
    if(!parts.some(p=>p.silent)&&rows.length===beats.length)throw Error('inconsistent');
   }else if(clips.length!==beats.length||parts.some((p,i)=>!clips[i]||clips[i].ticket!==[...seen][i]||clips[i].sub!==p.sub||clips[i].line!==p.line||clips[i].mood!==p.mood))throw Error('inconsistent');
   while(rows.length<beats.length)push({index:rows.length,beat:beats[rows.length],clip:clips?.[rows.length]});
   closed=true;update();
  }
  return {rows,push,finish,line,get audio(){return !blocked?line:null}};
 }
 async function post(path,value,bearer,progress){
  if(!['/v1/prepare','/v1/session','/v1/chat',intro+'start',intro+'chat',intro+'withdraw'].includes(path))throw Error('route');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),60000);
  const headers={'Content-Type':'application/json'};
  if(bearer)headers.Authorization='Bearer '+bearer;
  try{
   const r=await fetch(host+path,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
    redirect:'error',referrerPolicy:'no-referrer',headers,body:JSON.stringify(value),signal:ctl.signal});
   if(r.ok&&progress&&r.headers.get('Content-Type')?.split(';')[0]==='application/x-ndjson')return await streamed(r,progress);
   const data=await r.json().catch(()=>null);
   if(!r.ok||!data)throw Object.assign(Error('service'),{
    status:r.status,code:data?.code,retry:Number(data?.retryAfterMs)||Number(r.headers.get('Retry-After'))*1000||0
   });
   return data;
  }finally{clearTimeout(timer)}
 }
 // Only the existing anonymous site credential may outlive the page.
 let token='';
 function discard(value){
  if(value===token)token='';
  try{if(localStorage.getItem(key)===value)localStorage.removeItem(key)}catch{}
 }
 let preparing=null;
 // Only after both checkboxes. Never send a draft, path, voice flag or history
 // to the session endpoint. Share the same promise even on a fast double tap.
 function siteToken(){
  if(!preparing)preparing=getToken().finally(()=>{preparing=null});
  return preparing;
 }
 async function getToken(){
  try{token=localStorage.getItem(key)||token}catch{}
  if(!token){
   const info=await post('/v1/session',{});
   if(typeof info.token!=='string'||!info.token)throw Error('session');
   token=info.token;try{localStorage.setItem(key,token)}catch{}
  }
  return token;
 }
 // Tickets stay in this tab and expire with their original credential.
 function listen(info,bearer,answer){
  if(!info||typeof info.ticket!=='string'||!/^[\w-]{32}$/.test(info.ticket)||
    typeof info.line!=='string'||!info.line||info.line.length>40||typeof info.sub!=='string'||info.sub!==answer||
    !/[一-龯]/u.test(info.sub)||/[ぁ-ヺ]/u.test(info.sub)||
    !/[ぁ-ゖァ-ヺ]/u.test(info.line)||!Number.isFinite(info.ttl))return null;
  const {ticket,line}=info,until=Date.now()+Math.min(info.ttl,180000);
  let started=false,ended=false;
  function fetchClip(action,signal){
   return fetch(host+'/v1/sip/'+action,{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',
    referrerPolicy:'no-referrer',redirect:'error',signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+bearer},
    body:JSON.stringify(action==='start'?{ticket,agreed:true}:{ticket})});
  }
  function cancel(){
   if(ended)return;
   ended=true;
   if(started||info.early===true)fetchClip('cancel',AbortSignal.timeout?.(5000)).catch(()=>{});
  }
  async function request(signal,progress){
   if(started||ended||Date.now()>=until)throw Error('expired');
   const wait=ms=>new Promise((resolve,reject)=>{
    const abort=()=>{clearTimeout(t);reject(Error('cancelled'))};
    const t=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve()},ms);
    if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
   });
   started=true;
   for(let n=0;n<66&&!signal.aborted&&!ended;n++){
    const r=await fetchClip(n?'read':'start',signal);
    if(r.status===200&&r.headers.get('Content-Type')==='audio/wav'&&Number(r.headers.get('Content-Length'))<=1024044){
     const b=await r.arrayBuffer();ended=true;
     if(b.byteLength>1024044||b.byteLength<6444)throw Error('audio');
     const cues=r.headers.get('X-Noa-Lips')||'';
     return {audio:b,cues:/^[aiueonmx]{1,800}$/.test(cues)?cues:''};
    }
    if(r.status!==202){
     if(!n&&[429,503].includes(r.status))started=false;
     if(r.status===410)ended=true;
     throw Error(r.status===410?'expired':r.status===429?'busy':'offline');
    }
    const q=await r.json();
    progress(q.state==='working'?'正在配音':'等待接单');
    await wait(Math.max(1550,Math.min(5500,Number(q.pollMs)||4000)));
   }
   throw Error('timeout');
  }
  return {line,sub:info.sub,request,cancel,get valid(){return !ended&&Date.now()<until}};
 }
 // The text and mood timeline is usable even if speech is unavailable.
 function beats(data,answer){
  if(!Array.isArray(data)||data.length<3||data.length>5)return null;
  if(data.some(p=>!p||typeof p.sub!=='string'||!p.sub.trim()||p.sub.length>48))return null;
  if(data.map(p=>p.sub).join('')!==answer)return null;
  return data.map(p=>({sub:p.sub,mood:['happy','soft','warm','shy','think','curious'].includes(p.mood)?p.mood:'warm'}));
 }
 function bundle(v,bearer,answer,phrases){
  if(!v?.parts)return listen(v,bearer,answer);
  if(!phrases||!Array.isArray(v.parts)||v.parts.length!==phrases.length)return null;
  const parts=v.parts.map((p,i)=>{
   const clip=listen(p,bearer,phrases[i].sub);
   return clip?Object.assign(clip,{mood:phrases[i].mood}):null;
  });
  if(parts.some(p=>!p)||new Set(v.parts.map(p=>p.ticket)).size!==parts.length)return null;
  return {line:parts.map(p=>p.line).join('\n'),sub:answer,parts,cancel(){parts.forEach(p=>p.cancel())},
    get valid(){return parts.every(p=>p.valid)}};
 }

 // The chat service returns only a single-use grant. Never forward a question
 // or a draft from the browser to the drawing endpoint.
 function picture(value,bearer){
  if(!bearer||typeof value?.ticket!=='string'||!/^[\w-]{32}$/.test(value.ticket)||!(value.ttl>0&&value.ttl<=110000))return;
  const headers={Authorization:'Bearer '+bearer,'Content-Type':'application/json'};
  const init={method:'POST',headers,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',body:JSON.stringify({ticket:value.ticket})};
  let done=false,timer,wake;
  const ctl=new AbortController(),end=Date.now()+value.ttl;
  function cancel(){
   if(done)return;
   done=true;ctl.abort();clearTimeout(timer);wake?.();
   fetch(host+'/v1/art/cancel',{...init,keepalive:true}).catch(()=>{});
  }
  const wait=ms=>new Promise(ok=>{wake=ok;timer=setTimeout(ok,ms)});
  async function read(){
   const timeout=setTimeout(cancel,Math.max(0,end-Date.now()));
   try{
    await wait(2200);
    while(!done&&Date.now()<end){
     const r=await fetch(host+'/v1/art/read',{...init,signal:ctl.signal});
     if(r.status===202){await r.body?.cancel();if(!done)await wait(2050);continue}
     const size=Number(r.headers.get('Content-Length'));
     if(r.status!==200||r.headers.get('Content-Type')!=='image/jpeg'||size<5000||size>900000||!Number.isSafeInteger(size))throw Error('unavailable');
     const b=await r.blob();
     if(done||b.size!==size)throw Error('incomplete');
     done=true;return b;
    }
    throw Error('expired');
   }finally{clearTimeout(timeout);cancel()}
  }
  return {read,cancel};
 }


 function channel(mode){
  const daily=mode==='daily';
  let art=false,grant;
  let visitor='',opened=0,busy=false,until=0,pending=null,history=[],epoch=0,agreed=false,voice=null,auto=false,phrases=null;
  function clear(){
   grant?.cancel();grant=null;art=false;
   voice?.cancel();voice=null;phrases=null;auto=false;epoch++;agreed=false;visitor='';opened=0;pending=null;history=[];
   // Local clearing doesn't waive the site's cooldown.
  }
  const remaining=()=>Math.max(0,Math.ceil((until-Date.now())/1000));
  const expired=()=>!daily&&!!visitor&&Date.now()-opened>=1800000;
  function context(){
   const rows=[];let used=0;
   for(let i=history.length-2;i>=0;i-=2){
    const pair=history.slice(i,i+2).map(({role,content})=>({role,content:shorten(content,daily?750:700)}));
    used+=bytes(pair[0].content)+bytes(pair[1].content);
    if(daily&&used>1800)break;
    rows.unshift(...pair);
   }
   return rows;
  }
  async function activate(){
   if(daily||visitor)return;
   const id=epoch,auth=await siteToken();
   if(id!==epoch)throw Error('cancelled');
   try{
    const r=await post(intro+'start',{adult:true,agreedToChat:true},auth);
    if(id!==epoch||typeof r.session!=='string'||!r.session)throw Error('start');
    visitor=r.session;opened=Date.now();
   }catch(err){
    if(err.status===401&&err.code==='invalid_session')discard(auth);
    throw err;
   }
  }
  async function submit(message,consent,onPrefix,canSpeak){
   if(busy||remaining()||expired()||!message.trim()||bytes(message)>1200||!(agreed||consent===true))throw Error('unsent');
   busy=true;const id=epoch;
   try{
    const siteKey=daily?await siteToken():'';
    if(id!==epoch)throw Error('cancelled');
    if(!daily)await activate();
    if(id!==epoch)throw Error('cancelled');
    agreed=true;
    if(!pending||pending.message!==message){
     pending={message,requestId:requestID(),history:context(),v15:'flow-v34'};
     if(daily)pending.page=location.pathname.slice(0,240);
    }
    voice?.cancel();voice=null;phrases=null;
    const bearer=daily?siteKey:visitor,stream=sequence(bearer);
    let r;
    try{
     const speakNow=auto&&canSpeak?.()===true;
     const body={...pending,...(speakNow?{agreedV15:true}:{}),...(art?{agreedArt:true}:{})};
     r=await post(daily?'/v1/chat':intro+'chat',body,bearer,event=>{
      if(id!==epoch)throw Error('cancelled');
      stream.push(event);phrases=stream.rows;voice=stream.audio;
      onPrefix?.(stream.line.sub);
     });
     if(id!==epoch)throw Error('cancelled');
     if(daily)until=Date.now()+15000;
     if(r.duplicate)throw Object.assign(Error('duplicate'),{duplicate:true,state:r.status});
     const answer=daily?r.result?.text:r.reply;
     if(typeof answer!=='string'||!answer.trim())throw Error('empty_reply');
     const full=beats(r.dialogue,answer);
     if(stream.rows.length){
      stream.finish(r,full);voice=stream.audio;
     }else{
      phrases=full;voice=bundle(r.v15,bearer,answer,phrases);
     }
     grant=art?picture(r.picture,bearer):null;
     history.push({role:'user',content:message},{role:'assistant',content:answer.trim()});
     history=history.slice(-4);pending=null;
     return answer.trim();
    }catch(err){
     stream.line.cancel();
     if(id===epoch){phrases=null;voice=null}
     if(daily&&err.status===401&&err.code==='invalid_session')discard(siteKey);
     throw err;
    }
   }catch(err){
    if(err.retry>0&&Number.isFinite(err.retry))until=Date.now()+Math.min(err.retry,86400000);
    throw err;
   }finally{busy=false}
  }
  async function end(){
   if(busy)throw Error('busy');
   if(daily||!visitor){clear();return}
   busy=true;
   try{
    const r=await post(intro+'withdraw',{},visitor);
    if(r.withdrawn!==true)throw Error('unconfirmed');
    clear();
   }finally{busy=false}
  }
  function prepare(){
   if(!agreed&&!busy)siteToken().catch(()=>{});
  }
  let nextWarm=0;
  function warm(){
   if(busy||Date.now()<nextWarm)return;
   nextWarm=Date.now()+30000;
   // The request is always empty and anonymous. No session or consent is issued.
   post('/v1/prepare',{}).catch(()=>{});
  }
  return {mode,takePicture(){const g=grant;grant=null;return g},get art(){return art},set art(v){art=v===true},warm,prepare,submit,end,clear,expired,remaining,get auto(){return auto},set auto(v){auto=v===true},get ready(){return agreed},get voice(){return voice},get phrases(){return phrases},
   get last(){return history.at(-2)?.content||''},get attempted(){return pending?.message||''},
   get expiresIn(){return visitor?Math.max(0,opened+1800000-Date.now()):0}};
 }
 return {daily:channel('daily'),intro:channel('intro')};
}
