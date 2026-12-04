// Diegetic HUD: every panel is a baked physical object lit by the same lamp as the props
// (Materials.bakeLit). Long surfaces (wall shelf, workbench) are seamless horizontal tiles;
// small objects (clipboard, control box, cash register) are baked at their on-screen size.
import { bakeLit, fbm, noise, hash2, clamp, smooth, mixColor, sdRoundRect } from '../fx/Materials.js';

const TILE = 512;
const cover = (sd) => clamp(.5 - sd);
const fillet = (inside, r) => { const t = clamp(inside / r); return Math.sqrt(1 - (1 - t) * (1 - t)); };

// Wall shelf seen from above: one long pine board, seams, a rounded front lip, steel brackets.
function shelf(h) {
  return bakeLit(TILE, h, (x, y, s) => {
    const grain = fbm(x / TILE * 4, y * .35, 4, 201, 4) , fine = noise(x * .02, y * 1.3, 202);
    const seam = (x % TILE) < 1.1;
    let c = mixColor([.42, .29, .17], [.58, .42, .26], grain * .8 + fine * .2);
    c = mixColor(c, [.22, .16, .1], smooth(.62, .8, fbm(x / TILE * 3, y * .06, 3, 203, 3)) * .4); // grime
    const lip = h - y;
    s.c = seam ? mixColor(c, [.12, .08, .05], .55) : c;
    s.h = 6 + (grain - .5) * .6 - (seam ? .8 : 0) - (lip < 5 ? (1 - fillet(lip, 5)) * 5 : 0);
    // Bracket heads (bolted under the board) every 256 px.
    const bx = Math.abs((x % 256) - 64), by = Math.abs(y - h * .55);
    if (bx < 6 && by < 10) { s.h += 1.4 * fillet(Math.min(6 - bx, 10 - by), 1.5); s.c = [.38, .39, .37]; s.ks = .6; s.p = 40; }
    else { s.ks = .14; s.p = 18; }
    s.a = 1;
  }, { shadow: false });
}

// Workbench edge: oak planks, oil and paint stains, a few dried dark drops, steel nosing on top.
function bench(h) {
  return bakeLit(TILE, h, (x, y, s) => {
    const plank = Math.floor((y - 10) / 38), py = (y - 10) - plank * 38;
    const grain = fbm(x / TILE * 6 + plank * 3.1, py * .3 + plank, 4, 211, 6);
    let c = mixColor([.36, .25, .15], [.52, .37, .23], grain);
    c = mixColor(c, [.12, .09, .07], smooth(.6, .78, fbm(x / TILE * 4, y * .03, 3, 212, 4)) * .55);   // oil
    const paint = smooth(.86, .9, fbm(x / TILE * 9, y * .08, 2, 213, 9));
    c = mixColor(c, [.75, .72, .62], paint * .6);
    const drop = hash2(Math.floor(x / 19), Math.floor(y / 19), 214) > .985 && Math.hypot(x % 19 - 9.5, y % 19 - 9.5) < 3.2;
    if (drop) c = [.22, .03, .04];                                                                // old blood
    const scratch = Math.abs(Math.sin(x * .031 + y * .27 + Math.sin(x * .004) * 4)) < .02 && noise(x * .01, y * .2, 215) > .6;
    if (scratch) c = c.map((v) => v * 1.25);
    s.c = c; s.a = 1; s.ks = .12 + (drop ? .5 : 0); s.p = drop ? 80 : 16;
    s.h = 5 + (grain - .5) * .7 - (py < 1.2 && y > 12 ? 1.5 : 0);
    // Galvanised steel nosing along the back edge of the bench.
    if (y < 10) { const b = noise(x * 1.5, y * .3, 216) * .06; s.c = [.6 + b, .61 + b, .6 + b]; s.h = 7 + 2 * fillet(Math.min(y, 10 - y), 3); s.ks = .75; s.p = 60; }
  }, { shadow: false });
}

// Masonite clipboard with a sheet of paper and a spring clip.
function clipboard(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 7);
    if (sd > 0) return;
    const board = noise(x * .6, y * .6, 221) * .05;
    s.c = [.46 + board, .32 + board, .2 + board]; s.h = 3 * fillet(-sd, 2); s.a = cover(sd); s.ks = .2; s.p = 20;
    const paper = sdRoundRect(x, y, w / 2 + 1, h / 2 + 4, w / 2 - 9, h / 2 - 9, 1);
    if (paper < 0) {
      const curl = smooth(8, 0, -paper) * .5;
      s.c = mixColor([.9, .88, .8], [.8, .77, .66], fbm(x * .05, y * .05, 3, 222) * .6);
      if (Math.abs(((y - 6) % 11) - 5.5) < .5 && y > 26) s.c = mixColor(s.c, [.55, .65, .8], .45);
      s.h = 3.6 + curl; s.ks = .05;
    }
    const clip = sdRoundRect(x, y, w / 2, 7, Math.min(46, w * .22), 7, 3);
    if (clip < 0) { const b = noise(x * 2, y * .4, 223) * .08; s.c = [.66 + b, .67 + b, .66 + b]; s.h = 8 + 2 * fillet(-clip, 3); s.ks = .85; s.p = 70; }
  }, { shadow: false, scale: 1 });
}

// Painted steel control box: bevelled lid, corner screws, a hinge, chipped paint.
function controlBox(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 4);
    if (sd > 0) return;
    const chip = smooth(.7, .76, fbm(x * .06, y * .06, 3, 231));
    s.c = mixColor([.33, .37, .35], [.5, .5, .47], chip); s.a = cover(sd); s.ks = .35 - chip * .2; s.p = 30;
    s.h = 6 * fillet(-sd, 5) + noise(x * .8, y * .8, 232) * .2;
    for (const [sx, sy] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) {
      const dr = Math.hypot(x - sx, y - sy);
      if (dr < 3.2) { const slot = Math.abs((x - sx) - (y - sy)) < .7 && dr < 2.4; s.h = 6 + fillet(3.2 - dr, 3.2) * 1.4 - (slot ? .8 : 0); s.c = slot ? [.12, .12, .12] : [.62, .62, .6]; s.ks = .7; }
    }
  }, { shadow: false });
}

// Beige 90s cash register: rounded ABS shell, a dark display well on the left, a key block.
function register(w, h) {
  const well = { x: 10, y: 10, w: Math.round(w * .36), h: h - 20 };
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 10);
    if (sd > 0) return;
    const yellowing = fbm(x * .03, y * .03, 3, 241) * .06;
    s.c = [.78 - yellowing, .74 - yellowing, .62 - yellowing * 1.5]; s.a = cover(sd); s.ks = .3; s.p = 26;
    s.h = 9 * fillet(-sd, 7) + (1 - y / h) * 2;
    const wd = sdRoundRect(x, y, well.x + well.w / 2, well.y + well.h / 2, well.w / 2, well.h / 2, 4);
    if (wd < 0) { s.h -= 3 * fillet(-wd, 2); s.c = [.1, .1, .1]; s.ks = .5; }
    // Key block: rows of small square keys at the right end.
    const kx = x - (w - 74), ky = y - 12;
    if (kx > 0 && kx < 64 && ky > 0 && ky < h - 24) {
      const lx = kx % 16, ly = ky % 14, key = sdRoundRect(lx, ly, 8, 7, 6, 5, 2);
      if (key < 0) { s.h += 2.4 * fillet(-key, 1.6); const r = hash2(Math.floor(kx / 16), Math.floor(ky / 14), 242); s.c = r > .85 ? [.62, .2, .14] : [.86, .84, .76]; }
    }
  }, { shadow: false });
}

// Torn notepad slip: ruled lines, a red margin, a ragged torn top edge and soft folds.
function paper(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const torn = 5 + noise(x * .35, 1, 251) * 5;
    const sd = Math.max(sdRoundRect(x, y, w / 2, h / 2, w / 2 - 2, h / 2 - 2, 2), torn - y);
    if (sd > 0) return;
    const fiber = fbm(x * .04, y * .04, 3, 252) * .07;
    s.c = [.93 - fiber, .91 - fiber, .83 - fiber * 1.3];
    if (y > 24 && Math.abs(((y - 24) % 15) - 7.5) < .45) s.c = mixColor(s.c, [.5, .62, .82], .5);
    if (Math.abs(x - 26) < .6) s.c = mixColor(s.c, [.85, .3, .3], .55);
    const fold = Math.abs(x - w * .62) < 1.2 ? .25 : 0;
    s.h = 2 + fbm(x * .02, y * .02, 2, 253) * 1.4 - fold; s.a = cover(sd); s.ks = .04; s.p = 10;
    // Two strips of masking tape at the top corners.
    for (const [tx, ang] of [[20, -.5], [w - 22, .45]]) {
      const lx = (x - tx) * Math.cos(ang) + (y - 8) * Math.sin(ang), ly = -(x - tx) * Math.sin(ang) + (y - 8) * Math.cos(ang);
      if (Math.abs(lx) < 9 && Math.abs(ly) < 22) { s.c = mixColor([.86, .8, .62], [.78, .7, .5], noise(x * .3, y * .3, 254)); s.h = 3.4; s.ks = .1; }
    }
  }, { shadow: false });
}

// Hammered steel cash tin, green-grey enamel, lid hinge along the top, a brass latch.
function tin(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 9);
    if (sd > 0) return;
    const dent = fbm(x * .05, y * .05, 3, 261), chip = smooth(.74, .8, fbm(x * .08, y * .08, 3, 262));
    s.c = mixColor([.27, .34, .31], [.62, .6, .55], chip); s.a = cover(sd);
    s.h = 7 * fillet(-sd, 6) + (dent - .5) * 1.2; s.ks = .45 - chip * .3; s.p = 34;
    if (Math.abs(y - 13) < 1.3) { s.h -= 1.2; s.c = mixColor(s.c, [.1, .12, .11], .6); } // lid seam
    const latch = sdRoundRect(x, y, w * .62, 13, 9, 5, 2);
    if (latch < 0) { s.c = [.72, .58, .3]; s.h = 9 + fillet(-latch, 2); s.ks = .9; s.p = 70; }
  }, { shadow: false });
}

// Ribbed black rubber mat with worn rounded corners and a paint drip.
function mat(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 12);
    if (sd > 0) return;
    const rib = Math.abs(((x + y * .02) % 9) - 4.5) < 1.6, wear = fbm(x * .02, y * .03, 3, 271);
    s.c = mixColor([.1, .1, .11], [.2, .2, .21], wear * .7 + (rib ? .25 : 0));
    const drip = smooth(.82, .86, fbm(x * .03, y * .03, 2, 272));
    s.c = mixColor(s.c, [.6, .56, .44], drip * .4);
    s.h = 4 * fillet(-sd, 6) + (rib && -sd > 8 ? .9 : 0); s.a = cover(sd); s.ks = .18; s.p = 14;
  }, { shadow: false });
}

// Handheld moisture meter: yellow ABS body, rubber bumper corners, a round glass dial.
function meter(w, h) {
  const cx = w / 2, cy = h * .48, r = Math.min(w, h) * .36;
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 14);
    if (sd > 0) return;
    const bumper = -sd < 6;
    s.c = bumper ? [.14, .14, .14] : mixColor([.86, .66, .14], [.72, .52, .1], fbm(x * .05, y * .05, 2, 281));
    s.h = 8 * fillet(-sd, 7); s.a = cover(sd); s.ks = bumper ? .1 : .4; s.p = 30;
    const dr = Math.hypot(x - cx, y - cy);
    if (dr < r + 4) { s.c = [.12, .12, .12]; s.h = 8 + fillet(r + 4 - dr, 3); s.ks = .7; }
    if (dr < r) { s.c = [.93, .91, .84]; s.h = 7.2; s.ks = .9; s.p = 90; }
  }, { shadow: false });
}

// Yellow sticky note, slightly curled bottom corner.
function sticky(w, h) {
  return bakeLit(w, h, (x, y, s) => {
    const sd = sdRoundRect(x, y, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 1.5);
    if (sd > 0) return;
    const curl = smooth(30, 0, Math.hypot(w - x, h - y)) * 3;
    s.c = mixColor([.98, .89, .42], [.93, .8, .32], fbm(x * .04, y * .04, 2, 291) * .7 + curl * .08);
    if (y < 14) s.c = s.c.map((v) => v * .96); // the glue strip
    s.h = 2 + curl; s.a = cover(sd); s.ks = .06; s.p = 10;
  }, { shadow: false });
}

const BAKERS = { shelf, bench, clipboard, controlBox, register, paper, tin, mat, meter, sticky };
const TILED = new Set(['shelf', 'bench']);

// Bakes the material for an element at its current size and keeps it in sync on resize.
export function dress(element, kind) {
  let timer = 0, last = '';
  const apply = () => {
    const r = element.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (w < 8 || h < 8) return;
    const key = TILED.has(kind) ? `${h}` : `${w}x${h}`;
    if (key === last) return;
    last = key;
    try {
      const canvas = TILED.has(kind) ? BAKERS[kind](h) : BAKERS[kind](w, h);
      element.style.backgroundImage = `url(${canvas.toDataURL()})`;
      element.style.backgroundSize = TILED.has(kind) ? `${TILE}px ${h}px` : '100% 100%';
      element.style.backgroundRepeat = TILED.has(kind) ? 'repeat-x' : 'no-repeat';
      element.dataset.dressed = kind;
    } catch { /* keep the CSS fallback */ }
  };
  apply();
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(apply, 120); }).observe(element);
}
