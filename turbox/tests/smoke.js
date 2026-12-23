// Smoke test: open hub, open each game, play with random input, check console errors, take screenshots.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const path = require('path');
const OUT = process.env.OUT || __dirname + '/shots';
const FILE = GAME;
const only = process.argv.slice(2);
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[console.' + m.type() + '] ' + m.text()); });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
  await page.goto(FILE);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, '00-hub-daily.png') });
  // close the daily modal if present
  const x = await page.$('.mw [data-x]');
  if (x) { await x.click(); await page.waitForTimeout(300); }
  await page.screenshot({ path: path.join(OUT, '01-hub.png') });
  await page.screenshot({ path: path.join(OUT, '02-hub-full.png'), fullPage: true });
  const ids = await page.evaluate(() => TB.games.map((g) => g.id));
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    await page.evaluate((id) => TB.run.open(TB.games.find((g) => g.id === id)), id);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, id + '-0-start.png') });
    await page.mouse.click(195, 600);
    const t0 = Date.now();
    let shot = 0;
    while (Date.now() - t0 < 9000) {
      const st = await page.evaluate(() => TB.run.st);
      if (st === 'over') break;
      const r = Math.random();
      const x = 40 + Math.random() * 310, y = 200 + Math.random() * 560;
      if (r < 0.5) { await page.mouse.click(x, y); }
      else if (r < 0.8) { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + (Math.random() - 0.5) * 200, y - Math.random() * 200, { steps: 4 }); await page.mouse.up(); }
      else { await page.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'][Math.floor(Math.random() * 4)]); }
      await page.waitForTimeout(120 + Math.random() * 200);
      if (Date.now() - t0 > 2500 && shot === 0) { shot = 1; await page.screenshot({ path: path.join(OUT, id + '-1-play.png') }); }
    }
    const st = await page.evaluate(() => TB.run.st);
    if (st !== 'over') { await page.evaluate(() => TB.run.over()); }
    await page.waitForTimeout(1300);
    await page.screenshot({ path: path.join(OUT, id + '-2-over.png') });
    // skip continue if offered
    const skip = await page.$('[data-a="skip"]');
    if (skip) { await skip.click(); await page.waitForTimeout(400); }
    await page.screenshot({ path: path.join(OUT, id + '-3-results.png') });
    const again = await page.$('[data-a="again"]');
    if (again) { await again.click(); await page.waitForTimeout(600); }
    await page.evaluate(() => TB.run.pause());
    await page.waitForTimeout(200);
    await page.evaluate(() => TB.run.close());
    await page.waitForTimeout(300);
    console.log('done', id, 'score', await page.evaluate(() => TB.save.best));
  }
  await page.screenshot({ path: path.join(OUT, '09-hub-after.png') });
  console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  await browser.close();
})();
