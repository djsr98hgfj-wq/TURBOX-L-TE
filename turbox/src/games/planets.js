/* Gezegen Birleştir — drop planets into the jar, two of a kind merge into the next size (verlet physics) */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const T = [
    { r: 15, c: '#c9c6e6', n: 'Göktaşı' }, { r: 20, c: '#ff9ccc', n: 'Pembe Ay' }, { r: 26, c: '#ff9a3c', n: 'Turuncu' },
    { r: 32, c: '#59c8ff', n: 'Mavi' }, { r: 39, c: '#19d3a2', n: 'Yeşil' }, { r: 47, c: '#8b6bff', n: 'Mor' },
    { r: 56, c: '#ff5b3a', n: 'Kızıl' }, { r: 65, c: '#ffd23f', n: 'Halkalı' }, { r: 75, c: '#bfe9ff', n: 'Buz devi' },
    { r: 87, c: '#ff7ac6', n: 'Gaz devi' }, { r: 100, c: '#ffb81f', n: 'Güneş' },
  ];
  const PTS = [0, 2, 4, 8, 14, 22, 32, 44, 60, 80, 110];
  const L = 22, R = 338, STEP = 1 / 120;

  function planet(ctx, x, y, r, k, rot, t, blink) {
    const tp = T[k], c = tp.c, lw = Math.max(2, r * 0.07);
    if (k === 10) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6);
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(-r * 0.18, -r * 0.92); ctx.lineTo(0, -r * 1.22); ctx.lineTo(r * 0.18, -r * 0.92); ctx.closePath(); D.fs(ctx, '#ffd23f', lw * 0.8); }
      ctx.restore();
    }
    if (k === 7) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.36, -0.3, Math.PI, Math.PI * 2); ctx.lineWidth = r * 0.22 + lw * 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#ffeaa0'; ctx.stroke(); }
    D.circ(ctx, x, y, r, c, 0);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.translate(x, y); ctx.rotate(rot);
    const dk = U.shade(c, -0.16), lt = U.shade(c, 0.3);
    if (k === 0 || k === 5) { for (const [a, b, s] of [[-0.4, -0.3, 0.22], [0.45, 0.2, 0.17], [-0.1, 0.5, 0.13], [0.3, -0.55, 0.1]]) D.circ(ctx, a * r, b * r, s * r, dk, 0); }
    if (k === 2 || k === 6 || k === 9) { ctx.fillStyle = dk; for (let i = -2; i <= 2; i++) ctx.fillRect(-r, i * r * 0.42 - r * 0.08, r * 2, r * (k === 9 ? 0.2 : 0.14)); if (k === 9) D.ell(ctx, r * 0.35, r * 0.4, r * 0.24, r * 0.13, '#ff4f9a'); }
    if (k === 3 || k === 8) { ctx.fillStyle = lt; for (const [a, b, s] of [[-0.5, 0.3, 0.3], [0.3, -0.4, 0.25], [0.5, 0.45, 0.2]]) { ctx.beginPath(); ctx.ellipse(a * r, b * r, s * r * 1.6, s * r * 0.6, 0, 0, 7); ctx.fill(); } }
    if (k === 4) { ctx.fillStyle = '#12a87f'; for (const [a, b, s] of [[-0.45, -0.2, 0.35], [0.4, 0.35, 0.3], [0.1, -0.6, 0.18]]) { ctx.beginPath(); ctx.ellipse(a * r, b * r, s * r, s * r * 0.7, 0.6, 0, 7); ctx.fill(); } }
    if (k === 1) { ctx.fillStyle = lt; for (const [a, b] of [[-0.5, 0.4], [0.5, -0.3], [0.1, 0.6]]) { ctx.beginPath(); ctx.arc(a * r, b * r, r * 0.12, 0, 7); ctx.fill(); } }
    if (k === 10) { const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r); g.addColorStop(0, '#fff3a8'); g.addColorStop(1, '#ff9a1f'); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.78, Math.PI * 1.08, Math.PI * 1.42); ctx.lineWidth = r * 0.1; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke(); ctx.lineCap = 'butt';
    if (k === 7) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.36, -0.3, 0, Math.PI); ctx.lineWidth = r * 0.22 + lw * 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#ffeaa0'; ctx.stroke(); }
    const er = Math.max(2.2, r * 0.14), ey = y - r * 0.02;
    D.eyes(ctx, x, ey, r * 0.3, er, 0, 0.2, blink);
    ctx.beginPath(); ctx.arc(x, ey + r * 0.2, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = Math.max(1.6, r * 0.065); ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
    if (r > 18) { ctx.fillStyle = 'rgba(255,90,120,.35)'; D.ell(ctx, x - r * 0.5, ey + r * 0.18, r * 0.13, r * 0.08, 'rgba(255,90,120,.4)'); D.ell(ctx, x + r * 0.5, ey + r * 0.18, r * 0.13, r * 0.08, 'rgba(255,90,120,.4)'); }
  }

  class Planets {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.bodies = [];
      this.aimX = 180; this.cur = this.rollTier(true); this.next = this.rollTier(true); this.cool = 0;
      this.acc = 0; this.t = 0; this.score = 0; this.danger = 0; this.best = 0; this.id = 0;
      this.stars = Array.from({ length: 40 }, () => [Math.random() * 360, Math.random(), Math.random() * 1.5 + 0.6]);
      this.keys = {};
    }
    resize(W, H) {
      this.top = 104; this.floor = H - 28; this.dropY = 132; this.dangerY = 176;
      if (!this.posed) {
        this.posed = true;
        const P = [[4, 90], [3, 160], [2, 230], [5, 290], [1, 125], [0, 205]];
        for (const [k, x] of P) this.add(k, x, this.floor - T[k].r - Math.random() * 40, true);
        for (let i = 0; i < 240; i++) this.step();
        this.bodies.forEach((b) => (b.age = 5));
      }
    }
    rollTier(early) { const w = early ? [40, 32, 20, 8, 0] : [30, 26, 21, 14, 9]; let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return 0; }
    add(k, x, y, settled) {
      const b = { id: ++this.id, k, x, y, px: x, py: y, r: settled ? T[k].r : T[k].r * 0.55, rot: Math.random() * 6, age: 0, blink: Math.random() * 4 };
      this.bodies.push(b);
      return b;
    }
    down(x) { this.aimX = x; }
    move(x, y, id, pressed) { if (pressed) this.aimX = x; }
    up(x) { this.aimX = x; this.drop(); }
    key(code, dn) { this.keys[code] = dn; if (dn && (code === 'Space' || code === 'ArrowDown')) this.drop(); }
    drop() {
      if (this.cool > 0) return;
      const r = T[this.cur].r;
      const x = U.clamp(this.aimX, L + r, R - r);
      const b = this.add(this.cur, x, this.dropY);
      b.r = T[this.cur].r;
      this.cur = this.next; this.next = this.rollTier(this.t < 20);
      this.cool = 0.5;
      this.api.sfx.pop(0.8); this.api.vib(6);
    }
    step() {
      const h = STEP, g = 1500, fl = this.floor;
      for (const b of this.bodies) {
        const vx = (b.x - b.px) * 0.995, vy = (b.y - b.py) * 0.995;
        b.px = b.x; b.py = b.y;
        b.x += vx; b.y += vy + g * h * h;
        b.rot += vx / b.r;
        const tr = T[b.k].r;
        if (b.r < tr) b.r = Math.min(tr, b.r + tr * 0.06);
      }
      const merges = [];
      const n = this.bodies.length;
      for (let it = 0; it < 6; it++) {
        for (let i = 0; i < n; i++) {
          const a = this.bodies[i];
          for (let j = i + 1; j < n; j++) {
            const b = this.bodies[j];
            const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            if (it === 0 && a.k === b.k && !a.m && !b.m) { a.m = b.m = 1; merges.push([a, b]); continue; }
            const d = Math.sqrt(d2) || 0.01, o = (rr - d) * 0.8, nx = dx / d, ny = dy / d;
            const ma = a.r * a.r, mb = b.r * b.r, ta = mb / (ma + mb), tb = ma / (ma + mb);
            a.x -= nx * o * ta; a.y -= ny * o * ta; b.x += nx * o * tb; b.y += ny * o * tb;
          }
        }
        for (const b of this.bodies) {
          if (b.x - b.r < L) { b.x = L + b.r; b.px = b.x + (b.x - b.px) * 0.2; }
          if (b.x + b.r > R) { b.x = R - b.r; b.px = b.x + (b.x - b.px) * 0.2; }
          if (b.y + b.r > fl) { b.y = fl - b.r; b.px = U.lerp(b.px, b.x, 0.12); }
        }
      }
      for (const [a, b] of merges) this.merge(a, b);
    }
    merge(a, b) {
      const api = this.api;
      this.bodies = this.bodies.filter((o) => o !== a && o !== b);
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = a.k + 1;
      if (a.k === 10) {
        this.score += 300;
        this.fx.confetti(x, y, 60, 520); this.fx.text(x, y, '+300', '#ffd23f', 40);
        api.sfx.record(); api.shake(10); api.vib(120); api.event('sun2');
      } else {
        const nb = this.add(k, x, y);
        nb.r = (a.r + b.r) * 0.55; nb.age = Math.min(a.age, b.age) > 0.6 ? 1 : 0;
        nb.py = y + 2;
        this.score += PTS[k];
        this.fx.burst(x, y, [T[k].c, '#fff', T[a.k].c], 10 + k * 2, 140 + k * 16, 0.55, 4 + k * 0.4, 260, 's');
        this.fx.ring(x, y, '#fff', T[k].r * 0.6, T[k].r * 1.5, 0.35, 5);
        this.fx.text(x, y - T[k].r - 8, '+' + PTS[k], '#fff', 18 + k * 1.6);
        api.sfx.merge(k); api.vib(8 + k * 3);
        if (k >= 6) api.shake(2 + k * 0.6);
        api.event('merge');
        if (k >= 7) api.event('t7');
        if (k > this.best) {
          this.best = k;
          if (k >= 5) { this.banner = { s: T[k].n.toUpperCase() + '!', t: 0 }; api.sfx.perfect(k - 5); }
        }
      }
      api.setScore(this.score);
    }
    update(dt) {
      this.t += dt;
      this.cool = Math.max(0, this.cool - dt);
      if (this.keys.ArrowLeft || this.keys.KeyA) this.aimX -= 260 * dt;
      if (this.keys.ArrowRight || this.keys.KeyD) this.aimX += 260 * dt;
      this.aimX = U.clamp(this.aimX, L, R);
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < 6) { this.step(); this.acc -= STEP; steps++; }
      if (steps === 6) this.acc = 0;
      let above = false;
      for (const b of this.bodies) {
        b.age += dt; b.blink -= dt; if (b.blink < -0.15) b.blink = 2 + Math.random() * 4;
        if (b.age > 1.2 && b.y - b.r < this.dangerY) above = true;
      }
      if (above) { this.danger += dt; if (Math.floor(this.danger * 4) !== Math.floor((this.danger - dt) * 4)) this.api.sfx.warn(); }
      else this.danger = Math.max(0, this.danger - dt * 2);
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.4) this.banner = null; }
      this.fx.update(dt);
      if (this.danger > 2.2) {
        this.api.sfx.crash(); this.api.shake(8);
        for (const b of this.bodies) if (b.y - b.r < this.dangerY + 30) this.fx.burst(b.x, b.y, [T[b.k].c, '#fff'], 8, 160, 0.6, 5, 200, 's');
        this.api.over();
      }
    }
    revive() {
      const sorted = this.bodies.slice().sort((a, b) => a.y - a.r - (b.y - b.r));
      const kill = new Set(sorted.slice(0, Math.max(6, Math.ceil(this.bodies.length * 0.35))));
      for (const b of kill) this.fx.burst(b.x, b.y, [T[b.k].c, '#fff'], 10, 200, 0.6, 5, 200, 's');
      this.bodies = this.bodies.filter((b) => !kill.has(b));
      this.danger = 0;
    }
    after(dt) { this.fx.update(dt); }
    idle(dt) { this.t += dt; for (const b of this.bodies) { b.blink -= dt; if (b.blink < -0.15) b.blink = 2 + Math.random() * 4; } this.aimX = 180 + Math.sin(this.t * 1.4) * 90; }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t;
      ctx.fillStyle = '#2347ff'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      for (let y = 10; y < H; y += 22) for (let x = 10 + ((y / 22) % 2) * 11; x < 360; x += 22) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); }
      const jt = this.top, fl = this.floor;
      D.box(ctx, L - 10, jt + 6, R - L + 20, fl - jt + 14, 26, INK, 0);
      D.box(ctx, L - 10, jt, R - L + 20, fl - jt + 14, 26, '#1b1850', 3.5);
      for (const s of this.stars) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * s[2] * 2 + s[0]); ctx.fillStyle = '#fff'; ctx.fillRect(L + (s[0] / 360) * (R - L), jt + 10 + s[1] * (fl - jt - 20), 2, 2); }
      ctx.globalAlpha = 1;
      const dz = this.danger > 0;
      ctx.setLineDash([10, 8]); ctx.lineWidth = 3;
      ctx.strokeStyle = dz && Math.floor(t * 8) % 2 ? '#ff5b3a' : 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.moveTo(L, this.dangerY); ctx.lineTo(R, this.dangerY); ctx.stroke(); ctx.setLineDash([]);
      if (dz) D.text(ctx, '!', R - 16, this.dangerY - 14, 26, '#ff5b3a', { lw: 6 });
      const r = T[this.cur].r, ax = U.clamp(this.aimX, L + r, R - r);
      {
        let gy = fl;
        for (const b of this.bodies) if (Math.abs(b.x - ax) < b.r) gy = Math.min(gy, b.y - Math.sqrt(Math.max(0, b.r * b.r - (b.x - ax) * (b.x - ax))));
        ctx.setLineDash([4, 10]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ax, this.dropY + r); ctx.lineTo(ax, gy); ctx.stroke(); ctx.setLineDash([]);
      }
      for (const b of this.bodies) planet(ctx, b.x, b.y, b.r, b.k, b.rot, t, b.blink < 0);
      if (this.cool <= 0 || this.cool < 0.25) {
        const s = this.cool > 0 ? 1 - this.cool / 0.25 : 1;
        ctx.save(); ctx.translate(ax, this.dropY); ctx.scale(s, s); planet(ctx, 0, 0, r, this.cur, 0, t, false); ctx.restore();
      }
      D.circ(ctx, 322, 54, 27, '#fff', 3);
      planet(ctx, 322, 54, Math.min(20, T[this.next].r * 0.8), this.next, 0, t, false);
      D.text(ctx, 'Sıradaki', 322, 92, 13, '#fff', { lw: 4 });
      this.fx.draw(ctx);
      if (this.banner) {
        const k = Math.min(1, this.banner.t / 0.2), a = this.banner.t > 1.1 ? Math.max(0, 1 - (this.banner.t - 1.1) / 0.3) : 1;
        ctx.globalAlpha = a; ctx.save(); ctx.translate(180, H * 0.4); ctx.scale(U.easeOutBack(k), U.easeOutBack(k));
        D.text(ctx, this.banner.s, 0, 0, 40, '#ffd23f', { lw: 10 }); ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'planets', name: 'Gezegen Birleştir', tag: 'Birleştir', short: 'Güneşi yap', color: '#8b6bff',
    desc: 'Sevimli gezegenleri kavanoza bırak. İki aynı gezegen değince birleşip büyür. Güneşe ulaşabilir misin?',
    how: ['Parmağınla nişan al, bırakınca düşer', 'Aynı iki gezegen birleşip büyür', 'Kesikli çizginin üstünde kalırsan biter'],
    coinDiv: 12, coinsHud: false,
    ms: [120, 350, 800],
    mev: [{ e: 'merge', n: [20, 45, 90], t: '{n} birleştirme yap' }, { e: 't7', n: [1, 2, 3], t: '{n} kez Halkalı gezegen yap' }],
    ach: { t: 'Güneş sistemi', n: 1500 },
    create: (api) => new Planets(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#1b1850'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 24; i++) { const x = (i * 97) % w, y = (i * 53) % h; ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + i); ctx.fillRect(x, y, 2, 2); }
      ctx.globalAlpha = 1;
      const k = h / 120;
      planet(ctx, w / 2 - 34 * k, h - 30 * k, 30 * k, 6, 0.3, t, false);
      planet(ctx, w / 2 + 30 * k, h - 26 * k, 26 * k, 5, 0, t, Math.sin(t * 3) > 0.95);
      planet(ctx, w / 2 + 2 * k, h - 62 * k, 20 * k, 3, 0, t, false);
      const fall = (t * 0.7) % 1;
      planet(ctx, w / 2 + 2 * k, 10 * k + fall * 30 * k, 15 * k, 2, t, t, false);
      planet(ctx, w / 2 + 62 * k, 30 * k + Math.sin(t) * 5 * k, 18 * k, 7, 0, t, false);
    },
  });
})();
