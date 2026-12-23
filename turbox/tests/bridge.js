// Simulate the native bridge the APK installs (window.AndroidAPI) and drive the back button like MainActivity does.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    window.__calls = [];
    window.AndroidAPI = {
      vibrate: (ms) => window.__calls.push(['vibrate', ms]),
      showToast: (m) => window.__calls.push(['toast', m]),
      shareText: (t) => window.__calls.push(['share', t]),
      keepScreenOn: (on) => window.__calls.push(['keepOn', on]),
      isRewardedAdLoaded: () => false, loadRewardedAd: () => window.__calls.push(['loadAd']), showRewardedAd: () => {},
    };
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(GAME);
  await page.waitForTimeout(1200);
  const back = () => page.evaluate(() => { try { return (window.TB && TB.back && TB.back()) ? 1 : 0; } catch (e) { return 0; } });
  const st = () => page.evaluate(() => ({ run: TB.run.st, modal: !!document.querySelector('.mw'), depth: TB.nav.depth ? TB.nav.depth() : null }));
  console.log('start', await st());
  console.log('back (closes daily modal) ->', await back(), await st());
  console.log('back at hub ->', await back(), '(0 means the app would go to background)');
  await page.click('#qShop'); await page.waitForTimeout(300);
  console.log('shop open', await st(), 'back ->', await back(), await st());
  await page.evaluate(() => TB.run.open(TB.games.find((g) => g.id === 'moles')));
  await page.waitForTimeout(300);
  await page.mouse.click(195, 500); await page.waitForTimeout(400);
  console.log('playing', await st());
  console.log('back while playing ->', await back(), await st());
  console.log('back while paused ->', await back(), await st());
  await page.waitForTimeout(1700);
  console.log('after countdown', await st());
  await page.evaluate(() => { TB.api.setScore(50); TB.run.over(); });
  await page.waitForTimeout(1400);
  const skip = await page.$('[data-a="skip"]'); if (skip) { await skip.click(); await page.waitForTimeout(400); }
  const sh = await page.$('[data-a="share"]'); if (sh) { await sh.click(); await page.waitForTimeout(200); }
  const revAd = await page.$('[data-a="revAd"]');
  console.log('ad buttons visible:', !!revAd, '| results', await st());
  console.log('back on results ->', await back(), await st());
  const calls = await page.evaluate(() => window.__calls);
  const kinds = {}; for (const c of calls) kinds[c[0]] = (kinds[c[0]] || 0) + 1;
  console.log('bridge calls', JSON.stringify(kinds), 'sample', JSON.stringify(calls.filter((c) => c[0] !== 'vibrate').slice(0, 6)));
  console.log('vibrate args are ints:', calls.filter((c) => c[0] === 'vibrate').every((c) => Number.isInteger(c[1])));
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
