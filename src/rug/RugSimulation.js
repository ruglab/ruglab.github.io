import { GAME_CONFIG } from '../core/GameConfig.js';
import { createRugDefinition, seededRandom } from './RugDefinition.js';
import { insideRug } from './RugShape.js';
import { applyDamageMask } from './RugDamage.js';
import { arrivalContamination } from './ArrivalContamination.js';
import { createFiberField } from './FiberMaterial.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
// foamFine = foam x bubble fineness (0 coarse .. 1 fine/dense); travels with the foam it describes.
// blood = blood dissolved in free water (pink water); it travels like water.
export const MOBILE_CHANNELS = ['water', 'soap', 'foam', 'foamDirt', 'suspendedSoil', 'foamFine', 'blood'];
// Foam-borne channels move at foam mobility; the unrolled transfer below assumes this layout.
const FOAM_CHANNEL = MOBILE_CHANNELS.map((name) => name === 'foam' || name === 'foamDirt' || name === 'foamFine');

export class RugSimulation {
  constructor(width = GAME_CONFIG.gridWidth, height = GAME_CONFIG.gridHeight, definition = null) {
    this.definition = definition || { ...createRugDefinition(1), shape: 'rectangle' };
    this.width = width;
    this.height = height;
    this.length = width * height;
    this.surfaceMask = Uint8Array.from({length:this.length}, (_,i) => Number(insideRug((i % width + .5)/width,(Math.floor(i/width)+.5)/height,this.definition.shape)));
    applyDamageMask(this.surfaceMask, width, height, this.definition); // holes and tears are not surface
    this.fiber = createFiberField(definition, width, height);
    for (const name of [...MOBILE_CHANNELS, 'drySoil', 'embeddedSoil', 'wetness',
      'activity', 'agitation', 'initialSoil', 'velocityX', 'velocityY', 'protectedSoil',
      'bloodFresh', 'bloodSet', 'bloodTrace']) {
      this[name] = new Float32Array(this.length);
    }
    this.mobile = MOBILE_CHANNELS.map((name) => this[name]);
    this.scratch = this.mobile.map(() => new Float32Array(this.length));
    this.touched = new Int32Array(this.length);
    this.touchMarks = new Uint32Array(this.length);
    this.touchStamp = 0;
    this.transportMomentumX = new Float32Array(this.length);
    this.transportMomentumY = new Float32Array(this.length);
    this.edge = this.mobile.map(() => new Float32Array(this.length));
    this.runoff = Object.fromEntries(MOBILE_CHANNELS.map((name) => [name, 0]));
    this.extracted = Object.fromEntries(MOBILE_CHANNELS.map((name) => [name, 0]));
    this.removedDrySoil = 0;
    this.absorbedWater = 0;
    this.elapsed = 0;
    this.accumulator = 0;
    this.seedContamination();
    // Irregular weave: a fixed permeability map so wet fronts finger and creep unevenly
    // instead of spreading as perfect discs. Seeded per rug (reproducible).
    const pr = seededRandom((this.definition.dirtSeed ^ 0x9e3779b9) >>> 0);
    const coarse = Array.from({ length: 64 }, () => pr()), fine = Array.from({ length: 256 }, () => pr());
    const lattice = (table, size, x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const at = (a, b) => table[((a % size + size) % size) + ((b % size + size) % size) * size];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
    };
    this.permeability = new Float32Array(this.length);
    const amp = GAME_CONFIG.tuning.weaveIrregularity;
    for (let i = 0; i < this.length; i++) {
      const x = i % width, y = Math.floor(i / width);
      const n = lattice(coarse, 8, x / 14, y / 14) * .65 + lattice(fine, 16, x / 4.5, y / 4.5) * .35;
      this.permeability[i] = 1 + (n - .5) * 2 * amp;
    }
    this.splashRandom = seededRandom((this.definition.dirtSeed ^ 0x51a5) >>> 0);
    this.waterTemp = 'cold';
    this.seedBlood();
  }

  // Blood arrives as fresh (releasable) and set (aged/cooked) blood in the fibre, plus the
  // invisible trace of whoever tried to wipe it before calling us.
  seedBlood() {
    const p = this.definition.bloodProfile;
    this.initialBlood = 0;
    if (!p || !(p.amount > 0)) return;
    const W = this.width, H = this.height, r = seededRandom((this.definition.dirtSeed ^ 0xb100d) >>> 0);
    const field = new Float32Array(this.length);
    const stamp = (cx, cy, rx, ry, angle, value, wobble = .25) => {
      const reach = Math.max(rx, ry) * (1 + wobble) + 1, ca = Math.cos(angle), sa = Math.sin(angle);
      const ph = r() * 6.28, k1 = 2 + Math.floor(r() * 3), k2 = 5 + Math.floor(r() * 4);
      for (let y = Math.max(0, Math.floor(cy - reach)); y <= Math.min(H - 1, Math.ceil(cy + reach)); y++) {
        for (let x = Math.max(0, Math.floor(cx - reach)); x <= Math.min(W - 1, Math.ceil(cx + reach)); x++) {
          const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
          const a = Math.atan2(v, u), edge = 1 + wobble * (Math.sin(a * k1 + ph) * .6 + Math.sin(a * k2 - ph) * .4);
          const d = Math.hypot(u, v) / edge;
          if (d >= 1) continue;
          const i = y * W + x;
          field[i] = Math.max(field[i], value * (1 - d * d * .45));
        }
      }
    };
    const unit = Math.min(W, H), amount = p.amount;
    const cx = W * (.32 + r() * .36), cy = H * (.32 + r() * .36), R = unit * (.08 + amount * .07);
    const layout = p.layout || 'pool';
    if (layout === 'pool' || layout === 'drag' || layout === 'spatter') stamp(cx, cy, R * (layout === 'pool' ? 1.25 : .8), R * (layout === 'pool' ? 1 : .7), r() * 3, amount);
    if (layout === 'drag') {
      // Something heavy was pulled toward an edge: a tapering smear with fibre streaks.
      const ang = r() * Math.PI * 2, len = unit * (.35 + r() * .25);
      for (let t = 0; t < 1; t += .02) {
        const x = cx + Math.cos(ang) * len * t + Math.sin(t * 9) * 1.2, y = cy + Math.sin(ang) * len * t + Math.cos(t * 7) * 1.2;
        stamp(x, y, R * (.75 - t * .45), R * .35, ang, amount * (.85 - t * .55), .45);
      }
    }
    if (layout === 'spatter') {
      for (let n = 0; n < 46; n++) {
        const ang = r() * Math.PI * 2, dist = R * (1 + r() * 2.6), size = .6 + r() * 1.6;
        stamp(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, size * (1.4 + dist / R * .4), size, ang, amount * (.5 + r() * .45), .2);
      }
    }
    if (layout === 'footprints' || layout === 'handprint') {
      const ang = r() * Math.PI * 2, steps = layout === 'footprints' ? 7 : 1;
      for (let n = 0; n < steps; n++) {
        const side = n % 2 ? 1 : -1, t = n * unit * .1;
        const x = cx + Math.cos(ang) * t - Math.sin(ang) * side * unit * .035, y = cy + Math.sin(ang) * t + Math.cos(ang) * side * unit * .035;
        if (layout === 'footprints') { stamp(x, y, unit * .045, unit * .02, ang, amount * (1 - n * .1)); stamp(x - Math.cos(ang) * unit * .055, y - Math.sin(ang) * unit * .055, unit * .022, unit * .018, ang, amount * (1 - n * .1)); }
        else {
          stamp(x, y, unit * .05, unit * .045, ang, amount);
          for (let k = 0; k < 5; k++) { const fa = ang - .9 + k * .42; stamp(x + Math.cos(fa) * unit * .085, y + Math.sin(fa) * unit * .085, unit * .03, unit * .011, fa, amount * .9, .1); }
          for (let k = 0; k < 10; k++) stamp(x - Math.cos(ang) * k * 1.6, y - Math.sin(ang) * k * 1.6, unit * .04, unit * .03, ang, amount * (.6 - k * .05));
        }
      }
    }
    if (layout === 'wiped') {
      for (let n = 0; n < 9; n++) stamp(cx + (r() - .5) * R * 3, cy + (r() - .5) * R * 2, R * (1 + r()), R * .25, .3 + r() * .4, amount * (.35 + r() * .25), .5);
    }
    // Prior wipe: an invisible halo of diluted blood around everything, streaked by a rag.
    const halo = (p.priorWipe ?? 0) * R * 2.2, age = Math.max(0, Math.min(1, p.age ?? 0));
    for (let i = 0; i < this.length; i++) {
      if (!this.surfaceMask[i]) { field[i] = 0; continue; }
      const v = field[i];
      if (v > 0) { this.bloodSet[i] = v * age; this.bloodFresh[i] = v * (1 - age); this.initialBlood += v; }
    }
    if (halo > 0) {
      const ang = r() * Math.PI;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!this.surfaceMask[i]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d > R + halo) continue;
        // Rag swirls: curved, uneven arcs rather than straight stripes.
        const a = Math.atan2(y - cy, x - cx), swirl = Math.sin(d * .7 + Math.sin(a * 3 + ang) * 2.2 + Math.sin(a * 7) * .6);
        const streak = Math.max(0, swirl) * (.55 + .45 * Math.sin(a * 5 + ang * 3));
        this.bloodTrace[i] += .09 * (1 - Math.max(0, d - R) / halo) * (.25 + streak * .75) * p.priorWipe;
      }
    }
  }

  // Delivery check: visible blood and luminol traces as shares of the rug surface.
  bloodEvidence() {
    const c = GAME_CONFIG.blood;
    let active = 0, visible = 0, traces = 0, mass = 0;
    for (let i = 0; i < this.length; i++) {
      if (!this.surfaceMask[i]) continue;
      active++;
      const seen = this.bloodFresh[i] + this.bloodSet[i] + this.blood[i];
      mass += seen;
      if (seen > c.visible) visible++;
      else if (seen + this.bloodTrace[i] > c.trace) traces++;
    }
    return { visible: active ? visible / active : 0, traces: active ? traces / active : 0, mass, initial: this.initialBlood };
  }

  index(x, y) { return y * this.width + x; }

  seedContamination() {
    const random = seededRandom(this.definition.dirtSeed);
    const arrival=arrivalContamination(this.definition,this.width,this.height,this.surfaceMask);
    this.arrivalCoverage=arrival.strength;this.soilMaterial=arrival.material;
    const phase = random() * 50;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = this.index(x, y);
        if (!this.surfaceMask[i]) continue;
        const patches = Math.sin(x * 0.063 + phase + Math.sin(y * 0.11) * 2)
          * Math.cos(y * 0.091) * 0.12 + Math.sin(x * 0.25 + y * 0.15) * 0.055;
        this.drySoil[i] = clamp01((this.definition.dirtProfile?.dry ?? .72) + patches + random() * 0.025)*arrival.strength[i];
        this.embeddedSoil[i] = clamp01((this.definition.dirtProfile?.embedded ?? .54) + patches * 0.7)*arrival.strength[i];
        this.initialSoil[i] = this.drySoil[i] + this.embeddedSoil[i];
      }
    }
    // Deep stains are a protected subset of embedded soil, not extra mass.
    const stains = seededRandom(this.definition.dirtSeed ^ 0x57a19);
    for (let n = 0; n < this.definition.stainProfile.patches; n++) {
      const px = (0.08 + stains() * 0.84) * this.width, py = (0.08 + stains() * 0.84) * this.height;
      const scale = this.definition.stainProfile.size ?? 1;
      const rx = (0.035 + stains() * 0.06) * this.width * scale, ry = (0.045 + stains() * 0.075) * this.height * scale;
      for (let y = Math.max(0, Math.floor(py - ry)); y < Math.min(this.height, py + ry); y++) {
        for (let x = Math.max(0, Math.floor(px - rx)); x < Math.min(this.width, px + rx); x++) {
          const d = ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2;
          if (d >= 1) continue;
          const i = this.index(x, y);
          this.protectedSoil[i] = Math.max(this.protectedSoil[i], this.embeddedSoil[i] * Math.pow(1 - d, 0.45) * 0.95);
        }
      }
    }
  }

  // Mobile quantities may exceed one: a compressed ridge cannot lose mass to a clamp.
  beginTransport(sparse = false) {
    this.sparse = sparse;
    this.touchCount = 0;
    this.touchStamp = (this.touchStamp + 1) >>> 0;
    if (!this.touchStamp) { this.touchMarks.fill(0); this.touchStamp = 1; }
    if (!sparse) for (const field of this.scratch) field.fill(0);
  }

  touch(i) {
    if (this.touchMarks[i] === this.touchStamp) return;
    this.touchMarks[i] = this.touchStamp;
    this.touched[this.touchCount++] = i;
    const carrier=this.water[i]+this.foam[i]*.08;
    this.transportMomentumX[i]=this.velocityX[i]*carrier;
    this.transportMomentumY[i]=this.velocityY[i]*carrier;
  }

  transfer(i, tx, ty, fraction, foamMobility = 1) {
    if (fraction <= 0) return;
    const W = this.width;
    const outside = tx < 0 || ty < 0 || tx >= W || ty >= this.height || !this.surfaceMask[ty * W + tx];
    const j = outside ? -1 : ty * W + tx;
    // Stationary regions need no momentum bookkeeping in a global step.
    if(this.sparse||this.velocityX[i]||this.velocityY[i]||(!outside&&(this.velocityX[j]||this.velocityY[j]))){
      this.touch(i);if(!outside)this.touch(j);
      const carrier=(this.water[i]+this.foam[i]*.08*foamMobility)*fraction;
      const mx=this.velocityX[i]*carrier,my=this.velocityY[i]*carrier;
      this.transportMomentumX[i]-=mx;this.transportMomentumY[i]-=my;
      if(!outside){this.transportMomentumX[j]+=mx;this.transportMomentumY[j]+=my;}
    }
    const m = this.mobile, sc = this.scratch, ff = fraction * foamMobility;
    if (outside) {
      for (let k = 0; k < m.length; k++) {
        const amount = m[k][i] * (FOAM_CHANNEL[k] ? ff : fraction);
        sc[k][i] -= amount; this.edge[k][i] += amount; this.runoff[MOBILE_CHANNELS[k]] += amount; this.edgeDirty = true;
      }
      return;
    }
    // Hot path (every wet cell, up to five times per step): unrolled over the seven channels.
    let a;
    a = m[0][i] * fraction; sc[0][i] -= a; sc[0][j] += a;
    a = m[1][i] * fraction; sc[1][i] -= a; sc[1][j] += a;
    a = m[2][i] * ff; sc[2][i] -= a; sc[2][j] += a;
    a = m[3][i] * ff; sc[3][i] -= a; sc[3][j] += a;
    a = m[4][i] * fraction; sc[4][i] -= a; sc[4][j] += a;
    a = m[5][i] * ff; sc[5][i] -= a; sc[5][j] += a;
    a = m[6][i] * fraction; sc[6][i] -= a; sc[6][j] += a;
  }

  endTransport() {
    for (let k = 0; k < this.mobile.length; k++) {
      const field = this.mobile[k];
      const change = this.scratch[k];
      if (this.sparse) {
        for (let n = 0; n < this.touchCount; n++) {
          const i = this.touched[n];
          field[i] = Math.max(0, field[i] + change[i]); change[i] = 0;
        }
      } else {
        for (let i = 0; i < this.length; i++) {
          field[i] = Math.max(0, field[i] + change[i]); change[i] = 0;
        }
      }
    }
    const cap=GAME_CONFIG.tuning.maxFluidSpeed;
    for(let n=0;n<this.touchCount;n++){
      const i=this.touched[n],carrier=this.water[i]+this.foam[i]*.08;
      this.velocityX[i]=carrier>1e-7?Math.max(-cap,Math.min(cap,this.transportMomentumX[i]/carrier)):0;
      this.velocityY[i]=carrier>1e-7?Math.max(-cap,Math.min(cap,this.transportMomentumY[i]/carrier)):0;
    }
  }

  apply(tool, x, y, radius, motion = { x: 0, y: 0 }, dt = 1 / 30) {
    if (tool === 'squeegee') return this.applySqueegee(x, y, radius, motion);
    const t = this.equipmentTuning || GAME_CONFIG.tuning;
    const fiber = this.fiber;
    const absorptionShare = .55 * (fiber?.profile.absorption ?? 1);
    const distance = Math.hypot(motion.x, motion.y);
    const brushMotion = tool === 'brush' ? Math.min(3, distance / Math.max(dt, .001) / 35) : 0;
    const directionX = distance > 0.01 ? motion.x / distance : 0;
    const directionY = distance > 0.01 ? motion.y / distance : 1;
    for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(this.height - 1, Math.ceil(y + radius)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(this.width - 1, Math.ceil(x + radius)); cx++) {
        const dx = cx - x, dy = cy - y;
        const d = Math.hypot(dx, dy) / radius;
        if (d >= 1) continue;
        // Broad, firm extraction head: only the outer lip feathers away.
        const weight = tool === 'vacuum' ? clamp01((1 - d) / 0.28) : (1 - d * d) ** 2;
        const i = this.index(cx, cy);
        if (this.blocked?.[i] || !this.surfaceMask[i]) continue;
        if (tool === 'vacuum') {
          const suction = 1 - Math.exp(-t.extractionRate * weight * dt);
          for (const name of MOBILE_CHANNELS) {
            const amount = this[name][i] * suction;
            this[name][i] -= amount;
            this.extracted[name] += amount;
          }
          if (!this.blocked) {
            const along = fiber && distance > .01 ? directionX * fiber.grainX[i] + directionY * fiber.grainY[i] : 0;
            const grainGrip = fiber && distance > .01 ? 1 + fiber.profile.suctionGrain * (2 * along * along - 1) : 1;
            const extraction = t.fiberExtractionRate * (fiber?.profile.extraction ?? 1) * grainGrip;
            const absorbed = Math.max(0, this.wetness[i] - t.finalDampness)
              * (1 - Math.exp(-extraction * weight * dt));
            this.wetness[i] -= absorbed;
            this.absorbedWater -= absorbed;
            this.extracted.water += absorbed;
          } else this.wetness[i] *= 1 - suction;
        } else if (tool === 'hose') {
          this.water[i] += t.waterPerSecond * weight * dt;
          if (!this.blocked) {
            const soaked = Math.min(this.water[i], 1 - this.wetness[i], t.waterPerSecond * weight * dt * absorptionShare);
            this.water[i] -= soaked; this.wetness[i] += soaked; this.absorbedWater += soaked;
          }
          const hot = this.waterTemp === 'hot', boost = hot ? GAME_CONFIG.blood.hotSoilBoost : 1;
          const lift = Math.min(this.drySoil[i], t.hoseLiftPerSecond * weight * dt * boost);
          this.drySoil[i] -= lift;
          this.suspendedSoil[i] += lift;
          const loosened = this.releaseEmbedded(i, (0.6 + this.activity[i] * 2.4) * weight * dt * boost);
          if (this.bloodFresh[i] > 0) {
            const b = GAME_CONFIG.blood;
            if (hot) { const cooked = this.bloodFresh[i] * (1 - Math.exp(-b.hotSetRate * weight * dt)); this.bloodFresh[i] -= cooked; this.bloodSet[i] += cooked; }
            else this.releaseBlood(i, 1 - Math.exp(-b.coldRelease * weight * dt * (.5 + this.activity[i])));
          }
          this.suspendedSoil[i] += loosened;
          this.velocityX[i] += (directionX * 0.65 + dx / radius) * t.jetImpulse * weight * dt;
          this.velocityY[i] += (directionY * 0.65 + dy / radius) * t.jetImpulse * weight * dt;
          const collapse = 1 - Math.exp(-t.rinseFoamCollapse * weight * dt);
          this.suspendedSoil[i] += this.foamDirt[i] * collapse;
          this.foamDirt[i] *= 1 - collapse;
          this.foam[i] *= 1 - collapse; this.foamFine[i] *= 1 - collapse;
        } else if (tool === 'product') {
          this.soap[i] += t.shampooPerSecond * weight * dt;
          this.water[i] += t.carrierPerSecond * weight * dt;
        } else if (tool === 'brush') {
          const moisture = clamp01(this.wetness[i] * 2 + this.water[i] * 3);
          // Crosswise strokes engage more of the nap. Lubrication softens the difference.
          const along = fiber ? directionX * fiber.grainX[i] + directionY * fiber.grainY[i] : 0;
          const friction = fiber ? 1 + fiber.profile.brushFriction * (1 - 2 * along * along) * (1 - moisture * .25) : 1;
          const movement = brushMotion * friction;
          const detergent = clamp01(this.soap[i] / (0.15 + this.water[i]) * 2);
          const loosened=Math.min(this.drySoil[i],weight*dt*movement*(t.brushDryLoosen+moisture*t.brushWetLoosen));
          this.drySoil[i]-=loosened;this.suspendedSoil[i]+=loosened;
          const release = this.releaseEmbedded(i, weight * dt * movement * moisture
            * (0.04 + this.activity[i] * t.brushReleasePerSecond));
          this.suspendedSoil[i] += release;
          const aerationCapacity = Math.max(0, 1 - this.foam[i] / (1.5 + this.soap[i] * 8));
          const brushed = weight * dt * movement * moisture * detergent * t.brushFoamPerSecond * aerationCapacity;
          this.foam[i] += brushed; this.foamFine[i] += brushed * t.brushFoamFineness;
          const trapped = Math.min(this.suspendedSoil[i], release * 0.6 + weight * dt * this.foam[i] * 0.035);
          this.suspendedSoil[i] -= trapped;
          this.foamDirt[i] += trapped;
          this.agitation[i] = Math.min(1, this.agitation[i] + weight * movement * dt * 3);
          this.velocityX[i] += directionX * weight * movement * dt;
          this.velocityY[i] += directionY * weight * movement * dt;
        } else if (tool === 'rotary') {
          // The pad turns under its own motor: it works while held still, unlike the hand brush.
          const pad = clamp01((1 - d) / 0.22);
          const moisture = clamp01(this.wetness[i] * 2 + this.water[i] * 3);
          const detergent = clamp01(this.soap[i] / (0.15 + this.water[i]) * 2);
          const scrub = pad * dt * (1 + Math.min(1.5, distance / Math.max(dt, .001) / 60) * .35);
          const loosened = Math.min(this.drySoil[i], scrub * (t.rotaryDryLoosen + moisture * t.rotaryWetLoosen));
          this.drySoil[i] -= loosened; this.suspendedSoil[i] += loosened;
          const release = this.releaseEmbedded(i, scrub * moisture * (0.06 + this.activity[i] * t.rotaryRelease));
          this.suspendedSoil[i] += release;
          if (this.bloodFresh[i] > 0) this.releaseBlood(i, 1 - Math.exp(-GAME_CONFIG.blood.rotaryRelease * scrub * moisture));
          // Whipping: needs water and product; dilute or dry product makes thin, short-lived foam.
          const capacity = Math.max(0, 1 - this.foam[i] / (t.rotaryFoamCapacity + this.soap[i] * 10));
          const whipped = scrub * moisture * detergent * t.rotaryFoamPerSecond * capacity;
          this.foam[i] += whipped; this.foamFine[i] += whipped * t.rotaryFoamFineness;
          // The pad shears big bubbles into a fine, dense cream.
          this.foamFine[i] += (this.foam[i] - this.foamFine[i]) * (1 - Math.exp(-t.rotaryRefine * scrub));
          // Clean foam picks up what the pad releases and turns progressively brown.
          const trapped = Math.min(this.suspendedSoil[i], (release + loosened) * t.rotaryTrap * detergent + scrub * this.foam[i] * .05);
          this.suspendedSoil[i] -= trapped; this.foamDirt[i] += trapped;
          this.agitation[i] = Math.min(1, this.agitation[i] + pad * dt * 5);
          // Tangential swirl plus a slight outward throw.
          const tx = -dy / radius, ty = dx / radius;
          this.velocityX[i] += (tx * t.rotarySwirl + dx / radius * 2) * pad * dt;
          this.velocityY[i] += (ty * t.rotarySwirl + dy / radius * 2) * pad * dt;
        }
      }
    }
    if (tool === 'rotary') { this.applyRotaryFling(x, y, radius, dt, motion); this.splash(x, y, radius, dt, 'rotary', motion); }
    if (tool === 'hose') { this.applyJet(x, y, radius, motion, dt); this.splash(x, y, radius, dt, 'hose', motion); }
    if (tool === 'brush') this.applyBrushTransport(x,y,radius,motion);
  }

  applyBrushTransport(x,y,radius,motion){
    const distance=Math.hypot(motion.x,motion.y);if(distance<.01)return;
    const nx=motion.x/distance,ny=motion.y/distance;
    const fiber = this.fiber, bias = (fiber?.profile.anisotropy ?? 0) * .64;
    const swipe = 1 - Math.exp(-distance * GAME_CONFIG.tuning.brushTransport);
    this.beginTransport(true);
    for(let cy=Math.max(0,Math.floor(y-radius));cy<=Math.min(this.height-1,Math.ceil(y+radius));cy++){
      for(let cx=Math.max(0,Math.floor(x-radius));cx<=Math.min(this.width-1,Math.ceil(x+radius));cx++){
        const i=this.index(cx,cy),dx=cx-x,dy=cy-y,d=Math.hypot(dx,dy)/radius;
        if(d>=1||this.blocked?.[i]||!this.surfaceMask[i])continue;
        const mobility=clamp01(this.water[i]*4+this.wetness[i]*.6);
        const fraction=swipe*(1-d*d)*mobility;
        if (fraction <= 0) continue;
        const lateral=(-dx*ny+dy*nx)/radius;
        // Fibers channel the wet smear through the local grain without reversing the stroke.
        const projection = fiber ? nx * fiber.grainX[i] + ny * fiber.grainY[i] : 0;
        const smearX = fiber ? nx * (1 - bias) + 2 * bias * projection * fiber.grainX[i] : nx;
        const smearY = fiber ? ny * (1 - bias) + 2 * bias * projection * fiber.grainY[i] : ny;
        this.depositBilinear(i,cx+smearX*1.25-ny*lateral*.7,cy+smearY*1.25+nx*lateral*.7,fraction);
      }
    }
    this.endTransport();
  }

  // Splashes: droplets leave the impact (hose) or the pad rim (rotary) and land as small,
  // irregular wet/muddy specks well outside the tool. Conservative: each droplet is a share of
  // a source cell's mobile channels moved to a landing blob.
  splash(x, y, radius, dt, tool, motion) {
    const t = this.equipmentTuning || GAME_CONFIG.tuning, r = this.splashRandom;
    const rate = tool === 'hose' ? t.hoseSplashPerSecond : t.rotarySplashPerSecond;
    let count = rate * dt; const whole = Math.floor(count);
    count = whole + (r() < count - whole ? 1 : 0);
    if (!count) return;
    const travel = Math.hypot(motion.x, motion.y), mx = travel > .01 ? motion.x / travel : 0, my = travel > .01 ? motion.y / travel : 0;
    this.beginTransport(true);
    for (let n = 0; n < count; n++) {
      // Source: under the jet core, or a point on the spinning rim.
      const a0 = r() * Math.PI * 2, rs = tool === 'hose' ? radius * .35 * r() : radius * (.75 + .2 * r());
      const sx = Math.round(x + Math.cos(a0) * rs), sy = Math.round(y + Math.sin(a0) * rs);
      if (sx < 0 || sy < 0 || sx >= this.width || sy >= this.height) continue;
      const i = sy * this.width + sx;
      if (this.blocked?.[i] || !this.surfaceMask[i] || this.water[i] + this.foam[i] < .02) continue;
      // Direction: jet droplets fan out (more behind and to the sides of the stroke); the
      // rotary throws tangentially off its rim.
      let dx, dy;
      if (tool === 'rotary') { dx = -Math.sin(a0) + Math.cos(a0) * .5; dy = Math.cos(a0) + Math.sin(a0) * .5; }
      else { const a = r() * Math.PI * 2; dx = Math.cos(a) - mx * .6; dy = Math.sin(a) - my * .6; }
      const len = Math.hypot(dx, dy) || 1, reach = radius * (tool === 'hose' ? .9 + r() * 1.6 : .5 + r() * 1.1);
      const tx = sx + dx / len * reach, ty = sy + dy / len * reach;
      const share = (tool === 'hose' ? .1 : .12) * (.4 + r() * .8);
      // A droplet is a small blob: main landing plus a satellite or two.
      this.depositBilinear(i, tx, ty, share * .7);
      this.depositBilinear(i, tx + (r() - .5) * 3, ty + (r() - .5) * 3, share * .3);
    }
    this.endTransport();
  }

  // Centrifugal throw: foam and slurry under the pad move outward and pile up as a rim.
  applyRotaryFling(x, y, radius, dt, motion = { x: 0, y: 0 }) {
    const t = this.equipmentTuning || GAME_CONFIG.tuning;
    // A travelling pad also bulldozes its cream ahead (bounded so a flick cannot teleport foam).
    const travel = Math.hypot(motion.x, motion.y), push = Math.min(1.5, travel) / Math.max(1e-6, travel);
    const px = travel > .01 ? motion.x * push : 0, py = travel > .01 ? motion.y * push : 0;
    this.beginTransport(true);
    for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(this.height - 1, Math.ceil(y + radius)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(this.width - 1, Math.ceil(x + radius)); cx++) {
        const i = this.index(cx, cy);
        if (this.blocked?.[i] || !this.surfaceMask[i]) continue;
        const dx = cx - x, dy = cy - y, r = Math.hypot(dx, dy), d = r / radius;
        if (d >= 1 || r < .5) continue;
        const fraction = 1 - Math.exp(-t.rotaryFling * d * dt * 6);
        const ux = dx / r, uy = dy / r;
        // Outward and slightly along the spin, so the rim trails like a real pad.
        this.depositBilinear(i, cx + ux * 1.4 - uy * .6 + px * (1 - d), cy + uy * 1.4 + ux * .6 + py * (1 - d), fraction);
      }
    }
    this.endTransport();
  }

  applyJet(x, y, radius, motion, dt) {
    const length = Math.hypot(motion.x, motion.y) || 1;
    const nx = motion.x / length, ny = motion.y / length;
    this.beginTransport(true);
    for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(this.height - 1, Math.ceil(y + radius)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(this.width - 1, Math.ceil(x + radius)); cx++) {
        const i = this.index(cx, cy);
        if (this.blocked?.[i] || !this.surfaceMask[i]) continue;
        const d = Math.hypot(cx - x, cy - y) / radius;
        if (d >= 1) continue;
        const fraction = 1 - Math.exp(-(this.equipmentTuning || GAME_CONFIG.tuning).pressureTransport * (1 - d * d) ** 2 * dt);
        const tx = cx + nx * 3.4 + (cx - x) / radius * 1.2;
        const ty = cy + ny * 3.4 + (cy - y) / radius * 1.2;
        this.depositBilinear(i, tx, ty, fraction);
      }
    }
    this.endTransport();
  }

  applySqueegee(x, y, radius, motion) {
    const distance = Math.hypot(motion.x, motion.y);
    if (distance < 0.01) return;
    const nx = motion.x / distance, ny = motion.y / distance;
    this.beginTransport(true);
    const reach = radius + 4;
    const t = this.equipmentTuning || GAME_CONFIG.tuning;
    const fiberRelease = Math.min(1, t.squeegeeFiberRelease * (this.fiber?.profile.squeeze ?? 1));
    const pressure = 1 - Math.exp(-distance * t.squeegeePressure);
    for (let cy = Math.max(0, Math.floor(y - reach)); cy <= Math.min(this.height - 1, Math.ceil(y + reach)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - reach)); cx <= Math.min(this.width - 1, Math.ceil(x + reach)); cx++) {
        const dx = cx - x, dy = cy - y;
        const along = dx * nx + dy * ny, lateral = -dx * ny + dy * nx;
        if (Math.abs(lateral) > radius || along < -2.5 || along > 1.5) continue;
        const i = this.index(cx, cy);
        if (this.blocked?.[i] || !this.surfaceMask[i]) continue;
        const edge = clamp01((radius - Math.abs(lateral)) / 1.5);
        const fraction = pressure * edge * t.squeegeeTransfer;
        if (!this.blocked) {
          // Express absorbed excess back into surface water, retaining a damp fiber bed.
          const expressed = Math.max(0, this.wetness[i] - t.residualWetness) * fraction * fiberRelease;
          this.wetness[i] -= expressed;
          this.water[i] += expressed;
          this.absorbedWater -= expressed;
        }
        // Bilinear deposition beyond the blade avoids direction-dependent stair steps.
        const tx = x + nx * t.squeegeeDepositDistance - ny * lateral;
        const ty = y + ny * t.squeegeeDepositDistance + nx * lateral;
        this.depositBilinear(i, tx, ty, fraction);
        // Momentum belongs to the pushed ridge, not the nearly dry cells behind it.
        const rx = Math.round(tx), ry = Math.round(ty);
        if (rx >= 0 && ry >= 0 && rx < this.width && ry < this.height) {
          const j = this.index(rx, ry);
          if (!this.blocked?.[j]) {
            this.touch(j);
            const impulse=Math.min(5,distance*4)*(this.water[i]+this.foam[i]*.08)*fraction;
            this.transportMomentumX[j]+=nx*impulse;
            this.transportMomentumY[j]+=ny*impulse;
          }
        }
      }
    }
    this.endTransport();
  }

  // Fresh blood leaves the fibre into the water; a share always stays behind as trace.
  releaseBlood(i, share) {
    const moved = this.bloodFresh[i] * share, trace = moved * GAME_CONFIG.blood.traceShare;
    this.bloodFresh[i] -= moved; this.blood[i] += moved - trace; this.bloodTrace[i] += trace;
  }

  releaseEmbedded(i, dose) {
    const ordinary = Math.min(dose, Math.max(0, this.embeddedSoil[i] - this.protectedSoil[i]));
    const chemical = this.soap[i] > 0.008 ? clamp01((this.activity[i] - 0.1) / 0.5) : 0;
    const stain = Math.min(this.protectedSoil[i], Math.max(0, dose - ordinary) * chemical);
    this.protectedSoil[i] -= stain;
    this.embeddedSoil[i] -= ordinary + stain;
    return ordinary + stain;
  }

  depositBilinear(i, tx, ty, fraction) {
    const fx = Math.floor(tx), fy = Math.floor(ty), ax = tx - fx, ay = ty - fy;
    this.transfer(i, fx, fy, fraction * (1 - ax) * (1 - ay));
    this.transfer(i, fx + 1, fy, fraction * ax * (1 - ay));
    this.transfer(i, fx, fy + 1, fraction * (1 - ax) * ay);
    this.transfer(i, fx + 1, fy + 1, fraction * ax * ay);
  }

  update(seconds, maxSteps = 3, step = GAME_CONFIG.tuning.fixedStep) {
    this.accumulator += Math.min(seconds, 0.1);
    let steps = 0;
    while (this.accumulator >= step && steps < maxSteps) {
      this.step(step);
      this.accumulator -= step;
      steps++;
    }
    // A slow device runs the water a little slower instead of spiralling into catch-up frames.
    if (this.accumulator >= step) this.accumulator %= step;
    return steps;
  }

  step(dt) {
    const t = this.equipmentTuning || GAME_CONFIG.tuning;
    const fiber = this.fiber;
    const clothFlow = (fiber?.profile.flow ?? 1) * t.flowRate * dt;
    const absorptionRate = t.absorptionPerSecond * (fiber?.profile.absorption ?? 1);
    this.elapsed += dt;
    this.beginTransport();
    const water = this.water, foam = this.foam, W = this.width, expansion = t.chemicalFoamExpansion;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = y * W + x, w = water[i] + foam[i] * 0.08;
        if (w < 0.00001) continue;
        const hydration=clamp01(water[i]*3+this.wetness[i]*.5);
        const viscosity = 1 / (1 + Math.min(4, foam[i]) * t.foamViscosity / (.3+hydration) + Math.min(2, this.soap[i]) * 0.06);
        const head = water[i] + foam[i] * expansion;
        const left = x > 0 ? water[i - 1] + foam[i - 1] * expansion : 0;
        const right = x < this.width - 1 ? water[i + 1] + foam[i + 1] * expansion : 0;
        const up = y > 0 ? water[i - W] + foam[i - W] * expansion : 0;
        const down = y < this.height - 1 ? water[i + W] + foam[i + W] * expansion : 0;
        const rate = clothFlow * viscosity * this.permeability[i];
        const acrossX = fiber ? fiber.flowX[i] : 1;
        const xRate = rate * acrossX, yRate = rate * (2 - acrossX);
        const vx = this.velocityX[i], vy = this.velocityY[i];
        const l = Math.max(0, head - left + Math.max(0, -vx) * w) * xRate;
        const r = Math.max(0, head - right + Math.max(0, vx) * w) * xRate;
        const u = Math.max(0, head - up + Math.max(0, -vy) * w) * yRate;
        const d = Math.max(0, head - down + (t.floorSlope + Math.max(0, vy)) * w) * yRate;
        // A directed diagonal is only needed where a tool left two-axis momentum.
        // Still-water cells retain the cheap four-neighbor pressure solve.
        const diagonal=Math.abs(vx)>.12&&Math.abs(vy)>.12;
        const dx=vx<0?-1:1,dy=vy<0?-1:1;
        const nx=x+dx,ny=y+dy;
        const neighbor=diagonal&&nx>=0&&ny>=0&&nx<this.width&&ny<this.height
          ?water[this.index(nx,ny)]+foam[this.index(nx,ny)]*t.chemicalFoamExpansion:0;
        const diagonalGrain = diagonal && fiber ? 1 + 2 * fiber.profile.anisotropy * dx * dy * fiber.grainX[i] * fiber.grainY[i] : 1;
        const q=diagonal?Math.max(0,head-neighbor+(Math.abs(vx)+Math.abs(vy))*Math.SQRT1_2*w)*rate*.45*diagonalGrain:0;
        const total=l+r+u+d+q;
        if (total === 0) continue;
        // Flow over dirty fibers lifts grains downstream, not just directly under a tool.
        const shear=clamp01(total/Math.max(1e-8,w*dt)*.065);
        const wetFlow=clamp01(water[i]/.12)*shear;
        const lifted=Math.min(this.drySoil[i],this.drySoil[i]*t.flowErosionRate*wetFlow*dt);
        this.drySoil[i]-=lifted;
        this.suspendedSoil[i]+=lifted+this.releaseEmbedded(i,t.flowEmbeddedRate*wetFlow*dt);
        // Snapshot outflows share a bounded budget. Incoming flow waits for the next step.
        const scale = Math.min(1, w * t.maxOutflowFraction / Math.max(1e-9, total)) / w;
        const foamMobility=t.foamMobility*(.25+.75*hydration);
        this.transfer(i, x - 1, y, l * scale, foamMobility);
        this.transfer(i, x + 1, y, r * scale, foamMobility);
        this.transfer(i, x, y - 1, u * scale, foamMobility);
        this.transfer(i, x, y + 1, d * scale, foamMobility);
        if(q>0)this.transfer(i,nx,ny,q*scale,foamMobility);
      }
    }
    this.endTransport();
    const drag = Math.exp(-t.velocityDrag * dt);
    const reactionBlend = 1 - Math.exp(-dt / t.chemicalDwell);
    const coarsen = Math.exp(-t.foamCoarsenRate * dt);
    const agitationDrag = Math.exp(-dt * 0.6);
    const soap = this.soap, activity = this.activity, bl = GAME_CONFIG.blood;
    const agitation = this.agitation, velocityX = this.velocityX, velocityY = this.velocityY;
    for (let i = 0; i < this.length; i++) {
      // Dry, idle fibre (most of a rug most of the time): nothing below can change it.
      if (water[i] === 0 && soap[i] === 0 && foam[i] === 0 && this.foamDirt[i] === 0
        && activity[i] === 0 && agitation[i] === 0 && velocityX[i] === 0 && velocityY[i] === 0) continue;
      const absorption = Math.min(this.water[i], absorptionRate * (1 - this.wetness[i]) * dt);
      if (this.blood[i] > 0 && absorption > 0) {
        // Pink water soaking into fibre stains it: mostly an invisible trace, partly visible.
        const dep = this.blood[i] * Math.min(1, absorption / Math.max(1e-6, this.water[i])) * bl.soakDeposit;
        this.blood[i] -= dep; this.bloodTrace[i] += dep * bl.soakTrace; this.bloodFresh[i] += dep * (1 - bl.soakTrace);
      }
      if (activity[i] > .1) {
        // Enzyme: digests cooked blood back to releasable, and lifts traces into the water.
        if (this.bloodSet[i] > 0) { const d = this.bloodSet[i] * (1 - Math.exp(-bl.enzymeDigest * activity[i] * dt)); this.bloodSet[i] -= d; this.bloodFresh[i] += d; }
        if (this.bloodTrace[i] > 0 && water[i] > .01) { const d = this.bloodTrace[i] * (1 - Math.exp(-bl.traceDigest * activity[i] * dt)); this.bloodTrace[i] -= d; this.blood[i] += d; }
      }
      this.water[i] -= absorption;
      this.wetness[i] += absorption;
      this.absorbedWater += absorption;
      // Residual fiber water persists until extraction; waiting must not replace the vacuum.
      const concentration = clamp01(this.soap[i] / (0.12 + this.water[i]) * 2);
      const target = concentration * clamp01(this.wetness[i] * 2 + this.water[i] * 2);
      this.activity[i] += (target - this.activity[i]) * reactionBlend;
      this.reactProduct(i, dt);
      if (this.foam[i] > 1e-7) {
        // Coarse foam pops faster; fine cream lasts. Foam floating on a puddle breaks up.
        const fine = Math.min(1, this.foamFine[i] / this.foam[i]);
        const flood = Math.max(0, this.water[i] - t.foamFloodWater) * t.foamFloodCollapse;
        const collapse = 1 - Math.exp(-(t.bubbleDecay * (t.coarseFoamDecay - (t.coarseFoamDecay - 1) * fine) + flood) * dt);
        this.suspendedSoil[i] += this.foamDirt[i] * collapse;
        this.foamDirt[i] *= 1 - collapse;
        this.foam[i] *= 1 - collapse;
        this.foamFine[i] = Math.min(this.foam[i], this.foamFine[i] * (1 - collapse) * coarsen);
      } else {
        this.suspendedSoil[i] += this.foamDirt[i]; this.foamDirt[i] = 0;
        this.foam[i] = 0; this.foamFine[i] = 0;
      }
      // Decays snap to exact zero so settled cells drop back onto the fast path above.
      agitation[i] = agitation[i] > 1e-6 ? agitation[i] * agitationDrag : 0;
      activity[i] = activity[i] > 1e-6 ? activity[i] : 0;
      const vx = velocityX[i] * drag, vy = velocityY[i] * drag;
      velocityX[i] = vx > 1e-6 || vx < -1e-6 ? vx : 0;
      velocityY[i] = vy > 1e-6 || vy < -1e-6 ? vy : 0;
    }
  }

  reactProduct(i, dt) {
    const concentration = this.soap[i] / (0.1 + this.water[i]);
    const moisture = clamp01((this.water[i] * 3 + this.wetness[i] * 1.4 - .025)/.75);
    const available = clamp01((concentration - 0.045) * 2);
    const t = this.equipmentTuning || GAME_CONFIG.tuning;
    // Product alone only blooms a thin, coloured froth; volume needs mechanical whipping.
    const capacity = Math.max(0, 1 - this.foam[i] / (t.chemicalFoamBase + this.soap[i] * t.chemicalFoamPerSoap));
    const growth = t.chemicalFoamRate * available * moisture * capacity * dt;
    this.foam[i] += growth; this.foamFine[i] += growth * t.chemicalFoamFineness;
    const dirt = Math.min(this.suspendedSoil[i], growth * 0.04);
    this.suspendedSoil[i] -= dirt;
    this.foamDirt[i] += dirt;
  }

  consumeRunoffEvents() {
    if (!this.edgeDirty) return []; // nothing crossed the rim since the last call
    this.edgeDirty = false;
    const events = [];
    for (let i = 0; i < this.length; i++) {
      // Don't strand dirty residue at the edge after its carrier has already drained.
      if(this.edge[0][i]+this.edge[1][i]+this.edge[2][i]+this.edge[3][i]+this.edge[4][i]+this.edge[6][i]<=1e-7)continue;
      const event = { x: i % this.width, y: Math.floor(i / this.width) };
      for (let k = 0; k < this.edge.length; k++) {
        event[MOBILE_CHANNELS[k]] = this.edge[k][i];
        this.edge[k][i] = 0;
      }
      event.soil = event.suspendedSoil + event.foamDirt;
      events.push(event);
    }
    return events;
  }

  progress() {
    let dirt = 0, initial = 0;
    for (let i = 0; i < this.length; i++) {
      dirt += this.drySoil[i] + this.embeddedSoil[i] + this.suspendedSoil[i] + this.foamDirt[i];
      initial += this.initialSoil[i];
    }
    return clamp01(1 - dirt / initial);
  }
}
