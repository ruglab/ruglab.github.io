import test from 'node:test';
import assert from 'node:assert/strict';
import { ToolOrientation } from '../src/tools/ToolOrientation.js';
import { TOOLS } from '../src/tools/ToolCatalog.js';

test('HUD shortcuts follow the cleaning workflow, extractor last', () => {
  assert.deepEqual(TOOLS.map(([name]) => name), ['hose', 'product', 'rotary', 'squeegee', 'vacuum']);
});

test('pointer jitter and resting clicks do not rotate the tool', () => {
  const pose = new ToolOrientation();
  pose.update(100, 100, 'hose', true, 1 / 60);
  for (let n = 0; n < 120; n++) pose.update(100 + Math.sin(n), 100 + Math.cos(n), 'hose', true, 1 / 60);
  assert.equal(pose.angle, 0);
  pose.update(500, 300, 'hose', false, 1 / 60);
  pose.update(500, 300, 'hose', true, 1 / 60);
  assert.equal(pose.angle, 0);
});

test('stroke reversals keep symmetric heads stable rather than flipping 180 degrees', () => {
  for (const tool of ['brush', 'squeegee', 'vacuum']) {
    const pose = new ToolOrientation();
    pose.update(0, 0, tool, true, 1 / 60);
    for (let n = 0; n < 120; n++) pose.update(0, n % 2 ? -20 : 20, tool, true, 1 / 60);
    assert.equal(pose.angle, 0);
  }
});

test('directional nozzle rotation is continuous and bounded across angle wrap', () => {
  const pose = new ToolOrientation();
  pose.angle = Math.PI - 0.01;
  pose.update(0, 0, 'hose', true, 1 / 60);
  let previous = pose.angle;
  for (let n = 0; n < 100; n++) {
    const angle = pose.update(0.2, -20, 'hose', true, 1 / 60);
    assert.ok(Math.abs(angle - previous) <= 7 / 60 + 1e-8);
    previous = angle;
  }
  assert.ok(Math.abs(pose.angle - Math.PI) < 0.02, 'takes the short route, not a full spin');
});
