/* Zıp Zıp — endless vertical jumper: steer with your finger, bounce up platforms, springs and rockets */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const PW = 66, PH = 16, G = 1500, JUMP = 780, SPRING = 1280, RAD = 18;

  function blob(ctx, x, y, r, sq, sk, t, look, scared) {
    const sx = 1 + (1 - sq) * 0.6, sy = sq;
    ctx.save(); ctx.translate(x, y + r * (1 - sy)); ctx.scale(sx, sy);
    D.circ(ctx, -r * 0.45, r * 0.85, r * 0.28, U.shade(sk.a, -0.25), 2.5);
    D.circ(ctx, r * 0.45, r * 0.85, r * 0.28, U.shade(sk.a, -0.25), 2.5);
    D.circ(ctx, 0, 0, r, sk.a, 3);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = r * 0.16; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); ctx.lineCap = 'butt';
    D.circ(ctx, 0, r * 0.38, r * 0.42, sk.b, 0);
    D.eyes(ctx, look * r * 0.18, -r * 0.18, r * 0.32, r * 0.26, look, scared ? -0.6 : 0.1, false);
    if (scared) D.circ(ctx, look * r * 0.18, r * 0.32, r * 0.16, INK, 0);
    else { ctx.beginPath(); ctx.arc(look * r * 0.18, r * 0.16, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt'; }
    ctx.restore();
  }
  function plat(ctx, p, t) {
    const x = p.x, y = p.y;
    if (p.k === 'cloud') {
      ctx.globalAlpha = p.gone ? Math.max(0, 1 - p.gone * 3) : 1;
      D.circ(ctx, x + 14, y + 6, 12, '#fff', 2.5); D.circ(ctx, x + 34, y + 2, 15, '#fff', 2.5); D.circ(ctx, x + 52, y + 7, 11, '#fff', 2.5);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 12, y + 4, 42, 12);
      ctx.globalAlpha = 1; return;
    }
    const col = p.k === 'move' ? '#59c8ff' : p.k === 'frag' ? '#ff9a3c' : '#19d3a2';
    ctx.fillStyle = 'rgba(21,18,59,.22)'; U.rr(ctx, x + 3, y + 6, PW, PH, 8); ctx.fill();
    D.box(ctx, x, y, PW, PH, 8, col, 2.5);
    ctx.fillStyle = U.shade(col, 0.35); U.rr(ctx, x + 6, y + 3, PW - 12, 4, 2); ctx.fill();
    if (p.k === 'frag') { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 22, y + 2); ctx.lineTo(x + 28, y + 9); ctx.lineTo(x + 24, y + 14); ctx.moveTo(x + 44, y + 2); ctx.lineTo(x + 40, y + 8); ctx.stroke(); }
    if (p.spring) {
      const sx = x + p.sx, c = p.sprung ? 1 : 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(sx + (i % 2 ? 6 : -6), y - 2 - i * (c ? 5 : 3)); ctx.stroke();
      D.box(ctx, sx - 10, y - (c ? 26 : 16), 20, 6, 3, '#ff5b3a', 2.5);
    }
  }

  class Jumper {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.p = { x: 180, y: 0, vx: 0, vy: 0, sq: 1, look: 0 };
      this.plats = []; this.coins = []; this.foes = []; this.items = [];
      this.cam = 0; this.maxH = 0; this.t = 0; this.rocket = 0; this.touch = null; this.keys = {}; this.dead = false; this.bonus = 0;
    }
    resize(W, H) { if (!this.inited) { this.inited = true; this.reset(); } }
    reset() {
      const H = this.api.H;
      this.base = H - 90;
      this.plats = [{ x: 147, y: this.base, k: 'norm' }];
      this.p.x = 180; this.p.y = this.base - RAD; this.p.vy = 0;
      this.top = this.base;
      while (this.top > -H) this.gen();
    }
    diff() { return U.clamp(this.maxH / 4000, 0, 1); }
    gen() {
      const d = this.diff();
      const gap = U.rand(58 + d * 50, 92 + d * 62);
      const y = this.top - gap;
      const r = Math.random();
      let k = 'norm';
      if (this.maxH > 300 && r < 0.12 + d * 0.15) k = 'move';
      else if (this.maxH > 500 && r < 0.27 + d * 0.15) k = 'cloud';
      const p = { x: U.rand(8, 360 - PW - 8), y, k, vx: k === 'move' ? U.pick([-1, 1]) * U.rand(50, 90 + d * 70) : 0 };
      if (k === 'norm' && Math.random() < 0.07) { p.spring = true; p.sx = U.rand(14, PW - 14); }
      this.plats.push(p);
      if (this.maxH > 400 && Math.random() < 0.14 + d * 0.12) {
        const fy = y - gap * 0.5, fx = U.rand(10, 360 - PW - 10);
        if (Math.abs(fx - p.x) > PW) this.plats.push({ x: fx, y: fy, k: 'frag' });
      }
      if (Math.random() < 0.3) for (let i = 0; i < 3; i++) this.coins.push({ x: p.x + PW / 2, y: y - 40 - i * 28 });
      if (this.maxH > 1500 && Math.random() < 0.05 + d * 0.06) this.foes.push({ x: U.rand(30, 330), y: y - gap * 0.5, bx: 0, t: Math.random() * 6, alive: true });
      if (this.maxH > 800 && Math.random() < 0.025) this.items.push({ x: p.x + PW / 2, y: y - 30 });
      this.top = y;
    }
    down(x) { this.touch = x; }
    move(x, y, id, pressed) { if (pressed) this.touch = x; }
    up() { this.touch = null; }
    key(code, dn) { this.keys[code] = dn; }
    start() { this.p.vy = -JUMP; this.api.sfx.jump(); }
    bounce(v) { this.p.vy = -v; this.p.sq = 0.6; }
    update(dt) {
      this.t += dt;
      const api = this.api, H = api.H, p = this.p;
      if (this.keys.ArrowLeft || this.keys.KeyA) p.vx = U.approach(p.vx, -420, 2400 * dt);
      else if (this.keys.ArrowRight || this.keys.KeyD) p.vx = U.approach(p.vx, 420, 2400 * dt);
      else if (this.touch != null) {
        let dx = this.touch - p.x;
        p.vx = U.clamp(dx * 9, -560, 560);
      } else p.vx = U.approach(p.vx, 0, 900 * dt);
      p.look = U.damp(p.look, U.clamp(p.vx / 400, -1, 1), 10, dt);
      if (this.rocket > 0) { this.rocket -= dt; p.vy = -900; if (Math.random() < 0.9) this.fx.burst(p.x, p.y + RAD + 10, ['#ffd23f', '#ff9a3c', '#ff5b3a'], 2, 90, 0.4, 7, 200); }
      else p.vy += G * dt;
      const oldY = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -RAD) p.x = 360 + RAD; if (p.x > 360 + RAD) p.x = -RAD;
      p.sq = U.damp(p.sq, 1, 12, dt);
      for (const pl of this.plats) {
        if (pl.k === 'move') { pl.x += pl.vx * dt; if (pl.x < 6 || pl.x > 360 - PW - 6) { pl.vx *= -1; pl.x = U.clamp(pl.x, 6, 360 - PW - 6); } }
        if (pl.gone) pl.gone += dt;
        if (pl.broken) { pl.vy = (pl.vy || 0) + G * dt; pl.y += pl.vy * dt; pl.rot = (pl.rot || 0) + dt * 3; }
      }
      if (p.vy > 0 && this.rocket <= 0) {
        for (const pl of this.plats) {
          if (pl.broken || pl.gone) continue;
          const top = pl.y;
          if (oldY + RAD <= top + 2 && p.y + RAD >= top && p.x > pl.x - RAD * 0.7 && p.x < pl.x + PW + RAD * 0.7) {
            if (pl.k === 'frag') { pl.broken = true; api.sfx.bonk(); this.fx.burst(p.x, top, ['#ff9a3c', '#c96a1c'], 10, 140, 0.5, 5, 400, 's'); continue; }
            p.y = top - RAD;
            if (pl.spring && Math.abs(p.x - (pl.x + pl.sx)) < 22) { pl.sprung = true; this.bounce(SPRING); api.sfx.spring(); api.vib(25); api.event('spring'); this.fx.text(p.x, p.y - 40, 'YAY!', '#ff5b3a', 24); }
            else { this.bounce(JUMP); api.sfx.jump(0.9 + Math.random() * 0.2); }
            if (pl.k === 'cloud') { pl.gone = 0.0001; this.fx.burst(pl.x + PW / 2, top + 6, '#fff', 10, 120, 0.5, 8, 0); }
            break;
          }
        }
      }
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        if (Math.abs(c.x - p.x) < 26 && Math.abs(c.y - p.y) < 28) { this.coins.splice(i, 1); api.addCoins(1); this.fx.spark(c.x, c.y, '#ffd23f', 8); }
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (Math.abs(it.x - p.x) < 28 && Math.abs(it.y - p.y) < 30) { this.items.splice(i, 1); this.rocket = 2.2; api.sfx.power(); api.vib(40); api.event('rocket'); this.fx.text(p.x, p.y - 50, 'ROKET!', '#ffd23f', 28); }
      }
      for (const f of this.foes) {
        if (!f.alive) { f.y += 500 * dt; continue; }
        f.t += dt; f.bx = Math.sin(f.t * 1.8) * 60;
        const fx = f.x + f.bx;
        if (Math.hypot(fx - p.x, f.y - p.y) < RAD + 16) {
          if (this.rocket > 0 || (p.vy > 0 && p.y < f.y - 6)) {
            f.alive = false; this.bounce(JUMP * 1.1); this.bonus += 50;
            this.fx.burst(fx, f.y, ['#8b6bff', '#fff'], 16, 200, 0.6, 6, 300, 's'); this.fx.text(fx, f.y - 30, '+50', '#ffd23f', 24);
            api.sfx.bonk(); api.shake(4); api.vib(30); api.event('stomp');
          } else { this.die(); return; }
        }
      }
      const h = Math.max(0, this.base - RAD - p.y);
      if (h > this.maxH) this.maxH = h;
      const wantCam = Math.max(this.cam, -(p.y - H * 0.42));
      this.cam = wantCam;
      while (this.top > -this.cam - 100) this.gen();
      const cut = -this.cam + H + 120;
      this.plats = this.plats.filter((pl) => pl.y < cut && !(pl.gone > 0.4));
      this.coins = this.coins.filter((c) => c.y < cut);
      this.foes = this.foes.filter((f) => f.y < cut);
      this.items = this.items.filter((c) => c.y < cut);
      api.setScore(Math.floor(this.maxH / 10) + this.bonus);
      if (p.y + this.cam > H + 60) { this.dead = true; api.sfx.over(); api.vib(80); api.over(); }
      this.fx.update(dt);
    }
    die() {
      this.dead = true;
      this.p.vy = -300;
      this.api.sfx.crash(); this.api.shake(8); this.api.vib(120);
      this.fx.burst(this.p.x, this.p.y, ['#fff', '#ffd23f', this.api.skin().a], 20, 220, 0.6, 6, 200, 's');
      this.api.over();
    }
    revive() {
      const H = this.api.H, p = this.p;
      this.dead = false;
      p.y = -this.cam + H - 140; p.x = U.clamp(p.x, 40, 320);
      this.plats.push({ x: p.x - PW / 2, y: p.y + RAD + 30, k: 'norm', spring: true, sx: PW / 2 });
      this.foes = this.foes.filter((f) => Math.abs(f.y - p.y) > 300);
      p.vy = 0; this.rocket = 1.2;
    }
    after(dt) { this.t += dt; if (this.p.y + this.cam < this.api.H + 80) { this.p.vy += G * dt; this.p.y += this.p.vy * dt; } this.fx.update(dt); }
    idle(dt) {
      this.t += dt;
      const p = this.p;
      p.vy += G * dt; p.y += p.vy * dt;
      if (p.y > this.base - RAD) { p.y = this.base - RAD; p.vy = -520; p.sq = 0.65; }
      p.sq = U.damp(p.sq, 1, 12, dt);
      for (const pl of this.plats) if (pl.k === 'move') { pl.x += pl.vx * dt; if (pl.x < 6 || pl.x > 360 - PW - 6) pl.vx *= -1; }
    }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t, cam = this.cam;
      const k = U.clamp(this.maxH / 6000, 0, 1);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, k < 0.5 ? '#8fdcff' : '#6a8dff'); g.addColorStop(1, k < 0.5 ? '#e9fbff' : '#c9d6ff');
      ctx.fillStyle = g; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 6; i++) {
        const y = ((i * 170 + cam * 0.25) % (H + 160)) - 80, x = (i * 97) % 300;
        D.circ(ctx, x + 10, y, 18, 'rgba(255,255,255,.7)', 0); D.circ(ctx, x + 34, y - 8, 24, 'rgba(255,255,255,.7)', 0); D.circ(ctx, x + 60, y, 16, 'rgba(255,255,255,.7)', 0);
      }
      const hy = this.base + 40 + cam;
      if (hy < H + 200) {
        ctx.fillStyle = '#7fd35a'; ctx.beginPath(); ctx.moveTo(-20, hy); for (let x = -20; x <= 380; x += 20) ctx.lineTo(x, hy - 30 - Math.sin(x * 0.03) * 20); ctx.lineTo(380, H + 300); ctx.lineTo(-20, H + 300); ctx.fill();
        ctx.fillStyle = '#5ec46f'; ctx.fillRect(-20, hy, 400, H + 300 - hy + cam);
      }
      ctx.save(); ctx.translate(0, cam);
      for (const pl of this.plats) {
        if (pl.y + cam < -40 || pl.y + cam > H + 40) continue;
        if (pl.broken) { ctx.save(); ctx.translate(pl.x + PW / 2, pl.y); ctx.rotate(pl.rot); plat(ctx, { x: -PW / 2, y: 0, k: 'frag' }, t); ctx.restore(); continue; }
        plat(ctx, pl, t);
      }
      for (const c of this.coins) D.coin(ctx, c.x, c.y, 10, t + c.y * 0.02);
      for (const it of this.items) {
        const b = Math.sin(t * 5) * 4;
        ctx.save(); ctx.translate(it.x, it.y + b);
        D.box(ctx, -9, -16, 18, 28, 8, '#fff', 3); D.box(ctx, -9, -16, 18, 10, 6, '#ff5b3a', 3);
        D.circ(ctx, 0, 1, 4, '#59c8ff', 2);
        ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-15, 14); ctx.lineTo(-9, 12); ctx.moveTo(9, 6); ctx.lineTo(15, 14); ctx.lineTo(9, 12); D.fs(ctx, '#ff5b3a', 2.5);
        ctx.restore();
      }
      for (const f of this.foes) {
        const fx = f.x + f.bx;
        ctx.save(); ctx.translate(fx, f.y); if (!f.alive) ctx.scale(1, -1);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.25) * 13, Math.sin(a - 0.25) * 13); ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); ctx.lineTo(Math.cos(a + 0.25) * 13, Math.sin(a + 0.25) * 13); D.fs(ctx, '#fff', 2.2); }
        D.circ(ctx, 0, 0, 15, '#8b6bff', 3);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-3, -3); ctx.moveTo(9, -6); ctx.lineTo(3, -3); ctx.stroke();
        D.circ(ctx, -5, 1, 2.5, INK, 0); D.circ(ctx, 5, 1, 2.5, INK, 0);
        ctx.restore();
      }
      const p = this.p, sk = api.skin();
      if (this.rocket > 0) { D.box(ctx, p.x - 26, p.y - 4, 10, 24, 4, '#fff', 2.5); D.box(ctx, p.x + 16, p.y - 4, 10, 24, 4, '#fff', 2.5); }
      blob(ctx, p.x, p.y, RAD, p.sq, sk, t, p.look, this.dead || p.vy > 900);
      if (p.x < RAD) blob(ctx, p.x + 360, p.y, RAD, p.sq, sk, t, p.look, false);
      if (p.x > 360 - RAD) blob(ctx, p.x - 360, p.y, RAD, p.sq, sk, t, p.look, false);
      this.fx.draw(ctx);
      ctx.restore();
    }
  }

  TB.register({
    id: 'jumper', name: 'Zıp Zıp', tag: 'Zıplama', short: 'Bulutlara zıpla', color: '#ff7ac6',
    desc: 'Zıpzıp hiç durmadan zıplar. Parmağınla yönlendir, yaylara bas, roketi kap, dikenlilerin tepesine zıpla!',
    how: ['Parmağını basılı tutup sağa sola kaydır', 'Turuncu platformlar kırılır, bulutlar tek kullanımlık', 'Dikenliye üstten zıpla: +50 puan'],
    coinDiv: 25, coinsHud: true, passStart: true,
    ms: [300, 800, 1600],
    mev: [{ e: 'spring', n: [2, 5, 10], t: '{n} kez yaya bas' }, { e: 'stomp', n: [1, 3, 6], t: '{n} dikenli ez' }, { e: 'rocket', n: [1, 2, 3], t: '{n} roket kap' }],
    ach: { t: 'Gökyüzü kaşifi', n: 2500 },
    create: (api) => new Jumper(api),
    art(ctx, w, h, t) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#e9fbff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2 - 65 * k, 0); ctx.scale(k, k);
      D.circ(ctx, 110, 22, 12, '#fff', 0); D.circ(ctx, 126, 18, 15, '#fff', 0);
      plat(ctx, { x: 10, y: 100, k: 'norm' }, t);
      plat(ctx, { x: 70, y: 60, k: 'move' }, t);
      plat(ctx, { x: 4, y: 24, k: 'cloud' }, t);
      const ph = Math.abs(Math.sin(t * 2.6));
      blob(ctx, 43, 100 - RAD - ph * 52, RAD, ph < 0.15 ? 0.75 : 1, TB.skin(t), t, 0.3, false);
      D.coin(ctx, 103, 36, 8, t);
      ctx.restore();
    },
  });
})();
