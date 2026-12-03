import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/core/GameConfig.js';
import { createRugDefinition } from '../src/rug/RugDefinition.js';
import { fiberAngleAt, fiberProfile } from '../src/rug/FiberMaterial.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { jobProgress } from '../src/rug/JobProgress.js';

const sum = field => field.reduce((total, value) => total + value, 0);
const piece = seed => ({ ...createRugDefinition(seed), shape: 'rectangle', patternVersion: 4, designTier: 3 });
const close = (a, b) => assert.ok(Math.abs(a - b) < .00002 * Math.max(1, b), `${a} differs from ${b}`);

function materialPiece(kind) {
  for (let seed = 1; seed <= 100; seed++) {
    const job = piece(seed);
    if (fiberProfile(job).kind === kind) return job;
  }
  throw new Error(`Missing material ${kind}`);
}

function direction(sim, x, y) {
  const i = sim.index(x, y);
  const { grainX, grainY } = sim.fiber;
  return [{ x: grainX[i], y: grainY[i] }, { x: -grainY[i], y: grainX[i] }];
}

test('fiber properties and their local orientation follow the persisted seed and design tier', () => {
  const job = piece(20);
  const profile = fiberProfile(job);
  assert.deepEqual(fiberProfile(structuredClone(job)), profile);
  assert.notDeepEqual(fiberProfile({ ...job, designTier: 4 }), profile);
  assert.notEqual(fiberAngleAt(profile, .14, .25), fiberAngleAt(profile, .7, .86));
  assert.equal(new RugSimulation(24, 20, { ...job, patternVersion: 3 }).fiber, null);
  assert.equal(new RugSimulation(24, 20).fiber, null);
});

test('a cross-grain scrub lifts more dirt; an along-grain extraction dries more deeply', () => {
  const job = materialPiece('pile');
  const [parallel, cross] = [new RugSimulation(30, 30, job), new RugSimulation(30, 30, job)];
  const [along, across] = direction(parallel, 15, 15);
  const i = parallel.index(15, 15);
  const initialSoil = parallel.drySoil[i];
  parallel.apply('brush', 15, 15, 5, along, 1/30);
  cross.apply('brush', 15, 15, 5, across, 1/30);
  assert.ok(initialSoil - cross.drySoil[i] > (initialSoil - parallel.drySoil[i]) * 1.6);
  close(cross.drySoil[i] + cross.suspendedSoil[i], initialSoil);

  for (const sim of [parallel, cross]) {
    sim.wetness[i] = .45;
    sim.absorbedWater = .45;
  }
  parallel.apply('vacuum', 15, 15, 5, along, 1/30);
  cross.apply('vacuum', 15, 15, 5, across, 1/30);
  assert.ok(parallel.wetness[i] < cross.wetness[i] * .75);
  close(parallel.wetness[i] + parallel.extracted.water, .45);
  close(cross.wetness[i] + cross.extracted.water, .45);
});

test('flow follows the local fibers while conserving runoff, residue and fiber water', () => {
  const sim = new RugSimulation(28, 28, materialPiece('pile'));
  sim.equipmentTuning = { ...GAME_CONFIG.tuning, floorSlope: 0 };
  const [along] = direction(sim, 14, 14);
  const i = sim.index(14, 14);
  sim.water[i] = .6;
  sim.wetness[i] = .45;
  sim.absorbedWater = .45;
  const protectedBefore = sim.protectedSoil.slice();
  const trackedSoil = () => sum(sim.drySoil) + sum(sim.embeddedSoil) + sum(sim.suspendedSoil) + sum(sim.foamDirt)
    + sim.extracted.suspendedSoil + sim.extracted.foamDirt + sim.runoff.suspendedSoil + sim.runoff.foamDirt;
  const soil = trackedSoil();
  sim.step(1/60);
  const horizontal = sim.water[i-1] + sim.water[i+1];
  const vertical = sim.water[i-28] + sim.water[i+28];
  assert.ok(Math.abs(along.x) > Math.abs(along.y) ? horizontal > 1.3 * vertical : vertical > 1.3 * horizontal);
  for (let x = 11; x <= 28; x += 1) {
    sim.apply('squeegee', x, 14, 5, { x: 1, y: 0 });
    sim.step(1/60);
  }
  sim.apply('vacuum', 25, 14, 5, along, .08);
  assert.ok(sim.runoff.water > 0);
  close(sum(sim.water) + sum(sim.wetness) + sim.runoff.water + sim.extracted.water, 1.05);
  close(sim.absorbedWater, sum(sim.wetness));
  close(trackedSoil(), soil);
  assert.deepEqual(sim.protectedSoil, protectedBefore);
});

test('dense pile takes up more water than a flat weave and can still be fully dried', () => {
  const flat = new RugSimulation(14, 14, materialPiece('flat'));
  const pile = new RugSimulation(14, 14, materialPiece('pile'));
  for (const sim of [flat, pile]) sim.apply('hose', 7, 7, 4, { x: 1, y: 0 }, 1/30);
  assert.ok(pile.absorbedWater > flat.absorbedWater * 1.6);
  for (const sim of [flat, pile]) {
    close(sum(sim.water) + sum(sim.wetness) + sim.runoff.water,
      sum(flat.water) + sum(flat.wetness) + flat.runoff.water);
  }

  for (const field of [pile.drySoil, pile.embeddedSoil, pile.protectedSoil, pile.suspendedSoil]) field.fill(0);
  pile.wetness.fill(.55);
  pile.absorbedWater = sum(pile.wetness);
  assert.equal(jobProgress(pile).complete, false);
  for (let n = 0; n < 12; n++) pile.apply('vacuum', 7, 7, 14, { x: 1, y: 0 }, 1/30);
  assert.equal(jobProgress(pile).complete, true);
});
