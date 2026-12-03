import { midiToHz } from './Theory.js';

// Synthesised instruments for the score (no samples to download). Every voice is short-lived
// except the pad, which retunes its persistent oscillators with glides.
// Routing: voice -> section bus -> (dry + reverb send + tape delay send) -> mode bus.

function impulse(ctx, seconds = 3.2, decay = 2.6) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Early diffuse build, then a dark exponential tail.
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (t < .012 ? t / .012 : 1) * (c ? .96 : 1);
    }
  }
  return buffer;
}

export class Orchestra {
  constructor(ctx, output) {
    this.ctx = ctx;
    this.out = ctx.createGain(); this.out.connect(output);
    // Space: a warm hall plus a slightly wobbling tape echo (dub-like, very quiet).
    this.reverb = ctx.createConvolver(); this.reverb.buffer = impulse(ctx);
    const reverbTone = ctx.createBiquadFilter(); reverbTone.type = 'lowpass'; reverbTone.frequency.value = 3800;
    this.reverbSend = ctx.createGain(); this.reverbSend.gain.value = 1;
    this.reverbSend.connect(this.reverb); this.reverb.connect(reverbTone); reverbTone.connect(this.out);
    this.delay = ctx.createDelay(2); this.delay.delayTime.value = .47;
    const feedback = ctx.createGain(); feedback.gain.value = .38;
    const delayTone = ctx.createBiquadFilter(); delayTone.type = 'bandpass'; delayTone.frequency.value = 1300; delayTone.Q.value = .6;
    this.delaySend = ctx.createGain();
    this.delaySend.connect(this.delay); this.delay.connect(delayTone); delayTone.connect(feedback); feedback.connect(this.delay);
    delayTone.connect(this.out);
    const wow = ctx.createOscillator(), wowDepth = ctx.createGain();
    wow.frequency.value = .23; wowDepth.gain.value = .0035; wow.connect(wowDepth); wowDepth.connect(this.delay.delayTime); wow.start();
    this.wow = wow;
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.section = {};
    for (const [name, dry, verb, echo] of [['lead', .8, .42, .22], ['keys', .7, .4, .1], ['pad', .6, .65, 0], ['bass', .9, .08, 0], ['perc', .75, .18, .06]]) {
      const bus = ctx.createGain();
      const d = ctx.createGain(); d.gain.value = dry; bus.connect(d); d.connect(this.out);
      const r = ctx.createGain(); r.gain.value = verb; bus.connect(r); r.connect(this.reverbSend);
      if (echo) { const e = ctx.createGain(); e.gain.value = echo; bus.connect(e); e.connect(this.delaySend); }
      this.section[name] = bus;
    }
    this.pad = this.createPad();
    this.nodes = new Set();
  }

  track(source, stopAt, ...extra) {
    this.nodes.add(source);
    source.onended = () => { this.nodes.delete(source); source.disconnect(); for (const node of extra) node.disconnect(); };
    source.stop(stopAt);
  }

  env(gain, time, peak, attack, decay, hold = 0) {
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    if (hold) gain.gain.setValueAtTime(peak, time + attack + hold);
    gain.gain.setTargetAtTime(0, time + attack + hold, decay / 4);
  }

  // Kalimba / soft mallet: fundamental, an inharmonic tine partial that dies fast, a little click.
  pluck(midi, time, velocity = .8, { bus = 'lead', bright = 1, length = 1.6 } = {}) {
    const ctx = this.ctx, f = midiToHz(midi), out = ctx.createGain();
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = Math.min(9000, f * (5 + 5 * bright * velocity));
    out.connect(tone); tone.connect(this.section[bus]);
    this.env(out, time, .22 * velocity, .004, length);
    const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = f;
    const b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = f * 5.43;
    const bg = ctx.createGain(); this.env(bg, time, .35 * velocity * bright, .002, .14);
    const c = ctx.createOscillator(); c.type = 'triangle'; c.frequency.value = f * 2.01;
    const cg = ctx.createGain(); this.env(cg, time, .18 * velocity, .003, .5);
    a.connect(out); b.connect(bg); bg.connect(out); c.connect(cg); cg.connect(out);
    for (const o of [a, b, c]) o.start(time);
    this.track(a, time + length + .2, out, tone); this.track(b, time + .5, bg); this.track(c, time + length, cg);
  }

  // Electric piano (2-op FM): the bell index decays faster than the body; soft keys, not plastic.
  epiano(midi, time, velocity = .7, duration = 1.5) {
    const ctx = this.ctx, f = midiToHz(midi);
    const carrier = ctx.createOscillator(); carrier.frequency.value = f;
    const mod = ctx.createOscillator(); mod.frequency.value = f;
    const index = ctx.createGain();
    index.gain.setValueAtTime(f * 1.4 * velocity, time); index.gain.setTargetAtTime(f * .12, time, .25);
    mod.connect(index); index.connect(carrier.frequency);
    const out = ctx.createGain(); out.connect(this.section.keys);
    this.env(out, time, .085 * velocity, .006, 1.4, duration * .6);
    carrier.connect(out);
    carrier.start(time); mod.start(time);
    const end = time + duration + 1.6;
    this.track(carrier, end, out); this.track(mod, end, index);
  }

  // Ambient pad: 4 voices x 2 detuned saws through one breathing low-pass.
  createPad() {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700; filter.Q.value = .5;
    const gain = ctx.createGain(); gain.gain.value = 0;
    filter.connect(gain); gain.connect(this.section.pad);
    const lfo = ctx.createOscillator(), lfoDepth = ctx.createGain();
    lfo.frequency.value = .07; lfoDepth.gain.value = 180; lfo.connect(lfoDepth); lfoDepth.connect(filter.frequency); lfo.start();
    const voices = [];
    for (let v = 0; v < 4; v++) {
      const pair = [-7, 7].map((cents) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = cents + (v - 1.5) * 2;
        const g = ctx.createGain(); g.gain.value = .045; o.connect(g); g.connect(filter); o.start(); return o;
      });
      voices.push(pair);
    }
    return { filter, gain, voices, lfo };
  }

  padChord(midis, time, glide = 1.4) {
    this.pad.voices.forEach((pair, v) => {
      const m = midis[v % midis.length] + (v >= midis.length ? 12 : 0);
      for (const o of pair) o.frequency.setTargetAtTime(midiToHz(m), time, glide / 3);
    });
  }

  padLevel(level, brightness, time, lag = 2.5) {
    this.pad.gain.gain.setTargetAtTime(level, time, lag / 3);
    this.pad.filter.frequency.setTargetAtTime(380 + brightness * 1900, time, lag / 3);
  }

  bass(midi, time, velocity = .8, duration = 1) {
    const ctx = this.ctx, f = midiToHz(midi);
    const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = f;
    const b = ctx.createOscillator(); b.type = 'triangle'; b.frequency.value = f * 2;
    const bg = ctx.createGain(); bg.gain.value = .18;
    const out = ctx.createGain(); out.connect(this.section.bass);
    this.env(out, time, .3 * velocity, .018, .5, duration * .7);
    a.connect(out); b.connect(bg); bg.connect(out);
    a.start(time); b.start(time);
    this.track(a, time + duration + .6, out); this.track(b, time + duration + .6, bg);
  }

  noiseHit(time, { type = 'highpass', frequency = 6000, q = .7, peak = .08, decay = .05, bus = 'perc' }) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noise; src.playbackRate.value = .8 + Math.random() * .4;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
    const g = ctx.createGain(); this.env(g, time, peak, .002, decay);
    src.connect(filter); filter.connect(g); g.connect(this.section[bus]);
    src.start(time, Math.random() * .8); this.track(src, time + decay * 3 + .05, filter, g);
  }

  shaker(time, velocity = .6) { this.noiseHit(time, { frequency: 6500 + Math.random() * 2500, peak: .05 * velocity, decay: .045 + Math.random() * .03 }); }
  rim(time, velocity = .6) {
    this.noiseHit(time, { type: 'bandpass', frequency: 1800 + Math.random() * 300, q: 3.5, peak: .14 * velocity, decay: .04 });
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 820 + Math.random() * 40; o.connect(g); g.connect(this.section.perc);
    this.env(g, time, .05 * velocity, .001, .03); o.start(time); this.track(o, time + .15, g);
  }
  kick(time, velocity = .8) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, time); o.frequency.exponentialRampToValueAtTime(46, time + .12);
    o.connect(g); g.connect(this.section.perc);
    this.env(g, time, .42 * velocity, .003, .32); o.start(time); this.track(o, time + .5, g);
  }

  destroy() {
    for (const node of this.nodes) { try { node.stop(); } catch { /* ended */ } }
    this.nodes.clear();
    for (const pair of this.pad.voices) for (const o of pair) { try { o.stop(); } catch { /* ended */ } }
    try { this.pad.lfo.stop(); this.wow.stop(); } catch { /* ended */ }
    this.out.disconnect();
  }
}
