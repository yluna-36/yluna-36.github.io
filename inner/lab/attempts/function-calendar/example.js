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
