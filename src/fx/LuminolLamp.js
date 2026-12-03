import Phaser from 'phaser';
import { GAME_CONFIG } from '../core/GameConfig.js';

// Luminol + UV lamp: the room goes dark and every trace of blood (even the invisible, washed
// residue) glows a cold blue. The player can check with L; the night client always checks
// at delivery. Presentation only: it reads the simulation and never changes it.
export class LuminolLamp {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.small = document.createElement('canvas');
    this.canvas = document.createElement('canvas');
    this.key = 'luminol-glow';
    if (scene.textures.exists(this.key)) scene.textures.remove(this.key);
    this.canvas.width = this.canvas.height = 2;
    scene.textures.addCanvas(this.key, this.canvas);
    this.shade = scene.add.rectangle(0, 0, 1, 1, 0x02030a, .86).setOrigin(0).setDepth(5.4).setVisible(false);
    this.image = scene.add.image(0, 0, this.key).setOrigin(0).setDepth(5.5)
      .setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.clock = 0;
  }

  setActive(on) {
    this.active = !!on;
    this.shade.setVisible(this.active);
    this.image.setVisible(this.active);
    if (this.active) { this.clock = 1; this.layout(); this.paint(0); }
  }

  layout() {
    const s = this.scene, b = s.rugBounds;
    this.shade.setSize(s.scale.width, s.scale.height);
    if (b) this.image.setPosition(b.x, b.y).setDisplaySize(b.width, b.height);
  }

  update(dt, time) {
    if (!this.active) return;
    this.clock += dt;
    if (this.clock < .09) return;   // ~11 Hz is plenty for a glow
    this.clock = 0;
    this.paint(time);
  }

  paint(time) {
    const s = this.scene.simulation, W = s.width, H = s.height, scale = 4;
    if (this.small.width !== W || this.small.height !== H) { this.small.width = W; this.small.height = H; this.smallCtx = null; }
    if (this.canvas.width !== W * scale || this.canvas.height !== H * scale) {
      this.canvas.width = W * scale; this.canvas.height = H * scale;
      this.scene.textures.get(this.key).setSize(this.canvas.width, this.canvas.height);
      this.image.setFrame('__BASE'); this.layout();
    }
    this.smallCtx ||= this.small.getContext('2d', { willReadFrequently: true });
    const img = this.smallCtx.createImageData(W, H), d = img.data, threshold = GAME_CONFIG.blood.trace;
    const flicker = .9 + Math.sin(time * .023) * .05 + Math.sin(time * .0071) * .05;
    for (let i = 0; i < s.length; i++) {
      if (!s.surfaceMask[i]) continue;
      const v = s.bloodTrace[i] + s.bloodFresh[i] + s.bloodSet[i] + s.blood[i] * 1.4;
      if (v < threshold * .5) continue;
      const glow = Math.min(1, (1 - Math.exp(-v * 22)) * flicker);
      const p = i * 4;
      d[p] = 70 * glow; d[p + 1] = 165 * glow; d[p + 2] = 255 * glow; d[p + 3] = 255 * glow;
    }
    this.smallCtx.putImageData(img, 0, 0);
    const ctx = this.canvas.getContext('2d');
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = true;
    // Halo then core: chemiluminescence blooms softly into the pile.
    ctx.filter = 'blur(6px)'; ctx.globalAlpha = .8; ctx.drawImage(this.small, 0, 0, this.canvas.width, this.canvas.height);
    ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(this.small, 0, 0, this.canvas.width, this.canvas.height);
    this.scene.textures.get(this.key).refresh();
  }

  destroy() { this.shade.destroy(); this.image.destroy(); this.scene.textures.remove(this.key); }
}
