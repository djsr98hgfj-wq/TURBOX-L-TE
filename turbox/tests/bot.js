// Scripted bots: drive each new game through its mechanics and screenshot key moments.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const path = require('path');
const OUT = __dirname + '/shots';
const FILE = GAME;
const only = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[console.' + m.type() + '] ' + m.text()); });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
  await page.goto(FILE);
  await page.waitForTimeout(1200);
  await page.evaluate(() => { TB.closeModal(); });
  const open = async (id) => {
    await page.evaluate((id) => TB.run.open(TB.games.find((g) => g.id === id)), id);
    await page.waitForTimeout(300);
    await page.mouse.click(195, 500);
    await page.waitForTimeout(100);
  };
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') });
  const want = (id) => !only.length || only.includes(id);

  if (want('breaker')) {
    await open('breaker');
    // cheat bot: paddle tracks the lowest falling ball
    await page.evaluate(() => {
      window.__bot = setInterval(() => {
        const g = TB.run.g; if (!g || TB.run.st !== 'play') return;
        let b = null; for (const x of g.balls) if (!x.stuck && x.vy > 0 && (!b || x.y > b.y)) b = x;
        if (b) g.tx = b.x + (Math.random() - 0.5) * 30; else g.launch();
        if (g.caps.length) { const c = g.caps.find((c) => c.y > g.py - 120); if (c && !b) g.tx = c.x; }
      }, 16);
    });
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(5000); if (i === 2) await shot('bot-breaker-a'); }
    await shot('bot-breaker-b');
    console.log('breaker', await page.evaluate(() => ({ st: TB.run.st, lvl: TB.run.g.lvl, score: TB.run.score, bricks: TB.run.g.bricks.length, lives: TB.run.g.lives, balls: TB.run.g.balls.length })));
    await page.evaluate(() => { clearInterval(window.__bot); TB.run.close(); });
  }
  if (want('cave')) {
    await open('cave');
    await page.evaluate(() => {
      window.__bot = setInterval(() => {
        const g = TB.run.g; if (!g || TB.run.st !== 'play') return;
        g.inv = Math.max(g.inv, 0.5); // keep alive to tour the zones
        const wx = g.cam + 96 + 40, c = g.at(wx, 'cy');
        if (g.py > c + 4 && g.vy > -200) g.ptrs.add(1); else g.ptrs.delete(1);
      }, 16);
    });
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(2500); await shot('bot-cave-' + i); }
    console.log('cave', await page.evaluate(() => ({ st: TB.run.st, cam: Math.round(TB.run.g.cam), zone: TB.run.g.zone, score: TB.run.score, blocks: TB.run.g.blocks.length, bats: TB.run.g.bats.length, coins: TB.run.coins })));
    await page.evaluate(() => { clearInterval(window.__bot); TB.run.g.inv = 0; });
    // natural death test without bot
    await page.waitForTimeout(4000);
    await shot('bot-cave-dead');
    console.log('cave after', await page.evaluate(() => TB.run.st));
    await page.evaluate(() => TB.run.close());
  }
  if (want('moles')) {
    await open('moles');
    await page.evaluate(() => {
      window.__bot = setInterval(() => {
        const g = TB.run.g; if (!g || TB.run.st !== 'play') return;
        for (const h of g.holes) { const m = h.m; if (m && !m.done && m.a > 0.6 && (m.k === 'mole' || m.k === 'helmet' || m.k === 'gold' || m.k === 'heart')) { g.down(h.x, h.y - 30); break; } }
      }, 90);
    });
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(3000); if (i % 2) await shot('bot-moles-' + i); }
    console.log('moles', await page.evaluate(() => ({ st: TB.run.st, score: TB.run.score, lives: TB.run.g.lives, hits: TB.run.g.hits, frenzy: TB.run.g.frenzy })));
    await page.evaluate(() => { clearInterval(window.__bot); TB.run.close(); });
  }
  if (want('space')) {
    await open('space');
    await page.evaluate(() => {
      window.__bot = setInterval(() => {
        const g = TB.run.g; if (!g || TB.run.st !== 'play') return;
        g.inv = 0.3; g.hearts = 3;
        // aim under nearest enemy
        let e = null; for (const x of g.en) if (!e || x.y > e.y) e = x;
        if (e) g.sx += Math.sign(e.x - g.sx) * Math.min(6, Math.abs(e.x - g.sx));
        for (const d of g.drops) if (d.k !== 'coin') { g.sx = d.x; g.sy = Math.min(g.H - 40, Math.max(d.y + 30, 300)); }
      }, 16);
    });
    for (let i = 0; i < 14; i++) { await page.waitForTimeout(4000); await shot('bot-space-' + i); const w = await page.evaluate(() => TB.run.g.wave); if (w >= 6) break; }
    console.log('space', await page.evaluate(() => ({ st: TB.run.st, wave: TB.run.g.wave, score: TB.run.score, wl: TB.run.g.wl, kills: TB.run.g.kills, boss: !!TB.run.g.boss, bossN: TB.run.g.bossN })));
    await page.evaluate(() => { clearInterval(window.__bot); TB.run.close(); });
  }
  if (want('darts')) {
    await open('darts');
    await shot('bot-darts-start');
    await page.evaluate(() => {
      const norm = (a) => { a %= Math.PI * 2; return a < 0 ? a + Math.PI * 2 : a; };
      const diff = (a, b) => { let d = norm(a) - norm(b); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
      window.__bot = setInterval(() => {
        const g = TB.run.g; if (!g || TB.run.st !== 'play' || g.state !== 'aim' || g.fly) return;
        // predict where the dart lands (~0.09s flight) and throw only if that slot is free
        const rel = norm(Math.PI / 2 - (g.rot + g.w * 0.09));
        if (g.stuck.every((d) => Math.abs(diff(rel, d.a)) > 0.3)) g.down();
      }, 16);
    });
    for (let i = 0; i < 10; i++) { await page.waitForTimeout(2500); await shot('bot-darts-' + i); if (await page.evaluate(() => TB.run.st) !== 'play') break; }
    console.log('darts', await page.evaluate(() => ({ st: TB.run.st, stage: TB.run.g.stage, score: TB.run.score, left: TB.run.g.left, stuck: TB.run.g.stuck.length })));
    // now throw blindly until it fails
    await page.evaluate(() => { clearInterval(window.__bot); window.__bot = setInterval(() => { const g = TB.run.g; if (g && TB.run.st === 'play') g.down(); }, 120); });
    await page.waitForTimeout(3000);
    await shot('bot-darts-fail');
    console.log('darts after', await page.evaluate(() => TB.run.st));
    await page.evaluate(() => { clearInterval(window.__bot); TB.run.close(); });
  }
  console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  await browser.close();
})();
