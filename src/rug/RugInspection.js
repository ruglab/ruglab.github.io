import { soilScale, bloodSeen } from './JobProgress.js';
import { GAME_CONFIG } from '../core/GameConfig.js';
export function inspectionKind(s,i) {
  const initial=soilScale(s.initialSoil[i]);
  if (bloodSeen(s,i) > GAME_CONFIG.blood.visible) return 'blood';
  if (s.protectedSoil[i]/initial > .035) return 'stain';
  if ((s.drySoil[i]+s.embeddedSoil[i]+s.suspendedSoil[i]+s.foamDirt[i])/initial >= .045) return 'dirt';
  if (s.foam[i]>=.035 || s.soap[i]>=.025) return 'rinse';
  if (s.water[i]>=.035 || s.wetness[i]>=.03) return 'wet';
  return 'ready';
}
export const INSPECTION_COLORS={blood:[150,0,12],stain:[255,54,73],dirt:[255,183,41],rinse:[203,114,255],wet:[55,170,249],ready:[22,62,53]};
export function inspectionColor(s,i){return INSPECTION_COLORS[inspectionKind(s,i)];}
export function inspectionMatches(s,i,filter='all'){
  if(!s.surfaceMask[i])return false;
  if(filter==='all')return inspectionKind(s,i)!=='ready';
  // Filters expose overlapping layers instead of hiding water below contamination.
  if(filter==='blood')return bloodSeen(s,i)>GAME_CONFIG.blood.visible;
  if(filter==='wet')return s.water[i]>=.035||s.wetness[i]>=.03;
  if(filter==='rinse')return s.foam[i]>=.035||s.soap[i]>=.025;
  if(filter==='stain')return s.protectedSoil[i]/soilScale(s.initialSoil[i])>.035;
  return (s.drySoil[i]+s.embeddedSoil[i]+s.suspendedSoil[i]+s.foamDirt[i])/soilScale(s.initialSoil[i])>=.045;
}
export function inspectionSummary(s,filter='all'){
  let active=0,remaining=0;const counts={blood:0,stain:0,dirt:0,rinse:0,wet:0,ready:0};
  const blocks=new Map();
  for(let i=0;i<s.length;i++){
    if(!s.surfaceMask[i])continue;active++;counts[inspectionKind(s,i)]++;
    if(!inspectionMatches(s,i,filter))continue;remaining++;
    const x=i%s.width,y=Math.floor(i/s.width),key=Math.floor(x/10)+','+Math.floor(y/10);
    const block=blocks.get(key)||{count:0,x:0,y:0};block.count++;block.x+=x;block.y+=y;blocks.set(key,block);
  }
  const hotspot=[...blocks.values()].sort((a,b)=>b.count-a.count)[0];
  return {percent:active?Math.ceil(remaining/active*100):0,share:active?remaining/active:0,active,counts,hotspot:hotspot?{x:hotspot.x/hotspot.count,y:hotspot.y/hotspot.count,count:hotspot.count}:null};
}
