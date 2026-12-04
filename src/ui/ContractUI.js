import { availableCommissions, commissionRug, quoteContract } from '../career/ContractCatalog.js';
import { DESIGN_LEVELS, PATTERN_NAMES } from '../rug/RugDefinition.js';
import { money } from './CareerUI.js';

export class ContractUI {
  constructor(scene,root,rail){
    this.scene=scene;this.root=root;
    const button=document.createElement('button');this.button=button;button.textContent='Livro de serviços · C';button.onclick=()=>this.open(false);rail.prepend(button);
    this.dialog=document.createElement('dialog');this.dialog.className='contract-dialog';
    this.dialog.innerHTML='<header><div><small>RUG LAB / LIVRO DE SERVIÇOS</small><h2>Ordens de restauração</h2></div><button aria-label="Fechar ordens de serviço">Fechar</button></header><p class="contract-note"></p><div class="contract-orders"></div>';
    root.append(this.dialog);this.dialog.querySelector('header button').onclick=()=>this.dialog.close();
    this.dialog.addEventListener('close',()=>scene.restorationUI.resumeControls());
  }
  offerBatch(scene) {
    const level = scene.career.level;
    const current = scene.job;
    if (this.offers?.level !== level || this.offers.current !== current) {
      const eligible = availableCommissions(level);
      const start = (scene.career.state.nextJob || 0) % eligible.length;
      const designs = scene.designSequence.reserve(level, Math.min(3, eligible.length), current)
        .then(jobs => jobs.map((job, index) => commissionRug(job, level, (start + index) % eligible.length)));
      this.offers = {level, current, designs};
    }
    return this.offers.designs;
  }

  async open(board=true){
    if(this.dialog.open)return;
    const scene=this.scene;scene.controller.stop();scene.controller.enabled=false;scene.input.keyboard.enabled=false;
    const orders=this.dialog.querySelector('.contract-orders');orders.replaceChildren();
    this.dialog.querySelector('h2').textContent=board?'Escolha o próximo serviço':'Seu serviço atual';
    this.dialog.querySelector('.contract-note').textContent=board?(scene.restorationUI.complete?'Pagamento recebido. Escolha uma nova história para restaurar.':'Aceitar outro serviço abandona o tapete atual sem pagamento. Fechar mantém seu trabalho.'):'Cada peça chega com sujeira diferente. Restaure 100%: limpe, enxágue e seque para liberar pagamento, galeria e wallpaper.';
    this.dialog.showModal();
    const request = this.renderRequest = Symbol();
    let jobs;
    if (board) {
      orders.textContent = 'Preparando as próximas peças…';
      try { jobs = await this.offerBatch(scene); }
      catch (error) {
        if (this.renderRequest === request) {
          this.offers = undefined;
          orders.textContent = error instanceof RangeError ? error.message : 'Os serviços estão indisponíveis. Abra o quadro novamente.';
        }
        return;
      }
      if (!this.dialog.open || this.renderRequest !== request) return;
      orders.replaceChildren();
    } else jobs = [scene.job];
    for(const job of jobs){
      const quote=board?quoteContract(job,scene.career.level):scene.career.contract;
      const c=job.commission,card=document.createElement('article');card.className='contract-order';
      const client=document.createElement('small');client.textContent=c?.client||'Cliente do ateliê';
      const title=document.createElement('h3');title.textContent=c?.title||quote.name;
      const story=document.createElement('blockquote');story.textContent=c?.story||'Uma nova peça para restaurar.';
      const soil=document.createElement('p');soil.textContent=c?.soil||'Sujeira acumulada · manchas profundas';
      const receipt=document.createElement('strong');receipt.textContent=money(quote.value)+' / '+quote.xp+' XP';
      const detail=document.createElement('span');
      detail.textContent=job.designTier
        ? `${PATTERN_NAMES[job.patternType]} · ${DESIGN_LEVELS[job.designTier - 1]}`
        : (PATTERN_NAMES[job.patternType] || 'Tapete artesanal');
      card.append(client,title,story,soil,receipt,detail);
      if(board){const accept=document.createElement('button');accept.textContent='Aceitar serviço';accept.onclick=()=>{
        if (!this.dialog.open) return;
        this.offers = undefined;
        this.dialog.close();
        scene.resetRug(job);
      };card.append(accept);}
      orders.append(card);
    }
  }
}
