// Glue between the workshop scene and the campaign rules (Campaign.js):
// bell -> door (reception) -> bench -> door (delivery) -> decision -> news -> next shift.
// Also drives the uncle's tutorial tape. Contracts picked from the service book (C) stay
// sandbox jobs: they never go through the door.
import { content } from '../content/ContentRegistry.js';
import { commissionVisit, quoteContract } from '../career/ContractCatalog.js';
import { nextVisit, decide, collectNews, advanceShift, identityOf, defaultCampaign, TUTORIAL, inspect, settleDebt } from './Campaign.js';
import { DialogueRunner, hasDialogue } from './Dialogue.js';
import { gameEvents } from './GameEvents.js';
import { CaptionStrip, TapeNote } from '../ui/CaptionStrip.js';
import { DoorUI } from '../ui/DoorUI.js';
import { ShiftEndUI } from '../ui/ShiftEndUI.js';
import { tapeSfx } from '../audio/TapeSfx.js';
import { music } from '../audio/music/MusicEngine.js';

const SUSPICION_LIMIT = 12;

export class CampaignDirector {
  constructor(scene) {
    this.scene = scene;
    this.caption = new CaptionStrip();
    this.tape = new TapeNote();
    this.door = new DoorUI(this);
    this.shiftEnd = new ShiftEndUI(this);
    this.visit = null;
    scene.events.once('shutdown', () => { for (const el of [this.caption.element, this.tape.element, this.door.element, this.shiftEnd.element]) el.remove(); });
  }

  get state() { return this.scene.career.state.campaign; }
  get flags() { return this.scene.career.state.flags; }
  get done() { return this.scene.career.state.cases; }
  get level() { return this.scene.career.level; }
  save() { this.scene.career.save(); }
  identity(v) { return identityOf(v); }
  quote(job) { return job ? quoteContract(job, this.level) : null; }
  drawerAvailable() { return this.state.day >= 2 && !!this.visit?.night; }
  clippings() {
    return this.state.inbox.concat(this.state.seen).filter((k) => k.startsWith('clippings:'))
      .map((k) => content.get('clippings', k.slice(10))).filter(Boolean).filter((c, i, a) => a.indexOf(c) === i);
  }

  // First job of the session (scene boot). Returns the job to load under the door.
  async firstJob(reserve) {
    collectNews(this.state, { flags: this.flags, done: this.done }); // day-1 index clippings on the counter
    if (this.state.tutorial === 'pending') {
      this.visit = { ...TUTORIAL.day };
      this.tutorialStage = 'day';
    } else this.visit = this.pickVisit();
    const [design] = await reserve();
    this.visit.job = commissionVisit(design, this.visit, this.level);
    return this.visit.job;
  }

  pickVisit() {
    if (this.state.tutorial === 'pending' && this.state.shift === 'night') return { ...TUTORIAL.night };
    return nextVisit(this.state, { flags: this.flags, done: this.done, level: this.level, seed: this.scene.career.state.nextJob + 17 })
      || { ...TUTORIAL.day, caseId: null, kind: 'passage', visitor: 'alan_brick' };
  }

  // Called once the scene is ready with the first job loaded.
  async start() {
    this.labelContract();
    if (this.state.ending) { await this.endCampaign(this.state.ending); return; }
    if (this.visit && this.tutorialStage === 'day') { this.runTutorial(); this.accepted(); return; } // the tape starts at the bench
    await this.cycle(true);
  }

  labelContract() {
    const c = this.scene.career.contract, job = this.visit?.job;
    if (!c || !job?.commission) return;
    c.client = job.commission.client; if (job.commission.title) c.name = job.commission.title;
    this.scene.restorationUI?.header?.updateIdentity?.();
  }

  // The bell rang for the next visitor: load their rug and open the door.
  async ring() { return this.cycle(false); }

  // Door loop: a visitor turned away (refused, reported, shot) brings the next bell at once.
  async cycle(loaded) {
    if (this.busy) return; this.busy = true;
    try {
      for (let guard = 0; guard < 50; guard++) {
        if (!loaded) {
          this.visit = this.pickVisit();
          const [design] = await this.scene.designSequence.reserve(this.level);
          this.visit.job = commissionVisit(design, this.visit, this.level);
          this.scene.resetRug(this.visit.job, { campaign: true });
          this.labelContract();
        }
        loaded = false;
        if (await this.reception() === 'accept' || this.state.ending) break;
      }
    } finally { this.busy = false; }
  }

  freeze(on) {
    const s = this.scene; s.controller.stop(); s.controller.enabled = !on; s.input.keyboard.enabled = !on;
    s.restorationUI.dock.element.inert = on; s.deadlinePaused = on;
    // The door / shift-end screens cover the whole canvas: the workshop sleeps (no physics, no
    // drawing) so a tablet spends every frame on the door instead of fighting the rug underneath.
    if (on && !this.sleeping) { this.sleeping = true; s.scene.pause(); s.sys.setVisible(false); }
    if (!on && this.sleeping) { this.sleeping = false; s.sys.setVisible(true); s.scene.resume(); if (s.perf) s.perf.warmup = 1.5; }
  }

  // Score follows the place: the door (CAM 01), the bench by day or by night.
  benchMusic() { music.play(this.state.shift === 'night' ? 'night' : 'work'); }

  async reception() {
    this.freeze(true);
    music.play('door');
    const value = await this.door.open(this.visit, 'reception');
    if (value === 'accept') { this.door.close(); this.freeze(false); this.benchMusic(); this.accepted(); this.save(); return value; }
    await this.resolve(value, 'reception');
    return value;
  }

  accepted() {
    if (this.visit.night) gameEvents.emit('night_case_started');
    this.scene.startDeadline();
  }

  // RestorationUI calls this when the rug is done (or 06:00 came). The player walks it to the door.
  async handOff(pending) {
    if (!this.visit || this.handing) return false;
    this.handing = true;
    try {
      const v = content.get('visitors', this.visit.visitor);
      if (pending.delivery?.evidence) this.door.note(inspect(this.state, v, 'bench')); // rug signs confirmed at the bench
      this.freeze(true);
      music.play('door');
      const value = await this.door.open(this.visit, 'delivery', pending.delivery || { verdict: null });
      await this.resolve(value, 'delivery', pending);
    } finally { this.handing = false; }
    return true;
  }

  async resolve(action, stage, pending = null) {
    const verdict = pending?.delivery?.verdict ?? null;
    const result = decide(this.state, this.visit, action, { stage, verdict, flags: this.flags });
    const career = this.scene.career.state;
    career.suspicion += result.suspicion;
    const caseId = this.visit.job?.commission?.caseId;
    if (caseId && !this.done.includes(caseId)) this.done.push(caseId);
    if (result.pay && pending) this.scene.restorationUI.settle(pending, result);
    else this.scene.restorationUI.settleWithout?.(result, stage);
    if (action === 'deliver') gameEvents.emit(this.visit.night ? 'night_delivery_completed' : 'day_rug_delivered');
    else if (stage === 'delivery' && this.visit.night) gameEvents.emit('night_delivery_completed');
    this.save();
    await this.door.outcome(result);
    this.door.close();
    this.freeze(false);
    this.scene.controller.enabled = false;
    // Clock: a day job leads into the night; a night ends the shift.
    const shift = advanceShift(this.state);
    if (this.tutorialStage === 'day' && shift === 'night') this.tutorialStage = 'night';
    if (shift === 'day') {
      if (this.tutorialStage) { this.state.tutorial = 'done'; this.tutorialStage = null; this.tape.hide(); }
      // Morning: Benny comes for the installment before anything else.
      const debt = settleDebt(this.state, career.money);
      if (debt?.paid) { career.money -= debt.amount; this.scene.restorationUI?.careerUI?.update?.(0); }
      if (debt?.ending && !this.state.ending) this.state.ending = debt.ending;
      const ending = this.state.ending || (career.suspicion >= SUSPICION_LIMIT ? 'investigado' : null);
      if (ending) { this.state.ending = ending; this.save(); await this.endCampaign(ending, debt); return; }
      const news = collectNews(this.state, { flags: this.flags, done: this.done });
      this.save();
      music.play('shift');
      await this.shiftEnd.open({ news, debt });
      this.benchMusic();
      this.save();
    } else if (this.state.ending) { await this.endCampaign(this.state.ending); return; }
    else this.benchMusic();
    this.save();
  }

  async endCampaign(ending, debt = null) {
    this.freeze(true);
    music.play('ending');
    await this.shiftEnd.open({ news: collectNews(this.state, { flags: this.flags, done: this.done }), ending, debt });
    // Rewind: a new campaign; money, equipment and the gallery stay (the workshop survives the tape).
    const career = this.scene.career.state;
    career.endings = [...new Set([...(career.endings || []), ending])];
    career.campaign = defaultCampaign(false); career.flags = []; career.cases = []; career.suspicion = 0;
    this.save(); this.freeze(false); this.benchMusic();
    if (!this.busy) await this.ring();
  }

  async openDrawer() {
    if (this.state.drawer) return;
    this.state.drawer = true; this.save();
    gameEvents.emit('counter_drawer_opened');
    tapeSfx.glitch(true);
    if (hasDialogue('night_2_drawer')) await this.caption.runInk(new DialogueRunner('night_2_drawer'), 'gaveta');
  }

  // ---------- the uncle's tape ----------
  async runTutorial() {
    if (!hasDialogue('tape_tutorial')) return;
    const runner = new DialogueRunner('tape_tutorial'); runner.start('fita');
    let skipped = false;
    this.tape.onSkip = () => { skipped = true; this.state.tutorial = 'skipped'; this.save(); this.tape.hide(); this.skipWait?.(); };
    for (let step; !skipped && (step = runner.next());) {
      if (step.choices) { runner.choose(0); continue; }
      const wait = step.tags.wait;
      this.tape.show(step.text, { speaker: step.tags.speaker, waiting: wait ? WAIT_HINT[wait] || '' : '' });
      if (wait) await new Promise((resolve) => { this.skipWait = resolve; gameEvents.once(wait).then(resolve); });
      else await new Promise((resolve) => setTimeout(resolve, 1800 + step.text.length * 38));
    }
    if (!skipped) setTimeout(() => this.tape.hide(), 4000);
  }
}

const WAIT_HINT = {
  tool_hose_used: 'Tecla 1 · Pressão', rug_soaked: 'Molhe a peça', tool_product_used: 'Tecla 2 · Produto',
  tool_rotary_used: 'Tecla 3 · Rotativa', tool_squeegee_used: 'Tecla 4 · Rodo', tool_extractor_used: 'Tecla 5 · Aspirador',
  rug_restored: 'Termine: limpo, enxaguado e seco', door_answered: 'Atenda a porta', work_order_inspected: 'Ler ficha',
  door_camera_inspected: 'Câmera', peephole_inspected: 'Olho mágico', day_rug_delivered: 'Entregar a peça',
  night_case_started: 'Aceite a peça da madrugada', luminol_used: 'Tecla L · Lanterna', deadline_checked: 'O prazo fica no canto da fita',
  night_delivery_completed: 'Entregue às 06:00', counter_drawer_opened: 'Gaveta do balcão',
};
