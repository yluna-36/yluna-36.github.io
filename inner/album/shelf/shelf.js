'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const grid = $('grid'), year = $('year'), kind = $('kind'), viewer = $('viewer');
  const previewUrl = 'https://yluna-meet-20261124-default-rtdb.asia-southeast1.firebasedatabase.app/friendPhotoPreview.json';
  const options = {credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'};
  const cache = new Map();
  let catalog = [], personal = [], selection = [], current = 0, version = 0, session = 0;
  let previewKey, fullUrl, expiry;
  const decode = text => Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
  const url = base64 => URL.createObjectURL(new Blob([decode(base64)], {type:'image/webp'}));
  const importKey = bytes => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);

  async function read(file, key) {
    const response = await fetch('data/' + file, options);
    if (!response.ok) throw Error('Unavailable');
    const data = new Uint8Array(await response.arrayBuffer());
    const clear = await crypto.subtle.decrypt({
      name:'AES-GCM', iv:data.subarray(0,12), additionalData:new TextEncoder().encode('shelf/v1/' + file)
    }, key, data.subarray(12));
    return JSON.parse(new TextDecoder().decode(clear));
  }

  function prepare(rows) {
    for (const photo of rows) {
      photo.src = url(photo.thumb);
      delete photo.thumb;
    }
    return rows;
  }

  function render() {
    const match = photo => (!year.value || photo.year === year.value) && (!kind.value || photo.kind === kind.value);
    const years = new Map();
    for (const photo of catalog.filter(match)) {
      if (!years.has(photo.year)) years.set(photo.year, []);
      years.get(photo.year).push(photo);
    }
    const chapters = Array.from(years);
    const unlocked = personal.filter(match);
    if (unlocked.length) chapters.unshift(['仅本人', unlocked]);
    selection = [];
    const body = document.createDocumentFragment();
    for (const [label, rows] of chapters) {
      const heading = document.createElement('h2'), count = document.createElement('small');
      count.textContent = rows.length + ' 张';
      heading.append(label, count);
      const list = document.createElement('div');
      list.className = 'rows';
      body.append(heading, list);
      for (const photo of rows) {
        const index = selection.push(photo) - 1;
        const button = document.createElement('button'), img = new Image();
        button.type = 'button';
        button.className = 'shot';
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.src = photo.src;
        button.append(img, photo.title);
        button.onclick = () => show(index);
        list.append(button);
      }
    }
    if (!selection.length) {
      const hint = document.createElement('p');
      hint.textContent = '这一年没有这个主题的照片，换个年份看看吧。';
      body.append(hint);
    }
    $('reset').hidden = !year.value && !kind.value;
    $('total').textContent = selection.length + ' 张';
    grid.replaceChildren(body);
  }

  function reset() {
    year.value = kind.value = '';
    render();
  }
  year.onchange = kind.onchange = render;
  $('reset').onclick = reset;
  $('top').onclick = () => window.scrollTo(0,0);

  function clearSlide() {
    version++;
    $('full').removeAttribute('src');
    $('full').alt = $('notice').textContent = $('caption').textContent = $('counter').textContent = '';
    if (fullUrl) URL.revokeObjectURL(fullUrl);
    fullUrl = null;
  }

  async function show(index) {
    clearSlide();
    const request = version;
    current = (index + selection.length) % selection.length;
    const photo = selection[current];
    $('full').alt = photo.title;
    $('full').src = photo.src;
    $('caption').textContent = photo.year + '　' + photo.title;
    $('counter').textContent = (current + 1) + ' / ' + selection.length;
    if (!viewer.open) viewer.showModal();
    try {
      let image = photo.image;
      if (photo.file) {
        $('notice').textContent = '加载大图…';
        const file = photo.file;
        if (!cache.has(file)) {
          const part = read(file, previewKey).catch(error => {
            if (cache.get(file) === part) cache.delete(file);
            throw error;
          });
          cache.set(file, part);
          if (cache.size > 3) cache.delete(cache.keys().next().value);
        }
        image = (await cache.get(file))[photo.offset];
      }
      if (version !== request || !viewer.open) return;
      fullUrl = url(image);
      $('full').src = fullUrl;
      $('notice').textContent = '';
    } catch {
      if (version === request) $('notice').textContent = '暂时只能查看预览图';
    }
  }
  $('close').onclick = () => viewer.close();
  viewer.onclose = () => { if (!viewer.open) clearSlide(); };
  $('prev').onclick = () => show(current - 1);
  $('next').onclick = () => show(current + 1);
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  };
  let touch;
  $('stage').ontouchstart = e => { touch = e.touches.length === 1 ? e.touches[0] : null; };
  $('stage').ontouchcancel = () => { touch = null; };
  $('stage').ontouchend = e => {
    if (!touch || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  };

  function lock() {
    session++;
    clearTimeout(expiry);
    if (!personal.length) return;
    if (viewer.open) viewer.close();
    clearSlide();
    for (const row of personal) URL.revokeObjectURL(row.src);
    personal = [];
    $('lock').hidden = true;
    reset();
  }
  function promptKey() {
    if (location.hash !== '#unlock' || !catalog.length || personal.length) return;
    history.replaceState(null,'',location.pathname);
    $('gate').hidden = false;
    $('feedback').textContent = '文件只在当前页面读取，不会上传。切到后台或五分钟后自动锁定。';
    $('gate').scrollIntoView({block:'center'});
  }
  async function unlock(file) {
    const stamp = ++session;
    $('keyfile').value = '';
    try {
      if (!file || file.size !== 32) throw Error();
      $('feedback').textContent = '正在本机解锁…';
      const bytes = new Uint8Array(await file.arrayBuffer());
      const key = await importKey(bytes);
      bytes.fill(0);
      const rows = await read('folio.bin',key);
      if (stamp !== session || document.hidden) throw Error();
      personal = prepare(rows);
      $('gate').hidden = true;
      $('lock').hidden = false;
      reset();
      $('controls').scrollIntoView({block:'start'});
      expiry = setTimeout(lock, 300000);
    } catch {
      if (!personal.length) $('feedback').textContent = '未能解锁，请检查密钥文件和网络。';
    }
  }
  $('keyfile').onchange = event => unlock(event.target.files[0]);
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => {
    e.preventDefault();
    if (!$('gate').hidden) unlock(e.dataTransfer.files[0]);
  });
  $('lock').onclick = lock;
  window.addEventListener('hashchange', promptKey);
  window.addEventListener('pagehide', lock);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lock(); });

  async function open() {
    const grant = await fetch(previewUrl, {...options,cache:'no-store'});
    if (!grant.ok) throw Error();
    previewKey = await importKey(decode(await grant.json()));
    catalog = prepare(await read('catalog.bin', previewKey));
    for (const item of new Set(catalog.map(p => p.year))) year.add(new Option(item + ' 年',item));
    for (const item of new Set(catalog.map(p => p.kind))) kind.add(new Option(item,item));
    const cover = catalog.find(p => p.cover);
    $('cover').querySelector('img').src = cover.src;
    $('cover').onclick = () => {
      if (!selection.includes(cover)) reset();
      show(selection.indexOf(cover));
    };
    $('cover').hidden = $('controls').hidden = false;
    $('loading').hidden = true;
    reset();
    promptKey();
  }
  open().catch(() => { $('loading').textContent = '暂时无法打开相册，请稍后刷新重试。'; });
})();
