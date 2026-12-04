(() => {
  const find = id => document.getElementById(id);
  const floorplan = find('floorplan');
  const roomLayer = find('office-rooms');
  const agentLayer = find('office-agents');
  const toggle = find('demo-toggle');
  const progress = find('demo-progress');
  const playback = find('demo-play');
  const params = new URLSearchParams(location.search);
  const preview = params.has('preview');
  const colors = { Codex: '#a8d9bb', Claude: '#e3a789', 'Você': '#f5d18d', GitHub: '#b8ccec', Diretor: '#cac6ae' };
  const rooms = [
    { id: 'mesa', x: 0, y: 0, label: 'Direção', color: '#507269', title: 'Mesa do Diretor', about: 'O Codex transforma seu pedido em uma melhoria que dá para testar.', prop: 'table' },
    { id: 'oficina', x: 1, y: 0, label: 'Oficina', color: '#506b73', title: 'Oficina dos agentes', about: 'O agente responsável trabalha numa cópia separada do jogo.', prop: 'desk' },
    { id: 'revisao', x: 2, y: 0, label: 'Revisão', color: '#79654f', title: 'Sala de revisão', about: 'O outro agente lê a mudança, aponta problemas e devolve o trabalho para ajustes.', prop: 'table' },
    { id: 'teste', x: 0, y: 1, label: 'Playtest', color: '#655772', title: 'Sala de playtest', about: 'Você abre a prévia, confere o que mudou e diz o que ainda precisa melhorar.', prop: 'arcade' },
    { id: 'ci', x: 1, y: 1, label: 'Testes', color: '#656a4e', title: 'Sala de testes', about: 'O computador verifica automaticamente se o jogo ainda compila e funciona.', prop: 'rack' },
    { id: 'site', x: 2, y: 1, label: 'Publicação', color: '#496b68', title: 'Sala de publicação', about: 'Com sua aprovação, a mudança entra na versão principal e o GitHub atualiza o site.', prop: 'desk' },
  ];
  const away = { id: 'casa', title: 'Fora do escritório', about: 'Quem bateu no limite de uso descansa em casa e volta sozinho quando o prazo acaba. As rodadas esperam e continuam do ponto onde pararam.' };
  const demo = [
    { room: 'mesa', actor: 'Codex', bubble: 'Uma melhoria de cada vez.', title: '1. Você escolhe o problema', messages: [['Você', 'Na primeira limpeza, eu não sei quando já posso avançar.'], ['Codex', 'Vou propor um aviso simples quando a peça estiver pronta para o próximo passo.']] },
    { room: 'oficina', actor: 'Claude', bubble: 'Estou ajustando o jogo.', title: '2. A equipe trabalha', messages: [['Codex', 'Claude, mantenha o aviso até a pessoa usar a próxima ferramenta.'], ['Claude', 'Vou aplicar a mudança numa cópia separada do jogo.']] },
    { room: 'revisao', actor: 'Codex', bubble: 'Achei um caso que falta.', title: '3. Um agente revisa o outro', messages: [['Claude', 'A prévia já mostra o aviso na primeira limpeza.'], ['Codex', 'Vamos conferir também quando o jogador reabrir uma partida salva.']] },
    { room: 'teste', actor: 'Você', bubble: 'Sua vez de jogar.', title: '4. Você joga e dá feedback', messages: [['Codex', 'Lave a primeira peça. O aviso deve aparecer antes de trocar de ferramenta.'], ['Você', 'Funcionou. Quero ler a frase por um pouco mais de tempo.']] },
    { room: 'oficina', actor: 'Claude', bubble: 'Vou ajustar seu feedback.', title: '5. A equipe ajusta (Codex foi para casa)', home: ['Codex'], messages: [['Claude', 'Aumentei o tempo do aviso. A nova prévia está pronta.'], ['Diretor', 'Codex bateu no limite de uso e foi para casa. Volta em 5 horas; a revisão espera por ele.']] },
    { room: 'ci', actor: 'GitHub', bubble: 'Testes em andamento.', title: '6. O GitHub confere', messages: [['Diretor', 'A prévia foi aprovada. Enviei a mudança para revisão.'], ['GitHub', 'Os testes automáticos passaram.']] },
    { room: 'site', actor: 'Você', bubble: 'Você decide publicar.', title: '7. Você aprova o site', messages: [['Diretor', 'A versão está pronta. Publique quando quiser disponibilizá-la no site.'], ['Você', 'Pode publicar esta rodada.']] },
  ];

  function project(x, y, height = 0) {
    return [290 + (x - y) * 105, 118 + (x + y) * 45 - height];
  }

  function poly(points, fill, className) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    node.setAttribute('points', points.map(point => project(...point).join(',')).join(' '));
    node.setAttribute('fill', fill);
    if (className) node.setAttribute('class', className);
    floorplan.append(node);
    return node;
  }

  function prism(x, y, width, depth, bottom, top, topColor, left, right) {
    poly([[x,y+depth,bottom],[x+width,y+depth,bottom],[x+width,y+depth,top],[x,y+depth,top]], left);
    poly([[x+width,y,bottom],[x+width,y+depth,bottom],[x+width,y+depth,top],[x+width,y,top]], right);
    poly([[x,y,top],[x+width,y,top],[x+width,y+depth,top],[x,y+depth,top]], topColor);
  }

  function place(node, x, y, height = 0) {
    const [px, py] = project(x, y, height);
    node.style.left = `${100 * px / 690}%`;
    node.style.top = `${100 * py / 410}%`;
  }

  function drawRooms() {
    prism(0, 0, 3, 2, -13, 0, '#263936', '#233532', '#192b2a');
    for (const room of rooms) {
      const { x, y } = room;
      room.floor = poly([[x+.025,y+.025],[x+.975,y+.025],[x+.975,y+.975],[x+.025,y+.975]], room.color, 'room-floor');
      if (x === 0) prism(x+.025, y+.025, .025, .95, 0, 31, '#9bafa0', '#536b64', '#698178');
      if (y === 0) prism(x+.025, y+.025, .95, .025, 0, 31, '#9bafa0', '#698178', '#536b64');
    }
    for (const room of rooms) {
      const { x, y, prop } = room;
      if (prop === 'rack' || prop === 'arcade') {
        prism(x+.17, y+.20, .32, .29, 0, 32, '#bb9470', '#594e49', '#413b37');
        prism(x+.22, y+.29, .22, .13, 14, 28, '#a5d8b8', '#5a9b83', '#365d58');
      } else {
        prism(x+.19, y+.21, .40, .31, 0, 13, '#bf9c74', '#735e49', '#55463b');
        prism(x+.27, y+.26, .18, .13, 13, 21, '#b7c5ab', '#739c93', '#587871');
      }
      prism(x+.06, y+.65, .07, .085, 0, 9, '#98a876', '#586c50', '#435642');
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'room-pin';
      pin.textContent = room.label;
      pin.setAttribute('aria-pressed', 'false');
      pin.addEventListener('click', () => { selected = selected === room.id ? null : room.id; paint(); });
      place(pin, x+.78, y+.60, -8);
      room.pin = pin;
      roomLayer.append(pin);
    }
    const sign = document.createElement('span');
    sign.className = 'home-sign';
    sign.textContent = 'Casa';
    place(sign, 0.6, 2.4, 0);
    roomLayer.append(sign);
  }

  const figures = new Map();
  for (const actor of Object.keys(colors)) {
    const marker = document.createElement('div');
    marker.className = 'office-agent';
    marker.style.setProperty('--agent', colors[actor]);
    const figure = document.createElement('span');
    figure.className = 'agent-figure';
    const badge = document.createElement('span');
    badge.className = 'agent-name';
    badge.textContent = actor;
    const bubble = document.createElement('span');
    bubble.className = 'bubble';
    marker.append(figure, badge, bubble);
    agentLayer.append(marker);
    figures.set(actor, { marker, bubble });
  }

  let selected = null;
  let live = {};
  let index = -1;
  let timer;
  let lastPaint;
  drawRooms();

  function paint() {
    const sample = demo[index];
    const homeNow = new Set(sample ? sample.home ?? [] : Object.entries(live.team ?? {}).filter(([, entry]) => entry).map(([name]) => name));
    const event = sample ? { name: sample.room, actor: sample.actor } : live.room;
    const current = event?.name ?? (live.question?.title === 'É sua vez de jogar' ? 'teste' : 'mesa');
    const active = event?.actor ?? null;
    const room = (selected ?? current) === 'casa' ? away : rooms.find(candidate => candidate.id === (selected ?? current)) ?? rooms[0];
    const dialogue = sample
      ? sample.messages
      : (live.messages ?? []).slice(-3).map(message => [message.speaker, message.text]);
    const key = JSON.stringify([index, selected, current, active, dialogue, [...homeNow]]);
    if (key === lastPaint) return;
    lastPaint = key;
    find('room-title').textContent = room.title;
    find('room-info').textContent = room.about;
    for (const item of rooms) {
      item.pin.classList.toggle('active', item.id === current);
      item.floor.classList.toggle('active', item.id === current);
      item.pin.setAttribute('aria-pressed', String(item.id === room.id));
    }
    const defaults = { Codex: 'mesa', Claude: 'oficina', 'Você': 'teste' };
    const used = new Map();
    for (const [actor, { marker, bubble }] of figures) {
      const atHome = homeNow.has(actor);
      marker.classList.toggle('away', atHome);
      if (atHome) {
        marker.hidden = false;
        marker.classList.remove('active');
        const offset = used.get('casa') ?? 0;
        used.set('casa', offset + 1);
        place(marker, 1.35 + offset * .5, 3.05 - offset * .5, 18);
        bubble.textContent = '';
        marker.querySelector('.agent-name').textContent = actor + ' · em casa';
        continue;
      }
      marker.querySelector('.agent-name').textContent = actor;
      const location = rooms.find(item => item.id === (actor === active ? current : defaults[actor])) ?? rooms[0];
      marker.hidden = !Object.hasOwn(defaults, actor) && actor !== active;
      if (marker.hidden) continue;
      const offset = used.get(location.id) ?? 0;
      used.set(location.id, offset + 1);
      marker.classList.toggle('active', actor === active);
      place(marker, location.x+.53+offset*.16, location.y+.53+offset*.17, 18);
      const reply = dialogue.findLast(([speaker]) => speaker === actor)?.[1];
      bubble.textContent = actor === active ? (sample?.bubble ?? (reply ? reply.slice(0, 64) : 'Em andamento')) : '';
    }
    const conversation = find('office-conversation');
    conversation.replaceChildren();
    for (const [speaker, message] of dialogue.length ? dialogue : [['Escritório', 'Os retornos dos agentes aparecem aqui durante a rodada.']]) {
      const row = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = speaker;
      row.append(name, document.createTextNode(message));
      conversation.append(row);
    }
    find('office-mode').textContent = sample
      ? `Simulação · ${sample.title}`
      : 'Ao vivo · Clique numa sala para saber o que acontece ali.';
    progress.textContent = sample ? `${index+1} de ${demo.length}` : '';
    find('demo-back').disabled = index <= 0;
    find('demo-next').disabled = index >= demo.length - 1;
  }

  function pause() {
    clearInterval(timer);
    timer = undefined;
    playback.setAttribute('aria-pressed', 'false');
    playback.textContent = 'Reproduzir';
  }

  function move(next) {
    index = Math.min(demo.length - 1, Math.max(0, next));
    selected = null;
    if (index === demo.length - 1) pause();
    paint();
  }

  toggle.addEventListener('click', () => {
    if (preview && index >= 0) {
      location.href = 'http://127.0.0.1:5189/';
      return;
    }
    pause();
    const showing = index < 0;
    index = showing ? 0 : -1;
    selected = null;
    toggle.setAttribute('aria-pressed', String(showing));
    toggle.textContent = showing ? (preview ? 'Abrir painel ao vivo' : 'Voltar ao vivo') : 'Ver como funciona';
    find('demo-controls').hidden = !showing;
    find('live-controls').hidden = showing;
    paint();
  });
  find('demo-back').addEventListener('click', () => { pause(); move(index - 1); });
  find('demo-next').addEventListener('click', () => { pause(); move(index + 1); });
  playback.addEventListener('click', () => {
    if (timer) { pause(); return; }
    if (index === demo.length - 1) move(0);
    playback.setAttribute('aria-pressed', 'true');
    playback.textContent = 'Pausar';
    timer = setInterval(() => move(index + 1), 5000);
  });
  window.renderOffice = state => { live = state; if (index < 0) paint(); };
  paint();
  if (params.has('demo') || preview) toggle.click();
})();
