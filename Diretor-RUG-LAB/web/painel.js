const find = id => document.getElementById(id);
const cardTitle = find('title');
const hint = find('hint');
const note = find('note');
const countdown = find('countdown');
const actions = find('actions');
const statusLine = find('status');
const errorLine = find('error');
const activity = find('activity');
const output = find('output');
const reference = find('reference');
const referenceLink = find('reference-link');
const connection = find('connection');
const connectionText = find('connection-text');
const teamBox = find('team');
const teamStatus = find('team-status');
const checkLogins = find('check-logins');

const staff = {
  Codex: { initials: 'CX', face: '#a8d9bb', role: 'Direção, arte PS1 VHS, narrativa e experiência do jogador', menu: '8' },
  Claude: { initials: 'CL', face: '#e3a789', role: 'Motor, piloto jogável, desempenho, testes e escritório', menu: '9' },
};

let current;
let viewKey;
let sending = false;
let connected = false;
let busyTeam = false;

function text(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function button(label, onClick, className = '') {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  if (className) element.className = className;
  element.addEventListener('click', onClick);
  return element;
}

function clock(ms) {
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function remaining(ms) {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, '0')}min` : `${minutes} min`;
}

async function post(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Painel-Token': current.secret },
    body: JSON.stringify(body ?? {}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

async function send(answer, restart = false) {
  if (sending || !connected) return;
  sending = true;
  text(errorLine, '');
  for (const item of actions.querySelectorAll('button')) item.disabled = true;
  try {
    await post(restart ? '/reiniciar' : '/responder', { id: current.question?.id, answer });
    await refresh();
  } catch (error) {
    text(errorLine, error.message);
  } finally {
    sending = false;
    for (const item of actions.querySelectorAll('button')) item.disabled = !connected;
  }
}

/* ---------- Team ---------- */

const cards = {};
for (const [name, info] of Object.entries(staff)) {
  const card = document.createElement('article');
  card.className = 'employee';
  card.dataset.state = 'unknown';
  card.style.setProperty('--face', info.face);
  card.innerHTML = `
    <div class="emp-head">
      <div class="avatar" aria-hidden="true"></div>
      <div><h3></h3><p class="role"></p></div>
    </div>
    <p class="emp-state"></p>
    <p class="emp-detail"></p>
    <div class="shift" hidden><div class="shift-bar"><i></i></div></div>
    <div class="emp-actions"></div>`;
  card.querySelector('.avatar').textContent = info.initials;
  card.querySelector('h3').textContent = name;
  card.querySelector('.role').textContent = info.role;
  const talk = button('Conversar', () => send(info.menu), 'primary');
  const shift = button('Mandar para casa', () => toggleHome(name));
  const terminal = button('Terminal ↗', () => openTerminal(name), 'ghost');
  terminal.title = `Abre uma sessão interativa de ${name} na pasta do RUG LAB.`;
  card.querySelector('.emp-actions').append(talk, shift, terminal);
  teamBox.append(card);
  cards[name] = { card, talk, shift, terminal,
    state: card.querySelector('.emp-state'), detail: card.querySelector('.emp-detail'),
    bar: card.querySelector('.shift'), fill: card.querySelector('.shift-bar i') };
}

function employeeState(name, state) {
  const home = state.team?.[name];
  if (home) {
    const left = home.until - state.now;
    return {
      key: 'home',
      label: `Em casa · volta às ${clock(home.until)}`,
      detail: `Faltam ${remaining(left)}. Motivo: ${home.reason}. Ele volta sozinho e retoma o que estava esperando.`,
      progress: 1 - left / (home.until - home.since),
    };
  }
  const observed = state.agents?.[name]?.state;
  const working = observed === 'working';
  const table = {
    working: ['working', 'Trabalhando agora', 'Está numa tarefa desta rodada.'],
    ready: ['available', 'Disponível', 'Concluiu a última tarefa.'],
    connected: ['available', 'Disponível', 'Login confirmado.'],
    home: ['available', 'Disponível', 'Voltou ao escritório.'],
    login: ['login', 'Precisa entrar de novo', `Abra o terminal de ${name} e faça login. Depois use “Verificar logins”.`],
    offline: ['offline', 'Sem conexão', 'A última tentativa não alcançou o serviço. Verifique a internet.'],
    error: ['error', 'Falhou na última tarefa', 'Veja “Atividade técnica” para o motivo.'],
    limited: ['available', 'Disponível', 'O último limite já passou.'],
  };
  const [key, label, detail] = table[observed] ?? ['available', 'No escritório', 'Pronto para receber tarefas.'];
  return { key: working ? 'working' : key, label, detail };
}

function renderTeam(state) {
  const atMenu = state.question?.kind === 'menu';
  for (const [name, view] of Object.entries(cards)) {
    const info = employeeState(name, state);
    view.card.dataset.state = info.key;
    text(view.state, info.label);
    text(view.detail, info.detail);
    view.bar.hidden = info.key !== 'home';
    if (info.key === 'home') view.fill.style.width = `${Math.min(100, Math.max(2, info.progress * 100)).toFixed(1)}%`;
    const home = info.key === 'home';
    view.talk.disabled = !connected || sending || !atMenu || home || state.demoOnly;
    view.talk.title = home ? `${name} está em casa.` : !atMenu ? 'Termine ou volte da etapa atual para conversar.' : `Pergunte algo a ${name} ou sugira uma melhoria.`;
    text(view.shift, home ? 'Chamar de volta' : 'Mandar para casa');
    view.shift.className = home ? 'primary' : 'warn';
    view.shift.disabled = !connected || busyTeam || state.demoOnly;
    view.terminal.disabled = !connected || busyTeam || state.demoOnly;
  }
  checkLogins.disabled = !connected || sending || !atMenu || state.demoOnly;
}

async function toggleHome(name) {
  const home = current.team?.[name];
  if (!home && !confirm(`Mandar ${name} para casa por ${current.homeHours} horas?\n\nEle não recebe tarefas até lá. Se uma rodada precisar dele, ela espera e continua sozinha quando ele voltar.`)) return;
  busyTeam = true;
  renderTeam(current);
  try {
    await post('/equipe', { agent: name, action: home ? 'voltar' : 'casa' });
    text(teamStatus, home ? `${name} voltou ao escritório.` : `${name} foi para casa.`);
    await refresh();
  } catch (error) {
    text(teamStatus, error.message);
  } finally {
    busyTeam = false;
    renderTeam(current);
  }
}

async function openTerminal(name) {
  busyTeam = true;
  renderTeam(current);
  text(teamStatus, `Abrindo ${name}…`);
  try {
    await post(`/terminal-${name.toLowerCase()}`);
    text(teamStatus, `${name} abriu numa janela do Windows. Use Alt+Tab se ela ficar atrás do navegador.`);
  } catch (error) {
    text(teamStatus, error.message);
  } finally {
    busyTeam = false;
    renderTeam(current);
  }
}

checkLogins.addEventListener('click', () => send('10'));

/* ---------- Main card ---------- */

function renderCountdown(state) {
  const wait = state.question?.wait;
  const home = wait && state.team?.[wait.agent];
  countdown.hidden = !home;
  if (home) text(countdown, `${wait.agent} volta em ${remaining(home.until - state.now)} (às ${clock(home.until)}).`);
}

function render(state) {
  window.renderOffice?.(state);
  renderTeam(state);
  renderCountdown(state);
  const question = state.question;
  const working = !question && !state.stopped;
  connection.dataset.state = state.stopped ? 'off' : working ? 'busy' : 'on';
  text(connectionText, state.stopped ? 'Diretor parado' : working ? 'Equipe trabalhando' : question?.kind === 'menu' ? 'Pronto' : 'Esperando você');

  const changed = (question?.id ?? (state.stopped ? 'stopped' : 'working')) !== viewKey;
  text(statusLine, state.step);
  const published = state.step.startsWith('Publicado no GitHub Pages:');
  const link = published ? 'https://ruglab.github.io/' :
    /https:\/\/github\.com\/ruglab\/ruglab\.github\.io\/(?:pull|issues|actions\/runs)\/[0-9]+/.exec(state.step)?.[0];
  reference.hidden = !link;
  if (link) {
    referenceLink.href = link;
    text(referenceLink, published ? 'Abrir jogo publicado ↗' : 'Ver no GitHub ↗');
  }
  const atBottom = output.scrollHeight - output.scrollTop - output.clientHeight < 24;
  text(output, state.log.trim() || 'Sem atividade registrada.');
  if (atBottom && !question?.details) output.scrollTop = output.scrollHeight;
  if (!changed) return;

  const previousView = viewKey;
  viewKey = question?.id ?? (state.stopped ? 'stopped' : 'working');
  actions.replaceChildren();
  text(errorLine, '');
  text(cardTitle, question?.title ?? (state.stopped ? 'Diretor parado' : 'A equipe está trabalhando'));
  text(hint, question?.hint ?? (question ? '' : state.stopped ? 'Clique em Reabrir para voltar ao menu.' : 'Pode fechar esta aba. Quando precisar de você, esta tela mostra o que decidir.'));
  text(note, question?.note ?? '');
  if (previousView !== undefined && document.activeElement === document.body) cardTitle.focus();

  if (state.stopped) {
    actions.append(button('Reabrir Diretor', () => send('', true), 'primary'));
  } else if (question?.choices) {
    const menu = question.kind === 'menu';
    const choices = document.createElement('div');
    choices.className = 'choices' + (menu ? ' menu' : '');
    const secondary = document.createElement('details');
    const extraTitle = document.createElement('summary');
    extraTitle.textContent = 'Outras ações';
    const extraChoices = document.createElement('div');
    extraChoices.className = 'choices menu';
    secondary.append(extraTitle, extraChoices);
    for (const [index, [value, label, description]] of question.choices.entries()) {
      if (menu && ['8', '9', '10'].includes(value)) continue; // handled by the team cards
      const option = button(label, () => send(value), index === 0 ? 'primary' : '');
      if (description) {
        const explanation = document.createElement('span');
        explanation.className = 'button-description';
        explanation.textContent = description;
        option.append(explanation);
      }
      (menu && index > 2 ? extraChoices : choices).append(option);
    }
    actions.append(choices);
    if (extraChoices.childElementCount) actions.append(secondary);
  } else if (question) {
    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1000;
    input.setAttribute('aria-labelledby', 'title');
    if (question.kind === 'number') {
      input.inputMode = 'numeric';
      input.pattern = '[1-9][0-9]{0,8}';
      input.required = true;
    }
    const submit = button(question.kind === 'chat' ? 'Enviar' : 'Continuar', () => {}, 'primary');
    submit.type = 'submit';
    form.append(input, submit);
    if (question.canPlan) form.append(button('Transformar em rodada', () => send('!rodada')));
    if (question.kind === 'number' || question.kind === 'chat') form.append(button('Voltar', () => send('')));
    form.addEventListener('submit', event => {
      event.preventDefault();
      send(input.value);
    });
    actions.append(form);
    if (previousView !== undefined) input.focus();
  }

  if (question?.details || (question?.kind === 'menu' && previousView === 'working' && state.log.trim())) {
    activity.open = true;
    output.scrollTop = 0;
  }
}

async function refresh() {
  try {
    const response = await fetch('/estado', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    current = await response.json();
    connected = true;
    render(current);
    if (!sending) for (const item of actions.querySelectorAll('button')) item.disabled = false;
  } catch {
    connected = false;
    connection.dataset.state = 'off';
    text(connectionText, 'Desconectado');
    text(statusLine, 'O painel está desconectado. Abra Abrir-RUG-LAB.bat na pasta do projeto para voltar.');
    for (const item of document.querySelectorAll('#actions button, #team button, #check-logins')) item.disabled = true;
  }
}

async function poll() {
  await refresh();
  setTimeout(poll, 900);
}

void poll();
