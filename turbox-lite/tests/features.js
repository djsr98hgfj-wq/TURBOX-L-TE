// New features: quest board, pets in the wardrobe / hub / worlds, music switch, badges
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 400, height: 820 }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(GAME);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelectorAll('.mw').forEach((m) => m.remove()); TB.audio.unlock(); });
  // quests: some progress, one done
  const q0 = await p.evaluate(() => { TB.save.coins = 5000; TB.home.top(); const l = TB.quests.list(); TB.quest('jump', 150); TB.quest('play', 2); TB.quest('coins', 40); return { l: TB.quests.list().map((e) => [e.id, e.prog, e.done]), ready: TB.quests.ready() }; });
  console.log('quests', JSON.stringify(q0));
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/f-home.png' });
  await p.click('#qQuest');
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/f-quests.png' });
  const got = await p.evaluate(() => { const b = document.querySelector('.qget'); if (b) b.click(); return TB.save.coins; });
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/f-quests2.png' });
  await p.evaluate(() => document.querySelector('.mw [data-x]').click());
  // wardrobe: pets tab, try the dragon, buy the dog
  await p.click('#qWard');
  await p.waitForTimeout(500);
  await p.evaluate(() => { const t = [...document.querySelectorAll('#wardTabs .tab')].find((x) => x.dataset.s === 'pet'); t.click(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => { const it = document.querySelector('#wardItems .it[data-id="p_dragon"]'); it.click(); });
  await p.waitForTimeout(900);
  await p.screenshot({ path: OUT + '/f-ward-pet.png' });
  await p.evaluate(() => { document.querySelector('#wardItems .it[data-id="p_dog"]').click(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#wardDone').click());
  await p.waitForTimeout(600);
  const look = await p.evaluate(() => ({ pet: TB.save.look.pet, owned: TB.save.owned, badges: Object.keys(TB.save.badges) }));
  console.log('after buy', JSON.stringify(look));
  await p.evaluate(() => { if (TB.ward.on) TB.ward.close(); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/f-home-pet.png' });
  // each pet in the hub, close up
  for (const id of ['p_chick', 'p_cat', 'p_bunny', 'p_penguin', 'p_robot', 'p_ghost', 'p_dragon', 'p_dog']) {
    await p.evaluate((id) => { TB.save.owned.push(id); TB.save.look.pet = id; TB.homeScene.look(TB.save.look); TB.ward.open(); }, id);
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + '/f-pet-' + id + '.png', clip: { x: 0, y: 60, width: 400, height: 380 } });
    await p.evaluate(() => TB.ward.close());
  }
  // in a world: the pet runs after you
  await p.evaluate(() => { TB.save.howto.obby = 1; TB.G.open('obby'); });
  await p.waitForTimeout(900);
  await p.evaluate(() => { const g = document.querySelector('#goB'); if (g) g.click(); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { TB.IN.jy = 1; });
  await p.waitForTimeout(1300);
  await p.evaluate(() => { TB.IN.jy = 0; });
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/f-obby-pet.png' });
  const mus = await p.evaluate(() => ({ cur: TB.music.cur, want: TB.music.want, ctx: TB.audio.ctx && TB.audio.ctx.state, out: !!TB.music.out }));
  console.log('music in world', JSON.stringify(mus));
  await p.evaluate(() => TB.G.exit());
  await p.waitForTimeout(900);
  const mus2 = await p.evaluate(() => ({ cur: TB.music.cur, want: TB.music.want }));
  console.log('music at home', JSON.stringify(mus2));
  // settings with the music switch
  await p.evaluate(() => document.querySelectorAll('.mw').forEach((m) => m.remove()));
  await p.click('#qSet');
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/f-settings.png' });
  await p.evaluate(() => document.querySelector('.mw [data-t="mus"]').click());
  const m3 = await p.evaluate(() => TB.save.set.mus);
  console.log('music switch now', m3);
  await p.evaluate(() => document.querySelector('.mw [data-x]').click());
  // badges list
  await p.click('#qBadge');
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/f-badges.png' });
  await p.evaluate(() => document.querySelector('.mw [data-x]').click());
  // landscape home: does the side column still fit?
  await p.setViewportSize({ width: 860, height: 400 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + '/f-home-land.png' });
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
