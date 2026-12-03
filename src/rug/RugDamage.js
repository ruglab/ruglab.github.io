// Rug damage: the history of a used rug, seeded per job from `definition.wear` (0..1).
// It is part of the object, not dirt: nothing here can be cleaned away.
//  - holes / bites / tears / burn cores are real gaps: no surface (the simulation mask, the
//    texture alpha and the shader all agree), only a few loose warp threads cross them;
//  - frayed rims, charred burn rings and moth-grazed patches (pile gone, foundation and warps
//    showing) are appearance only;
//  - fringe can be missing in stretches and is matted and uneven.
// Coordinates: u across the width, v across the height (0..1); distances in height units.
import { seededRandom } from './RugDefinition.js';
import { rugOutline } from './RugShape.js';

const hash = (x, y, s) => {
  let n = Math.imul(x + s, 374761393) ^ Math.imul(y + 17, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const FOUNDATION = [214, 200, 172];
const FRAY = .016;          // frayed rim width around a gap
const RECT = new Set(['rectangle', 'runner', 'square']);

// Point on the rug outline at perimeter fraction t, with the inward normal.
function outlinePoint(shape, aspect, t) {
  const pts = rugOutline(shape, 96).map((p) => ({ x: p.x * aspect, y: p.y }));
  const segs = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { p, q, len: Math.hypot(q.x - p.x, q.y - p.y) }; });
  let d = t * segs.reduce((a, s) => a + s.len, 0);
  for (const s of segs) {
    if (d <= s.len) {
      const k = d / s.len, nx = -(s.q.y - s.p.y) / s.len, ny = (s.q.x - s.p.x) / s.len;
      return { x: s.p.x + (s.q.x - s.p.x) * k, y: s.p.y + (s.q.y - s.p.y) * k, nx, ny };
    }
    d -= s.len;
  }
  return { x: pts[0].x, y: pts[0].y, nx: 0, ny: 1 };
}

// Seeded description of the damage. Cached on the definition object (not serialized).
export function damageProfile(def) {
  if (!def) return null;
  const wear = clamp01(def.wear || 0);
  if (wear <= 0) return null;
  if (def._damage?.wear === wear) return def._damage;
  const r = seededRandom(((def.seed || 1) ^ 0xda3a9e) >>> 0);
  const aspect = def.width && def.height ? def.width / def.height : (def.aspect || 1.45);
  const shape = def.shape || 'rectangle';
  const cs = (n) => Math.floor(n);
  const gaps = [], bald = [], burns = [], fringeGaps = [];
  // Bites: chunks torn or chewed out of the edge, usually near a corner.
  const bites = wear > .3 ? 1 + cs(r() * wear * 1.8) : 0;
  for (let n = 0; n < bites; n++) {
    const corner = RECT.has(shape) && r() < .6;
    const t = corner ? (cs(r() * 4) / 4 + (r() - .5) * .05 + 1) % 1 : r();
    const e = outlinePoint(shape, aspect, t), R = (.035 + r() * .055) * (.6 + wear * .6);
    gaps.push({ kind: 'blob', x: e.x - e.nx * R * .25, y: e.y - e.ny * R * .25, R, s: cs(r() * 1e6) });
  }
  // Interior holes (rot, moths, a heel through a weak spot).
  const holes = cs(r() * wear * 2.4 + (wear > .6 ? .6 : 0));
  for (let n = 0; n < holes; n++) {
    gaps.push({ kind: 'blob', x: (.15 + r() * .7) * aspect, y: .15 + r() * .7, R: .01 + r() * .022 * (.5 + wear), s: cs(r() * 1e6) });
  }
  // A tear: a slit running in from the edge, slightly bent.
  if (wear > .45 && r() < wear * .9) {
    const e = outlinePoint(shape, aspect, r()), len = .07 + r() * .12 * wear;
    const bend = (r() - .5) * .9, ax = e.nx * Math.cos(bend) - e.ny * Math.sin(bend), ay = e.nx * Math.sin(bend) + e.ny * Math.cos(bend);
    const mx = e.x + e.nx * len * .55, my = e.y + e.ny * len * .55;
    gaps.push({ kind: 'tear', pts: [[e.x - e.nx * .01, e.y - e.ny * .01], [mx, my], [mx + ax * len * .5, my + ay * len * .5]], w: .0035 + r() * .004 * wear, s: cs(r() * 1e6) });
  }
  // Cigarette burns: a small hole with a charred, melted ring.
  const nb = cs(r() * 3.2 * wear + .25);
  for (let n = 0; n < nb; n++) burns.push({ x: (.1 + r() * .8) * aspect, y: .1 + r() * .8, R: .007 + r() * .007 });
  for (const b of burns) if (r() < .75) gaps.push({ kind: 'blob', x: b.x, y: b.y, R: b.R * .45, s: cs(r() * 1e6) });
  // Moth-grazed / traffic-worn patches: pile eaten down to the knots and foundation.
  const nm = 1 + cs(r() * wear * 3.4);
  for (let n = 0; n < nm; n++) bald.push({ x: (.08 + r() * .84) * aspect, y: .08 + r() * .84, R: .035 + r() * .08 * (.5 + wear), s: cs(r() * 1e6) });
  // Missing stretches of fringe (short ends only).
  if (RECT.has(shape)) {
    const ng = 1 + cs(r() * wear * 3.5);
    for (let n = 0; n < ng; n++) { const u = r(), w = .025 + r() * .11 * wear; fringeGaps.push({ side: r() < .5 ? 0 : 1, a: u - w / 2, b: u + w / 2 }); }
  }
  const profile = { wear, aspect, shape, gaps, bald, burns, fringeGaps, fade: r(), s: cs(r() * 1e6) };
  Object.defineProperty(def, '_damage', { value: profile, enumerable: false, configurable: true, writable: true });
  return profile;
}

// Signed distance (height units) to the nearest gap; negative inside a gap.
export function holeDistance(profile, u, v) {
  if (!profile) return 1;
  const x = u * profile.aspect, y = v;
  let best = 1;
  for (const g of profile.gaps) {
    let d;
    if (g.kind === 'blob') {
      const dx = x - g.x, dy = y - g.y, far = Math.abs(dx) + Math.abs(dy);
      if (far > g.R * 2.2 + FRAY * 2) { if (far - g.R * 2.2 < best) best = far - g.R * 2.2; continue; }
      const k = 1 / (g.R * .55);
      const ragged = (vnoise(x * k, y * k, g.s) - .5) * g.R * .9 + (vnoise(x * 260, y * 260, g.s + 3) - .5) * .006;
      d = Math.hypot(dx, dy) - g.R + ragged;
    } else {
      d = 1;
      for (let n = 0; n < g.pts.length - 1; n++) {
        const [ax, ay] = g.pts[n], [bx, by] = g.pts[n + 1], ex = bx - ax, ey = by - ay;
        const t = clamp01(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey));
        d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
      }
      d -= g.w * (.6 + vnoise(x * 120, y * 120, g.s) * .8);
    }
    if (d < best) best = d;
  }
  return best;
}

export function fringeMissing(profile, u, side) {
  if (!profile) return false;
  for (const g of profile.fringeGaps) if (g.side === side && u > g.a && u < g.b) return true;
  return holeDistance(profile, u, side ? .997 : .003) < .006;
}

// Removes gap cells from the simulation surface.
export function applyDamageMask(mask, width, height, def) {
  const profile = damageProfile(def);
  if (!profile) return 0;
  let removed = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (mask[i] && holeDistance(profile, (x + .5) / width, (y + .5) / height) < 0) { mask[i] = 0; removed++; }
  }
  return removed;
}

// Paints the damage into the finished textile and returns the per-pixel alpha (0 = gap).
// Loose warp threads survive across larger gaps and stay opaque.
export function paintDamage(ctx, width, height, def) {
  const profile = damageProfile(def);
  if (!profile) return null;
  const image = ctx.getImageData(0, 0, width, height), data = image.data;
  const alpha = new Uint8ClampedArray(width * height).fill(255);
  const px = 1 / height;                                   // one pixel in height units
  const warpPitch = Math.max(5, Math.round(height / 70));
  const s = profile.s;
  for (let y = 0; y < height; y++) {
    const v = (y + .5) / height;
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      if (!data[p + 3]) continue;
      const u = (x + .5) / width, X = u * profile.aspect;
      let r = data[p], g = data[p + 1], b = data[p + 2];
      // Sun fade on one side and general age.
      const fade = (profile.fade < .5 ? u : 1 - u) * profile.wear * .16;
      const l = r * .3 + g * .55 + b * .15;
      r += (l * 1.05 + 8 - r) * fade; g += (l * 1.02 + 4 - g) * fade; b += (l * .9 - b) * fade;
      // Moth-grazed patches: pile eaten in islands, warps and wefts of the foundation exposed.
      let graze = 0;
      for (const m of profile.bald) {
        const dx = X - m.x, dy = v - m.y;
        if (Math.abs(dx) > m.R * 1.6 || Math.abs(dy) > m.R * 1.6) continue;
        const k = 1 / (m.R * .5), edge = Math.hypot(dx, dy) / m.R + (vnoise(X * k, v * k, m.s) - .5) * .9;
        graze = Math.max(graze, clamp01((1 - edge) * 2.2) * (.55 + vnoise(X * 90, v * 90, m.s + 1) * .6));
      }
      if (graze > 0) {
        const warp = (x % 3 === 0) ? 1.06 : (y % 2 ? .9 : 1);
        const t = clamp01(graze) * .82;
        r += (FOUNDATION[0] * warp - r) * t; g += (FOUNDATION[1] * warp - g) * t; b += (FOUNDATION[2] * warp - b) * t;
        if (hash(x, y, s + 5) < graze * .25) { r *= .62; g *= .6; b *= .58; }   // knot stubs
      }
      // Burns: charred, melted ring.
      for (const c of profile.burns) {
        const d = Math.hypot(X - c.x, v - c.y) / c.R;
        if (d > 1.9) continue;
        const ring = clamp01(1.9 - d) * (.75 + vnoise(X * 400, v * 400, s + 7) * .5);
        const t = Math.min(.92, ring * .8);
        r += (36 - r) * t; g += (22 - g) * t; b += (14 - b) * t;
        if (d > .9 && d < 1.3) { r += 18 * ring; g += 12 * ring; }               // melted, glossy rim
      }
      // Gaps and frayed rims.
      const sd = holeDistance(profile, u, v);
      if (sd < FRAY) {
        if (sd < 0) {
          // Inside a gap: only surviving warps, some broken off part way.
          const col = Math.floor(x / warpPitch), on = Math.abs((x % warpPitch) - warpPitch / 2) < .75;
          const keep = hash(col, 1, s + 11) < .42, cut = hash(col, 2, s + 13);
          const reach = -sd / (FRAY * 2.2);
          if (on && keep && reach < .3 + cut * 1.4 + (vnoise(col * .7, v * 30, s) - .5) * .4) {
            const shade = .72 + hash(x, y, s + 17) * .18 + (Math.abs((x % warpPitch) - warpPitch / 2) < .3 ? .12 : 0);
            r = FOUNDATION[0] * shade * .9; g = FOUNDATION[1] * shade * .86; b = FOUNDATION[2] * shade * .78;
            alpha[y * width + x] = 255;
          } else {
            // The rug's thickness shades the floor seen through the gap (lamp from upper-left).
            const lit = holeDistance(profile, u - 3.5 * px / profile.aspect, v - 3.5 * px) < 0;
            const shade = lit ? clamp01(1 + sd / (5 * px)) * .35 : .62;
            r = 14; g = 11; b = 9;
            alpha[y * width + x] = Math.max(sd > -px ? Math.round(clamp01(1 + sd / px) * 255) : 0, Math.round(shade * 255));
          }
        } else {
          // Fray: pile breaks into loose tufts, foundation and shadow showing between them.
          const t = 1 - sd / FRAY, n = hash(x, y, s + 19);
          if (n < t * .45) { r *= .32; g *= .3; b *= .28; }
          else if (n > 1 - t * .3) { r += (FOUNDATION[0] - r) * .75; g += (FOUNDATION[1] - g) * .75; b += (FOUNDATION[2] - b) * .75; }
          else { const k = 1 - t * .3; r *= k; g *= k; b *= k; }
        }
      }
      data[p] = r; data[p + 1] = g; data[p + 2] = b;
    }
  }
  ctx.putImageData(image, 0, 0);
  return alpha;
}
