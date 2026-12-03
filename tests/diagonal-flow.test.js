import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';

const sum = field => field.reduce((total,value)=>total+value,0);

test('two-axis jet momentum moves contaminated water diagonally without losing mass',()=>{
  const s=new RugSimulation(21,21),i=s.index(10,10),diagonal=s.index(11,11);
  s.drySoil.fill(0);s.embeddedSoil.fill(0);s.protectedSoil.fill(0);
  s.water[i]=1;s.soap[i]=.2;s.suspendedSoil[i]=.4;
  s.velocityX[i]=3;s.velocityY[i]=3;
  s.step(1/60);
  assert.ok(s.water[diagonal]>0);
  assert.ok(s.soap[diagonal]>0);
  assert.ok(s.suspendedSoil[diagonal]>0);
  assert.ok(Math.abs(sum(s.water)+s.absorbedWater+s.runoff.water-1)<1e-5);
  assert.ok(Math.abs(sum(s.soap)+s.runoff.soap-.2)<1e-5);
  assert.ok(Math.abs(sum(s.suspendedSoil)+sum(s.foamDirt)+s.runoff.suspendedSoil+s.runoff.foamDirt-.4)<1e-5);
});

test('floor pressure sends water around obstacles through open diagonal cells',()=>{
  const floor=new FloorSimulation(32,24);
  floor.configure(320,240,{x:10,y:90,width:60,height:30,right:70,bottom:120},{x:290,y:140},'rectangle');
  const i=floor.index(15,12),diagonal=floor.index(16,13);
  floor.water[i]=1;floor.suspendedSoil[i]=.3;
  floor.velocityX[i]=3;floor.velocityY[i]=3;
  floor.step(1/60);
  assert.equal(floor.blocked[diagonal],0);
  assert.ok(floor.water[diagonal]>0);
  assert.ok(floor.suspendedSoil[diagonal]>0);
  assert.ok(Math.abs(sum(floor.water)+floor.drained.water-1)<1e-5);
});
