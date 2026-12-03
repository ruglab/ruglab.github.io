import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS,commissionRug,quoteContract } from '../src/career/ContractCatalog.js';
import { CareerProgression } from '../src/career/CareerProgression.js';
import { createRugDefinition,dirtOpacity } from '../src/rug/RugDefinition.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { jobProgress } from '../src/rug/JobProgress.js';
import { captureRug,isRestoredPhoto } from '../src/ui/RestorationPresentation.js';
import { WallpaperUI } from '../src/ui/WallpaperUI.js';
import { RestorationUI } from '../src/ui/RestorationUI.js';
import { paintPattern } from '../src/rug/PatternPainter.js';
import { DirtSurface } from '../src/rug/DirtSurface.js';
import { drawProductTarget,drawToolModel } from '../src/fx/ToolModel.js';

test('six client profiles produce seeded, distinct real contamination and gated quotes',()=>{
  const masses=[],values=[];
  for(let index=0;index<CLIENTS.length;index++){
    const job=commissionRug(createRugDefinition(217),6,index),original=createRugDefinition(217);
    assert.deepEqual(job,commissionRug(original,6,index));assert.equal(original.commission,undefined);
    const a=new RugSimulation(40,30,job),b=new RugSimulation(40,30,job);
    assert.deepEqual(a.drySoil,b.drySoil);assert.deepEqual(a.soilMaterial,b.soilMaterial);
    masses.push(a.initialSoil.reduce((x,y)=>x+y,0));values.push(quoteContract(job,6).value);
    for(let i=0;i<a.length;i++)assert.ok(a.protectedSoil[i]<=a.embeddedSoil[i]+1e-7);
  }
  assert.equal(new Set(masses).size,6);assert.equal(new Set(values).size,6);
  for(let seed=1;seed<25;seed++)assert.ok(CLIENTS.find(c=>c.id===commissionRug(createRugDefinition(seed),1).commission.id).level<=1);
  const high=commissionRug(createRugDefinition(2),6,5);assert.equal(quoteContract(high,1).client,undefined);
});

test('some arrivals have truly clean areas, others fully conceal their textile, with distinct material colors',()=>{
  const coverage=[];
  for(let index=0;index<6;index++){
    const job=commissionRug(createRugDefinition(127),6,index),s=new RugSimulation(80,60,job);
    const active=s.surfaceMask.reduce((a,b)=>a+b,0),dirty=s.initialSoil.reduce((a,b)=>a+Number(b>0),0);
    coverage.push(dirty/active);
    assert.ok(Math.abs(dirty/active-job.dirtProfile.coverage)<.002);
    if(job.dirtProfile.coverage===1){assert.equal(jobProgress(s).total,0);for(let i=0;i<s.length;i++)assert.equal(dirtOpacity(s.initialSoil[i],s.initialSoil[i]),s.surfaceMask[i]);}
    else{assert.ok(jobProgress(s).total>0);assert.ok(!jobProgress(s).complete);}
  }
  assert.ok(coverage.some(c=>c===1));assert.ok(coverage.some(c=>c<.5));
});

test('contract quote matches the paid value, abandonment never pays, and payment is idempotent',()=>{
  const c=new CareerProgression(),job=commissionRug(createRugDefinition(17),1,2);
  const quote=quoteContract(job,1);c.beginContract(job);
  assert.equal(c.contract.value,quote.value);assert.equal(c.finish({complete:false}),null);
  c.beginContract(commissionRug(createRugDefinition(18),1,0));assert.equal(c.state.money,0);
  const value=c.contract.value;c.finish({complete:true});assert.equal(c.state.money,value);assert.equal(c.finish({complete:true}),null);
});

test('current wallpaper and gallery save cannot reveal dirty or merely damp work',async()=>{
  const s=new RugSimulation(20,20),job=s.definition;
  let notified=0;
  const wallpaper={busy:false,dialog:{open:false},scene:{job,restorationUI:{complete:false,careerUI:{notify(){notified++;}}}}};
  WallpaperUI.prototype.open.call(wallpaper,job);assert.equal(notified,1);
  await RestorationUI.prototype.savePhoto.call({complete:true,save:{disabled:false},scene:{simulation:s}});
  for(const field of ['drySoil','embeddedSoil','protectedSoil'])s[field].fill(0);s.wetness.fill(.22);
  await RestorationUI.prototype.savePhoto.call({complete:true,save:{disabled:false},scene:{simulation:s}});
  assert.ok(!jobProgress(s).complete);
});

test('photo record validation preserves legacy collection and excludes explicitly incomplete records',()=>{
  const legacy={image:'data:image/png;base64,test',definition:{seed:1}};
  assert.ok(isRestoredPhoto(legacy));assert.ok(isRestoredPhoto({...legacy,completion:100,restored:true}));
  assert.ok(!isRestoredPhoto({...legacy,completion:99}));assert.ok(!isRestoredPhoto({...legacy,restored:false}));
  assert.ok(!isRestoredPhoto({image:'https://example.com/image.png'}));
});

test('neutral comparison snapshot synchronizes only display fields and always restores x-ray',()=>{
  const source={water:new Float32Array([0])},water=new Float32Array([1]);let draws=0;
  const renderer={xray:true,redraw(){draws++;},canvas:{toDataURL:()=>{assert.equal(renderer.xray,false);return 'png';}},fluidVisual:{channels:['water'],source,water}};
  assert.equal(captureRug(renderer,true),'png');assert.equal(renderer.xray,true);assert.equal(water[0],0);assert.equal(source.water[0],0);assert.equal(draws,2);
  renderer.canvas.toDataURL=()=>{throw Error('quota');};assert.throws(()=>captureRug(renderer),/quota/);assert.equal(renderer.xray,true);
});

test('saved v2 wallpaper still renders the same resolution-independent legacy grammar',()=>{
  const commands=[],ctx=new Proxy({},{set(t,k,v){t[k]=v;return true;},get(t,k){return (...args)=>commands.push([k,...args]);}});
  const job={...createRugDefinition(11),patternVersion:2};paintPattern(ctx,600,400,job);
  assert.ok(commands.length>100);assert.ok(commands.some(c=>c[0]==='scale'));
});

test('dirt display reconstructs sub-cell transitions, invalidates neighbours and never changes physical soil',()=>{
  const original=globalThis.document;let uploads=0;
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){uploads++;}};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    const job={...createRugDefinition(2),shape:'rectangle'},s=new RugSimulation(8,8,job);
    for(let i=0;i<s.length;i++)if(i%8>3){s.drySoil[i]=0;s.embeddedSoil[i]=0;s.protectedSoil[i]=0;}
    const before=s.drySoil.slice(),dirt=new DirtSurface(s);dirt.threshold.fill(.3);dirt.draw({drawImage(){}},80,80);
    const data=dirt.pixels.data,w=dirt.canvas.width;
    assert.ok(Array.from({length:24},(_,y)=>data[(y*w+12)*4+3]).some(a=>a>0),'boundary samples neighbouring physical cells instead of a hard square');
    assert.deepEqual(s.drySoil,before);dirt.draw({drawImage(){}},80,80);assert.equal(uploads,1);
    s.drySoil[27]=0;dirt.draw({drawImage(){}},80,80);assert.equal(uploads,2);assert.equal(dirt.dirtyCells[28],1);
  }finally{globalThis.document=original;}
});

test('product applicator target remains at contact origin with bounded finite display geometry',()=>{
  const commands=[];let g;g=new Proxy({},{get:(_,key)=>(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));commands.push([key,...args]);return g;}});
  drawProductTarget(g,48,true);
  assert.ok(commands.some(c=>c[0]==='lineBetween'&&c[1]===-4&&c[2]===0&&c[3]===4&&c[4]===0));
  drawToolModel(g,'product',48,true,1234);assert.ok(commands.length<150);
});
