export function mountAssistant(element,kind,label,getRecords){
  const details=document.createElement('details');
  details.className='assistant-entry';
  const summary=document.createElement('summary');summary.textContent=label+' AI 助手';
  details.append(summary);element.append(details);
  let frame;
  details.addEventListener('toggle',()=>{
    if(!details.open||frame)return;
    frame=document.createElement('iframe');frame.title=label+' AI 助手';
    frame.style.cssText='width:100%;height:28rem;border:1px solid #cad4cc;border-radius:10px;background:white;margin-top:10px';
    frame.src='/inner/tasks/?assistant='+kind;details.append(frame);
  });
  window.addEventListener('message',async e=>{
    if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='journal-ai-context'||e.data.kind!==kind)return;
    const port=e.ports[0];if(!port)return;
    try{port.postMessage({records:await getRecords()})}catch(error){port.postMessage({error:error.message})}finally{port.close()}
  });
  return details;
}
