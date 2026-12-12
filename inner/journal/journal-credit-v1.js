import {listenLedger} from "../tasks/hours-preview.js?v=20261211c";
import {lotEstimate} from "./hours-expiry-credit-v1.js";
import {mountAssistant} from './assistant-entry.js';
import {journalRecords} from './context.js?v=20261211e';
import {openVault, same} from './vault.js';
import {mountHours} from './hours-credit-v1.js';

const $ = id=>document.getElementById(id);
const names={hours:'加班与调休',finance:'收支与存钱',payroll:'工资到账',allowance:'工作日饭补'};
const section=new URLSearchParams(location.search).get('view') || 'home';
let token, vault, latest, stop, stopHoursPreview, updateView=()=>{}, unsaved=false;
const report=text=>{$('status').textContent=text};
function receive(snapshot) {
  if(latest && snapshot.rev<=latest.rev) return;
  latest=snapshot;
  updateView(snapshot.data);
}
async function commit(field,expected,next) {
  report('正在加密保存…');
  const snapshot=await vault.write(field,expected,next);
  receive(snapshot);
  report('已加密保存');
  return snapshot;
}
function el(tag,text) {const n=document.createElement(tag);if(text)n.textContent=text;return n}
function mountFinance(root) {
  let base=latest.data.finance, draft=null, saving=false, timer, ready=false, failed=false;
  const frame=el('iframe');frame.title=names[section];
  frame.setAttribute('sandbox','allow-scripts allow-downloads allow-modals');
  const actions=el('div');actions.className='actions';actions.hidden=true;
  const message=el('span'),retry=el('button','重试保存'),reload=el('button','读取云端版本');
  actions.append(message,retry,reload);root.append(actions,frame);
  const show=(value,jump=false)=>frame.contentWindow.postMessage({type:'finance-load',state:value,jump},'*');
  frame.onload=()=>{ready=true;show(base,section==='payroll')};
  frame.src='calculator.html';
  async function flush() {
    if(saving || !draft)return;
    const next=draft;
    saving=true;failed=false;actions.hidden=true;
    try {
      await commit('finance',base,next);
      base=next;
      if(same(draft,next)) draft=null;
      if(!draft && !same(latest.data.finance,base)){base=latest.data.finance;show(base);}
    } catch(e){failed=true;message.textContent=e.message;actions.hidden=false;report('修改尚未同步');}
    finally{saving=false;unsaved=!!draft;if(draft&&!failed)timer=setTimeout(flush,100)}
  }
  retry.onclick=flush;
  reload.onclick=async()=>{
    if(!confirm('放弃本页未同步的修改，并载入云端版本？'))return;
    try{receive(await vault.read());base=latest.data.finance;draft=null;unsaved=false;failed=false;show(base);actions.hidden=true;report('已载入云端版本');}
    catch(e){report(e.message)}
  };
  window.addEventListener('message',e=>{
    if(e.source!==frame.contentWindow || e.origin!=='null' || e.data?.type!=='finance-edit')return;
    draft=e.data.state;unsaved=true;report('修改待同步');clearTimeout(timer);
    if(!failed)timer=setTimeout(flush,450);
  });
  return data=>{
    if(!saving&&!draft&&!same(data.finance,base)){base=data.finance;if(ready)show(base);}
  };
}
function mountAllowance(root) {
  root.innerHTML='<h2>工作日饭补</h2><form><label>月份<input type="month" name="month" required></label><label>实际计补工作日<input type="number" name="days" required min="0" max="31" step="1"></label><label>每天补贴（元）<input type="number" name="rate" required min="0" max="9999" step="0.01"></label><div>本月饭补 <output class="metric"></output></div><button type="submit">保存本月记录</button></form><h3>已记录月份</h3><div class="history"></div>';
  const form=root.querySelector('form'), {month,days,rate}=form.elements;
  const now=new Date();month.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  let expected,dirty=false;
  const total=()=>form.querySelector('output').textContent=days.value===''?'—':'¥'+(Math.round(Number(rate.value)*100)*Number(days.value)/100).toFixed(2);
  function load(){expected=latest.data.allowances[month.value]??null;days.value=expected?.days??'';rate.value=(expected?.cents??1500)/100;dirty=false;total()}
  month.onchange=load;
  days.oninput=rate.oninput=()=>{dirty=true;total()};
  function render(data){
    const history=root.querySelector('.history'); history.replaceChildren();
    for(const [m,r] of Object.entries(data.allowances).sort().reverse())history.append(el('p',m+'　'+r.days+' 天 × ¥'+(r.cents/100).toFixed(2)+' = ¥'+(r.days*r.cents/100).toFixed(2)));
    if(!history.children.length)history.append(el('p','还没有月份记录。'));
    if(!dirty)load();
  }
  form.onsubmit=async e=>{
    e.preventDefault();const button=form.querySelector('button');button.disabled=true;
    const entries=latest.data.allowances;
    try{
      if(!same(entries[month.value]??null,expected))throw Error('此月已在其他设备更新，请重新选择月份核对。');
      const next={...entries,[month.value]:{days:Number(days.value),cents:Math.round(Number(rate.value)*100)}};
      await commit('allowances',entries,next);load();
    }catch(err){report(err.message)}finally{button.disabled=false}
  };
  render(latest.data);return render;
}
function draw(){
  const nav=$('nav');const meal=el('a','朝夕食记');meal.href='/meals/';nav.append(meal);
  for(const [id,label] of Object.entries(names)){
    const a=el('a',label);a.href='?view='+id;if(section===id)a.setAttribute('aria-current','page');nav.append(a);
  }
  const root=$('view');
  if(Object.hasOwn(names,section)){
    mountAssistant($('assistant'),section,names[section],()=>journalRecords(section,latest.data));
  }
  if(section==='hours'){
    const exportButton=el('button','导出工时记录');
    exportButton.type='button';
    exportButton.onclick=async()=>{
      if(!token||$('inside').hidden||!vault)return;
      exportButton.disabled=true;
      try{
        const snapshot=await vault.read();
        if(!token||$('inside').hidden||!Array.isArray(snapshot?.data?.hours))throw Error('请先解锁并核对工时记录。');
        const rows=snapshot.data.hours;
        if(!rows.length){report('原账没有工时记录，未导出空文件。');return;}
        const blob=new Blob([JSON.stringify({format:'yluna-hours-v1',rows})],{type:'application/json'});
        const download=document.createElement('a');
        const url=URL.createObjectURL(blob);
        download.href=url;download.download='加班与调休-仅工时.json';
        document.body.append(download);download.click();download.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        report('已导出 '+rows.length+' 笔工时到本机。请只导入本人私有台账，不要将该文件上传到聊天。');
      }catch(e){report('工时导出失败。请重新打开原账再试。');}
      finally{exportButton.disabled=false;}
    };
    nav.append(exportButton);
    let displayed=latest.data.hours, pending=null;
    const update=mountHours(root,structuredClone(displayed),async rows=>{
      pending=rows;
      try {await commit('hours',displayed,rows);displayed=latest.data.hours;}
      finally {pending=null;}
    });
    updateView=data=>{
      if(same(data.hours,displayed))return;
      displayed=data.hours;
      if(!pending || !same(pending,displayed))update(structuredClone(displayed));
    };
  }else if(section==='payroll'||section==='finance')updateView=mountFinance(root);
  else if(section==='allowance')updateView=mountAllowance(root);
}
function startHoursPreview(){
  if (stopHoursPreview) return;
  if (!previewPair) return;
  stopHoursPreview=listenLedger(previewPair,async()=>{
    if (!token || $('inside').hidden) throw Error("locked");
    const read=await vault.read();
    receive(read);
    return latest.data.hours;
  }, lotEstimate);
}
window.addEventListener('pagehide',()=>{stopHoursPreview?.();stopHoursPreview=null;});
window.addEventListener('pageshow',(event)=>{
  if (event.persisted && token && section==='hours' && !$('inside').hidden) startHoursPreview();
});
async function unlock(key) {
  $('gate').querySelector('button').disabled=true;
  try{
    vault=await openVault(key);latest=await vault.read();token=key;
    sessionStorage.setItem('lifeJournalSession',key);
    $('secret').value='';$('gate').hidden=true;$('inside').hidden=false;
    draw();report('已解锁，已读取云端记录');
    if (section==='hours') startHoursPreview();
    stop=vault.listen(receive,status=>{if(!unsaved)report(status)});
    window.addEventListener('pageshow',()=>vault.read().then(receive).catch(e=>report(e.message)));
  }catch(e){report(e.message);sessionStorage.removeItem('lifeJournalSession')}
  finally{$('gate').querySelector('button').disabled=false}
}
$('gate').onsubmit=e=>{
  e.preventDefault();let key=$('secret').value.trim();
  if(key.startsWith('https://')){try{key=new URLSearchParams(new URL(key).hash.slice(1)).get('k')||''}catch{}}
  unlock(key);
};
$('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.origin+location.pathname+location.search+'#k='+token);report('专属解锁链接已复制，可在自己的另一台设备打开。')}
  catch{report('复制失败，请从 Mac 手账文件夹打开专属入口。')}
};
$('lock').onclick=()=>{if(unsaved&&!confirm('仍有未同步修改，确定锁定？'))return;unsaved=false;stopHoursPreview?.();stopHoursPreview=null;stop?.();sessionStorage.removeItem('lifeJournalSession');location.replace(location.pathname)};
window.addEventListener('beforeunload',e=>{if(unsaved){e.preventDefault();e.returnValue=''}});
const hashParams=new URLSearchParams(location.hash.slice(1));
const hashKey=hashParams.get('k');
const previewPair=hashParams.get('hubPreview');
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
const saved=hashKey || sessionStorage.getItem('lifeJournalSession');
if(saved)unlock(saved);
