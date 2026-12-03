import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

const R = GAME_CONFIG.toolRadius.rotary;
const sum = (a) => a.reduce((t, v) => t + v, 0);
// Only what is under the pad: the product reacts on its own elsewhere.
const local = (s, a) => { let t = 0; for (let y = 30 - 2 * R; y <= 30 + 2 * R; y++) for (let x = 40 - 2 * R; x <= 40 + 2 * R; x++) if (x >= 0 && y >= 0 && x < s.width && y < s.height && Math.hypot(x - 40, y - 30) < R * 1.3) t += a[s.index(x, y)]; return t; };
const soil = (s) => sum(s.drySoil) + sum(s.embeddedSoil) + sum(s.suspendedSoil) + sum(s.foamDirt)
  + s.runoff.suspendedSoil + s.runoff.foamDirt;

function prepared({ soap = .25, water = .3, wet = .4 } = {}) {
  const s = new RugSimulation(80, 60);
  s.soap.fill(soap); s.water.fill(water); s.wetness.fill(wet);
  s.activity.fill(soap ? .8 : 0);
  return s;
}
// Held still at the centre for `seconds`, like a player parking the machine on a stain.
function hold(s, tool, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) { s.apply(tool, 40, 30, R, { x: 0, y: 0 }, 1 / 60); s.update(1 / 60); }
}

test('rotary whips product into foam while held still; the hand brush does not', () => {
  const rotary = prepared(), brush = prepared();
  hold(rotary, 'rotary', .5); hold(brush, 'brush', .5);
  const i = rotary.index(40, 30);
  assert.ok(local(rotary, rotary.foam) > local(brush, brush.foam) * 2.5, `rotary ${local(rotary, rotary.foam)} vs brush ${local(brush, brush.foam)}`);
  assert.ok(rotary.agitation[i] > .5);
});

test('rotary foam needs both water and product', () => {
  const full = prepared(), dry = prepared({ water: 0, wet: 0 }), noSoap = prepared({ soap: 0 });
  for (const s of [full, dry, noSoap]) hold(s, 'rotary', .5);
  assert.ok(local(full, full.foam) > local(dry, dry.foam) * 5, `${local(full, full.foam)} vs dry ${local(dry, dry.foam)}`);
  assert.ok(local(full, full.foam) > local(noSoap, noSoap.foam) * 5);
});

test('active product + rotary releases impregnated stain faster than the brush, foam turns dirty', () => {
  const rotary = prepared(), brush = prepared();
  for (const s of [rotary, brush]) { s.protectedSoil.fill(.4); s.embeddedSoil.fill(.5); }
  hold(rotary, 'rotary', 2);
  for (let t = 0; t < 2; t += 1 / 60) { brush.apply('brush', 40 + Math.sin(t * 20) * 6, 30, R, { x: Math.cos(t * 20) * 2, y: 0 }, 1 / 60); brush.update(1 / 60); }
  const released = (s) => .4 * s.length - sum(s.protectedSoil);
  assert.ok(released(rotary) > released(brush), `rotary ${released(rotary)} brush ${released(brush)}`);
  assert.ok(sum(rotary.foamDirt) > 1, 'foam carries released soil');
});

test('rotary conserves soil mass (fling and swirl only move it)', () => {
  const s = prepared();
  s.drySoil.fill(.3); s.embeddedSoil.fill(.4); s.protectedSoil.fill(.2);
  const before = soil(s);
  for (let t = 0; t < 3; t += 1 / 60) { s.apply('rotary', 10 + t * 20, 30, R, { x: 20 / 60, y: 0 }, 1 / 60); s.update(1 / 60); }
  assert.ok(Math.abs(soil(s) - before) / before < 1e-4, `${before} → ${soil(s)}`);
  for (const name of ['water', 'foam', 'foamDirt', 'suspendedSoil']) assert.ok(s[name].every((v) => v >= 0 && Number.isFinite(v)));
});
