/* TURBOX meta: economy, levels, missions, achievements, daily reward, lucky wheel, shop, modals, hub screen */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D;
  const $ = (id) => document.getElementById(id);
  const S = () => TB.save;

  // ---------------------------------------------------------------- toasts (held back while a round is running)
  const toastQueue = [];
  TB.toast = function (title, sub, icon) {
    if (TB.run && TB.run.st !== 'off') { if (!/^Başarım/.test(title)) toastQueue.push([title, sub, icon]); return; }
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="ti">' + U.icon(icon || 'star') + '</span><div>' + U.esc(title) + (sub ? '<small>' + U.esc(sub) + '</small>' : '') + '</div>';
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2800);
  };
  TB.flushToasts = function () { let i = 0; while (toastQueue.length) { const t = toastQueue.shift(); setTimeout(() => TB.toast(t[0], t[1], t[2]), i++ * 350); } };

  // ---------------------------------------------------------------- full-screen FX layer (confetti, flying coins)
  const fx = { cv: null, ctx: null, parts: new TB.FX(), fly: [], on: false, last: 0, dpr: 1 };
  function fxStart() { if (!fx.on) { fx.on = true; fx.last = 0; requestAnimationFrame(fxLoop); } }
  function fxLoop(ts) {
    const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (fx.cv.width !== Math.round(w * dpr) || fx.cv.height !== Math.round(h * dpr)) { fx.cv.width = Math.round(w * dpr); fx.cv.height = Math.round(h * dpr); }
    const dt = fx.last ? Math.min(0.05, (ts - fx.last) / 1000) : 0.016;
    fx.last = ts;
    const c = fx.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.cv.width, fx.cv.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.parts.update(dt); fx.parts.draw(c);
    for (let i = fx.fly.length - 1; i >= 0; i--) {
      const f = fx.fly[i];
      f.t += dt;
      if (f.t < 0) continue;
      const k = Math.min(1, f.t / f.dur), e = U.easeInOut(k);
      const x = U.lerp(f.x, f.tx, e) + Math.sin(k * Math.PI) * f.bend, y = U.lerp(f.y, f.ty, e) - Math.sin(k * Math.PI) * 60;
      D.coin(c, x, y, 13, ts / 1000 + i);
      if (k >= 1) { fx.fly.splice(i, 1); TB.sfx.coin(); bumpCoins(); if (f.done) f.done(); }
    }
    if (fx.parts.p.length || fx.parts.tx.length || fx.fly.length) requestAnimationFrame(fxLoop);
    else { fx.on = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.cv.width, fx.cv.height); }
  }
  TB.confetti = function (x, y, n) { fx.parts.confetti(x == null ? innerWidth / 2 : x, y == null ? innerHeight * 0.3 : y, n || 70, 560); fxStart(); };
  TB.flyCoins = function (x, y, n, done) {
    const pill = document.querySelector(TB.run && TB.run.st !== 'off' ? '#hCoinPill' : '#coinPill');
    let tx = innerWidth - 60, ty = 30;
    if (pill) { const r = pill.getBoundingClientRect(); if (r.width) { tx = r.left + 20; ty = r.top + r.height / 2; } }
    n = Math.max(1, Math.min(14, n));
    for (let i = 0; i < n; i++) fx.fly.push({ x: x + U.rand(-30, 30), y: y + U.rand(-16, 16), tx, ty, t: -i * 0.06, dur: 0.6 + Math.random() * 0.15, bend: U.rand(-60, 60), done: i === n - 1 ? done : null });
    fxStart();
  };
  function bumpCoins() {
    for (const id of ['coinPill', 'hCoinPill']) {
      const el = $(id);
      if (el && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 160 });
    }
  }

  // ---------------------------------------------------------------- economy & levels
  const LV_TITLES = ['Çaylak', 'Acemi', 'Oyuncu', 'Yetenekli', 'Usta', 'Uzman', 'Şampiyon', 'Efsane', 'Turbo efsane'];
  const E = (TB.eco = {
    REVIVE: 50,
    xpNeed: (L) => 80 + (L - 1) * 45,
    title: (L) => LV_TITLES[Math.min(LV_TITLES.length - 1, Math.floor((L - 1) / 3))],
    addCoins(n) {
      n = Math.round(n);
      if (!n) return;
      S().coins = Math.max(0, S().coins + n);
      if (n > 0) { S().earned += n; TB.missions.progress('coins', n); }
      TB.persist(); hub.updateTop(); TB.ach.check();
    },
    spend(n) {
      if (S().coins < n) { TB.sfx.error(); TB.toast('Yetersiz altın', U.fmt(n - S().coins) + ' altın daha lazım', 'coin'); return false; }
      S().coins -= n; TB.persist(); hub.updateTop(); TB.sfx.cash();
      return true;
    },
    addXP(n) {
      const s = S();
      s.xp += Math.max(0, Math.round(n));
      let up = 0, reward = 0;
      while (s.xp >= E.xpNeed(s.level)) { s.xp -= E.xpNeed(s.level); s.level++; up++; reward += 40 + s.level * 10; }
      if (up) {
        s.coins += reward; s.earned += reward; s.wheel.extra = (s.wheel.extra || 0) + up;
        TB.lastLevelUp = { level: s.level, reward };
        TB.toast('Seviye atladın: ' + s.level + '!', '+' + reward + ' altın ve bedava çark hakkı', 'bolt');
        TB.sfx.levelup();
      }
      TB.persist(); hub.updateTop(); TB.ach.check();
      return up;
    },
  });

  // ---------------------------------------------------------------- daily missions
  const M = (TB.missions = {
    gen() {
      const s = S(), t = U.today();
      if (s.missions.date === t && s.missions.list.length) return;
      const rnd = U.seeded(U.hash('m' + t + (s.created || 1)));
      const tier = s.level < 4 ? 0 : s.level < 9 ? 1 : 2;
      const pool = TB.games.slice();
      const take = () => (pool.length ? pool.splice(Math.floor(rnd() * pool.length), 1)[0] : TB.games[Math.floor(rnd() * TB.games.length)]);
      const list = [];
      if (rnd() < 0.5) list.push({ k: 'play', n: [3, 5, 8][tier], r: [60, 90, 130][tier] });
      else list.push({ k: 'coins', n: [80, 180, 320][tier], r: [60, 90, 140][tier] });
      const g1 = take();
      list.push({ k: 'score', g: g1.id, n: g1.ms[tier], r: [70, 110, 160][tier] });
      const g2 = take();
      if (g2.mev && g2.mev.length && rnd() < 0.75) {
        const ev = g2.mev[Math.floor(rnd() * g2.mev.length)];
        list.push({ k: 'event', g: g2.id, e: ev.e, n: ev.n[tier], txt: ev.t, r: [80, 120, 170][tier] });
      } else list.push({ k: 'gplay', g: g2.id, n: [2, 3, 4][tier], r: [50, 70, 100][tier] });
      list.forEach((m, i) => { m.id = i; m.p = 0; m.done = false; m.claimed = false; });
      s.missions = { date: t, list, bonus: false };
      TB.persist();
    },
    text(m) {
      const g = m.g && TB.games.find((x) => x.id === m.g);
      if (m.g && !g) return 'Bir oyun oyna';
      switch (m.k) {
        case 'play': return 'Herhangi bir oyunu ' + m.n + ' kez oyna';
        case 'coins': return 'Bugün ' + U.fmt(m.n) + ' altın kazan';
        case 'score': return g.name + ': tek oyunda ' + U.fmt(m.n) + ' puan yap';
        case 'gplay': return g.name + ' oyununu ' + m.n + ' kez oyna';
        case 'event': return g.name + ': ' + m.txt.replace('{n}', U.fmt(m.n));
      }
      return '';
    },
    progress(k, n, gid, e) {
      this.gen();
      let changed = false;
      for (const m of S().missions.list) {
        if (m.done || m.k !== k) continue;
        if (m.g && m.g !== gid) continue;
        if (k === 'event' && m.e !== e) continue;
        if (k === 'score') m.p = Math.max(m.p, n); else m.p += n;
        if (m.p >= m.n) { m.p = m.n; m.done = true; changed = true; TB.toast('Görev tamamlandı!', M.text(m), 'target'); TB.sfx.cash(); }
      }
      if (changed) { TB.persist(); hub.updateBadges(); }
    },
    claimable() {
      this.gen();
      const l = S().missions.list;
      let n = l.filter((m) => m.done && !m.claimed).length;
      if (l.length && l.every((m) => m.claimed) && !S().missions.bonus) n++;
      return n;
    },
    claim(i) {
      const m = S().missions.list[i];
      if (!m || !m.done || m.claimed) return 0;
      m.claimed = true; S().missionsDone++;
      E.addCoins(m.r); E.addXP(25);
      return m.r;
    },
    claimBonus() {
      const l = S().missions.list;
      if (!l.length || !l.every((m) => m.claimed) || S().missions.bonus) return 0;
      S().missions.bonus = true; E.addCoins(250); E.addXP(40);
      return 250;
    },
  });

  // ---------------------------------------------------------------- achievements
  const AC = [
    { id: 'first', t: 'İlk adım', d: 'İlk oyununu oyna', r: 30, v: (s) => [s.totalPlays, 1] },
    { id: 'p10', t: 'Isınma turu', d: '10 oyun oyna', r: 60, v: (s) => [s.totalPlays, 10] },
    { id: 'p50', t: 'Bağımlı', d: '50 oyun oyna', r: 200, v: (s) => [s.totalPlays, 50] },
    { id: 'p200', t: 'Efsane oyuncu', d: '200 oyun oyna', r: 600, v: (s) => [s.totalPlays, 200] },
    { id: 'all', t: 'Kaşif', d: 'Bütün oyunları en az bir kez dene', r: 250, v: (s) => [TB.games.filter((g) => (s.plays[g.id] || 0) > 0).length, TB.games.length] },
    { id: 'c1k', t: 'Kumbara', d: 'Toplam 1.000 altın kazan', r: 100, v: (s) => [s.earned, 1000] },
    { id: 'c10k', t: 'Hazine avcısı', d: 'Toplam 10.000 altın kazan', r: 500, v: (s) => [s.earned, 10000] },
    { id: 'rich', t: 'Altın çuval', d: 'Tek oyunda 100 altın kazan', r: 150, v: (s) => [s.bestRunCoins, 100] },
    { id: 'l5', t: 'Yükselen yıldız', d: '5. seviyeye ulaş', r: 120, v: (s) => [s.level, 5] },
    { id: 'l10', t: 'Usta', d: '10. seviyeye ulaş', r: 300, v: (s) => [s.level, 10] },
    { id: 'l20', t: 'Turbo efsane', d: '20. seviyeye ulaş', r: 800, v: (s) => [s.level, 20] },
    { id: 's3', t: 'Sadık', d: '3 gün üst üste gel', r: 100, v: (s) => [s.daily.streak, 3] },
    { id: 's7', t: 'Haftanın yıldızı', d: '7 gün üst üste gel', r: 350, v: (s) => [s.daily.streak, 7] },
    { id: 'm10', t: 'Görev adamı', d: '10 görev tamamla', r: 200, v: (s) => [s.missionsDone, 10] },
    { id: 'skin', t: 'Tarz sahibi', d: 'Mağazadan bir renk satın al', r: 50, v: (s) => [s.owned.length - 1, 1] },
    { id: 'skins', t: 'Koleksiyoncu', d: 'Bütün renkleri topla', r: 1000, v: (s) => [s.owned.length, TB.SKINS.length] },
  ];
  TB.ach = {
    list() {
      return AC.concat(TB.games.filter((g) => g.ach).map((g) => ({ id: 'g_' + g.id, t: g.ach.t, d: g.name + ': ' + U.fmt(g.ach.n) + ' puan yap', r: 150, v: (s) => [s.best[g.id] || 0, g.ach.n] })));
    },
    check() {
      const s = S();
      let gained = 0;
      for (const a of this.list()) {
        if (s.ach[a.id]) continue;
        const v = a.v(s);
        if (v[0] >= v[1]) {
          s.ach[a.id] = Date.now(); s.coins += a.r; s.earned += a.r; gained++;
          TB.toast('Başarım: ' + a.t, '+' + a.r + ' altın', 'trophy');
          s.achNew = true;
        }
      }
      if (gained) { TB.sfx.record(); TB.persist(); hub.updateTop(); hub.updateBadges(); }
    },
  };

  // ---------------------------------------------------------------- daily reward
  const DAILY = [50, 80, 120, 160, 220, 300, 600];
  TB.daily = {
    state() {
      const d = S().daily, t = U.today();
      if (d.last === t) return { can: false, idx: (d.streak - 1) % 7, streak: d.streak };
      const diff = d.last ? U.dayDiff(d.last, t) : 999;
      const ns = diff === 1 ? d.streak + 1 : 1;
      return { can: true, idx: (ns - 1) % 7, streak: ns };
    },
    streakNow() {
      const d = S().daily;
      if (!d.last) return 0;
      const diff = U.dayDiff(d.last, U.today());
      return diff <= 1 ? d.streak : 0;
    },
    claim(mult) {
      const st = this.state();
      if (!st.can) return 0;
      const amt = DAILY[st.idx] * (mult || 1);
      S().daily.last = U.today(); S().daily.streak = st.streak;
      E.addCoins(amt); TB.ach.check();
      return amt;
    },
  };

  // ---------------------------------------------------------------- modal helper
  let openModal = null;
  TB.modal = function (html, opts) {
    if (openModal) openModal.close();
    opts = opts || {};
    const w = document.createElement('div');
    w.className = 'mw';
    w.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '<button class="ib x" data-x aria-label="Kapat">' + U.icon('close') + '</button></div>';
    document.body.appendChild(w);
    const m = {
      el: w,
      closed: false,
      close(fromBack) {
        if (m.closed) return;
        m.closed = true; w.remove();
        if (openModal === m) openModal = null;
        if (!fromBack) TB.nav.pop();
        if (opts.onClose) opts.onClose();
        hub.updateBadges(); hub.refreshCards();
      },
    };
    w.addEventListener('click', (e) => { if (e.target === w || e.target.closest('[data-x]')) { TB.sfx.click(); m.close(); } });
    TB.nav.push(() => m.close(true));
    openModal = m;
    return m;
  };
  TB.closeModal = () => { if (openModal) { openModal.close(); return true; } return false; };

  // ---------------------------------------------------------------- daily reward modal
  function openDaily() {
    const st = TB.daily.state();
    const cells = DAILY.map((v, i) => {
      const got = st.can ? i < st.idx : i <= st.idx;
      const now = st.can && i === st.idx;
      return '<div class="day' + (got ? ' got' : '') + (now ? ' now' : '') + (i === 6 ? ' big' : '') + '"><span>' + (i + 1) + '. gün</span>' + U.icon(i === 6 ? 'chest' : 'coin') + '<b class="num">' + v + '</b>' + (got ? '<span class="ok">' + U.icon('check') + '</span>' : '') + '</div>';
    }).join('');
    const adOk = st.can && TB.ads.ready();
    const m = TB.modal(
      '<h2>Günlük ödül</h2><p class="lead">' + (st.can ? 'Her gün gel, serini büyüt. 7. gün sandık seni bekliyor!' : 'Bugünkü ödülünü aldın. Yarın yine gel, serin bozulmasın!') + '</p>' +
      '<div class="days">' + cells + '</div>' +
      (st.can ? '<div class="list">' + (adOk ? '<button class="btn mint wide" id="dAd">' + U.icon('ad') + '2 kat topla</button>' : '') + '<button class="btn big wide" id="dGet">Topla</button></div>' : '<button class="btn white wide" data-x>Tamam</button>')
    );
    const claim = (mult) => {
      const amt = TB.daily.claim(mult);
      if (!amt) return;
      const r = m.el.querySelector('.day.now');
      const rc = r ? r.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
      TB.flyCoins(rc.left + rc.width / 2, rc.top + rc.height / 2, 10);
      TB.confetti(); TB.sfx.cash(); TB.vib(30);
      setTimeout(() => m.close(), 650);
    };
    const g = m.el.querySelector('#dGet');
    if (g) g.onclick = () => claim(1);
    const a = m.el.querySelector('#dAd');
    if (a) a.onclick = () => { a.disabled = true; TB.ads.show().then((ok) => { if (ok) claim(2); else { a.disabled = false; TB.toast('Reklam şu an yok', 'Normal ödülünü toplayabilirsin', 'ad'); } }); };
  }

  // ---------------------------------------------------------------- lucky wheel
  const WHEEL = [
    { v: 30, c: '#ff5b3a', w: 20 }, { v: 60, c: '#ffd23f', w: 17 }, { v: 150, c: '#19d3a2', w: 8 }, { v: 40, c: '#59c8ff', w: 18 },
    { v: 300, c: '#ff7ac6', w: 3 }, { v: 80, c: '#ffd23f', w: 14 }, { v: 1000, c: '#ff5b3a', w: 1 }, { v: 50, c: '#19d3a2', w: 19 },
  ];
  const wheelFree = () => S().wheel.last !== U.today();
  const wheelSpins = () => (wheelFree() ? 1 : 0) + (S().wheel.extra || 0);
  function drawWheel(c, ang) {
    const ctx = c.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = c.clientWidth || 280;
    const px = Math.round(size * dpr);
    if (c.width !== px || c.height !== px) { c.width = px; c.height = px; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2, cy = size / 2, R = size / 2 - 8, n = WHEEL.length, seg = (Math.PI * 2) / n;
    D.circ(ctx, cx, cy + 5, R + 4, '#15123b', 0);
    D.circ(ctx, cx, cy, R + 4, '#fff', 3);
    for (let i = 0; i < n; i++) {
      const a0 = ang + i * seg - Math.PI / 2 - seg / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R - 4, a0, a0 + seg); ctx.closePath();
      D.fs(ctx, WHEEL[i].c, 3);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + seg / 2 + Math.PI / 2);
      D.text(ctx, String(WHEEL[i].v), 0, -R * 0.68, R * 0.17, '#fff', { lw: 4 });
      D.coin(ctx, 0, -R * 0.42, R * 0.085, 0);
      ctx.restore();
    }
    for (let i = 0; i < n; i++) { const a = ang + i * seg - Math.PI / 2 - seg / 2; D.circ(ctx, cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1), 4, '#ffd23f', 2); }
    D.circ(ctx, cx, cy, R * 0.16, '#fff', 3);
    D.star(ctx, cx, cy, R * 0.1, R * 0.045, 5, '#ffd23f', 2);
  }
  function openWheel() {
    let spinning = false, ang = 0;
    const m = TB.modal(
      '<h2>Şans çarkı</h2><p class="lead" id="wLead"></p>' +
      '<div class="wheelbox"><svg class="pin" viewBox="0 0 34 44"><path d="M17 42L4 14a13 13 0 1 1 26 0z" fill="#ff5b3a" stroke="#15123b" stroke-width="3" stroke-linejoin="round"/><circle cx="17" cy="14" r="5" fill="#fff" stroke="#15123b" stroke-width="2.5"/></svg><canvas id="wCv"></canvas></div>' +
      '<div class="list" id="wBtns"></div>'
    );
    const c = m.el.querySelector('#wCv');
    const lead = m.el.querySelector('#wLead'), btns = m.el.querySelector('#wBtns');
    requestAnimationFrame(() => drawWheel(c, ang));
    const render = () => {
      const n = wheelSpins();
      lead.textContent = n ? (n === 1 ? '1 çevirme hakkın var. Büyük ödül 1.000 altın!' : n + ' çevirme hakkın var!') : 'Bugünkü bedava hakkını kullandın. Seviye atladıkça yeni hak kazanırsın.';
      btns.innerHTML = (n ? '<button class="btn big wide" id="wSpin">Çevir!</button>' : '') + (!n && TB.ads.ready() ? '<button class="btn mint wide" id="wAd">' + U.icon('ad') + 'Reklam izle, bir daha çevir</button>' : '') + (!n ? '<button class="btn white wide" data-x>Kapat</button>' : '');
      const sb = btns.querySelector('#wSpin');
      if (sb) sb.onclick = () => spin(false);
      const ab = btns.querySelector('#wAd');
      if (ab) ab.onclick = () => { ab.disabled = true; TB.ads.show().then((ok) => { if (ok) spin(true); else { ab.disabled = false; TB.toast('Reklam şu an yok', 'Biraz sonra tekrar dene', 'ad'); } }); };
    };
    const spin = (fromAd) => {
      if (spinning) return;
      if (!fromAd) {
        if (wheelFree()) S().wheel.last = U.today();
        else if (S().wheel.extra > 0) S().wheel.extra--;
        else return;
      }
      TB.persist(true);
      spinning = true;
      btns.innerHTML = '';
      TB.sfx.whoosh();
      let tot = WHEEL.reduce((a, b) => a + b.w, 0), r = Math.random() * tot, k = 0;
      for (; k < WHEEL.length - 1; k++) { r -= WHEEL[k].w; if (r < 0) break; }
      const seg = (Math.PI * 2) / WHEEL.length;
      const base = ang - (ang % (Math.PI * 2));
      const target = base + Math.PI * 2 * 6 + (Math.PI * 2 - k * seg) + U.rand(-seg * 0.32, seg * 0.32);
      const from = ang, dur = 4.2;
      let t0 = 0, lastSeg = -1;
      const step = (ts) => {
        if (m.closed) { finish(); return; }
        if (!t0) t0 = ts;
        const p = Math.min(1, (ts - t0) / 1000 / dur);
        ang = from + (target - from) * (1 - Math.pow(1 - p, 4));
        const sg = Math.floor((ang + seg / 2) / seg);
        if (sg !== lastSeg) { lastSeg = sg; TB.sfx.tick(); }
        drawWheel(c, ang);
        if (p < 1) requestAnimationFrame(step); else finish();
      };
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true; spinning = false;
        const val = WHEEL[k].v;
        E.addCoins(val);
        if (m.closed) return;
        const rc = c.getBoundingClientRect();
        TB.flyCoins(rc.left + rc.width / 2, rc.top + rc.height / 2, Math.min(14, 4 + val / 40));
        if (val >= 150) TB.confetti();
        TB.sfx.cash(); TB.vib(40);
        lead.textContent = '+' + U.fmt(val) + ' altın kazandın!';
        setTimeout(() => { if (!m.closed) render(); }, 900);
      };
      requestAnimationFrame(step);
    };
    render();
  }

  // ---------------------------------------------------------------- missions modal
  function openMissions() {
    M.gen();
    const m = TB.modal('<h2>Günlük görevler</h2><p class="lead">Her gece yenilenir. Üçünü de bitir, büyük sandığı kap!</p><div class="list" id="mList"></div>');
    const box = m.el.querySelector('#mList');
    const render = () => {
      const l = S().missions.list;
      const allClaimed = l.length && l.every((x) => x.claimed);
      box.innerHTML = l.map((x, i) =>
        '<div class="mi' + (x.done ? ' done' : '') + (x.claimed ? ' claimed' : '') + '"><div><div class="t">' + U.esc(M.text(x)) + '</div><div class="pt num">' + U.fmt(x.p) + ' / ' + U.fmt(x.n) + '</div></div>' +
        (x.done && !x.claimed ? '<button class="btn sm" data-c="' + i + '">Al ' + x.r + '</button>' : '<span class="r">' + (x.claimed ? U.icon('check') : U.icon('coin') + x.r) + '</span>') +
        '<div class="pb"><i style="width:' + Math.round((x.p / x.n) * 100) + '%"></i></div></div>').join('') +
        '<div class="mi' + (allClaimed ? ' done' : '') + (S().missions.bonus ? ' claimed' : '') + '"><div><div class="t">Günün sandığı</div><div class="pt">Bütün görevleri bitir</div></div>' +
        (allClaimed && !S().missions.bonus ? '<button class="btn sm tom" data-b>Aç 250</button>' : '<span class="r">' + (S().missions.bonus ? U.icon('check') : U.icon('chest') + '250') + '</span>') + '</div>';
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const rc = b.getBoundingClientRect();
      let amt = 0;
      if (b.dataset.c != null) amt = M.claim(+b.dataset.c);
      else if (b.dataset.b != null) { amt = M.claimBonus(); if (amt) TB.confetti(); }
      if (amt) { TB.flyCoins(rc.left + rc.width / 2, rc.top + rc.height / 2, Math.min(12, 3 + amt / 30)); TB.sfx.cash(); TB.vib(25); }
      render();
    });
    render();
  }

  // ---------------------------------------------------------------- shop
  function drawSkin(c, sk, t) {
    const ctx = c.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = c.clientWidth || 140, h = c.clientHeight || 93;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let a = sk.a, b = sk.b;
    if (sk.rainbow) { const hh = (t * 90) % 360; a = 'hsl(' + hh.toFixed(0) + ',90%,58%)'; b = 'hsl(' + ((hh + 120) % 360).toFixed(0) + ',90%,70%)'; }
    ctx.fillStyle = '#3f4566'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) ctx.fillRect(w * 0.5 - 2, ((i * 30 + t * 60) % 120) - 20, 4, 16);
    const k = h / 93;
    ctx.save(); ctx.translate(w * 0.32, h * 0.52); ctx.scale(k, k);
    D.shadow(ctx, 2, 30, 18, 6, 0.35);
    D.box(ctx, -16, -30, 32, 60, 10, a, 2.5);
    D.box(ctx, -12, -14, 24, 14, 4, '#bfe9ff', 2);
    D.box(ctx, -11, 6, 22, 16, 4, b, 2);
    ctx.restore();
    ctx.save(); ctx.translate(w * 0.72, h * 0.5); ctx.scale(k, k);
    D.shadow(ctx, 0, 28, 16, 5, 0.35);
    D.circ(ctx, 0, 0, 22, a, 2.5);
    D.circ(ctx, -7, -8, 6, b, 0);
    D.eyes(ctx, 0, 2, 7, 5, 0.3, 0, false);
    ctx.restore();
  }
  function openShop() {
    const m = TB.modal('<h2>Mağaza</h2><p class="lead">Renkler bütün oyunlarda arabana, topuna ve karakterine işlenir.</p><div class="shop" id="sGrid"></div>');
    const grid = m.el.querySelector('#sGrid');
    const render = () => {
      grid.innerHTML = TB.SKINS.map((sk) => {
        const own = S().owned.includes(sk.id), on = S().skin === sk.id;
        return '<div class="sk' + (on ? ' on' : '') + '" data-id="' + sk.id + '"><canvas></canvas><span class="n">' + U.esc(sk.name) + '</span>' +
          (on ? '<button class="btn sm white" disabled>Seçili</button>' : own ? '<button class="btn sm mint">Seç</button>' : '<button class="btn sm">' + U.icon('coin') + U.fmt(sk.price) + '</button>') + '</div>';
      }).join('');
    };
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.sk');
      if (!card) return;
      const sk = TB.SKINS.find((x) => x.id === card.dataset.id);
      if (!sk || S().skin === sk.id) return;
      if (S().owned.includes(sk.id)) { S().skin = sk.id; TB.sfx.pop(); }
      else {
        if (!E.spend(sk.price)) return;
        S().owned.push(sk.id); S().skin = sk.id; TB.confetti(); TB.vib(30);
        TB.toast(sk.name + ' senin!', 'Bütün oyunlarda kullanılıyor', 'bag');
        TB.ach.check();
      }
      S().shopSeen = S().coins; TB.persist(); render();
    });
    render();
    S().shopSeen = S().coins; TB.persist();
    let raf = 0;
    const loop = (ts) => {
      if (m.closed) return;
      grid.querySelectorAll('.sk').forEach((el) => { const sk = TB.SKINS.find((x) => x.id === el.dataset.id); drawSkin(el.querySelector('canvas'), sk, ts / 1000); });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------- achievements modal
  function openTrophies() {
    const s = S();
    s.achNew = false; TB.persist();
    const list = TB.ach.list();
    const got = list.filter((a) => s.ach[a.id]).length;
    TB.modal('<h2>Başarımlar</h2><p class="lead">' + got + ' / ' + list.length + ' açıldı. Her biri altın kazandırır.</p><div class="list">' +
      list.map((a) => {
        const v = a.v(s), ok = !!s.ach[a.id];
        return '<div class="ach' + (ok ? ' got' : '') + '"><span class="ai">' + U.icon(ok ? 'trophy' : 'lock') + '</span><div><div class="t">' + U.esc(a.t) + '</div><div class="d">' + U.esc(a.d) + (ok ? '' : ' · ' + U.fmt(Math.min(v[0], v[1])) + '/' + U.fmt(v[1])) + '</div></div><span class="r">' + U.icon('coin') + a.r + '</span></div>';
      }).join('') + '</div>');
  }

  // ---------------------------------------------------------------- profile & settings
  function openProfile() {
    const s = S();
    TB.modal('<h2>' + U.esc(E.title(s.level)) + '</h2><p class="lead">Seviye ' + s.level + ' · bir sonraki seviyeye ' + (E.xpNeed(s.level) - s.xp) + ' XP</p>' +
      '<div class="stats"><div class="stat"><b class="num">' + U.fmt(s.totalPlays) + '</b><span>Oynanan oyun</span></div><div class="stat"><b class="num">' + U.fmt(s.earned) + '</b><span>Kazanılan altın</span></div>' +
      '<div class="stat"><b class="num">' + TB.daily.streakNow() + '</b><span>Günlük seri</span></div><div class="stat"><b class="num">' + s.missionsDone + '</b><span>Biten görev</span></div></div>' +
      '<div class="bests">' + TB.games.map((g) => '<div><span>' + U.esc(g.name) + '</span><b>' + U.fmt(s.best[g.id] || 0) + '</b></div>').join('') + '</div>');
  }
  function openSettings() {
    const s = S();
    const m = TB.modal('<h2>Ayarlar</h2>' +
      '<div class="set">Ses efektleri<button class="sw' + (s.set.snd ? ' on' : '') + '" data-k="snd" aria-label="Ses"></button></div>' +
      '<div class="set">Titreşim<button class="sw' + (s.set.vib ? ' on' : '') + '" data-k="vib" aria-label="Titreşim"></button></div>' +
      '<div class="set" style="border:0"><span>İlerlemeyi sıfırla</span><button class="btn sm tom" id="sReset">Sıfırla</button></div>' +
      '<p class="lead" style="margin-top:8px">TURBOX ' + TB.VERSION + ' · ' + TB.games.length + ' oyun' + (TB.storageOk() ? '' : ' · Bu ortamda kayıt tutulamıyor') + '</p>');
    m.el.querySelectorAll('.sw').forEach((b) => b.addEventListener('click', () => {
      s.set[b.dataset.k] = !s.set[b.dataset.k];
      b.classList.toggle('on', s.set[b.dataset.k]);
      TB.persist(); TB.audio.unlock(); TB.sfx.click(); if (b.dataset.k === 'vib') TB.vib(30);
    }));
    const rb = m.el.querySelector('#sReset');
    let armed = false;
    rb.onclick = () => {
      if (!armed) { armed = true; rb.textContent = 'Emin misin?'; TB.sfx.error(); return; }
      TB.resetSave(); m.close(); hub.refreshAll(); TB.toast('İlerleme sıfırlandı', 'Yeni bir başlangıç!', 'retry');
    };
  }

  // ---------------------------------------------------------------- hub screen
  const cards = [];
  let featDef = null, featCv = null, hubRaf = 0, shownCoins = null, coinAnim = 0;
  const hub = (TB.hub = {
    get featuredId() { return featDef ? featDef.id : null; },
    build() {
      const s = S();
      featDef = TB.games[U.hash('f' + U.today()) % TB.games.length];
      $('featName').textContent = featDef.name;
      $('featDesc').textContent = featDef.desc;
      featCv = $('featCv');
      $('gameCount').textContent = TB.games.length + ' oyun';
      const grid = $('grid');
      grid.innerHTML = '';
      cards.length = 0;
      TB.games.forEach((g) => {
        const b = document.createElement('button');
        b.className = 'card';
        b.setAttribute('aria-label', g.name);
        b.innerHTML = '<div class="art"><canvas></canvas><span class="tag">' + U.esc(g.tag) + '</span><span class="new hidden">YENİ</span><span class="bp hidden">' + U.icon('trophy') + '<b class="best"></b></span></div><div class="m"><h4>' + U.esc(g.name) + '</h4><div class="s">' + U.esc(g.short || '') + '</div></div>';
        b.addEventListener('click', () => { TB.audio.unlock(); TB.sfx.click(); TB.run.open(g); });
        grid.appendChild(b);
        cards.push({ el: b, cv: b.querySelector('canvas'), g, vis: true });
      });
      const io = new IntersectionObserver((ents) => { for (const en of ents) { const c = cards.find((x) => x.el === en.target); if (c) c.vis = en.isIntersecting; } });
      cards.forEach((c) => io.observe(c.el));
      const fe = $('feat');
      fe.addEventListener('click', (e) => { TB.audio.unlock(); TB.sfx.click(); TB.run.open(featDef); });
      fe.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); TB.run.open(featDef); } });
      const q = (id, fn) => $(id).addEventListener('click', () => { TB.audio.unlock(); TB.sfx.click(); fn(); });
      q('qDaily', openDaily); q('qWheel', openWheel); q('qMissions', openMissions); q('qShop', openShop); q('qTrophy', openTrophies);
      q('bSettings', openSettings); q('bProfile', openProfile);
      $('coinPill').addEventListener('click', () => { TB.sfx.click(); openShop(); });
      this.refreshAll();
    },
    refreshAll() { shownCoins = null; this.updateTop(); this.updateBadges(); this.refreshCards(); },
    updateTop() {
      const s = S();
      const target = s.coins;
      if (shownCoins == null) { shownCoins = target; $('coinTxt').textContent = U.fmt(target); }
      else if (shownCoins !== target) {
        cancelAnimationFrame(coinAnim);
        const from = shownCoins, t0 = performance.now();
        const stepC = (ts) => {
          const p = Math.min(1, (ts - t0) / 700);
          shownCoins = Math.round(from + (target - from) * U.easeOutCubic(p));
          $('coinTxt').textContent = U.fmt(shownCoins);
          if (p < 1) coinAnim = requestAnimationFrame(stepC);
        };
        coinAnim = requestAnimationFrame(stepC);
      }
      $('lvlNum').textContent = s.level;
      $('lvlName').textContent = 'Seviye ' + s.level + ' · ' + E.title(s.level);
      const k = Math.min(1, s.xp / E.xpNeed(s.level));
      $('xpFill').style.width = Math.round(k * 100) + '%';
      const circ = 2 * Math.PI * 22;
      $('lvlRing').setAttribute('stroke-dasharray', (circ * k).toFixed(1) + ' ' + circ.toFixed(1));
      const st = TB.daily.streakNow();
      $('streakTxt').textContent = st + ' gün';
      $('streak').style.opacity = st ? 1 : 0.55;
    },
    updateBadges() {
      const s = S();
      $('qDaily').classList.toggle('on', TB.daily.state().can);
      $('qWheel').classList.toggle('on', wheelSpins() > 0);
      const mc = M.claimable();
      $('qMissions').classList.toggle('on', mc > 0);
      $('qMissionsN').textContent = mc > 0 ? String(mc) : '!';
      const cheapest = TB.SKINS.filter((k) => !s.owned.includes(k.id)).reduce((a, k) => Math.min(a, k.price), Infinity);
      $('qShop').classList.toggle('on', s.coins >= cheapest && (s.shopSeen == null || s.shopSeen < cheapest));
      $('qTrophy').classList.toggle('on', !!s.achNew);
    },
    refreshCards() {
      const s = S();
      for (const c of cards) {
        const b = s.best[c.g.id] || 0;
        c.el.querySelector('.best').textContent = U.fmt(b);
        c.el.querySelector('.bp').classList.toggle('hidden', !b);
        c.el.setAttribute('aria-label', c.g.name + (b ? ', en iyi ' + U.fmt(b) : ''));
        c.el.querySelector('.new').classList.toggle('hidden', (s.plays[c.g.id] || 0) > 0);
      }
      if (featDef) {
        const b = s.best[featDef.id] || 0;
        $('featBest').textContent = b ? 'Rekorun: ' + U.fmt(b) : '';
      }
    },
    start() { cancelAnimationFrame(hubRaf); let skip = 0; const loop = (ts) => { hubRaf = requestAnimationFrame(loop); if ((skip = (skip + 1) % 2)) return; drawCards(ts / 1000); }; hubRaf = requestAnimationFrame(loop); },
    stop() { cancelAnimationFrame(hubRaf); },
    show() { $('hub').classList.remove('hidden'); this.refreshAll(); this.start(); },
    hide() { $('hub').classList.add('hidden'); this.stop(); },
    openDaily, openWheel, openMissions, openShop,
  });
  function sizeCanvas(c) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return null;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [ctx, w, h];
  }
  function drawCards(t) {
    const f = featCv && sizeCanvas(featCv);
    if (f) { try { f[0].save(); featDef.art(f[0], f[1], f[2], t); f[0].restore(); } catch (e) {} }
    for (const c of cards) {
      if (!c.vis) continue;
      const r = sizeCanvas(c.cv);
      if (!r) continue;
      try { r[0].save(); c.g.art(r[0], r[1], r[2], t); r[0].restore(); } catch (e) {}
    }
  }

  TB.initMeta = function () {
    fx.cv = $('fx'); fx.ctx = fx.cv.getContext('2d');
    M.gen();
    hub.build();
    TB.ach.check();
  };
})();
