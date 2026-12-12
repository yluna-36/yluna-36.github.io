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
export const nextRunDay = workDay => valid(workDay) ? shiftMonths(workDay, 1).slice(0,7)+"-02" : "";
const quantity = row => Number.isSafeInteger(row.minutes) && row.minutes>0 ? row.minutes : 0;
export const rowKey = row => `${typeof row.id}:${String(row.id)}`;
export function lotEstimate(rows, today = workDate()) {
  const byRow = new Map(), lots = [], leaves = [], issues = [];
  const report = (row, code, missingMinutes = 0) => issues.push({id:row.id, date:valid(row.date)?row.date:"", kind:row.kind, code, missingMinutes});
  let unknown = 0, pending = 0, unmatched=0, planned = 0;
  for (const row of rows) {
    const m=quantity(row);
    if (row.kind==="leave") {
      if (row.planned) planned+=m;
      else if (valid(row.date) && row.date>today) continue;
      else if (!m || !valid(row.date)) {
        if (!m) report(row,"leaveMinutes");
        if (!valid(row.date)) report(row,"leaveDate");
        unmatched+=m;
      } else leaves.push(row);
      continue;
    }
    if (row.kind!=="opening" && row.kind!=="overtime") continue;
    const supplied = row.creditedOn != null && row.creditedOn !== "";
    const inferredCredit = row.kind==="overtime" && !row.planned && row.claim==="已到账" && !supplied && valid(row.date) && row.date<="2026-12-12" && row.legacyCreditEstimate===true;
    const credit = inferredCredit ? nextRunDay(row.date) : valid(row.creditedOn) ? row.creditedOn : "";
    const explicit=valid(row.expiresOn)?row.expiresOn:"";
    const expiry=explicit||sixMonths(credit);
    let state="";
    if (row.planned) state="计划，不计余额";
    else if (row.kind==="overtime" && ["未申报","未登记","待到账"].includes(row.claim)) {
      state=row.claim==="待到账"?"待到账，不计余额":"未申报，不计余额"; pending+=m;
      if (row.creditedOn || row.expiresOn) report(row,"pendingConflict");
    } else if (row.kind==="opening") {
      state="期初汇总，不能分配到期日";
      if (row.minutes!==0 && row.claim!=="已由明细替代") {report(row,"openingSnapshot"); unknown+=m;}
    } else if (credit>today || (valid(row.date) && row.date>today)) {
      state="尚未到账，不计余额"; pending+=m;
    } else {
      if (!m) report(row,"creditMinutes");
      if (!valid(row.date)) report(row,"workDate");
      if (!credit) report(row,supplied?"invalidCreditDate":"missingCreditDate");
      else if (valid(row.date) && credit<row.date) report(row,"creditBeforeWork");
      if (row.expiresOn && !explicit) report(row,"invalidExpiry");
      if (credit && explicit && explicit<credit) report(row,"expiryBeforeCredit");
      if (!m || !valid(row.date) || !credit || credit<row.date || (row.expiresOn && !explicit) || expiry<credit) {
        state="资料待核对"; unknown+=m;
      }
    }
    const l = {workDate:row.date, credit, inferredCredit, expiry, explicit:Boolean(explicit), original:m, remaining:m, reminderOn:remindOn(expiry), state, key:rowKey(row), id:row.id};
    byRow.set(l.key,l);
    if (!state) lots.push(l);
  }
  // Oldest actual overtime first, regardless of its expiry; expiry limits eligibility only.
  lots.sort((a,b)=>a.workDate.localeCompare(b.workDate)||a.credit.localeCompare(b.credit)||a.key.localeCompare(b.key));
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
    if (remaining) report(r,"unmatchedLeave",remaining);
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
  return {byRow,lots,available,soon,expired,unknown,pending,unmatched,planned,issues,complete:issues.length===0};
}

