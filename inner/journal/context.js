export function journalRecords(kind,data){
  if(kind==='hours'){
    const minutes=rows=>rows.reduce((n,r)=>n+(r.kind==='leave'?-1:1)*r.minutes,0);
    return {实际结余分钟:minutes(data.hours.filter(r=>!r.planned)),计划后结余分钟:minutes(data.hours),
      最近记录:data.hours.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,60).map(r=>({日期:r.date||'期初',类型:({leave:'调休',overtime:'加班',opening:'期初'})[r.kind],分钟:r.minutes,计划:r.planned,申报:r.claim}))};
  }
  if(kind==='allowance')return Object.entries(data.allowances).sort().reverse().slice(0,60).map(([月,r])=>({月,计补天数:r.days,每天元:r.cents/100,合计元:r.cents*r.days/100}));
  // Use the calculator's displayed results, including the selected pay year and its tax calculations.
  const frame=document.querySelector('#view iframe');
  if(!frame)throw Error('请等计算器加载后重试。');
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('计算器尚未就绪，请重试。'))},2500);
    channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
    frame.contentWindow.postMessage({type:'journal-ai-calculator',kind},'*',[channel.port2]);
  });
}
