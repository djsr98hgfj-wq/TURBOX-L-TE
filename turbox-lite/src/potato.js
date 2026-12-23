/* TURBOX LİTE world: Sıcak Patates — eight players in a walled playground and one ticking bomb. Touch someone
   to hand it over; whoever holds it when the fuse runs out is out. Last one standing wins. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, T = TB.T, Cam = TB.Cam, P = TB.party;
  const S = () => TB.save;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const HALF = 15, BOTS = 7, BASE = 7.6;

  const K = {
    id: 'potato', world: true, music: 'party', name: 'Sıcak Patates', tag: 'Ebelemece', c1: '#ffd23f', c2: '#d99400',
    desc: 'Bomba patlamadan birine dokun ve ona ver!',
    art: '<svg viewBox="0 0 80 80"><g stroke="#15123b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="35" cy="47" r="22" fill="#2a2560"/><rect x="42" y="17" width="13" height="10" rx="2" fill="#8e89b3" transform="rotate(35 48 22)"/><path d="M54 17c4-6 10-6 12-1" fill="none"/><path d="M68 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ff5b3a" stroke-width="2.5"/></g><circle cx="27" cy="39" r="6" fill="#fff" opacity=".35"/></svg>',
    how: ['Bombayı tutan biri var. Süre bitince bomba patlar ve onu tutan elenir.', 'Bomba sendeyse birine dokun, bomba ona geçsin. Bomba sende değilse kaç!', 'Kasaların üstüne zıpla, yeşil ped seni yukarı fırlatır. Son kalan kazanır!'],
    camDist: 11, camPitch: 0.62, minPitch: 0.15,
    separate: true, liveEnd: true,
    restartText: 'Yeni maç',
    dieText: { boom: 'Bomba patladı!', fall: 'Düştün!' },
    bestText: (s) => (s.wins.potato ? s.wins.potato + ' galibiyet' : s.best.potato ? 'En iyi ' + s.best.potato + '. sıra' : ''),
    pauseInfo: () => 'Tur ' + Math.max(1, K.round) + ' · ' + alive() + ' oyuncu kaldı',
    enter(G) { setup(G); },
    restart(G) { W.parts.length = 0; setup(G); Cam.snap(G.p); },
    step(G, dt) {
      if (K.phase === 'round') passCheck(G);
      for (const b of K.bots) if (b.alive) bot(G, b, dt);
    },
    update(G, dt, run) {
      if (run) {
        if (!G.p.alive && K.rank == null) K.rank = 1 + P.alive(K.bots);
        tick(G, dt);
      }
      if (G.st === 'play' || G.st === 'dead') {
        const h = K.holder;
        G.hud(K.phase === 'ready' ? 'Hazır ol' : 'Tur ' + Math.max(1, K.round), K.phase === 'round' && h ? (h === G.p ? 'Bomba sende!' : 'Bomba: ' + h.name) : alive() + ' oyuncu kaldı');
      }
      heat(G);
    },
    draw(G, dyn) {
      const h = K.holder;
      if (h && h.alive && K.phase === 'round') {
        const t = W.t, left = K.fuse, fast = left < 3;
        // held out in front of the body, at chest height, so it never hides the view over your head
        const c = Math.cos(h.yaw), sn = Math.sin(h.yaw), fx = -sn * 0.62 + c * 0.18, fz = -c * 0.62 - sn * 0.18;
        const B = T.yaw(t * 2.4, h.x + fx, h.y + 1.35 + Math.sin(t * 7) * 0.06, h.z + fz);
        const k = 1 + (fast ? 0.14 * Math.max(0, Math.sin(t * 26)) : 0.05 * Math.sin(t * 9));
        dyn.box(B, 0.3 * k, 0.28 * k, 0.3 * k, '#2a2560', 0.05);
        dyn.box(T.mul(B, T.yaw(Math.PI / 4)), 0.25 * k, 0.31 * k, 0.25 * k, '#2a2560', 0.05);
        dyn.box(T.at(B, -0.13, 0.13, -0.22), 0.07, 0.07, 0.06, '#8e89b3', 0.3);
        dyn.box(T.at(B, 0, 0.36 * k, 0), 0.08, 0.07, 0.08, '#8e89b3');
        const sp = Math.floor(t * 20) % 2 ? '#ffd23f' : '#ff5b3a';
        dyn.box(T.at(B, 0.04, 0.5 * k, 0), 0.06, 0.06, 0.06, sp, 1);
        // a pulsing ring on the ground under the bomb holder
        const r = 0.8 + 0.15 * Math.sin(t * (fast ? 16 : 6));
        dyn.aabb(h.x - r, h.y + 0.01, h.z - r, h.x + r, h.y + 0.04, h.z + r, '#ff3b30', 0.9);
        if (Math.random() < 0.5) W.burst(h.x + fx, h.y + 1.9, h.z + fz, ['#ffd23f', '#ff7a1a'], 1, 1.4, 0.35, 0.07, -2, 1);
      }
    },
    onBotKill(G, b, why) {
      P.dropLabel(b);
      if (G.st === 'play') G.feed(b.name + (why === 'boom' ? ' patladı' : ' elendi') + ' · ' + alive() + ' kişi kaldı');
    },
    onDeath(G) { finish(G, false); },
    exit() { P.unbanner(); const h = $('heat'); if (h) h.style.opacity = '0'; K.heatO = 0; },
  };
  const alive = () => P.alive(K.bots) + (TB.G.p && TB.G.p.alive ? 1 : 0);
  const players = () => W.bodies.filter((b) => b.alive);

  function setup(G) {
    W.clearLevel();
    TB.R.env = TB.ENV.day;
    K.solids = [];
    arena();
    W.killY = -20;
    K.phase = 'ready'; K.pt = 0; K.cd = 99; K.round = 0; K.rank = null; K.over = false; K.won = false;
    K.holder = null; K.prev = null; K.immune = 0; K.passCD = 0; K.fuse = 0; K.sec = 99; K.heatO = -1; K.survived = 0; K.passes = 0;
    const rng = P.rng();
    const spots = [];
    for (let i = 0; i < BOTS; i++) { const a = ((i + 1) / (BOTS + 1)) * TAU + Math.PI / 2; spots.push([Math.cos(a) * 9, 0.02, Math.sin(a) * 9]); }
    K.bots = P.bots(BOTS, spots, rng);
    for (const b of K.bots) {
      b.base = 6.7 + b.skill * 1.0; b.speed = b.base;
      b.chase = null; b.thinkT = 0; b.side = rng() < 0.5 ? -1 : 1; b.wx = 0; b.wz = 0; b.wT = 0; b.stuck = 0; b.dodge = 0; b.react = 0;
      b.lx = b.x; b.lz = b.z;
    }
    G.p.place(0, 0.02, 9, 0);
    G.p.speed = BASE;
    G.p.emote = null;
    Cam.yaw = 0;
    W.bodies = [G.p].concat(K.bots);
    W.coins.length = 0;
  }

  function tick(G, dt) {
    const playing = G.st === 'play';
    K.pt += dt;
    if (K.phase === 'ready') {
      if (P.countdown(K, G, 3)) newRound(G);
      return;
    }
    if (K.phase === 'round') {
      K.fuse -= dt;
      K.immune -= dt; K.passCD -= dt;
      const sec = Math.max(0, Math.ceil(K.fuse));
      if (sec !== K.sec) {
        K.sec = sec;
        if (playing) {
          P.banner('<div class="bt outline" style="color:' + (sec <= 3 ? '#ff5b3a' : '#ffffff') + '">' + sec + '</div>');
          if (sec <= 5) TB.sfx.tick();
        }
      }
      if (K.fuse <= 0) explode(G);
    } else if (K.phase === 'boom') {
      if (K.pt >= 2.4) {
        if (!K.over && G.p.alive && !K.bots.some((b) => b.alive)) { finish(G, true); return; }
        if (alive() >= 2) newRound(G);
      }
    }
  }

  function newRound(G) {
    K.round++;
    K.phase = 'round'; K.pt = 0; K.sec = 99;
    K.fuse = Math.max(9, 16 - (K.round - 1) * 1.2);
    const list = players();
    // the first bomb never starts with you; after that anyone can get it
    const pool = K.round === 1 ? list.filter((b) => b !== G.p) : list;
    give(G, pool[Math.floor(Math.random() * pool.length)], null);
    if (G.st === 'play' && K.holder !== G.p) G.hint('Bomba ' + K.holder.name + ' oyuncusunda. Kaç!', 1.6);
  }

  function give(G, b, from) {
    if (K.holder && K.holder !== b) K.holder.speed = K.holder === G.p ? BASE : K.holder.base;
    K.prev = from; K.holder = b; K.immune = 0.9; K.passCD = 0.35;
    if (from) K.passes++;
    hotLabels();
    b.speed = (b === G.p ? BASE : b.base) + 1.0;
    for (const o of K.bots) { o.chase = null; o.thinkT = 0; o.react = U.lerp(0.45, 0.05, o.skill) + Math.random() * 0.2; }
    const playing = G.st === 'play';
    if (b === G.p) {
      if (playing) { G.hint('Bomba sende! Birine dokun!', 1.4); TB.sfx.warn(); TB.vib(40); }
    } else if (from === G.p) {
      if (playing) { G.hint('Verdin! Şimdi kaç!', 1.2); TB.sfx.pop(1.3); TB.vib(20); }
    } else if (from && playing) TB.sfx.pop(0.9);
    if (from) W.burst((from.x + b.x) / 2, b.y + 1.6, (from.z + b.z) / 2, ['#ffd23f', '#ff7a1a', '#ffffff'], 10, 4, 0.5, 0.12, 8, 0.6);
  }

  // the bomb holder's name tag turns red, so you can tell who has it from across the playground
  function hotLabels() { for (const b of K.bots) if (b.lbl) b.lbl.el.classList.toggle('hot', b === K.holder); }

  function passCheck(G) {
    const h = K.holder;
    if (!h || !h.alive || K.passCD > 0) return;
    for (const o of W.bodies) {
      if (o === h || !o.alive) continue;
      if (o === K.prev && K.immune > 0) continue;
      const dx = o.x - h.x, dz = o.z - h.z;
      if (dx * dx + dz * dz < 0.98 * 0.98 && Math.abs(o.y - h.y) < 1.7) { give(G, o, h); return; }
    }
  }

  function explode(G) {
    const h = K.holder;
    K.phase = 'boom'; K.pt = 0;
    P.unbanner();
    if (!h) return;
    const x = h.x, y = h.y + 1.2, z = h.z;
    W.burst(x, y, z, ['#ff5b3a', '#ffd23f', '#ff7a1a', '#ffffff'], 40, 11, 1.1, 0.24, 10, 1);
    W.burst(x, y, z, ['#5a5578', '#8e89b3'], 18, 5, 1.6, 0.3, -1, 0);
    TB.sfx.boom();
    const d = Math.hypot(G.p.x - x, G.p.z - z);
    if (d < 16) { Cam.shake = U.clamp(1 - d / 16, 0.2, 0.9); TB.vib(d < 5 ? 120 : 50); }
    // the blast knocks everyone nearby away
    for (const o of W.bodies) {
      if (o === h || !o.alive) continue;
      const dx = o.x - x, dz = o.z - z, dd = Math.hypot(dx, dz);
      if (dd < 5 && dd > 0.01) { const k = (5 - dd) * 2.4; o.vx += (dx / dd) * k; o.vz += (dz / dd) * k; o.vy = Math.max(o.vy, 5 + k * 0.5); o.onGround = false; }
    }
    h.speed = h === G.p ? BASE : h.base;
    K.holder = null;
    hotLabels();
    h.kill('boom');
    if (G.p.alive && h !== G.p) {
      K.survived++;
      TB.addCoins(2); G.runCoins += 2; G.coinsHud(true);
      if (TB.quest) TB.quest('potato', K.survived);
    }
  }

  function finish(G, won) {
    if (K.over) return;
    K.over = true; K.won = won;
    P.unbanner();
    const s = S();
    const rank = won ? 1 : K.rank || 2;
    const prize = P.prize(rank);
    TB.addCoins(prize); G.runCoins += prize;
    const record = !s.best.potato || rank < s.best.potato;
    if (record) s.best.potato = rank;
    if (won) {
      s.wins.potato = (s.wins.potato || 0) + 1;
      G.p.emote = 'win';
      W.confetti(G.p.x, G.p.y + 3, G.p.z, 60);
      if (TB.quest) TB.quest('win', 1);
    }
    TB.badges.check();
    G.end({
      title: won ? 'Kazandın!' : rank <= 3 ? rank + '. oldun!' : 'Patladın!',
      big: rank, unit: '. sıra', best: s.best.potato, record: won || (record && rank <= 3), xp: 8 + K.survived * 4 + (won ? 20 : 0),
      sub: won ? 'Bütün bombalardan kurtuldun!' : K.survived + ' tur hayatta kaldın. En iyi: ' + s.best.potato + '. sıra',
    });
  }

  // red edges on the screen while the bomb is yours
  function heat(G) {
    const el = $('heat');
    if (!el) return;
    let o = 0;
    if (K.phase === 'round' && K.holder === G.p && G.p.alive) o = 0.45 + 0.25 * Math.sin(W.t * (K.fuse < 3 ? 18 : 7));
    if (Math.abs(o - K.heatO) > 0.02) { el.style.opacity = o.toFixed(2); K.heatO = o; }
  }

  // ---------------------------------------------------------------- rivals
  function free(x, y0, z, r) {
    // nothing solid in the space just ahead (from shin height up)
    return !W.blocked(x - r, y0 + 0.7, z - r, x + r, y0 + 1.9, z + r);
  }
  function bot(G, b, dt) {
    const h = K.holder;
    let gx = 0, gz = 0;
    b.thinkT -= dt; b.react -= dt;
    if (K.phase === 'round' && h && h.alive) {
      if (b === h) {
        if (!b.chase || !b.chase.alive || b.thinkT <= 0) {
          // chase the closest player it is allowed to tag, and pick on you now and then
          let best = null, bd = Infinity;
          for (const o of W.bodies) {
            if (o === b || !o.alive || (o === K.prev && K.immune > 0)) continue;
            let d = Math.hypot(o.x - b.x, o.z - b.z);
            if (o === G.p) d *= 0.8;
            if (d < bd) { bd = d; best = o; }
          }
          b.chase = best; b.thinkT = 0.8 + Math.random() * 0.6;
        }
        const t = b.chase;
        if (t) { const lead = U.lerp(0.1, 0.4, b.skill); gx = t.x + t.vx * lead - b.x; gz = t.z + t.vz * lead - b.z; }
      } else if (b.react <= 0) {
        const dx = b.x - h.x, dz = b.z - h.z, d = Math.hypot(dx, dz) || 1;
        if (d < 11) {
          // run away, slanting to one side so the corners do not trap it
          const a = Math.atan2(dz, dx) + b.side * U.lerp(0.25, 0.7, Math.min(1, (11 - d) / 11));
          gx = Math.cos(a); gz = Math.sin(a);
          if (d < 2.4 && b.onGround && Math.random() < dt * (1 + b.skill * 3)) { b.jump = true; b.jumpHeld = true; }
        } else {
          b.wT -= dt;
          if (b.wT <= 0) { b.wT = 1.5 + Math.random() * 2.5; b.wx = (Math.random() - 0.5) * 22; b.wz = (Math.random() - 0.5) * 22; }
          gx = b.wx - b.x; gz = b.wz - b.z;
          if (Math.hypot(gx, gz) < 1) gx = gz = 0;
        }
        // keep off the walls
        const m = HALF - 3;
        if (b.x > m) gx -= (b.x - m) * 0.9; if (b.x < -m) gx += (-m - b.x) * 0.9;
        if (b.z > m) gz -= (b.z - m) * 0.9; if (b.z < -m) gz += (-m - b.z) * 0.9;
        if (Math.abs(b.x) > m && Math.abs(b.z) > m) b.side = -b.side;
      } else { gx = b.inX; gz = b.inZ; }
    } else {
      // between rounds: stroll
      b.wT -= dt;
      if (b.wT <= 0) { b.wT = 1.2 + Math.random() * 2; b.wx = (Math.random() - 0.5) * 20; b.wz = (Math.random() - 0.5) * 20; }
      gx = (b.wx - b.x) * 0.25; gz = (b.wz - b.z) * 0.25;
    }
    let l = Math.hypot(gx, gz);
    if (l < 0.05) { b.inX = b.inZ = 0; return; }
    gx /= l; gz /= l;
    // something in the way: hop onto low crates, go round tall blocks
    if (!free(b.x + gx * 0.9, b.y, b.z + gz * 0.9, 0.3)) {
      const low = free(b.x + gx * 0.9, b.y + 1.3, b.z + gz * 0.9, 0.3);
      if (low && b.onGround) { b.jump = true; b.jumpHeld = true; }
      else {
        const a = Math.atan2(gz, gx);
        for (const off of [0.9, -0.9, 1.6, -1.6]) {
          const aa = a + off * b.side, nx = Math.cos(aa), nz = Math.sin(aa);
          if (free(b.x + nx * 0.9, b.y, b.z + nz * 0.9, 0.3)) { gx = nx; gz = nz; break; }
        }
      }
    }
    // stuck against something: jump and switch sides
    const moved = Math.hypot(b.x - b.lx, b.z - b.lz);
    b.lx = b.x; b.lz = b.z;
    if (moved < dt * 1.2) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt);
    if (b.stuck > 0.5) { b.stuck = 0; b.side = -b.side; if (b.onGround) { b.jump = true; b.jumpHeld = true; } }
    b.inX = gx; b.inZ = gz;
    if (!b.onGround && b.vy < 0) b.jumpHeld = false;
  }

  // ---------------------------------------------------------------- the playground
  function arena() {
    const r = U.seeded(4321);
    // the court: big checked tiles, a fence and invisible walls so nobody leaves
    for (let i = -HALF; i < HALF; i += 5) for (let j = -HALF; j < HALF; j += 5) {
      const odd = ((i + j) / 5) & 1;
      W.box(i, -1, j, i + 5, 0, j + 5, odd ? '#7fd8a0' : '#6ccb91');
    }
    W.decoAABB(-HALF - 2, -6, -HALF - 2, HALF + 2, -1, HALF + 2, '#a0714a');
    for (const s of [-1, 1]) {
      W.box(-HALF - 0.6, 0, s > 0 ? HALF : -HALF - 0.6, HALF + 0.6, 1.1, s > 0 ? HALF + 0.6 : -HALF, '#ffffff');
      W.box(s > 0 ? HALF : -HALF - 0.6, 0, -HALF, s > 0 ? HALF + 0.6 : -HALF, 1.1, HALF, '#ffffff');
      W.box(-HALF - 0.6, 1.1, s > 0 ? HALF : -HALF - 0.6, HALF + 0.6, 14, s > 0 ? HALF + 0.6 : -HALF, '#ffffff', { noDraw: true });
      W.box(s > 0 ? HALF : -HALF - 0.6, 1.1, -HALF, s > 0 ? HALF + 0.6 : -HALF, 14, HALF, '#ffffff', { noDraw: true });
    }
    for (let i = -HALF; i <= HALF; i += 2.5) for (const s of [-1, 1]) {
      W.decoAABB(i - 0.12, 1.1, s * (HALF + 0.3) - 0.12, i + 0.12, 1.5, s * (HALF + 0.3) + 0.12, '#ff5b3a');
      W.decoAABB(s * (HALF + 0.3) - 0.12, 1.1, i - 0.12, s * (HALF + 0.3) + 0.12, 1.5, i + 0.12, '#ff5b3a');
    }
    // the centre stage with steps all round
    W.box(-3.5, 0, -3.5, 3.5, 1.2, 3.5, '#ffd23f');
    W.decoAABB(-3.55, 1.12, -3.55, 3.55, 1.24, 3.55, '#fff3b0', 0.2);
    for (const s of [-1, 1]) {
      W.box(-1.6, 0, s > 0 ? 3.5 : -4.4, 1.6, 0.6, s > 0 ? 4.4 : -3.5, '#ffe68a');
      W.box(s > 0 ? 3.5 : -4.4, 0, -1.6, s > 0 ? 4.4 : -3.5, 0.6, 1.6, '#ffe68a');
    }
    // tall blocks to hide behind, crates to hop over, a pillar or two
    const big = [[-9, -9], [9, -9], [-9, 9], [9, 9]];
    big.forEach((p, i) => W.box(p[0] - 1.6, 0, p[1] - 1.6, p[0] + 1.6, 3.2, p[1] + 1.6, ['#59c8ff', '#ff7ac6', '#b197fc', '#ff8a3d'][i]));
    [[0, -10.5], [0, 10.5], [-10.5, 0], [10.5, 0], [-5.5, -12], [5.5, 12]].forEach((p) => {
      W.box(p[0] - 1.1, 0, p[1] - 1.1, p[0] + 1.1, 1.3, p[1] + 1.1, '#b5835a');
      W.decoAABB(p[0] - 1.12, 0.55, p[1] - 1.12, p[0] + 1.12, 0.75, p[1] + 1.12, '#8a5a35');
    });
    [[-6, 4], [6, -4], [4, 7], [-4, -7]].forEach((p) => W.box(p[0] - 0.5, 0, p[1] - 0.5, p[0] + 0.5, 4, p[1] + 0.5, '#eeeaff'));
    // two pads that throw you onto the big blocks
    [[-12.6, -9], [12.6, 9]].forEach((p) => W.box(p[0] - 0.9, 0, p[1] - 0.9, p[0] + 0.9, 0.25, p[1] + 0.9, '#19d3a2', { k: 'pad', v: 15.5, em: 0.35 }));
    // trees and a crowd of clouds around the playground
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + r() * 0.3, d = HALF + 6 + r() * 8, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 2.5 + r() * 2;
      W.decoAABB(x - 2.4, -1, z - 2.4, x + 2.4, 0, z + 2.4, '#62cf5b');
      W.decoAABB(x - 0.35, 0, z - 0.35, x + 0.35, h, z + 0.35, '#8a5a35');
      W.decoAABB(x - 1.5, h - 0.4, z - 1.5, x + 1.5, h + 1.4, z + 1.5, r() < 0.5 ? '#2fae55' : '#38c060');
    }
    for (let i = 0; i < 12; i++) {
      const a = r() * TAU, d = 45 + r() * 45, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 6 + r() * 18, w = 3 + r() * 4;
      W.decoAABB(x - w, y, z - w * 0.7, x + w, y + 1.4 + r() * 1.6, z + w * 0.7, '#ffffff', 0.55);
    }
    const l = W.label('SICAK PATATES', 0, 8, -HALF - 4, 'big');
    l.maxD = 120;
  }

  TB.defMode(K);
  TB.potatoDebug = K;
})();
