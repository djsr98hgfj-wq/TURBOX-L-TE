/* TURBOX LİTE music: a small synthesised band (kick, snare, hats, bass, chords and a lead) playing
   looping tunes, one for the hub and one per kind of world. Nothing is loaded; notes are scheduled
   a moment ahead on the Web Audio clock. The Müzik setting turns it off. */
(function () {
  'use strict';
  const TB = window.TB, A = TB.audio;
  const S = () => TB.save;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // a tune: tempo, chord roots (semitones from the key) with major/minor, lead pattern over 16 steps (degree in chord, -1 = rest)
  const TUNES = {
    home: { bpm: 100, key: 60, chords: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], lead: [0, -1, 1, -1, 2, -1, 1, -1, 3, -1, 2, -1, 1, -1, -1, -1], drums: 'soft', lv: 0.8 },
    play: { bpm: 118, key: 57, chords: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], lead: [0, 1, 2, -1, 2, 1, 3, -1, 2, -1, 1, 2, 0, -1, -1, -1], drums: 'full', lv: 0.9 },
    run: { bpm: 140, key: 62, chords: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], lead: [2, -1, 2, 3, 2, -1, 1, -1, 0, -1, 1, 2, 3, -1, 2, -1], drums: 'fast', lv: 0.85 },
    party: { bpm: 128, key: 55, chords: [[0, 'M'], [5, 'M'], [9, 'm'], [7, 'M']], lead: [0, -1, 2, -1, 1, 3, -1, 2, 0, -1, 2, -1, 3, 2, 1, -1], drums: 'full', lv: 0.9 },
  };
  const M = (TB.music = { cur: 'home', want: 'home', step: 0, bar: 0, next: 0, out: null, vol: 1, timer: 0 });

  function voice(f, t, d, type, v, dest) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + d + 0.03);
  }
  function kick(t, dest, v) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.25);
  }
  function hiss(t, d, f, v, dest, type) {
    const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.nb; fl.type = type || 'highpass'; fl.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02);
  }

  function playStep(T, t) {
    const out = M.out, i = M.step, sp = 60 / T.bpm / 4;
    const ch = T.chords[M.bar % T.chords.length], root = T.key + ch[0], third = ch[1] === 'm' ? 3 : 4;
    const tones = [0, third, 7, 12];
    // drums
    if (T.drums !== 'soft' || i % 8 === 0) { if (i % 4 === 0) kick(t, out, T.drums === 'soft' ? 0.35 : 0.55); }
    if (i % 8 === 4) hiss(t, T.drums === 'soft' ? 0.08 : 0.14, T.drums === 'soft' ? 2500 : 1600, T.drums === 'soft' ? 0.06 : 0.13, out, 'bandpass');
    if (i % 2 === 1 || T.drums === 'fast') hiss(t, 0.035, 7000, i % 4 === 2 ? 0.05 : 0.03, out);
    // bass: root on the beat, octave pops
    if (i % 4 === 0 || (T.drums !== 'soft' && i % 8 === 6)) voice(midi(root - 24 + (i % 8 === 6 ? 12 : 0)), t, sp * 2.6, 'triangle', 0.22, out);
    // chord pad on each bar
    if (i === 0) for (const n of [0, third, 7]) voice(midi(root - 12 + n), t, sp * 15, 'sine', 0.045, out);
    // lead
    const L = T.lead[i];
    if (L >= 0) voice(midi(root + 12 + tones[L]), t, sp * 1.7, 'square', 0.028, out);
    if (L >= 0 && T.drums !== 'soft') voice(midi(root + 24 + tones[L]), t + 0.004, sp * 1.2, 'triangle', 0.018, out);
  }

  function tick() {
    if (!A.ctx || A.ctx.state !== 'running' || !S() || !S().set.snd || !S().set.mus || document.hidden) { M.next = 0; fade(0); return; }
    if (!M.out) {
      M.out = A.ctx.createGain();
      M.out.gain.value = 0.0001;
      M.out.connect(A.out);
    }
    fade(M.vol * 0.3 * (TUNES[M.cur].lv || 1));
    const c = A.ctx;
    if (!M.next || M.next < c.currentTime) M.next = c.currentTime + 0.06;
    while (M.next < c.currentTime + 0.25) {
      const T = TUNES[M.cur];
      try { playStep(T, M.next); } catch (e) { /* audio node limits on old phones: skip a step */ }
      M.next += 60 / T.bpm / 4;
      M.step = (M.step + 1) % 16;
      if (M.step === 0) M.bar++;
      // a new tune starts on the next beat
      if (M.want !== M.cur && M.step % 4 === 0) { M.cur = M.want; M.bar = 0; M.step = 0; }
    }
  }
  let faded = -1;
  function fade(v) {
    if (!M.out || Math.abs(v - faded) < 0.001) return;
    faded = v;
    const t = A.ctx.currentTime;
    M.out.gain.cancelScheduledValues(t);
    M.out.gain.setTargetAtTime(Math.max(0.0001, v), t, 0.25);
  }
  M.set = function (name) { if (TUNES[name]) M.want = name; };
  M.duck = function (k) { M.vol = k; };
  M.timer = setInterval(tick, 90);
})();
