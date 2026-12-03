import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';
import { FluidSurfaceDetails } from '../src/fx/FluidSurfaceDetails.js';

test('one normal-speed extraction stroke leaves a broad visibly dry lane', () => {
  const s = new RugSimulation(100, 60);
  s.water.fill(0.7); s.wetness.fill(0.8); s.foam.fill(0.4);
  for (let x = 10; x < 90; x += 100 / 60) {
    s.apply('vacuum', x, 30, GAME_CONFIG.toolRadius.vacuum, {x: 100 / 60, y: 0}, 1 / 60);
    s.update(1 / 60);
  }
  for (const y of [24, 30, 36]) {
    const i = s.index(50, y);
    assert.ok(s.water[i] < 0.04, 'surface water is extracted in a single stroke');
    assert.ok(s.wetness[i] < 0.04, 'fiber moisture is also visibly removed');
    assert.ok(s.foam[i] < 0.03);
  }
});

test('bilinear pressure transport conserves all channels on diagonal strokes', () => {
  const s = new RugSimulation(40, 40);
  const center = s.index(20, 20);
  for (const channel of MOBILE_CHANNELS) s[channel][center] = 2;
  s.applyJet(20, 20, 14, {x:1, y:1}, 0.1);
  for (const channel of MOBILE_CHANNELS) {
    assert.ok(Math.abs(s[channel].reduce((a,b)=>a+b,0) + s.runoff[channel] - 2) < 1e-6);
  }
  assert.ok(s.water[s.index(23, 23)] > 0);
  assert.ok(s.water[s.index(22, 23)] > 0, 'ridge spans neighbors rather than rounding to a single pixel');
});

test('foam detail sites follow the local flow without modifying physical fields', () => {
  const s = new RugSimulation(30,30);
  s.foam.fill(0.5); s.water.fill(0.5); s.velocityX.fill(2);
  const details = new FluidSurfaceDetails(s);
  const site = details.sites.find(p=>p.x>10 && p.x<15 && p.y>10 && p.y<15);
  const before = site.x;
  const ctx = {beginPath(){},arc(){},fill(){},stroke(){},moveTo(){},lineTo(){}};
  details.draw(ctx, s, 4, 1/30);
  assert.ok(site.x > before);
  assert.ok(s.foam.every(v=>v===0.5));
});
