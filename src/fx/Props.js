// Physically-lit scenery: floor tiles, floor drain, galvanised bucket, chemical shelf and the
// wet extractor. Every prop is a height field baked by Materials.bakeLit with the shared lamp.
import {
  bakeLit, fbm, noise, cells, hash2, clamp, smooth, mix, mixColor, hex, sdRoundRect, polylineDistance, bezierPoints,
} from './Materials.js';

const SS = 2; // supersampling for props (anti-aliased edges, crisper speculars)
const fillet = (inside, r) => { const t = clamp(inside / r); return Math.sqrt(1 - (1 - t) * (1 - t)); };
const cover = (sd) => clamp(.5 - sd * SS);

// ---------------------------------------------------------------- floor
// 1997 porcelain shop tiles: speckled grey, dirty recessed grout, chipped corners, rust and
// water rings, rubber scuffs. Seamless (all noise is periodic over the tile).
let floorCache = null;
export function bakeFloorTile(size = 512) {
  if (floorCache?.width === size) return floorCache;
  return (floorCache = bakeFloorTileUncached(size));
}
function bakeFloorTileUncached(size) {
  const tiles = 4, t = size / tiles, grout = 6;
  const crackA = bezierPoints([t * 1.1, t * 2.2], [t * 1.5, t * 2.4], [t * 1.6, t * 2.7], [t * 1.95, t * 2.9], 18);
  const tileColor = [];
  for (let j = 0; j < tiles; j++) for (let i = 0; i < tiles; i++) tileColor.push(.5 + hash2(i, j, 71) * .07);
  const P = (x, y, k) => [x * k / size, y * k / size, k];
  return bakeLit(size, size, (x, y, s) => {
    const ti = Math.floor(x / t), tj = Math.floor(y / t);
    const lx = x - ti * t, ly = y - tj * t;
    const edge = Math.min(lx, ly, t - lx, t - ly) - grout / 2;
    const [mx, my, mk] = P(x, y, 6);
    const mottle = fbm(mx, my, 4, 3, mk);
    const [fx, fy, fk] = P(x, y, 96);
    const micro = fbm(fx, fy, 3, 5, fk);
    const fleckN = hash2(x | 0, y | 0, 11);
    const fleck = { d: fleckN < .08 ? 0 : 1, id: hash2(x | 0, y | 0, 12) };
    // Chipped corners: noisy bites out of the tile edge.
    const corner = Math.min(Math.hypot(lx, ly), Math.hypot(t - lx, ly), Math.hypot(lx, t - ly), Math.hypot(t - lx, t - ly));
    const chip = hash2(ti, tj, 5) > .55 && corner < 7 + noise(x * .4, y * .4, 8) * 8;
    const ca = x > t * 1.05 && x < t * 2 && y > t * 2.15 && y < t * 2.95 ? polylineDistance(x, y, crackA).d : 99;
    const crack = ca + (noise(x * .5, y * .5, 9) - .5) * .6;
    if (edge < 0 || chip) {
      // Grout: matte, gritty, darkened with years of runoff.
      const dirt = fbm(mx * 4, my * 4, 3, 13, mk * 4);
      const g = .26 - dirt * .1;
      s.c = [g * 1.02, g * .96, g * .86];
      s.h = (chip ? .8 : 0) + micro * .5;
      s.a = 1; s.ks = .04; s.p = 8;
      return;
    }
    const base = tileColor[(ti % tiles) + (tj % tiles) * tiles] + (mottle - .5) * .09;
    let c = [base * .99, base, base * .97];
    if (fleck.d < .2) c = mixColor(c, fleck.id > .5 ? [.78, .77, .73] : [.18, .19, .19], .55);
    // Rust rings and dried water marks (contour bands of large noise).
    const [sx, sy, sk] = P(x, y, 3);
    const stainField = fbm(sx, sy, 3, 21, sk);
    const ring = smooth(.05, 0, Math.abs(stainField - .64)) * .16;
    const blot = smooth(.6, .75, stainField) * .14;
    c = mixColor(c, [.38, .32, .24], ring + blot);
    // Rubber scuffs: short dark strokes along one direction.
    const scuff = smooth(.8, .92, noise(x * .06, y * .5, 33)) * smooth(.55, .75, fbm(x * .02, y * .02, 2, 34));
    c = mixColor(c, [.12, .12, .12], scuff * .5);
    // Grime builds up toward the grout lines.
    c = mixColor(c, [.3, .28, .24], smooth(10, 0, edge) * .35);
    if (crack < .9) c = mixColor(c, [.2, .19, .17], smooth(.9, .2, crack) * .55);
    s.c = c;
    const wear = smooth(.4, .7, mottle);
    s.h = 3 * fillet(edge, 3) + (micro - .5) * .5 - (crack < .6 ? .5 : 0);
    s.a = 1; s.ks = .32 - wear * .2 - ring * .2; s.p = 46;
  }, { shadow: false, ao: true });
}

// ---------------------------------------------------------------- drain
export function bakeDrain(size = 100) {
  const c0 = size / 2, frame = 36, grate = 25;
  return bakeLit(size, size, (xx, yy, s) => {
    const x = xx - c0, y = yy - c0, r = Math.hypot(x, y);
    const sd = sdRoundRect(x, y, 0, 0, frame, frame, 3);
    const grime = fbm(xx * .09, yy * .09, 4, 41);
    if (sd > 0) {
      // Floor around the frame: only the grime halo, transparent elsewhere.
      const halo = smooth(14, 0, sd) * (.35 + grime * .5);
      if (halo > .02) { s.c = [.22, .17, .11]; s.a = halo * .55; s.h = 0; s.ks = .05; }
      return;
    }
    const brushed = noise(xx * 3, yy * .25, 43) * .08;
    const rust = smooth(.62, .82, grime + smooth(frame - 6, frame, Math.max(Math.abs(x), Math.abs(y))) * .2);
    let steel = [.62 + brushed, .63 + brushed, .62 + brushed];
    steel = mixColor(steel, [.4, .26, .15], rust * .5);
    s.a = cover(sd); s.ks = .7 * (1 - rust); s.p = 60;
    if (r < grate) {
      const bar = Math.abs(((y + 18) / 7) - Math.round((y + 18) / 7)) * 7;
      if (bar < 1.9) {
        s.h = 2.6 * fillet(1.9 - bar, 1.2); s.c = mixColor(steel, [.3, .22, .15], .25); return;
      }
      // Throat: deep and wet; a little light catches the water below.
      const depth = smooth(grate, grate - 6, r);
      s.h = -9 * depth; s.c = mixColor([.05, .06, .055], [.15, .19, .18], noise(xx * .3, yy * .3, 47) * .4);
      s.ks = .9; s.p = 140;
      return;
    }
    if (r < grate + 4) { s.h = 2.6 + fillet(Math.min(r - grate, grate + 4 - r), 1.6) * 1.2; s.c = steel; return; }
    // Square frame with a bevel; four domed screws.
    s.h = 1.6 * fillet(-sd, 2.4) + brushed;
    s.c = steel;
    for (const [sx, sy] of [[-29, -29], [29, -29], [-29, 29], [29, 29]]) {
      const dr = Math.hypot(x - sx, y - sy);
      if (dr < 2.6) {
        const slot = Math.min(Math.abs(x - sx), Math.abs(y - sy)) < .4 && dr < 1.9;
        s.h = 1.6 + fillet(2.6 - dr, 2.6) * 1.2 - (slot ? .9 : 0);
        s.c = slot ? [.15, .14, .13] : [.7, .7, .68];
      }
    }
  }, { scale: SS, shadowLength: 12 });
}

// ---------------------------------------------------------------- bucket
export function bakeBucket(w, h, margin = 22) {
  const cx = w / 2, cy = h * .46, R = Math.min(w, h) * .44, Rw = R - 7;
  const handle = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40; handle.push([cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * .62]); }
  return bakeLit(w + margin, h + margin, (x, y, s) => {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
    const spangle = cells(x / 5, y / 5, 61), galv = .6 + (spangle.id - .5) * .1 + noise(x * .7, y * .7, 62) * .05;
    const metal = [galv * .96, galv, galv * .98];
    // Wire bail handle resting forward over the rim, wooden grip in the middle.
    const hd = polylineDistance(x, y, handle);
    if (hd.d < 1.4) {
      const grip = Math.abs(hd.s - Math.PI * R * .82 * .5) < 9;
      const rr = grip ? 2.6 : 1.4;
      if (hd.d < rr) {
        s.h = 24 + Math.sin(Math.PI * hd.s / (Math.PI * R * .82)) * 6 + Math.sqrt(rr * rr - hd.d * hd.d);
        s.c = grip ? [.52, .37, .22] : [.55, .55, .53]; s.a = cover(hd.d - rr); s.ks = grip ? .15 : .8; s.p = grip ? 14 : 70;
        return;
      }
    }
    if (r > R + .5) return;
    s.a = cover(r - R);
    // Rolled lip.
    const lip = R - 2.2;
    if (r > lip - 2.2) {
      const t = (r - lip) / 2.2;
      s.h = 22 + Math.sqrt(Math.max(0, 1 - t * t)) * 2.4; s.c = metal; s.ks = .65; s.p = 50;
      // Riveted ears where the bail pivots.
      if (Math.abs(dy) < 3.2 && Math.abs(Math.abs(dx) - R) < 3) { s.h += 1.4; s.c = [.48, .48, .46]; }
      return;
    }
    if (r > Rw) {
      // Inner wall, tapering down to the waterline; water stains the band above it.
      const t = (r - Rw) / (lip - 2.2 - Rw);
      s.h = 12 + t * 9.5;
      const stain = smooth(.35, 0, t) * .5;
      s.c = mixColor(metal.map((v) => v * .82), [.34, .3, .22], stain); s.ks = .45; s.p = 40;
      return;
    }
    // Murky rinse water with drifting froth; a mirror for the lamp.
    const froth = smooth(.66, .78, fbm(x * .16, y * .16, 4, 64)) * .8 * smooth(Rw, Rw - 6, r);
    const ripple = noise(x * .5, y * .5, 65) * .25;
    s.h = 12 + ripple + froth * .8;
    s.c = mixColor([.22, .21, .16], [.82, .8, .74], froth);
    s.ks = mix(1, .15, froth); s.p = mix(220, 12, froth);
  }, { scale: SS, shadowLength: 34 });
}

// ---------------------------------------------------------------- chemical shelf
const JUGS = [
  { body: '#6c3f95', cap: '#e9e4d8', label: 'ENZ' },  // the violet product
  { body: '#d9d5c8', cap: '#b52a22', label: 'ENX' },
  { body: '#2f5b96', cap: '#e9e4d8', label: 'NEU' },
  { body: '#7a4b18', cap: '#151515', label: 'SOL', pet: true },
  { body: '#d9d5c8', cap: '#2c6c3a', label: 'DES' },
  { body: '#c7a12b', cap: '#151515', label: 'ALC' },
];
export function bakeShelf(w, h, margin = 24) {
  const rows = 2, cols = 3, pad = 6, deckH = 6;
  const cw = (w - pad * 2) / cols, ch = (h - pad * 2) / rows;
  return bakeLit(w + margin, h + margin, (x, y, s) => {
    const sdShelf = sdRoundRect(x, y, w / 2, h / 2, w / 2, h / 2, 2);
    if (sdShelf > 0) return;
    // Powder-coated steel deck with a pressed rib grid and tube rails.
    const rail = Math.min(x, y, w - x, h - y);
    const paint = .34 + noise(x * .5, y * .5, 71) * .04;
    let deck = [paint * .9, paint, paint * .98];
    const chipped = smooth(.68, .76, fbm(x * .2, y * .2, 3, 72));
    deck = mixColor(deck, [.36, .28, .2], chipped * .35);
    s.a = cover(sdShelf); s.c = deck; s.ks = .25; s.p = 24;
    s.h = deckH + (Math.abs(((x - pad) / 9) % 1 - .5) < .09 ? .5 : 0);
    if (rail < 3.5) { s.h = deckH + 3 * fillet(3.5 - Math.abs(rail - 1.75) * 2, 1.75); s.c = [.42, .45, .44]; s.ks = .55; s.p = 40; }
    // Purple drip stain under the product jug.
    const drip = smooth(9, 0, Math.hypot(x - pad - cw * .5, y - pad - ch * .85)) * fbm(x * .3, y * .3, 2, 73);
    if (drip > .25) s.c = mixColor(s.c, [.3, .14, .38], .6);
    const col = Math.floor((x - pad) / cw), row = Math.floor((y - pad) / ch);
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    const jug = JUGS[row * cols + col], cxj = pad + cw * (col + .5), cyj = pad + ch * (row + .5) + 1;
    const hw = cw * .4, hh = ch * .38, sd = sdRoundRect(x, y, cxj, cyj, hw, hh, jug.pet ? hw : 5);
    if (sd > .5) return;
    // Body: filleted shoulders rising to a neck in the back corner; handle loop opposite.
    const neckX = cxj + hw * (jug.pet ? 0 : -.35), neckY = cyj - hh * (jug.pet ? 0 : .3);
    const dn = Math.hypot(x - neckX, y - neckY);
    const tall = jug.pet ? 30 : 26;
    let height = deckH + tall * fillet(-sd, 5) + 5 * smooth(hw * 1.3, 0, dn);
    let color = hex(jug.body);
    const translucency = jug.pet ? .0 : .08;
    color = color.map((v) => v + translucency * fillet(-sd, 6));
    let ks = jug.pet ? .9 : .38, p = jug.pet ? 120 : 30;
    // Moulded label recess with a printed band seen from above.
    if (!jug.pet && Math.abs(y - (cyj + hh * .35)) < hh * .32 && Math.abs(x - cxj) < hw * .72) {
      height -= .6; color = mixColor(hex('#e8e2cf'), hex(jug.body), .15); ks = .12;
      if (Math.abs(y - (cyj + hh * .35)) < 1 && Math.abs(x - cxj) < hw * .5) color = mixColor(color, hex(jug.body), .8);
    }
    // Handle loop (hollow) on HDPE jugs.
    if (!jug.pet) {
      const hx = cxj + hw * .42, hy = cyj - hh * .25, hdd = sdRoundRect(x, y, hx, hy, hw * .28, hh * .42, 3);
      if (hdd < 0 && hdd > -2.6) height += 3 * fillet(Math.min(-hdd, 2.6 + hdd), 1.3);
      else if (hdd <= -2.6) { height = deckH + 4; color = color.map((v) => v * .45); }
    }
    // Cap: ribbed cylinder.
    const capR = Math.min(hw, hh) * .42;
    if (dn < capR) {
      const ang = Math.atan2(y - neckY, x - neckX);
      height = deckH + tall + 9 + fillet(capR - dn, 1.4) * 1.2 + (dn > capR - 1.3 ? Math.sin(ang * 26) * .35 : 0);
      color = hex(jug.cap); ks = .45; p = 50;
    }
    // Grime and dried drips down the sides.
    color = mixColor(color, [.25, .22, .18], smooth(.55, .8, fbm(x * .25, y * .25, 3, 74 + col)) * .3);
    s.h = height; s.c = color; s.a = cover(sd); s.ks = ks; s.p = p;
  }, { scale: SS, shadowLength: 36 });
}

// ---------------------------------------------------------------- wet extractor
export function bakeExtractor(w, h, margin = 26) {
  const cx = w / 2, cy = 58, Rd = Math.min(w * .43, 46);
  const port = [cx + 8, 92];
  const hose = bezierPoints(port, [w - 4, 98], [w - 2, 122], [cx + 4, 120], 26)
    .concat(bezierPoints([cx + 4, 120], [10, 120], [12, 101], [cx + 15, 106], 26).slice(1))
    .concat(bezierPoints([cx + 15, 106], [w - 8, 110], [w - 14, 121], [cx + 12, 116], 20).slice(1));
  const casters = [-1, 1].flatMap((a) => [-1, 1].map((b) => [cx + a * Rd * .78, cy + b * Rd * .78]));
  return bakeLit(w + margin, h + margin, (x, y, s) => {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
    // Ribbed suction hose coiled on the floor.
    const hd = polylineDistance(x, y, hose);
    const ribR = 4.4 + (Math.sin(hd.s * 2.3) > .2 ? .55 : 0);
    let best = null;
    if (hd.d < ribR) {
      best = { h: Math.sqrt(ribR * ribR - hd.d * hd.d) + .6, c: [.16, .18, .19], ks: .45, p: 36, a: cover(hd.d - ribR) };
    }
    for (const [kx, ky] of casters) {
      const kd = Math.hypot(x - kx, y - ky);
      if (kd < 5.5 && r > Rd - 1) best = { h: 6 * fillet(5.5 - kd, 3), c: [.1, .1, .1], ks: .3, p: 20, a: cover(kd - 5.5) };
    }
    if (r < Rd + 3.5) {
      const brushed = noise(Math.atan2(dy, dx) * 40, r * .2, 81) * .1;
      if (r > Rd) {
        // Stainless drum lip peeking out under the lid.
        best = { h: 36 + fillet(Rd + 3.5 - r, 2) * 2, c: [.6 + brushed, .62 + brushed, .62 + brushed], ks: .8, p: 70, a: cover(r - Rd - 3.5) };
      } else {
        // Charcoal ABS powerhead: filleted dome, vent slots, carry handle, latches, switch.
        let hh = 38 + 6 * fillet(Rd - r, 8) + 5 * smooth(Rd * .62, 0, r);
        let c = [.2, .21, .22].map((v) => v + noise(x * .8, y * .8, 82) * .025), ks = .4, p = 30;
        if (r < Rd * .5 && r > Rd * .3) {
          const a = Math.atan2(dy, dx), slot = Math.abs(((a / (Math.PI * 2)) * 18) % 1 - .5) < .17;
          if (slot && Math.abs(dy) > 7) { hh -= 2.5; c = [.05, .05, .05]; }
        }
        const handle = sdRoundRect(x, y, cx, cy, Rd * .7, 4.2, 4);
        if (handle < 0) { hh = 52 + 2.5 * fillet(-handle, 2.5); c = [.13, .135, .14]; ks = .5; }
        for (const sx of [-1, 1]) {
          const ld = sdRoundRect(x, y, cx + sx * (Rd - 4), cy, 3.2, 7, 1.5);
          if (ld < 0) { hh = 41 + fillet(-ld, 1.5) * 2; c = [.78, .6, .12]; ks = .55; p = 40; }
        }
        const sw = sdRoundRect(x, y, cx + Rd * .45, cy - Rd * .55, 3.2, 2.2, 1);
        if (sw < 0) { hh += 1.6; c = [.62, .1, .08]; ks = .6; }
        // Inlet port at the front, where the hose plugs in.
        const pd = Math.hypot(x - port[0], y - (port[1] - 4));
        if (pd < 7) { hh = Math.max(hh, 30 + fillet(7 - pd, 3) * 4); c = pd < 4 ? [.04, .04, .04] : [.24, .25, .26]; }
        best = { h: hh, c, ks, p, a: cover(r - Rd) };
      }
    }
    if (best) { s.h = best.h; s.c = best.c; s.ks = best.ks; s.p = best.p; s.a = best.a; }
  }, { scale: SS, shadowLength: 46 });
}
