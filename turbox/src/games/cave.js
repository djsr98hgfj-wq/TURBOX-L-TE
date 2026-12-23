/* Mağara Jeti — hold to fly up, let go to drop; scrape past the walls for bonus points */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const SEG = 16, PX = 96, R = 13, ZLEN = 3600, TOPB = 116, BOTM = 30;
  const ZONES = [
    { n: 'MOR MAĞARA', bg: '#1d1540', bg2: '#2d2163', wall: '#4b3596', edge: '#8c72e6', cr: ['#ff7ac6', '#59c8ff'] },
    { n: 'ZÜMRÜT DERİN', bg: '#0b2a2d', bg2: '#134540', wall: '#1f7a66', edge: '#4fe0b4', cr: ['#ffd23f', '#9ef0ff'] },
    { n: 'LAV TÜNELİ', bg: '#2a0f12', bg2: '#4a1719', wall: '#7a2a22', edge: '#ff8a4c', cr: ['#ffd23f', '#ff5b3a'] },
    { n: 'BUZ GEÇİDİ', bg: '#0f2747', bg2: '#183d6b', wall: '#4f86c6', edge: '#c9ecff', cr: ['#ffffff', '#59c8ff'] },
  ];
  const hexc = {};
  function rgb(h) { let v = hexc[h]; if (!v) { const n = parseInt(h.slice(1), 16); v = hexc[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } return v; }
  function mix(a, b, k) {
    if (k <= 0) return a;
    const A = rgb(a), B = rgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * k) + ',' + Math.round(A[1] + (B[1] - A[1]) * k) + ',' + Math.round(A[2] + (B[2] - A[2]) * k) + ')';
  }

  function pilot(ctx, x, y, rot, sk, t, thrust) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    D.box(ctx, -R - 9, -8, 12, 19, 4, '#9aa0bd', 2.5);
    D.box(ctx, -R - 12, 6, 9, 7, 3, '#6a7090', 2.5);
    if (thrust) {
      const f = 10 + Math.sin(t * 60) * 4;
      ctx.beginPath(); ctx.moveTo(-R - 11, 12); ctx.lineTo(-R - 7.5, 12 + f); ctx.lineTo(-R - 4, 12); ctx.closePath(); D.fs(ctx, '#ffd23f', 2);
    }
    D.circ(ctx, 0, 0, R, sk.a, 3);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R - 1.5, 0, Math.PI * 2); ctx.clip();
    D.circ(ctx, 2, 9, R * 0.8, sk.b, 0); ctx.restore();
    D.box(ctx, -3, -9, 16, 10, 5, '#bfe6ff', 2.5);
    D.circ(ctx, 7, -4, 2.3, INK, 0);
    D.circ(ctx, 1, -4, 2.3, INK, 0);
    ctx.restore();
  }
  function bat(ctx, x, y, t, ph) {
    const fl = Math.sin(t * 16 + ph);
    ctx.save(); ctx.translate(x, y);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 6, -2); ctx.lineTo(s * 24, -8 - fl * 9); ctx.lineTo(s * 19, 2); ctx.lineTo(s * 12, 1 - fl * 3); ctx.lineTo(s * 7, 6); ctx.closePath();
      D.fs(ctx, '#5b3a8f', 2.5);
    }
    D.circ(ctx, 0, 0, 11, '#3d2468', 2.5);
    ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(-5, -15); ctx.lineTo(-2, -9); ctx.moveTo(7, -8); ctx.lineTo(5, -15); ctx.lineTo(2, -9); D.fs(ctx, '#3d2468', 2.5);
    D.eyes(ctx, 0, -2, 4.2, 3.4, -0.6, 0.3, false);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3, 5); ctx.lineTo(-1.5, 9); ctx.lineTo(0, 5); ctx.moveTo(0, 5); ctx.lineTo(1.5, 9); ctx.lineTo(3, 5); ctx.fill();
    ctx.restore();
  }
  function pickup(ctx, x, y, k, t) {
    const b = Math.sin(t * 4) * 3;
    ctx.globalAlpha = 0.35; D.circ(ctx, x, y + b, 20 + Math.sin(t * 6) * 2, k === 'shield' ? '#59c8ff' : '#ff7ac6', 0); ctx.globalAlpha = 1;
    D.circ(ctx, x, y + b, 15, '#fff', 3);
    if (k === 'shield') {
      ctx.beginPath(); ctx.moveTo(x, y + b - 9); ctx.lineTo(x + 8, y + b - 5); ctx.lineTo(x + 6, y + b + 4); ctx.lineTo(x, y + b + 9); ctx.lineTo(x - 6, y + b + 4); ctx.lineTo(x - 8, y + b - 5); ctx.closePath();
      D.fs(ctx, '#59c8ff', 2.5);
    } else {
      ctx.beginPath(); ctx.arc(x, y + b - 1, 6.5, Math.PI, 0, true); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 4.5; ctx.strokeStyle = '#ff5b3a'; ctx.stroke();
      D.box(ctx, x - 10.5, y + b - 6, 6, 5, 1, '#fff', 2); D.box(ctx, x + 4.5, y + b - 6, 6, 5, 1, '#fff', 2);
    }
  }

  class Cave {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.cam = 0; this.spd = 215; this.bonus = 0; this.zone = 0; this.coins = 0;
      this.vy = 0; this.inv = 0; this.shield = false; this.magnet = 0; this.dead = false;
      this.graze = 0; this.grazeAcc = 0; this.sparkT = 0; this.banner = null;
      this.ptrs = new Set(); this.keys = {};
      this.trail = []; this.dust = []; this.far = [];
      for (let i = 0; i < 14; i++) this.far.push({ x: i * 52 + U.rand(-10, 10), w: U.rand(30, 70), h: U.rand(40, 120), up: i % 2 === 0 });
      for (let i = 0; i < 26; i++) this.dust.push({ x: U.rand(0, 360), y: U.rand(0, 1), r: U.rand(1, 2.6), p: U.rand(0.4, 0.8) });
    }
    resize(W, H) {
      this.H = H;
      if (!this.segs) this.reset();
    }
    reset() {
      const H = this.H;
      this.segs = []; this.segX0 = -SEG * 2;
      this.cy = (TOPB + H - BOTM) / 2; this.cT = this.cy; this.cTimer = 0;
      this.blocks = []; this.bats = []; this.coinsA = []; this.pows = [];
      this.nextObs = 760; this.nextCoin = 420; this.nextPow = 1700; this.coinRun = 0; this.coinPh = 0; this.batAt = 0;
      this.py = this.cy;
      this.gen();
    }
    gap(x) {
      const band = this.H - BOTM - TOPB;
      return U.clamp(band * 0.62 - x * 0.0042, Math.max(158, band * 0.3), band - 16) + Math.sin(x / 260) * 12;
    }
    gen() {
      const H = this.H, lo = TOPB, hi = H - BOTM;
      while (this.segX0 + this.segs.length * SEG < this.cam + 460) {
        const x = this.segX0 + this.segs.length * SEG;
        const g = this.gap(x);
        if (x > 480) {
          if (--this.cTimer <= 0) { this.cT = U.rand(lo + g / 2 + 6, hi - g / 2 - 6); this.cTimer = U.randi(7, 20); }
        } else this.cT = (lo + hi) / 2;
        const slope = Math.min(10.5, 4.5 + x / 1500);
        this.cy = U.approach(this.cy, U.clamp(this.cT, lo + g / 2, hi - g / 2), slope);
        const rough = Math.sin(x * 0.13) * 2.5 + Math.sin(x * 0.047) * 4;
        const zi = Math.floor(Math.max(0, x) / ZLEN) % ZONES.length;
        const seg = { top: this.cy - g / 2 + rough, bot: this.cy + g / 2 + rough * 0.7, cy: this.cy, g };
        if (Math.random() < 0.12) seg.ct = U.pick(ZONES[zi].cr);
        if (Math.random() < 0.12) seg.cb = U.pick(ZONES[zi].cr);
        if (Math.random() < 0.22) { seg.rk = U.rand(22, 70); seg.rr = U.rand(5, 13); }
        this.segs.push(seg);
        this.spawnAt(x, seg);
      }
    }
    spawnAt(x, seg) {
      const g = seg.g, cy = seg.cy;
      if (x >= this.nextCoin && !this.coinRun) { this.coinRun = U.randi(5, 9); this.coinPh = U.rand(0, 6); this.coinAmp = U.rand(0.1, 0.26); }
      if (this.coinRun && x % (SEG * 2) === 0) {
        this.coinsA.push({ x, y: cy + Math.sin(this.coinPh) * g * this.coinAmp, got: false });
        this.coinPh += 0.55;
        if (--this.coinRun === 0) this.nextCoin = x + U.rand(420, 820);
      }
      if (x >= this.nextObs && x > 700) {
        const w = 30, pass = 100;
        let mode = U.pick(['up', 'down', 'mid']);
        let h = U.rand(56, Math.max(60, Math.min(130, g - pass)));
        if (mode === 'mid') { h = Math.min(h, g - pass * 2 + 10); if (h < 36) { mode = U.pick(['up', 'down']); h = U.rand(56, 90); } }
        if (mode !== 'mid') h = Math.min(h, g - pass);
        if (h >= 30) {
          if (mode === 'up') this.blocks.push({ x, w, y0: seg.top - 40, y1: seg.top + h, m: mode });
          else if (mode === 'down') this.blocks.push({ x, w, y0: seg.bot - h, y1: seg.bot + 40, m: mode });
          else { const c = cy + U.rand(-g * 0.08, g * 0.08); this.blocks.push({ x, w: 34, y0: c - h / 2, y1: c + h / 2, m: mode }); }
        }
        const k = Math.min(1, x / 16000);
        this.nextObs = x + U.rand(560 - 260 * k, 760 - 300 * k);
        if (x > 2400 && Math.random() < 0.25 + k * 0.3) this.batAt = x + (this.nextObs - x) / 2;
      }
      if (this.batAt && x >= this.batAt) {
        this.batAt = 0;
        this.bats.push({ x, y: cy, amp: Math.min(40, g * 0.22), ph: U.rand(0, 6), sp: U.rand(1.8, 2.8) });
      }
      if (x >= this.nextPow && x > 1200) {
        this.pows.push({ x, y: cy, k: Math.random() < 0.5 ? 'shield' : 'magnet' });
        this.nextPow = x + U.rand(1900, 3000);
      }
    }
    trim() {
      while (this.segs.length > 4 && this.segX0 + SEG * 2 < this.cam - 30) { this.segs.shift(); this.segX0 += SEG; }
      const cut = this.cam - 80;
      const f = (a) => { for (let i = a.length - 1; i >= 0; i--) if (a[i].x < cut || a[i].got) a.splice(i, 1); };
      f(this.blocks); f(this.bats); f(this.coinsA); f(this.pows);
    }
    at(wx, key) {
      const i = (wx - this.segX0) / SEG, i0 = Math.floor(i);
      const a = this.segs[U.clamp(i0, 0, this.segs.length - 1)], b = this.segs[U.clamp(i0 + 1, 0, this.segs.length - 1)];
      return U.lerp(a[key], b[key], i - i0);
    }
    holding() { return this.ptrs.size > 0 || this.keys.Space || this.keys.ArrowUp || this.keys.KeyW; }
    down(x, y, id) { this.ptrs.add(id); }
    up(x, y, id) { this.ptrs.delete(id); }
    key(code, dn) { this.keys[code] = dn; }
    pal() {
      const z = Math.floor(this.cam / ZLEN), f = this.cam - z * ZLEN, k = f > ZLEN - 500 ? (f - (ZLEN - 500)) / 500 : 0;
      const A = ZONES[z % ZONES.length], B = ZONES[(z + 1) % ZONES.length];
      return { bg: mix(A.bg, B.bg, k), bg2: mix(A.bg2, B.bg2, k), wall: mix(A.wall, B.wall, k), edge: mix(A.edge, B.edge, k) };
    }
    update(dt) {
      const api = this.api;
      this.t += dt;
      if (this.dead) { this.after(dt); return; }
      this.spd = Math.min(395, 215 + this.t * 3.1);
      this.cam += this.spd * dt;
      this.gen(); this.trim();
      const hold = this.holding();
      this.vy = U.clamp(this.vy + (hold ? -1400 : 1020) * dt, -430, 500);
      this.py += this.vy * dt;
      this.inv = Math.max(0, this.inv - dt); this.magnet = Math.max(0, this.magnet - dt);
      const wx = this.cam + PX;
      // thrust flame
      if (hold && Math.random() < 0.9) {
        const sk = api.skin();
        this.trail.push({ x: wx - R - 8, y: this.py + 14, vx: -60 + U.rand(-30, 30), vy: U.rand(120, 220), life: 0.35, max: 0.35, c: U.pick(['#ffd23f', '#ff9a3c', sk.b]) });
      }
      for (let i = this.trail.length - 1; i >= 0; i--) { const p = this.trail[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0) this.trail.splice(i, 1); }
      // walls + graze
      let clear = 1e9, hitWall = false, cxp = wx, cyp = this.py;
      for (const o of [-R * 0.75, 0, R * 0.75]) {
        const hy = Math.sqrt(R * R - o * o), top = this.at(wx + o, 'top'), bot = this.at(wx + o, 'bot');
        const a = this.py - hy - top, b = bot - (this.py + hy);
        if (a < clear) { clear = a; cxp = wx + o; cyp = top; }
        if (b < clear) { clear = b; cxp = wx + o; cyp = bot; }
        if (a < 0 || b < 0) hitWall = true;
      }
      if (this.inv > 0) {
        const top = this.at(wx, 'top'), bot = this.at(wx, 'bot');
        if (this.py < top + R + 2) { this.py = top + R + 2; this.vy = Math.max(0, this.vy); }
        if (this.py > bot - R - 2) { this.py = bot - R - 2; this.vy = Math.min(0, this.vy); }
        hitWall = false;
      }
      if (hitWall) { this.crash(); if (this.dead) return; }
      if (clear < 13 && clear >= 0 && this.inv <= 0) {
        this.graze += dt; this.grazeAcc += dt * 60; this.bonus += dt * 60;
        this.sparkT -= dt;
        if (this.sparkT <= 0) { this.sparkT = 0.04; this.fx.burst(cxp - this.cam, cyp, ['#ffd23f', '#fff'], 3, 160, 0.3, 3, 300); }
      } else if (this.graze > 0) {
        if (this.graze >= 0.25) {
          const pts = Math.round(this.grazeAcc);
          this.fx.text(PX + 30, this.py - 34, '+' + pts + ' SIYIRMA', '#ffd23f', 18);
          api.sfx.combo(Math.min(10, Math.round(this.graze * 6))); api.event('graze');
        }
        this.graze = 0; this.grazeAcc = 0;
      }
      // obstacles
      if (this.inv <= 0) {
        for (const b of this.blocks) {
          const nx = U.clamp(wx, b.x - b.w / 2 + 2, b.x + b.w / 2 - 2), ny = U.clamp(this.py, b.y0 + 3, b.y1 - 3);
          if ((wx - nx) ** 2 + (this.py - ny) ** 2 < R * R) { this.crash(); if (this.dead) return; break; }
        }
      }
      for (const b of this.bats) {
        b.x -= 46 * dt;
        b.y = this.at(b.x, 'cy') + Math.sin(this.t * b.sp + b.ph) * b.amp;
        if (this.inv <= 0 && (b.x - wx) ** 2 + (b.y - this.py) ** 2 < (R + 9) ** 2) { this.crash(); if (this.dead) return; }
      }
      for (const c of this.coinsA) {
        if (this.magnet > 0) {
          const dx = wx - c.x, dy = this.py - c.y, d = Math.hypot(dx, dy);
          if (d < 190) { c.x += (dx / d) * 560 * dt + this.spd * dt * 0.4; c.y += (dy / d) * 560 * dt; }
        }
        if ((c.x - wx) ** 2 + (c.y - this.py) ** 2 < (R + 11) ** 2) {
          c.got = true; this.coins++; api.addCoins(1); api.event('coin');
          this.bonus += 5;
          this.fx.burst(c.x - this.cam, c.y, ['#ffd23f', '#fff'], 6, 120, 0.35, 3, 0);
        }
      }
      for (const p of this.pows) {
        if ((p.x - wx) ** 2 + (p.y - this.py) ** 2 < (R + 16) ** 2) {
          p.got = true; api.sfx.power(); api.vib(30); api.event('power');
          if (p.k === 'shield') { this.shield = true; this.fx.text(PX + 20, this.py - 36, 'KALKAN!', '#59c8ff', 22); }
          else { this.magnet = 8; this.fx.text(PX + 20, this.py - 36, 'MIKNATIS!', '#ff7ac6', 22); }
          this.fx.ring(PX, this.py, '#fff', 10, 70, 0.4, 4);
        }
      }
      // zones
      const z = Math.floor(this.cam / ZLEN);
      if (z > this.zone) {
        this.zone = z;
        const zn = ZONES[z % ZONES.length].n;
        this.bonus += 150;
        this.banner = { s: zn, sub: '+150', t: 0 };
        api.sfx.levelup(); api.event('zone');
        this.fx.confetti(180, this.H * 0.4, 40, 380);
      }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.8) this.banner = null; }
      this.fx.update(dt);
      for (const d of this.dust) { d.x -= this.spd * d.p * dt * 0.5; if (d.x < -5) { d.x += 370; d.y = Math.random(); } }
      api.setScore(Math.floor(this.cam / 10) + this.bonus);
    }
    crash() {
      const api = this.api;
      if (this.inv > 0) return;
      if (this.shield) {
        this.shield = false; this.inv = 1.4;
        this.fx.ring(PX, this.py, '#59c8ff', 14, 90, 0.5, 6);
        this.fx.burst(PX, this.py, ['#59c8ff', '#fff'], 16, 220, 0.5, 4, 0);
        api.sfx.bonk(); api.vib(60); api.shake(6);
        const top = this.at(this.cam + PX, 'top'), bot = this.at(this.cam + PX, 'bot');
        this.py = U.clamp(this.py, top + R + 4, bot - R - 4); this.vy = 0;
        return;
      }
      this.dead = true;
      const sk = api.skin();
      this.fx.burst(PX, this.py, [sk.a, sk.b, '#ffd23f', '#fff'], 34, 320, 0.9, 6, 380, 's');
      this.fx.ring(PX, this.py, '#fff', 10, 90, 0.45, 6);
      api.sfx.crash(); api.vib(140); api.shake(14);
      api.over();
    }
    revive() {
      this.dead = false; this.inv = 2.6; this.vy = -60;
      const wx = this.cam + PX;
      this.py = this.at(wx, 'cy');
      const f = (a) => { for (let i = a.length - 1; i >= 0; i--) if (a[i].x < wx + 320) a.splice(i, 1); };
      f(this.blocks); f(this.bats);
      this.ptrs.clear();
    }
    after(dt) {
      this.t += dt; this.fx.update(dt);
      for (let i = this.trail.length - 1; i >= 0; i--) { const p = this.trail[i]; p.life -= dt; if (p.life <= 0) this.trail.splice(i, 1); }
    }
    idle(dt) { this.t += dt; this.py = this.at(this.cam + PX, 'cy') + Math.sin(this.t * 2.2) * 10; }
    wall(ctx, top, P) {
      const sx0 = this.segX0 - this.cam, n = this.segs.length, k = top ? 'top' : 'bot';
      const edge = top ? -20 : this.H + 20;
      ctx.beginPath(); ctx.moveTo(sx0, edge);
      for (let i = 0; i < n; i++) ctx.lineTo(sx0 + i * SEG, this.segs[i][k]);
      ctx.lineTo(sx0 + (n - 1) * SEG, edge); ctx.closePath();
      ctx.fillStyle = P.wall; ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < n; i++) ctx.lineTo(sx0 + i * SEG, this.segs[i][k] + (top ? -6 : 6));
      ctx.strokeStyle = P.edge; ctx.globalAlpha = 0.55; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let i = 0; i < n; i++) ctx.lineTo(sx0 + i * SEG, this.segs[i][k]);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = 'rgba(21,18,59,.16)';
      for (let i = 0; i < n; i++) { const s = this.segs[i]; if (!s.rk) continue; ctx.beginPath(); ctx.arc(sx0 + i * SEG, s[k] + (top ? -s.rk : s.rk), s.rr, 0, 7); ctx.fill(); }
      const ck = top ? 'ct' : 'cb';
      for (let i = 0; i < n; i++) {
        const s = this.segs[i]; if (!s[ck]) continue;
        const x = sx0 + i * SEG, y = s[k] + (top ? -14 : 14);
        ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 5, y); ctx.closePath();
        D.fs(ctx, s[ck], 2);
      }
    }
    draw(ctx) {
      const api = this.api, H = this.H, t = this.t, P = this.pal(), cam = this.cam;
      ctx.fillStyle = P.bg; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = P.bg2;
      for (const f of this.far) {
        let x = ((f.x - cam * 0.3) % 728 + 728) % 728 - 40;
        ctx.beginPath();
        if (f.up) { ctx.moveTo(x - f.w / 2, 0); ctx.lineTo(x, TOPB - 40 + f.h); ctx.lineTo(x + f.w / 2, 0); }
        else { ctx.moveTo(x - f.w / 2, H); ctx.lineTo(x, H - 30 - f.h); ctx.lineTo(x + f.w / 2, H); }
        ctx.fill();
      }
      ctx.fillStyle = P.edge;
      for (const d of this.dust) { ctx.globalAlpha = 0.25 * d.p; ctx.beginPath(); ctx.arc(d.x, TOPB + d.y * (H - TOPB - BOTM), d.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      // blocks
      for (const b of this.blocks) {
        const x = b.x - cam;
        if (x < -40 || x > 400) continue;
        const l = x - b.w / 2, r = x + b.w / 2;
        ctx.beginPath();
        if (b.m === 'up') { ctx.moveTo(l, b.y0); ctx.lineTo(r, b.y0); ctx.lineTo(r, b.y1 - 14); ctx.lineTo(x, b.y1); ctx.lineTo(l, b.y1 - 14); }
        else if (b.m === 'down') { ctx.moveTo(l, b.y1); ctx.lineTo(r, b.y1); ctx.lineTo(r, b.y0 + 14); ctx.lineTo(x, b.y0); ctx.lineTo(l, b.y0 + 14); }
        else U.rr(ctx, l, b.y0, b.w, b.y1 - b.y0, 10);
        ctx.closePath();
        D.fs(ctx, P.wall, 3);
        ctx.fillStyle = P.edge; ctx.globalAlpha = 0.5; ctx.fillRect(l + 6, Math.max(b.y0, b.m === 'up' ? 0 : b.y0) + 8, 4, Math.max(0, b.y1 - b.y0 - 30)); ctx.globalAlpha = 1;
      }
      this.wall(ctx, true, P); this.wall(ctx, false, P);
      for (const c of this.coinsA) { const x = c.x - cam; if (x > -20 && x < 380) D.coin(ctx, x, c.y, 9, t + c.x * 0.01); }
      for (const p of this.pows) { const x = p.x - cam; if (x > -30 && x < 390) pickup(ctx, x, p.y, p.k, t); }
      for (const b of this.bats) { const x = b.x - cam; if (x > -40 && x < 400) bat(ctx, x, b.y, t, b.ph); }
      // pilot
      for (const p of this.trail) { ctx.globalAlpha = p.life / p.max; D.circ(ctx, p.x - cam, p.y, 2 + 5 * (p.life / p.max), p.c, 0); }
      ctx.globalAlpha = 1;
      if (!this.dead) {
        const sk = api.skin();
        const blink = this.inv > 0 && Math.floor(this.inv * 10) % 2 === 0;
        if (!blink) pilot(ctx, PX, this.py, U.clamp(this.vy / 1000, -0.45, 0.5), sk, t, this.holding());
        if (this.shield) { ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.15; D.circ(ctx, PX, this.py, R + 9, null, 3, '#9ef0ff'); ctx.globalAlpha = 0.15; D.circ(ctx, PX, this.py, R + 9, '#9ef0ff', 0); ctx.globalAlpha = 1; }
        if (this.magnet > 0) {
          ctx.globalAlpha = 0.3; ctx.setLineDash([5, 6]); D.circ(ctx, PX, this.py, 40 + (t * 60) % 30, null, 2, '#ff7ac6'); ctx.setLineDash([]); ctx.globalAlpha = 1;
          D.box(ctx, 130, 104, 100, 10, 5, 'rgba(21,18,59,.5)', 0); D.box(ctx, 130, 104, 100 * this.magnet / 8, 10, 5, '#ff7ac6', 2);
        }
      }
      this.fx.draw(ctx);
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.25);
        ctx.globalAlpha = b.t > 1.4 ? Math.max(0, 1 - (b.t - 1.4) / 0.4) : 1;
        ctx.save(); ctx.translate(180, TOPB + 54); const s = U.easeOutBack(k); ctx.scale(s, s);
        D.text(ctx, b.s, 0, 0, 34, '#ffd23f', { lw: 8 }); D.text(ctx, b.sub, 0, 36, 22, '#fff', { lw: 6 });
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'cave', name: 'Mağara Jeti', tag: 'Refleks', short: 'Bas ve uç', color: '#8b6bff',
    desc: 'Jetpack’ini ateşle, daralan mağarada süzül. Duvarları sıyırarak geç, bonus puanları topla!',
    how: ['Basılı tut: yüksel, bırak: alçal', 'Duvarlara, sarkıtlara ve yarasalara çarpma', 'Duvarı sıyırarak geç: bonus puan!'],
    coinDiv: 40, coinsHud: true, passStart: true,
    ms: [250, 600, 1200],
    mev: [{ e: 'graze', n: [3, 8, 15], t: '{n} kez duvarı sıyır' }, { e: 'coin', n: [20, 45, 80], t: 'toplam {n} altın topla' }, { e: 'zone', n: [1, 1, 2], t: '{n} yeni mağara keşfet' }],
    ach: { t: 'Mağara faresi', n: 2000 },
    create: (api) => new Cave(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = ZONES[0].bg; ctx.fillRect(0, 0, w, h);
      const k = h / 130, off = t * 70;
      ctx.save(); ctx.scale(k, k);
      const ww = w / k;
      const top = (x) => 22 + Math.sin((x + off) * 0.03) * 10 + Math.sin((x + off) * 0.011) * 8;
      const bot = (x) => 108 + Math.sin((x + off) * 0.027 + 2) * 9 + Math.sin((x + off) * 0.013) * 6;
      for (const [f, e] of [[top, -10], [bot, 140]]) {
        ctx.beginPath(); ctx.moveTo(-5, e);
        for (let x = -5; x <= ww + 10; x += 8) ctx.lineTo(x, f(x));
        ctx.lineTo(ww + 10, e); ctx.closePath(); D.fs(ctx, ZONES[0].wall, 3);
      }
      const px = ww * 0.32, py = 66 + Math.sin(t * 2.4) * 14;
      for (let i = 0; i < 6; i++) D.circ(ctx, px - 20 - i * 7, py + 14 + i * 3, 5 - i * 0.6, i % 2 ? '#ffd23f' : '#ff9a3c', 0);
      pilot(ctx, px, py, Math.cos(t * 2.4) * -0.25, TB.skin(t), t, true);
      for (let i = 0; i < 3; i++) D.coin(ctx, ww * 0.62 + i * 22, 64 + Math.sin(i + t * 2) * 8, 7, t + i);
      ctx.restore();
    },
  });
})();
