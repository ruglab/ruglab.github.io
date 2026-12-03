import { bakeShelf, bakeBucket, bakeExtractor } from './Props.js';

// Props are baked height fields (see Props.js); cached by kind and size.
const propCache = new Map();
function propCanvas(z) {
  const key = `${z.kind}:${Math.round(z.width)}x${Math.round(z.height)}`;
  if (!propCache.has(key)) {
    const bake = z.kind === 'shelf' ? bakeShelf : z.kind === 'bucket' ? bakeBucket : bakeExtractor;
    propCache.set(key, bake(Math.round(z.width), Math.round(z.height)));
  }
  return propCache.get(key);
}

// Cached set dressing: all props stay outside the workpiece and share floor obstacles.
export function workshopZones(width, height, rug, workArea) {
  const gutter = Math.min(116, rug.x - 32);
  if (width < 760 || height < 540 || gutter < 66) return [];
  const top = Math.max(124, workArea?.top ?? 124);
  const bottom = Math.min(height - 92, workArea?.bottom ?? height - 132);
  if (bottom - top < 250) return [];
  const zones = [
    { kind: 'shelf', x: 16, y: top, width: gutter, height: 112 },
    { kind: 'extractor', x: 22, y: bottom - 140, width: gutter - 8, height: 126 },
  ];
  if (zones[1].y > top + 222) {
    zones.push({ kind: 'bucket', x: 32, y: top + 140, width: Math.min(66, gutter - 8), height: 66 });
  }
  return zones;
}

export function pressureCoupling(width, height, workArea) {
  const top = workArea?.top ?? 124;
  const bottom = workArea?.bottom ?? height - 110;
  const y = top + Math.max(18, (bottom - top) * .16);
  return { x: width >= 640 && bottom > y + 22 ? width - 18 : width + 8, y };
}

export function paintWorkshopSet(ctx, width, height, zones, workArea) {
  ctx.clearRect(0, 0, width, height);
  const rect = (x,y,w,h,color) => { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
  const line = (x,y,xx,yy,color,size=1) => {
    ctx.strokeStyle=color; ctx.lineWidth=size; ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
  };
  // Back wall / service chase, lit from the left. No props across the cleaning area.
  const wall=ctx.createLinearGradient(0,0,0,86);
  wall.addColorStop(0,'#101112');wall.addColorStop(.42,'#242525');wall.addColorStop(.86,'#252420');wall.addColorStop(1,'#161819');
  rect(0,0,width,78,wall);
  for(let x=16;x<width;x+=96) line(x,0,x,77,'#ffffff09');
  line(0,81,width,81,'#101111',5);line(0,84,width,84,'#a0987f4f',1);
  const shadow=ctx.createLinearGradient(0,85,0,123);
  shadow.addColorStop(0,'#1315147c');shadow.addColorStop(1,'#13151400');
  rect(0,85,width,38,shadow);
  // Exposed pipe follows the perimeter, clear of the drain.
  const coupling = pressureCoupling(width, height, workArea);
  const pipeBottom = Math.max(92, (workArea?.bottom ?? height - 110) - 8);
  if (coupling.x < width) {
    line(coupling.x + 4, 88, coupling.x + 4, pipeBottom + 4, '#11141280', 12);
    line(coupling.x, 88, coupling.x, pipeBottom, '#534a3e', 8);
    line(coupling.x - 1, 88, coupling.x - 1, pipeBottom, '#8e816d', 5);
    line(coupling.x - 3, 88, coupling.x - 3, pipeBottom, '#d4c6a586', 1);
    for (let y = coupling.y + 64; y < pipeBottom - 6; y += 105) {
      rect(coupling.x - 8, y, 16, 7, '#3b3d38');
      line(coupling.x - 7, y, coupling.x + 7, y, '#a09785', 1);
    }
    rect(coupling.x - 6, coupling.y - 6, 12, 13, '#a88149');
    rect(coupling.x - 4, coupling.y - 4, 8, 9, '#402e20');
    line(coupling.x - 5, coupling.y - 6, coupling.x + 5, coupling.y - 6, '#ead6a6', 1);
  }
  for(const z of zones) {
    const baked = propCanvas(z);
    ctx.drawImage(baked, z.x, z.y, baked.width / 2, baked.height / 2);
  }
  if(zones.length){
    const edge=Math.max(...zones.map(z=>z.x+z.width))+13;
    ctx.setLineDash([16,8,4,8]);
    line(edge, zones[0].y, edge, zones[1].y + zones[1].height, '#a58b5540', 2);
    ctx.setLineDash([]);
    for(const z of zones) {
      ctx.strokeStyle='#2e281b38';ctx.lineWidth=3;ctx.beginPath();
      ctx.ellipse(z.x+z.width*.7,z.y+z.height+12,z.width*.6,14,-.2,.1,2.8);ctx.stroke();
    }
  }
}

export function paintWorkshopLight(ctx, width, height, rug) {
  ctx.clearRect(0,0,width,height);
  const cx = rug.x + rug.width * .5;
  const cy = rug.y + rug.height * .5;

  // Ambient occlusion and two broad sources are baked below the simulated fluids.
  const pool = (x, y, rx, ry, colors) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    colors.forEach(([stop, color]) => gradient.addColorStop(stop, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(-x / rx, -y / ry, width / rx, height / ry);
    ctx.restore();
  };
  pool(cx, cy, Math.max(width * .65, rug.width), Math.max(height * .64, rug.height), [
    [0,'#10131100'], [.47,'#11131009'], [.82,'#11131196'], [1,'#111311d9'],
  ]);
  pool(cx - rug.width * .15, cy - rug.height * .24, Math.max(180, rug.width * .86), Math.max(140, rug.height * .94), [
    [0,'#e7ba6d50'], [.37,'#e8c38633'], [.68,'#d2ab6920'], [1,'#c9a26300'],
  ]);
  pool(cx + rug.width * .49, cy + rug.height * .23, Math.max(100, rug.width * .66), Math.max(95, rug.height * .64), [
    [0,'#8bc4c92f'], [.54,'#8bc4c91b'], [1,'#8bc4c900'],
  ]);
}
