const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, vw] of [['port', { width: 400, height: 820 }], ['land', { width: 860, height: 400 }], ['desk', { width: 1280, height: 760 }]]) {
    const p = await b.newPage({ viewport: vw });
    p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    await p.goto(GAME);
    await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.mw').forEach((m) => m.remove()); });
    await p.waitForTimeout(400);
    await p.screenshot({ path: OUT + '/home-' + name + '.png' });
    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
