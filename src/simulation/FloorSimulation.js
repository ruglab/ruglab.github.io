import { RugSimulation, MOBILE_CHANNELS } from '../rug/RugSimulation.js';
import { GAME_CONFIG } from '../core/GameConfig.js';
import { insideRug } from '../rug/RugShape.js';

export class FloorSimulation extends RugSimulation {
  constructor(width = 160, height = 90) {
    super(width, height);
    this.drySoil.fill(0);
    this.embeddedSoil.fill(0);
    this.protectedSoil.fill(0);
    this.initialSoil.fill(0);
    this.blocked = new Uint8Array(this.length);
    this.distance = new Int32Array(this.length);
    this.distance.fill(100000);
    this.drained = Object.fromEntries(MOBILE_CHANNELS.map((name) => [name, 0]));
    this.drainFlow = 0;
    this.drainX = width - 12;
    this.drainY = height - 12;
    this.drainRadius = 2;
    this.neighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    this.rates = new Float64Array(4);
  }

  configure(screenWidth, screenHeight, rug, drain, shape = 'rectangle', obstacles = []) {
    this.rugShape = shape;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    this.rug = rug;
    this.drainX = drain.x / screenWidth * this.width;
    this.drainY = drain.y / screenHeight * this.height;
    this.drainRadius = Math.max(1.2, 22 / screenWidth * this.width);
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      const px = (x + 0.5) / this.width * screenWidth;
      const py = (y + 0.5) / this.height * screenHeight;
      this.blocked[this.index(x, y)] = Number(
        insideRug((px-rug.x)/rug.width,(py-rug.y)/rug.height,shape)
        || py < 86 || py > screenHeight - 80
        || obstacles.some(o => px>=o.x && px<=o.x+o.width && py>=o.y && py<=o.y+o.height));
    }
    this.buildDrainGradient();
  }

  buildDrainGradient() {
    // Shortest routes around the rug make gravity guide water along the floor.
    this.distance.fill(100000);
    const queue = new Int32Array(this.length);
    const start = this.index(Math.floor(this.drainX), Math.floor(this.drainY));
    this.blocked[start] = 0;
    this.distance[start] = 0;
    let head = 0, tail = 1;
    queue[0] = start;
    while (head < tail) {
      const i = queue[head++], x = i % this.width, y = Math.floor(i / this.width);
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= this.width || ny >= this.height) continue;
        const j = this.index(nx, ny);
        if (this.blocked[j] || this.distance[j] !== 100000) continue;
        this.distance[j] = this.distance[i] + 1;
        queue[tail++] = j;
      }
    }
  }

  transfer(i, tx, ty, fraction, foamMobility = 1) {
    // Room walls and rug are obstacles; the drain is the only fluid sink.
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height
      || this.blocked[i] || this.blocked[this.index(tx, ty)]) return;
    super.transfer(i, tx, ty, fraction, foamMobility);
  }

  receiveRugRunoff(event, rugSim) {
    const b = this.rug;
    let px = b.x + event.x / (rugSim.width - 1) * b.width;
    let py = b.y + event.y / (rugSim.height - 1) * b.height;
    const margin = this.screenWidth / this.width * 1.6;
    const distances = [event.x, rugSim.width - 1 - event.x, event.y, rugSim.height - 1 - event.y];
    const side = distances.indexOf(Math.min(...distances));
    if (!['round','oval','octagon'].includes(this.rugShape)) {
      if (side === 0) px = b.x - margin;
      if (side === 1) px = b.right + margin;
      if (side === 2) py = b.y - margin;
      if (side === 3) py = b.bottom + margin;
    }
    const x = Math.max(0, Math.min(this.width - 1, Math.floor(px / this.screenWidth * this.width)));
    const y = Math.max(0, Math.min(this.height - 1, Math.floor(py / this.screenHeight * this.height)));
    const i = this.nearestOpen(x, y);
    for (const name of MOBILE_CHANNELS) this[name][i] += event[name] || 0;
  }

  nearestOpen(x, y) {
    for (let r = 0; r < Math.max(this.width, this.height); r++) {
      for (let dy = -r; dy <= r; dy++) for (const dx of [-r, r]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.width && ny < this.height && !this.blocked[this.index(nx, ny)]) return this.index(nx, ny);
      }
      for (let dx = -r; dx <= r; dx++) for (const dy of [-r, r]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.width && ny < this.height && !this.blocked[this.index(nx, ny)]) return this.index(nx, ny);
      }
    }
    return this.index(Math.floor(this.drainX), Math.floor(this.drainY));
  }

  applyFromRugCoordinates(tool, point, radius, motion, dt, rugSim) {
    const b = this.rug;
    const ratio = b.width / rugSim.width / this.screenWidth * this.width;
    const x = (b.x + point.x / rugSim.width * b.width) / this.screenWidth * this.width;
    const y = (b.y + point.y / rugSim.height * b.height) / this.screenHeight * this.height;
    super.apply(tool, x, y, Math.max(1.5, radius * ratio),
      { x: motion.x * ratio, y: motion.y * ratio }, dt);
  }

  step(dt) {
    this.elapsed += dt;
    const t = GAME_CONFIG.tuning;
    this.beginTransport();
    const neighbors = this.neighbors;
    const rates = this.rates;
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      const i = this.index(x, y);
      if (this.blocked[i]) continue;
      const carrier = this.water[i] + this.foam[i] * 0.08;
      if (carrier < 1e-7) continue;
      const level = this.water[i] + this.foam[i] * t.chemicalFoamExpansion;
      let total = 0;
      const viscosity=1+Math.min(4,this.foam[i])*t.floorFoamViscosity;
      for (let n = 0; n < neighbors.length; n++) {
        const [dx, dy] = neighbors[n], nx = x + dx, ny = y + dy;
        rates[n] = 0;
        if (nx < 0 || ny < 0 || nx >= this.width || ny >= this.height) continue;
        const j = this.index(nx, ny);
        if (this.blocked[j]) continue;
        const slope = Math.max(0, this.distance[i] - this.distance[j]) * t.floorGravity * carrier;
        const impulse = Math.max(0, this.velocityX[i] * dx + this.velocityY[i] * dy) * carrier;
        rates[n] = Math.max(0, level - this.water[j] - this.foam[j] * t.chemicalFoamExpansion + slope + impulse)
          * t.floorFlowRate * dt / viscosity;
        total += rates[n];
      }
      const vx=this.velocityX[i],vy=this.velocityY[i];
      const diagonal=Math.abs(vx)>.12&&Math.abs(vy)>.12;
      const dx=vx<0?-1:1,dy=vy<0?-1:1,nx=x+dx,ny=y+dy;
      let q=0;
      if(diagonal&&nx>=0&&ny>=0&&nx<this.width&&ny<this.height){
        const j=this.index(nx,ny);
        if(!this.blocked[j]){
          const slope=Math.max(0,this.distance[i]-this.distance[j])*t.floorGravity*carrier*Math.SQRT1_2;
          const impulse=(Math.abs(vx)+Math.abs(vy))*Math.SQRT1_2*carrier;
          q=Math.max(0,level-this.water[j]-this.foam[j]*t.chemicalFoamExpansion+slope+impulse)
            *t.floorFlowRate*dt*.45/viscosity;
          total+=q;
        }
      }
      const scale = Math.min(1, carrier * 0.45 / Math.max(1e-9, total)) / carrier;
      for (let n = 0; n < neighbors.length; n++) this.transfer(i, x + neighbors[n][0], y + neighbors[n][1], rates[n] * scale, t.foamMobility);
      if(q>0)this.transfer(i,nx,ny,q*scale,t.foamMobility);
    }
    this.endTransport();
    let drainedNow = 0;
    const drag = Math.exp(-2.2 * dt);
    const collapse = 1 - Math.exp(-t.bubbleDecay * dt);
    const fraction = 1 - Math.exp(-t.floorDrainRate * dt);
    const drainRadiusSquared = this.drainRadius * this.drainRadius;
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      const i = this.index(x, y);
      if (this.blocked[i]) continue;
      this.velocityX[i] *= drag; this.velocityY[i] *= drag;
      this.wetness[i] = Math.min(1, this.wetness[i] + this.water[i] * dt * 0.2);
      this.activity[i] = Math.min(1, this.soap[i] / (0.1 + this.water[i]));
      this.reactProduct(i, dt);
      this.suspendedSoil[i] += this.foamDirt[i] * collapse;
      this.foamDirt[i] *= 1 - collapse; this.foam[i] *= 1 - collapse;
      if ((x - this.drainX) ** 2 + (y - this.drainY) ** 2 > drainRadiusSquared) continue;
      for (const name of MOBILE_CHANNELS) {
        const amount = this[name][i] * fraction;
        this[name][i] -= amount; this.drained[name] += amount;
        if (name === 'water') drainedNow += amount;
      }
    }
    this.drainFlow += (drainedNow / dt - this.drainFlow) * Math.min(1, dt * 4);
  }
}
