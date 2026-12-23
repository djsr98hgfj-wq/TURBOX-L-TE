/* Dart Çarkı — tap to throw a dart into the spinning target; never hit a dart that is already stuck */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const TR = 80, GAP = 0.17, DL = 54;

  function dart(ctx, x, y, ang, sk, len) {
    len = len || DL;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    // pointing up (tip at 0,0 going toward -y before rotation means the dart body lies along +y)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3, 9); ctx.lineTo(-3, 9); ctx.closePath(); D.fs(ctx, '#c3c7dc', 2);
    D.box(ctx, -3.5, 8, 7, len - 22, 3, sk.a, 2.5);
    ctx.beginPath(); ctx.moveTo(0, len - 18); ctx.lineTo(10, len - 4); ctx.lineTo(10, len + 2); ctx.lineTo(0, len - 6); ctx.lineTo(-10, len + 2); ctx.lineTo(-10, len - 4); ctx.closePath();
    D.fs(ctx, sk.b, 2.5);
    ctx.restore();
  }
  function apple(ctx, x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    D.circ(ctx, 0, 0, 10, '#ff5b3a', 2.5);
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(1, -14); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    D.ell(ctx, 5, -13, 5, 2.6, '#19d3a2', 0.5);
    D.circ(ctx, -3.5, -3.5, 2.5, 'rgba(255,255,255,.7)', 0);
    ctx.restore();
  }
  function target(ctx, x, y, r, rot, boss, t, mood) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    D.circ(ctx, 0, 6, r, 'rgba(21,18,59,.35)', 0);
    if (boss) {
      D.circ(ctx, 0, 0, r, '#ffd23f', 3.5);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, d = r * (0.35 + (i % 3) * 0.18); D.circ(ctx, Math.cos(a) * d, Math.sin(a) * d, 6 + (i % 3) * 3, '#f2b417', 2); }
    } else {
      D.circ(ctx, 0, 0, r, '#e7a86b', 3.5);
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#c98a4b';
      for (const k of [0.78, 0.56, 0.34]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94); ctx.stroke(); }
    }
    // face
    const surprised = mood > 0;
    if (surprised) { D.circ(ctx, -16, -8, 7, '#fff', 2.5); D.circ(ctx, 16, -8, 7, '#fff', 2.5); D.circ(ctx, -16, -8, 3, INK, 0); D.circ(ctx, 16, -8, 3, INK, 0); D.circ(ctx, 0, 14, 6, INK, 0); }
    else {
      D.eyes(ctx, 0, -8, 16, 6.5, 0, 0.3, Math.sin(t * 1.7) > 0.97);
      if (boss) { ctx.beginPath(); ctx.moveTo(-24, -22); ctx.lineTo(-9, -16); ctx.moveTo(24, -22); ctx.lineTo(9, -16); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); }
      ctx.beginPath(); if (boss) ctx.arc(0, 20, 9, Math.PI * 1.1, Math.PI * 1.9); else ctx.arc(0, 8, 10, 0.2, Math.PI - 0.2);
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
      D.ell(ctx, -26, 6, 6, 3.5, 'rgba(255,122,198,.5)'); D.ell(ctx, 26, 6, 6, 3.5, 'rgba(255,122,198,.5)');
    }
    ctx.restore();
  }

  class Darts {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.stage = 0; this.score = 0; this.rot = 0; this.w = 0; this.wt = 0; this.mood = 0;
      this.stuck = []; this.apples = []; this.fly = null; this.fall = []; this.chunks = [];
      this.state = 'aim'; this.trans = 0; this.ready = 1; this.banner = null;
      this.nextStage(true);
    }
    resize(W, H) { this.H = H; this.ty = Math.max(250, Math.min(H * 0.36, 330)); this.dy = H - 120; }
    boss() { return this.stage % 5 === 0; }
    nextStage(first) {
      this.stage++;
      const s = this.stage, boss = this.boss();
      this.need = boss ? 8 + Math.min(2, Math.floor(s / 10)) : 5 + Math.min(4, Math.floor(s / 2));
      this.left = this.need;
      this.stuck = []; this.apples = [];
      const pre = boss ? 2 + Math.min(2, Math.floor(s / 10)) : Math.min(4, Math.floor((s - 1) / 2));
      for (let i = 0; i < pre; i++) this.stuck.push({ a: (i / pre) * Math.PI * 2 + U.rand(-0.3, 0.3), pre: true });
      const ap = Math.random() < 0.75 ? U.randi(1, boss ? 3 : 2) : 0;
      for (let i = 0; i < ap; i++) {
        let a = 0, ok = false;
        for (let k = 0; k < 20 && !ok; k++) { a = U.rand(0, Math.PI * 2); ok = this.stuck.every((d) => Math.abs(diff(a, d.a)) > 0.45) && this.apples.every((p) => Math.abs(diff(a, p.a)) > 0.6); }
        if (ok) this.apples.push({ a });
      }
      this.pat = boss ? 3 : s < 3 ? 0 : s < 6 ? U.pick([0, 1]) : U.pick([1, 2, 3]);
      this.dir = Math.random() < 0.5 ? 1 : -1;
      this.sp = Math.min(3.4, 1.5 + s * 0.1) * (boss ? 1.1 : 1);
      this.w = 0; this.mood = 0;
      this.state = first ? 'aim' : 'in'; this.trans = first ? 1 : 0;
      if (!first) {
        this.banner = boss ? { s: 'BOSS!', sub: 'Aşama ' + s, t: 0, c: '#ff5b3a' } : { s: 'AŞAMA ' + s, t: 0, c: '#ffd23f' };
        if (boss) this.api.sfx.warn();
      }
    }
    targetW(tt) {
      const sp = this.sp * this.dir;
      if (this.pat === 0) return sp;
      if (this.pat === 1) return sp * (1 + 0.65 * Math.sin(tt * 1.7));
      if (this.pat === 2) return Math.sin(tt * 0.9) > -0.25 ? sp * 1.3 : -sp * 0.8;
      return sp * (Math.sin(tt * 1.3) > 0 ? 1.5 : -1.1) * (0.7 + 0.3 * Math.sin(tt * 3.1));
    }
    down() {
      if (this.state !== 'aim' || this.fly || this.ready < 1) return;
      this.fly = { y: this.dy };
      this.ready = 0;
      this.left--;
      this.api.sfx.whoosh();
    }
    key(code, dn) { if (dn && (code === 'Space' || code === 'ArrowUp' || code === 'Enter')) this.down(); }
    update(dt) {
      const api = this.api, ty = this.ty;
      this.t += dt;
      this.wt = this.targetW(this.t);
      this.w = U.damp(this.w, this.wt, this.pat >= 2 ? 5 : 8, dt);
      if (this.state !== 'out') this.rot += this.w * dt;
      this.mood = Math.max(0, this.mood - dt);
      this.ready = Math.min(1, this.ready + dt / 0.1);
      if (this.state === 'in') { this.trans += dt / 0.35; if (this.trans >= 1) { this.trans = 1; this.state = 'aim'; } }
      if (this.state === 'out') { this.trans += dt / 0.7; if (this.trans >= 1) this.nextStage(); }
      if (this.fly) {
        this.fly.y -= 2300 * dt;
        if (this.fly.y <= ty + TR - 10) this.land();
      }
      for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i]; f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt; if (f.y > this.H + 80) this.fall.splice(i, 1); }
      for (let i = this.chunks.length - 1; i >= 0; i--) { const c = this.chunks[i]; c.vy += 1200 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; if (c.y > this.H + 80) this.chunks.splice(i, 1); }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.2) this.banner = null; }
      this.fx.update(dt);
    }
    land() {
      const api = this.api, ty = this.ty;
      this.fly = null;
      const rel = norm(Math.PI / 2 - this.rot);
      const hit = this.stuck.find((d) => Math.abs(diff(rel, d.a)) < GAP);
      if (hit) {
        this.fall.push({ x: 180, y: ty + TR - 10, vx: U.rand(-140, 140), vy: 120, a: 0, va: U.rand(-14, 14) });
        api.sfx.rim(); api.sfx.bonk(); api.vib(140); api.shake(12);
        this.fx.burst(180, ty + TR, ['#fff', '#c3c7dc', '#ffd23f'], 14, 240, 0.4, 4, 300);
        this.mood = 1;
        this.state = 'dead';
        api.over();
        return;
      }
      this.stuck.push({ a: rel });
      this.score += 10;
      api.sfx.thud(); api.sfx.place(); api.vib(14); api.shake(3);
      this.mood = 0.25;
      this.fx.burst(180, ty + TR + 4, ['#e7a86b', '#c98a4b', '#fff'], 7, 150, 0.35, 3, 500, 's');
      for (let i = this.apples.length - 1; i >= 0; i--) {
        if (Math.abs(diff(rel, this.apples[i].a)) < 0.3) {
          this.apples.splice(i, 1);
          this.score += 30; api.addCoins(1); api.event('apple');
          this.fx.burst(180, ty + TR + 14, ['#ff5b3a', '#fff', '#19d3a2'], 14, 220, 0.5, 5, 400);
          this.fx.text(180, ty + TR + 40, '+30', '#ff5b3a', 24);
        }
      }
      api.setScore(this.score);
      if (this.left <= 0) this.clearStage();
    }
    clearStage() {
      const api = this.api, ty = this.ty, boss = this.boss();
      const bonus = boss ? 200 : 20 * this.stage;
      this.score += bonus; api.setScore(this.score);
      this.state = 'out'; this.trans = 0;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; this.chunks.push({ x: 180 + Math.cos(a) * 30, y: ty + Math.sin(a) * 30, vx: Math.cos(a) * U.rand(200, 380), vy: Math.sin(a) * U.rand(200, 380) - 260, a: 0, va: U.rand(-9, 9), s: U.rand(16, 30), c: boss ? '#ffd23f' : '#e7a86b' }); }
      for (const d of this.stuck) { const wa = d.a + this.rot; this.fall.push({ x: 180 + Math.cos(wa) * TR, y: ty + Math.sin(wa) * TR, vx: Math.cos(wa) * 260, vy: Math.sin(wa) * 260 - 200, a: wa - Math.PI / 2, va: U.rand(-10, 10) }); }
      this.stuck = []; this.apples = [];
      this.fx.text(180, ty, '+' + bonus, '#ffd23f', 34);
      this.fx.confetti(180, ty, boss ? 70 : 30, 420);
      api.sfx[boss ? 'record' : 'clear'](3); api.vib(boss ? 120 : 40); api.shake(boss ? 12 : 6);
      api.event('stage'); if (boss) { api.event('boss'); api.addCoins(5); }
    }
    revive() { this.state = 'aim'; this.fall.length = 0; this.mood = 0; this.ready = 1; this.left++; }
    after(dt) { this.t += dt; this.rot += this.w * dt * 0.4; this.update2(dt); }
    update2(dt) {
      for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i]; f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt; if (f.y > this.H + 80) this.fall.splice(i, 1); }
      this.fx.update(dt);
    }
    idle(dt) { this.t += dt; this.rot += 1.4 * dt; }
    draw(ctx) {
      const api = this.api, H = this.H, t = this.t, ty = this.ty, sk = api.skin(), boss = this.boss();
      ctx.fillStyle = boss ? '#3a1a4e' : '#1f4fb8'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      for (let i = 0; i < 12; i++) { const a = t * 0.12 + (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(180, ty); ctx.arc(180, ty, 900, a, a + 0.14); ctx.closePath(); ctx.fill(); }
      // stage dots
      const s0 = Math.floor((this.stage - 1) / 5) * 5;
      for (let i = 1; i <= 5; i++) {
        const x = 180 + (i - 3) * 30, n = s0 + i, on = n <= this.stage;
        if (i === 5) D.star(ctx, x, 120, 11, 5, 5, on ? '#ff5b3a' : 'rgba(255,255,255,.2)', on ? 2.5 : 0);
        else D.circ(ctx, x, 120, 7, n < this.stage ? '#ffd23f' : n === this.stage ? '#fff' : 'rgba(255,255,255,.2)', n <= this.stage ? 2.5 : 0);
      }
      // target + stuck darts
      let sc = 1;
      if (this.state === 'in') sc = U.easeOutBack(Math.min(1, this.trans));
      if (this.state !== 'out') {
        ctx.save(); ctx.translate(180, ty); ctx.scale(sc, sc); ctx.translate(-180, -ty);
        for (const p of this.apples) { const wa = p.a + this.rot; apple(ctx, 180 + Math.cos(wa) * (TR + 9), ty + Math.sin(wa) * (TR + 9), wa + Math.PI / 2); }
        for (const d of this.stuck) { const wa = d.a + this.rot; dart(ctx, 180 + Math.cos(wa) * (TR - 10), ty + Math.sin(wa) * (TR - 10), wa - Math.PI / 2, d.pre ? { a: '#9aa0bd', b: '#c3c7dc' } : sk); }
        target(ctx, 180, ty, TR, this.rot, boss, t, this.mood > 0.3 ? 1 : 0);
        ctx.restore();
      }
      for (const c of this.chunks) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.beginPath(); ctx.moveTo(-c.s / 2, -c.s / 3); ctx.lineTo(c.s / 2, -c.s / 2); ctx.lineTo(c.s / 3, c.s / 2); ctx.closePath(); D.fs(ctx, c.c, 2.5); ctx.restore(); }
      for (const f of this.fall) dart(ctx, f.x, f.y, f.a, sk);
      // player's dart
      if (this.fly) dart(ctx, 180, this.fly.y, 0, sk);
      else if (this.state === 'aim' || this.state === 'in') dart(ctx, 180, this.dy + (1 - this.ready) * 60, 0, sk);
      // remaining darts
      for (let i = 0; i < this.need; i++) {
        const y = H - 40 - i * 20, on = i < this.left;
        ctx.save(); ctx.translate(26, y); ctx.rotate(Math.PI / 4);
        D.box(ctx, -2.5, -11, 5, 22, 2.5, on ? '#fff' : 'rgba(255,255,255,.2)', on ? 2 : 0);
        ctx.restore();
      }
      this.fx.draw(ctx);
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.2);
        ctx.globalAlpha = b.t > 0.9 ? Math.max(0, 1 - (b.t - 0.9) / 0.3) : 1;
        ctx.save(); ctx.translate(180, ty + TR + 70); const s = U.easeOutBack(k); ctx.scale(s, s);
        D.text(ctx, b.s, 0, 0, 38, b.c, { lw: 9 }); if (b.sub) D.text(ctx, b.sub, 0, 36, 20, '#fff', { lw: 5 });
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }
  function norm(a) { a %= Math.PI * 2; return a < 0 ? a + Math.PI * 2 : a; }
  function diff(a, b) { let d = norm(a) - norm(b); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

  TB.register({
    id: 'darts', name: 'Dart Çarkı', tag: 'Nişan', short: 'Tam isabet', color: '#1f4fb8',
    desc: 'Dönen hedefe dart fırlat. Saplanmış dartlara değersen biter! Elmaları vur, aşamaları geç, beşinci aşamada boss seni bekliyor.',
    how: ['Dokun: dart fırlat', 'Hedefteki dartlara çarpma', 'Elmaları vur: altın kazan'],
    coinDiv: 20, coinsHud: true,
    ms: [150, 450, 1000],
    mev: [{ e: 'apple', n: [3, 8, 15], t: 'toplam {n} elma vur' }, { e: 'stage', n: [3, 8, 15], t: 'toplam {n} aşama geç' }, { e: 'boss', n: [1, 1, 2], t: '{n} boss yen' }],
    ach: { t: 'Keskin nişancı', n: 1500 },
    create: (api) => new Darts(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#1f4fb8'; ctx.fillRect(0, 0, w, h);
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2, 0); ctx.scale(k, k); ctx.translate(-81, 0);
      const rot = t * 1.6, sk = TB.skin(t);
      ctx.save(); ctx.translate(81, 52); ctx.scale(0.52, 0.52); ctx.translate(-180, -52);
      for (const a of [0.4, 2.3, 4.1]) { const wa = a + rot; dart(ctx, 180 + Math.cos(wa) * (TR - 10), 52 + Math.sin(wa) * (TR - 10), wa - Math.PI / 2, sk); }
      apple(ctx, 180 + Math.cos(rot + 3.2) * (TR + 9), 52 + Math.sin(rot + 3.2) * (TR + 9), rot + 3.2 + Math.PI / 2);
      target(ctx, 180, 52, TR, rot, false, t, 0);
      ctx.restore();
      const p = (t * 1.2) % 1;
      dart(ctx, 81, 128 - Math.min(1, p * 2.2) * 30, 0, sk, 40);
      ctx.restore();
    },
  });
})();
