/* TURBOX game runner: stage sizing, loop, input, start / pause / continue / results flow */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U;
  const $ = (id) => document.getElementById(id);
  let cv, ctx, stage, ov, hScore, hBest, hCoins, hCoinPill;

  const R = (TB.run = {
    st: 'off', def: null, g: null, W: 360, H: 640, k: 1, dpr: 1, t: 0, last: 0, raf: 0,
    score: 0, coins: 0, revived: 0, shakeA: 0, shakeX: 0, shakeY: 0, finalized: false, dirty: true,
  });

  // ---------------------------------------------------------------- API handed to each game
  const api = {
    get W() { return R.W; },
    get H() { return R.H; },
    get t() { return R.t; },
    get score() { return R.score; },
    get best() { return TB.save.best[R.def.id] || 0; },
    setScore(n) {
      n = Math.max(0, Math.floor(n));
      if (n === R.score) return;
      R.score = n;
      hScore.textContent = U.fmt(n);
    },
    addScore(n) { api.setScore(R.score + n); },
    addCoins(n) { R.coins += n == null ? 1 : n; hCoins.textContent = U.fmt(R.coins); TB.sfx.coin(); },
    over() { R.over(); },
    shake(m) { R.shakeA = Math.max(R.shakeA, m); },
    vib(ms) { TB.vib(ms); },
    sfx: TB.sfx,
    event(name, n) { TB.missions.progress('event', n == null ? 1 : n, R.def.id, name); },
    skin() { return TB.skin(R.t); },
    hud(opts) { if (opts && 'coins' in opts) hCoinPill.style.visibility = opts.coins ? 'visible' : 'hidden'; if (opts && 'score' in opts) hScore.parentNode.style.visibility = opts.score ? 'visible' : 'hidden'; },
  };
  TB.api = api;

  // ---------------------------------------------------------------- layout
  function layout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let w = vw;
    if (vw > vh * 0.64) w = Math.round(Math.min(vw, vh * 0.62));
    stage.style.width = w + 'px';
    stage.style.height = vh + 'px';
    R.k = w / 360;
    R.W = 360;
    R.H = Math.round(vh / R.k);
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * R.dpr);
    cv.height = Math.round(vh * R.dpr);
    if (R.g && R.g.resize) R.g.resize(R.W, R.H);
    R.dirty = true;
  }

  // ---------------------------------------------------------------- loop
  function frame(ts) {
    R.raf = requestAnimationFrame(frame);
    const dt = R.last ? Math.min(0.05, Math.max(0, (ts - R.last) / 1000)) : 0.016;
    R.last = ts;
    const g = R.g;
    if (!g) return;
    if (R.st === 'play') { R.t += dt; g.update(dt); }
    else if (R.st === 'ready' && g.idle) g.idle(dt);
    else if (R.st === 'over' && g.after) g.after(dt);
    else if (R.st === 'pause' && !R.dirty) return;
    R.dirty = false;
    if (R.shakeA > 0.15) { R.shakeX = (Math.random() * 2 - 1) * R.shakeA; R.shakeY = (Math.random() * 2 - 1) * R.shakeA; R.shakeA *= Math.pow(0.004, dt); }
    else { R.shakeA = 0; R.shakeX = R.shakeY = 0; }
    const s = R.k * R.dpr;
    ctx.setTransform(s, 0, 0, s, R.shakeX * s, R.shakeY * s);
    try { g.draw(ctx); } catch (e) { console.error(e); }
  }

  // ---------------------------------------------------------------- open / close
  R.open = function (def) {
    if (R.st !== 'off') return;
    TB.closeModal();
    R.def = def;
    TB.hub.hide();
    $('play').classList.add('on');
    layout();
    R.st = 'ready';
    newGame();
    showStart();
    R.last = 0;
    cancelAnimationFrame(R.raf);
    R.raf = requestAnimationFrame(frame);
    TB.keepOn(true);
    TB.nav.push(onBack);
    TB.ads.preload();
  };
  function newGame() {
    if (R.g && R.g.destroy) R.g.destroy();
    R.score = 0; R.coins = 0; R.revived = 0; R.t = 0; R.finalized = false; R.shakeA = 0;
    R.achBefore = new Set(Object.keys(TB.save.ach));
    hScore.textContent = '0';
    hCoins.textContent = '0';
    hBest.textContent = 'En iyi ' + U.fmt(TB.save.best[R.def.id] || 0);
    hCoinPill.style.visibility = R.def.coinsHud ? 'visible' : 'hidden';
    hScore.parentNode.style.visibility = 'visible';
    R.g = R.def.create(api);
    if (R.g.resize) R.g.resize(R.W, R.H);
    R.dirty = true;
  }
  R.close = function (fromBack) {
    if (R.st === 'off') return;
    if (!R.finalized && (R.st === 'over' || R.t > 3)) finalize();
    R.st = 'off';
    R.achBefore = null;
    cancelAnimationFrame(R.raf);
    clearTimers();
    if (R.g && R.g.destroy) R.g.destroy();
    R.g = null;
    ov.className = 'ov'; ov.innerHTML = '';
    $('play').classList.remove('on');
    TB.keepOn(false);
    if (!fromBack) TB.nav.pop();
    TB.hub.show();
    TB.flushToasts();
  };
  function onBack() {
    if (R.st === 'play' || R.st === 'count') { R.pause(); TB.nav.push(onBack); }
    else if (R.st === 'pause') { resume(); TB.nav.push(onBack); }
    else R.close(true);
  }

  // ---------------------------------------------------------------- timers that belong to the current screen
  let timers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  function clearTimers() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(ringRaf); }

  // ---------------------------------------------------------------- overlays
  function setOv(html, cls) { ov.className = 'ov on' + (cls ? ' ' + cls : ''); ov.innerHTML = html; }
  function hideOv() { ov.className = 'ov'; ov.innerHTML = ''; }

  function showStart() {
    const d = R.def;
    const first = !TB.save.howto[d.id];
    const best = TB.save.best[d.id] || 0;
    setOv('<h2 class="gt">' + U.esc(d.name) + '</h2>' +
      '<div class="how">' + d.how.map((h, i) => '<div><i>' + (i + 1) + '</i><span>' + U.esc(h) + '</span></div>').join('') + '</div>' +
      (best ? '<div class="tap" style="font-size:17px;animation:none">Rekorun: ' + U.fmt(best) + '</div>' : '') +
      '<div class="tap">' + (first ? 'Başlamak için dokun' : 'Dokun ve başla') + '</div>', 'clear');
    ov.onpointerdown = (e) => {
      e.preventDefault();
      TB.audio.unlock();
      ov.onpointerdown = null;
      TB.save.howto[d.id] = 1; TB.persist();
      hideOv();
      R.st = 'play';
      if (R.g.start) R.g.start();
      TB.sfx.click();
      if (d.passStart && R.g.down) { const p = local(e); R.g.down(p.x, p.y, e.pointerId); captured.add(e.pointerId); }
    };
  }

  R.pause = function () {
    if (R.st !== 'play' && R.st !== 'count') return;
    clearTimers();
    R.st = 'pause';
    R.dirty = true;
    releaseAll();
    setOv('<div class="panel"><h2>Duraklatıldı</h2><div class="sub">Skor: ' + U.fmt(R.score) + '</div>' +
      '<button class="btn big wide" data-a="resume">' + U.icon('play') + 'Devam et</button>' +
      '<div class="row"><button class="btn white" data-a="restart">' + U.icon('retry') + 'Baştan</button><button class="btn white" data-a="menu">' + U.icon('home') + 'Menü</button></div>' +
      '<button class="btn sm white" data-a="snd">' + U.icon('sound') + (TB.save.set.snd ? 'Ses açık' : 'Ses kapalı') + '</button></div>');
  };
  function resume() { hideOv(); countdown(); }

  function countdown() {
    R.st = 'count';
    let n = 3;
    const tick = () => {
      if (R.st !== 'count') return;
      if (n === 0) { hideOv(); R.st = 'play'; TB.sfx.count(true); return; }
      setOv('<div class="cnt">' + n + '</div>', 'clear');
      TB.sfx.count(false);
      n--;
      later(tick, 480);
    };
    tick();
  }

  R.over = function () {
    if (R.st !== 'play') return;
    R.st = 'over';
    releaseAll();
    TB.vib(70);
    later(() => {
      if (R.st !== 'over') return;
      const cost = reviveCost();
      const can = R.g.revive && R.revived < 1 && R.score > 0 && (TB.ads.ready() || TB.save.coins >= cost);
      if (can) showContinue(cost); else showResults();
    }, 950);
  };
  const reviveCost = () => TB.eco.REVIVE;

  let ringRaf = 0;
  function showContinue(cost) {
    const ad = TB.ads.ready();
    const C = 2 * Math.PI * 42;
    setOv('<div class="panel"><h2>Devam et?</h2><div class="sub">Kaldığın yerden sürdür, rekoru kaçırma!</div>' +
      '<div class="ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="42" fill="none" stroke="#eef0ff" stroke-width="9"/><circle id="rg" cx="48" cy="48" r="42" fill="none" stroke="#19d3a2" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="0"/></svg><b id="rgN">5</b></div>' +
      (ad ? '<button class="btn mint big wide" data-a="revAd">' + U.icon('ad') + 'Reklam izle</button>' : '') +
      (TB.save.coins >= cost ? '<button class="btn ' + (ad ? 'white' : 'big') + ' wide" data-a="revCoin">' + U.icon('coin') + cost + ' altınla devam</button>' : '') +
      '<button class="btn sm white" data-a="skip">Hayır, teşekkürler</button></div>');
    const t0 = performance.now(), dur = 5000;
    const rg = $('rg'), rgN = $('rgN');
    let lastN = 5;
    const step = (ts) => {
      if (R.st !== 'over' || !rg.isConnected) return;
      const p = Math.min(1, (ts - t0) / dur);
      rg.setAttribute('stroke-dashoffset', (C * p).toFixed(1));
      const n = Math.ceil(5 * (1 - p));
      if (n !== lastN) { lastN = n; rgN.textContent = n; TB.sfx.tick(); }
      if (p >= 1) { showResults(); return; }
      ringRaf = requestAnimationFrame(step);
    };
    ringRaf = requestAnimationFrame(step);
  }
  function doRevive() {
    cancelAnimationFrame(ringRaf);
    R.revived++;
    R.g.revive();
    TB.sfx.power();
    countdown();
  }

  function finalize() {
    if (R.finalized) return null;
    R.finalized = true;
    const d = R.def, s = TB.save, score = R.score;
    const prev = s.best[d.id] || 0;
    const rec = score > prev && score > 0;
    if (rec) s.best[d.id] = score;
    s.plays[d.id] = (s.plays[d.id] || 0) + 1;
    s.totalPlays++;
    const mult = TB.hub.featuredId === d.id ? 2 : 1;
    const fromScore = Math.floor(score / d.coinDiv);
    const coins = (fromScore + R.coins) * mult;
    const xp = Math.min(70, 8 + Math.round(fromScore * 0.6 + R.coins * 0.25) + (rec ? 10 : 0));
    s.bestRunCoins = Math.max(s.bestRunCoins || 0, coins);
    TB.missions.progress('play', 1);
    TB.missions.progress('gplay', 1, d.id);
    TB.missions.progress('score', score, d.id);
    const lvl = s.level;
    if (coins > 0) TB.eco.addCoins(coins);
    TB.eco.addXP(xp);
    TB.ach.check();
    TB.persist(true);
    return { score, rec, prev, coins, xp, mult, leveled: s.level > lvl };
  }

  function showResults() {
    cancelAnimationFrame(ringRaf);
    const r = finalize() || { score: R.score, rec: false, prev: TB.save.best[R.def.id] || 0, coins: 0, xp: 0, mult: 1 };
    const near = !r.rec && r.prev > 0 && r.score >= r.prev * 0.8;
    const ad = r.coins > 0 && TB.ads.ready();
    const ms = TB.save.missions.list.filter((m) => !m.claimed).slice(0, 3);
    const newAch = TB.ach.list().filter((a) => TB.save.ach[a.id] && R.achBefore && !R.achBefore.has(a.id));
    setOv('<div class="panel">' +
      '<h2>' + (r.rec ? 'Yeni rekor!' : 'Oyun bitti') + '</h2>' +
      '<div class="bn num">' + U.fmt(r.score) + '</div>' +
      '<div class="sub">' + (r.rec ? (r.prev ? 'Eski rekor: ' + U.fmt(r.prev) : 'İlk skorun kaydedildi') : near ? 'Rekora çok yaklaştın! (' + U.fmt(r.prev) + ')' : 'En iyi: ' + U.fmt(r.prev)) + '</div>' +
      '<div class="rew"><span class="num" id="rCoins">' + U.icon('coin') + '+' + U.fmt(r.coins) + '</span><span class="num">' + U.icon('bolt') + '+' + r.xp + ' XP</span></div>' +
      (r.mult > 1 ? '<div class="sub">Günün oyunu: altınlar 2 kat!</div>' : '') +
      (r.leveled ? '<div class="mchip done">' + U.icon('bolt') + 'Seviye ' + TB.save.level + ' oldun! Bedava çark hakkı kazandın.</div>' : '') +
      newAch.map((a) => '<div class="mchip done">' + U.icon('trophy') + '<span>Başarım: ' + U.esc(a.t) + ' · +' + a.r + ' altın</span></div>').join('') +
      (ms.length ? '<div class="mlist">' + ms.map((m) => '<div class="mchip' + (m.done ? ' done' : '') + '">' + U.icon(m.done ? 'check' : 'target') + '<span>' + U.esc(TB.missions.text(m)) + ' · ' + U.fmt(m.p) + '/' + U.fmt(m.n) + '</span></div>').join('') + '</div>' : '') +
      (ad ? '<button class="btn mint wide" data-a="dbl">' + U.icon('ad') + 'Reklam izle, altını 2 katla</button>' : '') +
      '<button class="btn big wide" data-a="again">' + U.icon('retry') + 'Tekrar oyna</button>' +
      '<div class="row"><button class="btn white" data-a="menu">' + U.icon('home') + 'Menü</button>' + (TB.canShare() ? '<button class="btn white" data-a="share">' + U.icon('share') + 'Paylaş</button>' : '') + '</div>' +
      '</div>');
    R.lastResult = r;
    if (r.rec) { TB.sfx.record(); later(() => TB.confetti(innerWidth / 2, innerHeight * 0.25, 90), 150); }
    else TB.sfx.over();
    if (r.coins > 0) {
      const el = $('rCoins');
      if (el) { const rc = el.getBoundingClientRect(); later(() => TB.flyCoins(rc.left + rc.width / 2, rc.top + rc.height / 2, Math.min(12, 2 + r.coins / 10)), 250); }
    }
  }

  // ---------------------------------------------------------------- overlay buttons
  function onOvClick(e) {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    TB.audio.unlock();
    TB.sfx.click();
    const a = b.dataset.a;
    if (a === 'resume') resume();
    else if (a === 'restart') { if (!R.finalized && R.t > 3) finalize(); restart(); }
    else if (a === 'menu') R.close();
    else if (a === 'snd') { TB.save.set.snd = !TB.save.set.snd; TB.persist(); b.innerHTML = U.icon('sound') + (TB.save.set.snd ? 'Ses açık' : 'Ses kapalı'); }
    else if (a === 'skip') showResults();
    else if (a === 'revCoin') { if (TB.eco.spend(reviveCost())) doRevive(); }
    else if (a === 'revAd') {
      b.disabled = true;
      cancelAnimationFrame(ringRaf);
      TB.ads.show().then((ok) => { if (R.st !== 'over') return; if (ok) doRevive(); else { TB.toast('Reklam yüklenemedi', 'Altınla devam edebilirsin', 'ad'); showResults(); } });
    } else if (a === 'dbl') {
      b.disabled = true;
      TB.ads.show().then((ok) => {
        if (ok && R.lastResult) {
          TB.eco.addCoins(R.lastResult.coins);
          const rc = b.getBoundingClientRect();
          TB.flyCoins(rc.left + rc.width / 2, rc.top, 10);
          b.textContent = '+' + U.fmt(R.lastResult.coins) + ' altın eklendi!';
        } else { b.textContent = 'Reklam şu an yok'; }
      });
    } else if (a === 'again') restart();
    else if (a === 'share') {
      const r = R.lastResult;
      TB.share('TURBOX - ' + R.def.name + ' oyununda ' + U.fmt(r ? r.score : R.score) + ' puan yaptım! Sen geçebilir misin?').then((res) => {
        if (!b.isConnected) return;
        if (res === 'copied') b.innerHTML = U.icon('check') + 'Kopyalandı';
        else if (res === 'failed') b.innerHTML = U.icon('close') + 'Paylaşılamadı';
      });
    }
  }
  function restart() {
    clearTimers();
    hideOv();
    newGame();
    R.st = 'play';
    if (R.g.start) R.g.start();
  }

  // ---------------------------------------------------------------- input
  const captured = new Set();
  function local(e) {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * R.W, y: ((e.clientY - r.top) / r.height) * R.H };
  }
  function releaseAll() {
    if (R.g && R.g.up) for (const id of captured) { try { R.g.up(-1, -1, id); } catch (e) {} }
    captured.clear();
  }

  R.init = function () {
    cv = $('cv'); ctx = cv.getContext('2d'); stage = $('stage'); ov = $('ov');
    hScore = $('hScore'); hBest = $('hBest'); hCoins = $('hCoins'); hCoinPill = $('hCoinPill');
    ov.addEventListener('click', onOvClick);
    $('bPause').addEventListener('click', () => { TB.sfx.click(); R.pause(); });
    cv.addEventListener('pointerdown', (e) => {
      TB.audio.unlock();
      if (R.st !== 'play' || !R.g) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      captured.add(e.pointerId);
      const p = local(e);
      if (R.g.down) R.g.down(p.x, p.y, e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (R.st !== 'play' || !R.g || !R.g.move) return;
      const p = local(e);
      R.g.move(p.x, p.y, e.pointerId, captured.has(e.pointerId));
    });
    const up = (e) => {
      if (!captured.has(e.pointerId)) return;
      captured.delete(e.pointerId);
      if (R.st !== 'play' || !R.g || !R.g.up) return;
      const p = local(e);
      R.g.up(p.x, p.y, e.pointerId);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('lostpointercapture', up);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    const KEYS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1, Enter: 1 };
    window.addEventListener('keydown', (e) => {
      if (R.st === 'off') return;
      if (KEYS[e.code]) e.preventDefault();
      if (e.code === 'Escape' || e.code === 'KeyP') { if (R.st === 'play') R.pause(); else if (R.st === 'pause') resume(); return; }
      if (R.st === 'ready' && (e.code === 'Space' || e.code === 'Enter')) { if (ov.onpointerdown) ov.onpointerdown({ preventDefault() {}, clientX: 0, clientY: 0, pointerId: 0 }); return; }
      if (R.st === 'play' && R.g && R.g.key && !e.repeat) R.g.key(e.code, true);
    });
    window.addEventListener('keyup', (e) => { if (R.st === 'play' && R.g && R.g.key) R.g.key(e.code, false); });
    window.addEventListener('resize', () => { if (R.st !== 'off') layout(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && (R.st === 'play' || R.st === 'count')) R.pause(); });
    window.addEventListener('blur', () => { if (R.st === 'play') R.pause(); });
  };
})();
