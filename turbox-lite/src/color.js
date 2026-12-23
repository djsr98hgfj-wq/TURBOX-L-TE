/* TURBOX LİTE world: Renk Kapışması — eight players on a floating grid of coloured tiles. A colour is
   called, every other tile drops away, and whoever is standing on the wrong colour falls. Last one standing wins. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, AV = TB.AV, Cam = TB.Cam;
  const S = () => TB.save;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const COLS = [
    { n: 'KIRMIZI', c: '#ff4040' }, { n: 'SARI', c: '#ffd23f' }, { n: 'YEŞİL', c: '#2fd36b' },
    { n: 'MAVİ', c: '#3b82ff' }, { n: 'MOR', c: '#a368ff' }, { n: 'PEMBE', c: '#ff7ac6' },
  ];
  const N = 9, SZ = 3.3, HALF = (N * SZ) / 2, BOTS = 7;
  const SHRINK = { 10: 0, 16: 1, 22: 2 }; // after these rounds the outer ring falls away for good

  const K = {
    id: 'color', world: true, music: 'party', name: 'Renk Kapışması', tag: '8 kişilik', c1: '#ff7ac6', c2: '#a3237a',
    desc: 'Söylenen renge koş, diğer kareler düşer. Son kalan kazanır!',
    art: '<svg viewBox="0 0 80 80"><g stroke="#15123b" stroke-width="3"><rect x="6" y="6" width="20" height="20" rx="3" fill="#ff4040"/><rect x="30" y="6" width="20" height="20" rx="3" fill="#3b82ff"/><rect x="54" y="6" width="20" height="20" rx="3" fill="#ffd23f"/><rect x="6" y="30" width="20" height="20" rx="3" fill="#2fd36b"/><rect x="30" y="30" width="20" height="20" rx="3" fill="#ffd23f"/><rect x="54" y="30" width="20" height="20" rx="3" fill="#a368ff"/><rect x="6" y="54" width="20" height="20" rx="3" fill="#ffd23f"/><rect x="30" y="54" width="20" height="20" rx="3" fill="#ff7ac6"/></g><path d="M60 58l8 10-8 6" fill="none" stroke="#15123b" stroke-width="3" stroke-linecap="round"/></svg>',
    how: ['Ekranın üstünde bir renk yazacak: o renkteki bir kareye koş.', 'Süre bitince diğer renkler düşer; yanlış karedeysen elenirsin.', 'Turlar hızlanır, arena küçülür. Son kalan oyuncu kazanır!'],
    camDist: 13, camPitch: 0.72, minPitch: 0.2,
    separate: true, liveEnd: true,
    restartText: 'Yeni maç',
    dieText: { fall: 'Elendin!' },
    bestText: (s) => (s.wins.color ? s.wins.color + ' galibiyet' : s.best.color ? s.best.color + ' tur' : ''),
    pauseInfo: () => 'Tur ' + Math.max(1, K.round) + ' · ' + alive() + ' oyuncu kaldı',
    enter(G) { setup(G); },
    restart(G) { W.parts.length = 0; setup(G); Cam.snap(G.p); },
    onCoin() {},
    step(G, dt) { for (const b of K.bots) if (b.alive) bot(b, dt); },
    update(G, dt, run) {
      if (run) {
        if (!G.p.alive && K.rank == null) K.rank = 1 + K.bots.filter((b) => b.alive).length;
        tick(G, dt);
      }
      if (G.st === 'play' || G.st === 'dead') G.hud('Tur ' + Math.max(1, K.round), alive() + ' oyuncu kaldı');
    },
    draw(G, dyn) {
      // corner light towers show the called colour
      const lit = K.phase === 'call' || K.phase === 'drop';
      const col = lit ? COLS[K.call].c : '#ffffff', em = lit ? 1 : 0.4;
      const pulse = lit && K.phase === 'call' ? 0.12 * Math.sin(W.t * 12) : 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = sx * (HALF + 2.2), z = sz * (HALF + 2.2), s = 0.9 + pulse;
        dyn.aabb(x - s, 6.2, z - s, x + s, 8 + pulse, z + s, col, em);
      }
    },
    onBotKill(G, b) {
      dropLabel(b);
      const n = alive();
      if (G.st === 'play') G.feed(b.name + ' elendi · ' + n + ' kişi kaldı');
      TB.sfx.pop(0.7);
    },
    onDeath(G) { finish(G, false); },
    exit() { $('banner').classList.remove('on'); },
  };
  const alive = () => K.bots.filter((b) => b.alive).length + (TB.G.p && TB.G.p.alive ? 1 : 0);

  function setup(G) {
    W.clearLevel();
    TB.R.env = TB.ENV.day;
    K.tiles = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x0 = -HALF + i * SZ + 0.06, z0 = -HALF + j * SZ + 0.06;
      const t = W.tile(x0, -0.7, z0, x0 + SZ - 0.12, 0, z0 + SZ - 0.12, '#ffffff', { k: 'solid', back: 0 });
      t.i = i; t.j = j; t.ring = Math.min(i, j, N - 1 - i, N - 1 - j); t.gone = false; t.ci = 0;
      K.tiles.push(t);
    }
    decor();
    W.killY = -12;
    K.round = 0; K.phase = 'ready'; K.pt = 0; K.cd = 99; K.call = 0; K.T = 4; K.shook = false;
    K.survived = 0; K.rank = null; K.over = false; K.won = false; K.shrinkRing = -1;
    paint();
    // the players
    const rng = U.seeded(((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const names = AV.NAMES.slice();
    for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = names[i]; names[i] = names[j]; names[j] = t; }
    const spots = [[2, 2], [6, 2], [2, 6], [6, 6], [4, 1], [1, 4], [7, 4]];
    K.bots = [];
    for (let i = 0; i < BOTS; i++) {
      const sp = spots[i], b = new W.Body({ x: tc(sp[0]), y: 0.02, z: tc(sp[1]), yaw: rng() * TAU });
      b.bot = true; b.noCoins = true; b.name = names[i]; b.look = AV.random(rng); b.seed = i * 11 + 5;
      b.skill = rng(); b.speed = 6.2 + b.skill * 1.2; b.acc = U.lerp(0.86, 0.985, b.skill);
      b.tgt = null; b.ox = 0; b.oz = 0; b.react = 1; b.decided = false; b.wander = rng() * 2;
      b.lbl = W.label(U.esc(b.name), b.x, b.y, b.z);
      b.lbl.follow = b; b.lbl.maxD = 60;
      K.bots.push(b);
    }
    G.p.place(tc(4), 0.02, tc(6), 0);
    G.p.emote = null;
    Cam.yaw = 0;
    W.bodies = [G.p].concat(K.bots);
    W.coins.length = 0;
  }
  const tc = (i) => -HALF + SZ * (i + 0.5);
  function tileAt(x, z) {
    const i = Math.floor((x + HALF) / SZ), j = Math.floor((z + HALF) / SZ);
    if (i < 0 || j < 0 || i >= N || j >= N) return null;
    return K.tiles[i * N + j];
  }
  function dropLabel(b) {
    if (!b.lbl) return;
    b.lbl.el.remove();
    const i = W.labels.indexOf(b.lbl);
    if (i >= 0) W.labels.splice(i, 1);
    b.lbl = null;
  }

  // new colours for every tile still in play; the colour to be called always has enough tiles
  function paint() {
    const live = K.tiles.filter((t) => !t.gone);
    const r = K.round + 1;
    const nc = r <= 3 ? 3 : r <= 7 ? 4 : r <= 12 ? 5 : 6;
    const pal = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = pal[i]; pal[i] = pal[j]; pal[j] = t; }
    pal.length = nc;
    K.call = pal[Math.floor(Math.random() * nc)];
    for (const t of live) { t.ci = pal[Math.floor(Math.random() * nc)]; t.st = 0; t.on = true; t.oy = 0; t.vy = 0; }
    if (r >= 24) {
      // sudden death: exactly one safe tile
      const keep = live[Math.floor(Math.random() * live.length)];
      for (const t of live) if (t.ci === K.call && t !== keep) t.ci = pal[(pal.indexOf(K.call) + 1 + Math.floor(Math.random() * (nc - 1))) % nc];
      keep.ci = K.call;
    } else {
      const need = Math.max(2, Math.round(live.length / (nc + 1.5)));
      let have = live.filter((t) => t.ci === K.call).length, guard = 0;
      while (have < need && guard++ < 500) { const t = live[Math.floor(Math.random() * live.length)]; if (t.ci !== K.call) { t.ci = K.call; have++; } }
    }
    for (const t of live) t.col = TB.col(COLS[t.ci].c);
  }

  function banner(html) { const b = $('banner'); b.innerHTML = html; b.classList.add('on'); }
  function tick(G, dt) {
    const playing = G.st === 'play';
    K.pt += dt;
    // the last rival fell outside a drop (pushed off, or off a shrinking ring): you win right away
    if (!K.over && playing && G.p.alive && K.phase !== 'drop' && K.phase !== 'ready' && !K.bots.some((b) => b.alive)) { finish(G, true); return; }
    if (K.phase === 'ready') {
      const n = 3 - Math.floor(K.pt);
      if (n !== K.cd && n > 0) { K.cd = n; if (playing) { banner('<div class="bt outline">' + n + '</div>'); TB.sfx.count(false); } }
      if (K.pt >= 3) startRound(G);
    } else if (K.phase === 'call') {
      const left = Math.max(0, K.T - K.pt);
      const bar = $('cbar');
      if (bar) bar.style.transform = 'scaleX(' + (left / K.T).toFixed(3) + ')';
      const sec = Math.ceil(left);
      if (sec !== K.sec) { K.sec = sec; if (playing && sec > 0) TB.sfx.tick(); }
      if (!K.shook && left <= 0.6) {
        K.shook = true;
        for (const t of K.tiles) if (!t.gone && t.st === 0 && t.ci !== K.call) { t.st = 1; t.tm = Math.max(0.01, left); }
        if (playing) TB.sfx.warn();
      }
      if (K.pt >= K.T) {
        K.phase = 'drop'; K.pt = 0;
        $('banner').classList.remove('on');
        if (playing) { TB.sfx.whoosh(); TB.vib(20); }
        for (const c of W.coins) {
          const t = tileAt(c.x, c.z);
          if (!c.taken && t && t.ci !== K.call) { c.taken = true; W.puff(c.x, c.y, c.z, '#ffffff', 4); }
        }
      }
    } else if (K.phase === 'drop') {
      if (K.pt >= 1.7) endRound(G);
    } else if (K.phase === 'back') {
      if (K.pt >= K.backT) startRound(G);
    }
  }

  function startRound(G) {
    K.round++;
    K.phase = 'call'; K.pt = 0; K.shook = false; K.sec = 99;
    K.T = Math.max(1.5, 4.0 - (K.round - 1) * 0.16);
    const c = COLS[K.call];
    if (G.st === 'play') {
      banner('<div class="bt outline" style="color:' + c.c + '">' + c.n + '</div><div class="tb"><i id="cbar"></i></div>');
      TB.sfx.pop(1.2);
    }
    for (const b of K.bots) {
      if (!b.alive) continue;
      b.react = U.lerp(1.15, 0.35, b.skill) + Math.random() * 0.35;
      b.decided = false;
    }
    // a couple of coins to grab on the way
    W.coins.length = 0;
    const live = K.tiles.filter((t) => !t.gone);
    for (let k = 0; k < 2; k++) {
      const t = live[Math.floor(Math.random() * live.length)];
      W.coin((t.x0 + t.x1) / 2, 1.25, (t.z0 + t.z1) / 2, { id: 'r' + K.round + ':' + k });
    }
  }

  function endRound(G) {
    if (K.over) { if (K.won) return; } // after a win nothing more happens; after a loss the rivals play on
    const p = G.p;
    if (p.alive && !K.over) {
      K.survived = K.round;
      TB.addCoins(1); G.runCoins += 1; G.coinsHud(true);
      if (!K.bots.some((b) => b.alive) || K.round >= 30) { finish(G, true); return; }
    }
    // the next arena, maybe a ring smaller
    const ring = SHRINK[K.round];
    K.shrinkRing = ring === undefined ? -1 : ring;
    if (K.shrinkRing >= 0) for (const t of K.tiles) if (t.ring === K.shrinkRing) t.gone = true;
    paint();
    K.backT = 1.1;
    if (K.shrinkRing >= 0) {
      for (const t of K.tiles) if (t.ring === K.shrinkRing) { t.st = 1; t.tm = 1.9; t.on = true; t.oy = 0; t.col = TB.col('#8e89b3'); }
      K.backT = 2.7;
      if (G.st === 'play') { G.hint('Arena küçülüyor! Ortaya gel!', 2); TB.sfx.warn(); }
    } else if (K.round === 23 && G.st === 'play') G.hint('Ani ölüm: artık tek kare güvenli!', 2.2);
    K.phase = 'back'; K.pt = 0;
    if (G.st === 'play') TB.sfx.place();
  }

  function finish(G, won) {
    if (K.over) return;
    K.over = true; K.won = won;
    const s = S();
    const rounds = K.survived;
    const record = rounds > s.best.color;
    if (record) s.best.color = rounds;
    TB.quest('color', rounds);
    if (won) TB.quest('win', 1);
    let xp = 6 + rounds * 2;
    if (won) {
      s.wins.color = (s.wins.color || 0) + 1;
      TB.addCoins(25); G.runCoins += 25;
      xp += 25;
      G.p.emote = 'win';
      W.confetti(G.p.x, G.p.y + 3, G.p.z, 60);
    }
    $('banner').classList.remove('on');
    TB.badges.check();
    const rank = won ? 1 : K.rank || 2;
    G.end({
      title: won ? 'Kazandın!' : rank <= 3 ? rank + '. oldun!' : 'Elendin!',
      big: rounds, unit: 'tur', best: s.best.color, record: record || won, xp,
      sub: (won ? (K.bots.some((b) => b.alive) ? '30 turu ayakta bitirdin! ' : 'Son kalan sensin! ') : '8 oyuncu içinde ' + rank + '. oldun. ') + 'En iyi: ' + s.best.color + ' tur',
    });
  }

  // ---------------------------------------------------------------- rivals
  function bestTile(b, ci) {
    let best = null, bd = Infinity;
    for (const t of K.tiles) {
      if (t.gone || t.ci !== ci || t.st !== 0) continue;
      const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
      let d = Math.hypot(cx - b.x, cz - b.z);
      for (const o of K.bots) if (o !== b && o.alive && o.tgt === t) d += 1.4;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  function setTarget(b, t) {
    if (b.tgt === t) return;
    b.tgt = t;
    b.ox = (Math.random() - 0.5) * 1.6; b.oz = (Math.random() - 0.5) * 1.6;
  }
  function bot(b, dt) {
    const ph = K.phase;
    if (ph === 'call') {
      if (!b.decided && K.pt >= b.react) {
        b.decided = true;
        const acc = U.clamp(b.acc - K.round * 0.006 - Math.max(0, K.round - 14) * 0.02, 0.4, 0.99);
        if (Math.random() < acc) setTarget(b, bestTile(b, K.call));
        else if (Math.random() < 0.5) setTarget(b, tileAt(b.x, b.z));
        else setTarget(b, bestTile(b, (K.call + 1 + Math.floor(Math.random() * 5)) % 6) || tileAt(b.x, b.z));
      }
    } else if (ph === 'drop') {
      b.inX = b.inZ = 0;
      return;
    } else {
      // between rounds: wander about, and move in when the arena shrinks
      const cur = b.tgt;
      b.wander -= dt;
      if (!cur || cur.gone || b.wander <= 0) {
        b.wander = 1.5 + Math.random() * 2.5;
        const ok = K.tiles.filter((t) => !t.gone && Math.hypot((t.x0 + t.x1) / 2 - b.x, (t.z0 + t.z1) / 2 - b.z) < 9);
        if (ok.length) setTarget(b, ok[Math.floor(Math.random() * ok.length)]);
      }
      if (b.onGround && Math.random() < dt * 0.45) { b.jump = true; b.jumpHeld = Math.random() < 0.7; }
    }
    const t = b.tgt;
    if (!t) { b.inX = b.inZ = 0; return; }
    const tx = (t.x0 + t.x1) / 2 + b.ox, tz = (t.z0 + t.z1) / 2 + b.oz;
    const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    if (d > 0.35) { const k = Math.min(1, d / 1.2); b.inX = (dx / d) * k; b.inZ = (dz / d) * k; }
    else { b.inX = b.inZ = 0; }
    if (!b.onGround && b.vy < 0) b.jumpHeld = false;
  }

  // ---------------------------------------------------------------- the stadium around the arena
  function decor() {
    const r = U.seeded(4242);
    const crowd = ['#ff5b3a', '#ffd23f', '#19d3a2', '#59c8ff', '#ff7ac6', '#b197fc', '#ffffff', '#ffa94d'];
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < 5; k++) {
        const d0 = HALF + 9 + k * 2.4, d1 = d0 + 2.4, top = -3 + k * 1.5, len = HALF + 5;
        const box = (a0, a1, b0, b1, y0, y1, col, em) => {
          // side 0: +z, 1: -z, 2: +x, 3: -x
          if (side === 0) W.decoAABB(a0, y0, b0, a1, y1, b1, col, em);
          else if (side === 1) W.decoAABB(a0, y0, -b1, a1, y1, -b0, col, em);
          else if (side === 2) W.decoAABB(b0, y0, a0, b1, y1, a1, col, em);
          else W.decoAABB(-b1, y0, a0, -b0, y1, a1, col, em);
        };
        box(-len, len, d0, d1, -10, top, k % 2 ? '#e3dfff' : '#d2ccf7');
        for (let x = -len + 1; x < len - 0.6; x += 1.5 + r() * 0.7) {
          if (r() < 0.18) continue;
          const c = crowd[Math.floor(r() * crowd.length)], z = d0 + 0.8 + r() * 0.6, h = 0.7 + r() * 0.3;
          box(x - 0.32, x + 0.32, z - 0.25, z + 0.25, top, top + h, c);
          box(x - 0.26, x + 0.26, z - 0.24, z + 0.24, top + h, top + h + 0.5, '#ffcf9e');
        }
      }
    }
    // light towers at the corners, then clouds far below
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (HALF + 2.2), z = sz * (HALF + 2.2);
      W.decoAABB(x - 0.5, -24, z - 0.5, x + 0.5, 6.2, z + 0.5, '#2b2560');
      W.decoAABB(x - 1.1, 5.8, z - 1.1, x + 1.1, 6.2, z + 1.1, '#2b2560');
    }
    for (let i = 0; i < 14; i++) {
      const a = r() * TAU, d = 10 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d, y = -26 - r() * 18, w = 3 + r() * 5;
      W.decoAABB(x - w, y, z - w * 0.7, x + w, y + 1.5 + r() * 2, z + w * 0.7, '#ffffff', 0.55);
    }
    const l = W.label('RENK KAPIŞMASI', 0, 9, -HALF - 6, 'big');
    l.maxD = 120;
  }

  TB.defMode(K);
})();
