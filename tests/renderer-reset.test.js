import test from 'node:test';
import assert from 'node:assert/strict';
import { RugRenderer } from '../src/rug/RugRenderer.js';
import { RugSimulation } from '../src/rug/RugSimulation.js';

test('changing job dimensions rebuilds dirt material and refreshes image frame',()=>{
  const previousDocument=globalThis.document;
  const context={fillRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})};
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
  try {
    const renderer=Object.create(RugRenderer.prototype);
    renderer.scale=4;renderer.canvas={width:160,height:120};renderer.base={};renderer.layer={};renderer.edgeMask={};
    renderer.layerContext=context;
    let frame;
    renderer.image={setFrame:value=>{frame=value;}};
    renderer.scene={textures:{get:()=>({setSize:(w,h)=>{renderer.canvas.width=w;renderer.canvas.height=h;}})}};
    renderer.createPattern=()=>{};renderer.createEdgeMask=()=>{};renderer.redraw=()=>{};
    renderer.dirtSurface={s:new RugSimulation(40,30)};
    const next=new RugSimulation(20,20);
    renderer.setSimulation(next);
    assert.equal(renderer.dirtSurface.s,next);
    assert.equal(renderer.dirtSurface.canvas.width,60);
    assert.equal(renderer.canvas.width,80);
    assert.equal(renderer.layer.width,20);
    assert.equal(renderer.edgeMask.width,80);
    assert.equal(renderer.imageData.data.length,20*20*4);
    assert.equal(frame,'__BASE');
  } finally { globalThis.document=previousDocument; }
});
