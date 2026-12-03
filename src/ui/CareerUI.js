import { UPGRADES, XP_STEPS } from '../career/CareerProgression.js';

export const money = n => 'R$ '+Math.round(n).toLocaleString('pt-BR');
export class CareerUI {
  constructor(scene,root,rail) {
    this.scene=scene;this.career=scene.career;this.displayMoney=this.career.state.money;
    this.hud=document.createElement('div');this.hud.className='career-hud';
    this.hud.innerHTML='<span class="career-rank"></span><strong class="career-money"></strong><div class="career-xp"><i></i></div><small class="career-contract"></small>';
    root.append(this.hud);
    this.button=document.createElement('button');this.button.textContent='Oficina · U';this.button.className='career-open';rail.prepend(this.button);
    this.dialog=document.createElement('dialog');this.dialog.className='career-dialog';
    this.dialog.innerHTML='<header><div><small>RUG LAB / EQUIPAMENTO TÉCNICO</small><h2>Bancada de melhorias</h2></div><button aria-label="Fechar oficina">Fechar</button></header><div class="career-ledger"></div><p class="career-goal"></p><div class="upgrade-grid"></div><footer class="career-notice" role="status"></footer>';
    root.append(this.dialog);
    this.toast=document.createElement('div');this.toast.className='career-toast';this.toast.hidden=true;this.toast.setAttribute('role','status');root.append(this.toast);
    this.button.onclick=()=>this.open();this.dialog.querySelector('header button').onclick=()=>this.dialog.close();
    this.dialog.addEventListener('close',()=>scene.restorationUI.resumeControls());
    this.timer=null;scene.events.once('shutdown',()=>clearTimeout(this.timer));
  }
  open(){
    if(this.dialog.open)return;
    this.scene.controller.stop();this.scene.controller.enabled=false;this.scene.input.keyboard.enabled=false;
    this.scene.workshopAudio.start();this.renderShop();this.dialog.showModal();
  }
  renderShop(){
    const c=this.career;
    this.dialog.querySelector('.career-ledger').textContent=`${c.rank} · Nível ${c.level}  /  ${money(c.state.money)} em caixa  /  ${c.state.jobs} serviços concluídos`;
    const next=XP_STEPS[c.level];
    this.dialog.querySelector('.career-goal').textContent=next?`PRÓXIMA CONQUISTA  /  ${next-c.state.xp} XP para o nível ${c.level+1}. Cada serviço rende ${c.contract.xp} XP.`:'REPUTAÇÃO MÁXIMA / Continue restaurando sua coleção.';
    const grid=this.dialog.querySelector('.upgrade-grid');grid.replaceChildren();
    for(const u of UPGRADES){
      const offer=c.offer(u.id),card=document.createElement('article');card.className='upgrade-card';
      const index=document.createElement('small');index.textContent=`${u.icon} / ${offer.installed?'MK '+(offer.installed+1):'PADRÃO'}`;
      const title=document.createElement('h3');title.textContent=u.name;
      const detail=document.createElement('p');detail.textContent=offer.next?.detail||'Configuração máxima instalada.';
      const dots=document.createElement('div');dots.className='upgrade-slots';dots.textContent='● '+(offer.installed>=1?'●':'○')+' '+(offer.installed>=2?'●':'○');
      const button=document.createElement('button');
      button.disabled=!offer.next||offer.locked||!offer.affordable;
      button.textContent=!offer.next?'Instalado ✓':offer.locked?`Libera no nível ${offer.next.level}`:offer.affordable?`Instalar · ${money(offer.next.cost)}`:`Faltam ${money(offer.next.cost-c.state.money)}`;
      button.onclick=()=>{
        if(!c.purchase(u.id))return;
        this.scene.applyEquipment();this.scene.workshopAudio.playCue('purchase');
        this.notify(`${u.name} · MK ${c.state.upgrades[u.id]+1} instalado`);
        this.renderShop();this.update();this.scene.restorationUI.refreshInspection();
      };
      card.append(index,title,detail,dots,button);grid.append(card);
    }
    this.dialog.querySelector('.career-notice').textContent=c.persistent?'Melhorias permanentes neste navegador. Dinheiro recebido ao concluir 100%.':'Armazenamento indisponível: carreira válida apenas nesta sessão.';
  }
  update(pending=0){
    const c=this.career,remaining=c.state.money-this.displayMoney;
    this.displayMoney=Math.abs(remaining)<1?c.state.money:this.displayMoney+remaining*.24;
    this.hud.querySelector('.career-money').textContent=money(this.displayMoney);
    this.hud.querySelector('.career-rank').textContent=`NV ${c.level} · ${c.rank}`;
    const low=XP_STEPS[c.level-1],high=XP_STEPS[c.level]||low+1;
    this.hud.querySelector('.career-xp i').style.width=(c.level===6?100:Math.min(100,(c.state.xp-low)/(high-low)*100))+'%';
    const nextXP = XP_STEPS[c.level];
    this.hud.querySelector('.career-contract').textContent = nextXP ? (nextXP-c.state.xp)+' XP até o nível '+(c.level+1) : c.state.jobs+' serviços concluídos';
  }
  notify(text){
    clearTimeout(this.timer);this.toast.textContent=text;this.toast.hidden=false;
    this.timer=setTimeout(()=>{this.toast.hidden=true;},3600);
  }
  complete(reward){
    this.scene.workshopAudio.playCue(reward.leveled?'level':'complete');
    if(reward.leveled){
      const unlocked = UPGRADES.filter(u=>u.levels.some(item=>item.level===reward.level)).map(u=>u.name);
      this.scene.restorationUI.finishSubtitle.textContent = 'Nível '+reward.level+' · '+reward.rank+'. Suas passadas ganharam alcance e força.'+(unlocked.length?' Na bancada: '+unlocked.join(', ')+'.':'');
    }
  }
}
