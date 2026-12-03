import test from 'node:test';
import assert from 'node:assert/strict';
import { CareerProgression, CAREER_KEY, equipmentProfile, careerLevel, XP_STEPS } from '../src/career/CareerProgression.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { jobProgress } from '../src/rug/JobProgress.js';
import { inspectionMatches, inspectionSummary } from '../src/rug/RugInspection.js';
import { cueAllowed, REWARD_CUES } from '../src/audio/WorkshopAudio.js';
const job={width:190,height:120,seed:1};
const done={complete:true,total:100};
function storage(){const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};}

test('completion pays exactly once, levels up and survives a fresh load',()=>{
  const disk=storage(),c=new CareerProgression(disk);c.beginContract(job);
  assert.equal(c.finish({total:99,complete:false}),null);
  const reward=c.finish(done);assert.equal(reward.money,280);assert.equal(reward.xp,100);assert.equal(reward.level,2);
  assert.equal(c.finish(done),null);assert.equal(c.state.jobs,1);
  const reloaded=new CareerProgression(disk);assert.equal(reloaded.state.money,280);assert.equal(reloaded.level,2);
  reloaded.beginContract(job);assert.equal(reloaded.contract.id,2);assert.equal(reloaded.state.money,280);
});
test('pending money uses high-water progress and abandoning earns nothing',()=>{
  const c=new CareerProgression(storage());c.beginContract(job);
  assert.equal(c.observe({total:50}),140);assert.equal(c.observe({total:20}),140);
  for(let n=0;n<20;n++){c.observe({total:90});c.observe({total:10});}
  assert.equal(c.state.money,0);assert.equal(c.state.xp,0);
  c.beginContract({...job,seed:2});assert.equal(c.contract.high,0);assert.equal(c.state.money,0);
});
test('purchase enforces funds and unlocks, persists levels, never charges a failed purchase',()=>{
  const disk=storage(),c=new CareerProgression(disk);c.beginContract(job);
  assert.equal(c.purchase('hose'),false);c.finish(done);
  assert.equal(c.purchase('scanner'),false);assert.equal(c.state.money,280);
  assert.equal(c.purchase('vacuum'),true);assert.equal(c.state.money,40);
  assert.equal(c.purchase('vacuum'),false);assert.equal(c.purchase('unknown'),false);
  const loaded=new CareerProgression(disk);assert.equal(loaded.state.upgrades.vacuum,1);assert.equal(loaded.state.money,40);
});
test('corrupt and unsupported saves recover safely and blocked storage keeps gameplay alive',()=>{
  const disk=storage();disk.setItem(CAREER_KEY,'{broken');assert.equal(new CareerProgression(disk).state.money,0);
  disk.setItem(CAREER_KEY,JSON.stringify({version:1,money:-4,xp:'100',jobs:Infinity,upgrades:{vacuum:999,product:-1}}));
  const c=new CareerProgression(disk);assert.equal(c.state.money,0);assert.equal(c.level,1);assert.equal(c.state.upgrades.vacuum,2);assert.equal(c.state.upgrades.product,0);
  const offline=new CareerProgression({getItem(){throw Error();},setItem(){throw Error();}});offline.beginContract(job);offline.finish(done);
  assert.equal(offline.state.money,280);assert.equal(offline.persistent,false);
});
test('wet clean rug cannot pay until actual drying satisfies existing cell completion',()=>{
  const c=new CareerProgression(storage());c.beginContract(job);const s=new RugSimulation(30,20);
  for(const name of ['drySoil','embeddedSoil','protectedSoil'])s[name].fill(0);
  s.wetness.fill(.22);assert.equal(c.finish(jobProgress(s)),null);
  s.apply('vacuum',15,10,50,{x:0,y:0},1);assert.equal(jobProgress(s).complete,true);
  assert.ok(c.finish(jobProgress(s)));assert.equal(c.finish(jobProgress(s)),null);
});
test('career unlock thresholds and higher value contracts create attainable reinvestment',()=>{
  assert.deepEqual(XP_STEPS.map(careerLevel),[1,2,3,4,5,6]);
  const c=new CareerProgression(storage());let first;
  for(let n=0;n<6;n++){c.beginContract(job);if(!n)first=c.contract.value;c.finish(done);}
  assert.ok(c.contract.value>first);assert.ok(c.state.money>=900);assert.ok(c.level>=4);
  assert.equal(c.purchase('product'),true);assert.equal(c.purchase('product'),true);assert.equal(c.purchase('product'),false);
});
test('equipment changes real extraction and product activation without bypassing stains',()=>{
  const base=new RugSimulation(30,20),upgraded=new RugSimulation(30,20);
  upgraded.equipmentTuning=equipmentProfile({vacuum:2,product:2}).tuning;
  for(const s of [base,upgraded]){s.water.fill(1);s.wetness.fill(.8);s.apply('vacuum',15,10,8,{x:0,y:0},.02);}
  const i=base.index(15,10);assert.ok(upgraded.water[i]<base.water[i]);assert.ok(upgraded.wetness[i]<base.wetness[i]);
  assert.equal(upgraded.embeddedSoil[i],base.embeddedSoil[i]);
  for(const s of [base,upgraded]){s.soap.fill(.2);s.wetness.fill(.6);s.water.fill(.1);s.update(.2);}
  assert.ok(upgraded.activity[i]>base.activity[i]);assert.ok(upgraded.foam[i]>base.foam[i]);
  assert.ok(equipmentProfile({squeegee:2}).radius.squeegee>1);
});
test('x-ray filters reveal water beneath dirt and hotspot stays on real contaminated cells',()=>{
  const s=new RugSimulation(30,20);s.water.fill(.4);
  assert.equal(inspectionMatches(s,s.index(15,10),'wet'),true);
  assert.equal(inspectionMatches(s,s.index(15,10),'dirt'),true);
  const before=s.water.slice(),summary=inspectionSummary(s,'wet');assert.equal(summary.percent,100);
  assert.ok(summary.hotspot.x>=0&&summary.hotspot.x<s.width);assert.deepEqual(s.water,before);
  for(const name of ['drySoil','embeddedSoil','protectedSoil','water'])s[name].fill(0);
  assert.equal(inspectionSummary(s).percent,0);assert.equal(inspectionSummary(s).hotspot,null);
});
test('reward audio is bounded, sparse, and silenced when muted or backgrounded',()=>{
  const state={muted:false,focused:true,hidden:false,running:true,last:2,now:2.5};
  assert.equal(cueAllowed(state,'progress'),false);assert.equal(cueAllowed({...state,now:4},'progress'),true);
  for(const flags of [{muted:true},{focused:false},{hidden:true},{running:false}])assert.equal(cueAllowed({...state,now:10,...flags},'level'),false);
  assert.equal(cueAllowed({...state,now:10},'invalid'),false);
  assert.ok(Object.values(REWARD_CUES).every(c=>c.notes.length<=4&&c.gap>=.45));
});
