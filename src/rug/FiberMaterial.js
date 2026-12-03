import { GAME_CONFIG } from '../core/GameConfig.js';
import { seededRandom } from './RugDefinition.js';

const MATERIAL_LABELS = { flat: 'Trama plana', loop: 'Laço baixo', pile: 'Pelo alto' };
const KINDS = ['flat', 'loop', 'pile'];

// The undirected grain angle is in radians clockwise from +X in canvas/grid space.
export function fiberProfile(job) {
  if (!(job?.patternVersion >= 4)) return null;
  const tier = job.designTier ?? 1;
  const random = seededRandom(job.seed ^ Math.imul(tier, 0x9e3779b1) ^ 0x5a91cd27);
  const kind = KINDS[Math.floor(random() * KINDS.length)];
  const angle = (random() < .5 ? 0 : Math.PI / 2) + (random() - .5) * .34;
  return { kind, label: MATERIAL_LABELS[kind], angle, phase: random() * Math.PI * 2, ...GAME_CONFIG.fibers[kind] };
}

// Use normalized piece coordinates so cloth and physics can share the same local grain.
export function fiberAngleAt(profile, u, v) {
  const bend = .58 * Math.sin(u * Math.PI * 2 + profile.phase)
    + .27 * Math.sin(v * Math.PI * 2 - profile.phase)
    + .15 * Math.sin((u + v) * Math.PI * 3 + profile.phase);
  return profile.angle + profile.curvature * bend;
}

export function createFiberField(job, width, height) {
  const profile = fiberProfile(job);
  if (!profile) return null;
  const grainX = new Float32Array(width * height);
  const grainY = new Float32Array(grainX.length);
  const flowX = new Float32Array(grainX.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const angle = fiberAngleAt(profile, (x + .5) / width, (y + .5) / height);
      const gx = Math.cos(angle);
      grainX[i] = gx;
      grainY[i] = Math.sin(angle);
      flowX[i] = 1 + profile.anisotropy * (2 * gx * gx - 1);
    }
  }
  return { profile, grainX, grainY, flowX };
}
