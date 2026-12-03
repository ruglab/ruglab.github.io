import test from 'node:test';
import assert from 'node:assert/strict';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
import { toolContext } from '../src/tools/ToolCatalog.js';
const sum=a=>a.reduce((x,y)=>x+y,0);
const soil=s=>sum(s.drySoil)+sum(s.embeddedSoil)+sum(s.suspendedSoil)+sum(s.foamDirt)+s.runoff.suspendedSoil+s.runoff.foamDirt;

test('a transported parcel carries momentum into cells outside the tool footprint',()=>{
  const s=new RugSimulation(30,20),i=s.index(10,10),j=s.index(11,10);
  s.water[i]=2;s.suspendedSoil[i]=.8;s.velocityX[i]=6;
  s.beginTransport(true);s.transfer(i,11,10,.4);s.endTransport();
  assert.ok(s.velocityX[j]>5.9);assert.ok(s.suspendedSoil[j]>.3);
  assert.ok(Math.abs(s.water[i]*s.velocityX[i]+s.water[j]*s.velocityX[j]-12)<1e-5);
  s.step(1/60);assert.ok(s.water[s.index(12,10)]>0);
  assert.ok(s.suspendedSoil[s.index(12,10)]>0);
});

test('flow lifts downstream grains while preserving total soil and untreated deep stains',()=>{
  const s=new RugSimulation(40,24),before=soil(s),protectedBefore=s.protectedSoil.slice();
  for(let y=9;y<15;y++)for(let x=8;x<22;x++){const i=s.index(x,y);s.water[i]=.8;s.velocityX[i]=5;}
  const target=s.index(21,12),looseBefore=s.drySoil[target];
  for(let n=0;n<24;n++)s.step(1/60);
  assert.ok(s.drySoil[target]<looseBefore*.9);
  assert.ok(sum(s.suspendedSoil)>1);
  assert.deepEqual(s.protectedSoil,protectedBefore);
  assert.ok(Math.abs(soil(s)-before)<.001);
});

test('dry brush loosens but cannot delete dirt or create foam, wet brush transports mixture',()=>{
  const dry=new RugSimulation(32,24),wet=new RugSimulation(32,24),p=dry.index(16,12);
  wet.water.fill(.2);wet.wetness.fill(.5);wet.soap.fill(.12);wet.activity.fill(1);
  const dryBefore=soil(dry),wetBefore=soil(wet),loose=dry.drySoil[p];
  dry.apply('brush',16,12,6,{x:2,y:0},.1);wet.apply('brush',16,12,6,{x:2,y:0},.1);
  assert.ok(dry.drySoil[p]<loose);assert.equal(sum(dry.foam),0);
  assert.ok(sum(wet.foam)>0);assert.ok(wet.drySoil[p]<dry.drySoil[p]);
  assert.ok(Math.abs(soil(dry)-dryBefore)<.001&&Math.abs(soil(wet)-wetBefore)<.001);
  const a=new RugSimulation(32,24),i=a.index(16,12);a.water[i]=1;a.foam[i]=1;a.soap[i]=.3;a.suspendedSoil[i]=.5;
  const before=MOBILE_CHANNELS.map(name=>sum(a[name]));a.applyBrushTransport(16,12,6,{x:3,y:0});
  assert.ok(a.foam[a.index(17,12)]>0);
  MOBILE_CHANNELS.forEach((name,n)=>assert.ok(Math.abs(sum(a[name])+a.runoff[name]-before[n])<1e-5));
});

test('detergent requires moisture, water without detergent cannot foam, flooding dilutes',()=>{
  const s=new RugSimulation(12,12),i=s.index(6,6);s.soap[i]=.1;
  for(let n=0;n<60;n++)s.reactProduct(i,1/60);
  assert.equal(s.foam[i],0);
  s.wetness[i]=.7;for(let n=0;n<60;n++)s.reactProduct(i,1/60);const damp=s.foam[i];assert.ok(damp>.03); // product alone: thin froth (volume comes from the rotary)
  s.foam[i]=0;s.water[i]=10;for(let n=0;n<60;n++)s.reactProduct(i,1/60);assert.ok(s.foam[i]<damp*.1);
  s.soap[i]=0;s.foam[i]=0;s.apply('brush',6,6,3,{x:2,y:0},.2);assert.equal(sum(s.foam),0);
});

test('dirty residue crosses runoff boundary even with no water or foam remaining',()=>{
  const s=new RugSimulation(10,10),i=s.index(9,5);s.suspendedSoil[i]=.002;s.soap[i]=.001;
  s.beginTransport(true);s.transfer(i,10,5,1);s.endTransport();
  const events=s.consumeRunoffEvents();assert.equal(events.length,1);
  assert.ok(Math.abs(events[0].suspendedSoil-.002)<1e-8);assert.equal(s.consumeRunoffEvents().length,0);
});

test('HUD advice describes actual dry, damp, flooded and chemical contact states',()=>{
  const dry={contact:true,water:0,wet:0,foam:0,soap:0,stain:0};
  assert.equal(toolContext('brush',dry).state,'SECO');assert.match(toolContext('brush',dry).advice,/não cria espuma/);
  assert.match(toolContext('brush',{...dry,water:.2}).advice,/Só água/);
  assert.match(toolContext('brush',{...dry,water:.2,soap:.1}).advice,/aera/);
  assert.equal(toolContext('product',{...dry,water:2}).state,'ENCHARCADO');
  assert.match(toolContext('hose',{...dry,stain:.3}).advice,/produto/);
  assert.match(toolContext('squeegee',dry).advice,/aspiração/);
});
