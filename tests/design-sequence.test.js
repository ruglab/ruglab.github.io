import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareerRugDefinition, createRugDefinition } from '../src/rug/RugDefinition.js';
import { DESIGN_CAPACITY, WorkshopDesignSequence, seedAt } from '../src/rug/WorkshopDesignSequence.js';
import { ContractUI } from '../src/ui/ContractUI.js';

test('a full 32-bit sequence has a distinct namespace from legacy photo keys', () => {
  const length = 30_000;
  const sampled = new Set(Array.from({ length }, (_, i) => seedAt(0xffffd000, i)));
  assert.equal(sampled.size, length);
  assert.notEqual(seedAt(0, 0), seedAt(0, DESIGN_CAPACITY - 1));
  assert.equal(typeof createCareerRugDefinition(123, 1).designId, 'string');
  assert.equal(createRugDefinition(123).designId, undefined);
});

test('v4 designs become denser with each career level while v3 remains the default for legacy callers', () => {
  const designs = Array.from({ length:6 }, (_, level) => createCareerRugDefinition(52, level + 1));
  assert.deepEqual(designs.map(job => job.designTier), [1,2,3,4,5,6]);
  for (let i = 1; i < designs.length; i++) {
    assert.ok(designs[i].design.density > designs[i - 1].design.density);
    assert.ok(designs[i].design.bands > designs[i - 1].design.bands);
    assert.ok(designs[i].design.petals > designs[i - 1].design.petals);
  }
  assert.deepEqual(designs[2], createCareerRugDefinition(52, 3));
  assert.equal(designs[2].patternVersion, 4);
  assert.equal(createRugDefinition(52).patternVersion, 3);
});

test('offline fallback keeps distinct offers and distinct identities in the current session', async () => {
  const indexedDB = { open() { throw new DOMException('Acesso bloqueado', 'SecurityError'); } };
  const sequence = new WorkshopDesignSequence({ indexedDB, storage:null, locks:null });
  const previous = createCareerRugDefinition(123, 1);
  const batches = await Promise.all(Array.from({ length:5 }, () => sequence.reserve(1, 3, previous)));
  assert.equal(new Set(batches.flat().map(job => job.designId)).size, 15);
  for (const batch of batches) {
    assert.equal(new Set(batch.map(job => job.patternType)).size, 3);
    assert.ok(batch.every(job => job.patternType !== previous.patternType));
  }
});

test('persistent fallback serializes tabs and does not touch the production sequence from dev mode', async () => {
  const values = new Map();
  const storage = { getItem:key => values.get(key) ?? null, setItem:(key, value) => values.set(key, value) };
  const queued = new Map();
  const locks = { request(name, take) {
    const next = (queued.get(name) || Promise.resolve()).then(take);
    queued.set(name, next.catch(() => {}));
    return next;
  } };
  const options = { indexedDB:null, storage, locks };
  const tabA = new WorkshopDesignSequence(options);
  const tabB = new WorkshopDesignSequence(options);
  const [a, b] = await Promise.all([tabA.reserve(1, 3), tabB.reserve(3, 3)]);
  const reloaded = await new WorkshopDesignSequence(options).reserve(2, 2);
  assert.equal(new Set([...a, ...b, ...reloaded].map(job => job.designId)).size, 8);
  const productionSave = values.get('rug-lab-design-sequence');
  const dev = new WorkshopDesignSequence({ ...options, databaseName:'rug-lab-dev-designs' });
  await dev.reserve(6, 3);
  assert.equal(values.get('rug-lab-design-sequence'), productionSave);
  assert.equal(JSON.parse(values.get('rug-lab-dev-designs')).position, 3);
  const production = JSON.parse(productionSave);
  storage.setItem('rug-lab-design-sequence', JSON.stringify({ ...production, position:DESIGN_CAPACITY - 1 }));
  await assert.rejects(() => tabB.reserve(3, 2), RangeError);
  assert.equal((await tabA.reserve(3, 1))[0].seed, seedAt(production.offset, DESIGN_CAPACITY - 1));
  await assert.rejects(() => tabA.reserve(3), RangeError);
});

test('the board keeps the offered pieces and commissioned amounts stable until the level or current piece changes', async () => {
  const sequence = new WorkshopDesignSequence({ indexedDB:null, storage:null, locks:null });
  const scene = { designSequence:sequence, job:createCareerRugDefinition(99, 3), career:{ level:3, state:{ nextJob:0 } } };
  const board = Object.create(ContractUI.prototype);
  const opening = board.offerBatch(scene);
  assert.equal(opening, board.offerBatch(scene));
  const listed = await opening;
  assert.equal(new Set(listed.map(job => job.commission.id)).size, 3);
  scene.job = listed[0];
  const next = await board.offerBatch(scene);
  assert.equal(new Set([...listed, ...next].map(job => job.designId)).size, 6);
});
