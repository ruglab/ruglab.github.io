// VHS closed captions at the bottom of the screen: who speaks (pixel portrait + name), the line
// typed out, choices, and a log. Used by the door scenes and the narrator. The uncle's tutorial
// tape uses TapeNote (top of the screen) so it never fights the door dialogue for this strip.
import { portraitCanvas, PORTRAITS } from '../fx/PixelPortrait.js';
import { content } from '../content/ContentRegistry.js';
import { tapeSfx } from '../audio/TapeSfx.js';

const CPS = 46; // characters per second

export function speakerInfo(id) {
  if (id === 'narrador') return { name: 'Você', look: PORTRAITS.narrador, key: 'narrador' };
  if (id === 'tio') return { name: 'Tio · fita', look: PORTRAITS.tio, key: 'tio' };
  const v = content.get('visitors', id), c = content.get('clients', id);
  const visitor = v || content.all('visitors').find((x) => x.client === id);
  return { name: v?.name || c?.name || visitor?.name || id, look: visitor?.look || { build: 'médio', skin: '', hair: '', clothes: '' }, key: visitor?.returnOf ? visitor.returnOf : (visitor?.id || id) };
}

export class CaptionStrip {
  constructor() {
    const el = this.element = document.createElement('section');
    el.className = 'caption-strip'; el.hidden = true; el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="cap-portrait"></div><div class="cap-body"><b class="cap-speaker"></b><p class="cap-text"></p><div class="cap-choices"></div></div>'
      + '<div class="cap-actions"><button class="cap-log-btn" type="button">Registro</button><span class="cap-next" aria-hidden="true">▼</span></div><ol class="cap-log" hidden></ol>';
    document.body.append(el);
    this.portrait = el.querySelector('.cap-portrait'); this.speaker = el.querySelector('.cap-speaker');
    this.text = el.querySelector('.cap-text'); this.choices = el.querySelector('.cap-choices'); this.log = el.querySelector('.cap-log');
    el.querySelector('.cap-log-btn').onclick = (e) => { e.stopPropagation(); this.log.hidden = !this.log.hidden; };
    el.addEventListener('click', (e) => { if (!e.target.closest('button')) this.advance(); });
    window.addEventListener('keydown', (e) => {
      if (this.element.hidden || this.choices.childElementCount) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.advance(); }
    }, { capture: true });
    this.overrides = {};
  }

  // Lets the door draw the current visitor with the signs the camera can resolve.
  setPortraitOverride(key, spec) { if (spec) this.overrides[key] = spec; else delete this.overrides[key]; }

  show() { this.element.hidden = false; }
  hide() { this.element.hidden = true; this.log.hidden = true; }

  advance() {
    if (this.typing) { this.finishTyping(); return; }
    const done = this.waiting; this.waiting = null; done?.();
  }

  finishTyping() { clearInterval(this.timer); this.typing = false; this.text.textContent = this.full; this.element.classList.add('is-ready'); }

  // One line. Resolves when the player advances (or after `auto` ms if given).
  say({ speaker = 'narrador', text, mood = 'neutral', auto = 0 }) {
    this.show(); this.choices.replaceChildren();
    const info = speakerInfo(speaker);
    const spec = this.overrides[info.key] || { id: info.key, look: info.look, signs: [] };
    this.portrait.replaceChildren(portraitCanvas({ ...spec, mood }, 'bust'));
    this.portrait.dataset.mood = mood;
    this.speaker.textContent = info.name; this.element.dataset.speaker = speaker === 'narrador' ? 'narrator' : speaker === 'tio' ? 'tape' : 'voice';
    const entry = document.createElement('li'); entry.textContent = `${info.name}: ${text}`; this.log.append(entry);
    while (this.log.childElementCount > 120) this.log.firstElementChild.remove();
    this.full = text; this.text.textContent = ''; this.typing = true; this.element.classList.remove('is-ready');
    let n = 0; clearInterval(this.timer);
    this.timer = setInterval(() => {
      n += 2; this.text.textContent = text.slice(0, n);
      if (n % 8 === 0 && speaker !== 'narrador') tapeSfx.hover();
      if (n >= text.length) this.finishTyping();
    }, 2000 / CPS);
    return new Promise((resolve) => {
      this.waiting = resolve;
      if (auto) setTimeout(() => { if (this.waiting === resolve) { this.finishTyping(); this.advance(); } }, auto + text.length * 1000 / CPS);
    });
  }

  choose(options) {
    this.show(); this.finishTyping(); this.choices.replaceChildren();
    return new Promise((resolve) => options.forEach((label, index) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.onclick = (e) => { e.stopPropagation(); this.choices.replaceChildren(); const li = document.createElement('li'); li.textContent = `› ${label}`; this.log.append(li); tapeSfx.press(); resolve(index); };
      this.choices.append(b);
    }));
  }

  // Plays an Ink knot. onLine(tags) is called for every line before it is shown.
  async runInk(runner, knot, { onLine } = {}) {
    runner.start(knot);
    for (let guard = 0, step; guard < 400 && (step = runner.next()); guard++) {
      if (step.choices) { runner.choose(await this.choose(step.choices)); continue; }
      if (!step.text) continue;
      onLine?.(step.tags, step.text);
      await this.say({ speaker: step.tags.speaker || 'narrador', text: step.text, mood: step.tags.mood || 'neutral' });
    }
  }
}

// The uncle's tutorial tape: a small VHS note under the shelf, never blocking the door captions.
export class TapeNote {
  constructor() {
    const el = this.element = document.createElement('aside');
    el.className = 'tape-note'; el.hidden = true;
    el.innerHTML = '<header><span class="tape-rec">▶ FITA DO TIO</span><button type="button" class="tape-skip">Pular fita</button></header><p></p><small></small>';
    document.body.append(el);
    this.text = el.querySelector('p'); this.hint = el.querySelector('small');
    el.querySelector('.tape-skip').onclick = () => this.onSkip?.();
  }
  show(text, { speaker = 'tio', waiting = '' } = {}) {
    this.element.hidden = false; this.element.dataset.speaker = speaker;
    this.text.textContent = text; this.hint.textContent = waiting;
  }
  hide() { this.element.hidden = true; }
}
