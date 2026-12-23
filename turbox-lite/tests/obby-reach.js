// Obby: for every section of stages 1..N, check that the end pad can be reached from the start pad with jumps
// (gravity per zone, pads and launch pads modelled; hazard timing ignored), and that no two sections overlap.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const N = +(process.argv[2] || 72);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(800);
  const res = await p.evaluate((N) => {
    const D = TB.obbyDebug, W = TB.W;
    const bad = [], overl = [], stats = {};
    D.startOf(N + 3);
    const gapXZ = (a, c) => Math.hypot(Math.max(0, c.x0 - a.x1, a.x0 - c.x1), Math.max(0, c.z0 - a.z1, a.z0 - c.z1));
    const pad = (s, o) => W.box(s.x - 2.5, s.y - 1, s.z - 2.5, s.x + 2.5, s.y, s.z + 2.5, '#fff', o);
    const swept = (m) => {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, lo = 1e9, hi = -1e9;
      for (let t = 0; t < 24; t += 0.05) { const q = m.path(t); x0 = Math.min(x0, q[0] - m.w / 2); x1 = Math.max(x1, q[0] + m.w / 2); z0 = Math.min(z0, q[2] - m.d / 2); z1 = Math.max(z1, q[2] + m.d / 2); lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
      return { x0, x1, z0, z1, lo, hi, y0: lo - m.h, y1: hi };
    };
    for (let k = 1; k <= N; k++) {
      const P = D.plan(k), g = P.th.grav || 34;
      const reachH = (vy, rise, hs) => { const disc = vy * vy - 2 * g * rise; if (disc < 0) return -1; return ((vy + Math.sqrt(disc)) / g) * hs + 0.7; };
      for (let j = 0; j < P.segs.length; j++) {
        stats[P.segs[j].tpl] = (stats[P.segs[j].tpl] || 0) + 1;
        W.reset();
        const s0 = D.segS[k][j], s1 = j + 1 < P.segs.length ? D.segS[k][j + 1] : D.starts[k + 1];
        if (!(s1.z < s0.z - 2)) bad.push({ k, j, tpl: P.segs[j].tpl, why: 'not forward', s0, s1 });
        if (Math.abs(s1.x) > 10) bad.push({ k, j, tpl: P.segs[j].tpl, why: 'x out', x: s1.x });
        const A = pad(s0, { k: 'cp' }), Z = pad(s1, { k: 'cp' });
        D.TPL[P.segs[j].tpl](D.ctxFor(k, j, s0, D.REAL, false));
        const nodes = [];
        for (const c of W.cols) if (c.k !== 'lava') nodes.push({ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, lo: c.y1, hi: c.y1, pad: c.k === 'pad' ? c.v || 22 : 0, hs: c.push ? Math.hypot(c.push[0], c.push[1]) + 1.5 : 7.4, c });
        for (const c of W.tiles) nodes.push({ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, lo: c.y1, hi: c.y1, pad: 0, hs: 7.4, c });
        for (const m of W.movers) { if (m.k === 'kill') continue; const q = swept(m); nodes.push({ x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, lo: q.lo, hi: q.hi, pad: 0, hs: 7.4, c: m }); }
        const ia = nodes.findIndex((n) => n.c === A), iz = nodes.findIndex((n) => n.c === Z);
        const seen = new Set([ia]), q = [ia];
        while (q.length) {
          const i = q.shift(), n = nodes[i];
          for (let jj = 0; jj < nodes.length; jj++) {
            if (seen.has(jj)) continue;
            const m = nodes[jj], gp = gapXZ(n, m), rise = m.lo - n.hi;
            const walk = gp <= 0.05 && rise <= 0.62;
            const r = reachH(n.pad || 12.6, rise, n.hs);
            if (walk || (r > 0 && gp <= r)) { seen.add(jj); q.push(jj); }
          }
        }
        if (!seen.has(iz)) {
          let best = 1e9;
          for (const i of seen) { const n = nodes[i]; best = Math.min(best, gapXZ(n, nodes[iz]) + Math.max(0, nodes[iz].lo - n.hi)); }
          bad.push({ k, j, tpl: P.segs[j].tpl, zone: P.thKey, nodes: nodes.length, reached: seen.size, distLeft: +best.toFixed(2) });
        }
      }
      // whole stage: pieces of different sections must not overlap each other or the pads between them
      W.reset();
      const pieces = [];
      const ss = D.segS[k];
      for (let j = 0; j < P.segs.length; j++) {
        const s0 = ss[j];
        const c0 = W.cols.length, m0 = W.movers.length, t0 = W.tiles.length;
        pieces.push({ j, src: 'pad', b: pad(s0, { k: 'cp' }) });
        D.TPL[P.segs[j].tpl](D.ctxFor(k, j, s0, D.REAL, false));
        for (let i = c0 + 1; i < W.cols.length; i++) pieces.push({ j, src: 'col', b: W.cols[i] });
        for (let i = t0; i < W.tiles.length; i++) pieces.push({ j, src: 'tile', b: W.tiles[i] });
        for (let i = m0; i < W.movers.length; i++) pieces.push({ j, src: 'mover', b: swept(W.movers[i]) });
      }
      pieces.push({ j: P.segs.length, src: 'pad', b: pad(D.starts[k + 1], { k: 'cp' }) });
      const E = 0.02;
      for (let a = 0; a < pieces.length; a++) for (let c = a + 1; c < pieces.length; c++) {
        const A = pieces[a], C = pieces[c];
        if (A.j === C.j) continue;
        // a section may touch its own end pad (the pad of the next index) but not overlap it
        const x = Math.min(A.b.x1, C.b.x1) - Math.max(A.b.x0, C.b.x0), y = Math.min(A.b.y1, C.b.y1) - Math.max(A.b.y0, C.b.y0), z = Math.min(A.b.z1, C.b.z1) - Math.max(A.b.z0, C.b.z0);
        // a piece flush with or under a pad's top just runs into it: that is fine
        const isPad = A.src === 'pad' ? A : C.src === 'pad' ? C : null, other = isPad === A ? C : A;
        if (isPad && other.src !== 'mover' && other.b.y1 <= isPad.b.y1 + 0.01) continue;
        if (x > E && y > E && z > E) overl.push({ k, a: A.j + ':' + A.src + ':' + (P.segs[A.j] ? P.segs[A.j].tpl : 'end'), c: C.j + ':' + C.src + ':' + (P.segs[C.j] ? P.segs[C.j].tpl : 'end'), vol: +(x * y * z).toFixed(2) });
      }
    }
    W.reset();
    return { bad, overl: overl.slice(0, 30), nOver: overl.length, stats };
  }, N);
  console.log(res.bad.length ? 'UNREACHABLE/BAD ' + res.bad.length + '\n' + res.bad.map((x) => JSON.stringify(x)).join('\n') : 'all sections of stages 1..' + N + ' reachable');
  console.log(res.nOver ? 'OVERLAPS ' + res.nOver + '\n' + res.overl.map((x) => JSON.stringify(x)).join('\n') : 'no overlaps between sections');
  console.log('section counts', JSON.stringify(res.stats));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
