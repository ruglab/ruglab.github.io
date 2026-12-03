import Phaser from 'phaser';
import { GAME_CONFIG } from '../core/GameConfig.js';

// Per-pixel material composite for the rug (WebGL only). Physics stays on the CPU grid; this
// reads smoothed fields and renders water film, foam bubbles and wet fibre sheen at screen
// resolution. The 2D canvas path in RugRenderer remains the light fallback and photo source.

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float time;
uniform sampler2D iChannel0; // composited textile: pattern + nap marks + wet darkening + crust (alpha = rug outline)
uniform sampler2D iChannel1; // fields A: water, foam, foam dirtiness
uniform sampler2D iChannel2; // three panels: [turbidity, product, wetness] [bubble fineness, foam tint, blood in water] [pile lie x, y, raised]
uniform sampler2D iChannel3; // fibre normal (rg) and pile height (b)
uniform vec2 grid;           // simulation cells
uniform vec3 sediment;       // carried soil colour
uniform vec4 light;          // xyz direction, w = sheen strength
uniform float bubbleScale;
uniform float vivid;         // pattern family: how wet fibre darkens (matches the canvas path)
varying vec2 outTexCoord;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.17)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// Worley cells: xy = offset from the nearest bubble centre, zw = that bubble's id.
// Static centres (no per-cell trig); layers drift as a whole for life.
vec4 cells(vec2 p) {
  vec2 i = floor(p), f = fract(p); float best = 9.0; vec4 res = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = 0.5 + (hash2(i + g) - 0.5) * 0.75;
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < best) { best = d; res = vec4(-r, i + g); }
  }
  return res;
}
vec3 fieldsA(vec2 uv) { vec3 a = texture2D(iChannel1, uv).rgb; return vec3(a.r * a.r * 2.0, a.g * a.g * 3.0, a.b); }
vec3 panel(vec2 uv, float k) { float h = 0.5 / grid.x; return texture2D(iChannel2, vec2((clamp(uv.x, h, 1.0 - h) + k) / 3.0, uv.y)).rgb; }
vec3 fieldsB(vec2 uv) { vec3 b = panel(uv, 0.0); return vec3(b.r, b.g * b.g * 1.5, b.b * b.b); }

void main() {
  vec2 uv = vec2(outTexCoord.x, 1.0 - outTexCoord.y);
  float mask = texture2D(iChannel0, uv).a;
  if (mask < 0.003) discard; // outside the rug: no work at all
  vec2 cell = 1.0 / grid;
  // Organic warp so field edges never show the simulation grid.
  vec2 warp = (vec2(noise(uv * grid * 0.55), noise(uv * grid * 0.55 + 7.3)) - 0.5) * cell * 1.1;
  vec3 A = fieldsA(uv + warp), B = fieldsB(uv + warp);
  float water = A.x, foam = A.y, foamDirt = A.z, turb = B.x, soap = B.y, wet = B.z;
  vec3 C = panel(uv + warp, 1.0); float fine = C.x, tint = C.y, bloodW = C.z;
  vec3 N = panel(uv, 2.0);

  // Water surface normal from the smoothed height field, plus small live ripples (only under water).
  float cover = 1.0 - exp(-water * 3.0);
  vec3 nWater = vec3(0.0, 0.0, 1.0);
  if (cover > 0.01) {
    float hx = fieldsA(uv + warp + vec2(cell.x, 0)).x - fieldsA(uv + warp - vec2(cell.x, 0)).x;
    float hy = fieldsA(uv + warp + vec2(0, cell.y)).x - fieldsA(uv + warp - vec2(0, cell.y)).x;
    vec2 ripple = vec2(noise(uv * grid * 1.7 + time * 0.9), noise(uv * grid * 1.7 - time * 0.8 + 3.1)) - 0.5;
    nWater = normalize(vec3(-hx * 2.4 + ripple.x * 0.22 * cover, -hy * 2.4 + ripple.y * 0.22 * cover, 1.0));
  }

  // Refraction: the textile is seen through the film, slightly displaced.
  vec4 baseTex = texture2D(iChannel0, uv + nWater.xy * 0.004 * cover);
  vec3 base = baseTex.rgb / max(baseTex.a, 0.003);
  // Wet fibre: the same pattern, darker and desaturated (moved here from the CPU canvas).
  float wetLook = clamp((wet - 0.008) / 0.19 + water * 0.4, 0.0, 1.0);
  float gray = dot(base, vec3(0.2126, 0.7152, 0.0722));
  vec3 wetCol = vivid > 0.5 ? (gray * 0.32 + base * 0.68) * 0.61 : (gray * 0.72 + base * 0.28) * 0.53;
  base = mix(base, wetCol, wetLook);

  vec3 L = normalize(light.xyz), V = vec3(0.0, 0.0, 1.0);
  // Fibre relief: directional pile lit by the work lamp; wet pile turns glossy.
  vec3 fib = texture2D(iChannel3, uv).rgb;
  vec3 nFib = normalize(vec3((fib.rg - 0.5) * 1.6, 1.0));
  float diffuse = clamp(dot(nFib, L), 0.0, 1.0);
  vec3 col = base * (0.84 + diffuse * 0.24);
  // Pile lie: fibres leaning away from the lamp show their sides (lighter), toward it their tips
  // (darker). Combed pile also shows fine streaks along the pull; raised pile is mottled.
  vec2 lie = N.rg * 2.0 - 1.0; float order = length(lie), raised = N.b;
  vec2 lamp2 = normalize(-L.xy);
  float sheen = dot(lie, lamp2) * (1.0 - raised * 0.6);
  vec2 along = order > 0.05 ? lie / order : vec2(0.0, 1.0);
  vec2 q = uv * grid * 4.0;
  float streak = noise(vec2(dot(q, vec2(-along.y, along.x)) * 2.2, dot(q, along) * 0.15)) - 0.5;
  float mottle = noise(uv * grid * 1.3 + 11.0) - 0.5;
  col *= 1.0 + sheen * 0.11 + streak * 0.11 * order * (1.0 - raised) + mottle * 0.16 * raised;
  float wetGloss = clamp(wet * 3.0, 0.0, 1.0);
  col += vec3(1.0, 0.96, 0.88) * pow(max(dot(reflect(-L, nFib), V), 0.0), 14.0) * wetGloss * light.w * fib.b;

  // Free water: absorption, carried soil, product film, sharp lamp highlight.
  col = mix(col, col * vec3(0.78, 0.86, 0.9), cover * 0.55);
  float murk = clamp(turb * cover * 1.05, 0.0, 0.92);
  col = mix(col, sediment * (0.62 + 0.5 * diffuse), murk);
  // Blood dissolved in the water: dark arterial red when concentrated, pink when diluted.
  float blood = clamp(bloodW * (0.35 + cover * 0.9), 0.0, 0.9);
  col = mix(col, mix(vec3(0.62, 0.16, 0.2), vec3(0.32, 0.02, 0.04), bloodW) * (0.6 + 0.5 * diffuse), blood);
  float violet = clamp(soap * 1.4, 0.0, 0.5) * (1.0 - clamp(foam, 0.0, 1.0));
  vec3 irid = 0.5 + 0.5 * cos(6.2831 * (nWater.x * 3.0 + nWater.y * 2.0 + vec3(0.0, 0.33, 0.67)));
  col = mix(col, mix(vec3(0.56, 0.32, 0.82), irid, 0.18), violet);
  float spec = pow(max(dot(reflect(-L, nWater), V), 0.0), 70.0) * cover;
  float sheet = smoothstep(0.02, 0.25, water) * pow(max(dot(reflect(-L, nWater), V), 0.0), 9.0) * 0.18;
  // Soft reflection of the work lamp across standing water (reads as a wet, glossy sheet).
  float lamp = smoothstep(0.55, 0.0, length((uv - vec2(0.3, 0.22)) * vec2(1.0, 1.4) + nWater.xy * 0.35));
  sheet += lamp * smoothstep(0.03, 0.3, water) * 0.12;
  col += vec3(1.0, 0.98, 0.93) * (spec * 1.3 + sheet);

  // Foam. Fineness (from the rotary) shrinks bubbles into an opaque cream; coarse foam
  // (product bloom, brush) shows big translucent domes. Young froth carries the product colour
  // and whitens as it expands; trapped soil turns it grey-brown.
  float density = 1.0 - exp(-foam * mix(2.0, 3.4, fine));
  if (density > 0.01) {
    vec3 white = vec3(0.97, 0.97, 0.95);
    vec3 productFoam = vec3(0.74, 0.55, 0.93);
    vec3 foamCol = mix(white, productFoam, tint);
    vec3 mud = sediment * mix(0.95, 0.78, fine) + 0.05;
    foamCol = mix(foamCol, mud, clamp(foamDirt * mix(0.85, 1.1, fine), 0.0, 1.0));
    foamCol = mix(foamCol, vec3(0.78, 0.38, 0.42), clamp(bloodW * 0.8, 0.0, 0.7));
    // Contact shadow: foam sits on the pile and darkens it around its edges.
    col *= 1.0 - 0.22 * smoothstep(0.05, 0.5, density);
    float alpha = 0.0; vec3 fc = vec3(0.0);
    // Three fixed lattices (a per-pixel scale would stretch cells into streaks): big domes and
    // medium bubbles for loose foam, one tight layer for rotary cream, cross-faded by fineness.
    // Each layer drifts as a whole: the foam slowly breathes without per-cell trig.
    for (int k = 0; k < 3; k++) {
      bool tight = k == 2;
      float w = tight ? fine : 1.0 - fine;
      if (w < 0.04) continue;
      float gate = (k == 0 ? (density - 0.5) * 1.6 : density * 1.2) * w;
      if (gate <= 0.0) continue;
      float scale = bubbleScale * (k == 0 ? 0.42 : k == 1 ? 0.95 : 2.6);
      vec2 p = uv * grid * scale / 4.0 + vec2(time * 0.021, time * 0.013) * float(k + 1);
      vec4 c = cells(p);
      vec2 off = c.xy; float dist = length(off);
      float seed = hash(c.zw + float(k) * 13.0);
      float radius = mix(0.3, 0.5, hash(c.zw + 3.7));
      float inside = smoothstep(radius, radius - (tight ? 0.1 : 0.06), dist) * step(seed, gate);
      if (inside <= 0.0) continue;
      float rim = smoothstep(radius - 0.12, radius - 0.03, dist) * inside;
      float dome = sqrt(max(0.0, 1.0 - (dist * dist) / (radius * radius)));
      float lit = clamp(0.62 + 0.5 * dot(normalize(vec3(off / radius, dome + 0.001)), L), 0.0, 1.2);
      float hl = smoothstep(radius * 0.22, 0.0, length(off - vec2(-0.3, -0.34) * radius)) * inside * (tight ? 0.45 : 1.0);
      vec3 shade = foamCol * lit * (1.0 - rim * (tight ? 0.18 : 0.34)) + hl * 0.75;
      // Loose medium bubbles: a faint soap-film rainbow on the rim.
      if (k == 1) shade += (0.5 + 0.5 * cos(6.2831 * (dist * 2.5 + seed + vec3(0.0, 0.33, 0.67)))) * rim * 0.12;
      float a = inside * (k == 0 ? 0.9 : k == 1 ? 0.84 : 0.95);
      fc = mix(fc, shade, a * (1.0 - alpha * 0.4));
      alpha = max(alpha, a);
    }
    // Dense or fine foam fills the gaps between bubbles with a creamy body.
    float body = smoothstep(mix(0.45, 0.12, fine), mix(0.95, 0.55, fine), density);
    vec3 bodyCol = foamCol * (0.82 + 0.18 * noise(uv * grid * 3.0));
    fc = mix(bodyCol, fc, alpha);
    alpha = max(alpha, body * mix(0.88, 0.97, fine));
    col = mix(col, fc * (0.9 + diffuse * 0.12), alpha * clamp(density * 1.3, 0.0, 1.0));
  }
  gl_FragColor = vec4(col * mask, mask);
}`;

export const SURFACE_SHADER_KEY = 'rug-surface-shader';

export class RugSurfaceShader {
  static supported(scene) { return scene.game.renderer.type === Phaser.WEBGL && GAME_CONFIG.render.quality !== 'leve'; }

  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.fieldA = document.createElement('canvas');
    this.fieldB = document.createElement('canvas');
    this.fiber = document.createElement('canvas');
    for (const [key, canvas] of [['rug-fields-a', this.fieldA], ['rug-fields-b', this.fieldB], ['rug-fiber', this.fiber]]) {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      canvas.width = canvas.height = 2;
      scene.textures.addCanvas(key, canvas);
    }
    if (!scene.cache.shader.exists(SURFACE_SHADER_KEY)) {
      scene.cache.shader.add(SURFACE_SHADER_KEY, new Phaser.Display.BaseShader(SURFACE_SHADER_KEY, FRAG, undefined, {
        grid: { type: '2f', value: { x: 1, y: 1 } },
        sediment: { type: '3f', value: { x: .4, y: .3, z: .2 } },
        light: { type: '4f', value: { x: -.42, y: -.55, z: .72, w: .32 } },
        bubbleScale: { type: '1f', value: 1 },
        vivid: { type: '1f', value: 1 },
      }));
    }
    this.object = null;
    this.rebuild();
  }

  rebuild() {
    const s = this.renderer.simulation, { scene } = this;
    this.fieldA.width = s.width; this.fieldA.height = s.height;
    this.fieldB.width = s.width * 3; this.fieldB.height = s.height;
    this.dataA = this.fieldA.getContext('2d', { willReadFrequently: true }).createImageData(s.width, s.height);
    this.dataB = this.fieldB.getContext('2d', { willReadFrequently: true }).createImageData(s.width * 3, s.height);
    this.paintFiber();
    for (const [key, canvas] of [['rug-fields-a', this.fieldA], ['rug-fields-b', this.fieldB], ['rug-fiber', this.fiber]]) scene.textures.get(key).setSize(canvas.width, canvas.height);
    this.object?.destroy();
    const { width, height } = this.renderer.canvas;
    const linear = { magFilter: 'linear', minFilter: 'linear', wrapS: 'clamp_to_edge', wrapT: 'clamp_to_edge' };
    this.object = scene.add.shader(SURFACE_SHADER_KEY, 0, 0, width, height).setOrigin(.5).setDepth(this.renderer.image.depth);
    this.object.setSampler2D('iChannel0', this.renderer.textureKey, 0, { ...linear });
    this.object.setSampler2D('iChannel1', 'rug-fields-a', 1, { ...linear });
    this.object.setSampler2D('iChannel2', 'rug-fields-b', 2, { ...linear });
    this.object.setSampler2D('iChannel3', 'rug-fiber', 3, { ...linear });
    this.object.setUniform('grid.value', { x: s.width, y: s.height });
    this.object.setUniform('bubbleScale.value', GAME_CONFIG.render.bubbleScale);
    this.object.setUniform('vivid.value', s.definition.patternVersion === 4 ? 1 : 0);
    const soil = this.renderer.sedimentColor();
    this.object.setUniform('sediment.value', { x: soil[0] / 255, y: soil[1] / 255, z: soil[2] / 255 });
    this.renderer.image.setVisible(false);
    const b = this.renderer.image;
    if (b.displayWidth > 2) this.layout(b.x, b.y, b.displayWidth, b.displayHeight);
  }

  // Pile normals from the cached textile's luminance; the grain field tilts them along the nap.
  paintFiber() {
    const src = this.renderer.base, w = src.width, h = src.height;
    this.fiber.width = w; this.fiber.height = h;
    const pixels = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const out = this.fiber.getContext('2d', { willReadFrequently: true }).createImageData(w, h), o = out.data;
    const lum = new Float32Array(w * h);
    for (let i = 0; i < lum.length; i++) lum[i] = (pixels[i * 4] * .3 + pixels[i * 4 + 1] * .59 + pixels[i * 4 + 2] * .11) / 255;
    const s = this.renderer.simulation, fiber = s.fiber, scale = w / s.width;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const gx = lum[y * w + Math.min(w - 1, x + 1)] - lum[y * w + Math.max(0, x - 1)];
      const gy = lum[Math.min(h - 1, y + 1) * w + x] - lum[Math.max(0, y - 1) * w + x];
      const c = Math.min(s.length - 1, Math.floor(y / scale) * s.width + Math.floor(x / scale));
      const nap = fiber ? (fiber.grainX[c] * .18) : 0, napY = fiber ? (fiber.grainY[c] * .18) : 0;
      o[i * 4] = Math.max(0, Math.min(255, 128 - gx * 300 + nap * 128));
      o[i * 4 + 1] = Math.max(0, Math.min(255, 128 - gy * 300 + napY * 128));
      o[i * 4 + 2] = 120 + lum[i] * 135;
      o[i * 4 + 3] = 255;
    }
    this.fiber.getContext('2d', { willReadFrequently: true }).putImageData(out, 0, 0);
    this.scene.textures.get('rug-fiber').refresh();
  }

  // Encode smoothed fields with sqrt curves (more precision near zero) into opaque RGB.
  update(view, nap) {
    const a = this.dataA.data, b = this.dataB.data, W = view.width;
    for (let i = 0; i < view.length; i++) {
      const p = i * 4, w = view.water[i], f = view.foam[i];
      a[p] = Math.sqrt(Math.min(1, w / 2)) * 255;
      a[p + 1] = Math.sqrt(Math.min(1, f / 3)) * 255;
      a[p + 2] = Math.min(1, view.foamDirt[i] / (f + .035) * 7) * 255;
      a[p + 3] = 255;
      const row = Math.floor(i / W), q = (row * W * 3 + (i - row * W)) * 4, r = q + W * 4, n = r + W * 4;
      b[q] = (1 - Math.exp(-view.suspendedSoil[i] / (w + .075) * 2)) * 255;
      b[q + 1] = Math.sqrt(Math.min(1, view.soap[i] / (.1 + w) / 1.5)) * 255;
      b[q + 2] = Math.sqrt(Math.min(1, view.wetness[i])) * 255;
      b[q + 3] = 255;
      // Bubble fineness and how much of the foam is still raw product (thin froth = coloured).
      b[r] = (f > 1e-4 ? Math.min(1, view.foamFine[i] / f) : 0) * 255;
      b[r + 1] = Math.min(1, view.soap[i] / (view.soap[i] + f * .9 + .02)) * 255;
      b[r + 2] = Math.sqrt(Math.min(1, (view.blood?.[i] || 0) / (w + f * .3 + .04) * 1.6)) * 255; b[r + 3] = 255;
      b[n] = (nap ? nap.dirX[i] * .5 + .5 : .5) * 255;
      b[n + 1] = (nap ? nap.dirY[i] * .5 + .5 : .5) * 255;
      b[n + 2] = (nap ? nap.raised[i] : 0) * 255; b[n + 3] = 255;
    }
    this.fieldA.getContext('2d', { willReadFrequently: true }).putImageData(this.dataA, 0, 0);
    this.fieldB.getContext('2d', { willReadFrequently: true }).putImageData(this.dataB, 0, 0);
    this.scene.textures.get('rug-fields-a').refresh();
    this.scene.textures.get('rug-fields-b').refresh();
  }

  layout(x, y, width, height) { this.object?.setPosition(x, y).setDisplaySize(width, height); }
  setVisible(visible) { this.object?.setVisible(visible); this.renderer.image.setVisible(!visible); }
  destroy() { this.object?.destroy(); this.object = null; this.renderer.image.setVisible(true); }
}
