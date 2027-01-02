(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const film = $('film'), start = $('start'), message = $('message'), subtitles = $('sub');
  const buttons = Array.from($('chapters').querySelectorAll('button'));
  const captions = [
    [0.240, 2.008, '老师，晚上好。'],
    [2.200, 4.508, '今天也忙到这么晚呀？'],
    [4.980, 7.678, '来，给你留了一杯汽水。'],
    [36.910, 39.358, '小心哦，杯子有点凉。'],
    [39.740, 42.878, '对了，今天过得怎么样？']
  ];
  let track, pending = null, generation = 0;
  function update() {
    const t = pending ?? film.currentTime;
    buttons.forEach((item, i) => {
      if (+item.dataset.at <= t && (!buttons[i + 1] || t < +buttons[i + 1].dataset.at)) {
        item.setAttribute('aria-current', 'true');
      } else item.removeAttribute('aria-current');
    });
  }
  function preventDoubleCaptions() {
    if (!track) return;
    for (const item of Array.from(film.textTracks)) {
      if (item !== track && ['subtitles','captions'].includes(item.kind) && item.mode === 'showing') {
        track.mode = 'disabled';
        track = item;
        break;
      }
    }
    subtitles.setAttribute('aria-pressed', String(track.mode === 'showing'));
  }
  function setupCaptions() {
    const native = Array.from(film.textTracks).find(t => ['subtitles','captions'].includes(t.kind) && /^zh/.test(t.language));
    if (native) track = native;
    else if (window.VTTCue && film.addTextTrack) {
      track = film.addTextTrack('subtitles','中文','zh-CN');
      for (const line of captions) track.addCue(new VTTCue(...line));
    }
    if (track) {
      track.mode = 'showing';
      subtitles.hidden = false;
      film.textTracks.addEventListener('change', preventDoubleCaptions);
      subtitles.addEventListener('click', () => {
        track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
        preventDoubleCaptions();
      });
    }
  }
  function seek() {
    if (pending === null || film.readyState < 1) return;
    film.currentTime = pending;
    pending = null;
  }
  function fail() {
    start.hidden = true;
    film.controls = true;
    message.textContent = '这段视频暂时无法播放，可以下载 MP4 后观看。';
  }
  async function play(at) {
    const thisPlay = ++generation;
    pending = at;
    start.hidden = true;
    film.controls = true;
    message.textContent = '';
    update();
    try {
      seek();
      await film.play();
    } catch (e) {
      if (thisPlay !== generation || e.name === 'AbortError') return;
      if (film.error) fail();
      else message.textContent = '请轻点播放器里的播放键继续。';
    }
  }
  start.addEventListener('click', () => {
    play(0);
    film.focus({preventScroll:true});
  });
  buttons.forEach(button => button.addEventListener('click', () => play(+button.dataset.at)));
  film.addEventListener('loadedmetadata', () => { seek(); preventDoubleCaptions(); });
  film.addEventListener('timeupdate', update);
  film.addEventListener('seeked', update);
  film.addEventListener('play', () => { start.hidden = true; film.controls = true; message.textContent = ''; });
  film.addEventListener('ended', () => {
    if (document.fullscreenElement || film.webkitDisplayingFullscreen) return;
    film.controls = false;
    $('verb').textContent = '再看一次';
    start.setAttribute('aria-label', '再看一次《一口汽水之后》');
    start.hidden = false;
  });
  film.addEventListener('error', fail);
  // Keep one same-origin character stage for the whole visit. The movie
  // keeps its own playhead, captions and controls while the story is visible.
  const seat=$('takeSeat'),holder=$('interactive'),back=$('returnFilm'),child=$('table');
  const frame=film.closest('.frame'),bar=subtitles.closest('.bar'),invite=$('whilePlaying');
  const intro=$('line').textContent;
  function offer(){
    if(!holder.hidden)return;
    seat.hidden=start.hidden;
    invite.hidden=!start.hidden;
  }
  function fit(){
   if(holder.hidden)return;
   const w=holder.clientWidth,viewport=window.visualViewport?.height||innerHeight;
   const keyOpen=viewport<innerHeight*.79;
   const ideal=w<540?Math.max(w*.99+300,540):w*.5625+308;
   const h=Math.floor(Math.max(224,Math.min(ideal,viewport-(keyOpen?0:12))));
   child.style.height=h+'px';
   if(keyOpen&&document.activeElement===child)child.scrollIntoView({block:'start'});
  }
  function movie(showFocus=true){
   if(holder.hidden)return;
   holder.hidden=child.hidden=true;
   child.dispatchEvent(new Event('movie-visibility'));
   frame.hidden=bar.hidden=false;$('line').textContent=intro;offer();
   if(showFocus){(seat.hidden?invite:seat).focus({preventScroll:true});frame.scrollIntoView({block:'nearest'})}
  }
  function enter(){
   ++generation;film.pause();frame.hidden=bar.hidden=true;
   holder.hidden=child.hidden=false;
   $('line').textContent='“这一次，换我听你说。”';
   fit();
   if(!child.hasAttribute('src'))child.src='./play/?film&v=dialogue33';
   else child.dispatchEvent(new Event('movie-visibility'));
   child.focus({preventScroll:true});
   const rect=child.getBoundingClientRect();
   if(rect.top<0||rect.bottom>innerHeight)child.scrollIntoView({block:'start'});
  }
  for(const b of [seat,invite])b.addEventListener('click',enter);
  child.addEventListener('return-to-movie',()=>movie());
  back.addEventListener('click',()=>movie());
  window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
  for(const b of buttons)b.addEventListener('click',()=>movie(false),true);
  film.addEventListener('play',()=>{if(!holder.hidden)film.pause();else offer()});
  for(const type of ['ended','error','pause'])film.addEventListener(type,offer);
  if(film.error){fail();offer();return}
  film.controls = false;
  start.hidden = false;
  $('chapters').hidden = false;
  offer();
  try { setupCaptions(); } catch (_) { subtitles.hidden = true; }
})();
