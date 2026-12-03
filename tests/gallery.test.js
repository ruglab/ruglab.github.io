import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryRequest } from '../src/ui/RestorationUI.js';

// Transactional adapter: validates our request lifecycle, not browser IndexedDB internals.
function storage(records = new Map(), fail = false) {
  return { open() {
    const open = {};
    queueMicrotask(() => {
      open.result = { close() {}, transaction() {
        const tx = { error: fail ? new Error('quota') : null, objectStore() {
          const perform = (record) => {
            const request = {};
            queueMicrotask(() => {
              if (fail) { tx.onerror(); return; }
              if (record) records.set(record.id, structuredClone(record));
              request.result = record ? record.id : [...records.values()];
              tx.oncomplete();
            });
            return request;
          };
          return { put: perform, getAll: () => perform() };
        } };
        return tx;
      } };
      open.onsuccess();
    });
    return open;
  } };
}

test('gallery saves PNG and metadata, can list again, and avoids duplicate job photos', async () => {
  const records = new Map();
  const record = { id: 15, date: '2026-09-13T00:00:00Z', image: 'data:image/png;base64,test', definition: {seed:15} };
  await galleryRequest('save', record, storage(records));
  await galleryRequest('save', record, storage(records));
  assert.deepEqual(await galleryRequest('list', undefined, storage(records)), [record]);
});

test('failed gallery transaction rejects instead of reporting a saved photo', async () => {
  await assert.rejects(galleryRequest('save', {id:1}, storage(new Map(), true)), /quota/);
});
