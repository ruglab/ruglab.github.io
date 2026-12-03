// Dev helper: renders baked props enlarged. node tests/props-shot.mjs out.png
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[2] || 'props.png';
const local = process.env.LOCALAPPDATA || '';
const executablePath = [join(local, 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe'), 'C:/Program Files (x86)/Microsoft/EdgeCore/158.0.4370.45/msedge.exe'].find(existsSync);
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.goto('http://127.0.0.1:5173/?play');
await page.evaluate(async () => {
  const P = await import('/src/fx/Props.js');
  document.body.innerHTML = ''; document.body.style.background = '#000';
  const c = document.createElement('canvas'); c.width = 1400; c.height = 900; document.body.append(c);
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true;
  const floor = P.bakeFloorTile(512);
  ctx.fillStyle = ctx.createPattern(floor, 'repeat'); ctx.fillRect(0, 0, 1400, 900);
  const z = 4;
  const put = (cv, x, y, s = z / 2) => ctx.drawImage(cv, x, y, cv.width * s, cv.height * s);
  put(P.bakeShelf(110, 112), 20, 20);
  put(P.bakeBucket(66, 66), 520, 20);
  put(P.bakeExtractor(100, 126), 860, 20);
  put(P.bakeDrain(100), 520, 380);
});
await page.screenshot({ path: out });
await browser.close();
console.log(out);
