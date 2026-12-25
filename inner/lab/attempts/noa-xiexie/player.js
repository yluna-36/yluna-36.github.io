'use strict';
const film = document.getElementById('film');
const cover = document.getElementById('cover');
const message = document.getElementById('message');
const chapters = document.querySelector('.chapters');
const cues = Array.from(chapters.querySelectorAll('button[data-frame]'));

function markChapter() {
  const current = Math.floor(film.currentTime * 24 + 0.001);
  const index = cues.filter(b => Number(b.dataset.frame) <= current).length - 1;
  cues.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}

function unavailable() {
  message.textContent = '暂时无法播放。可以用上方的链接下载 MP4 观看。';
}
function start(frame) {
  const firstPlay = !cover.hidden;
  cover.hidden = true;
  film.controls = true;
  if (firstPlay) film.focus({preventScroll:true});
  if (frame != null) film.currentTime = frame / 24;
  if (matchMedia('(max-width: 1000px)').matches && film.getBoundingClientRect().top < 0) {
    film.scrollIntoView({block:'center'});
  }
  const play = film.play();
  if (play) play.catch(error => {
    if (error.name === 'NotAllowedError') message.textContent = '请点播放器上的播放键继续。';
    else if (error.name !== 'AbortError') unavailable();
  });
}

if (film.canPlayType('video/mp4')) {
  film.controls = false;
  cover.hidden = false;
  chapters.hidden = false;
  cover.addEventListener('click', () => start(0));
  cues.forEach(button => button.addEventListener('click', () => start(Number(button.dataset.frame))));
  film.addEventListener('playing', () => { message.textContent = ''; });
  film.addEventListener('play', () => { cover.hidden = true; film.controls = true; });
  film.addEventListener('error', unavailable);
  for (const event of ['timeupdate','seeked','play']) film.addEventListener(event, markChapter);
  markChapter();
}
