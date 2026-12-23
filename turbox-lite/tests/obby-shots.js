// Obby: picture the start of each kind of section, from the normal camera
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
const want = (process.argv[2] || 'islands,beams,blink,boost,hurdles,press,sweep,descent,rollers').split(',');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(1000);
  await p.evaluate(() => { document.querySelectorAll('.mw').forEach((m) => m.remove()); TB.save.howto.obby = 1; });
  for (const t of want) {
    const info = await p.evaluate((t) => {
      const D = TB.obbyDebug, G = TB.G, O = TB.MODES.obby;
      D.startOf(140);
      let at = null;
      for (let k = 23; k < 130 && !at; k++) { const P = D.plan(k); for (let j = 0; j < P.segs.length; j++) if (P.segs[j].tpl === t && P.d > 0.45) { at = { k, j }; break; } }
      if (!at) for (let k = 1; k < 130 && !at; k++) { const P = D.plan(k); for (let j = 0; j < P.segs.length; j++) if (P.segs[j].tpl === t) { at = { k, j }; break; } }
      if (G.m) { G.cleanup(); G.m = null; G.p = null; G.st = 'off'; }
      G.enter('obby', { stage: at.k }); G.play();
      O.sub = at.j; O.place(G); TB.Cam.snap(G.p); O.hud(G);
      for (let i = 0; i < 90; i++) G.update(1 / 60);
      return { ...at, zone: D.plan(at.k).thKey };
    }, t);
    await p.waitForTimeout(200);
    await p.screenshot({ path: OUT + '/ob-' + t + '.png' });
    console.log(t, JSON.stringify(info));
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
