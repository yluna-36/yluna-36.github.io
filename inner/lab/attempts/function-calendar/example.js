function exampleCalendar(year) {
  const start = year - 1, last = year + 1;
  const rows = { work: [], life: [], plan: [], sleep: [], sport: [], explore: [], travel: [] };
  const day0 = Date.UTC(start, 0, 1);
  const days = Math.round((Date.UTC(last + 1, 0, 1) - day0) / 86400000);
  const hash = (d, salt) => {
    let x = Math.imul(d + 1, 2654435761) ^ Math.imul(year + salt, 40503);
    x = Math.imul(x ^ (x >>> 15), 2246822519);
    x = Math.imul(x ^ (x >>> 13), 3266489917);
    return (x ^ (x >>> 16)) >>> 0;
  };
  const add = (k, a, b, t) => rows[k].push([a, b, t]);
  for (let d = 0; d < days; d++) {
    const date = new Date(day0 + d * 86400000);
    const wd = date.getUTCDay(), y = date.getUTCFullYear();
    const mo = date.getUTCMonth(), dom = date.getUTCDate();
    const doy = Math.round((Date.UTC(y, mo, dom) - Date.UTC(y, 0, 1)) / 86400000) + 1;
    const base = d * 1440, shift = y % 3;
    const bed = 23 * 60 + (hash(d, 1) % 55);
    const wake = 6 * 60 + (hash(d, 2) % 61);
    add('sleep', base + bed, Math.min(base + 1440 + wake, days * 1440), 0);
    const travelDay =
      (doy >= 104 + shift && doy <= 106 + shift) ||
      (doy >= 193 + ((shift * 2) % 3) && doy <= 195 + ((shift * 2) % 3)) ||
      (doy >= 290 + (y % 2) && doy <= 292 + (y % 2)) ||
      (doy >= 350 && doy <= 352);
    if (travelDay) {
      add('travel', base, base + 1440, 1);
      continue;
    }
    if (wd >= 1 && wd <= 5) {
      const h = hash(d, 10) % 100;
      if (h < 84) {
        add('work', base + 9 * 60 + (hash(d, 11) % 26), base + 12 * 60 + (hash(d, 12) % 26), 0);
        add('work', base + 14 * 60 + (hash(d, 13) % 26), base + 17 * 60 + (hash(d, 14) % 26), 0);
      } else if (h < 92) {
        if (hash(d, 15) % 2) add('work', base + 9 * 60 + 10, base + 12 * 60 + 10, 0);
        else add('work', base + 14 * 60, base + 17 * 60 + 15, 0);
      }
      if (hash(d, 60) % 100 < 18) add('plan', base + 12 * 60 + 45, base + 13 * 60 + 25, 0);
      if (hash(d, 30) % 100 < 26) {
        const st = 19 * 60 + 30 + (hash(d, 31) % 31), dur = 45 + (hash(d, 32) % 46);
        add('sport', base + st, base + st + dur, 0);
      }
      const lh = hash(d, 50) % 100;
      if (lh < 24) add('life', base + 18 * 60, base + 19 * 60 + 15, 2);
      else if (lh < 34) add('life', base + 18 * 60 + 15, base + 19 * 60, 0);
    } else {
      const sat = wd === 6 ? d : d - 1;
      if (Math.floor(sat / 7) % 5 !== 0 && hash(d, 40) % 100 < 42) {
        if (hash(d, 41) % 2) {
          add('explore', base + 9 * 60 + 30 + (hash(d, 42) % 61), base + 13 * 60 + (hash(d, 43) % 31), 0);
        } else {
          add('explore', base + 14 * 60 + (hash(d, 44) % 31), base + 17 * 60 + 30 + (hash(d, 45) % 61), 0);
        }
      }
    }
  }
  return { start, last, flags: {}, rows };
}

// Fictional reminder histories, generated without any exported records.
function exampleReminders(first,last,now) {
 const start=first+'-01-01',base=Date.UTC(first,0,1),day=86400000;
 const t=(Date.parse(now+'T00:00:00Z')-base)/day;
 const rows=Array.from({length:(Date.UTC(last+1,0,1)-base)/day},()=>({
  added:0,done:0,noDue:0,late:0,lateDays:0,same:0,pending:0,overdue:0,recurring:0
 }));
 let open=0,undated=0;
 function fake(created,deadline,finish,repeat=false){
  if(created>=0)rows[created].added++;
  if(finish==null){open++;if(deadline==null)undated++}
  else{
   const r=rows[finish];r.done++;
   if(deadline==null)r.noDue++;
   else if(deadline===finish)r.same++;
   else if(deadline<finish){r.late++;r.lateDays+=finish-deadline}
  }
  if(deadline==null)return;
  if(rows[deadline]&&(finish==null||finish>deadline)){
   rows[deadline].pending++;if(repeat)rows[deadline].recurring++
  }
  for(let j=Math.max(deadline+1,0);j<(finish??(t+1));j++)rows[j].overdue++
 }
 for(let i=0;i<=t;i++){
  const count=i===t?6:1+Math.round(3.4+2*Math.sin(i*1.71)+1.4*Math.cos(i*0.41));
  for(let j=0;j<count;j++){
   const k=(i*23+j*13)%9,deadline=k<2?null:k<4?i-1-(i+j)%3:k===4?i+1:i;
   fake(Math.min(i,deadline??i)-(j*5+i)%4,deadline,i)
  }
 }
 for(let j=0;j<18;j++)fake(t-2-j*2,null,null);
 for(const d of [-3,-1,0,0,0,1,1,3,5,6,10,14])fake(t-3,d+t,null,d===0);
 return {version:1,start,stamp:now+' 12:00',open,undated,rows,missingCreated:0,missingDone:0}
}
