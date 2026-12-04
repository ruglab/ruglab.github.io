import { music } from './music/MusicEngine.js';

// VCR / tape sound effects, synthesised on the music engine's AudioContext (it is unlocked by
// the same user gesture). Silent until then, and when muted.
let bus = null, noiseBuffer = null;

function ready() {
  const ctx = music.ctx;
  if (!ctx || ctx.state === 'closed' || music.muted) return null;
  if (!bus || bus.context !== ctx) {
    bus = ctx.createGain(); bus.gain.value = .55; bus.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

function noise(ctx, t, dur, { type = 'bandpass', freq = 2000, q = .8, gain = .3, attack = .005, release = dur } = {}) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setTargetAtTime(0, t + Math.max(attack, dur - release), release / 4 + .001);
  src.connect(f); f.connect(g); g.connect(bus);
  src.start(t, Math.random()); src.stop(t + dur + release + .1);
  return { f, g };
}

function tone(ctx, t, dur, { type = 'sine', freq = 100, to = freq, gain = .2, attack = .005 } = {}) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .05);
}

// Mechanical clunk: low body thump + a bright latch click.
function clunk(ctx, t, weight = 1) {
  tone(ctx, t, .12, { freq: 140 * weight, to: 55, gain: .5 * weight });
  noise(ctx, t, .03, { freq: 3200, q: 2, gain: .35 * weight, release: .03 });
  noise(ctx, t + .045, .02, { freq: 5200, q: 3, gain: .18 * weight, release: .02 });
}

export const tapeSfx = {
  // Cassette pushed in, carriage drops, heads thread, drum spins up.
  insert() {
    const ctx = ready(); if (!ctx) return;
    const t = ctx.currentTime + .02;
    noise(ctx, t, .35, { freq: 900, q: .6, gain: .12, attack: .05, release: .1 });        // slide
    clunk(ctx, t + .32, 1.1);                                                               // drop
    for (let i = 0; i < 7; i++) noise(ctx, t + .55 + i * .07 + Math.random() * .02, .015, { freq: 4000, q: 4, gain: .08 }); // gears
    const m = ctx.createOscillator(), mf = ctx.createBiquadFilter(), mg = ctx.createGain();
    m.type = 'sawtooth'; m.frequency.setValueAtTime(18, t + .5); m.frequency.exponentialRampToValueAtTime(58, t + 1.5);
    mf.type = 'lowpass'; mf.frequency.value = 420; mg.gain.setValueAtTime(0, t + .5);
    mg.gain.linearRampToValueAtTime(.09, t + 1.1); mg.gain.setTargetAtTime(0, t + 1.7, .2);
    m.connect(mf); mf.connect(mg); mg.connect(bus); m.start(t + .5); m.stop(t + 2.6);      // drum motor
    clunk(ctx, t + 1.55, .55);                                                              // PLAY engages
  },
  // RF snow between blue screen and picture lock.
  snow(duration = .9) {
    const ctx = ready(); if (!ctx) return;
    const t = ctx.currentTime;
    noise(ctx, t, duration, { type: 'highpass', freq: 1200, q: .3, gain: .16, attack: .01, release: .12 });
    tone(ctx, t, duration, { type: 'square', freq: 59.94, to: 59.94, gain: .02 });
  },
  // A patch of the rug just came clean: a soft bell, climbing a pentatonic step per streak.
  spotClean(streak = 0) {
    const ctx = ready(); if (!ctx) return;
    const t = ctx.currentTime + .01, scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const f = 880 * 2 ** (scale[Math.min(scale.length - 1, streak)] / 12);
    tone(ctx, t, .55, { freq: f, gain: .07, attack: .004 });
    tone(ctx, t, .35, { freq: f * 2.01, gain: .025, attack: .004 });
    noise(ctx, t, .05, { type: 'highpass', freq: 7000, q: .5, gain: .04, release: .05 });
  },
  hover() {
    const ctx = ready(); if (!ctx) return;
    noise(ctx, ctx.currentTime, .012, { freq: 6000, q: 5, gain: .05 });
  },
  press() {
    const ctx = ready(); if (!ctx) return;
    clunk(ctx, ctx.currentTime + .01, .8);
  },
  // Tracking glitch: a burst of chewed-tape hiss with a dropping whine.
  glitch(strange = false) {
    const ctx = ready(); if (!ctx) return;
    const t = ctx.currentTime;
    noise(ctx, t, strange ? .8 : .35, { type: 'bandpass', freq: 1800, q: .5, gain: strange ? .14 : .08, release: .2 });
    if (strange) tone(ctx, t, .9, { type: 'sawtooth', freq: 1400, to: 90, gain: .025 });
  },
};
