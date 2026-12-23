// Obby smoke test: open it at several stages, step the world, report counts and errors.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 800 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(GAME);
  await p.waitForTimeout(900);
  const r = await p.evaluate(() => {
    const G = TB.G, W = TB.W, D = TB.obbyDebug, out = [];
    for (const k of [1, 2, 5, 11, 21, 23, 31, 41, 51, 57, 61, 120]) {
      if (G.m) { G.cleanup(); G.m = null; G.p = null; G.st = 'off'; }
      G.enter('obby', { stage: k }); G.play();
      for (let i = 0; i < 120; i++) G.update(1 / 60);
      const p = D.plan(k);
      out.push({ k, zone: p.thKey, segs: p.segs.map((s) => s.tpl).join('+'), d: +p.d.toFixed(2), len: Math.round(D.starts[k].z - D.starts[k + 1].z), dy: +(D.starts[k + 1].y - D.starts[k].y).toFixed(1), cols: W.cols.length, movers: W.movers.length, tiles: W.tiles.length, coins: W.coins.length, st: G.st, grav: G.p.grav, killY: Math.round(W.killY) });
    }
    G.cleanup(); G.m = null; G.p = null; G.st = 'off';
    return out;
  });
  for (const x of r) console.log(JSON.stringify(x));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
