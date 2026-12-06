// Keep replaces the .pjax fragment on navigation. Each public view gets a new marker.
(() => {
  if (location.hostname !== 'yluna-36.github.io' || window.top !== window.self) return;

  if (!window.ylunaPublicAnalytics) {
    let library;
    function loadUmami(websiteId) {
      if (!library) {
        library = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cloud.umami.is/script.js';
          script.dataset.websiteId = websiteId;
          script.dataset.autoTrack = 'false';
          script.dataset.doNotTrack = 'true';
          script.dataset.excludeSearch = 'true';
          script.dataset.excludeHash = 'true';
          script.referrerPolicy = 'no-referrer';
          script.onload = () => resolve(window.umami);
          script.onerror = reject;
          document.head.append(script);
        }).catch(() => { library = undefined; });
      }
      return library;
    }

    const haloPath = '/about/';
    const articlePath = '/2026/12/05/ako-halo-icon/';
    const sheetUrl = 'https://static.kivo.wiki/files/10355/XxHBpFDUepOjNW8WGRhKndyi5V8TqIuO.png';
    // Shared across tabs. Keep only action flags and the last active time.
    let visit = {};
    function touchVisit(action) {
      try { visit = JSON.parse(localStorage.getItem('yluna-work-events') || '{}') || {}; } catch {}
      const now = Date.now();
      if (!visit.last || now - visit.last >= 30 * 60 * 1000) visit = {};
      const first = !action || !visit[action];
      visit.last = now;
      if (action) visit[action] = true;
      try { localStorage.setItem('yluna-work-events', JSON.stringify(visit)); } catch {}
      return first;
    }

    function track(name = '', requiredPath = '') {
      const marker = document.querySelector('[data-analytics-path]');
      if (!marker || navigator.doNotTrack === '1') return;
      const path = marker.dataset.analyticsPath;
      if (location.pathname.replace(/index\.html$/, '') !== path) return;
      if (name) {
        if (path !== requiredPath || !touchVisit(name)) return;
      } else {
        if (marker.dataset.counted) return;
        marker.dataset.counted = '1';
        touchVisit();
      }
      const title = document.title;
      const navigation = performance.getEntriesByType('navigation')[0];
      let referrer = '';
      if (document.referrer && navigation && new URL(navigation.name).pathname === location.pathname) {
        const source = new URL(document.referrer);
        if (/^https?:$/.test(source.protocol) && source.origin !== location.origin) referrer = source.origin;
      }
      loadUmami(marker.dataset.websiteId).then(umami => {
        umami?.track(payload => ({ ...payload, url: path, title, referrer, ...(name ? {name} : {}) }));
      });
    }

    function trackPublicView() { track(); }
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.data !== 'yluna:halo-rotate') return;
      const cover = document.querySelector('iframe.page-cover[src="/home-lab/halo-cover.html"]');
      if (cover && event.source === cover.contentWindow) track('halo_rotate', haloPath);
    });
    function trackSheet(event) {
      if (event.type === 'auxclick' ? event.button !== 1 : event.button !== 0) return;
      if (event.target.closest?.('a[href]')?.href === sheetUrl) track('ako_sheet_open', articlePath);
    }
    document.addEventListener('click', trackSheet, true);
    document.addEventListener('auxclick', trackSheet, true);
    window.ylunaPublicAnalytics = trackPublicView;
    document.addEventListener('pjax:complete', trackPublicView);
  }
  window.ylunaPublicAnalytics();
})();
