/* TURBOX LİTE avatar: a chunky block character (big head, short body) built from boxes, its
   accessories, faces and trails, and the shop catalogue that sells them. */
(function () {
  'use strict';
  const TB = window.TB, T = TB.T, W = TB.W, U = TB.U;

  // p: price in coins (0 = free), lv: unlocked at level
  const AV = (TB.AV = {
    skin: [
      { id: 'sk1', n: 'Açık', c: '#ffd7b0', p: 0 }, { id: 'sk2', n: 'Buğday', c: '#f0b98a', p: 0 }, { id: 'sk3', n: 'Bronz', c: '#c98d61', p: 0 },
      { id: 'sk4', n: 'Kahve', c: '#8f5c3c', p: 0 }, { id: 'sk5', n: 'Koyu', c: '#5e3c29', p: 0 },
      { id: 'sk6', n: 'Limon', c: '#ffe45c', p: 90 }, { id: 'sk7', n: 'Uzaylı', c: '#86e8a9', p: 140 }, { id: 'sk8', n: 'Buz', c: '#a9c4ff', p: 140 }, { id: 'sk9', n: 'Şeker', c: '#ffa8d8', p: 140 },
    ],
    shirt: [
      { id: 'sh_tom', n: 'Domates', c: '#ff5b3a', p: 0 }, { id: 'sh_sky', n: 'Gök', c: '#3d8bff', p: 0 }, { id: 'sh_mint', n: 'Nane', c: '#19c99a', p: 0 },
      { id: 'sh_sun', n: 'Güneş', c: '#ffc61a', p: 0 }, { id: 'sh_white', n: 'Beyaz', c: '#f4f4fb', p: 40 }, { id: 'sh_ink', n: 'Gece', c: '#2a2560', p: 40 },
      { id: 'sh_pink', n: 'Pembe', c: '#ff6fbf', p: 60 }, { id: 'sh_purple', n: 'Mor', c: '#8a5cff', p: 60 },
      { id: 'sh_stripe', n: 'Çizgili', c: '#ffffff', s: '#ff5b3a', p: 150 }, { id: 'sh_star', n: 'Yıldızlı', c: '#2a2560', s: '#ffd23f', p: 220 },
      { id: 'sh_gold', n: 'Altın', c: '#ffcf3a', s: '#fff3b0', p: 600, em: 0.25 },
    ],
    pants: [
      { id: 'pa_ink', n: 'Lacivert', c: '#262b5c', p: 0 }, { id: 'pa_jean', n: 'Kot', c: '#3f66b8', p: 0 }, { id: 'pa_black', n: 'Siyah', c: '#24232b', p: 0 },
      { id: 'pa_khaki', n: 'Haki', c: '#a8895a', p: 30 }, { id: 'pa_white', n: 'Beyaz', c: '#e9e9f2', p: 40 }, { id: 'pa_red', n: 'Kırmızı', c: '#d63a2a', p: 60 },
      { id: 'pa_mint', n: 'Nane', c: '#14a885', p: 60 }, { id: 'pa_pink', n: 'Pembe', c: '#ff7ac6', p: 80 },
    ],
    hat: [
      { id: 'h_none', n: 'Yok', p: 0 }, { id: 'h_cap', n: 'Kep', p: 0 }, { id: 'h_beanie', n: 'Bere', p: 70 }, { id: 'h_phones', n: 'Kulaklık', p: 150 },
      { id: 'h_horns', n: 'Boynuz', p: 180 }, { id: 'h_chef', n: 'Aşçı', p: 160 }, { id: 'h_ears', n: 'Tavşan', p: 220 }, { id: 'h_top', n: 'Silindir', p: 260 },
      { id: 'h_prop', n: 'Pervane', p: 320 }, { id: 'h_crown', n: 'Taç', p: 650 }, { id: 'h_halo', n: 'Hale', p: 900 },
    ],
    face: [
      { id: 'f_smile', n: 'Gülen', p: 0 }, { id: 'f_grin', n: 'Sırıtan', p: 0 }, { id: 'f_wow', n: 'Şaşkın', p: 60 }, { id: 'f_sleepy', n: 'Uykulu', p: 60 },
      { id: 'f_angry', n: 'Kararlı', p: 90 }, { id: 'f_blush', n: 'Utangaç', p: 110 }, { id: 'f_cool', n: 'Havalı', p: 200 }, { id: 'f_robot', n: 'Robot', p: 300 },
    ],
    back: [
      { id: 'b_none', n: 'Yok', p: 0 }, { id: 'b_bag', n: 'Çanta', p: 120 }, { id: 'b_cape', n: 'Pelerin', p: 280 },
      { id: 'b_jet', n: 'Jet çanta', p: 420 }, { id: 'b_wings', n: 'Kanat', p: 700 },
    ],
    trail: [
      { id: 't_none', n: 'Yok', p: 0 }, { id: 't_dust', n: 'Toz', p: 60, c: ['#ffffff', '#e7e3ff'] }, { id: 't_mint', n: 'Nane', p: 150, c: ['#19d3a2', '#a7f5df'] },
      { id: 't_fire', n: 'Ateş', p: 260, c: ['#ffd23f', '#ff7a1a', '#ff3b1f'] }, { id: 't_star', n: 'Yıldız', p: 380, c: ['#ffe45c', '#ffffff', '#7fd8ff'] },
      { id: 't_rainbow', n: 'Gökkuşağı', p: 600, c: ['#ff5b3a', '#ffd23f', '#19d3a2', '#3d8bff', '#8a5cff'] },
    ],
    // pets follow you everywhere; fly: hovers instead of hopping
    pet: [
      { id: 'p_none', n: 'Yok', p: 0 }, { id: 'p_chick', n: 'Civciv', p: 180 }, { id: 'p_cat', n: 'Kedi', p: 260 }, { id: 'p_dog', n: 'Köpek', p: 260 },
      { id: 'p_bunny', n: 'Tavşan', p: 320 }, { id: 'p_penguin', n: 'Penguen', p: 380 }, { id: 'p_robot', n: 'Robot', p: 500, fly: 1 },
      { id: 'p_ghost', n: 'Hayalet', p: 650, fly: 1 }, { id: 'p_dragon', n: 'Ejder', p: 950, fly: 1 },
    ],
  });
  AV.SLOTS = [['shirt', 'Tişört'], ['pants', 'Pantolon'], ['skin', 'Ten'], ['hat', 'Şapka'], ['face', 'Yüz'], ['back', 'Sırt'], ['trail', 'İz'], ['pet', 'Evcil']];
  AV.get = (slot, id) => AV[slot].find((x) => x.id === id) || AV[slot][0];
  AV.free = (slot, id) => AV.get(slot, id).p === 0;

  const INK = '#1d1a40', WHITE = '#ffffff';

  // ---------------------------------------------------------------- drawing
  // b: { x, y, z, yaw, move (0..1), phase, airT, onGround, vy, land, t, emote }
  AV.draw = function (dyn, b, look, scale) {
    const sk = AV.get('skin', look.skin).c, shI = AV.get('shirt', look.shirt), pa = AV.get('pants', look.pants).c;
    const sh = shI.c, shEm = shI.em || 0;
    const s = scale || 1;
    const t = b.t || 0;
    const air = !b.onGround && b.airT > 0.06;
    const mv = b.move || 0;
    const sw = Math.sin(b.phase || 0) * 0.85 * mv;
    const bob = b.onGround ? Math.abs(Math.cos(b.phase || 0)) * 0.07 * mv : 0;
    const breathe = Math.sin(t * 2.2) * 0.02 * (1 - mv);
    const squash = (b.land || 0) * 0.12;
    let root = T.yaw(b.yaw, b.x, b.y + bob - squash * 0.5, b.z);
    if (s !== 1) root = scaleT(root, s);

    // rx(+a) swings a hanging limb forward (-z); rz spread: negative opens a hanging left arm, positive opens a raised one
    let legL = sw, legR = -sw, armL = -sw * 0.9, armR = sw * 0.9, armSpreadL = -0.08, armSpreadR = 0.08;
    if (air) {
      const up = b.vy > 0;
      legL = up ? -0.55 : 0.35; legR = up ? 0.35 : -0.25;
      armL = up ? 2.5 : 2.1; armR = up ? 2.3 : 2.2;
      armSpreadL = 0.3 + Math.sin(t * 18) * (up ? 0 : 0.14); armSpreadR = -armSpreadL;
    }
    if (b.emote === 'win') {
      armL = 2.8 + Math.sin(t * 9) * 0.25; armR = 2.8 - Math.sin(t * 9) * 0.25; armSpreadL = 0.45; armSpreadR = -0.45;
    } else if (b.emote === 'wave') {
      armR = 2.7 + Math.sin(t * 8) * 0.35; armSpreadR = -0.5;
    }
    // legs (pivot at hips)
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, a = i ? legR : legL;
      const L = T.mul(T.at(root, side * 0.2, 0.66, 0), T.rx(a));
      dyn.box(T.at(L, 0, -0.28, 0), 0.17, 0.28, 0.19, pa);
      dyn.box(T.at(L, 0, -0.6, -0.04), 0.19, 0.07, 0.24, INK);
    }
    // torso
    const tor = T.at(root, 0, 1.03 + breathe, 0);
    const lean = air ? 0 : mv * 0.08;
    const TT = T.mul(tor, T.rx(-lean));
    dyn.box(TT, 0.42, 0.38, 0.24, sh, shEm);
    if (shI.s) {
      if (shI.id === 'sh_stripe') { dyn.box(T.at(TT, 0, 0.12, 0), 0.425, 0.07, 0.245, shI.s); dyn.box(T.at(TT, 0, -0.12, 0), 0.425, 0.07, 0.245, shI.s); }
      else if (shI.id === 'sh_star') { dyn.box(T.mul(T.at(TT, 0, 0.02, -0.25), T.rz(0.78)), 0.12, 0.12, 0.02, shI.s, 0.4); }
      else dyn.box(T.at(TT, 0, 0.0, -0.245), 0.2, 0.2, 0.02, shI.s, 0.5);
    }
    dyn.box(T.at(TT, 0, -0.34, 0), 0.43, 0.05, 0.25, pa);
    // arms (pivot at shoulders)
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, a = i ? armR : armL, spread = i ? armSpreadR : armSpreadL;
      const A = T.mul(T.mul(T.at(TT, side * 0.57, 0.3, 0), T.rz(spread)), T.rx(a));
      dyn.box(T.at(A, 0, -0.15, 0), 0.15, 0.17, 0.16, sh, shEm);
      dyn.box(T.at(A, 0, -0.48, 0), 0.13, 0.17, 0.14, sk);
    }
    // back item
    drawBack(dyn, TT, look.back, b, t, air);
    // head
    const tilt = air ? -0.08 : Math.sin(t * 1.7) * 0.03 * (1 - mv);
    const H = T.mul(T.at(TT, 0, 0.83 + squash * 0.3, 0), T.rx(tilt));
    dyn.box(H, 0.44, 0.42, 0.42, sk);
    drawFace(dyn, H, look.face, t, b);
    drawHat(dyn, H, look.hat, t);
    return root;
  };

  function scaleT(Tm, s) { return [Tm[0] * s, Tm[1] * s, Tm[2] * s, Tm[3] * s, Tm[4] * s, Tm[5] * s, Tm[6] * s, Tm[7] * s, Tm[8] * s, Tm[9], Tm[10], Tm[11]]; }

  function drawFace(dyn, H, id, t, b) {
    const z = -0.425;
    const blink = (Math.sin(t * 1.3 + (b.seed || 0)) > 0.985) ? 0.25 : 1;
    const eye = (x, y, hx, hy) => dyn.box(T.at(H, x, y, z), hx, hy * blink, 0.015, INK);
    switch (id) {
      case 'f_grin':
        eye(-0.16, 0.06, 0.06, 0.09); eye(0.16, 0.06, 0.06, 0.09);
        dyn.box(T.at(H, 0, -0.17, z), 0.2, 0.07, 0.015, INK);
        dyn.box(T.at(H, 0, -0.15, z - 0.006), 0.16, 0.035, 0.012, WHITE);
        break;
      case 'f_wow':
        eye(-0.17, 0.07, 0.075, 0.11); eye(0.17, 0.07, 0.075, 0.11);
        dyn.box(T.at(H, 0, -0.2, z), 0.07, 0.08, 0.015, INK);
        break;
      case 'f_sleepy':
        dyn.box(T.at(H, -0.16, 0.03, z), 0.08, 0.022, 0.015, INK); dyn.box(T.at(H, 0.16, 0.03, z), 0.08, 0.022, 0.015, INK);
        dyn.box(T.at(H, 0.04, -0.18, z), 0.06, 0.03, 0.015, INK);
        break;
      case 'f_angry':
        eye(-0.16, 0.02, 0.06, 0.08); eye(0.16, 0.02, 0.06, 0.08);
        dyn.box(T.mul(T.at(H, -0.17, 0.17, z), T.rz(-0.35)), 0.1, 0.025, 0.015, INK);
        dyn.box(T.mul(T.at(H, 0.17, 0.17, z), T.rz(0.35)), 0.1, 0.025, 0.015, INK);
        dyn.box(T.at(H, 0, -0.18, z), 0.12, 0.025, 0.015, INK);
        break;
      case 'f_blush':
        eye(-0.16, 0.05, 0.055, 0.085); eye(0.16, 0.05, 0.055, 0.085);
        dyn.box(T.at(H, -0.27, -0.09, z), 0.07, 0.035, 0.012, '#ff8fb0');
        dyn.box(T.at(H, 0.27, -0.09, z), 0.07, 0.035, 0.012, '#ff8fb0');
        dyn.box(T.at(H, 0, -0.17, z), 0.06, 0.025, 0.015, INK);
        break;
      case 'f_cool':
        dyn.box(T.at(H, 0, 0.06, z - 0.01), 0.38, 0.03, 0.02, INK);
        dyn.box(T.at(H, -0.17, 0.01, z - 0.01), 0.13, 0.08, 0.02, INK);
        dyn.box(T.at(H, 0.17, 0.01, z - 0.01), 0.13, 0.08, 0.02, INK);
        dyn.box(T.at(H, -0.21, 0.04, z - 0.025), 0.035, 0.025, 0.01, '#7fd8ff', 0.6);
        dyn.box(T.at(H, 0.13, 0.04, z - 0.025), 0.035, 0.025, 0.01, '#7fd8ff', 0.6);
        dyn.box(T.mul(T.at(H, 0.05, -0.18, z), T.rz(0.15)), 0.12, 0.025, 0.015, INK);
        break;
      case 'f_robot':
        dyn.box(T.at(H, 0, 0.04, z - 0.01), 0.34, 0.09, 0.02, INK);
        dyn.box(T.at(H, ((t * 0.9) % 1) * 0.5 - 0.25, 0.04, z - 0.025), 0.07, 0.05, 0.01, '#ff3b3b', 1);
        for (let i = -1; i <= 1; i++) dyn.box(T.at(H, i * 0.1, -0.19, z), 0.035, 0.05, 0.015, INK);
        break;
      default: // f_smile
        eye(-0.16, 0.05, 0.055, 0.09); eye(0.16, 0.05, 0.055, 0.09);
        dyn.box(T.at(H, 0, -0.19, z), 0.09, 0.028, 0.015, INK);
        dyn.box(T.at(H, -0.11, -0.155, z), 0.03, 0.035, 0.015, INK);
        dyn.box(T.at(H, 0.11, -0.155, z), 0.03, 0.035, 0.015, INK);
    }
  }

  function drawHat(dyn, H, id, t) {
    const top = 0.42;
    switch (id) {
      case 'h_cap':
        dyn.box(T.at(H, 0, top + 0.06, 0.02), 0.46, 0.1, 0.44, '#3d8bff');
        dyn.box(T.at(H, 0, top - 0.01, -0.56), 0.4, 0.03, 0.16, '#2a64d6');
        dyn.box(T.at(H, 0, top + 0.17, 0.02), 0.07, 0.03, 0.07, '#ffd23f');
        break;
      case 'h_beanie':
        dyn.box(T.at(H, 0, top + 0.08, 0), 0.47, 0.14, 0.45, '#ff5b3a');
        dyn.box(T.at(H, 0, top - 0.04, 0), 0.475, 0.05, 0.455, '#ffd7c9');
        dyn.box(T.at(H, 0, top + 0.3, 0), 0.11, 0.09, 0.11, '#ffd7c9');
        break;
      case 'h_phones':
        dyn.box(T.at(H, 0, top + 0.06, 0), 0.5, 0.05, 0.09, INK);
        dyn.box(T.at(H, -0.5, 0, 0), 0.07, 0.17, 0.17, '#ff5b3a'); dyn.box(T.at(H, 0.5, 0, 0), 0.07, 0.17, 0.17, '#ff5b3a');
        dyn.box(T.at(H, -0.47, top - 0.1, 0), 0.04, 0.16, 0.06, INK); dyn.box(T.at(H, 0.47, top - 0.1, 0), 0.04, 0.16, 0.06, INK);
        break;
      case 'h_horns':
        for (let i = -1; i <= 1; i += 2) {
          const B = T.mul(T.at(H, i * 0.38, top - 0.02, 0), T.rz(-i * 0.55));
          dyn.box(T.at(B, 0, 0.14, 0), 0.08, 0.15, 0.08, '#f3ead2');
          dyn.box(T.at(B, i * -0.03, 0.34, 0), 0.05, 0.08, 0.05, '#f3ead2');
        }
        break;
      case 'h_chef':
        dyn.box(T.at(H, 0, top + 0.06, 0), 0.4, 0.08, 0.4, WHITE);
        dyn.box(T.at(H, 0, top + 0.34, 0), 0.47, 0.22, 0.47, WHITE);
        break;
      case 'h_ears':
        for (let i = -1; i <= 1; i += 2) {
          const B = T.mul(T.at(H, i * 0.2, top + 0.02, 0), T.rz(-i * (0.12 + Math.sin(t * 3 + i) * 0.06)));
          dyn.box(T.at(B, 0, 0.34, 0), 0.1, 0.34, 0.06, WHITE);
          dyn.box(T.at(B, 0, 0.34, -0.065), 0.05, 0.27, 0.01, '#ff9ccc');
        }
        break;
      case 'h_top':
        dyn.box(T.at(H, 0, top + 0.03, 0), 0.6, 0.03, 0.58, INK);
        dyn.box(T.at(H, 0, top + 0.38, 0), 0.36, 0.33, 0.36, INK);
        dyn.box(T.at(H, 0, top + 0.13, 0), 0.37, 0.06, 0.37, '#ff5b3a');
        break;
      case 'h_prop': {
        dyn.box(T.at(H, 0, top + 0.06, 0), 0.46, 0.1, 0.44, '#ffd23f');
        dyn.box(T.at(H, 0.0, top + 0.06, 0), 0.47, 0.1, 0.08, '#ff5b3a');
        dyn.box(T.at(H, 0, top + 0.24, 0), 0.03, 0.1, 0.03, INK);
        const P = T.mul(T.at(H, 0, top + 0.35, 0), T.yaw(t * 16));
        dyn.box(P, 0.5, 0.02, 0.07, '#19d3a2'); dyn.box(T.mul(P, T.yaw(Math.PI / 2)), 0.5, 0.02, 0.07, '#3d8bff');
        break;
      }
      case 'h_crown':
        dyn.box(T.at(H, 0, top + 0.08, -0.4), 0.44, 0.1, 0.04, '#ffcf3a', 0.35); dyn.box(T.at(H, 0, top + 0.08, 0.4), 0.44, 0.1, 0.04, '#ffcf3a', 0.35);
        dyn.box(T.at(H, -0.4, top + 0.08, 0), 0.04, 0.1, 0.44, '#ffcf3a', 0.35); dyn.box(T.at(H, 0.4, top + 0.08, 0), 0.04, 0.1, 0.44, '#ffcf3a', 0.35);
        for (let i = -1; i <= 1; i++) {
          dyn.box(T.at(H, i * 0.3, top + 0.25, -0.4), 0.06, 0.08, 0.04, '#ffcf3a', 0.35);
          dyn.box(T.at(H, i * 0.3, top + 0.25, 0.4), 0.06, 0.08, 0.04, '#ffcf3a', 0.35);
        }
        dyn.box(T.at(H, 0, top + 0.08, -0.445), 0.07, 0.05, 0.01, '#ff3b5c', 0.7);
        break;
      case 'h_halo': {
        const y = top + 0.4 + Math.sin(t * 2.5) * 0.05;
        dyn.box(T.at(H, 0, y, -0.32), 0.34, 0.035, 0.05, '#fff2a0', 1); dyn.box(T.at(H, 0, y, 0.32), 0.34, 0.035, 0.05, '#fff2a0', 1);
        dyn.box(T.at(H, -0.32, y, 0), 0.05, 0.035, 0.34, '#fff2a0', 1); dyn.box(T.at(H, 0.32, y, 0), 0.05, 0.035, 0.34, '#fff2a0', 1);
        break;
      }
      default:
    }
  }

  function drawBack(dyn, TT, id, b, t, air) {
    switch (id) {
      case 'b_bag':
        dyn.box(T.at(TT, 0, 0.0, 0.36), 0.3, 0.3, 0.12, '#ffb02e');
        dyn.box(T.at(TT, 0, -0.1, 0.49), 0.22, 0.12, 0.03, '#e08a12');
        break;
      case 'b_cape': {
        const sway = 0.15 + (b.move || 0) * 0.55 + (air ? 0.3 : 0) + Math.sin(t * 6) * 0.04;
        const C = T.mul(T.at(TT, 0, 0.34, 0.27), T.rx(sway));
        dyn.box(T.at(C, 0, -0.5, 0), 0.4, 0.5, 0.035, '#d6243f');
        dyn.box(T.at(C, 0, -0.5, -0.04), 0.36, 0.46, 0.01, '#ffd23f');
        break;
      }
      case 'b_jet':
        dyn.box(T.at(TT, -0.17, 0.0, 0.38), 0.13, 0.3, 0.13, '#b8c1d9'); dyn.box(T.at(TT, 0.17, 0.0, 0.38), 0.13, 0.3, 0.13, '#b8c1d9');
        dyn.box(T.at(TT, -0.17, 0.32, 0.38), 0.09, 0.05, 0.09, '#ff5b3a'); dyn.box(T.at(TT, 0.17, 0.32, 0.38), 0.09, 0.05, 0.09, '#ff5b3a');
        if (air) {
          const f = 0.12 + Math.random() * 0.1;
          dyn.box(T.at(TT, -0.17, -0.38 - f, 0.38), 0.07, f, 0.07, '#ffb21a', 1); dyn.box(T.at(TT, 0.17, -0.38 - f, 0.38), 0.07, f, 0.07, '#ffb21a', 1);
        }
        break;
      case 'b_wings': {
        const flap = air ? Math.sin(t * 20) * 0.5 : Math.sin(t * 2) * 0.12;
        for (let i = -1; i <= 1; i += 2) {
          const Wg = T.mul(T.at(TT, i * 0.16, 0.12, 0.3), T.yaw(i * (0.55 + flap)));
          dyn.box(T.at(Wg, i * 0.5, 0.05, 0), 0.5, 0.26, 0.03, WHITE, 0.15);
          dyn.box(T.at(Wg, i * 0.62, -0.25, 0), 0.38, 0.1, 0.03, '#dff3ff', 0.15);
        }
        break;
      }
      default:
    }
  }


  // ---------------------------------------------------------------- pets
  // b.petS follows the owner: behind and to the right (or beside, for the home scene). side: { back, right }
  const TAU = Math.PI * 2;
  AV.petStep = function (b, look, dt, side) {
    const id = look && look.pet;
    if (!id || id === 'p_none') { b.petS = null; return; }
    const it = AV.get('pet', id), fly = !!it.fly;
    const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw), bk = side ? side.back : 1.1, rt = side ? side.right : 0.85;
    const tx = b.x + sy * bk + cy * rt, tz = b.z + cy * bk - sy * rt, ty = b.y + (fly ? 1.45 : 0);
    let q = b.petS;
    if (!q || q.id !== id || Math.hypot(q.x - tx, q.z - tz) > 14 || Math.abs(q.y - ty) > 14) q = b.petS = { id, x: tx, y: ty, z: tz, yaw: b.yaw, ph: 0, sp: 0, t: 0, fx: 0 };
    // keep up with a fast owner (the runner), so the pet never drifts back into the camera
    const px = q.x, pz = q.z, k = (fly ? 3.2 : 4.6) + Math.hypot(b.vx || 0, b.vz || 0) * 0.5;
    q.x = U.damp(q.x, tx, k, dt); q.z = U.damp(q.z, tz, k, dt);
    q.y = U.damp(q.y, ty, fly ? 3 : 9, dt);
    const vx = (q.x - px) / Math.max(dt, 1e-4), vz = (q.z - pz) / Math.max(dt, 1e-4);
    q.sp = Math.hypot(vx, vz);
    let want = q.sp > 0.6 ? Math.atan2(-vx, -vz) : b.yaw, d = want - q.yaw;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    q.yaw += d * Math.min(1, dt * (q.sp > 0.6 ? 9 : 3));
    q.ph += dt * (fly ? 3 : 5 + q.sp * 2.4);
    q.t += dt;
    // a little flourish now and then
    q.fx -= dt;
    if (q.fx <= 0) {
      q.fx = 2.5 + Math.random() * 3;
      const fz = -Math.cos(q.yaw) * 0.45, fx = -Math.sin(q.yaw) * 0.45;
      if (id === 'p_dragon') W.burst(q.x + fx, q.y + 0.15, q.z + fz, ['#ffd23f', '#ff7a1a', '#ff3b1f'], 6, 2.2, 0.45, 0.09, 0, 0.4);
      else if (id === 'p_ghost') W.burst(q.x, q.y + 0.1, q.z, ['#ffffff', '#c9d6ff'], 4, 1, 0.8, 0.07, -1, 0.5);
      else if (id === 'p_robot') W.burst(q.x, q.y - 0.25, q.z, ['#59c8ff', '#ffffff'], 3, 0.8, 0.4, 0.06, 2, 0.4);
    }
  };
  const PK = '#1d1a40';
  AV.drawPet = function (dyn, b, look) {
    const q = b.petS;
    if (!q || !look || q.id !== look.pet) return;
    const it = AV.get('pet', q.id), fly = !!it.fly, t = q.t, mv = Math.min(1, q.sp / 3);
    const hop = fly ? Math.sin(t * 2.4) * 0.14 : Math.abs(Math.sin(q.ph)) * 0.26 * mv;
    const P = scaleT(T.yaw(q.yaw, q.x, q.y + hop, q.z), 1.4);
    const eyes = (M, y, z, dx, h) => { dyn.box(T.at(M, -dx, y, z), 0.03, h || 0.04, 0.012, PK); dyn.box(T.at(M, dx, y, z), 0.03, h || 0.04, 0.012, PK); };
    const legs = (c, x, z, h) => { const k = Math.sin(q.ph * 2) * 0.03 * mv; for (const sx of [-1, 1]) for (const sz of [-1, 1]) dyn.box(T.at(P, sx * x, h, sz * z + sx * sz * k), 0.035, h, 0.035, c); };
    switch (q.id) {
      case 'p_chick': {
        dyn.box(T.at(P, 0, 0.22, 0), 0.19, 0.19, 0.19, '#ffd23f');
        dyn.box(T.at(P, 0, 0.43, 0.02), 0.04, 0.04, 0.06, '#ffd23f');
        eyes(P, 0.28, -0.195, 0.08);
        dyn.box(T.at(P, 0, 0.2, -0.23), 0.06, 0.035, 0.05, '#ff9a1f');
        const f = Math.sin(t * (mv > 0.2 ? 16 : 4)) * 0.4;
        for (const sx of [-1, 1]) dyn.box(T.mul(T.at(P, sx * 0.2, 0.25, 0.02), T.rz(sx * (0.3 + f))), 0.02, 0.1, 0.11, '#f5c21b');
        for (const sx of [-1, 1]) dyn.box(T.at(P, sx * 0.08, 0.02, -0.03), 0.04, 0.02, 0.06, '#ff9a1f');
        break;
      }
      case 'p_cat': case 'p_dog': {
        const cat = q.id === 'p_cat', c1 = cat ? '#ffa94d' : '#a0714a', c2 = cat ? '#e0782a' : '#7d5236';
        legs(c2, 0.1, 0.16, 0.07);
        dyn.box(T.at(P, 0, 0.22, 0.02), 0.14, 0.11, 0.25, c1);
        if (cat) { dyn.box(T.at(P, 0, 0.3, 0.06), 0.145, 0.025, 0.04, c2); dyn.box(T.at(P, 0, 0.3, 0.16), 0.145, 0.025, 0.04, c2); }
        const H = T.at(P, 0, 0.4, -0.25);
        dyn.box(H, 0.15, 0.13, 0.13, c1);
        eyes(H, 0.03, -0.132, 0.065);
        if (cat) {
          for (const sx of [-1, 1]) dyn.box(T.mul(T.at(H, sx * 0.09, 0.16, 0), T.rz(sx * -0.2)), 0.045, 0.05, 0.03, c2);
          dyn.box(T.at(H, 0, -0.04, -0.135), 0.03, 0.02, 0.012, '#ff7ac6');
          const sw = Math.sin(t * 3) * 0.3;
          dyn.box(T.mul(T.at(P, 0, 0.3, 0.27), T.mul(T.yaw(sw), T.rx(-0.5))), 0.03, 0.03, 0.17, c2);
        } else {
          dyn.box(T.at(H, 0, -0.05, -0.17), 0.075, 0.055, 0.06, '#f4ead8');
          dyn.box(T.at(H, 0, -0.02, -0.23), 0.035, 0.025, 0.015, PK);
          for (const sx of [-1, 1]) dyn.box(T.mul(T.at(H, sx * 0.165, -0.02, 0.02), T.rz(sx * 0.15)), 0.03, 0.1, 0.06, c2);
          const wag = Math.sin(t * (mv > 0.2 ? 18 : 9)) * 0.7;
          dyn.box(T.mul(T.at(P, 0, 0.32, 0.27), T.mul(T.yaw(wag), T.rx(-0.9))), 0.03, 0.03, 0.12, c1);
        }
        break;
      }
      case 'p_bunny': {
        dyn.box(T.at(P, 0, 0.16, 0.03), 0.15, 0.14, 0.17, '#ffffff');
        dyn.box(T.at(P, 0, 0.2, 0.22), 0.06, 0.06, 0.04, '#f2f2fb');
        const H = T.at(P, 0, 0.38, -0.12);
        dyn.box(H, 0.13, 0.12, 0.12, '#ffffff');
        eyes(H, 0.02, -0.122, 0.06);
        dyn.box(T.at(H, 0, -0.04, -0.125), 0.025, 0.02, 0.01, '#ff7ac6');
        const fl = Math.sin(t * 2.2) * 0.12;
        for (const sx of [-1, 1]) {
          const E = T.mul(T.at(H, sx * 0.06, 0.12, 0.02), T.rx(-0.15 + sx * fl));
          dyn.box(T.at(E, 0, 0.15, 0), 0.035, 0.15, 0.025, '#ffffff');
          dyn.box(T.at(E, 0, 0.15, -0.015), 0.02, 0.12, 0.015, '#ff9ccc');
        }
        break;
      }
      case 'p_penguin': {
        const wd = Math.sin(q.ph) * 0.14 * mv;
        const B = T.mul(T.at(P, 0, 0, 0), T.rz(wd));
        for (const sx of [-1, 1]) dyn.box(T.at(B, sx * 0.08, 0.02, -0.06), 0.06, 0.02, 0.07, '#ff9a1f');
        dyn.box(T.at(B, 0, 0.27, 0), 0.16, 0.25, 0.14, '#24233b');
        dyn.box(T.at(B, 0, 0.22, -0.142), 0.11, 0.18, 0.01, '#ffffff');
        eyes(B, 0.42, -0.142, 0.06);
        dyn.box(T.at(B, 0, 0.36, -0.17), 0.04, 0.025, 0.04, '#ff9a1f');
        for (const sx of [-1, 1]) dyn.box(T.mul(T.at(B, sx * 0.17, 0.3, 0), T.rz(sx * (0.25 + Math.abs(wd)))), 0.02, 0.13, 0.07, '#24233b');
        break;
      }
      case 'p_robot': {
        const R = T.mul(P, T.rx(Math.sin(t * 1.7) * 0.06));
        dyn.box(R, 0.19, 0.17, 0.19, '#c3cbe0');
        dyn.box(T.at(R, 0, 0.03, -0.192), 0.15, 0.055, 0.01, PK);
        const blink = Math.sin(t * 1.3) > 0.97 ? 0.008 : 0.03;
        dyn.box(T.at(R, -0.06, 0.03, -0.2), 0.03, blink, 0.008, '#59c8ff', 1);
        dyn.box(T.at(R, 0.06, 0.03, -0.2), 0.03, blink, 0.008, '#59c8ff', 1);
        dyn.box(T.at(R, 0, 0.23, 0), 0.015, 0.06, 0.015, '#8e9bb5');
        const Pr = T.mul(T.at(R, 0, 0.3, 0), T.yaw(t * 28));
        dyn.box(Pr, 0.26, 0.012, 0.035, '#ff5b3a');
        dyn.box(T.at(R, 0, -0.2, 0), 0.08, 0.03, 0.08, '#59c8ff', 0.8);
        break;
      }
      case 'p_ghost': {
        const G = T.mul(P, T.rz(Math.sin(t * 1.4) * 0.1));
        dyn.box(G, 0.2, 0.22, 0.18, '#f4f6ff', 0.35);
        for (let i = 0; i < 3; i++) dyn.box(T.at(G, -0.13 + i * 0.13, -0.25 - (i % 2) * 0.04 + Math.sin(t * 5 + i) * 0.02, 0), 0.066, 0.05, 0.18, '#f4f6ff', 0.35);
        eyes(G, 0.06, -0.182, 0.075, 0.055);
        dyn.box(T.at(G, 0, -0.06, -0.182), 0.035, 0.035, 0.01, PK);
        break;
      }
      case 'p_dragon': {
        const D = T.mul(P, T.rx(Math.sin(t * 2.4) * 0.08));
        dyn.box(D, 0.15, 0.13, 0.24, '#2fbf71');
        dyn.box(T.at(D, 0, -0.09, -0.02), 0.11, 0.05, 0.2, '#ffd23f');
        const H = T.at(D, 0, 0.12, -0.3);
        dyn.box(H, 0.14, 0.12, 0.13, '#2fbf71');
        dyn.box(T.at(H, 0, -0.04, -0.15), 0.09, 0.06, 0.05, '#27a862');
        eyes(H, 0.04, -0.132, 0.07);
        for (const sx of [-1, 1]) dyn.box(T.mul(T.at(H, sx * 0.08, 0.15, 0.03), T.rx(0.5)), 0.025, 0.06, 0.025, '#fff3b0');
        const fl = Math.sin(t * 9) * 0.55;
        for (const sx of [-1, 1]) {
          const Wg = T.mul(T.at(D, sx * 0.14, 0.1, 0.02), T.rz(sx * (0.35 + fl)));
          dyn.box(T.at(Wg, sx * 0.24, 0, 0), 0.24, 0.015, 0.16, '#7be3a6');
        }
        dyn.box(T.mul(T.at(D, 0, -0.02, 0.32), T.mul(T.yaw(Math.sin(t * 3) * 0.4), T.rx(0.3))), 0.05, 0.05, 0.14, '#2fbf71');
        break;
      }
      default:
    }
  };

  // footstep trail particles
  AV.trailFx = function (b, look, dt) {
    const tr = AV.get('trail', look.trail);
    if (!tr.c || !b.onGround || (b.move || 0) < 0.35) return;
    b._tr = (b._tr || 0) + dt;
    if (b._tr < 0.05) return;
    b._tr = 0;
    W.burst(b.x + (Math.random() - 0.5) * 0.4, b.y + 0.15, b.z + (Math.random() - 0.5) * 0.4, tr.c, 1, 1.2, 0.7, 0.12, -1.5, 0.5);
  };

  // a random look for rivals
  AV.random = function (rng) {
    rng = rng || Math.random;
    const pick = (slot, paid) => { const a = AV[slot].filter((x) => paid || x.p === 0 || rng() < 0.5); return a[Math.floor(rng() * a.length)].id; };
    return { skin: pick('skin', true), shirt: pick('shirt', true), pants: pick('pants', true), hat: rng() < 0.75 ? pick('hat', true) : 'h_none', face: pick('face', true), back: rng() < 0.3 ? pick('back', true) : 'b_none', trail: 't_none', pet: 'p_none' };
  };
  AV.NAMES = ['Pıtır', 'Şimşek', 'Bulut', 'Zıpzıp', 'Kıvılcım', 'Tosun', 'Minnoş', 'Fırtına', 'Pofuduk', 'Roket', 'Limon', 'Paşa', 'Bıdık', 'Yıldız', 'Cesur', 'Tarçın', 'Fıstık', 'Turbo', 'Mavi', 'Duman'];
})();
