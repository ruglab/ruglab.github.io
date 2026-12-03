// Separable 5-tap smoothing of display pixels only. Premultiplied colors avoid
// muddy borders between transparent clean areas and diagnostic highlights.
const WEIGHTS=[1,4,6,4,1];
export function smoothInspectionOverlay(pixels,width,height,scratch) {
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const p=(y*width+x)*4;let a=0,r=0,g=0,b=0;
    for(let k=-2;k<=2;k++){
      const q=(y*width+Math.max(0,Math.min(width-1,x+k)))*4,w=WEIGHTS[k+2]/16,alpha=pixels[q+3]*w;
      a+=alpha;r+=pixels[q]*alpha;g+=pixels[q+1]*alpha;b+=pixels[q+2]*alpha;
    }
    scratch[p]=r;scratch[p+1]=g;scratch[p+2]=b;scratch[p+3]=a;
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const p=(y*width+x)*4;let a=0,r=0,g=0,b=0;
    for(let k=-2;k<=2;k++){
      const q=(Math.max(0,Math.min(height-1,y+k))*width+x)*4,w=WEIGHTS[k+2]/16;
      a+=scratch[q+3]*w;r+=scratch[q]*w;g+=scratch[q+1]*w;b+=scratch[q+2]*w;
    }
    pixels[p]=a?r/a:0;pixels[p+1]=a?g/a:0;pixels[p+2]=a?b/a:0;pixels[p+3]=a;
  }
}
