import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';

test('water, dry brushing and extraction cannot remove untreated deep stains', () => {
  const s = new RugSimulation(40,30);
  const i = s.protectedSoil.indexOf(Math.max(...s.protectedSoil));
  const x = i % s.width, y = Math.floor(i / s.width), stain = s.protectedSoil[i];
  assert.ok(stain > 0.2);
  for (let n = 0; n < 300; n++) {
    s.apply('hose', x, y, 10, {x:1,y:0}, 1/60);
    s.apply('brush', x, y, 10, {x:1,y:0}, 1/60);
    s.apply('vacuum', x, y, 10, {x:1,y:0}, 1/60);
    s.update(1/60);
  }
  assert.equal(s.protectedSoil[i], stain);
  assert.ok(s.embeddedSoil[i] >= stain - 1e-6);
});

test('chemical dwell and wet brushing mobilize deep stain into removable dirt', () => {
  const s = new RugSimulation(40,30);
  const i = s.protectedSoil.indexOf(Math.max(...s.protectedSoil));
  const x = i % s.width, y = Math.floor(i / s.width), before = s.protectedSoil[i];
  for (let n = 0; n < 180; n++) {
    s.apply('product', x, y, 10, {x:0,y:0}, 1/60);
    s.update(1/60);
  }
  for (let n = 0; n < 120; n++) {
    s.apply('brush', x, y, 10, {x:1,y:0}, 1/60);
    s.update(1/60);
  }
  assert.ok(s.protectedSoil[i] < before * 0.1);
  assert.ok(s.embeddedSoil[i] < before * 0.1);
  assert.ok(s.suspendedSoil[i] + s.foamDirt[i] > 0);
});
