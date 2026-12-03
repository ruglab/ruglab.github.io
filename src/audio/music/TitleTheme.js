// "Faixa Limpa" — RUG LAB title theme. Hand-written hook in D major, 8 bars:
// I  vi  IV  Vsus/V | I  iii  IV  iv  (the borrowed minor iv turns each loop home with a sigh).
// Notes: [beat, midi, duration in beats]. Performed with swing and human timing by the engine.
export const TITLE_THEME = {
  bpm: 96,
  swing: .57,
  bars: [
    { chord: 'I',    melody: [[0, 69, .5], [.5, 66, .5], [1, 69, .5], [1.5, 71, .5], [2, 69, 1.25], [3.5, 74, .5]] },
    { chord: 'vi',   melody: [[0, 73, .75], [.75, 71, .25], [1, 69, .5], [1.5, 66, 1.5]] },
    { chord: 'IV',   melody: [[0, 67, .5], [.5, 71, .5], [1, 74, .5], [1.5, 76, .5], [2, 74, 1], [3, 71, .5], [3.5, 69, .5]] },
    { chord: 'Vsus', melody: [[0, 69, 1.5], [1.5, 67, .5], [2, 64, .5], [2.5, 66, .5], [3, 64, 1]], turn: 'V' },
    { chord: 'I',    melody: [[0, 69, .5], [.5, 66, .5], [1, 69, .5], [1.5, 71, .5], [2, 69, 1.25], [3.5, 78, .5]] },
    { chord: 'iii',  melody: [[0, 73, .5], [.5, 76, .5], [1, 78, 1], [2, 76, .5], [2.5, 73, .5], [3, 69, 1]] },
    { chord: 'IV',   melody: [[0, 71, .5], [.5, 74, .5], [1, 79, 1], [2, 78, .5], [2.5, 76, .5], [3, 74, 1]] },
    { chord: 'iv',   melody: [[0, 70, 1.5], [1.5, 69, .5], [2, 67, 1], [3, 64, .75]] },
  ],
  // Bass: root on 1, a pickup before 3, octave answer; varied by the engine per loop.
  bass: [[0, 0, 1.25], [1.5, 0, .5], [2.5, 7, .5], [3, 12, .75]],
  // Groove probabilities per 8th (0..7): kick, rim, shaker. The engine drops/adds hits organically.
  groove: {
    kick:   [1, 0, 0, .15, .55, .5, 0, .2],
    rim:    [0, 0, .9, 0, 0, 0, .9, .25],
    shaker: [.55, .9, .55, .9, .55, .9, .6, .95],
  },
};
