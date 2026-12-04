// End of a night shift: the answering machine plays what came in, the morning paper arrives,
// and the fax catalogue offers labs and investigation tools. Also shows campaign endings.
import { content } from '../content/ContentRegistry.js';
import { INVESTIGATION, DEBT, debtStatus } from '../campaign/Campaign.js';
import { tapeSfx } from '../audio/TapeSfx.js';
import { money } from './CareerUI.js';

const ENDINGS = {
  preso: ['FIM DA FITA · PRESO', 'Duas pessoas que só queriam um tapete limpo. A polícia não precisou de luminol para entender a oficina.'],
  investigado: ['FIM DA FITA · OFICINA LACRADA', 'Suspeita demais. Uma faixa amarela cruza a porta de ferro e a CAM 01 passa a gravar só a rua.'],
  cobrado: ['FIM DA FITA · COBRADO', 'Benny chegou com dois homens e um caminhão. Levaram a rotativa, o extrator e a placa da porta. A dívida do seu tio agora tem o seu nome.'],
  quitado: ['FIM DA FITA · QUITADO', 'Benny conta as notas duas vezes, rasga a via amarela e vai embora sem olhar para trás. A oficina é sua. Pela primeira vez, a CAM 01 grava só a chuva.'],
  quitado_atraso: ['FIM DA FITA · QUITADO, POR POUCO', 'Os juros doeram, mas a última parcela fechou a conta. Benny guarda o livro. Você guarda a oficina, e o costume de olhar a rua antes de abrir a porta.'],
};

export class ShiftEndUI {
  constructor(director) {
    this.director = director;
    const el = this.element = document.createElement('dialog');
    el.className = 'shift-end';
    el.innerHTML = '<header><small class="shift-kicker"></small><h2></h2></header><div class="shift-grid">'
      + '<section class="shift-debt"><h3>Caderno do Benny</h3><ol></ol><p></p></section>'
      + '<section class="shift-machine"><h3>Secretária eletrônica</h3><ol></ol></section>'
      + '<section class="shift-paper"><h3>Jornal da manhã</h3><div></div></section>'
      + '<section class="shift-fax"><h3>Catálogo por fax</h3><div></div></section></div>'
      + '<footer><p class="shift-summary"></p><button type="button" class="shift-continue">Abrir a oficina</button></footer>';
    document.body.append(el);
    el.addEventListener('cancel', (e) => e.preventDefault());
  }

  async open({ news = [], ending = null, debt = null } = {}) {
    const d = this.director, el = this.element, state = d.state, career = d.scene.career.state;
    el.dataset.ending = ending || '';
    el.querySelector('.shift-kicker').textContent = ending ? 'CAM 02 · OFICINA · SEM SINAL' : `FIM DO TURNO · DIA ${state.day - 1 || 1}`;
    el.querySelector('h2').textContent = ending ? ENDINGS[ending][0] : `Amanhece. Dia ${state.day}.`;
    const machine = el.querySelector('.shift-machine ol'); machine.replaceChildren();
    const paper = el.querySelector('.shift-paper div'); paper.replaceChildren();
    for (const { collection, item } of news) {
      if (collection === 'messages') {
        const li = document.createElement('li'); li.dataset.tone = item.tone;
        li.innerHTML = '<small></small><p></p>'; li.querySelector('small').textContent = `BIPE · ${content.get('visitors', item.from)?.name || item.from}`; li.querySelector('p').textContent = item.text;
        machine.append(li);
      } else {
        const art = document.createElement('article');
        art.innerHTML = '<small></small><strong></strong><p></p>';
        art.querySelector('small').textContent = `${item.paper} · ${item.date}`; art.querySelector('strong').textContent = item.headline; art.querySelector('p').textContent = item.body;
        paper.append(art);
      }
    }
    if (!machine.childElementCount) machine.innerHTML = '<li class="is-empty"><p>0 recados. Só o chiado da fita.</p></li>';
    if (!paper.childElementCount) paper.innerHTML = '<p class="is-empty">Nenhuma notícia sobre você. Ainda.</p>';
    for (const key of news.map((n) => `${n.collection}:${n.item.id}`)) if (!state.seen.includes(key)) state.seen.push(key);
    this.renderFax();
    this.renderDebt(debt);
    el.querySelector('.shift-summary').textContent = ending ? ENDINGS[ending][1]
      : `Caixa ${money(career.money)} · suspeita ${career.suspicion} · mortos na porta: ${state.kills.guilty + state.kills.innocent}`;
    const button = el.querySelector('.shift-continue');
    button.textContent = ending ? 'Rebobinar a fita (nova campanha)' : `Abrir a oficina · dia ${state.day}`;
    el.showModal(); tapeSfx.insert?.();
    await new Promise((resolve) => { button.onclick = resolve; });
    el.close();
  }

  // Benny's ledger: one carbon line per installment, stamped PAGO / ATRASADO, the next one circled.
  renderDebt(debt) {
    const state = this.director.state, d = state.debt || { paid: 0, missed: 0 }, list = this.element.querySelector('.shift-debt ol');
    list.replaceChildren();
    const next = debtStatus(state), done = d.paid + d.missed;
    const history = state.debtHistory || (state.debtHistory = []);
    if (debt) history[debt.index] = debt.paid ? 'paid' : 'missed';
    DEBT.due.forEach((day, i) => {
      const li = document.createElement('li');
      const status = i < done ? (history[i] || (i < d.paid ? 'paid' : 'missed')) : next?.index === i ? 'next' : 'later';
      li.dataset.status = status;
      li.innerHTML = '<span></span><b></b><em></em>';
      li.querySelector('span').textContent = `Parcela ${i + 1} · dia ${day}`;
      li.querySelector('b').textContent = money(status === 'next' ? next.amount : DEBT.amounts[i]);
      li.querySelector('em').textContent = { paid: 'PAGO', missed: 'ATRASADO', next: 'PRÓXIMA', later: '' }[status];
      list.append(li);
    });
    const note = this.element.querySelector('.shift-debt p');
    note.textContent = debt ? (debt.paid ? `Benny levou ${money(debt.amount)} do caixa hoje cedo.` : `Faltou dinheiro: ${money(debt.amount)} viraram ${money(debt.next?.amount ?? debt.amount)} com juros.`)
      : next ? `Benny passa na manhã seguinte ao dia ${next.due}. Tenha ${money(next.amount)} no caixa.` : 'Conta fechada.';
  }

  renderFax() {
    const d = this.director, state = d.state, career = d.scene.career, host = this.element.querySelector('.shift-fax div');
    host.replaceChildren();
    const row = (title, detail, price, owned, buy, note) => {
      const item = document.createElement('div'); item.className = 'fax-item' + (owned ? ' is-owned' : '');
      item.innerHTML = '<strong></strong><p></p><span></span>';
      item.querySelector('strong').textContent = title; item.querySelector('p').textContent = detail;
      item.querySelector('span').textContent = owned ? 'NA OFICINA' : note || money(price);
      if (!owned && buy) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Encomendar';
        b.disabled = career.state.money < price;
        b.onclick = () => { if (career.state.money < price) return; career.state.money -= price; buy(); d.save(); tapeSfx.press(); this.renderFax(); d.scene.restorationUI?.careerUI?.update?.(0); };
        item.append(b);
      }
      host.append(item);
    };
    const labs = content.all('labs').sort((a, b) => a.level - b.level);
    const nextLab = labs.find((l) => l.level === state.lab + 1);
    const current = labs.find((l) => l.level === state.lab);
    if (current) row(`${current.name} (atual)`, `${current.effect} Câmera: ${current.camera}`, 0, true);
    if (nextLab) row(nextLab.name, `${nextLab.description} Câmera: ${nextLab.camera}`, nextLab.price, false, () => { state.lab = nextLab.level; });
    for (const t of content.all('tools').filter((t) => t.family === 'investigacao' && t.level <= state.lab + 1).sort((a, b) => a.level - b.level)) {
      const owned = t.price === 0 || state.owned.includes(t.id);
      row(t.name, `${t.description} ${t.effect}`, t.price, owned, INVESTIGATION[t.id] ? () => state.owned.push(t.id) : null, INVESTIGATION[t.id] ? '' : 'em breve');
    }
    const p = document.createElement('p'); p.className = 'fax-note';
    p.textContent = 'Bombas, rotativas, rodos e extratoras: bancada (U). Produtos novos chegam na fase F6.';
    host.append(p);
  }
}
