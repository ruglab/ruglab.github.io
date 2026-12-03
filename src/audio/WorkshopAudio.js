import { music } from './music/MusicEngine.js';
import { GAME_CONFIG } from '../core/GameConfig.js';

export const REWARD_CUES = {
  progress: { notes: [740], gap: 1.8, volume: .10, duration: .15, priority: 0 },
  sector: { notes: [784, 1175], gap: .9, volume: .13, duration: .21, priority: 0 },
  milestone: { notes: [523, 659, 784], gap: 1, volume: .18, duration: .31, priority: 1 },
  complete: { notes: [392, 523, 659, 1047], gap: .7, volume: .23, duration: .48, priority: 2 },
  level: { notes: [523, 659, 784, 1047], gap: .7, volume: .24, duration: .48, priority: 2 },
  purchase: { notes: [659, 880], gap: .45, volume: .19, duration: .25, priority: 1 },
};

export function cueAllowed({ muted, focused, hidden, running, last = -Infinity, now }, kind) {
  return Object.hasOwn(REWARD_CUES, kind) && !muted && focused && !hidden && running
    && now - last >= REWARD_CUES[kind].gap;
}

const clamp01 = value => Math.min(1, Math.max(0, value));
const SILENT_TOOL = { frequency: 500, gain: 0, body: 340, bodyGain: 0, motor: 30, motorGain: 0 };
const ATTACK = {
  hose: { frequency: 1350, gain: .40, decay: .055 },
  product: { frequency: 2250, gain: .40, decay: .047 },
  vacuum: { frequency: 680, gain: .27, decay: .065 },
};

export function toolSound(tool, material, speed = 0, concentrated = false) {
  const water = clamp01(material.water);
  const foam = clamp01(material.foam);
  const soil = clamp01(material.dirt || 0);
  const liquid = clamp01(water + material.wet * .5 + foam * .4);
  speed = clamp01(speed);

  switch (tool) {
    case 'hose':
      return {
        frequency: (concentrated ? 3950 : 3100) - water * 560, gain: .63 - water * .08,
        body: 490 + water * 390, bodyGain: .30 + water * .34, motor: 83, motorGain: .022,
      };
    case 'product':
      return {
        frequency: 2450 - foam * 340, gain: .29,
        body: 780 - liquid * 210, bodyGain: .10 + foam * .12, motor: 30, motorGain: 0,
      };
    case 'rotary':
      // Constant motor hum; the pad's slosh deepens and softens as foam builds.
      return {
        frequency: 1150 - foam * 420 - liquid * 180, gain: .10 + liquid * .16 + soil * .06,
        body: 210 + liquid * 140 - foam * 60, bodyGain: .12 + liquid * .32 + foam * .2,
        motor: 96 + speed * 6, motorGain: .13,
      };
    case 'brush':
      return {
        frequency: 1480 - liquid * 480 + speed * 330, gain: speed * (.23 - liquid * .07 + soil * .12),
        body: 335 + liquid * 210, bodyGain: speed * (.13 + liquid * .56), motor: 30, motorGain: 0,
      };
    case 'squeegee':
      return {
        frequency: 510 + liquid * 285 + speed * 125, gain: speed * liquid * .37,
        body: 210 + speed * 170, bodyGain: speed * liquid * .49, motor: 30, motorGain: 0,
      };
    case 'vacuum':
      return {
        frequency: 2030 - liquid * 270, gain: .18 + liquid * .27,
        body: 435 + liquid * 220, bodyGain: .15 + liquid * .49,
        motor: 128 - liquid * 21, motorGain: .11 + liquid * .028,
      };
    default:
      return SILENT_TOOL;
  }
}

function panFor(x, width) {
  return Number.isFinite(x) && width > 0 ? (clamp01(x / width) * 2 - 1) * .82 : 0;
}

function gainNode(ctx, output, volume = 0) {
  const gain = ctx.createGain();
  gain.gain.value = volume;
  gain.connect(output);
  return gain;
}

function filterNode(ctx, output, type, frequency, resonance) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = resonance;
  filter.connect(output);
  return filter;
}

function panNode(ctx, output, pan = 0) {
  if (!ctx.createStereoPanner) return null;
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(output);
  return node;
}

function noiseSource(ctx, warm) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const wave = buffer.getChannelData(0);
  const edge = Math.round(ctx.sampleRate * .018);
  let low = 0;
  for (let i = 0; i < wave.length; i++) {
    const grain = Math.random() * 2 - 1;
    low += (grain - low) * .11;
    wave[i] = warm ? low * 2.35 : grain * .68;
  }
  // Join the tail to the head at comparable energy, with no periodic dip in the ambience.
  for (let i = 0; i < edge; i++) {
    const tail = wave.length - edge + i;
    const angle = i / edge * Math.PI / 2;
    wave[i] = wave[tail] * Math.cos(angle) + wave[i] * Math.sin(angle);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopEnd = (wave.length - edge) / ctx.sampleRate;
  source.start();
  return source;
}

export class WorkshopAudio {
  constructor(scene) {
    this.scene = scene;
    this.muted = false;
    this.context = null;
    this.focused = !document.hidden;
    this.cueNodes = new Set();
    this.lastCues = {};
    this.lastAttack = -Infinity;
    try { this.muted = localStorage.getItem('rug-lab-muted') === 'true'; } catch { /* Optional preference. */ }
    this.unlock = () => this.start();
    this.onBlur = () => { this.focused = false; this.silence(); };
    this.onFocus = () => { this.focused = true; };
    this.onVisibility = () => { if (document.hidden) this.silence(); };
    scene.input.on('pointerdown', this.unlock);
    scene.input.keyboard.on('keydown', this.unlock);
    scene.game.events.on('blur', this.onBlur);
    scene.game.events.on('focus', this.onFocus);
    document.addEventListener('visibilitychange', this.onVisibility);
    scene.events.once('shutdown', () => this.destroy());
  }

  start() {
    if (this.muted || document.hidden) return;
    try {
      if (!this.context) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        this.context = new Audio();
        this.buildGraph(this.context);
      }
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
    } catch {
      this.destroyAudio();
    }
  }

  buildGraph(ctx) {
    this.master = gainNode(ctx, ctx.destination);
    this.toolPan = panNode(ctx, this.master);
    this.drainPan = panNode(ctx, this.master);
    const toolBus = this.toolPan || this.master;

    // Fixed graph: wide-band grit, a warm wet surface, and an attack envelope share two looping sources.
    this.noise = noiseSource(ctx, false);
    this.warmNoise = noiseSource(ctx, true);
    this.waterGain = gainNode(ctx, toolBus);
    this.filter = filterNode(ctx, this.waterGain, 'bandpass', 1450, .65);
    this.noise.connect(this.filter);
    this.bodyGain = gainNode(ctx, toolBus);
    this.bodyFilter = filterNode(ctx, this.bodyGain, 'bandpass', 520, .86);
    this.warmNoise.connect(this.bodyFilter);
    this.attackGain = gainNode(ctx, toolBus);
    this.attackFilter = filterNode(ctx, this.attackGain, 'bandpass', 1450, 1.1);
    this.noise.connect(this.attackFilter);

    this.motorGain = gainNode(ctx, toolBus);
    this.motorFilter = filterNode(ctx, this.motorGain, 'lowpass', 480, .45);
    this.motor = ctx.createOscillator();
    this.motor.type = 'triangle';
    this.motor.frequency.value = 83;
    this.motor.connect(this.motorFilter);
    this.motor.start();

    this.roomGain = gainNode(ctx, this.master);
    this.warmNoise.connect(filterNode(ctx, this.roomGain, 'bandpass', 155, .5));
    this.drainGain = gainNode(ctx, this.drainPan || this.master);
    this.drainFilter = filterNode(ctx, this.drainGain, 'bandpass', 460, 1.25);
    this.warmNoise.connect(this.drainFilter);
  }

  silence() {
    this.lastTool = null;
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    for (const node of [this.master, this.attackGain]) {
      if (!node) continue;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(0, now);
    }
    this.stopCues();
  }

  setMuted(value) {
    this.muted = value;
    try { localStorage.setItem('rug-lab-muted', String(value)); } catch { /* Playing works without storage. */ }
    music.setMuted(value);
    if (value) this.silence();
    else this.start();
  }

  stopCues() {
    for (const node of this.cueNodes) {
      try { node.stop(); } catch { /* Already ended. */ }
    }
    this.cueNodes.clear();
  }

  playCue(kind, worldX) {
    const ctx = this.context;
    const now = ctx?.currentTime || 0;
    if (!cueAllowed({ muted: this.muted, focused: this.focused, hidden: document.hidden,
      running: ctx?.state === 'running', last: this.lastCues[kind], now }, kind)) return;
    const cue = REWARD_CUES[kind];
    if (this.cueNodes.size && cue.priority <= this.cuePriority) return;
    this.stopCues();
    this.lastCues[kind] = now;
    this.cuePriority = cue.priority;
    const position = panFor(worldX, this.scene?.scale?.width) * .5;
    const panner = position ? panNode(ctx, this.master, position) : null;
    let remaining = cue.notes.length;
    cue.notes.forEach((frequency, index) => {
      const tone = ctx.createOscillator();
      const gain = gainNode(ctx, panner || this.master);
      const at = now + index * (kind === 'sector' ? .046 : .08);
      tone.type = kind === 'sector' ? 'sine' : 'triangle';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(cue.volume / (1 + index * .15), at + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, at + cue.duration);
      tone.connect(gain);
      this.cueNodes.add(tone);
      tone.onended = () => {
        tone.disconnect();
        gain.disconnect();
        this.cueNodes.delete(tone);
        if (--remaining === 0) panner?.disconnect();
      };
      tone.start(at);
      tone.stop(at + cue.duration + .01);
    });
  }

  playAttack(tool, now) {
    const attack = ATTACK[tool];
    if (!attack || now - this.lastAttack < .14) return;
    this.lastAttack = now;
    this.attackFilter.frequency.setValueAtTime(attack.frequency, now);
    const gain = this.attackGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(0, now);
    gain.linearRampToValueAtTime(attack.gain, now + .006);
    gain.setTargetAtTime(0, now + .006, attack.decay);
  }

  update(controller, material, speed, drain) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const listening = !this.muted && !document.hidden && this.focused;
    const tool = controller.activeTool;
    const active = listening && controller.down && controller.enabled && material.contact;
    const sound = toolSound(tool, material, speed, controller.nozzle === 'focus');
    const set = (param, value, time = .055) => param.setTargetAtTime(value, now, time);
    const movement = clamp01(speed);
    const flow = clamp01(drain / 16);
    const width = this.scene.scale.width;

    set(this.master.gain, listening ? GAME_CONFIG.tuning.audioMasterVolume : 0, .032);
    const pointer = controller.pointer || this.scene.input.activePointer;
    if (this.toolPan && active) set(this.toolPan.pan, panFor(pointer?.x, width), .04);
    if (this.drainPan && flow > 0) set(this.drainPan.pan, panFor(this.scene.drainPosition?.x, width) * .7, .15);

    const grit = tool === 'brush' ? .87 + Math.sin(now * (20 + movement * 16)) * .13 : 1;
    set(this.filter.frequency, sound.frequency * (1 + Math.sin(now * 2.3) * .048));
    set(this.waterGain.gain, active ? sound.gain * grit : 0, active ? .023 : .046);
    set(this.bodyFilter.frequency, sound.body * (1 + Math.sin(now * 6.6) * .082));
    set(this.bodyGain.gain, active ? sound.bodyGain : 0, active ? .035 : .065);
    set(this.motor.frequency, sound.motor * (1 + Math.sin(now * 11) * .018), .08);
    set(this.motorGain.gain, active ? sound.motorGain : 0, active ? .11 : .085);
    set(this.drainFilter.frequency, 360 + flow * 225 + Math.sin(now * 9) * flow * 85, .14);
    set(this.drainGain.gain, listening ? flow * .18 : 0, .16);
    set(this.roomGain.gain, listening && controller.enabled ? active ? .027 : .045 : 0, .2);

    if (active && this.lastTool !== tool) this.playAttack(tool, now);
    this.lastTool = active ? tool : null;
  }

  destroyAudio() {
    this.stopCues();
    this.noise?.disconnect();
    this.warmNoise?.disconnect();
    this.motor?.disconnect();
    this.context?.close().catch(() => {});
    this.context = null;
    this.lastTool = null;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.unlock);
    this.scene.input.keyboard.off('keydown', this.unlock);
    this.scene.game.events.off('blur', this.onBlur);
    this.scene.game.events.off('focus', this.onFocus);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.destroyAudio();
  }
}
