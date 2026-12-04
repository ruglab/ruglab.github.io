import { GAME_CONFIG } from '../core/GameConfig.js';
import { quoteContract } from './ContractCatalog.js';
import { loadCampaign } from '../campaign/Campaign.js';

export const CAREER_KEY = 'rug-lab-career-v1';
export const RANKS = ['Aprendiz', 'Restaurador', 'Especialista', 'Mestre artesão', 'Ateliê de referência', 'Patrimônio vivo'];
export const XP_STEPS = [0, 100, 280, 560, 950, 1450];
export const UPGRADES = [
  {id:'hose', name:'Bomba de pressão', icon:'01', levels:[{level:1,cost:180,detail:'+20% remoção · +8% alcance'},{level:3,cost:650,detail:'+45% remoção · +16% alcance'}]},
  {id:'product', name:'Fórmula enzimática', icon:'02', levels:[{level:2,cost:220,detail:'Ativação 20% mais rápida'},{level:4,cost:800,detail:'Ativação 40% mais rápida · espuma +30%'}]},
  {id:'rotary', name:'Rotativa industrial', icon:'03', levels:[{level:2,cost:260,detail:'Disco 12% maior · espuma +35%'},{level:4,cost:780,detail:'Disco 24% maior · libera manchas +50%'}]},
  {id:'squeegee', name:'Lâmina profissional', icon:'04', levels:[{level:2,cost:190,detail:'+12% largura · +20% pressão'},{level:3,cost:550,detail:'+24% largura · +45% pressão'}]},
  {id:'vacuum', name:'Extrator de alta vazão', icon:'05', levels:[{level:2,cost:240,detail:'+25% extração · +8% alcance'},{level:5,cost:900,detail:'+60% extração · +18% alcance'}]},
  {id:'scanner', name:'Scanner de precisão', icon:'X', levels:[{level:3,cost:300,detail:'Foco automático por ferramenta'},{level:5,cost:650,detail:'Localizador da maior concentração'}]},
];
const integer = (v, fallback=0) => Number.isSafeInteger(v) && v>=0 && v<=1e9 ? v : fallback;
export function careerLevel(xp) { return XP_STEPS.reduce((n,v,i)=>xp>=v?i+1:n,1); }
export function equipmentProfile(upgrades={}) {
  const n=id=>Math.min(2,integer(upgrades[id]));
  const h=n('hose'),p=n('product'),o=n('rotary'),b=n('brush'),s=n('squeegee'),v=n('vacuum');
  const base=GAME_CONFIG.tuning;
  return {radius:{hose:1+h*.08,product:1+p*.06,rotary:1+o*.12,brush:1+b*.08,squeegee:1+s*.12,vacuum:[1,1.08,1.18][v]},
    tuning:{...base,hoseLiftPerSecond:base.hoseLiftPerSecond*[1,1.2,1.45][h],
      pressureTransport:base.pressureTransport*[1,1.15,1.3][h],
      chemicalDwell:base.chemicalDwell*[1,.8,.6][p],chemicalFoamRate:base.chemicalFoamRate*(1+p*.15),
      rotaryFoamPerSecond:base.rotaryFoamPerSecond*[1,1.35,1.5][o],rotaryRelease:base.rotaryRelease*[1,1.15,1.5][o],
      brushReleasePerSecond:base.brushReleasePerSecond*[1,1.25,1.55][b],brushWetLoosen:base.brushWetLoosen*(1+b*.2),
      squeegeePressure:base.squeegeePressure*[1,1.2,1.45][s],
      extractionRate:base.extractionRate*[1,1.25,1.6][v],fiberExtractionRate:base.fiberExtractionRate*[1,1.25,1.6][v]}};
}
export class CareerProgression {
  constructor(storage) {
    this.storage=storage;this.persistent=true;
    let saved;try{saved=JSON.parse(storage?.getItem(CAREER_KEY));}catch{/* Recover malformed save. */}
    this.state={version:1,money:0,xp:0,jobs:0,earned:0,nextJob:0,upgrades:{},suspicion:0,flags:[],cases:[],endings:[]};
    if(saved?.version===1){
      for(const key of ['money','xp','jobs','earned','nextJob','suspicion'])this.state[key]=integer(saved[key]);
      for(const key of ['flags','cases','endings'])this.state[key]=Array.isArray(saved[key])?saved[key].filter(v=>typeof v==='string').slice(0,500):[];
      for(const u of UPGRADES)this.state.upgrades[u.id]=Math.min(2,integer(saved.upgrades?.[u.id]));
    }
    // Porta v2 campaign (door, decisions, news). Careers that already worked skip the tutorial.
    this.state.campaign=loadCampaign(saved?.version===1?saved.campaign:null,!(saved?.version===1&&integer(saved.jobs)>0));
    this.contract=null;
  }
  get level(){return careerLevel(this.state.xp);}
  get rank(){return RANKS[this.level-1];}
  save(){try{if(!this.storage)throw Error('storage');this.storage.setItem(CAREER_KEY,JSON.stringify(this.state));}catch{this.persistent=false;}}
  beginContract(job){
    this.contract={id:++this.state.nextJob,seed:job.seed,...quoteContract(job,this.level),high:0,paid:false};
    this.save();return this.contract;
  }
  observe(progress){
    if(!this.contract)return 0;
    this.contract.high=Math.max(this.contract.high,Math.min(100,Math.max(0,progress.total)));
    return Math.floor(this.contract.value*this.contract.high/100);
  }
  finish(progress){
    const c=this.contract;if(!c||c.paid||!progress.complete)return null;
    const oldLevel=this.level;c.paid=true;c.high=100;
    this.state.money+=c.value;this.state.earned+=c.value;this.state.xp+=c.xp;this.state.jobs++;
    this.save();return {money:c.value,xp:c.xp,level:this.level,leveled:this.level>oldLevel,rank:this.rank};
  }
  // Night delivery: the client's lamp decides. multiplier 0..1.25 of the quote.
  deliver({multiplier,verdict,caseId,sets=[]}){
    const c=this.contract;if(!c||c.paid)return null;
    const oldLevel=this.level;c.paid=true;
    const money=Math.round(c.value*multiplier/10)*10,xp=Math.round(c.xp*(multiplier>0?1:.3));
    this.state.money+=money;this.state.earned+=money;this.state.xp+=xp;this.state.jobs++;
    this.state.suspicion+=({clean:0,traces:1,visible:3})[verdict]??0;
    if(caseId&&!this.state.cases.includes(caseId))this.state.cases.push(caseId);
    for(const flag of sets)if(!this.state.flags.includes(flag))this.state.flags.push(flag);
    this.save();return {money,xp,level:this.level,leveled:this.level>oldLevel,rank:this.rank,verdict};
  }
  offer(id){
    const u=UPGRADES.find(u=>u.id===id);if(!u)return null;
    const installed=this.state.upgrades[id]||0;
    const next=u.levels[installed];
    return {...u,installed,next,locked:!!next&&this.level<next.level,affordable:!!next&&this.state.money>=next.cost};
  }
  purchase(id){
    const offer=this.offer(id);if(!offer?.next||offer.locked||!offer.affordable)return false;
    this.state.money-=offer.next.cost;this.state.upgrades[id]=offer.installed+1;this.save();return true;
  }
  profile() {
    const equipment = equipmentProfile(this.state.upgrades);
    // Practice widens a controlled pass and improves extraction for the same time on the rug.
    const skill = [0.78, 0.88, 0.96, 1.02, 1.07, 1.12][this.level-1];
    for (const tool of ['hose','rotary','vacuum']) equipment.radius[tool] *= Math.sqrt(skill);
    for (const rate of ['hoseLiftPerSecond','brushReleasePerSecond','fiberExtractionRate','extractionRate']) equipment.tuning[rate] *= skill;
    return equipment;
  }
}
