/* TURBOX LİTE world: colliders + spatial grid, moving platforms, hazards, coins, particles,
   floating name labels, the character controller (Body), the orbit camera and touch/keyboard input. */
(function () {
  'use strict';
  const TB = window.TB, T = TB.T, R = TB.R, U = TB.U;
  const EPS = 1e-4;

  // ---------------------------------------------------------------- world state
  const W = (TB.W = {
    stat: null, cols: [], grid: new Map(), cell: 6, qid: 1,
    movers: [], spinners: [], lasers: [], tiles: [], coins: [], parts: [], labels: [], bodies: [],
    t: 0, killY: -40, on: {}, labelBox: null, extra: [],
  });
  // extra static meshes a world streams in and out by itself (the runner keeps one per chunk of track)
  W.dropExtra = function () { W.extra.forEach((s) => s.dispose()); W.extra = []; };

  W.reset = function () {
    W.occlude = false;
    if (!W.stat) W.stat = new R.Static();
    W.stat.clear();
    W.cols = []; W.grid.clear();
    W.movers = []; W.spinners = []; W.lasers = []; W.tiles = []; W.coins = []; W.parts = []; W.bodies = [];
    W.labels.forEach((l) => l.el.remove());
    W.labels = [];
    W.dropExtra();
    W.t = 0; W.killY = -40; W.on = {};
  };

  // drop the level geometry but keep bodies, particles and the clock (used when an obby streams new stages)
  W.clearLevel = function () {
    W.stat.clear();
    W.dropExtra();
    W.cols = []; W.grid.clear();
    W.movers = []; W.spinners = []; W.lasers = []; W.tiles = []; W.coins = [];
    W.labels.forEach((l) => l.el.remove());
    W.labels = [];
  };

  const gkey = (ix, iz) => (ix + 32768) * 65536 + (iz + 32768);
  function gridAdd(c) {
    const s = W.cell;
    const ix0 = Math.floor(c.x0 / s), ix1 = Math.floor(c.x1 / s), iz0 = Math.floor(c.z0 / s), iz1 = Math.floor(c.z1 / s);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const k = gkey(ix, iz);
      let a = W.grid.get(k);
      if (!a) W.grid.set(k, (a = []));
      a.push(c);
    }
  }

  // A static box that is drawn and collides. o: { k: kind, em, noDraw, noCol, ... } — extra fields stay on the collider.
  // kinds: solid, lava (kills), ice, pad (bounce o.v), conv (o.vx, o.vz), cp (checkpoint), goal
  W.box = function (x0, y0, z0, x1, y1, z1, col, o) {
    o = o || {};
    if (!o.noDraw) W.stat.aabb(x0, y0, z0, x1, y1, z1, col, o.em || 0);
    if (o.noCol) return null;
    const c = Object.assign({ x0, y0, z0, x1, y1, z1, k: 'solid', on: true, q: 0 }, o);
    W.cols.push(c);
    gridAdd(c);
    return c;
  };
  // centered helper: (cx, top y, cz, width, height(down from top), depth)
  // take colliders out again (a streamed level dropping what is behind); rebuilds the grid
  W.removeCols = function (pred) {
    W.cols = W.cols.filter((c) => !pred(c));
    W.grid.clear();
    for (const c of W.cols) gridAdd(c);
  };
  W.plat = function (cx, top, cz, w, h, d, col, o) { return W.box(cx - w / 2, top - h, cz - d / 2, cx + w / 2, top, cz + d / 2, col, o); };
  W.deco = function (Tm, hx, hy, hz, col, em) { W.stat.box(Tm, hx, hy, hz, col, em || 0); };
  W.decoAABB = function (x0, y0, z0, x1, y1, z1, col, em) { W.stat.aabb(x0, y0, z0, x1, y1, z1, col, em || 0); };

  // Iterate colliders that overlap the box (static via grid, plus movers and tiles).
  W.query = function (x0, y0, z0, x1, y1, z1, fn) {
    const id = ++W.qid, s = W.cell;
    const ix0 = Math.floor(x0 / s), ix1 = Math.floor(x1 / s), iz0 = Math.floor(z0 / s), iz1 = Math.floor(z1 / s);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const a = W.grid.get(gkey(ix, iz));
      if (!a) continue;
      for (let i = 0; i < a.length; i++) {
        const c = a[i];
        if (c.q === id) continue;
        c.q = id;
        if (c.on && c.x0 < x1 - EPS && c.x1 > x0 + EPS && c.y0 < y1 - EPS && c.y1 > y0 + EPS && c.z0 < z1 - EPS && c.z1 > z0 + EPS) {
          if (fn(c) === false) return;
        }
      }
    }
    const dl = W.movers;
    for (let i = 0; i < dl.length; i++) {
      const c = dl[i];
      if (c.on && c.x0 < x1 - EPS && c.x1 > x0 + EPS && c.y0 < y1 - EPS && c.y1 > y0 + EPS && c.z0 < z1 - EPS && c.z1 > z0 + EPS) { if (fn(c) === false) return; }
    }
    const tl = W.tiles;
    for (let i = 0; i < tl.length; i++) {
      const c = tl[i];
      if (c.on && c.x0 < x1 - EPS && c.x1 > x0 + EPS && c.y0 < y1 - EPS && c.y1 > y0 + EPS && c.z0 < z1 - EPS && c.z1 > z0 + EPS) { if (fn(c) === false) return; }
    }
  };
  const SOLIDISH = { solid: 1, lava: 1, ice: 1, pad: 1, conv: 1, cp: 1, goal: 1, fall: 1, tile: 1 };
  W.blocked = function (x0, y0, z0, x1, y1, z1) {
    let hit = false;
    W.query(x0, y0, z0, x1, y1, z1, (c) => { if (SOLIDISH[c.k]) { hit = true; return false; } });
    return hit;
  };

  // ---------------------------------------------------------------- moving platforms
  // m: { w, h, d, col, path(t) -> [x, y(top), z], k?, em? }
  W.mover = function (m) {
    const p = m.path(W.t);
    const c = Object.assign({ k: 'solid', on: true, dx: 0, dy: 0, dz: 0, mover: true }, m);
    c.cx = p[0]; c.top = p[1]; c.cz = p[2];
    setMoverBox(c);
    W.movers.push(c);
    return c;
  };
  function setMoverBox(c) {
    c.x0 = c.cx - c.w / 2; c.x1 = c.cx + c.w / 2; c.y0 = c.top - c.h; c.y1 = c.top; c.z0 = c.cz - c.d / 2; c.z1 = c.cz + c.d / 2;
  }
  // Rotating bar hazards: { x, y (bar center height), z, len, th, hy, w (rad/s), a0, arms:1|2, col }
  W.spinner = function (s) { const o = Object.assign({ a: s.a0 || 0, arms: 2, th: 0.28, hy: 0.28 }, s); W.spinners.push(o); return o; };
  // Laser gates: AABB that kills while on. { x0..z1, period, onFor, offset, col }
  W.laser = function (l) { const o = Object.assign({ on: false, warn: false }, l); W.lasers.push(o); return o; };
  // Falling tiles: drawn dynamically, drop shortly after someone stands on them, come back later
  W.tile = function (x0, y0, z0, x1, y1, z1, col, o) {
    const c = Object.assign({ x0, y0, z0, x1, y1, z1, k: 'fall', on: true, st: 0, tm: 0, col: TB.col(col), oy: 0, by0: y0, by1: y1 }, o || {});
    W.tiles.push(c);
    return c;
  };
  W.coin = function (x, y, z, o) { const c = Object.assign({ x, y, z, taken: false, sp: Math.random() * 6 }, o || {}); W.coins.push(c); return c; };

  // physics-side objects, called once per fixed step
  W.step = function (dt) {
    W.t += dt;
    const t = W.t;
    for (const m of W.movers) {
      const p = m.path(t);
      m.dx = p[0] - m.cx; m.dy = p[1] - m.top; m.dz = p[2] - m.cz;
      m.cx = p[0]; m.top = p[1]; m.cz = p[2];
      setMoverBox(m);
      // blinking platforms: { per, on, off } — there for `on` seconds of every `per`, flickering just before they go
      if (m.blink) {
        const b = m.blink, ph = (((t + b.off) % b.per) + b.per) % b.per;
        const fl = b.fl === undefined ? 0.65 : b.fl;
        m.on = ph < b.on; m.hide = !m.on; m.warn = m.on && fl > 0 && ph > b.on - fl;
      }
    }
    for (const s of W.spinners) s.a += s.w * dt;
    for (const l of W.lasers) {
      const ph = ((t + l.offset) % l.period + l.period) % l.period;
      l.on = ph < l.onFor;
      l.warn = !l.on && ph > l.period - 0.45;
    }
    for (const c of W.tiles) {
      if (c.st === 1) { c.tm -= dt; if (c.tm <= 0) { c.st = 2; c.tm = c.back || 3; c.on = false; c.vy = 0; } }
      else if (c.st === 2) {
        c.vy -= 30 * dt; c.oy += c.vy * dt; c.tm -= dt;
        if (c.tm <= 0 && c.back !== 0) {
          const bx = c, clear = !W.bodies.some((b) => b.alive && b.x + b.r > bx.x0 && b.x - b.r < bx.x1 && b.z + b.r > bx.z0 && b.z - b.r < bx.z1 && b.y < bx.by1 + 0.3 && b.y + b.h > bx.by0);
          if (clear) { c.st = 0; c.on = true; c.oy = 0; }
        }
      }
    }
  };
  // visual-only updates, once per frame
  W.fx = function (dt) {
    for (const c of W.coins) c.sp += dt * 3;
    updateParts(dt);
  };

  // does the segment a->b pass through the box (grown by g)? slab test, no allocation
  function segBox(ax, ay, az, bx, by, bz, m, g) {
    let t0 = 0, t1 = 1;
    const d0 = bx - ax, d1 = by - ay, d2 = bz - az;
    if (Math.abs(d0) < 1e-9) { if (ax < m.x0 - g || ax > m.x1 + g) return false; }
    else { let u = (m.x0 - g - ax) / d0, v = (m.x1 + g - ax) / d0; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    if (Math.abs(d1) < 1e-9) { if (ay < m.y0 - g || ay > m.y1 + g) return false; }
    else { let u = (m.y0 - g - ay) / d1, v = (m.y1 + g - ay) / d1; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    if (Math.abs(d2) < 1e-9) { if (az < m.z0 - g || az > m.z1 + g) return false; }
    else { let u = (m.z0 - g - az) / d2, v = (m.z1 + g - az) / d2; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    return true;
  }
  W.draw = function (dyn) {
    const t = W.t, e = TB.R.eye;
    // in a world, a moving block between the camera and the player is left out so it never hides the view;
    // the test stops a little short of the player, so what is right around you always shows
    let occ = false, ex = e[0], ey = e[1], ez = e[2], px = 0, py = 0, pz = 0;
    if (W.occlude) {
      const C = TB.Cam, vx = ex - C.tx, vy = ey - C.ty, vz = ez - C.tz, L = Math.hypot(vx, vy, vz);
      if (L > 1.8) { const k = 1.2 / L; px = C.tx + vx * k; py = C.ty + vy * k; pz = C.tz + vz * k; occ = true; }
    }
    for (const m of W.movers) {
      if (occ ? segBox(ex, ey, ez, px, py, pz, m, 0.35) : ex > m.x0 - 0.5 && ex < m.x1 + 0.5 && ey > m.y0 - 0.5 && ey < m.y1 + 0.5 && ez > m.z0 - 0.5 && ez < m.z1 + 0.5) continue;
      if (m.hide) {
        // a faint outline where a blinking platform will come back
        if (m.blink && m.k !== 'kill') dyn.aabb(m.x0 + 0.1, m.y1 - 0.04, m.z0 + 0.1, m.x1 - 0.1, m.y1 - 0.02, m.z1 - 0.1, m.col, 0.15);
        continue;
      }
      if (m.warn && Math.floor(t * 12) % 2) continue;
      dyn.aabb(m.x0, m.y0, m.z0, m.x1, m.y1, m.z1, m.col, m.em || 0);
      if (m.k === 'solid' && m.h > 0.4) dyn.aabb(m.x0 + 0.12, m.y1 - 0.06, m.z0 + 0.12, m.x1 - 0.12, m.y1 + 0.02, m.z1 - 0.12, TB.shadeC(m.col, 0.25), 0);
    }
    for (const s of W.spinners) {
      for (let k = 0; k < s.arms; k++) {
        const a = s.a + (k * Math.PI * 2) / s.arms;
        const Tm = T.yaw(a, s.x, s.y, s.z);
        dyn.box(T.at(Tm, s.len / 2, 0, 0), s.len / 2, s.hy, s.th, s.col, 0.55);
      }
      if (!s.hub) dyn.box(T.yaw(s.a, s.x, s.y, s.z), 0.4, s.hy + 0.2, 0.4, '#2b2560', 0);
    }
    for (const l of W.lasers) {
      if (l.on) dyn.aabb(l.x0, l.y0, l.z0, l.x1, l.y1, l.z1, l.col || '#ff2d55', 1);
      else if (l.warn && Math.floor(t * 14) % 2) {
        const cx = (l.x0 + l.x1) / 2, cy = (l.y0 + l.y1) / 2, cz = (l.z0 + l.z1) / 2;
        dyn.aabb(cx - (l.x1 - l.x0) * 0.5, cy - 0.04, cz - (l.z1 - l.z0) * 0.5, cx + (l.x1 - l.x0) * 0.5, cy + 0.04, cz + (l.z1 - l.z0) * 0.5, '#ff8fa6', 1);
      }
    }
    for (const c of W.tiles) {
      if (c.st === 2 && c.oy < -40) continue;
      let ox = 0, oz = 0;
      if (c.st === 1) { ox = Math.sin(t * 60) * 0.05; oz = Math.cos(t * 53) * 0.05; }
      const col = c.st === 1 ? TB.mix(c.col, '#ffffff', 0.25 + 0.25 * Math.sin(t * 30)) : c.col;
      dyn.aabb(c.x0 + ox, c.by0 + c.oy, c.z0 + oz, c.x1 + ox, c.by1 + c.oy, c.z1 + oz, col, c.em || 0);
    }
    for (const c of W.coins) {
      if (c.taken) continue;
      const Tm = T.yaw(c.sp, c.x, c.y + Math.sin(c.sp * 0.8) * 0.12, c.z);
      const k = c.big ? 1.35 : 1, cc = c.big ? '#ff7ac6' : '#ffc61a';
      dyn.box(Tm, 0.27 * k, 0.27 * k, 0.07, cc, 0.45);
      dyn.box(T.mul(Tm, T.rz(Math.PI / 4)), 0.27 * k, 0.27 * k, 0.065, cc, 0.45);
      dyn.box(Tm, 0.12 * k, 0.12 * k, 0.09, c.big ? '#ffe0f2' : '#fff1a8', 0.7);
    }
    drawParts(dyn);
  };

  // ---------------------------------------------------------------- particles (little cubes)
  W.burst = function (x, y, z, col, n, spd, life, size, grav, em) {
    const cols = Array.isArray(col) && typeof col[0] === 'string' ? col : [col];
    for (let i = 0; i < n; i++) {
      if (W.parts.length > 420) W.parts.shift();
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.2, v = spd * (0.4 + Math.random() * 0.8);
      W.parts.push({
        x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + spd * 0.4, vz: Math.sin(a) * Math.cos(e) * v,
        life: life * (0.6 + Math.random() * 0.6), max: 0, s: size * (0.6 + Math.random() * 0.7), col: cols[i % cols.length],
        g: grav == null ? 20 : grav, r: Math.random() * 6, rs: (Math.random() - 0.5) * 14, em: em || 0,
      });
      W.parts[W.parts.length - 1].max = W.parts[W.parts.length - 1].life;
    }
  };
  W.confetti = function (x, y, z, n) { W.burst(x, y, z, ['#ffd23f', '#ff5b3a', '#19d3a2', '#59c8ff', '#ff7ac6', '#ffffff'], n || 40, 9, 1.6, 0.16, 12, 0.3); };
  W.puff = function (x, y, z, col, n) { W.burst(x, y, z, col || '#ffffff', n || 6, 2.4, 0.45, 0.2, -2, 0.2); };
  function updateParts(dt) {
    const P = W.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.r += p.rs * dt;
    }
  }
  function drawParts(dyn) {
    for (const p of W.parts) {
      const k = Math.min(1, p.life / (p.max * 0.5));
      const s = p.s * k;
      if (s < 0.01) continue;
      const Tm = T.mul(T.yaw(p.r, p.x, p.y, p.z), T.rx(p.r * 0.7));
      dyn.box(Tm, s, s, s, p.col, p.em);
    }
  }

  // ---------------------------------------------------------------- floating labels (HTML)
  W.label = function (html, x, y, z, cls) {
    const el = document.createElement('div');
    el.className = 'lbl ' + (cls || '');
    el.innerHTML = html;
    (W.labelBox || document.body).appendChild(el);
    const l = { el, x, y, z, follow: null, show: true, maxD: 70 };
    W.labels.push(l);
    return l;
  };
  W.updateLabels = function () {
    for (const l of W.labels) {
      if (l.follow) { l.x = l.follow.x; l.y = l.follow.y + (l.dy || 2.75); l.z = l.follow.z; }
      const p = l.show ? R.project(l.x, l.y, l.z) : null;
      if (!p || p[2] > l.maxD) { if (l.vis !== false) { l.el.style.display = 'none'; l.vis = false; } continue; }
      if (l.vis === false) { l.el.style.display = ''; l.vis = true; }
      const sc = U.clamp(14 / p[2], 0.45, 1.15);
      l.el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-100%) scale(' + sc.toFixed(3) + ')';
    }
  };

  // ---------------------------------------------------------------- character controller
  class Body {
    constructor(o) {
      o = o || {};
      this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0;
      this.vx = 0; this.vy = 0; this.vz = 0;
      this.r = 0.38; this.h = 2.2;
      this.yaw = o.yaw || 0; this.yawT = this.yaw;
      this.ground = null; this.onGround = false; this.coyote = 0; this.jbuf = 0;
      this.inX = 0; this.inZ = 0; this.jump = false; this.jumpHeld = false;
      this.speed = o.speed || 7.6; this.jumpV = 12.6; this.grav = 34;
      this.alive = true; this.player = !!o.player; this.boost = 0;
      this.phase = 0; this.move = 0; this.airT = 0; this.land = 0; this.t = Math.random() * 10;
      this.look = o.look || null; this.name = o.name || '';
      this.lastGround = null; this.fallFrom = this.y;
    }
    place(x, y, z, yaw) {
      this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0;
      if (yaw !== undefined) { this.yaw = this.yawT = yaw; }
      this.ground = null; this.onGround = false; this.alive = true; this.fallFrom = y; this.boost = 0;
    }
    overlaps(c) {
      return c.x0 < this.x + this.r - EPS && c.x1 > this.x - this.r + EPS && c.z0 < this.z + this.r - EPS && c.z1 > this.z - this.r + EPS && c.y0 < this.y + this.h - EPS && c.y1 > this.y + EPS;
    }
    step(dt) {
      if (!this.alive) return;
      this.t += dt;
      if (this.jump) { this.jbuf = 0.14; this.jump = false; } else if (this.jbuf > 0) this.jbuf -= dt;
      if (this.onGround) this.coyote = 0.11; else if (this.coyote > 0) this.coyote -= dt;

      const g = this.onGround ? this.ground : null;
      if (g && g.mover) { this.x += g.dx; this.y += g.dy; this.z += g.dz; }
      if (g && g.k === 'conv') { this.x += g.vx * dt; this.z += g.vz * dt; }
      const ice = g && g.k === 'ice';
      if (this.boost > 0) { this.boost -= dt; if (this.onGround) this.boost = 0; }
      const acc = this.onGround ? (ice ? 13 : 75) : 32;
      const want = Math.min(1, Math.hypot(this.inX, this.inZ));
      if (this.boost > 0) {
        // thrown by a launch pad: the throw carries you, the stick only nudges it
        const tvx = this.bvx + this.inX * this.speed * 0.22, tvz = this.bvz + this.inZ * this.speed * 0.22;
        const ax = tvx - this.vx, az = tvz - this.vz, al = Math.hypot(ax, az), st = 9 * dt;
        if (al <= st) { this.vx = tvx; this.vz = tvz; } else { this.vx += (ax / al) * st; this.vz += (az / al) * st; }
        this.yawT = Math.atan2(-this.vx, -this.vz);
      } else if (want > 0.05) {
        const tvx = this.inX * this.speed, tvz = this.inZ * this.speed;
        const ax = tvx - this.vx, az = tvz - this.vz, al = Math.hypot(ax, az), st = acc * dt;
        if (al <= st) { this.vx = tvx; this.vz = tvz; } else { this.vx += (ax / al) * st; this.vz += (az / al) * st; }
        this.yawT = Math.atan2(-this.inX, -this.inZ);
      } else {
        const k = Math.exp(-(this.onGround ? (ice ? 0.8 : 16) : 1.5) * dt);
        this.vx *= k; this.vz *= k;
      }
      let dy = this.yawT - this.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      this.yaw += dy * Math.min(1, dt * 14);

      if (this.jbuf > 0 && (this.onGround || this.coyote > 0)) {
        this.vy = this.jumpV; this.jbuf = 0; this.coyote = 0; this.onGround = false; this.ground = null; this.jumping = true;
        if (W.on.jump) W.on.jump(this);
      }
      // releasing the button early cuts a jump short (not a bounce from a pad)
      let gm = 1;
      if (this.vy <= 0) this.jumping = false;
      else if (this.jumping && !this.jumpHeld) gm = 2.3;
      this.vy -= this.grav * gm * dt;
      if (this.vy < -46) this.vy = -46;

      const wasGround = this.onGround;
      this.mvH(0, this.vx * dt);
      this.mvH(2, this.vz * dt);
      this.mvY(this.vy * dt);
      if (!this.alive) return;
      if (this.onGround && !wasGround) {
        const drop = this.fallFrom - this.y;
        this.land = Math.min(1, Math.max(0.25, drop / 6));
        if (W.on.land) W.on.land(this, drop);
      }
      if (this.onGround) this.fallFrom = this.y; else if (this.y > this.fallFrom) this.fallFrom = this.y;
      if (this.land > 0) this.land = Math.max(0, this.land - dt * 5);
      const hs = Math.hypot(this.vx, this.vz);
      this.move = U.damp(this.move, Math.min(1, hs / this.speed), 12, dt);
      this.phase += hs * dt * 1.55;
      this.airT = this.onGround ? 0 : this.airT + dt;
      this.hazards();
    }
    mvH(ax, d) {
      if (!d) return;
      if (ax === 0) this.x += d; else this.z += d;
      const self = this;
      W.query(this.x - this.r, this.y + 0.001, this.z - this.r, this.x + this.r, this.y + this.h, this.z + this.r, (c) => {
        if (!SOLIDISH[c.k] || !self.overlaps(c)) return;
        const rise = c.y1 - self.y;
        if (rise > 0 && rise <= 0.62 && c.k !== 'lava' && (self.onGround || self.vy <= 0) &&
          !W.blocked(self.x - self.r, c.y1 + 0.002, self.z - self.r, self.x + self.r, c.y1 + self.h, self.z + self.r)) {
          self.y = c.y1 + 0.001;
          return;
        }
        if (c.k === 'lava') { self.kill('lava'); return false; }
        if (ax === 0) { self.x = d > 0 ? c.x0 - self.r - 0.0005 : c.x1 + self.r + 0.0005; self.vx = 0; }
        else { self.z = d > 0 ? c.z0 - self.r - 0.0005 : c.z1 + self.r + 0.0005; self.vz = 0; }
      });
    }
    mvY(d) {
      this.y += d;
      const self = this;
      let landed = null;
      W.query(this.x - this.r, this.y, this.z - this.r, this.x + this.r, this.y + this.h, this.z + this.r, (c) => {
        if (!SOLIDISH[c.k] || !self.overlaps(c)) return;
        if (d <= 0) { self.y = c.y1; self.vy = 0; landed = c; }
        else { self.y = c.y0 - self.h - 0.0005; self.vy = Math.min(self.vy, 0); }
      });
      if (landed) {
        this.onGround = true; this.ground = landed;
        if (landed.k === 'lava') { this.kill('lava'); return; }
        if (landed.k === 'pad') {
          this.vy = landed.v || 22; this.onGround = false; this.ground = null; this.jbuf = 0; this.jumping = false;
          if (landed.push) { this.vx = this.bvx = landed.push[0]; this.vz = this.bvz = landed.push[1]; this.boost = 3; }
          if (W.on.pad) W.on.pad(this, landed);
        }
        else if (landed.k === 'fall' && landed.st === 0) { landed.st = 1; landed.tm = landed.delay || 0.45; }
        if (landed.k === 'cp' && W.on.cp) W.on.cp(this, landed);
        if (landed.k === 'goal' && W.on.goal) W.on.goal(this, landed);
      } else { this.onGround = false; this.ground = null; }
    }
    hazards() {
      if (this.y < W.killY) { this.kill('fall'); return; }
      const x = this.x, y = this.y, z = this.z, r = this.r;
      for (const l of W.lasers) {
        if (l.on && l.x0 < x + r && l.x1 > x - r && l.z0 < z + r && l.z1 > z - r && l.y0 < y + this.h && l.y1 > y) { this.kill('laser'); return; }
      }
      for (const s of W.spinners) {
        if (y > s.y + s.hy || y + this.h < s.y - s.hy) continue;
        const rx = x - s.x, rz = z - s.z;
        if (rx * rx + rz * rz > (s.len + 1) * (s.len + 1)) continue;
        for (let k = 0; k < s.arms; k++) {
          const a = s.a + (k * Math.PI * 2) / s.arms, ca = Math.cos(a), sa = Math.sin(a);
          // bar local frame: x along (ca, -sa), z along (sa, ca)
          const lx = rx * ca - rz * sa, lz = rx * sa + rz * ca;
          if (lx > (s.hub || 0) && lx < s.len + r && Math.abs(lz) < s.th + r) { this.kill('spin'); return; }
        }
      }
      for (const m of W.movers) {
        if (m.k === 'kill' && m.on && this.overlaps(m)) { this.kill(m.why || 'crush'); return; }
      }
      if (this.noCoins) return;
      for (const c of W.coins) {
        if (c.taken) continue;
        const dx = c.x - x, dy = c.y - (y + 1.1), dz = c.z - z;
        if (dx * dx + dz * dz < 1.3 && dy * dy < 1.8) { c.taken = true; if (W.on.coin) W.on.coin(this, c); }
      }
    }
    kill(why) {
      if (!this.alive) return;
      this.alive = false;
      if (W.on.kill) W.on.kill(this, why);
    }
  }
  W.Body = Body;

  // keep bodies from walking through each other (circle push in the ground plane)
  W.separate = function (list) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive || Math.abs(a.y - b.y) > 1.8) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, rr = a.r + b.r;
        if (d2 >= rr * rr || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), push = (rr - d) / 2, nx = dx / d, nz = dz / d;
        a.mvH(0, -nx * push); a.mvH(2, -nz * push);
        b.mvH(0, nx * push); b.mvH(2, nz * push);
      }
    }
  };

  // blob shadow height under a point (top of the highest solid below)
  W.groundBelow = function (x, y, z, r) {
    let best = -Infinity;
    W.query(x - r, y - 30, z - r, x + r, y + 0.2, z + r, (c) => { if (SOLIDISH[c.k] && c.y1 <= y + 0.15 && c.y1 > best) best = c.y1; });
    return best;
  };

  // ---------------------------------------------------------------- orbit camera
  const Cam = (TB.Cam = {
    yaw: 0, pitch: 0.38, dist: 10, want: 10, tx: 0, ty: 0, tz: 0, minP: -0.2, maxP: 1.25, minD: 4.5, maxD: 17,
    shake: 0, collide: true,
    snap(b) { this.tx = b.x; this.ty = b.y + 1.7; this.tz = b.z; },
    rotate(dx, dy) { this.yaw -= dx; this.pitch = U.clamp(this.pitch + dy, this.minP, this.maxP); },
    update(b, dt) {
      this.tx = U.damp(this.tx, b.x, 16, dt);
      this.tz = U.damp(this.tz, b.z, 16, dt);
      this.ty = U.damp(this.ty, b.y + 1.7, b.onGround ? 10 : 5, dt);
      this.dist = U.damp(this.dist, this.want, 8, dt);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const dx = Math.sin(this.yaw) * cp, dy = sp, dz = Math.cos(this.yaw) * cp;
      let d = this.dist;
      if (this.collide) d = Math.min(d, rayDist(this.tx, this.ty, this.tz, dx, dy, dz, d));
      let sx = 0, sy = 0;
      if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; }
      R.eye[0] = this.tx + dx * d + sx; R.eye[1] = this.ty + dy * d + sy; R.eye[2] = this.tz + dz * d;
      R.target[0] = this.tx; R.target[1] = this.ty; R.target[2] = this.tz;
      R.shadowAt[0] = b.x; R.shadowAt[1] = b.y; R.shadowAt[2] = b.z;
    },
  });
  // distance along a ray before it enters a solid (camera pull-in), slab test against the grid's boxes
  function rayDist(ox, oy, oz, dx, dy, dz, maxD) {
    let best = maxD;
    const ex = ox + dx * maxD, ey = oy + dy * maxD, ez = oz + dz * maxD;
    W.query(Math.min(ox, ex) - 0.3, Math.min(oy, ey) - 0.3, Math.min(oz, ez) - 0.3, Math.max(ox, ex) + 0.3, Math.max(oy, ey) + 0.3, Math.max(oz, ez) + 0.3, (c) => {
      if (c.mover || c.k === 'fall' || c.k === 'tile' || c.noCam) return;
      let t0 = 0, t1 = best;
      const o = [ox, oy, oz], dd = [dx, dy, dz], lo = [c.x0 - 0.25, c.y0 - 0.25, c.z0 - 0.25], hi = [c.x1 + 0.25, c.y1 + 0.25, c.z1 + 0.25];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(dd[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) return; continue; }
        let a = (lo[i] - o[i]) / dd[i], b2 = (hi[i] - o[i]) / dd[i];
        if (a > b2) { const s = a; a = b2; b2 = s; }
        t0 = Math.max(t0, a); t1 = Math.min(t1, b2);
        if (t0 > t1) return;
      }
      if (t0 > 0.6 && t0 < best) best = t0;
    });
    return Math.max(2.2, best);
  }

  // ---------------------------------------------------------------- input: joystick left, camera drag right, jump button
  const IN = (TB.IN = { jx: 0, jy: 0, jump: false, jumpHeld: false, cdx: 0, cdy: 0, keys: {}, on: false, joy: null, cam: null, pinch: null });
  IN.attach = function (zone, jumpBtn, joyBase, joyKnob) {
    IN.zone = zone; IN.joyBase = joyBase; IN.joyKnob = joyKnob;
    const RAD = 58;
    const showJoy = (x, y) => {
      joyBase.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      joyBase.classList.add('act');
    };
    zone.addEventListener('pointerdown', (e) => {
      if (!IN.on) return;
      const rect = zone.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (e.pointerType !== 'mouse' && x < rect.width * 0.45 && !IN.joy) {
        IN.joy = { id: e.pointerId, ox: x, oy: y };
        showJoy(x, y);
        joyKnob.style.transform = 'translate(0px,0px)';
      } else if (!IN.cam) {
        IN.cam = { id: e.pointerId, x: e.clientX, y: e.clientY };
      } else if (!IN.pinch && e.pointerType !== 'mouse') {
        IN.pinch = { id: e.pointerId, x: e.clientX, y: e.clientY, d0: Math.hypot(e.clientX - IN.cam.x, e.clientY - IN.cam.y), w0: Cam.want };
      }
      try { zone.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (IN.joy && e.pointerId === IN.joy.id) {
        const rect = zone.getBoundingClientRect();
        let dx = e.clientX - rect.left - IN.joy.ox, dy = e.clientY - rect.top - IN.joy.oy;
        const l = Math.hypot(dx, dy);
        if (l > RAD) {
          // drag the base along so the stick never feels stuck
          const k = (l - RAD) / l;
          IN.joy.ox += dx * k; IN.joy.oy += dy * k;
          showJoy(IN.joy.ox, IN.joy.oy);
          dx *= RAD / l; dy *= RAD / l;
        }
        joyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
        const m = Math.min(1, Math.hypot(dx, dy) / RAD);
        const dead = 0.12;
        const s = m < dead ? 0 : (m - dead) / (1 - dead) / (m || 1);
        IN.jx = dx / RAD * s * (RAD / RAD); IN.jy = -dy / RAD * s;
        const n = Math.hypot(IN.jx, IN.jy); if (n > 1) { IN.jx /= n; IN.jy /= n; }
      } else if (IN.cam && e.pointerId === IN.cam.id) {
        if (IN.pinch) {
          const d = Math.hypot(e.clientX - IN.pinch.x, e.clientY - IN.pinch.y);
          Cam.want = U.clamp(IN.pinch.w0 * IN.pinch.d0 / Math.max(20, d), Cam.minD, Cam.maxD);
        } else { IN.cdx += e.clientX - IN.cam.x; IN.cdy += e.clientY - IN.cam.y; }
        IN.cam.x = e.clientX; IN.cam.y = e.clientY;
      } else if (IN.pinch && e.pointerId === IN.pinch.id) {
        IN.pinch.x = e.clientX; IN.pinch.y = e.clientY;
        const d = Math.hypot(e.clientX - IN.cam.x, e.clientY - IN.cam.y);
        Cam.want = U.clamp(IN.pinch.w0 * IN.pinch.d0 / Math.max(20, d), Cam.minD, Cam.maxD);
      }
    });
    const end = (e) => {
      if (IN.joy && e.pointerId === IN.joy.id) { IN.joy = null; IN.jx = IN.jy = 0; joyBase.classList.remove('act'); joyBase.style.transform = ''; joyKnob.style.transform = ''; }
      if (IN.cam && e.pointerId === IN.cam.id) { IN.cam = null; IN.pinch = null; }
      if (IN.pinch && e.pointerId === IN.pinch.id) IN.pinch = null;
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    zone.addEventListener('lostpointercapture', end);
    zone.addEventListener('wheel', (e) => { if (!IN.on) return; Cam.want = U.clamp(Cam.want + e.deltaY * 0.01, Cam.minD, Cam.maxD); e.preventDefault(); }, { passive: false });
    const jd = (e) => { if (!IN.on) return; IN.jump = true; IN.jumpHeld = true; jumpBtn.classList.add('dn'); try { jumpBtn.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); e.stopPropagation(); };
    const ju = () => { IN.jumpHeld = false; jumpBtn.classList.remove('dn'); };
    jumpBtn.addEventListener('pointerdown', jd);
    jumpBtn.addEventListener('pointerup', ju);
    jumpBtn.addEventListener('pointercancel', ju);
    jumpBtn.addEventListener('lostpointercapture', ju);
    const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    window.addEventListener('keydown', (e) => {
      if (!IN.on) return;
      if (map[e.code]) { IN.keys[map[e.code]] = true; e.preventDefault(); }
      if (e.code === 'Space') { if (!e.repeat) IN.jump = true; IN.jumpHeld = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => {
      if (map[e.code]) IN.keys[map[e.code]] = false;
      if (e.code === 'Space') IN.jumpHeld = false;
    });
    window.addEventListener('blur', () => IN.release());
  };
  IN.release = function () {
    IN.keys = {}; IN.jx = IN.jy = 0; IN.jumpHeld = false; IN.jump = false; IN.joy = null; IN.cam = null; IN.pinch = null; IN.cdx = IN.cdy = 0;
    if (IN.joyBase) { IN.joyBase.classList.remove('act'); IN.joyBase.style.transform = ''; IN.joyKnob.style.transform = ''; }
  };
  // movement wish in world space from stick/keys relative to the camera yaw
  IN.read = function (body, sens) {
    let ix = IN.jx, iy = IN.jy;
    const k = IN.keys;
    if (k.f || k.b || k.l || k.r) {
      ix = (k.r ? 1 : 0) - (k.l ? 1 : 0); iy = (k.f ? 1 : 0) - (k.b ? 1 : 0);
      const n = Math.hypot(ix, iy); if (n > 1) { ix /= n; iy /= n; }
    }
    const s = Math.sin(Cam.yaw), c = Math.cos(Cam.yaw);
    // forward = (-s, -c), right = (c, -s)
    body.inX = ix * c - iy * s;
    body.inZ = -ix * s - iy * c;
    if (IN.jump) { body.jump = true; IN.jump = false; }
    body.jumpHeld = IN.jumpHeld;
    if (IN.cdx || IN.cdy) {
      Cam.rotate(IN.cdx * 0.0065 * sens, IN.cdy * 0.0048 * sens);
      IN.cdx = IN.cdy = 0;
    }
  };
})();
