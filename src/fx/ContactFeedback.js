import { seededRandom } from '../rug/RugDefinition.js';
import { GAME_CONFIG } from '../core/GameConfig.js';

// Sample the existing material, never invent cleanliness or remove simulated mass.
export function contactMaterial(s,x,y) {
  let water=0,foam=0,dirt=0,wet=0,soap=0,stain=0,blood=0,set=0,count=0;
  for(let oy=-2;oy<=2;oy+=2)for(let ox=-2;ox<=2;ox+=2){
    const cx=Math.floor(x+ox),cy=Math.floor(y+oy);
    if(cx<0||cy<0||cx>=s.width||cy>=s.height)continue;
    const i=s.index(cx,cy);
    if(!s.surfaceMask[i]||s.blocked?.[i])continue;
    water+=s.water[i];foam+=s.foam[i];wet+=s.wetness[i];
    soap+=s.soap[i];stain+=s.protectedSoil[i];
    if(s.bloodFresh){blood+=s.bloodFresh[i]+s.bloodSet[i];set+=s.bloodSet[i];}
    dirt+=s.suspendedSoil[i]+s.foamDirt[i]+s.drySoil[i]*.2;count++;
  }
  const divisor=Math.max(1,count);
  return {water:water/divisor,foam:foam/divisor,wet:wet/divisor,soap:soap/divisor,stain:stain/divisor,dirt:Math.min(1,dirt/divisor*2),blood:blood/divisor,bloodSet:blood>1e-4?set/blood:0,contact:count>0};
}

export class ContactFeedback {
  constructor(scene) {
    this.scene=scene;this.graphics=scene.add.graphics().setDepth(4);
    this.random=seededRandom(8014);this.cursor=0;this.credit=0;
    this.particles=Array.from({length:GAME_CONFIG.tuning.contactParticleBudget},()=>({life:0}));
    this.pulses=Array.from({length:28},()=>({life:0}));this.pulseCursor=0;this.pulseCredit=0;
    this.reveals = [];
    this.reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.material={water:0,foam:0,wet:0,dirt:0,contact:false};this.speed=0;this.previous=null;
  }

  update(dt) {
    const scene=this.scene,c=scene.controller,p=c.pointer??scene.input.activePointer,b=scene.rugBounds;
    const active=c.down&&c.enabled;
    this.speed=this.previous ? Math.min(1,Math.hypot(p.x-this.previous.x,p.y-this.previous.y)/Math.max(.001,dt)/650):0;
    this.previous={x:p.x,y:p.y};
    const point=c.toGrid(p);
    this.material=contactMaterial(scene.simulation,point.x,point.y);
    if(!this.material.contact && scene.floorSimulation){
      const f=scene.floorSimulation;
      const w=scene.worldPoint?scene.worldPoint(p):p;
      this.material=contactMaterial(f,w.x/scene.scale.width*f.width,w.y/scene.scale.height*f.height);
    }
    const m=this.material,tool=c.activeTool;
    const rug = scene.simulation;
    const x = Math.floor(point.x), y = Math.floor(point.y);
    if (rug.fiber && x>=0 && x<rug.width && y>=0 && y<rug.height && rug.surfaceMask[rug.index(x,y)]) {
      const i=rug.index(x,y);
      m.horizontalGrain = Math.abs(rug.fiber.grainX[i]) >= Math.abs(rug.fiber.grainY[i]);
    }
    if(active&&m.contact){
      const rate=tool==='hose'?110:tool==='product'?45:tool==='rotary'?95*Math.min(1,.25+m.water+m.wet+m.foam):tool==='brush'?50*this.speed:tool==='squeegee'?70*this.speed*Math.min(1,m.water+m.foam):40*Math.min(1,m.water+m.wet+m.foam);
      this.credit=Math.min(8,this.credit+dt*rate);
      while(this.credit>=1){this.emit(p.x,p.y,(c.radiusFor?.(tool)||GAME_CONFIG.toolRadius[tool])*b.width/scene.simulation.width,tool,c.direction,m);this.credit--;}
      const pulseRate=tool==='hose'?18:tool==='product'?11:tool==='rotary'?16:tool==='brush'?13*this.speed:tool==='squeegee'?18*this.speed:9*Math.min(1,(m.water+m.wet+m.foam)*3);
      this.pulseCredit=Math.min(3,this.pulseCredit+dt*pulseRate);
      while(this.pulseCredit>=1){this.emitPulse(p.x,p.y,(c.radiusFor?.(tool)||GAME_CONFIG.toolRadius[tool])*b.width/scene.simulation.width,tool,c.direction,m);this.pulseCredit--;}
    }else {this.credit=0;this.pulseCredit=0;}
    const g=this.graphics;g.clear();
    for (const mark of this.reveals) {
      mark.time += dt;
      if (mark.time >= .72) continue;
      const phase = mark.time / .72;
      const size = Math.min(b.width, b.height) * .09;
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI * 2 / 6 + .6;
        const spread = size * (.2 + phase * 1.35);
        const x = b.x + mark.x * b.width + Math.cos(angle) * spread;
        const y = b.y + mark.y * b.height + Math.sin(angle) * spread * .75;
        const radius = (i % 3 === 0 ? 3.2 : 1.75) * Math.sin(Math.PI * phase);
        g.fillStyle(i % 2 === 0 ? 0xffe1a2 : 0xfff5d2, (1 - phase) * .85);
        // Two direct triangles: no polygon triangulation (earcut) per particle per frame.
        g.fillTriangle(x-radius, y, x, y-radius*1.6, x+radius, y);
        g.fillTriangle(x-radius, y, x+radius, y, x, y+radius*1.6);
      }
    }
    if (this.reveals.length) this.reveals = this.reveals.filter(mark => mark.time < .72);
    for(const pulse of this.pulses){
      if(pulse.life<=0)continue;
      pulse.life-=dt;if(pulse.life<=0)continue;
      const phase=1-pulse.life/pulse.duration;
      const radius=pulse.radius*(.4+phase*.8),alpha=pulse.alpha*(1-phase)**2;
      g.lineStyle(pulse.tool==='hose'?1.4:1.1,pulse.color,alpha);
      if(pulse.tool==='squeegee'){
        const dx=-pulse.dy*radius,dy=pulse.dx*radius;
        g.lineBetween(pulse.x-dx,pulse.y-dy,pulse.x+dx,pulse.y+dy);
      }else g.strokeEllipse(pulse.x,pulse.y,radius*2,radius*(pulse.tool==='product'?1.45:.75));
    }
    for(const drop of this.particles){
      if(drop.life<=0)continue;
      drop.life-=dt;if(drop.life<=0)continue;
      drop.x+=drop.vx*dt;drop.y+=drop.vy*dt;drop.vx*=Math.exp(-dt*2);drop.vy*=Math.exp(-dt*2);
      const t=1-drop.life/drop.duration;
      const lift=Math.sin(t*Math.PI)*drop.lift;
      const alpha=Math.min(1,drop.life*6)*drop.alpha;
      g.fillStyle(0x203f34,alpha*.18).fillEllipse(drop.x+2,drop.y+3,drop.size*1.7,drop.size*.6);
      g.fillStyle(drop.color,alpha).fillEllipse(drop.x,drop.y-lift,drop.size,drop.size*.65);
      if(drop.size>2&&!drop.dry)g.fillStyle(0xf5ffff,alpha*.7).fillCircle(drop.x-.5,drop.y-lift-.7,.55);
    }
  }

  emit(x,y,r,tool,direction,m){
    const p=this.particles[this.cursor++%this.particles.length],rand=this.random;
    const a=rand()*Math.PI*2,spread=tool==='squeegee'?r:r*.75;
    p.x=x+Math.cos(a)*spread*rand();p.y=y+Math.sin(a)*spread*rand();
    const power=tool==='hose'?65:tool==='vacuum'?-26:tool==='rotary'?48:25;
    p.vx=Math.cos(a)*power+direction.x*30;p.vy=Math.sin(a)*power+direction.y*30;
    p.color=tool==='product'?0xc596f2:m.dirt>.18?0x998161:m.foam>.15?0xf3f1e9:0xc2e2dd;
    p.dry=tool==='brush'&&m.water+m.wet<.05;
    if(p.dry)p.color=0x806849;
    p.size=1+rand()*(m.foam>.15?4:2.6);p.alpha=tool==='hose'?.72:.62;
    p.duration=p.life=.22+rand()*.3;p.lift=tool==='hose'?7+rand()*10:2+rand()*3;
  }

  emitPulse(x,y,r,tool,direction,m){
    const pulse=this.pulses[this.pulseCursor++%this.pulses.length];
    pulse.x=x;pulse.y=y;pulse.radius=r*(tool==='product'?1.15:tool==='vacuum'?.8:1);
    pulse.dx=direction.x;pulse.dy=direction.y;pulse.tool=tool;
    pulse.color=tool==='product'?0xb776e5:tool==='vacuum'?0xdde5d2:tool==='brush'&&m.foam>.06?0xf3eaf4:0xb5e0dc;
    pulse.alpha=tool==='product'?.36:tool==='hose'?.34:.24;
    pulse.duration=pulse.life=tool==='product'?.5:.3;
  }

  reveal(spot) {
    if (!this.reducedMotion?.matches) this.reveals.push({ ...spot, time: 0 });
  }

  reset(){for(const p of this.particles)p.life=0;for(const p of this.pulses)p.life=0;this.credit=0;this.pulseCredit=0;this.previous=null;this.reveals.length=0;}
}
