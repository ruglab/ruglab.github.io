export const GAME_CONFIG = Object.freeze({
  rugAspect: 1.58,
  gridWidth: 190,
  gridHeight: 120,
  // Workshop camera: zoom 1 = the whole room; wheel step per pixel of wheel delta.
  view: { maxZoom: 2, wheelStep: .0016 },
  // Faster, more fluid pass (playtests 2026-12-04: cleaning felt slow): tools ~55% wider than v1.
  toolRadius: {
    vacuum: 23,
    hose: 22,
    product: 20,
    brush: 20,
    squeegee: 28,
    rotary: 29,
  },
  // Rendering quality: 'alta' uses the WebGL material shader, 'leve' the 2D canvas path.
  render: {
    quality: (typeof location !== 'undefined' && new URLSearchParams(location.search).get('quality')) || 'alta',
    bubbleScale: 1,
    napStrength: 0.03,
    // Found-footage camera pass (?vhs=0 turns it off). Anomaly = rare tracking glitch, seconds.
    vhs: {
      enabled: typeof location === 'undefined' || new URLSearchParams(location.search).get('vhs') !== '0',
      amount: 1,
      anomalyMin: 70,
      anomalyMax: 170,
    },
  },
  // Read-only player guidance (difficulty hint and last-area finder).
  // Score (src/audio/music). Volume is the music bus; tools duck it while they run.
  music: { volume: 0.34, duckAmount: 0.3, lookahead: 0.3, workBpm: 66, workBpmTension: 8 },
  // Pile lie per tool (NapField): comb = how fast it aligns, order = how coherent the lie ends up,
  // raise = how tangled/raised it becomes. Squeegee combs hardest; the rotary raises and swirls.
  // Blood: fresh blood in fibres is released by COLD water and wet scrubbing; HOT water cooks it
  // into set blood that only enzyme (product activity) digests back. Every release leaves an
  // invisible trace (luminol). Bloody water that soaks into clean fibre stains it again.
  blood: {
    coldRelease: 0.75,      // per second under the jet core
    rotaryRelease: 1.1,     // wet pad scrubbing, per second
    hotSetRate: 1.8,        // fresh -> set under hot water, per second
    hotSoilBoost: 1.35,     // hot water lifts ordinary soil faster
    enzymeDigest: 0.32,     // set -> fresh, per second x activity
    traceShare: 0.1,        // fraction of every release left behind as trace
    traceDigest: 0.55,      // trace -> suspended, per second x activity (needs wet product)
    soakDeposit: 0.35,      // share of suspended blood carried into fibre by absorption
    soakTrace: 0.6,         // of that deposit, the part that becomes trace (rest visible)
    visible: 0.035,         // per cell: counts as visible blood (checklist, client)
    trace: 0.02,            // per cell: glows under luminol
    luminolHold: 2.6,       // seconds the client shines the lamp at delivery
  },
  nap: {
    squeegee: { comb: 14, order: 1, raise: 0, raiseRate: 9 },
    vacuum: { comb: 7, order: .85, raise: .05, raiseRate: 4 },
    rotary: { comb: 5, order: .7, raise: .85, raiseRate: 3.5 },
    hose: { comb: 1.2, order: .4, raise: .35, raiseRate: .8 },
  },
  guidance: {
    struggleSeconds: 2.2,
    hintSeconds: 7,
    finderShare: 0.1,
    finderIdleSeconds: 0.35,
    // Below this remaining share, every leftover patch gets a pulsing marker.
    residueShare: 0.5,
    // Below this remaining share, a patch that disappears under the tool pops (ring + bell).
    celebrateShare: 0.7,
    minMarkPx: 30,
  },
  hoseNozzle: {
    open: 1,
    focus: 0.72,
  },
  fibers: {
    // Relative to the original woven surface; each material keeps every tool viable.
    flat: { absorption: .72, squeeze: 1.1, extraction: 1.23, flow: 1.12, anisotropy: .29, brushFriction: .16, suctionGrain: .12, curvature: .12 },
    loop: { absorption: 1, squeeze: .92, extraction: 1, flow: 1, anisotropy: .23, brushFriction: .26, suctionGrain: .16, curvature: .22 },
    pile: { absorption: 1.33, squeeze: .7, extraction: .76, flow: .86, anisotropy: .35, brushFriction: .35, suctionGrain: .23, curvature: .29 },
  },
  tuning: {
    fixedStep: 1 / 30,
    waterPerSecond: 8,
    shampooPerSecond: 1,
    carrierPerSecond: 0.5,
    absorptionPerSecond: 0.11,
    flowRate: 8.5,
    floorSlope: 0.10,
    velocityDrag: 2.4,
    jetImpulse: 32,
    pressureTransport: 38,
    flowErosionRate: 3.8,
    flowEmbeddedRate: 0.42,
    maxFluidSpeed: 18,
    brushTransport: 0.26,
    brushDryLoosen: 0.2,
    brushWetLoosen: 2.3,
    chemicalFoamRate: 0.55,
    // Irregular weave permeability (+-) and splash droplets per second (hose jet, rotary rim).
    weaveIrregularity: 0.35,
    hoseSplashPerSecond: 26,
    rotarySplashPerSecond: 18,
    // Foam model: product alone = thin coloured froth; rotary whips fine dense cream; brush coarse bubbles.
    chemicalFoamBase: 0.03,
    chemicalFoamPerSoap: 0.55,
    chemicalFoamFineness: 0.2,
    brushFoamFineness: 0.3,
    rotaryFoamFineness: 0.92,
    rotaryRefine: 2.2,
    foamCoarsenRate: 0.05,
    coarseFoamDecay: 2.2,
    foamFloodWater: 0.35,
    foamFloodCollapse: 0.25,
    chemicalFoamExpansion: 0.18,
    floorFlowRate: 12,
    floorDrainRate: 14,
    floorGravity: 1.3,
    chemicalDwell: 0.45,
    bubbleDecay: 0.035,
    dryRemovalPerSecond: 3.8,
    hoseLiftPerSecond: 12,
    rinseFoamCollapse: 9,
    brushReleasePerSecond: 5,
    brushFoamPerSecond: 2.4,
    // Rotary shampoo machine: motor spins even when held still; whips product into heavy foam,
    // releases impregnated soil once the product is active, flings slurry to a foam rim.
    rotaryDryLoosen: 0.35,
    rotaryWetLoosen: 3.2,
    rotaryRelease: 7.6,
    rotaryFoamPerSecond: 7.5,
    rotaryFoamCapacity: 2.6,
    rotaryTrap: 0.75,
    rotarySwirl: 9,
    rotaryFling: 0.9,
    squeegeePressure: 3.2,
    squeegeeTransfer: 0.99,
    squeegeeDepositDistance: 3.8,
    residualWetness: 0.22,
    squeegeeFiberRelease: 0.9,
    maxOutflowFraction: 0.45,
    foamMobility: 0.92,
    foamViscosity: 0.12,
    floorFoamViscosity: 0.08,
    rugDetailBudget: 950,
    floorDetailBudget: 600,
    contactParticleBudget: 160,
    audioMasterVolume: 0.22,
    renderIntervalMs: 1000 / 30,
    extractionRate: 110,
    fiberExtractionRate: 82,
    finalDampness: 0.005,
  },
});
