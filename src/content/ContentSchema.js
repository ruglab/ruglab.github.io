// Declarative schema for narrative content. The validator runs in `npm test`
// (tests/content.test.js), so a malformed or dangling object never reaches the game.
// Field types: 'string' | 'number' | 'boolean' | 'string[]' | 'object' | 'array' | enum array.
export const COLLECTIONS = ['clients', 'cases', 'messages', 'clippings', 'tapes', 'mysteries', 'anomalies', 'ghosts', 'scenarios',
  // Porta v2: who knocks, what gives them away, what each decision costs, and what the shop sells.
  'visitors', 'tells', 'outcomes', 'narrator', 'labs', 'tools', 'products'];
// Folders under src/content that hold non-JSON sources (Ink scripts, compiled by scripts/compile-ink.mjs).
export const SOURCE_FOLDERS = ['dialogue'];

export const ENUMS = {
  clientKind: ['day', 'night'],
  soilMaterial: ['earth', 'dust', 'clay', 'coffee', 'wine', 'soot'],
  soilLayout: ['patches', 'rings', 'footprints'],
  bloodLayout: ['pool', 'drag', 'spatter', 'footprints', 'handprint', 'wiped'],
  tone: ['normal', 'ameaça', 'estranho', 'súplica', 'oficial'],
  floor: ['porcelain', 'carpet', 'wood', 'concrete', 'tile'],
  light: ['lamp', 'neon', 'fluorescent', 'candle', 'daylight'],
  role: ['psychopath', 'innocent', 'accomplice', 'victim_family'],
  tellCategory: ['body', 'behavior', 'rug', 'document'],
  queue: ['passage'],
  toolFamily: ['pressao', 'produto', 'rotativa', 'rodo', 'aspirador', 'investigacao'],
};

const S = (max, required = true) => ({ type: 'string', max, required });
const N = (min, max, required = true) => ({ type: 'number', min, max, required });
const TRIGGER = { type: 'object', required: false, fields: {
  after: { type: 'ref', to: 'cases', required: false },
  day: N(1, 60, false),
  flag: S(40, false),
} };

export const SCHEMA = {
  clients: {
    name: S(40), kind: { type: 'enum', of: ENUMS.clientKind }, bio: S(280), voice: S(160, false),
    tags: { type: 'string[]', required: false },
  },
  cases: {
    client: { type: 'ref', to: 'clients' }, title: S(60), claim: S(260), truth: S(400),
    night: { type: 'boolean' }, minLevel: N(1, 6), weight: N(.1, 5), pay: N(.6, 4), xp: N(40, 500),
    deadline: N(120, 900, false), wear: N(0, 1, false),
    soil: { type: 'object', fields: {
      material: { type: 'enum', of: ENUMS.soilMaterial }, stainMaterial: { type: 'enum', of: ENUMS.soilMaterial },
      layout: { type: 'enum', of: ENUMS.soilLayout }, coverage: N(.1, 1), dry: N(0, 1), embedded: N(0, 1),
      patches: N(0, 30), stainSize: N(.5, 1.5),
    } },
    blood: { type: 'object', required: false, fields: {
      amount: N(0, 1), age: N(0, 1), layout: { type: 'enum', of: ENUMS.bloodLayout }, priorWipe: N(0, 1),
    } },
    verdicts: { type: 'object', fields: { clean: S(220), traces: S(220), visible: S(220) } },
    unlocks: { type: 'refs', to: ['messages', 'clippings', 'tapes'], required: false },
    requires: { type: 'string[]', required: false },
    sets: { type: 'string[]', required: false },
  },
  messages: { from: S(40), text: S(420), tone: { type: 'enum', of: ENUMS.tone }, trigger: TRIGGER },
  clippings: { date: S(10), paper: S(40), headline: S(90), body: S(600), trigger: TRIGGER },
  tapes: {
    label: S(40), cam: S(24), duration: S(5),
    lines: { type: 'array', of: { t: S(5), text: S(200) } }, trigger: TRIGGER,
  },
  mysteries: {
    title: S(60), summary: S(400), steps: { type: 'refs', to: ['cases', 'messages', 'clippings', 'tapes'] },
    ending: S(400),
  },
  anomalies: { cam: S(24), clock: S(8), text: S(40, false), weight: N(.1, 5) },
  ghosts: { text: S(60) },
  visitors: {
    client: { type: 'ref', to: 'clients', required: false }, name: S(40),
    role: { type: 'enum', of: ENUMS.role },
    look: { type: 'object', fields: { build: S(20), skin: S(20), hair: S(30), clothes: S(40), accessories: { type: 'string[]', required: false } } },
    tells: { type: 'refs', to: ['tells'] }, alibi: S(320), returns: { type: 'refs', to: ['visitors'] },
    queue: { type: 'enum', of: ENUMS.queue, required: false },
    case: { type: 'ref', to: 'cases', required: false },
    evidence: { type: 'array', required: false, of: { tell: { type: 'ref', to: 'tells' }, source: { type: 'ref', to: ['cases', 'clients', 'clippings', 'messages', 'tapes', 'visitors'] }, observe: S(160) } },
    returnOf: { type: 'ref', to: 'visitors', required: false }, trigger: TRIGGER,
    outcomeCase: { type: 'ref', to: 'cases', required: false },
    returnRug: { type: 'object', required: false, fields: {
      title: S(60), soil: { type: 'enum', of: ENUMS.soilMaterial }, link: S(200),
      blood: { type: 'object', fields: { layout: { type: 'enum', of: ENUMS.bloodLayout }, amount: N(0, 1), age: N(0, 1) } },
    } },
  },
  tells: {
    category: { type: 'enum', of: ENUMS.tellCategory }, inspect: S(140), innocentExplanation: S(200),
    spriteHint: S(120), minLab: N(0, 4),
  },
  outcomes: {
    case: { type: 'ref', to: 'cases' }, client: { type: 'ref', to: 'clients' },
    shot_guilty: S(240), shot_innocent: S(240), refused: S(240), police: S(240), released: S(240), accomplice: S(240),
  },
  narrator: { lines: { type: 'string[]' } },
  labs: { level: N(0, 4), name: S(40), price: N(0, 100000), description: S(160), effect: S(120), camera: S(120), risk: S(120) },
  tools: { name: S(40), family: { type: 'enum', of: ENUMS.toolFamily }, level: N(0, 4), price: N(0, 100000), description: S(160), effect: S(120), risk: S(120) },
  products: { name: S(40), level: N(0, 4), price: N(0, 100000), description: S(160), effect: S(120), risk: S(120) },
  scenarios: {
    name: S(40), cam: S(24), floor: { type: 'enum', of: ENUMS.floor }, light: { type: 'enum', of: ENUMS.light },
    mood: S(200), minLevel: N(1, 6),
  },
};

const ID = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

function check(spec, value, path, errors, refs) {
  if (value === undefined || value === null) { if (spec.required !== false) errors.push(`${path}: obrigatório`); return; }
  switch (spec.type) {
    case 'string':
      if (typeof value !== 'string' || !value.trim()) errors.push(`${path}: texto não vazio`);
      else if (value.length > spec.max) errors.push(`${path}: máximo ${spec.max} caracteres (tem ${value.length})`);
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) errors.push(`${path}: número`);
      else if (value < spec.min || value > spec.max) errors.push(`${path}: entre ${spec.min} e ${spec.max}`);
      break;
    case 'boolean': if (typeof value !== 'boolean') errors.push(`${path}: true/false`); break;
    case 'enum': if (!spec.of.includes(value)) errors.push(`${path}: um de ${spec.of.join(', ')}`); break;
    case 'string[]':
      if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !v)) errors.push(`${path}: lista de textos`);
      break;
    case 'ref': refs.push({ path, to: Array.isArray(spec.to) ? spec.to : [spec.to], id: value }); break;
    case 'refs':
      if (!Array.isArray(value)) { errors.push(`${path}: lista de ids`); break; }
      value.forEach((id, n) => refs.push({ path: `${path}[${n}]`, to: spec.to, id }));
      break;
    case 'object':
      if (typeof value !== 'object' || Array.isArray(value)) { errors.push(`${path}: objeto`); break; }
      for (const [key, sub] of Object.entries(spec.fields)) check(sub, value[key], `${path}.${key}`, errors, refs);
      for (const key of Object.keys(value)) if (!spec.fields[key]) errors.push(`${path}.${key}: campo desconhecido`);
      break;
    case 'array':
      if (!Array.isArray(value) || (!value.length && spec.required !== false)) { errors.push(`${path}: lista não vazia`); break; }
      value.forEach((entry, n) => check({ type: 'object', fields: spec.of }, entry, `${path}[${n}]`, errors, refs));
      break;
    default: errors.push(`${path}: tipo de esquema desconhecido`);
  }
}

// Returns a list of human-readable errors (empty = valid).
export function validateContent(items) {
  const errors = [], refs = [], seen = new Map();
  for (const item of items) {
    const where = item.__file || item.id || '?';
    if (!COLLECTIONS.includes(item.collection)) { errors.push(`${where}: collection deve ser um de ${COLLECTIONS.join(', ')}`); continue; }
    if (typeof item.id !== 'string' || !ID.test(item.id)) { errors.push(`${where}: id em snake_case (a-z, 0-9, _)`); continue; }
    if (item.__file && item.__file !== `${item.collection}/${item.id}.json`) errors.push(`${where}: o arquivo deve ser ${item.collection}/${item.id}.json`);
    const key = `${item.collection}:${item.id}`;
    if (seen.has(key)) errors.push(`${where}: id duplicado (${key})`);
    seen.set(key, item);
    const spec = SCHEMA[item.collection];
    for (const [field, sub] of Object.entries(spec)) check(sub, item[field], `${where}.${field}`, errors, refs);
    for (const field of Object.keys(item)) if (!spec[field] && !['id', 'collection', '__file', 'notes'].includes(field)) errors.push(`${where}.${field}: campo desconhecido`);
    if (item.collection === 'narrator' && !item.lines?.length) errors.push(`${where}: narrador precisa de falas`);
    if (item.collection === 'cases') {
      if (item.night && !item.blood) errors.push(`${where}: caso noturno precisa de "blood"`);
      if (item.night && !item.deadline) errors.push(`${where}: caso noturno precisa de "deadline"`);
    }
  }
  for (const ref of refs) {
    if (!ref.to.some((c) => seen.has(`${c}:${ref.id}`))) errors.push(`${ref.path}: referência inexistente "${ref.id}" (em ${ref.to.join('/')})`);
  }
  return errors;
}
