/* TURBOX LİTE party helpers: rival players with names, looks and name tags, shared by the elimination worlds. */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, AV = TB.AV;
  const P = (TB.party = {});
  P.rng = () => U.seeded(((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0);
  P.names = function (rng) {
    const a = AV.NAMES.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  // n rivals at spots [[x, y, z], ...]; skill 0..1 decides how sharp each one plays
  P.bots = function (n, spots, rng) {
    const names = P.names(rng), out = [];
    for (let i = 0; i < n; i++) {
      const s = spots[i];
      const b = new W.Body({ x: s[0], y: s[1], z: s[2], yaw: rng() * Math.PI * 2 });
      b.bot = true; b.noCoins = true; b.name = names[i]; b.look = AV.random(rng); b.seed = i * 11 + 5;
      b.skill = rng();
      b.lbl = W.label(U.esc(b.name), b.x, b.y, b.z);
      b.lbl.follow = b; b.lbl.maxD = 60;
      out.push(b);
    }
    return out;
  };
  P.dropLabel = function (b) {
    if (!b.lbl) return;
    b.lbl.el.remove();
    const i = W.labels.indexOf(b.lbl);
    if (i >= 0) W.labels.splice(i, 1);
    b.lbl = null;
  };
  P.alive = (list) => { let n = 0; for (const b of list) if (b.alive) n++; return n; };
  // coins for the finishing place (1 = winner)
  P.prize = (rank) => [30, 18, 12, 8, 6, 5, 4, 3][rank - 1] || 3;
  P.banner = function (html) { const b = document.getElementById('banner'); b.innerHTML = html; b.classList.add('on'); };
  P.unbanner = function () { document.getElementById('banner').classList.remove('on'); };
  // a 3-2-1 countdown on the banner; returns true once it is over
  P.countdown = function (K, G, secs) {
    const n = secs - Math.floor(K.pt);
    if (n !== K.cd) {
      K.cd = n;
      if (G.st === 'play') {
        if (n > 0) { P.banner('<div class="bt outline">' + n + '</div>'); TB.sfx.count(false); }
        else { P.banner('<div class="bt outline" style="color:#ffd23f">BAŞLA!</div>'); TB.sfx.count(true); setTimeout(() => { if (K.cd <= 0) P.unbanner(); }, 700); }
      }
    }
    return K.pt >= secs;
  };
})();
