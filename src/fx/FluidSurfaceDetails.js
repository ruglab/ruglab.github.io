import { GAME_CONFIG } from '../core/GameConfig.js';

// Persistent bubble sites advect with the fluid instead of flashing on a fixed grid.
export class FluidSurfaceDetails {
  constructor(source) {
    this.source = source;
    this.sites = [];
    const budget = source.blocked ? GAME_CONFIG.tuning.floorDetailBudget : GAME_CONFIG.tuning.rugDetailBudget;
    const stride = Math.max(3, Math.ceil(Math.sqrt(source.length / budget)));
    this.spacing = stride;
    this.atlas = null;
    this.sedimentAtlas=null;
    for (let y = 1; y < source.height - 1; y += stride) for (let x = 1; x < source.width - 1; x += stride) {
      const noise = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      const seed = noise - Math.floor(noise);
      const noiseY = Math.sin(x * 91.7 + y * 173.3) * 19287.318;
      const seedY = noiseY - Math.floor(noiseY);
      const homeX = x + seed * (stride - 1), homeY = y + seedY * (stride - 1);
      this.sites.push({ x: homeX, y: homeY, seed, homeX, homeY });
    }
  }

  draw(ctx, visual, scale, seconds) {
    const s = this.source, dt = Math.min(0.05, seconds);
    for (const site of this.sites) {
      let x = Math.max(1, Math.min(s.width - 2, Math.round(site.x)));
      let y = Math.max(1, Math.min(s.height - 2, Math.round(site.y)));
      let i = s.index(x, y);
      // Restore empty sites only after their material has gone, invisibly.
      if (s.blocked?.[i] || visual.water[i] + visual.foam[i] + visual.suspendedSoil[i] < 0.008) {
        site.x = site.homeX; site.y = site.homeY;
        continue;
      }
      const head = s.water[i] + s.foam[i] * 0.18;
      const left = s.blocked?.[i - 1] ? head : s.water[i - 1] + s.foam[i - 1] * 0.18;
      const right = s.blocked?.[i + 1] ? head : s.water[i + 1] + s.foam[i + 1] * 0.18;
      const up = s.blocked?.[i - s.width] ? head : s.water[i - s.width] + s.foam[i - s.width] * 0.18;
      const down = s.blocked?.[i + s.width] ? head : s.water[i + s.width] + s.foam[i + s.width] * 0.18;
      let vx = s.velocityX[i] * 3 + (left - right) * 2;
      let vy = s.velocityY[i] * 3 + (up - down) * 2;
      if (s.distance) {
        vx += Math.sign(s.distance[i - 1] - s.distance[i + 1]) * 2;
        vy += Math.sign(s.distance[i - s.width] - s.distance[i + s.width]) * 2;
      }
      const mobility=Math.min(1,s.water[i]*8+s.foam[i]*.15);vx*=mobility;vy*=mobility;
      const speed = Math.hypot(vx, vy), cap = Math.min(1, 18 / Math.max(0.001, speed));
      const nx = site.x + vx * dt * cap, ny = site.y + vy * dt * cap;
      if (nx > 1 && nx < s.width - 2 && ny > 1 && ny < s.height - 2
        && !s.blocked?.[s.index(Math.round(nx), Math.round(ny))]) { site.x = nx; site.y = ny; }
      const foam = visual.foam[i], water = visual.water[i];
      const px = site.x * scale, py = site.y * scale;
      const sediment=(1-Math.exp(-visual.suspendedSoil[i]*2))/(1+foam*5);
      if(sediment>.012){
        if(!this.sedimentAtlas)this.sedimentAtlas=gritAtlas();
        if(this.sedimentAtlas){
          const size=scale*4;ctx.globalAlpha=Math.min(.9,sediment);
          ctx.drawImage(this.sedimentAtlas[Math.min(7,Math.floor(site.seed*8))],px-size/2,py-size/2,size,size);ctx.globalAlpha=1;
        }
      }
      const opacity = (1 - Math.exp(-foam * 3)) * 0.66;
      if (opacity > 0.008) {
        const dirt = Math.min(1, visual.foamDirt[i] / (foam + 0.04) * 6);
        if (!this.atlas) this.atlas = bubbleAtlas();
        if (this.atlas) {
          const variant=Math.min(7,Math.floor(site.seed*8));
          const violet=visual.soap[i]/(.12+water)>.2;
          const sprite = this.atlas[variant+(dirt>.45?8:violet?16:0)] || this.atlas[variant];
          // Overlap fine, scattered pores; isolated round clusters read as polka dots.
          const size = scale * (this.spacing * 1.15 + site.seed * .6) * Math.min(1.3,.84+foam*.2);
          ctx.globalAlpha = opacity;
          ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size);
          ctx.globalAlpha = 1;
        }
      }
      // Meniscus on the actual fluid ridge, oriented along its contour.
      const gx = right - left, gy = down - up, slope = Math.hypot(gx, gy);
      const wet = 1 - Math.exp(-water * 3);
      const alpha = Math.min(0.6, slope * 0.35 + speed * 0.014) * wet * Math.exp(-foam * 2);
      if (alpha > 0.01) {
        const tangent = Math.atan2(gy, gx) + Math.PI / 2;
        const len = scale * (0.5 + site.seed);
        ctx.lineWidth = 0.8 + scale*.08;
        ctx.strokeStyle = 'rgba(216,242,240,' + alpha + ')';
        ctx.beginPath(); ctx.moveTo(px - Math.cos(tangent) * len, py - Math.sin(tangent) * len);
        ctx.lineTo(px + Math.cos(tangent) * len, py + Math.sin(tangent) * len); ctx.stroke();
      }
    }
  }
}


let cachedAtlas;
function bubbleAtlas() {
  if (cachedAtlas) return cachedAtlas;
  if (typeof document === 'undefined') return null;
  cachedAtlas = Array.from({length:24}, (_,variant) => {
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=32;
    const ctx=canvas.getContext('2d'), seed=(variant%8+.5)/8, dirty=variant>=8&&variant<16,violet=variant>=16;
    for(let n=0;n<44;n++){
      const radius=.45+((n*13%17)/17+seed)*.65;
      const nx=Math.sin(n*127.1+seed*91.7)*43758.5453;
      const ny=Math.sin(n*311.7+seed*173.3)*19287.318;
      const x=2+(nx-Math.floor(nx))*28,y=2+(ny-Math.floor(ny))*28;
      ctx.fillStyle=dirty?'rgba(99,77,49,.18)':violet?'rgba(104,53,139,.19)':'rgba(64,91,88,.14)';
      ctx.beginPath();ctx.ellipse(x+1,y+2,radius+1,radius*.78,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=dirty?'rgba(217,202,168,.8)':violet?'rgba(231,211,246,.88)':'rgba(248,249,244,.86)';
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=.7;ctx.strokeStyle='rgba(79,73,71,.16)';ctx.stroke();
      ctx.strokeStyle=dirty?'rgba(242,225,184,.45)':violet?'rgba(250,236,255,.82)':'rgba(255,255,255,.85)';
      ctx.beginPath();ctx.arc(x-.5,y-.5,radius,3.4,5.7);ctx.stroke();
    }
    return canvas;
  });
  return cachedAtlas;
}

let cachedGrit;
function gritAtlas(){
  if(cachedGrit)return cachedGrit;
  if(typeof document==='undefined')return null;
  cachedGrit=Array.from({length:8},(_,variant)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
    const ctx=canvas.getContext('2d');
    for(let n=0;n<23;n++){
      const x=3+(n*17+variant*3)%26,y=3+(n*11+variant*7)%26,r=.6+(n%5)*.23;
      ctx.fillStyle=n%3?'#64513aaa':'#a18b65aa';ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y+r*.7);ctx.closePath();ctx.fill();
    }return canvas;
  });return cachedGrit;
}
