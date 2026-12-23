// Browser back button (popstate) path in a top-level tab, no native bridge.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(GAME);
  await page.waitForTimeout(1200);
  const st = async () => { try { return JSON.stringify(await page.evaluate(() => ({ url: location.pathname.split('/').pop(), run: TB.run.st, modal: !!document.querySelector('.mw'), depth: TB.nav.depth(), hl: history.length }))); } catch (e) { return 'LEFT PAGE: ' + page.url(); } };
  const back = async () => { await page.goBack({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(250); };
  console.log('1 start            ', await st());
  await back(); console.log('2 back->close daily', await st());
  await page.click('#qShop'); await page.waitForTimeout(300); console.log('3 shop open        ', await st());
  await page.click('.mw [data-x]'); await page.waitForTimeout(30);
  await page.evaluate(() => TB.run.open(TB.games.find((g) => g.id === 'snake'))); await page.waitForTimeout(300);
  console.log('4 X then game fast ', await st());
  await page.mouse.click(195, 500); await page.waitForTimeout(400); console.log('5 playing          ', await st());
  await back(); console.log('6 back->pause      ', await st());
  await back(); console.log('7 back->resume     ', await st());
  await back(); console.log('8 back in countdown', await st());
  await page.evaluate(() => { TB.api.setScore(5); TB.run.st = 'play'; TB.run.over(); }); await page.waitForTimeout(1400);
  const skip = await page.$('[data-a="skip"]'); if (skip) { await skip.click(); await page.waitForTimeout(300); }
  console.log('9 results          ', await st());
  await back(); console.log('10 back->hub       ', await st());
  await page.waitForTimeout(200);
  await back(); console.log('11 back at hub     ', await st(), '(leaving the page here is normal browser behaviour)');
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
