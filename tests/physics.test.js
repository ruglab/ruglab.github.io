import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';

const sum = (field) => field.reduce((a, b) => a + b, 0);
const mobileTotal = (sim, channel) => sum(sim[channel]) + sim.runoff[channel];
const soilTotal = (sim) => sum(sim.drySoil) + sum(sim.embeddedSoil)
  + mobileTotal(sim, 'suspendedSoil') + mobileTotal(sim, 'foamDirt') + sim.removedDrySoil;
const near = (actual, expected, tolerance = 0.0002) => assert.ok(
  Math.abs(actual - expected) <= tolerance * Math.max(1, expected),
  `Expected ${expected}, got ${actual}`);

test('squeegee conserves every transported channel in four directions, including runoff', () => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0.71, 0.71]]) {
    const sim = new RugSimulation(40, 30);
    for (const name of MOBILE_CHANNELS) sim[name].fill(0.4);
    const before = MOBILE_CHANNELS.map((name) => mobileTotal(sim, name));
    for (let d = -20; d < 34; d += 1.2) sim.apply('squeegee', 20 + dx * d, 15 + dy * d, 9, { x: dx * 1.2, y: dy * 1.2 });
    MOBILE_CHANNELS.forEach((name, i) => near(mobileTotal(sim, name), before[i]));
    assert.ok(sim.runoff.water > 0);
  }
});

test('natural flow spreads a puddle and accounts for absorbed water and runoff', () => {
  const sim = new RugSimulation(32, 24);
  const center = sim.index(16, 12);
  sim.water[center] = 8;
  sim.soap[center] = 0.8;
  for (let n = 0; n < 150; n++) sim.update(1 / 30);
  assert.ok(sim.water[center] < 1);
  assert.ok(sim.wetness[center] > 0);
  near(mobileTotal(sim, 'water') + sim.absorbedWater, 8);
  near(mobileTotal(sim, 'soap'), 0.8);
});

test('equal hose time deposits the same water at 30 and 120 input samples per second', () => {
  const results = [30, 120].map((fps) => {
    const sim = new RugSimulation(32, 24);
    for (let n = 0; n < fps; n++) sim.apply('hose', 16, 12, 6, { x: 0, y: 1 }, 1 / fps);
    return sum(sim.water);
  });
  near(results[0], results[1]);
});

test('detergent needs contact time and wet agitation, and dirt is conserved through rinsing', () => {
  const sim = new RugSimulation(32, 24);
  const before = soilTotal(sim);
  for (let n = 0; n < 60; n++) {
    sim.apply('hose', 16, 12, 7, { x: 0, y: 1 }, 1 / 30);
    sim.apply('product', 16, 12, 7, { x: 0, y: 0 }, 1 / 30);
    sim.update(1 / 30);
  }
  const dirtBeforeBrush = sum(sim.embeddedSoil);
  for (let n = 0; n < 120; n++) {
    sim.apply('brush', 16, 12, 7, { x: n % 2 ? 2 : -2, y: 0 }, 1 / 30);
    sim.update(1 / 30);
  }
  assert.ok(sum(sim.embeddedSoil) < dirtBeforeBrush - 5);
  assert.ok(sum(sim.foam) > 3);
  assert.ok(sum(sim.foamDirt) > 0);
  const foamBeforeRinse = sum(sim.foam);
  for (let n = 0; n < 60; n++) {
    sim.apply('hose', 16, 12, 7, { x: 1, y: 0 }, 1 / 30);
    sim.update(1 / 30);
  }
  assert.ok(sum(sim.foam) < foamBeforeRinse);
  near(soilTotal(sim), before);
});

test('dry brush produces no foam; stationary squeegee removes nothing', () => {
  const sim = new RugSimulation(32, 24);
  sim.apply('brush', 16, 12, 7, { x: 4, y: 0 }, 1);
  assert.equal(sum(sim.foam), 0);
  sim.water.fill(0.5);
  const before = sum(sim.water);
  sim.apply('squeegee', 16, 12, 7, { x: 0, y: 0 });
  assert.equal(sum(sim.water), before);
});

test('repeated heavy flooding stays finite and nonnegative', () => {
  const sim = new RugSimulation(40, 30);
  for (let n = 0; n < 450; n++) {
    const x = 10 + (n % 20);
    sim.apply('hose', x, 15, 7, { x: 1, y: 1 }, 1 / 30);
    if (n % 2 === 0) sim.apply('product', x, 15, 7, { x: 1, y: 0 }, 1 / 30);
    sim.apply('brush', x, 15, 7, { x: 2, y: 0 }, 1 / 30);
    if (n % 6 === 0) sim.apply('squeegee', x, 15, 9, { x: 2, y: 1 });
    sim.update(1 / 30);
  }
  for (const name of [...MOBILE_CHANNELS, 'drySoil', 'embeddedSoil', 'wetness', 'activity']) {
    for (const value of sim[name]) assert.ok(Number.isFinite(value) && value >= 0, name);
  }
});
