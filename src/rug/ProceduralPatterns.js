import { seededRandom } from './RugDefinition.js';
import { rugOutline } from './RugShape.js';

// Versioned grammar. All geometry is seeded and resolution-independent.
export function paintProceduralPattern(ctx,width,height,job){
  const random=seededRandom(job.seed^0x5ea812),c=job.palette,d=job.design;
  const h=1000,w=h*job.width/job.height;
  ctx.save();ctx.scale(width/w,height/h);
  ctx.fillStyle=c[0];ctx.fillRect(0,0,w,h);
  const poly=(x,y,r,n,color,rotation=0,inner=1)=>{
    ctx.fillStyle=color;ctx.beginPath();
    const points=inner===1?n:n*2;
    for(let i=0;i<points;i++){
      const a=i/points*Math.PI*2+rotation,rr=i%2?r*inner:r;
      const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;
      if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.closePath();ctx.fill();
  };
  const ellipse=(x,y,rx,ry,a,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),a,0,Math.PI*2);ctx.fill();
  };
  const rosette=(x,y,r,petals,phase=0)=>{
    poly(x,y,r*1.12,petals,c[7],phase,.84);
    for(let a=0;a<petals;a++){
      const angle=a/petals*Math.PI*2+phase;
      ellipse(x+Math.cos(angle)*r*.51,y+Math.sin(angle)*r*.51,r*.5,r*.15,angle,c[(a+d.accent)%5+1]);
      ellipse(x+Math.cos(angle)*r*.56,y+Math.sin(angle)*r*.56,r*.24,r*.042,angle,c[6]);
    }
    poly(x,y,r*.3,petals,c[2],phase,.65);ellipse(x,y,r*.1,r*.1,0,c[7]);
  };
  const leaf=(x,y,r,a,color)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(r*.35,-r*.65,r*.9,-r*.42,r,0);
    ctx.bezierCurveTo(r*.65,r*.55,r*.2,r*.36,0,0);ctx.fill();
    ctx.strokeStyle=c[6];ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*.83,0);ctx.stroke();ctx.restore();
  };
  const grid=(sx,sy,fn)=>{for(let y=-sy,row=0;y<h+sy;y+=sy,row++)for(let x=-sx,col=0;x<w+sx;x+=sx,col++)fn(x+(row%2? sx*.5:0),y,row,col);};

  switch(job.patternType){
    case 'medallions': {
      grid(48,48,(x,y,row,col)=>poly(x,y,3+(row+col)%3,4,c[5],Math.PI/4));
      const count=d.layout===0?1:Math.max(2,Math.floor(w/h*2)),r=Math.min(h*.35,w/count*.44);
      for(let k=0;k<count;k++){
        const x=w/count*(k+.5),y=h*.5;
        for(let layer=0;layer<5;layer++)poly(x,y,r*(1.2-layer*.15),d.petals,c[(layer+d.accent)%6],d.phase,.78);
        rosette(x,y,r*.47,d.petals,d.phase);
      }
      for(const x of [85,w-85])for(const y of [85,h-85])rosette(x,y,92,8,d.phase);
      break;
    }
    case 'garden': {
      const cell=h/(d.density*.68);
      grid(cell,cell*.85,(x,y,row,col)=>{
        const angle=d.phase+(row%2?-.5:.5),r=cell*.25;
        ctx.strokeStyle=c[5];ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(x,y-cell*.55);ctx.bezierCurveTo(x+cell*.25,y-cell*.1,x-cell*.3,y+cell*.2,x,y+cell*.5);ctx.stroke();
        for(let n=0;n<4;n++)leaf(x+(n%2?12:-8),y+(n-1.5)*cell*.2,cell*.25,angle+n*1.9,c[(n+3)%6]);
        rosette(x,y,r,6+d.layout*2,angle);
        ellipse(x+cell*.28,y+cell*.27,9,9,0,c[2]);
      });break;
    }
    case 'mosaic': {
      const size=h/(d.density+1);
      grid(size,size,(x,y,row,col)=>{
        const base=(row+col+d.accent)%6;
        poly(x,y,size*.72,4,c[base],Math.PI/4);
        poly(x,y,size*.51,8,c[(base+2)%6],0,.44);
        poly(x,y,size*.28,8,c[6],Math.PI/8,.68);
        poly(x,y,size*.19,8,c[(base+4)%6],0,.4);
        for(let a=0;a<4;a++)poly(x+Math.cos(a*Math.PI/2)*size*.48,y+Math.sin(a*Math.PI/2)*size*.48,size*.07,4,c[6]);
      });break;
    }
    case 'kilim': {
      const rows=d.density+1,cell=h/rows;
      for(let row=0;row<rows;row++){
        ctx.fillStyle=c[(row+d.accent)%6];ctx.fillRect(0,row*cell,w,cell);
        for(let x=-cell;x<w+cell;x+=cell*1.4){
          const y=(row+.5)*cell;
          for(let layer=0;layer<4;layer++)poly(x,y,cell*(.58-layer*.12),4,c[(row+layer+2)%7]);
          ctx.strokeStyle=c[6];ctx.lineWidth=2;ctx.strokeRect(x-cell*.36,y-cell*.08,cell*.72,cell*.16);
        }
      }break;
    }
    case 'mandala': {
      const cx=w*(d.layout===2?.38:.5),cy=h*.5,max=Math.hypot(w,h)*.62;
      for(let band=d.bands;band>=1;band--){
        const r=max*band/d.bands;
        poly(cx,cy,r,d.petals,c[(band+d.accent)%6],d.phase+band*.05,.91);
        for(let n=0;n<d.petals;n++){
          const a=n/d.petals*Math.PI*2+d.phase+band*.05;
          ellipse(cx+Math.cos(a)*r*.87,cy+Math.sin(a)*r*.87,r*.068,r*.022,a,c[6]);
        }
      }
      rosette(cx,cy,h*.14,d.petals,d.phase);break;
    }
    case 'damask': {
      const size=h/(d.density*.6),count=8+d.layout*2;
      grid(size,size*.86,(x,y)=>{
        for(let n=0;n<count;n++){
          const a=n/count*Math.PI*2;
          leaf(x,y,size*.48,a,c[(d.accent+2)%6]);
          leaf(x+Math.cos(a)*size*.22,y+Math.sin(a)*size*.22,size*.21,a+.8,c[6]);
        }
        rosette(x,y,size*.12,6,d.phase);
      });break;
    }
    case 'waves': {
      const step=h/d.bands;
      for(let row=-5;row<d.bands+5;row++){
        ctx.fillStyle=c[((row%6)+6)%6];ctx.beginPath();
        const curve=(x,offset)=>row*step+offset+Math.sin(x/w*Math.PI*(2+d.layout)+d.phase+row*.19)*h*.1*d.amplitude;
        ctx.moveTo(-10,curve(-10,0));
        for(let x=0;x<=w+20;x+=12)ctx.lineTo(x,curve(x,0));
        for(let x=w+20;x>=-10;x-=12)ctx.lineTo(x,curve(x,step+2));
        ctx.closePath();ctx.fill();
        ctx.strokeStyle=c[6];ctx.lineWidth=1.5;ctx.stroke();
      }break;
    }
    case 'topography': {
      const islands=3+d.layout*2;
      for(let k=0;k<islands;k++){
        const cx=random()*w,cy=random()*h,phase=random()*6,max=h*(.35+random()*.5);
        for(let layer=d.bands;layer>0;layer--){
          const r=max*layer/d.bands;
          ctx.fillStyle=c[(layer+k+d.accent)%6];ctx.beginPath();
          for(let n=0;n<=180;n++){
            const a=n/180*Math.PI*2;
            const radius=r*(1+Math.sin(a*3+phase)*.18+Math.cos(a*5+phase)*.08);
            const x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius*.73;
            if(n===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
          }
          ctx.closePath();ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle=c[6];ctx.stroke();
        }
      }break;
    }
    case 'terrazzo': {
      ctx.fillStyle=c[6];ctx.fillRect(0,0,w,h);
      for(let n=0;n<d.density*75;n++){
        const x=random()*w,y=random()*h,r=5+random()**2*65;
        ctx.save();ctx.translate(x,y);ctx.rotate(random()*6);ctx.scale(.4+random(),.6+random()*.6);
        poly(0,0,r,3+Math.floor(random()*5),c[n%6],random()*6,.6+random()*.4);ctx.restore();
      }break;
    }
    case 'deco': {
      const size=h/(d.density*.6);
      grid(size,size*.73,(x,y,row)=>{
        for(let n=7;n>0;n--){
          ctx.fillStyle=n%2?c[(row+d.accent)%6]:c[7];
          ctx.beginPath();ctx.moveTo(x,y+size*.35);ctx.arc(x,y+size*.35,size*n/8,Math.PI*1.14,Math.PI*1.86);ctx.closePath();ctx.fill();
        }
        ctx.strokeStyle=c[6];ctx.lineWidth=2;
        for(let n=0;n<5;n++){const a=Math.PI*(1.18+n*.16);ctx.beginPath();ctx.moveTo(x,y+size*.35);ctx.lineTo(x+Math.cos(a)*size*.86,y+size*.35+Math.sin(a)*size*.86);ctx.stroke();}
      });break;
    }
    case 'sunburst': {
      const cx=w*(.25+d.layout*.25),cy=h*(.32+random()*.36),radius=Math.hypot(w,h);
      for(let n=0;n<d.petals*3;n++){
        const a=n/(d.petals*3)*Math.PI*2+d.phase;
        ctx.fillStyle=c[(n+d.accent)%6];ctx.beginPath();ctx.moveTo(cx,cy);
        ctx.arc(cx,cy,radius,a,a+Math.PI*2/(d.petals*3)+.001);ctx.closePath();ctx.fill();
      }
      for(let n=5;n>0;n--)ellipse(cx,cy,h*(.04+n*.025),h*(.04+n*.025),0,c[n]);
      rosette(cx,cy,45,12,d.phase);break;
    }
    case 'patchwork': {
      const size=h/(d.density*.6);
      for(let row=0;row<h/size;row++)for(let col=0;col<w/size;col++){
        const x=col*size,y=row*size,mode=Math.floor(random()*4),base=Math.floor(random()*6);
        ctx.save();ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();
        ctx.fillStyle=c[base];ctx.fillRect(x,y,size,size);
        if(mode===0)rosette(x+size/2,y+size/2,size*.38,8,d.phase);
        else if(mode===1)for(let n=6;n>0;n--)poly(x+size/2,y+size/2,n*size/12,4,c[(base+n)%7]);
        else if(mode===2)for(let n=0;n<8;n++){ctx.strokeStyle=c[(base+n)%7];ctx.lineWidth=size/12;ctx.beginPath();ctx.arc(x,y,size*(n+1)/6,0,Math.PI/2);ctx.stroke();}
        else for(let n=0;n<6;n++){ctx.fillStyle=c[(base+n)%6];ctx.fillRect(x+n*size/6,y,size/10,size);}
        ctx.strokeStyle=c[6];ctx.lineWidth=3;ctx.strokeRect(x+3,y+3,size-6,size-6);ctx.restore();
      }break;
    }
  }
  // Borders follow the physical silhouette, including circles and octagons.
  const outline=rugOutline(job.shape);
  const contour=(inset,color,lineWidth)=>{
    ctx.beginPath();outline.forEach((p,i)=>{
      const x=inset+p.x*(w-inset*2),y=inset+p.y*(h-inset*2);
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    });ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();
  };
  if(d.border!==0){
    contour(24,c[7],44);contour(7,c[6],2);contour(46,c[6],3);
    if(d.border===2)contour(58,c[2],8);
    if(d.border===3){ctx.setLineDash([3,10]);contour(26,c[2],13);ctx.setLineDash([]);}
  }else{contour(5,c[7],10);contour(11,c[6],1);}
  ctx.restore();
}
