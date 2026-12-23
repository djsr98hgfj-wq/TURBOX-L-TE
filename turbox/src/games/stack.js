/* Gökdelen — tap to drop the sliding floor; overhang is sliced off; perfect streaks widen the tower */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const BH = 28, DEPTH = 10;
  const SKY = [[0, '#7fd0ff', '#d7f3ff'], [18, '#59b8ff', '#ffe08a'], [34, '#ff9a5a', '#ffd23f'], [50, '#6a4fd8', '#ff7ac6'], [66, '#1b1850', '#3b2f8f'], [90, '#0c0a2a', '#1b1850']];
  const mix = (a, b, k) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = ((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k, g = ((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k, bl = (pa & 255) * (1 - k) + (pb & 255) * k;
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (bl | 0) + ')';
  };
  function skyAt(level) {
    for (let i = 0; i < SKY.length - 1; i++) {
      const a = SKY[i], b = SKY[i + 1];
      if (level < b[0]) { const k = (level - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
    }
    const l = SKY[SKY.length - 1];
    return [l[1], l[2]];
  }
  const hue = (i) => 'hsl(' + ((200 + i * 9) % 360) + ',82%,62%)';
  function floor(ctx, x, y, w, i, lit, glow) {
    const col = hue(i), top = U.shade(col, 0.35), side = U.shade(col, -0.25);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + DEPTH, y - DEPTH); ctx.lineTo(x + w + DEPTH, y - DEPTH); ctx.lineTo(x + w, y); ctx.closePath(); D.fs(ctx, top, 2.5);
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + DEPTH, y - DEPTH); ctx.lineTo(x + w + DEPTH, y + BH - DEPTH); ctx.lineTo(x + w, y + BH); ctx.closePath(); D.fs(ctx, side, 2.5);
    ctx.beginPath(); ctx.rect(x, y, w, BH); D.fs(ctx, glow ? '#fff' : col, 2.5);
    if (w > 18) {
      const n = Math.max(1, Math.floor((w - 8) / 16));
      const gap = (w - n * 10) / (n + 1);
      for (let k = 0; k < n; k++) {
        const on = lit && ((i * 7 + k * 3) % 5 < 2);
        ctx.fillStyle = on ? '#fff3a8' : 'rgba(21,18,59,.35)';
        ctx.fillRect(x + gap + k * (10 + gap), y + 8, 10, 12);
      }
    }
  }

  class Stack {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.tower = [{ x: 80, w: 200 }];
      this.debris = []; this.clouds = []; this.stars = [];
      for (let i = 0; i < 70; i++) this.stars.push([Math.random() * 360, Math.random() * 2000, Math.random() * 2 + 0.5]);
      for (let i = 0; i < 6; i++) this.clouds.push({ x: Math.random() * 400 - 20, lvl: Math.random() * 40 + 2, s: U.rand(0.7, 1.3), v: U.rand(6, 16) });
      this.streak = 0; this.cam = 0; this.t = 0; this.dead = false; this.flash = 0; this.score = 0;
      for (let i = 1; i < 6; i++) this.tower.push({ x: 80 + U.rand(-4, 4), w: 200 });
      this.spawn();
    }
    get level() { return this.tower.length; }
    groundY() { return this.api.H - 96; }
    yOf(i) { return this.groundY() - (i + 1) * BH + this.cam; }
    spawn() {
      const top = this.tower[this.tower.length - 1];
      const fromLeft = this.tower.length % 2 === 0;
      this.cur = { w: top.w, x: fromLeft ? -top.w + 10 : 360 - 10, dir: fromLeft ? 1 : -1 };
      this.speed = Math.min(380, 140 + this.score * 4.5);
    }
    start() { this.tower.length = 1; this.score = 0; this.cam = 0; this.spawn(); }
    down() { this.drop(); }
    key(code, dn) { if (dn && (code === 'Space' || code === 'ArrowDown' || code === 'Enter')) this.drop(); }
    drop() {
      if (this.dead || !this.cur) return;
      const api = this.api, c = this.cur, top = this.tower[this.tower.length - 1];
      const left = Math.max(c.x, top.x), right = Math.min(c.x + c.w, top.x + top.w);
      const ov = right - left;
      const y = this.yOf(this.tower.length);
      if (ov <= 0 && !c.entered) { api.sfx.bonk(); return; }
      if (ov <= 0) {
        this.debris.push({ x: c.x, y, w: c.w, i: this.tower.length, vx: c.dir * 60, vy: 0, r: 0, vr: c.dir * 2 });
        this.cur = null; this.dead = true; this.missed = c;
        api.sfx.crash(); api.shake(8); api.vib(140);
        api.over();
        return;
      }
      const diff = c.x - top.x;
      let nx = left, nw = ov;
      if (Math.abs(diff) < 4) {
        nx = top.x; nw = top.w; this.streak++;
        if (this.streak >= 3 && nw < 220) { const g = Math.min(12, 220 - nw); nx -= g / 2; nw += g; this.fx.text(180, y - 50, 'GENİŞLEDİ!', '#19d3a2', 24); }
        this.fx.ring(nx + nw / 2, y + BH / 2, '#fff', nw * 0.3, nw * 0.75, 0.4, 5);
        this.fx.text(nx + nw / 2, y - 22, this.streak > 1 ? 'MÜKEMMEL x' + this.streak : 'MÜKEMMEL!', '#fff', 22);
        api.sfx.perfect(this.streak); api.vib(15 + this.streak * 4); api.event('perfect');
        this.flash = 1;
        this.score += 1;
      } else {
        this.streak = 0;
        const cutX = diff > 0 ? right : c.x, cutW = c.w - ov;
        this.debris.push({ x: cutX, y, w: cutW, i: this.tower.length, vx: (diff > 0 ? 1 : -1) * U.rand(40, 90), vy: -40, r: 0, vr: (diff > 0 ? 1 : -1) * U.rand(1.5, 3) });
        api.sfx.slice(); api.vib(10);
      }
      this.tower.push({ x: nx, w: nw, t: this.t });
      this.score += 1;
      api.setScore(this.score);
      api.event('floor');
      this.fx.burst(nx + nw / 2, y + BH, ['#fff', hue(this.tower.length)], 6, 90, 0.4, 4, 200);
      api.sfx.place();
      this.spawn();
    }
    revive() {
      this.dead = false;
      const top = this.tower[this.tower.length - 1];
      this.spawn();
      this.cur.w = Math.max(top.w, 60);
      this.streak = 0;
    }
    update(dt) {
      this.t += dt;
      const H = this.api.H;
      if (this.cur && !this.dead) {
        const c = this.cur;
        c.x += c.dir * this.speed * dt;
        const top = this.tower[this.tower.length - 1];
        if (!c.entered && c.x < top.x + top.w && c.x + c.w > top.x) c.entered = true;
        if (c.x + c.w > 360 + 40 && c.dir > 0) c.dir = -1;
        if (c.x < -40 && c.dir < 0) c.dir = 1;
      }
      this.common(dt);
    }
    common(dt) {
      const H = this.api.H;
      const n = this.tower.length;
      const want = Math.max(0, (n + 1) * BH - (H - 96 - H * 0.42));
      this.cam = U.damp(this.cam, want, 5, dt);
      for (let i = this.debris.length - 1; i >= 0; i--) { const d = this.debris[i]; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt; if (d.y > H + 200) this.debris.splice(i, 1); }
      for (const c of this.clouds) { c.x += c.v * dt; if (c.x > 420) c.x = -80; }
      this.flash = Math.max(0, this.flash - dt * 4);
      this.fx.update(dt);
    }
    after(dt) { this.t += dt; this.common(dt); }
    idle(dt) {
      this.t += dt;
      if (this.cur) { this.cur.x += this.cur.dir * 120 * dt; if (this.cur.x + this.cur.w > 400) this.cur.dir = -1; if (this.cur.x < -40) this.cur.dir = 1; }
      this.common(dt);
    }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t;
      const lvl = Math.max(0, (this.cam / BH) + 4);
      const [a, b] = skyAt(lvl);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, a); g.addColorStop(1, b);
      ctx.fillStyle = g; ctx.fillRect(-20, -20, 400, H + 40);
      const night = U.clamp((lvl - 50) / 20, 0, 1);
      if (night > 0) {
        ctx.fillStyle = '#fff';
        for (const s of this.stars) { const y = ((s[1] + this.cam * 0.3) % (H + 40)) - 20; ctx.globalAlpha = night * (0.4 + 0.4 * Math.sin(t * s[2] + s[0])); ctx.fillRect(s[0], y, 2, 2); }
        ctx.globalAlpha = 1;
      }
      if (lvl > 75) { D.circ(ctx, 290, 150 + (this.cam * 0.05) % 50, 40, '#ff9a3c', 3); D.circ(ctx, 300, 140, 8, U.shade('#ff9a3c', -0.2), 0); }
      for (const c of this.clouds) {
        const y = H - 160 - c.lvl * BH + this.cam * 0.6;
        if (y < -60 || y > H + 60) continue;
        ctx.globalAlpha = 0.9 * (1 - night);
        ctx.save(); ctx.translate(c.x, y); ctx.scale(c.s, c.s);
        D.circ(ctx, 0, 0, 16, '#fff', 0); D.circ(ctx, 18, -6, 20, '#fff', 0); D.circ(ctx, 38, 2, 14, '#fff', 0); ctx.fillRect(0, 0, 38, 14);
        ctx.restore(); ctx.globalAlpha = 1;
      }
      const gy = this.groundY() + this.cam;
      if (gy < H + 40) {
        for (let i = 0; i < 7; i++) { const bw = 40 + (i * 37) % 30, bh = 60 + (i * 53) % 90, bx = i * 56 - 10; ctx.fillStyle = 'rgba(21,18,59,.18)'; ctx.fillRect(bx, gy - bh, bw, bh); }
        ctx.fillStyle = '#4e5478'; ctx.fillRect(-20, gy, 400, 200);
        ctx.fillStyle = '#5ec46f'; ctx.fillRect(-20, gy, 400, 14);
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, gy); ctx.lineTo(380, gy); ctx.moveTo(-20, gy + 14); ctx.lineTo(380, gy + 14); ctx.stroke();
        ctx.fillStyle = '#fff'; for (let x = 0; x < 360; x += 50) ctx.fillRect(x + 10, gy + 50, 28, 6);
      }
      const n = this.tower.length;
      const from = Math.max(0, Math.floor((this.cam - 200) / BH));
      for (let i = from; i < n; i++) {
        const f = this.tower[i], y = this.yOf(i);
        if (y > H + 40) continue;
        if (y < -60) break;
        const age = f.t != null ? t - f.t : 9;
        const squash = age < 0.15 ? 1 - Math.sin((age / 0.15) * Math.PI) * 0.08 : 1;
        ctx.save(); ctx.translate(f.x + f.w / 2, y + BH); ctx.scale(1 / squash, squash); ctx.translate(-(f.x + f.w / 2), -(y + BH));
        floor(ctx, f.x, y, f.w, i, night > 0.3 || i % 4 === 0, i === n - 1 && this.flash > 0.5);
        ctx.restore();
      }
      if (this.cur && !this.dead) floor(ctx, this.cur.x, this.yOf(n), this.cur.w, n, false, false);
      for (const d of this.debris) { ctx.save(); ctx.translate(d.x + d.w / 2, d.y + BH / 2); ctx.rotate(d.r); floor(ctx, -d.w / 2, -BH / 2, d.w, d.i, false, false); ctx.restore(); }
      this.fx.draw(ctx);
      if (this.streak >= 2) D.text(ctx, 'Seri x' + this.streak, 180, 112, 18, '#fff', { lw: 5 });
    }
  }

  TB.register({
    id: 'stack', name: 'Gökdelen', tag: 'Zamanlama', short: 'Göğe uzan', color: '#59c8ff',
    desc: 'Kayan katı tam zamanında bırak. Taşan kısım kesilir, mükemmel serilerde kule genişler. Bulutları geç, uzaya çık!',
    how: ['Ekrana dokununca kat düşer', 'Taşan parça kesilir, kat daralır', '3 mükemmel üst üste: kat genişler'],
    coinDiv: 2, coinsHud: false,
    ms: [15, 35, 60],
    mev: [{ e: 'perfect', n: [3, 8, 15], t: '{n} mükemmel yerleştirme yap' }, { e: 'floor', n: [30, 70, 120], t: 'toplam {n} kat çık' }],
    ach: { t: 'Bulut delen', n: 100 },
    create: (api) => new Stack(api),
    art(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#59b8ff'); g.addColorStop(1, '#ffe08a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const k = h / 240;
      ctx.save(); ctx.translate(w / 2, h); ctx.scale(k, k);
      ctx.save(); ctx.translate(-120, -200); D.circ(ctx, 0, 0, 16, '#fff', 0); D.circ(ctx, 20, -6, 20, '#fff', 0); D.circ(ctx, 40, 2, 14, '#fff', 0); ctx.restore();
      ctx.fillStyle = '#5ec46f'; ctx.fillRect(-600, -16, 1200, 16);
      const ws = [120, 116, 116, 108, 100, 100];
      for (let i = 0; i < ws.length; i++) floor(ctx, -60 + (120 - ws[i]) / 2, -16 - (i + 1) * BH, ws[i], i, true, false);
      const sx = Math.sin(t * 1.6) * 80;
      floor(ctx, sx - 50, -16 - 7 * BH - 10, 100, 6, false, false);
      ctx.restore();
    },
  });
})();
