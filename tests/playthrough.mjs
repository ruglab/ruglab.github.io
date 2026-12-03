// Reproducible reference playthrough (simulation only, no rendering).
// node tests/playthrough.mjs [seed] [level] [clientIndex]
// Plays a job with fixed gestures at a realistic hand speed and reports what a player would see.
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { jobProgress } from '../src/rug/JobProgress.js';
import { createCareerRugDefinition } from '../src/rug/RugDefinition.js';
import { commissionRug } from '../src/career/ContractCatalog.js';
import { CareerProgression } from '../src/career/CareerProgression.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

export function createJob(seed = 0x5eed, level = 1, client = 0, upgrades = {}) {
  const career = new CareerProgression();
  career.state.upgrades = { ...upgrades };
  const job = commissionRug(createCareerRugDefinition(seed, level), level, client);
  const s = new RugSimulation(job.width, job.height, job);
  const profile = career.profile();
  s.equipmentTuning = profile.tuning;
  return { job, s, profile };
}

// A player-like agent: drags at `speed` grid cells/s, 60 Hz, same sampling as ToolController.
export class Player {
  constructor(s, profile) { this.s = s; this.profile = profile; this.time = 0; this.strokes = 0; this.log = []; }
  radius(tool) { return GAME_CONFIG.toolRadius[tool] * (this.profile.radius[tool] || 1); }
  wait(seconds) { const dt = 1 / 60; for (let t = 0; t < seconds; t += dt) { this.s.update(dt); this.time += dt; } }
  drag(tool, path, speed = 60) {
    const dt = 1 / 60, s = this.s, r = this.radius(tool);
    this.strokes++;
    let last = path[0], dir = { x: 1, y: 0 };
    for (let k = 1; k < path.length; k++) {
      const to = path[k];
      const length = Math.hypot(to.x - last.x, to.y - last.y);
      const frames = Math.max(1, Math.ceil(length / speed / dt));
      for (let f = 1; f <= frames; f++) {
        const target = { x: last.x + (to.x - last.x) * f / frames, y: last.y + (to.y - last.y) * f / frames };
        const prev = { x: last.x + (to.x - last.x) * (f - 1) / frames, y: last.y + (to.y - last.y) * (f - 1) / frames };
        const dx = target.x - prev.x, dy = target.y - prev.y, d = Math.hypot(dx, dy);
        const steps = Math.min(200, Math.max(1, Math.ceil(d / 1.5)));
        if (d > .1) dir = { x: dx / d, y: dy / d };
        for (let n = 1; n <= steps; n++) {
          const motion = tool === 'hose' && d < .1 ? dir : { x: dx / steps, y: dy / steps };
          s.apply(tool, prev.x + dx * n / steps, prev.y + dy * n / steps, r, motion, dt / steps);
        }
        s.update(dt); this.time += dt;
      }
      last = to;
    }
  }
  // Serpentine coverage, rows spaced by `overlap` × tool diameter.
  sweep(tool, { speed = 60, overlap = .75, vertical = false, region = null } = {}) {
    const s = this.s, r = this.radius(tool), gap = Math.max(2, r * 2 * overlap);
    const [x0, y0, x1, y1] = region || [0, 0, s.width, s.height];
    const rows = [];
    if (!vertical) for (let y = y0 + r * .6; y < y1 + r * .4; y += gap) rows.push(y);
    else for (let x = x0 + r * .6; x < x1 + r * .4; x += gap) rows.push(x);
    rows.forEach((v, n) => {
      const a = n % 2 ? (vertical ? y1 + 4 : x1 + 4) : (vertical ? y0 - 4 : x0 - 4);
      const b = n % 2 ? (vertical ? y0 - 4 : x0 - 4) : (vertical ? y1 + 4 : x1 + 4);
      this.drag(tool, vertical ? [{ x: v, y: a }, { x: v, y: b }] : [{ x: a, y: v }, { x: b, y: v }], speed);
    });
    return rows.length;
  }
  snapshot(label) {
    const p = jobProgress(this.s);
    const entry = { label, t: +this.time.toFixed(1), strokes: this.strokes, clean: p.clean, dry: p.dry, total: p.total, complete: p.complete, stain: +sum(this.s.protectedSoil).toFixed(1) };
    this.log.push(entry); return entry;
  }
}
const sum = (a) => { let t = 0; for (const v of a) t += v; return t; };

// Mean visible dirt along one horizontal stripe before/after a single stroke.
export function stripeReveal(s, y, radius) {
  let dirt = 0, initial = 0;
  for (let x = 0; x < s.width; x++) for (let yy = Math.ceil(y - radius * .5); yy <= y + radius * .5; yy++) {
    const i = s.index(x, Math.round(yy)); if (!s.surfaceMask[i]) continue;
    dirt += s.drySoil[i] + s.embeddedSoil[i] + s.suspendedSoil[i] + s.foamDirt[i]; initial += s.initialSoil[i];
  }
  return initial ? 1 - dirt / initial : 1;
}

export function referenceRoutine(player) {
  const s = player.s;
  player.snapshot('chegada');
  const y = s.height * .45, r = player.radius('hose');
  const before = stripeReveal(s, y, r);
  player.drag('hose', [{ x: -4, y }, { x: s.width + 4, y }]);
  const after = stripeReveal(s, y, r);
  player.firstPass = { before: +(before * 100).toFixed(1), after: +(after * 100).toFixed(1) };
  player.snapshot('1ª passada de pressão');
  player.sweep('hose'); player.snapshot('pressão em tudo');
  player.sweep('product', { speed: 90, overlap: .9 }); player.wait(2); player.snapshot('produto + 2 s');
  player.sweep('rotary', { speed: 45 }); player.sweep('rotary', { speed: 45, vertical: true }); player.snapshot('rotativa cruzada');
  player.sweep('hose'); player.snapshot('enxágue');
  for (let round = 0; round < 6 && !player.snapshot('...').complete; round++) {
    player.log.pop();
    if (jobProgress(s).clean < 100) { player.sweep('product', { speed: 90 }); player.wait(1.5); player.sweep('rotary', { speed: 45 }); player.sweep('hose'); }
    player.sweep('squeegee', { speed: 50 }); player.sweep('vacuum', { speed: 35 }); player.sweep('vacuum', { speed: 35, vertical: true });
    player.snapshot('rodo + aspirador #' + (round + 1));
  }
  return player.log;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('playthrough.mjs')) {
  const [seed = '5eed', level = '1', client = '0'] = process.argv.slice(2);
  const { job, s, profile } = createJob(parseInt(seed, 16), Number(level), Number(client));
  const player = new Player(s, profile);
  const started = performance.now();
  referenceRoutine(player);
  console.log(`Peça ${seed} · ${job.commission.client} · ${job.patternType} · ${job.shape} · grade ${s.width}×${s.height} · fibra ${s.fiber?.profile ? job.fiber || '' : ''}`);
  console.log('1ª passada (faixa):', player.firstPass);
  console.table(player.log);
  console.log(`cpu ${((performance.now() - started) / 1000).toFixed(1)} s`);
}
