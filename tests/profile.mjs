// CPU profile of the running game (real GPU): node tests/profile.mjs [url]
// Makes foam with the rotary, then profiles 3 s and prints the hottest functions by self time.
import { chromium } from 'playwright-core';
import { join } from 'node:path';

const [url = 'http://127.0.0.1:4173/?play'] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe'), headless: false,
  args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--window-size=1600,960'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(url);
await page.waitForFunction(() => window.__RUG_LAB__?.scene.getScene('Workshop')?.ready, null, { timeout: 30000 });
const box = await page.evaluate(() => { const b = window.__RUG_LAB__.scene.getScene('Workshop').rugBounds; return { x: b.x, y: b.y, w: b.width, h: b.height }; });
for (const key of ['1', '2', '3']) {
  await page.keyboard.press(key);
  await page.mouse.move(box.x + box.w * .2, box.y + box.h * .5); await page.mouse.down();
  for (let i = 0; i < 160; i++) { await page.mouse.move(box.x + box.w * (.45 + Math.cos(i * .15) * .25), box.y + box.h * (.5 + Math.sin(i * .15) * .3)); await page.waitForTimeout(8); }
  await page.mouse.up();
}
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
await page.waitForTimeout(3000);
const { profile } = await cdp.send('Profiler.stop');
const self = {}, byId = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, k) => {
  const n = byId.get(id), f = n.callFrame;
  const key = `${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber}`;
  self[key] = (self[key] || 0) + (profile.timeDeltas[k] || 0);
});
const total = Object.values(self).reduce((a, b) => a + b, 0);
console.log(Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 25)
  .map(([k, v]) => `${(v / total * 100).toFixed(1).padStart(5)}%  ${(v / 1000).toFixed(0).padStart(5)}ms  ${k}`).join('\n'));
await browser.close();
