// Loads src/content from disk (Node has no import.meta.glob) and the compiled Ink scripts.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerContent } from '../../src/content/ContentRegistry.js';
import { registerDialogues } from '../../src/campaign/Dialogue.js';
import { compileAll } from '../../scripts/compile-ink.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'content');
export function loadAll() {
  const items = [];
  for (const dir of readdirSync(root)) {
    if (!statSync(join(root, dir)).isDirectory()) continue;
    for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')))
      items.push({ ...JSON.parse(readFileSync(join(root, dir, file), 'utf8')), __file: `${dir}/${file}` });
  }
  registerContent(items);
  const { compiled, errors } = compileAll({ write: false });
  registerDialogues(compiled);
  return { items, compiled, inkErrors: errors };
}
