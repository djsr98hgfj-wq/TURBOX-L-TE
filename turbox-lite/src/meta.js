/* TURBOX LİTE meta: coins, levels, badges, daily reward, modals, home screen, wardrobe */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U, AV = TB.AV;
  const $ = (TB.$ = (id) => document.getElementById(id));
  const S = () => TB.save;

  // ---------------------------------------------------------------- toasts (held back while a world is running)
  const queue = [];
  TB.toast = function (title, sub, icon, force) {
    if (!force && TB.G && TB.G.busy()) { queue.push([title, sub, icon]); return; }
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="ti">' + U.icon(icon || 'star') + '</span><div>' + U.esc(title) + (sub ? '<small>' + U.esc(sub) + '</small>' : '') + '</div>';
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
  };
  TB.flushToasts = function () { let i = 0; while (queue.length) { const t = queue.shift(); setTimeout(() => TB.toast(t[0], t[1], t[2]), i++ * 380); } };

  // ---------------------------------------------------------------- economy
  const xpNeed = (TB.xpNeed = (lv) => 120 + (lv - 1) * 45);
  TB.addCoins = function (n) {
    n = Math.round(n);
    if (!n) return;
    const s = S();
    s.coins = Math.max(0, s.coins + n);
    if (n > 0) s.stats.coins += n;
    TB.persist();
    TB.home.top();
    TB.badges.check();
  };
  TB.spend = function (n) {
    if (S().coins < n) return false;
    S().coins -= n;
    TB.persist();
    TB.home.top();
    return true;
  };
  TB.addXP = function (n) {
    const s = S();
    s.xp += Math.round(n);
    let ups = 0;
    while (s.xp >= xpNeed(s.level)) {
      s.xp -= xpNeed(s.level);
      s.level++;
      ups++;
      const r = 40 + s.level * 10;
      s.coins += r; s.stats.coins += r;
      TB.toast('Seviye ' + s.level + '!', '+' + r + ' altın kazandın', 'level');
      TB.sfx.levelup();
    }
    TB.persist();
    TB.home.top();
    if (ups) TB.badges.check();
    return ups;
  };

  // ---------------------------------------------------------------- badges
  const BADGES = [
    { id: 'first', n: 'İlk adım', d: 'Parkurda ilk aşamayı geç', goal: 2, v: (s) => s.best.obby, r: 40 },
    { id: 'obby10', n: 'Parkur çırağı', d: 'Parkurda 10. aşamaya ulaş', goal: 10, v: (s) => s.best.obby, r: 150 },
    { id: 'obby25', n: 'Parkur ustası', d: 'Parkurda 25. aşamaya ulaş', goal: 25, v: (s) => s.best.obby, r: 300 },
    { id: 'obby50', n: 'Parkur efsanesi', d: 'Parkurda 50. aşamaya ulaş', goal: 50, v: (s) => s.best.obby, r: 700 },
    { id: 'lava25', n: 'Sıcak ayaklar', d: 'Lav Yükseliyor: 25 metreye çık', goal: 25, v: (s) => s.best.lava, r: 80 },
    { id: 'lava75', n: 'Lav avcısı', d: 'Lav Yükseliyor: 75 metreye çık', goal: 75, v: (s) => s.best.lava, r: 220 },
    { id: 'lava150', n: 'Yanardağ kralı', d: 'Lav Yükseliyor: 150 metreye çık', goal: 150, v: (s) => s.best.lava, r: 500 },
    { id: 'color5', n: 'Renk gözü', d: 'Renk Kapışması: 5 tur dayan', goal: 5, v: (s) => s.best.color, r: 80 },
    { id: 'colorwin', n: 'Şampiyon', d: 'Renk Kapışmasını kazan', goal: 1, v: (s) => s.wins.color, r: 250 },
    { id: 'color3', n: 'Yenilmez', d: 'Renk Kapışmasını 3 kez kazan', goal: 3, v: (s) => s.wins.color, r: 450 },
    { id: 'rich', n: 'Kumbara', d: 'Toplam 1.000 altın kazan', goal: 1000, v: (s) => s.stats.coins, r: 120 },
    { id: 'style', n: 'Moda ikonu', d: 'Gardıroptan 5 parça al', goal: 5, v: (s) => s.stats.buys, r: 150 },
    { id: 'streak', n: 'Sadık oyuncu', d: '7 gün üst üste ödül topla', goal: 7, v: (s) => s.daily.streak, r: 300 },
    { id: 'jumps', n: 'Zıpzıp', d: '1.000 kez zıpla', goal: 1000, v: (s) => s.stats.jumps, r: 150 },
    { id: 'falls', n: 'Pes etmek yok', d: '100 kez düş, yine kalk', goal: 100, v: (s) => s.stats.deaths, r: 100 },
    { id: 'lvl10', n: 'Tecrübeli', d: '10. seviyeye ulaş', goal: 10, v: (s) => s.level, r: 300 },
    { id: 'desert', n: 'Çöl gezgini', d: 'Parkurda Çöl bölgesine ulaş (21. aşama)', goal: 21, v: (s) => s.best.obby, r: 250 },
    { id: 'space', n: 'Uzay yolcusu', d: 'Parkurda Uzay bölgesine ulaş (51. aşama)', goal: 51, v: (s) => s.best.obby, r: 800 },
    { id: 'run500', n: 'Kar tavşanı', d: 'Kar Kaçışı: 500 metre koş', goal: 500, v: (s) => s.best.run, r: 120 },
    { id: 'run2000', n: 'Çığ ustası', d: 'Kar Kaçışı: 2.000 metre koş', goal: 2000, v: (s) => s.best.run, r: 450 },
    { id: 'floorswin', n: 'Son kare', d: 'Zemin Çöküyor oyununu kazan', goal: 1, v: (s) => s.wins.floors, r: 250 },
    { id: 'potatowin', n: 'Bomba uzmanı', d: 'Sıcak Patates oyununu kazan', goal: 1, v: (s) => s.wins.potato, r: 250 },
    { id: 'party10', n: 'Parti kralı', d: 'Parti oyunlarında toplam 10 kez kazan', goal: 10, v: (s) => (s.wins.color || 0) + (s.wins.floors || 0) + (s.wins.potato || 0), r: 700 },
    { id: 'pet', n: 'Hayvansever', d: 'Gardıroptan bir evcil hayvan al', goal: 1, v: (s) => s.owned.filter((id) => id.slice(0, 2) === 'p_').length, r: 100 },
    { id: 'quest10', n: 'Görev avcısı', d: '10 günlük görev tamamla', goal: 10, v: (s) => s.stats.quests || 0, r: 300 },
  ];
  TB.badges = {
    list: BADGES,
    got: () => BADGES.filter((b) => S().badges[b.id]).length,
    check() {
      const s = S();
      let any = false;
      for (const b of BADGES) {
        if (s.badges[b.id] || b.v(s) < b.goal) continue;
        s.badges[b.id] = Date.now();
        s.coins += b.r; s.stats.coins += b.r;
        any = true;
        TB.toast('Rozet: ' + b.n, '+' + b.r + ' altın', 'trophy');
      }
      if (any) { TB.sfx.record(); TB.persist(); TB.home.top(); }
    },
  };

  // ---------------------------------------------------------------- daily reward
  const DAILY = [50, 80, 120, 160, 220, 300, 600];
  TB.daily = {
    state() {
      const d = S().daily, t = U.today();
      if (d.last === t) return { can: false, idx: (d.streak - 1) % 7, streak: d.streak };
      const diff = d.last ? U.dayDiff(d.last, t) : 999;
      const ns = diff === 1 ? d.streak + 1 : 1;
      return { can: true, idx: (ns - 1) % 7, streak: ns };
    },
    claim(mult) {
      const st = this.state();
      if (!st.can) return 0;
      const amt = DAILY[st.idx] * (mult || 1);
      S().daily.last = U.today(); S().daily.streak = st.streak;
      TB.addCoins(amt);
      return amt;
    },
  };

  // ---------------------------------------------------------------- modal helper
  let openModal = null;
  TB.modal = function (html, opts) {
    if (openModal) openModal.close();
    opts = opts || {};
    const w = document.createElement('div');
    w.className = 'mw';
    w.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '<button class="ib x" data-x aria-label="Kapat">' + U.icon('close') + '</button></div>';
    document.body.appendChild(w);
    const m = {
      el: w, closed: false,
      close(fromBack) {
        if (m.closed) return;
        m.closed = true; w.remove();
        if (openModal === m) openModal = null;
        if (!fromBack) TB.nav.pop();
        if (opts.onClose) opts.onClose();
        TB.home.top();
      },
    };
    w.addEventListener('click', (e) => { if (e.target === w || e.target.closest('[data-x]')) { TB.sfx.click(); m.close(); } });
    TB.nav.push(() => m.close(true));
    openModal = m;
    return m;
  };
  TB.closeModal = () => { if (openModal) { openModal.close(); return true; } return false; };

  function openDaily() {
    const st = TB.daily.state();
    const cells = DAILY.map((v, i) => {
      const got = st.can ? i < st.idx : i <= st.idx;
      const now = st.can && i === st.idx;
      return '<div class="day' + (got ? ' got' : '') + (now ? ' now' : '') + (i === 6 ? ' big' : '') + '"><span>' + (i + 1) + '. gün</span>' + U.icon(i === 6 ? 'chest' : 'coin') + '<b class="num">' + v + '</b>' + (got ? '<span class="ok">' + U.icon('check') + '</span>' : '') + '</div>';
    }).join('');
    const adOk = st.can && TB.ads.ready();
    const m = TB.modal(
      '<h2>Günlük ödül</h2><p class="lead">' + (st.can ? 'Her gün gel, serini büyüt. 7. gün sandık seni bekliyor!' : 'Bugünkü ödülünü aldın. Yarın yine gel, serin bozulmasın!') + '</p>' +
      '<div class="days">' + cells + '</div>' +
      (st.can ? '<div class="list">' + (adOk ? '<button class="btn mint wide" id="dAd">' + U.icon('ad') + '2 kat topla</button>' : '') + '<button class="btn big wide" id="dGet">Topla</button></div>' : '<button class="btn white wide" data-x>Tamam</button>')
    );
    const claim = (mult) => {
      const amt = TB.daily.claim(mult);
      if (!amt) return;
      TB.sfx.cash(); TB.vib(30);
      TB.toast('+' + amt + ' altın', 'Seri: ' + S().daily.streak + ' gün', 'coin', true);
      TB.badges.check();
      setTimeout(() => m.close(), 300);
    };
    const g = m.el.querySelector('#dGet');
    if (g) g.onclick = () => claim(1);
    const a = m.el.querySelector('#dAd');
    if (a) a.onclick = () => { a.disabled = true; TB.ads.show().then((ok) => { if (ok) claim(2); else { a.disabled = false; TB.toast('Reklam şu an yok', 'Normal ödülünü toplayabilirsin', 'ad', true); } }); };
  }

  function openBadges() {
    const s = S();
    const rows = BADGES.map((b) => {
      const got = !!s.badges[b.id], v = Math.min(b.goal, b.v(s));
      return '<div class="ach' + (got ? ' got' : '') + '"><div class="ai">' + U.icon(got ? 'trophy' : 'lock') + '</div><div><div class="t">' + U.esc(b.n) + '</div><div class="d">' + U.esc(b.d) + '</div>' +
        (got ? '' : '<div class="pb"><i style="width:' + Math.round((v / b.goal) * 100) + '%"></i></div>') + '</div><div class="r">' + (got ? U.icon('check') : U.icon('coin') + b.r) + '</div></div>';
    }).join('');
    TB.modal('<h2>Rozetler</h2><p class="lead">' + TB.badges.got() + ' / ' + BADGES.length + ' rozet. Her rozet altın kazandırır.</p><div class="list">' + rows + '</div>');
  }

  function openSettings() {
    const st = S().set;
    const seg = (key, opts) => '<div class="seg" data-k="' + key + '">' + opts.map((o) => '<button data-v="' + o[0] + '"' + (String(st[key]) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + '</button>').join('') + '</div>';
    const m = TB.modal(
      '<h2>Ayarlar</h2>' +
      '<div class="set">Ses<button class="sw' + (st.snd ? ' on' : '') + '" data-t="snd" aria-label="Ses"></button></div>' +
      '<div class="set">Müzik<button class="sw' + (st.mus ? ' on' : '') + '" data-t="mus" aria-label="Müzik"></button></div>' +
      '<div class="set">Titreşim<button class="sw' + (st.vib ? ' on' : '') + '" data-t="vib" aria-label="Titreşim"></button></div>' +
      '<div class="set">Grafik' + seg('gfx', [['auto', 'Oto'], ['0', 'Düşük'], ['1', 'Orta'], ['2', 'Yüksek']]) + '</div>' +
      '<div class="set">Kamera hızı' + seg('sens', [[0.7, 'Yavaş'], [1, 'Normal'], [1.4, 'Hızlı']]) + '</div>' +
      '<p class="lead" style="margin-top:12px">İlerlemen bu cihazda saklanır. Oyun yavaşsa grafiği Düşük yap.</p>' +
      '<button class="btn white wide" data-x>Tamam</button>'
    );
    m.el.querySelectorAll('[data-t]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.t;
        st[k] = !st[k];
        b.classList.toggle('on', st[k]);
        TB.persist();
        if ((k === 'snd' || k === 'mus') && st[k]) { TB.audio.unlock(); TB.sfx.click(); }
        if (k === 'vib' && st.vib) TB.vib(25);
      };
    });
    m.el.querySelectorAll('.seg').forEach((g) => {
      g.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const k = g.dataset.k;
        st[k] = k === 'sens' ? Number(b.dataset.v) : b.dataset.v;
        g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        TB.persist();
        TB.sfx.click();
        if (k === 'gfx') TB.applyQuality();
      };
    });
  }

  // ---------------------------------------------------------------- home screen
  const home = (TB.home = {
    top() {
      const s = S();
      const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
      set('coinN', U.fmt(s.coins)); set('wardCoins', U.fmt(s.coins)); set('lvlN', s.level);
      set('xpT', 'Seviye ' + s.level + ' · ' + s.xp + '/' + xpNeed(s.level) + ' XP');
      const p = s.xp / xpNeed(s.level);
      const bar = $('xpBar'); if (bar) bar.style.width = Math.round(p * 100) + '%';
      const ring = $('lvlRing'); if (ring) ring.setAttribute('stroke-dasharray', (p * 138.2).toFixed(1) + ' 200');
      const qd = $('qDaily'); if (qd) qd.classList.toggle('on', TB.daily.state().can);
      const qq = $('qQuest'); if (qq && TB.quests) qq.classList.toggle('on', TB.quests.ready());
    },
    cards() {
      const s = S();
      $('shelf').innerHTML = TB.WORLDS.map((w) => {
        const m = TB.MODES[w];
        const best = m.bestText(s);
        const fresh = !s.howto[w];
        return '<button class="wc" data-w="' + w + '" style="--c1:' + m.c1 + '"><div class="wa">' + m.art + (fresh ? '<span class="nw">YENİ</span>' : '') + '</div><div class="wm"><h3>' + U.esc(m.name) + '</h3><div class="d">' + U.esc(m.desc) + '</div>' +
          (best ? '<span class="b">' + U.icon('trophy') + U.esc(best) + '</span>' : '') + '</div></button>';
      }).join('');
      $('worldsSub').textContent = TB.WORLDS.length + ' dünya';
    },
    show() {
      if (TB.music) TB.music.set('home');
      document.body.classList.remove('playing', 'inworld');
      $('home').classList.add('on');
      home.top(); home.cards();
      TB.flushToasts();
    },
    hide() { $('home').classList.remove('on'); },
    init() {
      $('shelf').addEventListener('click', (e) => {
        const c = e.target.closest('.wc');
        if (!c) return;
        TB.audio.unlock(); TB.sfx.click();
        TB.G.open(c.dataset.w);
      });
      $('qDaily').onclick = () => { TB.audio.unlock(); TB.sfx.click(); openDaily(); };
      $('qQuest').onclick = () => { TB.audio.unlock(); TB.sfx.click(); TB.openQuests(); };
      $('qBadge').onclick = () => { TB.audio.unlock(); TB.sfx.click(); openBadges(); };
      $('qSet').onclick = () => { TB.audio.unlock(); TB.sfx.click(); openSettings(); };
      $('lvlB').onclick = () => { TB.audio.unlock(); TB.sfx.click(); openBadges(); };
      $('qWard').onclick = () => { TB.audio.unlock(); TB.sfx.click(); ward.open(); };
      $('wardDone').onclick = () => { TB.sfx.click(); ward.close(); };
      $('wardX').onclick = () => { TB.sfx.click(); ward.close(); };
    },
  });
  TB.openDaily = openDaily;

  // ---------------------------------------------------------------- wardrobe (try on, buy, wear)
  const ink = '#15123b';
  const svg = (inner) => '<svg viewBox="0 0 40 40" fill="none" stroke="' + ink + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' + inner + '</svg>';
  const GLYPH = {
    h_none: svg('<circle cx="20" cy="20" r="11"/><path d="M12 28L28 12"/>'),
    h_cap: svg('<path d="M9 24c0-8 5-13 11-13s11 5 11 13z" fill="#3d8bff"/><path d="M20 24h16v4H20z" fill="#2a64d6"/>'),
    h_beanie: svg('<path d="M9 27c0-10 5-15 11-15s11 5 11 15z" fill="#ff5b3a"/><path d="M8 26h24v5H8z" fill="#ffd7c9"/><circle cx="20" cy="9" r="3.5" fill="#ffd7c9"/>'),
    h_phones: svg('<path d="M10 24v-5a10 10 0 0 1 20 0v5"/><rect x="6" y="21" width="7" height="11" rx="2" fill="#ff5b3a"/><rect x="27" y="21" width="7" height="11" rx="2" fill="#ff5b3a"/>'),
    h_horns: svg('<path d="M12 30c-4-6-4-14 0-20 1 6 4 10 6 14z" fill="#f3ead2"/><path d="M28 30c4-6 4-14 0-20-1 6-4 10-6 14z" fill="#f3ead2"/>'),
    h_chef: svg('<rect x="12" y="25" width="16" height="7" fill="#fff"/><path d="M11 25c-5-1-5-9 1-9 0-6 7-8 8-3 2-5 9-3 8 3 6 0 6 8 1 9z" fill="#fff"/>'),
    h_ears: svg('<rect x="11" y="5" width="7" height="27" rx="3.5" fill="#fff"/><rect x="22" y="5" width="7" height="27" rx="3.5" fill="#fff"/><path d="M14.5 10v16M25.5 10v16" stroke="#ff9ccc"/>'),
    h_top: svg('<rect x="13" y="7" width="14" height="19" fill="#2a2560"/><path d="M13 20h14" stroke="#ff5b3a" stroke-width="4"/><rect x="7" y="26" width="26" height="5" fill="#2a2560"/>'),
    h_prop: svg('<path d="M10 30c0-7 4-11 10-11s10 4 10 11z" fill="#ffd23f"/><path d="M20 19v-6"/><path d="M8 11h24" stroke="#19d3a2" stroke-width="4"/>'),
    h_crown: svg('<path d="M8 29l2-15 6 7 4-10 4 10 6-7 2 15z" fill="#ffcf3a"/><circle cx="20" cy="24" r="2.5" fill="#ff3b5c"/>'),
    h_halo: svg('<ellipse cx="20" cy="18" rx="13" ry="5" stroke="#e6b800" stroke-width="5"/><ellipse cx="20" cy="18" rx="13" ry="5"/>'),
    b_none: svg('<circle cx="20" cy="20" r="11"/><path d="M12 28L28 12"/>'),
    b_bag: svg('<rect x="10" y="10" width="20" height="23" rx="5" fill="#ffb02e"/><path d="M14 10c0-5 12-5 12 0"/><rect x="14" y="22" width="12" height="7" rx="2" fill="#e08a12"/>'),
    b_cape: svg('<path d="M12 7h16l5 26H7z" fill="#d6243f"/><path d="M14 11h12l3 18H11z" fill="#ffd23f"/>'),
    b_jet: svg('<rect x="8" y="9" width="10" height="20" rx="3" fill="#b8c1d9"/><rect x="22" y="9" width="10" height="20" rx="3" fill="#b8c1d9"/><path d="M11 30l2 6 2-6M25 30l2 6 2-6" fill="#ffb21a"/>'),
    b_wings: svg('<path d="M19 14C12 6 4 8 3 13c4 0 6 3 6 3-3 0-5 3-5 5 6-2 11 1 15-3z" fill="#fff"/><path d="M21 14c7-8 15-6 16-1-4 0-6 3-6 3 3 0 5 3 5 5-6-2-11 1-15-3z" fill="#fff"/>'),
  };
  const PETG = {
    p_chick: svg('<rect x="9" y="11" width="22" height="21" rx="4" fill="#ffd23f"/><rect x="17" y="6" width="5" height="6" fill="#ffd23f"/><circle cx="15" cy="18" r="1.8" fill="' + ink + '"/><circle cx="25" cy="18" r="1.8" fill="' + ink + '"/><path d="M17 23h6l-3 4z" fill="#ff9a1f"/><path d="M14 33v3M26 33v3" stroke="#ff9a1f"/>'),
    p_cat: svg('<path d="M8 16l2-10 7 6h6l7-6 2 10v14H8z" fill="#ffa94d"/><circle cx="15" cy="21" r="2" fill="' + ink + '"/><circle cx="25" cy="21" r="2" fill="' + ink + '"/><path d="M18.5 26h3l-1.5 2z" fill="#ff7ac6"/><path d="M5 25h7M5 29h7M28 25h7M28 29h7" stroke-width="1.6"/>'),
    p_dog: svg('<rect x="10" y="9" width="20" height="21" rx="5" fill="#a0714a"/><path d="M10 11l-5 3 2 11 4-2zM30 11l5 3-2 11-4-2z" fill="#7d5236"/><rect x="14" y="21" width="12" height="9" rx="3" fill="#f4ead8"/><rect x="17.5" y="21" width="5" height="3.5" rx="1.5" fill="' + ink + '"/><circle cx="15" cy="17" r="1.8" fill="' + ink + '"/><circle cx="25" cy="17" r="1.8" fill="' + ink + '"/>'),
    p_bunny: svg('<rect x="13" y="3" width="5" height="16" rx="2.5" fill="#fff"/><rect x="22" y="3" width="5" height="16" rx="2.5" fill="#fff"/><path d="M15.5 7v9M24.5 7v9" stroke="#ff9ccc"/><rect x="10" y="17" width="20" height="17" rx="5" fill="#fff"/><circle cx="16" cy="24" r="1.8" fill="' + ink + '"/><circle cx="24" cy="24" r="1.8" fill="' + ink + '"/><path d="M19 28h2" stroke="#ff7ac6"/>'),
    p_penguin: svg('<rect x="10" y="6" width="20" height="28" rx="7" fill="#24233b"/><rect x="14" y="14" width="12" height="18" rx="5" fill="#fff"/><circle cx="16" cy="12" r="1.8" fill="#fff" stroke="none"/><circle cx="24" cy="12" r="1.8" fill="#fff" stroke="none"/><path d="M17 16h6l-3 3z" fill="#ff9a1f"/><path d="M13 35h5M22 35h5" stroke="#ff9a1f"/>'),
    p_robot: svg('<path d="M8 7h24" stroke="#ff5b3a" stroke-width="3.5"/><path d="M20 7v5"/><rect x="9" y="12" width="22" height="19" rx="4" fill="#c3cbe0"/><rect x="12" y="17" width="16" height="6" rx="2" fill="' + ink + '"/><rect x="14" y="19" width="4" height="2" fill="#59c8ff" stroke="none"/><rect x="22" y="19" width="4" height="2" fill="#59c8ff" stroke="none"/><path d="M15 34h10" stroke="#59c8ff" stroke-width="3"/>'),
    p_ghost: svg('<path d="M9 34V16a11 11 0 0 1 22 0v18l-3.7-3-3.6 3-3.7-3-3.7 3-3.6-3z" fill="#f4f6ff"/><rect x="14" y="15" width="4" height="6" rx="2" fill="' + ink + '" stroke="none"/><rect x="22" y="15" width="4" height="6" rx="2" fill="' + ink + '" stroke="none"/><circle cx="20" cy="25" r="2" fill="' + ink + '" stroke="none"/>'),
    p_dragon: svg('<path d="M4 14l9 5-2 8zM36 14l-9 5 2 8z" fill="#7be3a6"/><rect x="11" y="12" width="18" height="20" rx="5" fill="#2fbf71"/><path d="M14 12l-1-6 4 5M26 12l1-6-4 5" fill="#fff3b0"/><rect x="15" y="24" width="10" height="6" rx="2" fill="#ffd23f"/><circle cx="16" cy="19" r="1.8" fill="' + ink + '"/><circle cx="24" cy="19" r="1.8" fill="' + ink + '"/>'),
  };
  function faceGlyph(id) {
    const eyes = { f_sleepy: '<path d="M12 18h5M23 18h5"/>', f_cool: '<rect x="9" y="15" width="22" height="6" rx="2" fill="' + ink + '"/>', f_robot: '<rect x="9" y="15" width="22" height="6" rx="2" fill="' + ink + '"/><rect x="17" y="16.5" width="5" height="3" fill="#ff3b3b" stroke="none"/>', f_wow: '<rect x="12" y="14" width="5" height="7" fill="' + ink + '"/><rect x="23" y="14" width="5" height="7" fill="' + ink + '"/>' };
    const mouth = { f_grin: '<rect x="13" y="25" width="14" height="5" fill="#fff"/>', f_wow: '<rect x="18" y="25" width="5" height="5" fill="' + ink + '"/>', f_sleepy: '<path d="M19 27h4"/>', f_angry: '<path d="M16 27h8"/><path d="M11 13l6 3M29 13l-6 3"/>', f_blush: '<path d="M18 27h4"/><rect x="9" y="22" width="5" height="3" fill="#ff8fb0" stroke="none"/><rect x="26" y="22" width="5" height="3" fill="#ff8fb0" stroke="none"/>', f_cool: '<path d="M17 27l7-1"/>', f_robot: '<path d="M16 26v3M20 26v3M24 26v3"/>' };
    return svg('<rect x="6" y="6" width="28" height="28" rx="5" fill="#ffd7b0"/>' + (eyes[id] || '<rect x="13" y="14" width="4" height="6" fill="' + ink + '" stroke="none"/><rect x="23" y="14" width="4" height="6" fill="' + ink + '" stroke="none"/>') + (mouth[id] || '<path d="M15 25q5 4 10 0"/>'));
  }
  function trailGlyph(it) {
    if (!it.c) return GLYPH.h_none;
    return svg(it.c.slice(0, 3).map((c, i) => '<rect x="' + (6 + i * 10) + '" y="' + (22 - i * 6) + '" width="' + (9 - i) + '" height="' + (9 - i) + '" fill="' + c + '"/>').join(''));
  }
  function glyph(slot, it) {
    if (slot === 'skin' || slot === 'shirt' || slot === 'pants') {
      const bg = it.s ? 'background:repeating-linear-gradient(0deg,' + it.c + ' 0 7px,' + it.s + ' 7px 12px)' : 'background:' + it.c;
      return '<span class="sw2" style="' + bg + '"></span>';
    }
    if (slot === 'face') return '<span class="sw2">' + faceGlyph(it.id) + '</span>';
    if (slot === 'trail') return '<span class="sw2">' + trailGlyph(it) + '</span>';
    if (slot === 'pet') return '<span class="sw2">' + (PETG[it.id] || GLYPH.h_none) + '</span>';
    return '<span class="sw2">' + (GLYPH[it.id] || GLYPH.h_none) + '</span>';
  }
  const owns = (slot, id) => AV.free(slot, id) || S().owned.indexOf(id) >= 0;
  TB.owns = owns;
  const ward = (TB.ward = {
    on: false, slot: 'shirt', trying: null,
    open() {
      if (ward.on) return;
      ward.on = true;
      ward.trying = Object.assign({}, S().look);
      home.hide();
      $('ward').classList.add('on'); $('wardTop').classList.add('on');
      TB.homeScene.focus(true);
      ward.tabs(); ward.items();
      TB.nav.push(() => ward.close(true));
      home.top();
    },
    close(fromBack) {
      if (!ward.on) return;
      ward.on = false;
      $('ward').classList.remove('on'); $('wardTop').classList.remove('on');
      TB.homeScene.focus(false);
      TB.homeScene.look(S().look);
      if (!fromBack) TB.nav.pop();
      home.show();
    },
    tabs() {
      // the pet tab is new in 1.1: a dot until it is opened once
      const fresh = (id) => id === 'pet' && !S().howto['ward.pet'];
      $('wardTabs').innerHTML = AV.SLOTS.map((s) => '<button class="tab' + (s[0] === ward.slot ? ' on' : '') + (fresh(s[0]) ? ' new' : '') + '" data-s="' + s[0] + '">' + s[1] + '</button>').join('');
    },
    items() {
      const slot = ward.slot, look = S().look;
      $('wardItems').innerHTML = AV[slot].map((it) => {
        const own = owns(slot, it.id), on = look[slot] === it.id, tr = ward.trying[slot] === it.id && !on;
        return '<button class="it' + (own ? ' own' : '') + (on ? ' on' : '') + (tr ? ' try' : '') + '" data-id="' + it.id + '">' + glyph(slot, it) + '<span>' + U.esc(it.n) + '</span>' +
          (own ? (on ? '<span class="pr">' + U.icon('check') + 'Giyili</span>' : '<span class="pr">Senin</span>') : '<span class="pr">' + U.icon('coin') + it.p + '</span>') + '</button>';
      }).join('');
      ward.foot();
    },
    foot() {
      const slot = ward.slot, id = ward.trying[slot], it = AV.get(slot, id);
      const msg = $('wardMsg'), btn = $('wardDone');
      if (!owns(slot, id)) {
        const can = S().coins >= it.p;
        msg.textContent = it.n + (can ? '' : ' · ' + (it.p - S().coins) + ' altın eksik');
        btn.innerHTML = U.icon('coin') + 'Al · ' + it.p;
        btn.className = 'btn' + (can ? ' mint' : '');
        btn.disabled = !can;
        btn.onclick = () => ward.buy(slot, it);
      } else {
        msg.textContent = 'Dokun, dene, giy.';
        btn.textContent = 'Tamam'; btn.className = 'btn'; btn.disabled = false;
        btn.onclick = () => { TB.sfx.click(); ward.close(); };
      }
    },
    buy(slot, it) {
      if (!TB.spend(it.p)) { TB.sfx.error(); return; }
      S().owned.push(it.id);
      S().stats.buys++;
      S().look[slot] = it.id;
      TB.persist();
      TB.sfx.cash(); TB.vib(30);
      TB.homeScene.cheer();
      TB.toast(it.n + ' senin!', 'Hemen giydin', 'bag', true);
      TB.badges.check();
      ward.items(); home.top();
    },
    init() {
      $('wardTabs').addEventListener('click', (e) => {
        const b = e.target.closest('.tab');
        if (!b) return;
        TB.sfx.click();
        ward.slot = b.dataset.s;
        if (ward.slot === 'pet' && !S().howto['ward.pet']) { S().howto['ward.pet'] = 1; TB.persist(); }
        ward.trying = Object.assign({}, S().look);
        TB.homeScene.look(ward.trying);
        ward.tabs(); ward.items();
      });
      $('wardItems').addEventListener('click', (e) => {
        const b = e.target.closest('.it');
        if (!b) return;
        const slot = ward.slot, id = b.dataset.id;
        TB.sfx.pop(1.2);
        ward.trying = Object.assign({}, S().look);
        ward.trying[slot] = id;
        if (owns(slot, id)) { S().look[slot] = id; TB.persist(); }
        TB.homeScene.look(ward.trying);
        if (slot === 'trail') TB.homeScene.cheer();
        ward.items();
      });
    },
  });
  ward.init();
})();
