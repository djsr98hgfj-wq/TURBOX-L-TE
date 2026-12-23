/* TURBOX LİTE daily quests: three small goals a day, picked from the date, each paying coins and XP,
   and a bonus chest for finishing all three. The worlds report progress with TB.quest(kind, amount). */
(function () {
  'use strict';
  const TB = window.TB, U = TB.U;
  const S = () => TB.save;

  // mode 'sum' adds up over the day; 'max' keeps the best single result
  const DEFS = [
    { id: 'obby3', kind: 'obby', goal: 3, mode: 'sum', t: "Engel Parkuru'nda 3 aşama geç", r: 70, g: 'solo' },
    { id: 'obby6', kind: 'obby', goal: 6, mode: 'sum', t: "Engel Parkuru'nda 6 aşama geç", r: 130, g: 'solo' },
    { id: 'run400', kind: 'run', goal: 400, mode: 'max', t: "Kar Kaçışı'nda bir seferde 400 m koş", r: 70, g: 'solo' },
    { id: 'run1000', kind: 'run', goal: 1000, mode: 'max', t: "Kar Kaçışı'nda bir seferde 1.000 m koş", r: 140, g: 'solo' },
    { id: 'power3', kind: 'power', goal: 3, mode: 'sum', t: "Kar Kaçışı'nda 3 güç topla", r: 70, g: 'solo' },
    { id: 'lava30', kind: 'lava', goal: 30, mode: 'max', t: "Lav Yükseliyor'da 30 m tırman", r: 80, g: 'party' },
    { id: 'floors3', kind: 'floors', goal: 6, mode: 'max', t: "Zemin Çöküyor'da ilk 3'e gir", r: 90, g: 'party' },
    { id: 'potato2', kind: 'potato', goal: 2, mode: 'max', t: "Sıcak Patates'te 2 tur hayatta kal", r: 80, g: 'party' },
    { id: 'color4', kind: 'color', goal: 4, mode: 'max', t: "Renk Kapışması'nda 4 tur dayan", r: 80, g: 'party' },
    { id: 'win1', kind: 'win', goal: 1, mode: 'sum', t: 'Bir parti oyununu kazan', r: 130, g: 'party' },
    { id: 'coins120', kind: 'coins', goal: 120, mode: 'sum', t: 'Dünyalarda 120 altın topla', r: 60, g: 'any' },
    { id: 'jump150', kind: 'jump', goal: 150, mode: 'sum', t: '150 kez zıpla', r: 50, g: 'any' },
    { id: 'play4', kind: 'play', goal: 4, mode: 'sum', t: '4 oyun oyna', r: 50, g: 'any' },
  ];
  const BY = {};
  for (const d of DEFS) BY[d.id] = d;
  const BONUS = 150;

  // today's three: one solo goal, one party goal, one for anything
  function today() {
    const q = S().quests, t = U.today();
    if (q.day !== t || !Array.isArray(q.list) || q.list.length !== 3 || q.list.some((e) => !BY[e.id])) {
      const rng = U.seeded(U.hash('turbox-lite-quests-' + t));
      const pick = (g) => { const a = DEFS.filter((d) => d.g === g); return a[Math.floor(rng() * a.length)].id; };
      q.day = t;
      q.list = ['solo', 'party', 'any'].map((g) => ({ id: pick(g), prog: 0, done: false, claimed: false }));
      q.all = false;
      TB.persist();
    }
    return q;
  }

  TB.quest = function (kind, n) {
    if (!TB.save) return;
    const q = today();
    let changed = false;
    for (const e of q.list) {
      const d = BY[e.id];
      if (e.done || d.kind !== kind) continue;
      const before = e.prog;
      e.prog = d.mode === 'max' ? Math.max(e.prog, n) : e.prog + n;
      if (e.prog === before) continue;
      changed = true;
      if (e.prog >= d.goal) {
        e.prog = d.goal; e.done = true;
        TB.sfx.power();
        const G = TB.G;
        if (G && G.busy && G.busy() && G.feed) G.feed('Görev tamam: ' + d.t + ' ✓');
        else TB.toast('Görev tamam!', d.t, 'check');
      }
    }
    if (changed) { TB.persist(); if (q.list.some((e) => e.done && !e.claimed)) TB.home.top(); }
  };
  TB.quests = {
    list: () => today().list.map((e) => Object.assign({ def: BY[e.id] }, e)),
    ready: () => { const q = today(); return q.list.some((e) => e.done && !e.claimed) || (!q.all && q.list.every((e) => e.claimed)); },
    claim(i) {
      const q = today(), e = q.list[i];
      if (!e || !e.done || e.claimed) return 0;
      e.claimed = true;
      S().stats.quests = (S().stats.quests || 0) + 1;
      const d = BY[e.id];
      TB.addCoins(d.r);
      TB.addXP(15);
      TB.persist();
      return d.r;
    },
    claimAll() {
      const q = today();
      if (q.all || !q.list.every((e) => e.claimed)) return 0;
      q.all = true;
      TB.addCoins(BONUS);
      TB.addXP(30);
      TB.persist();
      return BONUS;
    },
    BONUS,
  };

  // ---------------------------------------------------------------- the quest board
  function untilMidnight() {
    const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const s = Math.max(0, Math.floor((m - n) / 1000)), h = Math.floor(s / 3600), mi = Math.floor((s % 3600) / 60);
    return h + ' sa ' + mi + ' dk';
  }
  // a "+130" that rises from the button and fades, instead of a toast over the board
  function fly(text, r) {
    const el = document.createElement('div');
    el.className = 'qfly';
    el.innerHTML = U.icon('coin') + text;
    el.style.left = r.left + r.width / 2 + 'px';
    el.style.top = r.top + r.height / 2 + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  TB.openQuests = function () {
    const render = () => {
      const q = today();
      const rows = q.list.map((e, i) => {
        const d = BY[e.id], pct = Math.round((e.prog / d.goal) * 100);
        const val = d.goal >= 100 ? U.fmt(e.prog) + ' / ' + U.fmt(d.goal) : e.prog + ' / ' + d.goal;
        const right = e.claimed ? '<span class="qok">' + U.icon('check') + '</span>' : e.done ? '<button class="btn mint qget" data-i="' + i + '">' + U.icon('coin') + d.r + '</button>' : '<span class="qr">' + U.icon('coin') + d.r + '</span>';
        return '<div class="qrow' + (e.done ? ' done' : '') + (e.claimed ? ' got' : '') + '"><div class="qt"><div class="t">' + U.esc(d.t) + '</div><div class="pb"><i style="width:' + pct + '%"></i></div><div class="qv">' + (d.kind === 'floors' ? (e.done ? 'Tamam' : 'Bir maçta ilk 3') : val) + '</div></div>' + right + '</div>';
      }).join('');
      const allDone = q.list.every((e) => e.claimed);
      const chest = '<div class="qchest' + (q.all ? ' got' : allDone ? ' ready' : '') + '">' + U.icon('chest') + '<div><b>Görev sandığı</b><small>' + (q.all ? 'Bugün açtın. Yarın yeni görevler!' : 'Üç görevi de bitir: +' + BONUS + ' altın') + '</small></div>' +
        (allDone && !q.all ? '<button class="btn qall">Aç</button>' : '') + '</div>';
      return '<h2>Günlük görevler</h2><p class="lead">Yeni görevlere ' + untilMidnight() + ' kaldı.</p><div class="list">' + rows + chest + '</div>';
    };
    const m = TB.modal(render());
    const wire = () => {
      m.el.querySelectorAll('.qget').forEach((b) => {
        b.onclick = () => {
          const r = b.getBoundingClientRect();
          const amt = TB.quests.claim(Number(b.dataset.i));
          if (!amt) return;
          TB.sfx.cash(); TB.vib(25);
          fly('+' + amt, r);
          refresh();
        };
      });
      const a = m.el.querySelector('.qall');
      if (a) a.onclick = () => {
        const amt = TB.quests.claimAll();
        if (!amt) return;
        TB.sfx.record(); TB.vib(40);
        TB.toast('Sandık açıldı!', '+' + amt + ' altın', 'chest', true);
        TB.badges.check();
        refresh();
      };
    };
    const refresh = () => {
      const box = m.el.querySelector('.modal');
      const x = box.querySelector('[data-x]');
      box.innerHTML = render();
      box.appendChild(x);
      wire();
      TB.home.top();
    };
    wire();
  };
})();
