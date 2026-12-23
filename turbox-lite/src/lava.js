/* TURBOX LİTE world: Lav Yükseliyor — climb a spiral tower of blocks before the rising lava catches you.
   Every run builds a new tower and rival climbers race up beside you. Score: height in metres. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, AV = TB.AV, Cam = TB.Cam;
  const S = () => TB.save;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const PLAT = ['#ffd23f', '#59c8ff', '#ff7ac6', '#19d3a2', '#b197fc', '#ffa94d'];
  const ROCK = ['#4a3b52', '#5d4b68', '#3d3046', '#6b5876'];
  const C = TB.col;
  // sunset sky, the lava lights everything from below
  const ENV = Object.assign({}, TB.ENV.sunset, {
    sky: [C('#2b1d5c'), C('#ff9a5a'), C('#8a2e1e')], amb: [C('#c3b2ff'), C('#e0662e')],
    fog: C('#ec8f60'), fogNear: 50, fogFar: 165,
  });
  const SAFE = { start: 1, block: 1, step: 1, beam: 1, rest: 1 };
  const RIVALS = 5;

  const rect = (x, z, w, d) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  function gapXZ(a, b) {
    const dx = Math.max(0, b.x0 - a.x1, a.x0 - b.x1), dz = Math.max(0, b.z0 - a.z1, a.z0 - b.z1);
    return Math.hypot(dx, dz);
  }
  function pick(r, list) {
    let sum = 0;
    for (const e of list) sum += e[1];
    let v = r() * sum;
    for (const e of list) { if (e[1] <= 0) continue; v -= e[1]; if (v <= 0) return e[0]; }
    return list[0][0];
  }

  // ---------------------------------------------------------------- the tower: pieces on a rising circle
  function Tower(seed) {
    const r = U.seeded(seed), ph = r() * TAU;
    const path = [], extras = [];
    const tw = { path, extras, top: 0 };
    let lastRest = 0, lastBonus = 0, prevSeg = '';
    const radius = (y) => 8 + Math.sin(y * 0.09 + ph) * 1.3 * U.clamp(y / 14, 0, 1);
    const colr = () => PLAT[Math.floor(r() * PLAT.length)];
    const add = (s) => { s.i = path.length; s.id = 'p' + s.i; s.coins = s.coins || []; path.push(s); tw.top = Math.max(tw.top, s.top); return s; };
    add({ t: 'start', x: 0, z: 0, top: 0, w: 9, d: 9, h: 3, col: '#efeaff', a: 0, R: 0 });

    const fpOf = (q) => q.fp || rect(q.x, q.z, q.w, q.d);
    const grow = (f, m) => ({ x0: f.x0 - m, x1: f.x1 + m, z0: f.z0 - m, z1: f.z1 + m });
    // the lowest top a piece may have: every earlier lap under it needs room to jump (more above a jump pad)
    function need(c) {
      const f = grow(fpOf(c), 1.0), h = c.h || 0.8;
      let n = -Infinity;
      for (let j = path.length - 2; j >= 0; j--) {
        const q = path[j];
        if (q.top < c.top - 10) break;
        if (gapXZ(f, fpOf(q)) <= 0) n = Math.max(n, q.top + (q.clr || 4.6) + h);
      }
      for (const q of extras) if (gapXZ(f, fpOf(q)) <= 0) n = Math.max(n, q.top + 4.6 + h);
      return n;
    }
    // a w×d piece on the circle of radius R whose edge is `gap` metres past `prev`
    function at(prev, w, d, gap, top, R, extra) {
      const pr = rect(prev.x, prev.z, prev.w, prev.d);
      let lo = prev.a, hi = prev.a + 2.2;
      for (let it = 0; it < 26; it++) {
        const m = (lo + hi) / 2;
        if (gapXZ(pr, rect(Math.cos(m) * R, Math.sin(m) * R, w, d)) < gap) lo = m; else hi = m;
      }
      return Object.assign({ x: Math.cos(hi) * R, z: Math.sin(hi) * R, top, w, d, h: 0.8, a: hi, R }, extra);
    }
    // place a piece past `prev`: on the planned circle or a little further out or in, raised when an
    // earlier lap sits under it. .short > 0: it could not be raised enough (the caller picks another piece)
    function place(prev, w, d, gap, top, R, extra, maxTop) {
      if (prev.t === 'start') { const RR = prev.w / 2 + gap + w / 2; return Object.assign({ x: RR, z: 0, top, w, d, h: 0.8, a: 0, R: RR }, extra); }
      const pr = rect(prev.x, prev.z, prev.w, prev.d);
      const lim = maxTop == null ? prev.top + 1.75 : maxTop;
      let best = null;
      for (const dR of [0, 2.6, -2.4, 4.4, -3.6]) {
        const RR = U.clamp(R + dR, 6.2, 13.5);
        let c = at(prev, w, d, gap, top, RR, extra);
        if (gapXZ(pr, rect(c.x, c.z, w, d)) > gap + 0.15) continue;
        let n = need(c);
        if (n <= c.top) return c;
        if (n <= lim) {
          // a higher piece gets a shorter gap
          const g2 = maxTop == null ? Math.min(gap, 3.3 - (n - prev.top) * 0.55) : gap;
          if (g2 < gap) { c = at(prev, w, d, g2, n, RR, extra); n = Math.max(n, need(c)); }
          if (n <= lim) { c.top = n; return c; }
        }
        if (!best || n - lim < best.short) { best = c; best.short = n - lim; }
      }
      if (best) { best.top = lim; return best; }
      return at(prev, w, d, gap, top, R, extra);
    }

    const SEG = {
      block(prev, d) {
        const w = U.lerp(3.3, 2.2, d) + r() * 0.6, dd = U.clamp(w + (r() - 0.5) * 0.7, 1.9, 4);
        const rise = U.lerp(0.65, 1.2, d) + r() * 0.45;
        const gap = Math.min(U.lerp(0.9, 1.9, d) + r() * 0.7, 3.2 - rise * 0.5);
        const top = prev.top + rise;
        const s = add(place(prev, w, dd, gap, top, radius(top), { t: 'block', col: colr() }));
        if (r() < 0.35) s.coins.push([s.x, s.top + 1.3, s.z]);
        return s;
      },
      stairs(prev) {
        let p = prev;
        const n = 3 + Math.floor(r() * 2), col = colr();
        for (let k = 0; k < n; k++) {
          const top = p.top + (k === 0 ? 0.6 : 0.5);
          p = add(place(p, 1.9, 1.9, k === 0 ? 1.1 + r() * 0.5 : 0.04, top, radius(top), { t: 'step', col, h: 0.6 }));
          if (k % 2 === 1) p.coins.push([p.x, p.top + 1.2, p.z]);
        }
        return p;
      },
      beam(prev, d) {
        const top = prev.top + 0.6, R = radius(top), L = 5 + r() * 2, th = U.lerp(1.15, 0.8, d), gap = 1.1 + r() * 0.5;
        // lie along the axis nearest the circle's direction where the beam ends up
        let alongX = Math.abs(Math.sin(prev.a + 0.7)) > Math.abs(Math.cos(prev.a + 0.7));
        let s = place(prev, alongX ? L : th, alongX ? th : L, gap, top, R, { t: 'beam', col: '#ffffff', h: 0.5 });
        const ax = Math.abs(Math.sin(s.a)) > Math.abs(Math.cos(s.a));
        if (ax !== alongX) { alongX = ax; s = place(prev, alongX ? L : th, alongX ? th : L, gap, top, R, { t: 'beam', col: '#ffffff', h: 0.5 }); }
        add(s);
        s.coins.push([s.x, s.top + 1.2, s.z]);
        return s;
      },
      crumble(prev, d) {
        let p = prev;
        const sz = U.lerp(2.4, 1.9, d);
        for (let k = 0; k < 3; k++) {
          const top = p.top + 0.45;
          p = add(place(p, sz, sz, 1.0 + r() * 0.6, top, radius(top), { t: 'tile', col: '#efe6ff', h: 0.45 }));
          if (r() < 0.6) p.coins.push([p.x, p.top + 1.2, p.z]);
        }
        return p;
      },
      pad(prev) {
        const p = add(place(prev, 2.6, 2.6, 1.2 + r() * 0.5, prev.top + 0.4, radius(prev.top), { t: 'pad', col: '#19d3a2', h: 0.6, clr: 7.6 }));
        const top = p.top + 3.4 + r() * 0.8;
        const s = add(place(p, 3.2, 3.2, 1.5 + r() * 0.6, top, radius(top), { t: 'block', col: colr() }, p.top + 4.6));
        s.coins.push([s.x, s.top + 1.3, s.z]);
        p.coins.push([(p.x + s.x) / 2, (p.top + s.top) / 2 + 2.3, (p.z + s.z) / 2]);
        return s;
      },
      mover(prev, d) {
        const top = prev.top + 0.1, R = radius(top), w = 2.6;
        const A = place(prev, w, w, 0.8, top, R, {});
        if (A.short > 0 || A.top > top + 0.01) return SEG.block(prev, d);
        const span = 5.5 + r() * 2 + d * 1.5;
        const aB = A.a + 2 * Math.asin(Math.min(0.95, span / (2 * R)));
        const B = { x: Math.cos(aB) * R, z: Math.sin(aB) * R, w, d: w, a: aB, top };
        const m = { t: 'mover', x: A.x, z: A.z, top, w, d: w, h: 0.5, a: aB, R, col: '#ffa94d', A: [A.x, A.z], B: [B.x, B.z], per: U.lerp(5.0, 3.6, d) + r() * 0.8, ph: r() * TAU };
        m.fp = { x0: Math.min(A.x, B.x) - w / 2, x1: Math.max(A.x, B.x) + w / 2, z0: Math.min(A.z, B.z) - w / 2, z1: Math.max(A.z, B.z) + w / 2 };
        if (need(m) > top) return SEG.block(prev, d);
        add(m);
        m.coins.push([(A.x + B.x) / 2, top + 1.3, (A.z + B.z) / 2]);
        const top2 = top + 0.9;
        return add(place(B, 3.0, 3.0, 0.8, top2, radius(top2), { t: 'block', col: colr() }, top + 1.6));
      },
      spin(prev, d) {
        const top = prev.top + 0.8;
        const s = add(place(prev, 6.4, 6.4, 1.2 + r() * 0.4, top, radius(top) + 0.6, { t: 'spin', col: '#b197fc', h: 0.8, sw: (r() < 0.5 ? -1 : 1) * (1.5 + d * 1.1) }));
        s.coins.push([s.x + 2.3, s.top + 1.2, s.z + 2.3], [s.x - 2.3, s.top + 1.2, s.z - 2.3]);
        return s;
      },
      rest(prev) {
        const top = prev.top + 1.0;
        const s = add(place(prev, 6.2, 6.2, 1.2, top, radius(top) + 0.5, { t: 'rest', col: '#efeaff', h: 1.2 }));
        for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; s.coins.push([s.x + Math.cos(a) * 1.8, s.top + 1.2, s.z + Math.sin(a) * 1.8]); }
        s.mark = Math.round(s.top);
        lastRest = s.top;
        return s;
      },
    };
    // a dead-end side platform with a big coin, outward from a block
    function bonus(s) {
      const R2 = s.R + s.w / 2 + 3.2;
      const b = { t: 'bonus', id: 'e' + extras.length, x: Math.cos(s.a) * R2, z: Math.sin(s.a) * R2, top: s.top + 0.6, w: 2.2, d: 2.2, h: 0.6, col: '#ff7ac6', big: true };
      if (need(b) > b.top) return;
      b.coins = [[b.x, b.top + 1.3, b.z]];
      extras.push(b);
    }

    tw.next = function () {
      const prev = path[path.length - 1];
      const y = prev.top, d = U.clamp(y / 140, 0, 1);
      let seg = 'block';
      if (path.length > 3) {
        if (y - lastRest > 26) seg = 'rest';
        else {
          seg = pick(r, [['block', 44], ['stairs', y > 4 ? 9 : 0], ['beam', y > 10 ? 8 : 0], ['crumble', y > 7 ? 10 : 0], ['pad', y > 5 ? 10 : 0], ['mover', y > 14 ? 8 : 0], ['spin', y > 20 ? 7 : 0]]);
          if (seg === prevSeg && seg !== 'block') seg = 'block';
        }
      }
      prevSeg = seg;
      const n0 = path.length, rest0 = lastRest;
      let last = SEG[seg](prev, d);
      // a piece squeezed under the lap above it: climb that bit with a jump pad instead
      if (seg !== 'pad' && path.slice(n0).some((s) => s.short > 0.01)) {
        path.length = n0; lastRest = rest0; tw.top = prev.top;
        last = SEG.pad(prev, d);
        prevSeg = 'pad';
      }
      if (prevSeg === 'block' && y > 8 && path.length - lastBonus > 12 && r() < 0.3) { lastBonus = path.length; bonus(last); }
      return last;
    };
    tw.until = function (y) { let n = 0; while (tw.top < y && n++ < 400) tw.next(); };
    return tw;
  }

  // ---------------------------------------------------------------- the mode
  const L = {
    id: 'lava', world: true, name: 'Lav Yükseliyor', tag: 'Hayatta kal', c1: '#ff8a3d', c2: '#c2361b',
    desc: 'Her seferinde yeni bir kule. Lav yetişmeden tırman!',
    art: '<svg viewBox="0 0 80 80"><rect x="8" y="44" width="21" height="9" rx="2.5" fill="#59c8ff" stroke="#15123b" stroke-width="3"/><rect x="33" y="30" width="20" height="9" rx="2.5" fill="#ffd23f" stroke="#15123b" stroke-width="3"/><rect x="52" y="14" width="21" height="9" rx="2.5" fill="#ff7ac6" stroke="#15123b" stroke-width="3"/><path d="M2 63c6-5 10-5 15 0s10 5 15 0 10-5 15 0 10 5 15 0 10-5 16 0v15H2z" fill="#ff5a1f" stroke="#15123b" stroke-width="3" stroke-linejoin="round"/><circle cx="22" cy="71" r="3" fill="#ffd23f"/><circle cx="52" cy="72" r="2.5" fill="#ffd23f"/></svg>',
    how: ['Lav aşağıdan yükseliyor: bloktan bloğa zıplayarak yukarı çık.', 'Ne kadar yükseğe çıkarsan o kadar puan; her 25 metrede ödül var.', 'Yeşil ped fırlatır, beyaz kareler çöker, turuncu platformu bekle.'],
    camDist: 11, camPitch: 0.32, minPitch: -0.15,
    restartText: 'Baştan başla',
    dieText: { lava: 'Lav yaktı!', fall: 'Düştün!', spin: 'Çarpıldın!' },
    bestText: (s) => (s.best.lava > 0 ? s.best.lava + ' m' : ''),
    pauseInfo: () => 'Yükseklik ' + Math.floor(L.maxY) + ' m · En iyi ' + S().best.lava + ' m',
    enter(G) {
      // rivals that touch a jump pad move on to the piece after it
      const padHook = W.on.pad;
      W.on.pad = (b, c) => { if (padHook) padHook(b, c); if (b.bot && c.pi !== undefined) b.pi = c.pi; };
      setup(G);
    },
    restart(G) { W.parts.length = 0; G.revives = 0; setup(G); Cam.snap(G.p); },
    onCoin(G, c) { L.taken.add(c.id); },
    step(G, dt) {
      if (G.st === 'play') {
        L.t += dt;
        if (L.t >= 3) {
          if (L.grace > 0) L.grace -= dt;
          else {
            L.runT += dt;
            let v = Math.min(1.25, 0.42 + L.runT * 0.0062);
            const lead = L.maxY - L.lavaY;
            if (lead > 16) v += (lead - 16) * 0.12;
            L.lavaY += v * dt;
          }
        }
      }
      const ly = L.lavaY - 0.1;
      for (const b of W.bodies) if (b.alive && b.y < ly) b.kill('lava');
      for (const b of L.bots) if (b.alive) bot(G, b, dt);
    },
    update(G, dt, run) {
      const p = G.p;
      if (run) {
        countdown();
        if (p.alive && p.onGround && p.ground) {
          if (p.y > L.maxY + 0.01) { L.maxY = p.y; milestone(G); }
          const s = p.ground.pi !== undefined ? L.tw.path[p.ground.pi] : null;
          if (s && SAFE[s.t] && p.ground === s.c) L.safe = s;
        }
        let hi = L.maxY;
        for (const b of L.bots) if (b.alive && b.y > hi) hi = b.y;
        if (hi + 40 > L.tw.top) { L.tw.until(hi + 70); build(); }
        else if (L.lavaY - 14 > L.builtLo + 18) build();
        fx(G, dt);
        autoCam(G, dt);
        if (G.st === 'play' && p.alive && p.y - L.lavaY < 3.2) {
          L.warnT -= dt;
          if (L.warnT <= 0) { L.warnT = 0.8; TB.sfx.warn(); }
        }
      }
      hud(G);
      heat(G);
    },
    draw(G, dyn) {
      const y = L.lavaY;
      dyn.aabb(-220, y - 30, -220, 220, y, 220, '#ff5a1f', 1);
      for (const b of L.blobs) {
        const k = Math.sin(b.ph);
        if (k <= 0) continue;
        const s = b.s * (0.6 + 0.4 * k);
        dyn.aabb(b.x - s, y - 0.1, b.z - s, b.x + s, y + k * b.h, b.z + s, k > 0.75 ? '#ffd23f' : '#ff9a2e', 1);
      }
    },
    onBotKill(G, b, why) {
      W.burst(b.x, b.y + 1, b.z, ['#ffd23f', '#ff7a1a', AV.get('shirt', b.look.shirt).c], 18, 6, 1, 0.18, 14, 0.4);
      dropLabel(b);
      const left = L.bots.filter((x) => x.alive).length;
      G.feed(b.name + (why === 'lava' ? ' lava düştü' : ' elendi') + ' · ' + left + ' rakip kaldı');
      if (!left && G.p.alive && G.st === 'play' && !L.lastStand) {
        L.lastStand = true;
        TB.addCoins(15); G.runCoins += 15; G.coinsHud(true); TB.sfx.cash();
        G.hint('Son kalan sensin! +15 altın', 2);
      }
    },
    onDeath(G) {
      const s = S(), h = Math.max(0, Math.floor(L.maxY));
      const record = h > s.best.lava;
      if (record) s.best.lava = h;
      TB.quest('lava', h);
      const xpAll = 8 + Math.floor(h / 3), xp = Math.max(0, xpAll - L.xpGiven);
      L.xpGiven = Math.max(L.xpGiven, xpAll);
      TB.badges.check();
      const left = L.bots.filter((b) => b.alive).length;
      G.end({
        title: 'Lav seni yakaladı!', big: h, unit: 'm', best: s.best.lava, record, xp,
        sub: 'En iyi: ' + s.best.lava + ' m · ' + (left ? left + ' rakip hâlâ tırmanıyor' : 'Tüm rakipleri geçtin!'),
        revive: G.revives < 2 && L.safe ? { cost: G.revives ? 60 : 30 } : null,
      });
    },
    revive(G) {
      const s = L.safe || L.tw.path[0];
      L.lavaY = Math.min(L.lavaY, s.top - 7);
      L.grace = 2.5;
      build();
      G.respawn(s.x, s.top + 0.05, s.z);
      TB.keepOn(true);
      G.hint('Lav geri çekildi! Hadi!', 1.5);
    },
    exit() {
      const h = $('heat');
      if (h) h.style.opacity = '0';
      L.heatO = 0;
    },
  };

  function setup(G) {
    L.seed = ((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0;
    L.tw = Tower(L.seed);
    L.tw.until(70);
    L.lavaY = -5; L.t = 0; L.runT = 0; L.grace = 0; L.maxY = 0; L.mile = 0; L.xpGiven = 0; L.cd = 99;
    L.taken = new Set(); L.safe = L.tw.path[0]; L.camFree = 0; L.warnT = 0; L.lastStand = false; L.heatO = -1;
    L.blobs = [];
    for (let i = 0; i < 16; i++) L.blobs.push({ x: 0, z: 0, s: 0.5, h: 0.3, sp: 1.5 + Math.random() * 2, ph: -Math.random() * 3 });
    TB.R.env = ENV;
    const rng = U.seeded(L.seed + 7);
    const names = AV.NAMES.slice();
    for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = names[i]; names[i] = names[j]; names[j] = t; }
    L.bots = [];
    for (let i = 0; i < RIVALS; i++) {
      const a = 0.4 + (i / RIVALS) * TAU;
      const b = new W.Body({ x: Math.cos(a) * 2.6, y: 0.02, z: Math.sin(a) * 2.6, yaw: rng() * TAU });
      b.bot = true; b.noCoins = true; b.name = names[i]; b.look = AV.random(rng); b.seed = i * 13 + 3;
      b.skill = rng(); b.speed = 6.4 + b.skill * 1.0; b.err = U.lerp(0.075, 0.018, b.skill);
      b.pi = 0; b.lastPi = -1; b.stuck = 0; b.ox = 0; b.oz = 0; b.hop = 1 + rng() * 3;
      L.bots.push(b);
    }
    W.bodies = [G.p].concat(L.bots);
    G.p.place(0.5, 0.02, -1.5, -Math.PI / 2);
    Cam.yaw = Math.PI; Cam.pitch = 0.8;
    build();
    hud(G);
  }

  // ---------------------------------------------------------------- level window: pieces near the action
  function build() {
    const tw = L.tw, lo = L.lavaY - 14;
    W.clearLevel();
    for (const s of tw.path) { if (s.top >= lo) piece(s); else s.c = null; }
    for (const s of tw.extras) if (s.top >= lo) piece(s);
    for (let k = Math.floor(lo / 20); k <= Math.ceil(tw.top / 20); k++) walls(k);
    L.builtLo = lo;
    for (const b of L.bots) {
      if (!b.alive) continue;
      b.lbl = W.label(U.esc(b.name), b.x, b.y, b.z);
      b.lbl.follow = b; b.lbl.maxD = 45;
    }
  }
  function dropLabel(b) {
    if (!b.lbl) return;
    b.lbl.el.remove();
    const i = W.labels.indexOf(b.lbl);
    if (i >= 0) W.labels.splice(i, 1);
    b.lbl = null;
  }
  function piece(s) {
    const x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, z0 = s.z - s.d / 2, z1 = s.z + s.d / 2, y1 = s.top, y0 = s.top - s.h;
    let c = null;
    if (s.t === 'tile') c = W.tile(x0, y0, z0, x1, y1, z1, s.col, { delay: 0.5, back: 2.8 });
    else if (s.t === 'pad') {
      c = W.box(x0, y0, z0, x1, y1, z1, s.col, { k: 'pad', v: 19 });
      W.decoAABB(s.x - 0.75, y1, s.z - 0.75, s.x + 0.75, y1 + 0.06, s.z + 0.75, '#ffffff', 0.5);
    } else if (s.t === 'mover') {
      const A = s.A, B = s.B, per = s.per, ph = s.ph, top = s.top;
      c = W.mover({ w: s.w, h: s.h, d: s.d, col: s.col, path: (t) => { const u = 0.5 - 0.5 * Math.cos((t * TAU) / per + ph); return [A[0] + (B[0] - A[0]) * u, top, A[1] + (B[1] - A[1]) * u]; } });
    } else if (s.t === 'spin') {
      c = W.box(x0, y0, z0, x1, y1, z1, s.col);
      W.box(s.x - 0.5, y1, s.z - 0.5, s.x + 0.5, y1 + 1.3, s.z + 0.5, '#2b2560');
      W.spinner({ x: s.x, y: y1 + 0.55, z: s.z, len: 2.9, th: 0.24, hy: 0.24, w: s.sw, a0: s.i, arms: 2, col: '#ff3b5c', hub: 0.5 });
    } else {
      c = W.box(x0, y0, z0, x1, y1, z1, s.col);
      if (s.t === 'start') {
        W.decoAABB(x0 - 0.3, y0 - 0.5, z0 - 0.3, x1 + 0.3, y0, z1 + 0.3, '#3d3046');
        W.decoAABB(x0 + 0.5, y1, z0 + 0.5, x1 - 0.5, y1 + 0.03, z0 + 0.9, '#ffd23f', 0.2);
        W.decoAABB(x0 + 0.5, y1, z1 - 0.9, x1 - 0.5, y1 + 0.03, z1 - 0.5, '#ffd23f', 0.2);
      } else if (s.t === 'rest') {
        W.decoAABB(x0 + 0.4, y1, z0 + 0.4, x1 - 0.4, y1 + 0.03, z1 - 0.4, '#ffd23f', 0.25);
        W.decoAABB(x0 + 0.9, y1, z0 + 0.9, x1 - 0.9, y1 + 0.04, z1 - 0.9, '#efeaff');
        const l = W.label(s.mark + ' m', s.x, y1 + 3.4, s.z, 'cp');
        l.maxD = 70;
      }
    }
    if (c && s.i !== undefined) { c.pi = s.i; s.c = c; }
    s.coins.forEach((p, k) => {
      const id = s.id + ':' + k;
      if (!L.taken.has(id)) W.coin(p[0], p[1], p[2], { id, big: !!s.big, v: s.big ? 5 : 1 });
    });
  }
  // crater walls around the tower, built in 20 m bands
  function walls(k) {
    const r = U.seeded(L.seed + 7919 * (k + 1000));
    const y0 = k * 20, y1 = y0 + 20;
    for (let i = 0; i < 12; i++) {
      const a = r() * TAU, R = 30 + r() * 10, w = 2 + r() * 3;
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      W.decoAABB(x - w, y0 - 2, z - w, x + w, y1 + r() * 5, z + w, ROCK[Math.floor(r() * ROCK.length)]);
      if (r() < 0.3) {
        const cy = y0 + r() * 14;
        W.decoAABB(x - w * 0.5, cy, z - w * 0.5, x + w * 0.5, cy + 0.35, z + w * 0.5, '#ff7a1a', 1);
      }
    }
  }

  // ---------------------------------------------------------------- pieces of the run
  function countdown() {
    if (L.t < 3.7) {
      const n = 3 - Math.floor(L.t);
      if (n !== L.cd) {
        L.cd = n;
        const b = $('banner');
        b.innerHTML = '<div class="bt outline">' + (n > 0 ? n : 'Tırman!') + '</div>';
        b.classList.add('on');
        TB.sfx.count(n <= 0);
      }
    } else if (L.cd !== -1) { L.cd = -1; $('banner').classList.remove('on'); }
  }
  function milestone(G) {
    const m = Math.floor(L.maxY / 25);
    if (m <= L.mile) return;
    L.mile = m;
    const bonus = 5 + m * 2;
    TB.addCoins(bonus); G.runCoins += bonus; G.coinsHud(true);
    TB.sfx.levelup(); TB.vib(30);
    G.hint(m * 25 + ' metre! +' + bonus + ' altın', 1.8);
    W.confetti(G.p.x, G.p.y + 3, G.p.z, 36);
  }
  function hud(G) {
    const h = Math.max(0, Math.floor(L.maxY));
    const gap = Math.max(0, Math.floor(G.p.y - L.lavaY));
    G.hud(h + ' m', L.t < 3 ? 'Hazır ol!' : 'Lav ' + gap + ' m aşağıda');
  }
  function heat(G) {
    const el = $('heat');
    if (!el) return;
    let o = 0;
    if ((G.st === 'play' || G.st === 'dead') && L.t >= 3) o = U.clamp(1 - (G.p.y - L.lavaY - 1) / 5, 0, 0.85);
    if (Math.abs(o - L.heatO) > 0.02) { el.style.opacity = o.toFixed(2); L.heatO = o; }
  }
  function fx(G, dt) {
    const p = G.p;
    for (const b of L.blobs) {
      b.ph += dt * b.sp;
      if (b.ph > Math.PI) {
        b.ph = -Math.random() * 2;
        const a = Math.random() * TAU, d = 2 + Math.random() * 20;
        b.x = p.x + Math.cos(a) * d; b.z = p.z + Math.sin(a) * d; b.s = 0.3 + Math.random() * 0.8; b.h = 0.2 + Math.random() * 0.5;
      }
    }
    if (Math.random() < dt * 5) {
      const a = Math.random() * TAU, d = 1 + Math.random() * 14;
      W.burst(p.x + Math.cos(a) * d, L.lavaY + 0.2, p.z + Math.sin(a) * d, ['#ffd23f', '#ff7a1a'], 2, 2.5, 1.6, 0.09, -3, 1);
    }
  }
  // keep the camera outside the tower looking in, unless the player turns it
  function autoCam(G, dt) {
    const p = G.p;
    if (TB.IN.cam) { L.camFree = 2.2; return; }
    if (L.camFree > 0) { L.camFree -= dt; return; }
    if (!p.alive) return;
    // on the start platform look down from high up; out on the tower come down level with the climb
    const rr = Math.hypot(p.x, p.z);
    Cam.pitch = U.damp(Cam.pitch, rr < 4.6 ? 0.8 : L.camPitch, 1.5, dt);
    if (rr < 3.5) return;
    let d = Math.atan2(p.x, p.z) - Cam.yaw;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    Cam.yaw += d * Math.min(1, dt * 1.6);
  }

  // ---------------------------------------------------------------- rivals: follow the pieces, jump at edges, slip sometimes
  function bot(G, b, dt) {
    const path = L.tw.path;
    if (L.t < 3) {
      b.inX = b.inZ = 0;
      b.hop -= dt;
      if (b.hop <= 0 && b.onGround) { b.hop = 1 + Math.random() * 2.5; b.jump = true; b.jumpHeld = true; }
      return;
    }
    if (b.onGround && b.ground && b.ground.pi !== undefined) b.pi = b.ground.pi;
    const nxt = path[b.pi + 1];
    if (!nxt || !nxt.c) { b.inX = b.inZ = 0; return; }
    if (b.pi !== b.lastPi) {
      b.lastPi = b.pi;
      // a moment to look where to go next, like a person would
      b.think = 0.08 + Math.random() * U.lerp(0.75, 0.2, b.skill);
      const m = Math.max(0, Math.min(nxt.w, nxt.d) / 2 - 0.7);
      b.ox = (Math.random() - 0.5) * 2 * m; b.oz = (Math.random() - 0.5) * 2 * m;
    }
    const nc = nxt.c;
    const tx = (nc.x0 + nc.x1) / 2 + (nc.mover ? 0 : b.ox), tz = (nc.z0 + nc.z1) / 2 + (nc.mover ? 0 : b.oz);
    let dx = tx - b.x, dz = tz - b.z;
    const dist = Math.hypot(dx, dz) || 1;
    dx /= dist; dz /= dist;
    if (!b.onGround) {
      b.inX = dx; b.inZ = dz;
      b.jumpHeld = !b.bad && b.vy > 0;
      return;
    }
    const g = b.ground;
    let go = true;
    if (g && g.k !== 'fall') {
      if (nc.mover && g !== nc && gapXZ(g, nc) > 1.0) go = false;
      else if (nc.k === 'fall' && g !== nc && nc.st !== 0) go = false;
      else if (g.mover && !nc.mover && gapXZ(g, nc) > 1.1) go = false;
    }
    const k = b.r + 0.3;
    const edge = W.groundBelow(b.x + dx * k, b.y + 0.3, b.z + dz * k, 0.05) < b.y - 0.5;
    if (!go) {
      // walk up to the edge and wait for the moving platform
      if (edge || (g && g.mover)) { b.inX = b.inZ = 0; } else { b.inX = dx * 0.6; b.inZ = dz * 0.6; }
      b.stuck = 0;
      return;
    }
    if (b.think > 0 && !(g && g.k === 'fall') && path[b.pi].t !== 'spin') { b.think -= dt; b.inX = b.inZ = 0; return; }
    b.inX = dx; b.inZ = dz;
    if (dist < 0.5 && nc.k !== 'pad') return;
    const hs = Math.hypot(b.vx, b.vz);
    b.stuck = hs < 1.2 ? b.stuck + dt : 0;
    if (edge || b.stuck > 0.15 || spinnerNear(b)) {
      b.jump = true; b.jumpHeld = true; b.stuck = 0;
      b.bad = b.pi >= 6 && Math.random() < b.err;
    }
  }
  function spinnerNear(b) {
    for (const s of W.spinners) {
      if (Math.abs(b.y - (s.y - 0.55)) > 0.8) continue;
      const rx = b.x - s.x, rz = b.z - s.z, d = Math.hypot(rx, rz);
      if (d > s.len + 0.7 || d < s.hub) continue;
      const phi = Math.atan2(-rz, rx);
      for (let k = 0; k < s.arms; k++) {
        const ak = s.a + (k * TAU) / s.arms;
        let da = s.w > 0 ? phi - ak : ak - phi;
        da = ((da % TAU) + TAU) % TAU;
        if (da / Math.abs(s.w) < 0.3) return true;
      }
    }
    return false;
  }

  TB.defMode(L);
  TB.lavaDebug = { Tower, L };
})();
