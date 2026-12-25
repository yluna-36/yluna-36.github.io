'use strict';

// Each pack contains the desktop player's original WebP frames, with shared frames
// stored once. The recital references the same bytes as its individual scenes.
const motion = (() => {
  let index;
  async function read(url, signal) {
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error(url + ' ' + response.status);
    return response;
  }

  async function load(cast, action, signal) {
    if (!index) index = await (await read('motion.json', signal)).json();
    const rows = index[cast][action];
    const packs = new Map();
    const keys = new Set(rows.map(([key]) => key || action));
    await Promise.all(Array.from(keys, async key => {
      const response = await read(cast + '/' + key + '.bin', signal);
      packs.set(key, await response.blob());
    }));
    const frames = [];
    let duration = 0;
    let fade;
    for (const [key,offset,length,ms,dissolve,turn] of rows) {
      const blob = packs.get(key || action).slice(offset,offset+length,'image/webp');
      if (blob.size !== length) throw new Error('Incomplete scene');
      if (dissolve && frames.length) fade = {start:duration, ms:dissolve, from:frames.length-1};
      if (fade && duration >= fade.start+fade.ms) fade = null;
      // A held piano pose is animated by a separate sheet of music on the desktop.
      // Split the hold into seekable steps, keeping its exact total duration.
      const steps = turn ? 33 : 1;
      for (let i=0;i<steps;i++) {
        frames.push({blob, start:duration+ms*i/steps, fade, phase:turn ? i/(steps-1) : null});
      }
      duration += ms;
    }

    const decoded = new Map();
    let disposed = false;
    function decode(i) {
      const blob = frames[i].blob;
      if (!decoded.has(blob)) {
        const item = {};
        item.ready = createImageBitmap(blob).then(bitmap => {
          if (disposed || decoded.get(blob)!==item) bitmap.close();
          else item.bitmap = bitmap;
        }).catch(error => {
          item.error = error;
        });
        decoded.set(blob,item);
      }
      return decoded.get(blob);
    }
    let last = -1;
    function buffer(i) {
      if (i===last) return;
      last = i;
      const keep = new Set();
      for (let step=-5;step<=10;step++) {
        const j = (i+step+frames.length)%frames.length;
        keep.add(frames[j].blob);
        decode(j);
      }
      for (const [blob,item] of decoded) {
        if (!keep.has(blob)) {
          item.bitmap?.close();
          decoded.delete(blob);
        }
      }
    }
    function dispose() {
      disposed = true;
      for (const item of decoded.values()) item.bitmap?.close();
      decoded.clear();
    }
    function draw(ctx,i,time) {
      buffer(i);
      const {fade,phase} = frames[i];
      const item = decode(i);
      if (item.error) throw item.error;
      if (!item.bitmap) return false;
      const mix = fade ? Math.min(1,(time-fade.start)/fade.ms) : 1;
      const old = mix < 1 && decode(fade.from).bitmap;
      if (mix < 1 && !old) return false;
      ctx.clearRect(0,0,384,416);
      if (old) {
        ctx.globalAlpha = 1-mix;
        ctx.drawImage(old,0,0,384,416);
        ctx.globalAlpha = mix;
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.drawImage(item.bitmap,0,0,384,416);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (phase !== null) score(ctx,phase);
      return true;
    }
    buffer(0);
    await Promise.all([...decoded.values()].map(item => item.ready));
    if (signal.aborted || decode(0).error) {
      dispose();
      throw new Error('Unable to open scene');
    }
    return {frames,duration,draw,dispose};
  }

  function score(ctx,t) {
    const a = Math.PI*t*t*(3-2*t);
    const turn = Math.cos(a), rise = Math.sin(a);
    const x = 193+20*turn, y = 246-17*rise-4*turn;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(191,248);
    ctx.quadraticCurveTo(192+13*turn,244-13*rise,x,y);
    ctx.quadraticCurveTo(x+6,y+16,x+10,y+35);
    ctx.quadraticCurveTo(202+14*turn,281-14*rise,203,284);
    ctx.closePath();
    ctx.fillStyle = '#f6eac7';
    ctx.fill();
    ctx.strokeStyle = '#7a694d';
    ctx.stroke();
    ctx.beginPath();
    for (const dy of [7,13,19,25]) {
      ctx.moveTo(193+dy*.29+4*turn,248+dy-5*rise);
      ctx.quadraticCurveTo(194+12*turn+dy*.29,y+dy+2,x+dy*.27-3*turn,y+dy);
    }
    ctx.strokeStyle = 'rgba(158,138,107,.66)';
    ctx.lineWidth = .75;
    ctx.stroke();
    ctx.restore();
  }

  return {load};
})();
