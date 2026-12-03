import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { createRugDefinition } from '../src/rug/RugDefinition.js';
import { damageProfile, holeDistance } from '../src/rug/RugDamage.js';

const def = (seed, wear) => ({ ...createRugDefinition(seed), shape: 'rectangle', wear });
const surface = (s) => s.surfaceMask.reduce((a, b) => a + b, 0);

test('damage: intact rugs keep the full surface', () => {
  assert.equal(damageProfile(def(7, 0)), null);
  const s = new RugSimulation(60, 40, def(7, 0));
  assert.equal(surface(s), 60 * 40);
});

test('damage: worn rugs lose surface to holes, deterministically', () => {
  let damaged = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const a = new RugSimulation(60, 40, def(seed, 1)), b = new RugSimulation(60, 40, def(seed, 1));
    assert.deepEqual(Array.from(a.surfaceMask), Array.from(b.surfaceMask));
    if (surface(a) < 60 * 40) damaged++;
    assert.ok(surface(a) > 60 * 40 * .8, 'holes never eat most of the rug');
    for (let i = 0; i < a.length; i++) if (!a.surfaceMask[i]) assert.equal(a.drySoil[i] + a.embeddedSoil[i], 0);
  }
  assert.ok(damaged >= 8);
});

test('damage: hole distance is negative only inside gaps', () => {
  const p = damageProfile(def(3, 1));
  const g = p.gaps.find((x) => x.kind === 'blob');
  assert.ok(holeDistance(p, g.x / p.aspect, g.y) < 0);
  assert.ok(holeDistance(null, .5, .5) > 0);
});
