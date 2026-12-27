'use strict';
(() => {
  const byId = id => document.getElementById(id);
  function choices(id, key, handler) {
    const buttons = Array.from(byId(id).querySelectorAll('button'));
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        handler(button.dataset[key]);
      });
    }
  }

  // The fast sheet and individual 1920 px renders share a square projection.
  const scene = byId('scene'), frame = byId('frame');
  const dialog = byId('theater'), viewer = document.querySelector('.lightbox');
  const fit = byId('fit'), halo = byId('halo'), expand = byId('expand');
  const minus = byId('minus'), plus = byId('plus');
  const hint = byId('hint'), note = byId('lightNote');
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const maxZoom = 5;
  let index = 0, look = 'ice', sheet = '', pending;
  let zoom = 1, cx = .5, cy = .5, closeUp = false;
  const descriptions = {
    day: '开灯 · 日间外观示意。人物和底座用白色，光环用浅色夜光料。',
    ice: '冰蓝余辉 · 转到后面，可以看见和光环连在一起的发光支杆。',
    mint: '绿色余辉 · 发梢上的一抹绿是光环的反光。白模本身不发光。'
  };
  function detail() {
    clearTimeout(pending);
    const src = 'frames/' + look + '-' + index + '.webp';
    const current = frame.querySelector('img');
    if (current.getAttribute('src') === src && (!current.complete || current.naturalWidth)) {
      current.hidden = false;
      return;
    }
    if (sheet === look) current.hidden = true;
    // Avoid downloading every full-size image during a spin.
    pending = setTimeout(async () => {
      const img = new Image();
      img.alt = '';
      img.src = src;
      try {
        await img.decode();
        if (src === 'frames/' + look + '-' + index + '.webp') frame.replaceChildren(img);
      } catch {
        if (sheet !== look && src === 'frames/' + look + '-' + index + '.webp') {
          note.textContent = '画面暂时没有加载好，点灯光按钮重试。';
        }
      }
    }, 125);
  }
  async function show(key) {
    look = key;
    note.textContent = descriptions[key];
    detail();
    if (sheet === key) return;
    const img = new Image();
    img.src = 'frames/' + key + '.webp';
    try {
      await img.decode();
      if (look !== key) return;
      sheet = key;
      frame.style.backgroundImage = 'url("' + img.src + '")';
      detail();
    } catch {
      // detail() also handles rotation if the sheet isn't available.
    }
  }
  function turn(value) {
    index = ((value % 24) + 24) % 24;
    frame.style.backgroundPosition = index % 6 * 20 + '% ' + Math.floor(index / 6) * 100 / 3 + '%';
    byId('degrees').textContent = index * 15 + '°';
    scene.setAttribute('aria-valuenow', index * 15);
    scene.setAttribute('aria-valuetext', '相对初始视角 ' + index * 15 + ' 度');
    if (closeUp) position();
    detail();
  }
  choices('lighting', 'look', show);
  byId('prev').onclick = () => turn(index - 1);
  byId('next').onclick = () => turn(index + 1);

  // The centre is in image coordinates, so resizing and lighting preserve the view.
  function position() {
    if (!scene.clientHeight) return;
    if (closeUp) {
      const azimuth = (27 + index * 15) * Math.PI / 180;
      cx = .5 - (9 * Math.cos(azimuth) - 2 * Math.sin(azimuth)) / 318;
      cy = .179;
    }
    const half = .5 / zoom;
    const limit = clamp(.5 - half * scene.clientWidth / scene.clientHeight, 0, .16);
    cx = zoom === 1 ? .5 : clamp(cx, .5 - limit, .5 + limit);
    cy = clamp(cy, half, 1 - half);
    frame.style.transform = 'scale(' + zoom + ') translate(' + -100*cx + '%, ' + -100*cy + '%)';
  }
  function update() {
    const near = zoom > 1;
    position();
    scene.toggleAttribute('data-zoomed', near);
    fit.setAttribute('aria-pressed', String(!near));
    halo.setAttribute('aria-pressed', String(closeUp));
    minus.disabled = !near;
    plus.disabled = zoom >= maxZoom;
    byId('ratio').textContent = (near && zoom < 1.05 ? zoom.toFixed(2) : zoom.toFixed(1)) + '×';
    hint.firstElementChild.textContent = near ? '拖动平移，点 ‹ › 旋转' : '左右拖动旋转';
    hint.lastElementChild.textContent = near ? '双击看全身' : '双击看细节';
  }
  function focusAt(amount, x, y, head = false) {
    zoom = clamp(amount, 1, maxZoom);
    closeUp = head;
    cx = x;
    cy = y;
    update();
  }
  fit.onclick = () => focusAt(1, .5, .5);
  halo.onclick = () => focusAt(3.3, .5, .179, true);
  minus.onclick = () => focusAt(zoom - .5, cx, cy);
  plus.onclick = () => focusAt(zoom + .5, cx, cy);

  // Anchor the pixel under the mouse or the midpoint between two fingers.
  function offset(point) {
    const box = scene.getBoundingClientRect();
    return {x:(point.clientX - box.left - box.width / 2) / box.height,
            y:(point.clientY - box.top - box.height / 2) / box.height};
  }
  function zoomAt(amount, start, end = start) {
    const from = offset(start), to = offset(end);
    const next = clamp(amount, 1, maxZoom);
    focusAt(next, cx + from.x / zoom - to.x / next, cy + from.y / zoom - to.y / next);
  }
  function toggleAt(point) {
    if (zoom > 1) return fit.click();
    const p = offset(point);
    focusAt(2.6, .5 + p.x, .5 + p.y);
  }
  scene.addEventListener('wheel', e => {
    if (zoom === 1 && e.deltaY > 0 && !e.ctrlKey && !dialog.open) return;
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scene.clientHeight : 1);
    zoomAt(zoom * Math.exp(clamp(-delta * (e.ctrlKey ? .012 : .003), -.5, .5)), e);
  }, {passive:false});
  // Safari on a Mac sends trackpad pinches as gestures instead of wheel events.
  if (window.GestureEvent && !navigator.maxTouchPoints) {
    let initial;
    scene.addEventListener('gesturestart', e => { e.preventDefault(); initial = zoom; });
    scene.addEventListener('gesturechange', e => {
      e.preventDefault();
      if (Number.isFinite(initial * e.scale)) zoomAt(initial * e.scale, e);
    });
  }
  scene.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const action = {
      ArrowLeft:() => turn(index - 1), ArrowRight:() => turn(index + 1),
      Home:() => turn(0), End:() => turn(23), '0':() => fit.click(),
      '+':() => plus.click(), '=':() => plus.click(), '-':() => minus.click(),
      ArrowUp:() => focusAt(zoom, cx, cy - .15 / zoom),
      ArrowDown:() => focusAt(zoom, cx, cy + .15 / zoom)
    }[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  });

  const points = new Map();
  const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const middle = (a,b) => ({clientX:(a.x+b.x)/2, clientY:(a.y+b.y)/2});
  let drag, tap;
  function begin() {
    const [a,b] = points.values();
    if (!a) return;
    drag = {start:a, angle:index, x:cx, y:cy, zoom, time:performance.now(), moved:false};
    if (b) {
      drag.moved = true;
      drag.mid = middle(a,b);
      drag.span = Math.max(1,distance(a,b));
      tap = null;
    }
  }
  scene.addEventListener('pointerdown', e => {
    if (e.button !== 0 || points.size >= 2) return;
    scene.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    begin();
  });
  scene.addEventListener('pointermove', e => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    const [a,b] = points.values();
    if (b) {
      const mid = middle(a,b);
      zoomAt(drag.zoom * distance(a,b) / drag.span, drag.mid, mid);
      drag.mid = mid;
      return;
    }
    if (!drag.moved && distance(a, drag.start) < 4) return;
    drag.moved = true;
    const dx = a.x - drag.start.x, dy = a.y - drag.start.y;
    if (drag.zoom > 1 && !e.shiftKey) {
      const scale = scene.clientHeight * drag.zoom;
      focusAt(drag.zoom, drag.x - dx/scale, drag.y - dy/scale);
    } else {
      const i = drag.angle + Math.round(dx * 22 / scene.clientWidth);
      if ((i % 24 + 24) % 24 !== index) turn(i);
    }
  });
  function release(e) {
    if (!points.delete(e.pointerId)) return;
    if (!drag.moved && e.type === 'pointerup' && performance.now() - drag.time < 350) {
      if (tap && e.timeStamp - tap.timeStamp < 360 && distance(e,tap) < 26) {
        toggleAt(e);
        tap = null;
      } else tap = e;
    } else tap = null;
    if (points.size) {
      begin();
      drag.moved = true;
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) scene.addEventListener(type, release);

  const home = byId('viewerHome');
  function expandLabel(text) {
    expand.title = text;
    expand.setAttribute('aria-label', text);
  }
  expand.onclick = () => {
    if (dialog.open) return dialog.close();
    home.style.height = home.clientHeight + 'px';
    dialog.append(viewer);
    expandLabel('退出全屏');
    dialog.showModal();
    scene.focus({preventScroll:true});
    position();
  };
  dialog.addEventListener('close', () => {
    home.append(viewer);
    home.style.height = '';
    expandLabel('全屏查看');
    position();
    expand.focus({preventScroll:true});
  });
  new ResizeObserver(position).observe(scene);
  show('ice');
  update();

  const data = {
    white:{name:'纯白', total:171.401354, flush:0, tower:0, note:'三盘。头部和光环放一起，身体、底座各一盘。全程用同一卷白料，这是我准备先打的版本。'},
    rim:{name:'仅蓝光环', total:171.276602, flush:0, tower:0, note:'四盘。把光环拿出来单独打，换盘时才换料。总量比纯白少 0.12 克，重新排盘和生成支撑的小差异就足以影响这个数。'},
    duo:{name:'蓝发蓝光环', total:319.065372, flush:132.095945, tower:14.448859, note:'三盘。头发和脸连在一起，第一盘就要在蓝色和白色之间来回切换 258 次。身体、底座还是纯白。'},
    full:{name:'参考六色', total:1533.281218, flush:1199.591734, tower:158.459111, note:'三盘。头部和身体分盘配色，每盘最多四色。头部盘换色 626 次，身体盘换了 1,984 次。'}
  };
  const rate = byId('rate');
  let selected = data.full;
  const fmt = new Intl.NumberFormat('zh-CN', {minimumFractionDigits:2, maximumFractionDigits:2});
  function price() {
    const valid = Number.isFinite(rate.valueAsNumber) && rate.validity.valid;
    byId('costOut').textContent = valid ? '¥' + fmt.format(rate.valueAsNumber * selected.total) : '—';
  }
  function select(key) {
    selected = data[key];
    const {name,total,flush,tower,note} = selected;
    const parts = [total - flush - tower,flush,tower];
    byId('figure').src = key + '.webp';
    byId('figure').alt = name + '版装配预览';
    byId('styleName').textContent = name;
    byId('note').textContent = note;
    ['use','flush','tower'].forEach((id,i) => { byId(id).style.width = parts[i] * 100 / total + '%'; });
    ['used','purged','primed'].forEach((id,i) => { byId(id).textContent = fmt.format(parts[i]) + ' g'; });
    price();
  }
  choices('schemes', 'pick', select);
  select('full');
  rate.oninput = price;

  choices('parts', 'src', src => {
    byId('splitFig').src = src + '.webp';
    byId('splitFig').alt = src === 'split' ? '光环、头部、身体与底座拆开时的定位结构' : '四件白模合拢后的造型';
  });
  choices('versions', 'pass', pass => {
    const after = pass === '1';
    byId('hair').src = 'hair' + pass + '.webp';
    byId('arm').src = 'arm' + pass + '.webp';
    byId('hair').alt = (after ? '调整后' : '调整前') + '的侧面发梢与支撑';
    byId('arm').alt = (after ? '调整后' : '调整前') + '的垂手指尖支撑近接区';
    byId('hairStat').textContent = '头部支撑约 ' + (after ? '0.93' : '5.24') + ' g';
    byId('handStat').textContent = '近接投影约 ' + (after ? '36.11' : '40.65') + ' mm²';
  });
})();
