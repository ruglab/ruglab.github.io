import Phaser from 'phaser';
import { GAME_CONFIG } from '../core/GameConfig.js';
import { RugSimulation } from '../rug/RugSimulation.js';
import { RugRenderer } from '../rug/RugRenderer.js';
import { ToolController } from '../tools/ToolController.js';
import { ViewZoom } from '../input/ViewZoom.js';
import { PerfGovernor } from '../core/PerfGovernor.js';
import { WorkshopVisuals } from '../fx/WorkshopVisuals.js';
import { GuidanceMarks } from '../fx/GuidanceMarks.js';
import { RugSurfaceShader } from '../fx/RugSurfaceShader.js';
import { FloorSimulation } from '../simulation/FloorSimulation.js';
import { FloorFluidRenderer } from '../fx/FloorFluidRenderer.js';
import { bakeDrain } from '../fx/Props.js';
import { LuminolLamp } from '../fx/LuminolLamp.js';
import { tapeSfx } from '../audio/TapeSfx.js';
import { MOBILE_CHANNELS } from '../rug/RugSimulation.js';
import { seededRandom } from '../rug/RugDefinition.js';

import { TOOLS, toolContext } from '../tools/ToolCatalog.js';
import { music } from '../audio/music/MusicEngine.js';
import { VhsPipeline, vhsSupported } from '../fx/VhsPipeline.js';
import { RestorationUI } from '../ui/RestorationUI.js';
import { rugOutline } from '../rug/RugShape.js';
import { WorkshopAudio } from '../audio/WorkshopAudio.js';
import { CareerProgression } from '../career/CareerProgression.js';
import { WorkshopDesignSequence } from '../rug/WorkshopDesignSequence.js';
import { commissionRug, commissionCase } from '../career/ContractCatalog.js';
import { CampaignDirector } from '../campaign/CampaignDirector.js';
import { gameEvents } from '../campaign/GameEvents.js';

const TOOL_EVENT = { hose: 'tool_hose_used', product: 'tool_product_used', rotary: 'tool_rotary_used', squeegee: 'tool_squeegee_used', vacuum: 'tool_extractor_used' };

export class WorkshopScene extends Phaser.Scene {
  constructor() {
    super('Workshop');
  }

  create() {
    this.ready = false;
    const status = document.createElement('p');
    status.className = 'atelier-loading'; status.textContent = 'Preparando o tapete…';
    document.body.append(status);
    this.initializeWorkshop().then(() => { this.ready = true; status.remove(); window.dispatchEvent(new Event('ruglab:ready')); this.startCampaign(); }).catch(error => {
      status.textContent = 'Não foi possível abrir a oficina. '+error.message;
      window.dispatchEvent(new CustomEvent('ruglab:failed', { detail: 'Erro ao abrir a oficina' }));
      console.error(error);
    });
  }

  async initializeWorkshop() {
    this.devMode = new URLSearchParams(location.search).get('dev') === '1';
    let storage;
    try { storage = this.devMode ? sessionStorage : localStorage; } catch { /* Optional offline career. */ }
    this.career = new CareerProgression(storage);
    this.designSequence = new WorkshopDesignSequence(this.devMode ? { databaseName: 'rug-lab-dev-designs' } : {});
    const [design] = await this.designSequence.reserve(this.career.level);
    // ?case=<id> previews a narrative case from src/content/cases (content authoring).
    const previewCase = new URLSearchParams(location.search).get('case');
    // Campaign (Porta v2) unless a preview or ?sandbox asks for a loose rug.
    const params = new URLSearchParams(location.search);
    this.director = previewCase || params.has('sandbox') ? null : new CampaignDirector(this);
    this.job = (previewCase && commissionCase(design, previewCase))
      || (this.director && await this.director.firstJob(() => Promise.resolve([design])))
      || commissionRug(design, this.career.level, this.career.state.jobs === 0 ? 0 : undefined);
    // ?wear=0..1 forces the rug's damage level (authoring/preview of holes, tears, burns).
    const previewWear = new URLSearchParams(location.search).get('wear');
    if (previewWear !== null && Number.isFinite(+previewWear)) this.job = { ...this.job, wear: Math.max(0, Math.min(1, +previewWear)) };
    this.simulation = new RugSimulation(this.job.width, this.job.height, this.job);
    this.career.beginContract(this.job);
    this.visuals = new WorkshopVisuals(this);
    this.rugRenderer = new RugRenderer(this, this.simulation);
    if (RugSurfaceShader.supported(this)) this.rugRenderer.attachSurface(new RugSurfaceShader(this, this.rugRenderer));
    this.floor = this.add.graphics().setDepth(-2);
    this.rugShadow = this.add.graphics().setDepth(-1);
    this.drainGraphics = this.add.graphics().setDepth(0);
    this.luminol = new LuminolLamp(this);
    this.waterTemp = 'cold';
    this.milestoneText=this.add.text(0,0,'',{
      fontFamily:'VT323, monospace',fontSize:'40px',color:'#9ff7e4',
      stroke:'#031210',strokeThickness:6,
      shadow:{offsetX:0,offsetY:0,color:'#4fe0c4',blur:14,fill:true},
    }).setOrigin(.5).setDepth(11).setVisible(false);
    this.rugBounds = new Phaser.Geom.Rectangle();
    this.guidance = new GuidanceMarks(this);
    // Found-footage camera pass over the whole view (the HTML HUD gets the CSS layer).
    if (vhsSupported(this.game)) {
      this.cameras.main.setPostPipeline(VhsPipeline);
      this.vhs = this.cameras.main.getPostPipeline(VhsPipeline);
      window.__RUG_FOOTAGE__?.onGlitch((strange) => { if (this.vhs) this.vhs.glitch = strange ? 1 : .6; });
    }
    this.controller = new ToolController(this, this.simulation, () => this.rugBounds, (point, tool, motion) => {
      this.updateHint(tool);
    });
    this.toolTime = {};
    this.controller.onSample = (tool, point, radius, motion, dt) => {
      const t = this.toolTime[tool] = (this.toolTime[tool] || 0) + dt;
      if (t > .6 && t - dt <= .6) gameEvents.emit(TOOL_EVENT[tool] || 'tool_' + tool + '_used');
      this.floorSimulation?.applyFromRugCoordinates(tool, point, radius, motion, dt, this.simulation);
    };
    this.view = new ViewZoom(this);
    this.perf = new PerfGovernor(this);
    this.applyEquipment();
    this.controller.setTool('hose');
    this.workshopAudio = new WorkshopAudio(this);
    this.restorationUI = new RestorationUI(this);
    this.workArea = new Phaser.Geom.Rectangle();
    this.setTool('hose');


    this.input.keyboard.on('keydown', (event) => {
      const selection = TOOLS[Number(event.key) - 1];
      if (selection && !event.repeat) this.setTool(selection[0]);
      if (event.key.toLowerCase() === 'q' && !event.repeat && !this.restorationUI.complete) this.toggleNozzle();
      if (event.key.toLowerCase() === 'r' && !event.repeat) this.resetRug();
      if (event.key.toLowerCase() === 'x' && !event.repeat) this.restorationUI.toggleXray();
      if (event.key.toLowerCase() === 't' && !event.repeat && !this.restorationUI.complete) this.toggleWaterTemp();
      if (event.key.toLowerCase() === 'l' && !event.repeat) this.toggleLuminol();
      if (event.key.toLowerCase() === 'm' && !event.repeat) this.restorationUI.toggleSound();
      if (event.key.toLowerCase() === 'e' && !event.repeat) this.restorationUI.wallpaper.open(this.job);
      if (event.key.toLowerCase() === 'u' && !event.repeat) this.restorationUI.careerUI.open();
      if (event.key.toLowerCase() === 'c' && !event.repeat) this.restorationUI.contracts.open(false);
      if (event.key.toLowerCase() === 'g' && !event.repeat) this.restorationUI.openGallery();
    });

    this.scale.on('resize', this.layout, this);
    this.layout({ width: this.scale.width, height: this.scale.height });
    this.restorationUI.reset();
    this.startDeadline();
    this.drainedVolume = 0;
    this.renderElapsed = 0;
    this.debugHUD = this.add.text(24, 82, '', {
      fontFamily: '"Nunito Variable", monospace', fontSize: '13px', fontStyle: 'bold', color: '#fff1d6', backgroundColor: '#1b1310dd',
      padding: { x: 10, y: 7 },
    }).setDepth(10).setVisible(false);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  // The campaign starts when both the workshop is ready and the tape is in (title screen gone).
  startCampaign() {
    if (!this.ready || !window.__RUG_STARTED__ || this.campaignStarted || !this.director) return;
    this.campaignStarted = true;
    this.director.start().catch((error) => console.error(error));
  }

  // Cold water releases blood; hot water lifts soil faster but cooks blood into the fibre.
  toggleWaterTemp() {
    if (!this.controller.enabled) return;
    this.waterTemp = this.waterTemp === 'hot' ? 'cold' : 'hot';
    this.simulation.waterTemp = this.waterTemp;
    this.restorationUI.dock.setTemp(this.waterTemp);
    tapeSfx.hover();
  }

  toggleLuminol(force) {
    if (this.restorationUI?.delivering) return;
    const on = force ?? !this.luminol.active;
    this.luminol.setActive(on);
    if (on) gameEvents.emit('luminol_used');
    this.restorationUI?.dock.setLuminol(on);
    if (on) tapeSfx.press();
  }

  // Night jobs run against the clock: the client comes back at 06:00 and checks with the lamp.
  startDeadline() {
    const job = this.job;
    this.deadline = job.night && job.deadline ? { total: job.deadline, left: job.deadline } : null;
    this.deadlineSeen = false;
    window.__RUG_FOOTAGE__?.setNight(this.deadline ? { progress: 0 } : null);
  }

  updateDeadline(dt) {
    const d = this.deadline;
    if (!d || this.restorationUI.complete || this.restorationUI.delivering) return;
    if (this.input.keyboard.enabled) d.left = Math.max(0, d.left - dt);
    window.__RUG_FOOTAGE__?.setNight({ progress: 1 - d.left / d.total });
    if (!this.deadlineSeen && d.left < d.total * .95) { this.deadlineSeen = true; gameEvents.emit('deadline_checked'); }
    if (d.left <= 0) this.restorationUI.deliver(true);
  }

  toggleNozzle() {
    if (this.controller.activeTool !== 'hose' || !this.controller.enabled) return;
    this.controller.toggleNozzle();
    this.restorationUI.dock.setTool('hose', this.controller.nozzle);
  }

  setTool(tool) {
    this.controller.setTool(tool);
    this.restorationUI?.dock.setTool(tool, this.controller.nozzle);
    this.updateHint(tool);
    this.restorationUI?.refreshInspection();
  }

  updateHint(tool) {
    this.restorationUI?.dock.update(toolContext(tool, { ...this.visuals.feedback.material, hot: this.waterTemp === 'hot' }));
  }

  showMilestone(percent){
    const label=this.milestoneText;
    this.tweens.killTweensOf(label);
    label.setText(percent+'%  RESTAURADO').setVisible(true).setAlpha(0).setScale(.82);
    label.setFontSize(this.scale.width<620?'20px':'30px');
    label.setPosition(this.rugBounds.centerX, Math.max(this.workArea.top + 22, this.rugBounds.top - 15));
    this.tweens.add({targets:label,alpha:1,scaleX:1,scaleY:1,y:label.y-13,duration:250,ease:'Back.Out',
      onComplete:()=>this.tweens.add({targets:label,alpha:0,y:label.y-15,delay:650,duration:500,
        onComplete:()=>label.setVisible(false)})});
  }

  layout(gameSize) {
    const width = gameSize.width;
    const height = gameSize.height;
    this.controller?.stop();
    this.floor.clear();
    const aspect = this.job.width / this.job.height;
    const { header, dock } = this.restorationUI;
    const dockTop = dock.element.getBoundingClientRect().top || height - 110;
    const top = header.element.getBoundingClientRect().bottom + 14;
    const bottom = Math.max(top + 36, dockTop - 12);
    this.workArea.setTo(0, top, width, Math.max(0, dockTop - top));
    const margin = width < 760 ? 14 : Math.min(width * .085, 140);
    const workWidth = width - margin * 2;
    const workHeight = bottom - top;
    const maxRugWidth = Math.min(workWidth, 1500);
    const maxRugHeight = Math.min(workHeight - (margin < 42 && maxRugWidth / aspect >= workHeight - 52 ? 52 : 0), 1020);
    const rugWidth = Math.min(maxRugWidth, maxRugHeight * aspect);
    const rugHeight = rugWidth / aspect;
    const rugX = width / 2;
    const rugY = top + (rugWidth > width - 130 && workHeight - rugHeight < 96 ? rugHeight / 2 : workHeight / 2);
    this.rugBounds.setTo(rugX - rugWidth / 2, rugY - rugHeight / 2, rugWidth, rugHeight);
    this.visuals.layout(width, height, this.rugBounds);
    this.rugShadow.clear();
    const outline=rugOutline(this.job.shape);
    for(let layer=7;layer>=0;layer--){
      const spread=layer*1.3;
      this.rugShadow.fillStyle(0x0c1713,.035+(.07-layer*.008))
        .fillPoints(outline.map(p=>({x:this.rugBounds.x-spread+p.x*(rugWidth+spread*2)+4,y:this.rugBounds.y-spread+p.y*(rugHeight+spread*2)+5})),true);
    }
    this.bakeRugShadow(width, height);
    this.rugRenderer.layout(rugX, rugY, rugWidth, rugHeight);
    const rightClearance = width - this.rugBounds.right;
    const drainX = Math.min(width - 38, Math.max(38, this.rugBounds.right + rightClearance * .53));
    this.drainPosition = {
      x: drainX,
      y: Math.max(top + 25, Math.min(dockTop - 38, this.rugBounds.bottom + 40)),
    };
    this.drawDrain();
    this.configureFloor(width, height);
    this.view?.clamp();
  }

  // The soft shadow is 8 stacked polygons (thousands of vertices): bake it once per layout instead of
  // re-triangulating it every frame (it was the single most expensive object on tablets).
  bakeRugShadow(width, height) {
    const key = 'rug-shadow-baked';
    try {
      if (this.textures.exists(key)) this.textures.remove(key);
      this.rugShadow.generateTexture(key, Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height)));
      this.rugShadow.clear();
      if (!this.rugShadowImage?.scene) this.rugShadowImage = this.add.image(0, 0, key).setOrigin(0).setDepth(this.rugShadow.depth);
      else this.rugShadowImage.setTexture(key);
    } catch { /* keep the vector shadow */ }
  }

  worldPoint(pointer) { return this.view ? this.view.worldPoint(pointer) : pointer; }

  // Camera OSD shows the zoom like a 1997 camcorder: "ZOOM 1.6x" while zoomed in.
  onViewChanged(zoom) { window.__RUG_FOOTAGE__?.setZoom?.(zoom); }

  update(_time, delta) {
    if (!this.ready) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.controller.update(dt);
    this.markWork(dt);
    // Heavy work is staggered across frames: a physics step, the texture redraw and the HUD scan
    // never land on the same frame (frame-time spikes, not averages, are what players feel).
    this.perf.update(delta);
    const stepped = this.restorationUI.complete ? 0 : this.simulation.update(dt, this.perf.maxSteps, this.perf.rugStep);
    for (const runoffEvent of this.simulation.consumeRunoffEvents()) this.floorSimulation.receiveRugRunoff(runoffEvent, this.simulation);
    this.floorSimulation.update(dt, this.perf.floorSteps); // lite tiers: floor puddles may run in slow motion
    this.visuals.update(_time, dt);
    this.luminol.update(dt, _time);
    this.updateDeadline(dt);
    this.soakClock = (this.soakClock || 0) + dt;
    if (!this.soakChecked && this.soakClock > .5) {
      this.soakClock = 0;
      const s = this.simulation; let wet = 0, n = 0;
      for (let i = 0; i < s.length; i += 7) if (s.surfaceMask[i]) { n++; if (s.wetness[i] + s.water[i] > .25) wet++; }
      if (n && wet / n > .45) { this.soakChecked = true; gameEvents.emit('rug_soaked'); }
    }
    this.guidance.update(dt);
    const ptr = this.controller.pointer;
    if (ptr) this.director?.tape?.shade(ptr.x, ptr.y, this.controller.down || !ptr.wasTouch);
    this.hudElapsed=(this.hudElapsed||0)+delta;
    if(this.hudElapsed>=150){this.hudElapsed=0;this.updateHint(this.controller.activeTool);}
    this.workshopAudio.update(this.controller, this.visuals.feedback.material, this.visuals.feedback.speed, this.floorSimulation.drainFlow);
    this.updateMusic(dt);
    if (this.vhs) {
      // Lamp pool follows the rug; glitches decay back to clean tape.
      const b = this.rugBounds, w = this.scale.width || 1, h = this.scale.height || 1, cam = this.cameras.main;
      const lx = (b.centerX - cam.scrollX - w / 2) * cam.zoom + w / 2, ly = (b.centerY - cam.scrollY - h / 2) * cam.zoom + h / 2;
      this.vhs.lamp.x = lx / w; this.vhs.lamp.y = 1 - ly / h;
      this.vhs.glitch = Math.max(0, this.vhs.glitch - dt * 1.6);
    }
    this.renderElapsed += delta;
    const interval = GAME_CONFIG.tuning.renderIntervalMs;
    const due = this.renderElapsed >= interval && (!stepped || this.renderElapsed >= interval * 2);
    if (!due && !stepped) this.restorationUI.update(); // self-throttled to 150 ms
    if (due) {
      this.rugRenderer.redraw(this.renderElapsed / 1000);
      this.floorElapsed = (this.floorElapsed || 0) + this.renderElapsed;
      if (this.perf.floorRedrawDue()) { this.floorFluidRenderer.redraw(this.floorElapsed / 1000); this.floorElapsed = 0; }
      this.renderElapsed = 0;
      if (this.debugHUD.visible) {
        const sum = (f) => f.reduce((a, b) => a + b, 0).toFixed(1);
        this.debugHUD.setText('Água ' + sum(this.simulation.water) + ' | produto ' + sum(this.simulation.soap)
          + ' | espuma ' + sum(this.simulation.foam) + ' | FPS ' + Math.round(this.game.loop.actualFps)
          + '\nContato ' + this.controller.down + ' | piso ' + sum(this.floorSimulation.water)
          + ' | drenado ' + this.floorSimulation.drained.water.toFixed(1));
      }
    }
  }

  // Presentation of contact: pile marks under the tool and light haptics on touch devices.
  // Score tension follows the work: dirt still on the rug plus how hard the player is working.
  updateMusic(dt) {
    const working = this.controller.down && this.controller.enabled && this.visuals.feedback.material?.contact;
    this.workActivity = (this.workActivity || 0) + ((working ? 1 : 0) - (this.workActivity || 0)) * Math.min(1, dt * .7);
    const remaining = Math.min(1, (this.remainingShare ?? .6) * 1.4);
    const clock = this.deadline ? 1 - this.deadline.left / this.deadline.total : 0;
    music.setTension(this.restorationUI.complete ? .08 : Math.min(1, .12 + remaining * .42 + this.workActivity * .38 + clock * clock * .45));
    music.setDuck(working ? 1 : 0);
  }

  markWork(dt) {
    const c = this.controller, renderer = this.rugRenderer;
    if (!c.down || !c.lastPoint) { if (this.wasWorking) renderer.endNapStroke(); this.wasWorking = false; return; }
    this.wasWorking = true;
    renderer.stampNap(c.activeTool, c.lastPoint, c.radiusFor(c.activeTool), c.direction, dt);
    const pulse = { rotary: 110, hose: 260, vacuum: 180 }[c.activeTool];
    if (pulse && c.gesturePointer?.wasTouch && navigator.vibrate) {
      this.hapticClock = (this.hapticClock || 0) + dt * 1000;
      if (this.hapticClock >= pulse) { this.hapticClock = 0; navigator.vibrate(c.activeTool === 'rotary' ? 12 : 6); }
    }
  }

  resetRug(selectedJob, { campaign = false } = {}) {
    if(!selectedJob && this.director){this.director.ring();return;}
    if(this.director && !campaign) this.director.visit = null;
    if(!selectedJob && this.restorationUI){this.restorationUI.contracts.open(true);return;}
    this.toolTime = {}; this.soakChecked = false; gameEvents.forget('rug_soaked','rug_restored');
    this.controller.stop();
    this.tweens.killTweensOf(this.milestoneText);this.milestoneText.setVisible(false);
    this.visuals.feedback.reset();
    this.job = selectedJob;
    this.guidance.reset();
    this.simulation = new RugSimulation(this.job.width, this.job.height, this.job);
    this.simulation.waterTemp = this.waterTemp;
    this.luminol?.setActive(false);
    this.career.beginContract(this.job);
    this.startDeadline();
    this.controller.simulation = this.simulation;
    this.applyEquipment();
    this.rugRenderer.setSimulation(this.simulation);
    this.floorFluidRenderer?.destroy();
    this.floorFluidRenderer = null;
    this.floorSimulation = null;
    this.rugRenderer.redraw();
    this.layout({ width:this.scale.width, height:this.scale.height });
    this.restorationUI?.reset();
  }

  drawDrain() {
    const { x, y } = this.drainPosition;
    const g = this.drainGraphics;
    g.clear();
    // Baked stainless drain (height field, shared lamp); the vector version is the fallback.
    if (!this.textures.exists('drain-baked')) {
      try { this.textures.addCanvas('drain-baked', bakeDrain(100)); } catch { /* fall through */ }
    }
    if (this.textures.exists('drain-baked')) {
      if (!this.drainImage?.scene) this.drainImage = this.add.image(0, 0, 'drain-baked').setDepth(g.depth).setDisplaySize(100, 100);
      this.drainImage.setPosition(x, y);
      return;
    }
    g.fillStyle(0x111b16, 0.32).fillRoundedRect(x - 38, y - 35, 82, 80, 9);
    g.fillStyle(0x8f5934, 0.10).fillEllipse(x + 3, y + 15, 99, 112);
    g.fillGradientStyle(0x91826b, 0x69523c, 0x493629, 0x8f6e4a, 1);
    g.fillRect(x - 36, y - 36, 72, 72);
    g.lineStyle(1, 0xc1c9bc, 0.6).strokeRect(x - 36, y - 36, 72, 72);
    g.fillStyle(0x14231d).fillCircle(x, y, 29);
    g.lineStyle(4, 0x9a6037, 0.95).strokeCircle(x, y, 29);
    g.lineStyle(1, 0xe2e4d4, 0.65).strokeCircle(x - 0.7, y - 0.7, 31);
    g.fillStyle(0x0a120e).fillCircle(x, y, 25);
    for (let offset = -18; offset <= 18; offset += 7) {
      const length = Math.sqrt(24 * 24 - offset * offset);
      g.lineStyle(4, 0x815330).lineBetween(x - length, y + offset, x + length, y + offset);
      g.lineStyle(1, 0xbd9470, 0.8).lineBetween(x - length, y + offset - 1.5, x + length, y + offset - 1.5);
    }
    for (const dx of [-29, 29]) for (const dy of [-29, 29]) {
      g.fillStyle(0x26382e).fillCircle(x + dx, y + dy, 2.6);
      g.lineStyle(1, 0xa2b09f, 0.8).lineBetween(x + dx - 1, y + dy, x + dx + 1, y + dy);
    }
    const rust = seededRandom(1457);
    for (let n = 0; n < 190; n++) {
      const px = (rust() - 0.5) * 69, py = (rust() - 0.5) * 69;
      const radius = Math.hypot(px, py);
      const onBar = Math.abs((py + 18) / 7 - Math.round((py + 18) / 7)) < 0.18;
      if (radius < 27 && !onBar) continue;
      g.fillStyle(n % 3 === 0 ? 0xc08045 : n % 3 === 1 ? 0x573b26 : 0x98522b, 0.55);
      g.fillCircle(x + px, y + py, 0.5 + rust() * 1.9);
    }
  }

  applyEquipment() {
    const profile=this.career.profile();
    if(this.controller)this.controller.equipment=profile;
    this.simulation.equipmentTuning=profile.tuning;
    if(this.floorSimulation)this.floorSimulation.equipmentTuning=profile.tuning;
  }

  configureFloor(width, height, reset = false) {
    const previous = reset ? null : this.floorSimulation;
    this.floorFluidRenderer?.destroy();
    const gridWidth = 160, gridHeight = Math.max(64, Math.ceil(height / width * gridWidth));
    this.floorSimulation = new FloorSimulation(gridWidth, gridHeight);
    this.floorSimulation.equipmentTuning=this.career.profile().tuning;
    this.floorSimulation.configure(width, height, this.rugBounds, this.drainPosition, this.job.shape, this.visuals.zones);
    if (previous) {
      this.floorSimulation.drained = { ...previous.drained };
      this.floorSimulation.extracted = { ...previous.extracted };
      // Reproject retained fluid into the new viewport without deleting puddles on resize.
      for (let i = 0; i < previous.length; i++) {
        if (!MOBILE_CHANNELS.some((name) => previous[name][i] > 0)) continue;
        const x = Math.min(gridWidth - 1, Math.floor((i % previous.width) / previous.width * gridWidth));
        const y = Math.min(gridHeight - 1, Math.floor(Math.floor(i / previous.width) / previous.height * gridHeight));
        const target = this.floorSimulation.nearestOpen(x, y);
        for (const name of MOBILE_CHANNELS) this.floorSimulation[name][target] += previous[name][i];
      }
    }
    this.floorFluidRenderer = new FloorFluidRenderer(this, this.floorSimulation);
    this.floorFluidRenderer.layout(width, height);
  }

}
