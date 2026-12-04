// Campaign rules of "A Porta" (Porta v2). Pure functions over plain data so they run in tests:
// who knocks next, which case they bring, what each decision does to flags/suspicion, which
// signs the player can see, and which messages/clippings arrive after a decision.
// The engine glue lives in CampaignDirector.js; the UI never decides outcomes itself.
import { content } from '../content/ContentRegistry.js';
import { seededRandom } from '../rug/RugDefinition.js';

export const ACTIONS = ['accept', 'refuse', 'police', 'shoot', 'deliver'];
// Investigation tools extend what the bench can confirm on the rug / in the paperwork.
export const INVESTIGATION = { thread_tweezers: 'rug', redcard_dropper: 'rug', flashledger: 'document' };
const VERBS = { shoot: 'atirou', police: 'denunciou', release: 'liberou', refuse: 'recusou' };

export function defaultCampaign(fresh = true) {
  return { version: 1, day: 1, shift: 'day', lab: 0, drawer: false, tutorial: fresh ? 'pending' : 'done',
    decisions: {}, served: [], seen: [], inbox: [], observed: {}, heard: {}, owned: [], kills: { guilty: 0, innocent: 0 },
    log: [], ending: null, debt: { paid: 0, missed: 0, carry: 0 } };
}

// The uncle's debt to Benny: the campaign goal. Three installments, paid from the cash box on the
// morning after the due day. A missed one rolls into the next with interest; missing two, or the
// last one, ends the tape. Paying all three is the good ending.
export const DEBT = { due: [3, 6, 9], amounts: [600, 1200, 1800], interest: .3 };
export function debtStatus(state) {
  const d = state.debt || { paid: 0, missed: 0, carry: 0 }, index = d.paid + d.missed;
  if (index >= DEBT.due.length) return null;
  return { index, due: DEBT.due[index], amount: DEBT.amounts[index] + d.carry, total: DEBT.due.length, paid: d.paid, missed: d.missed };
}
export function settleDebt(state, cash) {
  const s = debtStatus(state);
  if (!s || state.day - 1 < s.due) return null;
  const d = state.debt, last = s.index === DEBT.due.length - 1;
  const r = { index: s.index, amount: s.amount, paid: cash >= s.amount, ending: null };
  if (r.paid) { d.paid++; d.carry = 0; if (last) r.ending = d.missed ? 'quitado_atraso' : 'quitado'; }
  else { d.missed++; d.carry = Math.round(s.amount * (1 + DEBT.interest) / 10) * 10; if (last || d.missed >= 2) r.ending = 'cobrado'; }
  r.next = debtStatus(state);
  return r;
}

const strings = (v, max = 400) => Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, max) : [];
// Sanitizes a saved campaign; unknown or broken fields fall back to defaults (old saves have none).
export function loadCampaign(saved, fresh) {
  const c = defaultCampaign(fresh);
  if (!saved || typeof saved !== 'object' || saved.version !== 1) return c;
  const int = (v, d, max) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : d;
  c.day = Math.max(1, int(saved.day, 1, 9999)); c.lab = int(saved.lab, 0, 4);
  c.shift = saved.shift === 'night' ? 'night' : 'day'; c.drawer = saved.drawer === true;
  c.tutorial = ['pending', 'done', 'skipped'].includes(saved.tutorial) ? saved.tutorial : c.tutorial;
  for (const key of ['served', 'seen', 'inbox', 'owned']) c[key] = strings(saved[key], 2000);
  for (const key of ['decisions', 'heard']) if (saved[key] && typeof saved[key] === 'object')
    for (const [k, v] of Object.entries(saved[key])) if (typeof v === 'string') c[key][k] = v;
  if (saved.observed && typeof saved.observed === 'object')
    for (const [k, v] of Object.entries(saved.observed)) c.observed[k] = strings(v, 40);
  c.kills = { guilty: int(saved.kills?.guilty, 0, 999), innocent: int(saved.kills?.innocent, 0, 999) };
  c.log = Array.isArray(saved.log) ? saved.log.filter((e) => e && typeof e.visitor === 'string').slice(-200) : [];
  c.ending = typeof saved.ending === 'string' ? saved.ending : null;
  if (saved.debt && typeof saved.debt === 'object') c.debt = { paid: int(saved.debt.paid, 0, 3), missed: int(saved.debt.missed, 0, 3), carry: int(saved.debt.carry, 0, 1e7) };
  return c;
}

export const visitor = (id) => content.get('visitors', id);
// The identity behind an alias: decisions and flags always land on the original client.
export function identityOf(v) {
  let cur = v, guard = 0;
  while (cur?.returnOf && guard++ < 5) cur = visitor(cur.returnOf) || null;
  return cur?.client || cur?.id || v?.client || v?.id;
}
export const flagFor = (verb, v) => `${VERBS[verb] || verb}_${identityOf(v)}`;

// An identity is closed once someone was shot or reported: nobody of it knocks again.
export function identityClosed(state, flags, v) {
  const id = identityOf(v);
  return flags.includes(`atirou_${id}`) || flags.includes(`denunciou_${id}`);
}

// Next open case for a cast visitor (same client, right shift, level and story requirements).
export function nextCase(v, { flags = [], done = [], level = 1, night = null } = {}) {
  if (!v?.client) return null;
  const cases = content.all('cases').filter((c) => c.client === v.client && !done.includes(c.id) && c.minLevel <= level
    && (night === null || !!c.night === night) && (c.requires || []).every((f) => flags.includes(f)));
  cases.sort((a, b) => a.minLevel - b.minLevel || a.id.localeCompare(b.id));
  return cases[0] || null;
}

// Who rings the bell. Deterministic per (day, shift, served count) so reloads keep the same visitor.
export function nextVisit(state, { flags = [], done = [], level = 1, seed = 1 } = {}) {
  const night = state.shift === 'night';
  const rng = seededRandom((seed ^ (state.day * 7919) ^ (night ? 0x5f3 : 0x2a1) ^ (state.served.length * 104729)) >>> 0);
  const all = content.all('visitors');
  const pool = [];
  for (const v of all) {
    if (v.queue === 'passage' || identityClosed(state, flags, v)) continue;
    if (v.returnOf) {
      if (night && v.trigger?.flag && flags.includes(v.trigger.flag) && !state.served.includes(v.id)) pool.push({ v, kind: 'return', w: 3 });
      continue;
    }
    const c = nextCase(v, { flags, done, level, night });
    if (c) pool.push({ v, kind: 'case', caseId: c.id, w: c.weight || 1 });
  }
  // Returns of the same identity never stack: the earliest unserved alias goes first.
  const firstReturn = new Map();
  for (const p of pool) if (p.kind === 'return') { const id = identityOf(p.v); if (!firstReturn.has(id)) firstReturn.set(id, p); }
  const candidates = pool.filter((p) => p.kind !== 'return' || firstReturn.get(identityOf(p.v)) === p);
  if (!night || !candidates.length) {
    // Day: passers-by fill the queue between story clients (and any night with nobody due).
    const passers = all.filter((v) => v.queue === 'passage');
    const fresh = passers.filter((v) => !state.served.includes(v.id));
    const list = fresh.length ? fresh : passers;
    for (const v of list) candidates.push({ v, kind: 'passage', w: night ? .2 : .8 });
  }
  const total = candidates.reduce((a, p) => a + p.w, 0);
  let r = rng() * total;
  const pick = candidates.find((p) => (r -= p.w) < 0) || candidates[0];
  return pick ? { visitor: pick.v.id, kind: pick.kind, caseId: pick.caseId || null, night } : null;
}

// Fixed tutorial visits: Mabel's shop rug by day, Ellis's short night job.
export const TUTORIAL = { day: { visitor: 'mabel_frost', kind: 'case', caseId: 'frost_demonstracao', night: false },
  night: { visitor: 'ellis_rook', kind: 'case', caseId: 'rook_balanca', night: true, short: true } };

// Evidence of a visitor: authored evidence, or one entry per sign (source: the visitor) as fallback.
export function evidenceOf(v) {
  if (v?.evidence?.length) return v.evidence;
  return (v?.tells || []).map((tell) => ({ tell, source: v.case || v.id, observe: content.get('tells', tell)?.inspect || tell }));
}

// Can the player see this sign with what they own? `how`: camera | peephole | order | paper | bench | dialogue
export function canSee(state, tellId, how) {
  const t = content.get('tells', tellId);
  if (!t) return false;
  const bonus = state.owned.filter((id) => INVESTIGATION[id] === t.category).length;
  const lab = state.lab + bonus + (how === 'peephole' ? 1 : 0);
  if (how === 'dialogue') return true;
  if (t.category === 'body') return (how === 'camera' || how === 'peephole') && t.minLab <= lab;
  if (t.category === 'document') return (how === 'order' || how === 'paper') && t.minLab <= lab;
  if (t.category === 'rug') return how === 'bench' && t.minLab <= lab;
  return false; // behaviour shows only in what they say and do (dialogue tags)
}

// Records an observation; returns true when it is new.
export function observe(state, visitorId, tellId) {
  const list = state.observed[visitorId] ||= [];
  if (list.includes(tellId)) return false;
  list.push(tellId); return true;
}

// Which signs an inspection reveals right now (only signs this visitor actually has).
export function inspect(state, v, how, { sources = [] } = {}) {
  const found = [];
  for (const e of evidenceOf(v)) {
    if (!canSee(state, e.tell, how)) continue;
    // Newspaper evidence needs its clipping on the table.
    if (how === 'paper' && !sources.includes(e.source)) continue;
    if (how === 'order' && content.get('clippings', e.source)) continue;
    if (observe(state, v.id, e.tell)) found.push(e);
  }
  return found;
}

// Fairness rule of the design: every psychopath carries >= 3 signs in >= 2 categories.
export function fairness(v) {
  const cats = new Set((v.tells || []).map((t) => content.get('tells', t)?.category).filter(Boolean));
  return { signs: v.tells?.length || 0, categories: cats.size, fair: v.role !== 'psychopath' || ((v.tells?.length || 0) >= 3 && cats.size >= 2) };
}

const OUTCOME = (v, visit) => content.get('outcomes', visit.caseId || v.outcomeCase || v.case || '') ||
  content.get('outcomes', v.outcomeCase || '') || null;
const narratorLine = (id, n = 0) => { const l = content.get('narrator', id)?.lines || []; return l.length ? l[n % l.length] : ''; };

// Applies a decision. `stage`: reception | delivery. `verdict` (delivery): clean | traces | visible | null.
// Returns what the engine needs: outcome text, flags to set, suspicion delta, whether to pay.
export function decide(state, visit, action, { stage = 'reception', verdict = null, flags = [] } = {}) {
  const v = visitor(visit.visitor);
  if (!v || !ACTIONS.includes(action)) throw new Error('decisão inválida');
  const guilty = v.role === 'psychopath', outcome = OUTCOME(v, visit);
  const r = { action, stage, key: null, text: '', flags: [], suspicion: 0, pay: false, closesJob: action !== 'accept', ending: null };
  const story = !!(v.case || v.returnOf); // cast and returns carry flags; passers-by do not
  if (action === 'accept') { r.closesJob = false; return r; }
  if (action === 'shoot') {
    r.key = guilty ? 'shot_guilty' : 'shot_innocent';
    r.flags.push(flagFor('shoot', v));
    if (guilty) { state.kills.guilty++; r.suspicion = 1; }
    else { state.kills.innocent++; r.suspicion = 5; if (state.kills.innocent >= 2) r.ending = 'preso'; }
  } else if (action === 'police') {
    r.key = 'police'; r.flags.push(flagFor('police', v));
    // A false report costs credibility; reporting after cleaning the evidence points at you.
    r.suspicion = (guilty ? 0 : 1) + (stage === 'delivery' && verdict === 'clean' ? 2 : 0);
  } else if (action === 'refuse') {
    r.key = 'refused'; r.flags.push(flagFor('refuse', v));
    if (guilty) r.flags.push(flagFor('release', v)); // turned away, still free
  } else if (action === 'deliver') {
    r.pay = true; r.flags.push(flagFor('release', v));
    if (guilty || v.role === 'accomplice') {
      r.key = verdict === 'clean' ? 'accomplice' : 'released';
      if (verdict === 'clean') r.suspicion = guilty ? 2 : 1;
    }
  }
  if (!story) r.flags = r.flags.filter((f) => !/^(atirou|denunciou|liberou|recusou)_/.test(f) || action === 'shoot');
  r.text = (r.key && outcome?.[r.key]) || ({
    shot_guilty: narratorLine('depois_atirar_culpado', state.day), shot_innocent: narratorLine('depois_atirar_inocente', state.day),
    police: narratorLine('policia_na_porta', state.day), refused: 'A ficha volta pelo vão. Os passos somem na calçada.',
    released: 'A peça sai pela porta. A rua engole o barulho dos passos.', accomplice: 'A peça sai limpa. Ninguém vai achar nada nela.',
  })[r.key] || '';
  state.decisions[v.id] = action === 'deliver' ? (r.key || 'delivered') : r.key;
  if (!state.served.includes(v.id)) state.served.push(v.id);
  state.log.push({ day: state.day, visitor: v.id, identity: identityOf(v), action, key: r.key, verdict });
  if (r.ending) state.ending = r.ending;
  for (const f of r.flags) if (!flags.includes(f)) flags.push(f);
  return r;
}

// Messages and clippings whose trigger is now satisfied and that were never delivered.
export function collectNews(state, { flags = [], done = [] } = {}) {
  const fresh = [];
  for (const collection of ['messages', 'clippings']) {
    for (const item of content.all(collection)) {
      const key = `${collection}:${item.id}`, t = item.trigger || {};
      if (state.seen.includes(key) || state.inbox.includes(key)) continue;
      const ok = (t.after ? done.includes(t.after) : true) && (t.flag ? flags.includes(t.flag) : true) && (t.day ? state.day >= t.day : true)
        && (t.after || t.flag || t.day);
      if (ok) { state.inbox.push(key); fresh.push({ collection, item }); }
    }
  }
  return fresh;
}

// Advances the clock after a visit is resolved: day job -> night; night -> next day.
export function advanceShift(state) {
  if (state.shift === 'day') { state.shift = 'night'; return 'night'; }
  state.shift = 'day'; state.day++;
  if (state.day >= 2 && state.tutorial === 'pending') state.tutorial = 'done';
  return 'day';
}
