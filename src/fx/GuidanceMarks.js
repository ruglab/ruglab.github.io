import { soilScale } from '../rug/JobProgress.js';
import { GAME_CONFIG } from '../core/GameConfig.js';

// Read-only guidance. It never changes the simulation: it marks where the player is stuck
// and where the last unfinished area is, with a shape (dashed ring) plus text, not color alone.
const STAIN_NAMES = { coffee: 'Café entranhado', wine: 'Vinho entranhado', soot: 'Fuligem entranhada', earth: 'Terra entranhada', clay: 'Barro entranhado', dust: 'Mancha entranhada' };
const NEEDS = {
  stain: ['Mancha', '2 PRODUTO + 3 ROTATIVA'],
  dirt: ['Sujeira', '1 PRESSÃO'],
  rinse: ['Resíduo de produto', '1 PRESSÃO · enxágue'],
  wet: ['Umidade', '5 ASPIRADOR'],
};
const G = GAME_CONFIG.guidance;

export class GuidanceMarks {
  constructor(scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(7);
    const style = { fontFamily: 'VT323, monospace', fontSize: '24px', color: '#9ff7e4', stroke: '#031210', strokeThickness: 5, align: 'center' };
    this.label = scene.add.text(0, 0, '', style).setOrigin(.5, 1).setDepth(12).setVisible(false);
    this.reset();
  }

  reset() {
    this.struggle = 0; this.hint = null; this.finder = null; this.clock = 0; this.idle = 0;
    this.graphics?.clear(); this.label?.setVisible(false);
  }

  // Called every frame. Cheap checks per frame; grid scans throttled.
  update(dt) {
    const scene = this.scene, s = scene.simulation, c = scene.controller, m = scene.visuals.feedback.material;
    this.clock += dt;
    if (scene.restorationUI?.complete || !c.enabled) { this.graphics.clear(); this.label.setVisible(false); return; }
    // Difficulty: insisting on a protected stain with a tool that cannot release it.
    const wrongTool = c.activeTool === 'hose' || c.activeTool === 'vacuum' || c.activeTool === 'squeegee'
      || (c.activeTool === 'rotary' && (m.soap || 0) < .008);
    if (c.down && m.contact && m.stain > .035 && wrongTool) this.struggle += dt;
    else this.struggle = Math.max(0, this.struggle - dt * .25);
    if (!this.hint && this.struggle > G.struggleSeconds) {
      const point = c.toGrid(c.pointer);
      const spot = this.stainAround(point.x, point.y);
      if (spot) this.hint = { ...spot, age: 0, name: STAIN_NAMES[scene.job.dirtProfile?.stainMaterial] || 'Mancha entranhada' };
      this.struggle = 0;
    }
    if (this.hint) {
      this.hint.age += dt;
      const i = s.index(Math.round(this.hint.x), Math.round(this.hint.y));
      if (this.hint.age > G.hintSeconds || s.soap[i] > .02) this.hint = null;
    }
    this.idle = c.down ? 0 : this.idle + dt;
    this.draw();
  }

  stainAround(x, y) {
    const s = this.scene.simulation, reach = 14;
    let count = 0, sx = 0, sy = 0, far = 0;
    for (let cy = Math.max(0, Math.floor(y - reach)); cy <= Math.min(s.height - 1, y + reach); cy++)
      for (let cx = Math.max(0, Math.floor(x - reach)); cx <= Math.min(s.width - 1, x + reach); cx++) {
        const i = s.index(cx, cy);
        if (!s.surfaceMask[i] || s.protectedSoil[i] / soilScale(s.initialSoil[i]) <= .035) continue;
        count++; sx += cx; sy += cy;
      }
    if (!count) return null;
    const cx = sx / count, cy = sy / count;
    for (let yy = Math.max(0, Math.floor(y - reach)); yy <= Math.min(s.height - 1, y + reach); yy++)
      for (let xx = Math.max(0, Math.floor(x - reach)); xx <= Math.min(s.width - 1, x + reach); xx++) {
        const i = s.index(xx, yy);
        if (s.surfaceMask[i] && s.protectedSoil[i] / soilScale(s.initialSoil[i]) > .035) far = Math.max(far, Math.hypot(xx - cx, yy - cy));
      }
    return { x: cx, y: cy, radius: Math.max(4, far) };
  }

  // The last few percent: mark the largest remaining cluster, sized for a fingertip.
  setSummary(summary) {
    this.summary = summary;
    if (!summary.hotspot || summary.share > G.finderShare || summary.share === 0) { this.finder = null; return; }
    const kind = ['stain', 'dirt', 'rinse', 'wet'].find((k) => summary.counts[k] > 0);
    this.finder = { ...summary.hotspot, kind, radius: Math.max(5, Math.sqrt(summary.hotspot.count / Math.PI) * 1.8) };
  }

  // Residue markers: once most of the rug is done, every remaining patch pulses softly in the
  // colour of what it still needs (red stain, amber dirt, violet product, blue water). Faint
  // while a tool is pressed, clearer as soon as the player lifts it to look.
  drawResidue(g, cell) {
    const spots = this.summary?.spots;
    if (!spots?.length || this.summary.share > G.residueShare) return;
    const b = this.scene.rugBounds, s = this.scene.simulation, rowH = b.height / s.height;
    const look = Math.min(1, this.idle * 3), base = .28 + look * .55;
    const colors = { blood: 0xff2a3c, stain: 0xff4d6a, dirt: 0xffb43a, rinse: 0xc77dff, wet: 0x4fb4ff };
    const saved = g.alpha; g.setAlpha(1);
    for (const spot of spots) {
      const x = b.x + (spot.x + .5) * cell, y = b.y + (spot.y + .5) * rowH;
      const r = Math.max(9, Math.sqrt(spot.count / Math.PI) * cell * 1.25);
      const pulse = .5 + .5 * Math.sin(this.clock * 3.4 + spot.x * .3 + spot.y * .2);
      const color = colors[spot.kind] || colors.dirt;
      g.fillStyle(color, (.1 + pulse * .12) * base); g.fillCircle(x, y, r * (1.25 + pulse * .2));
      g.lineStyle(2.5, color, (.5 + pulse * .4) * base); g.strokeCircle(x, y, r * (1 + pulse * .12));
    }
    g.setAlpha(saved);
  }

  draw() {
    const g = this.graphics, b = this.scene.rugBounds, s = this.scene.simulation;
    g.clear();
    const cell = b.width / s.width;
    let label = null;
    const ring = (gx, gy, gr, color, phase) => {
      const x = b.x + (gx + .5) * cell, y = b.y + (gy + .5) * b.height / s.height;
      const radius = Math.max(G.minMarkPx, gr * cell) * (1 + Math.sin(phase) * .06);
      const dashes = 18, spin = this.clock * .6;
      g.lineStyle(7, 0x1b1310, .85);
      for (let n = 0; n < dashes; n++) { const a = spin + n * Math.PI * 2 / dashes; g.beginPath(); g.arc(x, y, radius, a, a + Math.PI / dashes * 1.1); g.strokePath(); }
      g.lineStyle(3.5, color, 1);
      for (let n = 0; n < dashes; n++) { const a = spin + n * Math.PI * 2 / dashes; g.beginPath(); g.arc(x, y, radius, a, a + Math.PI / dashes * 1.1); g.strokePath(); }
      return { x, y: y - radius - 6 };
    };
    if (this.hint) {
      const fade = Math.min(1, this.hint.age * 4, (G.hintSeconds - this.hint.age) * 2);
      g.setAlpha(fade);
      const at = ring(this.hint.x, this.hint.y, this.hint.radius, 0xffd23f, this.clock * 5);
      label = { ...at, text: this.hint.name + '\n2 PRODUTO → deixe agir → 3 ROTATIVA', alpha: fade };
    } else if (this.finder && this.idle > G.finderIdleSeconds) {
      g.setAlpha(Math.min(1, (this.idle - G.finderIdleSeconds) * 2));
      const [name, tool] = NEEDS[this.finder.kind] || NEEDS.dirt;
      const at = ring(this.finder.x, this.finder.y, this.finder.radius, 0x3fd3c3, this.clock * 4);
      label = { ...at, text: 'Falta aqui: ' + name + '\n' + tool, alpha: g.alpha };
    } else g.setAlpha(1);
    this.drawResidue(g, cell);
    if (!label) { this.label.setVisible(false); return; }
    const small = this.scene.scale.width < 620;
    this.label.setFontSize(small ? '14px' : '18px').setText(label.text).setAlpha(label.alpha).setVisible(true);
    const half = this.label.width / 2 + 8;
    this.label.setPosition(Math.min(this.scene.scale.width - half, Math.max(half, label.x)), Math.max(this.scene.workArea.top + this.label.height + 4, label.y));
  }
}
