// Flow beat between cleaning steps: when a line of the "A fazer" slip is ticked off, a strip of
// masking tape slaps onto the middle of the screen: "SUJEIRA ✓" and, under it, what comes next
// and with which tools. It never takes input and leaves after ~2.4 s.
import { tapeSfx } from '../audio/TapeSfx.js';

export const STEP_INFO = {
  dirt: { name: 'Sujeira', how: '1 PRESSÃO: varra a sujeira solta' },
  stain: { name: 'Manchas', how: '2 PRODUTO → espere agir → 3 ROTATIVA' },
  blood: { name: 'Sangue', how: 'Água FRIA (T) + 3 ROTATIVA' },
  rinse: { name: 'Enxágue', how: '1 PRESSÃO: tire o produto' },
  wet: { name: 'Secagem', how: '4 RODO + 5 ASPIRADOR' },
};

export class StepStamp {
  constructor() {
    const el = this.element = document.createElement('div');
    el.className = 'step-stamp'; el.hidden = true; el.setAttribute('role', 'status');
    el.innerHTML = '<strong></strong><span></span>';
    document.body.append(el);
    this.title = el.querySelector('strong'); this.next = el.querySelector('span');
  }

  show(title, next = '', { final = false } = {}) {
    const el = this.element;
    this.title.textContent = title; this.next.textContent = next;
    el.dataset.final = final ? '1' : '';
    el.hidden = false; el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in');
    tapeSfx.press(); setTimeout(() => tapeSfx.spotClean(final ? 7 : 4), 90);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { el.classList.remove('is-in'); this.timer = setTimeout(() => { el.hidden = true; }, 350); }, final ? 2600 : 2300);
  }

  // A step was ticked off; nextKind is the first open step after it (or null when all done).
  done(kind, nextKind) {
    const info = STEP_INFO[kind]; if (!info) return;
    const next = STEP_INFO[nextKind];
    this.show(`${info.name.toUpperCase()} ✓`, next ? `Agora: ${next.name} · ${next.how}` : 'Tudo certo. Confira e entregue.', { final: !next });
  }

  // First beat of a job: what to do first.
  start(kind) {
    const info = STEP_INFO[kind]; if (!info) return;
    this.show(`COMECE: ${info.name.toUpperCase()}`, info.how);
  }

  destroy() { clearTimeout(this.timer); this.element.remove(); }
}
