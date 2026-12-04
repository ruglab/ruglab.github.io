import { FluidSurfaceDetails } from './FluidSurfaceDetails.js';
import { FluidVisualState } from './FluidVisualState.js';

export class FloorFluidRenderer {
  constructor(scene, simulation) {
    this.scene = scene;
    this.simulation = simulation;
    this.fluidVisual = new FluidVisualState(simulation, { spatial: true });
    this.surfaceDetails = new FluidSurfaceDetails(simulation);
    this.canvas = document.createElement('canvas');
    this.canvas.width = simulation.width * 3;
    this.canvas.height = simulation.height * 3;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.low = document.createElement('canvas');
    this.low.width = simulation.width; this.low.height = simulation.height;
    this.lowCtx = this.low.getContext('2d', { willReadFrequently: true });
    this.pixels = this.lowCtx.createImageData(simulation.width, simulation.height);
    this.reflection = new Float32Array(simulation.length);
    for(let y=0;y<simulation.height;y++)for(let x=0;x<simulation.width;x++){
      const u=x/simulation.width,v=y/simulation.height;
      this.reflection[y*simulation.width+x]=Math.max(.12,1-((u-.5)**2+(v-.35)**2)*2);
    }
    this.key = 'floor-fluid';
    if (scene.textures.exists(this.key)) scene.textures.remove(this.key);
    scene.textures.addCanvas(this.key, this.canvas);
    this.image = scene.add.image(0, 0, this.key).setOrigin(0).setDepth(-1.1);
  }

  layout(width, height) { this.image.setDisplaySize(width, height); }

  redraw(seconds = 1 / 30) {
    this.fluidVisual.update(seconds);
    const s = this.fluidVisual, p = this.pixels.data, ctx = this.ctx;
    for (let i = 0; i < s.length; i++) {
      const offset = i * 4;
      if (s.blocked[i]) { p[offset + 3] = 0; continue; }
      const water = s.water[i], foam = s.foam[i];
      const dirt = Math.min(1, s.suspendedSoil[i] / (water + 0.05) * 2);
      const purple = Math.min(0.75, s.soap[i] / (0.2 + water) * 1.5);
      const foamDirt = Math.min(1, s.foamDirt[i] / (foam + 0.04) * 7);
      const sediment=Math.min(.5,s.suspendedSoil[i]/(.12+water*.5)*.12);
      const wetAlpha = Math.min(0.82, (1 - Math.exp(-water * 2)) * (0.12 + dirt * 0.35) + sediment + s.wetness[i] * 0.04 + purple * 0.4);
      const foamAlpha = (1 - Math.exp(-foam * 3)) * 0.96;
      const bloodShare = Math.min(1, (s.blood?.[i] || 0) / (water + foam * .3 + 0.04) * 1.6);
      const alpha = Math.min(.9, foamAlpha + (wetAlpha + bloodShare * .35) * (1 - foamAlpha));
      const x=i%s.width,y=Math.floor(i/s.width);
      const gx=(x?s.water[i-1]:water)-(x<s.width-1?s.water[i+1]:water);
      const gy=(y?s.water[i-s.width]:water)-(y<s.height-1?s.water[i+s.width]:water);
      const ridge=Math.min(1,Math.hypot(gx,gy)*1.5);
      const invAlpha = 1 / Math.max(0.0001, alpha), waterWeight = wetAlpha * (1 - foamAlpha);
      const shine=Math.min(48,Math.max(0,gx*.4+gy*.7)*54+ridge*8)*(1-dirt*.65);
      p[offset] = ((244 - foamDirt * 81 - purple * 21) * foamAlpha
        + ((55 + dirt * 25) * (1-purple) + 148 * purple) * waterWeight) * invAlpha + shine;
      p[offset + 1] = ((245 - foamDirt * 94 - purple * 46) * foamAlpha
        + ((91 - dirt * 30) * (1-purple) + 72 * purple) * waterWeight) * invAlpha + shine;
      p[offset + 2] = ((240 - foamDirt * 114 + purple * 10) * foamAlpha
        + ((99 - dirt * 48) * (1-purple) + 199 * purple) * waterWeight) * invAlpha + shine;
      if (bloodShare > 0) { const k = Math.min(.85, bloodShare); p[offset] += (150 - p[offset]) * k; p[offset + 1] += (18 - p[offset + 1]) * k; p[offset + 2] += (28 - p[offset + 2]) * k; }
      p[offset + 3] = alpha * 255;
    }
    this.lowCtx.putImageData(this.pixels, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.low, 0, 0, this.canvas.width, this.canvas.height);
    // Low quality tier: skip the sheen pass and the bubble details.
    if (this.scene.perf?.tier === 2) { this.scene.textures.get(this.key).refresh(); return; }
    // Neutral wet sheen, no window pattern or projected stains.
    for(let i=0;i<s.length;i++){
      const water=s.water[i],offset=i*4;
      p[offset]=205;p[offset+1]=236;p[offset+2]=238;
      const turbidity=Math.min(1,s.suspendedSoil[i]/(water+.05)*2);
      const x=i%s.width,y=Math.floor(i/s.width);
      const gx=(x?s.water[i-1]:water)-(x<s.width-1?s.water[i+1]:water);
      const gy=(y?s.water[i-s.width]:water)-(y<s.height-1?s.water[i+s.width]:water);
      const glint=Math.min(1,Math.max(0,gx*.55+gy*.8)*2+Math.hypot(gx,gy)*.2);
      p[offset+3]=s.blocked[i]?0:Math.min(.34,Math.max(0,water-.012)*(.09+glint*.48))*this.reflection[i]
        *(1-turbidity*.85)/(1+s.foam[i]*8)*255;
    }
    this.lowCtx.putImageData(this.pixels,0,0);
    ctx.drawImage(this.low,0,0,this.canvas.width,this.canvas.height);
    this.surfaceDetails.draw(ctx, s, 3, seconds);
    this.scene.textures.get(this.key).refresh();
  }

  destroy() { this.image.destroy(); this.scene.textures.remove(this.key); }
}
