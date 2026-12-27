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

  // Each sheet contains the same 24 fixed projections, in six columns.
  const scene = byId('scene');
  const views = new Map();
  let look = 'ice';
  let index = 0;
  let drag = null;
  const descriptions = {
    day: '开灯 · 日间外观示意。人物和底座用白色，光环用浅色夜光料。',
    ice: '冰蓝余辉 · 转到后面，可以看见和光环连在一起的发光支杆。',
    mint: '绿色余辉 · 发梢上的一抹绿是光环的反光。白模本身不发光。'
  };
  function picture(key) {
    if (views.has(key)) return views.get(key);
    const img = new Image();
    img.src = key + '.webp';
    const load = img.decode().then(() => img);
    views.set(key, load);
    return load;
  }
  function orient() {
    const x = (index % 6) * 20;
    const y = Math.floor(index / 6) * 100 / 3;
    scene.style.backgroundPosition = x + '% ' + y + '%';
    byId('degrees').textContent = index * 15 + '°';
    scene.setAttribute('aria-valuenow', index * 15);
    scene.setAttribute('aria-valuetext', '相对初始视角 ' + index * 15 + ' 度');
  }
  async function show(key) {
    look = key;
    try {
      const img = await picture(key);
      if (key !== look) return;
      scene.style.backgroundImage = 'url("' + img.src + '")';
      byId('front').hidden = true;
      byId('lightNote').textContent = descriptions[key];
      orient();
    } catch {
      if (key !== look) return;
      views.delete(key);
      byId('lightNote').textContent = '这个视角暂时没有加载好，点颜色可以重试。';
    }
  }
  function turn(i) {
    index = ((i % 24) + 24) % 24;
    orient();
  }
  choices('lighting', 'look', show);
  byId('prev').onclick = () => turn(index - 1);
  byId('next').onclick = () => turn(index + 1);
  scene.addEventListener('keydown', e => {
    const target = {ArrowLeft:index-1, ArrowRight:index+1, ArrowUp:index+1, ArrowDown:index-1, Home:0, End:23}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    turn(target);
  });
  scene.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || !e.isPrimary || e.button !== 0) return;
    scene.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, idx:index, id:e.pointerId};
  });
  scene.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    turn(drag.idx + Math.round((e.clientX - drag.x) * 22 / scene.clientWidth));
  });
  scene.addEventListener('lostpointercapture', () => { drag = null; });
  show('ice');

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
