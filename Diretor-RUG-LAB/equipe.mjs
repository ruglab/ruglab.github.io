// Team roster shared by the panel server and the Diretor worker.
// The file dados/equipe.json is the single source of truth, so both processes always agree
// on who is at home. An agent sent home returns by itself when the time is up.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOME_HOURS = 5;
export const AGENTS = ['Codex', 'Claude'];
const file = join(dirname(fileURLToPath(import.meta.url)), 'dados', 'equipe.json');

function load() {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  } catch {
    return {};
  }
}

function save(team) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file + '.tmp', JSON.stringify(team, null, 2), 'utf8');
  renameSync(file + '.tmp', file);
}

/** Who is at home right now: { Codex: { until, since, reason } | null, ... }. Expired entries read as null. */
export function readTeam(now = Date.now()) {
  const team = load();
  return Object.fromEntries(AGENTS.map(name => {
    const entry = team[name];
    return [name, entry && entry.until > now ? entry : null];
  }));
}

export function homeUntil(name, now = Date.now()) {
  return readTeam(now)[name]?.until ?? 0;
}

export function sendHome(name, reason, hours = HOME_HOURS) {
  if (!AGENTS.includes(name)) throw new Error('Agente desconhecido.');
  const team = load();
  const since = Date.now();
  team[name] = { since, until: since + hours * 3600_000, reason };
  save(team);
  return team[name];
}

export function callBack(name) {
  if (!AGENTS.includes(name)) throw new Error('Agente desconhecido.');
  const team = load();
  delete team[name];
  save(team);
}

export function clock(ms) {
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
