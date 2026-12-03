import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
const sum = (a) => a.reduce((x, y) => x + y, 0);

test('final vacuum dries fibers and collects liquid/foam/dirt without erasing embedded dirt', () => {
  const s = new RugSimulation(40, 30), i = s.index(20, 15);
  s.wetness[i] = 0.8;
  for (const name of MOBILE_CHANNELS) s[name][i] = 0.5;
  const originalWater = sum(s.water) + sum(s.wetness);
  const embedded = sum(s.embeddedSoil), dry = sum(s.drySoil);
  for (let n = 0; n < 120; n++) s.apply('vacuum', 20, 15, 6, { x: 0, y: 0 }, 1 / 60);
  assert.ok(s.wetness[i] < 0.02);
  assert.ok(s.water[i] < 0.001);
  assert.ok(s.foam[i] < 0.001);
  assert.equal(sum(s.embeddedSoil), embedded);
  assert.equal(sum(s.drySoil), dry);
  assert.ok(Math.abs(sum(s.water) + sum(s.wetness) + s.extracted.water - originalWater) < 0.0001);
  for (const name of MOBILE_CHANNELS.filter((n) => n !== 'water')) {
    assert.ok(Math.abs(sum(s[name]) + s.extracted[name] - 0.5) < 0.0001);
  }
});
