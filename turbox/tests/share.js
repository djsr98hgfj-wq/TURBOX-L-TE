const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'null' }).catch(() => {});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(GAME);
  await page.waitForTimeout(1000);
  await page.evaluate(() => TB.closeModal());
  await page.evaluate(() => TB.run.open(TB.games.find((g) => g.id === 'darts')));
  await page.waitForTimeout(300);
  await page.mouse.click(195, 500);
  await page.waitForTimeout(200);
  await page.evaluate(() => { TB.api.setScore(120); TB.run.over(); });
  await page.waitForTimeout(1300);
  const skip = await page.$('[data-a="skip"]'); if (skip) { await skip.click(); await page.waitForTimeout(500); }
  const sh = await page.$('[data-a="share"]');
  console.log('share button', !!sh);
  if (sh) { await sh.click(); await page.waitForTimeout(600); console.log('after click:', await sh.textContent()); }
  await page.screenshot({ path: __dirname + '/shots/share.png' });
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
