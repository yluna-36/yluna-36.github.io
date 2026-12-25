'use strict';
const get = id => document.getElementById(id);
const stage = get('stage');
const pet = get('pet');
const canvas = pet.querySelector('canvas');
const ctx = canvas.getContext('2d');
const play = get('play');
const seek = get('seek');
const speed = get('speed');
const clips = get('clips');
const notice = get('notice');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const solo = {idle:125,work:100,wave:32,cheer:65,run:25,failed:8};
const daily = ['idle','paperwork','glance','nap','wave','review','run','failed'];
const shows = {
  uniform:['rice','lion','vacation','night'],
  evening:['recital','piano','page','coda','stand','bow']
};
const labels = {
  idle:'待机',work:'写笔记',wave:'挥手',cheer:'欢呼',run:'跑步',failed:'沮丧',
  paperwork:'一起批文件',glance:'悄悄对视',nap:'靠肩小憩',review:'审阅文件',
  rice:'递饭团',lion:'舞狮敲鼓',vacation:'委员长，去看海！',night:'夜班收工',
  recital:'钢琴小夜曲',piano:'日奈弹琴',page:'亚子翻谱',coda:'续奏与收音',stand:'离座致意',bow:'双人谢幕'
};
const defaults = {noa:'work',uniform:'rice',evening:'recital'};
let cast = 'noa', name = 'work', mode = 'daily';
let clip, request, drag;
let x = .5, direction = 1;
let playing = !reduced.matches;
let raf = 0, stamp = 0, time = 0, lastFrame = -1;

function menu() {
  const duo = cast !== 'noa';
  const actions = duo ? (mode==='daily' ? daily : shows[cast]) : Object.keys(solo);
  for (const button of get('cast').children) {
    button.setAttribute('aria-pressed',String(button.dataset.cast===cast));
  }
  get('modes').hidden = !duo;
  for (const button of get('modes').children) {
    button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  }
  const strip = duo ? [...daily,'left',...shows[cast].filter(k=>k!=='recital'),'recital'] : actions;
  if (cast==='uniform') strip.pop();
  clips.classList.toggle('duo',duo);
  clips.dataset.count = actions.length;
  clips.style.setProperty('--portraits','url('+cast+'/portraits.webp)');
  clips.style.setProperty('--strip',strip.length*100+'%');
  clips.replaceChildren();
  for (const key of actions) {
    const button = document.createElement('button');
    button.dataset.act = key;
    button.style.setProperty('--portrait',100*strip.indexOf(key)/(strip.length-1)+'%');
    const title = document.createElement('span');
    title.textContent = labels[key];
    if (key==='recital') {
      const note = document.createElement('small');
      note.textContent = '完整演出';
      title.append(note);
    }
    button.append(document.createElement('i'),title);
    button.setAttribute('aria-pressed',String(key===name));
    clips.append(button);
  }
}

async function loadSolo(key) {
  const image = new Image();
  image.src = key+'.webp';
  await image.decode();
  const count = solo[key];
  const columns = image.naturalWidth/192;
  const step = key==='failed' ? 140 : 40;
  return {
    duration:key==='failed' ? 1220 : count*step,
    frames:Array.from({length:count},(_,i)=>({start:i*step})),
    draw(context,i) {
      context.clearRect(0,0,192,208);
      context.save();
      if (key==='run' && direction<0) {
        context.translate(192,0);
        context.scale(-1,1);
      }
      context.drawImage(image,(i%columns)*192,Math.floor(i/columns)*208,192,208,0,0,192,208);
      context.restore();
      return true;
    },
    dispose() {}
  };
}

async function loadAction(key,signal) {
  if (cast==='noa') return loadSolo(key);
  if (key!=='run') return motion.load(cast,key,signal);
  const [left,right] = await Promise.all(['walk-left','walk-right'].map(k=>motion.load(cast,k,signal)));
  return {
    duration:right.duration, frames:right.frames,
    draw:(...args)=>(direction<0?left:right).draw(...args),
    dispose(){left.dispose();right.dispose();}
  };
}

function position(fraction) {
  const margin = Math.min(.49, pet.offsetWidth*(cast==='noa'?.32:.46)/stage.offsetWidth);
  x = Math.max(margin,Math.min(1-margin,fraction));
  pet.style.left = x*100+'%';
}
function paint(force=false) {
  if (!clip) return;
  const frames = clip.frames;
  let i = 0;
  while (i+1<frames.length && frames[i+1].start<=time) i++;
  if (!force && i===lastFrame && !frames[i].fade) return;
  try {
    if (!clip.draw(ctx,i,time)) {
      if (!playing) raf = requestAnimationFrame(()=>paint(true));
      return;
    }
  } catch {
    setPlayback(false);
    notice.textContent = '画面加载失败，请重新点播';
    notice.hidden = false;
    return;
  }
  lastFrame = i;
  seek.value = i;
  seek.style.setProperty('--pct',100*i/(frames.length-1)+'%');
  seek.setAttribute('aria-valuetext','第 '+(i+1)+' 帧，共 '+frames.length+' 帧');
  get('time').textContent = (time/1000).toFixed(2)+' / '+(clip.duration/1000).toFixed(2);
}
function tick(now) {
  if (!playing || !clip || document.hidden) return;
  const dt = stamp ? Math.min(now-stamp,100)*Number(speed.value) : 0;
  stamp = now;
  time = (time+dt)%clip.duration;
  if (name==='run' && !drag) {
    const next = x+direction*dt*.00027;
    position(next);
    if (next!==x) direction *= -1;
  }
  paint();
  if (playing) raf = requestAnimationFrame(tick);
}
function setPlayback(on) {
  playing = on;
  cancelAnimationFrame(raf);
  stamp = 0;
  pet.classList.toggle('breathe',on && name==='idle' && cast!=='noa');
  play.classList.toggle('stopped',!on);
  play.title = on ? '暂停' : '播放';
  play.setAttribute('aria-label',play.title);
  if (on && !document.hidden && clip) raf = requestAnimationFrame(tick);
}

async function select(key,auto=true,resume=0) {
  request?.abort();
  request = new AbortController();
  const {signal} = request;
  setPlayback(false);
  notice.hidden = true;
  play.disabled = seek.disabled = true;
  const waiting = setTimeout(()=>{
    if (!signal.aborted) {
      notice.textContent = '正在准备「'+labels[key]+'」…';
      notice.hidden = false;
    }
  },260);
  try {
    const next = await loadAction(key,signal);
    if (signal.aborted) {next.dispose();return;}
    clip?.dispose();
    clip = next;
    name = key;
    time = resume % clip.duration;
    lastFrame = -1;
    const size = cast==='noa' ? 1 : 2;
    canvas.width = size*192;
    canvas.height = size*208;
    seek.max = clip.frames.length-1;
    for (const button of clips.children) button.setAttribute('aria-pressed',String(button.dataset.act===name));
    get('now').textContent = labels[name];
    pet.classList.toggle('duo',cast!=='noa');
    pet.setAttribute('aria-label',cast==='noa'?'和诺亚打招呼，可左右拖动':'和亚子与日奈打招呼，可左右拖动');
    position(x);
    notice.hidden = true;
    play.disabled = seek.disabled = false;
    setPlayback(auto);
    paint(true);
    if (!drag) history.replaceState(null,'',location.pathname+location.search+'#'+cast+'/'+name);
  } catch {
    if (signal.aborted) return;
    notice.textContent = '动作加载失败，请再点一次';
    notice.hidden = false;
    play.disabled = seek.disabled = !clip;
  } finally {
    clearTimeout(waiting);
  }
}

function switchCast(next,action=defaults[next]) {
  const allowed = next==='noa' ? Object.keys(solo) : [...daily,...shows[next]];
  if (!allowed.includes(action)) action = defaults[next];
  if (cast!==next) {
    clip?.dispose();
    clip = null;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    get('now').textContent = labels[action];
    seek.value = 0;
    seek.style.setProperty('--pct','0%');
    get('time').textContent = '— / —';
    drag = null;
    pet.classList.remove('drag');
    direction = 1;
    position(.5);
  }
  cast = next;
  name = action;
  mode = shows[cast]?.includes(action) ? 'shows' : 'daily';
  menu();
  select(action,!reduced.matches);
}
get('cast').onclick = event => {
  const button = event.target.closest('[data-cast]');
  if (button) switchCast(button.dataset.cast);
};
get('modes').onclick = event => {
  const button = event.target.closest('[data-mode]');
  if (!button) return;
  mode = button.dataset.mode;
  menu();
};
clips.onclick = event => {
  const button = event.target.closest('[data-act]');
  if (button) select(button.dataset.act);
};
play.onclick = () => setPlayback(!playing);
seek.oninput = () => {
  setPlayback(false);
  time = clip.frames[Number(seek.value)].start;
  paint(true);
};
pet.addEventListener('pointerdown',event=>{
  if (!event.isPrimary || event.button!==0 || !clip || play.disabled) return;
  pet.setPointerCapture(event.pointerId);
  drag = {id:event.pointerId,start:event.clientX,prev:event.clientX,x,moved:false,name,playing,time};
});
pet.addEventListener('pointermove',event=>{
  if (!drag || event.pointerId!==drag.id) return;
  const distance = event.clientX-drag.start;
  if (!drag.moved && Math.abs(distance)<5) return;
  if (!drag.moved) {
    pet.classList.add('drag');
    drag.moved = true;
    select('run');
  }
  if (event.clientX!==drag.prev) direction = Math.sign(event.clientX-drag.prev);
  drag.prev = event.clientX;
  position(drag.x+distance/stage.offsetWidth);
  if (name==='run') paint(true);
});
function release(event) {
  if (!drag || event.pointerId!==drag.id) return;
  const old = drag;
  drag = null;
  pet.classList.remove('drag');
  if (old.moved) select(old.name==='run'?'idle':old.name,old.playing,old.time);
  else if (event.type==='pointerup') select('wave');
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) pet.addEventListener(type,release);
pet.onclick = event => {if (event.detail===0) select('wave');};
function enlarge(on) {
  document.body.classList.toggle('large',on);
  get('expand').title = on?'还原舞台':'放大舞台';
  get('expand').setAttribute('aria-label',get('expand').title);
  for (const node of document.querySelectorAll('nav,header,#program')) node.inert = on;
  position(x);
}
get('expand').onclick = () => enlarge(!document.body.classList.contains('large'));
window.addEventListener('keydown',event=>{
  if (event.key==='Escape' && document.body.classList.contains('large')) enlarge(false);
});
window.addEventListener('resize',()=>position(x));
document.addEventListener('visibilitychange',()=>setPlayback(playing));
get('notes').onclick = () => document.querySelector('dialog').showModal();
function route() {
  const [role,action] = location.hash.slice(1).split('/');
  switchCast(Object.hasOwn(defaults,role)?role:'noa',action);
}
window.addEventListener('hashchange',route);
route();
