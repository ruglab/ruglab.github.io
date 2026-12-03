import { paintPattern } from './PatternPainter.js';
import { finishTextile } from './TextileSurface.js';
import { rugOutline } from './RugShape.js';

export const WALLPAPER_SIZES = Object.freeze({
  '1080p': Object.freeze({width:1920,height:1080,label:'1080p · 1920 × 1080'}),
  '2k': Object.freeze({width:2560,height:1440,label:'2K / QHD · 2560 × 1440'}),
  '4k': Object.freeze({width:3840,height:2160,label:'4K / UHD · 3840 × 2160'}),
});

export function wallpaperLayout(job,width,height,mode='pattern'){
  if(!['pattern','rug'].includes(mode))throw new Error('Composição inválida.');
  const aspect=job.width/job.height;
  if(!Number.isFinite(aspect)||aspect<=0)throw new Error('Tapete inválido.');
  const scale=mode==='rug'?Math.min(width*.88/aspect,height*.84):Math.max(width/aspect,height);
  return {x:(width-scale*aspect)/2,y:(height-scale)/2,width:scale*aspect,height:scale};
}

export function renderWallpaper(job,{width,height,mode='pattern',texture=true},factory=()=>document.createElement('canvas')){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>3840||height>2160)throw new Error('Resolução inválida.');
  const canvas=factory();canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas indisponível.');
  const b=wallpaperLayout(job,width,height,mode);
  if(mode==='rug'){
    const background=ctx.createRadialGradient(width*.48,height*.4,0,width*.5,height*.5,width*.65);
    background.addColorStop(0,'#3a4442');background.addColorStop(1,'#111918');
    ctx.fillStyle=background;ctx.fillRect(0,0,width,height);
  }
  ctx.save();ctx.translate(b.x,b.y);
  if(mode==='rug'){
    const outline=rugOutline(job.shape,160);
    const path=()=>{ctx.beginPath();outline.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x*b.width,p.y*b.height);else ctx.lineTo(p.x*b.width,p.y*b.height);});ctx.closePath();};
    path();ctx.shadowColor='#000000a0';ctx.shadowBlur=height*.015;ctx.shadowOffsetY=height*.01;
    ctx.fillStyle=job.palette[7];ctx.fill();ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    // Thread ends for woven rectangular pieces, outside the clipped artwork.
    if(['rectangle','runner','square'].includes(job.shape)){
      ctx.strokeStyle=job.palette[6];ctx.lineWidth=Math.max(1,height/900);
      for(let x=2;x<b.width;x+=Math.max(2,b.width/500)){
        const fringe=height*(.007+((Math.floor(x)*17%13)/13)*.005);
        ctx.beginPath();ctx.moveTo(x,-fringe);ctx.lineTo(x+1,0);ctx.moveTo(x,b.height);ctx.lineTo(x-1,b.height+fringe);ctx.stroke();
      }
    }
    path();ctx.clip();
  }
  paintPattern(ctx,b.width,b.height,job);
  ctx.restore();
  if(texture)finishTextile(ctx,width,height,job.seed,job);
  return canvas;
}

export async function encodeWallpaper(job,size,mode,options={}){
  const dimensions=WALLPAPER_SIZES[size];if(!dimensions)throw new Error('Resolução desconhecida.');
  const canvas=renderWallpaper(job,{...dimensions,mode},options.factory);
  try{
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Não foi possível gerar o PNG.')),'image/png'));
  }finally{canvas.width=canvas.height=1;}
}
