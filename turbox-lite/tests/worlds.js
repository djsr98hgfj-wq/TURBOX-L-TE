// Every world opens, plays a few seconds and renders without errors; screenshots of each.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 400, height: 820 }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message + '\n' + e.stack));
  p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall/.test(m.text())) errs.push(m.type() + ' ' + m.text()); });
  await p.goto(GAME);
  await p.waitForTimeout(2000);
  await p.evaluate(() => { const x = document.querySelector('.mw [data-x]'); if (x) x.click(); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/home.png' });
  const ids = process.argv[2] ? process.argv[2].split(',') : ['obby', 'run', 'floors', 'potato', 'lava', 'color'];
  for (const id of ids) {
    await p.evaluate((id) => TB.G.open(id), id);
    await p.waitForTimeout(800);
    await p.screenshot({ path: OUT + '/' + id + '-intro.png' });
    await p.evaluate(() => { const g = document.querySelector('#goB'); if (g) g.click(); });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + '/' + id + '-start.png' });
    await p.waitForTimeout(3500);
    await p.screenshot({ path: OUT + '/' + id + '-play.png' });
    const st = await p.evaluate(() => ({ st: TB.G.st, p: [TB.G.p.x, TB.G.p.y, TB.G.p.z].map((v) => +v.toFixed(2)), alive: TB.G.p.alive, bodies: TB.W.bodies.length, boxes: TB.R.stats.boxes, calls: TB.R.stats.calls, extra: TB.W.extra.length, cols: TB.W.cols.length, hud: document.getElementById('hT').textContent + ' | ' + document.getElementById('hS').textContent }));
    console.log(id, JSON.stringify(st));
    await p.evaluate(() => TB.G.exit());
    await p.waitForTimeout(800);
  }
  const after = await p.evaluate(() => ({ extra: TB.W.extra.length, statics: TB.R.statics.size }));
  console.log('after exit', JSON.stringify(after));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
