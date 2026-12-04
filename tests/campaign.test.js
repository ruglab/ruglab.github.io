import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAll } from './helpers/content.js';
import { content } from '../src/content/ContentRegistry.js';
import { DialogueRunner } from '../src/campaign/Dialogue.js';
import { defaultCampaign, loadCampaign, nextVisit, nextCase, decide, collectNews, identityOf, fairness, inspect,
  advanceShift, evidenceOf, visitor, TUTORIAL } from '../src/campaign/Campaign.js';

const { compiled, inkErrors } = loadAll();

test('ink: every script compiles and its tags resolve', () => {
  assert.deepEqual(inkErrors, [], inkErrors.join('\n'));
  assert.ok(Object.keys(compiled).length >= 35);
});

test('ink: every visitor has a door scene with recepcao and entrega', () => {
  for (const v of content.all('visitors')) {
    assert.ok(compiled[v.id], `sem diálogo: ${v.id}`);
    for (const knot of ['recepcao', 'entrega']) {
      const r = new DialogueRunner(v.id);
      r.start(knot); const first = r.next();
      assert.ok(first?.text || first?.choices, `${v.id}.${knot} vazio`);
    }
  }
});

test('ink: choices always lead somewhere and lines have speakers', () => {
  for (const v of content.all('visitors')) {
    for (let pick = 0; pick < 4; pick++) {
      const r = new DialogueRunner(v.id); r.start('recepcao');
      for (let n = 0, line; n < 80 && (line = r.next()); n++) {
        if (line.choices) { r.choose(Math.min(pick, line.choices.length - 1)); continue; }
        assert.ok(line.tags.speaker, `${v.id}: fala sem speaker "${line.text}"`);
      }
    }
  }
});

test('door: every psychopath is fair (>=3 signs, >=2 categories) and every return points home', () => {
  for (const v of content.all('visitors')) {
    assert.ok(fairness(v).fair, `${v.id} viola a regra de justiça`);
    if (v.returnOf) {
      assert.equal(identityOf(v), visitor(v.returnOf).client, v.id);
      assert.ok(visitor(v.returnOf).returns.includes(v.id), `${v.returnOf} não lista ${v.id}`);
      assert.equal(v.trigger.flag, `liberou_${identityOf(v)}`);
    }
    for (const e of evidenceOf(v)) assert.ok(v.tells.includes(e.tell), `${v.id}: evidência fora dos sinais`);
  }
});

test('door: essential signs of every psychopath are readable at L0', () => {
  for (const v of content.all('visitors').filter((x) => x.role === 'psychopath')) {
    const visible = v.tells.filter((t) => content.get('tells', t).minLab === 0);
    assert.ok(visible.length >= 2, `${v.id}: só ${visible.length} sinal(is) em L0`);
  }
});

test('queue: day 1 brings someone, night 1 brings a night case or a passer-by', () => {
  const s = defaultCampaign();
  const day = nextVisit(s, { level: 1 });
  assert.ok(day && visitor(day.visitor));
  s.shift = 'night';
  const night = nextVisit(s, { level: 1, seed: 7 });
  assert.ok(night);
  if (night.kind === 'case') assert.ok(content.get('cases', night.caseId).night);
});

test('decisions: shooting a psychopath, an innocent, delivering, reporting', () => {
  const s = defaultCampaign(), flags = [];
  const r1 = decide(s, { visitor: 'ventura', caseId: 'ventura_escritorio' }, 'shoot', { flags });
  assert.equal(r1.key, 'shot_guilty'); assert.ok(flags.includes('atirou_ventura'));
  assert.equal(r1.text, content.get('outcomes', 'ventura_escritorio').shot_guilty);
  const r2 = decide(s, { visitor: 'ellis_rook', caseId: 'rook_balanca' }, 'shoot', { flags });
  assert.equal(r2.key, 'shot_innocent'); assert.ok(r2.suspicion >= 5); assert.equal(s.ending, null);
  const r3 = decide(s, { visitor: 'harvey_reed', caseId: 'reed_avental' }, 'shoot', { flags });
  assert.equal(r3.ending, 'preso');
  const r4 = decide(s, { visitor: 'nora_pike', caseId: 'pike_espera' }, 'deliver', { stage: 'delivery', verdict: 'clean', flags });
  assert.equal(r4.key, 'accomplice'); assert.ok(r4.pay); assert.ok(flags.includes('liberou_nora_pike'));
  const r5 = decide(s, { visitor: 'silas_bell', caseId: 'bell_coro' }, 'police', { stage: 'delivery', verdict: 'clean', flags });
  assert.ok(flags.includes('denunciou_silas_bell')); assert.equal(r5.suspicion, 2);
});

test('aliases: a released psychopath returns under another name; decisions land on the identity', () => {
  const s = defaultCampaign(), flags = [];
  decide(s, { visitor: 'ventura', caseId: 'ventura_escritorio' }, 'deliver', { stage: 'delivery', verdict: 'traces', flags });
  s.shift = 'night';
  const done = ['ventura_escritorio'];
  let found = null;
  for (let seed = 1; seed < 400 && !found; seed++) { const v = nextVisit(s, { flags, done, level: 1, seed }); if (v?.kind === 'return') found = v; }
  assert.ok(found, 'nenhum retorno apareceu');
  assert.ok(['hugh_fen', 'walter_kern'].includes(found.visitor));
  assert.equal(identityOf(visitor(found.visitor)), 'ventura');
  decide(s, found, 'shoot', { stage: 'reception', flags });
  assert.ok(flags.includes('atirou_ventura'));
  for (let seed = 1; seed < 200; seed++) {
    const v = nextVisit(s, { flags, done, level: 1, seed });
    if (v) assert.notEqual(identityOf(visitor(v.visitor)), 'ventura');
  }
});

test('news: a decision unlocks its clipping; index clippings arrive on day 1; nothing repeats', () => {
  const s = defaultCampaign(), flags = [];
  const day1 = collectNews(s, { flags }).map((n) => n.item.id);
  assert.ok(day1.some((id) => id.startsWith('porta_indice_')));
  decide(s, { visitor: 'ventura', caseId: 'ventura_escritorio' }, 'police', { flags });
  const after = collectNews(s, { flags }).map((n) => n.item.id);
  assert.ok(after.includes('porta_denunciou_ventura'));
  assert.equal(collectNews(s, { flags }).length, 0);
});

test('inspection: camera sees body signs up to the lab level; paper needs the clipping', () => {
  const s = defaultCampaign();
  for (const e of inspect(s, visitor('silas_bell'), 'camera')) assert.equal(content.get('tells', e.tell).category, 'body');
  const vent = visitor('ventura');
  assert.equal(inspect(s, vent, 'paper', { sources: [] }).length, 0);
  assert.ok(inspect(s, vent, 'paper', { sources: ['porta_indice_pratt'] }).some((e) => e.tell === 'numero_pratt'));
});

test('saves: old careers skip the tutorial, broken campaign data falls back to defaults', () => {
  assert.equal(loadCampaign(null, false).tutorial, 'done');
  assert.equal(loadCampaign(null, true).tutorial, 'pending');
  const c = loadCampaign({ version: 1, day: -4, lab: 99, shift: 'x', served: ['a', 3], kills: { guilty: 'x' } }, false);
  assert.equal(c.day, 1); assert.equal(c.lab, 0); assert.equal(c.shift, 'day'); assert.deepEqual(c.served, ['a']);
  const s = defaultCampaign(); advanceShift(s); assert.equal(s.shift, 'night'); advanceShift(s); assert.equal(s.day, 2);
});

test('tutorial: fixed visits exist and the tape waits only on known events', () => {
  for (const v of Object.values(TUTORIAL)) { assert.ok(visitor(v.visitor)); assert.ok(content.get('cases', v.caseId)); }
  assert.ok(nextCase(visitor('mabel_frost'), { level: 1, night: false }));
  const r = new DialogueRunner('tape_tutorial'); r.start('fita');
  let waits = 0; for (let line; (line = r.next());) { if (line.choices) break; if (line.tags.wait) waits++; }
  assert.ok(waits >= 10);
});
