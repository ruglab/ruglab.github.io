// Browser walk-through of the door campaign (Porta v2): node tests/door-e2e.mjs [baseUrl] [outDir]
// Fresh profile: tutorial day (Mabel) -> delivery -> tutorial night (Ellis, misleading innocent) ->
// clues + luminol delivery -> shift end; then a forced night case (ventura) released, and its alias return.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [base = 'http://127.0.0.1:4173/', out = 'shots/door'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const local = process.env.LOCALAPPDATA || '';
const executablePath = [join(local, 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe'),
  'C:/Program Files (x86)/Microsoft/EdgeCore/158.0.4370.45/msedge.exe'].find(existsSync);
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
await context.addInitScript(() => { window.W = () => window.__RUG_LAB__.scene.getScene('Workshop'); });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const log = (...a) => console.log('·', ...a);
const shot = (name) => page.screenshot({ path: join(out, name + '.png') });
const wait = (ms) => page.waitForTimeout(ms);


async function boot(url) {
  await page.goto(url);
  await page.waitForFunction(() => window.__RUG_LAB__?.scene.getScene('Workshop')?.ready, null, { timeout: 40000 });
  await wait(600);
  const insert = page.locator('.title-insert');
  if (await insert.isVisible().catch(() => false)) await insert.click();
  await page.waitForFunction(() => window.__RUG_STARTED__, null, { timeout: 15000 });
  await wait(2500);
}
// Advance captions until the strip hides (picking the first choice when offered), max n clicks.
async function drainCaptions(n = 40) {
  for (let i = 0; i < n; i++) {
    const state = await page.evaluate(() => {
      const el = document.querySelector('.caption-strip');
      if (!el || el.hidden) return 'hidden';
      return el.querySelector('.cap-choices button') ? 'choice' : 'line';
    });
    if (state === 'hidden') return i;
    if (state === 'choice') await page.locator('.cap-choices button').first().click();
    else await page.keyboard.press('Enter');
    await wait(250);
  }
  return n;
}
const doorOpen = () => page.evaluate(() => !document.querySelector('.door-screen')?.hidden);
const nextBell = async () => { const b = page.locator('button', { hasText: /Próximo/i }).first(); if (await b.isVisible().catch(() => false)) await b.click(); await wait(800); };
const waitDoor = async (stage) => { if (stage === 'reception') await nextBell(); return page.waitForFunction((s) => { const d = document.querySelector('.door-screen'); return d && !d.hidden && d.dataset.stage === s; }, stage, { timeout: 20000 }); };
const action = (label) => page.locator('.door-actions button', { hasText: label }).first().click();
const campaign = () => page.evaluate(() => JSON.parse(localStorage.getItem('rug-lab-career-v1') || 'null'));
const notes = () => page.evaluate(() => [...document.querySelectorAll('.door-notes li')].map((li) => li.textContent.trim()));
async function answerAndInspect() {
  await page.locator('.door-answer').click(); await wait(400);
  for (const how of ['camera', 'peephole', 'order', 'paper']) { await page.locator(`[data-inspect="${how}"]`).click(); await wait(200); }
  for (const b of await page.locator('.door-paper button').all()) { await b.click(); await wait(60); }
}
async function finishBench() {
  await page.evaluate(() => {
    const s = window.__RUG_LAB__.scene.getScene('Workshop');
    if (s.job.night) s.deadline.left = 0; // 06:00: the client comes back with the lamp
    else s.restorationUI.showFinish({ complete: true, total: 100, clean: 100, dry: 100 });
  });
}
async function shiftEnd(name) {
  await page.waitForFunction(() => document.querySelector('.shift-end')?.open, null, { timeout: 20000 });
  await wait(300); await shot(name);
  const info = await page.evaluate(() => ({
    title: document.querySelector('.shift-end h2').textContent,
    machine: [...document.querySelectorAll('.shift-machine li')].map((l) => l.textContent.trim().slice(0, 90)),
    paper: [...document.querySelectorAll('.shift-paper strong')].map((s) => s.textContent),
    fax: [...document.querySelectorAll('.fax-item strong')].map((s) => s.textContent),
    summary: document.querySelector('.shift-summary').textContent,
  }));
  await page.locator('.shift-continue').click(); await wait(600);
  return info;
}
const forceNext = (visitor, kind = 'case', caseId = null) => page.evaluate(([visitor, kind, caseId]) => {
  const d = window.__RUG_LAB__.scene.getScene('Workshop').director;
  const original = d.pickVisit.bind(d);
  d.pickVisit = () => { d.pickVisit = original; return { visitor, kind, caseId, night: d.state.shift === 'night' }; };
}, [visitor, kind, caseId]);

try {
  // ---- 1. Day case (tutorial, Mabel) ----
  await boot(base + '?play');
  const t0 = await page.evaluate(() => ({ visit: W().director.visit, tape: document.querySelector('.tape-note')?.textContent.slice(0, 120), hidden: document.querySelector('.tape-note')?.hidden }));
  log('day visit', JSON.stringify(t0.visit && { v: t0.visit.visitor, c: t0.visit.caseId }), 'tape hidden', t0.hidden, '|', t0.tape);
  await shot('01-day-bench-tape');
  await finishBench();
  await waitDoor('delivery'); await page.locator('.door-answer').click(); await wait(300);
  await shot('02-day-delivery');
  await drainCaptions(6);
  await action('Entregar'); await wait(300); await drainCaptions(10);
  const c1 = await campaign();
  log('after day: shift', c1.campaign.shift, 'day', c1.campaign.day, 'money', c1.money, 'cases', c1.cases);

  // ---- 2. Night tutorial: Ellis (misleading innocent), clues, luminol delivery ----
  await waitDoor('reception');
  const ev = await page.evaluate(() => ({ v: W().director.visit.visitor, c: W().director.visit.caseId }));
  log('night visit', JSON.stringify(ev));
  await answerAndInspect(); await shot('03-night-reception'); await drainCaptions(30);
  log('notes reception', JSON.stringify(await notes()));
  await action('Aceitar'); await wait(500);
  await page.evaluate(() => { const s = window.__RUG_LAB__.scene.getScene('Workshop'); s.toggleLuminol(true); });
  await wait(400); await shot('04-night-bench-luminol');
  await page.evaluate(() => window.__RUG_LAB__.scene.getScene('Workshop').toggleLuminol(false));
  await finishBench();
  await waitDoor('delivery'); await page.locator('.door-answer').click(); await wait(300);
  log('notes delivery', JSON.stringify(await notes()));
  await shot('05-night-delivery'); await drainCaptions(20);
  await action('Entregar'); await wait(300); await drainCaptions(10);
  const s1 = await shiftEnd('06-shift-end-1');
  log('shift end 1', JSON.stringify(s1));
  const c2 = await campaign();
  log('saved campaign', JSON.stringify({ day: c2.campaign.day, shift: c2.campaign.shift, tutorial: c2.campaign.tutorial, served: c2.campaign.served, flags: c2.flags, suspicion: c2.suspicion, seen: c2.campaign.seen.length }));

  // ---- 3. Persistence: reload and confirm the campaign resumes ----
  await boot(base + '?play');
  const resumed = await page.evaluate(() => ({ tut: W().director.state.tutorial, day: W().director.state.day, shift: W().director.state.shift, door: !document.querySelector('.door-screen').hidden, v: W().director.visit?.visitor }));
  log('after reload', JSON.stringify(resumed));
  // Day 2: whoever is at the door; accept and deliver to reach the night.
  await waitDoor('reception'); await page.locator('.door-answer').click(); await drainCaptions(30);
  await action('Aceitar'); await wait(400); await finishBench();
  await waitDoor('delivery'); await page.locator('.door-answer').click(); await drainCaptions(20);
  await action('Entregar'); await wait(300); await drainCaptions(10);

  // ---- 4. Night case with clues: ventura (psychopath) released -> alias return ----
  await waitDoor('reception');
  // The night visitor was already loaded; turn the next bell into ventura by refusing this one? No: force via reload state.
  const nightV = await page.evaluate(() => W().director.visit.visitor);
  log('night 2 visitor (natural)', nightV);
  await page.evaluate(() => { const d = window.__RUG_LAB__.scene.getScene('Workshop').director; d.visit.visitor = 'ventura'; d.visit.caseId = 'ventura_escritorio'; });
  // Reopen the door with ventura: close current promise by refusing would advance; instead re-render.
  await answerAndInspect(); await drainCaptions(30);
  log('ventura notes', JSON.stringify(await notes()));
  await shot('07-ventura-reception');
  const drawer = await page.locator('.door-actions button', { hasText: 'gaveta' }).count();
  log('drawer offered', drawer);
  await action('Aceitar'); await wait(400); await finishBench();
  await waitDoor('delivery'); await page.locator('.door-answer').click(); await drainCaptions(20);
  await shot('08-ventura-delivery');
  await action('Entregar'); await wait(300); await drainCaptions(10);
  const s2 = await shiftEnd('09-shift-end-2');
  log('shift end 2', JSON.stringify(s2));
  const c3 = await campaign();
  log('flags', JSON.stringify(c3.flags), 'suspicion', c3.suspicion);

  // ---- 5. Day 3 then night 3: alias return should be due ----
  await waitDoor('reception'); await page.locator('.door-answer').click(); await drainCaptions(30);
  await action('Aceitar'); await wait(400); await finishBench();
  await waitDoor('delivery'); await page.locator('.door-answer').click(); await drainCaptions(20);
  await action('Entregar'); await wait(300); await drainCaptions(10);
  await waitDoor('reception');
  const ret = await page.evaluate(() => ({ v: W().director.visit.visitor, kind: W().director.visit.kind, client: W().job.commission?.client }));
  log('night 3 visitor', JSON.stringify(ret));
  await answerAndInspect(); await drainCaptions(30); await shot('10-alias-return');
  log('alias notes', JSON.stringify(await notes()));
  await action('Polícia'); await wait(200); await action('Confirmar'); await wait(300); await drainCaptions(10);
  const s3 = await shiftEnd('11-shift-end-3');
  log('shift end 3', JSON.stringify(s3));
} catch (e) {
  console.log('FAILED:', e.message);
  await shot('zz-failure');
} finally {
  console.log('errors:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
}
