/* TURBOX LİTE play: runs a world — fixed-step physics, the player, camera, HUD, intro, pause, death, results */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, AV = TB.AV, Cam = TB.Cam, IN = TB.IN;
  const $ = TB.$;
  const S = () => TB.save;
  TB.MODES = {};
  TB.WORLDS = [];
  TB.defMode = function (m) { TB.MODES[m.id] = m; if (m.world) TB.WORLDS.push(m.id); };
  const STEP = 1 / 120;

  const G = (TB.G = {
    m: null, st: 'off', p: null, acc: 0, t: 0, runCoins: 0, deadT: 0, deadWhy: '', revives: 0,
    busy: () => G.st !== 'off',
  });

  // ---------------------------------------------------------------- transitions
  function fade(fn) {
    const f = $('fade');
    f.classList.add('on');
    setTimeout(() => { try { fn(); } catch (e) { console.error(e); } requestAnimationFrame(() => f.classList.remove('on')); }, 260);
  }

  G.open = function (id) {
    if (G.st !== 'off') return;
    G.st = 'loading';
    fade(() => {
      G.enter(id);
      if (!S().howto[id]) G.intro(); else G.play();
    });
  };

  G.enter = function (id, opts) {
    G.m = TB.MODES[id];
    W.reset();
    W.occlude = true;
    W.labelBox = $('labels');
    IN.release();
    G.p = new W.Body({ player: true });
    G.p.look = S().look;
    G.p.name = 'Sen';
    W.bodies = [G.p];
    G.runCoins = 0; G.t = 0; G.acc = 0; G.revives = 0; G.deadT = 0;
    hooks();
    // camera defaults first, so a world can still change them when it sets up
    Cam.want = G.m.camDist || 10; Cam.dist = Cam.want; Cam.pitch = G.m.camPitch == null ? 0.38 : G.m.camPitch;
    Cam.minP = G.m.minPitch == null ? -0.2 : G.m.minPitch;
    G.m.enter(G, opts || {});
    Cam.snap(G.p);
    TB.home.hide();
    document.body.classList.add('inworld');
    $('feed').innerHTML = '';
    $('banner').classList.remove('on');
    G.coinsHud();
    S().stats.plays++;
    TB.quest('play', 1);
    TB.music.set(G.m.music || 'play');
    TB.persist();
    pushNav();
  };

  // exactly one back-stack entry while a world is open
  function pushNav() { if (!G.navOn) { TB.nav.push(onBack); G.navOn = true; } }
  function onBack() {
    G.navOn = false;
    if (G.st === 'play') { G.pause(); pushNav(); }
    else if (G.st === 'pause') { G.resume(); pushNav(); }
    else if (G.st === 'dead' || G.st === 'loading' || G.st === 'leaving') pushNav();
    else G.exit(true);
  }

  function hooks() {
    W.on.jump = (b) => { if (b === G.p) { TB.sfx.jump(1); S().stats.jumps++; TB.quest('jump', 1); } };
    W.on.land = (b, drop) => {
      if (b !== G.p) return;
      if (drop > 1.6) { TB.sfx.thud(); W.puff(b.x, b.y + 0.1, b.z, '#ffffff', Math.min(10, 3 + Math.round(drop))); }
      if (drop > 7) { TB.vib(25); Cam.shake = Math.min(0.5, drop * 0.03); }
    };
    W.on.coin = (b, c) => {
      if (b !== G.p) { if (G.m.onBotCoin) G.m.onBotCoin(G, b, c); return; }
      const v = c.v || 1;
      G.runCoins += v;
      TB.addCoins(v);
      TB.quest('coins', v);
      TB.sfx.coin();
      W.burst(c.x, c.y, c.z, c.big ? ['#ff7ac6', '#ffffff'] : ['#ffd23f', '#fff3b0'], 10, 4, 0.5, 0.11, 10, 0.6);
      G.coinsHud(true);
      if (G.m.onCoin) G.m.onCoin(G, c);
    };
    W.on.kill = (b, why) => { if (b === G.p) G.die(why); else if (G.m.onBotKill) G.m.onBotKill(G, b, why); };
    W.on.pad = (b) => { if (b === G.p) { TB.sfx.spring(); TB.vib(15); } W.burst(b.x, b.y + 0.2, b.z, ['#19d3a2', '#ffffff'], 8, 4, 0.5, 0.14, 8, 0.5); };
    W.on.cp = (b, c) => { if (G.m.onCp) G.m.onCp(G, b, c); };
    W.on.goal = (b, c) => { if (G.m.onGoal) G.m.onGoal(G, b, c); };
  }

  // ---------------------------------------------------------------- HUD helpers
  G.hud = function (title, sub) {
    const t = $('hT'), s = $('hS');
    if (t.textContent !== String(title)) t.textContent = title;
    if (sub === undefined || sub === null || sub === '') { s.style.display = 'none'; }
    else { s.style.display = ''; if (s.textContent !== sub) s.textContent = sub; }
  };
  G.coinsHud = function (bump) {
    const c = $('hC');
    c.textContent = U.fmt(S().coins);
    if (bump) { c.parentNode.style.transform = 'scale(1.12)'; setTimeout(() => { c.parentNode.style.transform = ''; }, 120); }
  };
  let hintT = 0;
  G.hint = function (txt, secs) {
    const h = $('hint');
    h.textContent = txt;
    h.classList.add('on');
    clearTimeout(hintT);
    hintT = setTimeout(() => h.classList.remove('on'), (secs || 2.2) * 1000);
  };
  G.feed = function (txt) {
    const f = $('feed');
    const d = document.createElement('div');
    d.textContent = txt;
    f.appendChild(d);
    while (f.children.length > 4) f.removeChild(f.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 420); }, 2600);
  };

  // ---------------------------------------------------------------- states
  G.intro = function () {
    G.st = 'intro';
    const m = G.m, o = $('ovIntro');
    o.innerHTML = '<div class="panel"><span class="chip">' + U.esc(m.tag) + '</span><h2>' + U.esc(m.name) + '</h2>' +
      '<div class="how">' + m.how.map((h, i) => '<div><i>' + (i + 1) + '</i><span>' + U.esc(h) + '</span></div>').join('') + '</div>' +
      '<div class="how" style="font-size:14px;color:#4b4775"><div><i>' + U.icon('play') + '</i><span>Sol tarafta parmağını kaydır: yürü. Sağ tarafı sürükle: kamerayı çevir. Sağ alttaki tuş: zıpla.</span></div></div>' +
      '<button class="btn big wide" id="goB">' + U.icon('play') + 'Başla</button></div>';
    o.classList.add('on');
    o.querySelector('#goB').onclick = () => {
      TB.audio.unlock(); TB.sfx.click();
      S().howto[m.id] = 1; TB.persist();
      o.classList.remove('on');
      G.play();
    };
  };

  G.play = function () {
    G.st = 'play';
    document.body.classList.add('playing');
    IN.on = true;
    TB.keepOn(true);
    TB.audio.unlock();
    if (G.m.onPlay) G.m.onPlay(G);
  };

  G.pause = function () {
    if (G.st !== 'play') return;
    G.st = 'pause';
    IN.on = false; IN.release();
    document.body.classList.remove('playing');
    TB.keepOn(false);
    const o = $('ovPause');
    const restart = G.m.restartText;
    o.innerHTML = '<div class="panel"><h2>Mola</h2>' + (G.m.pauseInfo ? '<div class="sub">' + U.esc(G.m.pauseInfo(G)) + '</div>' : '') +
      '<button class="btn big wide" id="pRes">' + U.icon('play') + 'Devam</button>' +
      (restart ? '<button class="btn white wide" id="pRe">' + U.icon('retry') + U.esc(restart) + '</button>' : '') +
      (G.m.skip ? '<button class="btn sky wide" id="pSkip">' + U.icon('bolt') + U.esc(G.m.skip.text(G)) + '</button>' : '') +
      '<div class="row"><button class="btn white" id="pSnd">' + U.icon('sound') + (S().set.snd ? 'Ses açık' : 'Ses kapalı') + '</button><button class="btn tom" id="pMenu">' + U.icon('home') + 'Menü</button></div></div>';
    o.classList.add('on');
    o.querySelector('#pRes').onclick = () => { TB.sfx.click(); G.resume(); };
    const re = o.querySelector('#pRe');
    if (re) re.onclick = () => { TB.sfx.click(); o.classList.remove('on'); G.m.restart(G); G.play(); };
    const sk = o.querySelector('#pSkip');
    if (sk) sk.onclick = () => { TB.sfx.click(); G.m.skip.run(G, () => { o.classList.remove('on'); G.play(); }); };
    o.querySelector('#pSnd').onclick = (e) => {
      S().set.snd = !S().set.snd; TB.persist();
      if (S().set.snd) { TB.audio.unlock(); TB.sfx.click(); }
      e.currentTarget.innerHTML = U.icon('sound') + (S().set.snd ? 'Ses açık' : 'Ses kapalı');
    };
    o.querySelector('#pMenu').onclick = () => { TB.sfx.click(); G.exit(); };
  };
  G.resume = function () {
    if (G.st !== 'pause') return;
    $('ovPause').classList.remove('on');
    G.play();
  };

  G.die = function (why) {
    if (G.st !== 'play') return;
    G.st = 'dead'; G.deadT = 0; G.deadWhy = why; G.deadDone = false;
    IN.on = false; IN.release();
    document.body.classList.remove('playing');
    S().stats.deaths++;
    const p = G.p, look = p.look;
    const cols = [AV.get('shirt', look.shirt).c, AV.get('pants', look.pants).c, AV.get('skin', look.skin).c];
    W.burst(p.x, p.y + 1.1, p.z, cols, 26, 7, 1.2, 0.2, 18, 0);
    if (why === 'lava') W.burst(p.x, p.y + 0.3, p.z, ['#ffd23f', '#ff7a1a'], 14, 6, 0.8, 0.16, 6, 1);
    TB.sfx.bonk(); TB.vib(70);
    Cam.shake = 0.7;
    const msg = (G.m.dieText && G.m.dieText[why]) || { fall: 'Düştün!', lava: 'Lav yaktı!', spin: 'Çarpıldın!', laser: 'Lazer!', crush: 'Ezildin!', tile: 'Düştün!' }[why] || 'Ah!';
    G.hint(msg, 1.1);
  };
  // put the player back (obby checkpoints, lava revive)
  G.respawn = function (x, y, z, yaw) {
    G.p.place(x, y, z, yaw);
    if (yaw !== undefined) Cam.yaw = yaw;
    Cam.snap(G.p);
    W.puff(x, y + 0.2, z, '#ffffff', 10);
    TB.sfx.pop(0.9);
    G.st = 'play';
    document.body.classList.add('playing');
    IN.on = true;
  };

  // res: { title, big, unit, label, best, record, xp, sub, revive: { cost, ad } }
  G.end = function (res) {
    G.st = 'end';
    IN.on = false; IN.release();
    document.body.classList.remove('playing');
    TB.keepOn(false);
    if (res.xp) TB.addXP(res.xp);
    TB.persist(true);
    const o = $('ovEnd');
    const canAd = TB.ads.ready();
    const rv = res.revive;
    o.innerHTML = '<div class="panel">' + (res.record ? '<span class="chip">' + U.icon('star') + 'Yeni rekor!</span>' : '') +
      '<h2>' + U.esc(res.title) + '</h2>' +
      '<div class="bn num">' + U.esc(String(res.big)) + (res.unit ? '<small>' + U.esc(res.unit) + '</small>' : '') + '</div>' +
      '<div class="sub">' + U.esc(res.sub || ('En iyi: ' + res.best + (res.unit ? ' ' + res.unit : ''))) + '</div>' +
      '<div class="rew"><span>' + U.icon('coin') + '+' + G.runCoins + '</span>' + (res.xp ? '<span>' + U.icon('level') + '+' + res.xp + ' XP</span>' : '') + '</div>' +
      (rv ? '<div class="row">' + (canAd ? '<button class="btn mint" id="eAdRev">' + U.icon('ad') + 'Devam</button>' : '') + '<button class="btn mint" id="eRev"' + (S().coins < rv.cost ? ' disabled' : '') + '>' + U.icon('coin') + rv.cost + ' · Devam</button></div>' : '') +
      (canAd && G.runCoins > 0 ? '<button class="btn sky wide" id="eAd2">' + U.icon('ad') + 'Altını 2 katına çıkar</button>' : '') +
      '<div class="row"><button class="btn white" id="eMenu">' + U.icon('home') + 'Menü</button><button class="btn big" id="eAgain">' + U.icon('retry') + 'Tekrar</button></div></div>';
    o.classList.add('on');
    if (res.record) { TB.sfx.record(); W.confetti(G.p.x, G.p.y + 3, G.p.z, 50); } else TB.sfx.over();
    o.querySelector('#eAgain').onclick = () => { TB.sfx.click(); o.classList.remove('on'); fade(() => { const id = G.m.id; G.cleanup(); G.enter(id); G.play(); }); };
    o.querySelector('#eMenu').onclick = () => { TB.sfx.click(); G.exit(); };
    const revive = () => { o.classList.remove('on'); G.revives++; G.m.revive(G); G.coinsHud(true); };
    const er = o.querySelector('#eRev');
    if (er) er.onclick = () => { if (TB.spend(rv.cost)) { TB.sfx.cash(); revive(); } else TB.sfx.error(); };
    const ea = o.querySelector('#eAdRev');
    if (ea) ea.onclick = () => { ea.disabled = true; TB.ads.show().then((ok) => { if (ok) revive(); else { ea.disabled = false; TB.toast('Reklam şu an yok', '', 'ad', true); } }); };
    const e2 = o.querySelector('#eAd2');
    if (e2) e2.onclick = () => {
      e2.disabled = true;
      TB.ads.show().then((ok) => {
        if (ok) { TB.addCoins(G.runCoins); TB.sfx.cash(); G.runCoins *= 2; e2.remove(); o.querySelector('.rew span').innerHTML = U.icon('coin') + '+' + G.runCoins; }
        else { e2.disabled = false; TB.toast('Reklam şu an yok', '', 'ad', true); }
      });
    };
  };

  G.cleanup = function () {
    ['ovPause', 'ovEnd', 'ovIntro'].forEach((id) => $(id).classList.remove('on'));
    $('banner').classList.remove('on');
    $('hint').classList.remove('on');
    if (G.m && G.m.exit) G.m.exit(G);
    IN.on = false; IN.release();
    document.body.classList.remove('playing', 'inworld');
    TB.keepOn(false);
  };
  G.exit = function (fromBack) {
    if (G.st === 'leaving') return;
    if (!fromBack && G.navOn) TB.nav.pop();
    G.navOn = false;
    G.st = 'leaving';
    fade(() => {
      G.cleanup();
      G.m = null; G.p = null; G.st = 'off';
      TB.persist(true);
      TB.homeScene.enter();
      TB.home.show();
    });
  };

  // ---------------------------------------------------------------- per frame
  G.update = function (dt) {
    const p = G.p, m = G.m;
    if (G.st === 'play') IN.read(p, S().set.sens || 1);
    else { p.inX = p.inZ = 0; p.jumpHeld = false; p.jump = false; IN.cdx = IN.cdy = 0; }
    const run = G.st === 'play' || G.st === 'dead' || (G.st === 'end' && m.liveEnd);
    if (run) {
      G.acc += dt;
      let n = 0;
      while (G.acc >= STEP && n < 12) {
        G.acc -= STEP; n++;
        W.step(STEP);
        if (m.step) m.step(G, STEP);
        const bs = W.bodies;
        for (let i = 0; i < bs.length; i++) bs[i].step(STEP);
        if (m.separate) W.separate(bs);
      }
      if (n >= 12) G.acc = 0;
      G.t += dt;
    }
    W.fx(dt);
    if (m.update) m.update(G, dt, run);
    if (G.st === 'dead') {
      G.deadT += dt;
      if (G.deadT > 1.0 && !G.deadDone) { G.deadDone = true; m.onDeath(G, G.deadWhy); }
    }
    if (p.alive) { Cam.update(p, dt); AV.trailFx(p, p.look, dt); AV.petStep(p, p.look, dt); }
    else Cam.update({ x: Cam.tx, y: Cam.ty - 1.7, z: Cam.tz, onGround: true }, dt);
  };

  G.draw = function (dyn) {
    W.draw(dyn);
    const lowQ = TB.R.quality === 0;
    for (const b of W.bodies) {
      if (!b.alive || b.hide) continue;
      AV.draw(dyn, b, b.look);
      if (!b.onGround || lowQ) {
        const gy = W.groundBelow(b.x, b.y, b.z, 0.25);
        if (gy > -1e8 && b.y - gy < 40) {
          const s = U.clamp(0.42 - (b.y - gy) * 0.012, 0.18, 0.42);
          dyn.aabb(b.x - s, gy + 0.004, b.z - s, b.x + s, gy + 0.03, b.z + s, '#15123b', 0);
        }
      }
    }
    if (G.p && G.p.alive && !G.p.hide) AV.drawPet(dyn, G.p, G.p.look);
    if (G.m.draw) G.m.draw(G, dyn);
  };

  document.addEventListener('visibilitychange', () => { if (document.hidden && G.st === 'play') G.pause(); });
  $('pauseB').onclick = () => { TB.sfx.click(); if (G.st === 'play') G.pause(); else if (G.st === 'pause') G.resume(); };
})();
