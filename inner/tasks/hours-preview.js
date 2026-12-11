// In-memory only. Same-origin top-level tabs, same browser/profile.
const TTL = 120000, WAIT = 8500;
const CHANNEL = "yluna-private-overtime-preview-v1";
export function getChannel(pair) {
  if (!isNonce(pair) || globalThis.parent !== globalThis || typeof BroadcastChannel !== "function") return null;
  try { return new BroadcastChannel(CHANNEL+"-"+pair); } catch { return null; }
}
const isNonce = n => typeof n==="string" && /^[a-f0-9-]{36}$/.test(n);
export function aggregate(estimate, checkedAt = Date.now()) {
  return estimate?.complete && Number.isSafeInteger(estimate.soon) && estimate.soon>=0
    ? {status:"verified",minutes:estimate.soon,checkedAt}
    : {status:"incomplete",checkedAt};
}
export function classify(value, now=Date.now()) {
  if (!Number.isFinite(value?.checkedAt) || value.checkedAt>now+2000 || now-value.checkedAt>=TTL) return "stale";
  if (value.status==="incomplete") return "incomplete";
  return value.status==="verified" && Number.isSafeInteger(value.minutes) && value.minutes>=0 ? "verified" : "stale";
}
export function listenLedger(pair, read, estimate) {
  const bc=getChannel(pair);
  if (!bc) return ()=>{};
  let closed=false, recent, at=0;
  bc.onmessage=async ({data})=>{
    if (data?.type!=="request" || !isNonce(data.nonce) || closed) return;
    const nonce=data.nonce;
    if (!recent || (Date.now()-at)>=3000) {
      at=Date.now(); recent=Promise.resolve().then(read).then(rows=>aggregate(estimate(rows)));
    }
    try {
      const result=await recent;
      if (!closed) bc.postMessage({type:"summary",nonce,...result});
    } catch {
      recent=null;
      if (!closed) bc.postMessage({type:"unavailable",nonce});
    }
  };
  return ()=>{
    if (closed) return;
    closed=true;
    bc.postMessage({type:"closed"});
    bc.close();
  };
}
const fmt=m=>m%60 ? `${Math.floor(m/60)} 小时 ${m%60} 分钟` : `${m/60} 小时`;
const displayTime=stamp=>new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",hour12:false}).format(stamp);
export function mountHub(root){
  const amount=root.querySelector("[data-hours-total]"), status=root.querySelector("[data-hours-state]");
  const refresh=root.querySelector("[data-hours-refresh]");
  const link=root.querySelector("[data-hours-open]");
  const pair=globalThis.crypto?.randomUUID?.();
  const bc=getChannel(pair);
  if (bc) link.href="/inner/journal/?view=hours#hubPreview="+pair;
  const visible=()=>!root.closest("#app-view")?.hidden;
  let nonce=null, timer, interval, expires, last=null, lastRequest=0;
  function paint(text, meta){
    amount.textContent=text;
    status.textContent=meta;
  }
  function clear(text,meta){
    last=null;
    clearTimeout(expires);
    paint(text,meta);
  }
  function request(force=false){
    if (!bc || !visible()) return;
    if (!force && (document.visibilityState!=="visible" || Date.now()-lastRequest<12000)) return;
    if (!last) paint("正在核对…","正在查找已解锁的加班与调休手账。");
    lastRequest=Date.now();
    nonce=crypto.randomUUID();
    bc.postMessage({type:"request",nonce});
    clearTimeout(timer);
    timer=setTimeout(()=>{
      nonce=null;
      clear("待核对","未收到手账确认。请在同一浏览器打开并解锁手账，再点刷新。");
    },WAIT);
  }
  if (!bc || !globalThis.crypto?.randomUUID) {
    paint("待核对","当前浏览器无法在标签页间核对，请打开手账查看。");
    refresh.hidden=true;
    bc?.close();
    return ()=>{};
  }
  bc.onmessage=({data})=>{
    if (!visible()) return;
    if (data?.type==="closed") {
      clear("待核对","手账已关闭或锁定；请重新打开并核对。");
      return;
    }
    if (!nonce || data?.nonce!==nonce) return;
    if (data.type==="unavailable") return; // A second unlocked tab may still answer.
    if (data.type!=="summary") return;
    const state=classify(data);
    if (state==="stale") return;
    clearTimeout(timer); clearTimeout(expires); nonce=null; last=data;
    if(state==="verified") paint(fmt(data.minutes),`手账已核对 · 北京时间 ${displayTime(data.checkedAt)} · 个人估算`);
    else paint("资料待核对",`手账已读取 · 北京时间 ${displayTime(data.checkedAt)} · 存在缺失批次或未匹配调休`);
    expires=setTimeout(()=>clear("待核对","手账核对结果已过期，请刷新。"),Math.max(1,TTL-Date.now()+data.checkedAt));
  };
  link.onclick=()=>{if(!last) paint("待核对","请在新标签页解锁手账，再回中控核对。");};
  refresh.onclick=()=>request(true);
  function focus(){request();}
  function reset(){
    nonce=null;
    clearTimeout(timer);clearTimeout(expires);
    paint("待核对","请打开加班与调休手账核对。");
    last=null;
  }
  const observer=new MutationObserver(()=>{if(visible())request(true);else reset();});
  const app=root.closest("#app-view");
  if(app)observer.observe(app,{attributes:true,attributeFilter:["hidden"]});
  window.addEventListener("pagehide",reset);
  window.addEventListener("pageshow",focus);
  window.addEventListener("focus",focus);
  document.addEventListener("visibilitychange",focus);
  interval=setInterval(focus,45000);
  request(true);
  return ()=>{reset(); clearInterval(interval); observer.disconnect(); bc.close(); window.removeEventListener("pagehide",reset);window.removeEventListener("pageshow",focus);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);};
}


if(typeof document!=="undefined"){
  const card=document.getElementById("hours-expiry-overview");
  if(card) mountHub(card);
}
