import { tapeSfx } from '../audio/TapeSfx.js';
import { content } from '../content/ContentRegistry.js';
import { GAME_CONFIG } from '../core/GameConfig.js';
import { gameEvents } from '../campaign/GameEvents.js';
import { music } from '../audio/music/MusicEngine.js';
import { jobProgress, RestorationSectors } from '../rug/JobProgress.js';
import { WallpaperUI } from './WallpaperUI.js';
import { CareerUI, money } from './CareerUI.js';
import { inspectionSummary } from '../rug/RugInspection.js';
import { WorkshopHeader } from './WorkshopHeader.js';
import { StepStamp } from './StepStamp.js';
import { ContractUI } from './ContractUI.js';
import { captureRug, createComparison, isRestoredPhoto } from './RestorationPresentation.js';
import { DevMenu } from './DevMenu.js';
import { WorkshopDock } from './WorkshopDock.js';
import { controlButton } from './WorkshopControls.js';

export function galleryRequest(mode, record, factory = indexedDB, databaseName = 'rug-lab-gallery') {
  return new Promise((resolve, reject) => {
    const open = factory.open(databaseName, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('photos', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('photos', mode === 'save' ? 'readwrite' : 'readonly');
      const store = tx.objectStore('photos');
      const request = mode === 'save' ? store.put(record) : store.getAll();
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('Armazenamento indisponível')); };
    };
  });
}

export class RestorationUI {
  constructor(scene) {
    this.scene = scene;
    this.galleryName = scene.devMode ? 'rug-lab-dev-gallery' : 'rug-lab-gallery';
    this.root = document.createElement('section');
    this.root.className = 'restoration-ui';
    this.root.innerHTML = '<div class="job-progress" aria-live="polite"><span class="job-status"></span><progress max="100" value="0" aria-label="Restauração do tapete"></progress></div><button class="gallery-open">Galeria</button><div class="job-finish" hidden><strong>100% · Tapete restaurado!</strong><span>Limpo, seco e com as cores de volta.</span><div><button class="save-photo">Salvar foto na galeria</button><button class="next-rug">Próximo · campainha</button></div><small class="save-status" role="status"></small></div><dialog class="gallery-dialog"><header><h2>Tapetes restaurados</h2><button class="gallery-close" aria-label="Fechar galeria">Fechar</button></header><p>Fotos salvas apenas neste navegador e dispositivo.</p><div class="gallery-grid"></div></dialog>';
    document.body.append(this.root);
    this.xrayButton = document.createElement('button');
    this.xrayButton.className = 'xray-toggle';
    this.xrayButton.textContent = 'Raio X · X';
    this.xrayButton.setAttribute('aria-pressed','false');
    this.xrayButton.onclick = () => this.toggleXray();
    this.xrayLegend = document.createElement('div');
    this.xrayLegend.className = 'xray-legend'; this.xrayLegend.hidden = true;
    this.xrayLegend.innerHTML = '<strong>RAIO X</strong><span style="color:#ff3649">● Manchas profundas · produto</span><span style="color:#ffb729">● Sujeira comum · pressão</span><span style="color:#cb72ff">● Produto/espuma · enxágue</span><span style="color:#37aaf9">● Umidade · aspirador</span><span>Verde escuro = pronto</span>';
    this.root.append(this.xrayButton,this.xrayLegend);
    this.soundButton=document.createElement('button');
    this.soundButton.className='sound-toggle';
    this.soundButton.onclick=()=>this.toggleSound();
    this.root.append(this.soundButton);this.updateSoundLabel();
    this.wallpaper=new WallpaperUI(scene,this.root);
    this.fullscreen=document.createElement('button');this.fullscreen.className='fullscreen-toggle';
    this.fullscreen.textContent='Tela cheia';this.fullscreen.onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
      catch{this.fullscreen.title='Use F11 para tela cheia';}
    };this.root.append(this.fullscreen);
    this.utilityRail=document.createElement('nav');
    this.utilityRail.className='utility-rail';
    this.utilityRail.setAttribute('aria-label','Controles do ateliê');
    this.utilityRail.append(this.root.querySelector('.gallery-open'),this.xrayButton,this.wallpaper.button || this.root.querySelector('.wallpaper-open'),this.soundButton,this.fullscreen);
    this.root.append(this.utilityRail);
    this.utilityRail.append(this.xrayLegend);
    this.careerUI=new CareerUI(scene,this.root,this.utilityRail);
    this.contracts=new ContractUI(scene,this.root,this.utilityRail);
    controlButton(this.contracts.button,'orders','Serviços','C');
    controlButton(this.careerUI.button,'workshop','Oficina','U');
    controlButton(this.root.querySelector('.gallery-open'),'gallery','Galeria','G');
    controlButton(this.fullscreen,'fullscreen','Tela cheia','F');
    this.header=new WorkshopHeader(scene,this.root,this.careerUI);
    this.header.stamp=new StepStamp();
    scene.events.once('shutdown',()=>this.header.stamp.destroy());
    this.utilityRail.id = 'workshop-commands';
    this.utilityRail.hidden = true;
    const commands = this.header.commands;
    commands.onclick = () => this.showCommands(this.utilityRail.hidden);
    scene.input.on('pointerdown', () => this.showCommands(false));
    this.utilityRail.addEventListener('click', event => {
      if (event.target.closest('button') && !this.xrayLegend.contains(event.target) && !this.xrayButton.contains(event.target)) this.showCommands(false);
    });
    this.devMenu = new DevMenu(scene, this.root, this.utilityRail);
    this.dock=new WorkshopDock(scene,this.root);
    this.inspectionFilter='all';
    this.xrayLegend.innerHTML='<strong>DIAGNÓSTICO / X</strong><div class="scan-filters"></div><p class="scan-summary"></p><p class="scan-advice"></p><small>Vermelho: manchas · Âmbar: sujeira<br>Roxo: enxágue · Azul: água<br>Áreas sem destaque estão prontas.</small>';
    for(const [key,label] of [['all','Tudo'],['stain','Manchas'],['dirt','Sujeira'],['rinse','Resíduos'],['wet','Umidade'],['auto','Auto']]){
      const b=document.createElement('button');b.textContent=label;b.dataset.filter=key;
      b.onclick=()=>{this.inspectionFilter=key;this.refreshInspection();};this.xrayLegend.querySelector('.scan-filters').append(b);
    }
    this.root.querySelector('.gallery-dialog header h2').textContent='Álbum de restaurações';
    this.root.querySelector('.gallery-dialog header').insertAdjacentHTML('beforebegin','<small class="album-number">RUG LAB / ARQUIVO DE TRABALHOS</small>');
    this.root.querySelector('.job-finish strong').textContent='SERVIÇO CONCLUÍDO';
    this.finishReceipt=document.createElement('div');this.finishReceipt.className='finish-receipt';this.root.querySelector('.job-finish > div').before(this.finishReceipt);
    this.status = this.root.querySelector('.job-status');
    this.dryStatus = this.root.querySelector('.job-dry');
    this.bar = this.root.querySelector('progress');
    this.finish = this.root.querySelector('.job-finish');
    this.save = this.root.querySelector('.save-photo');
    this.message = this.root.querySelector('.save-status');
    this.dialog = this.root.querySelector('.gallery-dialog');
    this.finishSubtitle=this.finish.querySelector('span');
    const details=document.createElement('div');details.className='result-details';details.append(...this.finish.children);
    const collectionActions=document.createElement('div');collectionActions.className='result-collection-actions';
    for(const [label,action] of [['Galeria · G',()=>this.openGallery()],['Oficina · U',()=>this.careerUI.open()]]){const button=document.createElement('button');button.textContent=label;button.onclick=action;collectionActions.append(button);}
    details.append(collectionActions);
    this.comparisonHost=document.createElement('div');this.comparisonHost.className='result-photo';this.finish.append(this.comparisonHost,details);
    this.comparisonDialog=document.createElement('dialog');this.comparisonDialog.className='comparison-dialog';
    this.comparisonDialog.innerHTML='<header><h2>Transformação da peça</h2><button aria-label="Fechar comparação">Fechar</button></header><div class="saved-comparison"></div>';
    this.root.append(this.comparisonDialog);this.comparisonDialog.querySelector('button').onclick=()=>this.comparisonDialog.close();
    this.comparisonDialog.addEventListener('close',()=>this.resumeControls());
    this.root.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || !scene.controller.down) scene.controller.stop();
    });
    this.save.onclick = () => this.savePhoto();
    this.root.querySelector('.next-rug').onclick = () => scene.resetRug();
    this.root.querySelector('.gallery-open').onclick = () => this.openGallery();
    this.root.querySelector('.gallery-close').onclick = () => this.dialog.close();
    this.dialog.addEventListener('close', () => this.resumeControls());
    scene.events.once('shutdown', () => this.root.remove());
  }

  reset() {
    this.complete = false;
    this.delivering = false;
    this.root.querySelector('.job-finish strong').textContent = 'SERVIÇO CONCLUÍDO';
    this.dock.setLuminol(false); this.dock.setTemp(this.scene.waterTemp);
    this.nextProgressCheck = 0;
    this.lastMilestone = null;
    this.sectors = new RestorationSectors(this.scene.simulation);
    this.header.updateIdentity();
    this.finish.hidden = true;
    this.dock.element.inert = false;
    this.finishSubtitle.textContent='Limpo, seco e com as cores de volta.';
    this.comparisonHost.replaceChildren();this.afterImage=null;
    this.save.disabled = false;
    this.save.textContent = 'Salvar foto na galeria';
    this.message.textContent = '';
    this.scene.controller.enabled = true;
    this.setXray(false);
    try{this.beforeImage=captureRug(this.scene.rugRenderer);}catch{this.beforeImage=null;}
    this.wallpaper.button.disabled=true;controlButton(this.wallpaper.button,'wallpaper','Exportar','E');
    this.wallpaper.button.title='Restaure 100% da peça para exportar';this.wallpaper.button.setAttribute('aria-label','Wallpaper bloqueado · conclua 100%');
    this.update();
  }

  resumeControls(){
    const blocked=!!this.root.querySelector('dialog[open]');
    this.scene.input.keyboard.enabled=!blocked;this.scene.controller.enabled=!blocked&&!this.complete;
  }

  setXray(enabled) {
    this.scene.rugRenderer.xray = enabled;
    this.xrayButton.setAttribute('aria-pressed',String(enabled));
    controlButton(this.xrayButton,'xray','Raio X','X');
    this.xrayLegend.hidden = !enabled;
    this.refreshInspection();
  }

  showCommands(open) {
    this.utilityRail.hidden = !open;
    this.header.commands.setAttribute('aria-expanded', String(open));
  }

  toggleXray() { this.setXray(!this.scene.rugRenderer.xray); this.showCommands(this.scene.rugRenderer.xray); }

  refreshInspection(){
    if(!this.scene.rugRenderer.xray)return;
    const scanner=this.scene.career.state.upgrades.scanner||0;
    const auto=this.inspectionFilter==='auto';
    const filter=auto&&scanner?({hose:'dirt',product:'stain',rotary:'stain',brush:'stain',squeegee:'wet',vacuum:'wet'}[this.scene.controller.activeTool]):auto?'all':this.inspectionFilter;
    const summary=inspectionSummary(this.scene.simulation,filter);
    this.scene.rugRenderer.xrayFilter=filter;
    this.scene.rugRenderer.xrayHotspot=scanner>=2?summary.hotspot:null;
    this.xrayLegend.querySelector('.scan-summary').textContent=`${summary.percent}% da área ainda precisa de atenção`;
    const target=filter==='all'?['stain','dirt','rinse','wet'].find(k=>summary.counts[k]>0):filter;
    this.xrayLegend.querySelector('.scan-advice').textContent=summary.percent?({stain:'02 PRODUTO + 03 ROTATIVA · molhe e deixe agir.',dirt:'01 PRESSÃO · solte e leve a sujeira para fora.',rinse:'01 PRESSÃO · enxágue produto e espuma.',wet:'04 RODO → 05 ASPIRADOR · finalize a secagem.'}[target]):'Inspeção limpa. Confira a conclusão do serviço.';
    for(const b of this.xrayLegend.querySelectorAll('button')){b.setAttribute('aria-pressed',String(b.dataset.filter===this.inspectionFilter));b.disabled=b.dataset.filter==='auto'&&!scanner;b.title=b.disabled?'Desbloqueie o Scanner MK 2 na oficina':'';}
  }

  updateSoundLabel(){
    const enabled=!this.scene.workshopAudio.muted;
    controlButton(this.soundButton,'sound',enabled?'Som':'Mudo','M');
    this.soundButton.title=enabled?'Som ligado · M':'Som desligado · M';this.soundButton.setAttribute('aria-label',this.soundButton.title);
    this.soundButton.setAttribute('aria-pressed',String(enabled));
  }

  toggleSound(){this.scene.workshopAudio.setMuted(!this.scene.workshopAudio.muted);this.updateSoundLabel();}

  update() {
    if (this.delivering) return;
    if (this.complete) {this.careerUI.update(this.scene.career.contract.value);return;}
    const now=performance.now();
    if(now<this.nextProgressCheck)return;
    this.nextProgressCheck=now+150;
    const p = jobProgress(this.scene.simulation, this.sectors);
    const revealed = this.sectors.reveal();
    const pending=this.scene.career.observe(p);this.careerUI.update(pending);this.refreshInspection();
    if (!p.complete && revealed.length) {
      for (const spot of revealed) this.scene.visuals.feedback.reveal(spot);
    }
    const label = p.complete ? 'Peça restaurada' : 'Limpeza '+p.clean+'%';
    const dry = 'Secagem '+p.dry+'%';
    if (this.dryStatus.textContent !== dry) this.dryStatus.textContent = dry;
    this.header.updateProgress(p);
    if (this.status.textContent !== label) this.status.textContent = label;
    this.bar.value = p.total;
    // One shared scan answers "what is left" for the HUD list and the last-area finder.
    const summary = inspectionSummary(this.scene.simulation, 'all');
    this.header.updateRemaining(summary, p.complete);
    this.scene.guidance?.setSummary(summary);
    this.scene.remainingShare = summary.share;
    // No percentage celebrations: the reward is the stripe itself and a small cue per finished sector.
    if (!p.complete && revealed.length) {
      const bounds = this.scene.rugBounds;
      this.scene.workshopAudio.playCue('sector', bounds.x + revealed[0].x * bounds.width);
      music.resolve(.5); // the score cadences home with the cleared sector
    }
    if (p.complete) {
      gameEvents.emit('rug_restored');
      if (this.scene.job.night) { this.deliver(false); return; }
      this.showFinish(p);
    }
  }

  // Night jobs: the client comes back (on completion or at 06:00) and shines the lamp.
  deliver(forced) {
    if (this.complete || this.delivering) return;
    const scene = this.scene;
    this.delivering = true;
    scene.controller.stop(); scene.controller.enabled = false;
    this.dock.element.inert = true;
    scene.luminol.setActive(true);
    tapeSfx.press();
    const b = scene.rugBounds;
    scene.tweens.killTweensOf(scene.milestoneText);
    scene.milestoneText.setText(forced ? '06:00 · O CLIENTE CHEGOU' : 'O CLIENTE ACENDE A LANTERNA')
      .setPosition(b.centerX, b.y - 18).setOrigin(.5, 1).setAlpha(1).setVisible(true);
    music.setTension(1);
    setTimeout(() => {
      if (!this.delivering) return;
      const p = jobProgress(scene.simulation);
      const evidence = scene.simulation.bloodEvidence();
      let verdict = evidence.visible > .003 ? 'visible' : evidence.traces > .008 ? 'traces' : 'clean';
      if (verdict === 'clean' && !p.complete) verdict = 'traces';
      const base = { clean: 1.25, traces: .5, visible: 0 }[verdict];
      const multiplier = verdict === 'visible' ? 0 : base * (p.complete ? 1 : Math.max(.2, p.total / 100));
      const story = scene.job.commission?.caseId ? content.get('cases', scene.job.commission.caseId) : null;
      scene.luminol.setActive(false);
      scene.milestoneText.setVisible(false);
      this.delivering = false;
      this.showFinish(p, { verdict, multiplier, evidence, forced, story });
    }, GAME_CONFIG.blood.luminolHold * 1000);
  }

  showFinish(p, delivery = null) {
      if (!this.complete) music.resolve(delivery?.verdict === 'visible' ? .5 : 1);
      this.complete = true;
      this.scene.controller.stop();
      this.scene.controller.enabled = false;
      this.finish.hidden = false;
      this.dock.element.inert = true;
      this.scene.visuals.feedback.reset();
      this.wallpaper.button.disabled=false;controlButton(this.wallpaper.button,'wallpaper','Exportar','E');
      try{this.afterImage=captureRug(this.scene.rugRenderer,true);this.comparisonHost.replaceChildren(createComparison(this.beforeImage,this.afterImage));}
      catch{this.comparisonHost.textContent='Peça restaurada. Salve a foto para sua coleção.';}
      this.scene.tweens.killTweensOf(this.scene.milestoneText);this.scene.milestoneText.setVisible(false);
      // Campaign: the rug goes to the door; payment waits for the decision there (settle).
      if (this.scene.director?.visit) {
        this.pending = { p, delivery };
        this.root.querySelector('.job-finish strong').textContent = delivery?.forced ? '06:00 · NA PORTA' : 'PEÇA PRONTA';
        this.finishSubtitle.textContent = 'O cliente espera na porta.';
        this.finishReceipt.textContent = '';
        this.scene.director.handOff(this.pending);
        return;
      }
      this.pay(p, delivery);
  }

  // Payment (sandbox jobs right away; campaign jobs after the door decision).
  pay(p, delivery) {
      if (delivery) {
        const c = this.scene.career.contract, story = delivery.story;
        const reward = this.scene.career.deliver({ multiplier: delivery.multiplier, verdict: delivery.verdict, caseId: story?.id, sets: story?.sets });
        this.root.querySelector('.job-finish strong').textContent = delivery.forced ? 'ENTREGUE ÀS 06:00' : 'ENTREGUE';
        this.finishSubtitle.textContent = story?.verdicts?.[delivery.verdict] || ({ clean: 'Nenhum vestígio. Pagamento em dinheiro.', traces: 'A lanterna acendeu. Pagamento pela metade.', visible: 'Ele viu o sangue. Nenhum pagamento.' })[delivery.verdict];
        const pct = (v) => (v * 100).toFixed(1).replace('.', ',') + '%';
        if (reward) {
          this.finishReceipt.textContent = `${c.client || 'RUG LAB'}\n${c.name}\nLUMINOL · vestígios ${pct(delivery.evidence.traces)} · sangue ${pct(delivery.evidence.visible)}\n+ ${money(reward.money)} RECEBIDOS\n+ ${reward.xp} XP  /  NV ${reward.level}\n${reward.leveled ? 'NOVO NÍVEL · ' + reward.rank + '\n' : ''}${{ clean: 'SEM RASTRO', traces: 'SUSPEITA +1', visible: 'SUSPEITA +3' }[delivery.verdict]}`;
          this.careerUI.complete(reward);
        }
        return;
      }
      const reward=this.scene.career.finish(p);
      return reward&&(()=>{if(reward){this.finishReceipt.textContent=`${this.scene.career.contract.client||'RUG LAB'}\n${this.scene.career.contract.name}\n+ ${money(reward.money)} RECEBIDOS\n+ ${reward.xp} XP  /  NV ${reward.level}\n${reward.leveled?'NOVO NÍVEL · '+reward.rank+'\n':''}100% limpo · seco · restaurado`;this.careerUI.complete(reward);}return reward;})();
  }

  settle(pending, result) {
    this.pay(pending.p, pending.delivery);
    if (result.text) this.finishSubtitle.textContent = result.text;
    if (result.suspicion) this.finishReceipt.textContent += `\nSUSPEITA +${result.suspicion}`;
    this.pending = null;
  }

  // A door decision without payment (shot, reported, refused).
  settleWithout(result, stage) {
    if (stage !== 'delivery') return;
    const title = { shot_guilty: 'FITA CORTADA', shot_innocent: 'FITA CORTADA', police: 'POLÍCIA NA PORTA', refused: 'DEVOLVIDO' }[result.key] || 'ENCERRADO';
    this.root.querySelector('.job-finish strong').textContent = title;
    this.finishSubtitle.textContent = result.text || '';
    this.finishReceipt.textContent = 'SEM PAGAMENTO' + (result.suspicion ? `\nSUSPEITA +${result.suspicion}` : '');
    this.careerUI.update(0);
    this.pending = null;
  }

  async savePhoto() {
    if (!this.complete || !jobProgress(this.scene.simulation).complete || this.save.disabled) return;
    this.save.disabled = true;
    this.message.textContent = 'Salvando…';
    const job = this.scene.job;
    try {
      const record = { id: job.designId ?? job.seed, definition: job, date: new Date().toISOString(), reward:this.scene.career.contract.value,
        restored:true,completion:100,client:this.scene.career.contract.client,beforeImage:this.beforeImage,
        image:this.afterImage||captureRug(this.scene.rugRenderer,true) };
      await galleryRequest('save', record, indexedDB, this.galleryName);
      if (this.scene.job !== job) return;
      this.save.textContent = 'Foto salva ✓';
      this.message.textContent = 'Sua foto está na Galeria. Pode ir para o próximo tapete.';
    } catch {
      if (this.scene.job !== job) return;
      this.save.disabled = false;
      this.message.textContent = 'Não foi possível salvar: armazenamento cheio ou bloqueado. Tente novamente.';
    }
  }

  async openGallery() {
    this.scene.controller.stop();
    this.scene.controller.enabled = false;
    this.scene.input.keyboard.enabled = false;
    this.dialog.showModal();
    const grid = this.root.querySelector('.gallery-grid');
    grid.textContent = 'Carregando fotos…';
    try {
      const records = (await galleryRequest('list', null, indexedDB, this.galleryName)).filter(isRestoredPhoto);
      grid.replaceChildren();
      if (!records.length) grid.textContent = 'Sua galeria está vazia. Limpe e aspire todo o tapete; ao chegar a 100%, salve a foto aqui.';
      for (const record of records.sort((a,b) => b.date.localeCompare(a.date))) {
        const card = document.createElement('figure');
        const img = document.createElement('img');
        img.src = record.image; img.alt = 'Tapete restaurado ' + record.id;
        const caption = document.createElement('figcaption');
        caption.textContent = 'PEÇA '+String(record.id).slice(-6)+' / '+new Date(record.date).toLocaleDateString('pt-BR')+' · 100%'+(record.reward?' · '+money(record.reward):'');
        const download = document.createElement('a');
        download.href = record.image; download.download = 'rug-lab-' + record.id + '.png'; download.textContent = 'Baixar foto';
        const wallpaper=document.createElement('button');wallpaper.textContent='Wallpaper · até 4K';
        wallpaper.onclick=()=>this.wallpaper.open(record.definition,true);
        card.append(img, caption, download, wallpaper); grid.append(card);
        if(record.beforeImage){const compare=document.createElement('button');compare.textContent='Antes / depois';compare.onclick=()=>{this.comparisonDialog.querySelector('.saved-comparison').replaceChildren(createComparison(record.beforeImage,record.image));this.comparisonDialog.showModal();};card.append(compare);}
      }
    } catch { grid.textContent = 'A galeria não pôde acessar o armazenamento deste navegador.'; }
  }
}
