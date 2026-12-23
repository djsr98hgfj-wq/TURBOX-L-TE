// Hub + modal screenshots, with a seeded save; plus a desktop viewport pass.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const path = require('path');
const OUT = __dirname + '/shots';
const FILE = GAME;
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const hook = (page) => {
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[console.' + m.type() + '] ' + m.text()); });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); hook(page);
  await page.goto(FILE);
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    TB.closeModal();
    Object.assign(TB.save.best, { road: 1834, blocks: 742, cave: 512, space: 2290 });
    Object.assign(TB.save.plays, { road: 3, blocks: 2, cave: 1, space: 4 });
    TB.save.coins = 1240; TB.persist(); TB.hub.refreshAll();
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'h-hub.png'), fullPage: true });
  const modals = [['qWheel', 'wheel'], ['qMissions', 'missions'], ['qShop', 'shop'], ['qTrophy', 'trophy'], ['bSettings', 'settings'], ['bProfile', 'profile'], ['qDaily', 'daily']];
  for (const [id, n] of modals) {
    await page.click('#' + id);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, 'h-m-' + n + '.png') });
    if (n === 'wheel') {
      const spin = await page.$('[data-a="spin"]');
      if (spin) { await spin.click(); await page.waitForTimeout(5200); await page.screenshot({ path: path.join(OUT, 'h-m-wheel-after.png') }); }
    }
    await page.evaluate(() => TB.closeModal());
    await page.waitForTimeout(250);
  }
  await ctx.close();
  // desktop
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p2 = await ctx2.newPage(); hook(p2);
  await p2.goto(FILE);
  await p2.waitForTimeout(1200);
  await p2.evaluate(() => TB.closeModal());
  await p2.waitForTimeout(300);
  await p2.screenshot({ path: path.join(OUT, 'h-desk-hub.png') });
  await p2.evaluate(() => TB.run.open(TB.games.find((g) => g.id === 'space')));
  await p2.waitForTimeout(400);
  await p2.mouse.click(640, 500);
  await p2.waitForTimeout(2500);
  await p2.screenshot({ path: path.join(OUT, 'h-desk-space.png') });
  await ctx2.close();
  console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  await browser.close();
})();
