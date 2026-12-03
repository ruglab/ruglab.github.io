// Pure music theory for RUG LAB's score: no WebAudio here, so it is testable in Node.
// Key of D major. Chords carry a tension value; the work score walks toward the tension the
// game asks for, and a pending resolution forces a cadence home (V -> I, or the warm iv -> I).

export const TONIC = 62; // D4
export const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);

// Semitones from the tonic; `tones` from the chord root. Extended voicings keep it warm, not cheesy.
export const CHORDS = {
  I:    { root: 0,  tones: [0, 4, 7, 11, 14], tension: 0 },    // Dmaj9
  vi:   { root: 9,  tones: [0, 3, 7, 10, 14], tension: .25 },  // Bm9
  IV:   { root: 5,  tones: [0, 4, 7, 11, 14], tension: .3 },   // Gmaj9
  ii:   { root: 2,  tones: [0, 3, 7, 10, 14], tension: .45 },  // Em9
  iii:  { root: 4,  tones: [0, 3, 7, 10], tension: .5 },       // F#m7
  bVII: { root: 10, tones: [0, 4, 7, 14], tension: .55 },      // Cadd9 (borrowed)
  iv:   { root: 5,  tones: [0, 3, 7, 9], tension: .6 },        // Gm6 (borrowed, bittersweet)
  Vsus: { root: 7,  tones: [0, 5, 7, 10, 14], tension: .8 },   // A9sus4
  V:    { root: 7,  tones: [0, 4, 7, 10], tension: .9 },       // A7
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTATONIC = [0, 2, 4, 7, 9];

// Seeded PRNG so a job's score is reproducible; Box-Muller for human timing.
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  next.gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, next()))) * Math.cos(2 * Math.PI * next());
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

// Pitch classes allowed for melody over a chord: chord tones plus pentatonic notes that do not
// rub a semitone against the chord (so the borrowed iv still sounds deliberate).
export function melodyPitches(chordName) {
  const c = CHORDS[chordName];
  const chord = c.tones.map((t) => (c.root + t) % 12);
  const safe = PENTATONIC.filter((p) => chord.every((q) => { const d = Math.abs(p - q) % 12; return d !== 1 && d !== 11; }));
  return [...new Set([...chord, ...safe])].sort((a, b) => a - b);
}

export function chordMidi(chordName, base = TONIC - 12) {
  const c = CHORDS[chordName];
  return c.tones.map((t) => base + c.root + t);
}

// Pad voicing near the previous one (smooth voice leading): each tone moved by octaves toward
// the centre of the previous voicing.
export function voiceLead(chordName, previous = null, centre = TONIC - 5) {
  const target = previous?.length ? previous.reduce((a, b) => a + b, 0) / previous.length : centre;
  return chordMidi(chordName, 0).map((m) => {
    let v = m % 12 + 12 * Math.round((target - (m % 12)) / 12);
    while (v < target - 7) v += 12;
    while (v > target + 7) v -= 12;
    return v;
  }).sort((a, b) => a - b);
}

// Next chord: wander toward the requested tension; a pending resolution takes the cadence path.
export function nextChord(current, { tension = .4, resolving = false, random = Math.random } = {}) {
  if (resolving) {
    if (current === 'V' || current === 'Vsus' || current === 'iv') return 'I';
    if (current === 'IV' || current === 'ii' || current === 'bVII') return random() < .65 ? 'Vsus' : 'iv';
    return random() < .5 ? 'IV' : 'ii';
  }
  if (current === 'Vsus' && random() < .5) return 'V'; // let the sus resolve inside the dominant
  const names = Object.keys(CHORDS).filter((n) => n !== current && n !== 'V');
  const weights = names.map((n) => {
    const near = 1 - Math.min(1, Math.abs(CHORDS[n].tension - tension) * 1.6);
    const home = n === 'I' ? .35 : 0; // the tonic is always a little attractive
    return Math.max(.03, near + home);
  });
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < names.length; i++) { r -= weights[i]; if (r <= 0) return names[i]; }
  return names[names.length - 1];
}

// Motif: a short contour (scale steps) and rhythm (onsets in beats inside a 2-bar window).
// It repeats and mutates slowly: familiar enough to hum, never a loop you can count.
export function createMotif(random) {
  const lengths = [3, 4, 4, 5, 6];
  const n = random.pick(lengths);
  const grid = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.75, 5, 5.5, 6, 6.5];
  const onsets = new Set([0]);
  while (onsets.size < n) onsets.add(random.pick(grid));
  const rhythm = [...onsets].sort((a, b) => a - b);
  const steps = rhythm.map((_, i) => (i ? random.pick([-2, -1, -1, 1, 1, 2, 3, -3]) : 0));
  return { rhythm, steps, start: random.pick([2, 3, 4]) };
}

export function mutateMotif(motif, random) {
  const m = { rhythm: [...motif.rhythm], steps: [...motif.steps], start: motif.start };
  const i = 1 + Math.floor(random() * Math.max(1, m.steps.length - 1));
  if (random() < .6) m.steps[i] = random.pick([-2, -1, 1, 2, 3]);
  else if (random() < .5 && m.rhythm.length > 3) { m.rhythm.splice(i, 1); m.steps.splice(i, 1); }
  else m.start = Math.max(0, Math.min(5, m.start + random.pick([-1, 1])));
  return m;
}

// Realise a motif over a chord: walk the allowed pitch set by steps (index space), in a register.
export function realiseMotif(motif, chordName, register = TONIC + 12) {
  const pcs = melodyPitches(chordName);
  const ladder = [];
  for (let o = -1; o <= 1; o++) for (const pc of pcs) ladder.push(register - 12 + o * 12 + pc);
  ladder.sort((a, b) => a - b);
  let idx = Math.min(ladder.length - 1, Math.max(0, ladder.findIndex((m) => m >= register) + motif.start));
  return motif.rhythm.map((beat, n) => {
    idx = Math.min(ladder.length - 1, Math.max(0, idx + motif.steps[n]));
    return { beat, midi: ladder[idx] };
  });
}

// Human timing: gaussian drift in seconds, bounded so it never reads as a mistake.
export function humanize(random, spread = .012, limit = .035) {
  return Math.max(-limit, Math.min(limit, random.gauss() * spread));
}

// Breathing tempo: slow sine plus a bounded random walk (no metronome feel).
export function rubato(baseBpm, seconds, drift = 0) {
  return baseBpm * (1 + .035 * Math.sin(seconds * 2 * Math.PI / 37) + .015 * Math.sin(seconds * 2 * Math.PI / 11.3) + drift);
}

export const SCALE = MAJOR;
