// Scene scores for RUG LAB, played on the same synthesised orchestra as the title and the work
// ambient (Instruments.js). Each score is a hand-written harmonic plan performed with human
// timing and probabilities, so it never loops identically:
//   night  : A minor. Slow heartbeat in the low end, a music box lost in tape echo; the dirtier
//            and later it gets (tension), the faster the heart and the busier the box.
//   door   : CAM 01. A rubbing drone (A against B flat), a wall clock, a held breath.
//   shift  : the morning after. Electric-piano jazz with brushes, like the answering machine
//            music of a 1997 shop. Swung, warm, a little tired.
//   ending : end of the tape. A slow dark chorale.
// A score is { bpm, swing, beat(engine, beat, time, dur) }. Pure timing data plus Orchestra calls.
import { humanize } from './Theory.js';

const swingAt = (fraction, swing) => (fraction < .5 ? fraction / .5 * swing : swing + (fraction - .5) / .5 * (1 - swing));

// ------------------------------------------------------------------ night (A minor)
const NIGHT = [
  { pad: [57, 60, 64, 71], bass: 45, scale: [69, 71, 72, 76, 79, 81, 84] },     // Am9
  { pad: [53, 57, 60, 64], bass: 41, scale: [69, 72, 76, 77, 79, 81, 84] },     // Fmaj7
  { pad: [50, 57, 60, 64], bass: 38, scale: [69, 72, 74, 76, 77, 81, 84] },     // Dm9
  { pad: [52, 57, 59, 62], bass: 40, scale: [69, 71, 74, 76, 81, 83], turn: [52, 56, 62, 65] }, // E7sus -> E7b9
  { pad: [57, 60, 64, 71], bass: 45, scale: [69, 71, 72, 76, 79, 81, 84] },     // Am9
  { pad: [55, 60, 64, 67], bass: 43, scale: [67, 72, 74, 76, 79, 84] },         // C/G
  { pad: [53, 59, 64, 69], bass: 41, scale: [69, 71, 72, 76, 77, 81, 83] },     // Fmaj7#11
  { pad: [52, 56, 62, 65], bass: 40, scale: [68, 71, 74, 76, 77, 80, 83] },     // E7b9
];

function night(e, beat, time, dur) {
  const o = e.orchestra, r = e.random, t = e.tension;
  const s = e.score ??= { last: 76 };
  const barLen = 8, bar = NIGHT[Math.floor(beat / barLen) % NIGHT.length], inBar = beat % barLen;
  if (inBar === 0) {
    o.padChord(bar.pad, time, 2.4);
    o.padLevel(.24 + t * .1, .12 + t * .35, time, 4);
    o.bass(bar.bass, time + humanize(r, .01), .5 + t * .25, dur * 6);
    if (r() < .5) bar.pad.forEach((m, n) => o.epiano(m, time + n * (.05 + r() * .05), .25, dur * 6));
  }
  if (bar.turn && inBar === 5) o.padChord(bar.turn, time, 1.2);
  // Heartbeat: lub-dub every two beats, every beat when the tension climbs.
  const every = t > .7 ? 1 : 2;
  if (t > .25 && inBar % every === 0) {
    o.kick(time + humanize(r, .006), .22 + t * .3);
    o.kick(time + .2 + humanize(r, .004), .14 + t * .2);
  }
  // Music box: stepwise wandering through the chord's scale, sparse at rest.
  for (let half = 0; half < 2; half++) {
    if (r() > .16 + t * .34) continue;
    const scale = bar.scale;
    let index = scale.reduce((best, m, n) => (Math.abs(m - s.last) < Math.abs(scale[best] - s.last) ? n : best), 0);
    index = Math.max(0, Math.min(scale.length - 1, index + (r() < .5 ? -1 : 1) * (r() < .75 ? 1 : 2)));
    s.last = scale[index];
    o.pluck(s.last + 12, time + swingAt(half * .5, .55) * dur + humanize(r, .02, .05), .32 + r() * .2, { bright: .55, length: 3.4 });
  }
  // Far away: a breath of noise like wind through the shutter.
  if (inBar === 4 && r() < .3) o.noiseHit(time, { type: 'bandpass', frequency: 500 + r() * 400, q: .8, peak: .03, decay: 1.8, bus: 'pad' });
}

// ------------------------------------------------------------------ door (CAM 01)
function door(e, beat, time, dur) {
  const o = e.orchestra, r = e.random, t = e.tension;
  const phrase = beat % 16;
  if (phrase === 0) {
    o.padChord([45, 52, 57, 58], time, 3);            // A E A Bb: the rub
    o.padLevel(.3, .1, time, 3);
    o.bass(33, time, .55, dur * 14);
  }
  if (phrase === 8) o.padChord([45, 52, 56, 57], time, 3); // G# A: the rub moves
  // Wall clock: tick, tock.
  o.noiseHit(time + humanize(r, .003), { type: 'bandpass', frequency: beat % 2 ? 2600 : 3300, q: 6, peak: .045, decay: .03 });
  // Held breath: a soft double beat every four.
  if (beat % 4 === 0) { o.kick(time, .26 + t * .1); o.kick(time + .22, .16); }
  // Now and then a lone low electric-piano note, a semitone away from comfort.
  if (phrase === 12 && r() < .6) o.epiano(r() < .5 ? 58 : 46, time + humanize(r, .02), .4, dur * 3);
}

// ------------------------------------------------------------------ shift (morning jazz, F major)
const SHIFT = [
  { pad: [57, 60, 64, 67], bass: [41, 48, 45, 40] },   // Fmaj9
  { pad: [53, 57, 60, 64], bass: [38, 45, 50, 42] },   // Dm9
  { pad: [58, 62, 65, 69], bass: [43, 50, 46, 47] },   // Gm9
  { pad: [58, 62, 64, 69], bass: [36, 43, 48, 40] },   // C13
  { pad: [55, 60, 64, 69], bass: [45, 52, 48, 51] },   // Am7
  { pad: [54, 57, 60, 63], bass: [38, 45, 42, 44] },   // D7b9
  { pad: [58, 62, 65, 69], bass: [43, 50, 46, 48] },   // Gm9
  { pad: [58, 60, 65, 67], bass: [36, 43, 47, 40] },   // C7sus
];

function shift(e, beat, time, dur) {
  const o = e.orchestra, r = e.random, swing = .6;
  const s = e.score ??= { phrase: null };
  const barIndex = Math.floor(beat / 4), bar = SHIFT[barIndex % SHIFT.length], inBar = beat % 4;
  const at = (offset) => time + swingAt(offset, swing) * dur;
  if (inBar === 0) {
    o.padChord(bar.pad, time, .6);
    o.padLevel(.12, .25, time, 1.5);
  }
  // Comping: Rhodes on 1 and the "and" of 2, sometimes pushed.
  if (inBar === 0 || (inBar === 1 && r() < .7)) {
    const when = inBar === 0 ? time : at(.5);
    bar.pad.forEach((m, n) => o.epiano(m, when + n * .008 + humanize(r, .006), .42 + r() * .12, dur * (inBar ? .9 : 1.4)));
  }
  // Walking bass: one note a beat, the last one leaning into the next bar.
  o.bass(bar.bass[inBar], time + humanize(r, .008), .62 + (inBar === 0 ? .12 : 0), dur * .92);
  // Brushes: swung eighths, kick feathered on 1, rim on 2 and 4.
  for (let half = 0; half < 2; half++) if (r() < (half ? .85 : .55)) o.shaker(at(half * .5) + humanize(r, .01), half ? .7 : .45);
  if (inBar === 0 && r() < .7) o.kick(time, .3);
  if (inBar % 2 === 1) o.rim(time + humanize(r, .008), .3 + r() * .12);
  // Melody: two-bar phrases on even bars, an answer (or silence) on the odd ones.
  if (inBar === 0) s.phrase = barIndex % 2 === 0 || r() < .4 ? bar.pad.map((m) => m + 12) : null;
  if (s.phrase && r() < .55) {
    const note = s.phrase[Math.floor(r() * s.phrase.length)] + (r() < .25 ? 2 : 0);
    o.epiano(note, at(r() < .5 ? 0 : .5) + humanize(r, .012), .5 + r() * .15, dur * (r() < .3 ? 1.5 : .6));
  }
}

// ------------------------------------------------------------------ ending (chorale)
const ENDING = [[57, 60, 64, 69, 45], [53, 57, 60, 65, 41], [50, 57, 62, 65, 38], [52, 56, 59, 64, 40]];

function ending(e, beat, time, dur) {
  const o = e.orchestra, r = e.random;
  if (beat % 4) { if (r() < .12) o.pluck(81 + (r() < .5 ? 3 : 0), time, .22, { bright: .3, length: 4 }); return; }
  const chord = ENDING[Math.floor(beat / 4) % ENDING.length];
  o.padChord(chord.slice(0, 4), time, 2);
  o.padLevel(.36, .18, time, 3);
  o.bass(chord[4], time, .6, dur * 3.6);
  chord.slice(0, 4).forEach((m, n) => o.epiano(m - 12, time + n * .07, .3, dur * 3.5));
}

export const SCORES = {
  night: { bpm: 58, tensionBpm: 14, beat: night },
  door: { bpm: 60, tensionBpm: 6, beat: door },
  shift: { bpm: 88, tensionBpm: 0, beat: shift },
  ending: { bpm: 50, tensionBpm: 0, beat: ending },
};
