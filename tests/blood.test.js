import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { createRugDefinition } from '../src/rug/RugDefinition.js';

const sum = (a) => a.reduce((s, v) => s + v, 0);
const bloodyRug = (layout = 'pool', age = 0, priorWipe = 0) => new RugSimulation(60, 40,
  { ...createRugDefinition(7), shape: 'rectangle', bloodProfile: { amount: .9, age, layout, priorWipe } });
const total = (s) => sum(s.bloodFresh) + sum(s.bloodSet) + sum(s.bloodTrace) + sum(s.blood) + s.extracted.blood + s.runoff.blood;
const center = (s) => { let best = 0, at = 0; s.bloodFresh.forEach((v, i) => { if (v > best) { best = v; at = i; } }); return { x: at % s.width, y: Math.floor(at / s.width) }; };

test('blood: every layout seeds visible blood inside the rug', () => {
  for (const layout of ['pool', 'drag', 'spatter', 'footprints', 'handprint', 'wiped']) {
    const s = bloodyRug(layout);
    assert.ok(s.initialBlood > 1, layout);
    for (let i = 0; i < s.length; i++) if (!s.surfaceMask[i]) assert.equal(s.bloodFresh[i], 0);
  }
});

test('blood: cold water releases fresh blood into pink water and leaves a trace', () => {
  const s = bloodyRug(), c = center(s), before = sum(s.bloodFresh);
  for (let n = 0; n < 30; n++) s.apply('hose', c.x, c.y, 5, { x: .1, y: 0 }, 1 / 30);
  assert.ok(sum(s.bloodFresh) < before * .97, 'released');
  assert.ok(sum(s.blood) > 0, 'pink water');
  assert.ok(sum(s.bloodTrace) > 0, 'trace left');
});

test('blood: hot water cooks blood instead of releasing it', () => {
  const s = bloodyRug(), c = center(s);
  s.waterTemp = 'hot';
  for (let n = 0; n < 30; n++) s.apply('hose', c.x, c.y, 5, { x: .1, y: 0 }, 1 / 30);
  assert.ok(sum(s.bloodSet) > .1, 'set');
  assert.ok(sum(s.blood) < 1e-9, 'nothing released');
});

test('blood: enzyme digests set blood back to releasable', () => {
  const s = bloodyRug('pool', 1), c = center({ ...s, bloodFresh: s.bloodSet, width: s.width });
  const set = sum(s.bloodSet);
  for (let n = 0; n < 60; n++) { s.apply('product', c.x, c.y, 6, { x: 0, y: 0 }, 1 / 30); s.update(1 / 30); }
  for (let n = 0; n < 120; n++) s.update(1 / 30);
  assert.ok(sum(s.bloodSet) < set * .95);
});

test('blood: mass is conserved through washing, flow and extraction', () => {
  const s = bloodyRug('drag', .3, .5), c = center(s), start = total(s);
  for (let n = 0; n < 60; n++) { s.apply('hose', c.x + Math.sin(n / 6) * 6, c.y, 5, { x: .2, y: 0 }, 1 / 30); s.update(1 / 30); }
  for (let n = 0; n < 40; n++) { s.apply('vacuum', c.x, c.y, 6, { x: .1, y: 0 }, 1 / 30); s.update(1 / 30); }
  assert.ok(Math.abs(total(s) - start) < start * 1e-4, `${total(s)} vs ${start}`);
});

test('blood: evidence reports traces after a careless wash', () => {
  const s = bloodyRug('pool', 0, .8);
  const e = s.bloodEvidence();
  assert.ok(e.visible > 0 && e.traces > 0);
});
