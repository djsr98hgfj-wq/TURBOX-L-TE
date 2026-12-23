/* Köstebek Avı — bonk the moles before they hide; never the bombs or the bunnies */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, D = TB.D, INK = D.INK;
  const COLS = 3, ROWS = 4;
  const KINDS = {
    mole: { pts: 10, hp: 1, good: true },
    helmet: { pts: 20, hp: 2, good: true },
    gold: { pts: 50, hp: 1, good: true },
    heart: { pts: 0, hp: 1, good: true },
    bomb: { pts: 0, hp: 1, good: false },
    bunny: { pts: 0, hp: 1, good: false },
  };

  function mole(ctx, x, y, s, kind, hp, hurt, t, blink) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'bomb') {
      D.circ(ctx, 0, -26, 25, '#2d2a4a', 3);
      D.circ(ctx, -9, -36, 6, 'rgba(255,255,255,.25)', 0);
      D.box(ctx, -7, -57, 14, 10, 3, '#9aa0bd', 2.5);
      ctx.beginPath(); ctx.moveTo(0, -57); ctx.quadraticCurveTo(8, -68, 14, -64); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      const f = 4 + Math.sin(t * 30) * 2;
      D.star(ctx, 15, -65, f + 3, f * 0.5, 5, '#ffd23f', 2, t * 8);
      D.text(ctx, '!', 0, -24, 26, '#ff5b3a', { lw: 5, drop: false });
      ctx.restore(); return;
    }
    if (kind === 'heart') {
      const b = 1 + Math.sin(t * 9) * 0.06;
      ctx.scale(b, b);
      D.heart(ctx, 0, -18, 30, '#ff5b3a', 3);
      D.circ(ctx, -10, -34, 5, 'rgba(255,255,255,.6)', 0);
      ctx.restore(); return;
    }
    const bunny = kind === 'bunny';
    const fur = bunny ? '#fff3fa' : kind === 'gold' ? '#ffd23f' : '#a8714a';
    const belly = bunny ? '#ffd0ef' : kind === 'gold' ? '#fff3a8' : '#e7b58a';
    if (bunny) {
      for (const sx of [-1, 1]) { D.box(ctx, sx * 12 - 7, -88, 14, 42, 7, fur, 3); D.box(ctx, sx * 12 - 3.5, -82, 7, 30, 4, '#ff9fcf', 0); }
    }
    U.rr(ctx, -27, -58, 54, 64, 26); D.fs(ctx, fur, 3);
    if (kind === 'gold') { ctx.globalAlpha = 0.5 + Math.sin(t * 10) * 0.3; D.star(ctx, 20, -50, 7, 3, 4, '#fff', 0, t * 3); ctx.globalAlpha = 1; }
    ctx.save(); U.rr(ctx, -27, -58, 54, 64, 26); ctx.clip(); D.ell(ctx, 0, -14, 19, 21, belly); ctx.restore();
    if (hurt > 0) {
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineCap = 'round';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 10 - 4, -42); ctx.lineTo(sx * 10 + 4, -34); ctx.moveTo(sx * 10 + 4, -42); ctx.lineTo(sx * 10 - 4, -34); ctx.stroke(); }
    } else D.eyes(ctx, 0, -37, 10, 5.5, 0, 0.2, blink);
    if (bunny) { D.ell(ctx, 0, -27, 4, 3, '#ff7ac6'); ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -20); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); D.ell(ctx, -15, -27, 5, 3, 'rgba(255,122,198,.55)'); D.ell(ctx, 15, -27, 5, 3, 'rgba(255,122,198,.55)'); }
    else {
      D.ell(ctx, 0, -25, 6.5, 4.5, '#ff7ac6'); ctx.beginPath(); ctx.ellipse(0, -25, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(-4, -19, 3.5, 5); ctx.fillRect(0.5, -19, 3.5, 5);
      ctx.strokeRect(-4, -19, 3.5, 5); ctx.strokeRect(0.5, -19, 3.5, 5);
    }
    if (kind === 'helmet' && hp > 1) {
      ctx.beginPath(); ctx.arc(0, -46, 28, Math.PI, 0); ctx.closePath(); D.fs(ctx, '#ffb11f', 3);
      D.box(ctx, -32, -49, 64, 8, 4, '#ff8a1f', 3);
      D.box(ctx, -4, -73, 8, 20, 3, '#ffd23f', 2.5);
    }
    ctx.restore();
  }
  function hammer(ctx, x, y, a) {
    const L = 60;
    ctx.save(); ctx.translate(x + 56, y + 22); ctx.rotate(-0.2 - a * 1.0);
    D.box(ctx, -5, -L + 6, 10, L, 4, '#c98a4b', 3);
    D.box(ctx, -26, -L - 14, 52, 28, 9, '#ff5b3a', 3);
    D.box(ctx, -26, -L - 14, 10, 28, 4, '#ffd23f', 3); D.box(ctx, 16, -L - 14, 10, 28, 4, '#ffd23f', 3);
    ctx.restore();
  }

  class Moles {
    constructor(api) {
      this.api = api;
      this.fx = new TB.FX();
      this.t = 0; this.score = 0; this.lives = 3; this.combo = 0; this.comboT = 0; this.hits = 0;
      this.spawnT = 0.6; this.frenzy = 0; this.nextFrenzy = 25; this.hamm = []; this.banner = null; this.goldStreak = 0;
      this.holes = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.holes.push({ c, r, x: 0, y: 0, m: null });
    }
    resize(W, H) {
      const top = 238, bot = H - 64, sp = (bot - top) / (ROWS - 1);
      for (const h of this.holes) { h.x = 66 + h.c * 114; h.y = top + h.r * sp; }
      this.rowSp = sp;
    }
    stay() { return Math.max(0.48, 1.15 - this.t * 0.0095); }
    interval() { return Math.max(0.3, 0.85 - this.t * 0.008); }
    maxUp() { return Math.min(5, 2 + Math.floor(this.t / 14)); }
    spawn(force) {
      const free = this.holes.filter((h) => !h.m);
      if (!free.length) return;
      const up = this.holes.length - free.length;
      if (!force && up >= this.maxUp()) return;
      const h = U.pick(free);
      let kind = 'mole';
      const tt = this.t;
      if (this.frenzy > 0) kind = Math.random() < 0.3 ? 'gold' : 'mole';
      else {
        const w = [['bomb', tt > 6 ? Math.min(0.2, 0.09 + tt * 0.0018) : 0], ['bunny', tt > 14 ? 0.1 : 0], ['helmet', tt > 10 ? 0.18 : 0], ['gold', 0.07], ['heart', this.lives < 3 && tt > 8 ? 0.025 : 0]];
        let r = Math.random();
        for (const [k, p] of w) { if (r < p) { kind = k; break; } r -= p; }
      }
      const st = this.frenzy > 0 ? 0.8 : kind === 'gold' ? this.stay() * 0.62 : this.stay() * (kind === 'helmet' ? 1.25 : 1);
      h.m = { k: kind, hp: KINDS[kind].hp, s: 'up', a: 0, life: st, hurt: 0, hitT: 0, blink: U.rand(0, 3) };
    }
    hole(x, y) {
      let best = null, bd = 1e9;
      for (const h of this.holes) {
        const dx = x - h.x, dy = y - (h.y - 22);
        const d = dx * dx * 0.8 + dy * dy;
        if (Math.abs(dx) < 56 && dy > -100 && dy < 52 && d < bd) { bd = d; best = h; }
      }
      return best;
    }
    down(x, y) {
      const api = this.api;
      this.hamm.push({ x, y, t: 0 });
      const h = this.hole(x, y);
      const m = h && h.m;
      if (!m || m.done || m.a < 0.3) {
        api.sfx.thud(); this.combo = 0; this.fx.ring(x, y, 'rgba(255,255,255,.7)', 4, 26, 0.25, 3);
        return;
      }
      const K = KINDS[m.k];
      if (!K.good) {
        if (m.k === 'bomb') {
          this.fx.burst(h.x, h.y - 30, ['#ffd23f', '#ff5b3a', '#2d2a4a', '#fff'], 26, 300, 0.7, 6, 300, 's');
          this.fx.ring(h.x, h.y - 30, '#ffd23f', 10, 90, 0.4, 7);
          api.sfx.boom(); api.shake(14); api.vib(140);
          this.fx.text(h.x, h.y - 80, 'BUM!', '#ff5b3a', 30);
        } else {
          api.sfx.error(); api.shake(6); api.vib(80);
          this.fx.text(U.clamp(h.x, 100, 260), h.y - 100, 'Tavşana dokunma!', '#ff7ac6', 20);
        }
        h.m = null; this.combo = 0;
        this.loseLife();
        return;
      }
      m.hp--; m.hitT = 0.12;
      if (m.hp > 0) {
        api.sfx.rim(); api.vib(20);
        this.fx.burst(h.x, h.y - 70, ['#ffb11f', '#ffd23f', '#fff'], 10, 200, 0.45, 5, 500, 's');
        this.fx.text(h.x, h.y - 96, 'KASK!', '#ffb11f', 20);
        m.s = 'up'; m.life = Math.max(m.life, 0.45);
        return;
      }
      if (m.k === 'heart') {
        this.lives = Math.min(3, this.lives + 1);
        api.sfx.power(); api.vib(30);
        this.fx.text(h.x, h.y - 80, '+1 CAN', '#ff5b3a', 24);
        this.fx.burst(h.x, h.y - 30, ['#ff5b3a', '#ff7ac6', '#fff'], 14, 200, 0.5, 5, 0);
        m.s = 'down'; m.done = true;
        return;
      }
      this.combo++; this.comboT = 1.6; this.hits++;
      const mult = Math.min(5, 1 + Math.floor(this.combo / 4)) * (this.frenzy > 0 ? 2 : 1);
      const pts = KINDS[m.k].pts * mult;
      this.score += pts; api.setScore(this.score);
      m.hurt = 0.32; m.s = 'down'; m.done = true;
      api.sfx.bonk(); api.sfx.point(this.combo); api.vib(m.k === 'gold' ? 40 : 18); api.shake(m.k === 'gold' ? 6 : 3);
      this.fx.burst(h.x, h.y - 40, m.k === 'gold' ? ['#ffd23f', '#fff3a8', '#fff'] : ['#fff', '#ffd23f', '#e7b58a'], m.k === 'gold' ? 18 : 9, 230, 0.5, 5, 400, 'r');
      this.fx.text(h.x, h.y - 88, '+' + pts, m.k === 'gold' ? '#ffd23f' : '#fff', m.k === 'gold' ? 28 : 22);
      api.event('mole');
      if (m.k === 'gold') { api.addCoins(2); api.event('gold'); api.sfx.coin(); }
      if (this.combo % 4 === 0 && this.combo <= 16) { this.banner = { s: 'KOMBO x' + Math.min(5, mult), t: 0, c: '#59c8ff' }; api.sfx.combo(this.combo / 4); }
      if (this.hits >= this.nextFrenzy && this.frenzy <= 0) this.startFrenzy();
    }
    startFrenzy() {
      const api = this.api;
      this.frenzy = 5; this.nextFrenzy = this.hits + 30;
      this.banner = { s: 'ÇILGIN MOD!', sub: '2x puan', t: 0, c: '#ffd23f' };
      api.sfx.levelup(); api.vib(60); api.event('frenzy');
      for (const h of this.holes) if (h.m && !KINDS[h.m.k].good) h.m.s = 'down';
    }
    loseLife() {
      this.lives--;
      if (this.lives <= 0) { this.api.over(); }
    }
    update(dt) {
      const api = this.api;
      this.t += dt;
      if (this.frenzy > 0) { this.frenzy -= dt; if (this.frenzy <= 0) { this.banner = { s: 'Mod bitti', t: 0, c: '#fff' }; } }
      this.comboT -= dt; if (this.comboT <= 0 && this.combo) this.combo = 0;
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawn();
        if (this.frenzy > 0) this.spawn(true);
        this.spawnT = this.frenzy > 0 ? 0.24 : this.interval() * U.rand(0.75, 1.2);
      }
      for (const h of this.holes) {
        const m = h.m; if (!m) continue;
        m.blink -= dt; if (m.blink < -0.12) m.blink = U.rand(1.5, 3.5);
        m.hitT = Math.max(0, m.hitT - dt);
        if (m.hurt > 0) m.hurt -= dt;
        if (m.s === 'up') {
          m.a = Math.min(1, m.a + dt / 0.12);
          if (m.a >= 1) { m.life -= dt; if (m.life <= 0) m.s = 'down'; }
        } else {
          m.a -= dt / (m.hurt > 0 ? 0.3 : 0.12);
          if (m.a <= 0) {
            const escaped = !m.done && !m.free && (m.k === 'mole' || m.k === 'helmet');
            h.m = null;
            if (escaped && this.frenzy <= 0) {
              this.combo = 0;
              this.fx.text(h.x, h.y - 50, 'KAÇTI!', '#ff5b3a', 20);
              api.sfx.error(); api.vib(50);
              this.loseLife();
              if (this.lives <= 0) return;
            }
          }
        }
      }
      for (let i = this.hamm.length - 1; i >= 0; i--) { this.hamm[i].t += dt; if (this.hamm[i].t > 0.22) this.hamm.splice(i, 1); }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.2) this.banner = null; }
      this.fx.update(dt);
    }
    revive() {
      this.lives = 2; this.combo = 0;
      for (const h of this.holes) h.m = null;
      this.spawnT = 0.8;
    }
    after(dt) { this.t += dt; this.fx.update(dt); for (const h of this.hamm) h.t += dt; }
    idle(dt) {
      this.t += dt;
      const h = this.holes[4];
      if (!h.m) h.m = { k: 'mole', hp: 1, s: 'up', a: 0, life: 99, hurt: 0, hitT: 0, blink: 1 };
      h.m.a = Math.min(1, h.m.a + dt * 3);
      h.m.blink -= dt; if (h.m.blink < -0.12) h.m.blink = U.rand(1.5, 3.5);
    }
    start() { const h = this.holes[4]; if (h.m && h.m.life > 50) { h.m.life = 1.1; h.m.free = true; } this.t = 0; }
    draw(ctx) {
      const api = this.api, H = api.H, t = this.t;
      const fr = this.frenzy > 0;
      ctx.fillStyle = fr ? '#2fd07f' : '#5bd35b'; ctx.fillRect(-20, -20, 400, H + 40);
      ctx.fillStyle = fr ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.08)';
      for (let y = 140; y < H; y += 48) for (let x = (y / 48) % 2 ? 0 : 24; x < 380; x += 48) ctx.fillRect(x, y, 24, 24);
      D.box(ctx, -10, 100, 380, 54, 0, '#fff3dd', 3);
      for (let i = 0; i < 3; i++) D.heart(ctx, 32 + i * 36, 134, 17, i < this.lives ? '#ff5b3a' : 'rgba(21,18,59,.2)', i < this.lives ? 3 : 0);
      const mult = Math.min(5, 1 + Math.floor(this.combo / 4)) * (fr ? 2 : 1);
      D.text(ctx, 'x' + mult, 330, 128, 26, mult > 1 ? '#ffd23f' : '#fff', { lw: 6 });
      if (this.combo > 1) D.text(ctx, this.combo + ' seri', 250, 128, 18, '#59c8ff', { lw: 5 });
      if (fr) { D.box(ctx, 110, 142, 140, 10, 5, 'rgba(21,18,59,.25)', 0); D.box(ctx, 110, 142, 140 * this.frenzy / 5, 10, 5, '#ffd23f', 2); }
      for (const h of this.holes) {
        D.ell(ctx, h.x, h.y + 4, 50, 19, '#8a5a34');
        ctx.beginPath(); ctx.ellipse(h.x, h.y + 4, 50, 19, 0, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
        D.ell(ctx, h.x, h.y + 1, 40, 13, '#2a1a10');
        const m = h.m;
        if (m) {
          ctx.save();
          ctx.beginPath(); ctx.rect(h.x - 60, h.y - 140, 120, 141); ctx.ellipse(h.x, h.y + 1, 40, 13, 0, 0, Math.PI); ctx.clip();
          const a = U.easeOutBack(U.clamp(m.a, 0, 1));
          const sq = m.hitT > 0 ? 0.82 : 1;
          ctx.translate(h.x, h.y + 64 * (1 - a) + 8);
          ctx.scale(1 / Math.sqrt(sq), sq);
          mole(ctx, 0, 0, 1, m.k, m.hp, m.hurt, t, m.blink < 0);
          ctx.restore();
          if (m.hurt > 0 && m.k !== 'heart') for (let i = 0; i < 3; i++) { const a2 = t * 6 + (i * Math.PI * 2) / 3; D.star(ctx, h.x + Math.cos(a2) * 26, h.y - 60 + Math.sin(a2) * 8, 6, 2.5, 4, '#ffd23f', 1.5); }
        }
        ctx.beginPath(); ctx.ellipse(h.x, h.y + 1, 40, 13, 0, 0, Math.PI); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      }
      for (const hm of this.hamm) hammer(ctx, hm.x, hm.y, Math.min(1, hm.t / 0.07));
      this.fx.draw(ctx);
      if (this.banner) {
        const b = this.banner, k = Math.min(1, b.t / 0.2);
        ctx.globalAlpha = b.t > 0.9 ? Math.max(0, 1 - (b.t - 0.9) / 0.3) : 1;
        ctx.save(); ctx.translate(180, 186); const s = U.easeOutBack(k); ctx.scale(s, s);
        D.text(ctx, b.s, 0, 0, 34, b.c, { lw: 8 }); if (b.sub) D.text(ctx, b.sub, 0, 34, 20, '#fff', { lw: 5 });
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  TB.register({
    id: 'moles', name: 'Köstebek Avı', tag: 'Refleks', short: 'Çak çak çak', color: '#5bd35b',
    desc: 'Deliklerden fırlayan köstebeklere çekici indir! Bombalara ve tavşanlara sakın dokunma. Seri yap, çılgın moda gir!',
    how: ['Köstebeğe dokun: bonk!', 'Kaçan köstebek can götürür', 'Bomba ve tavşana dokunma'],
    coinDiv: 25, coinsHud: true,
    ms: [400, 1000, 2000],
    mev: [{ e: 'mole', n: [40, 100, 200], t: 'toplam {n} köstebek yakala' }, { e: 'gold', n: [3, 8, 15], t: '{n} altın köstebek yakala' }, { e: 'frenzy', n: [1, 2, 3], t: '{n} kez çılgın moda gir' }],
    ach: { t: 'Çekiç ustası', n: 3000 },
    create: (api) => new Moles(api),
    art(ctx, w, h, t) {
      ctx.fillStyle = '#5bd35b'; ctx.fillRect(0, 0, w, h);
      const k = h / 130;
      ctx.save(); ctx.translate(w / 2 - 81 * k, 0); ctx.scale(k, k);
      const P = [[31, 114, 'mole', 0], [131, 114, 'helmet', 1.3], [81, 76, 'gold', 2.6]];
      for (const [x, y, kind, ph] of P) {
        D.ell(ctx, x, y + 3, 30, 11, '#8a5a34'); D.ell(ctx, x, y + 1, 24, 8, '#2a1a10');
        const a = U.clamp(Math.sin(t * 2.2 + ph) * 1.6, 0, 1);
        ctx.save(); ctx.beginPath(); ctx.rect(x - 50, y - 120, 100, 121); ctx.ellipse(x, y + 1, 24, 8, 0, 0, Math.PI); ctx.clip();
        mole(ctx, x, y + 56 * (1 - a) * 0.66 + 6, 0.66, kind, 2, 0, t, false);
        ctx.restore();
      }
      ctx.save(); ctx.translate(98, 40); ctx.scale(0.7, 0.7); hammer(ctx, 0, 0, (Math.sin(t * 4.4) + 1) / 2); ctx.restore();
      ctx.restore();
    },
  });
})();
