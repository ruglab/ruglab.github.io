// Dev screenshot helper: node tests/shot.mjs [url] [out.png] [width] [height] [action]
// action: none | menu | contracts | shop | finish
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const [url = 'http://127.0.0.1:5173/?play', out = 'shot.png', width = '1440', height = '900', action = 'none'] = process.argv.slice(2);
const local = process.env.LOCALAPPDATA || '';
const candidates = [
  join(local, 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe'),
  'C:/Program Files (x86)/Microsoft/EdgeCore/158.0.4370.45/msedge.exe',
];
const executablePath = candidates.find(existsSync);
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__RUG_LAB__?.scene.getScene('Workshop')?.ready, null, { timeout: 30000 });
await page.waitForTimeout(800);
const box = await page.evaluate(() => { const b = window.__RUG_LAB__.scene.getScene('Workshop').rugBounds; return { x: b.x, y: b.y, w: b.width, h: b.height }; });
if (action === 'scrub') {
  await page.mouse.move(box.x + box.w * .2, box.y + box.h * .3);
  await page.mouse.down();
  for (let i = 0; i <= 40; i++) await page.mouse.move(box.x + box.w * (.2 + .6 * i / 40), box.y + box.h * (.3 + .1 * Math.sin(i / 4)), { steps: 2 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}
if (action === 'rotary') {
  const cx = box.x + box.w * .5, cy = box.y + box.h * .5;
  const pass = async (key, rows, fn) => {
    await page.keyboard.press(key);
    await page.mouse.move(cx - box.w * .25, cy - box.h * .15); await page.mouse.down();
    await fn(); await page.mouse.up();
  };
  const zig = async () => { for (let i = 0; i <= 30; i++) { await page.waitForTimeout(30); await page.mouse.move(cx + box.w * .25 * Math.sin(i * .5), cy - box.h * .15 + box.h * .3 * i / 30, { steps: 2 }); } };
  await pass('1', 0, zig);
  await pass('2', 0, zig);
  await page.waitForTimeout(600);
  await pass('3', 0, async () => {
    for (let i = 0; i <= 90; i++) {
      const a = i * .21, rr = box.w * .07 + i * .9;
      await page.mouse.move(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .7, { steps: 2 }); await page.waitForTimeout(25);
      if (i === 80) { await page.screenshot({ path: out.replace('.png', '-down.png') }); await page.screenshot({ path: out.replace('.png', '-zoom.png'), clip: { x: cx - 320, y: cy - 200, width: 640, height: 400 } }); }
    }
  });
}
if (action === 'foam') {
  // Stages of the foam: product froth -> rotary cream on the left half -> squeegee + vacuum.
  const cx = box.x + box.w * .5, cy = box.y + box.h * .5;
  const clip = { x: cx - 360, y: cy - 190, width: 720, height: 380 };
  const sweep = async (key, x0, x1, rows = 4, wait = 25) => {
    await page.keyboard.press(key);
    for (let r = 0; r < rows; r++) {
      const y = cy - box.h * .2 + box.h * .4 * r / Math.max(1, rows - 1);
      await page.mouse.move(box.x + box.w * x0, y); await page.mouse.down();
      for (let i = 0; i <= 20; i++) { await page.mouse.move(box.x + box.w * (x0 + (x1 - x0) * i / 20), y, { steps: 2 }); await page.waitForTimeout(wait); }
      await page.mouse.up();
    }
  };
  await sweep('1', .2, .8, 5); await sweep('2', .2, .8, 5);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: out.replace('.png', '-1produto.png'), clip });
  await page.keyboard.press('3');
  await page.mouse.move(cx - box.w * .18, cy); await page.mouse.down();
  for (let i = 0; i <= 120; i++) { const a = i * .2, rr = box.w * .05 + (i % 40) * .8; await page.mouse.move(cx - box.w * .18 + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8, { steps: 2 }); await page.waitForTimeout(25); }
  await page.mouse.up(); await page.waitForTimeout(200);
  await page.screenshot({ path: out.replace('.png', '-2rotativa.png'), clip });
  await sweep('4', .2, .8, 5, 30); await sweep('5', .2, .8, 6, 30); await sweep('5', .2, .8, 6, 30);
  await page.waitForTimeout(400);
  await page.screenshot({ path: out.replace('.png', '-3rodo-aspirador.png'), clip });
}
if (action === 'vac') {
  // Wet a band, vacuum only its left half, compare with the untouched rug above/below.
  const y0 = box.y + box.h * .42, y1 = box.y + box.h * .58;
  await page.keyboard.press('1');
  for (const y of [y0, (y0 + y1) / 2, y1]) {
    await page.mouse.move(box.x + box.w * .15, y); await page.mouse.down();
    for (let i = 0; i <= 24; i++) { await page.mouse.move(box.x + box.w * (.15 + .7 * i / 24), y, { steps: 2 }); await page.waitForTimeout(30); }
    await page.mouse.up();
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: out.replace('.png', '-wet.png') });
  await page.keyboard.press('5');
  for (let pass = 0; pass < 3; pass++) for (const y of [y0, (y0 + y1) / 2, y1]) {
    await page.mouse.move(box.x + box.w * .15, y); await page.mouse.down();
    for (let i = 0; i <= 14; i++) { await page.mouse.move(box.x + box.w * (.15 + .35 * i / 14), y, { steps: 2 }); await page.waitForTimeout(30); }
    await page.mouse.up();
  }
  await page.mouse.move(box.x + box.w * 1.2, box.y);
  await page.waitForTimeout(600);
  await page.screenshot({ path: out.replace('.png', '-vac.png') });
}
if (action === 'wash') {
  // Hose a band, then capture with the water still on the rug.
  await page.keyboard.press('1');
  await page.mouse.move(box.x + box.w * .1, box.y + box.h * .45); await page.mouse.down();
  for (let i = 0; i <= 60; i++) { await page.mouse.move(box.x + box.w * (.1 + .8 * i / 60), box.y + box.h * (.45 + .06 * Math.sin(i / 3)), { steps: 2 }); await page.waitForTimeout(35); }
  await page.mouse.up(); await page.waitForTimeout(250);
  await page.screenshot({ path: out.replace('.png', '-down.png'), clip: { x: box.x + box.w * .2, y: box.y + box.h * .25, width: 640, height: 400 } });
}
if (action === 'luminol') { await page.keyboard.press('l'); await page.waitForTimeout(700); }
if (action === 'washlum') { await page.mouse.move(box.x + box.w * .5, box.y + box.h * .5); await page.mouse.down(); for (let i = 0; i <= 60; i++) { await page.waitForTimeout(30); await page.mouse.move(box.x + box.w * (.3 + .4 * Math.sin(i / 9) ** 2), box.y + box.h * (.3 + .4 * i / 60), { steps: 2 }); } await page.mouse.up(); await page.waitForTimeout(1500); await page.keyboard.press('l'); await page.waitForTimeout(700); }
if (action === 'insert') { await page.click('.title-insert'); await page.waitForTimeout(6500); }
if (action === 'menu') await page.click('.header-new-job');
if (action === 'contracts') await page.keyboard.press('c');
if (action === 'shop') await page.keyboard.press('u');
if (action === 'finish') await page.evaluate(() => { const s = window.__RUG_LAB__.scene.getScene('Workshop'); s.restorationUI.devMenu.prepareFinish?.(true); });
await page.waitForTimeout(700);
await page.screenshot({ path: out });
console.log(JSON.stringify({ out, errors }));
await browser.close();
