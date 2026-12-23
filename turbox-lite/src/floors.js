/* TURBOX LİTE world: Zemin Çöküyor — four floors of tiles stacked in the sky. A tile drops a moment after
   someone steps on it, so nobody can stand still. Fall through the last floor and you are out; last one standing wins. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, Cam = TB.Cam, P = TB.party;
  const S = () => TB.save;
  const TAU = Math.PI * 2;
  const N = 12, SZ = 2.5, HALF = (N * SZ) / 2, FLOORS = 5, GAPY = 10, BOTS = 7;
  const FCOL = [['#b197fc', '#cbb8ff'], ['#59c8ff', '#9be0ff'], ['#ff7ac6', '#ffa8d8'], ['#19d3a2', '#86efcf'], ['#ffd23f', '#ffe68a']];
  const floorY = (f) => -f * GAPY;
  // which floor a body belongs to: once it has dropped a bit below a floor it counts as on the next one
  const floorOf = (y) => U.clamp(Math.floor(-y / GAPY + 0.65), 0, FLOORS - 1);

  const K = {
    id: 'floors', world: true, music: 'party', name: 'Zemin Çöküyor', tag: '8 kişilik', c1: '#b197fc', c2: '#6a4bd6',
    desc: 'Bastığın kare düşer. Katlar biterken son sen kal!',
    art: '<svg viewBox="0 0 80 80"><g stroke="#15123b" stroke-width="3" stroke-linejoin="round"><path d="M6 20l34-12 34 12-34 12z" fill="#fff"/><path d="M6 41l34-12 34 12-34 12z" fill="#59c8ff"/><path d="M6 62l34-12 34 12-34 12z" fill="#ff7ac6"/><path d="M33 17l7-2.5 7 2.5-7 2.5z" fill="#15123b"/><path d="M48 25l8-3 7 3-8 3z" fill="#15123b"/><rect x="35" y="25" width="10" height="5" rx="1.5" fill="#ffd23f" transform="rotate(-14 40 27)"/></g></svg>',
    how: ['Bastığın kare biraz sonra düşer: durmadan koş, boşluklardan zıpla.', 'Altta dört kat daha var; düşersen bir alt kata inersin.', 'En alttaki kattan da düşen elenir. Son kalan kazanır!'],
    camDist: 11, camPitch: 0.62, minPitch: 0.2,
    separate: true, liveEnd: true,
    restartText: 'Yeni maç',
    dieText: { fall: 'Elendin!' },
    bestText: (s) => (s.wins.floors ? s.wins.floors + ' galibiyet' : s.best.floors ? 'En iyi ' + s.best.floors + '. sıra' : ''),
    pauseInfo: () => alive() + ' oyuncu kaldı · Kat ' + (floorOf(TB.G.p.y) + 1) + '/' + FLOORS,
    enter(G) { setup(G); },
    restart(G) { W.parts.length = 0; setup(G); Cam.snap(G.p); },
    step(G, dt) { for (const b of K.bots) if (b.alive) bot(b, dt); },
    update(G, dt, run) {
      if (run) {
        if (!G.p.alive && K.rank == null) K.rank = 1 + P.alive(K.bots);
        tick(G, dt);
      }
      // below the top floor the camera has to stay under the floor above
      const fl = floorOf(Cam.ty - 1.7);
      Cam.maxP = fl === 0 ? 1.25 : Math.asin(U.clamp((GAPY - 0.55 - 1.7 - 0.7) / Math.max(4, Cam.dist), 0.2, 1));
      if (Cam.pitch > Cam.maxP) Cam.pitch = U.damp(Cam.pitch, Cam.maxP, 10, dt);
      if (G.st === 'play' || G.st === 'dead') {
        const f = floorOf(G.p.y);
        G.hud(K.phase === 'ready' ? 'Hazır ol' : 'Kat ' + (f + 1) + '/' + FLOORS, alive() + ' oyuncu kaldı');
      }
    },
    draw(G, dyn) {
      // a glowing ring on the floor under every runner still in the game, so you can see where everyone is
      for (const b of W.bodies) {
        if (!b.alive || !b.onGround) continue;
        const c = b === G.p ? '#ffd23f' : '#ffffff';
        dyn.aabb(b.x - 0.55, b.y + 0.01, b.z - 0.55, b.x + 0.55, b.y + 0.035, b.z + 0.55, c, 0.8);
      }
    },
    onBotKill(G, b) {
      P.dropLabel(b);
      if (G.st === 'play') G.feed(b.name + ' elendi · ' + alive() + ' kişi kaldı');
      TB.sfx.pop(0.7);
    },
    onDeath(G) { finish(G, false); },
    exit() { P.unbanner(); Cam.maxP = 1.25; },
  };
  const alive = () => P.alive(K.bots) + (TB.G.p && TB.G.p.alive ? 1 : 0);

  function setup(G) {
    W.clearLevel();
    TB.R.env = TB.ENV.day;
    K.tiles = [];
    for (let f = 0; f < FLOORS; f++) {
      const y1 = floorY(f), pal = FCOL[f];
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x0 = -HALF + i * SZ + 0.05, z0 = -HALF + j * SZ + 0.05;
        // corners are cut off so every floor reads as a rounded slab
        if ((i === 0 || i === N - 1) && (j === 0 || j === N - 1)) { K.tiles.push(null); continue; }
        const t = W.tile(x0, y1 - 0.55, z0, x0 + SZ - 0.1, y1, z0 + SZ - 0.1, (i + j) % 2 ? pal[1] : pal[0], { k: 'solid', back: 0, delay: 0.6 });
        t.f = f; t.i = i; t.j = j;
        K.tiles.push(t);
      }
    }
    decor();
    W.killY = floorY(FLOORS - 1) - 12;
    K.phase = 'ready'; K.pt = 0; K.cd = 99; K.rank = null; K.over = false; K.won = false; K.t = 0;
    K.coins = [];
    // coins to grab on every floor
    const rng = P.rng();
    W.coins.length = 0;
    for (let f = 0; f < FLOORS; f++) {
      for (let k = 0; k < 6; k++) {
        const t = K.tiles[(f * N + 1 + Math.floor(rng() * (N - 2))) * N + 1 + Math.floor(rng() * (N - 2))];
        if (t) W.coin((t.x0 + t.x1) / 2, floorY(f) + 1.25, (t.z0 + t.z1) / 2, { tile: t, v: f + 1 });
      }
    }
    // the players stand in a ring on the top floor
    const spots = [];
    for (let i = 0; i < BOTS; i++) { const a = ((i + 1) / (BOTS + 1)) * TAU + Math.PI / 2; spots.push([Math.cos(a) * 7.5, 0.02, Math.sin(a) * 7.5]); }
    K.bots = P.bots(BOTS, spots, rng);
    for (const b of K.bots) { b.speed = 5.2 + b.skill * 1.4; b.tgt = null; b.thinkT = 0; b.di = 0; b.dj = 0; b.leap = false; b.airF = -1; }
    G.p.place(0, 0.02, 7.5, 0);
    G.p.emote = null;
    Cam.yaw = 0;
    W.bodies = [G.p].concat(K.bots);
  }

  const tile = (f, i, j) => (f < 0 || f >= FLOORS || i < 0 || j < 0 || i >= N || j >= N ? null : K.tiles[(f * N + i) * N + j]);
  const tileAt = (f, x, z) => tile(f, Math.floor((x + HALF) / SZ), Math.floor((z + HALF) / SZ));
  const solid = (t) => !!t && t.st === 0;

  function tick(G, dt) {
    const playing = G.st === 'play';
    K.pt += dt;
    if (K.phase === 'ready') {
      if (P.countdown(K, G, 3)) {
        K.phase = 'go'; K.t = 0;
        for (const t of K.tiles) if (t) t.k = 'fall';
        if (playing) G.hint('Durma, koş!', 1.4);
      }
      return;
    }
    K.t += dt;
    // coins go down with their tile
    for (const c of W.coins) if (!c.taken && c.tile && c.tile.st !== 0) { c.taken = true; W.puff(c.x, c.y, c.z, '#fff3b0', 4); }
    if (!K.over && G.p.alive && playing && !K.bots.some((b) => b.alive)) finish(G, true);
  }

  function finish(G, won) {
    if (K.over) return;
    K.over = true; K.won = won;
    P.unbanner();
    const s = S();
    const rank = won ? 1 : K.rank || 2;
    const prize = P.prize(rank);
    TB.addCoins(prize); G.runCoins += prize;
    const record = !s.best.floors || rank < s.best.floors;
    if (record) s.best.floors = rank;
    if (won) {
      s.wins.floors = (s.wins.floors || 0) + 1;
      G.p.emote = 'win';
      W.confetti(G.p.x, G.p.y + 3, G.p.z, 60);
    }
    if (TB.quest) { TB.quest('floors', 9 - rank); if (won) TB.quest('win', 1); }
    TB.badges.check();
    G.end({
      title: won ? 'Kazandın!' : rank <= 3 ? rank + '. oldun!' : 'Elendin!',
      big: rank, unit: '. sıra', best: s.best.floors, record: won || (record && rank <= 3), xp: 8 + (8 - rank) * 4 + (won ? 18 : 0),
      sub: won ? 'Son ayakta kalan sensin! ' + Math.round(K.t) + ' saniye dayandın.' : '8 oyuncu içinde ' + rank + '. oldun. En iyi: ' + s.best.floors + '. sıra',
    });
  }

  // ---------------------------------------------------------------- rivals: step from tile to tile towards roomy ground
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function dens(f, t) {
    let n = 0;
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (solid(tile(f, t.i + a, t.j + c))) n++;
    return n;
  }
  function think(b) {
    const f = floorOf(b.y), ci = Math.floor((b.x + HALF) / SZ), cj = Math.floor((b.z + HALF) / SZ);
    let best = null, bs = -1e9, leap = false;
    const score = (t, d) => {
      const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
      let s = dens(f, t) + (d[0] === b.di && d[1] === b.dj ? 1.5 : 0) + Math.random() * (4 - 3 * b.skill);
      for (const o of W.bodies) if (o !== b && o.alive && Math.abs(o.y - t.y1) < 2.5 && Math.hypot(o.x - cx, o.z - cz) < 2.2) s -= 3;
      return s;
    };
    for (const d of DIRS) {
      const t = tile(f, ci + d[0], cj + d[1]);
      if (!solid(t)) continue;
      const s = score(t, d);
      if (s > bs) { bs = s; best = t; }
    }
    if (!best) {
      // stranded on an island: leap over one hole to a tile two away
      for (const d of DIRS) {
        if (d[0] && d[1]) continue;
        const t = tile(f, ci + 2 * d[0], cj + 2 * d[1]);
        if (!solid(t)) continue;
        const s = score(t, d);
        if (s > bs) { bs = s; best = t; leap = true; }
      }
    }
    b.tgt = best; b.leap = leap;
    if (best) { b.di = Math.sign(best.i - ci); b.dj = Math.sign(best.j - cj); }
    b.thinkT = U.lerp(0.5, 0.2, b.skill);
  }
  function bot(b, dt) {
    if (K.phase === 'ready') {
      // shuffle about on the spot while the countdown runs
      b.inX = Math.sin(K.pt * 2 + b.seed) * 0.15; b.inZ = Math.cos(K.pt * 1.7 + b.seed) * 0.15;
      return;
    }
    if (!b.onGround) {
      if (b.vy < 0) b.jumpHeld = false;
      // dropping to the floor below: steer for solid ground to land on
      if (b.vy < -4 && !b.leap) {
        const f = floorOf(b.y);
        if (f !== b.airF) {
          b.airF = f;
          let best = null, bs = -1e9;
          const ci = Math.floor((b.x + HALF) / SZ), cj = Math.floor((b.z + HALF) / SZ);
          for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
            const t = tile(f, ci + a, cj + c);
            if (!solid(t)) continue;
            const sc = dens(f, t) - Math.hypot((t.x0 + t.x1) / 2 - b.x, (t.z0 + t.z1) / 2 - b.z) * 1.5;
            if (sc > bs) { bs = sc; best = t; }
          }
          b.tgt = best;
        }
        const t = b.tgt;
        if (t && t.f === b.airF) { const dx = (t.x0 + t.x1) / 2 - b.x, dz = (t.z0 + t.z1) / 2 - b.z, d = Math.hypot(dx, dz) || 1; b.inX = dx / d; b.inZ = dz / d; }
      }
      return;
    }
    b.airF = -1;
    b.thinkT -= dt;
    const t0 = b.tgt;
    if (!t0 || !solid(t0) || t0.f !== floorOf(b.y)) think(b);
    else if (b.thinkT <= 0) {
      // close to the middle of the target already: choose the next one, so it never stands on a falling tile
      const d = Math.hypot((t0.x0 + t0.x1) / 2 - b.x, (t0.z0 + t0.z1) / 2 - b.z);
      if (d < U.lerp(0.7, 1.0, b.skill)) think(b);
    }
    const t = b.tgt;
    if (!t) { b.inX = Math.sin(b.seed + K.t) * 0.5; b.inZ = Math.cos(b.seed + K.t) * 0.5; return; }
    const dx = (t.x0 + t.x1) / 2 - b.x, dz = (t.z0 + t.z1) / 2 - b.z, d = Math.hypot(dx, dz) || 1;
    b.inX = dx / d; b.inZ = dz / d;
    if (b.leap && d < 4.4 && d > 3.2) { b.jump = true; b.jumpHeld = true; b.leap = false; }
  }

  // ---------------------------------------------------------------- the arena in the sky
  function decor() {
    const r = U.seeded(777);
    // a frame of light around every floor and four tall pillars holding them
    for (let f = 0; f < FLOORS; f++) {
      const y = floorY(f), e = HALF + 0.6, col = FCOL[f][0];
      W.decoAABB(-e, y - 0.75, -e, e, y - 0.55, -e + 0.25, col, 0.9);
      W.decoAABB(-e, y - 0.75, e - 0.25, e, y - 0.55, e, col, 0.9);
      W.decoAABB(-e, y - 0.75, -e, -e + 0.25, y - 0.55, e, col, 0.9);
      W.decoAABB(e - 0.25, y - 0.75, -e, e, y - 0.55, e, col, 0.9);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (HALF + 1.4), z = sz * (HALF + 1.4);
      W.decoAABB(x - 0.6, floorY(FLOORS - 1) - 6, z - 0.6, x + 0.6, 6, z + 0.6, '#2b2560');
      W.decoAABB(x - 1.0, 6, z - 1.0, x + 1.0, 6.6, z + 1.0, '#ffd23f', 0.6);
      for (let f = 0; f < FLOORS; f++) W.decoAABB(x - 0.75, floorY(f) - 0.9, z - 0.75, x + 0.75, floorY(f) - 0.4, z + 0.75, FCOL[f][0], 0.7);
    }
    // clouds far below, and a few islands drifting around
    for (let i = 0; i < 18; i++) {
      const a = r() * TAU, d = 8 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d, y = floorY(FLOORS - 1) - 16 - r() * 16, w = 3 + r() * 6;
      W.decoAABB(x - w, y, z - w * 0.7, x + w, y + 1.5 + r() * 2, z + w * 0.7, '#ffffff', 0.55);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + r(), d = 46 + r() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d, y = -14 + r() * 16, w = 2 + r() * 2;
      W.decoAABB(x - w, y - 1, z - w, x + w, y, z + w, '#62cf5b');
      W.decoAABB(x - w * 0.8, y - 3 - r() * 2, z - w * 0.8, x + w * 0.8, y - 1, z + w * 0.8, '#a0714a');
      W.decoAABB(x - 0.3, y, z - 0.3, x + 0.3, y + 2, z + 0.3, '#8a5a35');
      W.decoAABB(x - 1.2, y + 1.6, z - 1.2, x + 1.2, y + 3.2, z + 1.2, '#2fae55');
    }
    const l = W.label('ZEMİN ÇÖKÜYOR', 0, 9, -HALF - 6, 'big');
    l.maxD = 140;
  }

  TB.defMode(K);
})();
