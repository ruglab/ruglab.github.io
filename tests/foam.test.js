import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

const R = GAME_CONFIG.toolRadius.rotary;
const sum = (a) => a.reduce((t, v) => t + v, 0);
const fineness = (s) => sum(s.foamFine) / Math.max(1e-9, sum(s.foam));

function prepared() {
  const s = new RugSimulation(80, 60);
  s.soap.fill(.25); s.water.fill(.3); s.wetness.fill(.4); s.activity.fill(.8);
  return s;
}
const run = (s, seconds, tool) => {
  for (let t = 0; t < seconds; t += 1 / 60) { if (tool) s.apply(tool, 40, 30, R, { x: 0, y: 0 }, 1 / 60); s.update(1 / 60); }
};

test('product alone only blooms a thin, coarse froth; the rotary whips real volume', () => {
  const alone = prepared(), whipped = prepared();
  run(alone, 3); run(whipped, 3, 'rotary');
  const thin = sum(alone.foam) / alone.length;
  assert.ok(thin < .15, `chemical foam per cell ${thin}`);
  assert.ok(sum(whipped.foam) > sum(alone.foam) * 1.3);
  assert.ok(fineness(alone) < .3, `product froth fineness ${fineness(alone)}`);
});

test('the rotary shrinks bubbles: foam under the pad becomes fine and dense', () => {
  const s = prepared();
  // Coarse foam already there (as left by the brush).
  s.foam.fill(1); s.foamFine.fill(.2);
  run(s, 1, 'rotary');
  const i = s.index(40, 30);
  assert.ok(s.foamFine[i] / s.foam[i] > .8, `fineness under pad ${s.foamFine[i] / s.foam[i]}`);
  assert.ok(s.foamFine[s.index(2, 2)] / s.foam[s.index(2, 2)] < .3, 'foam away from the pad stays coarse');
});

test('coarse foam collapses faster than fine foam, and fineness never exceeds the foam', () => {
  const coarse = new RugSimulation(40, 30), fine = new RugSimulation(40, 30);
  coarse.foam.fill(1); fine.foam.fill(1); fine.foamFine.fill(1);
  run(coarse, 4); run(fine, 4);
  assert.ok(sum(fine.foam) > sum(coarse.foam) * 1.02, `${sum(fine.foam)} vs ${sum(coarse.foam)}`);
  for (let i = 0; i < fine.length; i++) assert.ok(fine.foamFine[i] <= fine.foam[i] + 1e-6);
});

test('bubble fineness is carried with the foam, not left behind', () => {
  const s = new RugSimulation(80, 60);
  s.water.fill(.4); s.wetness.fill(.6);
  const i = s.index(30, 30);
  s.foam[i] = 2; s.foamFine[i] = 1.8;
  for (let n = 0; n < 30; n++) s.apply('hose', 26, 30, 4, { x: 1.5, y: 0 }, 1 / 60);
  for (let j = 0; j < s.length; j++) if (s.foam[j] > .01) assert.ok(s.foamFine[j] <= s.foam[j] + 1e-6);
});
