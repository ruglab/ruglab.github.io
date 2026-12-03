import { seededRandom } from './RugDefinition.js';

export const SOIL_MATERIALS = {
  earth:{id:0,color:[96,77,53]},dust:{id:1,color:[129,124,108]},clay:{id:2,color:[147,87,51]},
  coffee:{id:3,color:[72,48,35]},wine:{id:4,color:[105,38,55]},soot:{id:5,color:[49,53,55]},
};
export const SOIL_COLORS=Object.values(SOIL_MATERIALS).map(m=>m.color);

// Arrival layout is seeded independently of cleaning. Quantile selection gives
// actual clean areas, rather than merely painting a transparent dirt overlay.
export function arrivalContamination(definition,width,height,mask){
  const profile=definition.dirtProfile||{},coverage=Math.max(.1,Math.min(1,profile.coverage??1));
  const random=seededRandom(definition.dirtSeed^0x339bc7),shape=profile.layout||'patches';
  const primary=SOIL_MATERIALS[profile.material]?.id??0;
  const secondary=SOIL_MATERIALS[profile.stainMaterial]?.id??3;
  const material=new Uint8Array(width*height).fill(primary),scores=new Float32Array(width*height);
  const patches=Array.from({length:shape==='footprints'?8:5},(_,n)=>({
    x:shape==='footprints'?.18+n*.085:.1+random()*.8,
    y:shape==='footprints'?.5+Math.sin(n*.8)*.16:.1+random()*.8,
    rx:shape==='footprints'?.06:.09+random()*.17,ry:shape==='footprints'?.14:.08+random()*.2,
    phase:random()*6,type:n%3,
  }));
  const active=[];
  for(let i=0;i<scores.length;i++){
    if(!mask[i])continue;active.push(i);
    const x=(i%width+.5)/width,y=(Math.floor(i/width)+.5)/height;
    let score=-20,kind=primary;
    for(const p of patches){
      const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry,a=Math.atan2(dy,dx);
      const radial=Math.hypot(dx,dy)/(1+Math.sin(a*5+p.phase)*.16+Math.cos(a*9)*.06);
      let value=1-radial;
      if(shape==='rings'&&p.type===1)value=.24-Math.abs(radial-.75);
      if(shape==='footprints')value=1-Math.hypot(dx*(dy>0?1.3:.85),dy*.85);
      if(value>score){score=value;kind=p.type===1?secondary:primary;}
    }
    // Coarse ragged outlines with tiny local chips, never a feathered brush blob.
    scores[i]=score+Math.sin(x*67+y*41)*.023+Math.sin(y*103-x*51)*.014;
    material[i]=kind;
  }
  const strength=new Float32Array(scores.length);
  if(coverage>=.999){for(const i of active)strength[i]=1;return {strength,material};}
  active.sort((a,b)=>scores[b]-scores[a]);
  const count=Math.round(active.length*coverage);
  for(let n=0;n<count;n++)strength[active[n]]=.65+Math.min(.35,Math.max(0,scores[active[n]])*.35);
  return {strength,material};
}
