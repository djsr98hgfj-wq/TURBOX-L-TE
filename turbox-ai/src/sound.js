// ---------- Ses: arayüz efektleri, ortam sesleri ve besteci. Hepsi WebAudio ile üretilir, dosya yok ----------
const Ses = {
  c: null, efekt: null,
  ctx() {
    if (!this.c) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return null; try { this.c = new K(); } catch { return null; } this.efekt = this.c.createGain(); this.efekt.connect(this.c.destination); }
    if (this.c.state === 'suspended') this.c.resume().catch(() => {});
    return this.c;
  },
  nota(f, t, sure, { tur = 'sine', g = 0.2, son = f, hedef } = {}) {
    const c = this.c, o = c.createOscillator(), v = c.createGain();
    o.type = tur; o.frequency.setValueAtTime(f, t); if (son !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, son), t + sure);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(v); v.connect(hedef || this.efekt); o.start(t); o.stop(t + sure + 0.03);
  },
  // Efekt çalınamasa bile düğmenin asıl işi sürer
  cal(ad) { try { this.efektCal(ad); } catch (e) { console.warn('Ses efekti', e.message); } },
  efektCal(ad) {
    if (!A.efekt) return;
    // Tarayıcı ilk dokunuştan önce sese izin vermez
    if (!this.c && !(navigator.userActivation ? navigator.userActivation.hasBeenActive : true)) return;
    const c = this.ctx(); if (!c || c.state === 'closed') return;
    this.efekt.gain.value = A.efekt * 0.55; const t = c.currentTime + 0.005; const n = this.nota.bind(this);
    if (ad === 'tik') n(1320, t, 0.05, { g: 0.09, tur: 'triangle' });
    else if (ad === 'gez') n(880 + Math.random() * 90, t, 0.045, { g: 0.045 });
    else if (ad === 'gonder') { n(440, t, 0.12, { son: 880, g: 0.13 }); n(1320, t + 0.07, 0.16, { g: 0.07 }); }
    else if (ad === 'geldi') [659, 988, 1319].forEach((f, i) => n(f, t + i * 0.07, 0.34, { g: 0.09 }));
    else if (ad === 'ac') { n(330, t, 0.18, { son: 660, g: 0.09 }); n(990, t + 0.05, 0.2, { g: 0.045 }); }
    else if (ad === 'dinle') { n(523, t, 0.1, { g: 0.12 }); n(784, t + 0.09, 0.2, { g: 0.12 }); }
    else if (ad === 'sus') { n(784, t, 0.1, { g: 0.1 }); n(523, t + 0.09, 0.2, { g: 0.1 }); }
    else if (ad === 'hata') { n(220, t, 0.18, { g: 0.13, tur: 'triangle' }); n(165, t + 0.12, 0.26, { g: 0.13, tur: 'triangle' }); }
    else if (ad === 'basari') [523, 659, 784, 1047].forEach((f, i) => n(f, t + i * 0.09, 0.5, { g: 0.12 }));
    else if (ad === 'acilis') { [131, 196, 262, 392, 523].forEach((f, i) => n(f, t + i * 0.1, 2.1 - i * 0.2, { g: 0.09, tur: i < 2 ? 'triangle' : 'sine' })); n(1568, t + 0.62, 1.4, { g: 0.03 }); }
    else if (ad === 'alarm') for (let i = 0; i < 4; i++) { n(880, t + i * 0.42, 0.16, { g: 0.2 }); n(1175, t + i * 0.42 + 0.17, 0.2, { g: 0.2 }); }
  },
};

// ---------- Ortam sesleri: gürültüden süzülmüş yağmur, dalga, ateş, rüzgâr ----------
const Ortam = {
  acik: {},
  tur: { yagmur: 'Yağmur', dalga: 'Deniz', ates: 'Ateş', ruzgar: 'Rüzgâr', uzay: 'Uzay', beyaz: 'Beyaz gürültü' },
  gurultu(c, kahve) {
    const b = c.createBuffer(2, c.sampleRate * 4, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let s = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kahve) { s = (s + 0.02 * w) / 1.02; d[i] = s * 3.4; } else d[i] = w; } }
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; return n;
  },
  ac(ad, g = 0.5) {
    if (this.acik[ad]) { this.acik[ad].g.gain.linearRampToValueAtTime(g * 0.5, Ses.c.currentTime + 0.2); return; }
    const c = Ses.ctx(); if (!c) return;
    const cik = c.createGain(); cik.gain.value = 0; cik.gain.linearRampToValueAtTime(g * 0.5, c.currentTime + 1.2); cik.connect(c.destination);
    const d = []; let z = null;
    const suz = (tur, f, q = 0.7) => { const x = c.createBiquadFilter(); x.type = tur; x.frequency.value = f; x.Q.value = q; return x; };
    const lfo = (h, m, p) => { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = h; k.gain.value = m; o.connect(k); k.connect(p); o.start(); d.push(o); };
    const catirti = (olas, f, q, v) => { z = setInterval(() => { if (Math.random() > olas || document.hidden) return; const t = c.currentTime; const n = this.gurultu.kisa ||= (() => { const b = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate); const k = b.getChannelData(0); for (let i = 0; i < k.length; i++) k[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / k.length, 6); return b; })(); const s = c.createBufferSource(); s.buffer = n; const x = suz('bandpass', f * (0.6 + Math.random() * 0.9), q), y = c.createGain(); y.gain.value = v * (0.3 + Math.random()); s.connect(x); x.connect(y); y.connect(cik); s.start(t); }, 60); };
    if (ad === 'uzay') { [55, 82.4, 110.3, 164.6].forEach((f, i) => { const o = c.createOscillator(), v = c.createGain(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; v.gain.value = 0.13; lfo(0.04 + i * 0.023, 0.07, v.gain); lfo(0.11 + i * 0.03, 0.5, o.frequency); o.connect(v); v.connect(cik); o.start(); d.push(o); }); }
    else {
      const n = this.gurultu(c, ad !== 'yagmur' && ad !== 'beyaz'); d.push(n); const v = c.createGain();
      if (ad === 'yagmur') { const h = suz('highpass', 900), l = suz('lowpass', 7200); v.gain.value = 0.28; n.connect(h); h.connect(l); l.connect(v); catirti(0.7, 3400, 3, 0.35); }
      else if (ad === 'dalga') { const l = suz('lowpass', 620); v.gain.value = 0.75; lfo(0.09, 0.55, v.gain); lfo(0.09, 380, l.frequency); n.connect(l); l.connect(v); }
      else if (ad === 'ates') { const l = suz('lowpass', 380); v.gain.value = 0.5; lfo(0.6, 0.12, v.gain); n.connect(l); l.connect(v); catirti(0.32, 1700, 1.6, 1.4); }
      else if (ad === 'ruzgar') { const l = suz('bandpass', 420, 1.6); v.gain.value = 1.3; lfo(0.07, 240, l.frequency); lfo(0.13, 0.5, v.gain); n.connect(l); l.connect(v); }
      else { v.gain.value = 0.16; n.connect(v); }
      v.connect(cik); n.start();
    }
    this.acik[ad] = { g: cik, kapat: () => { clearInterval(z); cik.gain.cancelScheduledValues(c.currentTime); cik.gain.setValueAtTime(cik.gain.value, c.currentTime); cik.gain.linearRampToValueAtTime(0, c.currentTime + 0.6); setTimeout(() => { d.forEach((x) => { try { x.stop(); } catch { /* durmuş */ } }); cik.disconnect(); }, 800); } };
  },
  kapat(ad) { const x = this.acik[ad]; if (x) { x.kapat(); delete this.acik[ad]; } },
};

// ---------- Besteci: parça tanımını (JSON) çalar ve WAV'a çevirir ----------
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => { const m = String(n).trim().match(/^([A-Ga-g])([#b♯♭]?)(-?\d)$/); if (!m) return null; return 12 * (+m[3] + 1) + NOTA[m[1].toUpperCase()] + (/[#♯]/.test(m[2]) ? 1 : m[2] ? -1 : 0); };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const Beste = {
  calan: null,
  // Yapay zeka kötü biçim verse bile parça çalabilsin
  duzelt(p) {
    p = p && typeof p === 'object' ? p : {};
    const s = { ad: String(p.ad || 'Adsız beste').slice(0, 60), bpm: sinir(+p.bpm || 96, 50, 190), izler: [] };
    for (const z of (Array.isArray(p.izler) ? p.izler : []).slice(0, 6)) {
      const c = ['piyano', 'pad', 'bas', 'celesta', 'synth', 'yayli', 'davul'].includes(z.calgi) ? z.calgi : 'piyano';
      const n = []; let t = 0;
      for (const q of (Array.isArray(z.notalar) ? z.notalar : []).slice(0, 600)) {
        const [no, su, za] = Array.isArray(q) ? q : [q.nota, q.sure, q.zaman];
        const sure = sinir(+su || 1, 0.125, 16); const bas = Number.isFinite(+za) && za !== null && za !== undefined ? +za : t;
        for (const k of String(no).split(/[+,\s]+/)) { if (c === 'davul') { if (/^(kick|snare|hat|clap)$/i.test(k)) n.push([k.toLowerCase(), sure, bas]); } else { const m = midi(k); if (m !== null) n.push([sinir(m, 21, 108), sure, bas]); } }
        t = bas + sure;
      }
      if (n.length) s.izler.push({ calgi: c, ses: sinir(+z.ses || 0.7, 0.05, 1), notalar: n });
    }
    s.vurus = Math.min(256, Math.max(0, ...s.izler.flatMap((z) => z.notalar.map((n) => n[1] + n[2]))));
    return s;
  },
  // Yapay zeka olmadan da her seferinde farklı parça
  uret(ruh = 'sakin', olcu = 16) {
    const R = { sakin: [72, [0, 2, 4, 7, 9]], neseli: [118, [0, 2, 4, 5, 7, 9, 11]], epik: [92, [0, 2, 3, 5, 7, 8, 10]], huzunlu: [66, [0, 2, 3, 7, 8]], gizemli: [80, [0, 1, 4, 5, 7, 8, 11]], enerjik: [132, [0, 3, 5, 7, 10]] };
    const [bpm, dizi] = R[ruh] || R.sakin; const kok = 57 + Math.floor(Math.random() * 7);
    const yol = sec(R[ruh] && /epik|huzun|gizem|enerjik/.test(ruh) ? [[0, 8, 3, 10], [0, 5, 8, 7], [0, 3, 10, 8]] : [[0, 7, 9, 5], [0, 5, 9, 7], [0, 9, 5, 7]]);
    const minor = /epik|huzunlu|gizemli|enerjik/.test(ruh);
    const pad = [], bas = [], mel = [], dav = []; let d = Math.floor(dizi.length / 2) + dizi.length;
    const motif = Array.from({ length: 5 }, () => sec([0.5, 1, 1, 1.5, 0.5]));
    for (let o = 0; o < olcu; o++) {
      const k = kok + yol[Math.floor(o) % 4]; const uc = [0, minor && [0, 5, 7].includes(yol[o % 4]) ? 3 : 4, 7];
      uc.forEach((x) => pad.push([k + x, 4, o * 4]));
      bas.push([k - 24, 2, o * 4], [k - 24 + (o % 2 ? 7 : 0), 2, o * 4 + 2]);
      let t = 0, i = 0;
      while (t < 4) { const s = Math.min(4 - t, motif[i++ % motif.length]); if (Math.random() > 0.17) { d = sinir(d + sec([-2, -1, -1, 1, 1, 2]), dizi.length, dizi.length * 3 - 1); mel.push([kok + 12 * Math.floor(d / dizi.length) - 0 + dizi[d % dizi.length], s, o * 4 + t]); } t += s; }
      if (/neseli|epik|enerjik/.test(ruh)) for (let v = 0; v < 4; v++) { dav.push([v % 2 ? 'snare' : 'kick', 1, o * 4 + v], ['hat', 0.5, o * 4 + v], ['hat', 0.5, o * 4 + v + 0.5]); }
    }
    return { ad: `${ruh[0].toLocaleUpperCase('tr') + ruh.slice(1)} parça`, bpm, vurus: olcu * 4, izler: [{ calgi: 'pad', ses: 0.4, notalar: pad }, { calgi: 'bas', ses: 0.6, notalar: bas }, { calgi: sec(['piyano', 'celesta', 'synth']), ses: 0.7, notalar: mel }, ...(dav.length ? [{ calgi: 'davul', ses: 0.5, notalar: dav }] : [])] };
  },
  ses(c, hedef, calgi, m, t, s, g) {
    const f = typeof m === 'number' ? hz(m) : 0; const v = c.createGain(); v.connect(hedef);
    const osc = (tur, fr, k, son) => { const o = c.createOscillator(), y = c.createGain(); o.type = tur; o.frequency.value = fr; y.gain.value = k; o.connect(y); y.connect(v); o.start(t); o.stop(t + son); return o; };
    const zarf = (a, tepe, d, sur, r) => { v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(tepe * g, t + a); v.gain.exponentialRampToValueAtTime(Math.max(0.0002, sur * g), t + a + d); v.gain.setValueAtTime(Math.max(0.0002, sur * g), t + Math.max(a + d, s)); v.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + d, s) + r); return Math.max(a + d, s) + r + 0.05; };
    if (calgi === 'davul') {
      if (m === 'kick') { const e = zarf(0.002, 0.9, 0.2, 0.001, 0.05); const o = osc('sine', 130, 1, e); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); return; }
      const n = c.createBufferSource(); const b = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate), k = b.getChannelData(0); for (let i = 0; i < k.length; i++) k[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / k.length, m === 'hat' ? 14 : 5); n.buffer = b; const x = c.createBiquadFilter(); x.type = 'highpass'; x.frequency.value = m === 'hat' ? 7000 : 1400; n.connect(x); x.connect(v); v.gain.value = (m === 'hat' ? 0.22 : 0.5) * g; n.start(t); return;
    }
    if (calgi === 'pad') { const e = zarf(0.5, 0.16, 0.4, 0.12, 0.9); osc('sawtooth', f, 0.22, e).detune.value = -7; osc('sawtooth', f, 0.22, e).detune.value = 7; osc('sine', f / 2, 0.6, e); }
    else if (calgi === 'yayli') { const e = zarf(0.14, 0.2, 0.2, 0.15, 0.35); osc('sawtooth', f, 0.35, e); osc('triangle', f, 0.6, e).detune.value = 5; }
    else if (calgi === 'bas') { const e = zarf(0.01, 0.42, 0.2, 0.25, 0.12); osc('triangle', f, 1, e); osc('sine', f / 2, 0.4, e); }
    else if (calgi === 'celesta') { const e = zarf(0.004, 0.3, 0.9, 0.0004, 0.2); osc('sine', f, 1, e); osc('sine', f * 4, 0.16, e); osc('sine', f * 2, 0.24, e); }
    else if (calgi === 'synth') { const e = zarf(0.01, 0.17, 0.16, 0.1, 0.16); osc('square', f, 0.35, e); osc('sawtooth', f * 1.003, 0.3, e); }
    else { const e = zarf(0.004, 0.32, 0.7, 0.03, 0.3); osc('triangle', f, 0.9, e); osc('sine', f * 2, 0.26, e); osc('sine', f * 3, 0.1, e); }
  },
  zincir(c, hedef) {
    const g = c.createGain(); g.gain.value = 0.85; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 6800;
    const k = c.createDynamicsCompressor(); const d = c.createDelay(1); d.delayTime.value = 0.29; const y = c.createGain(); y.gain.value = 0.24; const f = c.createGain(); f.gain.value = 0.32;
    g.connect(l); l.connect(k); l.connect(d); d.connect(f); f.connect(d); d.connect(y); y.connect(k); k.connect(hedef); return g;
  },
  diz(p, c, g, bas, atla = 0) { const v = 60 / p.bpm; for (const z of p.izler) for (const [m, s, t] of z.notalar) { const o = t * v - atla; if (o >= -0.01) this.ses(c, g, z.calgi, m, bas + Math.max(0, o), s * v, z.ses); } },
  sure: (p) => p.vurus * 60 / p.bpm + 1.6,
  async cizim(p, sure) {
    const K = window.OfflineAudioContext || window.webkitOfflineAudioContext; const s = sure || this.sure(p);
    const c = new K(2, Math.ceil(s * 44100), 44100); const g = this.zincir(c, c.destination);
    const uz = p.vurus * 60 / p.bpm; for (let t = 0; t < s && uz > 0; t += uz) { const v = 60 / p.bpm; for (const z of p.izler) for (const [m, su, za] of z.notalar) if (t + za * v < s) this.ses(c, g, z.calgi, m, t + za * v, su * v, z.ses); }
    return c.startRendering();
  },
  async wav(p) { return wavYap(await this.cizim(p)); },
};
function wavYap(b) {
  const n = b.length, k = Math.min(2, b.numberOfChannels), v = new DataView(new ArrayBuffer(44 + n * k * 2)); const y = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  y(0, 'RIFF'); v.setUint32(4, 36 + n * k * 2, true); y(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, k, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * k * 2, true); v.setUint16(32, k * 2, true); v.setUint16(34, 16, true); y(36, 'data'); v.setUint32(40, n * k * 2, true);
  const d = Array.from({ length: k }, (_, i) => b.getChannelData(i)); let o = 44;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { v.setInt16(o, sinir(d[j][i], -1, 1) * 32767, true); o += 2; }
  return new Blob([v.buffer], { type: 'audio/wav' });
}
// Ham 16 bit PCM (Gemini sesi) → WAV
function pcmWav(u8, hizi = 24000) { const v = new DataView(new ArrayBuffer(44 + u8.length)); const y = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }; y(0, 'RIFF'); v.setUint32(4, 36 + u8.length, true); y(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hizi, true); v.setUint32(28, hizi * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); y(36, 'data'); v.setUint32(40, u8.length, true); new Uint8Array(v.buffer).set(u8, 44); return new Blob([v.buffer], { type: 'audio/wav' }); }
