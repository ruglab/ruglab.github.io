import { CareerProgression, RANKS, UPGRADES, XP_STEPS } from '../career/CareerProgression.js';
import { commissionRug } from '../career/ContractCatalog.js';
import { createCareerRugDefinition, PATTERN_NAMES } from '../rug/RugDefinition.js';
import { MOBILE_CHANNELS } from '../rug/RugSimulation.js';

export class DevMenu {
  constructor(scene, root, rail) {
    this.scene = scene;
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'dev-dialog';
    this.dialog.setAttribute('aria-label','Laboratório de testes');
    this.dialog.innerHTML = '<header><h2>Laboratório de testes</h2><button>Fechar</button></header>';
    this.dialog.querySelector('button').onclick = () => this.dialog.close();
    this.dialog.addEventListener('close', () => scene.restorationUI.resumeControls());
    const entry = document.createElement('button');
    entry.textContent = 'Laboratório';
    entry.title = 'Laboratório de testes · F8';
    entry.onclick = () => this.open();
    rail.append(entry);
    root.append(this.dialog);
    const shortcut = (event) => {
      if (event.key !== 'F8' || event.repeat || root.querySelector('dialog[open]')) return;
      event.preventDefault();
      this.open();
    };
    window.addEventListener('keydown', shortcut);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', shortcut));
    if (!scene.devMode) {
      this.dialog.insertAdjacentHTML('beforeend','<p>Abra uma oficina de teste em outra aba. O caixa e as fotos de teste ficam separados da sua carreira.</p><a href="?dev=1" target="_blank" rel="noopener">Abrir oficina de teste</a>');
      return;
    }
    this.dialog.insertAdjacentHTML('beforeend','<p>Jogue um serviço completo ou prepare uma etapa específica.</p><label>Carreira de teste <select></select></label><div class="dev-actions"></div><p class="dev-status" role="status"></p>');
    this.level = this.dialog.querySelector('select');
    RANKS.forEach((rank, index) => this.level.add(new Option((index+1)+' · '+rank, String(index+1))));
    this.status = this.dialog.querySelector('.dev-status');
    const design = document.createElement('details');
    design.innerHTML = '<summary>Reproduzir um desenho</summary><label>Código hexadecimal da peça<input maxlength="11" spellcheck="false"></label><label>Família do desenho<select></select></label><button>Carregar desenho</button>';
    const family = design.querySelector('select');
    for (const [key,name] of Object.entries(PATTERN_NAMES)) family.add(new Option(name,key));
    this.designCode = design.querySelector('input');
    this.family = family;
    design.querySelector('button').onclick = () => {
      const code = this.designCode.value.trim().replace(/^v4-/i,'');
      if (!/^[0-9a-f]{1,8}$/i.test(code)) { this.status.textContent='Use de 1 a 8 dígitos hexadecimais.'; return; }
      const tier=Number(this.level.value);
      const sample=createCareerRugDefinition(parseInt(code,16),tier);
      sample.patternType=family.value;
      sample.designId += '-teste-'+tier+'-'+family.value;
      scene.resetRug(commissionRug(sample,scene.career.level));
      this.dialog.close();
    };
    this.dialog.querySelector('.dev-actions').after(design);
    const action = (label, run) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = async () => {
        if (this.busy) return;
        this.busy = true;
        try { await run(); } catch (error) { this.status.textContent = error.message; }
        finally { this.busy = false; }
      };
      this.dialog.querySelector('.dev-actions').append(button);
    };
    action('Iniciar no nível escolhido', () => this.startLevel(Number(this.level.value)));
    action('Começar do zero', () => this.startLevel(1));
    action('Crédito de R$ 2.000', () => {
      scene.career.state.money += 2000;
      scene.career.save();
      this.status.textContent = 'Caixa de teste: R$ '+scene.career.state.money;
    });
    action('Equipar todas as melhorias', () => {
      for (const upgrade of UPGRADES) scene.career.state.upgrades[upgrade.id] = upgrade.levels.length;
      scene.career.save(); scene.applyEquipment(); this.status.textContent = 'Equipamento máximo instalado para teste.';
    });
    action('Preparar última passada', () => this.prepareFinish(false));
    action('Concluir serviço de teste', () => this.prepareFinish(true));
    action('Alternar medidor de física', () => {
      scene.debugHUD.setVisible(!scene.debugHUD.visible);
      this.dialog.close();
    });
  }

  open() {
    const scene = this.scene;
    if (this.dialog.open) return;
    scene.controller.stop(); scene.controller.enabled = false; scene.input.keyboard.enabled = false;
    scene.restorationUI.showCommands(false);
    if (this.level) {
      this.level.value = String(scene.career.level);
      this.designCode.value = scene.job.seed.toString(16).padStart(8,'0');
      this.family.value = scene.job.patternType;
      this.status.textContent = '';
    }
    this.dialog.showModal();
  }

  async startLevel(level) {
    const scene = this.scene;
    const [design] = await scene.designSequence.reserve(level, 1, scene.job);
    const state = new CareerProgression().state;
    state.xp = XP_STEPS[level-1];
    scene.career.state = state;
    scene.resetRug(commissionRug(design, level, level === 1 ? 0 : undefined));
    this.dialog.close();
  }

  prepareFinish(complete) {
    const scene = this.scene;
    if (scene.restorationUI.complete) {
      this.status.textContent = 'Este serviço já foi pago. Inicie outro para testar a conclusão.';
      return;
    }
    const s = scene.simulation;
    for (const name of [...MOBILE_CHANNELS,'drySoil','embeddedSoil','protectedSoil','wetness','activity','agitation','velocityX','velocityY']) s[name].fill(0);
    s.absorbedWater = 0;
    if (!complete) {
      const radius = Math.max(3, Math.min(s.width, s.height) * .09);
      for (let i=0;i<s.length;i++) {
        if (s.surfaceMask[i] && Math.hypot(i%s.width-s.width/2, Math.floor(i/s.width)-s.height/2)<radius) {
          s.wetness[i] = .22;
          s.absorbedWater += s.wetness[i];
        }
      }
      scene.setTool('vacuum');
    }
    this.dialog.close();
    scene.restorationUI.nextProgressCheck = 0;
    scene.restorationUI.update();
  }
}

