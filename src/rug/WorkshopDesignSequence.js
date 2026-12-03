import { createCareerRugDefinition } from './RugDefinition.js';

export const DESIGN_CAPACITY = 2 ** 32;
const DATABASE = 'rug-lab-design-sequence';
const STORE = 'sequence';

function browserValue(name) {
  try { return globalThis[name]; } catch { return undefined; }
}

function randomOffset() {
  return globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? Math.floor(Math.random() * DESIGN_CAPACITY);
}

export function seedAt(offset, ordinal) {
  // Addition, xor-shifts and multiplication by odd numbers are invertible modulo 2^32.
  // This scrambles consecutive ordinals without ever repeating a seed within one full cycle.
  let n = (offset + ordinal) >>> 0;
  n = Math.imul(n ^ n >>> 16, 0x7feb352d);
  n = Math.imul(n ^ n >>> 15, 0x846ca68b);
  return (n ^ n >>> 16) >>> 0;
}

function reserveRange(state, count) {
  const next = state ?? { offset:randomOffset(), position:0 };
  const end = next.position + count;
  if (end > DESIGN_CAPACITY) throw new RangeError('A série de desenhos deste navegador foi esgotada.');
  return { ...next, start:next.position, position:end };
}

function openDatabase(factory, databaseName) {
  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error);
    request.onblocked = () => { blocked = true; reject(new Error('Sequência de desenhos bloqueada.')); };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) database.close();
      else resolve(database);
    };
  });
}

async function reserveInDatabase(factory, databaseName, count) {
  const database = await openDatabase(factory, databaseName);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const get = store.get('current');
      let range;
      let failure;
      get.onsuccess = () => {
        try {
          range = reserveRange(get.result, count);
          store.put({ offset:range.offset, position:range.position }, 'current');
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(range);
      transaction.onabort = () => reject(failure ?? transaction.error);
    });
  } finally {
    database.close();
  }
}

export class WorkshopDesignSequence {
  constructor({ databaseName = DATABASE, indexedDB = browserValue('indexedDB'),
    storage = browserValue('localStorage'), locks = browserValue('navigator')?.locks } = {}) {
    this.databaseName = databaseName;
    this.indexedDB = indexedDB;
    this.storage = storage;
    this.locks = locks;
    this.memory = undefined;
  }

  async reserve(level, count = 1, previous) {
    if (!Number.isInteger(count) || count < 1 || count > 12) throw new RangeError('Quantidade de peças inválida.');
    let range;
    if (this.indexedDB) {
      try { range = await reserveInDatabase(this.indexedDB, this.databaseName, count); }
      catch (error) { if (error instanceof RangeError) throw error; }
    }
    if (!range && this.storage && this.locks) {
      try {
        range = await this.locks.request(this.databaseName, () => {
          const saved = JSON.parse(this.storage.getItem(this.databaseName));
          const valid = Number.isInteger(saved?.offset) && saved.offset >= 0 && saved.offset < DESIGN_CAPACITY
            && Number.isInteger(saved.position) && saved.position >= 0 && saved.position <= DESIGN_CAPACITY;
          const next = reserveRange(valid ? saved : undefined, count);
          this.storage.setItem(this.databaseName, JSON.stringify({ offset:next.offset, position:next.position }));
          return next;
        });
      } catch (error) { if (error instanceof RangeError) throw error; }
    }
    if (!range) range = this.memory = reserveRange(this.memory, count);

    const families = new Set(previous?.patternType ? [previous.patternType] : []);
    return Array.from({ length:count }, (_, index) => {
      const job = createCareerRugDefinition(seedAt(range.offset, range.start + index), level, families);
      families.add(job.patternType);
      return job;
    });
  }
}
