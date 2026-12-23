/* Turbo Yol — lane racer: tap left / right to switch lanes, dodge traffic, grab coins and nitro */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const LANES = [75, 145, 215, 285];
  const CAR_COLORS = ['#59c8ff', '#19d3a2', '#ff7ac6', '#ffffff', '#8b6bff', '#ffd23f', '#ff9a3c'];

  function drawCar(ctx, x, y, w, h, body, trim, o) {
    o = o || {};
    ctx.fillStyle = 'rgba(21,18,59,.28)';
    U.rr(ctx, x - w / 2 + 5, y - h / 2 + 8, w, h, 11); ctx.fill();
    ctx.fillStyle = INK;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { U.rr(ctx, x + sx * (w / 2) - 5, y + sy * h * 0.28 - 9, 10, 18, 3); ctx.fill(); }
    D.box(ctx, x - w / 2, y - h / 2, w, h, 12, body, 3);
    ctx.fillStyle = U.shade(body, 0.28);
    U.rr(ctx, x - w / 2 + 5, y - h / 2 + 5, w - 10, h * 0.2, 6); ctx.fill();
    if (o.stripe) { ctx.fillStyle = trim; ctx.fillRect(x - 6, y - h / 2 + 3, 4, h - 6); ctx.fillRect(x + 2, y - h / 2 + 3, 4, h - 6); }
    D.box(ctx, x - w / 2 + 6, y - h * 0.2, w - 12, h * 0.2, 5, '#bfe9ff', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - w / 2 + 10, y - h * 0.17, 5, h * 0.12);
    D.box(ctx, x - w / 2 + 6, y + 1, w - 12, h * 0.22, 5, o.stripe ? trim : U.shade(body, -0.18), 2.5);
    D.box(ctx, x - w / 2 + 7, y + h * 0.26, w - 14, h * 0.1, 3, '#8fcde8', 2);
    D.box(ctx, x - w / 2 + 4, y - h / 2 + 2, 9, 6, 3, '#fff6a8', 2);
    D.box(ctx, x + w / 2 - 13, y - h / 2 + 2, 9, 6, 3, '#fff6a8', 2);
    const tl = o.brake ? '#ff2a2a' : '#c8283a';
    D.box(ctx, x - w / 2 + 4, y + h / 2 - 8, 9, 6, 2, tl, 2);
    D.box(ctx, x + w / 2 - 13, y + h / 2 - 8, 9, 6, 2, tl, 2);
    if (o.blink) {
      const on = Math.floor(o.t * 8) % 2 === 0;
      if (on) { const bx = o.blink < 0 ? x - w / 2 - 3 : x + w / 2 + 3; D.circ(ctx, bx, y - h / 2 + 6, 5, '#ffb020', 2); D.circ(ctx, bx, y + h / 2 - 6, 5, '#ffb020', 2); }
    }
  }
  function drawTruck(ctx, x, y, w, h, body, o) {
    o = o || {};
    ctx.fillStyle = 'rgba(21,18,59,.28)';
    U.rr(ctx, x - w / 2 + 5, y - h / 2 + 8, w, h, 8); ctx.fill();
    ctx.fillStyle = INK;
    for (const sy of [-0.36, 0.1, 0.36]) for (const sx of [-1, 1]) { U.rr(ctx, x + sx * (w / 2) - 5, y + sy * h - 9, 10, 18, 3); ctx.fill(); }
    D.box(ctx, x - w / 2 + 2, y - h / 2, w - 4, h * 0.3, 10, '#f4f3ff', 3);
    D.box(ctx, x - w / 2 + 7, y - h / 2 + h * 0.11, w - 14, h * 0.11, 4, '#bfe9ff', 2.5);
    D.box(ctx, x - w / 2, y - h / 2 + h * 0.32, w, h * 0.68, 6, body, 3);
    ctx.strokeStyle = U.shade(body, -0.25); ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { const yy = y - h / 2 + h * 0.32 + (h * 0.68 * i) / 4; ctx.beginPath(); ctx.moveTo(x - w / 2 + 5, yy); ctx.lineTo(x + w / 2 - 5, yy); ctx.stroke(); }
    D.box(ctx, x - w / 2 + 4, y + h / 2 - 8, 8, 6, 2, '#c8283a', 2);
    D.box(ctx, x + w / 2 - 12, y + h / 2 - 8, 8, 6, 2, '#c8283a', 2);
    if (o.blink && Math.floor(o.t * 8) % 2 === 0) { const bx = o.blink < 0 ? x - w / 2 - 3 : x + w / 2 + 3; D.circ(ctx, bx, y - h / 2 + 8, 5, '#ffb020', 2); }
  }
  function drawTree(ctx, x, y, s, kind) {
    if (kind === 2) { D.shadow(ctx, x + 3, y + 5, 9 * s, 5 * s, 0.25); D.circ(ctx, x, y, 8 * s, '#9aa0bd', 2.5); D.circ(ctx, x - 2 * s, y - 2 * s, 3 * s, '#c3c7dc', 0); return; }
    D.shadow(ctx, x + 5, y + 8, 16 * s, 8 * s, 0.25);
    const g = kind === 1 ? '#2fa35a' : '#1f8f4e';
    D.circ(ctx, x - 6 * s, y + 2 * s, 10 * s, g, 2.5);
    D.circ(ctx, x + 6 * s, y + 2 * s, 10 * s, g, 2.5);
    D.circ(ctx, x, y - 6 * s, 12 * s, U.shade(g, 0.12), 2.5);
    D.circ(ctx, x - 3 * s, y - 9 * s, 4 * s, U.shade(g, 0.35), 0);
    if (kind === 1) { D.circ(ctx, x + 5 * s, y - 2 * s, 2.5 * s, '#ff5b3a', 1.5); D.circ(ctx, x - 7 * s, y + 3 * s, 2.5 * s, '#ff5b3a', 1.5); }
  }

  class Road {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.cars = []; this.coins = []; this.items = []; this.decor = []; this.lines = [];
      this.lane = 1; this.px = LANES[1]; this.tilt = 0;
      this.dist = 0; this.speed = 420; this.t = 0; this.rowY = -400; this.bonus = 0;
      this.combo = 0; this.comboT = 0; this.lastSwitch = -9; this.nitro = 0; this.inv = 0; this.dead = false;
      this.nextNitro = 2600; this.idleT = 0; this.flash = 0; this.d0 = 0;
      for (let i = 0; i < 12; i++) this.addDecor(Math.random() * 900 - 100);
      this.cars.push(this.mkCar(0, 210, 'car'), this.mkCar(2, 40, 'truck'), this.mkCar(3, 330, 'car'));
      for (let i = 0; i < 4; i++) this.coins.push({ x: LANES[1], y: 120 + i * 42 });
    }
    get py() { return this.api.H - 150; }
    addDecor(y) {
      const side = Math.random() < 0.5;
      this.decor.push({ x: side ? U.rand(10, 26) : U.rand(334, 350), y, s: U.rand(0.75, 1.05), k: U.randi(0, 2) });
    }
    mkCar(lane, y, type) {
      const truck = type === 'truck';
      return { lane, x: LANES[lane], y, w: truck ? 46 : 42, h: truck ? 112 : 72, truck, c: U.pick(CAR_COLORS), passed: false, sw: 0, swT: 0, to: lane, flying: false, vx: 0, vy: 0, rot: 0 };
    }
    start() { this.cars.length = 0; this.coins.length = 0; this.rowY = 0; this.d0 = this.dist; this.api.sfx.whoosh(); }
    switchLane(d) {
      if (this.dead) return;
      const n = U.clamp(this.lane + d, 0, 3);
      if (n === this.lane) { this.api.sfx.bonk(); this.tilt = d * 0.12; return; }
      this.lane = n; this.lastSwitch = this.t; this.tilt = d * 0.25;
      this.api.sfx.whoosh(); this.api.vib(8);
    }
    down(x) { this.switchLane(x < 180 ? -1 : 1); }
    key(code, dn) { if (!dn) return; if (code === 'ArrowLeft' || code === 'KeyA') this.switchLane(-1); if (code === 'ArrowRight' || code === 'KeyD') this.switchLane(1); }
    spawnRow() {
      const t = this.t;
      let nb = 1;
      if (t > 8 && Math.random() < Math.min(0.7, 0.2 + t / 90)) nb = 2;
      if (t > 40 && Math.random() < 0.16) nb = 3;
      const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      const blocked = order.slice(0, nb), free = order.slice(nb);
      for (const L of blocked) {
        const c = this.mkCar(L, -140 + U.rand(-20, 20), t > 6 && Math.random() < 0.22 ? 'truck' : 'car');
        if (t > 18 && !c.truck && Math.random() < Math.min(0.3, (t - 18) / 80)) c.sw = U.rand(0.15, 0.35);
        this.cars.push(c);
      }
      if (Math.random() < 0.6) { const L = U.pick(free); for (let i = 0; i < 4; i++) this.coins.push({ x: LANES[L], y: -140 - 70 - i * 40 }); }
      if (this.dist - this.d0 > this.nextNitro) { this.items.push({ x: LANES[U.pick(free)], y: -150 }); this.nextNitro = this.dist - this.d0 + U.rand(7000, 11000); }
      this.rowY = -140;
    }
    update(dt) {
      const api = this.api, py = this.py;
      this.t += dt;
      if (this.dead) { this.after(dt); return; }
      const base = Math.min(900, 420 + this.t * 8.5);
      const target = this.nitro > 0 ? base * 1.55 : base;
      this.speed = U.damp(this.speed, target, 3, dt);
      const sp = this.speed, rel = sp - base * 0.5;
      this.dist += sp * dt;
      this.nitro = Math.max(0, this.nitro - dt);
      this.inv = Math.max(0, this.inv - dt);
      this.px = U.damp(this.px, LANES[this.lane], 16, dt);
      this.tilt = U.damp(this.tilt, 0, 8, dt);
      this.flash = Math.max(0, this.flash - dt * 3);
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
      this.rowY += rel * dt;
      if (this.rowY > -140 + Math.max(200, 300 - this.t * 2)) this.spawnRow();
      for (const d of this.decor) d.y += sp * dt;
      for (let i = this.decor.length - 1; i >= 0; i--) if (this.decor[i].y > api.H + 40) { this.decor.splice(i, 1); this.addDecor(U.rand(-120, -40)); }
      if (this.nitro > 0 && Math.random() < 0.6) this.lines.push({ x: U.rand(0, 360), y: -60, l: U.rand(40, 90) });
      for (let i = this.lines.length - 1; i >= 0; i--) { const l = this.lines[i]; l.y += sp * 2.2 * dt; if (l.y > api.H + 100) this.lines.splice(i, 1); }
      const pw = 42, ph = 72;
      for (let i = this.cars.length - 1; i >= 0; i--) {
        const c = this.cars[i];
        if (c.flying) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += 9 * dt; if (c.y > api.H + 200 || c.x < -100 || c.x > 460) this.cars.splice(i, 1); continue; }
        c.y += rel * dt;
        if (c.sw && c.y > api.H * c.sw && c.swT === 0) {
          const dir = c.lane === 0 ? 1 : c.lane === 3 ? -1 : U.pick([-1, 1]);
          const to = c.lane + dir;
          const clash = this.cars.some((o) => o !== c && !o.flying && (o.lane === to || o.to === to) && Math.abs(o.y - c.y) < 150);
          if (!clash && c.y < py - 200) { c.to = to; c.swT = 0.0001; c.dir = dir; } else c.sw = 0;
        }
        if (c.swT > 0) { c.swT += dt; if (c.swT > 0.75) c.x = U.damp(c.x, LANES[c.to], 7, dt); if (Math.abs(c.x - LANES[c.to]) < 2) { c.lane = c.to; c.swT = -1; } }
        if (c.y > api.H + 120) { this.cars.splice(i, 1); continue; }
        const hitX = Math.abs(c.x - this.px) < (c.w + pw) / 2 - 7, hitY = Math.abs(c.y - py) < (c.h + ph) / 2 - 9;
        if (hitX && hitY) {
          if (this.nitro > 0 || this.inv > 0) {
            if (this.nitro > 0) {
              c.flying = true; c.vx = (c.x < this.px ? -1 : 1) * U.rand(260, 420); c.vy = -U.rand(100, 260);
              this.fx.burst(c.x, c.y, [c.c, '#ffd23f', '#fff'], 18, 260, 0.6, 6, 200, 's');
              this.bonus += 25; this.fx.text(c.x, c.y - 40, '+25', '#ffd23f', 26);
              api.sfx.hit(); api.shake(6); api.vib(25);
            }
            continue;
          }
          this.crash(c); return;
        }
        if (!c.passed && c.y - c.h / 2 > py + ph / 2) {
          c.passed = true;
          if (Math.abs(c.x - this.px) < 76 && this.t - this.lastSwitch < 0.7 && this.inv <= 0) {
            this.combo++; this.comboT = 2.2;
            const pts = 10 * Math.min(this.combo, 5);
            this.bonus += pts;
            this.fx.text(this.px, py - 60, this.combo > 1 ? 'KIL PAYI x' + this.combo : 'KIL PAYI!', '#ffd23f', 24);
            this.fx.text(this.px + 50, py - 25, '+' + pts, '#fff', 20);
            api.sfx.combo(this.combo); api.vib(12); api.event('near');
          }
        }
      }
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.y += sp * dt;
        if (Math.abs(c.x - this.px) < 34 && Math.abs(c.y - py) < 46) {
          this.coins.splice(i, 1); api.addCoins(1); this.fx.spark(c.x, c.y, '#ffd23f', 8); api.event('coin');
          continue;
        }
        if (c.y > api.H + 40) this.coins.splice(i, 1);
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.y += sp * dt;
        if (Math.abs(it.x - this.px) < 36 && Math.abs(it.y - py) < 50) {
          this.items.splice(i, 1); this.nitro = 3.2; this.flash = 1;
          api.sfx.power(); api.vib(40); api.shake(4); api.event('nitro');
          this.fx.ring(this.px, py, '#59c8ff', 20, 120, 0.5, 6);
          this.fx.text(this.px, py - 70, 'NİTRO!', '#59c8ff', 30);
          continue;
        }
        if (it.y > api.H + 40) this.items.splice(i, 1);
      }
      if (this.nitro > 0 && Math.random() < 0.8) this.fx.burst(this.px + U.rand(-8, 8), py + 40, ['#ffd23f', '#ff9a3c', '#ff5b3a'], 1, 60, 0.3, 6, -60);
      this.fx.update(dt);
      api.setScore(Math.floor((this.dist - this.d0) / 20) + this.bonus);
    }
    crash(c) {
      const api = this.api;
      this.dead = true;
      this.fx.burst(this.px, this.py, ['#ff5b3a', '#ffd23f', '#ff9a3c', '#fff'], 34, 340, 0.9, 8, 120, 's');
      this.fx.burst(this.px, this.py, ['#6b6f8f', '#9aa0bd'], 16, 160, 1.4, 12, -40);
      this.fx.ring(this.px, this.py, '#fff', 20, 140, 0.45, 8);
      c.vx = (c.x < this.px ? -1 : 1) * 120; c.vy = -160; c.flying = true;
      api.sfx.crash(); api.shake(14); api.vib(160);
      api.over();
    }
    revive() {
      this.dead = false; this.inv = 2.4;
      this.cars = this.cars.filter((c) => c.y < this.py - 420 || c.y > this.py + 160);
      this.fx.ring(this.px, this.py, '#19d3a2', 20, 160, 0.6, 8);
    }
    after(dt) {
      this.fx.update(dt);
      for (const c of this.cars) if (c.flying) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 300 * dt; c.rot += 6 * dt; }
    }
    idle(dt) {
      this.idleT += dt;
      for (const d of this.decor) d.y += 160 * dt;
      for (let i = this.decor.length - 1; i >= 0; i--) if (this.decor[i].y > this.api.H + 40) { this.decor.splice(i, 1); this.addDecor(-40); }
      this.dist += 160 * dt;
      this.fx.update(dt);
    }
    draw(ctx) {
      const api = this.api, H = api.H, py = this.py, t = this.t + this.idleT;
      ctx.fillStyle = '#4cc36b'; ctx.fillRect(-20, -20, 400, H + 40);
      const off = this.dist % 120;
      ctx.fillStyle = '#43b862';
      for (let y = -120 + off; y < H + 20; y += 120) { ctx.fillRect(-20, y, 60, 60); ctx.fillRect(320, y, 60, 60); }
      for (const d of this.decor) drawTree(ctx, d.x, d.y, d.s, d.k);
      ctx.fillStyle = '#4e5478'; ctx.fillRect(40, -20, 280, H + 40);
      ctx.fillStyle = '#565c82';
      for (let y = -120 + off; y < H + 20; y += 120) ctx.fillRect(40, y, 280, 60);
      const c80 = this.dist % 40;
      for (let y = -40 + c80; y < H + 40; y += 40) {
        const red = Math.floor((y - c80) / 40) % 2 === 0;
        ctx.fillStyle = red ? '#ff5b3a' : '#fff';
        ctx.fillRect(34, y, 9, 40); ctx.fillRect(317, y, 9, 40);
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(34, -20); ctx.lineTo(34, H + 20); ctx.moveTo(43, -20); ctx.lineTo(43, H + 20); ctx.moveTo(317, -20); ctx.lineTo(317, H + 20); ctx.moveTo(326, -20); ctx.lineTo(326, H + 20); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      const dashOff = this.dist % 80;
      for (let i = 1; i < 4; i++) { const x = 40 + i * 70 - 3; for (let y = -80 + dashOff; y < H + 40; y += 80) ctx.fillRect(x, y, 6, 40); }
      if (this.nitro > 0) {
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (const l of this.lines) ctx.fillRect(l.x, l.y, 3, l.l);
      }
      for (const c of this.coins) D.coin(ctx, c.x, c.y, 11, t + c.y * 0.01);
      for (const it of this.items) {
        const b = Math.sin(t * 6) * 3;
        ctx.save(); ctx.translate(it.x, it.y + b);
        D.circ(ctx, 0, 0, 26, 'rgba(89,200,255,.35)', 0);
        D.box(ctx, -11, -18, 22, 36, 7, '#59c8ff', 3);
        D.box(ctx, -6, -24, 12, 8, 3, '#fff', 2.5);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(-5, 2); ctx.lineTo(0, 2); ctx.lineTo(-2, 11); ctx.lineTo(5, -2); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      for (const c of this.cars) {
        ctx.save(); ctx.translate(c.x, c.y); if (c.rot) ctx.rotate(c.rot);
        const blink = c.swT > 0 ? c.dir : 0;
        if (c.truck) drawTruck(ctx, 0, 0, c.w, c.h, c.c, { blink, t });
        else drawCar(ctx, 0, 0, c.w, c.h, c.c, '#fff', { blink, t });
        ctx.restore();
      }
      if (!this.dead) {
        const sk = api.skin();
        const vis = this.inv <= 0 || Math.floor(this.inv * 10) % 2 === 0;
        if (this.nitro > 0) {
          for (const sx of [-10, 10]) {
            const fl = 18 + Math.random() * 16;
            ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.moveTo(this.px + sx - 6, py + 36); ctx.lineTo(this.px + sx, py + 36 + fl); ctx.lineTo(this.px + sx + 6, py + 36); ctx.fill();
            ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(this.px + sx - 3, py + 36); ctx.lineTo(this.px + sx, py + 36 + fl * 0.6); ctx.lineTo(this.px + sx + 3, py + 36); ctx.fill();
          }
        }
        if (vis) {
          ctx.save(); ctx.translate(this.px, py); ctx.rotate(this.tilt * 0.5);
          drawCar(ctx, 0, 0, 42, 72, sk.a, sk.b, { stripe: true });
          ctx.restore();
        }
      }
      this.fx.draw(ctx);
      if (this.nitro > 0) {
        const w = 120 * (this.nitro / 3.2);
        D.box(ctx, 120, 108, 120, 14, 7, 'rgba(21,18,59,.5)', 0);
        D.box(ctx, 120, 108, Math.max(14, w), 14, 7, '#59c8ff', 2.5);
      }
      if (this.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + this.flash * 0.5 + ')'; ctx.fillRect(0, 0, 360, H); }
    }
  }

  TB.register({
    id: 'road', name: 'Turbo Yol', tag: 'Yarış', short: 'Trafiği atlat', color: '#ff5b3a',
    desc: 'Şerit değiştir, trafiğin arasından kıl payı geç, nitroyu kap ve önüne geleni savur!',
    how: ['Sola ya da sağa dokunarak şerit değiştir', 'Arabaları son anda geç: kıl payı kombosu', 'Mavi nitro: 3 saniye ölümsüzsün'],
    coinDiv: 50, coinsHud: true,
    ms: [400, 900, 1600],
    mev: [{ e: 'near', n: [5, 12, 25], t: '{n} kez kıl payı geç' }, { e: 'coin', n: [15, 35, 60], t: 'toplam {n} altın topla' }, { e: 'nitro', n: [1, 2, 3], t: '{n} nitro kap' }],
    ach: { t: 'Asfalt kralı', n: 3000 },
    create: (api) => new Road(api),
    art(ctx, w, h, t) {
      const k = h / 120;
      ctx.fillStyle = '#4cc36b'; ctx.fillRect(0, 0, w, h);
      const rw = Math.min(w * 0.78, 170 * k), rx = (w - rw) / 2;
      ctx.fillStyle = '#4e5478'; ctx.fillRect(rx, 0, rw, h);
      ctx.fillStyle = '#fff';
      const off = (t * 120 * k) % (40 * k);
      for (let i = 1; i < 3; i++) for (let y = -40 * k + off; y < h; y += 40 * k) ctx.fillRect(rx + (rw * i) / 3 - 2 * k, y, 4 * k, 20 * k);
      for (let y = -20 * k + (off % (20 * k)); y < h; y += 20 * k) {
        ctx.fillStyle = Math.round((y - off) / (20 * k)) % 2 ? '#fff' : '#ff5b3a';
        ctx.fillRect(rx - 5 * k, y, 5 * k, 20 * k); ctx.fillRect(rx + rw, y, 5 * k, 20 * k);
      }
      drawTree(ctx, rx - 18 * k, ((t * 120 * k) % (h + 40 * k)) - 20 * k, k * 0.8, 0);
      drawTree(ctx, rx + rw + 18 * k, ((t * 120 * k + h * 0.5) % (h + 40 * k)) - 20 * k, k * 0.8, 1);
      const lane = (i) => rx + (rw * (i + 0.5)) / 3;
      ctx.save(); ctx.translate(lane(2), h * 0.3 + Math.sin(t) * 4 * k); ctx.scale(k * 0.8, k * 0.8); drawTruck(ctx, 0, 0, 46, 112, '#59c8ff', {}); ctx.restore();
      for (let i = 0; i < 3; i++) D.coin(ctx, lane(0), h * 0.15 + i * 18 * k, 6 * k, t + i);
      const sk = TB.skin(t);
      const px = lane(1) + Math.sin(t * 1.3) * 10 * k;
      ctx.save(); ctx.translate(px, h * 0.72); ctx.scale(k * 0.8, k * 0.8); ctx.rotate(Math.cos(t * 1.3) * 0.08); drawCar(ctx, 0, 0, 42, 72, sk.a, sk.b, { stripe: true }); ctx.restore();
    },
  });
})();
