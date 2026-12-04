// Quality governor for tablets and slow machines. Three tiers, only ever stepping down during a
// session (so it cannot oscillate):
//   0 full  : desktop default.
//   1 lite  : touch-capable devices start here; also reached when frames stay slow on desktop.
//             Textures re-uploaded at 20 Hz, rug water at 22 Hz, <= 2 physics steps per frame,
//             floor water <= 1 step per frame, CSS grain/roll/blend and stacked shadows off.
//   2 low   : reached from lite when frames are still slow. Drops the full-screen VHS shader
//             (the CSS scanlines stay), textures at 15 Hz, rug water one 1/15 s step per frame, floor water every
//             other frame, HUD shadows and CSS footage layers off.
// ?lite=0|1|2 forces a tier (0 also locks it).
import { GAME_CONFIG } from './GameConfig.js';

const SLOW_MS = 20;      // EMA frame time above this (< 50 fps) counts as slow
const SLOW_SECONDS = 1.2;

export class PerfGovernor {
  constructor(scene) {
    this.scene = scene;
    this.tier = 0;
    this.ema = 16.7;
    this.slowFor = 0;
    this.warmup = 2.5; // shader compile, texture bakes
    this.frame = 0;
    const forced = new URLSearchParams(location.search).get('lite');
    const touch = (navigator.maxTouchPoints || 0) > 0 || matchMedia('(any-pointer: coarse)').matches;
    if (forced !== null && /^[0-2]$/.test(forced)) { this.locked = true; this.setTier(+forced); }
    else if (touch) this.setTier(1);
  }

  get lite() { return this.tier >= 1; }
  // On slow frames the step cap binds, so the lowest tier takes ONE coarser step per frame.
  get maxSteps() { return this.tier === 2 ? 1 : this.tier ? 2 : 3; }
  get rugStep() { return this.tier === 2 ? 1 / 15 : this.tier === 1 ? 1 / 22 : GAME_CONFIG.tuning.fixedStep; }
  // Floor water texture: every render tick at full quality, every other tick in lite tiers.
  floorRedrawDue() { this.floorTick = (this.floorTick || 0) + 1; return !this.tier || this.floorTick % 2 === 0; }
  // Floor water: steps allowed this frame (tier 2 skips every other frame).
  get floorSteps() { return this.tier === 2 ? (this.frame % 2 ? 0 : 2) : this.tier === 1 ? 1 : 3; }

  setTier(tier) {
    if (tier <= this.tier && this.tier) return;
    this.tier = tier;
    const t = GAME_CONFIG.tuning;
    t.renderIntervalMs = tier === 2 ? 1000 / 15 : tier === 1 ? 1000 / 20 : 1000 / 30;
    // Bubble/droplet detail drawn per redraw.
    t.rugDetailBudget = tier === 2 ? 300 : tier === 1 ? 550 : 950;
    t.floorDetailBudget = tier === 2 ? 180 : tier === 1 ? 350 : 600;
    document.body.classList.toggle('perf-lite', tier >= 1);
    document.body.classList.toggle('perf-low', tier === 2);
    if (tier === 2) this.dropShaders();
    this.slowFor = 0; this.warmup = 2;
    console.info?.(`[RUG LAB] qualidade: ${['alta', 'leve', 'baixa'][tier]}`);
  }

  dropShaders() {
    const scene = this.scene;
    if (scene?.vhs) { scene.cameras.main.resetPostPipeline(); scene.vhs = null; }
  }

  // delta in ms, called once per frame.
  update(delta) {
    this.frame++;
    if (this.locked || this.tier === 2) return;
    const seconds = delta / 1000;
    if (this.warmup > 0) { this.warmup -= seconds; return; }
    this.ema += (Math.min(delta, 100) - this.ema) * .08;
    this.slowFor = this.ema > SLOW_MS ? this.slowFor + seconds : 0;
    if (this.slowFor > SLOW_SECONDS) this.setTier(this.tier + 1);
  }
}
