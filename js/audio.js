// Synthesized sound effects and a tiny procedural music loop (no audio files).
const Audio = (() => {
  let ctx = null, master = null, sfxBus = null, musBus = null, muted = false;
  const last = {};
  let musicTimer = null, step = 0, theme = 0, nextTime = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85 * vs; sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.gain.value = 0.36 * vb;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      musBus.connect(lp); lp.connect(master);
    } catch (e) { ctx = null; }
  }

  function throttle(name, ms) {
    const t = performance.now();
    if (last[name] && t - last[name] < ms) return true;
    last[name] = t; return false;
  }

  function tone(freq, dur, type = 'square', vol = 0.2, slide = 0, bus = sfxBus, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }

  let noiseBuf = null;
  function noise(dur, vol = 0.3, freq = 1200, q = 1, when = 0) {
    if (!ctx) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + when;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur + 0.02);
  }

  let vb = 0.6, vs = 0.8;
  function setVol(b, s) { vb = b; vs = s; if (musBus) musBus.gain.value = 0.36 * vb; if (sfxBus) sfxBus.gain.value = 0.85 * vs; }
  const S = {
    // the shot's timbre follows the strongest element: fire=low saw, ice=bright sine, volt=buzzy square, venom=wobbly triangle, void=deep sine
    shoot(el) {
      if (throttle('shoot', 55)) return;
      const v = { fire: [520, 'sawtooth', 0.035], ice: [1320, 'sine', 0.06], volt: [990, 'square', 0.045], venom: [660, 'triangle', 0.07], void: [330, 'sine', 0.08] }[el] || [880, 'square', 0.05];
      tone(v[0] + Math.random() * v[0] * 0.12, 0.06, v[1], v[2], 0.5);
    },
    hit() { if (throttle('hit', 35)) return; tone(300 + Math.random() * 80, 0.05, 'triangle', 0.12, 0.6); },
    crit() { if (throttle('crit', 60)) return; tone(1400, 0.08, 'square', 0.08, 0.6); tone(2100, 0.06, 'triangle', 0.06, 0.8, sfxBus, 0.02); },
    block() { if (throttle('block', 70)) return; tone(900, 0.05, 'square', 0.05, 0.7); tone(1300, 0.04, 'triangle', 0.04, 0.9); },
    kill() { if (throttle('kill', 40)) return; noise(0.18, 0.25, 900, 0.8); tone(200, 0.15, 'sawtooth', 0.08, 0.4); },
    boom() { if (throttle('boom', 70)) return; noise(0.35, 0.45, 300, 0.6); tone(90, 0.3, 'sine', 0.3, 0.4); },
    zap() { if (throttle('zap', 70)) return; noise(0.08, 0.2, 4000, 3); tone(1800, 0.07, 'sawtooth', 0.05, 0.3); },
    freeze() { if (throttle('frz', 90)) return; tone(2400, 0.12, 'sine', 0.07, 1.4); tone(3000, 0.1, 'sine', 0.05, 1.2, sfxBus, 0.03); },
    hurt() { noise(0.25, 0.5, 500, 0.7); tone(160, 0.3, 'sawtooth', 0.2, 0.4); },
    dash() { noise(0.14, 0.18, 2200, 1.5); },
    coin() { if (throttle('coin', 45)) return; tone(1320, 0.06, 'square', 0.06); tone(1760, 0.1, 'square', 0.06, 1, sfxBus, 0.05); },
    ess() { if (throttle('ess', 50)) return; tone(660, 0.12, 'sine', 0.12, 1.5); tone(990, 0.12, 'sine', 0.08, 1.5, sfxBus, 0.04); },
    heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 1, sfxBus, i * 0.06)); },
    door() { tone(220, 0.3, 'triangle', 0.15, 2); noise(0.3, 0.12, 800, 0.5); },
    clear() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'square', 0.06, 1, sfxBus, i * 0.07)); },
    relic() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 1, sfxBus, i * 0.06)); },
    shake() { for (let i = 0; i < 6; i++) noise(0.07, 0.25, 3000 + i * 300, 2, i * 0.08); },
    recipe() { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'square', 0.07, 1, sfxBus, i * 0.08)); },
    boss() { tone(70, 1.2, 'sawtooth', 0.25, 0.5); noise(1.0, 0.3, 200, 0.5); },
    ebullet() { if (throttle('eb', 90)) return; tone(420, 0.05, 'sine', 0.04, 0.7); },
    buy() { tone(880, 0.08, 'square', 0.08); tone(1320, 0.12, 'square', 0.08, 1, sfxBus, 0.07); },
    deny() { tone(150, 0.15, 'square', 0.1); },
    click() { tone(700, 0.04, 'square', 0.05); },
    die() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.15, 0.9, sfxBus, i * 0.18)); },
    beat() { tone(60, 0.12, 'sine', 0.35, 0.7); tone(55, 0.14, 'sine', 0.3, 0.7, sfxBus, 0.16); },
    win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'square', 0.08, 1, sfxBus, i * 0.12)); },
  };

  // --- music: bass + arpeggio, minor-ish scales, one per floor ---
  const themes = [
    { root: 45, scale: [0, 3, 5, 7, 10], bpm: 112, prog: [0, 0, 3, 4] },   // A minor pent
    { root: 50, scale: [0, 2, 3, 7, 8], bpm: 104, prog: [0, 3, 0, 4] },    // D
    { root: 43, scale: [0, 3, 5, 6, 7, 10], bpm: 124, prog: [0, 2, 3, 1] }, // G blues
    { root: 47, scale: [0, 1, 5, 7, 8], bpm: 132, prog: [0, 1, 0, 4] },    // B phrygian-ish
    { root: 48, scale: [0, 2, 4, 7, 9], bpm: 92, prog: [0, 3, 4, 3] },     // bar: C major pent
    { root: 40, scale: [0, 1, 3, 6, 7, 10], bpm: 150, prog: [0, 1, 0, 3], boss: true }, // boss: E locrian-ish, fast
    { root: 53, scale: [0, 2, 4, 7, 9], bpm: 140, prog: [0, 3, 4, 0], happy: true },   // happy hour: F major pent, four on the floor
  ];
  // a fixed lead motif per theme (seeded), so each floor has a hook that repeats
  themes.forEach((th, i) => { let s = 1234 + i * 977; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); th.lead = Array.from({ length: 16 }, (_, k) => (k % 2 === 0 || r() < 0.25) && r() < 0.8 ? Math.floor(r() * 5) : -1); });
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function tick() {
    if (!ctx || muted) return;
    const th = themes[theme];
    const spb = 60 / th.bpm / 2; // eighth notes
    while (nextTime < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 16) % th.prog.length;
      const deg = th.prog[bar];
      const s = th.scale;
      const when = nextTime - ctx.currentTime;
      const st = step % 16;
      if (st % 4 === 0) tone(mtof(th.root - 12 + s[deg % s.length]), spb * 3.5, 'triangle', 0.5, 1, musBus, when);
      if (st % 2 === 0 || Math.random() < 0.3) {
        const idx = (deg + [0, 2, 4, 2, 1, 3, 4, 3][st % 8]) % s.length;
        const oct = 12 * (1 + ((st >> 3) & 1));
        tone(mtof(th.root + oct + s[idx]), spb * 0.9, 'square', 0.13, 1, musBus, when);
      }
      if (theme !== 4 && st % 4 === 2) noise(0.04, 0.05, 6000, 2, when);
      if (theme !== 4 && !th.boss) {
        if (th.happy ? st % 4 === 0 : st % 8 === 0) tone(58, 0.1, 'sine', 0.38, 0.45, musBus, when);
        if (st % 8 === 4) noise(0.08, 0.09, 1600, 1.2, when);
      }
      const ph = Math.floor(step / 16) % 4, ld = th.lead[st];
      if ((ph === 1 || ph === 3) && ld >= 0) tone(mtof(th.root + 24 + s[(deg + ld) % s.length]), spb * 1.6, theme === 4 ? 'sine' : 'triangle', 0.07, 1, musBus, when);
      if (th.boss) { if (st % 4 === 0) tone(55, 0.12, 'sine', 0.45, 0.5, musBus, when); if (st % 8 === 4) noise(0.09, 0.12, 1800, 1, when); if (st % 2 === 1) tone(mtof(th.root + s[(deg + 2) % s.length]), spb * 0.5, 'sawtooth', 0.05, 1, musBus, when); }
      nextTime += spb; step++;
    }
  }
  function music(n) {
    init(); if (!ctx) return;
    theme = n; step = 0; nextTime = ctx.currentTime + 0.05;
    if (!musicTimer) musicTimer = setInterval(tick, 80);
  }
  function toggle() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    if (!muted && ctx) nextTime = ctx.currentTime + 0.05;
    return muted;
  }
  return { init, S, music, toggle, setVol, get muted() { return muted; } };
})();
