import { fiberProfile } from '../rug/FiberMaterial.js';
import { PATTERN_NAMES } from '../rug/RugDefinition.js';
import { dress } from './HudMaterials.js';

// What is still left, in tool order. The rug itself shows progress; this answers "what next?".
const REMAINING = [
  ['blood', 'Sangue', '1 fria'],
  ['dirt', 'Sujeira', '1'],
  ['stain', 'Manchas', '2+3'],
  ['rinse', 'Enxágue', '1'],
  ['wet', 'Secagem', '4+5'],
];

// One responsive game HUD owns identity, remaining work and career positioning.
export class WorkshopHeader {
  constructor(scene,root,career) {
    this.scene=scene;
    this.element=document.createElement('header');this.element.className='game-header';
    this.element.setAttribute('aria-label','Estado da oficina e do serviço');
    const brand=document.createElement('div');brand.className='workshop-brand hud-plate';
    brand.innerHTML='<div><small></small><h1></h1><p class="workpiece-name"></p></div><button class="header-new-job" aria-controls="workshop-commands" aria-expanded="false">Menu</button>';
    brand.querySelector('small').textContent=scene.devMode?'RUG LAB · TESTE':'RUG LAB';
    this.commands = brand.querySelector('button');
    const next = document.createElement('button'); next.textContent='Nova peça'; next.title='Nova peça · R';
    next.onclick = () => scene.resetRug(); root.querySelector('.utility-rail').prepend(next);
    const progress=root.querySelector('.job-progress');progress.classList.add('hud-plate','remaining-plate');
    progress.innerHTML='<div class="remaining-heading"><span>FALTA</span><strong class="remaining-note"></strong></div>'
      +'<ol class="remaining-list"></ol>'
      +'<div class="sr-only"><span class="restoration-value"></span><progress max="100" value="0" aria-label="Restauração do tapete"></progress><span class="job-status"></span><span class="job-dry"></span></div>';
    this.items=new Map();
    for(const [kind,label,keys] of REMAINING){
      const item=document.createElement('li');item.dataset.kind=kind;
      item.innerHTML='<span class="remaining-check" aria-hidden="true"></span><b></b><kbd></kbd><i aria-hidden="true"><u></u></i>';
      item.querySelector('b').textContent=label;item.querySelector('kbd').textContent=keys;
      progress.querySelector('.remaining-list').append(item);this.items.set(kind,{item,bar:item.querySelector('u'),peak:0,state:''});
    }
    this.note=progress.querySelector('.remaining-note');
    career.hud.classList.add('hud-plate');
    this.element.append(brand,progress,career.hud);root.append(this.element);
    // Diegetic: loose objects on the floor around the rug: the work order on a clipboard,
    // a taped to-do slip (checked off in pencil) and the cash tin with the employee badge.
    this.element.classList.add('hud-objects');
    progress.querySelector('.remaining-heading > span').textContent='A FAZER';
    const badge=document.createElement('div');badge.className='career-badge';badge.setAttribute('aria-hidden','true');
    badge.innerHTML='<span class="badge-photo"></span><span class="badge-holes"></span>';
    career.hud.prepend(badge);
    requestAnimationFrame(()=>{dress(brand,'clipboard');dress(progress,'paper');dress(career.hud,'tin');});
    this.updateIdentity();
  }
  updateIdentity(){
    const name=this.element.querySelector('.workpiece-name');
    const job = this.scene.job;
    this.element.querySelector('h1').textContent = job.commission?.client || PATTERN_NAMES[job.patternType] || 'Tapete artesanal';
    const profile = fiberProfile(job);
    name.textContent = (PATTERN_NAMES[job.patternType] || 'Peça artesanal')+(profile ? ' · '+profile.label : '');
    name.title='Peça '+this.scene.job.seed.toString(16).toUpperCase()+' · Desenho '+job.designTier+'/6';
    for(const entry of this.items.values()){entry.peak=0;entry.state='';}
    this.stampedStart=false;
    this.items.get('blood').item.hidden=!job.bloodProfile;
  }
  updateProgress(progress){
    const value=this.element.querySelector('.restoration-value');
    if(this.lastProgress!==progress.total){value.textContent='Restauração '+progress.total+'%';this.lastProgress=progress.total;}
    this.element.classList.toggle('is-restored',progress.complete);
  }
  updateRemaining(summary,complete){
    const {counts,active}=summary;
    const blocking=counts.stain+counts.dirt+(counts.blood||0);
    let open=0,justDone=null,next=null;
    for(const [kind,entry] of this.items){
      const remaining=active?counts[kind]/active:0;
      entry.peak=Math.max(entry.peak,remaining);
      // Rinse and drying only count as done once nothing dirty can still flow onto them.
      const done=complete||(counts[kind]===0&&(kind==='dirt'||kind==='stain'||kind==='blood'||blocking===0));
      if(entry.item.hidden)continue;
      const state=done?'done':counts[kind]?'active':'waiting';
      if(state!=='done'){open++;if(!next)next=kind;}
      if(entry.state!==state){if(entry.state==='active'&&state==='done')justDone=kind;entry.item.dataset.state=state;entry.state=state;}
      entry.bar.style.width=(done?0:entry.peak?Math.max(6,remaining/entry.peak*100):100)+'%';
    }
    if(!this.stampedStart&&active&&next){this.stampedStart=true;this.stamp?.start(next);}
    else if(justDone)this.stamp?.done(justDone,complete?null:next);
    const note=complete?'Pronto!':open===1?'Última etapa':'';
    if(this.note.textContent!==note)this.note.textContent=note;
  }
}
