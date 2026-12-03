import { GAME_CONFIG } from '../core/GameConfig.js';

// Visible traces of work in the pile, like real carpet: vacuum lanes, rotary swirls, brush streaks.
// Pure presentation: drawn between the textile and the soil layer, never read by physics.
// The canvas is an opaque neutral-grey (128) height map composed with soft-light: strokes are
// opaque greys that REPLACE the previous nap, so repeated passes never build up into white/black.
export class NapMarks {
  constructor(width, height, scale) {
    this.scale = scale;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width; this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.last = null; this.dirty = false; this.spin = 0;
    this.reset();
  }

  tone(sign, amount = 1) {
    const v = Math.round(128 + sign * GAME_CONFIG.render.napStrength * 560 * amount);
    return `rgb(${v},${v},${v})`;
  }

  reset() { this.ctx.fillStyle = 'rgb(128,128,128)'; this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); this.last = null; this.dirty = true; }

  // `point` and `radius` in simulation cells; direction is the stroke direction.
  stamp(tool, point, radius, direction, dt) {
    const ctx = this.ctx, k = this.scale, x = point.x * k, y = point.y * k, r = radius * k;
    const prev = this.last && this.last.tool === tool ? this.last : null;
    this.last = { tool, x, y };
    if (tool === 'vacuum' && prev) {
      // Lanes: nap laid one way reads light, the other way dark.
      const dx = x - prev.x, dy = y - prev.y, len = Math.hypot(dx, dy);
      if (len < 1) return;
      const light = Math.abs(dx) > Math.abs(dy) ? dx > 0 : dy > 0;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = this.tone(light ? 1 : -1);
      ctx.lineWidth = r * 1.7; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke();
      ctx.restore(); this.dirty = true;
    } else if (tool === 'rotary') {
      // Overlapping arcs at the pad rim: the classic circular shampoo pattern.
      this.spin += dt * 9;
      ctx.save();
      ctx.lineWidth = Math.max(1, k * .55);
      for (let n = 0; n < 5; n++) {
        const rr = r * (.45 + .11 * n), start = this.spin + n * 1.3;
        ctx.strokeStyle = this.tone(n % 2 ? .8 : -.8);
        ctx.beginPath(); ctx.arc(x, y, rr, start, start + 1.1); ctx.stroke();
      }
      ctx.restore(); this.dirty = true;
    } else if (tool === 'brush' && prev) {
      const dx = x - prev.x, dy = y - prev.y, len = Math.hypot(dx, dy);
      if (len < 1) return;
      const nx = -dy / len, ny = dx / len;
      ctx.save(); ctx.lineWidth = Math.max(1, k * .4);
      for (let n = -3; n <= 3; n++) {
        ctx.strokeStyle = this.tone(n % 2 ? .6 : -.6);
        const o = n / 3 * r * .8;
        ctx.beginPath(); ctx.moveTo(prev.x + nx * o, prev.y + ny * o); ctx.lineTo(x + nx * o, y + ny * o); ctx.stroke();
      }
      ctx.restore(); this.dirty = true;
    } else if (tool === 'squeegee' && prev) {
      // A firm blade lays the pile flat in one direction: a lighter, even lane.
      const dx = x - prev.x, dy = y - prev.y, len = Math.hypot(dx, dy);
      if (len < 1) return;
      // Blade lays the pile flat along the pull: light one way, dark the other, like the vacuum.
      const light = Math.abs(dx) > Math.abs(dy) ? dx > 0 : dy > 0;
      ctx.save(); ctx.strokeStyle = this.tone(light ? .6 : -.6); ctx.lineWidth = r * 2; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke(); ctx.restore(); this.dirty = true;
    }
  }

  endStroke() { this.last = null; }
}
