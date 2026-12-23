/* TURBOX LİTE world: Kar Kaçışı — an endless run down a snowy mountain ridge with an avalanche at your heels.
   You run by yourself: steer left and right, jump logs and crevasses, dodge rocks, trees, cabins and rolling
   snowballs. Snow piles slow you down and let the avalanche catch up. Score: metres. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, T = TB.T, R = TB.R, Cam = TB.Cam, IN = TB.IN, P = TB.party;
  const S = () => TB.save;
  const TAU = Math.PI * 2;
  const CH = 40, HW = 5, AMAX = 15, SIDE = 7.5, AHEAD = 5, PADV = 18;
  const ENV = Object.assign({}, TB.ENV.ice, { fogNear: 70, fogFar: 205 });
  const speedAt = (s) => Math.min(15.5, 8.4 + Math.max(0, s) / 140);
  const SNOW = ['#f5f8ff', '#e2eaf9'], ICE = ['#c4ecff', '#acdffa'], POLE = ['#ff5b3a', '#2f7de0'];
  const TIPS = {
    log: 'Kütük! Zıplayarak geç.', gap: 'Yarık! Zıpla.', padgap: 'Yeşil ped seni uçurur. Pedde zıplama!',
    mounds: 'Kar yığını seni yavaşlatır, çığ yaklaşır!', balls: 'Kartopu! O öbür taraftayken geç.',
    roll: 'Kartopları üstüne geliyor! Kenara kaç.', bridge: 'Dar köprü! Düşmeden geç.', ice: 'Buz kaygan, erken dön!',
    trees: 'Ağaçların arasındaki boşluktan geç.', cabin: 'Kulübenin yanından dolaş.',
  };

  const K = {
    id: 'run', world: true, music: 'run', name: 'Kar Kaçışı', tag: 'Sonsuz koşu', c1: '#59c8ff', c2: '#2f6fd6',
    desc: 'Çığ arkanda! Kaya, ağaç ve yarıklardan kaçarak koş.',
    art: '<svg viewBox="0 0 80 80"><g stroke="#15123b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M3 72L31 22l13 20 9-12 24 42z" fill="#fff"/><path d="M31 22l6 11-6-2-6 5z" fill="#bfe3ff"/><path d="M10 72l7-16 7 16z" fill="#2fae55"/><path d="M13 60l4-10 4 10z" fill="#2fae55"/><circle cx="57" cy="60" r="11" fill="#eaf4ff"/><path d="M38 56h6M36 63h7" fill="none"/></g></svg>',
    how: ['Kendiliğinden koşarsın: sola sağa kaydırarak engellerden kaç.', 'Kütük ve yarıkların üstünden zıpla. Yeşil ped seni uçurur, onda zıplama!', 'Kar yığınları yavaşlatır ve çığ yaklaşır. Kalkan ve mıknatısı kap!'],
    camDist: 8.5, camPitch: 0.32, minPitch: 0.1,
    restartText: 'Baştan başla',
    dieText: { fall: 'Düştün!', rock: 'Kayaya çarptın!', tree: 'Ağaca çarptın!', log: 'Kütüğe takıldın!', cabin: 'Kulübeye çarptın!', ball: 'Kartopu çarptı!', snow: 'Çığ yakaladı!', wall: 'Çarptın!' },
    bestText: (s) => (s.best.run > 0 ? s.best.run + ' m' : ''),
    pauseInfo: () => Math.floor(K.maxS) + ' m · En iyi ' + (S().best.run || 0) + ' m',
    enter(G) { setup(G); },
    restart(G) { W.parts.length = 0; G.revives = 0; setup(G); Cam.snap(G.p); },
    onCoin(G, c) {
      K.taken.add(c.id); K.coins += c.v || 1;
      if (K.x2 > 0) { TB.addCoins(c.v || 1); G.runCoins += c.v || 1; }
    },
    step(G, dt) { step(G, dt); },
    update(G, dt, run) {
      const p = G.p;
      if (run) {
        K.pt += dt;
        if (K.phase === 'ready' && P.countdown(K, G, 3)) {
          K.phase = 'run'; K.go = 0.45; K.lastZ = p.z;
          if (G.st === 'play') G.hint('Kaç!', 1);
        }
        stream(G);
        if (p.alive && K.phase === 'run') { milestone(G); tips(G); }
        if (G.st === 'play' && K.phase === 'run' && K.A < 8) {
          K.warnT -= dt;
          Cam.shake = Math.max(Cam.shake, ((8 - K.A) / 8) * 0.22);
          if (K.warnT <= 0) { K.warnT = 0.9; TB.sfx.warn(); }
        }
      }
      if (p.onGround) K.ay = U.damp(K.ay, p.y, 3, dt);
      flakes(G, dt);
      camera(G, dt);
      hud(G);
      p.hide = K.inv > 0 && p.alive && Math.floor(W.t * 14) % 2 === 0;
    },
    draw(G, dyn) { draw(G, dyn); },
    onDeath(G, why) {
      const s = S(), m = Math.floor(K.maxS);
      const record = m > (s.best.run || 0);
      if (record) s.best.run = m;
      const xpAll = 6 + Math.floor(m / 25), xp = Math.max(0, xpAll - K.xpGiven);
      K.xpGiven = Math.max(K.xpGiven, xpAll);
      if (TB.quest) TB.quest('run', m, true);
      TB.badges.check();
      G.end({
        title: why === 'snow' ? 'Çığ yakaladı!' : why === 'fall' ? 'Düştün!' : 'Çarptın!',
        big: m, unit: 'm', best: s.best.run, record, xp,
        sub: 'En iyi: ' + s.best.run + ' m · ' + K.coins + ' altın topladın',
        revive: G.revives < 2 ? { cost: G.revives ? 60 : 30 } : null,
      });
    },
    revive(G) {
      const q = safeSpot(G);
      K.A = AMAX; K.inv = 2.6; K.slow = 0; K.block = 0; K.go = 0.5;
      G.respawn(q.x, q.y, -q.s, 0);
      K.lastZ = -q.s;
      TB.keepOn(true);
      G.hint('Devam! Kaç!', 1.2);
    },
    exit(G) { W.dropExtra(); R.fov = 1.05; if (G && G.p) G.p.hide = false; P.unbanner(); },
  };

  function setup(G) {
    W.clearLevel();
    TB.R.env = ENV;
    K.seed = ((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0;
    K.desc = new Map(); K.top = -1; K.live = new Map(); K.taken = new Set(); K.seen = {};
    K.best = S().best.run || 0;
    K.phase = 'ready'; K.pt = 0; K.cd = 99; K.maxS = 0; K.mile = 0; K.A = AMAX; K.ay = 0;
    K.inv = 0; K.slow = 0; K.mag = 0; K.x2 = 0; K.shield = false; K.block = 0; K.go = 0;
    K.coins = 0; K.xpGiven = 0; K.warnT = 0; K.lastZ = 0;
    K.flakes = [];
    for (let i = 0; i < 46; i++) K.flakes.push({ x: (Math.random() - 0.5) * 30, y: Math.random() * 14, z: 6 - Math.random() * 46, sp: 0.8 + Math.random() * 1.3, ph: Math.random() * TAU });
    G.p.place(0, 0.02, 0, 0);
    G.p.speed = speedAt(0);
    G.p.hide = false;
    W.bodies = [G.p];
    for (let i = 0; i <= AHEAD; i++) addChunk(i);
    W.killY = -9;
    R.fov = 1.05;
    Cam.yaw = Math.PI * 0.9;
  }

  // ---------------------------------------------------------------- per physics step: run, steer, get hit
  function step(G, dt) {
    const p = G.p;
    if (K.phase !== 'run') { p.inX = p.inZ = 0; return; }
    // once you are down the avalanche rolls over you
    if (!p.alive) { if (K.A > -8) K.A -= 13 * dt; return; }
    const sNow = -p.z, v = speedAt(sNow);
    if (K.slow > 0) K.slow -= dt;
    if (K.inv > 0) K.inv -= dt;
    if (K.mag > 0) K.mag -= dt;
    if (K.x2 > 0) K.x2 -= dt;
    const sp = v * (K.slow > 0 ? 0.55 : 1);
    p.speed = sp;
    let sx = 0;
    if (G.st === 'play') {
      sx = IN.jx;
      const k = IN.keys;
      if (k.l || k.r) sx = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    }
    p.inX = (U.clamp(sx * 1.2, -1, 1) * SIDE) / sp;
    p.inZ = -1;
    // the avalanche gains on you whenever you are slower than it
    K.A = Math.min(AMAX, K.A + (sp - (v - 0.7)) * dt);
    if (K.A < 1.2) { p.kill('snow'); return; }
    // blocked by something solid while running = a crash
    if (K.go > 0) K.go -= dt;
    else if (p.onGround && K.lastZ - p.z < sp * dt * 0.3) { K.block += dt; if (K.block > 0.06 && hit(G, null, 'wall', null)) return; }
    else K.block = 0;
    K.lastZ = p.z;
    if (sNow > K.maxS) K.maxS = sNow;

    const ci = Math.floor(sNow / CH), x = p.x, y = p.y, z = p.z, r = p.r;
    for (let i = ci - 1; i <= ci + 1; i++) {
      const D = K.live.get(i);
      if (!D) continue;
      for (const h of D.hz) {
        if (h.dead) continue;
        if (h.x0 + 0.12 < x + r && h.x1 - 0.12 > x - r && h.z0 + 0.12 < z + r && h.z1 - 0.12 > z - r && h.y0 < y + p.h - 0.2 && h.y1 - 0.12 > y) {
          if (hit(G, D, h.kind, h)) return;
        }
      }
      for (const m of D.mounds) {
        if (m.hit || !(m.x0 < x + r && m.x1 > x - r && m.z0 < z + r && m.z1 > z - r && y < m.top + 0.6)) continue;
        m.hit = true;
        K.slow = 0.8;
        W.burst(x, y + 0.4, z - 0.4, ['#ffffff', '#e2eaf9'], 14, 5, 0.6, 0.2, 10, 0.2);
        TB.sfx.thud(); TB.vib(20);
        if (G.st === 'play') G.feed('Kar yığını! Yavaşladın');
      }
      for (const it of D.items) {
        if (it.taken) continue;
        const dx = it.x - x, dy = it.y - (y + 1.1), dz = -it.s - z;
        if (dx * dx + dz * dz < 1.7 && dy * dy < 2.2) power(G, it);
      }
    }
    // snowballs: the sweeping ones nearby, and any rolling one in the window
    for (const D of K.live.values()) {
      for (const b of D.balls) {
        if (b.gone) continue;
        if (b.m === 'roll' && b.t0 < 0) { if (b.grp[0].s0 - sNow < b.grp.act) { for (const o of b.grp) o.t0 = W.t; } else continue; }
        const q = ballAt(b, W.t);
        if (b.m === 'roll' && q[3] <= b.sEnd + 1e-3) { b.gone = true; W.puff(q[0], q[1], q[2], '#ffffff', 12); continue; }
        if (Math.abs(q[2] - z) > 4) continue;
        const d = Math.hypot(q[0] - x, q[2] - z);
        if (d < b.rad + r - 0.15 && y < q[1] + b.rad * 0.7) { if (hit(G, D, 'ball', b)) return; }
      }
    }
    // the magnet pulls coins in
    if (K.mag > 0) {
      for (const c of W.coins) {
        if (c.taken) continue;
        const dx = x - c.x, dy = y + 1.1 - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz);
        if (d < 8 && d > 0.05) { const k = Math.min(1, (24 * dt) / d); c.x += dx * k; c.y += dy * k; c.z += dz * k; }
      }
    }
  }

  // returns true when the run is over (or the shield took the hit)
  function hit(G, D, kind, h) {
    const p = G.p;
    if (K.inv > 0) return false;
    if (K.shield) {
      K.shield = false; K.inv = 1.2; K.block = 0;
      if (h && h.tag !== undefined && D) { h.dead = true; D.dead[h.tag] = true; vis(D); }
      if (kind === 'ball' && h) h.gone = true;
      W.burst(p.x, p.y + 1.2, p.z - 0.8, ['#59e0ff', '#ffffff', '#8e89b3'], 26, 8, 0.9, 0.2, 14, 0.6);
      TB.sfx.crash(); TB.vib(40); Cam.shake = 0.5;
      if (G.st === 'play') G.hint('Kalkan seni korudu!', 1.2);
      return true;
    }
    W.burst(p.x, p.y + 1, p.z - 0.6, ['#ffffff', '#e2eaf9'], 18, 6, 0.8, 0.22, 12, 0.2);
    TB.sfx.crash();
    p.kill(kind);
    return true;
  }

  function power(G, it) {
    it.taken = true;
    const p = G.p;
    W.burst(it.x, it.y, -it.s, ['#ffffff', it.kind === 'mag' ? '#ff3b5c' : it.kind === 'shield' ? '#59e0ff' : '#ff7ac6'], 18, 5, 0.6, 0.15, 6, 0.8);
    TB.sfx.power(); TB.vib(25);
    if (it.kind === 'mag') { K.mag = 10; if (G.st === 'play') G.hint('Mıknatıs! Altınlar sana gelir', 1.4); }
    else if (it.kind === 'shield') { K.shield = true; if (G.st === 'play') G.hint('Kalkan! Bir çarpmaya dayanır', 1.4); }
    else { K.x2 = 12; if (G.st === 'play') G.hint('2x altın!', 1.2); }
    if (TB.quest) TB.quest('power', 1);
    W.puff(p.x, p.y + 1.5, p.z, '#ffffff', 6);
  }

  function milestone(G) {
    const m = Math.floor(K.maxS / 250);
    if (m <= K.mile) return;
    K.mile = m;
    if (G.st !== 'play') return;
    TB.addCoins(5); G.runCoins += 5; G.coinsHud(true);
    TB.sfx.cash();
    G.feed(m * 250 + ' m! +5 altın');
    if (K.best > 0 && m * 250 > K.best && (m - 1) * 250 <= K.best) G.hint('Rekorunu geçtin!', 1.6);
  }

  // a one-time tip the first time each kind of obstacle shows up ahead
  function tips(G) {
    if (G.st !== 'play') return;
    const s = K.maxS, v = speedAt(s), how = S().howto;
    for (const D of K.live.values()) {
      for (const t of D.tips) {
        if (t.done || s < t.s - v * 1.7) continue;
        t.done = true;
        if (s > t.s + 2 || how['run.' + t.f]) continue;
        how['run.' + t.f] = 1;
        G.hint(TIPS[t.f], 1.8);
        return;
      }
    }
  }

  function hud(G) {
    if (G.st !== 'play' && G.st !== 'dead') return;
    const parts = [];
    if (K.phase === 'run' && K.A < 7) parts.push('Çığ yaklaşıyor!');
    if (K.shield) parts.push('Kalkan');
    if (K.mag > 0) parts.push('Mıknatıs ' + Math.ceil(K.mag));
    if (K.x2 > 0) parts.push('2x altın ' + Math.ceil(K.x2));
    const best = S().best.run || 0;
    G.hud(K.phase === 'ready' ? 'Hazır ol' : Math.floor(K.maxS) + ' m', parts.length ? parts.join(' · ') : best ? 'En iyi ' + best + ' m' : 'Koş!');
  }

  function camera(G, dt) {
    const port = R.cssW / Math.max(1, R.cssH) < 0.8;
    if (K.phase === 'ready') {
      // during the countdown the camera looks back at you and the avalanche, then swings in behind
      const t = U.clamp(K.pt / 3, 0, 1), e = t * t * (3 - 2 * t);
      Cam.yaw = Math.PI * 0.9 * (1 - e);
      Cam.pitch = U.lerp(0.42, port ? 0.4 : 0.32, e);
    } else {
      Cam.yaw = U.damp(Cam.yaw, 0, 9, dt);
      Cam.pitch = U.damp(Cam.pitch, port ? 0.4 : 0.32, 4, dt);
    }
    const v = K.phase === 'run' && G.p.alive ? G.p.speed : 0;
    R.fov = U.damp(R.fov, (port ? 1.2 : 1.05) + Math.max(0, v - 8.4) * 0.016, 3, dt);
  }

  function flakes(G, dt) {
    const p = G.p;
    for (const f of K.flakes) {
      f.y -= f.sp * dt;
      f.x += Math.sin(W.t * 0.8 + f.ph) * 0.5 * dt;
      if (f.y < p.y - 3) f.y += 16;
      if (f.z > p.z + 9) f.z -= 46;
      if (f.z < p.z - 37) f.z += 46;
      if (f.x > p.x + 15) f.x -= 30; else if (f.x < p.x - 15) f.x += 30;
    }
  }

  // ---------------------------------------------------------------- the window of track around you
  function stream(G) {
    const ci = Math.max(0, Math.floor(-G.p.z / CH));
    for (const [i, D] of K.live) if (i < ci - 1) dropChunk(D);
    for (let i = Math.max(0, ci - 1); i <= ci + AHEAD; i++) if (!K.live.has(i)) { addChunk(i); break; }
    W.killY = Math.min(desc(ci).lvl, desc(ci + 1).lvl) - 9;
  }
  function desc(i) {
    while (K.top < i) { K.top++; K.desc.set(K.top, gen(K.top)); }
    return K.desc.get(i);
  }
  function addChunk(i) {
    const D = desc(i);
    K.live.set(i, D);
    // ground is solid all the way down, so a fall into a crevasse ends against its far wall, not inside it
    for (const g of D.strips) W.box(g.x0, g.top - (g.bridge ? 0.6 : 12), -g.s1, g.x1, g.top, -g.s0, '#ffffff', { noDraw: true, noCam: true, k: g.k, v: g.v, chunk: i });
    const back = i ? D.s0 : -26;
    W.box(-HW - 0.8, D.lvl - 30, -D.s1, -HW, D.lvl + 10, -back, '#ffffff', { noDraw: true, noCam: true, chunk: i });
    W.box(HW, D.lvl - 30, -D.s1, HW + 0.8, D.lvl + 10, -back, '#ffffff', { noDraw: true, noCam: true, chunk: i });
    D.coins.forEach((c, k) => {
      const id = i + ':' + k;
      if (!K.taken.has(id)) W.coin(c[0], c[1], -c[2], { id, chunk: i, v: c[3], big: c[3] > 1 });
    });
    D.lbls = D.marks.map((m) => { const l = W.label(m.html, m.x, m.y, -m.s, m.cls); l.maxD = m.maxD || 80; return l; });
    vis(D);
  }
  function dropChunk(D) {
    K.live.delete(D.i);
    if (D.stat) { D.stat.dispose(); const j = W.extra.indexOf(D.stat); if (j >= 0) W.extra.splice(j, 1); D.stat = null; }
    W.removeCols((c) => c.chunk === D.i);
    W.coins = W.coins.filter((c) => c.chunk !== D.i);
    for (const l of D.lbls) { l.el.remove(); const j = W.labels.indexOf(l); if (j >= 0) W.labels.splice(j, 1); }
    K.desc.delete(D.i);
  }
  // (re)build a chunk's mesh: scenery from its own seed, then obstacles that are still standing
  function vis(D) {
    if (D.stat) { D.stat.dispose(); const j = W.extra.indexOf(D.stat); if (j >= 0) W.extra.splice(j, 1); }
    const st = new R.Static();
    const o = {
      aabb: (x0, y0, sa, x1, y1, sb, col, em) => st.aabb(x0, y0, -sb, x1, y1, -sa, col, em || 0),
      box: (Tm, hx, hy, hz, col, em) => st.box(Tm, hx, hy, hz, col, em || 0),
    };
    scenery(D, o);
    for (const q of D.ops) if (q[8] < 0 || !D.dead[q[8]]) st.aabb(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]);
    for (const q of D.rops) if (q[6] < 0 || !D.dead[q[6]]) st.box(q[0], q[1], q[2], q[3], q[4], q[5]);
    D.stat = st;
    W.extra.push(st);
  }

  // where to put you back after a crash: solid ground ahead with nothing in the way
  function groundAt(x, s) {
    const D = K.live.get(Math.floor(s / CH));
    if (!D) return null;
    for (const g of D.strips) if (s >= g.s0 && s <= g.s1 && x >= g.x0 + 0.45 && x <= g.x1 - 0.45) return g;
    return null;
  }
  function clearAt(x, s) {
    for (const D of K.live.values()) {
      for (const h of D.hz) if (!h.dead && h.x0 < x + 1.2 && h.x1 > x - 1.2 && -h.z1 < s + 8 && -h.z0 > s - 1.5) return false;
      for (const b of D.balls) if (!b.gone && b.m === 'sweep' && Math.abs(b.s - s) < 9) return false;
    }
    return true;
  }
  function safeSpot(G) {
    const p = G.p;
    const xs = [U.clamp(p.x, -3.8, 3.8), 0, -3, 3, -1.5, 1.5];
    let s = Math.max(0, -p.z - 1);
    for (let n = 0; n < 200; n++, s += 0.5) {
      for (const x of xs) {
        const g = groundAt(x, s);
        if (!g || !groundAt(x, s + 5) || !groundAt(x, s - 0.5)) continue;
        if (!clearAt(x, s)) continue;
        return { x, y: g.top + 0.05, s };
      }
    }
    const D = desc(Math.floor(-p.z / CH));
    return { x: 0, y: D.lvl + 2, s: -p.z };
  }

  // ---------------------------------------------------------------- track generation
  function gen(i) {
    const r = U.seeded((K.seed + Math.imul(i + 1, 0x2c9277b5)) >>> 0);
    const prev = K.desc.get(i - 1);
    const s0 = i * CH, s1 = s0 + CH;
    let lvl = prev ? prev.lvl : 0, entry = 'flat';
    if (i >= 3 && prev.entry === 'flat') {
      const q = r();
      if (q < 0.17) { entry = 'drop'; lvl -= 3; } else if (q < 0.28) { entry = 'stairs'; lvl += 2; }
    }
    const D = { i, s0, s1, lvl, entry, strips: [], ops: [], rops: [], hz: [], balls: [], mounds: [], coins: [], items: [], marks: [], tips: [], lbls: [], dead: {}, n: 0, seed: Math.floor(r() * 1e9) };
    if (i === 0) strip(D, -26, s1, -HW, HW, 'solid', 0);
    else if (entry === 'stairs') {
      for (let k = 0; k < 3; k++) strip(D, s0 + k * 1.5, s0 + (k + 1) * 1.5, -HW, HW, 'solid', lvl - 1.5 + 0.5 * k);
      strip(D, s0 + 4.5, s1, -HW, HW, 'solid', lvl);
    } else strip(D, s0, s1, -HW, HW, 'solid', lvl);

    const d = U.clamp((i - 1) / 24, 0, 1);
    let s = Math.max(prev ? prev.next : 0, s0 + (entry === 'flat' ? 2 : 10)), last = prev ? prev.last : '';
    if (i === 0) {
      line(D, 0, 9, 24, 1, 6);
      D.marks.push({ html: 'KAR KAÇIŞI', x: 0, y: 9.2, s: 12, cls: 'big', maxD: 60 });
      FEAT.log(D, 31, speedAt(31), r, 0);
      D.tips.push({ f: 'log', s: 31.5 });
      K.seen.log = 1;
      s = 33 + speedAt(33);
      last = 'log';
    } else {
      for (let tries = 0; tries < 12; tries++) {
        const v = speedAt(s), f = pickFeat(r, i, d, last);
        if (s + LEN[f](v) > s1 - 1.5) { if (s1 - s < 9) break; continue; }
        const end = FEAT[f](D, s, v, r, d);
        if (!K.seen[f]) { K.seen[f] = 1; if (TIPS[f]) D.tips.push({ f, s }); }
        last = f;
        const gapS = v * U.lerp(0.95, 0.62, d) + 2;
        if (i >= 2 && r() < 0.24 && end + gapS * 0.5 < s1 - 1) item(D, lane(r), end + gapS * 0.5, r);
        s = end + gapS;
      }
    }
    D.next = s; D.last = last;
    for (let m = Math.ceil(Math.max(1, s0) / 250) * 250; m < s1; m += 250) D.marks.push({ html: m + ' m', x: HW + 2.2, y: lvl + 3.4, s: m, cls: 'cp', sign: 1 });
    if (K.best >= 40 && K.best >= s0 && K.best < s1) D.marks.push({ html: 'En iyi ' + K.best + ' m', x: 0, y: lvl + 4.4, s: K.best, cls: 'big', best: 1, maxD: 140 });
    return D;
  }

  function pickFeat(r, i, d, last) {
    const list = [
      ['log', 3], ['rocks', 3], ['trees', 2.6], ['gap', 1.6 + d * 1.4], ['mounds', 1.3], ['coins', 1.2 - d * 0.6],
      ['cabin', i >= 2 ? 1 : 0], ['padgap', i >= 3 ? 0.8 + d : 0], ['bridge', i >= 4 ? 0.5 + d * 1.3 : 0],
      ['balls', i >= 5 ? 0.6 + d * 1.8 : 0], ['ice', i >= 6 ? 0.5 + d : 0], ['roll', i >= 7 ? 0.4 + d * 1.2 : 0],
    ];
    let sum = 0;
    for (const e of list) if (e[0] !== last) sum += e[1];
    let x = r() * sum;
    for (const e of list) { if (e[0] === last || e[1] <= 0) continue; x -= e[1]; if (x <= 0) return e[0]; }
    return 'log';
  }
  const lane = (r) => (r() * 2 - 1) * (HW - 1.4);
  function strip(D, s0, s1, x0, x1, k, top, extra) { D.strips.push(Object.assign({ s0, s1, x0, x1, k, top }, extra || {})); }
  function cut(D, a, b) {
    const out = [];
    for (const g of D.strips) {
      if (g.s1 <= a || g.s0 >= b) { out.push(g); continue; }
      if (g.s0 < a) out.push(Object.assign({}, g, { s1: a }));
      if (g.s1 > b) out.push(Object.assign({}, g, { s0: b }));
    }
    D.strips = out;
  }
  function setKind(D, a, b, k, v) {
    const out = [];
    for (const g of D.strips) {
      if (g.s1 <= a || g.s0 >= b || g.bridge) { out.push(g); continue; }
      if (g.s0 < a) out.push(Object.assign({}, g, { s1: a }));
      out.push(Object.assign({}, g, { s0: Math.max(g.s0, a), s1: Math.min(g.s1, b), k, v }));
      if (g.s1 > b) out.push(Object.assign({}, g, { s0: b }));
    }
    D.strips = out;
  }
  // an obstacle that ends the run on contact; returns the tag its pieces are drawn with
  function hz(D, x0, y0, sa, x1, y1, sb, kind) { const tag = D.n++; D.hz.push({ x0, y0, z0: -sb, x1, y1, z1: -sa, kind, tag, dead: false }); return tag; }
  // a sink that draws into the chunk's obstacle list under one tag
  function ops(D, tag) {
    const t = tag == null ? -1 : tag;
    return {
      aabb: (x0, y0, sa, x1, y1, sb, col, em) => D.ops.push([x0, y0, -sb, x1, y1, -sa, col, em || 0, t]),
      box: (Tm, hx, hy, hz2, col, em) => D.rops.push([Tm, hx, hy, hz2, col, em || 0, t]),
    };
  }
  const coin = (D, x, y, s, v) => D.coins.push([x, y, s, v || 1]);
  function line(D, x, a, b, y, n) { for (let k = 0; k < n; k++) coin(D, x, y, U.lerp(a, b, n > 1 ? k / (n - 1) : 0.5)); }
  function arc(D, x, a, b, y, h, n) { for (let k = 0; k < n; k++) { const t = k / (n - 1); coin(D, x, y + h * 4 * t * (1 - t), U.lerp(a, b, t)); } }
  function item(D, x, s, r) {
    const q = r(), kind = q < 0.4 ? 'mag' : q < 0.7 ? 'shield' : 'x2';
    D.items.push({ x, s, y: D.lvl + 1.35, top: D.lvl, kind, taken: false });
  }

  // each returns where it ends; LEN gives an upper bound on its length at speed v
  const LEN = {
    log: (v) => v * 1.1 + 3, rocks: () => 15, trees: (v) => Math.max(7, v * 0.75) + 3, gap: () => 8,
    padgap: (v) => v * 1.06 + 3, bridge: () => 30, balls: (v) => Math.max(9, v * 0.85) + 6, roll: (v) => 9 + 2 * Math.max(7, 0.62 * (v + 5.5)) + 1,
    mounds: () => 15, ice: () => 18, cabin: () => 6, coins: () => 17,
  };
  const FEAT = {
    log(D, s, v, r, d) {
      const top = D.lvl, two = d > 0.35 && r() < 0.45, cx = lane(r);
      let a = s + 0.5;
      for (let k = 0; k < (two ? 2 : 1); k++) {
        if (k) a += Math.max(7, v * 1.05);
        const tag = hz(D, -HW, top, a, HW, top + 0.8, a + 0.9, 'log'), o = ops(D, tag);
        o.aabb(-HW - 0.5, top, a, HW + 0.5, top + 0.8, a + 0.9, '#8a5a35');
        o.aabb(-HW - 0.62, top + 0.1, a + 0.1, -HW - 0.48, top + 0.7, a + 0.8, '#e0bb8c');
        o.aabb(HW + 0.48, top + 0.1, a + 0.1, HW + 0.62, top + 0.7, a + 0.8, '#e0bb8c');
        o.aabb(-HW - 0.3, top + 0.8, a + 0.15, HW + 0.3, top + 0.95, a + 0.75, '#ffffff');
        arc(D, cx, a - 3.2, a + 4.1, top + 1.1, 1.4, 5);
      }
      return a + 0.9;
    },
    rocks(D, s, v, r, d) {
      const top = D.lvl, len = 12, shift = len * (SIDE / v) * 0.4;
      const c0 = lane(r), c1 = U.clamp(c0 + (r() * 2 - 1) * shift, -3.4, 3.4);
      const n = 3 + (d > 0.45 ? 1 : 0) + (d > 0.8 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, ss = s + 1 + t * len, c = U.lerp(c0, c1, t);
        const w = 1.6 + r() * 1.5, h = 1.3 + r() * 1.2, dp = 1.4 + r() * 1.2;
        const sides = [];
        if (c - 1.4 - w / 2 >= -HW + w / 2) sides.push([-HW + w / 2, c - 1.4 - w / 2]);
        if (c + 1.4 + w / 2 <= HW - w / 2) sides.push([c + 1.4 + w / 2, HW - w / 2]);
        if (!sides.length) continue;
        const q = sides[Math.floor(r() * sides.length)], x = U.lerp(q[0], q[1], r());
        boulder(D, x, ss, top, w, h, dp);
      }
      for (let k = 0; k < 6; k++) { const t = k / 5; coin(D, U.lerp(c0, c1, t), top + 1, s + 1 + t * len); }
      return s + 2 + len;
    },
    trees(D, s, v, r, d) {
      const top = D.lvl, rows = d > 0.35 && r() < 0.5 ? 2 : 1, gapS = Math.max(7, v * 0.75), skip = U.lerp(2.1, 1.25, d);
      let cx = lane(r), ss = s + 1;
      for (let k = 0; k < rows; k++) {
        if (k) {
          const sh = Math.min(3.2, gapS * (SIDE / v) * 0.55) * (0.6 + 0.4 * r());
          cx = U.clamp(cx + (cx > 0 ? -sh : sh), -3.4, 3.4);
          ss += gapS;
        }
        for (let x = -HW + 0.6; x <= HW - 0.55; x += 1.95) {
          if (Math.abs(x - cx) < skip) continue;
          const tag = hz(D, x - 0.6, top, ss - 0.6, x + 0.6, top + 3.6, ss + 0.6, 'tree');
          pine(ops(D, tag), x, ss, top, 1);
        }
        line(D, cx, ss - 4, ss + 3, top + 1, 4);
      }
      return ss + 1;
    },
    gap(D, s, v, r, d) {
      const g = U.clamp(v * 0.741 * U.lerp(0.34, 0.5, Math.min(1, r() * 0.5 + d * 0.6)), 2.6, 6.2), a = s + 1, top = D.lvl, o = ops(D);
      cut(D, a, a + g);
      o.aabb(-HW - 0.7, top - 0.4, a - 0.3, HW + 0.7, top + 0.04, a, '#bfe6ff', 0.15);
      o.aabb(-HW - 0.7, top - 0.4, a + g, HW + 0.7, top + 0.04, a + g + 0.3, '#bfe6ff', 0.15);
      arc(D, lane(r), a - 2, a + g + 2, top + 1, 1.5, 5);
      return a + g;
    },
    padgap(D, s, v, r) {
      const a = s + 1, air = (2 * PADV) / 34, reach = air * v, top = D.lvl;
      const g = U.clamp(reach - 4.4, 4.5, 14);
      setKind(D, a, a + 2, 'pad', PADV);
      cut(D, a + 2, a + 2 + g);
      const o = ops(D);
      o.aabb(-HW - 0.7, top - 0.4, a + 2 + g, HW + 0.7, top + 0.04, a + 2.3 + g, '#bfe6ff', 0.15);
      const cx = lane(r);
      for (let k = 1; k <= 6; k++) { const t = (k / 7) * air; coin(D, cx, top + 1 + PADV * t - 17 * t * t, a + t * v); }
      return a + 2 + g;
    },
    bridge(D, s, v, r, d) {
      const a = s + 1, w = U.lerp(3.4, 2.7, d), lim = HW - w / 2 - 0.2, top = D.lvl;
      const bx1 = (r() * 2 - 1) * lim;
      let len;
      if (!(d > 0.25 && r() < 0.6)) {
        len = U.clamp(v, 10, 15);
        cut(D, a, a + len);
        strip(D, a, a + len, bx1 - w / 2, bx1 + w / 2, 'solid', top, { bridge: 1 });
        line(D, bx1, a + 1, a + len - 1, top + 1, 5);
      } else {
        const bx2 = U.clamp(bx1 + Math.min(w - 0.9, 2.6) * (bx1 > 0 ? -1 : 1), -lim, lim);
        const ov = (Math.abs(bx2 - bx1) / SIDE) * v * 1.5 + 2, l1 = U.clamp(v * 0.6, 6, 9), l2 = l1;
        len = l1 + ov + l2;
        cut(D, a, a + len);
        strip(D, a, a + l1 + ov, bx1 - w / 2, bx1 + w / 2, 'solid', top, { bridge: 1 });
        strip(D, a + l1, a + len, bx2 - w / 2, bx2 + w / 2, 'solid', top, { bridge: 1, vo: 0.012 });
        line(D, bx1, a + 1, a + l1, top + 1, 3);
        line(D, bx2, a + l1 + ov, a + len - 1, top + 1, 3);
      }
      return a + len;
    },
    balls(D, s, v, r, d) {
      const n = d > 0.45 && r() < 0.6 ? 2 : 1, gapS = Math.max(9, v * 0.85);
      let ss = s + 2.5;
      for (let k = 0; k < n; k++) {
        if (k) ss += gapS;
        D.balls.push({ m: 'sweep', s: ss, top: D.lvl, rad: 1.1, amp: HW - 1.1, per: U.lerp(4.4, 3.3, d) + r() * 0.8, ph: r() * TAU });
        coin(D, 0, D.lvl + 1, ss - 3.5); coin(D, 0, D.lvl + 1, ss + 3.5);
      }
      return ss + 2.5;
    },
    roll(D, s, v, r, d) {
      // a line of snowballs rolling down at you, in alternating lanes and far enough apart to weave between
      const n = 2 + (d > 0.6 ? 1 : 0), vb = 4 + r() * 1.5, sp = Math.max(7, 0.62 * (v + vb));
      let lane0 = [-2.8, 0, 2.8][Math.floor(r() * 3)];
      const grp = [];
      for (let k = 0; k < n; k++) {
        const b = { m: 'roll', x: lane0, s0: s + 7 + k * sp, sEnd: s, top: D.lvl, rad: 1.05, vb, t0: -1, grp };
        grp.push(b);
        D.balls.push(b);
        lane0 = lane0 === 0 ? (r() < 0.5 ? -2.8 : 2.8) : r() < 0.5 ? 0 : -lane0;
      }
      grp.act = Math.min(2.4 * v, ((grp[0].s0 - s) * (v + vb)) / vb * 0.75);
      line(D, grp[grp.length - 1].x > 0 ? -3.6 : 3.6, s + 2, s + 7 + (n - 1) * sp, D.lvl + 1, 5);
      return s + 7 + (n - 1) * sp + 2;
    },
    mounds(D, s, v, r, d) {
      const len = 13, n = 4 + Math.floor(d * 3), top = D.lvl, o = ops(D);
      for (let k = 0; k < n; k++) {
        const ss = s + 1 + (k + r() * 0.8) * (len / n), x = (r() * 2 - 1) * (HW - 1.2), w = 0.8 + r() * 0.4;
        D.mounds.push({ x0: x - w, x1: x + w, z0: -(ss + w), z1: -(ss - w), top, hit: false });
        o.aabb(x - w, top, ss - w, x + w, top + 0.38, ss + w, '#d5e3f7');
        o.aabb(x - w * 0.62, top + 0.38, ss - w * 0.62, x + w * 0.62, top + 0.66, ss + w * 0.62, '#ffffff');
      }
      const amp = Math.min(3, (0.8 * SIDE * len) / (Math.PI * v)), ph = r() * TAU;
      for (let k = 0; k < 7; k++) { const t = k / 6; coin(D, Math.sin(ph + t * Math.PI) * amp, top + 1, s + 1 + t * len); }
      return s + 1 + len;
    },
    ice(D, s, v, r) {
      const a = s + 1, len = 16, top = D.lvl;
      setKind(D, a, a + len, 'ice');
      const c = lane(r);
      for (let k = 0; k < 2; k++) {
        const w = 1.6 + r() * 0.8, x = k === 0 ? (c > 0 ? c - 2.6 - w / 2 : c + 2.6 + w / 2) : (c > 0 ? -HW + w / 2 + 0.2 : HW - w / 2 - 0.2);
        boulder(D, U.clamp(x, -HW + w / 2, HW - w / 2), a + 5 + k * 6, top, w, 1.4 + r() * 0.6, 1.5);
      }
      line(D, c, a + 1, a + len - 1, top + 1, 6);
      return a + len;
    },
    cabin(D, s, v, r) {
      const side = r() < 0.5 ? -1 : 1, cx = side * 2.6, a = s + 1, top = D.lvl;
      const tag = hz(D, cx - 2.3, top, a, cx + 2.3, top + 3.8, a + 3.8, 'cabin');
      cabin(ops(D, tag), cx, a, top);
      line(D, -side * 2.4, a - 3, a + 6, top + 1, 5);
      return a + 3.8;
    },
    coins(D, s, v, r) {
      const len = 15, amp = Math.min(3.2, (0.8 * SIDE * len) / (1.5 * Math.PI * v)), ph = r() * TAU, top = D.lvl;
      for (let k = 0; k < 8; k++) { const t = k / 7; coin(D, Math.sin(ph + t * Math.PI * 1.5) * amp, top + 1, s + 1 + t * len, k === 7 && r() < 0.4 ? 5 : 1); }
      return s + 1 + len;
    },
  };

  // ---------------------------------------------------------------- pieces
  function boulder(D, x, s, top, w, h, dp) {
    const o = ops(D, hz(D, x - w / 2, top, s - dp / 2, x + w / 2, top + h, s + dp / 2, 'rock'));
    o.aabb(x - w / 2, top - 0.1, s - dp / 2, x + w / 2, top + h * 0.78, s + dp / 2, '#7d88a6');
    o.aabb(x - w * 0.36, top + h * 0.5, s - dp * 0.36, x + w * 0.36, top + h, s + dp * 0.36, '#939ebc');
    o.aabb(x - w * 0.43, top + h * 0.78 - 0.05, s - dp * 0.43, x + w * 0.43, top + h * 0.78 + 0.12, s + dp * 0.43, '#ffffff');
    o.aabb(x - w * 0.27, top + h, s - dp * 0.27, x + w * 0.27, top + h + 0.14, s + dp * 0.27, '#ffffff');
  }
  function pine(o, x, s, top, k) {
    const tw = 0.2 * k;
    o.aabb(x - tw, top, s - tw, x + tw, top + 1.1 * k, s + tw, '#7a4a2a');
    let y = top + 0.8 * k;
    const tiers = [1.3, 0.98, 0.64];
    for (let n = 0; n < 3; n++) {
      const w = tiers[n] * k, h = 0.95 * k;
      o.aabb(x - w, y, s - w, x + w, y + h, s + w, n & 1 ? '#2f8f57' : '#28794b');
      o.aabb(x - w * 0.78, y + h, s - w * 0.78, x + w * 0.78, y + h + 0.17 * k, s + w * 0.78, '#ffffff');
      y += h * 0.92;
    }
  }
  function cabin(o, cx, a, top) {
    const x0 = cx - 2.1, x1 = cx + 2.1, s0 = a + 0.1, s1 = a + 3.7, zc = -(a + 1.9);
    o.aabb(x0, top, s0, x1, top + 2.5, s1, '#a8683a');
    for (let k = 0; k < 4; k++) o.aabb(x0 - 0.05, top + 0.25 + k * 0.6, s0 - 0.05, x1 + 0.05, top + 0.37 + k * 0.6, s1 + 0.05, '#7a4a2a');
    o.aabb(cx - 0.65, top + 1.0, s0 - 0.08, cx + 0.65, top + 1.8, s0, '#ffd23f', 0.9);
    o.aabb(cx - 0.08, top + 1.0, s0 - 0.12, cx + 0.08, top + 1.8, s0 - 0.04, '#7a4a2a');
    for (const sx of [-1, 1]) {
      o.box(T.mul(T.id(cx + sx * 1.15, top + 3.0, zc), T.rz(-sx * 0.55)), 1.45, 0.14, 2.05, '#ff5b3a');
      o.box(T.mul(T.id(cx + sx * 1.08, top + 3.16, zc), T.rz(-sx * 0.55)), 1.3, 0.06, 1.95, '#ffffff');
    }
    o.aabb(cx + 0.9, top + 2.9, a + 2.5, cx + 1.35, top + 3.9, a + 2.95, '#5d4b68');
  }
  function mountain(o, x, base, s, r) {
    const w = 30 + r() * 30, h = 40 + r() * 35;
    o.aabb(x - w, base, s - w * 0.8, x + w, base + h * 0.55, s + w * 0.8, '#8792b8');
    o.aabb(x - w * 0.62, base + h * 0.5, s - w * 0.5, x + w * 0.62, base + h * 0.82, s + w * 0.5, '#a3adcf');
    o.aabb(x - w * 0.66, base + h * 0.74, s - w * 0.54, x + w * 0.66, base + h * 0.8, s + w * 0.54, '#ffffff');
    o.aabb(x - w * 0.3, base + h * 0.8, s - w * 0.25, x + w * 0.3, base + h, s + w * 0.25, '#ffffff');
  }
  function snowman(o, x, s, top) {
    o.aabb(x - 0.55, top, s - 0.55, x + 0.55, top + 1.0, s + 0.55, '#ffffff');
    o.aabb(x - 0.4, top + 1.0, s - 0.4, x + 0.4, top + 1.75, s + 0.4, '#ffffff');
    o.aabb(x - 0.3, top + 1.75, s - 0.3, x + 0.3, top + 2.3, s + 0.3, '#ffffff');
    o.aabb(x - 0.06, top + 1.95, s - 0.62, x + 0.06, top + 2.07, s - 0.3, '#ff8a3d');
    o.aabb(x - 0.35, top + 2.3, s - 0.35, x + 0.35, top + 2.36, s + 0.35, '#15123b');
    o.aabb(x - 0.22, top + 2.36, s - 0.22, x + 0.22, top + 2.75, s + 0.22, '#15123b');
    o.aabb(x - 0.42, top + 1.62, s - 0.42, x + 0.42, top + 1.76, s + 0.42, '#ff5b3a');
  }

  // ground, banks, the mountainside, trees and far peaks; drawn from the chunk's own seed so a rebuild matches
  function scenery(D, o) {
    const r = U.seeded(D.seed), q = R.quality;
    for (const g of D.strips) {
      if (g.bridge) { planks(o, g); continue; }
      const full = g.x0 <= -HW + 0.01 && g.x1 >= HW - 0.01;
      const pal = g.k === 'ice' ? ICE : g.k === 'pad' ? ['#19d3a2', '#14bf92'] : SNOW, em = g.k === 'pad' ? 0.35 : g.k === 'ice' ? 0.12 : 0;
      for (let a = g.s0; a < g.s1 - 1e-3;) {
        const n = Math.floor(a / 3 + 1e-6), b = Math.min(g.s1, (n + 1) * 3);
        o.aabb(g.x0, g.top - 0.5, a, g.x1, g.top, b, pal[n & 1], em);
        a = b;
      }
      if (g.k === 'pad') {
        for (const x of [-3, 0, 3]) for (const sx of [-1, 1]) o.box(T.mul(T.id(x + sx * 0.33, g.top + 0.02, -(g.s0 + 1)), T.yaw(sx * 0.75)), 0.5, 0.03, 0.12, '#ffffff', 0.6);
      }
      o.aabb(g.x0, g.top - 12, g.s0, g.x1, g.top - 0.5, g.s1, '#6f7ea6');
      if (!full) continue;
      for (const sx of [-1, 1]) {
        const xi = sx * HW, xo = sx * (HW + 0.7);
        o.aabb(Math.min(xi, xo), g.top, g.s0, Math.max(xi, xo), g.top + 0.5, g.s1, '#ffffff');
        const x0 = sx < 0 ? -44 : HW + 0.7, x1 = sx < 0 ? -HW - 0.7 : 44;
        o.aabb(x0, g.top - 0.85, g.s0, x1, g.top - 0.3, g.s1, '#eef3fc');
        o.aabb(x0, g.top - 12, g.s0, x1, g.top - 0.85, g.s1, '#7d8bb0');
        for (let a = Math.ceil(g.s0 / 8) * 8; a < g.s1; a += 8) {
          const px = sx * (HW + 0.35);
          o.aabb(px - 0.09, g.top + 0.5, a - 0.09, px + 0.09, g.top + 1.7, a + 0.09, POLE[(a / 8) & 1], 0.3);
        }
        const n = Math.round(((g.s1 - g.s0) / CH) * (q ? 9 : 5));
        for (let k = 0; k < n; k++) {
          const x = sx * (7.6 + Math.pow(r(), 1.5) * 30), ss = U.lerp(g.s0 + 1, g.s1 - 1, r());
          pine(o, x, ss, g.top - 0.3, 0.9 + r() * 0.9);
        }
        if (r() < 0.25) snowman(o, sx * (HW + 2.2), U.lerp(g.s0 + 2, g.s1 - 2, r()), g.top - 0.3);
      }
    }
    for (const sx of [-1, 1]) if (r() < 0.8) mountain(o, sx * (80 + r() * 60), D.lvl - 30, U.lerp(D.s0, D.s1, r()), r);
    o.aabb(-44, D.lvl - 24, D.i ? D.s0 : -26, 44, D.lvl - 23, D.s1, '#33406b');
    for (const m of D.marks) {
      if (m.sign) {
        o.aabb(m.x - 0.1, D.lvl - 0.3, m.s - 0.1, m.x + 0.1, D.lvl + 2.6, m.s + 0.1, '#7a4a2a');
        o.aabb(m.x - 0.9, D.lvl + 2.2, m.s - 0.08, m.x + 0.9, D.lvl + 2.9, m.s + 0.08, '#19d3a2', 0.3);
      } else if (m.best) {
        o.aabb(-HW, D.lvl, m.s - 0.25, HW, D.lvl + 0.05, m.s + 0.25, '#ff3b5c', 0.9);
        for (const sx of [-1, 1]) {
          o.aabb(sx * (HW + 0.35) - 0.1, D.lvl + 0.5, m.s - 0.1, sx * (HW + 0.35) + 0.1, D.lvl + 3.4, m.s + 0.1, '#ffffff');
          o.aabb(sx * (HW + 0.35) - (sx < 0 ? 0 : 1.2), D.lvl + 2.6, m.s - 0.05, sx * (HW + 0.35) + (sx < 0 ? 1.2 : 0), D.lvl + 3.4, m.s + 0.05, '#ff3b5c', 0.5);
        }
      }
    }
    if (D.i === 0) {
      for (const sx of [-1, 1]) o.aabb(sx * 5.7 - 0.35, 0, 11.6, sx * 5.7 + 0.35, 8.2, 12.3, '#ffd23f');
      o.aabb(-6.1, 7.3, 11.6, 6.1, 8.2, 12.3, '#ff5b3a', 0.2);
    }
  }
  function planks(o, g) {
    const y = g.top + (g.vo || 0);
    for (let a = g.s0, n = 0; a < g.s1 - 1e-3; a += 0.9, n++) o.aabb(g.x0, y - 0.25, a, g.x1, y, Math.min(g.s1, a + 0.8), n & 1 ? '#a0714a' : '#8f6340');
    o.aabb(g.x0 + 0.2, g.top - 0.6, g.s0, g.x0 + 0.5, g.top - 0.25, g.s1, '#6b4a2e');
    o.aabb(g.x1 - 0.5, g.top - 0.6, g.s0, g.x1 - 0.2, g.top - 0.25, g.s1, '#6b4a2e');
    for (let a = g.s0 + 0.5; a < g.s1; a += 3) for (const px of [g.x0 + 0.1, g.x1 - 0.1]) o.aabb(px - 0.07, g.top, a - 0.07, px + 0.07, g.top + 0.9, a + 0.07, '#6b4a2e');
    o.aabb(g.x0 + 0.05, g.top + 0.82, g.s0, g.x0 + 0.15, g.top + 0.9, g.s1, '#e0bb8c');
    o.aabb(g.x1 - 0.15, g.top + 0.82, g.s0, g.x1 - 0.05, g.top + 0.9, g.s1, '#e0bb8c');
  }

  // ---------------------------------------------------------------- moving things
  // [x, y, z, s] of a snowball at time t
  function ballAt(b, t) {
    if (b.m === 'sweep') return [b.amp * Math.sin((TAU * t) / b.per + b.ph), b.top + b.rad, -b.s, b.s];
    const s = b.t0 < 0 ? b.s0 : Math.max(b.sEnd, b.s0 - (t - b.t0) * b.vb);
    return [b.x, b.top + b.rad, -s, s];
  }
  function draw(G, dyn) {
    const p = G.p, t = W.t;
    for (const D of K.live.values()) {
      for (const b of D.balls) {
        if (b.gone) continue;
        const q = ballAt(b, t), rr = b.rad;
        const Tm = T.mul(T.id(q[0], q[1], q[2]), b.m === 'sweep' ? T.rz(-q[0] / rr) : T.rx((b.s0 - q[3]) / rr));
        dyn.box(Tm, rr, rr * 0.72, rr * 0.72, '#ffffff', 0.08);
        dyn.box(Tm, rr * 0.72, rr, rr * 0.72, '#f1f6ff', 0.08);
        dyn.box(Tm, rr * 0.72, rr * 0.72, rr, '#e6eefc', 0.08);
        dyn.box(T.at(Tm, 0, rr * 0.96, 0), 0.1, 0.1, 0.32, '#7a4a2a');
        dyn.box(T.at(Tm, rr * 0.96, 0, 0), 0.12, 0.12, 0.12, '#8e89b3');
        dyn.aabb(q[0] - rr * 0.8, b.top + 0.01, q[2] - rr * 0.8, q[0] + rr * 0.8, b.top + 0.03, q[2] + rr * 0.8, '#c4d3ee');
      }
      for (const it of D.items) if (!it.taken) drawItem(dyn, it, t);
    }
    if (K.shield && p.alive) {
      for (let k = 0; k < 6; k++) {
        const a = t * 3 + (k * TAU) / 6, x = p.x + Math.cos(a) * 0.85, z = p.z + Math.sin(a) * 0.85, y = p.y + 1.1 + Math.sin(a * 2) * 0.3;
        dyn.aabb(x - 0.09, y - 0.09, z - 0.09, x + 0.09, y + 0.09, z + 0.09, '#59e0ff', 1);
      }
    }
    if (K.mag > 0 && p.alive) {
      const a = t * 4;
      for (const k of [0, 1]) { const x = p.x + Math.cos(a + k * Math.PI) * 0.5, z = p.z + Math.sin(a + k * Math.PI) * 0.5; dyn.aabb(x - 0.1, p.y + 2.75, z - 0.1, x + 0.1, p.y + 2.95, z + 0.1, k ? '#2f7de0' : '#ff3b5c', 0.8); }
    }
    if (K.phase === 'ready' || K.A < 12) drawAval(G, dyn);
    if (R.quality > 0) for (const f of K.flakes) dyn.aabb(f.x - 0.05, f.y - 0.05, f.z - 0.05, f.x + 0.05, f.y + 0.05, f.z + 0.05, '#ffffff', 0.7);
  }
  function drawItem(dyn, it, t) {
    const y = it.y + Math.sin(t * 3 + it.s) * 0.15, z = -it.s;
    const Tm = T.yaw(t * 2.4, it.x, y, z);
    if (it.kind === 'mag') {
      dyn.box(T.at(Tm, -0.3, 0.05, 0), 0.11, 0.32, 0.11, '#ff3b5c', 0.4);
      dyn.box(T.at(Tm, 0.3, 0.05, 0), 0.11, 0.32, 0.11, '#2f7de0', 0.4);
      dyn.box(T.at(Tm, 0, -0.3, 0), 0.41, 0.1, 0.11, '#8e89b3', 0.3);
      dyn.box(T.at(Tm, -0.3, 0.42, 0), 0.12, 0.07, 0.12, '#ffffff', 0.7);
      dyn.box(T.at(Tm, 0.3, 0.42, 0), 0.12, 0.07, 0.12, '#ffffff', 0.7);
    } else if (it.kind === 'shield') {
      dyn.box(Tm, 0.36, 0.42, 0.12, '#59e0ff', 0.6);
      dyn.box(T.at(Tm, 0, -0.08, 0), 0.22, 0.25, 0.14, '#ffffff', 0.8);
      dyn.box(T.at(Tm, 0, 0.36, 0), 0.42, 0.08, 0.13, '#59e0ff', 0.6);
    } else {
      dyn.box(T.at(Tm, -0.15, 0, 0), 0.3, 0.3, 0.07, '#ff7ac6', 0.5);
      dyn.box(T.at(Tm, 0.15, 0.1, 0.06), 0.3, 0.3, 0.07, '#ffc61a', 0.5);
    }
    const g = 0.55 + 0.1 * Math.sin(t * 5);
    dyn.aabb(it.x - g, it.top + 0.01, z - g, it.x + g, it.top + 0.04, z + g, '#ffffff', 0.9);
  }
  // the wall of snow behind you: only seen while it is close (or while the camera looks back at the start)
  function drawAval(G, dyn) {
    const p = G.p, z = p.z + K.A, y = K.ay, t = W.t;
    for (let k = 0; k < 11; k++) {
      const x = -10 + k * 2, ph = k * 1.9 + t * 2.4;
      const h = 4.5 + 1.5 * Math.sin(ph) + Math.sin(ph * 0.43 + k) * 1.2, zz = z + 0.5 * Math.sin(ph * 1.3);
      dyn.aabb(x - 1.4, y - 1, zz - 1.3, x + 1.4, y + h, zz + 3, k & 1 ? '#ffffff' : '#edf3ff', 0.22);
      dyn.aabb(x - 1.0, y + h - 0.3, zz - 0.8, x + 1.0, y + h + 1.2, zz + 1.6, '#f7faff', 0.28);
    }
    if (Math.random() < 0.7) W.burst(p.x + (Math.random() - 0.5) * 16, y + 1 + Math.random() * 3, z - 1.5, ['#ffffff', '#e2eaf9'], 2, 4, 0.7, 0.22, 4, 0.3);
  }

  TB.defMode(K);
  TB.runDebug = { K, gen, desc, speedAt, FEAT, LEN, CH, HW };
})();
