// A cell that arrived clean is judged against a typical soil load, so a trace of
// dirty rinse water reads as a trace, not as a fully dirty cell.
export const SOIL_REFERENCE_FLOOR = 0.25;
export const soilScale = (initial) => Math.max(SOIL_REFERENCE_FLOOR, initial);
// Visible blood per cell (fibre + pink water). Washing must remove it like soil.
export const bloodSeen = (s, i) => (s.bloodFresh ? s.bloodFresh[i] + s.bloodSet[i] + s.blood[i] : 0);
const BLOOD_AS_DIRT = 0.045 / 0.035;

export function wetAppearance(wetness, water = 0) {
  return Math.min(1, Math.max(0, (wetness - 0.008) / 0.19 + water * 0.4));
}

const SECTORS = 3;
const SECTOR_READY = 0.96;

export class RestorationSectors {
  constructor(simulation) {
    const { width, height, length, surfaceMask } = simulation;
    this.indices = new Uint8Array(length);
    this.ready = new Uint32Array(SECTORS ** 2);
    this.zones = Array.from(this.ready, () => ({ count: 0, x: 0, y: 0, revealed: false }));
    this.initial = true;
    for (let i = 0; i < length; i++) {
      if (!surfaceMask[i]) continue;
      const x = i % width, y = Math.floor(i / width);
      const id = Math.floor(x * SECTORS / width) + Math.floor(y * SECTORS / height) * SECTORS;
      this.indices[i] = id;
      const zone = this.zones[id];
      zone.count++;
      zone.x += (x + .5) / width;
      zone.y += (y + .5) / height;
    }
  }

  reveal() {
    const revealed = [];
    for (const [id, zone] of this.zones.entries()) {
      if (zone.revealed || !zone.count || this.ready[id] / zone.count < SECTOR_READY) continue;
      zone.revealed = true;
      if (!this.initial) revealed.push({ x: zone.x / zone.count, y: zone.y / zone.count });
    }
    // Areas that arrived clean are already finished and play no reward.
    this.initial = false;
    return revealed;
  }
}

export function jobProgress(s, sectors) {
  let clean = 0, dry = 0, finished = 0, count = 0;
  sectors?.ready.fill(0);
  for (let i = 0; i < s.length; i++) {
    if (!s.surfaceMask[i]) continue;
    count++;
    const dirt = (s.drySoil[i] + s.embeddedSoil[i] + s.suspendedSoil[i] + s.foamDirt[i]) / soilScale(s.initialSoil[i]) + bloodSeen(s, i) * BLOOD_AS_DIRT;
    const rinsed = s.foam[i] < 0.035 && s.soap[i] < 0.025;
    const isClean = dirt < 0.075 && rinsed;
    const isDry = s.water[i] < 0.06 && s.wetness[i] < 0.055;
    clean += isClean ? 1 : Math.min(0.99, Math.max(0, 1 - dirt));
    dry += isDry ? 1 : Math.min(0.99, Math.max(0, 1 - (s.wetness[i] + s.water[i]) / 0.22));
    if (isClean && isDry) {
      finished++;
      if (sectors) sectors.ready[sectors.indices[i]]++;
    }
  }
  // Sub-cell fringe tolerance; never round a visibly unfinished job to 100%.
  const complete = count > 0 && finished / count >= 0.985;
  return { clean: complete ? 100 : Math.floor(clean / count * 100),
    dry: complete ? 100 : Math.floor(dry / count * 100),
    total: complete ? 100 : Math.min(99, Math.floor(clean / count * (70 + dry / count * 30))), complete };
}
