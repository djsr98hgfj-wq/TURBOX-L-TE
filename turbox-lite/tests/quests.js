// Finish all three of today's quests, collect each reward, open the chest; also tomorrow's new set.
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelectorAll('.mw').forEach((m) => m.remove()));
  const r = await p.evaluate(() => {
    const out = { coins0: TB.save.coins };
    const l = TB.quests.list();
    out.list = l.map((e) => e.def.t);
    TB.quest(l[0].def.kind, l[0].def.goal);
    out.dot = document.getElementById('qQuest').classList.contains('on');
    return out;
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/q-toast.png', clip: { x: 0, y: 0, width: 400, height: 300 } });
  await p.evaluate(() => { const l = TB.quests.list(); for (const e of l) TB.quest(e.def.kind, e.def.goal); });
  await p.click('#qQuest');
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/q-ready.png' });
  for (let i = 0; i < 3; i++) { await p.click('.qget >> nth=0'); await p.waitForTimeout(250); }
  await p.screenshot({ path: OUT + '/q-chest.png' });
  await p.click('.qall');
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/q-done.png' });
  const r2 = await p.evaluate(() => ({ coins: TB.save.coins, q: TB.save.quests, stats: TB.save.stats.quests, dot: document.getElementById('qQuest').classList.contains('on'), ready: TB.quests.ready() }));
  // a new day brings a fresh set
  const r3 = await p.evaluate(() => { TB.save.quests.day = '2000-01-01'; return TB.quests.list().map((e) => [e.id, e.prog, e.claimed]); });
  console.log(JSON.stringify(r), '\n', JSON.stringify(r2), '\n', JSON.stringify(r3));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
