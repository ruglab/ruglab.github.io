import { seededRandom } from './RugDefinition.js';
import { rugOutline } from './RugShape.js';

// Textile grammar v3: a field, guard stripes, a decorated main border and
// repeated woven motifs. Saved v1/v2 pieces retain their original painters.
export function paintTextilePattern(ctx,width,height,job){
  const h=1000,w=h*job.width/job.height,c=job.palette,d=job.design;
  const random=seededRandom(job.seed^0x65aa12),outline=rugOutline(job.shape);
  const path=inset=>{ctx.beginPath();outline.forEach((p,i)=>{const x=inset+p.x*(w-inset*2),y=inset+p.y*(h-inset*2);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();};
  const fill=(inset,color)=>{path(inset);ctx.fillStyle=color;ctx.fill();};
  const line=(inset,color,size)=>{path(inset);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();};
  const polygon=(x,y,rx,ry,n,color,inner=1,phase=0)=>{
    ctx.beginPath();const count=inner===1?n:n*2;
    for(let i=0;i<count;i++){const a=i/count*Math.PI*2+phase,r=i%2?inner:1;const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  };
  const ellipse=(x,y,rx,ry,a,color)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
  const flower=(x,y,r,color=c[1],petals=8)=>{
    for(let i=0;i<petals;i++){const a=i/petals*Math.PI*2;ellipse(x+Math.cos(a)*r*.46,y+Math.sin(a)*r*.46,r*.46,r*.18,a,c[7]);ellipse(x+Math.cos(a)*r*.46,y+Math.sin(a)*r*.46,r*.39,r*.13,a,color);}
    ellipse(x,y,r*.18,r*.18,0,c[6]);ellipse(x,y,r*.065,r*.065,0,c[2]);
  };
  const leaf=(x,y,r,a,color=c[5])=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(r*.2,-r*.4,r*.8,-r*.44,r,0);ctx.bezierCurveTo(r*.75,r*.4,r*.25,r*.4,0,0);ctx.fillStyle=color;ctx.fill();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*.82,0);ctx.strokeStyle=c[6];ctx.lineWidth=1;ctx.stroke();ctx.restore();
  };
  const vine=(x,y,r,phase=0)=>{
    ctx.strokeStyle=c[3];ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(x-r,y);ctx.bezierCurveTo(x-r*.3,y-r*.7,x+r*.3,y+r*.7,x+r,y);ctx.stroke();
    leaf(x-r*.48,y-r*.14,r*.55,-1.1+phase);leaf(x+r*.15,y+r*.2,r*.55,1+phase);flower(x,y,r*.28,c[1],6);
  };
  const medallion=(x,y,rx,ry,style=0)=>{
    for(let l=0;l<5;l++){const f=1-l*.13;polygon(x,y,rx*f,ry*f,style?16:8,[c[6],c[7],c[1],c[3],c[0]][l],style?.75:.48,Math.PI/8);}
    for(let n=0;n<8;n++){const a=n/8*Math.PI*2;flower(x+Math.cos(a)*rx*.43,y+Math.sin(a)*ry*.43,Math.min(rx,ry)*.12,c[2],6);}
    flower(x,y,Math.min(rx,ry)*.23,c[6]);
  };
  const grid=(sx,sy,fn,stagger=true)=>{for(let y=120,row=0;y<h-80;y+=sy,row++)for(let x=110,col=0;x<w-80;x+=sx,col++)fn(x+(stagger&&row%2?sx/2:0),y,row,col);};
  ctx.save();ctx.scale(width/w,height/h);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.fillStyle=c[7];ctx.fillRect(0,0,w,h);fill(92,c[0]);
  ctx.save();path(94);ctx.clip();
  const size=125+(7-d.density)*12;
  switch(job.patternType){
    case 'medallions':
      grid(73,67,(x,y)=>vine(x,y,18));
      medallion(w/2,h/2,Math.min(w*.3,330),310,d.layout%2);
      // Mirrored quarter-medallions, rather than unrelated floating circles.
      for(const x of [90,w-90])for(const y of [90,h-90])medallion(x,y,190,190,1);
      for(const y of [175,825])flower(w/2,y,28,c[3]);
      break;
    case 'garden':
      grid(size*1.2,size,(x,y,row,col)=>{vine(x,y,size*.48,(row+col)%2?.15:-.15);flower(x,y,size*.24,c[(row%2)+1],6);leaf(x,y,size*.46,-Math.PI/2,c[2]);});break;
    case 'mosaic':
      grid(size,size,(x,y,row,col)=>{polygon(x,y,size*.49,size*.49,8,c[7],.43,Math.PI/8);polygon(x,y,size*.45,size*.45,8,c[(row+col)%2?1:2],.44,Math.PI/8);polygon(x,y,size*.28,size*.28,8,c[6],.5,Math.PI/8);flower(x,y,size*.15,c[3]);},false);break;
    case 'kilim': {
      const rows=4+d.layout,step=(h-180)/rows;
      for(let row=0;row<rows;row++){
        ctx.fillStyle=c[row%2?0:1];ctx.fillRect(90,90+row*step,w-180,step);
        const y=90+(row+.5)*step;
        for(let x=170;x<w-90;x+=step*1.55){
          polygon(x,y,step*.57,step*.43,4,c[6]);polygon(x,y,step*.46,step*.34,4,c[2]);polygon(x,y,step*.28,step*.22,4,c[7]);polygon(x,y,step*.13,step*.11,4,c[3]);
          for(const sign of [-1,1]){ctx.strokeStyle=c[6];ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+sign*step*.32,y-step*.18);ctx.lineTo(x+sign*step*.52,y-step*.18);ctx.lineTo(x+sign*step*.52,y-step*.3);ctx.stroke();}
        }
        ctx.strokeStyle=c[3];ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(90,90+row*step);ctx.lineTo(w-90,90+row*step);ctx.stroke();
      }break;
    }
    case 'mandala':
      grid(85,85,(x,y)=>flower(x,y,9,c[3],6));
      medallion(w/2,h/2,Math.min(w*.36,370),370,1);
      for(let n=0;n<16;n++){const a=n/16*Math.PI*2;vine(w/2+Math.cos(a)*340,h/2+Math.sin(a)*340,34,a);}
      break;
    case 'damask':
      grid(size*1.1,size*1.5,(x,y)=>{for(const sign of [-1,1]){leaf(x,y,size*.48,-Math.PI/2+sign*.5,c[2]);leaf(x,y+size*.18,size*.47,-Math.PI/2+sign*1.25,c[1]);leaf(x,y-size*.26,size*.27,-Math.PI/2+sign*.9,c[6]);}flower(x,y,19,c[3],6);});break;
    case 'waves':
      for(let row=0;row<10+d.layout*2;row++){
        const step=75,y=100+row*step;ctx.beginPath();ctx.moveTo(80,y);
        for(let x=80;x<w;x+=8)ctx.lineTo(x,y+Math.sin(x/70+d.phase)*12);
        ctx.strokeStyle=c[row%3===0?1:row%3===1?2:3];ctx.lineWidth=22;ctx.stroke();
        for(let x=115;x<w-85;x+=70)polygon(x,y+Math.sin(x/70+d.phase)*12,7,7,4,c[6]);
      }break;
    case 'topography':
      // Herati: small rosette in a lozenge surrounded by four curved leaves.
      grid(size,size,(x,y)=>{polygon(x,y,size*.45,size*.4,4,c[3]);polygon(x,y,size*.41,size*.36,4,c[0]);flower(x,y,size*.15,c[1]);for(let n=0;n<4;n++){const a=n*Math.PI/2;leaf(x+Math.cos(a)*size*.35,y+Math.sin(a)*size*.35,size*.45,a+Math.PI*.63,c[2]);}},false);break;
    case 'terrazzo':
      // Boteh / paisley, a traditional textile repeat instead of stone chips.
      grid(size,size*1.4,(x,y,row)=>{ctx.save();ctx.translate(x,y);if(row%2)ctx.scale(-1,1);ctx.beginPath();ctx.moveTo(0,-size*.58);ctx.bezierCurveTo(size*.5,-size*.4,size*.4,size*.49,0,size*.45);ctx.bezierCurveTo(-size*.6,size*.35,-size*.35,-size*.3,0,-size*.58);ctx.fillStyle=c[6];ctx.fill();ellipse(0,size*.09,size*.22,size*.28,-.2,c[1]);flower(0,size*.15,size*.15,c[2],6);leaf(0,0,size*.26,-1.5,c[5]);ctx.restore();});break;
    case 'deco':
      grid(size,size*.85,(x,y,row)=>{ctx.beginPath();ctx.moveTo(x,y+size*.34);ctx.arc(x,y+size*.34,size*.7,Math.PI*1.12,Math.PI*1.88);ctx.closePath();ctx.fillStyle=c[row%2?1:2];ctx.fill();for(let n=1;n<6;n++){ctx.beginPath();ctx.arc(x,y+size*.34,size*n/9,Math.PI*1.12,Math.PI*1.88);ctx.strokeStyle=c[3];ctx.lineWidth=2;ctx.stroke();}});break;
    case 'sunburst':
      grid(78,74,(x,y)=>polygon(x,y,5,5,4,c[3]));
      medallion(w/2,h/2,Math.min(w*.3,320),315,0);
      for(let n=0;n<8;n++){const a=n/8*Math.PI*2;flower(w/2+Math.cos(a)*310,h/2+Math.sin(a)*310,40,c[2]);leaf(w/2+Math.cos(a)*220,h/2+Math.sin(a)*220,78,a,c[5]);}break;
    case 'patchwork': {
      const cell=150+d.layout*30;
      for(let row=0,y=94;y<h-94;y+=cell,row++)for(let col=0,x=94;x<w-94;x+=cell,col++){
        ctx.save();ctx.beginPath();ctx.rect(x,y,cell,cell);ctx.clip();const base=(row+col)%3;
        ctx.fillStyle=c[base];ctx.fillRect(x,y,cell,cell);
        if((row+col)%2)vine(x+cell/2,y+cell/2,cell*.43);else medallion(x+cell/2,y+cell/2,cell*.39,cell*.39,0);
        ctx.strokeStyle=c[3];ctx.lineWidth=3;ctx.strokeRect(x+4,y+4,cell-8,cell-8);ctx.restore();
      }break;
    }
  }
  ctx.restore();
  // Multiple guard stripes plus a real repeating floral/geometric border.
  line(49,c[7],72);line(49,c[d.border%2?1:2],55);
  for(const inset of [9,17,81,89])line(inset,c[inset%2?6:3],inset===17?3:2);
  const edge=outline.map(p=>({x:49+p.x*(w-98),y:49+p.y*(h-98)}));
  const lengths=edge.map((p,i)=>Math.hypot(edge[(i+1)%edge.length].x-p.x,edge[(i+1)%edge.length].y-p.y));
  const perimeter=lengths.reduce((a,b)=>a+b,0),count=Math.round(perimeter/(d.border===3?56:68)),gap=perimeter/count;
  let segment=0,offset=0;
  for(let n=0;n<count;n++){
    const distance=(n+.5)*gap;while(segment<lengths.length-1&&distance>offset+lengths[segment])offset+=lengths[segment++];
    const p=edge[segment],q=edge[(segment+1)%edge.length],t=(distance-offset)/Math.max(.001,lengths[segment]);
    const x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t,a=Math.atan2(q.y-p.y,q.x-p.x);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    if(job.patternType==='kilim'||job.patternType==='waves'){polygon(0,0,17,14,4,c[6]);polygon(0,0,9,8,4,c[3]);}
    else{flower(0,0,18,n%2?c[6]:c[3],6);leaf(19,0,18,.25,c[5]);}
    ctx.restore();
  }
  // Fine, cached knot variation; finishTextile adds actual native-resolution fibers.
  ctx.globalAlpha=.09;ctx.strokeStyle=c[6];ctx.lineWidth=.6;
  for(let n=0;n<90;n++){const y=10+random()*(h-20);ctx.beginPath();ctx.moveTo(10,y);ctx.lineTo(w-10,y+(random()-.5)*2);ctx.stroke();}
  ctx.restore();
}
