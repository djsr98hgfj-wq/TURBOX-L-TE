// Kar Kaçışı autopilot on the real physics: steer to a free lane, jump logs and gaps (not pads), dodge snowballs.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message + '\n' + e.stack));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(GAME);
  await p.waitForTimeout(1000);
  const seeds = (process.argv[2] || '1,2,3').split(',').map(Number);
  for (const seed of seeds) {
    const r = await p.evaluate((seed) => {
      let st0 = seed >>> 0; if (seed > 0) Math.random = () => { st0 = (st0 + 0x6D2B79F5) >>> 0; let t = st0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const hist = [];
      const G = TB.G, W = TB.W, IN = TB.IN, D0 = TB.runDebug, K = D0.K, HW = D0.HW, CH = D0.CH;
      TB.save.howto.run = 1;
      if (G.m) { G.cleanup(); G.m = null; G.p = null; }
      G.st = 'off'; G.enter('run'); G.play();
      const deaths = [];
      let t = 0, revives = 0, maxBlock = 0, crash = null, jumps = 0, pads = 0;
      const live = () => [...K.live.values()];
      const ground = (x, s) => { for (const D of live()) for (const g of D.strips) if (s >= g.s0 && s <= g.s1 && x >= g.x0 + 0.35 && x <= g.x1 - 0.35) return g; return null; };
      const blockedAt = (x, s, tt) => {
        for (const D of live()) {
          for (const h of D.hz) {
            if (h.dead || h.kind === 'log') continue;
            if (-h.z1 - 0.6 < s && -h.z0 + 0.6 > s && h.x0 - 0.55 < x && h.x1 + 0.55 > x) return true;
          }
          for (const m of D.mounds) if (-m.z1 - 0.5 < s && -m.z0 + 0.5 > s && m.x0 - 0.5 < x && m.x1 + 0.5 > x) return true;
          for (const bl of D.balls) {
            if (bl.gone) continue;
            if (bl.m === 'sweep') {
              if (Math.abs(bl.s - s) > 2) continue;
              const bx = bl.amp * Math.sin((2 * Math.PI * tt) / bl.per + bl.ph);
              if (Math.abs(bx - x) < bl.rad + 0.9) return true;
            } else if (Math.abs(bl.x - x) < bl.rad + 0.8 && s > bl.sEnd - 2 && s < bl.s0 + 2) return true;
          }
        }
        return false;
      };
      W.on.pad = ((o) => (bb, c) => { if (o) o(bb, c); if (bb === G.p) pads++; })(W.on.pad);
      for (let i = 0; i < 60 * 200; i++) {
        const pl = G.p;
        if (G.st === 'play' && K.phase === 'run') {
          const s = -pl.z, v = pl.speed || 9;
          // the free lane nearest to where you are, judged over the next stretch
          let bestX = null, bd = 1e9;
          for (let x = -HW + 0.6; x <= HW - 0.6; x += 0.25) {
            let ok = true;
            for (let d = 1.0; d <= 1.25 * v && ok; d += 0.5) {
              const ss = s + d, tt = W.t + d / v;
              if (blockedAt(x, ss, tt)) ok = false;
              else if (!ground(x, ss) && ![-4.5, -3, -1.5, 0, 1.5, 3, 4.5].some((q) => ground(q, ss))) { /* chasm everywhere = a gap to jump */ }
              else if (!ground(x, ss) && !(d > 3 && ground(x, ss + 3))) ok = false;
            }
            if (!ok) continue;
            const c = Math.abs(x - pl.x);
            if (c < bd) { bd = c; bestX = x; }
          }
          IN.jx = bestX == null ? 0 : Math.max(-1, Math.min(1, (bestX - pl.x) * 1.4));
          // jump: a log ahead, or the edge of a gap that is not right after a pad
          if (pl.onGround) {
            let jump = false;
            for (const D of live()) for (const h of D.hz) {
              if (h.kind !== 'log' || h.dead) continue;
              const d = -h.z1 - s;
              if (d > 0 && d < 0.28 * v + 0.4 && d > 0.18 * v - 0.2) jump = true;
            }
            const g = ground(pl.x, s);
            if (g && g.k !== 'pad' && !ground(pl.x, s + 0.25 * v) && !ground(pl.x, s + 0.6) ) jump = true;
            if (g && g.k !== 'pad') { const ahead = ground(pl.x, s + 0.9); if (!ahead && !(ground(pl.x, s + 0.9 + 0.2) )) jump = true; }
            if (jump) { IN.jump = true; IN.jumpHeld = true; jumps++; }
          } else if (pl.vy < 0) IN.jumpHeld = false;
        } else { IN.jx = 0; }
        if (K.block > maxBlock) maxBlock = K.block;
        if (G.st === 'play') { hist.push([+t.toFixed(2), +(-G.p.z).toFixed(2), +G.p.x.toFixed(2), +G.p.y.toFixed(2), +IN.jx.toFixed(2), G.p.onGround ? 1 : 0, +(G.p.speed || 0).toFixed(1)]); if (hist.length > 50) hist.shift(); }
        G.update(1 / 60); t += 1 / 60;
        if (G.st === 'dead' && !deaths.length || (G.st === 'dead' && deaths[deaths.length - 1].t < t - 2)) {
          const s = -G.p.z, D = K.live.get(Math.floor(s / CH));
          let near = '';
          if (D) {
            const hs = D.hz.filter((h) => !h.dead && Math.abs(-((h.z0 + h.z1) / 2) - s) < 4).map((h) => h.kind);
            const st = D.strips.filter((g) => Math.abs((g.s0 + g.s1) / 2 - s) < 12).map((g) => g.k + (g.bridge ? 'B' : '') + '[' + g.s0.toFixed(0) + '-' + g.s1.toFixed(0) + ' ' + g.x0.toFixed(1) + '..' + g.x1.toFixed(1) + ']');
            near = hs.join(',') + ' | ' + st.join(' ');
          }
          const hzs = D ? D.hz.filter((h) => !h.dead && -h.z1 < s + 3 && -h.z0 > s - 6).map((h) => h.kind + '[x ' + h.x0.toFixed(1) + '..' + h.x1.toFixed(1) + ' s ' + (-h.z1).toFixed(1) + '..' + (-h.z0).toFixed(1) + (h.y1 != null ? ' y..' + h.y1.toFixed(1) : '') + ']') : [];
          deaths.push({ t: +t.toFixed(1), s: Math.round(s), why: G.deadWhy, x: +G.p.x.toFixed(1), y: +G.p.y.toFixed(1), near, hzs, hist: hist.filter((_, i) => i % 5 === 0 || i > 44) });
        }
        if (G.st === 'end') {
          if (revives < 2) { revives++; G.revives++; document.getElementById('ovEnd').classList.remove('on'); G.m.revive(G); }
          else break;
        }
      }
      IN.jx = 0;
      const res = { seed, maxS: Math.round(K.maxS), t: +t.toFixed(0), deaths, revives, jumps, pads, coins: K.coins, maxBlock: +maxBlock.toFixed(3), extra: W.extra.length, cols: W.cols.length, coinsArr: W.coins.length, labels: W.labels.length };
      G.cleanup(); G.m = null; G.p = null; G.st = 'off';
      TB.homeScene.enter();
      return res;
    }, seed);
    console.log(JSON.stringify(r));
  }
  console.log(errs.length ? errs.slice(0, 5).join('\n') : 'no errors');
  await b.close();
})();
