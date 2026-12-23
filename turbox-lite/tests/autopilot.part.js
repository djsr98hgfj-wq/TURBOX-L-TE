      const live = () => [...K.live.values()];
      const ground = (x, s) => { for (const D of live()) for (const g of D.strips) if (s >= g.s0 && s <= g.s1 && x >= g.x0 + 0.35 && x <= g.x1 - 0.35) return g; return null; };
      const blockedAt = (x, s, tt) => {
        for (const D of live()) {
          for (const h of D.hz) {
            if (h.dead || h.kind === 'log') continue;
            if (-h.z1 - 0.6 < s && -h.z0 + 0.6 > s && h.x0 - 0.55 < x && h.x1 + 0.55 > x) return true;
          }
          for (const m of D.mounds) if (-m.z1 - 0.5 < s && -m.z0 + 0.5 > s && m.x0 - 0.5 < x && m.x1 + 0.5 > x) return true;
          for (const bl of D.balls) {
            if (bl.gone) continue;
            if (bl.m === 'sweep') {
              if (Math.abs(bl.s - s) > 2) continue;
              const bx = bl.amp * Math.sin((2 * Math.PI * tt) / bl.per + bl.ph);
              if (Math.abs(bx - x) < bl.rad + 0.9) return true;
            } else if (Math.abs(bl.x - x) < bl.rad + 0.8 && s > bl.sEnd - 2 && s < bl.s0 + 2) return true;
          }
        }
        return false;
      };
      W.on.pad = ((o) => (bb, c) => { if (o) o(bb, c); if (bb === G.p) pads++; })(W.on.pad);
      window.autoPilot = function () {
        const pl = G.p;
        if (G.st === 'play' && K.phase === 'run') {
          const s = -pl.z, v = pl.speed || 9;
          // the free lane nearest to where you are, judged over the next stretch
          let bestX = null, bd = 1e9;
          for (let x = -HW + 0.6; x <= HW - 0.6; x += 0.25) {
            let ok = true;
            for (let d = 1.0; d <= 1.25 * v && ok; d += 0.5) {
              const ss = s + d, tt = W.t + d / v;
              if (blockedAt(x, ss, tt)) ok = false;
              else if (!ground(x, ss) && ![-4.5, -3, -1.5, 0, 1.5, 3, 4.5].some((q) => ground(q, ss))) { /* chasm everywhere = a gap to jump */ }
              else if (!ground(x, ss) && !(d > 3 && ground(x, ss + 3))) ok = false;
            }
            if (!ok) continue;
            const c = Math.abs(x - pl.x);
            if (c < bd) { bd = c; bestX = x; }
          }
          IN.jx = bestX == null ? 0 : Math.max(-1, Math.min(1, (bestX - pl.x) * 1.4));
          // jump: a log ahead, or the edge of a gap that is not right after a pad
          if (pl.onGround) {
            let jump = false;
            for (const D of live()) for (const h of D.hz) {
              if (h.kind !== 'log' || h.dead) continue;
              const d = -h.z1 - s;
              if (d > 0 && d < 0.28 * v + 0.4 && d > 0.18 * v - 0.2) jump = true;
            }
            const g = ground(pl.x, s);
            if (g && g.k !== 'pad' && !ground(pl.x, s + 0.25 * v) && !ground(pl.x, s + 0.6) ) jump = true;
            if (g && g.k !== 'pad') { const ahead = ground(pl.x, s + 0.9); if (!ahead && !(ground(pl.x, s + 0.9 + 0.2) )) jump = true; }
            if (jump) { IN.jump = true; IN.jumpHeld = true; jumps++; }
          } else if (pl.vy < 0) IN.jumpHeld = false;
        } else { IN.jx = 0; }
      };
