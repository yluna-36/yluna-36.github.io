// A local estimate; payroll balances are never inferred from this ledger.
export function workDate(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const v = Object.fromEntries(p.map(x=>[x.type,x.value]));
  return `${v.year}-${v.month}-${v.day}`;
}
const dateMs = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const d = Date.parse(value+"T00:00:00Z");
  return Number.isFinite(d) && new Date(d).toISOString().slice(0,10)===value ? d : NaN;
};
const valid = v => Number.isFinite(dateMs(v));
function shiftMonths(date, offset) {
  if (!valid(date)) return "";
  const d = new Date(dateMs(date)), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+offset);
  const end = new Date(d); end.setUTCMonth(end.getUTCMonth()+1,0);
  d.setUTCDate(Math.min(day,end.getUTCDate()));
  return d.toISOString().slice(0,10);
}
export const sixMonths = credited => shiftMonths(credited, 6);
export const remindOn = expiry => shiftMonths(expiry, -2);
const quantity = row => Number.isSafeInteger(row.minutes) && row.minutes>0 ? row.minutes : 0;
export const rowKey = row => `${typeof row.id}:${String(row.id)}`;
export function lotEstimate(rows, today = workDate()) {
  const byRow = new Map(), lots = [], leaves = [];
  let unknown = 0, pending = 0, unmatched=0, planned = 0;
  for (const row of rows) {
    const m=quantity(row);
    if (!m) continue;
    if (row.kind==="leave") {
      if (row.planned) planned+=m;
      else if (!valid(row.date)) unmatched+=m;
      else if (row.date<=today) leaves.push(row);
      continue;
    }
    if (row.kind!=="opening" && row.kind!=="overtime") continue;
    const credit=valid(row.creditedOn)?row.creditedOn:"";
    const explicit=valid(row.expiresOn)?row.expiresOn:"";
    const expiry=explicit||sixMonths(credit);
    let state="";
    if (row.planned) state="计划，不计余额";
    else if (row.kind==="overtime" && row.claim==="未申报") {state="未申报，不计余额"; pending+=m;}
    else if (!credit || (valid(row.date) && credit<row.date) || expiry<credit) {
      state=credit?"日期冲突，待核对":explicit?"缺入账日，待核对":"无入账日，待核对"; unknown+=m;
    } else if (credit>today) {state="尚未到账，不计余额"; pending+=m;}
    const l = {credit, expiry, explicit:Boolean(explicit), original:m, remaining:m, reminderOn:remindOn(expiry), state, key:rowKey(row), id:row.id};
    byRow.set(l.key,l);
    if (!state) lots.push(l);
  }
  lots.sort((a,b)=>a.expiry.localeCompare(b.expiry)||a.credit.localeCompare(b.credit)||a.key.localeCompare(b.key));
  leaves.sort((a,b)=>a.date.localeCompare(b.date)||rowKey(a).localeCompare(rowKey(b)));
  for(let i=0;i<leaves.length;i++) {
    const r=leaves[i]; let remaining=quantity(r);
    for(const l of lots) {
      if(l.credit>r.date || l.expiry<r.date) continue;
      const used=Math.min(remaining,l.remaining);
      l.remaining-=used; remaining-=used;
      if(!remaining) break;
    }
    unmatched+=remaining;
  }
  let available=0, soon=0, expired=0;
  for(const l of lots){
    const days=(dateMs(l.expiry)-dateMs(today))/86400000;
    if(!l.remaining) l.state="已用完";
    else if(days<0){l.state="已到期";expired+=l.remaining;}
    else {
      available+=l.remaining;
      if(l.reminderOn<=today){l.state=days===0?"今天到期":`${days} 天后到期`;soon+=l.remaining;}
      else l.state="可用";
    }
  }
  return {byRow,lots,available,soon,expired,unknown,pending,unmatched,planned,complete:unknown===0&&unmatched===0};
}

