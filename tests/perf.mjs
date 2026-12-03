// Frame-time benchmark on the real GPU (D3D11 via ANGLE), vsync off so we see headroom.
// node tests/perf.mjs [url] [seconds]
// Reports fps and frame-time percentiles during: idle, hose, product, rotary foam, vacuum.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const [url = 'http://127.0.0.1:4173/?play', seconds = '4'] = process.argv.slice(2);
const local = process.env.LOCALAPPDATA || '';
const executablePath = [join(local, 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe')].find(existsSync);
const browser = await chromium.launch({
  executablePath, headless: false,
  args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force_high_performance_gpu',
    '--disable-gpu-vsync', '--disable-frame-rate-limit', '--window-size=1600,960', '--window-position=0,0'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(url);
await page.waitForFunction(() => window.__RUG_LAB__?.scene.getScene('Workshop')?.ready, null, { timeout: 30000 });
const gpu = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl');
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
await page.evaluate(() => {
  // Frame deltas plus the time Phaser's step spends in JS (CPU side of each frame).
  const game = window.__RUG_LAB__, scene = game.scene.getScene('Workshop');
  window.__perf = { frames: [], cpu: [], parts: {} };
  const timed = (obj, name, label) => {
    const fn = obj[name].bind(obj);
    obj[name] = (...args) => { const t = performance.now(); const r = fn(...args); const p = window.__perf.parts; p[label] = (p[label] || 0) + performance.now() - t; return r; };
  };
  timed(scene.simulation, 'update', 'sim');
  timed(scene.simulation, 'apply', 'toolApply');
  timed(scene.rugRenderer, 'redraw', 'rugRedraw');
  timed(scene.floorFluidRenderer, 'redraw', 'floorRedraw');
  timed(scene.floorSimulation, 'update', 'floorSim');
  timed(scene.visuals, 'update', 'visuals');
  if (scene.rugRenderer.surface) timed(scene.rugRenderer.surface, 'update', 'shaderUpload');
  const update = scene.sys.sceneUpdate;
  scene.sys.sceneUpdate = function (time, delta) { const t = performance.now(); update.call(this, time, delta); window.__perf.cpu.push(performance.now() - t); };
  let last = performance.now();
  const loop = (now) => { window.__perf.frames.push(now - last); last = now; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
const box = await page.evaluate(() => { const b = window.__RUG_LAB__.scene.getScene('Workshop').rugBounds; return { x: b.x, y: b.y, w: b.width, h: b.height }; });
const results = [];
async function phase(label, key, pattern) {
  await page.evaluate(() => { window.__perf.frames.length = 0; window.__perf.cpu.length = 0; window.__perf.parts = {}; });
  const end = Date.now() + Number(seconds) * 1000;
  if (key) {
    await page.keyboard.press(key);
    await page.mouse.move(box.x + box.w * .3, box.y + box.h * .5); await page.mouse.down();
    let i = 0;
    while (Date.now() < end) { const [x, y] = pattern(i++); await page.mouse.move(box.x + box.w * x, box.y + box.h * y); await page.waitForTimeout(8); }
    await page.mouse.up();
  } else await page.waitForTimeout(Number(seconds) * 1000);
  const { frames, cpu, parts } = await page.evaluate(() => ({ frames: [...window.__perf.frames], cpu: [...window.__perf.cpu], parts: window.__perf.parts }));
  const sorted = frames.slice(2).sort((a, b) => a - b), c = cpu.sort((a, b) => a - b);
  const q = (list, p) => list[Math.min(list.length - 1, Math.floor(list.length * p))] || 0;
  results.push({ phase: label, fps: +(1000 / (sorted.reduce((a, b) => a + b, 0) / sorted.length)).toFixed(0),
    p95ms: +q(sorted, .95).toFixed(1), p99ms: +q(sorted, .99).toFixed(1), cpuAvgMs: +(c.reduce((a, b) => a + b, 0) / c.length).toFixed(2), cpuP95ms: +q(c, .95).toFixed(2),
    ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +(v / Math.max(1, c.length)).toFixed(2)])) });
}
const zig = (i) => [.15 + .7 * ((i % 120) / 120), .2 + .6 * (Math.floor(i / 120) % 4) / 3];
const swirl = (i) => [.45 + Math.cos(i * .15) * (.08 + (i % 200) / 2000), .5 + Math.sin(i * .15) * .18];
await phase('parado', null);
await phase('pressão', '1', zig);
await phase('produto', '2', zig);
await phase('rotativa (espuma)', '3', swirl);
await phase('espuma parada', null);
await phase('aspirador', '5', zig);
console.log('GPU:', gpu);
console.table(results);
await browser.close();
