import { GAME_CONFIG } from '../core/GameConfig.js';

export class ToolController {
  constructor(scene, simulation, rugBounds, onChanged) {
    this.scene = scene;
    this.simulation = simulation;
    this.rugBounds = rugBounds;
    this.onChanged = onChanged;
    this.activeTool = 'vacuum';
    this.nozzle = 'open';
    this.gesturePointer = null;
    this.lastPoint = null;
    this.target = null;
    this.sampled = false;
    this.down = false;
    this.enabled = true;
    this.direction = { x: 0, y: 1 };
    scene.input.on('pointerdown', (pointer, currentlyOver = []) => {
      // Only UI controls intercept a gesture; the rug boundary is not an input boundary.
      if (!this.enabled || this.suspended || this.down || currentlyOver.length) return;
      if (scene.view?.isPanGesture(pointer)) return;
      if (!pointer.wasTouch && ((pointer.button ?? 0) !== 0 || pointer.primaryDown === false)) return;
      this.gesturePointer = pointer;
      this.down = true;
      this.lastPoint = this.toGrid(pointer);
      this.target = this.lastPoint;
    });
    scene.input.on('pointermove', (pointer) => {
      if (!this.ownsPointer(pointer)) return;
      if (!pointer.wasTouch && pointer.buttons !== undefined && !(pointer.buttons & 1)) {
        this.stop();
        return;
      }
      this.target = this.toGrid(pointer);
    });
    const release = (pointer) => {
      if (!this.ownsPointer(pointer) || (!pointer.wasTouch && (pointer.button ?? 0) !== 0)) return;
      if (!pointer.wasCanceled) {
        this.target = this.toGrid(pointer);
        if (!this.sampled) this.update(GAME_CONFIG.tuning.fixedStep);
      }
      this.stop();
    };
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
    this.onBlur = () => this.stop();
    scene.game.events.on('blur', this.onBlur);
    this.onMouseRelease = (event) => {
      if (event.button === 0 && this.gesturePointer && !this.gesturePointer.wasTouch) this.stop();
    };
    this.onVisibility = () => { if (document.hidden) this.stop(); };
    if (typeof window !== 'undefined') {
      window.addEventListener('mouseup', this.onMouseRelease);
      window.addEventListener('blur', this.onBlur);
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    scene.events.once('shutdown', () => {
      scene.game.events.off('blur', this.onBlur);
      if (typeof window === 'undefined') return;
      window.removeEventListener('mouseup', this.onMouseRelease);
      window.removeEventListener('blur', this.onBlur);
      document.removeEventListener('visibilitychange', this.onVisibility);
    });
  }

  setTool(tool) { this.stop(); this.activeTool = tool; }

  get pointer() { return this.gesturePointer || this.scene.input.activePointer; }

  ownsPointer(pointer) {
    return this.gesturePointer !== null && pointer != null && pointer.id === this.gesturePointer.id;
  }

  toggleNozzle() {
    this.stop();
    this.nozzle = this.nozzle === 'open' ? 'focus' : 'open';
    return this.nozzle;
  }

  radiusFor(tool) {
    const nozzleWidth = tool === 'hose' ? GAME_CONFIG.hoseNozzle[this.nozzle] : 1;
    return GAME_CONFIG.toolRadius[tool] * (this.equipment?.radius[tool] || 1) * nozzleWidth;
  }

  toGrid(pointer) {
    const b = this.rugBounds(), p = this.scene.worldPoint ? this.scene.worldPoint(pointer) : pointer;
    return {
      x: ((p.x - b.x) / b.width) * this.simulation.width,
      y: ((p.y - b.y) / b.height) * this.simulation.height,
    };
  }

  update(dt) {
    if (!this.down || !this.target || !this.lastPoint) return;
    const dx = this.target.x - this.lastPoint.x, dy = this.target.y - this.lastPoint.y;
    const distance = Math.hypot(dx, dy);
    const steps = Math.min(200, Math.max(1, Math.ceil(distance / 1.5)));
    const tool = this.activeTool;
    const radius = this.radiusFor(tool);
    const nozzleWidth = tool === 'hose' ? GAME_CONFIG.hoseNozzle[this.nozzle] : 1;
    // The nozzle concentrates the same discharge over a smaller area (proportional to radius squared).
    const exposure = dt / (steps * nozzleWidth ** 2);
    if (distance > 0.1) this.direction = { x: dx / distance, y: dy / distance };
    for (let s = 1; s <= steps; s++) {
      const point = { x: this.lastPoint.x + dx * s / steps, y: this.lastPoint.y + dy * s / steps };
      const motion = tool === 'hose' && distance < 0.1
        ? this.direction : { x: dx / steps, y: dy / steps };
      this.simulation.apply(tool, point.x, point.y, radius, motion, exposure);
      this.onSample?.(tool, point, radius, motion, exposure);
    }
    this.sampled = true;
    this.onChanged(this.target, tool, this.direction);
    this.lastPoint = { ...this.target };
  }

  stop() {
    if (this.down && this.lastPoint && this.target
      && Math.hypot(this.target.x - this.lastPoint.x, this.target.y - this.lastPoint.y) > 0.1) this.update(GAME_CONFIG.tuning.fixedStep);
    this.down = false;
    this.gesturePointer = null;
    this.lastPoint = null;
    this.target = null;
    this.sampled = false;
  }
}
