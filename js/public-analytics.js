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

    function trackPublicView() {
      const marker = document.querySelector('[data-analytics-path]');
      if (!marker || marker.dataset.counted || navigator.doNotTrack === '1') return;
      const path = marker.dataset.analyticsPath;
      if (location.pathname.replace(/index\.html$/, '') !== path) return;
      marker.dataset.counted = '1';
      const title = document.title;
      const navigation = performance.getEntriesByType('navigation')[0];
      let referrer = '';
      if (document.referrer && navigation && new URL(navigation.name).pathname === location.pathname) {
        const source = new URL(document.referrer);
        if (/^https?:$/.test(source.protocol) && source.origin !== location.origin) referrer = source.origin;
      }
      loadUmami(marker.dataset.websiteId).then(umami => {
        umami?.track(payload => ({ ...payload, url: path, title, referrer }));
      });
    }

    window.ylunaPublicAnalytics = trackPublicView;
    document.addEventListener('pjax:complete', trackPublicView);
  }
  window.ylunaPublicAnalytics();
})();
