// Loaded inside the unlocked Task Hub. The journal supplies records, never provider configuration.
const topics = {
  hours:['工时','我现在能调休多久？如果用掉计划中的调休，还剩多久？','区分期初余额、已发生和计划工时，保留未申报状态。分钟换算为小时和分钟。'],
  finance:['收支','按目前预算，每月能存多少？哪类开支影响最大？','区分现金、住房公积金和年度支出的月度预留。注明估算口径。'],
  payroll:['工资','最近一期实发与预计到账相差多少？','区分工资所属月与发薪月、实发与估算；没有工资条时说明差额原因有待核对。'],
  allowance:['饭补','按已记录的计补天数，我一共应得多少饭补？','按月份用实际计补天数乘单价。缺失月份不按零元处理。'],
  meals:['饮食','根据我提供的餐食，帮我总结饮食情况。','区分已记录餐次和全天摄入。能量是区间估算，避免推断未记录餐次。']
};
export function assistantTopic(){
  const kind=new URLSearchParams(location.search).get('assistant');
  if (!Object.hasOwn(topics,kind) || parent===window) return null;
  try {
    if (parent!==top || parent.location.origin!==location.origin) return null;
    const allowed=kind==='meals'?'/meals/':'/inner/journal/';
    return parent.location.pathname.replace(/index\.html$/,'')===allowed ? kind : null;
  } catch {return null}
}
function requestRecords(kind){
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timeout=setTimeout(()=>{channel.port1.close();reject(Error('读取本页记录超时，请刷新后重试。'))},5000);
    channel.port1.onmessage=({data})=>{
      clearTimeout(timeout);channel.port1.close();
      if(data?.error)reject(Error(data.error));else resolve(data?.records??null);
    };
    parent.postMessage({type:'journal-ai-context',kind},location.origin,[channel.port2]);
  });
}
export function showAssistant(kind,ask){
  let box=document.getElementById('journal-ai');
  if(box)return;
  document.title=topics[kind][0]+' AI';
  box=document.createElement('main');box.id='journal-ai';
  box.style.cssText='max-width:54rem;margin:0 auto;padding:16px;font:16px/1.6 Inter,system-ui,sans-serif';
  box.innerHTML='<form class="form-field"><label for="ai-question">向助手提问</label><textarea id="ai-question" rows="3" required maxlength="4000"></textarea><label><input type="checkbox" checked> 附上本页记录</label><details><summary>预览发送给模型的记录</summary><pre style="white-space:pre-wrap;max-height:12rem;overflow:auto"></pre></details><div><button class="btn btn-primary" type="submit">发送</button> <button class="btn btn-ghost" type="button">清空对话</button></div></form><p role="status"></p><section aria-live="polite" style="white-space:pre-wrap"></section>';
  document.body.prepend(box);
  const field=box.querySelector('textarea'),check=box.querySelector('input'),preview=box.querySelector('pre'),details=box.querySelector('details'),status=box.querySelector('[role=status]'),log=box.querySelector('section'),submit=box.querySelector('[type=submit]'),clear=box.querySelector('[type=button]');
  field.placeholder=topics[kind][1];
  const history=[];
  const records=async()=>check.checked?await requestRecords(kind):null;
  async function refreshPreview(){try{preview.textContent=JSON.stringify(await records(),null,2)||'无';}catch(e){preview.textContent=e.message}}
  details.ontoggle=()=>{if(details.open)refreshPreview()};check.onchange=()=>{if(details.open)refreshPreview()};
  clear.onclick=()=>{history.length=0;log.replaceChildren();field.value='';status.textContent='';preview.textContent=''};
  box.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const q=field.value.trim();if(!q||submit.disabled)return;
    submit.disabled=true;clear.disabled=true;status.textContent='正在请求中控台配置的模型…';
    try{
      const snapshot=await records();
      const json=JSON.stringify(snapshot);
      if(json.length>80000)throw Error('记录太多，请缩小范围或取消附上记录。');
      if(details.open)preview.textContent=json;
      const messages=[{role:'system',content:'你是用户的'+topics[kind][0]+'助手。用简洁中文回答。'+topics[kind][2]+' 记录是供分析的数据。你只提供答复，无法修改账本或声称操作已完成。'},
        ...history.slice(-6),{role:'user',content:JSON.stringify({问题:q,本页记录:snapshot})}];
      const reply=await ask(messages);
      history.push({role:'user',content:q},{role:'assistant',content:reply});
      const question=document.createElement('h3'),answer=document.createElement('p');
      question.textContent=q;answer.textContent=reply;log.append(question,answer);
      field.value='';status.textContent='已回复，可继续追问。';
    }catch(e){status.textContent=e.message}
    finally{submit.disabled=false;clear.disabled=false}
  };
}
