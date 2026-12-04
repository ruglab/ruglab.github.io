import { fork, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { AGENTS, HOME_HOURS, callBack, readTeam, sendHome } from './equipe.mjs';

const demoOnly = process.argv.includes('--demo-only');
const port = demoOnly ? 5190 : 5189;
const origin = 'http://127.0.0.1:' + port;
const marker = 'RUG LAB Diretor Web';
const secret = randomUUID();
const folder = fileURLToPath(new URL('./', import.meta.url));
const terminalLaunchers = new Map([
  ['/terminal-codex', 'Abrir-Codex.bat'],
  ['/terminal-claude', 'Abrir-Claude.bat'],
]);
const assets = new Map([
  ['/', ['text/html; charset=utf-8', readFileSync(new URL('./web/index.html', import.meta.url))]],
  ['/painel.css', ['text/css; charset=utf-8', readFileSync(new URL('./web/painel.css', import.meta.url))]],
  ['/painel.js', ['text/javascript; charset=utf-8', readFileSync(new URL('./web/painel.js', import.meta.url))]],
  ['/escritorio.js', ['text/javascript; charset=utf-8', readFileSync(new URL('./web/escritorio.js', import.meta.url))]],
  ['/escritorio.css', ['text/css; charset=utf-8', readFileSync(new URL('./web/escritorio.css', import.meta.url))]],
]);
let worker;
let question;
let step = 'Iniciando o Diretor.';
let log = '';
let stopped = false;
let lastId = 0;
let room;
let messages = [];
let agents = {};

function startWorker() {
  stopped = false;
  step = 'Iniciando o Diretor.';
  room = null;
  messages = [];
  agents = {};
  worker = fork(fileURLToPath(new URL('./diretor.mjs', import.meta.url)), ['--web-child'], {
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    windowsHide: true,
  });
  for (const stream of [worker.stdout, worker.stderr]) {
    stream.setEncoding('utf8');
    stream.on('data', chunk => { log = (log + chunk).slice(-60000); });
  }
  worker.on('message', message => {
    if (message.type === 'question') question = { ...message, id: ++lastId };
    if (message.type === 'question-cleared') question = null;
    if (message.type === 'step') {
      step = message.text;
      room = message.room ?? null;
    }
    if (message.type === 'office-message') messages = [...messages.slice(-5), message];
    if (message.type === 'agent-availability' && ['Codex', 'Claude'].includes(message.agent)) {
      agents[message.agent] = { state: message.state, at: message.at };
    }
  });
  worker.on('error', error => { log += '\n' + error.message; });
  worker.on('close', code => {
    stopped = true;
    question = null;
    step = code === 0 ? 'Diretor encerrado.' : 'Diretor interrompido. Confira a atividade.';
  });
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

async function readAnswer(req) {
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) throw new Error('Resposta longa demais.');
  }
  return JSON.parse(body);
}

async function launchTerminal(launcher) {
  const child = spawn('cmd.exe', [
    '/d', '/c', launcher,
  ], { cwd: folder, stdio: 'ignore', windowsHide: false });
  await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => {
      if (code === 0) resolve();
      else if (code === 2 && launcher === 'Abrir-Claude.bat') reject(new Error('Claude Code não foi encontrado no PATH do Windows.'));
      else reject(new Error('O Windows não aceitou a abertura do terminal.'));
    });
  });
}

const server = createServer(async (req, res) => {
  if (req.headers.host !== new URL(origin).host) return json(res, 403, { error: 'Acesso local apenas.' });
  const path = req.url.split('?', 1)[0];
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (req.method === 'GET' && path === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method === 'GET' && assets.has(path)) {
    const [type, data] = assets.get(path);
    res.writeHead(200, { 'Content-Type': type });
    return res.end(data);
  }
  if (req.method === 'GET' && req.url === '/estado') {
    return json(res, 200, { marker, secret, question, step, room, messages, agents, team: readTeam(), homeHours: HOME_HOURS, now: Date.now(), log, stopped, demoOnly });
  }
  const launcher = terminalLaunchers.get(req.url);
  if (req.method === 'POST' && (launcher || ['/responder', '/reiniciar', '/equipe'].includes(req.url))) {
    if (demoOnly) return json(res, 403, { error: 'A simulação usa uma conversa fictícia.' });
    if (req.headers.origin !== origin || req.headers['x-painel-token'] !== secret) {
      return json(res, 403, { error: 'Reabra o painel para confirmar esta sessão local.' });
    }
    if (launcher) {
      try {
        await launchTerminal(launcher);
        return json(res, 200, { ok: true });
      } catch (error) {
        return json(res, 500, { error: error.message });
      }
    }
    if (req.url === '/equipe') {
      try {
        const { agent, action } = await readAnswer(req);
        if (!AGENTS.includes(agent) || !['casa', 'voltar'].includes(action)) throw new Error();
        if (action === 'casa') sendHome(agent, 'Mandado para casa por você');
        else callBack(agent);
        return json(res, 200, { ok: true, team: readTeam() });
      } catch {
        return json(res, 400, { error: 'Não foi possível atualizar a equipe.' });
      }
    }
    if (req.url === '/reiniciar') {
      if (!stopped) return json(res, 409, { error: 'O Diretor já está aberto.' });
      startWorker();
      return json(res, 200, { ok: true });
    }
    try {
      const { id, answer } = await readAnswer(req);
      if (!question || id !== question.id) return json(res, 409, { error: 'A etapa mudou. Confira a pergunta atual.' });
      if (typeof answer !== 'string' || answer.length > 1000 ||
          (question.choices && !question.choices.some(([value]) => value === answer))) {
        return json(res, 400, { error: 'Escolha uma resposta disponível.' });
      }
      if (question.kind === 'menu') {
        log = '';
        room = null;
        messages = [];
        step = question.choices.find(([value]) => value === answer)[1];
      }
      question = null;
      worker.send({ answer });
      return json(res, 200, { ok: true });
    } catch {
      return json(res, 400, { error: 'Não foi possível ler a resposta.' });
    }
  }
  return json(res, 404, { error: 'Página indisponível.' });
});

function launch() {
  if (process.argv.includes('--no-browser')) return;
  const url = origin + (demoOnly ? '/?demo=1&preview=1' : process.argv.includes('--demo') ? '/?demo=1' : '/');
  const child = spawn('cmd.exe', ['/d', '/c', 'start', '""', url], {
    stdio: 'ignore', windowsHide: true,
  });
  child.on('error', () => console.log('Abra ' + origin + ' no navegador.'));
}

server.on('error', async error => {
  if (error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(origin + '/estado', { signal: AbortSignal.timeout(1500) });
      if ((await response.json()).marker === marker) {
        launch();
        return;
      }
    } catch { /* The port is busy and belongs to a different service. */ }
  }
  console.error('Não foi possível abrir o painel local. ' + error.message);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  if (!demoOnly) startWorker();
  console.log('Painel do RUG LAB disponível em ' + origin);
  console.log('Mantenha esta janela aberta enquanto usa o painel ou a prévia do jogo.');
  launch();
});

process.once('SIGINT', () => {
  worker?.kill();
  server.close();
});
