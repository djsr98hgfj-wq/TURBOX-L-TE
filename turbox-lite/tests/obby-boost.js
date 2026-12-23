// Launch pads on the real physics: hold forward (and also forward+back nudges), check each flight lands on its deck.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(900);
  const r = await p.evaluate(() => {
    document.querySelectorAll('.mw').forEach((m) => m.remove());
    TB.save.howto.obby = 1;
    const D = TB.obbyDebug, G = TB.G, O = TB.MODES.obby, W = TB.W, IN = TB.IN;
    D.startOf(140);
    const out = [];
    for (let k = 1; k <= 130; k++) {
      const P = D.plan(k);
      for (let j = 0; j < P.segs.length; j++) {
        if (P.segs[j].tpl !== 'boost') continue;
        for (const nudge of [0, 1, -1]) {
          if (G.m) { G.cleanup(); G.m = null; G.p = null; G.st = 'off'; }
          G.enter('obby', { stage: k }); G.play();
          O.sub = j; O.place(G); TB.Cam.snap(G.p);
          let flights = 0, landed = 0, wasBoost = false, died = null;
          for (let i = 0; i < 60 * 9; i++) {
            const pl = G.p;
            IN.jx = 0; IN.jy = 1;
            if (pl.boost > 0) IN.jy = nudge === 0 ? 0 : nudge;
            G.update(1 / 60);
            if (G.st === 'dead') { died = G.deadWhy + '@' + Math.round(-pl.z); break; }
            if (pl.boost > 0 && !wasBoost) flights++;
            if (wasBoost && pl.boost <= 0 && pl.onGround) landed++;
            wasBoost = pl.boost > 0;
            if (landed >= (P.d > 0.5 ? 2 : 1) && landed === flights) break;
          }
          IN.jy = 0;
          out.push({ k, j, zone: P.thKey, nudge, flights, landed, died });
        }
      }
    }
    G.cleanup(); G.m = null; G.p = null; G.st = 'off';
    return out;
  });
  const badOnes = r.filter((x) => x.died || x.landed < x.flights || x.flights === 0);
  console.log('boost runs', r.length, 'bad', badOnes.length);
  for (const x of badOnes.slice(0, 20)) console.log(JSON.stringify(x));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
