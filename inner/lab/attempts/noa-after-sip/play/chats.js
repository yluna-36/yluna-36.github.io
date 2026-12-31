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
 async function post(path,value,bearer){
  if(!['/v1/session','/v1/chat',intro+'start',intro+'chat',intro+'withdraw'].includes(path))throw Error('route');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),60000);
  const headers={'Content-Type':'application/json'};
  if(bearer)headers.Authorization='Bearer '+bearer;
  try{
   const r=await fetch(host+path,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
    redirect:'error',referrerPolicy:'no-referrer',headers,body:JSON.stringify(value),signal:ctl.signal});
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
 async function siteToken(){
  try{token=localStorage.getItem(key)||token}catch{}
  if(!token){
   const info=await post('/v1/session',{});
   if(typeof info.token!=='string'||!info.token)throw Error('session');
   token=info.token;try{localStorage.setItem(key,token)}catch{}
  }
  return token;
 }
 function channel(mode){
  const daily=mode==='daily';
  let visitor='',opened=0,busy=false,until=0,pending=null,history=[],epoch=0,agreed=false;
  function clear(){
   epoch++;agreed=false;visitor='';opened=0;pending=null;history=[];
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
  async function submit(message,consent){
   if(busy||remaining()||expired()||!message.trim()||bytes(message)>1200||!(agreed||consent===true))throw Error('unsent');
   busy=true;const id=epoch;
   try{
    const siteKey=daily?await siteToken():'';
    if(id!==epoch)throw Error('cancelled');
    if(!daily)await activate();
    if(id!==epoch)throw Error('cancelled');
    agreed=true;
    if(!pending||pending.message!==message){
     pending={message,requestId:requestID(),history:context()};
     if(daily)pending.page=location.pathname.slice(0,240);
    }
    let r;
    try{r=await post(daily?'/v1/chat':intro+'chat',pending,daily?siteKey:visitor)}
    catch(err){
     if(daily&&err.status===401&&err.code==='invalid_session')discard(siteKey);
     throw err;
    }
    if(id!==epoch)throw Error('cancelled');
    if(daily)until=Date.now()+15000;
    if(r.duplicate)throw Object.assign(Error('duplicate'),{duplicate:true,state:r.status});
    const answer=daily?r.result?.text:r.reply;
    if(typeof answer!=='string'||!answer.trim())throw Error('empty_reply');
    history.push({role:'user',content:message},{role:'assistant',content:answer.trim()});
    history=history.slice(-4);pending=null;
    return answer.trim();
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
  return {submit,end,clear,expired,remaining,get ready(){return agreed},
   get last(){return history.at(-2)?.content||''},get attempted(){return pending?.message||''},
   get expiresIn(){return visitor?Math.max(0,opened+1800000-Date.now()):0}};
 }
 return {daily:channel('daily'),intro:channel('intro')};
}
