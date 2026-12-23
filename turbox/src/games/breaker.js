/* Tuğla Kırıcı — drag the paddle, release to launch, smash every brick; catch power capsules */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const COLS = 8, BW = 40, BHT = 20, GAP = 2, BX0 = 13, BY0 = 132, BALL = 8;
  const HPC = ['#19d3a2', '#59c8ff', '#ffd23f', '#ff7ac6', '#ff5b3a'];
  const POW = {
    multi: { c: '#59c8ff', s: '3x' }, wide: { c: '#19d3a2', s: '<>' }, fire: { c: '#ff5b3a', s: 'A' }, slow: { c: '#8b6bff', s: 'Y' }, life: { c: '#ff7ac6', s: '+1' },
  };

  function brick(ctx, x, y, b, t) {
    if (b.steel) { D.box(ctx, x, y, BW, BHT, 5, '#9aa0bd', 2.5); ctx.fillStyle = '#c3c7dc'; ctx.fillRect(x + 5, y + 4, BW - 10, 3); D.circ(ctx, x + 6, y + BHT - 6, 1.8, INK, 0); D.circ(ctx, x + BW - 6, y + BHT - 6, 1.8, INK, 0); return; }
    const col = HPC[Math.min(HPC.length - 1, b.hp - 1)];
    const fl = b.hit > 0 ? '#fff' : col;
    D.box(ctx, x, y, BW, BHT, 5, fl, 2.5);
    ctx.fillStyle = U.shade(col, 0.4); ctx.fillRect(x + 5, y + 3, BW - 10, 3);
    ctx.fillStyle = U.shade(col, -0.2); ctx.fillRect(x + 5, y + BHT - 6, BW - 10, 3);
    if (b.max > 1 && b.hp < b.max) { ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 12, y + 3); ctx.lineTo(x + 17, y + 10); ctx.lineTo(x + 14, y + 17); if (b.max - b.hp > 1) { ctx.moveTo(x + 28, y + 3); ctx.lineTo(x + 25, y + 11); } ctx.stroke(); }
  }

  class Breaker {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.lvl = 1; this.lives = 3; this.score = 0; this.combo = 0;
      this.px = 180; this.pw = 84; this.wide = 0; this.fire = 0; this.slow = 0; this.balls = []; this.caps = []; this.banner = null;
      this.build();
      this.attach();
    }
    resize(W, H) {
      this.py = H - 104;
      const by = BY0 + Math.max(0, (H - 680) * 0.4), d = by - (this.by0 || BY0);
      if (d) for (const b of this.bricks) b.y += d;
      this.by0 = by;
    }
    build() {
      const L = this.lvl, rows = Math.min(10, 5 + Math.floor(L / 2));
      const kind = (L - 1) % 5;
      this.bricks = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
        let on = true;
        if (kind === 1) on = (r + c) % 2 === 0 || r < 2;
        if (kind === 2) on = Math.abs(c - 3.5) <= r * 0.75 + 0.5;
        if (kind === 3) on = Math.abs(c - 3.5) + Math.abs(r - rows / 2) < rows / 2 + 1.2;
        if (kind === 4) on = c !== 3 && c !== 4 || r % 3 === 0;
        if (!on) continue;
        const hp = U.clamp(1 + Math.floor((rows - r - 1) / 3) + Math.floor((L - 1) / 3) - (Math.random() < 0.3 ? 1 : 0), 1, 5);
        const steel = L >= 3 && r === rows - 1 && (c === 0 || c === 7) && L % 2 === 1;
        this.bricks.push({ x: BX0 + c * (BW + GAP), y: (this.by0 || BY0) + r * (BHT + GAP), hp, max: hp, hit: 0, steel });
      }
    }
    attach() { this.balls = [{ x: this.px, y: 0, vx: 0, vy: 0, stuck: true, trail: [] }]; this.combo = 0; }
    speed() { return Math.min(760, 470 + this.lvl * 20 + this.t * 1.2) * (this.slow > 0 ? 0.65 : 1); }
    launch() {
      for (const b of this.balls) if (b.stuck) {
        const a = -Math.PI / 2 + U.rand(-0.35, 0.35), s = this.speed();
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.stuck = false;
        this.api.sfx.jump(1.2);
      }
    }
    down(x) { this.tx = x; }
    move(x, y, id, pressed) { if (pressed) this.tx = x; }
    up(x) { if (x >= 0) this.launch(); }
    key(code, dn) { this.keys = this.keys || {}; this.keys[code] = dn; if (dn && (code === 'Space' || code === 'ArrowUp')) this.launch(); }
    update(dt) {
      this.t += dt;
      const api = this.api, H = api.H, k = this.keys || {};
      if (k.ArrowLeft || k.KeyA) this.tx = (this.tx == null ? this.px : this.tx) - 520 * dt;
      if (k.ArrowRight || k.KeyD) this.tx = (this.tx == null ? this.px : this.tx) + 520 * dt;
      this.wide = Math.max(0, this.wide - dt); this.fire = Math.max(0, this.fire - dt); this.slow = Math.max(0, this.slow - dt);
      this.pw = U.damp(this.pw, this.wide > 0 ? 128 : 84, 10, dt);
      if (this.tx != null) { this.tx = U.clamp(this.tx, this.pw / 2 + 6, 354 - this.pw / 2); this.px = U.damp(this.px, this.tx, 30, dt); }
      this.px = U.clamp(this.px, this.pw / 2 + 6, 354 - this.pw / 2);
      for (const br of this.bricks) br.hit = Math.max(0, br.hit - dt);
      const sp = this.speed();
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.stuck) { b.x = this.px; b.y = this.py - BALL - 9; continue; }
        const cur = Math.hypot(b.vx, b.vy) || 1;
        b.vx *= sp / cur; b.vy *= sp / cur;
        const steps = Math.ceil((sp * dt) / 6);
        for (let s = 0; s < steps; s++) { if (this.stepBall(b, dt / steps)) break; }
        b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift();
        if (b.y > H + 30) this.balls.splice(i, 1);
      }
      if (!this.balls.length) {
        this.lives--; this.combo = 0;
        api.sfx.bonk(); api.vib(80); api.shake(6);
        if (this.lives <= 0) { api.over(); return; }
        this.banner = { s: 'TOP KAÇTI', t: 0, c: '#ff5b3a' };
        this.attach();
      }
      for (let i = this.caps.length - 1; i >= 0; i--) {
        const c = this.caps[i];
        c.y += 170 * dt;
        if (c.y > this.py - 10 && c.y < this.py + 18 && Math.abs(c.x - this.px) < this.pw / 2 + 14) { this.caps.splice(i, 1); this.power(c.k); continue; }
        if (c.y > H + 30) this.caps.splice(i, 1);
      }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.3) this.banner = null; }
      if (!this.bricks.some((b) => !b.steel)) this.nextLevel();
      this.fx.update(dt);
    }
    stepBall(b, h) {
      const api = this.api;
      b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < BALL + 6) { b.x = BALL + 6; b.vx = Math.abs(b.vx); api.sfx.tick(); }
      if (b.x > 354 - BALL) { b.x = 354 - BALL; b.vx = -Math.abs(b.vx); api.sfx.tick(); }
      if (b.y < 104 + BALL) { b.y = 104 + BALL; b.vy = Math.abs(b.vy); api.sfx.tick(); }
      if (b.vy > 0 && b.y + BALL >= this.py && b.y - BALL <= this.py + 14 && Math.abs(b.x - this.px) < this.pw / 2 + BALL) {
        const off = U.clamp((b.x - this.px) / (this.pw / 2), -1, 1);
        const a = -Math.PI / 2 + off * 1.05, s = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.y = this.py - BALL;
        if (this.combo >= 5) api.event('combo5');
        this.combo = 0;
        api.sfx.bounce(1.4); api.vib(8);
        this.paddleHit = 0.12;
        return false;
      }
      for (let j = this.bricks.length - 1; j >= 0; j--) {
        const br = this.bricks[j];
        const cx = U.clamp(b.x, br.x, br.x + BW), cy = U.clamp(b.y, br.y, br.y + BHT);
        const dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy > BALL * BALL) continue;
        const pierce = this.fire > 0 && !br.steel;
        if (!pierce) {
          const ox = Math.min(b.x + BALL - br.x, br.x + BW - (b.x - BALL)), oy = Math.min(b.y + BALL - br.y, br.y + BHT - (b.y - BALL));
          if (ox < oy) { b.vx = b.x < br.x + BW / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); }
          else { b.vy = b.y < br.y + BHT / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); }
          if (Math.abs(b.vy) < Math.hypot(b.vx, b.vy) * 0.3) b.vy = Math.sign(b.vy || 1) * Math.hypot(b.vx, b.vy) * 0.3;
        }
        this.hitBrick(j, br, b);
        return !pierce;
      }
      return false;
    }
    hitBrick(j, br, b) {
      const api = this.api;
      if (br.steel) { api.sfx.rim(); br.hit = 0.1; return; }
      br.hp -= this.fire > 0 ? 3 : 1; br.hit = 0.08;
      this.combo++;
      if (br.hp <= 0) {
        this.bricks.splice(j, 1);
        const pts = 10 * br.max + Math.min(this.combo, 20) * 2;
        this.score += pts; this.api.setScore(this.score);
        const cx = br.x + BW / 2, cy = br.y + BHT / 2, col = HPC[Math.min(HPC.length - 1, br.max - 1)];
        this.fx.burst(cx, cy, [col, '#fff'], 10, 170, 0.5, 5, 400, 's');
        if (this.combo > 2 && this.combo % 3 === 0) this.fx.text(cx, cy, 'KOMBO x' + this.combo, '#ffd23f', 20);
        api.sfx.point(this.combo); api.vib(10); api.event('brick');
        if (Math.random() < 0.16) {
          const r = Math.random();
          const k = r < 0.3 ? 'multi' : r < 0.55 ? 'wide' : r < 0.75 ? 'fire' : r < 0.93 ? 'slow' : 'life';
          this.caps.push({ x: cx, y: cy, k });
        }
      } else { this.score += 5; this.api.setScore(this.score); api.sfx.tick(); }
    }
    power(k) {
      const api = this.api;
      api.sfx.power(); api.vib(30);
      this.fx.text(this.px, this.py - 40, { multi: 'ÇOKLU TOP!', wide: 'GENİŞ RAKET!', fire: 'ATEŞ TOPU!', slow: 'YAVAŞ ÇEKİM', life: '+1 CAN' }[k], POW[k].c, 22);
      if (k === 'multi') {
        const add = [];
        for (const b of this.balls.slice(0, 3)) for (const da of [-0.5, 0.5]) {
          const a = Math.atan2(b.vy, b.vx) + da, s = Math.hypot(b.vx, b.vy) || this.speed();
          add.push({ x: b.x, y: b.stuck ? b.y - 2 : b.y, vx: Math.cos(a) * s, vy: -Math.abs(Math.sin(a) * s), stuck: false, trail: [] });
        }
        this.balls.push(...add.slice(0, 6));
      }
      if (k === 'wide') this.wide = 12;
      if (k === 'fire') this.fire = 6;
      if (k === 'slow') this.slow = 8;
      if (k === 'life') this.lives = Math.min(5, this.lives + 1);
      api.event('power');
    }
    nextLevel() {
      const api = this.api;
      const bonus = 100 * this.lvl;
      this.score += bonus; api.setScore(this.score);
      this.lvl++;
      this.banner = { s: 'BÖLÜM ' + this.lvl, sub: '+' + bonus, t: 0, c: '#ffd23f' };
      this.fx.confetti(180, 300, 50, 420);
      api.sfx.record(); api.vib(50); api.event('level');
      this.caps.length = 0;
      this.build(); this.attach();
    }
    revive() { this.lives = 1; this.caps.length = 0; this.attach(); }
    after(dt) { this.t += dt; this.fx.update(dt); }
    idle(dt) { this.t += dt; this.px = 180 + Math.sin(this.t * 1.5) * 60; for (const b of this.balls) if (b.stuck) { b.x = this.px; b.y = this.py - BALL - 9; } }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t;
      ctx.fillStyle = '#0f6e78'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      for (let i = -H; i < 400; i += 34) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 17, 0); ctx.lineTo(i + 17 + H, H); ctx.lineTo(i + H, H); ctx.fill(); }
      D.box(ctx, -10, 96, 16, H, 6, '#ffd23f', 3); D.box(ctx, 354, 96, 16, H, 6, '#ffd23f', 3); D.box(ctx, -10, 92, 380, 12, 6, '#ffd23f', 3);
      for (const br of this.bricks) brick(ctx, br.x, br.y, br, t);
      for (const c of this.caps) {
        const p = POW[c.k];
        D.box(ctx, c.x - 17, c.y - 9, 34, 18, 9, p.c, 2.5);
        D.text(ctx, p.s, c.x, c.y + 1, 13, '#fff', { lw: 3.5, drop: false });
      }
      const sk = api.skin();
      const ph = this.paddleHit > 0 ? (this.paddleHit -= 0.016, 3) : 0;
      D.box(ctx, this.px - this.pw / 2 + 3, this.py + 6, this.pw, 16, 8, 'rgba(21,18,59,.3)', 0);
      D.box(ctx, this.px - this.pw / 2, this.py + ph, this.pw, 16, 8, sk.a, 3);
      ctx.fillStyle = sk.b; ctx.fillRect(this.px - this.pw / 2 + 10, this.py + ph + 4, this.pw - 20, 4);
      for (const b of this.balls) {
        for (let i = 0; i < b.trail.length; i++) { const p = b.trail[i]; ctx.globalAlpha = (i / b.trail.length) * 0.4; D.circ(ctx, p[0], p[1], BALL * (0.4 + (i / b.trail.length) * 0.5), this.fire > 0 ? '#ff9a3c' : '#fff', 0); }
        ctx.globalAlpha = 1;
        if (this.fire > 0) D.circ(ctx, b.x, b.y, BALL + 5, 'rgba(255,154,60,.5)', 0);
        D.circ(ctx, b.x, b.y, BALL, this.fire > 0 ? '#ffd23f' : '#fff', 3);
      }
      for (let i = 0; i < this.lives; i++) D.heart(ctx, 28 + i * 32, 124, 16, '#ff5b3a', 2.5);
      D.text(ctx, 'Bölüm ' + this.lvl, 340, 116, 16, '#fff', { align: 'right', lw: 4 });
      if (this.balls.some((b) => b.stuck) && Math.floor(t * 2) % 2 === 0) D.text(ctx, 'Bırak ve fırlat', 180, this.py + 50, 18, '#fff', { lw: 5 });
      this.fx.draw(ctx);
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.2);
        ctx.globalAlpha = b.t > 1 ? Math.max(0, 1 - (b.t - 1) / 0.3) : 1;
        ctx.save(); ctx.translate(180, H * 0.55); ctx.scale(U.easeOutBack(k), U.easeOutBack(k));
        D.text(ctx, b.s, 0, 0, 40, b.c, { lw: 9 }); if (b.sub) D.text(ctx, b.sub, 0, 40, 24, '#fff', { lw: 6 });
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'breaker', name: 'Tuğla Kırıcı', tag: 'Arcade', short: 'Hepsini kır', color: '#19d3a2',
    desc: 'Raketi sürükle, topu fırlat, renkli tuğlaları paramparça et. Kapsülleri yakala: çoklu top, ateş topu, geniş raket!',
    how: ['Parmağını sürükleyerek raketi oynat', 'Bırakınca top fırlar', 'Düşen kapsülleri raketle yakala'],
    coinDiv: 40, coinsHud: false,
    ms: [400, 1000, 2000],
    mev: [{ e: 'brick', n: [30, 70, 140], t: 'toplam {n} tuğla kır' }, { e: 'power', n: [2, 4, 7], t: '{n} kapsül yakala' }, { e: 'level', n: [1, 2, 3], t: '{n} bölüm bitir' }],
    ach: { t: 'Yıkım ustası', n: 4000 },
    create: (api) => new Breaker(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#0f6e78'; ctx.fillRect(0, 0, w, h);
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2 - 75 * k, 0); ctx.scale(k, k);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if (!(r === 3 && c === 1)) brick(ctx, 7 + c * 47, 12 + r * 23, { hp: 4 - r, max: 4 - r, hit: 0 }, t);
      const px = 75 + Math.sin(t * 1.3) * 36, q = Math.abs(Math.sin(t * 2.6));
      D.circ(ctx, px + Math.cos(t * 2.6) * 10, 110 - q * 18, 7, '#fff', 2.5);
      const sk = TB.skin(t);
      D.box(ctx, px - 28, 118, 56, 12, 6, sk.a, 2.5);
      ctx.fillStyle = sk.b; ctx.fillRect(px - 18, 122, 36, 3);
      ctx.restore();
    },
  });
})();
