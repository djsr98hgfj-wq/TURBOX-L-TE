// Kar Kaçışı: generate 100 chunks for several seeds and check there is always a way through:
// a lane-by-lane sweep along the track with the sideways speed limit; logs, gaps and pads count as jumpable,
// rocks/trees/cabins block, chasms need a bridge under you; jump reach vs gap length checked separately.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const D0 = TB.runDebug, K = D0.K, HW = D0.HW, CH = D0.CH;
    const out = [], feats = {};
    for (let seed = 1; seed <= 12; seed++) {
      K.seed = seed * 7919; K.desc = new Map(); K.top = -1; K.seen = {}; K.best = 0;
      const chunks = [];
      for (let i = 0; i < 100; i++) chunks.push(D0.desc(i));
      const NX = 101, dx = (2 * HW) / (NX - 1), ds = 0.25;
      let reach = new Array(NX).fill(false);
      for (let k = 0; k < NX; k++) reach[k] = Math.abs(-HW + k * dx) < 0.5;
      let fail = null, lastS = 0;
      const allHz = [], strips = [];
      for (const D of chunks) { for (const h of D.hz) allHz.push(h); for (const g of D.strips) strips.push(g); }
      // gaps: s ranges with no full-width ground and no bridge
      const groundAt = (x, s) => strips.some((g) => s >= g.s0 - 1e-6 && s <= g.s1 + 1e-6 && x >= g.x0 + 0.2 && x <= g.x1 - 0.2);
      let airFrom = null;
      for (let s = 0; s < 100 * CH - 2; s += ds) {
        const v = D0.speedAt(s), lat = (7.5 / v) * ds * 0.85;
        const n = Math.ceil(lat / dx);
        const nr = new Array(NX).fill(false);
        for (let k = 0; k < NX; k++) if (reach[k]) for (let j = Math.max(0, k - n); j <= Math.min(NX - 1, k + n); j++) nr[j] = true;
        // blocked lanes at this s
        let any = false, anyGround = false;
        for (let k = 0; k < NX; k++) {
          if (!nr[k]) continue;
          const x = -HW + k * dx;
          if (Math.abs(x) > HW - 0.38) { nr[k] = false; continue; }
          let bad = false;
          for (const h of allHz) {
            if (h.kind === 'log' || h.kind === 'rock' && h.y1 - h.y0 < 1.5) continue;
            if (-h.z1 - 0.38 + 0.12 < s && -h.z0 + 0.38 - 0.12 > s && h.x0 + 0.12 < x + 0.38 && h.x1 - 0.12 > x - 0.38) { bad = true; break; }
          }
          if (bad) { nr[k] = false; continue; }
          if (groundAt(x, s)) anyGround = true;
          any = true;
        }
        if (!any) { fail = { seed, s: +s.toFixed(2) }; break; }
        // a stretch with no ground anywhere you can be: it has to be a short jump
        if (!anyGround) { if (airFrom == null) airFrom = s; }
        else if (airFrom != null) {
          const len = s - airFrom, jump = 0.741 * v, flight = (36 / 34) * v;
          const padBefore = strips.some((g) => g.k === 'pad' && Math.abs(g.s1 - airFrom) < 0.3);
          // a plain jump: the gap may take 60% of a full jump; off a pad (touched 2 m before the edge) the flight minus a margin
          const limit = padBefore ? flight - 2 - 0.5 - 1.2 : jump * 0.6;
          if (len > limit) { fail = { seed, s: +airFrom.toFixed(2), gap: +len.toFixed(2), limit: +limit.toFixed(2), pad: padBefore }; break; }
          airFrom = null;
        }
        // where there is ground, you must be on it; over a jumpable gap anything goes
        if (anyGround) for (let k = 0; k < NX; k++) if (nr[k] && !groundAt(-HW + k * dx, s)) {
          // allow short gaps between a lane's ground ahead/behind (jumps sideways onto a bridge are not modelled)
          nr[k] = groundAt(-HW + k * dx, s + 3) && groundAt(-HW + k * dx, s - 3);
        }
        if (!nr.some(Boolean)) { fail = { seed, s: +s.toFixed(2), why: 'ground' }; break; }
        reach = nr; lastS = s;
      }
      for (const D of chunks) for (const h of D.hz) feats[h.kind] = (feats[h.kind] || 0) + 1;
      const kinds = {};
      for (const D of chunks) { for (const bl of D.balls) kinds[bl.m] = (kinds[bl.m] || 0) + 1; kinds.items = (kinds.items || 0) + D.items.length; kinds.mounds = (kinds.mounds || 0) + D.mounds.length; kinds.drop = (kinds.drop || 0) + (D.entry === 'drop' ? 1 : 0); kinds.stairs = (kinds.stairs || 0) + (D.entry === 'stairs' ? 1 : 0); kinds.bridges = (kinds.bridges || 0) + D.strips.filter((g) => g.bridge).length; kinds.pads = (kinds.pads || 0) + D.strips.filter((g) => g.k === 'pad').length; kinds.ice = (kinds.ice || 0) + D.strips.filter((g) => g.k === 'ice').length; }
      out.push({ seed, ok: !fail, fail, upTo: Math.round(lastS), kinds });
    }
    return { out, feats };
  });
  for (const r of res.out) console.log(JSON.stringify(r));
  console.log('hazards', JSON.stringify(res.feats));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
