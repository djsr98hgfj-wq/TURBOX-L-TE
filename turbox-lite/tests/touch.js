// Touch controls on an emulated phone: joystick drag (left), jump button while moving, camera drag (right).
const { chromium, devices } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
const OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  for (const land of [false, true]) {
    const dev = devices['Pixel 7'];
    const vp = land ? { width: dev.viewport.height, height: dev.viewport.width } : dev.viewport;
    const ctx = await b.newContext({ ...dev, viewport: vp, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await p.goto(GAME);
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const x = document.querySelector('.mw [data-x]'); if (x) x.click(); TB.save.howto.obby = 1; TB.G.open('obby'); });
    await p.waitForTimeout(1800);
    const cdp = await ctx.newCDPSession(p);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
    const st = () => p.evaluate(() => ({ st: TB.G.st, p: [TB.G.p.x, TB.G.p.y, TB.G.p.z].map((v) => +v.toFixed(2)), yaw: +TB.Cam.yaw.toFixed(3), jx: +TB.IN.jx.toFixed(2), jy: +TB.IN.jy.toFixed(2), on: TB.IN.on, jumps: TB.save.stats.jumps, q: TB.R.quality }));
    const s0 = await st();
    // jump button on the ground, then a camera drag on the right side
    const jb0 = await p.evaluate(() => { const r = document.getElementById('jumpB').getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; });
    await touch('touchStart', [[jb0[0], jb0[1], 7]]);
    await p.waitForTimeout(120);
    const sJump = await st();
    await touch('touchEnd', []);
    await p.waitForTimeout(900);
    const cx0 = Math.round(vp.width * 0.75), cy0 = Math.round(vp.height * 0.45);
    await touch('touchStart', [[cx0, cy0, 8]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[cx0 - i * 15, cy0, 8]]); await p.waitForTimeout(30); }
    await touch('touchEnd', []);
    await p.waitForTimeout(300);
    const sCam = await st();
    console.log('jump+cam', JSON.stringify({ sJump, sCam }));
    // joystick: press low-left, push up
    const jx = Math.round(vp.width * 0.2), jy = Math.round(vp.height * 0.78);
    await touch('touchStart', [[jx, jy, 1]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[jx, jy - i * 9, 1]]); await p.waitForTimeout(30); }
    await p.waitForTimeout(500);
    const s1 = await st();
    await p.screenshot({ path: OUT + '/touch-joy' + (land ? '-land' : '') + '.png' });
    // second finger on the jump button while the stick stays pushed
    const jb = await p.evaluate(() => { const r = document.getElementById('jumpB').getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; });
    await touch('touchMove', [[jx, jy - 54, 1], [jb[0], jb[1], 2]]);
    await touch('touchMove', [[jx, jy - 54, 1], [jb[0], jb[1], 2]]);
    await p.waitForTimeout(250);
    const sAir = await st();
    await touch('touchEnd', [[jx, jy - 54, 1]]);
    await touch('touchEnd', []);
    await p.waitForTimeout(600);
    const s2 = await st();
    // camera drag on the right side
    const cx = Math.round(vp.width * 0.75), cy = Math.round(vp.height * 0.45);
    await touch('touchStart', [[cx, cy, 3]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[cx - i * 15, cy, 3]]); await p.waitForTimeout(30); }
    await touch('touchEnd', []);
    await p.waitForTimeout(300);
    const s3 = await st();
    console.log(land ? 'LANDSCAPE' : 'PORTRAIT', JSON.stringify({ s0, s1, sAir, s2, s3, jumpBtn: jb }));
    console.log(errs.length ? errs.join('\n') : 'no errors');
    await ctx.close();
  }
  await b.close();
})();
