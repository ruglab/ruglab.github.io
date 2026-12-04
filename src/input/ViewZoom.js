// Zoom and pan of the workshop camera, limited to the room (never smaller than the screen and
// never past its edges). The HTML HUD is not affected: only the canvas (floor, rug, water, tools).
//   PC     : mouse wheel zooms at the cursor; right or middle drag, or Space + drag, pans;
//            + / - / 0 on the keyboard.
//   Tablet : two fingers pinch to zoom and drag to pan; the tool stroke is cancelled when the
//            second finger lands, so a pinch never paints.
// Every other system reads world coordinates through scene.worldPoint(pointer).
import { GAME_CONFIG } from '../core/GameConfig.js';

export class ViewZoom {
  constructor(scene) {
    this.scene = scene;
    this.cam = scene.cameras.main;
    this.min = 1;
    this.max = GAME_CONFIG.view.maxZoom;
    this.point = { x: 0, y: 0 };
    this.touches = new Map();
    this.pinch = null;
    this.drag = null;
    this.space = false;
    scene.input.addPointer(1);
    scene.input.mouse?.disableContextMenu();

    scene.input.on('wheel', (pointer, _over, _dx, dy) => {
      if (this.blocked()) return;
      this.zoomAt(pointer.x, pointer.y, this.cam.zoom * Math.exp(-dy * GAME_CONFIG.view.wheelStep));
    });
    scene.input.on('pointerdown', (pointer) => this.down(pointer));
    scene.input.on('pointermove', (pointer) => this.move(pointer));
    const up = (pointer) => this.up(pointer);
    scene.input.on('pointerup', up);
    scene.input.on('pointerupoutside', up);
    this.onKey = (event) => {
      if (event.target?.closest?.('input, textarea, dialog[open]')) return;
      if (event.code === 'Space') { this.space = event.type === 'keydown'; if (this.space) event.preventDefault(); }
      if (event.type !== 'keydown' || event.repeat || this.blocked()) return;
      const cx = scene.scale.width / 2, cy = scene.scale.height / 2;
      if (event.key === '+' || event.key === '=') this.zoomAt(cx, cy, this.cam.zoom * 1.25, true);
      if (event.key === '-' || event.key === '_') this.zoomAt(cx, cy, this.cam.zoom / 1.25, true);
      if (event.key === '0') this.reset(true);
    };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    scene.events.once('shutdown', () => { window.removeEventListener('keydown', this.onKey); window.removeEventListener('keyup', this.onKey); });
  }

  blocked() { return !this.scene.controller?.enabled || document.querySelector('dialog[open]'); }

  // Space or right/middle button on desktop: the tool controller ignores these gestures.
  isPanGesture(pointer) {
    return !pointer.wasTouch && (this.space || (pointer.button ?? 0) === 1 || (pointer.button ?? 0) === 2);
  }

  down(pointer) {
    if (pointer.wasTouch) {
      this.touches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.touches.size === 2) {
        this.scene.controller.stop();
        this.scene.controller.suspended = true;
        this.pinch = this.measure();
      }
      return;
    }
    if (this.isPanGesture(pointer)) this.drag = { x: pointer.x, y: pointer.y };
  }

  move(pointer) {
    if (pointer.wasTouch && this.touches.has(pointer.id)) {
      this.touches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.pinch && this.touches.size >= 2) {
        const now = this.measure(), before = this.pinch;
        this.panBy(now.x - before.x, now.y - before.y);
        this.zoomAt(now.x, now.y, this.cam.zoom * now.d / Math.max(1, before.d));
        this.pinch = now;
      }
      return;
    }
    if (this.drag) {
      this.panBy(pointer.x - this.drag.x, pointer.y - this.drag.y);
      this.drag = { x: pointer.x, y: pointer.y };
    }
  }

  up(pointer) {
    if (pointer.wasTouch) {
      this.touches.delete(pointer.id);
      if (this.touches.size < 2) this.pinch = null;
      // The tool comes back only once every finger is off the glass.
      if (!this.touches.size) this.scene.controller.suspended = false;
      return;
    }
    this.drag = null;
  }

  measure() {
    const [a, b] = [...this.touches.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  // Keeps the world point under (sx, sy) fixed on screen while zooming.
  zoomAt(sx, sy, zoom, smooth = false) {
    const cam = this.cam, next = Math.max(this.min, Math.min(this.max, zoom));
    if (Math.abs(next - cam.zoom) < 1e-4) return;
    const before = this.worldPoint({ x: sx, y: sy });
    const bx = before.x, by = before.y;
    if (smooth) {
      this.scene.tweens.addCounter({
        from: cam.zoom, to: next, duration: 160, ease: 'Sine.easeOut',
        onUpdate: (t) => this.apply(t.getValue(), sx, sy, bx, by),
      });
      return;
    }
    this.apply(next, sx, sy, bx, by);
  }

  apply(zoom, sx, sy, wx, wy) {
    const cam = this.cam;
    const w = this.scene.scale.width, h = this.scene.scale.height;
    cam.setZoom(zoom);
    // Solve worldPoint(sx, sy) === (wx, wy) for the scroll.
    cam.scrollX = wx - w / 2 - (sx - w / 2) / zoom;
    cam.scrollY = wy - h / 2 - (sy - h / 2) / zoom;
    this.clamp();
    this.scene.onViewChanged?.(zoom);
  }

  panBy(dx, dy) {
    if (this.cam.zoom <= this.min) return;
    this.cam.scrollX -= dx / this.cam.zoom;
    this.cam.scrollY -= dy / this.cam.zoom;
    this.clamp();
  }

  // The visible world stays inside the room [0, width] x [0, height].
  clamp() {
    const cam = this.cam, w = this.scene.scale.width, h = this.scene.scale.height, z = cam.zoom;
    // Phaser zooms around the camera centre: visible world x = scrollX + w/2 - w/(2z) ...
    const half = (1 - 1 / z) / 2;
    cam.scrollX = Math.max(-w * half, Math.min(w * half, cam.scrollX));
    cam.scrollY = Math.max(-h * half, Math.min(h * half, cam.scrollY));
  }

  reset(smooth = false) {
    const cam = this.cam;
    if (smooth && cam.zoom > this.min) {
      this.scene.tweens.add({ targets: cam, zoom: this.min, scrollX: 0, scrollY: 0, duration: 200, ease: 'Sine.easeOut', onUpdate: () => this.scene.onViewChanged?.(cam.zoom) });
      return;
    }
    cam.setZoom(this.min).setScroll(0, 0);
    this.scene.onViewChanged?.(this.min);
  }

  // Screen -> world for any pointer (cheap, no allocation).
  worldPoint(pointer) {
    const cam = this.cam, z = cam.zoom, w = this.scene.scale.width, h = this.scene.scale.height;
    this.point.x = (pointer.x - w / 2) / z + w / 2 + cam.scrollX;
    this.point.y = (pointer.y - h / 2) / z + h / 2 + cam.scrollY;
    return this.point;
  }
}
