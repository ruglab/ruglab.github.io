import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { jobProgress, RestorationSectors, wetAppearance } from '../src/rug/JobProgress.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

test('new job starts at zero; clean but damp rug cannot complete', () => {
  const s = new RugSimulation(50, 40);
  assert.equal(jobProgress(s).total, 0);
  s.drySoil.fill(0); s.embeddedSoil.fill(0); s.wetness.fill(0.22);
  assert.equal(jobProgress(s).clean, 100);
  assert.equal(jobProgress(s).complete, false);
  assert.equal(wetAppearance(0.22), 1);
  for (let n = 0; n < 60; n++) s.update(0.1);
  assert.ok(s.wetness[0] > 0.21, 'waiting does not replace extraction');
});

test('complete extraction coverage unlocks 100%, partial coverage does not', () => {
  const s = new RugSimulation(50, 40);
  s.drySoil.fill(0); s.embeddedSoil.fill(0); s.wetness.fill(0.22);
  for (let x = -5; x <= 55; x++) s.apply('vacuum', x, 10, GAME_CONFIG.toolRadius.vacuum, {x:1,y:0}, 1/60);
  assert.equal(jobProgress(s).complete, false);
  for (let y = -5; y <= 45; y += 8) for (let x = -5; x <= 55; x++) {
    s.apply('vacuum', x, y, GAME_CONFIG.toolRadius.vacuum, {x:1,y:0}, 1/60);
  }
  assert.equal(jobProgress(s).complete, true);
  assert.equal(jobProgress(s).total, 100);
  assert.ok(wetAppearance(s.wetness[s.index(25,20)]) < 0.01);
});

test('dry but still dirty or soapy carpet never counts as complete', () => {
  const s = new RugSimulation(30,20);
  assert.equal(jobProgress(s).complete, false);
  s.drySoil.fill(0); s.embeddedSoil.fill(0); s.soap.fill(0.3);
  assert.equal(jobProgress(s).complete, false);
  s.soap.fill(0);
  assert.equal(jobProgress(s).complete, true);
});

test('sector feedback accepts only real dry restoration and plays once per sector', () => {
  const s = new RugSimulation(30, 30);
  const sectors = new RestorationSectors(s);
  const setSector = (id, wetness) => {
    for (let i = 0; i < s.length; i++) {
      if (sectors.indices[i] !== id) continue;
      s.drySoil[i] = s.embeddedSoil[i] = s.water[i] = 0;
      s.wetness[i] = wetness;
    }
  };
  setSector(0, 0);
  jobProgress(s, sectors);
  assert.deepEqual(sectors.reveal(), [], 'clean on arrival');
  setSector(4, .2);
  jobProgress(s, sectors);
  assert.deepEqual(sectors.reveal(), [], 'clean but damp');
  setSector(4, 0);
  assert.equal(jobProgress(s, sectors).complete, false);
  const [position] = sectors.reveal();
  assert.ok(Math.abs(position.x - .5) < .01 && Math.abs(position.y - .5) < .01);
  setSector(4, .2);
  jobProgress(s, sectors);
  setSector(4, 0);
  jobProgress(s, sectors);
  assert.deepEqual(sectors.reveal(), [], 'rewetting cannot repeat the reward');
});
