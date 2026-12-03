// Offline material baker for scenery. Each prop is described as a height field plus surface
// properties; one shared lamp lights everything (normals from height, Lambert + Blinn-Phong,
// height-field ambient occlusion and ray-marched cast shadows onto the floor). Baked once per
// layout into a canvas, so the realism costs nothing per frame.

// ---------- noise ----------
export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, seed = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = (v) => (period ? ((v % period) + period) % period : v);
  const a = hash2(w(xi), w(yi), seed), b = hash2(w(xi + 1), w(yi), seed);
  const c = hash2(w(xi), w(yi + 1), seed), d = hash2(w(xi + 1), w(yi + 1), seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}
export function fbm(x, y, octaves = 4, seed = 0, period = 0) {
  let sum = 0, amp = .5, norm = 0, f = 1;
  for (let o = 0; o < octaves; o++) {
    sum += noise(x * f, y * f, seed + o * 17, period ? period * f : 0) * amp;
    norm += amp; amp *= .5; f *= 2;
  }
  return sum / norm;
}
// Cellular (Worley F1) value, used for galvanised spangle and terrazzo chips.
export function cells(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let best = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i + hash2(xi + i, yi + j, seed), cy = yi + j + hash2(xi + i, yi + j, seed + 9);
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < best) { best = d; id = hash2(xi + i, yi + j, seed + 31); }
  }
  return { d: Math.sqrt(best), id };
}

// ---------- shape helpers ----------
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const mixColor = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const hex = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
// Signed distance to a rounded rectangle centred at (cx,cy).
export function sdRoundRect(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
// Distance from p to a sampled polyline; returns {d, s} (s = arc length at the closest point).
export function polylineDistance(x, y, pts) {
  let best = 1e9, bestS = 0, s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / len2);
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    const len = Math.sqrt(len2);
    if (d < best) { best = d; bestS = s + t * len; }
    s += len;
  }
  return { d: best, s: bestS };
}
export function bezierPoints(p0, p1, p2, p3, n = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

// ---------- lighting ----------
// Upper-left warm work lamp (matches the lamp pool in paintWorkshopLight), cool CCTV ambient.
export const LAMP = (() => {
  const v = [-.48, -.58, .66], l = Math.hypot(...v);
  return { dir: v.map((c) => c / l), key: [1.0, .9, .76], ambient: [.3, .36, .4], rim: [.18, .24, .28] };
})();
const toLinear = (c) => c * c;               // cheap gamma 2.0
const toSRGB = (c) => Math.sqrt(clamp(c));

/**
 * Bake a lit prop.
 * sample(x, y, s) fills s: { h (px height), c ([r,g,b] 0..1 sRGB), a (coverage 0..1),
 *   ks (specular 0..1), p (shininess), e (emissive 0..1, optional) }.
 * Returns a canvas of size w x h. Pixels with a = 0 receive the cast shadow of the prop.
 */
export function bakeLit(w, h, sample, { shadow = true, shadowStrength = .62, shadowLength = 40, ao = true, scale = 1 } = {}) {
  w = Math.ceil(w); h = Math.ceil(h);
  const W = Math.ceil(w * scale), H = Math.ceil(h * scale), N = W * H;
  const Hf = new Float32Array(N), R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N);
  const A = new Float32Array(N), KS = new Float32Array(N), P = new Float32Array(N), E = new Float32Array(N);
  const s = {};
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    s.h = 0; s.c = null; s.a = 0; s.ks = 0; s.p = 20; s.e = 0;
    sample((x + .5) / scale, (y + .5) / scale, s);
    Hf[i] = s.h * scale; A[i] = s.a;
    if (s.c) { R[i] = toLinear(s.c[0]); G[i] = toLinear(s.c[1]); B[i] = toLinear(s.c[2]); }
    KS[i] = s.ks; P[i] = s.p; E[i] = s.e;
  }
  // Ambient occlusion: how far the local height sits below its blurred neighbourhood.
  let AO = null;
  if (ao) {
    const r = Math.max(2, Math.round(5 * scale)), tmp = new Float32Array(N); AO = new Float32Array(N);
    for (let y = 0; y < H; y++) { let acc = 0; const row = y * W;
      for (let x = -r; x < W; x++) { if (x + r < W) acc += Hf[row + x + r]; if (x - r - 1 >= 0) acc -= Hf[row + x - r - 1]; if (x >= 0) tmp[row + x] = acc / (2 * r + 1); } }
    for (let x = 0; x < W; x++) { let acc = 0;
      for (let y = -r; y < H; y++) { if (y + r < H) acc += tmp[(y + r) * W + x]; if (y - r - 1 >= 0) acc -= tmp[(y - r - 1) * W + x]; if (y >= 0) AO[y * W + x] = acc / (2 * r + 1); } }
  }
  const [lx, ly, lz] = LAMP.dir, hx = lx, hy = ly, hz = lz + 1, hl = Math.hypot(hx, hy, hz);
  const horiz = Math.hypot(lx, ly), slope = lz / horiz; // height gain per px travelled toward the lamp
  const stepX = lx / horiz, stepY = ly / horiz, maxSteps = Math.ceil(shadowLength * scale);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.createImageData(W, H), d = img.data;
  const at = (x, y) => Hf[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    // Cast shadow: march toward the lamp; anything taller than the ray occludes (soft by margin).
    let lit = 1;
    if (shadow) {
      const h0 = Hf[i] + .5;
      for (let k = 1; k <= maxSteps; k++) {
        const sx = Math.round(x + stepX * k), sy = Math.round(y + stepY * k);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) break;
        const over = Hf[sy * W + sx] - (h0 + k * slope);
        if (over > 0) { lit = Math.min(lit, 1 - clamp(over / (1.5 + k * .12))); if (lit <= 0) break; }
      }
    }
    const k4 = i * 4;
    if (A[i] <= 0) {
      // Floor pixel: only the shadow (and a little contact occlusion) is painted.
      const occl = AO ? clamp((AO[i] - Hf[i]) / (8 * scale)) * .35 : 0;
      const dark = Math.max((1 - lit) * shadowStrength, occl);
      d[k4] = 6; d[k4 + 1] = 9; d[k4 + 2] = 10; d[k4 + 3] = Math.round(dark * 255);
      continue;
    }
    const nx = -(at(x + 1, y) - at(x - 1, y)) * .5, ny = -(at(x, y + 1) - at(x, y - 1)) * .5, nl = Math.hypot(nx, ny, 1);
    const Nx = nx / nl, Ny = ny / nl, Nz = 1 / nl;
    const diff = Math.max(0, Nx * lx + Ny * ly + Nz * lz) * lit;
    const ndh = Math.max(0, (Nx * hx + Ny * hy + Nz * hz) / hl);
    const spec = KS[i] * Math.pow(ndh, P[i]) * lit * (P[i] + 8) / 40;
    const occ = AO ? 1 - clamp((AO[i] - Hf[i]) / (10 * scale)) * .7 : 1;
    const rim = Math.max(0, -(Nx * lx + Ny * ly)) * .5;      // cool bounce on the far side
    const shade = (c, ch) => c * (LAMP.ambient[ch] * occ + LAMP.key[ch] * diff * 1.05 + LAMP.rim[ch] * rim) + spec * LAMP.key[ch] + E[i] * c;
    d[k4] = toSRGB(shade(R[i], 0)) * 255;
    d[k4 + 1] = toSRGB(shade(G[i], 1)) * 255;
    d[k4 + 2] = toSRGB(shade(B[i], 2)) * 255;
    // Edge coverage blends over the shadow below it.
    d[k4 + 3] = Math.round(clamp(A[i] + (1 - A[i]) * (1 - lit) * shadowStrength) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
