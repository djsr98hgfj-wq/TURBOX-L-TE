/* TURBOX LİTE world: Engel Parkuru — an endless obstacle course in stages. Every stage is two or three
   obstacle sections joined by small flags, all built from the stage number, so it is the same each time
   you play. Big flags save your progress; small flags are where you come back after a fall. The course
   runs toward -z through six zones: meadow, ice, desert, volcano, night and space (low gravity). */
(function () {
  'use strict';
  const TB = window.TB, W = TB.W, U = TB.U, T = TB.T;
  const S = () => TB.save;

  const THEMES = {
    grass: {
      name: 'Çayır', env: 'day', plat: ['#ffd23f', '#59c8ff', '#ff7ac6', '#19d3a2', '#ffa94d', '#b197fc'], pad: '#19d3a2', wall: '#e9e5ff', lava: '#ff4a1c',
      isle: ['#62cf5b', '#a0714a', '#8a5d3b'], rest: '#f4f1ff', stair: ['#ffd23f', '#ffa94d'], hurdle: '#ff7a3b', rock: '#8b7d6b',
    },
    ice: {
      name: 'Buz', env: 'ice', plat: ['#ffffff', '#d7f0ff', '#b5e3ff', '#c9d6ff'], pad: '#59c8ff', wall: '#e6f4ff', lava: '#ff4a1c',
      isle: ['#f4fbff', '#9fd3f5', '#7cb8e0'], rest: '#ffffff', stair: ['#d7f0ff', '#b5e3ff'], hurdle: '#3d7bd9', rock: '#8fb3d1',
    },
    desert: {
      name: 'Çöl', env: 'desert', plat: ['#f2c879', '#e6a157', '#d9824a', '#f5d9a0', '#c9a06b'], pad: '#ff7a3b', wall: '#e8c58e', lava: '#ff4a1c',
      isle: ['#f2c879', '#d9824a', '#b8653a'], rest: '#fff3d6', stair: ['#e6b877', '#d9a464'], hurdle: '#c2452d', rock: '#a0522d',
    },
    volcano: {
      name: 'Volkan', env: 'sunset', plat: ['#6b5876', '#7d6680', '#5d4b68', '#8c7186'], pad: '#ffd23f', wall: '#4a3b52', lava: '#ff5a1f',
      isle: ['#5d4b68', '#3d3046', '#ff5a1f'], rest: '#9a8296', stair: ['#6b5876', '#5d4b68'], hurdle: '#ff5a1f', rock: '#2e2433',
    },
    neon: {
      name: 'Gece', env: 'night', plat: ['#3a3180', '#2f2870', '#45399a'], pad: '#ff7ac6', wall: '#251f5c', lava: '#ff2d55', neon: ['#19d3a2', '#ff7ac6', '#59c8ff', '#ffd23f'],
      isle: ['#3a3180', '#251f5c', '#19d3a2'], rest: '#5a4fc0', stair: ['#3a3180', '#2f2870'], hurdle: '#ff7ac6', rock: '#4b3f9e',
    },
    space: {
      name: 'Uzay', env: 'space', grav: 22, plat: ['#b8c0d6', '#a6b1c9', '#c3cbe0', '#9aa5c0'], pad: '#9b6bff', wall: '#5c6680', lava: '#ff2d55', neon: ['#59c8ff', '#b197fc', '#19d3a2', '#ffd23f'],
      isle: ['#c3cbe0', '#7a86a3', '#5c6680'], rest: '#e8ecf8', stair: ['#a6b1c9', '#8e9bb5'], hurdle: '#9b6bff', rock: '#6f7896',
    },
  };
  const ZONES = ['grass', 'ice', 'desert', 'volcano', 'neon', 'space'];
  const zoneOf = (k) => ZONES[Math.floor((k - 1) / 10) % ZONES.length];
  const diffOf = (k) => { let d = U.clamp((k - 1) / 46, 0, 1); if (k % 5 === 0) d *= 0.6; return 0.08 + d * 0.92; };

  const NOOP = () => null;
  const DRY = { box: NOOP, mover: NOOP, spinner: NOOP, laser: NOOP, tile: NOOP, deco: NOOP };
  const REAL = {
    box: (a, b, c, d, e, f, g, o) => W.box(a, b, c, d, e, f, g, o), mover: (m) => W.mover(m), spinner: (s) => W.spinner(s),
    laser: (l) => W.laser(l), tile: (a, b, c, d, e, f, g, o) => W.tile(a, b, c, d, e, f, g, o), deco: (a, b, c, d, e, f, g, em) => W.decoAABB(a, b, c, d, e, f, g, em),
  };
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- section templates: (ctx) -> end pad centre {x, y, z}
  // Every template starts at the 5x5 pad around c.s (top at c.s.y) and builds toward -z. It must draw its random
  // numbers the same way whether it is building (REAL) or only measuring (DRY), so a section never changes shape.
  const TPL = {
    steps(c) {
      const n = 4 + Math.floor(c.r() * 2 + c.d * 3);
      let x = c.s.x, y = c.s.y, zf = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const w = U.lerp(3.0, 1.6, c.d) * (0.9 + c.r() * 0.2);
        const dy = U.clamp((c.r() - 0.35) * U.lerp(1.2, 2.2, c.d), -1.2, 1.4);
        const g = Math.min(dy > 0 ? 3.5 - dy * 0.7 : 3.6, U.lerp(1.3, 3.3, c.d) * (0.85 + c.r() * 0.2)) * c.gs;
        x = U.clamp(x + (c.r() - 0.5) * U.lerp(2, 4.4, c.d), -7, 7);
        y += dy;
        const z = zf - g - w / 2;
        c.P(x, y, z, w, w);
        if (c.r() < 0.45) c.coin(x, y + 1.3, z);
        zf = z - w / 2;
      }
      return { x, y: y + (c.r() < 0.5 ? 0.5 : 0), z: zf - U.lerp(1.3, 2.5, c.d) * c.gs - 2.5 };
    },
    islands(c) {
      // chunky floating islands, grass on top and earth below, joined by jumps; some carry a tree or a rock
      const n = 3 + Math.floor(c.r() * 2 + c.d * 2), isle = c.th.isle;
      let x = c.s.x, y = c.s.y, zf = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const w = U.lerp(4.8, 3.1, c.d) * (0.85 + c.r() * 0.3), dd = U.lerp(4.6, 3.0, c.d) * (0.85 + c.r() * 0.3);
        const dy = U.clamp((c.r() - 0.4) * U.lerp(1.4, 2.4, c.d), -1.5, 1.3);
        const g = Math.min(dy > 0 ? 3.4 - dy * 0.7 : 3.7, U.lerp(1.4, 3.2, c.d) * (0.85 + c.r() * 0.25)) * c.gs;
        x = U.clamp(x + (c.r() - 0.5) * U.lerp(2.5, 5, c.d), -7, 7);
        y += dy;
        const z = zf - g - dd / 2;
        c.E.box(x - w / 2, y - 0.7, z - dd / 2, x + w / 2, y, z + dd / 2, isle[0]);
        c.E.deco(x - w / 2 + 0.3, y - 2.3, z - dd / 2 + 0.3, x + w / 2 - 0.3, y - 0.7, z + dd / 2 - 0.3, isle[1]);
        c.E.deco(x - w / 4, y - 3.5, z - dd / 4, x + w / 4, y - 2.3, z + dd / 4, isle[2], isle[2] === '#ff5a1f' || isle[2] === '#19d3a2' ? 0.8 : 0);
        // a tree on the outer corner of a wide island, out of the way of the jump line
        const side = x > c.s.x ? 1 : -1;
        if (w > 3.4 && c.r() < 0.45) {
          const tx = x + side * (w / 2 - 0.7), tz = z + dd / 2 - 0.7;
          c.E.box(tx - 0.2, y, tz - 0.2, tx + 0.2, y + 1.4, tz + 0.2, '#8a5a35', { noCam: true });
          c.E.deco(tx - 0.75, y + 1.2, tz - 0.75, tx + 0.75, y + 2.4, tz + 0.75, c.th.env === 'space' ? '#b197fc' : c.th.env === 'desert' ? '#5fae4f' : c.th.env === 'ice' ? '#e8f6ff' : '#2fae55');
        }
        if (c.r() < 0.55) c.coin(x, y + 1.3, z);
        zf = z - dd / 2;
      }
      return { x, y, z: zf - U.lerp(1.2, 2.4, c.d) * c.gs - 2.5 };
    },
    beams(c) {
      // narrow balance beams over the void, turning corners, with the odd hop and step
      const w = U.lerp(1.4, 0.8, c.d);
      let x = c.s.x, y = c.s.y, z = c.s.z - 2.5;
      const n = 3 + Math.floor(c.d * 2 + c.r() * 1.5);
      for (let i = 0; i < n; i++) {
        const L = 4.5 + c.r() * 3.5;
        let gap = 0;
        if (i > 0 && c.r() < 0.3 + c.d * 0.45) gap = U.lerp(0.9, 2.1, c.d) * (0.85 + c.r() * 0.3) * c.gs;
        if (i > 0 && c.r() < 0.35) y += c.r() < 0.5 ? -0.5 : 0.5;
        z -= gap;
        const col = c.col();
        const slide = c.d > 0.55 && i > 0 && i < n - 1 && c.r() < 0.35;
        if (slide) {
          // this beam slides from side to side: ride it
          const bx = x, by = y, bz = z - L / 2, A = 1.3, om = TAU / (4 + c.r() * 1.2);
          c.E.mover({ w: w + 0.3, h: 0.5, d: L, col, em: c.th.neon ? 0.35 : 0, path: (t) => [bx + A * Math.sin(om * t), by, bz] });
        } else { c.E.box(x - w / 2, y - 0.5, z - L, x + w / 2, y, z, col); c.edge(x - w / 2, y, z - L, x + w / 2, z); }
        if (c.r() < 0.6) c.coin(x, y + 1.2, z - L / 2);
        z -= L;
        if (i < n - 1 && !slide && c.r() < 0.55) {
          const side = x > 3 ? -1 : x < -3 ? 1 : c.r() < 0.5 ? -1 : 1;
          const nx = x + side * (2 + c.r() * 2.5);
          c.E.box(Math.min(x, nx) - w / 2, y - 0.5, z, Math.max(x, nx) + w / 2, y, z + w, col);
          c.edge(Math.min(x, nx) - w / 2, y, z, Math.max(x, nx) + w / 2, z + w);
          x = nx;
        }
      }
      return { x, y, z: z - U.lerp(0.4, 1.6, c.d) * c.gs - 2.5 };
    },
    lava(c) {
      const w = U.lerp(1.8, 0.95, c.d), y = c.s.y;
      const segs = 3 + Math.floor(c.d * 2 + c.r() * 1.5);
      let x = c.s.x, z = c.s.z - 2.5;
      const z0 = z, way = [[x, z + 0.4]];
      let minx = x, maxx = x;
      for (let i = 0; i < segs; i++) {
        z -= 3 + c.r() * 3;
        way.push([x, z]);
        if (i < segs - 1) {
          const side = x > 3 ? -1 : x < -3 ? 1 : c.r() < 0.5 ? -1 : 1;
          x += side * (2.5 + c.r() * 3);
          way.push([x, z]);
          minx = Math.min(minx, x); maxx = Math.max(maxx, x);
        }
      }
      z -= 1.0;
      way.push([x, z]);
      for (let i = 0; i + 1 < way.length; i++) {
        const a = way[i], b = way[i + 1];
        const ax0 = Math.min(a[0], b[0]) - w / 2, ax1 = Math.max(a[0], b[0]) + w / 2, az0 = Math.min(a[1], b[1]) - w / 2, az1 = Math.max(a[1], b[1]) + w / 2;
        const fwd = a[0] === b[0];
        if (fwd && c.d > 0.5 && az1 - az0 > 4.5 && c.r() < 0.7) {
          const mid = (az0 + az1) / 2, gap = U.lerp(1.0, 2.0, c.d);
          c.E.box(ax0, y - 0.5, az0, ax1, y, mid - gap / 2, c.beam);
          c.E.box(ax0, y - 0.5, mid + gap / 2, ax1, y, az1, c.beam);
        } else c.E.box(ax0, y - 0.5, az0, ax1, y, az1, c.beam);
        if (c.r() < 0.5) c.coin((a[0] + b[0]) / 2, y + 1.2, (a[1] + b[1]) / 2);
      }
      c.E.box(minx - 4, y - 2.2, z - 0.2, maxx + 4, y - 1.4, z0, c.th.lava, { k: 'lava', em: 1 });
      return { x, y, z: z - 2.5 + 0.3 };
    },
    movers(c) {
      const n = 2 + (c.d > 0.45 ? 1 : 0) + (c.r() < 0.3 ? 1 : 0);
      const sz = U.lerp(3.0, 2.2, c.d), A = U.lerp(2.2, 3.5, c.d), P = U.lerp(4.6, 3.1, c.d), om = TAU / P;
      const x0 = c.s.x, y = c.s.y;
      let z = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const cz = z - U.lerp(1.0, 1.7, c.d) * c.gs - sz / 2;
        const ph = c.d < 0.35 ? 0 : (i % 2) * Math.PI * (0.5 + c.r() * 0.4);
        const vert = c.d > 0.6 && c.r() < 0.3;
        c.E.mover({ w: sz, h: 0.7, d: sz, col: c.col(), path: vert ? (t) => [x0, y + 1.1 * Math.sin(om * t + ph), cz] : (t) => [x0 + A * Math.sin(om * t + ph), y, cz] });
        if (c.r() < 0.6) c.coin(x0, y + 1.4, cz);
        z = cz - sz / 2;
      }
      return { x: x0, y, z: z - 1.3 * c.gs - 2.5 };
    },
    blink(c) {
      // platforms that come and go in a wave; they flicker just before they vanish. 'swap' rows take turns.
      const swap = c.d > 0.45 && c.r() < 0.5;
      const per = swap ? U.lerp(3.4, 2.8, c.d) : U.lerp(3.3, 2.6, c.d);
      const n = 4 + Math.floor(c.d * 3), sz = U.lerp(2.8, 2.1, c.d), y = c.s.y;
      let x = c.s.x, z = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const g = U.lerp(0.9, 1.8, c.d) * (0.85 + c.r() * 0.3) * c.gs;
        let px;
        if (swap) px = U.clamp(c.s.x, -6, 6) + (i % 2 ? 1.35 : -1.35);
        else x = px = U.clamp(x + (c.r() - 0.5) * 2.4, -6, 6);
        const cz = z - g - sz / 2;
        const blink = swap ? { per, on: per * 0.7, off: (i % 2) * per * 0.5 } : { per, on: per * 0.64, off: -i * per * 0.22 };
        c.E.mover({ w: sz, h: 0.6, d: sz, col: i % 2 ? '#59c8ff' : '#ff7ac6', em: 0.3, blink, path: () => [px, y, cz] });
        if (c.r() < 0.5) c.coin(px, y + 1.3, cz);
        z = cz - sz / 2;
      }
      return { x: swap ? U.clamp(c.s.x, -6, 6) : x, y, z: z - U.lerp(0.9, 1.6, c.d) * c.gs - 2.5 };
    },
    pads(c) {
      const x = c.s.x, y = c.s.y;
      let z = c.s.z - 2.5;
      const n = c.d > 0.55 ? 2 : 1;
      let top = y;
      for (let i = 0; i < n; i++) {
        c.P(x, top, z - 1.5, 4, 3);
        const pz = z - 3;
        c.E.box(x - 1.3, top - 1, pz - 2.6, x + 1.3, top + 0.25, pz, '#19d3a2', { k: 'pad', v: 21, em: 0.35 });
        const hw = U.lerp(4.2, 5.4, c.d);
        c.E.box(x - 4, top - 6, pz - 2.6 - 4, x + 4, top + hw, pz - 2.6, c.th.wall);
        c.coin(x, top + hw + 1.3, pz - 4.6);
        top += hw;
        z = pz - 6.6;
      }
      return { x, y: top, z: z - 1.4 - 2.5 };
    },
    boost(c) {
      // an orange launch pad throws you over a wide gap: fly through the hoop and pick up the coins on the way
      const n = c.d > 0.5 ? 2 : 1;
      let x = c.s.x, y = c.s.y, z = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        c.P(x, y, z - 1.25, 3.4, 2.5);
        z -= 2.5;
        const pv = U.lerp(14, 15.5, c.d), push = U.lerp(11.5, 13.5, c.d);
        c.E.box(x - 1.5, y - 0.6, z - 2.4, x + 1.5, y + 0.25, z, '#ffb020', { k: 'pad', v: pv, push: [0, -push], em: 0.4 });
        for (let j = 0; j < 2; j++) {
          const az = z - 0.7 - j * 1.0;
          c.E.deco(x - 0.75, y + 0.25, az - 0.12, x - 0.05, y + 0.28, az + 0.12, '#ffffff', 0.7);
          c.E.deco(x + 0.05, y + 0.25, az - 0.12, x + 0.75, y + 0.28, az + 0.12, '#ffffff', 0.7);
          c.E.deco(x - 0.12, y + 0.25, az - 0.5, x + 0.12, y + 0.28, az - 0.1, '#ffffff', 0.7);
        }
        const dh = U.clamp((c.r() - 0.35) * 3, -1.5, 2);
        // the pad fires as soon as you touch its near edge; work out where that flight comes down
        const y0 = y + 0.25, z0 = z + 0.2, g = c.g;
        const Tf = (pv + Math.sqrt(pv * pv - 2 * g * (dh - 0.25))) / g;
        const zl = z0 - push * Tf;
        const zn = zl + 3.6, zfar = zl - 4.4;
        // a hoop at the top of the arc and coins along it
        const th = pv / g, hy = y0 + pv * th - 0.5 * g * th * th + 1.1, hz = z0 - push * th;
        c.E.deco(x - 2.1, hy - 2.1, hz - 0.15, x - 1.7, hy + 2.1, hz + 0.15, '#ffd23f', 0.6);
        c.E.deco(x + 1.7, hy - 2.1, hz - 0.15, x + 2.1, hy + 2.1, hz + 0.15, '#ffd23f', 0.6);
        c.E.deco(x - 2.1, hy + 1.7, hz - 0.15, x + 2.1, hy + 2.1, hz + 0.15, '#ffd23f', 0.6);
        c.E.deco(x - 2.1, hy - 2.1, hz - 0.15, x + 2.1, hy - 1.7, hz + 0.15, '#ffd23f', 0.6);
        for (const f of [0.28, 0.5, 0.72]) { const t = Tf * f; c.coin(x, y0 + pv * t - 0.5 * g * t * t + 1.1, z0 - push * t, f === 0.5 && i === n - 1); }
        y += dh;
        c.P(x, y, (zn + zfar) / 2, 5, zn - zfar);
        z = zfar;
      }
      return { x, y, z: z - U.lerp(0.4, 1.2, c.d) - 2.5 };
    },
    tiles(c) {
      const rows = 5 + Math.floor(c.d * 4), cols = 3, ts = 1.9, gap = 0.25, y = c.s.y;
      const delay = U.lerp(0.7, 0.36, c.d);
      const x0 = c.s.x - ((cols - 1) * (ts + gap)) / 2;
      const z0 = c.s.z - 2.5 - 0.6;
      let pc = 1;
      for (let r = 0; r < rows; r++) {
        pc = U.clamp(pc + Math.floor(c.r() * 3) - 1, 0, cols - 1);
        for (let k = 0; k < cols; k++) {
          if (k !== pc && c.r() < c.d * 0.55) continue;
          const tx = x0 + k * (ts + gap), tz = z0 - r * (ts + gap) - ts / 2;
          c.E.tile(tx - ts / 2, y - 0.45, tz - ts / 2, tx + ts / 2, y, tz + ts / 2, c.col(), { delay, back: 2.6 });
          if (k === pc && r % 2 === 1 && c.r() < 0.5) c.coin(tx, y + 1.2, tz);
        }
      }
      return { x: c.s.x, y, z: z0 - rows * (ts + gap) - 0.9 - 2.5 };
    },
    hurdles(c) {
      // a long run with walls to jump, holes to clear and low red bars sliding back and forth
      const wv = 4, x = c.s.x;
      let y = c.s.y, z = c.s.z - 2.5;
      const n = 4 + Math.floor(c.d * 3);
      c.P(x, y, z - 1.1, wv, 2.2);
      z -= 2.2;
      for (let i = 0; i < n; i++) {
        const q = c.r();
        const kind = i === 0 || q < 0.45 ? 'wall' : c.d > 0.35 && q > 0.78 ? 'bar' : 'hole';
        if (kind === 'wall') {
          const L = 4 + c.r() * 1.5, hh = U.lerp(0.95, 1.35, c.d) + c.r() * 0.15, zw = z - L / 2;
          c.P(x, y, zw, wv, L);
          c.E.box(x - wv / 2, y, zw - 0.35, x + wv / 2, y + hh, zw + 0.35, c.th.hurdle);
          c.E.deco(x - wv / 2 + 0.3, y + hh * 0.45, zw + 0.35, x + wv / 2 - 0.3, y + hh * 0.7, zw + 0.37, '#ffffff', 0.3);
          if (c.r() < 0.6) c.coin(x, y + hh + 1.4, zw);
          z -= L;
        } else if (kind === 'bar') {
          const L = 5.5, zc = z - L / 2, ph = c.r() * TAU, om = TAU / U.lerp(2.6, 2.0, c.d);
          c.P(x, y, zc, wv, L);
          c.E.mover({ w: wv - 0.1, h: 0.55, d: 0.45, col: '#ff2d55', em: 0.35, k: 'kill', path: (t) => [x, y + 0.72, zc + 1.2 * Math.sin(om * t + ph)] });
          z -= L;
        } else {
          const gap = U.lerp(1.4, 2.6, c.d) * (0.9 + c.r() * 0.2) * c.gs;
          c.coin(x, y + 2.3, z - gap / 2);
          z -= gap;
          const L = 3 + c.r() * 1.5;
          if (c.d > 0.5 && c.r() < 0.35) y += 0.5;
          c.P(x, y, z - L / 2, wv, L);
          z -= L;
        }
      }
      return { x, y, z: z - 0.01 - 2.5 };
    },
    spinner(c) {
      const R = 4.8, y = c.s.y, x = c.s.x, cz = c.s.z - 2.5 - 1.2 - R;
      c.P(x, y, cz, R * 2, R * 2);
      c.E.box(x - 0.6, y, cz - 0.6, x + 0.6, y + 1.5, cz + 0.6, '#2b2560');
      const arms = c.d < 0.3 ? 1 : c.d < 0.75 ? 2 : 3;
      c.E.spinner({ x, y: y + 0.55, z: cz, len: R - 0.25, th: 0.24, hy: 0.27, w: (c.r() < 0.5 ? -1 : 1) * U.lerp(1.3, 2.3, c.d), a0: c.r() * 6, arms, col: '#ff2d55', hub: 0.6 });
      c.coin(x - 3.2, y + 1.2, cz - 3.2); c.coin(x + 3.2, y + 1.2, cz + 3.2);
      if (c.d > 0.3) c.coin(x, y + 2.6, cz, true);
      return { x, y, z: cz - R - 1.3 - 2.5 };
    },
    pillars(c) {
      const n = 5 + Math.floor(c.d * 2);
      let x = c.s.x, y = c.s.y, zf = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const w = U.lerp(2.2, 1.45, c.d) * (0.9 + c.r() * 0.2);
        const dy = 0.3 + c.r() * U.lerp(0.5, 1.0, c.d);
        const g = Math.min(3.5 - dy * 0.7, U.lerp(1.4, 2.8, c.d) * (0.85 + c.r() * 0.25)) * c.gs;
        y += dy;
        x = U.clamp(x + (c.r() - 0.5) * 3, -6, 6);
        const z = zf - g - w / 2;
        c.E.box(x - w / 2, y - 14, z - w / 2, x + w / 2, y, z + w / 2, c.col());
        if (c.r() < 0.4) c.coin(x, y + 1.3, z);
        zf = z - w / 2;
      }
      return { x, y, z: zf - 1.5 * c.gs - 2.5 };
    },
    conv(c) {
      const segs = 3 + (c.d > 0.5 ? 1 : 0), wv = 2.8, sp = U.lerp(2.2, 4.4, c.d), x = c.s.x, y = c.s.y;
      let z = c.s.z - 2.5;
      for (let i = 0; i < segs; i++) {
        const L = 4.5 + c.r() * 1.5;
        const back = c.r() < 0.3;
        const vx = back ? 0 : (i % 2 ? 1 : -1) * sp, vz = back ? sp * 0.75 : 0;
        c.E.box(x - wv / 2, y - 0.8, z - L, x + wv / 2, y, z, '#3b3f5c', { k: 'conv', vx, vz });
        // chevrons painted on the belt show the push direction
        for (let j = 0; j < 3; j++) {
          const cz = z - L * (j + 0.5) / 3;
          if (back) {
            c.E.deco(x - 0.7, y, cz - 0.08, x - 0.1, y + 0.03, cz + 0.08, '#ffd23f', 0.6);
            c.E.deco(x + 0.1, y, cz - 0.08, x + 0.7, y + 0.03, cz + 0.08, '#ffd23f', 0.6);
            c.E.deco(x - 0.15, y, cz + 0.05, x + 0.15, y + 0.03, cz + 0.35, '#ffd23f', 0.6);
          } else {
            const s = Math.sign(vx);
            c.E.deco(x - 0.8, y, cz - 0.09, x + 0.5, y + 0.03, cz + 0.09, '#ffd23f', 0.6);
            c.E.deco(x + s * 0.5 - 0.15, y, cz - 0.4, x + s * 0.5 + 0.15, y + 0.03, cz + 0.4, '#ffd23f', 0.6);
          }
        }
        if (c.r() < 0.5) c.coin(x, y + 1.2, z - L / 2);
        z -= L;
      }
      return { x, y, z: z - 1.3 - 2.5 };
    },
    sweep(c) {
      // a wide deck crossed by red sweepers sliding side to side: slip through behind one, or hop the low bars
      const wv = 7.5, x = U.clamp(c.s.x, -5, 5), y = c.s.y, z0 = c.s.z - 2.5;
      const n = 3 + Math.floor(c.d * 2), lane = U.lerp(3.6, 3.0, c.d), L = n * lane + 2;
      c.P(x, y, z0 - L / 2, wv, L);
      for (let i = 0; i < n; i++) {
        const zc = z0 - 1 - lane * i - lane / 2;
        const per = U.lerp(3.4, 2.3, c.d) * (0.85 + c.r() * 0.3), ph = c.r() * TAU, om = TAU / per;
        if (c.d > 0.5 && c.r() < 0.35) {
          c.E.mover({ w: wv - 0.2, h: 0.55, d: 0.5, col: '#ff2d55', em: 0.35, k: 'kill', path: (t) => [x, y + 0.7, zc + 0.9 * Math.sin(om * t + ph)] });
        } else {
          const bw = U.lerp(1.6, 2.3, c.d), A = (wv - bw) / 2 - 0.1;
          c.E.mover({ w: bw, h: 1.5, d: 0.9, col: '#ff2d55', em: 0.35, k: 'kill', path: (t) => [x + A * Math.sin(om * t + ph), y + 1.6, zc] });
        }
        c.E.deco(x - wv / 2, y, zc - lane / 2 - 0.06, x + wv / 2, y + 0.02, zc - lane / 2 + 0.06, '#ffffff', 0.25);
        if (c.r() < 0.5) c.coin(x + (c.r() - 0.5) * 4, y + 1.2, zc - lane / 2);
      }
      return { x, y, z: z0 - L - 2.5 };
    },
    lasers(c) {
      const L = 16 + c.d * 8, wv = 4, x = c.s.x, y = c.s.y, z0 = c.s.z - 2.5, tall = c.g < 30 ? 4.4 : 3.0;
      c.P(x, y, z0 - L / 2, wv, L);
      const n = 3 + Math.floor(c.d * 2);
      for (let i = 0; i < n; i++) {
        const zg = z0 - ((i + 1) * L) / (n + 1);
        c.E.box(x - wv / 2 - 0.6, y, zg - 0.3, x - wv / 2, y + tall + 0.2, zg + 0.3, '#2b2560');
        c.E.box(x + wv / 2, y, zg - 0.3, x + wv / 2 + 0.6, y + tall + 0.2, zg + 0.3, '#2b2560');
        const low = c.d > 0.45 && c.r() < 0.4;
        const period = U.lerp(3.1, 2.5, c.d);
        c.E.laser({ x0: x - wv / 2, x1: x + wv / 2, z0: zg - 0.1, z1: zg + 0.1, y0: low ? y + 0.2 : y + 0.05, y1: low ? y + 0.7 : y + tall, period, onFor: low ? period * 0.6 : U.lerp(1.0, 1.35, c.d), offset: i * 0.8 + c.r() });
        if (i < n - 1 && c.r() < 0.6) c.coin(x, y + 1.2, zg - L / (n + 1) / 2);
      }
      return { x, y, z: z0 - L - 2.5 };
    },
    press(c) {
      // hydraulic presses slam down onto a corridor: wait in the gaps, run under when they lift
      const wv = 3.6, x = c.s.x, y = c.s.y, z0 = c.s.z - 2.5;
      const n = 2 + Math.floor(c.d * 2 + c.r() * 0.8), gapL = U.lerp(3.4, 2.6, c.d), pd = 2.2, H = 2.6;
      const L = n * pd + (n + 1) * gapL;
      c.P(x, y, z0 - L / 2, wv, L, '#5b6078');
      const per = U.lerp(3.0, 2.3, c.d), upB = y + 3.7, dnB = y + 0.12;
      for (let i = 0; i < n; i++) {
        const zc = z0 - gapL * (i + 1) - pd * i - pd / 2, off = c.r() * per;
        c.E.mover({
          w: wv - 0.1, h: H, d: pd, col: '#ff2d55', em: 0.2, k: 'kill', why: 'press',
          path: (t) => {
            const u = ((((t + off) % per) + per) % per) / per;
            let b;
            if (u < 0.1) b = upB + (dnB - upB) * (u / 0.1) * (u / 0.1);
            else if (u < 0.3) b = dnB;
            else if (u < 0.55) b = dnB + ((upB - dnB) * (u - 0.3)) / 0.25;
            else b = upB;
            return [x, b + H, zc];
          },
        });
        // the frame it hangs from, and yellow warning paint underneath
        c.E.box(x - wv / 2 - 0.5, y, zc - 0.4, x - wv / 2, y + 7, zc + 0.4, '#4a4f6a', { noCam: true });
        c.E.box(x + wv / 2, y, zc - 0.4, x + wv / 2 + 0.5, y + 7, zc + 0.4, '#4a4f6a', { noCam: true });
        c.E.deco(x - wv / 2 + 0.15, y, zc - pd / 2, x + wv / 2 - 0.15, y + 0.025, zc + pd / 2, '#ffd23f', 0.25);
        c.coin(x, y + 1.2, zc + pd / 2 + gapL / 2);
      }
      return { x, y, z: z0 - L - 2.5 };
    },
    elevator(c) {
      const n = c.d > 0.5 ? 2 : 1;
      let y = c.s.y, z = c.s.z - 2.5;
      const x = c.s.x;
      for (let i = 0; i < n; i++) {
        const H = U.lerp(3.5, 5.5, c.d) + c.r();
        const cz = z - 1.2 - 1.5, P = U.lerp(5, 3.6, c.d), om = TAU / P, y0 = y, ph = c.r() * 6;
        c.E.mover({ w: 3, h: 0.7, d: 3, col: '#8a5cff', path: (t) => [x, y0 + H * (0.5 - 0.5 * Math.cos(om * t + ph)), cz] });
        const lz = cz - 1.5 - 1.2, ld = 3 + c.r() * 2;
        y = y0 + H;
        c.P(x, y, lz - ld / 2, 4.5, ld);
        c.E.box(x - 2.25, y0 - 8, lz - ld, x + 2.25, y - 1, lz, c.th.wall);
        c.coin(x, y + 1.3, lz - ld / 2);
        z = lz - ld;
      }
      return { x, y, z: z - 1.4 - 2.5 };
    },
    spiral(c) {
      const cx = c.s.x, cz = c.s.z - 2.5 - 5.6, rad = 3.8, y0 = c.s.y;
      let n = 8 + Math.floor(c.d * 3);
      // the last step must not end on the far side, where the next section starts
      while (n > 8 && Math.cos(0.95 * (n - 1)) < -0.3) n--;
      const dy = U.lerp(0.8, 1.05, c.d), dir = c.r() < 0.5 ? 1 : -1;
      let a = Math.PI / 2, y = y0;
      for (let i = 0; i < n; i++) {
        y = y0 + 0.8 + i * dy;
        const sx = cx + Math.cos(a) * rad, sz = cz + Math.sin(a) * rad;
        c.P(sx, y, sz, 1.9, 1.9);
        if (i % 3 === 2) c.coin(sx, y + 1.3, sz);
        a += dir * 0.95;
      }
      const top = y + 1.0;
      c.E.box(cx - 1.2, y0 - 12, cz - 1.2, cx + 1.2, top - 1, cz + 1.2, c.th.wall);
      return { x: cx, y: top, z: cz };
    },
    descent(c) {
      // down into the depths: blocks dropping away below you, a few of which fall when you land on them
      const n = 4 + Math.floor(c.d * 3);
      let x = c.s.x, y = c.s.y, zf = c.s.z - 2.5;
      for (let i = 0; i < n; i++) {
        const w = U.lerp(2.8, 1.9, c.d) * (0.9 + c.r() * 0.2);
        const dy = -(1.2 + c.r() * U.lerp(0.8, 1.8, c.d));
        const g = U.lerp(1.6, 3.4, c.d) * (0.85 + c.r() * 0.3) * c.gs;
        x = U.clamp(x + (c.r() - 0.5) * U.lerp(2.5, 4.5, c.d), -7, 7);
        y += dy;
        const z = zf - g - w / 2;
        if (c.d > 0.35 && i > 0 && i < n - 1 && c.r() < 0.35) c.E.tile(x - w / 2, y - 0.45, z - w / 2, x + w / 2, y, z + w / 2, c.col(), { delay: U.lerp(0.6, 0.38, c.d), back: 2.6 });
        else c.P(x, y, z, w, w);
        if (c.r() < 0.45) c.coin(x, y + 1.3, z);
        zf = z - w / 2;
      }
      return { x, y: y - 1, z: zf - U.lerp(1.4, 2.6, c.d) * c.gs - 2.5 };
    },
    crush(c) {
      const L = 14 + c.d * 6, wv = 3.4, x = c.s.x, y = c.s.y, z0 = c.s.z - 2.5;
      c.P(x, y, z0 - L / 2, wv, L);
      const n = 2 + Math.floor(c.d * 2), P = U.lerp(3.4, 2.3, c.d), om = TAU / P;
      for (let i = 0; i < n; i++) {
        const zg = z0 - ((i + 1) * L) / (n + 1), ph = c.r() * TAU;
        c.E.mover({ w: 3.0, h: 3.0, d: 0.9, col: '#ff2d55', em: 0.35, k: 'kill', path: (t) => [x + 3.7 * Math.sin(om * t + ph), y + 3.0, zg] });
      }
      c.coin(x, y + 1.2, z0 - L / 2);
      return { x, y, z: z0 - L - 2.5 };
    },
    rollers(c) {
      // a wide staircase with boulders bouncing down it in lanes: climb in the clear lane, or jump one
      const lanes3 = c.d > 0.6;
      const steps = 6 + Math.floor(c.d * 4 + c.r() * 2), sd = 1.35, rise = 0.5, wv = 6.4, x = U.clamp(c.s.x, -5, 5), y0 = c.s.y, z0 = c.s.z - 2.5;
      const st = c.th.stair;
      for (let i = 0; i < steps; i++) c.E.box(x - wv / 2, y0 - 1.2, z0 - sd * (i + 1), x + wv / 2, y0 + rise * (i + 1), z0 - sd * i, st[i % 2]);
      const L = steps * sd, topY = y0 + rise * steps, zTop = z0 - L;
      // piles of boulders beside the top step, where they come from
      for (const sx of [-1, 1]) {
        const px = x + sx * (wv / 2 + 1.1);
        c.E.deco(px - 1, topY - 1.2, zTop - 0.4, px + 1, topY + 0.9, zTop + 1.6, c.th.rock);
        c.E.deco(px - 0.7, topY + 0.9, zTop + 0.1, px + 0.6, topY + 1.9, zTop + 1.2, c.th.rock);
        c.E.deco(px - 0.9 * sx, topY - 1.2, zTop + 1.6, px + 0.2 * sx, topY + 0.3, zTop + 2.6, c.th.rock);
      }
      const lanes = lanes3 ? [-2.13, 0, 2.13] : [-1.6, 1.6], bw = lanes3 ? 2.05 : 3.0, bh = 1.6;
      const vz = U.lerp(5.5, 7.5, c.d), zS = zTop + 0.76, zE = z0 - sd * 0.5, Tr = (zE - zS) / vz, C = Tr + U.lerp(1.4, 0.7, c.d);
      for (let li = 0; li < lanes.length; li++) {
        const lx = x + lanes[li], off = (li / lanes.length) * C + c.r() * 0.4;
        c.E.mover({
          w: bw, h: bh, d: 1.5, col: c.th.rock, k: 'kill', why: 'rock', blink: { per: C, on: Tr, off, fl: 0 },
          path: (t) => {
            const u = ((((t + off) % C) + C) % C);
            const z = zS + vz * Math.min(u, Tr), s = (z0 - z) / sd, i = U.clamp(Math.floor(s), 0, steps - 1), fr = U.clamp(s - i, 0, 1);
            // hop from step to step: in the air over each edge
            let b = y0 + rise * (i + 1) + 0.04 + 0.5 * fr + 0.6 * fr * (1 - fr);
            if (u < 0.3) b += (1 - u / 0.3) * (1 - u / 0.3) * 4;
            return [lx, b + bh, z];
          },
        });
      }
      for (let i = 1; i < steps; i += 2) c.coin(x + (c.r() < 0.5 ? -1.6 : 1.6), y0 + rise * (i + 1) + 1.2, z0 - sd * (i + 0.5));
      return { x, y: topY, z: zTop - 2.5 };
    },
    ice(c) {
      const w = U.lerp(3.2, 2.3, c.d);
      let x = c.s.x, y = c.s.y, z = c.s.z - 2.5;
      const segs = 3 + (c.d > 0.5 ? 1 : 0);
      for (let i = 0; i < segs; i++) {
        const L = 5 + c.r() * 3;
        c.E.box(x - w / 2, y - 0.8, z - L, x + w / 2, y, z + 0.01, '#c9f1ff', { k: 'ice' });
        if (c.r() < 0.6) c.coin(x, y + 1.2, z - L / 2);
        z -= L;
        if (i < segs - 1) {
          const side = x > 2 ? -1 : x < -2 ? 1 : c.r() < 0.5 ? -1 : 1;
          const nx = x + side * (3 + c.r() * 2);
          c.E.box(Math.min(x, nx) - w / 2, y - 0.8, z - w, Math.max(x, nx) + w / 2, y, z + 0.01, '#c9f1ff', { k: 'ice' });
          x = nx;
          z -= w;
          if (c.d > 0.4) { y -= 0.4; }
        }
      }
      return { x, y, z: z - 1.2 - 2.5 };
    },
  };
  // a new kind of obstacle is shown at each of the first stages (as the stage's last section)
  const INTRO = ['steps', 'islands', 'movers', 'beams', 'pads', 'tiles', 'hurdles', 'spinner', 'blink', 'lava', 'ice', 'pillars', 'sweep', 'elevator', 'conv', 'boost', 'spiral', 'lasers', 'descent', 'crush', 'rollers', 'press'];
  const POOL = {
    grass: ['steps', 'islands', 'movers', 'pads', 'tiles', 'spinner', 'pillars', 'spiral', 'elevator', 'beams', 'hurdles', 'boost', 'blink', 'conv'],
    ice: ['ice', 'ice', 'islands', 'beams', 'movers', 'tiles', 'pillars', 'elevator', 'spiral', 'descent', 'boost', 'sweep', 'steps'],
    desert: ['islands', 'steps', 'rollers', 'rollers', 'hurdles', 'sweep', 'press', 'pillars', 'conv', 'beams', 'boost', 'descent', 'movers'],
    volcano: ['lava', 'lava', 'spinner', 'crush', 'conv', 'pillars', 'elevator', 'press', 'rollers', 'blink', 'islands', 'descent'],
    neon: ['lasers', 'lasers', 'blink', 'blink', 'movers', 'tiles', 'crush', 'conv', 'spinner', 'spiral', 'sweep', 'press', 'beams'],
    space: ['blink', 'boost', 'boost', 'islands', 'pillars', 'movers', 'spinner', 'lasers', 'beams', 'descent', 'tiles', 'spiral', 'pads'],
  };
  const SIG = { grass: 'islands', ice: 'ice', desert: 'rollers', volcano: 'lava', neon: 'lasers', space: 'boost' };
  const TIPS = {
    islands: 'Adadan adaya zıpla!', movers: 'Hareketli platforma doğru anda atla.', beams: 'Dar kirişler: düz yürü, acele etme.',
    pads: 'Yeşil ped seni yukarı fırlatır.', tiles: 'Bu kareler basınca düşer, durmadan koş!', hurdles: 'Duvarların üstünden zıpla, kırmızı çubuklara değme.',
    spinner: 'Dönen kırmızı çubuğun üstünden zıpla.', blink: 'Platformlar yanıp söner: titremeye başlayınca zıpla!', lava: 'Lava değme, kirişlerin üstünde kal.',
    ice: 'Buz kaygan! Erken yavaşla.', pillars: 'Direkten direğe zıpla.', sweep: 'Kırmızı süpürgeler geçince arkalarından koş.',
    elevator: 'Mor asansöre bin, yukarıda in.', conv: 'Yürüyen bant seni iter: ters yöne bas.', boost: 'Turuncu fırlatma pedine bas ve uç!',
    spiral: 'Sarmal basamaklardan tepeye tırman.', lasers: 'Lazerler sönünce geç.', descent: 'Aşağı in! Bazı bloklar ayağının altından düşer.',
    crush: 'Kayan kırmızı bloklara değme.', rollers: 'Kayalar yuvarlanıyor! Boş şeritten çık ya da üstünden zıpla.', press: 'Presler kalkınca altından koş!',
  };

  // ---------------------------------------------------------------- course plan (cached)
  const plans = [null], starts = [null, { x: 0, y: 0, z: 0 }], segS = [null];
  function plan(k) {
    if (plans[k]) return plans[k];
    const rng = U.seeded(U.hash('turbox-lite-obby2-' + k));
    const zone = zoneOf(k), th = THEMES[zone];
    const nSeg = k <= 2 || k % 5 === 0 ? 2 : 3;
    let feat;
    if (k <= INTRO.length) feat = INTRO[k - 1];
    else {
      const pool = POOL[zone];
      feat = pool[Math.floor(rng() * pool.length)];
      if (feat === plan(k - 1).feat) feat = pool[(pool.indexOf(feat) + 1) % pool.length];
    }
    const known = k === 1 ? ['islands'] : k <= INTRO.length ? INTRO.slice(0, k - 1) : POOL[zone];
    const tpls = [];
    for (let j = 0; j < nSeg - 1; j++) {
      let t = known[Math.floor(rng() * known.length)];
      for (let tries = 0; tries < 8 && (t === feat || tpls.includes(t)) && known.length > 1; tries++) t = known[Math.floor(rng() * known.length)];
      tpls.push(t);
    }
    // past the first stages, each zone leans on its own signature obstacle
    if (k > INTRO.length && feat !== SIG[zone] && !tpls.includes(SIG[zone]) && rng() < 0.45) tpls[0] = SIG[zone];
    tpls.push(feat);
    const d = diffOf(k);
    plans[k] = { feat, d, th, thKey: zone, segs: tpls.map((t, j) => ({ tpl: t, seed: U.hash('stage-' + k + '-' + j + '-' + t), d: j === tpls.length - 1 ? d : d * 0.8 })) };
    return plans[k];
  }
  function ctxFor(k, j, s, E, coins) {
    const p = plan(k), sg = p.segs[j], rng = U.seeded(sg.seed), th = p.th;
    let ci = 0;
    const c = {
      k, j, r: rng, d: sg.d, s, th, E, g: th.grav || 34, gs: th.grav ? 1.25 : 1,
      col: () => th.plat[Math.floor(rng() * th.plat.length)],
      beam: th.plat[(k + j) % th.plat.length],
      coin: (x, y, z, big) => { const id = k + ':' + j + ':' + ci++; if (coins && !O.taken.has(id)) W.coin(x, y, z, { id, big: !!big, v: big ? 5 : 1 }); },
    };
    c.edge = (x0, top, z0, x1, z1) => { if (th.neon && E === REAL) neonEdge(x0, top, z0, x1, z1, th.neon[(k + j + Math.floor(x0 + z0)) & 3]); };
    c.P = (x, top, z, w, dd, col, o) => {
      const h = (o && o.h) || 1;
      const b = E.box(x - w / 2, top - h, z - dd / 2, x + w / 2, top, z + dd / 2, col || c.col(), o);
      if (th.neon && E === REAL) neonEdge(x - w / 2, top, z - dd / 2, x + w / 2, z + dd / 2, th.neon[(k + Math.floor(x + z)) & 3]);
      return b;
    };
    return c;
  }
  function neonEdge(x0, y, z0, x1, z1, col) {
    const t = 0.09;
    W.decoAABB(x0, y - 0.12, z0 - 0.02, x1, y + 0.02, z0 + t, col, 1);
    W.decoAABB(x0, y - 0.12, z1 - t, x1, y + 0.02, z1 + 0.02, col, 1);
    W.decoAABB(x0 - 0.02, y - 0.12, z0, x0 + t, y + 0.02, z1, col, 1);
    W.decoAABB(x1 - t, y - 0.12, z0, x1 + 0.02, y + 0.02, z1, col, 1);
  }
  // starts[k]: the big flag of stage k; segS[k][j]: where section j of stage k starts (segS[k][0] = starts[k])
  function startOf(k) {
    for (let i = starts.length; i <= k; i++) {
      const p = plan(i - 1);
      let s = starts[i - 1];
      const ss = [s];
      for (let j = 0; j < p.segs.length; j++) {
        const e = TPL[p.segs[j].tpl](ctxFor(i - 1, j, s, DRY, false));
        s = { x: e.x, y: e.y, z: e.z };
        if (j < p.segs.length - 1) ss.push(s);
      }
      segS[i - 1] = ss;
      starts[i] = s;
    }
    return starts[k];
  }
  const nSegs = (k) => plan(k).segs.length;

  // ---------------------------------------------------------------- the mode
  const O = {
    id: 'obby', world: true, name: 'Engel Parkuru', tag: 'Sonsuz parkur', c1: '#59c8ff', c2: '#2a64d6',
    desc: '6 bölge, 22 engel türü! Bayraklar ilerlemeni saklar.',
    art: '<svg viewBox="0 0 80 80"><rect x="6" y="52" width="22" height="16" rx="3" fill="#ffd23f" stroke="#15123b" stroke-width="3"/><rect x="32" y="40" width="18" height="14" rx="3" fill="#ff7ac6" stroke="#15123b" stroke-width="3"/><rect x="54" y="28" width="20" height="14" rx="3" fill="#19d3a2" stroke="#15123b" stroke-width="3"/><path d="M64 28V8" stroke="#15123b" stroke-width="3"/><path d="M64 9l12 5-12 5z" fill="#ff5b3a" stroke="#15123b" stroke-width="2.5" stroke-linejoin="round"/><rect x="13" y="38" width="9" height="13" rx="2" fill="#fff" stroke="#15123b" stroke-width="2.5"/></svg>',
    how: ['Büyük bayrağa ulaş: her büyük bayrak yeni bir aşama.', 'Küçük bayraklar ara noktadır: düşersen oradan devam edersin.', 'Kırmızı ve parlayan şeylere dokunma, altınları topla.'],
    camDist: 10, camPitch: 0.42,
    restartText: '1. aşamaya dön',
    dieText: { press: 'Pres ezdi!', rock: 'Kaya çarptı!' },
    taken: new Set(),
    bestText: (s) => (s.best.obby > 1 ? 'Aşama ' + s.best.obby : ''),
    pauseInfo: (G) => 'Aşama ' + O.cur + ' · Bölüm ' + (O.sub + 1) + '/' + nSegs(O.cur) + ' · ' + plan(O.cur).th.name + ' · En iyi ' + Math.max(S().best.obby, 1),
    enter(G, opts) {
      O.cur = U.clamp(opts.stage || S().obby.cur || 1, 1, 100000);
      O.sub = 0;
      O.taken = new Set();
      O.deaths = 0; O.pending = 0; O.stageT = 0; O.tips = []; O.tipT = 0.6;
      startOf(O.cur + 4);
      build();
      O.envFrom = O.envTo = TB.ENV[plan(O.cur).th.env];
      O.envK = 1;
      TB.R.env = O.envTo;
      O.place(G);
      O.hud(G);
      queueTip(O.cur, 0);
    },
    place(G) {
      const s = segS[O.cur][O.sub] || starts[O.cur];
      G.p.place(s.x, s.y + 0.05, s.z, 0);
      G.p.grav = plan(O.cur).th.grav || 34;
      TB.Cam.yaw = 0;
    },
    hud(G) { G.hud('Aşama ' + O.cur, plan(O.cur).th.name + ' · Bölüm ' + (O.sub + 1) + '/' + nSegs(O.cur) + ' · En iyi ' + Math.max(1, S().best.obby)); },
    onCp(G, b, c) {
      if (b !== G.p) return;
      if (c.sub) {
        if (c.stage === O.cur && c.sub > O.sub) {
          O.sub = c.sub;
          TB.sfx.point();
          TB.vib(15);
          W.confetti(c.x0 + 2.5, c.y1 + 1.5, c.z0 + 2.5, 14);
          G.feed('Ara nokta ' + (O.sub + 1) + '/' + nSegs(O.cur) + ' ✓');
          O.hud(G);
          queueTip(O.cur, O.sub);
        }
        return;
      }
      if (c.stage <= O.cur) return;
      O.pending = c.stage;
    },
    onCoin(G, c) { O.taken.add(c.id); },
    onDeath(G) {
      O.deaths++;
      const s = segS[O.cur][O.sub] || starts[O.cur];
      G.respawn(s.x, s.y + 0.05, s.z, 0);
    },
    update(G, dt) {
      O.stageT += dt;
      if (O.pending) {
        const k = O.pending;
        O.pending = 0;
        reach(G, k);
      }
      const gv = plan(O.cur).th.grav || 34;
      if (G.p.grav !== gv) G.p.grav = gv;
      // one-time tips for kinds of obstacle you have not met yet, one after another
      if (O.tipT > 0) O.tipT -= dt;
      else if (O.tips.length && G.st === 'play') { G.hint(O.tips.shift(), 3.2); O.tipT = 3.4; }
      // blend the sky when the zone changes
      if (O.envK < 1) { O.envK = Math.min(1, O.envK + dt / 1.6); TB.R.env = envMix(O.envFrom, O.envTo, O.envK); }
    },
    draw(G, dyn) {
      // flags on the checkpoints: big ones save, small ones are where you come back after a fall
      for (const f of O.flags) {
        const got = f.sub ? f.k < O.cur || (f.k === O.cur && f.sub <= O.sub) : f.k <= O.cur;
        const ht = f.sub ? 2.5 : 3.4, fw = f.sub ? 0.42 : 0.55, fh = f.sub ? 0.28 : 0.36;
        dyn.aabb(f.x + 1.6, f.y, f.z + 1.6, f.x + 1.75, f.y + ht, f.z + 1.75, '#f4f4fb');
        const wave = Math.sin(W.t * 5 + f.k + (f.sub || 0)) * 0.18;
        const F = T.mul(T.yaw(wave, f.x + 1.68, f.y + ht - 0.45, f.z + 1.68), T.tr(-fw, 0, 0));
        dyn.box(F, fw, fh, 0.04, f.sub ? (got ? '#19d3a2' : '#ffffff') : got ? '#ffd23f' : '#ff5b3a', got ? 0.4 : 0.1);
      }
    },
    restart(G) {
      O.cur = 1; O.sub = 0; S().obby.cur = 1; TB.persist();
      O.taken = new Set();
      build();
      O.envFrom = O.envTo = TB.ENV[plan(1).th.env]; O.envK = 1; TB.R.env = O.envTo;
      O.place(G); TB.Cam.snap(G.p);
      O.hud(G);
    },
    skip: {
      text: () => (TB.ads.ready() ? 'Aşamayı atla (reklam)' : 'Aşamayı atla · 40 altın'),
      run(G, done) {
        const go = () => { reach(G, O.cur + 1, true); O.place(G); TB.Cam.snap(G.p); done(); };
        if (TB.ads.ready()) TB.ads.show().then((ok) => { if (ok) go(); });
        else if (TB.spend(40)) { TB.sfx.cash(); go(); }
        else { TB.sfx.error(); TB.toast('Altın yetmiyor', '40 altın gerekli', 'coin', true); }
      },
    },
  };

  function queueTip(k, j) {
    const t = plan(k).segs[j].tpl, h = S().howto;
    if (!TIPS[t] || h['obby.' + t]) return;
    h['obby.' + t] = 1;
    TB.persist();
    O.tips.push(TIPS[t]);
  }

  function reach(G, k, skipped) {
    const s = S();
    const first = k > s.best.obby;
    const prevZone = zoneOf(O.cur);
    O.cur = k;
    O.sub = 0;
    s.obby.cur = k;
    if (first) {
      s.best.obby = k;
      s.stats.stages++;
      if (!skipped) {
        const bonus = 5 + Math.floor(k / 4);
        TB.addCoins(bonus);
        G.runCoins += bonus;
        TB.addXP(20 + Math.floor(k / 3));
        G.coinsHud(true);
      }
    }
    TB.persist();
    TB.sfx.levelup();
    TB.vib(30);
    const st = starts[k];
    W.confetti(st.x, st.y + 2.5, st.z, 40);
    const th = plan(k).th, zone = zoneOf(k);
    if (zone !== prevZone) {
      // a new zone: a big banner, and a word about the low gravity in space
      const P = TB.party, no = ZONES.indexOf(zone) + 1;
      P.banner('<div class="bt outline">' + th.name.toLocaleUpperCase('tr-TR') + '</div><div class="bs">' + (zone === 'space' ? 'Düşük yerçekimi! Yüksek zıpla' : 'Yeni bölge · ' + no + '/' + ZONES.length) + '</div>');
      clearTimeout(O.bannerT);
      O.bannerT = setTimeout(() => P.unbanner(), 2600);
      TB.sfx.power();
      G.hint((first ? 'Yeni aşama: ' : 'Aşama ') + k + ' · ' + th.name + ' bölgesi!', 2);
    } else G.hint((first ? 'Yeni aşama: ' : 'Aşama ') + k + '!', 1.8);
    O.tipT = 2.1;
    queueTip(k, 0);
    O.stageT = 0;
    startOf(k + 4);
    build();
    if (TB.ENV[th.env] !== O.envTo) { O.envFrom = TB.R.env; O.envTo = TB.ENV[th.env]; O.envK = 0; }
    O.hud(G);
    TB.badges.check();
    if (!skipped) TB.quest('obby', 1);
  }

  function envMix(a, b, t) {
    const m = (x, y) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
    const sd = m(a.sunDir, b.sunDir), l = Math.hypot(sd[0], sd[1], sd[2]);
    return {
      sky: [m(a.sky[0], b.sky[0]), m(a.sky[1], b.sky[1]), m(a.sky[2], b.sky[2])], sunDir: [sd[0] / l, sd[1] / l, sd[2] / l], sun: m(a.sun, b.sun),
      amb: [m(a.amb[0], b.amb[0]), m(a.amb[1], b.amb[1])], fog: m(a.fog, b.fog), fogNear: a.fogNear + (b.fogNear - a.fogNear) * t, fogFar: a.fogFar + (b.fogFar - a.fogFar) * t, glow: m(a.glow, b.glow),
    };
  }

  // build the stages around the current one: [cur-1, cur+2], their flags and sections
  function build() {
    W.clearLevel();
    const lo = Math.max(1, O.cur - 1), hi = O.cur + 2;
    startOf(hi + 1);
    O.flags = [];
    for (let k = lo; k <= hi + 1; k++) {
      const s = starts[k], th = plan(k).th;
      W.box(s.x - 2.5, s.y - 1, s.z - 2.5, s.x + 2.5, s.y, s.z + 2.5, k <= O.cur ? '#ffd23f' : th.pad, { k: 'cp', stage: k });
      W.decoAABB(s.x - 1.6, s.y, s.z - 1.6, s.x + 1.6, s.y + 0.04, s.z + 1.6, '#ffffff', 0.3);
      O.flags.push({ x: s.x, y: s.y, z: s.z, k });
      const l = W.label(k === 1 ? 'Başlangıç' : 'Aşama ' + k, s.x, s.y + 4.2, s.z, 'cp');
      l.maxD = 90;
    }
    for (let k = lo; k <= hi; k++) {
      const p = plan(k), ss = segS[k];
      for (let j = 0; j < p.segs.length; j++) {
        if (j > 0) {
          const s = ss[j];
          W.box(s.x - 2.5, s.y - 1, s.z - 2.5, s.x + 2.5, s.y, s.z + 2.5, p.th.rest, { k: 'cp', stage: k, sub: j });
          W.decoAABB(s.x - 2.2, s.y, s.z - 2.2, s.x + 2.2, s.y + 0.03, s.z - 1.9, p.th.pad, 0.3);
          W.decoAABB(s.x - 2.2, s.y, s.z + 1.9, s.x + 2.2, s.y + 0.03, s.z + 2.2, p.th.pad, 0.3);
          O.flags.push({ x: s.x, y: s.y, z: s.z, k, sub: j });
        }
        TPL[p.segs[j].tpl](ctxFor(k, j, ss[j], REAL, true));
      }
      decor(k);
    }
    if (lo === 1) {
      // starting island
      W.box(-6, -1.02, -2.5, 6, -0.02, 8, '#62cf5b');
      W.decoAABB(-6, -4, -2.5, 6, -1.02, 8, '#a0714a');
      W.decoAABB(-4, -7, -1, 4, -4, 6, '#8a5d3b');
      W.box(-5.5, 0, 5.5, -4.5, 4, 6.5, '#8a5a35'); W.box(-6.6, 3.6, 4.4, -3.4, 5.6, 7.6, '#2fae55');
      W.box(4.5, 0, 5.5, 5.5, 3, 6.5, '#8a5a35'); W.box(3.4, 2.6, 4.4, 6.6, 4.4, 7.6, '#38c060');
    }
    // you are out once you drop well below the lowest thing you could stand on
    let minY = Infinity;
    for (const c of W.cols) if (c.k !== 'lava' && c.y1 < minY) minY = c.y1;
    for (const c of W.tiles) if (c.y1 < minY) minY = c.y1;
    for (const m of W.movers) if (m.k !== 'kill' && m.y1 < minY) minY = m.y1;
    W.killY = minY - 22;
  }

  // ---------------------------------------------------------------- scenery: something to look at on both sides
  const DECO = {
    grass(rng, x, y, z) {
      if (rng() < 0.5) {
        const w = 2 + rng() * 3;
        for (let j = 0; j < 3; j++) W.decoAABB(x - w + j * 2, y + rng(), z - w * 0.7, x + w + j * 2, y + 1.5 + rng(), z + w * 0.7, '#ffffff', 0.55);
      } else if (rng() < 0.6) {
        // a little floating island with a tree
        const w = 2.5 + rng() * 2;
        W.decoAABB(x - w, y - 0.8, z - w, x + w, y, z + w, '#62cf5b');
        W.decoAABB(x - w + 0.4, y - 2.6, z - w + 0.4, x + w - 0.4, y - 0.8, z + w - 0.4, '#a0714a');
        W.decoAABB(x - 0.3, y, z - 0.3, x + 0.3, y + 2.2, z + 0.3, '#8a5a35');
        W.decoAABB(x - 1.3, y + 1.8, z - 1.3, x + 1.3, y + 3.6, z + 1.3, '#2fae55');
      } else {
        // a hot-air balloon
        const c = ['#ff5b3a', '#ffd23f', '#59c8ff', '#ff7ac6'][Math.floor(rng() * 4)];
        W.decoAABB(x - 0.7, y, z - 0.7, x + 0.7, y + 0.9, z + 0.7, '#a0714a');
        W.decoAABB(x - 1.6, y + 2.2, z - 1.6, x + 1.6, y + 5.4, z + 1.6, c);
        W.decoAABB(x - 1.2, y + 5.4, z - 1.2, x + 1.2, y + 6.0, z + 1.2, c);
        W.decoAABB(x - 1.7, y + 3.4, z - 1.7, x + 1.7, y + 4.0, z + 1.7, '#ffffff');
        W.decoAABB(x - 0.05, y + 0.9, z - 0.05, x + 0.05, y + 2.2, z + 0.05, '#4a3b30');
      }
    },
    ice(rng, x, y, z) {
      if (rng() < 0.45) {
        const w = 2 + rng() * 3;
        for (let j = 0; j < 3; j++) W.decoAABB(x - w + j * 2, y + rng(), z - w * 0.7, x + w + j * 2, y + 1.5 + rng(), z + w * 0.7, '#ffffff', 0.55);
      } else if (rng() < 0.55) {
        // an iceberg
        const w = 2 + rng() * 2.5;
        W.decoAABB(x - w, y - 9, z - w, x + w, y, z + w, '#e8f6ff');
        W.decoAABB(x - w * 0.6, y, z - w * 0.6, x + w * 0.6, y + w, z + w * 0.6, '#ffffff');
        W.decoAABB(x - w * 0.8, y - 14, z - w * 0.8, x + w * 0.8, y - 9, z + w * 0.8, '#9fd3f5');
      } else {
        // a snowy pine on an ice floe
        W.decoAABB(x - 2.2, y - 0.7, z - 2.2, x + 2.2, y, z + 2.2, '#f4fbff');
        W.decoAABB(x - 0.25, y, z - 0.25, x + 0.25, y + 1, z + 0.25, '#7a5236');
        W.decoAABB(x - 1.4, y + 1, z - 1.4, x + 1.4, y + 2, z + 1.4, '#2f7d5b');
        W.decoAABB(x - 1, y + 2, z - 1, x + 1, y + 3, z + 1, '#2f7d5b');
        W.decoAABB(x - 0.55, y + 3, z - 0.55, x + 0.55, y + 3.9, z + 0.55, '#ffffff');
      }
    },
    desert(rng, x, y, z) {
      const q = rng();
      if (q < 0.4) {
        // a mesa rising from far below, in layers
        const w = 3 + rng() * 4;
        W.decoAABB(x - w, y - 40, z - w, x + w, y - 2 + rng() * 6, z + w, '#d9824a');
        W.decoAABB(x - w * 1.15, y - 44, z - w * 1.15, x + w * 1.15, y - 12, z + w * 1.15, '#b8653a');
        W.decoAABB(x - w * 0.8, y + 4, z - w * 0.8, x + w * 0.8, y + 4.6 + rng() * 2, z + w * 0.8, '#e6a157');
      } else if (q < 0.8) {
        // a cactus on a sand islet
        W.decoAABB(x - 2, y - 0.7, z - 2, x + 2, y, z + 2, '#f2c879');
        W.decoAABB(x - 1.4, y - 2.2, z - 1.4, x + 1.4, y - 0.7, z + 1.4, '#d9824a');
        W.decoAABB(x - 0.35, y, z - 0.35, x + 0.35, y + 2.8, z + 0.35, '#4f9e47');
        W.decoAABB(x - 1.2, y + 1.2, z - 0.25, x - 0.35, y + 1.6, z + 0.25, '#4f9e47');
        W.decoAABB(x - 1.2, y + 1.2, z - 0.25, x - 0.8, y + 2.3, z + 0.25, '#4f9e47');
        W.decoAABB(x + 0.35, y + 1.7, z - 0.25, x + 1.1, y + 2.1, z + 0.25, '#4f9e47');
        W.decoAABB(x + 0.7, y + 1.7, z - 0.25, x + 1.1, y + 2.6, z + 0.25, '#4f9e47');
      } else {
        // a stepped pyramid in the distance
        const b = 6 + rng() * 4, x2 = x + Math.sign(x) * 20;
        for (let i = 0; i < 5; i++) { const w = b * (1 - i * 0.19); W.decoAABB(x2 - w, y - 10 + i * 2.6, z - w, x2 + w, y - 7.4 + i * 2.6, z + w, i % 2 ? '#e6b877' : '#d9a464'); }
      }
    },
    volcano(rng, x, y, z) {
      if (rng() < 0.6) {
        const w = 1.5 + rng() * 2;
        W.decoAABB(x - w, y - 30, z - w, x + w, y, z + w, '#3d3046');
        W.decoAABB(x - w * 0.6, y, z - w * 0.6, x + w * 0.6, y + 0.4, z + w * 0.6, '#ff5a1f', 1);
      } else {
        // a little volcano cone with a glowing top and smoke
        const x2 = x + Math.sign(x) * 10, b = 5 + rng() * 3;
        for (let i = 0; i < 4; i++) { const w = b * (1 - i * 0.22); W.decoAABB(x2 - w, y - 16 + i * 3, z - w, x2 + w, y - 13 + i * 3, z + w, i % 2 ? '#4a3b52' : '#3d3046'); }
        W.decoAABB(x2 - b * 0.3, y - 4, z - b * 0.3, x2 + b * 0.3, y - 3.6, z + b * 0.3, '#ff5a1f', 1);
        W.decoAABB(x2 - 1.2, y - 1, z - 1.2, x2 + 1.2, y + 1, z + 1.2, '#7d6a78', 0.1);
        W.decoAABB(x2 - 0.9, y + 2, z - 0.4, x2 + 1.5, y + 3.6, z + 1.4, '#7d6a78', 0.1);
      }
    },
    neon(rng, x, y, z) {
      if (rng() < 0.5) {
        const sz = 0.8 + rng() * 1.6;
        W.decoAABB(x - sz, y - sz, z - sz, x + sz, y + sz, z + sz, THEMES.neon.neon[Math.floor(rng() * 4)], 0.9);
      } else {
        // a dark tower with glowing window bands
        const w = 2 + rng() * 2, h = 8 + rng() * 14, x2 = x + Math.sign(x) * 6, c = THEMES.neon.neon[Math.floor(rng() * 4)];
        W.decoAABB(x2 - w, y - 30, z - w, x2 + w, y + h, z + w, '#1d1850');
        for (let i = 0; i < 3; i++) { const yy = y + h - 2 - i * 3.2; W.decoAABB(x2 - w - 0.05, yy, z - w - 0.05, x2 + w + 0.05, yy + 0.35, z + w + 0.05, c, 1); }
      }
    },
    space(rng, x, y, z) {
      const q = rng();
      if (q < 0.5) {
        // a few tumbling-looking asteroids
        for (let i = 0; i < 3; i++) {
          const s = 0.6 + rng() * 1.6, ax = x + (rng() - 0.5) * 8, ay = y + (rng() - 0.5) * 8, az = z + (rng() - 0.5) * 8;
          W.decoAABB(ax - s, ay - s * 0.8, az - s, ax + s, ay + s * 0.8, az + s, i % 2 ? '#6f7896' : '#5c6680');
          W.decoAABB(ax - s * 0.6, ay + s * 0.8, az - s * 0.5, ax + s * 0.4, ay + s * 1.1, az + s * 0.5, '#7a86a3');
        }
      } else if (q < 0.75) {
        // a ringed planet far out
        const x2 = x + Math.sign(x) * 30, r = 6 + rng() * 6, c = ['#ff7ac6', '#ffa94d', '#59c8ff', '#b197fc'][Math.floor(rng() * 4)];
        W.decoAABB(x2 - r, y - r * 0.7, z - r * 0.7, x2 + r, y + r * 0.7, z + r * 0.7, c, 0.3);
        W.decoAABB(x2 - r * 0.7, y - r, z - r * 0.7, x2 + r * 0.7, y + r, z + r * 0.7, c, 0.3);
        W.decoAABB(x2 - r * 0.7, y - r * 0.7, z - r, x2 + r * 0.7, y + r * 0.7, z + r, c, 0.3);
        W.decoAABB(x2 - r * 1.8, y - 0.25, z - r * 1.8, x2 + r * 1.8, y + 0.25, z + r * 1.8, '#e8ecf8', 0.5);
      } else {
        // a little satellite
        W.decoAABB(x - 0.8, y - 0.8, z - 0.8, x + 0.8, y + 0.8, z + 0.8, '#c3cbe0');
        W.decoAABB(x - 4, y - 0.05, z - 0.9, x - 0.8, y + 0.05, z + 0.9, '#2a64d6', 0.4);
        W.decoAABB(x + 0.8, y - 0.05, z - 0.9, x + 4, y + 0.05, z + 0.9, '#2a64d6', 0.4);
        W.decoAABB(x - 0.1, y + 0.8, z - 0.1, x + 0.1, y + 2, z + 0.1, '#ffd23f', 0.9);
      }
    },
  };
  function decor(k) {
    const rng = U.seeded(U.hash('decor2-' + k)), s = starts[k], e = starts[k + 1], zone = zoneOf(k);
    const len = Math.abs(s.z - e.z), n = 2 + Math.floor(len / 22);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const f = (i + rng()) / n;
      const x = side * (24 + rng() * 16), y = U.lerp(s.y, e.y, f) - 6 + rng() * 16, z = U.lerp(s.z, e.z, f);
      DECO[zone](rng, x, y, z);
    }
    if (zone === 'space') {
      // stars: tiny bright specks far out on every side
      for (let i = 0; i < 26; i++) {
        const a = rng() * TAU, r = 70 + rng() * 60, sz = 0.25 + rng() * 0.35;
        const x = Math.cos(a) * r, y = s.y + (rng() - 0.3) * 90, z = U.lerp(s.z, e.z, rng()) + Math.sin(a) * 30;
        W.decoAABB(x - sz, y - sz, z - sz, x + sz, y + sz, z + sz, '#ffffff', 1);
      }
    }
  }

  TB.defMode(O);
  TB.obbyDebug = { starts, segS, plan, startOf, TPL, ctxFor, REAL, DRY, ZONES, zoneOf, INTRO, POOL };
})();
