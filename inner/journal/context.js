import {lotEstimate} from "./hours-expiry.js?v=20261211e";
export function journalRecords(kind,data){
  if(kind==='hours'){
    const estimate=lotEstimate(data.hours);
    return {口径:"个人六个月估算，非公司余额；未确认到账且缺日期不计入；已到账缺日期按加班次月 3 日暂算；有效批次按最早加班先扣，需与公司核对",
      已知批次可用估算分钟:estimate.lots.length||estimate.complete?estimate.available:null,
      提前两个月提醒分钟:estimate.complete?estimate.soon:null,
      待核对分钟:estimate.unknown,未匹配调休分钟:estimate.unmatched,已到期分钟:estimate.expired,
      最近记录:data.hours.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,60).map(r=>({日期:r.date||'期初',类型:({leave:'调休',overtime:'加班',opening:'期初'})[r.kind],分钟:r.minutes,计划:r.planned,申报:r.claim}))};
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
