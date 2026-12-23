const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(GAME);
  await page.waitForTimeout(1200);
  await page.evaluate(() => TB.closeModal());
  await page.click('#qWheel');
  for (const t of [30, 400]) {
    await page.waitForTimeout(t);
    console.log(t, await page.evaluate(() => { const b = document.querySelector('.wheelbox'), c = document.querySelector('#wCv'); const r = b.getBoundingClientRect(); return { box: [r.width, r.height], cw: c.clientWidth, ch: c.clientHeight, w: c.width, h: c.height, modalH: document.querySelector('.modal').clientHeight, modalSH: document.querySelector('.modal').scrollHeight }; }));
  }
  await page.screenshot({ path: __dirname + '/shots/wheel-dbg.png' });
  await browser.close();
})();
