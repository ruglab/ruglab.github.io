import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent, COLLECTIONS, SOURCE_FOLDERS } from '../src/content/ContentSchema.js';

// Loads every src/content/<collection>/*.json exactly like the game does and validates it.
// Content authors (people or agents): run `npm test`; every error names the file and field.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
export function loadContentFromDisk() {
  const items = [];
  for (const dir of readdirSync(root)) {
    if (!statSync(join(root, dir)).isDirectory()) continue;
    for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.json'))) {
      const raw = readFileSync(join(root, dir, file), 'utf8');
      let data;
      try { data = JSON.parse(raw); } catch (error) { throw new Error(`${dir}/${file}: JSON inválido (${error.message})`); }
      items.push({ ...data, __file: `${dir}/${file}` });
    }
  }
  return items;
}

test('content: every object is valid and every reference resolves', () => {
  const items = loadContentFromDisk();
  const errors = validateContent(items);
  assert.deepEqual(errors, [], '\n' + errors.join('\n'));
});

test('content: only known collection folders exist', () => {
  for (const dir of readdirSync(root)) {
    if (statSync(join(root, dir)).isDirectory()) assert.ok(COLLECTIONS.includes(dir) || SOURCE_FOLDERS.includes(dir), `pasta desconhecida: ${dir}`);
  }
});

test('content: at least one night case per available level 1 pool', () => {
  const items = loadContentFromDisk();
  assert.ok(items.some((i) => i.collection === 'cases' && i.night && i.minLevel === 1));
});
