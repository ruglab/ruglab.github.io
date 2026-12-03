import { SOIL_COLORS } from './ArrivalContamination.js';
const hash = (x,y) => { const v = Math.sin(x*127.1+y*311.7)*43758.5453; return v-Math.floor(v); };
export function crustCoverage(ratio, threshold) {
  if (ratio >= 0.999) return 1;
  if (ratio <= 0.001) return 0;
  return Math.max(0, Math.min(1, (ratio - threshold) * 22 + 0.5));
}

export class DirtSurface {
  constructor(simulation) {
    this.s = simulation;
    this.canvas = document.createElement('canvas');
    this.canvas.width = simulation.width * 3; this.canvas.height = simulation.height * 3;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.pixels = this.ctx.createImageData(this.canvas.width, this.canvas.height);
    const length = this.canvas.width * this.canvas.height;
    this.threshold = new Float32Array(length); this.shade = new Float32Array(length);
    this.granules = new Float32Array(length);
    this.indices = new Int32Array(length);
    this.lastRatio = new Float32Array(simulation.length).fill(NaN);
    this.lastWet = new Float32Array(simulation.length);
    this.lastStain = new Float32Array(simulation.length);
    this.lastBlood = new Float32Array(simulation.length); this.lastSet = new Float32Array(simulation.length);
    this.dirtyCells=new Uint8Array(simulation.length);
    // Sample coordinates are cached. Only display reconstruction uses these;
    // the physical dirt amounts and their conservation ledger are untouched.
    this.sampleX=new Int32Array(this.canvas.width*2);this.weightX=new Float32Array(this.canvas.width);
    this.sampleY=new Int32Array(this.canvas.height*2);this.weightY=new Float32Array(this.canvas.height);
    for(let x=0;x<this.canvas.width;x++){const u=(x+.5)/3-.5,left=Math.floor(u);this.sampleX[x*2]=Math.max(0,Math.min(simulation.width-1,left));this.sampleX[x*2+1]=Math.max(0,Math.min(simulation.width-1,left+1));this.weightX[x]=u-left;}
    for(let y=0;y<this.canvas.height;y++){const v=(y+.5)/3-.5,top=Math.floor(v);this.sampleY[y*2]=Math.max(0,Math.min(simulation.height-1,top))*simulation.width;this.sampleY[y*2+1]=Math.max(0,Math.min(simulation.height-1,top+1))*simulation.width;this.weightY[y]=v-top;}
    this.tints=new Uint8Array(length*3);
    const phase = simulation.definition.dirtSeed % 971;
    const cellSize=9, columns=Math.ceil(this.canvas.width/cellSize)+2;
    const rows=Math.ceil(this.canvas.height/cellSize)+2;
    const sites=Array.from({length:columns*rows},(_,i)=>{
      const x=i%columns-1,y=Math.floor(i/columns)-1;
      return {x:(x+.12+hash(x+phase,y)*.76)*cellSize,y:(y+.12+hash(x,y+phase)*.76)*cellSize,value:hash(x+phase*2,y+11)};
    });
    for (let y=0;y<this.canvas.height;y++) for (let x=0;x<this.canvas.width;x++) {
      const i=y*this.canvas.width+x, fine=hash(x+phase,y);
      let near=Infinity,second=Infinity,clod=.5,relief=0;
      const gx=Math.floor(x/cellSize)+1,gy=Math.floor(y/cellSize)+1;
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
        const site=sites[(gy+oy)*columns+gx+ox];
        if(!site)continue;
        const d=(x-site.x)**2+(y-site.y)**2;
        if(d<near){second=near;near=d;clod=site.value;relief=(site.x-x+site.y-y)/cellSize;}else if(d<second)second=d;
      }
      const patch=.5+Math.sin(x*.031+Math.sin(y*.047)*2+phase)*.25+Math.cos(y*.027+x*.019)*.25;
      this.threshold[i] = 0.03 + fine*0.20 + clod*0.34 + patch*0.37;
      // Granular earth, compacted clods, mineral flecks and narrow fissures.
      const edge = Math.sqrt(second)-Math.sqrt(near);
      const crack = edge<.15+fine*.22 && patch>.28;
      // Directional clod faces and dusty grains: irregular hard matter, not a soft brush.
      const silt = hash(Math.floor(x/3)+phase,Math.floor(y/3));
      const hair = Math.abs(Math.sin(x*.29+y*.052+Math.sin(y*.055)*1.8))<.045 && silt>.66;
      this.shade[i] = 51 + patch*38 + clod*12 + fine*24 + relief*5
        - (crack ? 23 : edge<.7 ? -5 : 0) + (fine > .96 ? 22 : 0) - (hair?24:0);
      this.granules[i]=fine;
      this.indices[i] = simulation.index(Math.floor(x/3),Math.floor(y/3));
      const x0=this.sampleX[x*2],x1=this.sampleX[x*2+1],y0=this.sampleY[y*2],y1=this.sampleY[y*2+1],wx=this.weightX[x],wy=this.weightY[y];
      const a=SOIL_COLORS[simulation.soilMaterial?.[y0+x0]??0],b=SOIL_COLORS[simulation.soilMaterial?.[y0+x1]??0],c=SOIL_COLORS[simulation.soilMaterial?.[y1+x0]??0],d=SOIL_COLORS[simulation.soilMaterial?.[y1+x1]??0];
      for(let k=0;k<3;k++)this.tints[i*3+k]=((a[k]*(1-wx)+b[k]*wx)*(1-wy)+(c[k]*(1-wx)+d[k]*wx)*wy);
    }
  }
  // Refresh changed crust texels; returns true when the crust image changed.
  refresh() {
    const s=this.s, data=this.pixels.data;
    let dirty=false;
    this.dirtyCells.fill(0);
    for (let i=0;i<s.length;i++) {
      const ratio=(s.drySoil[i]+s.embeddedSoil[i])/Math.max(.001,s.initialSoil[i]);
      const wet=Math.min(1,s.wetness[i]+s.water[i]*.6);
      const stain=s.protectedSoil[i]/Math.max(.001,s.initialSoil[i]);
      const blood=s.bloodFresh?s.bloodFresh[i]+s.bloodSet[i]:0, set=s.bloodSet?s.bloodSet[i]/Math.max(1e-4,blood):0;
      if (Math.abs(ratio-this.lastRatio[i])<.0001 && Math.abs(wet-this.lastWet[i])<.02 && Math.abs(stain-this.lastStain[i])<.0001 && Math.abs(blood-this.lastBlood[i])<.002) continue;
      this.lastRatio[i]=ratio; this.lastWet[i]=wet; this.lastStain[i]=stain; this.lastBlood[i]=blood; this.lastSet[i]=set; dirty=true;
      const x=i%s.width,y=Math.floor(i/s.width);
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const xx=x+ox,yy=y+oy;if(xx>=0&&xx<s.width&&yy>=0&&yy<s.height)this.dirtyCells[yy*s.width+xx]=1;}
    }
    for(let i=0;i<s.length;i++){
      if(!this.dirtyCells[i])continue;
      const base=(Math.floor(i/s.width)*3)*this.canvas.width+(i%s.width)*3;
      for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++){
        const p=base+dy*this.canvas.width+dx,q=p*4;
        const x=i%s.width*3+dx,y=Math.floor(i/s.width)*3+dy;
        const x0=this.sampleX[x*2],x1=this.sampleX[x*2+1],y0=this.sampleY[y*2],y1=this.sampleY[y*2+1],wx=this.weightX[x],wy=this.weightY[y];
        const a=y0+x0,b=y0+x1,c=y1+x0,d=y1+x1;
        const f=this.lastRatio,v=this.lastWet,t=this.lastStain;
        const ratio=(f[a]*(1-wx)+f[b]*wx)*(1-wy)+(f[c]*(1-wx)+f[d]*wx)*wy;
        const wet=(v[a]*(1-wx)+v[b]*wx)*(1-wy)+(v[c]*(1-wx)+v[d]*wx)*wy;
        const stain=(t[a]*(1-wx)+t[b]*wx)*(1-wy)+(t[c]*(1-wx)+t[d]*wx)*wy;
        const grain=this.granules[p];
        const shade=this.shade[p]*(1-wet*.23)+(grain>.87?wet*10:0);
        data[q]=shade*this.tints[p*3]/96+stain*10;data[q+1]=shade*this.tints[p*3+1]/96-stain*8;data[q+2]=shade*this.tints[p*3+2]/96;
        const crust=crustCoverage(ratio,this.threshold[p]);
        const bl=this.lastBlood,bs=this.lastSet;
        const blood=(bl[a]*(1-wx)+bl[b]*wx)*(1-wy)+(bl[c]*(1-wx)+bl[d]*wx)*wy;
        if(blood>.004){
          // Soaked into the pile: opacity grows with amount, edges dry darker, fibres show through.
          const set=(bs[a]*(1-wx)+bs[b]*wx)*(1-wy)+(bs[c]*(1-wx)+bs[d]*wx)*wy;
          // Soaked, not painted: translucent where thin, the pile shows through, set blood browner.
          const ab=Math.min(.84,(1-Math.exp(-blood*3.4))*(.62+grain*.38));
          const thin=Math.max(0,1-blood*3);
          const br=(86-set*34+thin*30)*(1-wet*.12)+grain*18, bg=(8+set*14+thin*10)+grain*4, bb=(12+set*6+thin*12)+grain*3;
          const oa=ab+crust*(1-ab);
          data[q]=(br*ab+data[q]*crust*(1-ab))/oa;data[q+1]=(bg*ab+data[q+1]*crust*(1-ab))/oa;data[q+2]=(bb*ab+data[q+2]*crust*(1-ab))/oa;
          data[q+3]=oa*255;
        } else data[q+3]=crust*255;
      }
    }
    if(dirty)this.ctx.putImageData(this.pixels,0,0);
    return dirty;
  }
  draw(ctx, width, height) {
    this.refresh();
    // Preserve granular clods while filtering the sub-pixel texture edge on screen.
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(this.canvas,0,0,width,height);
  }
}
