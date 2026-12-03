import test from 'node:test';
import assert from 'node:assert/strict';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';

const sum = (field) => field.reduce((a, b) => a + b, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) < Math.max(1, b) * 0.0003, a + ' != ' + b);
function floor() {
  const s = new FloorSimulation(80, 60);
  s.configure(800, 600, { x: 200, y: 140, width: 400, height: 300, right: 600, bottom: 440 }, { x: 700, y: 480 });
  return s;
}

test('water remains on the floor until reaching the drain and conserves soil and detergent', () => {
  const s = floor(), i = s.index(65, 39);
  s.water[i] = 10; s.suspendedSoil[i] = 1; s.soap[i] = 0.6;
  s.update(1 / 30);
  assert.equal(s.drained.water, 0);
  for (let n = 0; n < 900; n++) s.update(1 / 30);
  assert.ok(s.drained.water > 8, 'water reaches drain via neighbor transport');
  near(sum(s.water) + s.drained.water, 10);
  near(sum(s.soap) + s.drained.soap, 0.6);
  near(sum(s.suspendedSoil) + sum(s.foamDirt) + s.drained.suspendedSoil + s.drained.foamDirt, 1);
  for (let j = 0; j < s.length; j++) if (s.blocked[j]) assert.equal(s.water[j], 0);
});

test('pressure hose moves floor foam and dirt in the stroke direction', () => {
  const s = floor(), i = s.index(66, 30);
  s.water[i] = 2; s.foam[i] = 0.8; s.suspendedSoil[i] = 0.5;
  s.apply('hose', 66, 30, 4, { x: 1, y: 0 }, 0.2);
  let dirtToRight = 0, foamToRight = 0;
  for (let y = 0; y < s.height; y++) for (let x = 67; x < s.width; x++) {
    dirtToRight += s.suspendedSoil[s.index(x, y)];
    foamToRight += s.foam[s.index(x, y)];
  }
  assert.ok(dirtToRight > 0.1);
  assert.ok(foamToRight > 0.1);
});

test('floor squeegee removes local excess and preserves material against room obstacles', () => {
  const s = floor(), i = s.index(66, 30);
  for (const name of MOBILE_CHANNELS) s[name][i] = 2;
  const before = MOBILE_CHANNELS.map((name) => sum(s[name]));
  s.apply('squeegee', 66, 30, 4, { x: 1, y: 0 });
  assert.ok(s.water[i] < 0.5);
  for (let n = 0; n < 15; n++) s.apply('squeegee', 64 - n, 30, 4, { x: -1, y: 0 });
  MOBILE_CHANNELS.forEach((name, k) => near(sum(s[name]), before[k]));
});

test('rug runoff is deposited outside its footprint, retaining every mobile channel', () => {
  const s = floor(), rug = new RugSimulation(40, 30);
  const event = { x: 39, y: 15, water: 4, soap: 0.5, foam: 1, foamDirt: 0.2, suspendedSoil: 0.3, foamFine: 0.4, blood: 0.25 };
  s.receiveRugRunoff(event, rug);
  for (const name of MOBILE_CHANNELS) near(sum(s[name]), event[name]);
  for (let i = 0; i < s.length; i++) if (s.water[i] > 0) assert.equal(s.blocked[i], 0);
});

test('purple shampoo generates expanding foam without requiring brush contact', () => {
  const s = new RugSimulation(40, 30);
  s.apply('product', 20, 15, 5, { x: 0, y: 0 }, 1);
  for (let n = 0; n < 30; n++) s.update(1 / 30);
  const initialFoamArea = s.foam.filter((v) => v > 0.005).length;
  for (let n = 0; n < 180; n++) s.update(1 / 30);
  assert.ok(sum(s.foam) > 1);
  assert.ok(s.foam.filter((v) => v > 0.005).length > initialFoamArea);
});
