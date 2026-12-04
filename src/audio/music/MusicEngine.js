import { Orchestra } from './Instruments.js';
import { TITLE_THEME } from './TitleTheme.js';
import { SCORES } from './Scores.js';
import { CHORDS, TONIC, rng, nextChord, voiceLead, createMotif, mutateMotif, realiseMotif, humanize, rubato } from './Theory.js';
import { GAME_CONFIG } from '../../core/GameConfig.js';

// RUG LAB score. Two modes on one orchestra:
//  - 'title': the hand-written hook, swung and humanised, with arrangement that changes per loop.
//  - 'work' : procedural ambient. Chords drift toward the tension the game reports (dirty, active
//    work = more tension and pulse); a clean sector asks for a cadence home; the finished job
//    gets a full resolution. No fixed grid: tempo breathes, notes lean, layers come and go.
// The scheduler looks ahead on the AudioContext clock (setInterval only wakes it up).

const cfg = () => GAME_CONFIG.music;
const swingAt = (fraction, swing) => (fraction < .5 ? fraction / .5 * swing : swing + (fraction - .5) / .5 * (1 - swing));

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.mode = null;
    this.requested = null;
    this.tension = .3;
    this.targetTension = .3;
    this.duck = 0;
    this.random = rng((Date.now() & 0xffffff) | 1);
    try { this.muted = localStorage.getItem('rug-lab-muted') === 'true'; } catch { this.muted = false; }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend().catch(() => {});
        else if (!this.muted) this.ctx.resume().catch(() => {});
      });
    }
  }

  // Must be called from a user gesture (autoplay policy).
  unlock() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        const ctx = this.ctx = new Audio({ latencyHint: 'playback' });
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
        this.master = ctx.createGain(); this.master.gain.value = 0;
        this.master.connect(comp); comp.connect(ctx.destination);
        this.modeGain = ctx.createGain(); this.modeGain.connect(this.master);
        this.orchestra = new Orchestra(ctx, this.modeGain);
        this.timer = setInterval(() => this.tick(), 30);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      this.applyVolume(1.5);
      if (this.requested && this.requested !== this.mode) this.switchTo(this.requested);
    } catch { this.destroy(); }
  }

  play(mode) {
    this.requested = mode;
    if (this.ctx && mode !== this.mode) this.switchTo(mode);
  }

  switchTo(mode) {
    const ctx = this.ctx, now = ctx.currentTime;
    const fade = this.mode ? 1.1 : 0;
    this.modeGain.gain.cancelScheduledValues(now);
    this.modeGain.gain.setTargetAtTime(0, now, fade / 4 || .01);
    this.mode = mode;
    // Start the new mode after the fade; it builds in on its own.
    this.beat = 0;
    this.nextBeat = now + fade + .08;
    this.modeGain.gain.setTargetAtTime(1, now + fade, mode === 'work' ? 1.6 : .25);
    this.work = null;
    this.score = null;
    this.drift = 0;
    this.modeStarted = now + fade;
  }

  setTension(value) { this.targetTension = Math.max(0, Math.min(1, value)); }
  setDuck(value) { this.duck = Math.max(0, Math.min(1, value)); }
  // level < 1: a sector came clean, cadence at the next phrase. level 1: the job is finished.
  resolve(level = .5) {
    if (!this.work) return;
    this.work.resolving = true;
    if (level >= 1) { this.work.finale = true; this.work.chordEnd = Math.min(this.work.chordEnd, this.beat + 1); }
  }

  // Chewed-tape warble for the footage glitch: the pad sags in pitch and the score dulls.
  warble(depth = .5) {
    if (!this.orchestra || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    for (const pair of this.orchestra.pad.voices) for (const o of pair) {
      const base = o.detune.value;
      o.detune.setTargetAtTime(base - 70 * depth, now, .06);
      o.detune.setTargetAtTime(base, now + .35 + depth * .4, .18);
    }
    this.modeGain.gain.setTargetAtTime(.55, now, .05);
    this.modeGain.gain.setTargetAtTime(1, now + .4 + depth * .4, .25);
  }

  setMuted(value) {
    this.muted = value;
    if (value) { this.applyVolume(.3); this.ctx?.suspend().catch(() => {}); }
    else this.unlock();
  }

  applyVolume(lag = .4) {
    if (!this.master) return;
    const level = this.muted ? 0 : cfg().volume * (1 - cfg().duckAmount * this.duck);
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, lag / 3);
  }

  tick() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.mode) return;
    const now = ctx.currentTime;
    if (this.nextBeat < now - .2) this.nextBeat = now + .05; // woke from a stall: never burst
    this.tension += (this.targetTension - this.tension) * .02;
    this.applyVolume(this.duck ? .5 : 1.2);
    while (this.nextBeat < now + cfg().lookahead) {
      const t = this.nextBeat - this.modeStarted;
      this.drift = Math.max(-.02, Math.min(.02, this.drift + humanize(this.random, .002, .004)));
      // The groove breathes less than the ambient score (a third of the rubato), but never locks.
      const score = SCORES[this.mode];
      const bpm = this.mode === 'title'
        ? TITLE_THEME.bpm + (rubato(TITLE_THEME.bpm, t, this.drift) - TITLE_THEME.bpm) * .35
        : score ? score.bpm + this.tension * score.tensionBpm + (rubato(score.bpm, t, this.drift) - score.bpm) * .4
          : rubato(cfg().workBpm + this.tension * cfg().workBpmTension, t, this.drift);
      const dur = 60 / bpm;
      if (this.mode === 'title') this.titleBeat(this.beat, this.nextBeat, dur);
      else if (score) score.beat(this, this.beat, this.nextBeat, dur);
      else this.workBeat(this.beat, this.nextBeat, dur);
      this.nextBeat += dur;
      this.beat++;
    }
  }

  // ---------------------------------------------------------------- title
  titleBeat(beat, time, dur) {
    const o = this.orchestra, r = this.random, theme = TITLE_THEME;
    const barIndex = Math.floor(beat / 4), bar = theme.bars[barIndex % 8], loop = Math.floor(barIndex / 8);
    const inBar = beat % 4, bar8 = barIndex % 8;
    const at = (b) => time + swingAt(b - Math.floor(b), theme.swing) * dur + (Math.floor(b) - inBar) * dur;
    const breakdown = loop % 4 === 3, intro = loop === 0 && bar8 < 2;
    const chord = bar.turn && inBar >= 2 ? bar.turn : bar.chord;
    if (inBar === 0 || (bar.turn && inBar === 2)) {
      this.titleVoicing = voiceLead(chord, this.titleVoicing, TONIC - 3);
      o.padChord(this.titleVoicing, time, .25);
      o.padLevel(breakdown ? .55 : .32, breakdown ? .25 : .5, time, 1);
      if (!intro) this.titleVoicing.forEach((m, n) => o.epiano(m, time + n * .012 + humanize(r, .006), .55 + r() * .15, 1.2));
    }
    // Lead hook (doubled an octave up on the second pass, on keys during the breakdown).
    if (!intro || bar8 >= 1) {
      for (const [b, midi, length] of bar.melody) {
        if (b < inBar || b >= inBar + 1) continue;
        const when = at(b) + humanize(r, .009), vel = .72 + r() * .2 - (b % 1 ? .08 : 0);
        if (breakdown) o.epiano(midi, when, vel * .9, length * dur);
        else o.pluck(midi, when, vel, { length: .6 + length * dur * 1.4 });
        if (loop % 4 === 1 && !breakdown) o.pluck(midi + 12, when + .018, vel * .4, { bright: .6, length: .8 });
      }
    }
    // Bass and keys answers.
    if (!(loop === 0 && bar8 < 2)) {
      const root = TONIC - 24 + CHORDS[chord].root;
      for (const [b, interval, length] of theme.bass) {
        if (b < inBar || b >= inBar + 1 || (breakdown && b > 0)) continue;
        if (b > 0 && r() < .18) continue; // the player sometimes leaves a gap
        o.bass(root + interval, at(b) + humanize(r, .008), .7 + r() * .2, length * dur);
      }
      if (!breakdown && inBar === 2 && r() < .55) {
        const v = this.titleVoicing.slice(1);
        v.forEach((m, n) => o.epiano(m + 12, at(2.5) + n * .01 + humanize(r, .006), .32, .35));
      }
    }
    // Groove: probabilities, ghost notes and leaning timing; drums enter at bar 3.
    if (!breakdown && !(loop === 0 && bar8 < 4)) {
      for (let e = 0; e < 2; e++) {
        const idx = inBar * 2 + e, b = inBar + e * .5, when = at(b);
        if (r() < theme.groove.kick[idx]) o.kick(when + humanize(r, .006), idx === 0 ? .9 : .6);
        if (r() < theme.groove.rim[idx]) o.rim(when + humanize(r, .01) + .006, .55 + r() * .25);
        if (r() < theme.groove.shaker[idx]) o.shaker(when + humanize(r, .012), e ? .9 : .55);
      }
    } else if (breakdown && inBar % 2 === 1 && r() < .7) o.shaker(at(inBar + .5), .5);
  }

  // ---------------------------------------------------------------- work (procedural ambient)
  newSection(w) {
    const r = this.random, t = this.tension;
    const roll = r() + (t - .45) * .8;
    w.section = roll < .3 ? 'breath' : roll < .85 ? 'flow' : 'pulse';
    w.sectionLeft = 3 + Math.floor(r() * 4);
  }

  workBeat(beat, time, dur) {
    const o = this.orchestra, r = this.random;
    if (!this.work) {
      this.work = { chord: 'I', chordEnd: beat, voicing: null, motif: createMotif(r), uses: 0, resolving: false, finale: false, sectionLeft: 0 };
      this.newSection(this.work); this.work.section = 'breath';
    }
    const w = this.work, t = this.tension;
    if (beat >= w.chordEnd) {
      // ---- chord change
      const previous = w.chord;
      w.chord = beat === 0 ? 'I' : nextChord(previous, { tension: t, resolving: w.resolving, random: r });
      const arrivedHome = w.resolving && w.chord === 'I' && previous !== 'I';
      const lengths = w.finale ? [4] : [6, 8, 8, 8, 10, 12];
      w.chordStart = beat; w.chordEnd = beat + (arrivedHome ? 12 : r.pick(lengths));
      if (--w.sectionLeft <= 0) this.newSection(w);
      w.voicing = voiceLead(w.chord, w.voicing);
      o.padChord(w.voicing, time, 1.8);
      const padLevel = w.section === 'breath' ? .26 : .32 + t * .12;
      o.padLevel(padLevel, .2 + t * .55 + (arrivedHome ? .25 : 0), time, 3);
      if (arrivedHome) this.resolution(w, time, dur);
      else {
        // Keys: a slow strum, sometimes rolled upward, never on every change.
        if (w.section !== 'breath' && r() < .6) {
          const up = r() < .7;
          w.voicing.forEach((m, n, list) => o.epiano(m + 12, time + (up ? n : list.length - n) * (.03 + r() * .03) + humanize(r, .01), .35 + r() * .2, dur * 4));
        }
        // Motif: repeats and mutates; a new one now and then (hummable, not a loop).
        if (w.section !== 'breath' && r() < .55 + t * .35) {
          if (++w.uses % 3 === 0) w.motif = mutateMotif(w.motif, r);
          if (w.uses > 8 + Math.floor(r() * 6)) { w.motif = createMotif(r); w.uses = 0; }
          const register = TONIC + 12 + (t > .6 ? 5 : 0);
          for (const note of realiseMotif(w.motif, w.chord, register)) {
            if (note.beat >= w.chordEnd - beat) continue;
            const lean = note.beat % 1 ? swingAt(note.beat % 1, .54 + r() * .06) - note.beat % 1 : 0;
            o.pluck(note.midi, time + (note.beat + lean) * dur + humanize(r, .018, .05), .5 + r() * .3, { length: 2.2 });
          }
        } else if (r() < .4) {
          // Breath: a lone, far-away tone from the chord.
          o.pluck(w.voicing[Math.floor(r() * w.voicing.length)] + 24, time + dur * (1 + r() * 2), .3, { bright: .4, length: 3 });
        }
        if (w.section === 'pulse' || t > .55) o.bass(TONIC - 24 + CHORDS[w.chord].root, time + humanize(r, .01), .55 + t * .3, dur * 3);
      }
    }
    // ---- per-beat organic pulse (only when the work is intense)
    const inChord = beat - w.chordStart;
    if (w.section === 'pulse' || t > .6) {
      const density = Math.max(0, t - .3) * 1.4;
      for (let e = 0; e < 2; e++) {
        if (r() < density * (e ? .85 : .5)) o.shaker(time + swingAt(e * .5, .58) * dur + humanize(r, .014), e ? .7 : .45);
      }
      if (inChord % 4 === 0 && r() < .5 + t * .4) o.kick(time + humanize(r, .008), .45 + t * .3);
      if (inChord % 4 === 2 && t > .7 && r() < .35) o.kick(time + dur * .5 + humanize(r, .01), .35);
      if (r() < t * .12) o.rim(time + dur * (r() < .5 ? .75 : .25) + humanize(r, .012), .35);
    }
  }

  resolution(w, time, dur) {
    const o = this.orchestra, r = this.random;
    // Arrival home: a rising sparkle over the tonic; the finale gets the full flourish and a held chord.
    const notes = [TONIC, TONIC + 4, TONIC + 7, TONIC + 11, TONIC + 14, TONIC + 16, TONIC + 19];
    const count = w.finale ? 7 : 4;
    for (let n = 0; n < count; n++) o.pluck(notes[n] + 12, time + n * dur * (w.finale ? .25 : .5) + humanize(r, .01), .55 + n * .04, { length: 2.6 });
    o.bass(TONIC - 24, time, .8, dur * 6);
    w.voicing.forEach((m, n) => o.epiano(m + 12, time + n * .04, .45, dur * 6));
    w.resolving = false;
    if (w.finale) { w.finale = false; w.section = 'breath'; w.sectionLeft = 3; this.targetTension = .1; this.tension = .15; }
  }

  destroy() {
    clearInterval(this.timer);
    this.orchestra?.destroy();
    this.ctx?.close().catch(() => {});
    this.ctx = null; this.mode = null;
  }
}

export const music = new MusicEngine();
