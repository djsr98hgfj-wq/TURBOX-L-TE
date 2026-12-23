/* Blok Ustası — 8x8 block puzzle: drag pieces in, fill rows or columns to clear them, chain combos */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const N = 8;
  const COLORS = ['#ffd23f', '#ff5b3a', '#19d3a2', '#59c8ff', '#ff7ac6', '#8b6bff', '#ff9a3c'];
  const SHAPES = [
    { c: [[0, 0]], w: 2 },
    { c: [[0, 0], [1, 0]], w: 4 }, { c: [[0, 0], [0, 1]], w: 4 },
    { c: [[0, 0], [1, 0], [2, 0]], w: 5 }, { c: [[0, 0], [0, 1], [0, 2]], w: 5 },
    { c: [[0, 0], [1, 0], [2, 0], [3, 0]], w: 4 }, { c: [[0, 0], [0, 1], [0, 2], [0, 3]], w: 4 },
    { c: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], w: 2 }, { c: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], w: 2 },
    { c: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 6 },
    { c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], w: 2 },
    { c: [[0, 0], [1, 0], [0, 1]], w: 3 }, { c: [[0, 0], [1, 0], [1, 1]], w: 3 }, { c: [[0, 0], [0, 1], [1, 1]], w: 3 }, { c: [[1, 0], [0, 1], [1, 1]], w: 3 },
    { c: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], w: 1.5 }, { c: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], w: 1.5 }, { c: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], w: 1.5 }, { c: [[2, 0], [2, 1], [0, 2], [1, 2], [2, 2]], w: 1.5 },
    { c: [[0, 0], [1, 0], [2, 0], [1, 1]], w: 2.5 }, { c: [[1, 0], [0, 1], [1, 1], [2, 1]], w: 2.5 }, { c: [[0, 0], [0, 1], [0, 2], [1, 1]], w: 2.5 }, { c: [[1, 0], [1, 1], [1, 2], [0, 1]], w: 2.5 },
    { c: [[1, 0], [2, 0], [0, 1], [1, 1]], w: 2 }, { c: [[0, 0], [1, 0], [1, 1], [2, 1]], w: 2 }, { c: [[0, 0], [0, 1], [1, 1], [1, 2]], w: 2 }, { c: [[1, 0], [1, 1], [0, 1], [0, 2]], w: 2 },
    { c: [[0, 0], [0, 1], [0, 2], [1, 2]], w: 2.5 }, { c: [[1, 0], [1, 1], [1, 2], [0, 2]], w: 2.5 }, { c: [[0, 0], [1, 0], [2, 0], [0, 1]], w: 2.5 }, { c: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 2.5 },
  ];
  SHAPES.forEach((s, i) => { s.gw = Math.max(...s.c.map((p) => p[0])) + 1; s.gh = Math.max(...s.c.map((p) => p[1])) + 1; s.col = COLORS[i % COLORS.length]; });
  const PRAISE = ['', 'GÜZEL!', 'SÜPER!', 'HARİKA!', 'MUHTEŞEM!', 'İNANILMAZ!'];

  function block(ctx, x, y, s, col, a) {
    if (a != null) ctx.globalAlpha = a;
    const r = s * 0.2;
    D.box(ctx, x + 1, y + 1, s - 2, s - 2, r, col, Math.max(1.5, s * 0.07));
    ctx.fillStyle = U.shade(col, 0.35);
    U.rr(ctx, x + s * 0.16, y + s * 0.13, s * 0.68, s * 0.2, s * 0.1); ctx.fill();
    ctx.fillStyle = U.shade(col, -0.18);
    U.rr(ctx, x + s * 0.16, y + s * 0.7, s * 0.68, s * 0.14, s * 0.07); ctx.fill();
    if (a != null) ctx.globalAlpha = 1;
  }

  class Blocks {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.grid = [];
      for (let y = 0; y < N; y++) { this.grid.push([]); for (let x = 0; x < N; x++) this.grid[y].push(null); }
      const seed = [[0, 7], [1, 7], [2, 7], [4, 7], [5, 7], [6, 7], [0, 6], [1, 6], [6, 6], [7, 6], [7, 5], [3, 5]];
      seed.forEach(([x, y], i) => { this.grid[y][x] = { c: COLORS[i % COLORS.length], t: -9 }; });
      this.tray = [null, null, null];
      this.trayPos = [{}, {}, {}];
      this.drag = null; this.score = 0; this.streak = 0; this.t = 0; this.ending = 0; this.clears = []; this.banner = null;
      this.refill(true);
    }
    resize(W, H) {
      const top = 108, bottom = H - 14, avail = bottom - top;
      this.cell = Math.floor(Math.min(42, (avail - 150) / 8));
      this.B = this.cell * 8;
      this.bx = Math.round((360 - this.B) / 2);
      const spare = avail - this.B - 150;
      this.by = Math.round(top + Math.max(0, spare * 0.3));
      this.trayY = this.by + this.B + 18;
      this.trayH = Math.min(160, bottom - this.trayY);
      this.ts = Math.min(0.6, 100 / (5 * this.cell), (this.trayH - 16) / (5 * this.cell));
    }
    weighted() {
      const fill = this.fillRatio();
      const list = SHAPES.map((s) => (fill > 0.55 && s.c.length >= 5 ? s.w * 0.4 : s.w));
      let r = Math.random() * list.reduce((a, b) => a + b, 0);
      for (let i = 0; i < SHAPES.length; i++) { r -= list[i]; if (r < 0) return SHAPES[i]; }
      return SHAPES[0];
    }
    fillRatio() { let n = 0; for (const row of this.grid) for (const c of row) if (c) n++; return n / 64; }
    refill(force) {
      if (!force && this.tray.some((p) => p)) return;
      for (let tries = 0; tries < 30; tries++) {
        const set = [this.weighted(), this.weighted(), this.weighted()];
        if (set.some((s) => this.fitsAnywhere(s)) || tries === 29) { this.tray = set; break; }
      }
      this.trayIn = 0;
    }
    fits(s, gx, gy) {
      for (const [x, y] of s.c) { const X = gx + x, Y = gy + y; if (X < 0 || Y < 0 || X >= N || Y >= N || this.grid[Y][X]) return false; }
      return true;
    }
    fitsAnywhere(s) { for (let y = 0; y <= N - s.gh; y++) for (let x = 0; x <= N - s.gw; x++) if (this.fits(s, x, y)) return true; return false; }
    slotCenter(i) { return { x: 60 + i * 120, y: this.trayY + this.trayH / 2 }; }
    snap() {
      const d = this.drag;
      if (!d) return null;
      const s = this.tray[d.i];
      const tlx = d.x - (s.gw * this.cell) / 2, tly = d.y - (s.gh * this.cell) / 2;
      const gx = Math.round((tlx - this.bx) / this.cell), gy = Math.round((tly - this.by) / this.cell);
      return this.fits(s, gx, gy) ? { gx, gy } : null;
    }
    linesFor(s, gx, gy) {
      const filled = (X, Y) => this.grid[Y][X] || s.c.some(([x, y]) => gx + x === X && gy + y === Y);
      const rows = [], cols = [];
      for (let Y = 0; Y < N; Y++) { let f = true; for (let X = 0; X < N; X++) if (!filled(X, Y)) { f = false; break; } if (f) rows.push(Y); }
      for (let X = 0; X < N; X++) { let f = true; for (let Y = 0; Y < N; Y++) if (!filled(X, Y)) { f = false; break; } if (f) cols.push(X); }
      return { rows, cols };
    }
    down(x, y) {
      if (this.ending) return;
      if (y < this.trayY - 10) return;
      const i = U.clamp(Math.floor(x / 120), 0, 2);
      if (!this.tray[i]) return;
      this.drag = { i, x, y: y - this.cell * 2.2, fx: x, fy: y };
      this.api.sfx.pop(1.2); this.api.vib(8);
    }
    move(x, y) { if (this.drag) { this.drag.x = x; this.drag.y = y - this.cell * 2.2; } }
    up() {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      const sn = this.snapFor(d);
      if (!sn) { this.api.sfx.bonk(); return; }
      this.place(d.i, sn.gx, sn.gy);
    }
    snapFor(d) { const keep = this.drag; this.drag = d; const r = this.snap(); this.drag = keep; return r; }
    place(i, gx, gy) {
      const api = this.api, s = this.tray[i];
      this.tray[i] = null;
      for (const [x, y] of s.c) this.grid[gy + y][gx + x] = { c: s.col, t: this.t };
      let pts = s.c.length;
      api.sfx.place(); api.vib(10);
      const { rows, cols } = this.linesFor({ c: [] }, 0, 0);
      const L = rows.length + cols.length;
      if (L) {
        this.streak++;
        const gain = 10 * L * L + (this.streak - 1) * 10 * L;
        pts += gain;
        const cells = new Map();
        rows.forEach((Y) => { for (let X = 0; X < N; X++) cells.set(X + ',' + Y, [X, Y]); });
        cols.forEach((X) => { for (let Y = 0; Y < N; Y++) cells.set(X + ',' + Y, [X, Y]); });
        let k = 0;
        for (const [X, Y] of cells.values()) {
          const g = this.grid[Y][X];
          if (!g) continue;
          const cx = this.bx + X * this.cell + this.cell / 2, cy = this.by + Y * this.cell + this.cell / 2;
          this.clears.push({ x: cx, y: cy, c: g.c, t: -k * 0.012 });
          if (k % 2 === 0) this.fx.burst(cx, cy, [g.c, '#fff'], 4, 160, 0.5, 5, 200, 's');
          this.grid[Y][X] = null; k++;
        }
        const mx = this.bx + (gx + s.gw / 2) * this.cell, my = this.by + (gy + s.gh / 2) * this.cell;
        this.fx.text(mx, my - 10, '+' + gain, '#fff', 26);
        this.banner = { s: PRAISE[Math.min(L, 5)] || 'SÜPER!', sub: this.streak > 1 ? 'Kombo x' + this.streak : '', t: 0 };
        api.sfx.clear(L); api.shake(3 + L * 2); api.vib(20 + L * 15);
        api.event('lines', L);
        if (L >= 2) api.event('multi');
        if (this.streak >= 3) api.event('combo3');
        if (this.fillRatio() === 0) { pts += 300; this.banner = { s: 'TERTEMİZ!', sub: '+300', t: 0 }; this.fx.confetti(180, this.by + this.B / 2, 50, 420); api.sfx.record(); }
      } else this.streak = 0;
      this.score += pts;
      api.setScore(this.score);
      this.refill(false);
      if (!this.tray.some((p) => p && this.fitsAnywhere(p))) { this.ending = 1.1; this.banner = { s: 'YER KALMADI', sub: '', t: 0 }; api.sfx.error(); }
    }
    key() {}
    revive() {
      const rowsBy = [];
      for (let y = 0; y < N; y++) rowsBy.push([this.grid[y].filter(Boolean).length, y]);
      rowsBy.sort((a, b) => b[0] - a[0]);
      for (const [, y] of rowsBy.slice(0, 3)) for (let x = 0; x < N; x++) {
        const g = this.grid[y][x];
        if (g) { this.clears.push({ x: this.bx + x * this.cell + this.cell / 2, y: this.by + y * this.cell + this.cell / 2, c: g.c, t: -x * 0.02 }); this.grid[y][x] = null; }
      }
      this.tray = [SHAPES[0], SHAPES[1], SHAPES[9]];
      if (!this.tray.some((p) => this.fitsAnywhere(p))) this.tray = [SHAPES[0], SHAPES[0], SHAPES[0]];
      this.ending = 0; this.banner = null; this.trayIn = 0;
    }
    update(dt) {
      this.t += dt;
      this.trayIn = Math.min(1, (this.trayIn || 0) + dt * 4);
      for (let i = this.clears.length - 1; i >= 0; i--) { this.clears[i].t += dt; if (this.clears[i].t > 0.45) this.clears.splice(i, 1); }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.3 && !this.ending) this.banner = null; }
      if (this.ending) { this.ending -= dt; if (this.ending <= 0) { this.ending = 0; this.api.over(); } }
      this.fx.update(dt);
    }
    after(dt) { this.t += dt; for (let i = this.clears.length - 1; i >= 0; i--) { this.clears[i].t += dt; if (this.clears[i].t > 0.45) this.clears.splice(i, 1); } this.fx.update(dt); }
    idle(dt) { this.t += dt; this.trayIn = Math.min(1, (this.trayIn || 0) + dt * 4); }
    draw(ctx) {
      const api = this.api, H = api.H, c = this.cell, t = this.t;
      ctx.fillStyle = '#2347ff'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      for (let y = 10; y < H; y += 22) for (let x = 10 + ((y / 22) % 2) * 11; x < 360; x += 22) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); }
      D.box(ctx, this.bx - 9, this.by - 9 + 6, this.B + 18, this.B + 18, 18, INK, 0);
      D.box(ctx, this.bx - 9, this.by - 9, this.B + 18, this.B + 18, 18, '#1b1850', 3);
      const sn = this.drag ? this.snap() : null;
      const hl = sn ? this.linesFor(this.tray[this.drag.i], sn.gx, sn.gy) : { rows: [], cols: [] };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = this.bx + x * c, py = this.by + y * c;
        const g = this.grid[y][x];
        const lit = hl.rows.includes(y) || hl.cols.includes(x);
        if (!g) { ctx.fillStyle = lit ? 'rgba(255,210,63,.35)' : '#29266b'; U.rr(ctx, px + 2, py + 2, c - 4, c - 4, c * 0.18); ctx.fill(); continue; }
        const age = t - g.t;
        const sc = age < 0.25 ? 0.75 + 0.25 * U.easeOutBack(age / 0.25) : 1;
        ctx.save(); ctx.translate(px + c / 2, py + c / 2); ctx.scale(sc, sc);
        block(ctx, -c / 2, -c / 2, c, lit ? U.shade(g.c, 0.3) : g.c);
        ctx.restore();
      }
      if (sn) {
        const s = this.tray[this.drag.i];
        for (const [x, y] of s.c) block(ctx, this.bx + (sn.gx + x) * c, this.by + (sn.gy + y) * c, c, s.col, 0.45);
      }
      for (const cl of this.clears) {
        if (cl.t < 0) { block(ctx, cl.x - c / 2, cl.y - c / 2, c, '#fff'); continue; }
        const k = cl.t / 0.45, sc = 1 - k;
        ctx.save(); ctx.translate(cl.x, cl.y); ctx.rotate(k * 1.5); ctx.scale(sc, sc);
        block(ctx, -c / 2, -c / 2, c, k < 0.2 ? '#fff' : cl.c);
        ctx.restore();
      }
      const tin = U.easeOutBack(Math.min(1, this.trayIn || 0));
      for (let i = 0; i < 3; i++) {
        const s = this.tray[i];
        const sc = this.slotCenter(i);
        if (!s || (this.drag && this.drag.i === i)) continue;
        const fits = this.fitsAnywhere(s);
        const k = this.ts * tin, bw = s.gw * c * k, bh = s.gh * c * k;
        for (const [x, y] of s.c) block(ctx, sc.x - bw / 2 + x * c * k, sc.y - bh / 2 + y * c * k, c * k, fits ? s.col : '#8a87b3');
      }
      if (this.drag) {
        const s = this.tray[this.drag.i];
        const bw = s.gw * c, bh = s.gh * c;
        ctx.globalAlpha = 0.25; ctx.fillStyle = INK;
        for (const [x, y] of s.c) { U.rr(ctx, this.drag.x - bw / 2 + x * c + 6, this.drag.y - bh / 2 + y * c + 10, c, c, c * 0.2); ctx.fill(); }
        ctx.globalAlpha = 1;
        for (const [x, y] of s.c) block(ctx, this.drag.x - bw / 2 + x * c, this.drag.y - bh / 2 + y * c, c, s.col);
      }
      this.fx.draw(ctx);
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.2), fade = b.t > 1.0 && !this.ending ? Math.max(0, 1 - (b.t - 1.0) / 0.3) : 1;
        ctx.globalAlpha = fade;
        ctx.save(); ctx.translate(180, this.by + this.B * 0.42); ctx.scale(U.easeOutBack(k), U.easeOutBack(k)); ctx.rotate(-0.05);
        D.text(ctx, b.s, 0, 0, 44, '#ffd23f', { lw: 10 });
        if (b.sub) D.text(ctx, b.sub, 0, 44, 26, '#fff', { lw: 7 });
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'blocks', name: 'Blok Ustası', tag: 'Bulmaca', short: 'Satırları patlat', color: '#ffd23f',
    desc: 'Parçaları tahtaya sürükle, satır ve sütunları doldurup patlat. Üst üste temizle, kombo katla!',
    how: ['Aşağıdaki parçaları tahtaya sürükle', 'Dolu satır ve sütunlar patlar', 'Arka arkaya patlatırsan kombo büyür'],
    coinDiv: 15, coinsHud: false,
    ms: [200, 500, 1000],
    mev: [{ e: 'lines', n: [6, 15, 30], t: 'toplam {n} sıra temizle' }, { e: 'multi', n: [1, 3, 6], t: '{n} kez aynı anda 2+ sıra temizle' }, { e: 'combo3', n: [1, 2, 4], t: '{n} kez 3x kombo yap' }],
    ach: { t: 'Blok dehası', n: 2500 },
    create: (api) => new Blocks(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#2347ff'; ctx.fillRect(0, 0, w, h);
      const cs = Math.min(h / 6.2, w / 7.5), n = 5, bw = cs * n, bx = (w - bw) / 2, by = (h - bw) / 2 + cs * 0.1;
      D.box(ctx, bx - cs * 0.25, by - cs * 0.25 + 4, bw + cs * 0.5, bw + cs * 0.5, cs * 0.4, INK, 0);
      D.box(ctx, bx - cs * 0.25, by - cs * 0.25, bw + cs * 0.5, bw + cs * 0.5, cs * 0.4, '#1b1850', 2.5);
      const pat = ['10110', '11010', '01111', '11101', '01110'];
      const phase = Math.floor(t / 1.2) % 3;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const on = pat[y][x] === '1' || (y === 2 && phase > 0);
        if (on) block(ctx, bx + x * cs, by + y * cs, cs, COLORS[(x + y * 2) % COLORS.length]);
        else { ctx.fillStyle = '#29266b'; U.rr(ctx, bx + x * cs + 2, by + y * cs + 2, cs - 4, cs - 4, cs * 0.18); ctx.fill(); }
      }
      if (phase === 2) {
        ctx.globalAlpha = 0.6; ctx.fillStyle = '#fff'; U.rr(ctx, bx, by + 2 * cs, bw, cs, cs * 0.2); ctx.fill(); ctx.globalAlpha = 1;
        D.text(ctx, 'SÜPER!', w / 2, by + 2.5 * cs, cs * 0.75, '#ffd23f', { lw: cs * 0.18 });
      }
      const fy = by + cs * 1.2 + Math.sin(t * 2) * cs * 0.25;
      for (const [x, y] of [[0, 0], [1, 0], [1, 1]]) block(ctx, bx + bw + cs * 0.1 + x * cs * 0.7 - cs * 0.2, fy + y * cs * 0.7 - cs * 1.4, cs * 0.7, '#ff7ac6');
    },
  });
})();
