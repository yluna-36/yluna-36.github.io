(function(){
'use strict';
const MIN=60000, DAY=86400000, ZONE=8*3600000;
const SOURCE={
 work:['工作','排班','#5569d9'], workG:['工作','其他排班','#8496e9'], life:['日常','生活事务','#20a999'],
 plan:['计划','时间安排','#ec8b54'],explore:['探索','外出活动','#e59438'],exploreG:['探索','其他活动','#e59438'],
 travel:['出行','旅行交通','#159fb9'],misc:['其他安排','杂项','#cf7098'], sleep:['睡眠','跨日记录','#8973d0'],
 sport:['运动','健身活动','#16936c'],shared:['共享','多人日程','#8f9240'],key:['重要节点','纪念日','#cc6363'],
 birthday:['生日','全天提醒','#c464b3'],other:['其他','未分类','#83899a']
};
const DOW=['一','二','三','四','五','六','日'];
const pad=n=>String(n).padStart(2,'0'), clock=t=>pad(Math.floor(t/60))+':'+pad(t%60),
      spanText=pair=>pair?clock(pair[0])+'–'+clock(pair[1]):'无空档',
      mins=str=>str.split(':').map(Number).reduce((a,b)=>a*60+b),
      dayISO=n=>new Date(n*DAY).toISOString().slice(0,10),
      numDay=s=>Math.round(Date.parse(s+'T00:00:00Z')/DAY),
      today=()=>Math.floor((Date.now()+ZONE)/DAY), nowMin=()=>Math.floor((Date.now()+ZONE)%DAY/MIN),
      ym=(y,m)=>y+'-'+pad(m), sum=ar=>ar.reduce((p,c)=>p+c,0);
function merge(segs,lo=0,hi=1440){
 const ans=[];
 for(const [a,b] of segs.map(([s,e])=>[Math.max(lo,s),Math.min(hi,e)]).filter(([s,e])=>e>s).sort((a,b)=>a[0]-b[0])){
  const last=ans.at(-1);
  if(!last||a>last[1])ans.push([a,b]);else last[1]=Math.max(last[1],b)
 }
 return ans;
}
const duration=a=>sum(a.map(([s,e])=>e-s));
function gaps(segments,start,end){
 let cursor=start;const free=[];
 for(const [a,b] of segments){
  if(a>=end)break;
  if(a>cursor)free.push([cursor,a]);
  cursor=Math.max(cursor,b)
 }
 if(cursor<end)free.push([cursor,end]);
 return free;
}
const longest=gs=>gs.reduce((a,b)=>!a||b[1]-b[0]>a[1]-a[0]?b:a,null);
const isWork=k=>k==='work'||k==='workG';
const hr=n=>+(n/60).toFixed(8);
function createDays(data,cfg) {
 const start=numDay(data.start+'-01-01'), last=numDay(data.last+'-12-31'), anchor=numDay(cfg.anchor);
 const days=[], months={}, byISO={};
 for(let n=start;n<=last;n++){
  const iso=dayISO(n),[y,m,d]=iso.split('-').map(Number),dow=(n+3)%7+1,adj=data.flags[n-start]||0;
  const day={iso,n,y,m,d,dow,adj,ev:[],weekend:dow>=6};
  (months[ym(y,m)]??=[]).push(day); byISO[iso]=day; days.push(day);
 }
 for(const [k,events] of Object.entries(data.rows)) {
  if(!SOURCE[k] || cfg.off.includes(k))continue;
  for(const [s,e,kind] of events){
   for(let i=Math.max(0,Math.floor(s/1440));i<=Math.min(days.length-1,Math.floor(Math.max(s,e-1)/1440));i++){
    const a=Math.max(0,s-1440*i),b=Math.min(1440,e-1440*i);
    days[i].ev.push({k,a,b,kind,block:kind===0||(kind===2&&cfg.soft&&a<b)});
   }
  }
 }
 let paid_mtd=0,shift_mtd=0,work_mtd=0,shift_no=0,wd_no=0;
 for(const day of days){
  if(day.d===1) paid_mtd=shift_mtd=work_mtd=0;
  const {ev,iso,n,dow,d,m,y,adj}=day;
  ev.sort((x,y)=>x.a-y.a||y.b-x.b);
  const times=ev.filter(e=>e.block), intervals=ls=>ls.map(e=>[e.a,e.b]);
  const seg=day.seg=merge(intervals(times)), inside=day.inside=merge(seg,cfg.lo,cfg.hi),
    windows=day.gaps=gaps(inside,cfg.lo,cfg.hi), best=day.best=longest(windows);
  const busy=duration(inside),work=duration(merge(intervals(times.filter(e=>isWork(e.k)))));
  day.nonwork=merge(intervals(times.filter(e=>!isWork(e.k))));
  const shift=+(work>0),paid=cfg.pay[iso]??shift,wd=+(adj?adj===1:dow<=5);
  paid_mtd+=paid;shift_mtd+=shift;work_mtd+=work;shift_no+=shift;wd_no+=wd;
  const offset=n-anchor;
  day.v={
   busy:hr(busy), free:hr(cfg.hi-cfg.lo-busy),gap:best?hr(best[1]-best[0]):0, work:hr(work),
   allbusy:hr(duration(seg)), count:ev.length, allday:ev.filter(e=>e.kind===1).length, shift, wd,
   sleep:hr(duration(merge(intervals(times.filter(e=>e.k==='sleep'))))),
   trip:+ev.some(e=>e.k==='travel'),fun:+ev.some(e=>e.k==='explore'||e.k==='exploreG'),
   evening:hr(300-duration(merge(seg,1080,1380))),shift_mtd,work_mtd:hr(work_mtd),shift_no,wd_no,paid,paid_mtd,
   rate:cfg.rate, pi:Math.PI,p:cfg.p,dow,d,m,y,t:offset,weekend:+day.weekend,
   evening_gap:hr(Math.max(0,...gaps(seg,1080,1380).map(([a,b])=>b-a))),
   rest:+(adj===-1), makeup:+(adj===1), doy:n-numDay(y+'-01-01')+1
  };
 }
 return {days,months,byISO,start,last};
}
function slots(model,opt,first=today(),fromMinute=nowMin()){
 const candidates=[];
 for(const day of model.days){
  if(day.n<first||day.n>=first+opt.range)continue;
  if(opt.mode==='break'){
   const chunk=model.days.slice(day.n-model.start,day.n-model.start+opt.len);
   if(chunk.length<opt.len||chunk.at(-1).n>=first+opt.range)continue;
   const costs=chunk.filter(q=>opt.basis==='shift'?q.v.shift:q.v.wd);
   if(costs.length>opt.leave)continue;
   const conflicts=chunk.filter(q=>duration(merge(q.nonwork,opt.lo,opt.hi))>0);
   if(opt.clean&&conflicts.length)continue;
   candidates.push({day,chunk,costs,conflicts,notes:sum(chunk.map(q=>q.v.allday)),disagree:chunk.filter(q=>q.v.shift!==q.v.wd)});
  }else{
   if(opt.which==='wk'&&!day.weekend||opt.which==='wd'&&day.weekend||opt.which==='off'&&day.v.shift)continue;
   if(opt.filter){
    try{if(!opt.filter(day.v))continue}
    catch(e){const m=/^变量 (\w+) 必须是有限数值$/.exec(e.message);if(m&&day.v[m[1]]===null)continue;throw e}
   }
   const start=Math.max(opt.lo,day.n===first?fromMinute:0);
   if(start>=opt.hi)continue;
   const spans=gaps(day.seg,start,opt.hi).filter(([a,b])=>b-a>=opt.len);
   if(spans.length)candidates.push({day,spans,notes:day.v.allday});
  }
 }
 return opt.mode==='break'?candidates.sort((a,b)=>a.costs.length-b.costs.length||a.conflicts.length-b.conflicts.length||a.day.n-b.day.n):candidates;
}
const variables={
 free:'观察时段内的空闲小时',busy:'观察时段内的占用小时',gap:'最长连续空档（小时）',evening:'18–23 点空闲小时合计',evening_gap:'18–23 点最长连续空档小时',
 allbusy:'全天占用小时',count:'当日日程数（含全天和空闲标记）',allday:'全天标记数',work:'全天工作日历占用小时',shift:'有工作时段为 1',
 shift_mtd:'本月截至当天有排班的天数',work_mtd:'本月截至当天工作小时',shift_no:'从数据起点起累计排班天数',wd_no:'从数据起点起累计参考工作日',paid:'计补估算开关（可逐日修正）',paid_mtd:'本月截至当天计补天数（估）',rate:'每个计补日的金额',
 sleep:'当天睡眠占用小时，缺失记 0',trip:'有出行记录为 1',fun:'有探索记录为 1',wd:'按周一至五和订阅调班推算的工作日',rest:'订阅标休',makeup:'订阅标班',
 weekend:'周六或周日为 1',dow:'星期一到日为 1–7',t:'距自选起点的天数，起点为 0',d:'月内日号',m:'月份',y:'年份',doy:'年内日序',pi:'圆周率 π',p:'可调参数'
};
Object.assign(variables,{good:'完整美好得分 0–100，缺失时先判断 rated',mood:'独立心情分 0–10，缺失时先判断 logged',rated:'五项中正权重项目均已填为 1',logged:'已填心情为 1'});
Object.assign(variables,ReminderStats.variables);
const presets=[
 ['good','美好得分','good','分','#6554d9','只显示填齐有效项目的日期，缺失留空。'],
 ['mood','心情记录','mood','分','#108476','独立记录的心情，按 0–10 分显示。'],
 ['free','可用时间','free','h','#6554d9','观察时段内，扣除合并后的占用。'],
 ['gap','最长空档','gap','h','#078f84','找出当天最长的一整段空闲。'],
 ['busy','日程占用','busy','h','#3975cf','同一时间的多条记录只算一次。'],
 ['work','工作安排','work','h','#4264c9','来自工作日历的全天占用，含排班。'],
 ['meal','本月饭补预估','paid_mtd * rate','元','#168264','按有工作安排的天数累计，可逐日修正。'],
 ['focus','晚间留白','evening','h','#5861c1','18 点至 23 点累计可用时间。'],
 ['night','留出一个晚上','evening_gap >= 3 && allday == 0','','#0b777b','18 至 23 点之间有连续 3 小时空档，且没有全天标记。'],
 ['rule','每三个排班日','shift && shift_no % 3 == 0','','#bb6e23','从数据起点数，每遇到第三个排班日就标记。'],
 ['weekend','周末长空档','weekend && gap >= 6','','#a85791','只标记至少有 6 小时连续空档的周末。'],
 ['rhythm','周期叠加','sin(2*pi*t/p) + 0.5*cos(2*pi*t/7)','','#8b4bbe','让可调的长周期与每周节奏叠加。'],
 ['blend','时间与周期','free * (1 + 0.25*sin(2*pi*t/p))','','#036ea0','给真实的可用时间叠加一条正弦波。'],
 ['sleep','睡眠记录','sleep','h','#7156a1','按日界裁开跨夜记录。零值也可能是缺少记录。'],
 ['compound','复利实验','10000 * (1 + 0.0002)^t','元','#137f8d','假设本金一万、日增 0.02% 的数学示例。']
].map(([id,name,expr,unit,color,desc])=>({id,name,expr,unit,color,desc}));
presets.push(...ReminderStats.presets);
const artDefs=[
 ['潮汐叠加','sin(2*pi*t/p) + 0.42*cos(2*pi*t/7)'],
 ['拍频','2*sin(2*pi*t/8)*cos(2*pi*t/p)'],
 ['相位调制','sin(2*pi*t/10 + 1.8*sin(2*pi*t/p))'],
 ['呼吸曲线','exp(0.85*cos(2*pi*t/p))*sin(pi*t/5)'],
 ['谐波','sin(2*pi*t/p) + sin(6*pi*t/p)/3'],
 ['余弦花窗','cos(2*pi*t/p)^3 + 0.4*sin(pi*t/3)'],
 ['双峰','abs(sin(2*pi*t/p)) + 0.35*cos(4*pi*t/p)']
];
function art(day){const i=(day.n+2)%artDefs.length;const [name,expr]=artDefs[i];return {id:'art'+i,name,expr,color:'#8051ce',unit:'',desc:'每天轮换一种数学曲线。拖动参数改变周期。'}}

const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const paths={
 checks:'M10 6H21M10 12H21M10 18H21M3 5L4.5 6.5L7 3.5M3 11L4.5 12.5L7 9.5M3 17L4.5 18.5L7 15.5',
 cal:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5ZM7 3V7M17 3V7M3 10H21M8 14H9M13 14H14M8 17H9',
 find:'M11 19A8 8 0 1 0 11 3A8 8 0 1 0 11 19M17 17L21 21M11 7V11L14 13',
 lib:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
 left:'M14 6L8 12L14 18',right:'M10 6L16 12L10 18',down:'M6 9L12 15L18 9',up:'M7 17L17 7M7 7H17V17',x:'M6 6L18 18M18 6L6 18',
 edit:'M4 16L16 4Q17 3 18 4L20 6Q21 7 20 8L8 20L3 21ZM14 6L18 10M13 21H21',
 layers:'M12 3L22 8L12 13L2 8ZM2 12L12 17L22 12M2 16L12 21L22 16',
 chart:'M2 15C6 15 6 5 10 5S14 19 18 19Q20 19 22 10',
 cube:'M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22',
 gear:'M3 7H10M15 7H21M3 17H6M11 17H21M15 7A2.5 2.5 0 1 1 10 7A2.5 2.5 0 1 1 15 7M11 17A2.5 2.5 0 1 1 6 17A2.5 2.5 0 1 1 11 17',
 clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L15 14',
 spark:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2V8M16 5H22',
 more:'M3 12H21M15 6L21 12L15 18',plus:'M5 12H19M12 5V19',ok:'M4 12L10 18L20 6',
 lock:'M7 10V8A5 5 0 1 1 17 8V10M5 10H19V21H5ZM12 14V17',
 refresh:'M20 10A8 8 0 0 0 5 8L3 11M3 6V11H8M4 14A8 8 0 0 0 19 16L21 13M21 18V13H16',
 help:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17H12.01'
};
const icon=(id,s=16)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(a,txt,ic='',cl='button',attr='')=>`<button type="button" class="${cl}" data-a="${esc(a)}" ${attr}>${ic?icon(ic):''}${txt}</button>`;
const ib=(a,ic,name,cl='plain',dis=false)=>btn(a,'',ic,'icon '+cl,`title="${esc(name)}" aria-label="${esc(name)}" ${dis?'disabled':''}`);
const dot=color=>`<i class="dot" style="color:${color}"></i>`;
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
const opts=(items,cur)=>items.map(([k,text])=>`<option value="${esc(k)}" ${k==cur?'selected':''}>${esc(text)}</option>`).join('');
const field=(name,input)=>`<label class="field">${name}${input}</label>`;
const checkbox=(key,txt,checked)=>`<label class="check"><input type="checkbox" id="${key}" ${checked?'checked':''}>${txt}</label>`;
const desc=(x,n=1)=>Number.isFinite(x)?Number(x.toFixed(n)).toLocaleString('zh-CN',{maximumFractionDigits:n}):'—';
const hour=x=>Math.round(x*60)%60?`${Math.floor(x)} 小时 ${Math.round(x*60)%60} 分`.replace(/^0 小时 /,''):x+' 小时';
const value=(x,u,short=false)=>!Number.isFinite(x)?'—':(x!==0&&(Math.abs(x)<.001||Math.abs(x)>=1e6)?x.toExponential(1):desc(x,short?1:2))+(u==='h'?' h':esc(u));
const md=d=>d.m+' 月 '+d.d+' 日',wdText=d=>'周'+DOW[d.dow-1];
const nowISO=()=>dayISO(today()),storageKey='yluna.functionCalendar.web.v1';
const year=Number(nowISO().slice(0,4));
const demo={...exampleCalendar(year),stamp:'虚构示例'};
const initial={lo:480,hi:1380,anchor:year+'-01-01',p:28,rate:15,off:[],pay:{},soft:false,active:'free',extras:['gap'],mine:[],view:'month'};
let cfg=structuredClone(initial),stored=true,imported=false,demoState=null;
try{
 const saved=JSON.parse(localStorage.getItem(storageKey));
 if(saved&&Array.isArray(saved.mine)&&Array.isArray(saved.off)&&Array.isArray(saved.extras)){
  const valid=saved.mine.every(f=>/^my\d+$/.test(f.id)&&/^#[0-9a-f]{6}$/i.test(f.color)&&typeof f.name==='string'&&typeof f.unit==='string'&&Formula.compile(f.expr));
  if(valid)cfg={...initial,...saved}
 }
}catch{stored=false}
let data=demo,model,sel,primary,series=[],page='home',picked='',timer,resizeTimer;
const colors=['#6554d9','#3873cc','#08877b','#ba6a1c','#b55184','#76549c'];
const library=()=>[...presets,...cfg.mine,...artDefs.map(([name,expr],i)=>({id:'art'+i,name,expr,unit:'',color:'#8051ce',desc:'每日函数'}))];
const lookup=id=>library().find(f=>f.id===id);
const currentMonth=()=>model.months[ym(sel.y,sel.m)];
const currentYear=()=>model.days.filter(q=>q.y===sel.y);
const isAnnual=()=>['year','surface'].includes(cfg.view);
const dates=()=>isAnnual()?currentYear():currentMonth();
const make=(el,html)=>{el.innerHTML=html};
function save(){if(imported){stored=false;return}try{localStorage.setItem(storageKey,JSON.stringify(cfg));stored=true}catch{stored=false}}
function flash(text){const t=$('#toast');t.textContent=text;t.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('on'),2400)}
function rebuild(){
 model=createDays(data,cfg);syncDailyVars();
 cfg.extras=cfg.extras.filter(id=>id!==cfg.active);
 sel=model.byISO[picked]||model.byISO[nowISO()]||model.byISO[data.stamp.slice(0,10)]||model.days[0];picked=sel.iso;
 save();
}
function compute(f,ds,strict=false){
 const fn=Formula.compile(f.expr),vals=ds.map(d=>{try{const x=fn(d.v);if(Math.abs(x)>1e12)throw Error('超出显示范围');return x}catch(e){const missing=/^变量 (\w+) 必须是有限数值$/.exec(e.message);
   if(strict&&!(missing&&Object.hasOwn(d.v,missing[1])&&d.v[missing[1]]===null))throw Error(d.iso+' · '+e.message);return null}});
 const good=vals.filter(Number.isFinite),min=good.length?Math.min(...good):0,max=good.length?Math.max(...good):0;
 const ratio=x=>x===null?0:f.id==='good'?x/100:f.id==='mood'?x/10:min===max?(x===0?0:.6):clamp((x-min)/(max-min),0,1);
 return {...f,vals,min,max,ratio,avg:sum(good)/good.length,missing:vals.length-good.length};
}
function tint(color,t,light=0.035){
 const a=Math.pow(t,1.55)*(1-light)+light;
 return 'rgb('+[1,3,5].map(i=>Math.round(255+(parseInt(color.slice(i,i+2),16)-255)*a)).join(',')+')'
}
function shade(s,i){
 if(s.vals[i]===null)return 'style="--cell:#f7f7fa;--fg:#a0a4b5"';
 const t=s.id==='good'?s.vals[i]/100:s.id==='mood'?s.vals[i]/10:s.ratio(s.vals[i]);
 return `style="--cell:${tint(s.color,t,.063)};--fg:${t>.77?'white':'#26233b'}"`;
}
function strip(segs,lo,hi,title=''){
 return `<span class="strip" title="${esc(title)}">${segs.map(([a,b])=>`<b style="left:${(a-lo)*100/(hi-lo)}%;width:${(b-a)*100/(hi-lo)}%"></b>`).join('')}</span>`
}
function top(){
 make($('#nav'),[['home','日历','cal'],['find','找时间','find'],['reminders','提醒事项','checks'],['review','美好的一天','spark'],['library','函数库','lib']].map(([k,n,i])=>btn(k,n,i,page===k?'active':'',!data&&!['home','reminders','review'].includes(k)?'disabled':'')).join(''));
 make($('#status'),btn('source',(imported?'本地快照':'示例日程')+icon('down',13),'','data-mode'+(imported?' local':''))+ib('settings','gear','计算设置','')+ib('help','help','使用说明'))
}
function render(){
 top();
 if(page==='reminders')return taskPage();
 if(page==='review')return reviewPage();
 if(page==='find') return findPage();
 if(page==='library')return libraryPage();
 const ds=dates();
 primary=compute(lookup(cfg.active)||presets[0],ds);
 series=[primary,...cfg.extras.filter(id=>id!==primary.id&&lookup(id)).map(id=>compute(lookup(id),ds))];
 const modes=[['month','月历','cal'],['year','全年','lib'],['curve','曲线','chart'],['surface','3D','cube']];
 const y=sel.y,m=sel.m;
 const title=isAnnual()?y+' 年':y+' 年 '+m+' 月';
 const next=y===data.last&&(isAnnual()||m===12),prev=y===data.start&&(isAnnual()||m===1);
 const f=primary;
 const bar=`<div class="spread toolbar"><div class="group"><h1>${title}</h1>${ib('prev','left','上一'+(isAnnual()?'年':'月'),'',prev)}${ib('next','right','下一'+(isAnnual()?'年':'月'),'',next)}${btn('today','今天')}</div><div class="seg">${modes.map(([v,n,i])=>btn('mode:'+v,n,i,v===cfg.view?'active':'')).join('')}</div></div>`;
 const form=`<div class="row formbar"><button class="picker" data-a="picker"><span class="fx" style="color:${f.color};background:${tint(f.color,.1)}">ƒ</span><span class="clamp">${esc(f.name)}</span>${icon('down',14)}</button>
 ${btn('edit:'+f.id,`<code class="clamp">${esc(f.expr)}</code>${icon('edit',13)}`,'','fxline','title="编辑当前公式"')}<div class="grow"></div>
 <div class="row">${btn('layers','图层'+(series.length>1?' · '+series.length:''),'layers','button'+(series.length>1?' soft':''))}${ib('edit:new','plus','新建函数','soft')}</div></div>`;
 const footer=`<footer class="spread small"><span class="inline">${icon('lock',13)}${imported?'仅本页读取 · '+data.stamp:'浏览器生成示例日程'} · 上海时间</span><span class="hide-sm">空闲仅表示没有登记占用</span>${btn('source','数据与计算口径 '+icon('right',13),'','text')}</footer>`;
 make($('#main'),bar+`<div class="layout" style="--tone:${f.color}"><section class="panel map">${form}${primary.missing?`<p class="warn">${primary.missing} 天${['good','mood'].includes(primary.id)?'没有完整记录':'无法求值'}，显示为 —</p>`:''}${mapView(ds)}</section><aside class="side stack">${details()}${dailyCard()}</aside></div>`+footer);
 draw()
}

function mapView(ds){
 const f=primary;
 const keys=`<div class="chartkeys">${series.map((s,i)=>btn('apply:'+s.id,dot(s.color)+esc(s.name),'','','title="作为主函数"')).join('')}</div>`;
 const scoreMetric=f.id==='good'||f.id==='mood';
 let legend=`<div class="legend small spread"><span class="inline">${cfg.view==='month'?`<i class="linekey"></i>占用 · ${clock(cfg.lo)}–${clock(cfg.hi)}`:'颜色按全年数值映射'}</span><span class="inline">${value(scoreMetric?0:f.min,f.unit,true)}<span class="scale">${[0,.26,.46,.66,.84,1].map(t=>`<i style="background:${tint(f.color,t,.063)}"></i>`).join('')}</span>${value(scoreMetric?(f.id==='good'?100:10):f.max,f.unit,true)}</span></div>`;
 const stats=`<div class="statsline"><span>最低 <b>${value(f.min,f.unit)}</b></span><span>平均 <b>${value(f.avg,f.unit)}</b></span><span>最高 <b>${value(f.max,f.unit)}</b></span></div>`;
 const graph=`<div class="chartbox" id="plot"><div class="tip"></div></div>`;
 if(cfg.view==='curve')return keys+stats+graph+`<p class="small">${!sharedUnits()?'不同单位按比例显示。心情按 0–10 分，美好得分按 0–100 分，其余按本月范围缩放。':'横轴为日期，纵轴为函数值。相同单位的曲线共用刻度。'}点击曲线查看当天。</p>`;
 if(cfg.view==='surface')return `<div class="spread wrap"><span class="small">全年主函数 · 横向为日期，纵深为月份</span>${btn('reset3d','复位','refresh','text')}</div><div class="chartbox"><canvas id="terrain" aria-label="全年三维柱面，拖动旋转，点击选日"></canvas><div class="tip"></div></div>${legend}<p class="small">拖动旋转，点柱子选日。柱高按全年极差缩放，空位为当月没有的日期。${series.length>1?'附加图层在曲线中对比。':''}</p>`;
 if(cfg.view==='year')return `<div class="ygrid">${Array.from({length:12},(_,j)=>{
  const month=model.months[ym(sel.y,j+1)];
  return `<div><h3>${btn('jump:'+month[0].iso,j+1+' 月 '+icon('right',12),'','')}</h3><div class="mini">${DOW.map(n=>'<span>'+n+'</span>').join('')}${'<i></i>'.repeat(month[0].dow-1)}${month.map(q=>dayButton(q,q.v.doy-1,true)).join('')}</div></div>`
 }).join('')}</div>${legend}${series.length>1?keys+graph:''}`;
 const offset=ds[0].dow-1,ct=Math.ceil((offset+ds.length)/7)*7;
 const cells=Array.from({length:ct},(_,j)=>{
  const i=j-offset,q=ds[i];
  if(q)return dayButton(q,i);
  const t=dayISO(ds[0].n+i);return btn('jump:'+t,`<span class="num" style="text-align:left">${Number(t.slice(-2))}</span>`,'','cell out',model.byISO[t]?'':'disabled')
 }).join('');
 return `<div class="week">${DOW.map(n=>`<span>周${n}</span>`).join('')}</div><div class="grid7">${cells}</div>${legend}
 <div class="divider trend"><div class="spread wrap">${series.length===1?`<h3>本月走势</h3><div class="row small"><span>日均 <b>${value(f.avg,f.unit)}</b></span><span class="hide-xxs">最高 <b>${value(f.max,f.unit)}</b></span>${btn('mode:curve','展开 '+icon('up',13),'','text')}</div>`:keys+btn('mode:curve','展开 '+icon('up',13),'','text')}</div>${graph}</div>`
}
function dayButton(q,i,mini=false){
 const s=primary,v=s.vals[i],selected=q===sel,isToday=q.iso===nowISO(),val=value(v,s.unit,true);
 let txt=mini?q.d:`<span class="spread"><span class="num">${q.d}</span><span class="row">${q.adj?`<span class="mark">${q.adj===1?'班':'休'}</span>`:''}${isToday?'<span class="today">今</span>':''}</span></span><span class="spread"><span class="mix">${series.slice(1).map(k=>`<i style="--color:${k.color};height:${Math.round(k.ratio(k.vals[i])*9)+1}px"></i>`).join('')}</span><span class="val clamp">${val}</span></span>${strip(q.inside,cfg.lo,cfg.hi)}`;
 const title=esc(q.iso+' · '+series.map(k=>k.name+' '+value(k.vals[i],k.unit)).join(' / '));
 return `<button data-a="jump:${q.iso}" ${shade(s,i)} title="${title}" aria-label="${title}" aria-pressed="${selected}" class="${mini?'':'cell '}${s.ratio(v)>.77?'dark ':''}${selected?'sel':''}">${txt}</button>`
}

function eventList(ev,all=false){
 return ev.length?ev.map(e=>`<div class="event">${dot(SOURCE[e.k][2])}<span>${SOURCE[e.k][0]} ${e.kind===2?'<small>标为空闲</small>':''}</span><span class="time">${e.kind===1?'全天':spanText([e.a,e.b])}</span></div>`).join(''):`<p class="small">${all?'当天没有记录':'当前时段内没有占用记录'}</p>`
}
function details(){
 const d=sel,f=primary,v=d.v,i=isAnnual()?v.doy-1:d.d-1;
 const relevant=d.ev.filter(e=>e.block&&e.a<cfg.hi&&e.b>cfg.lo);
 const vis=relevant.slice(0,3);
 const metric=f.vals[i], show=value(metric,'');
 const at=t=>t%60===0?pad(t/60):clock(t);
 const pay=f.expr.includes('paid')||f.id==='meal';
 return `<section id="day-detail" class="panel detail">
 <div class="spread"><div class="row"><h2>${md(d)}</h2><span class="muted">${wdText(d)}</span></div>${d.iso===nowISO()?'<span class="badge">今天</span>':d.adj?'<span class="badge">'+(d.adj===1?'调班':'休假')+'</span>':ib('details','up','当天详情')}</div>
 <div class="metric"><div class="grow"><span class="small">${esc(f.name)}</span><div class="big" style="font-size:${show.length>6?'24px':show.length>4?'32px':''}">${show}<small>${esc(f.unit)}</small></div></div><div class="stats muted"><div>${f.id==='busy'?'空闲 '+value(v.free,'h'):'占用 '+value(v.busy,'h')}</div><div>${d.ev.length} 条记录</div></div></div>
 ${strip(d.inside,cfg.lo,cfg.hi,'已占用 '+d.inside.map(spanText).join('、'))}
 <div class="timecap">${[0,1,2,3].map(i=>'<span>'+at(Math.floor(cfg.lo+(cfg.hi-cfg.lo)*i/3))+'</span>').join('')}</div>
 <div class="avail">${icon('clock',16)}最长空档<b>${spanText(d.best)}</b></div>
 ${taskLine(d)}
 ${pay?`<p class="note">计补预估 · ${v.paid_mtd} 天 × ${cfg.rate} 元<br>${btn('details','修正当天计补','edit','text')}</p>`:
 `<div class="spread"><h3>日程占用</h3><span class="small">重叠只计一次</span></div><div class="evlist">${eventList(vis)}${relevant.length>3?`<small>另有 ${relevant.length-3} 条占用</small>`:''}${v.allday?`<p class="small">另有 ${v.allday} 条全天标记，未扣时</p>`:''}</div>`}
 ${series.length>1?`<div class="chips" style="margin:10px 0">${series.slice(1).map(s=>`<span class="chip">${dot(s.color)}${esc(s.name)} ${value(s.vals[i],s.unit)}</span>`).join('')}</div>`:''}
 <div class="divider linkrow spread">${btn('details','全部 '+d.ev.length+' 条记录 '+icon('right',13),'','text')}${btn('find','找连续空档 '+icon('more',14),'','text')}</div>
 </section>`
}
function dailyCard(){
 const a=art(sel);
 return `<section class="panel daily"><div class="spread"><span class="inline small"><span class="star">${icon('spark',17)}</span>每日函数</span><span class="small">${pad(sel.m)} / ${pad(sel.d)}</span></div><canvas id="wave" aria-label="${a.name}参数曲线"></canvas><div class="spread"><h3>${a.name}</h3>${btn('apply:'+a.id,'试用 '+icon('up',13),'','')}</div><code class="clamp">${esc(a.expr)}</code></section>`
}
function canvasArea(c){
 const {width:w,height:h}=c.getBoundingClientRect(),r=Math.min(3,window.devicePixelRatio||1);
 c.width=Math.round(w*r);c.height=Math.round(h*r);
 const ctx=c.getContext('2d');ctx.scale(r,r);return {ctx,w,h}
}
function wave(){
 const c=$('#wave');if(!c)return;
 const {ctx,w,h}=canvasArea(c),fn=Formula.compile(art(sel).expr);
 let lines=[],max=.1;
 for(let j=0;j<35;j++){
  const path=[];
  for(let i=0;i<=220;i++){
   const u=i/220,t=sel.v.t-14+28*u+(j/34-.5)*5.2;
   const v=fn({...sel.v,t})*.75+(j/34-.5)*.83;
   path.push(v);max=Math.max(max,Math.abs(v))
  }
  lines.push(path)
 }
 const g=ctx.createLinearGradient(0,0,w,0);
 ['#8182fe','#c4a6ff','#e9d6ff','#9acbff','#83ffdd'].forEach((clr,i)=>g.addColorStop(i/4,clr));
 lines.forEach((line,j)=>{
  ctx.globalAlpha=.28+.6*Math.pow(j/34,2);ctx.strokeStyle=g;ctx.lineWidth=j===34?1.5:.75;
  ctx.beginPath();line.forEach((v,i)=>ctx.lineTo(w*i/220,h*(.5-.44*v/max)));ctx.stroke()
 })
}
function trace(points){
 let s='';for(let i=0;i<points.length;i++){
  const pt=points[i];if(!pt)continue;
  const prev=points[i-1];if(!prev)s+=`M${pt}`;
  else{const mid=(prev[0]+pt[0])/2;s+=`C${mid},${prev[1]} ${mid},${pt[1]} ${pt}`}
 }
 return s
}
function spark(s){
 const points=s.vals.map((x,i)=>x===null?null:[(i/(s.vals.length-1)*300).toFixed(2)*1,+(55-48*s.ratio(x)).toFixed(1)]);
 return `<svg viewBox="0 0 300 60" class="spark" preserveAspectRatio="none"><path d="M0 55H300M0 30H300M0 5H300" stroke="#edecf3" stroke-dasharray="3 4"/><path d="${trace(points)}" stroke="${s.color}" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/></svg>`
}
function showTip(el,x,txt){
 const t=el.querySelector('.tip');t.innerHTML=txt;t.style.display='block';t.style.left=clamp(x-t.offsetWidth/2,0,el.clientWidth-t.offsetWidth)+'px'
}
const sharedUnits=()=>series.length===1 || (primary.unit && series.every(s=>s.unit===primary.unit));
function plot(){
 const el=$('#plot');if(!el)return;
 const ds=dates(),wide=cfg.view==='curve',f=primary,yr=cfg.view==='year',n=ds.length,idx=ds.indexOf(sel);
 const w=el.clientWidth,h=wide?(w<500?300:432):88,l=wide?48:10,r=w-12,b=h-20,top=8;
 const same=sharedUnits(),low=Math.min(...series.map(s=>s.min)),high=Math.max(...series.map(s=>s.max));
 const single=series.length===1&&['good','mood'].includes(f.id);
 const floor=single?0:low===high?low-1:low, ceiling=single?(f.id==='good'?100:10):low===high?high+1:high;
 const X=i=>l+(r-l)*i/(n-1),Y=(s,i)=>b-(b-top)*(same?(s.vals[i]-floor)/(ceiling-floor):s.ratio(s.vals[i]));
 let svg=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${f.color}" stop-opacity=".21"/><stop offset="1" stop-color="${f.color}" stop-opacity=".018"/></linearGradient></defs>`;
 const ticks=wide?4:2;
 for(let j=0;j<=ticks;j++){
  const y=b-(b-top)*j/ticks;
  svg+=`<path d="M${l} ${y}H${r}" stroke="#e8e8f1" stroke-dasharray="3 4"/>`;
  if(wide)svg+=`<text x="${l-9}" y="${y+4}" font-size="10" text-anchor="end" fill="#777e92">${!same?j*25+'%':value(floor+(ceiling-floor)*j/ticks,'',true)}</text>`
 }
 const step=w<480?7:5;
 ds.forEach((d,i)=>{
  if(yr?(d.d===1&&(w>470||d.m%2)):(i===0||i===n-1||(d.d%step===0&&n-1-i>step/2)))svg+=`<text x="${X(i)}" y="${h-3}" font-size="10.5" text-anchor="middle" fill="#85899e">${yr?d.m+'月':pad(d.d)}</text>`
 });
 series.forEach((s,k)=>{
  const p=trace(ds.map((_,i)=>s.vals[i]===null?null:[+X(i).toFixed(1),+Y(s,i).toFixed(2)]));
  if(!k&&p&&!s.missing)svg+=`<path fill="url(#wash)" d="${p} L${r} ${b}H${l}Z"/>`;
  svg+=`<path stroke="${s.color}" fill="none" stroke-width="${k?1.8:2.2}" stroke-linejoin="round" d="${p}"/>`;
  if(wide||!yr)svg+=ds.map((d,i)=>s.vals[i]!==null?`<circle cx="${X(i)}" cy="${Y(s,i)}" r="${wide?3:1.7}" fill="${s.color}"/>`:'').join('')
 });
 svg+=`<path d="M${X(idx)} 4V${b}" stroke="${f.color}" stroke-dasharray="3 3"/>`;
 for(const s of series)if(s.vals[idx]!==null)svg+=`<circle cx="${X(idx)}" cy="${Y(s,idx)}" r="5" stroke="white" stroke-width="2" fill="${s.color}"/>`;
 el.querySelector('svg')?.remove();el.insertAdjacentHTML('afterbegin',svg+'</svg>');
 const index=e=>clamp(Math.round((e.clientX-el.getBoundingClientRect().left-l)/(r-l)*(n-1)),0,n-1);
 el.onpointermove=e=>{const i=index(e);showTip(el,X(i),md(ds[i])+' · '+wdText(ds[i])+'<br>'+series.map(s=>esc(s.name)+' '+value(s.vals[i],s.unit)).join('<br>'))};
 el.onpointerleave=()=>el.querySelector('.tip').style.display='none';
 el.onclick=e=>selectDay(ds[index(e)].iso,false)
}
let yaw=-.43,pitch=.74;
function terrain(){
 const c=$('#terrain');if(!c)return;
 const el=c.parentNode,ds=dates(),f=primary;
 const {w,h,ctx}=canvasArea(c);let targets=[];
 function paint(){
  ctx.clearRect(0,0,w,h);targets=[];
  const C=Math.cos(yaw),S=Math.sin(yaw),P=Math.sin(pitch),Q=Math.cos(pitch),k=Math.min((w-46)/(Math.abs(C)*32+Math.abs(S)*20),(h-66)/((Math.abs(S)*32+Math.abs(C)*20)*P+10*Q));
  const proj=(x,z,y)=>[w/2+k*(x*C-z*S),h/2+k*((z*C+x*S)*P+(4.6-y)*Q)];
  function face(coords,color,line='#ffffff55'){
   ctx.beginPath();coords.forEach(q=>ctx.lineTo(...proj(...q)));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=.5;ctx.stroke()
  }
  face([[-16,-10,0],[16,-10,0],[16,10,0],[-16,10,0]],'#f5f6fb','#dadeec');
  const ordered=ds.map((d,i)=>({x:d.d-16,z:(d.m-6.5)*1.6,d,i})).sort((a,b)=>(a.x-b.x)*S+(a.z-b.z)*C);
  for(const {d,x,z,i} of ordered){
   if(f.vals[i]===null)continue;
   const t=f.ratio(f.vals[i]),a=.45,b=.71,u=(.32+t*9),color=d===sel?'#e47f30':f.color,
    x1=x+(S>0?a:-a),z1=z+(C>0?b:-b);
   face([[x1,z-b,0],[x1,z+b,0],[x1,z+b,u],[x1,z-b,u]],tint(color,.43+.57*t));
   face([[x-a,z1,0],[x+a,z1,0],[x+a,z1,u],[x-a,z1,u]],tint(color,.3+.62*t));
   face([[x-a,z-b,u],[x-a,z+b,u],[x+a,z+b,u],[x+a,z-b,u]],tint(color,.17+.66*t));
   const [cx,cy]=proj(x,z,u);targets.push({cx,cy,i,end:proj(x,z,0)[1]});
  }
  ctx.fillStyle='#787994';ctx.font='10px -apple-system,sans-serif';ctx.textAlign='center';
  for(let m=1;m<=12;m+=2)ctx.fillText(m+'月',...proj(S>0?17:-17,(m-6.5)*1.6,0));
  for(let j=1;j<=31;j+=5)ctx.fillText(j+'日',...proj(j-16,C>0?11:-11,0));
 }
 paint();let drag=null;
 const locate=e=>{
  const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  return targets.slice().reverse().find(t=>Math.abs(t.cx-x)<Math.max(w/76,6)&&y>t.cy-5&&y<t.end+5)
 };
 c.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];c.setPointerCapture(e.pointerId);el.querySelector('.tip').style.display='none'};
 c.onpointermove=e=>{
  if(drag){yaw=drag[2]+(e.clientX-drag[0])/130;pitch=clamp(drag[3]+(e.clientY-drag[1])/160,.25,1.36);paint();return}
  const a=locate(e);if(a)showTip(el,a.cx,md(ds[a.i])+' · '+value(f.vals[a.i],f.unit));else c.onpointerleave()
 };
 c.onpointerleave=()=>el.querySelector('.tip').style.display='none';
 c.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){const a=locate(e);if(a)selectDay(ds[a.i].iso,false)}drag=null};
 c.onpointercancel=()=>drag=null
}
function draw(){wave();plot();terrain()}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(draw,100)});
function show(title,body,foot='',wide=false){
 const m=$('#modal');m.className=wide?'wide':'';
 make(m,`<div class="spread dhead"><h2>${title}</h2>${ib('close','x','关闭')}</div><div class="dbody stack">${body}</div>`+(foot?`<div class="dfoot spread">${foot}</div>`:''));
 if(!m.open)m.showModal();m.scrollTop=0
}
const closeModal=()=>$('#modal').close();
function selectDay(iso,change=true){
 if(!model.byISO[iso])return flash('超出当前日历范围');
 picked=iso;sel=model.byISO[iso];
 if(change&&isAnnual())cfg.view='month';
 page='home';save();closeModal();render();
 if(window.innerWidth<=820)showDay()
}
function apply(id){
 taskUrl();
 if(!lookup(id))return;
 cfg.extras=cfg.extras.map(x=>x===id?cfg.active:x).filter(x=>x!==id);
 cfg.active=id;page='home';save();closeModal();render();window.scrollTo(0,0)
}
function showDay(){
 const d=sel,i=isAnnual()?d.v.doy-1:d.d-1;
 show(md(d)+' · '+wdText(d),`<div class="chips">${series.map(s=>`<span class="chip">${dot(s.color)}${esc(s.name)}　${value(s.vals[i],s.unit)}</span>`).join('')}</div>
 <div class="note"><strong>${clock(cfg.lo)}–${clock(cfg.hi)}</strong>　占用 ${hour(d.v.busy)} · 可用 ${hour(d.v.free)}<br>重叠已合并。全天事项仅标注，${cfg.soft?'已计入':'未计入'}标为空闲的时段。</div>
 <div><h3>可用时段</h3><div class="chips" style="margin-top:9px">${d.gaps.map(p=>`<span class="pill">${spanText(p)} · ${hour((p[1]-p[0])/60)}</span>`).join('')||'无符合时段'}</div></div>
 ${taskLine(d)}<div><h3>当天记录 · ${d.ev.length} 条</h3>${eventList(d.ev,true)}</div>
 ${d.n<=today()?btn('rOpen:'+d.iso,'记录这一天的感受','spark','button soft'):''}
 <div class="section stack"><div class="spread"><h3>计补日修正</h3><span class="small">本月截至当天预估 ${d.v.paid_mtd*cfg.rate} 元</span></div>
 <div class="tabs">${[['auto',d.v.shift?'自动 · 计补':'自动 · 不计'],['1','计补'],['0','不计']].map(([k,t])=>btn('pay:'+k,t,'',String(cfg.pay[d.iso]??'auto')===k?'active':'')).join('')}</div>
 <p class="sub">默认按工作日历里有占用的日期估算，每天 ${cfg.rate} 元。修正仅保存在本机，实际计补请以确认记录为准。</p></div>
 <details><summary>代入当天数值</summary><div class="chips">${Object.entries(d.v).map(([n,v])=>`<span class="chip mono" title="${variables[n]}">${n} = ${desc(v,4)}</span>`).join('')}</div></details>`,
 btn('prevDay','前一天','left','button',d.n<=model.start?'disabled':'')+btn('close','完成','','button primary')+btn('nextDay','后一天 '+icon('right'),'','button',d.n>=model.last?'disabled':'')) 
}
function source(){
 const counts=Object.entries(data.rows),n=sum(counts.map(([k,v])=>v.length)),active=sum(counts.filter(([k])=>!cfg.off.includes(k)).map(([k,v])=>v.length));
 show('日程来源',`<div class="note"><strong>${imported?'本地快照 · '+data.stamp:'示例日程 · 由浏览器生成'}</strong><br>${data.start} 年 1 月至 ${data.last} 年 12 月 · 共 ${n.toLocaleString()} 条，已启用 ${active.toLocaleString()} 条。${imported?'本页临时使用，重新加载后恢复示例。':'所有安排均为虚构。可以关掉工作或运动，看看空档有什么变化。'}</div>
 <div>${imported?btn('demo','返回示例日程','refresh','button soft'):`<input type="file" id="localFile" accept=".html,.htm" hidden>${btn('openLocal','打开本地快照','cal','button soft')}<p id="fileError" class="warn" role="status"></p>`}
 <p class="sub" style="margin-top:7px">${imported?'本地模式的日程、计补修正和新建函数仅在本次查看时有效。':'可选用函数日历离线版的 HTML 快照。只提取日程时段与提醒汇总等计算数据，不执行文件中的代码，不上传文件。'}</p></div>
 <div><div class="spread"><h3>参与计算的日历</h3>${btn('allSources','全部启用','','text')}</div><div class="sources">${counts.sort((a,b)=>b[1].length-a[1].length).map(([k,rows])=>`<label class="check"><input type="checkbox" value="${k}" ${cfg.off.includes(k)?'':'checked'}>${dot(SOURCE[k][2])}${SOURCE[k][0]} · ${SOURCE[k][1]} <span class="small">${rows.length} 条</span></label>`).join('')}</div></div>
 <div class="section stack">${checkbox('soft','把“显示为空闲”的定时记录也当作占用',cfg.soft)}
 <p class="sub">跨日时段按上海时间拆分，重叠只计一次。全天事项仅作标记。${imported?'调班提示以快照中的标记为准。':'参考工作日按周一至周五计算，示例不含法定假期和调休。'}</p>
 <p class="sub">${stored?'自定义公式和设置仅保存在当前浏览器。':'当前设置只在本次查看时有效。'}</p></div>`,btn('settings','计算设置','gear','text')+btn('setSources','应用选择','','button primary'))
 bindInput()
}
function settings(){
 show('计算设置',`<div class="stack"><div class="ec">${field('观察开始',`<input id="lo" type="time" value="${clock(cfg.lo)}">`)}${field('观察结束',`<input id="hi" type="time" value="${clock(cfg.hi)}">`)}</div>
 <p class="sub">可用时间、日程占用、最长空档及格子下方的横线均按此时段计算。工作、睡眠按全天计算，晚间固定为 18–23 点。</p>
 ${field('时间原点 · t = 0',`<input id="anchor" type="date" value="${cfg.anchor}">`)}
 ${field('每个计补日的金额（元）',`<input id="rate" type="number" min="0" max="100000" value="${cfg.rate}">`)}
 ${slider(cfg.p)}
 <div class="note">每个有工作时段的日期默认计补一次。在日期明细中可以按实际情况修正。切换日历来源会影响自动估算。</div>
 <p id="err" class="error"></p></div>`,btn('source','管理日历','cal','text')+btn('saveSettings','保存设置','','button primary'));
 bindSlider()
}
function slider(p){return `<label class="field"><span class="spread">全局参数 p <b class="violet" id="pv">${p}</b></span><input id="param" type="range" min="1" max="90" step="1" value="${p}"></label>`}
function bindSlider(fn){$('#param').oninput=()=>{$('#pv').textContent=$('#param').value;fn?.()}}
function saveSettings(){
 const lo=mins($('#lo').value),hi=mins($('#hi').value),anchor=$('#anchor').value,rate=Number($('#rate').value);
 if(!$('#lo').value||!$('#hi').value||lo>=hi||!anchor||!Number.isFinite(numDay(anchor))||!$('#rate').value||rate<0||rate>100000)return $('#err').textContent='请检查日期和金额，结束时间须晚于开始时间。';
 Object.assign(cfg,{lo,hi,anchor,rate,p:+$('#param').value});closeModal();rebuild();render();flash('计算设置已更新')
}
function picker(layers=false){
 const all=[...presets,...cfg.mine,art(sel)];if(!all.find(f=>f.id===cfg.active))all.unshift(primary);
 for(const k of cfg.extras)if(!all.find(f=>f.id===k)&&lookup(k))all.push(lookup(k));
 const list=all.map(f=>{
  const chosen=f.id===cfg.active;
  const text=`${dot(f.color)}<span class="grow clamp">${esc(f.name)}</span><code class="small clamp" style="max-width:44%">${esc(f.expr)}</code>`;
  return layers?`<label class="item ${chosen?'active':''}">${text}<input type="checkbox" value="${f.id}" ${chosen?'checked disabled':cfg.extras.includes(f.id)?'checked':''}></label>`:btn('apply:'+f.id,text+(chosen?icon('ok',15):''),'','item '+(chosen?'active':''))
 }).join('');
 show(layers?'对比图层':'选择主函数',(layers?'<p class="sub">选取最多 3 个附加函数。格子左下的小柱按各自范围缩放，曲线在单位相同时共用刻度。点日期可看原值。3D 只显示主函数。</p>':'')+`<div id="choices">${list}</div><p id="err" class="error"></p>`,btn('edit:new','新建函数','plus','text')+(layers?btn('setLayers','应用图层','','button primary'):btn('library','进入函数库 '+icon('right',14),'','button')))
}
function guide(){
 show('使用说明',`<div class="note">点日期查看当天数据，点主函数名称切换算法，点公式编辑，使用「图层」同时比较最多四条曲线。</div>
 <div><h3>从日历到数字</h3><p class="sub">每一天都会独立代入公式。h 代表小时，例如 1.5 h 是 1 小时 30 分。月历按当月最小值和最大值映射颜色，全年视图按年映射。单色代表数值相同。横线表示观察时段内实际登记的占用。示例中的日程均为虚构。</p></div>
 <div><h3>找时间</h3><p class="sub">可以筛一段连续空档，也可以按排班试算连休。今天只搜索此刻之后，连休从明天开始。没有登记不代表一定有空，安排前请核对全天事项和实际出勤。</p></div>
 <div><h3>本地公式</h3><p class="sub">例如 <code>weekend && gap >= 4</code> 会标出有四小时连续空档的周末。参数 p 和起点在计算设置里可调。函数库也支持几种中文规则模板，全部在本机转换，不使用联网模型。</p></div>
 ${reference()}<div class="note">${stored?'示例模式下，自定义函数和设置保存在当前浏览器。':'当前只在本次会话中保存设置。'} 日历只读，规则不会添加提醒或更改日程。</div>`,btn('close','知道了','','button primary'))
}
function reference(insert=false){
 return `<details><summary>所有变量与运算符${insert?' · 点击插入':''}</summary><div class="ec">${Object.entries(variables).map(([k,label])=>`<div class="small">${insert?btn('insert:'+k,k,'','tag mono'):'<code>'+k+'</code>'}　${label}</div>`).join('')}</div><p class="note" style="margin-top:12px">支持 + − * / % ^ 和括号，判断使用 == != &lt; &gt; &lt;= &gt;= && || !，条件成立为 1。函数包括 sin、cos（弧度）、abs、sqrt、log、exp、floor、ceil、round、min、max 和 if(条件, 成立值, 其他值)。用半角符号，乘法请写 *。</p></details>`
}


let draft=null,draftColor='',resultLimit=12,findMode='slot';
const examples=['周末空闲至少6小时','每3个排班日','每3天一次，跳过周日','晚上连续3小时','连续4天，最多请1天假'];
function libraryPage(){
 const month=currentMonth();
 const cards=[...cfg.mine,...presets,art(sel)].map(f=>{
  const s=compute(f,month),mine=cfg.mine.some(q=>q.id===f.id);
  return `<article class="fncard panel"><div class="spread"><h3 class="inline clamp">${dot(f.color)}${esc(f.name)}</h3><span class="small">${mine?'自定义':f.id===art(sel).id?'每日函数':f.unit?esc(f.unit):'函数'}</span></div>
  <code style="color:${f.color}" title="${esc(f.expr)}">${esc(f.expr)}</code>${spark(s)}<p class="sub">${esc(f.desc||('本月范围　'+value(s.min,'')+' 至 '+value(s.max,'')))}</p>
  <div class="spread tn"><div class="row">${btn('edit:'+f.id,mine?'编辑':'基于它修改','edit','text')}${mine?btn('delete:'+f.id,'删除','','text') :''}</div>${btn('apply:'+f.id,f.id===cfg.active?'当前函数':'应用 '+icon('right',13),'',f.id===cfg.active?'button soft':'button')}</div></article>`
 }).join('');
 make($('#main'),`<div class="toolbar spread"><div class="row"><h1>函数库</h1><span class="small hide-xs">预览 · ${sel.y} 年 ${sel.m} 月</span></div>${btn('edit:new','新建函数','plus','button primary')}</div>
 <section class="panel prompt stack"><div class="spread"><h3 class="inline">${icon('spark',16)}用中文写规则</h3><span class="small">本机模板匹配 · 无需联网</span></div>
 <div class="row"><input id="prompt" maxlength="100" placeholder="例如，周末连续空闲至少 6 小时" aria-label="中文规则">${btn('parse','转换 '+icon('more',14),'','button soft')}</div>
 <div class="chips">${examples.map((s,i)=>btn('example:'+i,s,'','tag')).join('')}</div><div id="promptError" class="warn" hidden></div></section>
 <div class="gallery">${cards}</div><footer class="small">图形采用当前月份数据，各自缩放。数学样例只用于演示。</footer>`);
 $('#prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)parsePrompt()}
}
function parsePrompt(){
 const raw=$('#prompt').value.trim(),s=raw.replace(/[\s，,。]/g,'');
 let draftText,match;
 const issue=text=>{const n=$('#promptError');n.hidden=false;n.textContent=text};
 if((match=s.match(/^(周末|工作日|每天)?(连续空闲|空闲|最长空档|可用)(?:至少|不低于|大于等于|>=)?(\d+(?:\.\d+)?)小时$/))){
  if(+match[3]>24)return issue('小时数请设在 0 到 24 之间。');
  draftText=(match[1]==='周末'?'weekend && ':match[1]==='工作日'?'wd && ':'')+(['连续空闲','最长空档'].includes(match[2])?'gap':'free')+' >= '+match[3]
 }else if((match=s.match(/^每(?:隔)?(\d+)个?(排班日|工作日|天)(?:一次)?(跳过周日|周日跳过|跳过周末)?$/))){
  const n=+match[1];if(n<1||n>9999||s.includes('每隔'))return issue('为避免歧义，请写“每 3 天一次”或“每 3 个排班日”。');
  draftText=(match[2]==='天'?'t % '+n+' == 0':match[2]==='工作日'?'wd && wd_no % '+n+' == 0':'shift && shift_no % '+n+' == 0')+
    (!match[3]?'':match[3].includes('周日')?' && dow != 7':' && !weekend')
 }else if((match=s.match(/^(?:晚上|晚间)(?:连续|连续空闲|空闲)(\d+(?:\.\d+)?)小时$/))){
  const len=+match[1]*60;if(len<1||len>300||!Number.isInteger(len))return issue('晚间按 18–23 点计算，请输入 1 分钟到 5 小时。');
  findMode='slot';Object.assign(queries.slot,{first:today(),range:30,lo:1080,hi:1380,len,which:'all',expr:''});navigate('find');return
 }else if((match=s.match(/^(?:连续|连休)(\d+)天(?:最多)?请(?:假)?(\d+)天(?:假)?$/))){
  const len=+match[1],leave=+match[2];
  if(len<2||len>30||leave>=len)return issue('连休限定 2–30 天，请假天数要少于连休天数。');
  findMode='break';Object.assign(queries.break,{first:today()+1,len,leave,range:90,clean:true,basis:'shift',lo:480,hi:1380});navigate('find');return
 }else return issue('暂时只识别上面几种句式。可替换数字、周末或工作日，也可以点“新建函数”直接写公式。');
 edit('new',{name:raw.slice(0,20),expr:draftText,unit:'',color:colors[0]})
}
function edit(id,custom){
 const old=lookup(id),editable=cfg.mine.some(f=>f.id===id);
 draft=custom||old||{name:'我的函数',expr:'free * (1 + 0.2*sin(2*pi*t/p))',unit:'',color:colors[0]};
 draft={...draft,id:editable?id:null};
 draftColor=draft.color;
 show(editable?'编辑函数':old?'基于「'+esc(old.name)+'」新建':'新建函数',
 `<div class="ec" style="grid-template-columns:2fr 1fr">${field('函数名称',`<input id="fname" value="${esc(draft.name)}" maxlength="20">`)}${field('单位（可选）',`<input id="unit" maxlength="4" value="${esc(draft.unit)}" placeholder="h、元、次">`)}</div>
 <div class="field"><label for="expr">每日公式</label><textarea rows="2" spellcheck="false" class="mono" id="expr" maxlength="300">${esc(draft.expr)}</textarea>
 <div class="chips">${['free','busy','gap','done','added','pending','overdue','work','paid_mtd','weekend','p','t','sin(','if('].map(k=>btn('insert:'+k,k,'','tag mono',`title="${variables[k]||k}"`)).join('')}</div></div>
 <div class="row"><label>图层颜色</label>${Array.from(new Set([...colors,draft.color])).map(c=>btn('color:'+c,'','','color'+(c===draft.color?' active':''),`style="background:${c};--c:${c}" aria-label="颜色 ${c}"`)).join('')}</div>
 ${slider(cfg.p)}
 <div id="preview" aria-live="polite"></div>
 <p class="sub">t 从 ${cfg.anchor} 起算，排班日与工作日从 ${data.start} 年 1 月起累计。保存 p 会更新所有用到它的函数。条件为真记 1，为假记 0。</p>${reference(true)}`,
 btn('close','取消')+btn('formulaSave','保存并应用','ok','button primary'),true);
 $('#expr').oninput=preview;$('#unit').oninput=preview;bindSlider(preview);preview();
}
function insertVar(v){
 const el=$('#expr');el.setRangeText(v,el.selectionStart,el.selectionEnd,'end');el.focus();preview()
}
function setColor(c){
 draftColor=c;$$('.color').forEach(el=>el.classList.toggle('active',el.dataset.a==='color:'+c));preview()
}
function preview(){
 const el=$('#preview'),out=$('#modal [data-a="formulaSave"]');
 try{
  const p=+$('#param').value,s=compute({expr:$('#expr').value.trim(),color:draftColor,unit:$('#unit').value},currentMonth().map(d=>({v:{...d.v,p}})),true);
  el.innerHTML=`<div class="spread small"><span>${sel.m} 月预览</span><span>${md(sel)}　<b>${value(s.vals[sel.d-1],s.unit)}</b></span></div>${spark(s)}`;
  out.disabled=false;return true
 }catch(e){el.innerHTML=`<div class="note warn">${esc(e.message)}</div>`;out.disabled=true;return false}
}
function saveFormula(){
 if(!preview())return;
 const name=$('#fname').value.trim();
 if(!name){$('#fname').focus();return}
 const id=draft.id||'my'+Date.now(),expr=$('#expr').value.trim(),unit=$('#unit').value.trim();
 const fn={id,name,expr,unit,color:draftColor},p=+$('#param').value;
 try{compute(fn,model.days.map(d=>({v:{...d.v,p}})),true)}catch(e){$('#preview').innerHTML='<div class="note warn">'+esc(e.message)+'</div>';return}
 cfg.mine=[fn,...cfg.mine.filter(f=>f.id!==id)];cfg.p=p;
 rebuild();apply(id);flash(stored?'已保存并应用':'已应用，关闭页面后需要重新输入')
}
function removeFormula(id){
 const f=cfg.mine.find(q=>q.id===id);if(!f)return;
 if(!$('#modal').open)return show('删除函数',`<p>移除「${esc(f.name)}」？此操作无法撤销。</p>`,btn('close','取消')+btn('delete:'+id,'确认删除','','button primary'));
 cfg.mine=cfg.mine.filter(q=>q.id!==id);cfg.extras=cfg.extras.filter(k=>k!==id);if(id===cfg.active)cfg.active='free';cfg.extras=cfg.extras.filter(k=>k!==cfg.active);save();closeModal();render()
}

const queries={
 slot:{mode:'slot',lo:1080,hi:1380,range:30,len:180,which:'all',expr:''},
 break:{mode:'break',lo:480,hi:1380,range:90,len:4,leave:1,basis:'shift',clean:true}
};
function findPage(){
 const q=queries[findMode],vac=findMode==='break',first=today()+(vac?1:0);
 const cannot=first>model.last;
 const times=`<div class="ec">${field('开始时间',`<input type="time" id="from" value="${clock(q.lo)}">`)}${field('结束时间',`<input type="time" id="to" value="${clock(q.hi)}">`)}</div>`;
 const tab=`<div class="tabs">${btn('qtab:slot','连续空档','clock',vac?'':'active')+btn('qtab:break','连休计划','cal',vac?'active':'')}</div>`;
 const period=`<div class="ec">${field('从哪天起',`<input type="date" id="qdate" min="${dayISO(first)}" max="${dayISO(model.last)}" value="${dayISO(Math.max(q.first||first,first))}">`)}${field('搜索天数',`<select id="range">${opts([7,14,30,60,90,180,365].map(x=>[x,x+' 天']),q.range)}</select>`)}</div>`;
 const choices=vac?
 `<div class="ec">${field('连续休息（天）',`<input type="number" id="len" min="2" max="30" value="${q.len}">`)}${field('最多请假（天）',`<input type="number" id="leave" min="0" max="29" value="${q.leave}">`)}</div>
 ${field('请假天数按什么估算',`<select id="basis">${opts([['shift','工作日历有占用的日期'],['wd','参考工作日']],q.basis)}</select>`)}
 ${times}
 ${checkbox('clean','排除这些时段内有其他占用的组合',q.clean)}
 <p class="sub">从明天起搜索。搜索时段只用于检查非工作占用。按整日估假，不核算余额，全天标记单独提示。</p>`:
 `${times}<div class="ec">${field('至少连续（分钟）',`<input type="number" id="len" min="1" max="1440" value="${q.len}">`)}${field('限哪些日期',`<select id="which">${opts([['all','不限'],['wk','仅周末'],['wd','周一至五'],['off','无工作排班']],q.which)}</select>`)}</div>
 ${field('附加公式（可选）',`<input id="qexpr" class="mono" value="${esc(q.expr)}" placeholder="如 count &lt; 5" maxlength="300" spellcheck="false">`)}
 <p class="sub">今天从此刻算起。附加公式非零时保留该日，其中 free、busy、gap 按日历观察时段 ${clock(cfg.lo)}–${clock(cfg.hi)} 计算。</p>`;
 make($('#main'),`<div class="toolbar spread"><h1>找时间</h1>${btn('source','管理日历','gear','button')}</div>
 <div class="query"><div class="panel stack pad">${tab}${period}${choices}
 ${btn('query','查找日期','find','button primary')}
 </div><div class="stack"><div class="panel results pad" id="results"></div><p class="sub">按已启用的日历试算 · ${data.stamp}（上海时间）。${imported?'请核对全天事项及实际排班。':'这是虚构日程，参考工作日为周一至周五。'}</p></div></div>`)
 if(cannot){$('#results').textContent='已超出快照覆盖范围，请切回示例或打开更新的快照。';return}
 $$('.query input,.query select').forEach(el=>{el.onchange=()=>runQuery();el.onkeydown=e=>{if(e.key==='Enter')runQuery()}});
 runQuery()
}
function runQuery(more=false){
 const el=$('#results');if(!more)resultLimit=12;
 try{
  const vac=findMode==='break',d=$('#qdate').value,s=$('#from').value,t=$('#to').value;
  if(!d||!s||!t||s>=t)throw Error('请选择日期和同一天内有效的起止时间。');
  const first=numDay(d),lo=mins(s),hi=mins(t),len=+$('#len').value,range=+$('#range').value;
  if(first<today()+(vac?1:0)||first>model.last)throw Error('请选择搜索范围内的未来日期。');
  if(!Number.isInteger(len)||len<(vac?2:1)||len>(vac?Math.min(30,range):hi-lo))throw Error(vac?'连休应为 2–30 天，且不能超过搜索天数。':'连续分钟数应在 1 和所选时段总分钟数之间。');
  const q={mode:findMode,first,lo,hi,len,range};
  if(vac){
   const leave=+$('#leave').value;
   if(!$('#leave').value||!Number.isInteger(leave)||leave<0||leave>=len)throw Error('请假天数应为非负整数且小于连休天数。');
   Object.assign(q,{leave,basis:$('#basis').value,clean:$('#clean').checked});
   if(q.basis==='shift'&&!model.days.some(x=>x.n>=first&&x.n<first+range&&x.v.shift))throw Error('这段时间里没有工作排班记录，请检查日历来源或改按参考工作日估算。');
  }else Object.assign(q,{which:$('#which').value,expr:$('#qexpr').value.trim()});
  const filter=q.expr?Formula.compile(q.expr):null;
  const list=slots(model,{...q,filter},first,nowMin());queries[findMode]=q;
  const end=Math.min(first+range-1,model.last);
  const summary=`<div class="spread wrap"><h2>${list.length} ${vac?'组连休方案':'天有连续空档'}</h2><span class="small">${d} 至 ${dayISO(end)}</span></div>
  <p class="sub" style="margin-top:6px">${vac?'按预计请假天数排序 · 日期组合可重叠':'按日期排序 · 每段至少 '+len+' 分钟 · 其中 '+list.filter(q=>!q.notes).length+' 天没有全天标记'}${end<first+range-1?' · 已截到数据末日':''}</p>`;
  const rows=list.slice(0,resultLimit).map(r=>{
   const x=r.day;
   const label=vac?`${md(x)} – ${md(r.chunk.at(-1))} <span class="pill">请 ${r.costs.length} 天</span>`:r.spans.map(z=>spanText(z)).join('　');
   const desc=vac?(r.costs.length?'建议请假　'+r.costs.map(y=>y.m+'/'+y.d).join('、'):'按所选口径无需请假')+' · 其他占用 '+r.conflicts.length+' 天'
    :`${md(x)} · ${wdText(x)} · 最长 ${hour(Math.max(...r.spans.map(([a,b])=>(b-a)/60)))}`;
   const warn=[r.notes?r.notes+' 条全天标记待核':'',r.disagree?.length?'排班与参考工作日有 '+r.disagree.length+' 天不同':'',r.conflicts?.length?'其他占用 '+r.conflicts.map(q=>q.m+'/'+q.d).join('、'):''].filter(Boolean).join(' · ');
   return `<div class="res row"><div class="datetile"><small>${x.m} 月</small><strong>${pad(x.d)}</strong></div><div class="grow"><h3>${label}</h3><p class="sub" style="margin-top:5px">${desc}</p>${warn?`<p class="sub" style="color:#a16b25">${warn}</p>`:''}
   ${vac?`<div class="chips" style="margin-top:6px">${r.chunk.map(z=>btn('result:'+z.iso,z.m+'/'+z.d+(r.costs.includes(z)?' 请假':z.v.allday?' ·':''),'','tag')).join('')}</div>`:''}</div>
   ${btn('result:'+x.iso,'查看 '+icon('right',13),'','button')}</div>`
  }).join('');
  make(el,summary+(rows||`<p class="empty muted">没有符合所有条件的日期。<br>可以扩大搜索范围，或放宽时长限制。</p>`)+(list.length>resultLimit?btn('moreResults','显示更多 '+icon('down',13),'','button','style="width:100%;margin-top:16px"'):''))
 }catch(e){el.innerHTML=`<p class="note warn">${esc(e.message)}</p>`}
}

// Identify a supported offline export as text only. No imported markup is rendered.
function importData(text) {
 const record=text.match(/<script type="application\/json" id="calendar-data">([^<]+)<\/script>/);
 const invalid=()=>{throw Error('文件不是有效的函数日历快照。请选择离线版 HTML 文件。')};
 if(!record)invalid();
 let row;
 try{row=JSON.parse(record[1])}catch{invalid()}
 if(!row||typeof row!=='object')invalid();
 const {start,last,stamp,rows,flags}=row;
 if(!Number.isInteger(start)||!Number.isInteger(last)||start<1970||last>2150||last<start||last-start>3||
   typeof stamp!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(stamp)||
   !rows||typeof rows!=='object'||Array.isArray(rows)||!flags||typeof flags!=='object'||Array.isArray(flags))invalid();
 const days=numDay((last+1)+'-01-01')-numDay(start+'-01-01');
 let total=0;
 for(const [key,list] of Object.entries(rows)){
  if(!Object.hasOwn(SOURCE,key)||!Array.isArray(list))invalid();
  for(const event of list){
   if(!Array.isArray(event)||event.length!==3||!event.every(Number.isSafeInteger))invalid();
   const [s,e,k]=event;
   if(e<s||s>=days*1440||e<0||![0,1,2].includes(k))invalid();
   total+=1+Math.ceil((Math.min(e,days*1440)-Math.max(0,s))/1440);
   if(total>160000)invalid()
  }
 }
 for(const [n,mark] of Object.entries(flags)){
  if(!/^\d{1,4}$/.test(n)||+n>=days||![-1,1].includes(mark))invalid()
 }
 const reminders=row.reminders==null?null:ReminderStats.checked(row.reminders);
 if(reminders&&(reminders.start!==start+'-01-01'||reminders.rows.length!==days||reminders.current!==stamp.slice(0,10)))invalid();
 return {start,last,stamp,rows,flags,reminders}
}
function setData(snapshot){
 if(!imported)demoState=structuredClone(cfg);
 imported=!!snapshot;
 data=snapshot||demo;
 cfg=structuredClone(demoState);
 if(imported){cfg.off=[];cfg.pay={}}
 queries.slot.first=queries.break.first=0;
 if(page!=='reminders')page='home';
 taskDate='';picked='';closeModal();rebuild();render();window.scrollTo(0,0);
 flash(imported?'已在当前页面打开快照':'已返回示例日程')
}
function bindInput(){
 const input=$('#localFile');
 if(!input)return;
 input.onchange=async()=>{
  const file=input.files[0];
  if(!file)return;
  try{
   if(file.size>4*1024*1024)throw Error('快照不能超过 4 MB。');
   const snapshot=importData(await file.text());
   if(input.isConnected&&$('#modal').open)setData(snapshot)
  }catch(err){
   if(input.isConnected)$('#fileError').textContent=err.message
  }finally{input.value=''}
 }
}

const publicSite=true;
// Daily check-in. The browser demo and personal ratings have separate lifetimes.
const diaryKey='yluna.goodDay.v1', reviewHost=null;
let reviewDate=nowISO(),demoBook=Reflection.fresh(),personalBook=Reflection.fresh(),practice=publicSite,unreadable=false;
function restoreDiary(){
 try{
  const raw=reviewHost?atob(window.daybookBase64||''):localStorage.getItem(diaryKey);
  if(raw)personalBook=Reflection.clean(JSON.parse(raw));
  if(publicSite&&raw)practice=false
 }catch{unreadable=true}
}
restoreDiary();
if(publicSite){
 for(let i=0;i<37;i++){
  const seed=today()-i,day=dayISO(seed);
  const q=Math.sin(seed*1.39),a=Math.cos(seed*.43);
  demoBook.entries[day]={values:[Math.round(7+2*a),Math.round(88+64*q),Math.round(42+28*a),Math.round(7+2*q),i%4===0?0:15+(seed*29)%36],mood:Math.round(6.4+1.7*q+a)}
 }
}
const trial=()=>publicSite&&!imported&&practice;
const book=()=>trial()?demoBook:personalBook;
const fromBook=(iso,b=book())=>Reflection.evaluate(b,b.entries[iso]);
function syncDailyVars(){
 syncTaskVars();
 if(!model)return;
 const b=book();
 for(const day of model.days){
  const r=fromBook(day.iso,b);
  Object.assign(day.v,{good:r.full,mood:r.mood,rated:+r.complete,logged:+(r.mood!==null)})
 }
}
let waitingBook=null,unsavedDraft=null;
function commitBook(next){
 if(trial()){demoBook=next;afterRecord('示例已更新，刷新后复原');return}
 if(unreadable){flash('无法读取已有记录，本次未覆盖');return}
 if(reviewHost){
  if(waitingBook)return;
  waitingBook=next;reviewHost.postMessage(JSON.stringify(next));return
 }
 try{localStorage.setItem(diaryKey,JSON.stringify(next));personalBook=next;afterRecord('已保存在当前浏览器')}
 catch{flash('浏览器未允许保存，请检查本地存储设置')}
}
window.bookAck=ok=>{
 if(!waitingBook)return;
 if(ok){personalBook=waitingBook;afterRecord('已保存到这台 Mac')}
 else flash('保存失败，原记录未更改');
 waitingBook=null
};
function afterRecord(msg){
 closeModal();syncDailyVars();render();
 if(unsavedDraft&&page==='review'){
  const saved=unsavedDraft;unsavedDraft=null;
  saved.values.forEach((v,i)=>$('#v'+i).value=v??'');
  reviewActions('rMood',saved.mood===null?undefined:String(saved.mood))
 }
 flash(msg)
}
function rangeDays(end,n,b=book()){
 return Array.from({length:n},(_,i)=>{
  const iso=dayISO(numDay(end)-n+1+i);
  return {iso,...fromBook(iso,b)}
 })
}
function moodPlot(rows){
 const x=i=>24+(i/(rows.length-1))*620, y=v=>128-1.09*v;
 let svg='<svg viewBox="0 0 670 166" role="img" aria-label="最近三十天的完整得分与独立心情分，空白为未填写">';
 for(const v of [0,50,100])svg+=`<path d="M24 ${y(v)}H644" stroke="#e3e5f1" stroke-dasharray="4 5"/><text x="15" y="${y(v)+4}" text-anchor="end" font-size="10" fill="#737b91">${v/10}</text>`;
 for(const [prop,scale,color] of [['full',1,'#6554d9'],['mood',10,'#108476']]){
  let line='',prev=false,points='';
  rows.forEach((r,i)=>{
   if(r[prop]===null){prev=false;return}
   line+=(prev?'L':'M')+x(i)+' '+y(r[prop]*scale)+' ';prev=true;
   points+=`<circle cx="${x(i)}" cy="${y(r[prop]*scale)}" r="3" stroke="#fff" stroke-width="1" fill="${color}"/>`
  });
  svg+=`<path d="${line}" stroke="${color}" fill="none" stroke-width="2.5" stroke-linejoin="round"/>${points}`
 }
 rows.forEach((r,i)=>{
  const label=r.iso.slice(5).replace('-','/');
  svg+=`<g class="r-point" data-review-day="${r.iso}"><title>${label} · 得分 ${r.full??'—'} · 心情 ${r.mood??'—'}</title><rect x="${x(i)-10.5}" y="5" width="21" height="132" rx="5" fill="transparent"/></g>`;
  if(i%6===0||i===29)svg+=`<text x="${x(i)}" y="155" text-anchor="middle" font-size="12" fill="#72788c">${label}</text>`
 });
 return svg+'</svg>'
}
function reviewWindow(iso){
 if(publicSite&&!imported&&!trial())return null;
 const next=model?.byISO[iso];if(!next)return null;
 if(next.ev.length===0)return {hasData:false};
 return next
}
function reviewPage(){
 const b=book(),todayISO=nowISO(),night=reviewDate===todayISO,record=b.entries[reviewDate],rows=rangeDays(reviewDate,30),obs=Reflection.compare(rows);
 const viewDate=new Date(reviewDate+'T00:00:00Z');
 const label=`${viewDate.getUTCMonth()+1} 月 ${viewDate.getUTCDate()} 日 · 周${DOW[(viewDate.getUTCDay()+6)%7]}`;
 const historical=record?.values||Array(5).fill(null);
 const group=trial()?'虚构示例':reviewHost?'保存在这台 Mac':'保存在此浏览器';
 const entry=`<div class="r-entry">
 <div class="spread"><div><h2>${night?'今天过得怎么样？':'那天过得怎么样？'}</h2><p class="small">${label}</p></div><span class="badge">${record?'已记录':'待记录'}</span></div>
 <div class="r-moodtop spread"><label>心情 · 单独记录，不计入总分</label>${btn('rUnset','不填','','text')}</div>
 <div class="r-mood">${Array.from({length:11},(_,i)=>btn('rMood:'+i,i,'',record?.mood===i?'picked':'',`aria-label="心情 ${i} 分" aria-pressed="${record?.mood===i}"`)).join('')}</div>
 <div class="spread tiny"><span>低落</span><span>平常</span><span>愉快</span></div>
 <div class="r-fields">${Reflection.names.map((name,i)=>{
  const ten=Reflection.limits[i]===10,target=ten?'0–10 分':'目标 '+b.goals[i]+' 分钟';
  return `<label class="r-field"><span class="r-name">${name}<small>${target} · 权重 ${b.weights[i]}%</small></span><input id="v${i}" type="number" min="0" max="${Reflection.limits[i]}" step="1" inputmode="numeric" placeholder="未填" value="${historical[i]??''}"><span class="small">${ten?'分':'分钟'}</span></label>`
 }).join('')}</div>
 <p class="sub">填实际感受和用时。可以只记心情，空白跳过，填 0 表示确实为零。</p>
 <p id="rError" role="alert" class="error"></p>
 <div class="spread">${record?btn('rDelete','删除当天记录','','text'):btn('rWeights','调权重和目标','gear','text')}${btn('rSave',trial()?'试算示例':'保存记录','ok','button primary')}</div></div>`;
 const suggested=night?reviewWindow(dayISO(today()+1)):null;
 const stateButton=publicSite&&!imported?`<div class="tabs r-switch">${btn('rMode:demo','看示例','',trial()?'active':'')}${btn('rMode:own','我的记录','',trial()?'':'active')}</div>`:'';
 const note=trial()?'这里的分数和日程均为虚构。切到「我的记录」就能从空白开始。':reviewHost?'记录保存在你的 Mac 上。日历只提供安排参考，晚间回顾使用已保存的评分。':publicSite?'你主动保存的分数只留在当前浏览器。不会上传，也不会同步到 Mac 版或晚间推送。':'本页和 Mac 应用各自保存。要让晚间回顾用到你的记录，请在 Mac 应用填写。';
 const prev=dayISO(numDay(reviewDate)-1),next=dayISO(numDay(reviewDate)+1);
 make($('#main'),`<div class="spread toolbar wrap"><h1>美好的一天</h1>${stateButton}</div>
 <div class="spread wrap r-datebar"><div class="group">${ib('rDate:'+prev,'left','前一天','',prev<'1970-01-01')}<input type="date" id="rDate" min="1970-01-01" max="${todayISO}" value="${reviewDate}" aria-label="记录日期">${ib('rDate:'+next,'right','后一天','',night)}${btn('rDate:'+todayISO,'今天')}</div><span class="small inline">${icon('lock',13)}${group}</span></div>
 ${unreadable&&!trial()?'<div class="note warn">无法读取旧记录。为保护已有数据，当前暂停保存。</div>':''}
 <div class="r-layout"><section class="panel pad">${entry}</section>
 <div class="stack"><section class="panel r-score"><div class="spread"><div class="grow"><p class="r-caption" id="rCaption"></p><div class="r-figure"><span id="rTotal"></span><small> / 100</small></div><span id="rCoverage"></span></div>
 <div class="r-gauge"><svg viewBox="0 0 114 114" aria-hidden="true"><circle cx="57" cy="57" r="49" stroke="#ffffff26" fill="none" stroke-width="9"/><circle id="rArc" cx="57" cy="57" r="49" fill="none" stroke="#90edd0" stroke-width="9" stroke-linecap="round" pathLength="100" transform="rotate(-90 57 57)"/></svg><div><strong id="rFeeling"></strong><br>心情 / 10</div></div>
 </div><div class="r-navigation spread">${btn('rWeights','权重与目标','gear','') }${btn('rHeat','看全年得分 '+icon('up',14),'','')}</div></section>
 <section class="panel pad r-nudge"><div class="spread"><h3 class="inline">${icon('spark')}${night?'明天试一件小事':'回看这一天'}</h3><span class="small">${trial()?'示例':night&&suggested?.hasData!==false&&suggested?'日历参考':'个人记录'}</span></div><p id="rNudge"></p></section>
 <section class="panel pad r-trend"><div class="spread wrap"><h3>近 30 天</h3><div class="inline small">${dot('#6554d9')}得分 ÷ 10　${dot('#108476')}心情</div></div>
 <div class="r-plot">${moodPlot(rows)}</div><p class="sub">${obs.observation}</p>
 <div class="r-hint">只比较填齐正权重项目的日子。改权重会重新计算历史得分。</div>
 </section></div></div>
 <footer class="small">${note}</footer>`);
 $('#rDate').onchange=e=>{if(e.target.value&&e.target.checkValidity()){reviewDate=e.target.value;reviewPage()}};
 $$('.r-fields input').forEach(el=>el.oninput=paintRating);
 $$('.r-point').forEach(el=>el.onclick=()=>{reviewDate=el.dataset.reviewDay;reviewPage()});
 paintRating()
}
function readRating(){
 const m=$('.r-mood .picked'),mood=m?+m.textContent:null;
 const values=Reflection.names.map((_,i)=>{
  const el=$('#v'+i);if(!el.checkValidity())throw Error(Reflection.names[i]+'请填 0 到 '+Reflection.limits[i]+' 的整数');
  return el.value===''?null:+el.value
 });
 return {mood,values}
}
function paintRating(){
 let r;
 try{r=readRating();$('#rError').textContent=''}catch(e){$('#rError').textContent=e.message;$('#main [data-a="rSave"]').disabled=true;return}
 const b=book(),v=Reflection.evaluate(b,r);
 $('#rTotal').textContent=v.score??'—';
 $('#rCaption').textContent=v.complete?'当日得分':v.used?'部分估分 · 按已填权重折算':'记录后显示得分';
 $('#rCoverage').textContent=`已填 ${v.used} / ${b.weights.filter(Boolean).length} 项　·　覆盖 ${v.coverage}% 权重`;
 $('#rArc').setAttribute('stroke-dasharray',`${(v.mood||0)*10} 100`);$('#rArc').style.opacity=v.mood?1:0;
 $('#rFeeling').textContent=v.mood??'—';
 const next=reviewWindow(dayISO(today()+1)),a=Reflection.advise(b,r,next,numDay(reviewDate));
 $('#rNudge').textContent=reviewDate!==nowISO()?(v.complete&&v.mood!==null?`那天你给心情打了 ${v.mood} 分，模型折合 ${(v.score/10).toFixed(1)} 分。想想有什么细节是这五项没记下来的。`:'可以补记那天的感受。记不清的项目留空就好。'):
  (a.span?spanText(a.span)+'　':'')+(a.focus&&(a.span||!next)?'从「'+a.focus+'」开始。':'')+a.action;
 $('#main [data-a="rSave"]').disabled=(!trial()&&unreadable)||(r.mood===null&&!r.values.some(z=>z!==null))
}
function showWeights(){
 const b=book();
 show('权重与目标',`<p class="sub">五项权重合计 100%。按自己在意的程度调整，权重为 0 的项不参与计算。目标时长只是可改的个人偏好。</p>
 <div class="r-wline small"><span>项目</span><span>权重 %</span><span>目标分钟</span></div>
 ${Reflection.names.map((n,i)=>`<div class="r-wline"><label for="w${i}">${n}</label><input type="number" id="w${i}" min="0" max="100" value="${b.weights[i]}">${Reflection.limits[i]===10?'<span class="small">按 10 分制</span>':`<input type="number" aria-label="${n}目标分钟" id="g${i}" min="1" max="1440" value="${b.goals[i]}">`}</div>`).join('')}
 <div class="note">感受分乘 10，时长按目标完成比例换算，最高 100 分。未填项不参与分母，部分估分不进入全年图。心情分始终独立。<br><strong id="weightSum"></strong></div><div id="weightError" class="warn"></div>`,btn('rReset','恢复默认','','text')+btn('rSet','保存设置','','button primary'));
 const sumWeights=()=>$('#weightSum').textContent='权重合计 '+sum(Reflection.names.map((_,i)=>+$('#w'+i).value))+'%';
 $$('.r-wline input').forEach(el=>el.oninput=sumWeights);sumWeights()
}
function reviewActions(action,arg){
 const b=book();
 if(action==='rDate'||action==='rMode'){
  if(action==='rDate')reviewDate=arg;else practice=arg==='demo';
  syncDailyVars();reviewPage();return
 }
 if(action==='rMood'||action==='rUnset'){
  $$('.r-mood button').forEach(el=>{const yes=el.textContent===arg;el.classList.toggle('picked',yes);el.setAttribute('aria-pressed',String(yes))});paintRating();return
 }
 if(action==='rSave'){
  unsavedDraft=null;
  const newBook=structuredClone(b);
  newBook.entries[reviewDate]=readRating();commitBook(newBook);return
 }
 if(action==='rDelete')return show('删除记录',`<p>删除 ${reviewDate} 的心情和五项记录？</p>`,btn('close','取消')+btn('rConfirm','删除','','button primary'));
 if(action==='rConfirm'){const x=structuredClone(b);delete x.entries[reviewDate];commitBook(x);return}
 if(action==='rWeights')return showWeights();
 if(action==='rReset'){
  const x=Reflection.fresh();x.weights.forEach((v,i)=>{$('#w'+i).value=v;if($('#g'+i))$('#g'+i).value=x.goals[i]});$('#w0').oninput();return
 }
 if(action==='rSet'){
  const weights=Reflection.names.map((_,i)=>+$('#w'+i).value),goals=Reflection.names.map((_,i)=>$('#g'+i)?+$('#g'+i).value:10);
  if(sum(weights)!==100||$$('.r-wline input').some(x=>!x.checkValidity()||!x.value))return $('#weightError').textContent='请填写整数，权重合计 100%，目标为 1–1440 分钟。';
  try{unsavedDraft=readRating()}catch{unsavedDraft=null}commitBook({...b,weights,goals});return
 }
 if(action==='rHeat'){
  if(!model?.byISO[reviewDate])return flash('本页日历不覆盖该日期');
  picked=reviewDate;sel=model.byISO[picked];cfg.view='year';cfg.extras=[];apply('good')
 }
}


// Aggregate reminders for the open file only. Never substitute demo data for missing private records.
const Rem=ReminderStats;
let taskPack=null,taskDate='',taskTrend='flow',taskError='',taskLoading=false;
const taskNative=false,taskExample=Rem.checked(exampleReminders(demo.start,demo.last,nowISO()));
function syncTaskVars(){
 if(publicSite)taskPack=imported?(data.reminders||null):trial()?taskExample:null;
 else if(!taskNative)taskPack=data?.reminders?Rem.checked(data.reminders):null;
 if(!model)return;
 for(const d of model.days)Object.assign(d.v,Rem.metrics(taskPack,d.iso,taskMinutes(d)))
}
function taskMinutes(d){return !d?.ev.length||d.v.allday?null:Math.round(d.v.free*60)}
function taskLine(d){
 const v=d.v;if(v.pending==null)return '';
 const txt=(v.has_reminders?'完成 '+v.done+' 件 · ':'')+'到期未完 '+v.pending+' 件';
 return btn('tmDate:'+d.iso,txt+icon('right',13),'checks','task-inline')
}
function taskUrl(){
 if(publicSite&&location.hash==='#reminders')history.replaceState(null,'',location.pathname+location.search)
}
function taskEmpty(){
 const head=taskNative?'连接 Apple 提醒事项':publicSite&&imported?'这份快照没有提醒统计':publicSite?'查看提醒事项':'本地快照没有提醒统计';
 const detail=taskNative?'首次连接需在 macOS 中允许访问提醒事项。这里只统计日期和数量，所有计算都在本机完成。':
 publicSite?'可打开含提醒事项的离线 HTML 快照。统计仅在当前页面使用，刷新后清除。':'请使用新版 Mac 应用，允许访问提醒事项后查看统计。';
 const actions=taskNative?btn('tmSync',taskLoading?'正在读取…':'连接提醒事项','refresh','button primary',taskLoading?'disabled':''):
 publicSite?btn('source','选择数据来源','cal','button primary')+(imported?btn('demo','返回示例日程'):btn('tmDemo','看虚构示例')):btn('home','返回日历');
 make($('#main'),`<section class="panel hero task-empty"><span class="task-icon">${icon('checks',29)}</span><h1>${head}</h1><p class="muted">${detail}</p><div class="row wrap">${actions}</div><p class="warn" role="status">${esc(taskError)}</p></section>`)
}
function taskChart(p){
 const n=Math.min(14,p.index+1),start=p.index-n+1,rows=p.rows.slice(start,p.index+1),flow=taskTrend==='flow';
 const hi=Math.max(1,...rows.map(r=>flow?Math.max(r.done,r.added):r.overdue));
 const days=rows.map((r,i)=>{
  const date=dayISO(numDay(p.start)+start+i);
  const title=date+'　'+(flow?'新增 '+r.added+' · 完成 '+r.done:'此前到期未完 '+r.overdue);
  const bar=(v,c)=>`<i class="${c}" style="height:${100*v/hi}%"></i>`;
  return btn('tmDate:'+date,`<span class="task-count">${flow?r.done:r.overdue}</span><span class="task-bars">${flow?bar(r.added,'add')+bar(r.done,'finish'):bar(r.overdue,'arrears')}</span><span class="task-x">${date.slice(8)}</span>`,'','task-col'+(date===taskDate?' chosen':''),`title="${title}" aria-label="${title}" aria-pressed="${date===taskDate}"`)
 }).join('');
 const totals=flow?dot('#bcb5f5')+' 新增 '+sum(rows.map(r=>r.added))+' 件　'+dot('#168a7a')+' 完成 '+sum(rows.map(r=>r.done))+' 件':dot('#bc5e6e')+' 按每天结束时的积压估算，快照日统计至读取时';
 return `<section class="panel pad tm-history"><div class="spread wrap"><h2>近 ${n} 天</h2><div class="tabs">${btn('tmTrend:flow','新增与完成','',flow?'active':'')}${btn('tmTrend:old','逾期积压','',flow?'':'active')}</div></div>
 <div class="tm-summary">${totals}</div>
 <div class="task-chart" style="--len:${n}">${days}</div>
 <div class="spread wrap"><p class="sub">点柱形切换日期 · ${dayISO(numDay(p.start)+start)} 至 ${p.current}</p>
 ${model?.byISO[taskDate]?btn('tmCompare','对照心情与空档','chart','text'):''}</div></section>`
}
function taskGuide(){
 show('提醒事项的统计口径',`<div class="stack">
 <p>按上海日期分组。完成看勾选日期，新增看创建日期。净增是新增减完成，删除不计入。重复提醒只统计系统当前能读到的实例。</p>
 <p>到期未完指当天到期且当日结束时仍未勾选。此前逾期只看更早到期的事项。快照当日统计至读取时，未来只显示已知的到期未完数。</p>
 <p>补做按完成日与到期日相差的天数计算。主动行动率是完成事项中没有设置日期的比例，不能据此判断动机。</p>
 <p>历史统计按当前可见记录重建。改期、删除和同步状态都可能影响数字。空白表示无法计算。</p>
 <p class="note">自定义公式可用 <code>done</code>、<code>added</code>、<code>pending</code>、<code>overdue</code> 等变量。例如 <code>done - added</code> 看哪天完成多于新增。</p>
 </div>`,btn('close','知道了','','button primary'))
}
function taskActions(action,arg){
 if(action==='tmDate'){
  taskDate=arg;
  if(page==='reminders')taskPage();else navigate('reminders');
  return
 }
 if(action==='tmTrend'){taskTrend=arg;taskPage();return}
 if(action==='tmDemo'){practice=true;syncDailyVars();taskPage();return}
 if(action==='tmHelp')return taskGuide();
 if(action==='tmSync'&&taskNative)return requestTasks();
 if(action==='tmCompare'&&model?.byISO[taskDate]){
  taskUrl();picked=taskDate;sel=model.byISO[picked];cfg.view='curve';cfg.extras=['mood','free'];apply('done');
  if(!currentMonth().some(d=>d.v.mood!=null))flash('这个月还没记心情，心情曲线暂时留空');
  return
 }
 if(action==='tmCal'&&model?.byISO[taskDate]){
  taskUrl();picked=taskDate;sel=model.byISO[picked];cfg.view='year';cfg.extras=[];apply(arg)
 }
}

function taskPage(){
 const p=taskPack;
 if(!p)return taskEmpty();
 const snapshot=p.current,asOf=snapshot===nowISO(),isExample=p===taskExample;
 if(!taskDate||taskDate>snapshot||!Rem.rowAt(p,taskDate))taskDate=snapshot;
 const isLast=taskDate===snapshot,idx=numDay(taskDate)-numDay(p.start);
 const a=p.rows[idx],current=p.rows[p.index],todayLabel=asOf?'今天':'快照日';
 const dateTitle=isLast?todayLabel:taskDate.slice(5).replace('-',' 月 ')+' 日';
 const origin=isExample?'虚构示例':(taskNative?'这台 Mac':'本地快照')+' · '+p.stamp;
 const prev=dayISO(numDay(taskDate)-1),next=dayISO(numDay(taskDate)+1);
 const selectedDay=model?.byISO[taskDate],stats=Rem.metrics(p,taskDate,taskMinutes(selectedDay));
 const head=`<div class="spread wrap toolbar tm-head"><div class="row wrap"><h1>提醒事项</h1><span class="badge">${icon('lock',12)}${origin}</span></div><div class="row">
 ${publicSite?btn('source',imported?'切换来源':'打开本地快照','cal','button'):taskNative?btn('tmSync',taskLoading?'读取中…':'刷新提醒','refresh','button',taskLoading?'disabled':''):''}
 ${btn('tmHelp','统计口径','help','button')}</div></div>
 ${taskError?'<p class="note warn">'+esc(taskError)+'</p>':''}
 <div class="spread wrap tm-date"><div class="group">${ib('tmDate:'+prev,'left','前一天','',idx===0)}<input id="tmPicker" type="date" min="${p.start}" max="${snapshot}" value="${taskDate}" aria-label="查看提醒日期">
 ${ib('tmDate:'+next,'right','后一天','',isLast)}${btn('tmDate:'+snapshot,todayLabel)}</div>
 ${selectedDay?btn('tmCal:done','在日历查看完成量 '+icon('up',15),'','text'):''}</div>`;
 const split=[['当天到期',a.same,'#89ebd8'],['补做',a.late,'#ffc988'],['提前',a.done-a.same-a.late-a.noDue,'#bbb6ff'],['未设日期',a.noDue,'#f0f1ff']];
 const finish=`<section class="panel tm-done pad"><div class="spread"><div><p class="tm-title">${dateTitle}完成</p><div class="tm-big" id="tmDone">${a.done}<small>件</small></div></div>
 <div class="tm-net"><div>新增 <b>${a.added}</b></div><div>净增 <b>${stats.net>0?'+':''}${stats.net}</b></div></div></div>
 <div class="tm-segments" aria-hidden="true">${split.map(([,n,c])=>`<i style="background:${c};flex:${n}"></i>`).join('')}</div>
 <div class="tm-legend">${split.map(([label,n,c])=>`<div>${dot(c)}${label}<b>${n}</b></div>`).join('')}</div></section>`;
 const future=p.open-p.undated-current.overdue-current.pending;
 const parts=[['此前逾期',current.overdue,'#be5964'],[todayLabel+'到期',current.pending,'#ce8132'],['以后到期',future,'#6455d9'],['未设日期',p.undated,'#269285']];
 const pending=`<section class="panel pad tm-current"><div class="spread"><h2>未完成 <span id="tmOpen">${p.open}</span></h2><span class="small">截至${isExample?'示例日':p.stamp}</span></div>
 <div class="tm-groups">${parts.map(([label,n,c])=>`<div><div class="spread"><span>${dot(c)}${label}</span><b>${n}</b></div><div><i style="width:${p.open?100*n/p.open:0}%;background:${c}"></i></div></div>`).join('')}</div>
 <p class="sub">${todayLabel}到期未完 ${current.pending} 件，含 ${current.recurring} 件重复提醒。未设日期的事项不计入逾期。</p></section>`;
 const following=dayISO(numDay(snapshot)+1),futureDay=model?.byISO[following],tomorrow=p.rows[p.index+1].pending;
 const canUse=asOf&&futureDay?.ev.length,marked=canUse&&futureDay.v.allday>0,span=canUse&&Reflection.opportunity(futureDay);
 const plan=Rem.action(p)||'给自己留一段休息时间。';
 const note=marked?'有全天标记，请先核对它是否占用时间。':'';
 const timing=!asOf?'这份快照已过期，重新读取后再决定时段。':!canUse?'暂无这一天的日程参考。':!span?'没有找到连续 15 分钟的空档。':(marked?'若不占用，':'')+'日历空档可选 '+spanText(span)+(tomorrow?'，仅在赶得上截止时间时使用。':'。');
 const tomorrowCard=`<section class="panel pad tm-next"><div class="spread"><h2>${asOf?'明天先做什么':following}</h2><span class="badge">${tomorrow} 件到期未完</span></div>
 ${note?'<p>'+note+'</p>':''}${asOf?'<p>'+plan+'</p>':''}<p class="tm-time">${icon('clock',16)}<span>${timing}</span></p>
 ${futureDay&&asOf?btn('result:'+following,'查看明天的日程 '+icon('right',14),'','text'):''}
 ${isExample?'<span class="tiny">根据虚构提醒和示例日程生成</span>':''}</section>`;
 const observations=[['pending','当天到期未完',a.pending,'件'],['overdue','此前逾期',a.overdue,'件'],['delay','补做平均晚',stats.delay,'天'],['initiative','主动行动率',stats.initiative,'%'],['pressure','任务压力',stats.pressure,'%']];
 const cards=`<section class="panel pad tm-metrics"><div class="spread wrap"><h2>${dateTitle}的指标</h2><span class="small">${selectedDay?'选择指标，查看全年分布':'连接日历后可在全年图上查看'}</span></div><div class="tm-tiles">${observations.map(([id,label,v,u])=>btn('tmCal:'+id,`<span>${label}${selectedDay?icon('up',12):''}</span><b>${value(v,u)}</b>`,'','tm-tile',selectedDay?'':'disabled')).join('')}</div>
 <p class="sub">任务压力按每件 15 分钟估算，取到期未完与此前逾期所需时间占日历空档的比例。缺少日程、存在全天标记或没有空档时留空。</p></section>`;
 make($('#main'),head+`<div class="tm-grid">${finish}${pending}${taskChart(p)}${tomorrowCard}${cards}</div>
 <footer class="small tm-footer">${isExample?'提醒和日程都是虚构示例。':taskNative?'只读统计，未获取提醒标题或备注。':'只读取快照中的汇总数字，不上传文件。'}历史按现有记录回推，删除和改期会影响结果。${p.missingCreated||p.missingDone?'部分记录缺少日期，统计可能不全。':''}</footer>`);
 $('#tmPicker').onchange=e=>{if(e.target.value&&e.target.checkValidity()){taskDate=e.target.value;taskPage()}}
}

function navigate(target){
 if(target!=='reminders')taskUrl();
 if(publicSite&&location.hash==='#good-day'&&target!=='review')history.replaceState(null,'',location.pathname+location.search);
 page=target;closeModal();render();window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;
 const [action,arg]=b.dataset.a.split(':');
 if(['home','library','find','review'].includes(action)&&data){
  if(action==='review')reviewDate=nowISO();
  return navigate(action)
 }
 if(action==='reminders'){taskDate=taskPack?.current||'';return navigate('reminders')}
 if(/^tm[A-Z]/.test(action))return taskActions(action,arg);
 if(action==='rOpen'){reviewDate=arg;navigate('review');return}
 if(/^r[A-Z]/.test(action))return reviewActions(action,arg);
 switch(action){
  case 'close':return closeModal();
  case 'help':return guide();
  case 'details':return showDay();
  case 'settings':return settings();
  case 'saveSettings':return saveSettings();
  case 'source':return source();
  case 'openLocal':return $('#localFile').click();
  case 'demo':return setData(null);
  case 'jump':return selectDay(arg);
  case 'result':taskUrl();cfg.view='month';selectDay(arg);window.scrollTo(0,0);return;
  case 'today':return selectDay(nowISO());
  case 'prevDay':case 'nextDay':picked=dayISO(sel.n+(action==='prevDay'?-1:1));sel=model.byISO[picked];render();showDay();return;
  case 'prev':case 'next':{
   const step=action==='prev'?-1:1;
   const t=new Date(Date.UTC(sel.y,sel.m-1+(isAnnual()?step*12:step),1));
   const month=model.months[ym(t.getUTCFullYear(),t.getUTCMonth()+1)];
   sel=month[Math.min(sel.d,month.length)-1];picked=sel.iso;render();return;
  }
  case 'mode':cfg.view=arg;save();render();return;
  case 'reset3d':yaw=-.43;pitch=.74;terrain();return;
  case 'pay':if(arg==='auto')delete cfg.pay[sel.iso];else cfg.pay[sel.iso]=Number(arg);rebuild();render();showDay();return;
  case 'allSources':$$('.sources input').forEach(x=>x.checked=true);return;
  case 'setSources':cfg.off=$$('.sources input:not(:checked)').map(x=>x.value);cfg.soft=$('#soft').checked;closeModal();rebuild();render();return;
  case 'picker':return picker();
  case 'layers':return picker(true);
  case 'setLayers':{
   const extras=$$('#choices input:checked:not(:disabled)').map(x=>x.value);
   if(extras.length>3){$('#err').textContent='最多再选 3 个图层';$('#err').scrollIntoView();return}
   cfg.extras=extras;if(cfg.view==='surface'&&extras.length)cfg.view='curve';closeModal();save();render();return
  }
  case 'apply':return apply(arg);
  case 'edit':return edit(arg);
  case 'formulaSave':return saveFormula();
  case 'delete':return removeFormula(arg);
  case 'insert':return insertVar(arg);
  case 'color':return setColor(arg);
  case 'query':return runQuery();
  case 'qtab':findMode=arg;return findPage();
  case 'moreResults':resultLimit+=12;return runQuery(true);
  case 'parse':return parsePrompt();
  case 'example':$('#prompt').value=examples[arg];return parsePrompt()
 }
});
$('#modal').addEventListener('click',e=>{
 const r=e.currentTarget.getBoundingClientRect();
 if(e.target===e.currentTarget&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeModal()
});

if(location.hash==='#reminders')page='reminders';
if(location.hash==='#good-day')page='review';
window.addEventListener('hashchange',()=>{if(location.hash==='#good-day')navigate('review');else if(location.hash==='#reminders')navigate('reminders')});
rebuild();
render();
})();
