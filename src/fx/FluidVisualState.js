// Visual interpolation only. Physics and its conservation ledger remain untouched.
export class FluidVisualState {
  constructor(simulation, { spatial = false } = {}) {
    this.source = simulation;
    this.width = simulation.width; this.height = simulation.height; this.length = simulation.length;
    this.channels = ['water', 'wetness', 'soap', 'foam', 'foamDirt', 'suspendedSoil', 'agitation', 'foamFine', 'blood'];
    for (const name of this.channels) this[name] = new Float32Array(simulation[name]);
    this.elapsed = simulation.elapsed;
    // Floor cells cover more screen pixels: reconstruct a continuous film instead
    // of exposing alternating transport cells. This never feeds back into physics.
    if (spatial) {
      this.neighbors = new Int32Array(this.length * 4);
      for (let i = 0; i < this.length; i++) {
        const x = i % this.width, y = Math.floor(i / this.width);
        const neighbors = [x ? i - 1 : i, x < this.width - 1 ? i + 1 : i,
          y ? i - this.width : i, y < this.height - 1 ? i + this.width : i];
        for (let n = 0; n < 4; n++) this.neighbors[i * 4 + n] = simulation.blocked?.[neighbors[n]] ? i : neighbors[n];
      }
    }
  }
  update(seconds) {
    const blend = 1 - Math.exp(-Math.min(0.1, seconds) * 22);
    for (const name of this.channels) {
      const from = this.source[name], to = this[name];
      for (let i = 0; i < this.length; i++) {
        let target = from[i];
        if (this.neighbors) {
          const j = i * 4, n = this.neighbors;
          target = this.source.blocked?.[i] ? 0
            : target * .5 + (from[n[j]] + from[n[j + 1]] + from[n[j + 2]] + from[n[j + 3]]) * .125;
        }
        to[i] += (target - to[i]) * blend;
      }
    }
    this.elapsed = this.source.elapsed;
    this.blocked = this.source.blocked;
  }
  index(x, y) { return y * this.width + x; }
}
