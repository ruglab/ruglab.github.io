import { GAME_CONFIG } from '../core/GameConfig.js';

// The pile ("malha") as a field: which way the fibres lie and how raised/tangled they are.
// Presentation only (never read by physics). The WebGL surface lights it: pile leaning toward
// the lamp reads darker, away reads lighter, so lanes appear without ever adding paint.
//  - squeegee: combs the pile flat along the pull (coherent, glossy, fine aligned streaks)
//  - vacuum: combs too, a little less firmly
//  - rotary: swirls and raises it (tangled, mottled)
//  - hose: roughs it slightly along the jet
export class NapField {
  constructor(simulation) {
    const n = simulation.length;
    this.width = simulation.width; this.height = simulation.height;
    this.dirX = new Float32Array(n); this.dirY = new Float32Array(n); this.raised = new Float32Array(n);
    this.grain = simulation.fiber;
    this.reset();
  }

  reset() {
    const g = this.grain;
    for (let i = 0; i < this.dirX.length; i++) {
      // A rug arrives with its weave's natural lie, half-ordered and a bit matted.
      this.dirX[i] = g ? g.grainX[i] * .45 : 0;
      this.dirY[i] = g ? g.grainY[i] * .45 : .45;
      this.raised[i] = .18;
    }
  }

  // point/radius in simulation cells; direction = unit stroke direction.
  stamp(tool, point, radius, direction, dt) {
    const k = GAME_CONFIG.nap[tool];
    if (!k || !point) return;
    const { x, y } = point, W = this.width;
    const r = radius * (tool === 'squeegee' ? 1.15 : 1);
    for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(this.height - 1, Math.ceil(y + r)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(W - 1, Math.ceil(x + r)); cx++) {
        const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) / r;
        if (d >= 1) continue;
        const i = cy * W + cx, weight = tool === 'squeegee' ? 1 : (1 - d * d);
        const a = 1 - Math.exp(-k.comb * weight * dt);
        let tx = direction.x, ty = direction.y;
        if (tool === 'rotary') { const len = Math.hypot(dx, dy) || 1; tx = -dy / len; ty = dx / len; }
        this.dirX[i] += (tx * k.order - this.dirX[i]) * a;
        this.dirY[i] += (ty * k.order - this.dirY[i]) * a;
        this.raised[i] += (k.raise - this.raised[i]) * (1 - Math.exp(-k.raiseRate * weight * dt));
      }
    }
  }
}
