import test from 'node:test';
import assert from 'node:assert/strict';
import { smoothInspectionOverlay } from '../src/rug/InspectionOverlay.js';

test('inspection overlay softens display edges with premultiplied color and bounded alpha',()=>{
  const pixels=new Uint8ClampedArray(9*9*4),scratch=new Float32Array(pixels.length),p=(4*9+4)*4;
  pixels.set([255,54,73,98],p);smoothInspectionOverlay(pixels,9,9,scratch);
  assert.ok(pixels[p+3]>0&&pixels[p+3]<98);
  assert.ok(pixels[p+4+3]>0);assert.equal(pixels[p+4],255);
  assert.ok(Array.from(pixels).every(Number.isFinite));assert.equal(pixels[3],0);
});
test('uniform diagnostic field retains the reduced opacity and reuses scratch storage',()=>{
  const pixels=new Uint8ClampedArray(5*3*4),scratch=new Float32Array(pixels.length);
  for(let p=0;p<pixels.length;p+=4)pixels.set([55,170,249,98],p);
  const before=pixels.slice();smoothInspectionOverlay(pixels,5,3,scratch);assert.deepEqual(pixels,before);
});
