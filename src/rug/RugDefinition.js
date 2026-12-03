export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const PATTERNS = ['medallions', 'garden', 'mosaic', 'kilim', 'mandala', 'damask',
  'waves', 'topography', 'terrazzo', 'deco', 'sunburst', 'patchwork'];
export const PATTERN_NAMES = {medallions:'Medalhões',garden:'Jardim botânico',mosaic:'Mosaico estrelado',
  kilim:'Kilim',mandala:'Roseta oriental',damask:'Arabescos',waves:'Ondas tecidas',topography:'Herati',
  terrazzo:'Boteh',deco:'Art déco',sunburst:'Flor de oito pontas',patchwork:'Patchwork tecido'};
export const DESIGN_LEVELS = ['Fundamentos', 'Ritmo', 'Variação', 'Entrelace', 'Composição', 'Peça-mestra'];

const CAREER_FAMILIES = ['medallions', 'kilim', 'mosaic', 'waves', 'garden', 'patchwork',
  'sunburst', 'terrazzo', 'damask', 'topography', 'deco', 'mandala'];

function hslHex(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  const a=s*Math.min(l,1-l),channel=n=>{
    const k=(n+h/30)%12;
    return Math.round((l-a*Math.max(-1,Math.min(k-3,9-k,1)))*255).toString(16).padStart(2,'0');
  };
  return '#'+channel(0)+channel(8)+channel(4);
}

export function proceduralPalette(seed){
  const random=seededRandom(seed^0x41c687),h=random()*360;
  const offset=[30,60,120,150][Math.floor(random()*4)];
  const hues=[h,h+offset,h+180,h+offset+180,h+60,h+240];
  const colors=hues.map((hue,i)=>hslHex(hue,56+random()*27,i===0?23+random()*14:43+random()*17));
  colors.push(hslHex(h+25,30+random()*25,86+random()*7),hslHex(h,27,13+random()*6));
  return colors;
}
const PALETTES = [
  ['#075b83', '#03bbc1', '#efb923', '#e44848', '#892d8e', '#ff8553', '#ece5bb', '#19374e'],
  ['#44387d', '#e74788', '#29bcbd', '#ffbe37', '#e45b35', '#7cad40', '#f4dfaf', '#212b49'],
  ['#13715b', '#f29928', '#d13972', '#41c3ce', '#5355b8', '#d9bb37', '#f4e2b1', '#234847'],
  ['#a33850', '#009faa', '#f2cd40', '#6975c9', '#ed7840', '#b355ad', '#f4e0b4', '#44294b'],
  ['#125d9c', '#ff993e', '#d94d8c', '#0ebbaa', '#e9c42b', '#6c4ab8', '#faf0cb', '#263855'],
];

export function textilePalette(seed){
  const random=seededRandom(seed^0x381a79);
  const traditional=[
    ['#792835','#bf493b','#16717a','#c08c36','#31557c','#77905d','#f0ddac','#242d36'],
    ['#173f62','#2b818c','#af3544','#ca9a45','#6a5982','#958351','#eeddbb','#192b34'],
    ['#236457','#bb6540','#842d49','#c5a044','#417c94','#9d7188','#ead9ac','#253932'],
    ['#472e66','#966385','#1c7882','#c08b42','#b14353','#6c8858','#eedaba','#292336'],
    ...PALETTES,
  ];
  const palette=traditional[Math.floor(random()*traditional.length)];
  // Coherent curated dye families with seeded variations, not rainbow stripes.
  return palette.map(hex=>'#'+[1,3,5].map(p=>Math.max(0,Math.min(255,parseInt(hex.slice(p,p+2),16)+Math.floor(random()*13)-6)).toString(16).padStart(2,'0')).join(''));
}

export function createRugDefinition(seed = 1) {
  const random = seededRandom(seed);
  const palette = textilePalette(seed);
  const shapes = ['rectangle', 'round', 'oval', 'runner', 'square', 'octagon'];
  const shape = shapes[Math.floor(random() * shapes.length)];
  const aspect = ['round','square','octagon'].includes(shape) ? 1 : shape === 'runner' ? 2.4 : shape === 'oval' ? 1.65 : 1.45;
  return {
    schemaVersion: 1, patternVersion: 3, seed: seed >>> 0, dirtSeed: (seed ^ 0x9e3779b9) >>> 0,
    width: Math.round(120 * aspect), height: 120, palette, shape, aspect, size: 0.78 + random() * 0.22,
    patternType: PATTERNS[Math.floor(random() * PATTERNS.length)],
    motifCount: 3 + Math.floor(random() * 3),
    rotation: random() * Math.PI,
    design: { density:3+Math.floor(random()*5), petals:6+Math.floor(random()*7)*2,
      layout:Math.floor(random()*3), border:Math.floor(random()*4), phase:random()*Math.PI*2,
      amplitude:.4+random()*.6, bands:9+Math.floor(random()*13), accent:Math.floor(random()*5) },
    pileType: 'woven',
    dirtProfile: { coverage: 1, roughness: 0.12 + random() * 0.12 },
    stainProfile: { patches: 8 + Math.floor(random() * 9) },
  };
}

export function createCareerRugDefinition(seed, level, excludedFamilies = new Set()) {
  const base = createRugDefinition(seed);
  const designTier = Math.min(DESIGN_LEVELS.length, Math.max(1, Math.floor(level) || 1));
  const random = seededRandom(base.seed ^ 0x21de0c1b);
  const pool = CAREER_FAMILIES.slice(0, 4 + (designTier - 1) * 2);
  const preferred = pool.filter(family => !excludedFamilies.has(family));
  const families = preferred.length ? preferred : pool;
  const choose = (from, span) => from + Math.floor(random() * span);
  return {
    ...base,
    patternVersion: 4,
    designId: `v4-${base.seed.toString(16).padStart(8, '0')}`,
    designTier,
    patternType: families[choose(0, families.length)],
    motifCount: choose(2 + Math.ceil(designTier / 2), 2),
    design: {
      ...base.design,
      density: choose(2 + designTier, 2),
      petals: (2 + choose(designTier, 3)) * 2,
      layout: choose(0, Math.min(3, designTier)),
      border: choose(0, Math.min(4, designTier)),
      bands: choose(6 + 2 * designTier, 4),
    },
  };
}

export function createNewRug(previous, recent = []) {
  let seed = globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]
    ?? (Date.now() ^ Math.floor(Math.random() * 4294967296));
  let job = createRugDefinition(seed);
  // Adjacent jobs deliberately differ in pattern family and palette.
  const history=recent.slice(-128),families=new Set(history.slice(-3).map(j=>j.patternType));
  if(previous)families.add(previous.patternType);
  while (history.some(j=>j.seed===job.seed) || families.has(job.patternType)
    || (previous && (job.seed === previous.seed || job.palette[0] === previous.palette[0] || job.shape === previous.shape))) {
    job = createRugDefinition(++seed);
  }
  return job;
}

export function dirtOpacity(remaining, initial) {
  // Exactly opaque at arrival, continuously revealing the same underlying textile.
  return Math.min(1, Math.max(0, remaining / Math.max(0.001, initial)) ** 0.8 * 1.12);
}
