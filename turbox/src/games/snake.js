/* Obur Yılan — swipe to steer, eat apples, chase the golden star, avoid walls, rocks and your own tail */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const COLS = 15;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function apple(ctx, x, y, r, t) {
    const b = Math.sin(t * 4) * r * 0.06;
    D.shadow(ctx, x, y + r * 0.85, r * 0.7, r * 0.22, 0.25);
    D.circ(ctx, x, y + b, r * 0.82, '#ff5b3a', Math.max(2, r * 0.12));
    ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.2 + b, r * 0.22, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.12); ctx.beginPath(); ctx.moveTo(x, y - r * 0.7 + b); ctx.lineTo(x + r * 0.1, y - r * 1.05 + b); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + r * 0.38, y - r * 0.9 + b, r * 0.32, r * 0.16, -0.5, 0, 7); D.fs(ctx, '#19d3a2', Math.max(1.5, r * 0.1));
  }

  class Snake {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.score = 0; this.eaten = 0; this.rocks = []; this.star = null; this.q = []; this.grow = 0; this.wait = false; this.dead = false;
    }
    resize(W, H) {
      if (!this.rows) {
        this.rows = Math.max(16, Math.floor((H - 124) / 22));
        this.reset();
      }
      const c = Math.min(Math.floor(334 / COLS), Math.floor((H - 124) / this.rows));
      this.c = c;
      this.bx = Math.round((360 - c * COLS) / 2);
      this.by = Math.round(104 + Math.max(0, (H - 124 - c * this.rows) * 0.5));
    }
    reset() {
      const cy = Math.floor(this.rows / 2);
      this.body = [[6, cy], [5, cy], [4, cy], [3, cy]];
      this.dir = 'right'; this.step = 0.14; this.acc = 0;
      this.food = [10, cy];
      this.prevTail = [2, cy];
    }
    free(x, y) {
      if (this.body.some((p) => p[0] === x && p[1] === y)) return false;
      if (this.rocks.some((p) => p[0] === x && p[1] === y)) return false;
      if (this.food && this.food[0] === x && this.food[1] === y) return false;
      if (this.star && this.star.x === x && this.star.y === y) return false;
      return true;
    }
    randomFree(minDist) {
      const h = this.body[0];
      for (let i = 0; i < 400; i++) {
        const x = U.randi(0, COLS - 1), y = U.randi(0, this.rows - 1);
        if (this.free(x, y) && Math.abs(x - h[0]) + Math.abs(y - h[1]) >= (minDist || 0)) return [x, y];
      }
      return null;
    }
    turn(d) {
      if (this.dead) return;
      const last = this.q.length ? this.q[this.q.length - 1] : this.dir;
      const a = DIRS[d], b = DIRS[last];
      if (d === last || (a[0] === -b[0] && a[1] === -b[1])) return;
      if (this.q.length < 2) this.q.push(d);
      this.wait = false;
    }
    down(x, y) { this.sx = x; this.sy = y; this.sw = false; }
    move(x, y, id, pressed) {
      if (!pressed || this.sx == null) return;
      const dx = x - this.sx, dy = y - this.sy;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      this.sx = x; this.sy = y; this.sw = true;
    }
    up(x, y) {
      if (this.sx == null) return;
      if (!this.sw && x >= 0) {
        const h = this.body[0], hx = this.bx + (h[0] + 0.5) * this.c, hy = this.by + (h[1] + 0.5) * this.c;
        const dx = x - hx, dy = y - hy;
        if (this.dir === 'left' || this.dir === 'right') this.turn(dy < 0 ? 'up' : 'down');
        else this.turn(dx < 0 ? 'left' : 'right');
      }
      this.sx = null;
    }
    key(code, dn) {
      if (!dn) return;
      const m = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[code];
      if (m) this.turn(m);
    }
    tick() {
      if (this.q.length) this.dir = this.q.shift();
      const d = DIRS[this.dir], h = this.body[0];
      const nx = h[0] + d[0], ny = h[1] + d[1];
      const willGrow = this.grow > 0;
      const bodyHit = this.body.some((p, i) => p[0] === nx && p[1] === ny && (willGrow || i < this.body.length - 1));
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= this.rows || bodyHit || this.rocks.some((p) => p[0] === nx && p[1] === ny)) { this.die(); return; }
      this.body.unshift([nx, ny]);
      if (this.grow > 0) { this.grow--; this.prevTail = null; } else this.prevTail = this.body.pop();
      const api = this.api;
      const cx = this.bx + (nx + 0.5) * this.c, cy = this.by + (ny + 0.5) * this.c;
      if (this.food && nx === this.food[0] && ny === this.food[1]) {
        this.eaten++; this.grow += 1; this.score += 10;
        this.fx.burst(cx, cy, ['#ff5b3a', '#19d3a2', '#fff'], 10, 150, 0.45, 4, 200);
        this.fx.text(cx, cy - 20, '+10', '#fff', 20);
        api.sfx.eat(this.eaten); api.vib(10); api.event('apple');
        this.step = Math.max(0.065, 0.14 - this.eaten * 0.0026);
        this.food = this.randomFree(3);
        if (this.eaten % 6 === 0 && !this.star) { const p = this.randomFree(5); if (p) this.star = { x: p[0], y: p[1], t: 7 }; }
        if (this.eaten % 5 === 0 && this.eaten >= 10 && this.rocks.length < 14) { const p = this.randomFree(5); if (p) { this.rocks.push(p); this.fx.ring(this.bx + (p[0] + 0.5) * this.c, this.by + (p[1] + 0.5) * this.c, '#fff', 4, 30, 0.4, 3); } }
      }
      if (this.star && nx === this.star.x && ny === this.star.y) {
        this.score += 50; this.grow += 2;
        this.fx.burst(cx, cy, ['#ffd23f', '#fff'], 20, 220, 0.6, 5, 120);
        this.fx.text(cx, cy - 24, '+50', '#ffd23f', 28);
        this.star = null;
        api.sfx.power(); api.vib(30); api.shake(3); api.event('star');
      }
      api.setScore(this.score);
    }
    die() {
      const api = this.api;
      this.dead = true; this.q.length = 0;
      const h = this.body[0];
      this.fx.burst(this.bx + (h[0] + 0.5) * this.c, this.by + (h[1] + 0.5) * this.c, ['#fff', '#ffd23f', '#ff5b3a'], 24, 240, 0.6, 5, 100, 's');
      api.sfx.crash(); api.shake(9); api.vib(120);
      api.over();
    }
    revive() { this.dead = false; this.wait = true; this.acc = 0; this.q.length = 0; }
    update(dt) {
      this.t += dt;
      if (this.star) { this.star.t -= dt; if (this.star.t <= 0) this.star = null; }
      if (!this.dead && !this.wait) {
        this.acc += dt;
        let n = 0;
        while (this.acc >= this.step && n++ < 3 && !this.dead) { this.acc -= this.step; this.tick(); }
      }
      this.fx.update(dt);
    }
    after(dt) { this.t += dt; this.fx.update(dt); }
    idle(dt) { this.t += dt; }
    cellXY(p) { return [this.bx + (p[0] + 0.5) * this.c, this.by + (p[1] + 0.5) * this.c]; }
    draw(ctx) {
      const api = this.api, H = api.H, c = this.c, t = this.t;
      ctx.fillStyle = '#2f9b4d'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = '#36a956';
      for (let y = -20; y < H; y += 40) for (let x = ((y / 40) % 2) * 20 - 20; x < 380; x += 40) ctx.fillRect(x, y, 20, 20);
      const bw = c * COLS, bh = c * this.rows;
      D.box(ctx, this.bx - 8, this.by - 8 + 6, bw + 16, bh + 16, 16, INK, 0);
      D.box(ctx, this.bx - 8, this.by - 8, bw + 16, bh + 16, 16, '#8ee067', 3.5);
      for (let y = 0; y < this.rows; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) { ctx.fillStyle = '#7fd35a'; ctx.fillRect(this.bx + x * c, this.by + y * c, c, c); }
      for (const r of this.rocks) {
        const [x, y] = this.cellXY(r);
        D.shadow(ctx, x + 2, y + c * 0.35, c * 0.45, c * 0.15, 0.3);
        ctx.beginPath(); ctx.moveTo(x - c * 0.45, y + c * 0.3); ctx.lineTo(x - c * 0.35, y - c * 0.2); ctx.lineTo(x - c * 0.05, y - c * 0.42); ctx.lineTo(x + c * 0.35, y - c * 0.25); ctx.lineTo(x + c * 0.45, y + c * 0.3); ctx.closePath();
        D.fs(ctx, '#9aa0bd', 2.5);
        ctx.fillStyle = '#c3c7dc'; ctx.beginPath(); ctx.moveTo(x - c * 0.25, y - c * 0.15); ctx.lineTo(x - c * 0.05, y - c * 0.3); ctx.lineTo(x + c * 0.05, y - c * 0.1); ctx.closePath(); ctx.fill();
      }
      if (this.food) { const [x, y] = this.cellXY(this.food); apple(ctx, x, y, c * 0.55, t); }
      if (this.star) {
        const [x, y] = this.cellXY([this.star.x, this.star.y]);
        const p = this.star.t / 7;
        ctx.beginPath(); ctx.arc(x, y, c * 0.75, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
        const s = 1 + Math.sin(t * 8) * 0.08;
        D.star(ctx, x, y, c * 0.55 * s, c * 0.25 * s, 5, '#ffd23f', 2.5, -Math.PI / 2 + t);
      }
      const sk = api.skin();
      const p = this.dead || this.wait ? 0 : Math.min(1, this.acc / this.step);
      const pts = this.body.map((b) => this.cellXY(b));
      const d = DIRS[this.dir];
      const dirNext = this.q.length ? DIRS[this.q[0]] : d;
      const hx = pts[0][0] + (this.dead || this.wait ? 0 : dirNext[0] * c * p * 0.999), hy = pts[0][1] + (this.dead || this.wait ? 0 : dirNext[1] * c * p * 0.999);
      const path = [[hx, hy]].concat(pts);
      if (this.prevTail && !this.dead && !this.wait) {
        const pt = this.cellXY(this.prevTail), last = pts[pts.length - 1];
        path[path.length - 1] = last;
        path.push([U.lerp(pt[0], last[0], p), U.lerp(pt[1], last[1], p)]);
      }
      const stroke = (w, col) => { ctx.beginPath(); ctx.moveTo(path[0][0], path[0][1]); for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
      ctx.save(); ctx.translate(3, 5); stroke(c * 0.84, 'rgba(21,18,59,.25)'); ctx.restore();
      stroke(c * 0.84 + 5, INK);
      stroke(c * 0.84, sk.a);
      stroke(c * 0.3, U.shade(sk.a, 0.3));
      for (let i = 2; i < pts.length; i += 2) D.circ(ctx, pts[i][0], pts[i][1], c * 0.14, sk.b, 0);
      ctx.lineCap = 'butt';
      const ang = Math.atan2(dirNext[1], dirNext[0]);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
      if (!this.dead && Math.sin(t * 3) > 0.85) { ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(c * 0.4, 0); ctx.lineTo(c * 0.8, 0); ctx.lineTo(c * 0.95, -c * 0.12); ctx.moveTo(c * 0.8, 0); ctx.lineTo(c * 0.95, c * 0.12); ctx.stroke(); }
      D.circ(ctx, 0, 0, c * 0.56, sk.a, 3);
      ctx.rotate(-ang);
      const ex = Math.cos(ang + Math.PI / 2) * c * 0.26, ey = Math.sin(ang + Math.PI / 2) * c * 0.26;
      const fx = Math.cos(ang) * c * 0.12, fy = Math.sin(ang) * c * 0.12;
      for (const s of [-1, 1]) {
        if (this.dead) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; const X = fx + ex * s, Y = fy + ey * s; ctx.beginPath(); ctx.moveTo(X - 4, Y - 4); ctx.lineTo(X + 4, Y + 4); ctx.moveTo(X + 4, Y - 4); ctx.lineTo(X - 4, Y + 4); ctx.stroke(); continue; }
        D.circ(ctx, fx + ex * s, fy + ey * s, c * 0.19, '#fff', 2.2);
        D.circ(ctx, fx + ex * s + Math.cos(ang) * c * 0.07, fy + ey * s + Math.sin(ang) * c * 0.07, c * 0.1, INK, 0);
      }
      ctx.restore();
      if (this.wait) {
        const [x, y] = [hx, hy];
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6);
        D.text(ctx, 'Yön seç', x, y - c * 1.6, 22, '#fff', { lw: 6 });
        ctx.globalAlpha = 1;
      }
      this.fx.draw(ctx);
    }
  }

  TB.register({
    id: 'snake', name: 'Obur Yılan', tag: 'Klasik', short: 'Elmaları ye', color: '#19d3a2',
    desc: 'Kaydırarak yönlendir, elmaları ye, uzadıkça hızlan. Altın yıldızı kaçırma, kayalara çarpma!',
    how: ['Kaydırarak ya da dokunarak yön değiştir', 'Elma +10, altın yıldız +50 puan', 'Duvara, kayaya ve kuyruğuna çarpma'],
    coinDiv: 10, coinsHud: false,
    ms: [100, 250, 450],
    mev: [{ e: 'apple', n: [10, 20, 35], t: 'toplam {n} elma ye' }, { e: 'star', n: [1, 2, 4], t: '{n} altın yıldız yakala' }],
    ach: { t: 'Dev yılan', n: 600 },
    create: (api) => new Snake(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#8ee067'; ctx.fillRect(0, 0, w, h);
      const c = h / 6;
      ctx.fillStyle = '#7fd35a';
      for (let y = 0; y < 7; y++) for (let x = 0; x < Math.ceil(w / c); x++) if ((x + y) % 2) ctx.fillRect(x * c, y * c, c, c);
      const sk = TB.skin(t);
      const pts = [];
      for (let i = 0; i < 26; i++) { const u = t * 1.2 - i * 0.12; pts.push([w / 2 + Math.cos(u) * w * 0.3, h / 2 + Math.sin(u * 2) * h * 0.22]); }
      const st = (lw, col) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
      st(c * 0.7 + 5, INK); st(c * 0.7, sk.a); st(c * 0.24, U.shade(sk.a, 0.3));
      ctx.lineCap = 'butt';
      D.circ(ctx, pts[0][0], pts[0][1], c * 0.46, sk.a, 3);
      D.eyes(ctx, pts[0][0], pts[0][1] - c * 0.05, c * 0.2, c * 0.14, 0.3, 0, false);
      apple(ctx, w * 0.82, h * 0.22, c * 0.5, t);
    },
  });
})();
