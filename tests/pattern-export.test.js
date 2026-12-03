import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRugDefinition, createNewRug, PATTERNS, proceduralPalette } from '../src/rug/RugDefinition.js';
import { paintPattern } from '../src/rug/PatternPainter.js';
import { drawWovenSignature } from '../src/rug/TextilePatternV4.js';
import { insideRug } from '../src/rug/RugShape.js';
import { WALLPAPER_SIZES, wallpaperLayout, renderWallpaper, encodeWallpaper } from '../src/rug/WallpaperExport.js';
import { finishTextile } from '../src/rug/TextileSurface.js';

function recorder(){
  const commands=[];
  const ctx=new Proxy({}, {
    set(target,key,value){commands.push([key,value]);target[key]=value;return true;},
    get(target,key){
      if(key==='getImageData')return (_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(180)});
      if(key==='createRadialGradient')return ()=>({addColorStop(){}});
      return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),key+' received a nonfinite value');commands.push([key,...args]);};
    },
  });return {ctx,commands};
}

test('twelve families and seeded parameters vary, repeat exactly, and use rich generated palettes',()=>{
  const jobs=Array.from({length:600},(_,i)=>createRugDefinition(i));
  assert.equal(new Set(jobs.map(j=>j.patternType)).size,12);
  assert.ok(new Set(jobs.map(j=>JSON.stringify(j.palette))).size>590);
  assert.ok(new Set(jobs.map(j=>JSON.stringify(j.design))).size>590);
  for(const j of jobs){assert.deepEqual(createRugDefinition(j.seed),j);assert.equal(j.patternVersion,3);assert.equal(j.palette.length,8);assert.ok(j.palette.every(c=>/^#[a-f0-9]{6}$/.test(c)));}
  assert.deepEqual(proceduralPalette(7),proceduralPalette(7));
});

test('new jobs avoid the last three families and recent seeds, preserving shape variation',()=>{
  const history=[];let previous;
  for(let n=0;n<170;n++){
    const next=createNewRug(previous,history);
    assert.ok(!history.some(j=>j.seed===next.seed));
    assert.ok(!history.slice(-3).some(j=>j.patternType===next.patternType));
    if(previous)assert.notEqual(next.shape,previous.shape);
    history.push(next);previous=next;
  }
});

test('all pattern grammars draw deterministic distinct finite geometry without mutating definitions',()=>{
  const signatures=new Set();
  for(const patternType of PATTERNS){
    const job={...createRugDefinition(451),patternType},before=structuredClone(job);
    const a=recorder(),b=recorder();paintPattern(a.ctx,640,360,job);paintPattern(b.ctx,640,360,job);
    assert.deepEqual(a.commands,b.commands);assert.deepEqual(job,before);
    signatures.add(createHash('sha256').update(JSON.stringify(a.commands)).digest('hex'));
  }
  assert.equal(signatures.size,12);
});

test('saved legacy definitions still use their old four-family painter',()=>{
  for(const patternType of ['medallions','garden','mosaic','kilim']){
    const job={...createRugDefinition(15),patternType};delete job.patternVersion;delete job.design;
    const r=recorder();paintPattern(r.ctx,760,480,job);
    assert.deepEqual(r.commands.find(c=>c[0]==='scale'),['scale',1,1]);
    assert.ok(r.commands.length>100);
  }
});

test('v4 builds twelve distinct fields and adds detail at higher ranks without mutating the job',()=>{
  const distinct = new Set();
  for (const patternType of PATTERNS) {
    const job = { ...createRugDefinition(451), patternType, patternVersion: 4, designTier: 6 };
    const before = structuredClone(job);
    const simple = recorder(), ornate = recorder(), replay = recorder();
    paintPattern(simple.ctx, 640, 360, { ...job, designTier: 1 });
    paintPattern(ornate.ctx, 640, 360, job);
    paintPattern(replay.ctx, 640, 360, job);
    assert.ok(ornate.commands.length > simple.commands.length, patternType + ' should become more intricate');
    assert.deepEqual(ornate.commands, replay.commands);
    assert.deepEqual(job, before);
    distinct.add(createHash('sha256').update(JSON.stringify(ornate.commands)).digest('hex'));
  }
  assert.equal(distinct.size, PATTERNS.length);
});

test('every seed bit independently changes the shape of one woven stitch',()=>{
  const palette = createRugDefinition(451).palette;
  const stitches = seed => {
    const { ctx, commands } = recorder();
    drawWovenSignature(ctx, 500, 820, palette, seed);
    return commands.filter(([name]) => name === 'ellipse');
  };
  const zero = stitches(0);
  assert.equal(zero.length, 32);
  for (let bit = 0; bit < 32; bit++) {
    const changed = stitches(1 << bit);
    assert.notDeepEqual(changed[bit], zero[bit]);
    assert.deepEqual(changed.filter((_, i) => i !== bit), zero.filter((_, i) => i !== bit));
  }
});

test('the woven signature stays inside the inset field on all six rug shapes',()=>{
  for (const [shape, aspect] of [['rectangle',1.45], ['round',1], ['oval',1.65], ['runner',2.4], ['square',1], ['octagon',1]]) {
    const w = aspect * 1000;
    const inset = 98;
    for (const x of [w / 2 - 156, w / 2 + 156]) {
      for (const y of [820 - 33, 820 + 33]) {
        assert.ok(insideRug((x - inset) / (w - 2 * inset), (y - inset) / (1000 - 2 * inset), shape), shape);
      }
    }
  }
});

test('wallpaper presets are exact 16:9 and preserve rug aspect in fill and full-rug modes',()=>{
  assert.deepEqual(Object.values(WALLPAPER_SIZES).map(s=>[s.width,s.height]),[[1920,1080],[2560,1440],[3840,2160]]);
  for(const aspect of [1,1.45,1.65,2.4])for(const dimensions of Object.values(WALLPAPER_SIZES)){
    const job={width:aspect*120,height:120};
    const fill=wallpaperLayout(job,dimensions.width,dimensions.height,'pattern');
    const fit=wallpaperLayout(job,dimensions.width,dimensions.height,'rug');
    assert.ok(fill.width>=dimensions.width-.001&&fill.height>=dimensions.height-.001);
    assert.ok(fit.x>0&&fit.y>0&&fit.width<dimensions.width&&fit.height<dimensions.height);
    assert.ok(Math.abs(fit.width/fit.height-aspect)<1e-10);
  }
});

test('export paints native geometry, does not read a screenshot, and frees failed encoding buffers',async()=>{
  const job=createRugDefinition(48),before=structuredClone(job),r=recorder();
  const canvas={getContext:()=>r.ctx,toBlob:callback=>callback(null)};
  renderWallpaper(job,{width:640,height:360,mode:'rug',texture:false},()=>canvas);
  assert.equal(canvas.width,640);assert.equal(canvas.height,360);
  assert.ok(r.commands.some(c=>c[0]==='clip'));assert.ok(!r.commands.some(c=>c[0]==='drawImage'));
  await assert.rejects(encodeWallpaper(job,'1080p','pattern',{factory:()=>canvas}),/PNG/);
  assert.equal(canvas.width,1);assert.equal(canvas.height,1);assert.deepEqual(job,before);
  assert.throws(()=>renderWallpaper(job,{width:8000,height:8000}),/Resolução/);
  await assert.rejects(encodeWallpaper(job,'8k','rug'),/Resolução/);
});

test('textile finish is deterministic and preserves alpha',()=>{
  const run=()=>{let image;finishTextile({getImageData:()=>({data:new Uint8ClampedArray(20*20*4).fill(180)}),putImageData:p=>{image=p.data;}},20,20,27);return image;};
  const a=run();assert.deepEqual(a,run());for(let i=3;i<a.length;i+=4)assert.equal(a[i],180);
});
