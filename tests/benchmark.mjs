import { performance } from 'node:perf_hooks';
import { RugSimulation } from '../src/rug/RugSimulation.js';
import { FluidSurfaceDetails } from '../src/fx/FluidSurfaceDetails.js';
const s=new RugSimulation(288,120);
for(const name of ['water','foam','soap','suspendedSoil']) s[name].fill(name==='foam'?2:.4);
const time=performance.now();
for(let n=0;n<90;n++)s.update(1/60);
const physics=performance.now()-time;
const start=performance.now();
for(let n=0;n<300;n++)s.apply('hose',20+n%230,60,14,{x:1,y:0},1/600);
const gesture=performance.now()-start;
let calls=0;
const ctx={beginPath(){calls++},arc(){calls++},fill(){calls++},stroke(){calls++},moveTo(){calls++},lineTo(){calls++},drawImage(){calls++}};
const detail=new FluidSurfaceDetails(s);
// Dummy atlas lets the Node benchmark count the optimized sprite path without a DOM.
detail.atlas=Array.from({length:16},()=>({}));
detail.sedimentAtlas=Array.from({length:8},()=>({}));
detail.draw(ctx,s,4,1/30);
console.log(JSON.stringify({physics90StepsMs:+physics.toFixed(1),gesture300SamplesMs:+gesture.toFixed(1),detailSites:detail.sites.length,detailCanvasCalls:calls}));
