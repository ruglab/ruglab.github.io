// Quality governor for tablets and slow machines. The game starts in "full" quality on desktop
// mice and in "lite" on touch screens; on any device it drops to lite once the frame time stays
// high for a moment (it never flips back during a session, so it cannot oscillate).
// Lite keeps every mechanic and the look, and saves CPU where players do not see it:
//   - the rug/floor textures are re-uploaded at 20 Hz instead of 30 Hz,
//   - rug water at 22 Hz, at most two physics steps per frame (no catch-up spiral),
//   - CSS footage grain/roll and stacked HUD drop-shadows are switched off (body.perf-lite).
import { GAME_CONFIG } from './GameConfig.js';

export class PerfGovernor {
  constructor() {
    this.lite = false;
    this.ema = 16.7;
    this.slowFor = 0;
    this.warmup = 2; // seconds ignored after start (shader compile, texture bakes)
    const params = new URLSearchParams(location.search);
    const forced = params.get('lite');
    if (forced === '1' || (forced !== '0' && matchMedia('(pointer: coarse)').matches)) this.enable('touch');
    if (forced === '0') this.locked = true;
  }

  get maxSteps() { return this.lite ? 2 : 3; }
  // Lite: the rug water runs at 22 Hz instead of 30 Hz (same rates per second, coarser steps).
  get rugStep() { return this.lite ? 1 / 22 : GAME_CONFIG.tuning.fixedStep; }

  enable(reason) {
    if (this.lite) return;
    this.lite = true; this.reason = reason;
    GAME_CONFIG.tuning.renderIntervalMs = 1000 / 20;
    document.body.classList.add('perf-lite');
  }

  // delta in ms, called once per frame.
  update(delta) {
    if (this.lite || this.locked) return;
    const seconds = delta / 1000;
    if (this.warmup > 0) { this.warmup -= seconds; return; }
    this.ema += (Math.min(delta, 100) - this.ema) * .08;
    this.slowFor = this.ema > 24 ? this.slowFor + seconds : 0; // below ~42 fps
    if (this.slowFor > 1.5) this.enable('fps');
  }
}
