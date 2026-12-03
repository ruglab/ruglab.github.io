import { fiberProfile } from './FiberMaterial.js';

// Native-resolution textile finish, shared by gameplay and wallpaper rendering.
// Turns a clean painted design into a hand-made rug:
//  - knotting: the design is re-sampled on a knot grid (stepped outlines, slightly wandering
//    rows as on a hand loom), each knot one yarn colour;
//  - natural dyes: saturation pulled back and warmed; abrash bands (dye-lot shifts per row band);
//  - relief: every knot is a small lit tuft (pile/loop) or a weft pass over warps (flat weave);
//  - wear: traffic thins the pile in the middle, exposing the pale cotton foundation.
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
const fbm = (x, y, s) => vnoise(x, y, s) * .55 + vnoise(x * 2.1, y * 2.1, s + 7) * .3 + vnoise(x * 4.3, y * 4.3, s + 13) * .15;
const FOUNDATION = [222, 210, 186];

export function finishTextile(ctx, width, height, seed = 0, job) {
  const image = ctx.getImageData(0, 0, width, height), data = image.data;
  const src = new Uint8ClampedArray(data);
  const profile = fiberProfile(job);
  const kind = profile?.kind || 'pile';
  const K = Math.max(2, Math.min(width, height) / 210);      // knot pitch in px
  const s = seed | 0;
  const cols = Math.ceil(width / K) + 1, rows = Math.ceil(height / K) + 1;
  // Per knot: picked colour (with stepped edges) after dye grading, abrash and wear.
  const knot = new Float32Array(cols * rows * 4);
  for (let j = 0; j < rows; j++) {
    // The weaver's rows wander a little; columns drift with them.
    const drift = (vnoise(j * .045, 0, s + 3) - .5) * K * 1.4;
    // Abrash: a dye-lot shift that holds for a band of rows.
    const ab = (vnoise(j * .028, .5, s + 5) - .5) * 2;
    const abrash = Math.abs(ab) > .55 ? ab * .09 : ab * .025;
    for (let i = 0; i < cols; i++) {
      const jitter = (hash(i, j, s + 9) - .5) * K * .5;
      const px = Math.min(width - 1, Math.max(0, Math.round(i * K + K * .5 + drift + jitter)));
      const py = Math.min(height - 1, Math.max(0, Math.round(j * K + K * .5)));
      const p = (py * width + px) * 4;
      let r = src[p], g = src[p + 1], b = src[p + 2];
      // Natural dye grading: less saturation, a warm cast, slightly deeper darks.
      const l = r * .3 + g * .55 + b * .15;
      r = l + (r - l) * .78; g = l + (g - l) * .78; b = l + (b - l) * .78;
      r = r * 1.03 + 3; g = g * 1.0 + 1; b = b * .92;
      const lift = 1 + abrash + (hash(i, j, s + 11) - .5) * .07;
      r *= lift * (1 + abrash * .3); g *= lift; b *= lift * (1 - abrash * .3);
      // Wear: worn path through the middle plus random scuffed patches.
      const u = i / cols, v = j / rows;
      const path = Math.exp(-(((u - .5) / .28) ** 2)) * .35 + Math.exp(-(((v - .5) / .3) ** 2)) * .15;
      const wear = Math.max(0, Math.min(1, (fbm(u * 5, v * 5, s + 21) + path - .78) * 4));
      const k4 = (j * cols + i) * 4;
      knot[k4] = r; knot[k4 + 1] = g; knot[k4 + 2] = b; knot[k4 + 3] = wear;
    }
  }
  const lean = profile ? profile.angle : 0, lx = Math.cos(lean), ly = Math.sin(lean);
  for (let y = 0; y < height; y++) {
    const j = Math.floor(y / K), fy = y / K - j;
    const drift = (vnoise(j * .045, 0, s + 3) - .5) * K * 1.4;
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      if (!src[p + 3]) continue;
      const xs = x - drift, i = Math.max(0, Math.min(cols - 1, Math.floor(xs / K))), fx = xs / K - i;
      const k4 = (j * cols + i) * 4;
      let r = knot[k4], g = knot[k4 + 1], b = knot[k4 + 2];
      const wear = knot[k4 + 3];
      // Relief of one knot (0..1 local coords).
      let shade;
      if (kind === 'flat') {
        // Weft passes: each knot row is two passes over/under the warps.
        const pass = Math.sin(fy * Math.PI * 2) * .5 + .5, warp = Math.cos((fx + (j & 1) * .5) * Math.PI * 2);
        shade = .9 + pass * .08 + warp * .04;
      } else {
        const dx = fx - .5, dy = fy - .5, dome = 1 - (dx * dx + dy * dy) * (kind === 'loop' ? 2.6 : 2);
        const tilt = (dx * lx + dy * ly) * (kind === 'loop' ? .05 : .12) - (dx + dy) * .1;   // lamp from upper-left
        shade = .84 + dome * .16 - tilt;
      }
      const fiber = (hash(x, y, s + 31) - .5) * .07;
      shade += fiber;
      // Worn knots: pile gone, pale foundation and the warp threads show through.
      if (wear > 0) {
        const warpLine = Math.abs(fx - .5) < .18 ? .25 : 0;
        const t = wear * (.55 + warpLine);
        r += (FOUNDATION[0] - r) * t * .6; g += (FOUNDATION[1] - g) * t * .6; b += (FOUNDATION[2] - b) * t * .6;
        shade = shade * (1 - wear * .4) + .9 * wear * .4;
      }
      data[p] = r * shade; data[p + 1] = g * shade; data[p + 2] = b * shade;
    }
  }
  ctx.putImageData(image, 0, 0);
}
