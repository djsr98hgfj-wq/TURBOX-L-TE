/* TURBOX boot */
(function () {
  'use strict';
  const TB = window.TB;
  let started = false;
  function start(data) {
    if (started) return;
    started = true;
    TB.loadSave(data && data.save);
    TB.run.init();
    TB.initMeta();
    TB.hub.show();
    document.addEventListener('pointerdown', () => TB.audio.unlock(), { passive: true });
    TB.ads.preload();
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) { try { hot.snapshot(() => ({ save: TB.save })); } catch (e) {} }
    setTimeout(() => { if (TB.run.st === 'off' && TB.daily.state().can && !document.querySelector('.mw')) TB.hub.openDaily(); }, 900);
  }
  function boot() {
    const hot = window.claude && window.claude.hot;
    if (hot && hot.ready) { try { hot.ready(start); return; } catch (e) {} }
    start((hot && hot.data) || {});
  }
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load('800 20px "Baloo 2"').catch(() => {}) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).then(boot, boot);
})();
