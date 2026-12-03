import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { ToolController } from '../src/tools/ToolController.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

function setup() {
  const scene = { input: new EventEmitter(), events: new EventEmitter(), game: { events: new EventEmitter() } };
  const calls = [];
  const simulation = { width: 100, height: 100, apply: (...args) => calls.push(args) };
  const controller = new ToolController(scene, simulation,
    () => ({ x: 100, y: 100, width: 200, height: 200 }), () => {});
  return { scene, controller, calls };
}
const pointer = (x, y, buttons = 1) => ({ x, y, button: 0, buttons });

test('drag can start outside the rug, cross it, leave and return without another click', () => {
  const { scene, controller, calls } = setup();
  scene.input.emit('pointerdown', pointer(50, 150), []);
  scene.input.emit('pointermove', pointer(160, 150));
  controller.update(1 / 60);
  assert.ok(calls.some((args) => args[1] > 0 && args[1] < 100));
  scene.input.emit('pointermove', pointer(360, 150));
  controller.update(1 / 60);
  assert.equal(controller.down, true);
  const before = calls.length;
  scene.input.emit('pointermove', pointer(160, 150));
  controller.update(1 / 60);
  assert.ok(calls.length > before);
  assert.equal(controller.down, true);
});

test('release outside, missed release and blur allow a fresh click', () => {
  const { scene, controller } = setup();
  for (const event of ['pointerupoutside', 'missedRelease', 'blur']) {
    scene.input.emit('pointerdown', pointer(150, 150), []);
    if (event === 'blur') scene.game.events.emit('blur');
    else if (event === 'missedRelease') scene.input.emit('pointermove', pointer(350, 150, 0));
    else scene.input.emit(event, pointer(350, 150, 0));
    assert.equal(controller.down, false);
    scene.input.emit('pointerdown', pointer(180, 180), []);
    assert.equal(controller.down, true);
  }
});

test('tool tray clicks do not begin cleaning', () => {
  const { scene, controller, calls } = setup();
  scene.input.emit('pointerdown', pointer(150, 450), [{}]);
  controller.update(1 / 60);
  assert.equal(controller.down, false);
  assert.equal(calls.length, 0);
});

test('only the initiating touch can move or release a stroke', () => {
  const { scene, controller, calls } = setup();
  const touch = (id, x, options = {}) => ({ id, x, y: 180, wasTouch: true, ...options });
  const start = touch(1, 160);
  scene.input.emit('pointerdown', start);
  scene.input.activePointer = touch(2, 280);
  scene.input.emit('pointerdown', scene.input.activePointer);
  scene.input.emit('pointermove', scene.input.activePointer);
  scene.input.emit('pointerupoutside', touch(2, 280, { wasCanceled: true }));
  controller.update(1 / 60);
  assert.equal(controller.pointer, start);
  assert.deepEqual(calls.map(([, x]) => x), [30]);
  scene.input.emit('pointermove', touch(1, 190));
  scene.input.emit('pointerup', touch(1, 205));
  assert.equal(controller.down, false);
  assert.equal(calls.at(-1)[1], 52.5);
});

test('quick taps sample once, and secondary mouse buttons do not open or stop strokes', () => {
  const { scene, controller, calls } = setup();
  const mouse = (button, buttons) => ({ ...pointer(150, 150, buttons), id:0, button });
  scene.input.emit('pointerdown', mouse(2, 2));
  assert.equal(controller.down, false);
  scene.input.emit('pointerdown', mouse(0, 1));
  scene.input.emit('pointerup', mouse(2, 1));
  assert.equal(controller.down, true);
  scene.input.emit('pointerup', mouse(0, 0));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][5], GAME_CONFIG.tuning.fixedStep);
  assert.equal(controller.down, false);
});

test('the concentrated nozzle uses the same dose over a smaller footprint on rug and floor', () => {
  const { scene, controller } = setup();
  controller.setTool('hose');
  const brushRadius = controller.radiusFor('brush');
  const fire = () => {
    const rug = new RugSimulation(100, 100);
    controller.simulation = rug;
    let floorSample;
    controller.onSample = (_, _point, radius, _motion, dose) => { floorSample = { radius, dose }; };
    scene.input.emit('pointerdown', pointer(200, 200));
    controller.update(GAME_CONFIG.tuning.fixedStep);
    scene.input.emit('pointerup', pointer(200, 200, 0));
    return { rug, floorSample, volume: rug.water.reduce((sum, cell) => sum + cell, rug.absorbedWater) };
  };
  const open = fire();
  assert.equal(controller.toggleNozzle(), 'focus');
  const focus = fire();
  assert.ok(focus.floorSample.radius < open.floorSample.radius);
  assert.ok(focus.floorSample.dose > open.floorSample.dose);
  assert.ok(Math.abs(focus.volume - open.volume) / open.volume < .01);
  const center = focus.rug.index(50, 50);
  assert.ok(focus.rug.wetness[center] > open.rug.wetness[center]);
  assert.equal(controller.radiusFor('brush'), brushRadius);
});
