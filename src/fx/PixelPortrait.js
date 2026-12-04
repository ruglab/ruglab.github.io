// Procedural pixel art for the door: a 48x48 bust (peephole / caption portrait) and a 32x64
// full figure (CAM 01). Built from the visitor's `look` words, so content authors describe a
// person in Portuguese and the engine draws them. The face is seeded by the *identity*
// (Campaign.identityOf), so an alias looks like the same person with different props.
// Body signs (tells) are drawn only when the caller says the camera can resolve them.

import { paintVisitorArt } from './VhsArt.js';

const hash = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (text, table, fallback) => { const t = String(text || '').toLowerCase(); for (const [k, v] of table) if (t.includes(k)) return v; return fallback; };

const SKIN = [['pálid', '#e9cdb4'], ['clar', '#e2bc98'], ['rosad', '#e5b39c'], ['bronze', '#c08a5e'], ['oliva', '#b98c62'],
  ['moren', '#a8734d'], ['pard', '#9a6a46'], ['escur', '#6e4a33'], ['negr', '#5b3c2a']];
const COLORS = [['grafite', '#3a3c40'], ['cinza', '#6d7176'], ['azul', '#34507a'], ['marinho', '#263852'], ['marrom', '#5e4030'],
  ['caramelo', '#9a6a3a'], ['preto', '#1e1d1f'], ['verde', '#3e5a3c'], ['oliva', '#5d6038'], ['vinho', '#6a2230'], ['vermelh', '#8f2a24'],
  ['bege', '#b8a582'], ['cáqui', '#9d8f62'], ['branc', '#d9d6cc'], ['amarel', '#c9a23a'], ['mostarda', '#a8862c'], ['laranja', '#c06a2a'],
  ['roxo', '#5a3b6e'], ['lilás', '#8a6b9c'], ['rosa', '#b07282']];
const HAIR = [['careca', null], ['grisalh', '#8c8a86'], ['branc', '#d8d4cc'], ['loir', '#c9a45a'], ['ruiv', '#9a4a26'],
  ['castanh', '#4e3424'], ['preto', '#1c1a1a'], ['escur', '#2a2220']];

export const PORTRAITS = {
  tio: { build: 'médio', skin: 'clara', hair: 'grisalho ralo', clothes: 'macacão cáqui', accessories: ['óculos'] },
  narrador: { build: 'médio', skin: 'parda', hair: 'castanho curto', clothes: 'jaqueta marinho', accessories: ['boné cinza'] },
};

function palette(look, seed) {
  const skin = pick(look.skin, SKIN, ['#e2bc98', '#c08a5e', '#a8734d', '#6e4a33'][seed % 4]);
  const cloth = pick(look.clothes, COLORS, ['#4a4f58', '#5e4030', '#34507a', '#3e5a3c'][(seed >> 3) % 4]);
  const hair = pick(look.hair, HAIR, '#3a2a20');
  const dark = (hex, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
  return { skin, skinD: dark(skin, .78), cloth, clothD: dark(cloth, .7), clothL: dark(cloth, 1.18), hair, hairD: hair ? dark(hair, .7) : null };
}

function px(ctx, x, y, w, h, color) { if (!color) return; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

// 48x48 bust. mood: neutral | tense | threat. signs: body tell ids to draw.
export function drawBust(ctx, { id, look, mood = 'neutral', blink = false, signs = [] }) {
  const seed = hash(id), p = palette(look, seed), acc = (look.accessories || []).join(' ').toLowerCase();
  ctx.clearRect(0, 0, 48, 48);
  const fw = 14 + (seed % 4), fh = 17 + ((seed >> 2) % 3), fx = 24 - (fw >> 1), fy = 10 + ((seed >> 5) % 2);
  const wide = /largo|corpulent|forte/.test(look.build) ? 4 : /magr|franzin/.test(look.build) ? -2 : 0;
  // Shoulders and clothes.
  px(ctx, 9 - wide, 34, 30 + wide * 2, 14, p.cloth);
  px(ctx, 9 - wide, 34, 30 + wide * 2, 2, p.clothL);
  px(ctx, 20, fy + fh - 1, 8, 6, p.skinD); // neck
  if (/terno|palet|blazer/.test(look.clothes)) { px(ctx, 21, 34, 6, 14, '#d9d6cc'); px(ctx, 23, 35, 2, 12, pick(acc, COLORS, '#6a2230')); }
  else if (/avental/.test(look.clothes)) px(ctx, 16, 38, 16, 10, '#cfc7b0');
  else if (/uniforme|macac/.test(look.clothes)) { px(ctx, 14, 38, 5, 3, p.clothD); px(ctx, 29, 38, 5, 3, p.clothD); }
  else px(ctx, 21, 34, 6, 4, p.clothD);
  // Head.
  px(ctx, fx, fy, fw, fh, p.skin); px(ctx, fx + 1, fy + fh, fw - 2, 2, p.skin);
  px(ctx, fx + fw - 2, fy + 2, 2, fh - 2, p.skinD); // shaded side (lamp from upper-left)
  px(ctx, fx - 1, fy + 7, 1, 4, p.skinD); px(ctx, fx + fw, fy + 7, 1, 4, p.skinD); // ears
  // Hair.
  if (p.hair) {
    const style = String(look.hair || '');
    px(ctx, fx - 1, fy - 2, fw + 2, 5, p.hair);
    if (/long|coque|rabo|cachead/.test(style)) { px(ctx, fx - 2, fy, 3, fh - 2, p.hair); px(ctx, fx + fw - 1, fy, 3, fh - 2, p.hair); }
    if (/risca/.test(style)) px(ctx, fx + 4, fy - 2, 1, 4, p.hairD);
    if (/ralo/.test(style)) px(ctx, fx + 3, fy - 2, fw - 6, 2, p.skin);
  }
  if (/chapéu|boné|gorro/.test(acc)) { const c = pick(acc, COLORS, '#3a3c40'); px(ctx, fx - 2, fy - 3, fw + 4, 5, c); if (/boné/.test(acc)) px(ctx, fx - 4, fy + 1, 8, 2, c); }
  // Eyes, brows, nose, mouth per mood.
  const ey = fy + 7, ex1 = fx + 3, ex2 = fx + fw - 6;
  const brow = mood === 'threat' ? [1, 0] : mood === 'tense' ? [0, 1] : [0, 0];
  px(ctx, ex1, ey - 2 + brow[0], 3, 1, p.hairD || '#2a2220'); px(ctx, ex2, ey - 2 + brow[0], 3, 1, p.hairD || '#2a2220');
  if (mood !== 'neutral') { px(ctx, ex1 + (mood === 'threat' ? 2 : 0), ey - 3 + brow[1], 1, 1, p.hairD || '#2a2220'); px(ctx, ex2 + (mood === 'threat' ? 0 : 2), ey - 3 + brow[1], 1, 1, p.hairD || '#2a2220'); }
  if (blink) { px(ctx, ex1, ey + 1, 3, 1, p.skinD); px(ctx, ex2, ey + 1, 3, 1, p.skinD); }
  else {
    const eh = mood === 'threat' ? 1 : 2;
    px(ctx, ex1, ey, 3, eh, '#f1eee6'); px(ctx, ex2, ey, 3, eh, '#f1eee6');
    px(ctx, ex1 + 1, ey, 1, eh, '#141414'); px(ctx, ex2 + 1, ey, 1, eh, '#141414');
  }
  if (/óculos/.test(acc)) { ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1; ctx.strokeRect(ex1 - .5, ey - .5, 4, 3); ctx.strokeRect(ex2 - .5, ey - .5, 4, 3); px(ctx, ex1 + 3, ey, ex2 - ex1 - 3, 1, '#2a2a2a'); }
  px(ctx, 24, ey + 3, 1, 3 + (seed % 2), p.skinD);
  const my = fy + fh - 4;
  if (mood === 'threat') { px(ctx, fx + 4, my, fw - 8, 1, '#5a2420'); px(ctx, fx + fw - 5, my - 1, 1, 1, '#5a2420'); }
  else if (mood === 'tense') { px(ctx, fx + 5, my, fw - 10, 1, '#4a2a24'); px(ctx, fx + fw - 3, fy + 4, 1, 2, '#bfe3f0'); } // sweat
  else px(ctx, fx + 5, my, fw - 10, 1, '#6a3a30');
  if (/barba|bigode/.test(look.hair + acc)) px(ctx, fx + 3, my - 1, fw - 6, 2, p.hair || '#3a2a20');
  // Props on the bust.
  if (/gravata/.test(acc) && !/terno/.test(look.clothes)) px(ctx, 23, 34, 2, 9, pick(acc.split('gravata')[1] || '', COLORS, '#6a2230'));
  if (/broche|crach|chaveiro/.test(acc)) px(ctx, 14, 37, 3, 3, '#d8b44a');
  if (/crucifix|cruz/.test(acc)) { px(ctx, 24, 36, 1, 5, '#d8c890'); px(ctx, 22, 37, 5, 1, '#d8c890'); }
  if (/cachecol/.test(acc)) px(ctx, 15, 32, 18, 4, pick(acc.split('cachecol')[1] || '', COLORS, '#8f2a24'));
  for (const s of signs) BUST_SIGNS[s]?.(ctx, { fx, fy, fw, fh, p });
}

// Body signs readable on the bust (shoulder, chest, collar, ear, raised hand with the order).
const BUST_SIGNS = {
  ombro_remendado: (c) => px(c, 11, 35, 4, 4, '#c8b48c'),
  risco_botoeira: (c) => { px(c, 26, 40, 1, 1, '#e8e0c8'); px(c, 27, 41, 1, 1, '#e8e0c8'); px(c, 28, 40, 1, 1, '#e8e0c8'); px(c, 27, 42, 1, 1, '#101010'); },
  bolso_avesso: (c) => { px(c, 30, 41, 4, 1, '#c06a2a'); px(c, 31, 42, 2, 1, '#c06a2a'); px(c, 31, 41, 1, 1, '#2a1a10'); },
  chave_coroa: (c) => { px(c, 16, 41, 5, 2, '#d8b02a'); px(c, 16, 40, 1, 1, '#d8b02a'); px(c, 18, 40, 1, 1, '#d8b02a'); px(c, 20, 40, 1, 1, '#d8b02a'); },
  giz_orelha: (c, g) => px(c, g.fx - 2, g.fy + 8, 1, 1, '#f4f4f0'),
  curativo_palma: (c) => { hand(c); px(c, 38, 38, 3, 1, '#e6dcc0'); px(c, 39, 39, 3, 1, '#e6dcc0'); },
  anel_vazio: (c) => { hand(c); px(c, 41, 36, 1, 1, '#f0d8c0'); },
  fio_azul: (c) => { hand(c); px(c, 37, 43, 1, 1, '#4a7ad8'); px(c, 39, 43, 1, 1, '#4a7ad8'); px(c, 41, 43, 1, 1, '#4a7ad8'); },
  fita_punho: (c) => { hand(c); px(c, 37, 42, 5, 2, '#d8c23a'); px(c, 39, 42, 1, 2, '#2a2a2a'); },
  punho_molhado: (c) => { hand(c); px(c, 36, 43, 7, 2, '#7c90a4'); },
};
function hand(c) { px(c, 37, 35, 6, 8, '#c99a78'); px(c, 37, 35, 6, 1, '#b2866a'); px(c, 36, 30, 9, 5, '#e8e2cc'); }

// 32x64 full figure on the doorstep, holding the rolled rug (if any).
export function drawFigure(ctx, { id, look, rug = true, signs = [] }) {
  const seed = hash(id), p = palette(look, seed), acc = (look.accessories || []).join(' ').toLowerCase();
  ctx.clearRect(0, 0, 32, 64);
  const tall = /alt/.test(look.build) ? -3 : /baix/.test(look.build) ? 3 : 0, wide = /largo|corpulent|forte/.test(look.build) ? 2 : 0;
  const top = 6 + tall;
  px(ctx, 12, top, 8, 9, p.skin); px(ctx, 18, top + 1, 2, 8, p.skinD);
  if (p.hair) px(ctx, 11, top - 1, 10, 3, p.hair);
  if (/chapéu|boné|gorro/.test(acc)) px(ctx, 10, top - 2, 12, 3, pick(acc, COLORS, '#3a3c40'));
  px(ctx, 9 - wide, top + 10, 14 + wide * 2, 22, p.cloth); px(ctx, 9 - wide, top + 10, 14 + wide * 2, 1, p.clothL);
  px(ctx, 7 - wide, top + 11, 3, 18, p.clothD); px(ctx, 22 + wide, top + 11, 3, 18, p.clothD); // arms
  px(ctx, 7 - wide, top + 29, 3, 3, p.skin); px(ctx, 22 + wide, top + 29, 3, 3, p.skin); // hands
  px(ctx, 11, top + 32, 4, 20 - tall, '#2a2a30'); px(ctx, 17, top + 32, 4, 20 - tall, '#24242a'); // legs
  px(ctx, 10, 58, 6, 3, '#151515'); px(ctx, 17, 58, 6, 3, '#151515'); // shoes
  if (/pasta|maleta|bolsa|sacola/.test(acc)) px(ctx, 24 + wide, top + 26, 6, 7, pick(acc, COLORS, '#5e4030'));
  if (rug) { px(ctx, 2, top + 14, 6, 26, '#7a3a2a'); for (let y = top + 15; y < top + 40; y += 3) px(ctx, 2, y, 6, 1, '#b0804a'); px(ctx, 2, top + 13, 6, 1, '#d8c8a0'); px(ctx, 2, top + 40, 6, 1, '#d8c8a0'); }
  for (const s of signs) FIGURE_SIGNS[s]?.(ctx, { top, wide });
}
const FIGURE_SIGNS = {
  sola_triangular: (c) => { px(c, 10, 60, 2, 1, '#6a6a6a'); },
  poco_argila: (c) => { px(c, 10, 57, 6, 1, '#a8782a'); px(c, 17, 57, 3, 1, '#8a6020'); },
  punho_molhado: (c, g) => px(c, 22 + g.wide, g.top + 27, 3, 2, '#7c90a4'),
  ombro_remendado: (c, g) => px(c, 9 - g.wide, g.top + 10, 3, 3, '#c8b48c'),
  curativo_palma: (c, g) => px(c, 22 + g.wide, g.top + 29, 3, 1, '#e6dcc0'),
  fita_punho: (c, g) => px(c, 7 - g.wide, g.top + 27, 3, 2, '#d8c23a'),
};

// Draws to a canvas and returns it (caller scales with image-rendering: pixelated).
export function portraitCanvas(spec, kind = 'bust', scale = 1) {
  const canvas = document.createElement('canvas');
  if (kind === 'bust') {
    canvas.width = canvas.height = 96 * scale;
    if (paintVisitorArt(canvas.getContext('2d'), spec, kind, canvas.width, canvas.height)) {
      canvas.className = 'vhs-art-portrait';
      return canvas;
    }
  }
  canvas.width = (kind === 'bust' ? 48 : 32) * scale; canvas.height = (kind === 'bust' ? 48 : 64) * scale;
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
  if (scale !== 1) ctx.scale(scale, scale);
  (kind === 'bust' ? drawBust : drawFigure)(ctx, spec);
  return canvas;
}
