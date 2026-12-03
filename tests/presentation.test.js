import test from 'node:test';
import assert from 'node:assert/strict';
import { contactMaterial, ContactFeedback } from '../src/fx/ContactFeedback.js';
import { workshopZones } from '../src/fx/WorkshopSet.js';
import { toolSound, WorkshopAudio } from '../src/audio/WorkshopAudio.js';
import { RugSimulation, MOBILE_CHANNELS } from '../src/rug/RugSimulation.js';
import { FloorSimulation } from '../src/simulation/FloorSimulation.js';
import { GAME_CONFIG } from '../src/core/GameConfig.js';

test('contact material reads local contamination without changing any physical field',()=>{
  const s=new RugSimulation(40,30),i=s.index(20,15);
  s.water[i]=2;s.suspendedSoil[i]=1;s.foam[i]=.5;
  const before=MOBILE_CHANNELS.map(name=>s[name].slice());
  const m=contactMaterial(s,20,15);
  assert.ok(m.contact&&m.water>0&&m.dirt>0&&m.foam>0);
  assert.equal(contactMaterial(s,-20,-20).contact,false);
  for(let n=0;n<MOBILE_CHANNELS.length;n++)assert.deepEqual(s[MOBILE_CHANNELS[n]],before[n]);
});

test('contact effects keep a fixed pool under continuous dense foam and reset cleanly',()=>{
  const s=new RugSimulation(40,30);s.water.fill(4);s.foam.fill(8);
  const g=new Proxy({},{get:()=>()=>g});
  const scene={add:{graphics:()=>g},simulation:s,rugBounds:{width:400},scale:{width:800,height:600},
    input:{activePointer:{x:400,y:300}},controller:{down:true,enabled:true,activeTool:'hose',direction:{x:0,y:1},toGrid:()=>({x:20,y:15})}};
  const fx=new ContactFeedback(scene),pool=fx.particles;
  for(let n=0;n<600;n++)fx.update(1/60);
  assert.equal(fx.particles,pool);assert.equal(pool.length,GAME_CONFIG.tuning.contactParticleBudget);
  assert.ok(pool.some(p=>p.life>0));
  fx.reset();assert.ok(pool.every(p=>p.life===0));
  scene.controller.enabled=false;fx.update(1/60);assert.ok(pool.every(p=>p.life===0));
});

test('service props never overlap the rug, disappear in narrow layouts, and block floor flow',()=>{
  for(const width of [390,768,1280,1920])for(const height of [600,720,1080]){
    const rug={x:width*.24,y:140,width:width*.52,height:320,right:width*.76,bottom:460};
    const zones=workshopZones(width,height,rug);
    if(width<760)assert.equal(zones.length,0);
    for(const o of zones){assert.ok(o.x+o.width<rug.x);assert.ok(o.y+o.height<height-80);}
    const f=new FloorSimulation(160,90);
    f.configure(width,height,rug,{x:width-70,y:height-135},'rectangle',zones);
    for(const o of zones){
      const x=Math.floor((o.x+o.width/2)/width*f.width),y=Math.floor((o.y+o.height/2)/height*f.height);
      assert.equal(f.blocked[f.index(x,y)],1);
    }
  }
});

test('tool sounds differ, brush needs movement and squeegee needs liquid',()=>{
  const dry={water:0,wet:0,foam:0},wet={water:1,wet:1,foam:1};
  assert.equal(toolSound('brush',wet,0).gain,0);
  assert.equal(toolSound('squeegee',dry,1).gain,0);
  assert.ok(toolSound('squeegee',wet,1).gain>0);
  assert.ok(toolSound('vacuum',wet,1).gain>toolSound('vacuum',dry,1).gain);
  const frequencies=['hose','product','brush','squeegee','vacuum'].map(t=>toolSound(t,wet,1).frequency);
  assert.equal(new Set(frequencies).size,5);
  assert.ok(toolSound('hose',wet,1,true).frequency>toolSound('hose',wet,1,false).frequency);
  assert.ok(toolSound('brush',wet,1).bodyGain>toolSound('brush',dry,1).bodyGain);
});

test('tool audio follows the held pointer and silences on mute, blur or disabled controls',()=>{
  const original=globalThis.document;globalThis.document={hidden:false};
  try{
    const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
    const a=Object.create(WorkshopAudio.prototype);
    a.scene={scale:{width:100},input:{activePointer:{x:90}},drainPosition:{x:90}};
    a.context={state:'running',currentTime:1};a.focused=true;a.muted=false;
    for(const name of ['master','waterGain','motorGain','drainGain','bodyGain','roomGain'])a[name]={gain:param()};
    for(const name of ['filter','motor','drainFilter','bodyFilter'])a[name]={frequency:param()};
    a.toolPan={pan:param()};a.drainPan={pan:param()};
    let attacks=0;a.playAttack=()=>{attacks++;};
    const c={down:true,enabled:true,activeTool:'hose',pointer:{x:10}},m={contact:true,water:1,wet:1,foam:0};
    a.update(c,m,1,1);assert.ok(a.waterGain.gain.value>0&&a.master.gain.value>0);
    assert.ok(a.toolPan.pan.value<0&&a.drainPan.pan.value>0);
    a.update(c,m,1,1);assert.equal(attacks,1);
    a.toolPan=null;a.drainPan=null;
    a.update(c,m,1,1);assert.ok(a.waterGain.gain.value>0);
    a.focused=false;a.update(c,m,1,1);assert.equal(a.master.gain.value,0);
    a.focused=true;a.muted=true;a.update(c,m,1,1);assert.equal(a.master.gain.value,0);
    a.muted=false;c.enabled=false;a.update(c,m,1,0);assert.equal(a.waterGain.gain.value,0);
  }finally{globalThis.document=original;}
});
