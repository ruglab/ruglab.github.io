// Tiny event bus for campaign/tutorial signals ("tool_hose_used", "door_answered", ...).
// Remembers what already happened so a tutorial step that waits for an earlier event resolves.
const listeners = new Map();
const happened = new Set();

export const gameEvents = {
  emit(name, detail) {
    happened.add(name);
    for (const fn of [...(listeners.get(name) || []), ...(listeners.get('*') || [])]) { try { fn(detail, name); } catch (e) { console.error(e); } }
  },
  on(name, fn) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); return () => listeners.get(name)?.delete(fn); },
  once(name) { return happened.has(name) ? Promise.resolve() : new Promise((resolve) => { const off = this.on(name, () => { off(); resolve(); }); }); },
  happened(name) { return happened.has(name); },
  forget(...names) { for (const n of names) happened.delete(n); },
  reset() { happened.clear(); },
};
