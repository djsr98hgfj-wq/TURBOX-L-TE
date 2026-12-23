/* Smaç — pull back and release to shoot; clean swishes and streaks multiply your points */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const BR = 20, G = 1500, RIM = 34, RIMR = 5;

  function ball(ctx, x, y, r, rot, fire) {
    if (fire) { for (let i = 0; i < 3; i++) D.circ(ctx, x + U.rand(-4, 4), y + U.rand(-4, 4), r * (1.25 - i * 0.1), i ? '#ffd23f' : 'rgba(255,91,58,.6)', 0); }
    D.circ(ctx, x, y, r, '#ff9a3c', 3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 1.3, 0, r * 0.95, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 1.3, 0, r * 0.95, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r * 0.7, Math.PI * 1.1, Math.PI * 1.45); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
  }
  function hoop(ctx, hx, hy, net, back) {
    const bx = hx + RIM + 12;
    if (back) {
      D.box(ctx, bx, hy - 96, 12, 118, 4, '#fff', 3);
      ctx.strokeStyle = '#ff5b3a'; ctx.lineWidth = 3; ctx.strokeRect(bx + 2, hy - 56, 8, 34);
      D.box(ctx, hx + RIM - 6, hy - 4, bx - (hx + RIM - 6) + 2, 8, 3, '#9aa0bd', 2.5);
      ctx.fillStyle = 'rgba(21,18,59,.25)'; ctx.fillRect(bx + 4, hy + 22, 6, 400);
      D.box(ctx, bx - 2, hy + 18, 10, 500, 3, '#6b6f8f', 3);
      return;
    }
    const s = 1 + net * 0.35;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2;
    const top = hy + 3, bot = hy + 46 * s, l0 = hx - RIM + 2, r0 = hx + RIM - 2, l1 = hx - RIM * 0.55, r1 = hx + RIM * 0.55;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const k = i / 6; ctx.moveTo(U.lerp(l0, r0, k), top); ctx.lineTo(U.lerp(l1, r1, k) + Math.sin(net * 9 + i) * net * 4, bot); }
    for (let j = 1; j <= 3; j++) { const k = j / 3.4, y = U.lerp(top, bot, k); ctx.moveTo(U.lerp(l0, l1, k), y); ctx.lineTo(U.lerp(r0, r1, k), y); }
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx, hy, RIM, 7, 0, 0, Math.PI * 2); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#ff5b3a'; ctx.stroke();
  }

  class Hoops {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.score = 0; this.lives = 3; this.streak = 0; this.made = 0; this.net = 0;
      this.hx = 258; this.hy = 300; this.hvy = 0; this.hbase = 300;
      this.b = null; this.aim = null; this.msg = null; this.wait = 0;
    }
    resize(W, H) { this.floorY = H - 70; if (!this.b) { this.hbase = this.hy = H * 0.36; this.spawn(true); } }
    spawn(first) {
      const H = this.api.H;
      this.b = { x: first ? 92 : U.rand(50, 150), y: this.floorY - BR, vx: 0, vy: 0, rot: 0, live: false, rim: false, scored: false, prevY: 0, rest: 0 };
      this.b.prevY = this.b.y;
    }
    moveHoop() {
      const H = this.api.H;
      this.hx = U.rand(210, 286);
      this.hbase = U.rand(H * 0.24, H * 0.46);
      this.hy = this.hbase;
      this.hmove = this.made >= 8 ? Math.min(70, 20 + (this.made - 8) * 4) : 0;
      this.hphase = Math.random() * 6;
    }
    down(x, y) { if (this.b && !this.b.live && this.wait <= 0) this.aim = { sx: x, sy: y, x, y }; }
    move(x, y) { if (this.aim) { this.aim.x = x; this.aim.y = y; } }
    up(x) {
      const a = this.aim;
      this.aim = null;
      if (!a || x < 0 || !this.b || this.b.live) return;
      const v = this.vel(a);
      if (!v) return;
      Object.assign(this.b, { vx: v[0], vy: v[1], live: true, spin: v[0] * 0.02 });
      this.api.sfx.whoosh(); this.api.vib(10);
    }
    vel(a) {
      let dx = a.sx - a.x, dy = a.sy - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 18 || dy > -6) return null;
      const m = Math.min(len, 210) / len;
      return [dx * m * 6.4, dy * m * 6.4];
    }
    key() {}
    resolve(scored) {
      const api = this.api;
      if (!scored) {
        this.lives--; this.streak = 0;
        this.msg = { s: this.lives > 0 ? 'KAÇTI!' : 'TOP BİTTİ', c: '#ff5b3a', t: 0 };
        api.sfx.bonk(); api.vib(40); api.shake(4);
        if (this.lives <= 0) { api.over(); return; }
      }
      this.wait = 0.45;
    }
    update(dt) {
      this.t += dt;
      const api = this.api, H = api.H;
      if (this.hmove) this.hy = this.hbase + Math.sin(this.t * 1.6 + this.hphase) * this.hmove;
      this.net = Math.max(0, this.net - dt * 2.5);
      if (this.msg) { this.msg.t += dt; if (this.msg.t > 1) this.msg = null; }
      if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { if (this.b && this.b.scored) this.moveHoop(); this.spawn(false); } }
      const b = this.b;
      if (b && b.live) {
        const steps = 3, h = dt / steps;
        for (let s = 0; s < steps && b.live; s++) this.physics(b, h);
      }
      this.fx.update(dt);
    }
    physics(b, h) {
      const api = this.api, H = api.H;
      b.prevY = b.y;
      b.vy += G * h;
      b.x += b.vx * h; b.y += b.vy * h;
      b.rot += b.spin * h * 3;
      for (const rx of [this.hx - RIM, this.hx + RIM]) {
        const dx = b.x - rx, dy = b.y - this.hy, d = Math.hypot(dx, dy);
        if (d < BR + RIMR && d > 0) {
          const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; }
          b.x = rx + nx * (BR + RIMR); b.y = this.hy + ny * (BR + RIMR);
          if (!b.rim) api.sfx.rim();
          b.rim = true;
        }
      }
      const bx = this.hx + RIM + 12;
      if (b.x + BR > bx && b.x - BR < bx + 12 && b.y > this.hy - 96 && b.y < this.hy + 22) {
        if (b.vx > 0 && b.x < bx + 6) { b.x = bx - BR; b.vx *= -0.55; api.sfx.thud(); b.rim = true; }
        else if (b.vx < 0 && b.x > bx + 6) { b.x = bx + 12 + BR; b.vx *= -0.55; }
      }
      if (!b.scored && b.vy > 0 && b.prevY < this.hy && b.y >= this.hy && Math.abs(b.x - this.hx) < RIM - BR * 0.45) {
        b.scored = true; this.made++;
        this.streak++;
        const mult = Math.min(3, this.streak);
        const pts = (b.rim ? 10 : 20) * mult;
        this.score += pts; api.setScore(this.score);
        this.net = 1;
        this.fx.burst(this.hx, this.hy + 20, ['#ffd23f', '#fff', '#ff5b3a'], b.rim ? 10 : 22, 220, 0.6, 5, 300, 'r');
        this.fx.text(this.hx, this.hy - 50, '+' + pts, '#ffd23f', 30);
        this.msg = { s: b.rim ? (mult > 1 ? 'SERİ x' + mult : 'BASKET!') : 'TERTEMİZ!', c: b.rim ? '#fff' : '#19d3a2', t: 0 };
        if (b.rim) api.sfx.combo(this.streak); else { api.sfx.swish(); api.event('swish'); }
        api.vib(b.rim ? 20 : 35); api.event('basket');
        if (this.streak === 3) { api.sfx.power(); this.fx.text(180, this.hy + 120, 'ATEŞ MODU!', '#ff5b3a', 32); }
      }
      if (b.y + BR > this.floorY) {
        b.y = this.floorY - BR; b.vy *= -0.55; b.vx *= 0.8;
        if (Math.abs(b.vy) > 120) api.sfx.thud();
        if (Math.abs(b.vy) < 60) b.rest += h * 6;
      }
      if (b.x < BR) { b.x = BR; b.vx *= -0.6; }
      const out = b.x > 400 || b.y > H + 60 || b.rest > 1 || (b.scored && b.y > this.hy + 90);
      if (out) { b.live = false; this.resolve(b.scored); }
    }
    revive() { this.lives = 1; this.wait = 0.1; this.b.live = false; this.b.scored = false; }
    after(dt) { this.t += dt; this.fx.update(dt); this.net = Math.max(0, this.net - dt * 2.5); }
    idle(dt) { this.t += dt; if (this.b) this.b.rot += dt; }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#ffb15c'); g.addColorStop(0.6, '#ffd8a0'); g.addColorStop(1, '#ffe7c2');
      ctx.fillStyle = g; ctx.fillRect(-20, -20, 400, H + 40);
      D.circ(ctx, 90, H * 0.2, 46, '#fff3a8', 0);
      ctx.fillStyle = '#e0884a';
      for (let i = 0; i < 9; i++) { const bw = 44, bh = 80 + ((i * 47) % 120); ctx.fillRect(i * 42 - 10, this.floorY - 120 - bh, bw, bh + 40); }
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 9; i++) { const bh = 80 + ((i * 47) % 120); for (let wy = this.floorY - 100 - bh; wy < this.floorY - 90; wy += 22) ctx.fillRect(i * 42 + 2, wy, 8, 10); }
      ctx.fillStyle = '#2f9b4d'; ctx.fillRect(-20, this.floorY - 90, 400, 90);
      ctx.strokeStyle = 'rgba(21,18,59,.35)'; ctx.lineWidth = 2;
      for (let x = -20; x < 380; x += 18) { ctx.beginPath(); ctx.moveTo(x, this.floorY - 90); ctx.lineTo(x + 18, this.floorY); ctx.moveTo(x + 18, this.floorY - 90); ctx.lineTo(x, this.floorY); ctx.stroke(); }
      ctx.fillStyle = '#4e5478'; ctx.fillRect(-20, this.floorY, 400, H);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, this.floorY); ctx.lineTo(380, this.floorY); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(180, this.floorY + 40, 140, 22, 0, Math.PI, Math.PI * 2); ctx.stroke();
      hoop(ctx, this.hx, this.hy, this.net, true);
      const b = this.b;
      if (b && this.aim) {
        const v = this.vel(this.aim);
        if (v) {
          let x = b.x, y = b.y, vx = v[0], vy = v[1];
          for (let i = 0; i < 12; i++) {
            for (let s = 0; s < 3; s++) { vy += G * 0.011; x += vx * 0.011; y += vy * 0.011; }
            D.circ(ctx, x, y, 5 - i * 0.3, i % 2 ? '#fff' : '#ffd23f', 2);
          }
        }
      }
      const behind = b && b.live && b.vy > 0 && b.y < this.hy + 4 && Math.abs(b.x - this.hx) < RIM + BR;
      if (b && !behind) {
        D.shadow(ctx, b.x, this.floorY + 4, BR * U.clamp(1 - (this.floorY - b.y) / 600, 0.3, 1), 5, 0.3);
      }
      if (b && behind) ball(ctx, b.x, b.y, BR, b.rot, this.streak >= 3);
      hoop(ctx, this.hx, this.hy, this.net, false);
      if (b && !behind) ball(ctx, b.x, b.y, BR, b.rot, this.streak >= 3);
      if (b && !b.live && !this.aim && this.wait <= 0) {
        const k = (t * 1.2) % 1;
        ctx.globalAlpha = 1 - k;
        D.circ(ctx, b.x - 30 * k, b.y + 40 * k, 12, 'rgba(255,255,255,.8)', 2.5);
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < 3; i++) {
        const x = 24 + i * 30, y = 118;
        ctx.globalAlpha = i < this.lives ? 1 : 0.25;
        ball(ctx, x, y, 11, 0, false);
        ctx.globalAlpha = 1;
      }
      if (this.streak >= 2) D.text(ctx, 'x' + Math.min(3, this.streak), 340, 118, 24, this.streak >= 3 ? '#ff5b3a' : '#fff', { align: 'right', lw: 6 });
      this.fx.draw(ctx);
      if (this.msg) {
        const k = Math.min(1, this.msg.t / 0.15);
        ctx.globalAlpha = this.msg.t > 0.75 ? Math.max(0, 1 - (this.msg.t - 0.75) / 0.25) : 1;
        ctx.save(); ctx.translate(180, H * 0.62); ctx.scale(U.easeOutBack(k), U.easeOutBack(k));
        D.text(ctx, this.msg.s, 0, 0, 38, this.msg.c, { lw: 9 }); ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'hoops', name: 'Smaç', tag: 'Spor', short: 'Potaya at', color: '#ff9a3c',
    desc: 'Parmağını geri çek, bırak, at! Fileye değmeden atarsan çift puan, seri yaparsan ateş modu.',
    how: ['Ekranda parmağını geriye doğru sürükle', 'Bırakınca top fırlar, kesikli çizgi nişan alır', '3 topun var: kaçan her atış bir top götürür'],
    coinDiv: 12, coinsHud: false,
    ms: [80, 200, 400],
    mev: [{ e: 'basket', n: [8, 20, 40], t: 'toplam {n} basket at' }, { e: 'swish', n: [2, 5, 10], t: '{n} kez fileye değmeden at' }],
    ach: { t: 'Smaç kralı', n: 800 },
    create: (api) => new Hoops(api),
    art(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb15c'); g.addColorStop(1, '#ffe7c2');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2 - 80 * k, 0); ctx.scale(k, k);
      ctx.fillStyle = '#4e5478'; ctx.fillRect(-200, 112, 600, 40);
      hoop(ctx, 116, 44, 0, true);
      const p = (t * 0.8) % 1;
      const x = 20 + p * 96, y = 100 - Math.sin(p * Math.PI) * 90 + p * 40;
      const behind = p > 0.8;
      if (behind) ball(ctx, x, y, 12, t * 4, false);
      hoop(ctx, 116, 44, p > 0.85 ? 1 - (p - 0.85) * 6 : 0, false);
      if (!behind) ball(ctx, x, y, 12, t * 4, false);
      ctx.restore();
    },
  });
})();
