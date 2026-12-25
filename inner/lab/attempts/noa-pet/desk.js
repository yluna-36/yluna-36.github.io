'use strict';
const get = id => document.getElementById(id);
const stage = get('stage');
const pet = get('pet');
const ctx = pet.querySelector('canvas').getContext('2d');
const play = get('play');
const seek = get('seek');
const speed = get('speed');
const buttons = [...document.querySelectorAll('#clips button')];
const clips = {
  idle: {count:125}, work: {count:100}, wave: {count:32},
  cheer: {count:65}, run: {count:25, columns:25}, failed: {count:8, columns:8}
};
const sheets = new Map();
function load(name) {
  if (!sheets.has(name)) {
    const img = new Image();
    img.src = name + '.webp';
    const ready = img.decode().then(() => img).catch(error => {
      sheets.delete(name);
      throw error;
    });
    sheets.set(name, ready);
  }
  return sheets.get(name);
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let name = 'work';
let image;
let playing = !reduced.matches;
let stamp = 0;
let time = 0;
let raf = 0;
let ticket = 0;
let x = .5;
let direction = 1;
let drag;
let lastFrame = -1;
function duration() {
  return name === 'failed' ? 1220 : clips[name].count * 40;
}
function frameAt(ms) {
  return Math.min(clips[name].count - 1, Math.floor(ms / (name === 'failed' ? 140 : 40)));
}
function position(fraction) {
  const margin = Math.min(.48, pet.offsetWidth * .32 / stage.offsetWidth);
  x = Math.max(margin, Math.min(1 - margin, fraction));
  pet.style.left = (x * 100) + '%';
}
function paint(force = false) {
  const i = frameAt(time);
  if (!image || (!force && lastFrame === i)) return;
  lastFrame = i;
  const cols = clips[name].columns || 10;
  ctx.clearRect(0,0,192,208);
  ctx.save();
  if (name === 'run' && direction < 0) {
    ctx.translate(192,0);
    ctx.scale(-1,1);
  }
  ctx.drawImage(image,(i%cols)*192,Math.floor(i/cols)*208,192,208,0,0,192,208);
  ctx.restore();
  seek.value = i;
  seek.style.setProperty('--pct', (100*i/(clips[name].count-1))+'%');
  seek.setAttribute('aria-valuetext','第 '+(i+1)+' 帧，共 '+clips[name].count+' 帧');
  get('time').textContent = (time/1000).toFixed(2)+' / '+(duration()/1000).toFixed(2);
}
function tick(now) {
  raf = 0;
  if (!playing || !image || document.hidden) return;
  const dt = stamp ? Math.min(now-stamp,100) * Number(speed.value) : 0;
  stamp = now;
  time = (time + dt) % duration();
  if (name === 'run' && !drag) {
    const next = x + direction * dt * .00027;
    position(next);
    if (next !== x) direction *= -1;
  }
  paint();
  raf = requestAnimationFrame(tick);
}
function setPlayback(on) {
  playing = on;
  cancelAnimationFrame(raf);
  stamp = 0;
  play.classList.toggle('stopped',!on);
  play.title = on ? '暂停' : '播放';
  play.setAttribute('aria-label',play.title);
  if (on && !document.hidden) raf = requestAnimationFrame(tick);
}
async function select(action, auto = true) {
  const current = ++ticket;
  const notice = get('notice');
  notice.hidden = true;
  const waiting = setTimeout(() => {
    if (current === ticket) {
      notice.textContent = '动作加载中…';
      notice.hidden = false;
    }
  },350);
  try {
    const next = await load(action);
    if (current !== ticket) return;
    name = action;
    image = next;
    time = 0;
    seek.max = clips[name].count-1;
    for (const button of buttons) {
      const active = button.dataset.act === name;
      button.setAttribute('aria-pressed',String(active));
      if (active) get('now').textContent = button.textContent;
    }
    paint(true);
    setPlayback(auto);
    notice.hidden = true;
  } catch {
    if (current !== ticket) return;
    notice.textContent = '动作加载失败，请再点一次';
    notice.hidden = false;
  } finally {
    clearTimeout(waiting);
  }
}
buttons.forEach((button, i) => {
  button.style.setProperty('--portrait', (i*20)+'%');
  button.addEventListener('click', () => select(button.dataset.act));
});
play.onclick = () => setPlayback(!playing);
seek.oninput = () => {
  setPlayback(false);
  time = Number(seek.value) * (name === 'failed' ? 140 : 40);
  paint(true);
};
pet.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  pet.setPointerCapture(event.pointerId);
  drag = {id:event.pointerId, start:event.clientX, prev:event.clientX, x, moved:false, name, playing};
});
pet.addEventListener('pointermove',event => {
  if (!drag || event.pointerId !== drag.id) return;
  const distance = event.clientX-drag.start;
  if (!drag.moved && Math.abs(distance)<5) return;
  if (!drag.moved) {
    pet.classList.add('drag');
    drag.moved = true;
    select('run');
  }
  if (event.clientX !== drag.prev) direction = Math.sign(event.clientX-drag.prev);
  drag.prev = event.clientX;
  position(drag.x+distance/stage.offsetWidth);
  if (name === 'run') paint(true);
});
function release(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const old = drag;
  drag = null;
  pet.classList.remove('drag');
  if (old.moved) select(old.name === 'run' ? 'idle' : old.name,old.playing);
  else if (event.type === 'pointerup') select('wave');
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) pet.addEventListener(type,release);
pet.onclick = event => { if (event.detail === 0) select('wave'); };
function enlarge(on) {
  document.body.classList.toggle('large',on);
  get('expand').title = on ? '还原舞台' : '放大舞台';
  get('expand').setAttribute('aria-label',get('expand').title);
  for (const node of document.querySelectorAll('nav,header,#clips')) node.inert = on;
  position(x);
}
get('expand').onclick = () => enlarge(!document.body.classList.contains('large'));
window.addEventListener('keydown',event => {
  if (event.key === 'Escape' && document.body.classList.contains('large')) enlarge(false);
});
window.addEventListener('resize',() => position(x));
document.addEventListener('visibilitychange',() => setPlayback(playing));
get('notes').onclick = () => document.querySelector('dialog').showModal();
select('work',playing).then(() => {
  if (!navigator.connection?.saveData) {
    for (const id of ['run','wave']) load(id).catch(() => {});
  }
});
