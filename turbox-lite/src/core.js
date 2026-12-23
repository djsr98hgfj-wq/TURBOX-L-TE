/* TURBOX LİTE core: utilities, save data, audio, haptics, ads bridge, back-button stack */
(function () {
  'use strict';
  const TB = (window.TB = window.TB || {});
  TB.VERSION = 'lite-1.0';

  // ---------------------------------------------------------------- utils
  const shadeCache = new Map();
  const U = (TB.U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    approach: (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target)),
    easeOutBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    damp: (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt),
    shade(hex, amt) {
      const key = hex + amt;
      let v = shadeCache.get(key);
      if (v) return v;
      if (hex[0] !== '#') {
        const m = /hsl\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\)/.exec(hex);
        if (m) {
          let l = +m[3];
          l = amt < 0 ? l * (1 + amt) : l + (100 - l) * amt;
          v = 'hsl(' + m[1] + ',' + m[2] + '%,' + l.toFixed(0) + '%)';
        } else v = hex;
        if (shadeCache.size > 6000) shadeCache.clear();
        shadeCache.set(key, v);
        return v;
      }
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map((x) => x + x).join('');
      const n = parseInt(c, 16);
      let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
      else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
      v = 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
      shadeCache.set(key, v);
      return v;
    },
    alpha(hex, a) {
      if (hex[0] !== '#') return hex.indexOf('hsl(') === 0 ? hex.replace('hsl(', 'hsla(').replace(')', ',' + a + ')') : hex;
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map((x) => x + x).join('');
      const n = parseInt(c, 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    },
    rr(ctx, x, y, w, h, r) {
      r = Math.max(0, Math.min(r, w / 2, h / 2));
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },
    today() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },
    dayDiff(a, b) {
      const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
      return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
    },
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    seeded(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    },
    fmt: (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    icon: (id, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + '><use href="#i-' + id + '"/></svg>',
  });

  // ---------------------------------------------------------------- save data
  const KEY = 'turboxlite.save.v1';
  function defaults() {
    return {
      v: 1, coins: 150, xp: 0, level: 1,
      look: { skin: 'sk1', shirt: 'sh_tom', pants: 'pa_ink', hat: 'h_none', face: 'f_smile', back: 'b_none', trail: 't_none', pet: 'p_none' },
      owned: [],
      best: { obby: 0, lava: 0, color: 0, floors: 0, potato: 0, run: 0 }, obby: { cur: 1 }, wins: { color: 0, floors: 0, potato: 0 },
      stats: { jumps: 0, deaths: 0, coins: 0, plays: 0, buys: 0, stages: 0, quests: 0 },
      quests: { day: null, list: [], all: false },
      daily: { last: null, streak: 0 }, badges: {},
      set: { snd: true, mus: true, vib: true, gfx: 'auto', sens: 1 }, howto: {}, created: Date.now(),
    };
  }
  let storageOk = true;
  function load(seed) {
    let d = null;
    try { const s = localStorage.getItem(KEY); if (s) d = JSON.parse(s); } catch (e) { storageOk = false; }
    if (!d && seed && seed.v === 1) d = seed;
    const base = defaults();
    if (!d || typeof d !== 'object') return base;
    for (const k in base) {
      if (d[k] === undefined || d[k] === null) d[k] = base[k];
      else if (typeof base[k] === 'object' && !Array.isArray(base[k]) && base[k] !== null) {
        for (const kk in base[k]) if (d[k][kk] === undefined) d[k][kk] = base[k][kk];
      }
    }
    if (!Array.isArray(d.owned)) d.owned = [];
    if (!isFinite(d.coins)) d.coins = 0;
    return d;
  }
  let saveTimer = 0;
  TB.persist = function (now) {
    clearTimeout(saveTimer);
    const run = () => { try { localStorage.setItem(KEY, JSON.stringify(TB.save)); } catch (e) { storageOk = false; } };
    if (now) run(); else saveTimer = setTimeout(run, 250);
  };
  TB.loadSave = function (seed) { TB.save = load(seed); return TB.save; };
  TB.resetSave = function () { TB.save = defaults(); TB.persist(true); };
  TB.storageOk = () => storageOk;

  // ---------------------------------------------------------------- audio (synthesised, no files)
  const A = (TB.audio = {
    ctx: null, out: null, nb: null,
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try { this.ctx = new AC(); } catch (e) { return; }
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12; comp.ratio.value = 6;
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.7;
        this.out.connect(comp); comp.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = b.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.nb = b;
      }
      if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
    },
    ok() { return !!(this.ctx && TB.save && TB.save.set.snd && this.ctx.state === 'running'); },
    tone(f, d, o) {
      o = o || {};
      if (!this.ok()) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
      const v = o.vol == null ? 0.25 : o.vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g); g.connect(this.out);
      osc.start(t); osc.stop(t + d + 0.05);
    },
    noise(d, o) {
      o = o || {};
      if (!this.ok()) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0);
      const s = c.createBufferSource();
      s.buffer = this.nb; s.loop = true;
      const f = c.createBiquadFilter();
      f.type = o.ft || 'lowpass';
      f.frequency.setValueAtTime(o.f || 3000, t);
      if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
      f.Q.value = o.q || 0.7;
      const g = c.createGain();
      const v = o.vol == null ? 0.3 : o.vol;
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(g); g.connect(this.out);
      s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
    },
  });
  const S = (TB.sfx = {});
  const semi = (b, n) => b * Math.pow(2, n / 12);
  function def(name, fn, gap) {
    let last = -1;
    gap = gap == null ? 0.03 : gap;
    S[name] = function () {
      if (!A.ok()) return;
      const now = A.ctx.currentTime;
      if (now - last < gap) return;
      last = now;
      try { fn.apply(null, arguments); } catch (e) {}
    };
  }
  def('click', () => A.tone(520, 0.06, { type: 'square', vol: 0.06, to: 760 }));
  def('pop', (p) => A.tone(380 * (p || 1), 0.09, { type: 'sine', vol: 0.28, to: 900 * (p || 1) }));
  def('coin', () => { A.tone(988, 0.07, { type: 'square', vol: 0.05 }); A.tone(1319, 0.15, { type: 'square', vol: 0.05, delay: 0.065 }); }, 0.045);
  def('point', (i) => A.tone(semi(523, ((i || 0) % 12)), 0.12, { type: 'triangle', vol: 0.2 }));
  def('jump', (p) => A.tone(280 * (p || 1), 0.16, { type: 'square', vol: 0.05, to: 620 * (p || 1) }));
  def('spring', () => { A.tone(200, 0.3, { type: 'sine', vol: 0.3, to: 1200 }); A.tone(400, 0.25, { type: 'square', vol: 0.04, to: 1600 }); });
  def('bounce', (p) => A.tone(200 * (p || 1), 0.12, { type: 'sine', vol: 0.32, to: 420 * (p || 1) }));
  def('hit', () => { A.noise(0.12, { f: 2600, to: 300, vol: 0.22 }); A.tone(170, 0.12, { type: 'square', vol: 0.07, to: 60 }); });
  def('crash', () => { A.noise(0.6, { f: 3200, to: 90, vol: 0.42 }); A.tone(120, 0.45, { type: 'sawtooth', vol: 0.1, to: 38 }); }, 0.2);
  def('boom', () => { A.noise(0.8, { f: 1400, to: 60, vol: 0.5 }); A.tone(90, 0.6, { type: 'sine', vol: 0.45, to: 28 }); }, 0.15);
  def('whoosh', () => A.noise(0.28, { ft: 'bandpass', f: 500, to: 3200, q: 1.6, vol: 0.22 }), 0.08);
  def('power', () => [0, 4, 7, 12].forEach((n, i) => A.tone(semi(523, n), 0.13, { type: 'square', vol: 0.055, delay: i * 0.06 })), 0.2);
  def('combo', (n) => { const b = semi(523, Math.min(n || 1, 14)); A.tone(b, 0.1, { type: 'square', vol: 0.055 }); A.tone(b * 1.5, 0.18, { type: 'square', vol: 0.055, delay: 0.06 }); });
  def('perfect', (n) => { const b = semi(660, Math.min(n || 0, 12)); A.tone(b, 0.3, { type: 'sine', vol: 0.26 }); A.tone(b * 2, 0.32, { type: 'sine', vol: 0.09, delay: 0.02 }); A.tone(b * 3, 0.2, { type: 'sine', vol: 0.04, delay: 0.04 }); });
  def('place', () => A.tone(170, 0.09, { type: 'square', vol: 0.06, to: 110 }));
  def('slice', () => { A.noise(0.12, { ft: 'highpass', f: 3000, to: 1200, vol: 0.16 }); A.tone(240, 0.1, { type: 'triangle', vol: 0.15, to: 140 }); });
  def('clear', (n) => { for (let i = 0; i < 3 + (n || 1); i++) A.tone(semi(523, i * 4), 0.13, { type: 'triangle', vol: 0.14, delay: i * 0.045 }); }, 0.1);
  def('over', () => [7, 4, 0, -5].forEach((n, i) => A.tone(semi(392, n), 0.24, { type: 'triangle', vol: 0.2, delay: i * 0.13 })), 0.5);
  def('record', () => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => A.tone(semi(523, n), 0.2, { type: 'square', vol: 0.06, delay: i * 0.07 })), 0.5);
  def('tick', () => A.tone(1900, 0.025, { type: 'square', vol: 0.04 }), 0.025);
  def('merge', (tier) => { const b = semi(262, (tier || 0) * 2); A.tone(b, 0.2, { type: 'sine', vol: 0.3, to: b * 1.6 }); A.tone(b * 2, 0.14, { type: 'triangle', vol: 0.1, delay: 0.05 }); }, 0.035);
  def('swish', () => { A.noise(0.32, { ft: 'highpass', f: 2200, to: 6500, vol: 0.14 }); A.tone(880, 0.22, { type: 'sine', vol: 0.15, delay: 0.05, to: 1320 }); });
  def('thud', () => A.tone(115, 0.16, { type: 'sine', vol: 0.42, to: 48 }));
  def('rim', () => { A.tone(520, 0.18, { type: 'triangle', vol: 0.18, to: 480 }); A.tone(1040, 0.12, { type: 'sine', vol: 0.06 }); }, 0.06);
  def('cash', () => [0, 7, 12, 16, 19].forEach((n, i) => A.tone(semi(784, n), 0.1, { type: 'square', vol: 0.05, delay: i * 0.05 })), 0.2);
  def('levelup', () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => A.tone(semi(523, n), 0.17, { type: 'square', vol: 0.065, delay: i * 0.085 })), 0.5);
  def('error', () => A.tone(210, 0.2, { type: 'square', vol: 0.08, to: 120 }));
  def('count', (hi) => A.tone(hi ? 880 : 440, 0.16, { type: 'square', vol: 0.07 }), 0.1);
  def('bonk', () => { A.tone(300, 0.12, { type: 'square', vol: 0.08, to: 90 }); A.noise(0.08, { f: 1800, to: 400, vol: 0.18 }); });
  def('eat', (i) => { const b = semi(392, ((i || 0) % 8) * 2); A.tone(b, 0.07, { type: 'square', vol: 0.06 }); A.tone(b * 1.5, 0.09, { type: 'square', vol: 0.05, delay: 0.05 }); });
  def('laser', () => A.tone(1400, 0.25, { type: 'sawtooth', vol: 0.05, to: 200 }), 0.1);
  def('warn', () => A.tone(660, 0.12, { type: 'square', vol: 0.05 }), 0.25);

  // ---------------------------------------------------------------- Android bridge (htmltoapk template) + fallbacks
  const bridge = () => { try { return window.AndroidAPI || null; } catch (e) { return null; } };
  const has = (fn) => { const a = bridge(); try { return !!(a && typeof a[fn] === 'function'); } catch (e) { return false; } };
  TB.native = { bridge, has };
  TB.vib = function (ms) {
    if (!TB.save || !TB.save.set.vib) return;
    ms = Math.max(5, Math.round(ms || 20));
    if (has('vibrate')) { try { bridge().vibrate(ms); return; } catch (e) {} }
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  };
  TB.keepOn = function (on) { if (has('keepScreenOn')) { try { bridge().keepScreenOn(!!on); } catch (e) {} } };
  TB.canShare = () => has('shareText') || !!navigator.share || !!(navigator.clipboard && navigator.clipboard.writeText);
  // Resolves to 'native' | 'shared' | 'cancel' | 'copied' | 'failed' (share sheet first, clipboard as the fallback)
  TB.share = function (text) {
    if (has('shareText')) { try { bridge().shareText(text); return Promise.resolve('native'); } catch (e) {} }
    const copy = () => { try { return navigator.clipboard.writeText(text).then(() => 'copied', () => 'failed'); } catch (e) { return Promise.resolve('failed'); } };
    try { if (navigator.share) return navigator.share({ text: text }).then(() => 'shared', (e) => (e && e.name === 'AbortError' ? 'cancel' : copy())); } catch (e) {}
    return copy();
  };

  // Rewarded ads: only offered when the host app reports a loaded ad.
  const ads = (TB.ads = {
    busy: false,
    preload() { if (has('loadRewardedAd') && !this.ready()) { try { bridge().loadRewardedAd(); } catch (e) {} } },
    ready() { if (!has('isRewardedAdLoaded') || !has('showRewardedAd')) return false; try { return !!bridge().isRewardedAdLoaded(); } catch (e) { return false; } },
    show() {
      return new Promise((resolve) => {
        if (this.busy || !this.ready()) { resolve(false); return; }
        this.busy = true;
        let earned = false, done = false, to = 0;
        const isRewardEvt = (e) => {
          const d = e && e.detail;
          const f = d && (d.format || d.adFormat || d.type || d.adType);
          return !f || /reward/i.test(String(f));
        };
        const finish = () => {
          if (done) return;
          done = true;
          window.removeEventListener('rewardEarned', onEarn);
          window.removeEventListener('adDismissed', onDismiss);
          window.removeEventListener('adFailedToShow', onFail);
          clearTimeout(to);
          this.busy = false;
          setTimeout(() => this.preload(), 600);
          resolve(earned);
        };
        const onEarn = () => { earned = true; };
        const onDismiss = (e) => { if (isRewardEvt(e)) setTimeout(finish, 450); };
        const onFail = (e) => { if (isRewardEvt(e)) finish(); };
        window.addEventListener('rewardEarned', onEarn);
        window.addEventListener('adDismissed', onDismiss);
        window.addEventListener('adFailedToShow', onFail);
        to = setTimeout(finish, 90000);
        try { bridge().showRewardedAd(); } catch (e) { finish(); }
      });
    },
  });

  // ---------------------------------------------------------------- back-button stack (Android back -> close top layer)
  // Layers (game, modal, pause) push a close function. A native shell calls TB.back(); browsers and WebView
  // hosts that use goBack() fire popstate. Only one extra history entry (the "trap") is ever kept, so a
  // back() followed at once by a new push can never leave the history out of step with the stack.
  const navStack = [];
  let ignorePop = 0, armed = false, disarmT = 0;
  const useHistory = (() => { try { return window.top === window || has('vibrate'); } catch (e) { return has('vibrate'); } })();
  function arm() {
    clearTimeout(disarmT);
    if (!useHistory || armed) return;
    try { history.pushState({ tb: 1 }, ''); armed = true; } catch (e) {}
  }
  function disarmSoon() {
    clearTimeout(disarmT);
    disarmT = setTimeout(() => {
      if (navStack.length || !armed) return;
      armed = false; ignorePop++;
      try { history.back(); } catch (e) { ignorePop--; }
    }, 60);
  }
  TB.nav = {
    push(fn) { navStack.push({ fn }); arm(); },
    pop() { navStack.pop(); if (!navStack.length) disarmSoon(); },
    depth: () => navStack.length,
  };
  window.addEventListener('popstate', () => {
    if (ignorePop > 0) { ignorePop--; return; }
    armed = false;
    const e = navStack.pop();
    if (e) { try { e.fn(); } catch (er) { console.error(er); } }
    if (navStack.length) arm();
  });
  // Called by a native wrapper on hardware back. Returns true when the page handled it.
  TB.back = function () {
    const e = navStack.pop();
    if (!e) return false;
    try { e.fn(); } catch (er) { console.error(er); }
    if (!navStack.length) disarmSoon();
    return true;
  };
  ['backButton', 'backbutton'].forEach((n) => document.addEventListener(n, () => TB.back()));

})();
