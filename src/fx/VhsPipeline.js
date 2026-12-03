import Phaser from 'phaser';
import { GAME_CONFIG } from '../core/GameConfig.js';

// "Found footage" camera pass for the whole game view: the workshop seen through an old
// security camera recorded to VHS. One full-screen pass, 6 texture reads per pixel.
//  - YIQ chroma smear: sharp luma, colour smeared and shifted right (tape bandwidth)
//  - per-line tape jitter, head-switching noise in the bottom band, rare tracking roll
//  - work-lamp pool lighting + cool CCTV shadows, lifted blacks, soft vignette, grain
// Displacements stay sub-pixel outside the bottom band, so pointer aim is never off.
// Scanlines and the OSD live in CSS (they must also cover the HTML HUD).
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uTime;
uniform float uGlitch;   // 0..1, rare tracking event
uniform float uAmount;   // overall strength
uniform vec2 uLamp;      // work-lamp centre in uv (y up)
varying vec2 outTexCoord;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);

void main() {
  vec2 uv = outTexCoord;
  vec2 px = 1.0 / uResolution;
  float line = floor(uv.y * uResolution.y);
  float frame = mod(floor(uTime * 29.97), 997.0); // wrapped: hashes stay well-conditioned
  // Tape wobble: tiny per-line jitter (sub-pixel), slow horizontal breathing.
  float dx = (hash(vec2(line, frame)) - 0.5) * 0.55 * px.x * uAmount;
  dx += sin(uv.y * 9.0 + uTime * 1.3) * 0.25 * px.x * uAmount;
  // Head switching: the bottom band tears sideways.
  float band = smoothstep(0.028, 0.0, uv.y);
  dx += band * (hash(vec2(floor(line * 0.5), frame)) * 18.0 - 4.0) * px.x;
  // Rare tracking roll: a torn band crawling up the frame.
  float rollY = fract(uTime * 0.42);
  float roll = uGlitch * smoothstep(0.07, 0.0, abs(uv.y - rollY));
  dx += roll * (hash(vec2(line, frame + 7.0)) - 0.5) * 60.0 * px.x;
  uv.x += dx;

  vec3 sharp = texture2D(uMainSampler, uv).rgb;
  // Chroma: low-passed and delayed to the right.
  vec3 smear = texture2D(uMainSampler, uv - vec2(1.0 * px.x, 0.0)).rgb * 0.2
    + texture2D(uMainSampler, uv - vec2(2.5 * px.x, 0.0)).rgb * 0.3
    + texture2D(uMainSampler, uv - vec2(4.5 * px.x, 0.0)).rgb * 0.3
    + texture2D(uMainSampler, uv - vec2(7.0 * px.x, 0.0)).rgb * 0.2;
  vec3 yiq = vec3((toYIQ * sharp).x, (toYIQ * smear).yz);
  // Slight luma sharpening ring (VCR "edge enhance").
  float left = (toYIQ * texture2D(uMainSampler, uv - vec2(1.5 * px.x, 0.0)).rgb).x;
  yiq.x += (yiq.x - left) * 0.25 * uAmount;
  yiq.yz *= 0.86; // tape colour is a little washed
  vec3 col = toRGB * yiq;

  // Lighting grade: a warm pool under the work lamp, cool green-cyan CCTV shadows.
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  float pool = smoothstep(1.05, 0.15, length((outTexCoord - uLamp) * aspect * 0.9));
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col *= mix(0.72, 1.08, pool);
  col += vec3(0.05, 0.03, 0.0) * pool * luma;
  col = mix(col, col * vec3(0.9, 1.02, 1.04) + vec3(0.0, 0.012, 0.016), (1.0 - luma) * 0.6);
  col = col * 0.94 + 0.035; // lifted blacks

  // Grain and dropouts.
  float g = hash(outTexCoord * uResolution + frame * 1.7);
  col += (g - 0.5) * 0.055 * uAmount;
  // Dropouts: a rare line gets one short white streak (oxide flaking off the tape).
  float hit = step(0.9965, hash(vec2(line * 0.37, frame)));
  float start = hash(vec2(frame, line * 1.3));
  float drop = hit * step(abs(outTexCoord.x - start), 0.02 + 0.03 * hash(vec2(line, 3.1)));
  col = mix(col, vec3(0.92), drop * 0.7);
  col = mix(col, vec3(hash(vec2(line, frame))), band * 0.35 + roll * 0.25);
  // Vignette and mains flicker.
  vec2 v = outTexCoord - 0.5;
  col *= 1.0 - dot(v, v) * 0.55;
  col *= 1.0 + sin(uTime * 113.0) * 0.006;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export class VhsPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game) {
    super({ game, name: 'VhsPipeline', fragShader: FRAG });
    this.glitch = 0;
    this.lamp = { x: .5, y: .55 };
  }

  onPreRender() {
    const cfg = GAME_CONFIG.render.vhs;
    this.set1f('uTime', this.game.loop.time / 1000);
    this.set2f('uResolution', this.renderer.width, this.renderer.height);
    this.set1f('uGlitch', this.glitch);
    this.set1f('uAmount', cfg.amount);
    this.set2f('uLamp', this.lamp.x, this.lamp.y);
  }
}

export const vhsSupported = (game) => game.renderer.type === Phaser.WEBGL && GAME_CONFIG.render.vhs.enabled;
