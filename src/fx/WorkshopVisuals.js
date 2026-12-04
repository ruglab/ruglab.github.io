import { createWorkshopFloor } from './WorkshopFloor.js';
import { rugOutline } from '../rug/RugShape.js';
import { ToolOrientation } from '../tools/ToolOrientation.js';
import { drawToolModel } from './ToolModel.js';
import { GAME_CONFIG } from '../core/GameConfig.js';
import { workshopZones, pressureCoupling, paintWorkshopSet, paintWorkshopLight } from './WorkshopSet.js';
import { ContactFeedback } from './ContactFeedback.js';
import { damageProfile, holeDistance, fringeMissing } from '../rug/RugDamage.js';
import { loadArt } from './VhsArt.js';

const RUBBER_HOSE = [
  [4, 0x171916, 10, .24],
  [0, 0x171d1d, 6, 1],
  [-.7, 0x6a716a, 2.5, .85],
  [-1.6, 0xc5bda0, .7, .63],
];

export class WorkshopVisuals {
  constructor(scene) {
    this.scene = scene;
    this.orientation = new ToolOrientation();
    this.tool = scene.add.graphics().setDepth(6);
    this.fringe = scene.add.graphics().setDepth(-0.5);
    this.drainSwirl = scene.add.graphics().setDepth(1);
    const canvas = createWorkshopFloor();
    if (scene.textures.exists('workshop-floor')) scene.textures.remove('workshop-floor');
    const floorTile = scene.textures.addCanvas('workshop-floor', canvas);
    this.floor = scene.add.tileSprite(0, 0, 1, 1, 'workshop-floor').setOrigin(0).setDepth(-3);
    this.floor.setTileScale(canvas.width === 512 ? .945 : .63);
    loadArt('slate').then((image) => {
      if (!image || scene.textures.get('workshop-floor') !== floorTile) return;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      floorTile.refresh();
      this.floor.dirty = true;
    });
    this.cable = scene.add.graphics().setDepth(3);
    this.feedback = new ContactFeedback(scene);
    this.setCanvas = document.createElement('canvas');
    this.lightCanvas = document.createElement('canvas');
    for (const [key, canvas, depth] of [['workshop-set',this.setCanvas,5],['workshop-light',this.lightCanvas,-2.4]]) {
      if(scene.textures.exists(key))scene.textures.remove(key);
      canvas.width=canvas.height=1;scene.textures.addCanvas(key,canvas);
      const image=scene.add.image(0,0,key).setOrigin(0).setDepth(depth);
      if(key==='workshop-set')this.setImage=image;else this.lightImage=image;
    }
  }

  layout(width, height, bounds) {
    this.floor.setSize(width, height);
    const workArea = this.scene.workArea;
    this.zones=workshopZones(width,height,bounds,workArea);
    this.coupling = pressureCoupling(width, height, workArea);
    const extractor = this.zones.find(zone => zone.kind === 'extractor');
    this.suctionPort = extractor
      ? { x:extractor.x + extractor.width / 2 + 8, y:extractor.y + 92 }
      : { x:-10, y:(workArea?.bottom ?? height - 100) - 32 };
    for(const [key,canvas,image] of [['workshop-set',this.setCanvas,this.setImage],['workshop-light',this.lightCanvas,this.lightImage]]){
      this.scene.textures.get(key).setSize(width,height);image.setFrame('__BASE');
      if(key==='workshop-set')paintWorkshopSet(canvas.getContext('2d'),width,height,this.zones,workArea);
      else paintWorkshopLight(canvas.getContext('2d'),width,height,bounds);
      this.scene.textures.get(key).refresh();
    }
    const f = this.fringe;
    f.clear().setVisible(true);
    this.fringeImage?.setVisible(false);
    const def = this.scene.simulation?.definition || this.scene.job, damage = damageProfile(def), wear = damage?.wear || 0;
    // Binding line along the outline, broken where a bite or tear took the edge away.
    const outline = rugOutline(this.scene.job.shape, 160).map(p=>({x:bounds.x+p.x*bounds.width,y:bounds.y+p.y*bounds.height,u:p.x,v:p.y}));
    const strokeEdge = (width, color, alpha) => {
      f.lineStyle(width, color, alpha);
      for (let n = 0; n < outline.length; n++) {
        const a = outline[n], b = outline[(n + 1) % outline.length], steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
        for (let k = 0; k < steps; k++) {
          const t0 = k / steps, t1 = (k + 1) / steps, u = a.u + (b.u - a.u) * (t0 + t1) / 2, v = a.v + (b.v - a.v) * (t0 + t1) / 2;
          if (damage && holeDistance(damage, Math.min(.995, Math.max(.005, u)), Math.min(.995, Math.max(.005, v))) < .002) continue;
          f.lineBetween(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0, a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
        }
      }
    };
    if (['round','oval','octagon'].includes(this.scene.job.shape)) {
      strokeEdge(5,0x34332e,.88); strokeEdge(3,0x998367,.96); strokeEdge(1,0xd0b997,.83);
      this.bakeFringe();
      return;
    }
    // Fringe: warp ends. Used rugs have it matted, uneven, greyed by dirt, and missing in stretches.
    const h = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let offset = 3, n = 0; offset < bounds.width - 3; offset += 2.6, n++) {
      const x = bounds.x + offset, u = offset / bounds.width;
      const base = Math.min(9, 4 + bounds.width * .006) + Math.sin(offset * 3.3) * 1.6;
      for (const [y, direction, side] of [[bounds.y, -1, 0], [bounds.bottom, 1, 1]]) {
        if (fringeMissing(damage, u, side)) {
          // Torn-off stubs where the fringe used to be.
          if (h(n, side + 7) < .5) { f.lineStyle(1.2, 0x6e6250, .8); f.lineBetween(x, y, x + (h(n, 3) - .5), y + direction * (1 + h(n, 4) * 1.6)); }
          continue;
        }
        const stub = h(n, side) < wear * .22, length = stub ? base * (.25 + h(n, side + 2) * .3) : base * (1 - wear * .25 * h(n, side + 2));
        const drift = Math.sin(offset * .18) * 1.2 + (h(n, side + 5) - .5) * wear * 5;   // matted, tangled
        const grime = wear * (.35 + h(n, side + 9) * .5);
        const tone = Math.sin(offset * 9) > 0 ? [0xbb, 0xa5, 0x7e] : [0xa5, 0x94, 0x75];
        const col = tone.map((c, k) => Math.round(c * (1 - grime * .45) + [0x5a, 0x4c, 0x3a][k] * grime * .45));
        f.lineStyle(2, 0x242319, .48);
        f.lineBetween(x + 1.4, y + 1.3, x + drift + 1.2, y + length * direction + 1.4);
        f.lineStyle(1.45, (col[0] << 16) | (col[1] << 8) | col[2], .95);
        f.lineBetween(x, y, x + drift, y + length * direction);
        f.lineStyle(.55, 0xe4d1a7, .57 * (1 - grime * .6));
        f.lineBetween(x - .3, y, x + drift - .3, y + length * direction * .78);
      }
    }
    strokeEdge(2, 0x39382c, 0.8);
    this.bakeFringe();
  }

  // The fringe is ~1000 static lines: bake them once per layout into a texture instead of
  // re-tessellating the Graphics every frame.
  bakeFringe() {
    const scene = this.scene, key = 'rug-fringe', w = Math.ceil(scene.scale.width), h = Math.ceil(scene.scale.height);
    if (scene.textures.exists(key)) { this.fringeImage?.destroy(); this.fringeImage = null; scene.textures.remove(key); }
    this.fringe.generateTexture(key, w, h);
    this.fringe.clear().setVisible(false);
    this.fringeImage = scene.add.image(0, 0, key).setOrigin(0).setDepth(this.fringe.depth);
  }


  drawTool(time, dt) {
    const scene = this.scene, controller = scene.controller;
    const pointer = controller.pointer ?? scene.input.activePointer, b = scene.rugBounds;
    const g = this.tool;
    g.clear();
    this.cable.clear();
    if (!controller.enabled) return;
    if (!controller.down && (pointer.wasTouch || !scene.input.manager.isOver)) return;
    const world = scene.worldPoint ? scene.worldPoint(pointer) : pointer, x = world.x, y = world.y;
    if(this.zones?.some(o=>x>=o.x&&x<=o.x+o.width&&y>=o.y&&y<=o.y+o.height))return;
    if (!controller.down && (pointer.y < scene.workArea.top || pointer.y >= scene.workArea.bottom)) {
      this.orientation.update(x, y, controller.activeTool, false, dt);
      return;
    }
    const tool = controller.activeTool;
    const r = (scene.controller.radiusFor?.(tool)||GAME_CONFIG.toolRadius[tool]) * b.width / scene.simulation.width;
    const rotation = this.orientation.update(x, y, tool, controller.down, dt);
    g.setPosition(x, y).setRotation(rotation);
    drawToolModel(g, tool, r, controller.down, this.feedback.reducedMotion?.matches ? 0 : time);
    if(controller.down && (tool==='hose'||tool==='vacuum'||tool==='rotary')){
      const cable=this.cable;
      const anchor = tool === 'vacuum' ? this.suctionPort : this.coupling;
      const length=tool==='vacuum'?r*.4+33:tool==='rotary'?r*2.4:r*1.8+30;
      const endX=x+Math.sin(rotation)*length,endY=y-Math.cos(rotation)*length;
      const reach = Math.hypot(anchor.x - endX, anchor.y - endY);
      const slack = Math.min(62, 15 + reach * .14);
      const exitX = endX + Math.sin(rotation) * Math.min(50, reach * .25);
      const exitY = endY - Math.cos(rotation) * Math.min(50, reach * .25);
      for(const [offset,color,size,alpha] of RUBBER_HOSE){
        cable.lineStyle(size,color,alpha);cable.beginPath();cable.moveTo(anchor.x,anchor.y+offset);
        for(let n=1;n<=24;n++){
          const t=n/24,u=1-t;
          const cx=u*u*u*anchor.x+3*u*u*t*(anchor.x*.76+endX*.24)+3*u*t*t*exitX+t*t*t*endX;
          const cy=u*u*u*anchor.y+3*u*u*t*(Math.max(anchor.y,endY)+slack)+3*u*t*t*exitY+t*t*t*endY;
          cable.lineTo(cx,cy+offset);
        }
        cable.strokePath();
      }
    }
  }

  update(time, dt) {
    this.drawTool(time, dt);
    this.feedback.update(dt);
    const g = this.drainSwirl;
    g.clear();
    const flow = this.scene.floorSimulation?.drainFlow || 0;
    if (flow < 0.01) return;
    const { x, y } = this.scene.drainPosition;
    const alpha = Math.min(.62, Math.sqrt(flow) * .17);
    const turn = this.feedback.reducedMotion?.matches ? 0 : time * .002;
    g.lineStyle(1.5, 0xd8e9dc, alpha * .75);
    for (let arm = 0; arm < 3; arm++) {
      g.beginPath();
      for (let n = 0; n < 22; n++) {
        const radius = 24 - n * 0.8;
        const angle = turn + arm * Math.PI * 2 / 3 + n * 0.12;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius;
        if (n === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokePath();
    }
    g.fillStyle(0xe8f0e6,alpha * .62);
    for (let arm = 0; arm < 3; arm++) {
      const angle = turn + arm * Math.PI * 2 / 3 + 2.28;
      g.fillCircle(x + Math.cos(angle) * 9, y + Math.sin(angle) * 9, 1.4);
    }
  }
}
