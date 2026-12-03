// Visual pose only: contact/transport continue following the actual mouse stroke.
export class ToolOrientation {
  constructor() { this.angle = 0; this.target = 0; this.anchor = null; this.tool = null; }

  update(x, y, tool, active, dt) {
    if (!active || tool !== this.tool || !this.anchor) {
      this.anchor = { x, y };
      this.tool = tool;
      this.target = this.angle;
      return this.angle;
    }
    const dx = x - this.anchor.x, dy = y - this.anchor.y;
    // Accumulate slow movement, but ignore sub-pixel pointer jitter and resting clicks.
    if (Math.hypot(dx, dy) >= 5) {
      const desired = Math.atan2(dy, dx) - Math.PI / 2;
      const period = ['brush', 'squeegee', 'vacuum'].includes(tool) ? Math.PI : Math.PI * 2;
      const difference = ((desired - this.angle + period / 2) % period + period) % period - period / 2;
      this.target = this.angle + difference;
      this.anchor = { x, y };
    }
    const seconds = Math.min(0.05, Math.max(0, dt));
    const change = (this.target - this.angle) * (1 - Math.exp(-16 * seconds));
    const limit = 7 * seconds;
    this.angle += Math.max(-limit, Math.min(limit, change));
    return this.angle;
  }
}
