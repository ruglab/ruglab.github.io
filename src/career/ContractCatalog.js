import { seededRandom } from '../rug/RugDefinition.js';
import { content } from '../content/ContentRegistry.js';

// Work orders change contamination, not tool rules or conservation accounting.
export const CLIENTS = [
  {id:'family',client:'Lucy Hale',title:'O tapete da sala',story:'Anos de visitas, pés descalços e um café derramado. Quero reconhecer as cores de novo.',soil:'Poeira acumulada · manchas de café',level:1,factor:1,xp:100,dry:.72,embedded:.5,patches:8,stainSize:.9},
  {id:'market',client:'Aurora Thrift',title:'Uma segunda vida',story:'Encontramos esta peça no depósito do bazar. Ela merece voltar à vitrine, não ao lixo.',soil:'Poeira de depósito · manchas antigas',level:1,factor:1.12,xp:110,dry:.88,embedded:.57,patches:12,stainSize:1},
  {id:'garden',client:'Palm House',title:'Depois da tempestade',story:'A varanda inundou e a terra do jardim entrou na casa. A peça ficou coberta de barro.',soil:'Crosta de terra · barro entranhado',level:1,factor:1.24,xp:125,dry:.8,embedded:.67,patches:14,stainSize:1.05},
  {id:'cafe',client:'Station Café',title:'Última mesa da noite',story:'O salão fechou, mas as marcas de café e de sapatos ficaram. Precisamos das cores para a reabertura.',soil:'Manchas concentradas · sujeira compactada',level:2,factor:1.38,xp:140,dry:.74,embedded:.73,patches:18,stainSize:1.1},
  {id:'studio',client:'Thread & Memory Studio',title:'Peça de família',story:'Este tapete passou por três gerações. Cada detalhe que aparecer de novo será uma pequena descoberta.',soil:'Resíduos antigos · manchas profundas',level:3,factor:1.6,xp:165,dry:.82,embedded:.8,patches:21,stainSize:1.15},
  {id:'collection',client:'Whitmore Collection',title:'De volta à coleção',story:'Uma peça esquecida no acervo. Devolva o desenho inteiro, sem espuma nem umidade residual.',soil:'Contaminação pesada · manchas extensas',level:5,factor:1.9,xp:195,dry:.92,embedded:.87,patches:25,stainSize:1.2},
];

// How beaten-up each client's rugs tend to be (holes, tears, burns, missing fringe; see RugDamage).
const CLIENT_WEAR={family:.35,market:.9,garden:.6,cafe:.65,studio:.75,collection:.45};
// Seeded: some rugs arrive intact, the rest carry a share of their client's typical wear.
function rugWear(job,base){const r=seededRandom((job.seed^0xbad5eed)>>>0);return r()<.28?0:Math.min(1,base*(.55+r()*.75));}

// Day clients (above) plus narrative cases from src/content/cases (night work, blood, deadlines).
// Index order: day clients first, then cases, so the first ever job stays the gentle tutorial.
export function availableCommissions(level=1){
  return [...CLIENTS.filter(c=>c.level<=level).map(client=>({client})),
    ...content.all('cases').filter(c=>c.minLevel<=level).map(c=>({story:c}))];
}
export function caseCommission(job,c){
  const who=content.get('clients',c.client);
  return {...job,wear:rugWear(job,c.wear??.55),night:!!c.night,deadline:c.deadline||0,bloodProfile:c.blood||null,
    commission:{id:c.id,caseId:c.id,client:who?.name||c.client,title:c.title,story:c.claim,soil:c.night?'Diz o cliente: '+c.title.toLowerCase():c.title,night:!!c.night},
    dirtProfile:{...job.dirtProfile,coverage:c.soil.coverage,material:c.soil.material,stainMaterial:c.soil.stainMaterial,layout:c.soil.layout,dry:c.soil.dry,embedded:c.soil.embedded},
    stainProfile:{...job.stainProfile,patches:c.soil.patches,size:c.soil.stainSize}};
}
// Direct case by id (dev/preview: ?case=<id>). Returns null if the id does not exist.
export function commissionCase(job,caseId){const c=content.get('cases',caseId);return c?caseCommission(job,c):null;}
export function commissionRug(job,level=1,index){
  const pool=availableCommissions(level);
  const random=seededRandom(job.seed^0x7c103a);
  let pick;
  if(index===undefined){
    // Weighted: night cases are rarer early, per their own weight.
    const weights=pool.map(p=>p.story?p.story.weight*.45:1),total=weights.reduce((a,b)=>a+b,0);
    let r=random()*total;pick=pool.find((p,n)=>(r-=weights[n])<0)||pool[0];
  } else pick=pool[index%pool.length];
  if(pick.story)return caseCommission(job,pick.story);
  const client=pick.client;
  const arrivals={
    family:{coverage:.42,material:'dust',stainMaterial:'coffee',layout:'rings'},
    market:{coverage:1,material:'dust',stainMaterial:'soot',layout:'patches'},
    garden:{coverage:1,material:'clay',stainMaterial:'earth',layout:'patches'},
    cafe:{coverage:.58,material:'coffee',stainMaterial:'wine',layout:'footprints'},
    studio:{coverage:.72,material:'earth',stainMaterial:'wine',layout:'rings'},
    collection:{coverage:1,material:'soot',stainMaterial:'earth',layout:'patches'},
  };
  return {...job,wear:rugWear(job,CLIENT_WEAR[client.id]??.5),commission:{id:client.id,client:client.client,title:client.title,story:client.story,soil:client.soil},
    dirtProfile:{...job.dirtProfile,...arrivals[client.id],dry:client.dry,embedded:client.embedded},
    stainProfile:{...job.stainProfile,patches:client.patches,size:client.stainSize}};
}

// Porta v2: the rug a door visitor brings. Cast clients bring their case; an alias brings
// returnRug over the original crime's case; passers-by bring an ordinary day rug.
export function commissionVisit(job,visit,level=1){
  const v=content.get('visitors',visit.visitor);if(!v)throw new Error('visitante inexistente: '+visit.visitor);
  let out;
  if(visit.caseId&&visit.kind!=='return'){
    out=caseCommission(job,content.get('cases',visit.caseId));
    if(visit.short)out.deadline=Math.min(out.deadline||300,300);
  }else if(visit.kind==='return'&&v.returnRug&&v.outcomeCase){
    const base=content.get('cases',v.outcomeCase),rr=v.returnRug;
    out=caseCommission(job,{...base,title:rr.title,claim:v.alibi,
      blood:{...(base.blood||{}),...rr.blood,priorWipe:Math.max(.25,base.blood?.priorWipe||0)},
      soil:{...base.soil,material:rr.soil}});
  }else{
    const days=CLIENTS.filter(c=>c.level<=level),seed=(job.seed>>>0)%Math.max(1,days.length);
    out=commissionRug(job,level,seed);
    out={...out,night:false,deadline:0,bloodProfile:null};
  }
  out.commission={...out.commission,visitor:v.id,client:v.name,
    ...(visit.kind==='passage'?{title:'Serviço de balcão',story:v.alibi}:{}),
    ...(visit.kind==='return'?{title:v.returnRug?.title,story:v.alibi,returnOf:v.returnOf}:{})};
  return out;
}

export function quoteContract(job,level=1){
  const tier=Math.min(2,Math.floor((level-1)/2));
  const story=job.commission?.caseId?content.get('cases',job.commission.caseId):null;
  if(story){
    const value=Math.round(240*(1+tier*.25)*story.pay/10)*10;
    return {tier,value,xp:story.xp+tier*30,name:story.title,client:content.get('clients',story.client)?.name||story.client,night:!!story.night};
  }
  const client=CLIENTS.find(c=>c.id===job.commission?.id&&c.level<=level);
  const area=job.width*job.height/(190*120);
  const value=Math.round((240+Math.min(1.8,area)*40)*(1+tier*.25)*(client?.factor||1)/10)*10;
  return {tier,value,xp:client?client.xp+tier*30:100+tier*30,
    name:client?client.title:['Serviço residencial','Coleção de ateliê','Peça de coleção'][tier],client:client?.client};
}
