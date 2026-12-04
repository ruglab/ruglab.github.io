import { FluidSurfaceDetails } from '../fx/FluidSurfaceDetails.js';
import { wetAppearance } from './JobProgress.js';
import { paintPattern } from './PatternPainter.js';
import { DirtSurface } from './DirtSurface.js';
import { inspectionColor, inspectionMatches, INSPECTION_COLORS } from './RugInspection.js';
import { FluidVisualState } from '../fx/FluidVisualState.js';
import { finishTextile } from './TextileSurface.js';
import { rugOutline } from './RugShape.js';
import { paintDamage } from './RugDamage.js';
import { smoothInspectionOverlay } from './InspectionOverlay.js';
import { SOIL_MATERIALS } from './ArrivalContamination.js';
import { NapMarks } from './NapMarks.js';
import { NapField } from './NapField.js';
const mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export class RugRenderer {
  constructor(scene, simulation) {
    this.scene = scene;
    this.simulation = simulation;
    this.fluidVisual = new FluidVisualState(simulation);
    this.surfaceDetails = new FluidSurfaceDetails(simulation);
    this.scale = 4;
    this.canvas = document.createElement('canvas');
    this.canvas.width = simulation.width * this.scale;
    this.canvas.height = simulation.height * this.scale;
    this.context = this.canvas.getContext('2d', { willReadFrequently: true });
    this.base = document.createElement('canvas');
    this.base.width = this.canvas.width;
    this.base.height = this.canvas.height;
    this.layer = document.createElement('canvas');
    this.layer.width = simulation.width;
    this.layer.height = simulation.height;
    this.layerContext = this.layer.getContext('2d', { willReadFrequently: true });
    this.imageData = this.layerContext.createImageData(simulation.width, simulation.height);
    this.textureKey = 'rug-surface';
    this.edgeMask = document.createElement('canvas');
    this.edgeMask.width = this.canvas.width;
    this.edgeMask.height = this.canvas.height;
    if (scene.textures.exists(this.textureKey)) scene.textures.remove(this.textureKey);
    scene.textures.addCanvas(this.textureKey, this.canvas);
    this.image = scene.add.image(0, 0, this.textureKey).setOrigin(0.5);
    this.createPattern();
    this.createEdgeMask();
    this.dirtSurface = new DirtSurface(simulation);
    this.nap = new NapMarks(this.canvas.width, this.canvas.height, this.scale);
    this.napField = new NapField(simulation);
    this.redraw();
  }

  // WebGL material composite (attached by the scene); the canvas path stays for 'leve', X-ray and photos.
  attachSurface(surface) { this.surface = surface; this.baseStale = true; this.redraw(); }

  // Pile lie: the shader lights the NapField; the canvas fallback paints soft marks.
  stampNap(tool, point, radius, direction, dt) {
    this.napField.stamp(tool, point, radius, direction, dt);
    if (!this.surface) this.nap.stamp(tool, point, radius, direction, dt);
  }
  endNapStroke() { this.nap.endStroke(); }

  sedimentColor() { return SOIL_MATERIALS[this.simulation.definition.dirtProfile?.material]?.color || [104, 76, 46]; }

  createPattern() {
    const ctx = this.base.getContext('2d', { willReadFrequently: true });
    const w = this.base.width, h = this.base.height;
    paintPattern(ctx, w, h, this.simulation.definition);
    finishTextile(ctx,w,h,this.simulation.definition.seed,this.simulation.definition);
    // Holes, tears, burns and grazed pile: part of the object, never cleaned away.
    this.damageAlpha = paintDamage(ctx, w, h, this.simulation.definition);
    // Fine fibers are cached once; no high-resolution per-frame pixel loop.
    const pixels = ctx.getImageData(0, 0, w, h);
    this.wetBase = document.createElement('canvas');
    this.wetBase.width = w; this.wetBase.height = h;
    const vivid = this.simulation.definition.patternVersion === 4;
    for (let p = 0; p < pixels.data.length; p += 4) {
      const gray = pixels.data[p] * 0.2126 + pixels.data[p + 1] * 0.7152 + pixels.data[p + 2] * 0.0722;
      for (let c = 0; c < 3; c++) pixels.data[p + c] = vivid ? (gray * .32 + pixels.data[p+c] * .68) * .61 : (gray * .72 + pixels.data[p+c] * .28) * .53;
    }
    this.wetBase.getContext('2d', { willReadFrequently: true }).putImageData(pixels, 0, 0);
    this.wetMask = document.createElement('canvas');
    this.wetMask.width = w; this.wetMask.height = h;
    this.grain = new Float32Array(this.simulation.length);
    for (let i = 0; i < this.grain.length; i++) this.grain[i] = hash(i % this.simulation.width, Math.floor(i / this.simulation.width));
  }

  createEdgeMask() {
    const ctx = this.edgeMask.getContext('2d', { willReadFrequently: true });
    const w = this.edgeMask.width, h = this.edgeMask.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    if (this.simulation.definition.shape === 'round' || this.simulation.definition.shape === 'oval') {
      ctx.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, Math.PI * 2);
    } else {
      const points = rugOutline(this.simulation.definition.shape);
      ctx.moveTo(points[0].x * w, points[0].y * h);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x * w, points[i].y * h);
      ctx.closePath();
    }
    ctx.fill();
    if (this.damageAlpha?.length === w * h) {
      const mask = ctx.getImageData(0, 0, w, h), a = this.damageAlpha;
      for (let i = 0; i < a.length; i++) if (a[i] < 255) mask.data[i * 4 + 3] = mask.data[i * 4 + 3] * a[i] / 255;
      ctx.putImageData(mask, 0, 0);
    }
  }

  redraw(seconds = 1 / 30, { full = false } = {}) {
    this.fluidVisual.update(seconds);
    const s = this.fluidVisual, ctx = this.context;
    const pixels = this.imageData.data;
    // The shader draws water, product and foam itself; X-ray and photos use the full canvas path.
    const shaded = !!this.surface && !this.xray && !full;
    this.surface?.setVisible(!this.xray);
    if (shaded) {
      // GPU path: water, foam, wet darkening and pile lie are drawn by the shader. The textile
      // texture (pattern + crust) is recomposed and uploaded only when the crust changed.
      // Lite tiers recompose the crust texture every other redraw (the fluid shader still runs each time).
      const tier = this.scene.perf?.tier || 0;
      const crustDue = !tier || (this.crustTick = (this.crustTick || 0) + 1) % 2 === 0 || this.baseStale;
      const crustChanged = crustDue && this.dirtSurface.refresh();
      if (crustChanged || this.baseStale) {
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.drawImage(this.base, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.dirtSurface.canvas, 0, 0, this.canvas.width, this.canvas.height);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(this.edgeMask, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        this.scene.textures.get(this.textureKey).refresh();
        this.baseStale = false;
      }
      this.surface.update(s, this.napField);
      return;
    }
    this.baseStale = true; // the canvas path below overwrites the shared texture
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.base, 0, 0);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.drawImage(this.nap.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    // The exact same pattern is dark/desaturated while fibers retain water.
    for (let i = 0; i < s.length; i++) {
      const p = i * 4;
      pixels[p] = pixels[p + 1] = pixels[p + 2] = 255;
      pixels[p + 3] = wetAppearance(s.wetness[i], s.water[i]) * 255;
    }
    this.layerContext.putImageData(this.imageData, 0, 0);
    const mask = this.wetMask.getContext('2d', { willReadFrequently: true });
    mask.clearRect(0, 0, this.canvas.width, this.canvas.height);
    mask.drawImage(this.layer, 0, 0, this.canvas.width, this.canvas.height);
    mask.globalCompositeOperation = 'source-in';
    mask.drawImage(this.wetBase, 0, 0);
    mask.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.wetMask, 0, 0);
    this.dirtSurface.draw(ctx, this.canvas.width, this.canvas.height);
    const sedimentColor=this.sedimentColor();
    for (let i = 0; i < s.length; i++) {
      const p = i * 4, w = s.water[i];
      const wet = Math.min(1, s.wetness[i] + w * 2);
      const turbidity = 1 - Math.exp(-s.suspendedSoil[i] / (w + 0.075) * 2);
      const cover = 1 - Math.exp(-w * 2.5);
      const sediment=Math.min(.5,s.suspendedSoil[i]/(.12+w*.5)*.12);
      const soapFilm = Math.min(1, s.soap[i] / (0.13 + w) * 1.6);
      const x = i % s.width, y = Math.floor(i / s.width);
      const gx=(x>0?s.water[i-1]:w)-(x<s.width-1?s.water[i+1]:w);
      const gy=(y>0?s.water[i-s.width]:w)-(y<s.height-1?s.water[i+s.width]:w);
      const ridge=Math.min(1,Math.hypot(gx,gy)*1.8);
      const shine=Math.min(.72,Math.max(0,gx*.45+gy*.8)*1.4+ridge*.12)*(1-turbidity*.72);
      pixels[p] = mix(mix(31, sedimentColor[0], turbidity), 134, soapFilm) + shine * 124;
      pixels[p + 1] = mix(mix(59, sedimentColor[1], turbidity), 75, soapFilm) + shine * 151;
      pixels[p + 2] = mix(mix(63, sedimentColor[2], turbidity), 190, soapFilm) + shine * 157;
      // Fiber moisture already darkens wetBase; the free liquid is a translucent film.
      pixels[p + 3] = Math.min(0.88, wet * 0.07 + cover * (0.12 + turbidity * 0.38) + sediment + soapFilm * (0.10 + cover*.30) + ridge*.045) * 255;
    }
    this.paintLayer();
    for (let i = 0; i < s.length; i++) {
      const p = i * 4;
      const foam = s.foam[i];
      const dirt = Math.min(1, s.foamDirt[i] / (foam + 0.035) * 7);
      // Thin product froth is coloured; expanded foam whitens; rotary-fine foam is denser.
      const violet = Math.min(1, s.soap[i] / (s.soap[i] + foam * .9 + .02)) * (1 - dirt);
      const fine = foam > 1e-4 ? Math.min(1, s.foamFine[i] / foam) : 0;
      const opacity = (1 - Math.exp(-Math.max(0,foam-.008*this.grain[i]) * (2.6 + fine * 1.6))) * (0.66 + fine * .16 + this.grain[i] * 0.2);
      const upper=i>=s.width?s.foam[i-s.width]:foam;
      const left=i%s.width?s.foam[i-1]:foam;
      const relief=Math.max(-34,Math.min(17,(foam-upper+foam-left)*24));
      pixels[p] = 240 - dirt * 75 - violet * 52 + relief * (1 - fine * .6);
      pixels[p + 1] = 241 - dirt * 92 - violet * 95 + relief * (1 - fine * .6);
      pixels[p + 2] = 237 - dirt * 99 + violet * 2 + relief * (1 - fine * .6);
      pixels[p + 3] = opacity * 230;
    }
    this.paintLayer();
    this.surfaceDetails.draw(ctx, s, this.scale, seconds);
    if (this.xray) {
      if(this.inspectionScratch?.length!==pixels.length)this.inspectionScratch=new Float32Array(pixels.length);
      for (let i=0;i<s.length;i++) {
        const filter=this.xrayFilter||'all';
        const match=inspectionMatches(this.simulation,i,filter);
        const c=filter==='all'?inspectionColor(this.simulation,i):INSPECTION_COLORS[filter], p=i*4;
        pixels[p]=c[0]; pixels[p+1]=c[1]; pixels[p+2]=c[2]; pixels[p+3]=match?98:0;
      }
      smoothInspectionOverlay(pixels,s.width,s.height,this.inspectionScratch);
      this.paintLayer();
      if(this.xrayHotspot){
        const x=(this.xrayHotspot.x+.5)*this.scale,y=(this.xrayHotspot.y+.5)*this.scale;
        ctx.strokeStyle='#e9fbff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,13*this.scale,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-18*this.scale,y);ctx.lineTo(x+18*this.scale,y);ctx.moveTo(x,y-18*this.scale);ctx.lineTo(x,y+18*this.scale);ctx.stroke();
      }
    }
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(this.edgeMask,0,0);
    ctx.globalCompositeOperation='source-over';
    this.scene.textures.get(this.textureKey).refresh();
  }

  paintLayer() {
    this.layerContext.putImageData(this.imageData, 0, 0);
    this.context.imageSmoothingEnabled = true;
    this.context.drawImage(this.layer, 0, 0, this.canvas.width, this.canvas.height);
  }

  setSimulation(simulation) {
    this.simulation = simulation;
    this.scene.textures.get(this.textureKey).setSize(simulation.width * this.scale, simulation.height * this.scale);
    this.image.setFrame('__BASE');
    this.base.width = this.canvas.width; this.base.height = this.canvas.height;
    this.edgeMask.width = this.canvas.width; this.edgeMask.height = this.canvas.height;
    this.layer.width = simulation.width; this.layer.height = simulation.height;
    this.imageData = this.layerContext.createImageData(simulation.width, simulation.height);
    this.fluidVisual = new FluidVisualState(simulation);
    this.surfaceDetails = new FluidSurfaceDetails(simulation);
    this.createPattern();
    this.createEdgeMask();
    this.dirtSurface = new DirtSurface(simulation);
    this.nap = new NapMarks(this.canvas.width, this.canvas.height, this.scale);
    this.napField = new NapField(simulation);
    this.baseStale = true;
    this.surface?.rebuild();
    this.redraw();
  }

  layout(x, y, width, height) { this.image.setPosition(x, y).setDisplaySize(width, height); this.surface?.layout(x, y, width, height); }
}
