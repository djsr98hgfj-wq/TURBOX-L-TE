// Kar Kaçışı: drive with the autopilot to each kind of obstacle and take a picture just before it.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const fs = require('fs');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  const vw = process.argv[2] === 'land' ? { width: 860, height: 400 } : { width: 400, height: 820 };
  const p = await b.newPage({ viewport: vw, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(1200);
  await p.evaluate(() => { document.querySelectorAll('.mw').forEach((m) => m.remove()); });
  const pilot = fs.readFileSync(__dirname + '/autopilot.part.js', 'utf8');
  await p.evaluate((pilot) => {
    const G = TB.G, W = TB.W, IN = TB.IN, D0 = TB.runDebug, K = D0.K, HW = D0.HW, CH = D0.CH;
    let pads = 0, jumps = 0;
    eval(pilot);
    TB.save.howto.run = 1;
    G.enter('run'); G.play();
    window.realUpdate = G.update;
    window.ff = (secs, until) => {
      for (let i = 0; i < secs * 60; i++) { window.autoPilot(); window.realUpdate(1 / 60); if (until && until()) return true; if (G.st !== 'play') return false; }
      return false;
    };
    G.update = () => {};
  }, pilot);
  const want = ['bridge', 'padgap', 'ice', 'cabin', 'balls', 'roll', 'mounds', 'trees', 'rocks', 'gap'];
  const seen = new Set();
  for (let step = 0; step < 60 && seen.size < want.length; step++) {
    const r = await p.evaluate((seen) => {
      const K = TB.runDebug.K, G = TB.G;
      // find the next feature kind not pictured yet, by looking at what is ahead
      const found = window.ff(3, () => {
        const s = -G.p.z;
        for (const D of K.live.values()) {
          for (const g of D.strips) {
            if (g.bridge && !seen.includes('bridge') && g.s0 - s > 9 && g.s0 - s < 11) return (window.kind = 'bridge');
            if (g.k === 'pad' && !seen.includes('padgap') && g.s0 - s > 7 && g.s0 - s < 9) return (window.kind = 'padgap');
            if (g.k === 'ice' && !seen.includes('ice') && g.s0 - s > 3 && g.s0 - s < 5) return (window.kind = 'ice');
          }
          for (const h of D.hz) {
            const d = -h.z1 - s;
            if (h.kind === 'cabin' && !seen.includes('cabin') && d > 11 && d < 13) return (window.kind = 'cabin');
            if (h.kind === 'tree' && !seen.includes('trees') && d > 9 && d < 11) return (window.kind = 'trees');
            if (h.kind === 'rock' && !seen.includes('rocks') && d > 9 && d < 11) return (window.kind = 'rocks');
          }
          for (const bl of D.balls) {
            if (bl.m === 'sweep' && !seen.includes('balls') && bl.s - s > 9 && bl.s - s < 11) return (window.kind = 'balls');
            if (bl.m === 'roll' && !seen.includes('roll') && bl.t0 >= 0 && -G.p.z + 14 > (bl.s0 - (TB.W.t - bl.t0) * bl.vb)) return (window.kind = 'roll');
          }
          for (const m of D.mounds) if (!seen.includes('mounds') && -m.z1 - s > 8 && -m.z1 - s < 10) return (window.kind = 'mounds');
        }
        return false;
      });
      return { found, kind: window.kind, s: Math.round(-G.p.z), st: G.st };
    }, [...seen]);
    if (r.st !== 'play') { console.log('stopped', JSON.stringify(r)); break; }
    if (r.found) {
      seen.add(r.kind);
      await p.waitForTimeout(250);
      await p.screenshot({ path: OUT + '/run-' + r.kind + (vw.width > 500 ? '-land' : '') + '.png' });
      console.log('shot', r.kind, 'at', r.s);
    }
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
