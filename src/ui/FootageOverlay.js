import { GAME_CONFIG } from '../core/GameConfig.js';

// The whole game is "footage": scanlines, grain, a slow rolling bar and the camera OSD sit on
// top of everything (canvas and HTML HUD alike). Pure CSS compositing, no per-frame JS except
// the clock text once per second.
// 1% mystery: every few minutes the tape tracks badly for a moment and the OSD briefly shows a
// camera that should not exist. Never a jump scare; most players will half-notice it.
const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const pad = (n) => String(n).padStart(2, '0');

function noiseTile(size = 128) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export class FootageOverlay {
  constructor() {
    this.listeners = new Set();
    this.mode = 'title';
    this.started = performance.now();
    const el = this.el = document.createElement('div');
    el.className = 'footage';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="footage-dim"></div>
      <div class="footage-grain"></div>
      <div class="footage-scan"></div>
      <div class="footage-roll"></div>
      <div class="footage-osd footage-osd-tl"><span class="osd-mode">▶ PLAY</span><span class="osd-speed">SP</span></div>
      <div class="footage-osd footage-osd-bl"><span class="osd-cam">CAM 02 · OFICINA</span></div>
      <div class="footage-osd footage-osd-br"><span class="osd-zoom" hidden></span><span class="osd-clock"></span></div>
      <div class="footage-osd footage-osd-tr" hidden><span class="osd-deadline"></span></div>`;
    el.querySelector('.footage-grain').style.backgroundImage = `url(${noiseTile()})`;
    document.body.append(el);
    this.modeText = el.querySelector('.osd-mode');
    this.cam = el.querySelector('.osd-cam');
    this.clock = el.querySelector('.osd-clock');
    this.zoomText = el.querySelector('.osd-zoom');
    this.deadlineBox = el.querySelector('.footage-osd-tr');
    this.deadlineText = el.querySelector('.osd-deadline');
    this.night = null;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.tickClock();
    this.clockTimer = setInterval(() => this.tickClock(), 1000);
    this.scheduleAnomaly();
  }

  setZoom(zoom) {
    const on = zoom > 1.02;
    this.zoomText.hidden = !on;
    if (on) this.zoomText.textContent = `ZOOM ${zoom.toFixed(1)}×`;
  }

  setMode(mode) {
    this.mode = mode;
    this.el.classList.toggle('is-work', mode === 'work');
    this.modeText.textContent = mode === 'work' ? '● REC' : '▶ PLAY';
    this.tickClock();
  }

  // Night job: the tape clock runs from 02:47 to 06:00, when the client comes back.
  setNight(info) {
    this.night = info;
    this.deadlineBox.hidden = !info;
    this.el.classList.toggle('is-night', !!info);
    if (info) {
      const left = Math.max(0, Math.round((1 - info.progress) * 193));
      const text = `CLIENTE 06:00 · ${left} MIN`;
      if (this.deadlineText.textContent !== text) this.deadlineText.textContent = text;
      this.el.classList.toggle('is-late', info.progress > .8);
    }
    this.tickClock();
  }

  onGlitch(listener) { this.listeners.add(listener); return () => this.listeners.delete(listener); }

  tickClock() {
    if (this.frozen) return;
    if (this.mode === 'title') {
      // Tape counter while "playing" the title.
      const s = Math.floor((performance.now() - this.started) / 1000);
      this.clock.textContent = `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
      return;
    }
    const d = new Date();
    if (this.night) {
      const m = 167 + Math.floor(this.night.progress * 193), s = Math.floor(d.getTime() / 1000) % 60;
      this.clock.textContent = `${pad(d.getDate())} ${MONTHS[d.getMonth()]} 1997  ${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(s)}`;
      return;
    }
    this.clock.textContent = `${pad(d.getDate())} ${MONTHS[d.getMonth()]} 1997  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  scheduleAnomaly() {
    const { anomalyMin, anomalyMax } = GAME_CONFIG.render.vhs;
    clearTimeout(this.anomalyTimer);
    this.anomalyTimer = setTimeout(() => { this.anomaly(); this.scheduleAnomaly(); }, (anomalyMin + Math.random() * (anomalyMax - anomalyMin)) * 1000);
  }

  // A short tracking failure. One time in four, the OSD flips to a camera that isn't listed.
  anomaly(force = false) {
    if (document.hidden || (this.reduced.matches && !force)) return;
    const strange = force || Math.random() < .25;
    this.el.classList.add('is-tracking');
    for (const listener of this.listeners) listener(strange);
    if (strange) {
      this.frozen = true;
      this.cam.textContent = 'CAM 04 · PORÃO';
      this.clock.textContent = '03:33:33';
    }
    setTimeout(() => {
      this.el.classList.remove('is-tracking');
      this.frozen = false;
      this.cam.textContent = 'CAM 02 · OFICINA';
      this.tickClock();
    }, strange ? 900 : 450);
  }

  destroy() { clearInterval(this.clockTimer); clearTimeout(this.anomalyTimer); this.el.remove(); }
}
