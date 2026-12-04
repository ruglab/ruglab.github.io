import { drawToolModel } from '../fx/ToolModel.js';
import { TOOLS } from '../tools/ToolCatalog.js';
import { dress } from './HudMaterials.js';
import { artEnabled, artUrl } from '../fx/VhsArt.js';

const ACCENTS = ['#5ab8ff', '#b07cff', '#ff5c8a', '#3fd3c3', '#ffd23f'];
const TOOL_ART = { hose: 'hose', product: 'soap', rotary: 'rotary', squeegee: 'squeegee', vacuum: 'extractor' };

export class WorkshopDock {
  constructor(scene, root) {
    this.scene = scene;
    this.element = document.createElement('section');
    this.element.className = 'workshop-dock';
    this.element.setAttribute('aria-label', 'Ferramentas de restauração');
    // Physical objects on the floor, no panels:
    //   moisture meter (needle dial + the hose's lever switches) | rubber mat with the tools | sticky note (hint)
    this.element.innerHTML = '<div class="dock-meter">'
      + '<div class="meter-body" role="status" aria-label="Umidade do tapete sob a ferramenta"><span class="meter-brand">HIGRÔMETRO</span>'
      + '<span class="dock-gauge" aria-hidden="true"><em class="meter-scale"><i>SECO</i><i>ÚMIDO</i><i>ENCH.</i></em><b class="meter-needle"></b></span>'
      + '<b class="dock-material"></b></div>'
      + '<div class="meter-switches"><button class="nozzle-toggle" aria-keyshortcuts="Q"><span></span><kbd>Q</kbd></button><button class="temp-toggle" aria-keyshortcuts="T" aria-pressed="false"><span>FRIA</span><kbd>T</kbd></button></div>'
      + '</div><div class="dock-tools"></div>'
      + '<div class="dock-note" role="status"><b class="dock-tool-name"></b><span class="dock-advice"></span></div>';
    this.toolName = this.element.querySelector('.dock-tool-name');
    this.temp = this.element.querySelector('.temp-toggle');
    this.temp.onclick = () => scene.toggleWaterTemp();
    this.gauge = this.element.querySelector('.dock-gauge');
    this.labels = new Map(TOOLS.map(([tool, label]) => [tool, label]));
    this.pendingAdvice = ''; this.pendingSince = 0; this.shownAt = 0;
    this.advice = this.element.querySelector('.dock-advice');
    this.material = this.element.querySelector('.dock-material');
    this.nozzle = this.element.querySelector('.nozzle-toggle');
    this.nozzle.onclick = () => scene.toggleNozzle();
    this.buttons = new Map();

    TOOLS.forEach(([tool, label], index) => {
      const button = document.createElement('button');
      button.className = 'dock-tool';
      button.style.setProperty('--tool-accent', ACCENTS[index]);
      button.setAttribute('aria-keyshortcuts', String(index + 1));
      button.innerHTML = '<kbd></kbd><img alt="" draggable="false"><span></span>';
      button.style.setProperty('--tilt', `${[-6, 4, -2, 7, -4, 3][index % 6]}deg`);
      button.querySelector('kbd').textContent = index + 1;
      button.querySelector('kbd').setAttribute('aria-hidden', 'true');
      button.querySelector('span').textContent = label;
      const image = button.querySelector('img');
      if (artEnabled() && TOOL_ART[tool]) {
        image.addEventListener('error', () => { image.src = this.toolArt(tool); }, { once: true });
        image.src = artUrl(TOOL_ART[tool]);
      } else image.src = this.toolArt(tool);
      button.onclick = () => scene.setTool(tool);
      this.buttons.set(tool, button);
      this.element.querySelector('.dock-tools').append(button);
    });
    root.append(this.element);
    // Diegetic: tools lie on a ribbed rubber mat on the workshop floor; the meter and note are objects too.
    this.element.classList.add('hud-objects');
    requestAnimationFrame(() => {
      dress(this.element.querySelector('.dock-tools'), 'mat');
      dress(this.element.querySelector('.meter-body'), 'meter');
      dress(this.element.querySelector('.dock-note'), 'sticky');
    });
  }

  toolArt(tool) {
    // Bake the same procedural models used in the playfield into transparent HUD sprites.
    const { scene } = this;
    const key = `dock-tool-${tool}`;
    const graphics = scene.make.graphics({ x:0, y:0, add:false });
    graphics.translateCanvas(90, tool === 'product' ? 62 : tool === 'rotary' ? 76 : 79);
    graphics.scaleCanvas(tool === 'rotary' ? .8 : 1.35, tool === 'rotary' ? .8 : 1.35);
    drawToolModel(graphics, tool, 25, false, 0, true);
    graphics.generateTexture(key, 180, 112);
    const image = scene.textures.get(key).getSourceImage().toDataURL();
    scene.textures.remove(key);
    graphics.destroy();
    return image;
  }

  setTool(tool, nozzle) {
    for (const [name, button] of this.buttons) button.setAttribute('aria-pressed', String(tool === name));
    this.nozzle.classList.toggle('is-off', tool !== 'hose');
    this.nozzle.tabIndex = tool === 'hose' ? 0 : -1;
    this.toolName.textContent = this.labels.get(tool) || tool;
    this.temp.classList.toggle('is-off', tool !== 'hose');
    this.temp.tabIndex = tool === 'hose' ? 0 : -1;
    const focused = nozzle === 'focus';
    this.nozzle.querySelector('span').textContent = focused ? 'Jato concentrado' : 'Jato aberto';
    this.nozzle.setAttribute('aria-pressed', String(focused));
    this.nozzle.setAttribute('aria-label', 'Jato concentrado');
    this.nozzle.title = focused ? 'Concentrado · faixa menor, mais força' : 'Aberto · faixa maior, menos força';
  }

  setTemp(temp) {
    const hot = temp === 'hot';
    this.temp.querySelector('span').textContent = hot ? 'QUENTE' : 'FRIA';
    this.temp.setAttribute('aria-pressed', String(hot));
    this.temp.title = hot ? 'Água quente: solta terra mais rápido, mas fixa sangue' : 'Água fria: solta sangue sem fixar';
  }

  setLuminol(on) { this.element.classList.toggle('is-luminol', on); }

  update({ advice, state }) {
    // A hint must persist a moment before it is shown, and a shown hint stays readable.
    const now = performance.now();
    if (advice !== this.pendingAdvice) { this.pendingAdvice = advice; this.pendingSince = now; }
    const first = !this.advice.textContent;
    if (advice !== this.advice.textContent && (first || (now - this.pendingSince > 450 && now - this.shownAt > 2200))) {
      this.advice.textContent = advice; this.shownAt = now;
    }
    const text = state === 'INSPEÇÃO' ? 'FORA' : state;
    if (this.material.textContent !== text) this.material.textContent = text;
    if (this.gauge.dataset.level !== state) {
      this.gauge.dataset.level = state;
      this.material.dataset.state = state;
    }
  }
}
