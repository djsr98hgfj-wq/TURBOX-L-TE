/* TURBOX LİTE boot: load the save, start WebGL, wire the input, run the frame loop and keep the
   frame rate up by stepping the graphics level down on slow phones. */
(function () {
  'use strict';
  const TB = window.TB, R = TB.R, W = TB.W, U = TB.U;
  const $ = TB.$;
  const S = () => TB.save;

  TB.loadSave();
  if (!R.init($('gl'))) { $('fail').classList.add('on'); return; }

  // ---------------------------------------------------------------- graphics level: auto, low, medium, high
  const mobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  let auto = true, autoCap = 2;
  function guess() {
    const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    if (mobile && (mem <= 2 || cores <= 4)) return 0;
    return mobile ? 1 : 2;
  }
  TB.applyQuality = function () {
    const g = S().set.gfx;
    auto = g === 'auto' || g == null;
    R.quality = auto ? Math.min(autoCap, guess()) : U.clamp(Number(g) || 0, 0, 2);
    win.t = 0; win.n = 0;
  };
  // average frame time over a few seconds; in auto mode drop one level when it is too slow
  const win = { t: 0, n: 0 };
  function watchFps(dt) {
    if (!auto || document.hidden) return;
    win.t += dt; win.n++;
    if (win.t < 3) return;
    const fps = win.n / win.t;
    win.t = 0; win.n = 0;
    if (fps < 40 && R.quality > 0) { R.quality--; autoCap = R.quality; }
  }
  TB.applyQuality();

  // ---------------------------------------------------------------- input and screens
  TB.IN.attach($('zone'), $('jumpB'), $('joy'), $('joy').querySelector('i'));
  TB.home.init();
  TB.homeScene.enter();
  TB.home.show();
  TB.ads.preload();
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' && e.code !== 'KeyP') return;
    const G = TB.G;
    if (G.st === 'play') G.pause(); else if (G.st === 'pause') G.resume();
  });
  // first visit of the day: show the daily gift
  setTimeout(() => { if (!TB.G.busy() && TB.daily.state().can && !document.querySelector('.mw')) TB.openDaily(); }, 900);

  // ---------------------------------------------------------------- frame loop
  let last = performance.now(), errs = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    try {
      const G = TB.G;
      R.dyn.begin();
      if (G.m && G.p) { G.update(dt); G.draw(R.dyn); }
      else { TB.homeScene.update(dt); TB.homeScene.draw(R.dyn); }
      R.render(W.extra.length ? [W.stat].concat(W.extra) : [W.stat], R.env);
      W.updateLabels();
      watchFps(dt);
    } catch (e) {
      if (errs++ < 20) console.error(e);
    }
  }
  requestAnimationFrame(frame);
  TB.booted = true;
})();
