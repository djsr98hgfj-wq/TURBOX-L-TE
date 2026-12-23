/* TURBOX LİTE home scene: a floating island with your character on a podium, portals to the worlds,
   a few wandering block friends; also the wardrobe close-up. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, R = TB.R, U = TB.U, T = TB.T, AV = TB.AV;
  const S = () => TB.save;

  // same as the day sky, but the sun comes from behind the camera so the character's face is lit
  const sd = [-0.45, -0.8, 0.4], sl = Math.hypot(sd[0], sd[1], sd[2]);
  const HOME_ENV = Object.assign({}, TB.ENV.day, { sunDir: [sd[0] / sl, sd[1] / sl, sd[2] / sl] });
  const H = (TB.homeScene = {
    me: null, npcs: [], lookNow: null, t: 0, focusK: 0, focusOn: false, spin: 0, spinV: 0, cheerT: 0, built: false,
  });

  function tree(x, z, h, rng) {
    W.box(x - 0.35, 0, z - 0.35, x + 0.35, h, z + 0.35, '#8a5a35');
    const leaf = rng() < 0.5 ? '#2fae55' : '#38c060';
    W.box(x - 1.5, h - 0.4, z - 1.5, x + 1.5, h + 1.4, z + 1.5, leaf);
    W.decoAABB(x - 1.0, h + 1.4, z - 1.0, x + 1.0, h + 2.4, z + 1.0, TB.shadeC(leaf, 0.12));
  }
  function cloud(x, y, z, s, rng) {
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const w = (2 + rng() * 3) * s, hh = (1 + rng() * 1.2) * s, d = (2 + rng() * 2.5) * s;
      const ox = (i - n / 2) * 2.2 * s, oy = rng() * 1.2 * s, oz = (rng() - 0.5) * 2 * s;
      W.decoAABB(x + ox - w, y + oy, z + oz - d, x + ox + w, y + oy + hh * 2, z + oz + d, '#ffffff', 0.55);
    }
  }
  function islet(x, y, z, r, rng) {
    for (let i = -r; i < r; i++) for (let k = -r; k < r; k++) {
      if (Math.hypot(i + 0.5, k + 0.5) > r) continue;
      const px = x + i * 2, pz = z + k * 2, dep = 1 + (r - Math.hypot(i + 0.5, k + 0.5)) * 1.4 + rng();
      W.decoAABB(px, y - 1, pz, px + 2, y, pz + 2, rng() < 0.5 ? '#5cc95a' : '#52bd50');
      W.decoAABB(px, y - 1 - dep, pz, px + 2, y - 1, pz + 2, '#9a6b45');
    }
  }

  function build() {
    W.reset();
    W.labelBox = document.getElementById('labels');
    const rng = U.seeded(20261205);
    const RAD = 12.5;
    for (let x = -16; x < 16; x += 2) for (let z = -16; z < 16; z += 2) {
      const cx = x + 1, cz = z + 1, d = Math.hypot(cx, cz * 1.1);
      if (d > RAD + rng() * 1.2) continue;
      const g = TB.mix('#62cf5b', '#4fb94e', rng());
      W.box(x, -1, z, x + 2, 0, z + 2, g);
      const dep = 1.2 + Math.max(0, RAD - d) * 0.6 + rng() * 1.5;
      W.decoAABB(x, -1 - Math.min(dep, 1.6), z, x + 2, -1, z + 2, '#a0714a');
      if (dep > 1.6) W.decoAABB(x + 0.2, -1 - dep, z + 0.2, x + 1.8, -2.6, z + 1.8, '#8a5d3b');
    }
    // podium with steps
    W.box(-1.8, 0, -1.8, 1.8, 0.7, 1.8, '#eeeaff');
    W.decoAABB(-1.85, 0.62, -1.85, 1.85, 0.74, 1.85, '#ffd23f', 0.2);
    W.box(-1.2, 0, -2.6, 1.2, 0.35, -1.8, '#dcd7fb');
    // portals to the worlds, behind the character
    // portals to the worlds: an arc behind the character, each one turned to face the middle of the island
    const ws = TB.WORLDS, n = ws.length, span = Math.min(2.5, 0.5 * (n - 1)), k = n > 4 ? 0.8 : 1;
    H.portals = [];
    ws.forEach((id, i) => {
      const m = TB.MODES[id], a = n > 1 ? (i / (n - 1) - 0.5) * span : 0, R0 = 10.4;
      const x = Math.sin(a) * R0, z = Math.cos(a) * R0, Tm = T.yaw(a, x, 0, z);
      H.portals.push({ x, z, c: m.c1, ux: Math.cos(a), uz: -Math.sin(a), w: 1.5 * k });
      for (const sx of [-1, 1]) {
        W.deco(T.at(Tm, sx * 1.85 * k, 2.3 * k, 0), 0.35 * k, 2.3 * k, 0.5, m.c2);
        const px = x + Math.cos(a) * sx * 1.85 * k, pz = z - Math.sin(a) * sx * 1.85 * k;
        W.box(px - 0.45, 0, pz - 0.45, px + 0.45, 4.6 * k, pz + 0.45, m.c2, { noDraw: true });
      }
      W.deco(T.at(Tm, 0, 5.0 * k, 0), 2.5 * k, 0.4 * k, 0.6, m.c2);
      W.deco(T.at(Tm, 0, 2.33 * k, 0), 1.5 * k, 2.28 * k, 0.12, m.c1, 0.85);
      W.deco(T.at(Tm, 0, 5.8 * k, 0), 0.4 * k, 0.4 * k, 0.2, '#ffd23f', 0.5);
    });
    // trees, rocks, flowers
    [[-8.5, 1.5, 3.2], [8.8, -1.5, 3.6], [-6.5, -7, 2.8], [7, -8, 3], [-10, 6, 3.4], [10.5, 5.5, 2.6]].forEach((t) => tree(t[0], t[1], t[2], rng));
    [[-4.5, -5], [5.5, -4], [-3, 4], [3.5, 3]].forEach((r) => { const s = 0.5 + rng() * 0.5; W.box(r[0] - s, 0, r[1] - s, r[0] + s, s * 1.2, r[1] + s, '#a7a3c2'); });
    const fl = ['#ff5b3a', '#ffd23f', '#ff7ac6', '#ffffff', '#59c8ff'];
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, d = 3 + rng() * 8.5, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
      W.decoAABB(x - 0.04, 0, z - 0.04, x + 0.04, 0.3, z + 0.04, '#2e9e4a');
      W.decoAABB(x - 0.13, 0.3, z - 0.13, x + 0.13, 0.5, z + 0.13, fl[i % fl.length], 0.2);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rng(), d = 45 + rng() * 40;
      cloud(Math.cos(a) * d, 4 + rng() * 20, Math.sin(a) * d, 1 + rng() * 0.8, rng);
    }
    islet(-34, -6, 26, 3, rng); islet(30, 3, 34, 2, rng); islet(26, -10, -30, 3, rng); islet(-30, 6, -26, 2, rng);
    W.killY = -60;
  }

  // somewhere to walk to; while the wardrobe is open the friends keep to the back, out of the close-up
  function npcTarget(n) {
    if (H.focusOn) { n.tx = (Math.random() - 0.5) * 16; n.tz = 5.5 + Math.random() * 3.5; }
    else { const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 6; n.tx = Math.cos(a) * d; n.tz = Math.max(-2.5, Math.sin(a) * d * 0.8); }
    n.wait = 1 + Math.random() * 3;
  }

  H.enter = function () {
    build();
    H.me = new W.Body({ x: 0, y: 0.7, z: 0, yaw: 0 });
    H.me.onGround = true;
    H.me.seed = 1;
    H.lookNow = S().look;
    H.npcs = [];
    const rng = U.seeded(Date.now() % 100000 + 1);
    for (let i = 0; i < 3; i++) {
      const n = new W.Body({ x: (i - 1) * 6, y: 0.2, z: -5 + i * 2, speed: 3.2 });
      n.look = AV.random(rng); n.seed = i * 7;
      n.wait = 1 + i; npcTarget(n);
      H.npcs.push(n);
    }
    W.bodies = H.npcs.slice();
    H.t = 0; H.focusOn = false; H.focusK = 0; H.spin = 0; H.spinV = 0;
    R.env = HOME_ENV;
    H.built = true;
  };
  H.look = function (l) { H.lookNow = l; };
  H.focus = function (on) { H.focusOn = on; if (on) { H.spin = 0; for (const n of H.npcs) npcTarget(n); } };
  H.cheer = function () {
    H.cheerT = 1.6;
    W.confetti(0, 3.2, 0, 36);
    TB.sfx.perfect(2);
  };

  H.update = function (dt) {
    if (!H.built) return;
    H.t += dt;
    const me = H.me;
    me.t = H.t;
    me.emote = H.cheerT > 0 ? 'win' : (Math.sin(H.t * 0.6) > 0.96 ? 'wave' : null);
    if (H.cheerT > 0) H.cheerT -= dt;
    // drag to turn the character; it drifts back to face you
    H.spin += H.spinV * dt;
    H.spinV *= Math.exp(-3 * dt);
    if (!drag) H.spin = U.damp(H.spin, Math.round(H.spin / (Math.PI * 2)) * Math.PI * 2, 1.2, dt);
    me.yaw = H.spin + Math.sin(H.t * 0.5) * 0.18;
    AV.petStep(me, H.lookNow || S().look, dt, { back: -0.3, right: 1.25 });
    // friends wander about
    for (const n of H.npcs) {
      const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz);
      if (d < 0.6) { n.inX = n.inZ = 0; n.wait -= dt; if (n.wait <= 0) npcTarget(n); }
      else { n.inX = dx / d; n.inZ = dz / d; if (Math.random() < dt * 0.25 && n.onGround) { n.jump = true; n.jumpHeld = true; } }
      if (n.y < -20) { n.place(0, 2, -6); }
    }
    const steps = Math.min(6, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < steps; i++) { for (const n of H.npcs) n.step(dt / steps); W.separate(H.npcs); }
    for (const pt of H.portals) {
      if (Math.random() < dt * 7) { const u = (Math.random() - 0.5) * 2 * pt.w; W.burst(pt.x + pt.ux * u, 0.3 + Math.random() * 3.4, pt.z + pt.uz * u, [pt.c, '#ffffff'], 1, 0.5, 1.3, 0.11, -1.4, 0.9); }
    }
    W.fx(dt);
    // camera: in front of the character, gently swaying; closer for the wardrobe
    H.focusK = U.damp(H.focusK, H.focusOn ? 1 : 0, 6, dt);
    const k = H.focusK;
    const port = R.cssH > R.cssW;
    const yaw = Math.PI + Math.sin(H.t * 0.21) * 0.32 * (1 - k);
    // portrait: the wardrobe sheet covers the bottom, so the character goes up; landscape: it sits on the right, so the character goes left
    const dist = U.lerp(port ? 10.5 : 8.8, port ? 9 : 7.4, k);
    const ty = U.lerp(port ? 1.1 : 1.5, port ? -0.7 : 1.6, k);
    const tx = port ? 0 : U.lerp(0, -4.4, k);
    const pitch = U.lerp(0.2, 0.08, k);
    R.target[0] = tx; R.target[1] = ty; R.target[2] = 0;
    R.eye[0] = tx + Math.sin(yaw) * Math.cos(pitch) * dist; R.eye[1] = ty + Math.sin(pitch) * dist + 0.6; R.eye[2] = Math.cos(yaw) * Math.cos(pitch) * dist;
    R.shadowAt[0] = 0; R.shadowAt[1] = 0; R.shadowAt[2] = 2;
  };

  H.draw = function (dyn) {
    if (!H.built) return;
    W.draw(dyn);
    AV.draw(dyn, H.me, H.lookNow || S().look);
    AV.drawPet(dyn, H.me, H.lookNow || S().look);
    for (const n of H.npcs) AV.draw(dyn, n, n.look);
    // a trail preview while the character is cheering
    const tr = AV.get('trail', (H.lookNow || S().look).trail);
    if (tr.c && Math.random() < 0.35) W.burst((Math.random() - 0.5) * 1.6, 0.8, (Math.random() - 0.5) * 1.6, tr.c, 1, 1.6, 0.8, 0.12, -2, 0.5);
  };

  // drag on the empty scene to turn the character
  let drag = null;
  const cv = document.getElementById('gl');
  cv.addEventListener('pointerdown', (e) => { if (TB.G.m) return; drag = { x: e.clientX, t: performance.now() }; H.spinV = 0; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || TB.G.m) return;
    const dx = e.clientX - drag.x, now = performance.now();
    H.spin += dx * 0.012;
    H.spinV = (dx * 0.012) / Math.max(0.008, (now - drag.t) / 1000);
    drag.x = e.clientX; drag.t = now;
  });
  const up = () => { drag = null; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
})();
