(function(root) {
 'use strict';
 function measure(values,weights) {
  let total=0,denom=0,numerator=0,used=0;
  weights.forEach((w,i)=>{
   if(!Number.isFinite(w)||w<=0)return;
   total+=w;
   const v=values[i];
   if(!Number.isFinite(v)||v<0||v>100)return;
   denom+=w;
   numerator+=w*v;
   used++
  });
  return {score:denom?Math.round(numerator/denom):null,coverage:total?Math.round(100*denom/total):0,used}
 }
 root.DayScore={measure};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.DayScore;
})(globalThis);

;
(function(root){
'use strict';
const math=typeof module!=='undefined'&&module.exports?require('./score.js'):root.DayScore;
const names=['睡眠感受','自由时间','兴趣投入','社交体验','运动时间'];
const limits=[10,1440,1440,10,1440];
const fresh=()=>({weights:[25,30,20,15,10],goals:[10,120,60,10,30],entries:{}});
const integer=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi;
function clean(input) {
 const r=fresh();
 if(!input||typeof input!=='object')return r;
 if(Array.isArray(input.weights)&&input.weights.length===5&&input.weights.every(w=>integer(w,100))&&input.weights.some(Boolean))r.weights=input.weights.slice();
 if(Array.isArray(input.goals)&&input.goals.length===5&&input.goals.every((x,i)=>integer(x,limits[i])&&x>0)){
  r.goals=input.goals.slice();r.goals[0]=r.goals[3]=10
 }
 for(const [date,record] of Object.entries(input.entries||{})){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Array.isArray(record?.values))continue;
  const values=limits.map((hi,i)=>integer(record.values[i],hi)?record.values[i]:null);
  const mood=integer(record.mood,10)?record.mood:null;
  if(mood!=null||values.some(v=>v!==null))r.entries[date]={values,mood}
 }
 return r
}
function evaluate(book,record) {
 const values=record?.values||[null,null,null,null,null];
 const units=names.map((_,i)=>integer(values[i],limits[i])?Math.min(100,100*values[i]/book.goals[i]):null);
 const m=math.measure(units,book.weights);
 const complete=book.weights.every((w,i)=>!w||units[i]!==null);
 const mood=integer(record?.mood,10)?record.mood:null;
 return {...m,units,complete,mood,full:complete?m.score:null};
}
function compare(samples) {
 const pairs=samples.filter(x=>x.complete&&x.mood!==null);
 const n=pairs.length,mean=nums=>nums.reduce((a,b)=>a+b,0)/nums.length;
 const moods=samples.filter(x=>x.mood!==null);
 const avg=moods.length?+mean(moods.map(x=>x.mood)).toFixed(1):null;
 const result={n,avg,moodCount:moods.length,observation:''};
 if(n<7){
  result.observation=`已有 ${n} 天同时记全了各项和心情。再记 ${7-n} 天，就能对照两条曲线的高低。`;
  return result
 }
 const midpoint=mean(pairs.map(x=>x.full)),high=pairs.filter(x=>x.full>=midpoint),low=pairs.filter(x=>x.full<midpoint);
 if(Math.min(high.length,low.length)<2){
  result.observation='完整记录中的得分比较集中，先继续观察变化。';return result
 }
 const describe=arr=>mean(arr.map(x=>x.mood)).toFixed(1);
 result.observation=`按这 ${n} 天的平均得分分组。得分较高的 ${high.length} 天，平均心情 ${describe(high)} 分。其余 ${low.length} 天为 ${describe(low)} 分。这里只比较记录，不能判断原因。`;
 return result
}
function opportunity(day) {
 if(!day||day.hasData===false)return null;
 // Keep marked-free events out of the proposed block too, to avoid clashing with reminders.
 const cuts=day.ev.filter(e=>e.kind!==1&&e.b>e.a).slice().sort((a,b)=>a.a-b.a);
 for(const [lo,hi,want] of [[1140,1290,30],[1080,1320,30],[540,1080,30],[1080,1320,15],[540,1080,15]]){
  let start=lo;
  for(const e of [...cuts,{a:hi,b:hi}]){
   if(e.b<=start)continue;
   if(Math.min(e.a,hi)-start>=want)return [start,start+want];
   start=Math.max(start,e.b);
   if(start>=hi)break
  }
 }
 return null
}
function advise(book,entry,next,dateSeed=0) {
 const rated=evaluate(book,entry),span=opportunity(next);
 let target=-1,delta=0;
 rated.units.forEach((v,i)=>{
  if(v==null)return;
  const gap=(100-v)*book.weights[i];
  if(gap>delta){target=i;delta=gap}
 });
 const fallback=['挑个一直想做的小项目，只做第一步，时间到就停。','给自己留一段不用交成果的时间，结束后记一下心情。','把最近想看的书或想画的草图摆出来，明天先从这里开始。','留一小段不接消息的时间，试试看能否完整做完一件小事。'];
 const actions=['把一件可以晚点做的事挪开，给自己留点安静时间。','把这段时间留给自己，先关掉消息提醒。','打开一个喜欢的项目，只选一个能在这段时间里完成的小步骤。','如果想聊天，可以给一位聊得来的人发句问候。','如果有兴致，选一种自己喜欢的轻松活动。'];
 const focus=target<0?null:names[target];
 if(!next||next.hasData===false){
  const action=target<0?fallback[Math.abs(dateSeed)%fallback.length]:actions[target];
  return {span:null,focus,action:'没有明天的日程，先自选一小段时间。'+action}
 }
 if(next.ev.some(e=>e.kind===1))return {span:null,focus,action:'明天有全天标记，先确认它占不占时间，再决定是否另排活动。'};
 if(!span)return {span:null,focus,action:'明天 09:00–22:00 里没有找到连续 15 分钟的空档，先看看哪件非必要的事可以缓一缓。'};
 return {span,focus,action:target<0?fallback[Math.abs(dateSeed)%fallback.length]:actions[target]}
}
const api={fresh,clean,evaluate,compare,advise,opportunity,names,limits};
root.Reflection=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis);
