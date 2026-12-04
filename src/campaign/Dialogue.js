// Ink dialogue runtime. Scripts live in src/content/dialogue/*.ink and are compiled to
// src/generated/ink/*.json by scripts/compile-ink.mjs (npm pre-scripts). Lines carry tags:
// speaker, mood, tell (a sign shows in this line) and wait (tutorial: hold until a game event).
import { Story } from 'inkjs';

let compiled = null;
function bundle() {
  if (compiled) return compiled;
  try {
    const modules = import.meta.glob('../generated/ink/*.json', { eager: true, query: '?raw', import: 'default' });
    compiled = Object.fromEntries(Object.entries(modules).map(([path, json]) => [path.split('/').pop().slice(0, -5), json]));
  } catch { compiled = {}; }
  return compiled;
}
export function registerDialogues(map) { compiled = { ...map }; }
export const hasDialogue = (name) => !!bundle()[name];

export function parseTags(tags = []) {
  const out = {};
  for (const tag of tags) { const [key, ...rest] = String(tag).split(':'); if (key) out[key.trim()] = rest.join(':').trim(); }
  return out;
}

export class DialogueRunner {
  constructor(name) {
    const json = bundle()[name];
    if (!json) throw new Error(`diálogo inexistente: ${name}`);
    this.name = name;
    this.story = new Story(json);
  }
  hasKnot(knot) { try { return !!this.story.KnotContainerWithName(knot); } catch { return false; } }
  start(knot) { if (knot) this.story.ChoosePathString(knot); }
  // Next line or choice set: { text, tags } | { choices: [text] } | null (end).
  next() {
    if (this.story.canContinue) {
      const text = this.story.Continue().trim();
      const tags = parseTags(this.story.currentTags);
      if (!text && this.story.canContinue) return this.next();
      return { text, tags };
    }
    if (this.story.currentChoices.length) return { choices: this.story.currentChoices.map((c) => c.text) };
    return null;
  }
  choose(index) { this.story.ChooseChoiceIndex(index); }
}
