// Content registry: every narrative object of the game lives as one JSON file under
// src/content/<collection>/*.json. The engine only reads through this module, so content can
// grow (new clients, cases, messages, mysteries...) without touching code.
import { validateContent, COLLECTIONS } from './ContentSchema.js';

let items = null;

function loadBundled() {
  try {
    // Vite replaces this call at build time with the eager imports of every JSON file.
    const modules = import.meta.glob('./*/*.json', { eager: true, import: 'default' });
    return Object.entries(modules).map(([path, data]) => ({ ...data, __file: path.slice(2) }));
  } catch {
    return null; // plain Node (tests): use registerContent / loadContentFromDisk
  }
}

export function registerContent(list) { items = list.slice(); index = null; }

let index = null;
function build() {
  if (!items) items = loadBundled() || [];
  if (index) return index;
  index = Object.fromEntries(COLLECTIONS.map((c) => [c, new Map()]));
  for (const item of items) if (index[item.collection]) index[item.collection].set(item.id, item);
  return index;
}

export const content = {
  all(collection) { return [...(build()[collection]?.values() || [])]; },
  get(collection, id) { return build()[collection]?.get(id) || null; },
  validate() { build(); return validateContent(items); },
};
