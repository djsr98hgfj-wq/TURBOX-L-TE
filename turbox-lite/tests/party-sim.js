// Fast-forward the party worlds headless: the player stands still (and so drops out early); the rivals play on.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message + '\n' + e.stack));
  p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall/.test(m.text())) errs.push(m.type() + ' ' + m.text()); });
  await p.goto(GAME);
  await p.waitForTimeout(1200);
  const ids = (process.argv[2] || 'floors,potato').split(',');
  const runs = +(process.argv[3] || 3);
  for (const id of ids) {
    for (let k = 0; k < runs; k++) {
      const res = await p.evaluate(async (id) => {
        const G = TB.G;
        TB.save.howto[id] = 1;
        G.st = 'off';
        G.enter(id); G.play();
        const log = [];
        const origFeed = G.feed;
        let t = 0, endAt = null, playerOut = null;
        G.feed = (s) => { log.push(t.toFixed(1) + ' ' + s); };
        const alive = () => TB.W.bodies.filter((b) => b.alive).length;
        for (let i = 0; i < 60 * 240; i++) {
          G.update(1 / 60); t += 1 / 60;
          if (playerOut == null && !G.p.alive) playerOut = +t.toFixed(1);
          if (alive() <= 1) { endAt = +t.toFixed(1); break; }
        }
        G.feed = origFeed;
        const m = TB.MODES[id];
        const out = { id, endAt, playerOut, alive: alive(), st: G.st, last: log.slice(-3) };
        if (id === 'potato') { out.rounds = m.pauseInfo(G); out.passes = TB.potatoDebug.passes; }
        G.cleanup(); G.m = null; G.p = null; G.st = 'off';
        TB.homeScene.enter();
        return out;
      }, id);
      console.log(JSON.stringify(res));
    }
  }
  console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors');
  await b.close();
})();
