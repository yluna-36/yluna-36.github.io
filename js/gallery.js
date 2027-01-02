(function () {
  'use strict';
  // The theme re-executes page scripts during PJAX navigation.
  if (window.__ylunaGallery) {
    window.__ylunaGallery.refresh();
    return;
  }
  let current = null;

  function init() {
    const root = document.querySelector('.gallery-page');
    if (current?.root === root) { current.sync(); return; }
    if (current) { current.destroy(); current = null; }
    if (!root) return;

    const dialog = root.querySelector('.gallery-viewer');
    const image = root.querySelector('.gallery-full-image');
    const status = root.querySelector('.gallery-viewer-status');
    const position = root.querySelector('.gallery-position');
    const title = root.querySelector('#gallery-viewer-title');
    const original = root.querySelector('.gallery-original');
    const previous = root.querySelector('.gallery-prev');
    const next = root.querySelector('.gallery-next');
    const buttons = Array.from(root.querySelectorAll('.gallery-open'));
    const directory = root.querySelector('.gallery-directory');
    const navigation = root.querySelector('.gallery-categories');
    const friends = document.createElement('a');
    friends.textContent = '朋友相册';
    friends.className = 'friend-album-link';
    friends.href = '/inner/album/';
    friends.dataset.pjaxState = 'native';
    const back = root.querySelector('.gallery-back');
    const pagination = root.querySelector('.gallery-pagination');
    const categories = Array.from(root.querySelectorAll('[data-category]'));
    const albums = Array.from(root.querySelectorAll('[data-album]'));
    const albumById = new Map(albums.map(album => [album.id, album]));
    albums.forEach(album => albumById.set(album.getAttribute('aria-labelledby'), album));
    const tiles = Array.from(root.querySelectorAll('[data-album-link]'));
    const journeys = root.querySelector('.journeys');
    const travelEntry = root.querySelector('.journey-entry');
    function filterTrips(year) {
      if (!journeys || journeys.hidden) return;
      journeys.querySelectorAll('[data-journey-year]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.journeyYear === year));
      });
      journeys.querySelectorAll('.journey-card').forEach(card => {
        card.hidden = Boolean(year && card.dataset.year !== year);
        const cover = card.querySelector('img');
        if (!card.hidden && !cover.hasAttribute('src')) cover.src = cover.dataset.journeyCover;
      });
    }
    journeys?.querySelectorAll('[data-journey-year]').forEach(button => {
      button.onclick = () => filterTrips(button.dataset.journeyYear);
    });
    const shelf = document.createElement('a');
    shelf.href = '/inner/album/shelf/';
    shelf.className = 'journey-entry secret-gallery-group';
    shelf.dataset.pjax = 'false';
    shelf.dataset.pjaxState = 'native';
    const shelfTitle = document.createElement('span');
    shelfTitle.textContent = '家里的二次元';
    const shelfSubtitle = document.createElement('span');
    shelfSubtitle.textContent = '2016 — 2027　手办、毛绒和周边 →';
    shelf.append(shelfTitle, shelfSubtitle);
    const pageSize = 8;
    let selection = [];
    let index = 0;
    let opener = null;
    let previousDirectory = '';
    const permitted = button => !button.closest('.secret-gallery-group') || document.body.classList.contains('inner-site-active');
    const visible = button => permitted(button) && !button.closest('[data-album]')?.hidden;
    const route = (category, page = 1) => `#${category}${page > 1 ? `/${page}` : ''}`;

    function close() { if (dialog.open) dialog.close(); }
    function renderDirectory() {
      if (!directory) return null;
      const hash = window.location.hash.slice(1);
      const target = albumById.get(hash);
      const active = target && permitted(target) ? target : null;
      const [requestedCategory, requestedPage] = hash.split('/');
      const available = tiles.filter(tile => permitted(tile));
      const categoryFor = tile => albumById.get(tile.dataset.albumLink).dataset.album;
      const category = active?.dataset.album || (categories.some(link =>
        !link.hidden && link.dataset.category === requestedCategory) ? requestedCategory : 'albums');
      const matching = available.filter(tile => category === 'albums' || categoryFor(tile) === category);
      const pages = Math.max(1, Math.ceil(matching.length / pageSize));
      const page = /^\d+$/.test(requestedPage || '') ? Math.min(pages, Math.max(1, Number(requestedPage))) : 1;
      const visibleTiles = new Set(active ? [] : matching.slice((page - 1) * pageSize, page * pageSize));

      if (document.body.classList.contains('inner-site-active')) {
        if (!friends.isConnected) navigation.append(friends);
        if (!shelf.isConnected) directory.prepend(shelf);
        shelf.hidden = Boolean(active) || page !== 1 || !['albums', 'anime'].includes(category);
      } else {
        shelf.remove();
        friends.remove();
      }
      navigation.hidden = false;
      directory.hidden = Boolean(active);
      if (travelEntry) travelEntry.hidden = Boolean(active) || category !== 'albums' || page !== 1;
      if (journeys) {
        journeys.hidden = Boolean(active) || category !== 'travel';
        filterTrips(journeys.querySelector('[aria-pressed="true"]')?.dataset.journeyYear || '');
      }
      back.hidden = !active;
      if (active) back.href = previousDirectory || route(category);
      else previousDirectory = route(category, page);
      categories.forEach(link => {
        if (link.dataset.category === category) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      albums.forEach(album => { album.hidden = album !== active; });
      tiles.forEach(tile => {
        tile.hidden = !visibleTiles.has(tile);
        const cover = tile.querySelector('img');
        if (!tile.hidden && !cover.hasAttribute('src')) cover.src = cover.dataset.cover;
        if (!permitted(tile)) cover.removeAttribute('src');
      });

      const empty = root.querySelector('.gallery-empty');
      if (empty) empty.hidden = true;
      directory.querySelector('.gallery-directory-empty').hidden = matching.length > 0;
      pagination.hidden = Boolean(active) || pages === 1;
      const previousPage = pagination.querySelector('.gallery-page-prev');
      const nextPage = pagination.querySelector('.gallery-page-next');
      previousPage.hidden = page === 1;
      nextPage.hidden = page === pages;
      previousPage.href = route(category, page - 1);
      nextPage.href = route(category, page + 1);
      pagination.querySelector('.gallery-page-indicator').textContent = `第 ${page} 页，共 ${pages} 页`;
      return active;
    }
    function sync() {
      const active = renderDirectory();
      buttons.forEach(button => {
        const thumbnail = button.querySelector('img');
        if (visible(button)) {
          if (!thumbnail.hasAttribute('src')) thumbnail.src = button.dataset.gallerySrc;
        } else thumbnail.removeAttribute('src');
      });
      if (dialog.open && selection[index] && !visible(selection[index])) close();
      return active;
    }
    function navigate() {
      const active = sync();
      const destination = active ? back : navigation;
      if (window.location.hash && destination) destination.scrollIntoView({ block: 'start' });
    }
    function show(number) {
      index = (number + selection.length) % selection.length;
      const button = selection[index];
      const name = button.dataset.galleryTitle;
      title.textContent = name;
      const description = root.querySelector('.gallery-viewer-description');
      description.textContent = button.dataset.galleryDescription || '';
      description.hidden = !description.textContent;
      original.href = button.dataset.galleryOriginal || button.dataset.gallerySrc;
      image.alt = name;
      image.style.visibility = 'hidden';
      delete status.dataset.preview;
      status.textContent = button.dataset.galleryOriginal ? '全尺寸图片加载中…' : '图片加载中…';
      image.src = original.href;
      position.textContent = `${index + 1} / ${selection.length}`;
      previous.hidden = next.hidden = selection.length < 2;
    }
    image.addEventListener('load', () => {
      image.style.visibility = 'visible';
      status.textContent = status.dataset.preview ? '当前显示缩略图，全尺寸图片暂时无法加载。' : '';
    });
    image.addEventListener('error', () => {
      const button = selection[index];
      if (button?.dataset.galleryOriginal && !status.dataset.preview) {
        status.dataset.preview = 'true';
        status.textContent = '全尺寸图片暂时无法加载，正在加载缩略图…';
        image.src = button.dataset.gallerySrc;
        return;
      }
      image.style.visibility = 'hidden';
      delete status.dataset.preview;
      status.textContent = '图片暂时无法加载，可以在新标签页重试。';
    });
    buttons.forEach(button => {
      const thumbnail = button.querySelector('img');
      thumbnail.addEventListener('error', () => button.classList.add('is-unavailable'));
      thumbnail.addEventListener('load', () => button.classList.remove('is-unavailable'));
      button.addEventListener('click', () => {
        if (!visible(button)) return;
        if (typeof dialog.showModal !== 'function') {
          window.open(button.dataset.galleryOriginal || button.dataset.gallerySrc, '_blank', 'noopener');
          return;
        }
        selection = buttons.filter(visible);
        opener = button;
        show(selection.indexOf(button));
        dialog.showModal();
        document.body.classList.add('gallery-viewer-open');
      });
    });
    root.querySelector('.gallery-close').addEventListener('click', close);
    previous.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('gallery-viewer-open');
      if (opener?.isConnected && visible(opener)) opener.focus({ preventScroll: true });
    });
    dialog.addEventListener('keydown', event => {
      if (selection.length < 2) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    let touch = null;
    const stage = root.querySelector('.gallery-viewer-stage');
    stage.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    stage.addEventListener('touchend', event => {
      if (!touch || selection.length < 2 || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      touch = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    stage.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('hashchange', navigate);
    current = {
      root, sync, close,
      destroy() {
        observer.disconnect();
        window.removeEventListener('hashchange', navigate);
        close();
        document.body.classList.remove('gallery-viewer-open');
      }
    };
    navigate();
  }
  function refresh() { queueMicrotask(init); }
  window.__ylunaGallery = { refresh };
  document.addEventListener('DOMContentLoaded', refresh);
  window.addEventListener('pjax:complete', refresh);
  document.addEventListener('pjax:send', () => current?.close());
  refresh();
})();
