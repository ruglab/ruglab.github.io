import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';
import { createRugDefinition } from '../src/rug/RugDefinition.js';
import { jobProgress } from '../src/rug/JobProgress.js';
import { inspectionColor } from '../src/rug/RugInspection.js';
import { crustCoverage } from '../src/rug/DirtSurface.js';

test('seeded jobs cover six shapes and multiple sizes',()=>{
  const jobs=Array.from({length:100},(_,i)=>createRugDefinition(i));
  assert.equal(new Set(jobs.map(j=>j.shape)).size,6);
  assert.ok(new Set(jobs.map(j=>j.width)).size>=4);
  assert.ok(new Set(jobs.map(j=>j.size.toFixed(2))).size>10);
});
test('curved rug excludes corners from dirt, application, and completion',()=>{
  const s=new RugSimulation(40,40,{...createRugDefinition(1),shape:'round'});
  assert.equal(s.surfaceMask[0],0); assert.equal(s.initialSoil[0],0);
  s.apply('hose',0,0,2,{x:1,y:0},.1);
  assert.equal(s.water[0],0);
  assert.equal(jobProgress(s).total,0);
  s.drySoil.fill(0);s.embeddedSoil.fill(0);
  assert.equal(jobProgress(s).complete,true);
});
test('runoff crosses curved boundary conservatively and floor follows same outline',()=>{
  const s=new RugSimulation(40,40,{...createRugDefinition(1),shape:'round'});
  const i=s.index(6,6);
  assert.equal(s.surfaceMask[i],1);
  for(const name of MOBILE_CHANNELS)s[name][i]=1;
  s.beginTransport();s.transfer(i,5,5,.5);s.endTransport();
  for(const name of MOBILE_CHANNELS)assert.ok(Math.abs(s[name].reduce((a,b)=>a+b,0)+s.runoff[name]-1)<1e-6);
  assert.ok(s.runoff.water>.4);
  const f=new FloorSimulation(80,60);
  f.configure(800,600,{x:200,y:100,width:400,height:400,right:600,bottom:500},{x:710,y:480},'round');
  assert.equal(f.blocked[f.index(21,11)],0);
  assert.equal(f.blocked[f.index(40,30)],1);
});
test('crust erodes in distinct fragments, initially opaque and finally absent',()=>{
  assert.equal(crustCoverage(1,.99),1);assert.equal(crustCoverage(0,.01),0);
  assert.equal(crustCoverage(.5,.2),1);assert.equal(crustCoverage(.5,.8),0);
});
test('x-ray distinguishes deep stain, dirt, soap, moisture and clean without mutations',()=>{
  const s=new RugSimulation(10,10),i=55;
  s.initialSoil[i]=1;s.protectedSoil[i]=.2;
  assert.deepEqual(inspectionColor(s,i),[255,54,73]);
  s.protectedSoil[i]=0;
  assert.deepEqual(inspectionColor(s,i),[255,183,41]);
  s.drySoil[i]=s.embeddedSoil[i]=0;s.soap[i]=.1;
  assert.deepEqual(inspectionColor(s,i),[203,114,255]);
  s.soap[i]=0;s.wetness[i]=.22;
  assert.deepEqual(inspectionColor(s,i),[55,170,249]);
  assert.equal(s.wetness[i],Math.fround(.22));
  s.wetness[i]=0;assert.deepEqual(inspectionColor(s,i),[22,62,53]);
});
