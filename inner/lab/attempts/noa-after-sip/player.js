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
  if (film.error) { fail(); return; }
  film.controls = false;
  start.hidden = false;
  $('chapters').hidden = false;
  try { setupCaptions(); } catch (_) { subtitles.hidden = true; }
})();
