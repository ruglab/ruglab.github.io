// Compiles every Ink script in src/content/dialogue/*.ink to src/generated/ink/<name>.json
// (inkjs runtime JSON) and checks the tags the engine relies on:
//   # speaker:<visitor|client|narrador|tio>  # mood:neutral|tense|threat  # tell:<tell id>  # wait:<event>
// Runs before dev, build and test (package.json pre-scripts). Exit code 1 on any error.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Compiler } from 'inkjs/full';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(root, 'src', 'content', 'dialogue');
const OUT = join(root, 'src', 'generated', 'ink');

export const MOODS = ['neutral', 'tense', 'threat'];
// Events the engine emits (src/campaign/GameEvents.js). Keep in sync with the tutorial.
export const WAIT_EVENTS = ['tool_hose_used', 'rug_soaked', 'tool_product_used', 'tool_rotary_used', 'tool_squeegee_used',
  'tool_extractor_used', 'rug_restored', 'door_answered', 'work_order_inspected', 'door_camera_inspected',
  'peephole_inspected', 'day_rug_delivered', 'night_case_started', 'luminol_used', 'deadline_checked',
  'night_delivery_completed', 'counter_drawer_opened'];

const ids = (dir) => existsSync(join(root, 'src', 'content', dir))
  ? new Set(readdirSync(join(root, 'src', 'content', dir)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)))
  : new Set();

export function compileAll({ write = true } = {}) {
  const speakers = new Set([...ids('visitors'), ...ids('clients'), 'narrador', 'tio']);
  const tells = ids('tells');
  const errors = [], compiled = {};
  if (write) mkdirSync(OUT, { recursive: true });
  for (const file of readdirSync(SOURCE).filter((f) => f.endsWith('.ink')).sort()) {
    const name = basename(file, '.ink'), source = readFileSync(join(SOURCE, file), 'utf8');
    source.split(/\r?\n/).forEach((line, n) => {
      for (const [, key, value] of line.matchAll(/#\s*([a-z]+):([^\s#]+)/g)) {
        const at = `${file}:${n + 1}`;
        if (key === 'speaker' && !speakers.has(value)) errors.push(`${at}: speaker desconhecido "${value}"`);
        else if (key === 'mood' && !MOODS.includes(value)) errors.push(`${at}: mood inválido "${value}"`);
        else if (key === 'tell' && !tells.has(value)) errors.push(`${at}: tell inexistente "${value}"`);
        else if (key === 'wait' && !WAIT_EVENTS.includes(value)) errors.push(`${at}: evento de espera desconhecido "${value}"`);
        else if (!['speaker', 'mood', 'tell', 'wait'].includes(key)) errors.push(`${at}: tag desconhecida "${key}"`);
      }
    });
    const issues = [];
    try {
      const compiler = new Compiler(source, { errorHandler: (message, type) => { if (type !== 1) issues.push(message); } });
      const story = compiler.Compile();
      if (!story || issues.length) { errors.push(...issues.map((m) => `${file}: ${m}`)); continue; }
      const json = story.ToJson();
      compiled[name] = json;
      if (write) writeFileSync(join(OUT, `${name}.json`), json);
    } catch (error) { errors.push(`${file}: ${error.message}`); }
  }
  return { compiled, errors };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { compiled, errors } = compileAll();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`ink: ${Object.keys(compiled).length} roteiros compilados em src/generated/ink`);
}
