import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
import { FluidSurfaceDetails } from '../src/fx/FluidSurfaceDetails.js';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';
import { DirtSurface } from '../src/rug/DirtSurface.js';
import { FluidVisualState } from '../src/fx/FluidVisualState.js';

test('sparse transfers match full transfers including runoff and alternating full steps',()=>{
  const a=new RugSimulation(40,30),b=new RugSimulation(40,30);
  for(const name of MOBILE_CHANNELS)for(let i=0;i<a.length;i++)a[name][i]=b[name][i]=(i%17)/17;
  for(let n=0;n<12;n++){
    a.beginTransport(false);b.beginTransport(n%3!==0);
    for(let y=10;y<15;y++)for(let x=35;x<40;x++){
      a.depositBilinear(a.index(x,y),x+1.4,y+.3,.35);
      b.depositBilinear(b.index(x,y),x+1.4,y+.3,.35);
    }
    a.endTransport();b.endTransport();
    for(const name of MOBILE_CHANNELS){assert.deepEqual(a[name],b[name]);assert.equal(a.runoff[name],b.runoff[name]);}
  }
});

test('large foam field has bounded sprite draw cost rather than thousands of bubble paths',()=>{
  const s=new RugSimulation(288,120);s.foam.fill(4);s.water.fill(.3);
  const details=new FluidSurfaceDetails(s);
  details.atlas=Array.from({length:16},()=>({}));
  let sprites=0,paths=0;
  const ctx={drawImage(){sprites++},beginPath(){paths++},moveTo(){},lineTo(){},stroke(){}};
  details.draw(ctx,s,4,1/30);
  assert.ok(details.sites.length<=950);
  assert.ok(sprites>0 && sprites<=950);assert.ok(paths<=950);
});

test('combined foam and sediment retain a two-sprite-per-site budget',()=>{
  const s=new RugSimulation(288,120);s.foam.fill(.5);s.water.fill(.3);s.suspendedSoil.fill(1);
  const details=new FluidSurfaceDetails(s);
  details.atlas=Array.from({length:16},()=>({}));details.sedimentAtlas=Array.from({length:8},()=>({}));
  let sprites=0;const ctx={drawImage(){sprites++},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
  details.draw(ctx,s,4,1/30);
  assert.equal(sprites,details.sites.length*2);assert.ok(sprites<=1900);
});

test('floor film reconstruction hides grid oscillation without changing physics or leaking through obstacles',()=>{
  const s=new FloorSimulation(12,12);
  for(let y=0;y<12;y++)for(let x=0;x<12;x++)s.water[s.index(x,y)]=(x+y)%2;
  s.blocked[s.index(5,5)]=1;s.water[s.index(5,5)]=0;
  const before=s.water.slice(),v=new FluidVisualState(s,{spatial:true});
  for(let n=0;n<30;n++)v.update(1/30);
  assert.ok(Math.abs(v.water[s.index(8,8)]-.5)<.001);
  assert.ok(Math.abs(v.water[s.index(9,8)]-.5)<.001);
  assert.equal(v.water[s.index(5,5)],0);assert.deepEqual(s.water,before);
  s.water.fill(0);s.water[s.index(5,5)]=100;
  for(let n=0;n<30;n++)v.update(1/30);
  assert.ok(v.water[s.index(6,5)]<.001,'hidden material cannot bleed out of a blocked cell');
});

test('dense water and foam drain quickly without discarding contaminated mass',()=>{
  const s=new FloorSimulation(80,60);
  s.configure(800,600,{x:200,y:140,width:400,height:300,right:600,bottom:440},{x:700,y:480});
  const i=s.index(65,39);s.water[i]=6;s.foam[i]=4;s.foamDirt[i]=1;s.suspendedSoil[i]=1;
  for(let n=0;n<240;n++)s.update(1/60);
  assert.ok(s.drained.water>4.8,'80% of water drains in four seconds');
  assert.ok(s.drained.foam>2.6,'most dense foam travels with the water');
  const sum=a=>a.reduce((x,y)=>x+y,0);
  assert.ok(Math.abs(sum(s.foamDirt)+sum(s.suspendedSoil)+s.drained.foamDirt+s.drained.suspendedSoil-2)<1e-4);
});

test('unchanged dirt reuses its texture and localized dirt changes invalidate it',()=>{
  const original=globalThis.document;let uploads=0;
  const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){uploads++}};
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
  try{
    const s=new RugSimulation(20,20),d=new DirtSurface(s),target={drawImage(){}};
    d.draw(target,80,80);assert.equal(uploads,1);
    d.draw(target,80,80);assert.equal(uploads,1);
    s.drySoil[200]=0;d.draw(target,80,80);assert.equal(uploads,2);
  }finally{globalThis.document=original;}
});
