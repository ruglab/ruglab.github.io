import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewRug, createRugDefinition, dirtOpacity } from '../src/rug/RugDefinition.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { FluidVisualState } from '../src/fx/FluidVisualState.js';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

const sum = (field) => field.reduce((a, b) => a + b, 0);

test('job seed reproduces pattern, palette and dirt, while new jobs change family and colors', () => {
  const first = createRugDefinition(18527);
  assert.deepEqual(createRugDefinition(18527), first);
  const second = createNewRug(first);
  assert.notEqual(second.seed, first.seed);
  assert.notEqual(second.patternType, first.patternType);
  assert.notEqual(second.palette[0], first.palette[0]);
  const a = new RugSimulation(40, 30, first), b = new RugSimulation(40, 30, first);
  const other = new RugSimulation(40, 30, second);
  assert.deepEqual(a.drySoil, b.drySoil);
  assert.notDeepEqual(a.drySoil, other.drySoil);
});

test('every new job fully hides its pattern and reveals it continuously as dirt leaves', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = new RugSimulation(40, 30, createRugDefinition(seed));
    for (let i = 0; i < s.length; i++) assert.equal(dirtOpacity(s.drySoil[i] + s.embeddedSoil[i], s.initialSoil[i]), s.surfaceMask[i]);
  }
  assert.equal(dirtOpacity(0, 1), 0);
  assert.ok(dirtOpacity(0.4, 1) < dirtOpacity(0.5, 1));
  assert.ok(Math.abs(dirtOpacity(0.401, 1) - dirtOpacity(0.4, 1)) < 0.005);
});

test('squeegee expresses absorbed water, leaves damp fibers and conserves total water', () => {
  const s = new RugSimulation(40, 30);
  s.water.fill(0.1); s.wetness.fill(0.8);
  const initial = sum(s.water) + sum(s.wetness);
  for (let x = 4; x < 43; x += 0.8) s.apply('squeegee', x, 15, 9, { x: 0.8, y: 0 });
  const moisture = s.wetness[s.index(20, 15)];
  assert.ok(moisture >= GAME_CONFIG.tuning.residualWetness && moisture < 0.3);
  const remaining = sum(s.water) + sum(s.wetness) + s.runoff.water;
  assert.ok(Math.abs(initial - remaining) / initial < 0.00001);
});

test('fluid visual interpolation is monotonic, bounded and never modifies physical mass', () => {
  const s = new RugSimulation(10, 10), display = new FluidVisualState(s);
  s.water[5] = 2; s.foam[5] = 1;
  let previous = 0;
  for (let n = 0; n < 30; n++) {
    display.update(1 / 30);
    assert.ok(display.water[5] >= previous && display.water[5] <= 2);
    previous = display.water[5];
  }
  assert.equal(s.water[5], 2);
  assert.ok(display.water[5] > 1.99);
});

test('nearby floor runoff reaches the drain promptly without teleporting', () => {
  const s = new FloorSimulation(80, 60);
  s.configure(800, 600, { x: 200, y: 140, width: 400, height: 300, right: 600, bottom: 440 }, { x: 700, y: 480 });
  s.water[s.index(65, 39)] = 10;
  s.update(1 / 60);
  assert.equal(s.drained.water, 0);
  for (let n = 0; n < 600; n++) s.update(1 / 60);
  assert.ok(s.drained.water > 8, 'at least 80% should drain within 10 seconds in this scenario');
});
