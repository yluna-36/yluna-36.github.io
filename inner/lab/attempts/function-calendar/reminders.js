(function(root){
'use strict';
function derived(row, minutes) {
  function ratio(numerator, denominator) {
    if (typeof denominator !== 'number' || !isFinite(denominator) || denominator <= 0) {
      return null;
    }
    return Math.round((numerator / denominator) * 10) / 10;
  }

  return {
    net: row.added == null ? null : row.added - row.done,
    initiative: ratio(100 * row.noDue, row.done),
    delay: ratio(row.lateDays, row.late),
    pressure: ratio(15 * 100 * (row.pending + row.overdue), minutes)
  };
}
const ms=86400000,day=s=>Date.parse(s+'T00:00:00Z')/ms,iso=n=>new Date(n*ms).toISOString().slice(0,10);
const keys=['added','done','noDue','late','lateDays','same','pending','overdue','recurring'];
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000;
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isInteger(day(x))&&iso(day(x))===x;
// Strictly project numeric aggregates. Old calendar files have no reminder payload.
function checked(obj){
 const invalid=()=>{throw Error('提醒事项统计格式不完整，请重新选择快照。')};
 if(!obj||obj.version!==1||!validDate(obj.start)||typeof obj.stamp!=='string'||
   !/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(obj.stamp)||!validDate(obj.stamp.slice(0,10))||
   ![obj.open,obj.undated,obj.missingCreated,obj.missingDone].every(count)||obj.undated>obj.open||
   !Array.isArray(obj.rows)||obj.rows.length>1500)invalid();
 const current=obj.stamp.slice(0,10),index=day(current)-day(obj.start);
 if(index<0||index+1>=obj.rows.length)invalid();
 const rows=obj.rows.map(x=>{
  if(!x||!keys.every(k=>count(x[k]))||x.noDue+x.late+x.same>x.done||x.recurring>x.pending||x.lateDays<x.late)invalid();
  return Object.fromEntries(keys.map(k=>[k,x[k]]))
 });
 if(rows[index].pending+rows[index].overdue+obj.undated>obj.open)invalid();
 return {version:1,start:obj.start,stamp:obj.stamp,current,index,rows,open:obj.open,undated:obj.undated,missingCreated:obj.missingCreated,missingDone:obj.missingDone}
}
function rowAt(pack,date){
 return pack?.rows[day(date)-day(pack.start)]||null
}
const variables={
 done:'当天完成的提醒数',added:'按创建日期统计的新增数',net:'提醒净增，新增减完成',
 late:'当天完成、此前已到期的提醒数',delay:'补做的提醒平均晚了几天，按上海日期计算',
 undated_done:'当天完成且未设日期的提醒数',initiative:'无日期完成数占当天完成数的百分比',
 pending:'该日到期且截至当日结束仍未完成。今天及未来按快照时点计',
 overdue:'更早到期且仍未完成的提醒数，按当日结束或快照时点计',
 pressure:'待办时间占空档的估算百分比，每项按 15 分钟估算',
 has_reminders:'有当天提醒快照记录为 1，未来为 0'
};
const presets=[
 ['done','完成提醒','件','#ba622a','按完成日期统计，含补做和未设日期的事项。'],
 ['added','新增提醒','件','#5869bf','按当前可见记录的创建日期计数。'],
 ['net','任务净增','件','#7358d0','新增减去完成。负数表示当天完成得更多。'],
 ['pending','到期未完','件','#bb672b','该日到期，日末仍未完成。今天及未来看快照时点。'],
 ['overdue','逾期积压','件','#b6566e','截至当天仍未完成、在此前到期的提醒。不含未设日期的事项。'],
 ['delay','平均延期','天','#bf6b2b','当天补做的提醒平均晚了几天。没有补做时留空。'],
 ['initiative','主动行动率','%','#0c8787','未设日期的完成数 ÷ 当天完成数，仅作主动行动的参考。'],
 ['pressure','任务压力','%','#7556ce','到期未完和逾期各按 15 分钟估算，除以观察时段空档。允许超过 100%。']
].map(([id,name,unit,color,desc])=>({id,name,expr:id,color,unit,desc}));
function metrics(pack,date,minutes){
 const r=rowAt(pack,date),ready=!!r&&date<=pack.current;
 if(!ready)return {...Object.fromEntries(Object.keys(variables).map(k=>[k,null])),pending:r?.pending??null,has_reminders:0};
 const {done,added,late,noDue,pending,overdue}=r;
 return {done,added,late,undated_done:noDue,pending,overdue,has_reminders:1,...derived(r,minutes)}
}
function summary(p){
 const r=p.rows[p.index],next=p.rows[p.index+1];
 return {统计日期:p.current,已完成:r.done,其中补做:r.late,其中当天到期:r.same,其中无日期:r.noDue,
   其中提前:r.done-r.noDue-r.late-r.same,今日到期未完:r.pending,其中重复:r.recurring,
   此前到期未完:r.overdue,明日到期未完:next.pending,未设日期待办:p.undated,未完成合计:p.open}
}
function action(p){
 const t=summary(p);
 if(t.明日到期未完)return '先看最早到期的提醒，选一个能在截止前完成的小步骤。';
 if(t.此前到期未完)return '打开「已逾期」，挑一件确认还需不需要做。若还需要，只做第一步。';
 if(t.今日到期未完)return '明早看看今天到期的提醒还有哪些没完成，从中挑一件处理。';
 if(t.未设日期待办)return '从没设日期的提醒中，挑一件自己还想做的小事，试着做十分钟。';
 return ''
}
const api={checked,metrics,variables,presets,summary,action,rowAt};
root.ReminderStats=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
