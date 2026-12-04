// CAM 01 · PORTA. The visitor on the doorstep (pixel art), the peephole, the work order, the
// newspaper and the evidence notebook; then the decision: accept, refuse, call the police or,
// once the counter drawer has been opened, the uncle's shotgun. The door never computes
// outcomes: it reports what the player chose to CampaignDirector, which applies Campaign.decide.
import { content } from '../content/ContentRegistry.js';
import { portraitCanvas, drawFigure } from '../fx/PixelPortrait.js';
import { artEnabled, artUrl, paintDoorBackdrop, paintVisitorArt, warmDoorArt } from '../fx/VhsArt.js';
import { canSee, inspect, evidenceOf } from '../campaign/Campaign.js';
import { DialogueRunner, hasDialogue } from '../campaign/Dialogue.js';
import { gameEvents } from '../campaign/GameEvents.js';
import { tapeSfx } from '../audio/TapeSfx.js';
import { money } from './CareerUI.js';

const CATEGORY = { body: 'Corpo', behavior: 'Comportamento', rug: 'Tapete', document: 'Papel' };
const VERDICT = { clean: 'Sem rastro na lanterna', traces: 'Vestígios na lanterna', visible: 'Sangue à vista' };

export class DoorUI {
  constructor(director) {
    this.director = director;
    const el = this.element = document.createElement('section');
    el.className = 'door-screen'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Porta da oficina · CAM 01');
    el.innerHTML = `
      <header class="door-osd"><span class="door-cam-name">● CAM 01 · PORTA</span><span class="door-clock"></span></header>
      <div class="door-stage">
        <div class="door-cam"><canvas class="door-feed" width="160" height="100"></canvas><span class="door-stamp"></span>
          <button type="button" class="door-answer">Atender a porta</button></div>
        <aside class="door-side">
          <div class="door-peep"><div class="door-peep-glass"></div><span>Olho mágico</span></div>
          <div class="door-tools">
            <button type="button" data-inspect="camera">Câmera</button>
            <button type="button" data-inspect="peephole">Olho mágico</button>
            <button type="button" data-inspect="order">Ler ficha</button>
            <button type="button" data-inspect="paper">Jornal</button>
          </div>
          <article class="door-order" hidden></article>
          <div class="door-paper" hidden></div>
          <section class="door-notes"><h3>Caderno</h3><ol></ol><p class="door-notes-empty">Nada anotado ainda.</p></section>
        </aside>
      </div>
      <footer class="door-actions"></footer>`;
    document.body.append(el);
    this.feed = el.querySelector('.door-feed'); this.peep = el.querySelector('.door-peep-glass');
    this.order = el.querySelector('.door-order'); this.paper = el.querySelector('.door-paper');
    this.notes = el.querySelector('.door-notes ol'); this.actions = el.querySelector('.door-actions');
    this.answerButton = el.querySelector('.door-answer');
    for (const b of el.querySelectorAll('[data-inspect]')) b.onclick = () => this.inspect(b.dataset.inspect);
    this.mood = 'neutral';
  }

  get state() { return this.director.state; }

  // ---------- drawing ----------
  signs(how) { return (this.visitor?.tells || []).filter((t) => content.get('tells', t)?.category === 'body' && canSee(this.state, t, how)); }
  spec(how) { const v = this.visitor; return { id: this.director.identity(v), variant: v.id, look: v.look, signs: this.signs(how), mood: this.mood }; }

  drawFeed() {
    const c = this.feed.getContext('2d'); c.imageSmoothingEnabled = false;
    const night = this.visit.night, lab = this.state.lab;
    if (!paintDoorBackdrop(c, 160, 100, night)) {
      c.fillStyle = night ? '#0d1012' : '#3a3d38'; c.fillRect(0, 0, 160, 100);
      for (let y = 0; y < 70; y += 6) for (let x = (y / 6) % 2 ? 0 : 8; x < 160; x += 16) { c.fillStyle = night ? '#1b1d1e' : '#5a4a3c'; c.fillRect(x, y, 15, 5); }
      c.fillStyle = night ? '#232628' : '#6d6a60'; c.fillRect(0, 70, 160, 30);
      c.fillStyle = '#2a2420'; c.fillRect(48, 8, 64, 66); c.fillStyle = '#121212'; c.fillRect(52, 12, 56, 62);
      if (night) { const g = c.createRadialGradient(80, 6, 2, 80, 40, 70); g.addColorStop(0, '#f3e0a066'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, 160, 100); }
    }
    const spec = this.spec('camera');
    const fig = document.createElement('canvas'); fig.width = 44; fig.height = 68;
    const f = fig.getContext('2d');
    if (paintVisitorArt(f, spec, 'figure', 44, 68)) {
      c.drawImage(fig, 58, 26);
      if (this.stage === 'reception') {
        c.fillStyle = '#695040'; c.fillRect(105, 81, 16, 10);
        c.fillStyle = '#a67d5f'; c.fillRect(103, 81, 5, 10);
        c.fillStyle = '#574439'; c.fillRect(104, 83, 3, 6);
      }
    } else {
      drawFigure(f, { ...spec, rug: this.stage === 'reception' });
      c.drawImage(fig, 64, 30);
    }
    // Camera quality: the basement garage's camera is grainy and drops lines.
    const grain = [.32, .22, .14, .09, .05][lab] ?? .2;
    const img = c.getImageData(0, 0, 160, 100), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 255 * grain; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(img, 0, 0);
    this.peep.replaceChildren(portraitCanvas(this.spec('peephole'), 'bust'));
    this.director.caption.setPortraitOverride(this.director.identity(this.visitor), this.spec('peephole'));
  }

  // ---------- notebook ----------
  renderNotes() {
    const seen = this.state.observed[this.visitor.id] || [];
    const evidence = evidenceOf(this.visitor);
    this.notes.replaceChildren();
    for (const tell of seen) {
      const t = content.get('tells', tell), e = evidence.find((x) => x.tell === tell);
      const li = document.createElement('li'); li.dataset.category = t?.category || '';
      li.innerHTML = '<small></small><p></p>';
      li.querySelector('small').textContent = CATEGORY[t?.category] || 'Sinal';
      li.querySelector('p').textContent = e?.observe || t?.inspect || tell;
      this.notes.append(li);
    }
    this.element.querySelector('.door-notes-empty').hidden = seen.length > 0;
  }

  note(found) {
    if (!found.length) return;
    tapeSfx.press(); this.renderNotes();
    this.notes.lastElementChild?.classList.add('is-new');
  }

  // ---------- inspection ----------
  inspect(how) {
    if (!this.visitor) return;
    if (how === 'camera') { gameEvents.emit('door_camera_inspected'); this.note(inspect(this.state, this.visitor, 'camera')); this.flash('.door-cam'); }
    if (how === 'peephole') { gameEvents.emit('peephole_inspected'); this.note(inspect(this.state, this.visitor, 'peephole')); this.flash('.door-peep'); }
    if (how === 'order') { gameEvents.emit('work_order_inspected'); this.order.hidden = !this.order.hidden; this.paper.hidden = true; this.note(inspect(this.state, this.visitor, 'order')); }
    if (how === 'paper') { this.paper.hidden = !this.paper.hidden; this.order.hidden = true; this.renderPaper(); }
    this.director.save();
  }

  flash(selector) { const el = this.element.querySelector(selector); el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); }

  renderOrder() {
    const job = this.visit.job, c = job?.commission || {}, quote = this.director.quote(job);
    const rows = [
      ['Cliente', this.visitor.name], ['Peça', c.title || 'Tapete'], ['O que aconteceu', c.story || this.visitor.alibi],
      ['Valor', quote ? money(quote.value) : '—'], ['Retirada', this.visit.night ? '06:00 em ponto' : 'Fim do expediente'],
    ];
    if (this.delivery) rows.push(['Bancada', `${VERDICT[this.delivery.verdict] || 'Peça pronta'}${this.delivery.evidence ? ` · vestígios ${(this.delivery.evidence.traces * 100).toFixed(1)}%` : ''}`]);
    this.order.innerHTML = '<h3>Ficha de serviço</h3><dl></dl>';
    this.decorateEvidence(this.order, 'order');
    const dl = this.order.querySelector('dl');
    for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); }
  }

  renderPaper() {
    const list = this.director.clippings();
    this.paper.replaceChildren();
    const h = document.createElement('h3'); h.textContent = 'Recortes sobre o balcão'; this.paper.append(h);
    this.decorateEvidence(this.paper, 'paper');
    if (!list.length) { const p = document.createElement('p'); p.textContent = 'Nenhum recorte guardado.'; this.paper.append(p); return; }
    for (const clip of list) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'door-clip';
      b.innerHTML = '<small></small><strong></strong><span></span>';
      b.querySelector('small').textContent = `${clip.paper} · ${clip.date}`;
      b.querySelector('strong').textContent = clip.headline; b.querySelector('span').textContent = clip.body;
      b.onclick = () => { b.classList.toggle('is-open'); this.note(inspect(this.state, this.visitor, 'paper', { sources: [clip.id] })); this.director.save(); };
      this.paper.append(b);
    }
  }

  decorateEvidence(container, kind) {
    if (!artEnabled()) return;
    const art = document.createElement('img');
    art.className = 'vhs-evidence-preview';
    art.alt = '';
    art.src = artUrl(kind);
    container.prepend(art);
  }

  // ---------- actions ----------
  setActions(list) {
    this.actions.replaceChildren();
    for (const [label, value, cls] of list) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls;
      b.onclick = () => this.pick(value); this.actions.append(b);
    }
  }

  decisionActions() {
    const list = this.stage === 'reception'
      ? [['Aceitar a peça', 'accept', 'is-primary'], ['Recusar', 'refuse'], ['Chamar a polícia', 'police']]
      : [['Entregar a peça', 'deliver', 'is-primary'], ['Chamar a polícia', 'police']];
    if (this.state.drawer) list.push(['Pegar a espingarda', 'aim', 'is-danger']);
    else if (this.director.drawerAvailable()) list.push(['Abrir a gaveta do balcão', 'drawer', 'is-drawer']);
    this.setActions(list);
  }

  async pick(value) {
    if (value === 'drawer') { await this.director.openDrawer(); this.decisionActions(); return; }
    if (value === 'aim') {
      this.element.classList.add('is-aiming'); tapeSfx.glitch(true);
      this.setActions([['Atirar', 'shoot', 'is-danger'], ['Baixar a arma', 'lower']]);
      return;
    }
    if (value === 'lower') { this.element.classList.remove('is-aiming'); this.decisionActions(); return; }
    if ((value === 'refuse' || value === 'police') && !this.confirming) {
      this.confirming = value;
      this.setActions([[value === 'police' ? 'Confirmar: ligar do orelhão' : 'Confirmar: devolver a ficha', value, 'is-primary'], ['Voltar', 'back']]);
      return;
    }
    if (value === 'back') { this.confirming = null; this.decisionActions(); return; }
    this.confirming = null;
    this.actions.replaceChildren();
    this.resolve?.(value);
  }

  // ---------- scenes ----------
  async open(visit, stage, delivery = null, { artworkPreview = false } = {}) {
    this.visit = visit; this.visitor = content.get('visitors', visit.visitor); this.stage = stage; this.delivery = delivery;
    this.mood = 'neutral'; this.order.hidden = true; this.paper.hidden = true;
    this.element.hidden = false; this.element.classList.remove('is-aiming', 'is-cut');
    this.element.dataset.shift = visit.night ? 'night' : 'day'; this.element.dataset.stage = stage;
    document.body.classList.add('door-open');
    this.element.querySelector('.door-clock').textContent = `${visit.night ? 'NOITE' : 'DIA'} ${this.state.day} · ${stage === 'reception' ? (visit.night ? '02:47' : '10:15') : (visit.night ? '06:00' : '17:40')}`;
    this.element.querySelector('.door-stamp').textContent = stage === 'reception' ? 'RECEPÇÃO' : 'ENTREGA';
    this.renderOrder(); this.renderNotes(); this.drawFeed();
    warmDoorArt(this.director.identity(this.visitor)).then((ready) => {
      if (ready && this.visit === visit && this.stage === stage && !this.element.hidden) this.drawFeed();
    });
    if (artworkPreview) {
      this.answerButton.hidden = true;
      this.setActions([['Voltar à bancada', 'back-to-bench', 'is-primary']]);
      await new Promise((resolve) => { this.resolve = resolve; });
      this.close();
      return;
    }
    this.setActions([]);
    tapeSfx.insert?.();
    // The bell: the player answers.
    this.answerButton.hidden = false;
    await new Promise((resolve) => { this.answerButton.onclick = resolve; });
    this.answerButton.hidden = true;
    gameEvents.emit('door_answered');
    this.decisionActions();
    const decision = new Promise((resolve) => { this.resolve = resolve; });
    const knot = stage === 'reception' ? 'recepcao' : 'entrega';
    if (hasDialogue(this.visitor.id)) {
      const runner = new DialogueRunner(this.visitor.id);
      this.director.caption.runInk(runner, knot, { onLine: (tags) => {
        if (tags.mood) { this.mood = tags.mood; this.peep.replaceChildren(portraitCanvas(this.spec('peephole'), 'bust')); }
        if (tags.tell) { this.note(this.observeTag(tags.tell)); this.director.save(); }
      } }).catch((e) => console.error(e));
    }
    const value = await decision;
    this.director.caption.hide();
    return value;
  }

  // A tell spoken in the dialogue is always recorded, even if the inspection rules would hide it.
  observeTag(tell) {
    const list = this.state.observed[this.visitor.id] ||= [];
    if (list.includes(tell) || !this.visitor.tells.includes(tell)) return [];
    list.push(tell); return [{ tell }];
  }

  // Rug signs confirmed at the bench (luminol, tweezers...) are written into the notebook.
  benchFindings() { return inspect(this.state, this.visitor, 'bench'); }

  async outcome(result) {
    if (result.action === 'shoot') {
      this.element.classList.add('is-cut'); tapeSfx.glitch(true);
      await new Promise((r) => setTimeout(r, 1400));
    }
    this.element.classList.remove('is-aiming');
    if (result.text) await this.director.caption.say({ speaker: 'narrador', text: result.text, mood: result.action === 'shoot' ? 'tense' : 'neutral' });
    this.director.caption.hide();
  }

  close() {
    this.element.hidden = true; document.body.classList.remove('door-open');
    this.director.caption.hide(); this.resolve = null;
  }
}
