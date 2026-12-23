// Music levels: is it audible, quieter than the sound effects, switching tunes, and silent when turned off?
const { chromium } = require('playwright');
const GAME = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto(GAME);
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    document.querySelectorAll('.mw').forEach((m) => m.remove());
    TB.audio.unlock();
    const A = TB.audio, an = A.ctx.createAnalyser();
    an.fftSize = 2048; A.out.connect(an);
    const buf = new Float32Array(an.fftSize);
    window.__lv = { peak: 0, sum: 0, n: 0 };
    window.__reset = () => { window.__lv = { peak: 0, sum: 0, n: 0 }; };
    setInterval(() => { an.getFloatTimeDomainData(buf); let pk = 0, s = 0; for (const v of buf) { pk = Math.max(pk, Math.abs(v)); s += v * v; } const L = window.__lv; L.peak = Math.max(L.peak, pk); L.sum += s / buf.length; L.n++; }, 40);
  });
  const read = () => p.evaluate(() => { const L = window.__lv; return { peak: +L.peak.toFixed(3), rms: +Math.sqrt(L.sum / Math.max(1, L.n)).toFixed(4) }; });
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__reset());
  await p.waitForTimeout(4000);
  console.log('home tune', JSON.stringify(await p.evaluate(() => TB.music.cur)), JSON.stringify(await read()));
  for (const w of ['obby', 'run', 'color']) {
    await p.evaluate((w) => { TB.save.howto[w] = 1; TB.G.open(w); }, w);
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const g = document.querySelector('#goB'); if (g) g.click(); window.__reset(); });
    await p.waitForTimeout(4000);
    console.log(w, 'tune', await p.evaluate(() => TB.music.cur), JSON.stringify(await read()));
    await p.evaluate(() => TB.G.exit());
    await p.waitForTimeout(800);
  }
  // music off: only effects remain
  await p.evaluate(() => { TB.save.set.mus = false; });
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__reset());
  await p.waitForTimeout(1500);
  console.log('music off, silence', JSON.stringify(await read()));
  await p.evaluate(() => { window.__reset(); let i = 0; const t = setInterval(() => { TB.sfx[['coin', 'jump', 'pop', 'click'][i % 4]](1); if (++i >= 12) clearInterval(t); }, 300); });
  await p.waitForTimeout(3800);
  console.log('effects only', JSON.stringify(await read()));
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
