// A six-layer techno track, synthesised live. Each scanned item opens one layer. No samples.
export const BPM = 124;
export const STEP = 60 / BPM / 4;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// Am, F, C, G: melancholy enough for a train window.
const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 67], [55, 60, 64, 67], [55, 59, 62, 69]];
const ROOTS = [33, 29, 36, 31];
const LEAD = { 0: 76, 6: 74, 12: 72, 16: 71, 22: 72, 28: 69, 32: 67, 38: 69, 44: 72, 48: 71, 54: 67, 60: 69 };

export function createMusic() {
  let ctx, master, delay, noise, analyser, started = 0, step = 0, muted = false;
  const layers = {}, on = new Set();
  const names = ['vinyl', 'train', 'ring', 'gpu', 'taco', 'box', 'lead'];

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ctx.resume();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 5; squash.release.value = .18;
    master = ctx.createGain(); master.gain.value = muted ? 0 : .56;
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = .75;
    master.connect(squash).connect(analyser).connect(ctx.destination);
    // dotted-eighth echo
    delay = ctx.createGain();
    const d = ctx.createDelay(1), fb = ctx.createGain(), tone = ctx.createBiquadFilter();
    d.delayTime.value = STEP * 3; fb.gain.value = .42; tone.type = 'lowpass'; tone.frequency.value = 2600;
    delay.connect(d).connect(tone).connect(fb).connect(d); tone.connect(master);
    for (const n of names) { layers[n] = ctx.createGain(); layers[n].gain.value = on.has(n) ? 1 : 0; layers[n].connect(master); }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    started = ctx.currentTime + .06; step = 0;
    setInterval(schedule, 25);
    document.addEventListener('visibilitychange', () => { document.hidden ? ctx.suspend() : ctx.resume(); });
  }

  const env = (t, peak, decay, to, attack = .003) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
    g.connect(to); return g;
  };
  const tone = (type, f, t, len, to, slide) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide[0], t + slide[1]);
    o.connect(to); o.start(t); o.stop(t + len); return o;
  };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (t, type, f, peak, decay, to) => {
    const s = ctx.createBufferSource(); s.buffer = noise;
    s.connect(filter(type, f, .8, env(t, peak, decay, to, .001))); s.start(t, Math.random() * .5, decay + .05);
  };

  function play(n, t) {
    const s = n % 16, bar = (n >> 4) % 4, chord = CHORDS[bar], root = ROOTS[bar];
    if (on.has('vinyl')) {
      if (s % 4 === 0) { tone('sine', 150, t, .4, env(t, .95, .32, layers.vinyl), [44, .09]); hiss(t, 'highpass', 3000, .12, .012, layers.vinyl); }
      if (s % 4 === 2) tone('sawtooth', hz(root + 12), t, .24, filter('lowpass', 420, 5, env(t, .42, .17, layers.vinyl)));
    }
    if (on.has('train')) {                       // da-dum, da-dum over the rail joints
      const v = [.16, 0, .75, .2, .12, .16, .75, .3, .16, 0, .75, .2, .12, .35, .75, .4][s];
      if (v) hiss(t, 'highpass', 8200, v, s % 4 === 2 ? .09 : .03, layers.train);
      if (s % 8 === 0 || s % 8 === 3) hiss(t, 'bandpass', 310, .5, .06, layers.train);
    }
    if (on.has('ring') && s === 0) {             // underwater chords
      const len = STEP * 16, g = ctx.createGain(), f = filter('lowpass', 500, 3, g);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.075, t + len * .3); g.gain.linearRampToValueAtTime(.0001, t + len * 1.15);
      f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(1500, t + len * .55); f.frequency.linearRampToValueAtTime(350, t + len);
      g.connect(layers.ring);
      for (const m of chord) for (const cents of [-7, 8]) { const o = tone('sawtooth', hz(m), t, len * 1.2, f); o.detune.value = cents; }
    }
    if (on.has('gpu')) {
      const m = chord[[0, 2, 1, 3, 2, 0, 3, 1][n % 8]] + (s % 6 === 0 ? 24 : 12);
      const e = env(t, .13, .13, layers.gpu), f = filter('lowpass', 900 + 1500 * (1 + Math.sin(n * .05)), 9, e);
      tone('square', hz(m), t, .2, f); if (s % 3 === 0) e.connect(delay);
    }
    if (on.has('taco')) {
      const hit = { 0: 0, 3: 190, 6: 250, 7: 250, 10: 190, 11: 0, 13: 320, 14: 250 }[s];
      if (hit) tone('sine', hit * 1.35, t, .2, env(t, .34, .13, layers.taco), [hit, .05]);
      hiss(t, 'bandpass', 5600, s % 2 ? .10 : .04, .035, layers.taco);
    }
    if (on.has('box')) {
      if (s === 4 || s === 12) for (const d of [0, .011, .024]) hiss(t + d, 'bandpass', 1500, .5, d ? .13 : .02, layers.box);
      if (s === 15 || s === 9) hiss(t, 'bandpass', 2100, .13, .05, layers.box);
      if (s === 0 || s === 7 || s === 10) tone('sine', hz(root + 12) * 1.5, t, .5, env(t, .5, .38, layers.box), [hz(root + 12), .05]);
    }
    if (on.has('lead')) {
      const m = LEAD[n % 64];
      if (m) { const e = env(t, .2, .55, layers.lead, .008); tone('triangle', hz(m), t, .7, e); tone('sine', hz(m + 12), t, .7, filter('lowpass', 3000, 1, e)); e.connect(delay); }
    }
  }
  function schedule() {
    if (ctx.state !== 'running') return;
    if (started + step * STEP < ctx.currentTime - .2) step = Math.ceil((ctx.currentTime - started) / STEP);   // tab was asleep
    while (started + step * STEP < ctx.currentTime + .12) { play(step, Math.max(ctx.currentTime, started + step * STEP)); step++; }
  }

  const bins = new Uint8Array(128);
  return {
    start,
    beep(pitch) {
      if (!ctx) return;
      const t = ctx.currentTime + .01;
      tone('square', hz(81 + pitch), t, .1, env(t, .12, .08, master));
    },
    thud() { if (ctx && !muted) tone('sine', 190, ctx.currentTime, .2, env(ctx.currentTime, .22, .14, master), [90, .08]); },
    fanfare() {
      if (!ctx) return;
      [69, 72, 76, 81].forEach((m, i) => { const t = ctx.currentTime + .02 + i * STEP; const e = env(t, .16, .4, master); tone('square', hz(m), t, .5, filter('lowpass', 3500, 1, e)); e.connect(delay); });
    },
    set(name, open) {
      open ? on.add(name) : on.delete(name);
      if (ctx) layers[name].gain.setTargetAtTime(open ? 1 : 0, ctx.currentTime, .03);
    },
    mute(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : .56, ctx.currentTime, .03); },
    // Position in sixteenth-notes; keeps counting without sound so the visuals never stop.
    clock(now) { return ctx && ctx.state === 'running' ? Math.max(0, (ctx.currentTime - started) / STEP) : now / 1000 / STEP; },
    // Loudness 0..1 of band i out of n, or null when nothing is audible.
    band(i, n) {
      if (!analyser || muted || ctx.state !== 'running') return null;
      if (i === 0) analyser.getByteFrequencyData(bins);
      return bins[Math.floor(1 + 70 * (i / n) ** 1.6)] / 255;
    },
  };
}
