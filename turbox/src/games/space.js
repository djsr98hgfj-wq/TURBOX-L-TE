/* Uzay Savaşı — drag to steer an auto-firing ship, clear the waves, beat a boss every fifth wave */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const SR = 7;
  const PTS = { drone: 10, fighter: 30, tank: 80, rock: 20, pebble: 8 };

  function ship(ctx, x, y, sk, t, tilt) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    const f = 9 + Math.sin(t * 50) * 3;
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 20 + f); ctx.lineTo(6, 14); ctx.closePath(); D.fs(ctx, '#ffd23f', 2);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 7, -4); ctx.lineTo(s * 23, 10); ctx.lineTo(s * 22, 17); ctx.lineTo(s * 7, 13); ctx.closePath(); D.fs(ctx, sk.b, 2.5);
    }
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.bezierCurveTo(12, -15, 12, 8, 9, 16); ctx.lineTo(-9, 16); ctx.bezierCurveTo(-12, 8, -12, -15, 0, -25); ctx.closePath();
    D.fs(ctx, sk.a, 3);
    D.circ(ctx, 0, -6, 5.5, '#bfe6ff', 2.5);
    D.circ(ctx, -1.8, -8, 1.6, '#fff', 0);
    ctx.restore();
  }
  function rockShape(n) { const a = []; for (let i = 0; i < n; i++) a.push(U.rand(0.78, 1.12)); return a; }
  function enemy(ctx, e, t) {
    const x = e.x, y = e.y, r = e.r, hit = e.hit > 0;
    if (e.k === 'drone') {
      for (let i = -1; i <= 1; i++) D.circ(ctx, x + i * r * 0.55, y + r * 0.85 + Math.sin(t * 8 + i + e.ph) * 2, r * 0.26, '#8b6bff', 2);
      D.circ(ctx, x, y, r, hit ? '#fff' : '#8b6bff', 3);
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + 3, y - r - 8); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); D.circ(ctx, x + 3, y - r - 9, 3, '#ffd23f', 2);
      D.circ(ctx, x, y - 1, r * 0.48, '#fff', 2.5);
      D.circ(ctx, x, y + r * 0.08, r * 0.24, INK, 0);
    } else if (e.k === 'fighter') {
      ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x + r, y - r * 0.55); ctx.lineTo(x + r * 0.35, y - r * 0.25); ctx.lineTo(x, y - r * 0.85); ctx.lineTo(x - r * 0.35, y - r * 0.25); ctx.lineTo(x - r, y - r * 0.55); ctx.closePath();
      D.fs(ctx, hit ? '#fff' : '#ff5b3a', 3);
      D.eyes(ctx, x, y - r * 0.1, r * 0.28, r * 0.2, 0, 0.6, false);
      ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.45); ctx.lineTo(x - r * 0.1, y - r * 0.3); ctx.moveTo(x + r * 0.5, y - r * 0.45); ctx.lineTo(x + r * 0.1, y - r * 0.3); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (e.k === 'tank' || e.k === 'boss') {
      const boss = e.k === 'boss';
      ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 0.62, Math.PI, 0); ctx.closePath(); D.fs(ctx, '#bfe6ff', 3);
      D.eyes(ctx, x, y - r * 0.42, r * 0.2, r * 0.13, 0, 0.7, false);
      if (boss) { ctx.beginPath(); ctx.moveTo(x - r * 0.38, y - r * 0.68); ctx.lineTo(x - r * 0.1, y - r * 0.55); ctx.moveTo(x + r * 0.38, y - r * 0.68); ctx.lineTo(x + r * 0.1, y - r * 0.55); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.48, 0, 0, Math.PI * 2);
      D.fs(ctx, hit ? '#fff' : boss ? '#ff5b3a' : '#19d3a2', 3);
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.95, r * 0.2, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(21,18,59,.18)'; ctx.fill();
      const n = boss ? 7 : 5;
      for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * (r * 2.1 / n); D.circ(ctx, px, y + r * 0.05, boss ? 4.5 : 3.5, (Math.floor(t * 6) + i) % 2 ? '#ffd23f' : '#fff', 2); }
      if (boss) for (const s of [-1, 1]) D.box(ctx, x + s * r * 0.95 - 6, y + r * 0.25, 12, 18, 4, '#9aa0bd', 2.5);
    } else {
      ctx.save(); ctx.translate(x, y); ctx.rotate(e.rot);
      ctx.beginPath();
      const n = e.shape.length;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r * e.shape[i], Math.sin(a) * r * e.shape[i]); }
      ctx.closePath(); D.fs(ctx, hit ? '#fff' : '#a596bd', 3);
      D.circ(ctx, -r * 0.3, -r * 0.2, r * 0.22, '#8a7ca3', 2); D.circ(ctx, r * 0.3, r * 0.3, r * 0.15, '#8a7ca3', 2);
      ctx.restore();
    }
    if ((e.k === 'tank' || e.k === 'fighter') && e.hp < e.max) {
      D.box(ctx, x - 20, y - r - 14, 40, 6, 3, 'rgba(21,18,59,.5)', 0);
      D.box(ctx, x - 20, y - r - 14, 40 * Math.max(0, e.hp / e.max), 6, 3, '#19d3a2', 1.5);
    }
  }
  function capsule(ctx, d, t) {
    const c = d.k === 'gun' ? '#ffd23f' : d.k === 'shield' ? '#59c8ff' : '#ff5b3a';
    const s = d.k === 'gun' ? 'P' : d.k === 'shield' ? 'K' : 'B';
    ctx.globalAlpha = 0.35; D.circ(ctx, d.x, d.y, 18 + Math.sin(t * 8) * 2, c, 0); ctx.globalAlpha = 1;
    D.circ(ctx, d.x, d.y, 13, c, 3);
    D.text(ctx, s, d.x, d.y + 1, 16, '#fff', { lw: 4, drop: false });
  }

  class Space {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.score = 0; this.wave = 0; this.gapT = 0.6; this.hearts = 3; this.wl = 1; this.inv = 0; this.shield = false; this.kills = 0;
      this.fireT = 0; this.tilt = 0; this.flash = 0; this.bossN = 0; this.boss = null; this.banner = null;
      this.pb = []; this.eb = []; this.en = []; this.drops = []; this.queue = []; this.keys = {}; this.drag = null;
      this.stars = [];
      for (let i = 0; i < 70; i++) this.stars.push({ x: U.rand(0, 360), y: U.rand(0, 900), s: U.rand(0.15, 1) });
      this.sx = 180; this.sy = 520;
    }
    resize(W, H) { this.H = H; if (!this.placed) { this.placed = true; this.sy = H - 130; } this.sy = Math.min(this.sy, H - 40); }
    diff() { return 1 + (this.wave - 1) * 0.09; }
    bspd() { return Math.min(250, 140 + this.wave * 6); }
    sched(t, fn) { this.queue.push({ t, fn }); }
    mk(k, x, y, o) {
      const d = this.diff();
      const base = { drone: [14, 1], fighter: [17, 5], tank: [26, 16], rock: [22, 3], pebble: [13, 1] }[k];
      const hp = Math.max(1, Math.round(base[1] * (k === 'drone' || k === 'pebble' ? 1 : d)));
      const e = Object.assign({ k, x, y, vx: 0, vy: 0, t: 0, hit: 0, r: base[0], hp, max: hp, ph: U.rand(0, 6), ft: U.rand(1, 2.4), rot: 0, vr: 0 }, o);
      if (k === 'rock' || k === 'pebble') { e.shape = rockShape(9); e.vr = U.rand(-2, 2); }
      this.en.push(e);
      return e;
    }
    nextWave() {
      const api = this.api;
      this.wave++;
      const w = this.wave, H = this.H;
      if (w % 5 === 0) {
        this.banner = { s: 'BOSS!', sub: 'Dalga ' + w, t: 0, c: '#ff5b3a' };
        [0, 0.35, 0.7].forEach((d) => this.sched(d, () => api.sfx.warn()));
        this.sched(1.3, () => this.spawnBoss());
        return;
      }
      this.banner = { s: 'DALGA ' + w, t: 0, c: '#ffd23f' };
      const pool = w < 2 ? ['line'] : w < 3 ? ['line', 'snake'] : w < 4 ? ['snake', 'vee', 'rocks'] : w < 7 ? ['line', 'snake', 'vee', 'rocks', 'fighters'] : ['snake', 'vee', 'rocks', 'fighters', 'tank', 'line'];
      const n = w >= 6 ? 2 : 1;
      let delay = 1;
      for (let i = 0; i < n; i++) { this.pattern(U.pick(pool), delay); delay += 3.2; }
      if (w === 2 || (w > 2 && w % 3 === 0)) this.giftAt = this.wave;
    }
    pattern(p, d0) {
      const w = this.wave, H = this.H;
      if (p === 'line') {
        const n = 5 + Math.min(4, Math.floor(w / 2)), x0 = U.rand(80, 280);
        for (let i = 0; i < n; i++) this.sched(d0 + i * 0.32, () => this.mk('drone', x0, -20, { b: 'fall', x0, vy: 120 + w * 4, amp: U.rand(30, 70), f: 2.2, fire: w >= 3 ? 3.2 : 0 }));
      } else if (p === 'snake') {
        const n = 8, left = Math.random() < 0.5, y0 = U.rand(160, Math.min(300, H * 0.4));
        for (let i = 0; i < n; i++) this.sched(d0 + i * 0.26, () => this.mk('drone', left ? -20 : 380, y0, { b: 'cross', y0, vx: (left ? 1 : -1) * (150 + w * 4), amp: 50, ph: i * 0.6, fire: w >= 4 ? 4 : 0 }));
      } else if (p === 'vee') {
        const n = w > 8 ? 7 : 5, c = (n - 1) / 2;
        for (let i = 0; i < n; i++) this.sched(d0 + Math.abs(i - c) * 0.25, () => this.mk('drone', 180 + (i - c) * 46, -20, { b: 'slot', st: 'in', sx: 180 + (i - c) * 46, sy: 160 + Math.abs(i - c) * 28, sway: 26, stay: 7 + Math.random() * 3, fire: 2.6 }));
      } else if (p === 'rocks') {
        const n = 6 + Math.min(6, Math.floor(w / 2));
        for (let i = 0; i < n; i++) this.sched(d0 + i * 0.45, () => this.mk('rock', U.rand(40, 320), -30, { b: 'rock', vx: U.rand(-45, 45), vy: U.rand(90, 150) }));
      } else if (p === 'fighters') {
        const n = w > 9 ? 4 : w > 6 ? 3 : 2;
        for (let i = 0; i < n; i++) { const sx = 60 + (240 / (n - 1 || 1)) * i; this.sched(d0 + i * 0.4, () => this.mk('fighter', sx, -30, { b: 'slot', st: 'in', sx, sy: 190 + (i % 2) * 40, sway: 30, stay: 10, fire: 2.2 })); }
      } else if (p === 'tank') {
        const n = w > 10 ? 2 : 1;
        for (let i = 0; i < n; i++) { const sx = n === 1 ? 180 : 110 + i * 140; this.sched(d0 + i * 0.6, () => this.mk('tank', sx, -40, { b: 'slot', st: 'in', sx, sy: 180, sway: 40, stay: 15, fire: 2.6 })); }
      }
    }
    spawnBoss() {
      this.bossN++;
      const hp = Math.round(150 + 110 * (this.bossN - 1));
      this.boss = this.mk('tank', 180, -90, { k: 'boss', b: 'boss', r: 50, hp, max: hp, st: 'in', pat: 0, patT: 3.2, shotT: 1.2, ang: 0 });
    }
    efire(e) {
      const sp = this.bspd(), a = Math.atan2(this.sy - e.y, this.sx - e.x);
      const shot = (ang, s, r) => this.eb.push({ x: e.x, y: e.y + e.r * 0.5, vx: Math.cos(ang) * (s || sp), vy: Math.sin(ang) * (s || sp), r: r || 5 });
      if (e.k === 'drone') shot(a);
      else if (e.k === 'fighter') { [-0.16, 0, 0.16].forEach((d) => shot(a + d)); }
      else if (e.k === 'tank') { for (let i = -2; i <= 2; i++) shot(a + i * 0.22, sp * 0.9, 6); }
      this.api.sfx.laser();
    }
    bossFire(e, dt) {
      const sp = this.bspd();
      e.patT -= dt; e.shotT -= dt;
      if (e.patT <= 0) { e.pat = (e.pat + 1) % 3; e.patT = 3.4; e.shotT = 0.4; }
      if (e.shotT > 0) return;
      const shot = (ang, s, r) => this.eb.push({ x: e.x, y: e.y + 10, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r: r || 5.5 });
      if (e.pat === 0) {
        const n = 12 + this.bossN * 2;
        for (let i = 0; i < n; i++) shot(e.ang + (i / n) * Math.PI * 2, sp * 0.75);
        e.ang += 0.17; e.shotT = 1.05; this.api.sfx.laser();
      } else if (e.pat === 1) {
        const a = Math.atan2(this.sy - e.y, this.sx - e.x);
        for (let i = -2; i <= 2; i++) shot(a + i * 0.2, sp);
        e.shotT = 0.62; this.api.sfx.laser();
      } else {
        e.ang += 0.36;
        shot(Math.PI / 2 + Math.sin(e.ang * 0.7) * 1.2, sp * 0.85, 5);
        shot(Math.PI / 2 - Math.sin(e.ang * 0.7) * 1.2, sp * 0.85, 5);
        e.shotT = 0.09;
      }
    }
    down(x, y, id) { if (!this.drag) this.drag = { id, x, y, sx: this.sx, sy: this.sy }; }
    move(x, y, id, pressed) {
      const d = this.drag;
      if (!d || d.id !== id) return;
      const nx = U.clamp(d.sx + (x - d.x) * 1.25, 16, 344), ny = U.clamp(d.sy + (y - d.y) * 1.25, 140, this.H - 36);
      this.tilt = U.clamp((nx - this.sx) * 0.06, -0.35, 0.35);
      this.sx = nx; this.sy = ny;
      if (nx === 16 || nx === 344) { d.x = x; d.sx = nx; }
      if (ny === 140 || ny === this.H - 36) { d.y = y; d.sy = ny; }
    }
    up(x, y, id) { if (this.drag && this.drag.id === id) this.drag = null; }
    key(code, dn) { this.keys[code] = dn; }
    fire() {
      const x = this.sx, y = this.sy - 22, L = this.wl;
      const b = (dx, a) => this.pb.push({ x: x + dx, y, vx: Math.sin(a) * 760, vy: -Math.cos(a) * 760 });
      if (L === 1) b(0, 0);
      else if (L === 2) { b(-6, 0); b(6, 0); }
      else if (L === 3) { b(0, 0); b(-8, -0.12); b(8, 0.12); }
      else if (L === 4) { b(-5, 0); b(5, 0); b(-10, -0.15); b(10, 0.15); }
      else { b(0, 0); b(-7, -0.07); b(7, 0.07); b(-12, -0.2); b(12, 0.2); }
    }
    hurt() {
      const api = this.api;
      if (this.inv > 0) return;
      if (this.shield) {
        this.shield = false; this.inv = 1.2;
        this.fx.ring(this.sx, this.sy, '#59c8ff', 16, 90, 0.5, 6); api.sfx.bonk(); api.vib(50); api.shake(5);
        this.eb.length = 0;
        return;
      }
      this.hearts--; this.inv = 1.8; this.wl = Math.max(1, this.wl - 1);
      api.sfx.hit(); api.vib(110); api.shake(10);
      this.fx.burst(this.sx, this.sy, ['#ff5b3a', '#ffd23f', '#fff'], 18, 240, 0.6, 5, 0, 's');
      this.eb = this.eb.filter((b) => (b.x - this.sx) ** 2 + (b.y - this.sy) ** 2 > 110 * 110);
      if (this.hearts <= 0) {
        const sk = api.skin();
        this.fx.burst(this.sx, this.sy, [sk.a, sk.b, '#ffd23f', '#fff'], 40, 340, 1, 6, 0, 's');
        this.fx.ring(this.sx, this.sy, '#fff', 12, 110, 0.5, 7);
        api.sfx.crash(); api.vib(160); api.shake(16);
        this.dead = true;
        api.over();
      }
    }
    kill(e, i) {
      const api = this.api;
      this.en.splice(i, 1);
      this.kills++;
      const boss = e.k === 'boss';
      const pts = boss ? 600 * this.bossN : PTS[e.k];
      this.score += pts; api.setScore(this.score);
      api.event('kill');
      const big = boss || e.k === 'tank' || e.k === 'rock';
      this.fx.burst(e.x, e.y, ['#ffd23f', '#ff9a3c', '#fff', e.k === 'drone' ? '#8b6bff' : '#ff5b3a'], big ? 26 : 12, big ? 280 : 200, 0.6, big ? 6 : 4, 0, 's');
      this.fx.ring(e.x, e.y, '#fff', 6, big ? 80 : 40, 0.3, 4);
      if (big) { api.sfx.boom(); api.shake(boss ? 16 : 6); api.vib(boss ? 200 : 30); } else { api.sfx.hit(); api.vib(8); }
      if (pts >= 30) this.fx.text(e.x, e.y - 20, '+' + pts, '#ffd23f', boss ? 34 : 20);
      if (e.k === 'rock') {
        for (const s of [-1, 1]) this.mk('pebble', e.x + s * 8, e.y, { b: 'rock', vx: s * U.rand(60, 110), vy: e.vy * 0.9 });
      }
      const coinN = boss ? 14 : e.k === 'tank' ? 4 : e.k === 'fighter' ? (Math.random() < 0.6 ? 1 : 0) : Math.random() < 0.14 ? 1 : 0;
      for (let k = 0; k < coinN; k++) this.drops.push({ k: 'coin', x: e.x + U.rand(-16, 16), y: e.y + U.rand(-10, 10), vy: U.rand(60, 130), vx: U.rand(-40, 40) });
      if (boss) {
        this.boss = null;
        this.drops.push({ k: 'gun', x: e.x, y: e.y, vy: 70 });
        this.banner = { s: 'BOSS YENİLDİ!', sub: '+' + pts, t: 0, c: '#19d3a2' };
        this.fx.confetti(180, this.H * 0.35, 70, 460);
        api.sfx.record(); api.event('boss');
        for (let k = 0; k < 5; k++) this.sched(0.12 * k, () => this.fx.burst(e.x + U.rand(-50, 50), e.y + U.rand(-20, 20), ['#ffd23f', '#ff5b3a', '#fff'], 14, 220, 0.6, 5, 0, 's'));
      } else if (this.giftAt === this.wave && !this.queue.length && this.en.length === 0) {
        this.giftAt = 0; this.drops.push({ k: 'gun', x: e.x, y: e.y, vy: 70 });
      } else if (Math.random() < 0.035) this.drops.push({ k: Math.random() < 0.55 ? 'shield' : 'bomb', x: e.x, y: e.y, vy: 70 });
    }
    take(d) {
      const api = this.api;
      if (d.k === 'coin') { api.addCoins(1); this.fx.spark(d.x, d.y, '#ffd23f', 5); return; }
      api.sfx.power(); api.vib(30); api.event('power');
      if (d.k === 'gun') {
        if (this.wl < 5) { this.wl++; this.fx.text(this.sx, this.sy - 50, 'SİLAH SEVİYE ' + this.wl, '#ffd23f', 20); }
        else { this.score += 100; this.api.setScore(this.score); this.fx.text(this.sx, this.sy - 50, '+100', '#ffd23f', 22); }
      } else if (d.k === 'shield') { this.shield = true; this.fx.text(this.sx, this.sy - 50, 'KALKAN!', '#59c8ff', 22); }
      else {
        this.flash = 0.35; this.eb.length = 0;
        this.fx.text(180, this.H * 0.45, 'BOMBA!', '#ff5b3a', 36);
        api.sfx.boom(); api.shake(12);
        for (let i = this.en.length - 1; i >= 0; i--) { const e = this.en[i]; e.hp -= 12; e.hit = 0.1; if (e.hp <= 0) this.kill(e, i); }
      }
    }
    update(dt) {
      const api = this.api, H = this.H, k = this.keys;
      this.t += dt;
      if (this.dead) { this.after(dt); return; }
      // keyboard steering
      const kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), ky = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
      if (kx || ky) { this.sx = U.clamp(this.sx + kx * 330 * dt, 16, 344); this.sy = U.clamp(this.sy + ky * 330 * dt, 140, H - 36); this.tilt = kx * 0.25; }
      this.tilt = U.damp(this.tilt, 0, 8, dt);
      this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt);
      // schedule
      for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; q.t -= dt; if (q.t <= 0) { this.queue.splice(i, 1); q.fn(); } }
      if (!this.queue.length && !this.en.length) {
        if (this.gapT <= 0) {
          this.gapT = this.wave ? 1.6 : 0.6;
          if (this.wave) { const b = 25 * this.wave; this.score += b; api.setScore(this.score); this.fx.text(180, H * 0.42, 'DALGA TEMİZ +' + b, '#19d3a2', 24); api.sfx.clear(2); api.event('wave'); }
          if (this.giftAt && this.giftAt === this.wave) { this.giftAt = 0; this.drops.push({ k: 'gun', x: U.clamp(this.sx, 80, 280), y: 130, vy: 80 }); }
        } else { this.gapT -= dt; if (this.gapT <= 0) this.nextWave(); }
      }
      // fire
      this.fireT -= dt;
      if (this.fireT <= 0) { this.fireT = 0.12; this.fire(); }
      for (let i = this.pb.length - 1; i >= 0; i--) { const b = this.pb[i]; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 80 || b.x < -10 || b.x > 370) this.pb.splice(i, 1); }
      // enemies
      for (let i = this.en.length - 1; i >= 0; i--) {
        const e = this.en[i];
        e.t += dt; e.hit = Math.max(0, e.hit - dt); e.rot += e.vr * dt;
        if (e.b === 'fall') { e.y += e.vy * dt; e.x = e.x0 + Math.sin(e.t * e.f + e.ph) * e.amp; }
        else if (e.b === 'cross') { e.x += e.vx * dt; e.y = e.y0 + Math.sin(e.t * 3 + e.ph) * e.amp; }
        else if (e.b === 'rock') { e.x += e.vx * dt; e.y += e.vy * dt; if ((e.x < e.r && e.vx < 0) || (e.x > 360 - e.r && e.vx > 0)) e.vx *= -1; }
        else if (e.b === 'slot') {
          if (e.st === 'in') { e.x = U.damp(e.x, e.sx, 3, dt); e.y = U.damp(e.y, e.sy, 2.6, dt); if (Math.abs(e.y - e.sy) < 5) { e.st = 'hold'; e.t0 = e.t; } }
          else if (e.st === 'hold') { e.x = e.sx + Math.sin((e.t - e.t0) * 1.3 + e.ph) * e.sway; e.y = e.sy + Math.sin(e.t * 2 + e.ph) * 6; if (e.t - e.t0 > e.stay) { e.st = 'out'; e.vx = (this.sx - e.x) * 0.5; e.vy = 40; } }
          else { e.vy += 380 * dt; e.x += e.vx * dt; e.y += e.vy * dt; }
        } else if (e.b === 'boss') {
          if (e.st === 'in') { e.y = U.damp(e.y, 200, 1.6, dt); if (e.y > 194) { e.st = 'fight'; e.t0 = e.t; } }
          else { e.x = 180 + Math.sin((e.t - e.t0) * 0.6) * 110; e.y = 200 + Math.sin(e.t * 1.1) * 18; this.bossFire(e, dt); }
        }
        if (e.fire && e.y > 120 && e.y < H * 0.7 && e.st !== 'out') { e.ft -= dt; if (e.ft <= 0) { e.ft = e.fire * U.rand(0.8, 1.3); this.efire(e); } }
        if (e.y > H + 50 || e.x < -60 || e.x > 420) { this.en.splice(i, 1); continue; }
        // player bullets
        let dead = false;
        for (let j = this.pb.length - 1; j >= 0; j--) {
          const b = this.pb[j];
          const rr = e.k === 'boss' || e.k === 'tank' ? e.r * 1.2 : e.r + 3;
          if (Math.abs(b.x - e.x) < rr && Math.abs(b.y - e.y) < (e.k === 'boss' || e.k === 'tank' ? e.r * 0.6 : e.r + 4)) {
            this.pb.splice(j, 1);
            if (e.st === 'in' && e.k === 'boss') continue;
            e.hp--; e.hit = 0.06;
            this.fx.spark(b.x, b.y, '#fff', 3);
            if (e.hp <= 0) { this.kill(e, i); dead = true; break; }
          }
        }
        if (dead) continue;
        if (this.inv <= 0 && (e.x - this.sx) ** 2 + (e.y - this.sy) ** 2 < (e.r * (e.k === 'boss' ? 0.9 : 0.8) + SR + 4) ** 2) {
          if (e.k !== 'boss' && e.k !== 'tank') { this.kill(e, i); }
          this.hurt();
          if (this.dead) return;
        }
      }
      // enemy bullets
      for (let i = this.eb.length - 1; i >= 0; i--) {
        const b = this.eb[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y > H + 20 || b.y < 60 || b.x < -20 || b.x > 380) { this.eb.splice(i, 1); continue; }
        if (this.inv <= 0 && (b.x - this.sx) ** 2 + (b.y - this.sy) ** 2 < (SR + b.r) ** 2) { this.eb.splice(i, 1); this.hurt(); if (this.dead) return; }
      }
      // drops
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        const dx = this.sx - d.x, dy = this.sy - d.y, dd = Math.hypot(dx, dy);
        if (d.k === 'coin' && dd < 120) { d.x += (dx / dd) * 480 * dt; d.y += (dy / dd) * 480 * dt; }
        else { d.y += d.vy * dt; if (d.vx) { d.x += d.vx * dt; d.vx *= Math.pow(0.1, dt); } }
        if (dd < (d.k === 'coin' ? 20 : 30)) { this.drops.splice(i, 1); this.take(d); continue; }
        if (d.y > H + 30) this.drops.splice(i, 1);
      }
      for (const s of this.stars) { s.y += (30 + 140 * s.s) * dt; if (s.y > H) { s.y = -4; s.x = U.rand(0, 360); } }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.5) this.banner = null; }
      this.fx.update(dt);
    }
    revive() {
      this.dead = false; this.hearts = 2; this.inv = 2.5; this.eb.length = 0; this.drag = null;
      for (let i = this.en.length - 1; i >= 0; i--) if (this.en[i].k !== 'boss' && (this.en[i].x - this.sx) ** 2 + (this.en[i].y - this.sy) ** 2 < 140 * 140) this.en.splice(i, 1);
    }
    after(dt) { this.t += dt; this.fx.update(dt); for (const s of this.stars) { s.y += (30 + 140 * s.s) * dt * 0.3; if (s.y > this.H) s.y = -4; } }
    idle(dt) { this.t += dt; for (const s of this.stars) { s.y += (30 + 140 * s.s) * dt; if (s.y > this.H) { s.y = -4; s.x = U.rand(0, 360); } } this.sx = 180 + Math.sin(this.t * 1.4) * 30; this.tilt = Math.cos(this.t * 1.4) * 0.12; }
    draw(ctx) {
      const api = this.api, H = this.H, t = this.t;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d0a2b'); g.addColorStop(1, '#2a1a5e');
      ctx.fillStyle = g; ctx.fillRect(-20, -20, 400, H + 40);
      D.circ(ctx, 300, ((t * 8) % (H + 300)) - 120, 46, '#3b2a7a', 0);
      D.circ(ctx, 286, ((t * 8) % (H + 300)) - 132, 12, '#46348c', 0);
      ctx.fillStyle = '#fff';
      for (const s of this.stars) { ctx.globalAlpha = 0.3 + s.s * 0.7; ctx.fillRect(s.x, s.y, 1 + s.s * 2, 1 + s.s * 2 + (s.s > 0.8 ? 3 : 0)); }
      ctx.globalAlpha = 1;
      for (const d of this.drops) { if (d.k === 'coin') D.coin(ctx, d.x, d.y, 8, t + d.x * 0.02); else capsule(ctx, d, t); }
      for (const e of this.en) enemy(ctx, e, t);
      for (const b of this.pb) D.box(ctx, b.x - 2.5, b.y - 8, 5, 15, 2.5, '#ffd23f', 2);
      if (!this.dead) {
        const blink = this.inv > 0 && Math.floor(this.inv * 12) % 2 === 0;
        if (!blink) ship(ctx, this.sx, this.sy, api.skin(), t, this.tilt);
        if (this.shield) { ctx.globalAlpha = 0.55 + Math.sin(t * 6) * 0.15; D.circ(ctx, this.sx, this.sy - 2, 30, 'rgba(89,200,255,.15)', 3, '#9ef0ff'); ctx.globalAlpha = 1; }
        if (this.drag) D.circ(ctx, this.sx, this.sy, 3, '#fff', 1.5);
      }
      for (const b of this.eb) { D.circ(ctx, b.x, b.y, b.r + 1.5, '#ff4fa3', 2); D.circ(ctx, b.x, b.y, b.r * 0.45, '#fff', 0); }
      this.fx.draw(ctx);
      if (this.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (this.flash / 0.35) * 0.8 + ')'; ctx.fillRect(-20, -20, 400, H + 40); }
      // hud row
      for (let i = 0; i < 3; i++) D.heart(ctx, 28 + i * 32, 126, 17, i < this.hearts ? '#ff5b3a' : 'rgba(255,255,255,.18)', i < this.hearts ? 2.5 : 0);
      for (let i = 0; i < 5; i++) D.box(ctx, 284 + i * 13, 113, 9, 14, 3, i < this.wl ? '#ffd23f' : 'rgba(255,255,255,.18)', i < this.wl ? 2 : 0);
      if (this.boss) {
        const b = this.boss;
        D.box(ctx, 100, 113, 160, 14, 7, 'rgba(255,255,255,.15)', 0);
        D.box(ctx, 100, 113, 160 * Math.max(0, b.hp / b.max), 14, 7, '#ff5b3a', 2);
        D.text(ctx, 'BOSS', 180, 121, 12, '#fff', { lw: 3, drop: false });
      } else if (this.wave) D.text(ctx, 'Dalga ' + this.wave, 180, 121, 16, '#fff', { lw: 4 });
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.22);
        ctx.globalAlpha = b.t > 1.15 ? Math.max(0, 1 - (b.t - 1.15) / 0.35) : 1;
        ctx.save(); ctx.translate(180, H * 0.4); const s = U.easeOutBack(k); ctx.scale(s, s);
        D.text(ctx, b.s, 0, 0, 40, b.c, { lw: 9 }); if (b.sub) D.text(ctx, b.sub, 0, 40, 22, '#fff', { lw: 6 });
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'space', name: 'Uzay Savaşı', tag: 'Nişancı', short: 'Dalgaları temizle', color: '#2a1a5e',
    desc: 'Gemin kendi kendine ateş eder; sen sadece sürükle ve kurşunlardan kaç. Silahını güçlendir, her beşinci dalgada boss’u indir!',
    how: ['Parmağını sürükle: gemi aynı yönde kayar', 'Pembe kurşunlardan ve uzaylılardan kaç', 'P kapsülü silahını güçlendirir'],
    coinDiv: 60, coinsHud: true, passStart: true,
    ms: [400, 1200, 2500],
    mev: [{ e: 'kill', n: [40, 100, 200], t: 'toplam {n} düşman indir' }, { e: 'wave', n: [3, 6, 10], t: 'toplam {n} dalga temizle' }, { e: 'boss', n: [1, 1, 2], t: '{n} boss yen' }],
    ach: { t: 'Galaksi koruyucusu', n: 5000 },
    create: (api) => new Space(api),
    art(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d0a2b'); g.addColorStop(1, '#2a1a5e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 24; i++) { const x = (i * 73) % w, y = ((i * 41 + t * (20 + (i % 3) * 25)) % h); ctx.globalAlpha = 0.4 + (i % 3) * 0.2; ctx.fillRect(x, y, 2, 2); }
      ctx.globalAlpha = 1;
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2 - 90 * k, 0); ctx.scale(k, k);
      for (let i = 0; i < 3; i++) enemy(ctx, { k: 'drone', x: 40 + i * 50, y: 30 + Math.sin(t * 2 + i) * 6, r: 13, hit: 0, ph: i, hp: 1, max: 1 }, t);
      const sx = 90 + Math.sin(t * 1.6) * 40;
      for (let i = 0; i < 3; i++) { const by = 92 - ((t * 160 + i * 30) % 80); D.box(ctx, sx - 2.5, by, 5, 13, 2.5, '#ffd23f', 2); }
      D.circ(ctx, 150, 70 + Math.sin(t * 3) * 6, 6, '#ff4fa3', 2);
      ship(ctx, sx, 106, TB.skin(t), t, Math.cos(t * 1.6) * 0.15);
      ctx.restore();
    },
  });
})();
