import { paintPattern } from '../rug/PatternPainter.js';
import { finishTextile } from '../rug/TextileSurface.js';
import { music } from '../audio/music/MusicEngine.js';
import { tapeSfx } from '../audio/TapeSfx.js';
import { createCareerRugDefinition, seededRandom } from '../rug/RugDefinition.js';
import { CAREER_KEY } from '../career/CareerProgression.js';
import { debtStatus } from '../campaign/Campaign.js';
import { loadArt } from '../fx/VhsArt.js';
import '../styles-vhs-art.css';

// App shell: diegetic title (dirty rug under a lamp, a squeegee opens the clean stripe),
// permanent fullscreen, and a foam wipe into the workshop. See docs/VISUAL_IDENTITY.md §8.
const INTRO_SEEN = 'rug-lab-intro-seen';
const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  || matchMedia('(display-mode: fullscreen)').matches;

// Must run first inside the gesture handler: no await before requestFullscreen.
export function enterFullscreen() {
  if (isFullscreen()) return Promise.resolve(true);
  const el = document.documentElement;
  try {
    const request = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
    return Promise.resolve(request).then(() => {
      screen.orientation?.lock?.('landscape').catch(() => {});
      return true;
    }, () => false);
  } catch { return Promise.resolve(false); }
}

// Browsers only allow fullscreen inside a user gesture: re-enter on the next touch/click/key.
export function keepFullscreen() {
  const regain = () => { if (!isFullscreen()) enterFullscreen(); };
  window.addEventListener('pointerdown', regain, { capture: true });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' && event.key !== 'F11') regain();
  }, { capture: true });
  window.addEventListener('contextmenu', (event) => event.preventDefault());
  const sync = () => document.body.classList.toggle('is-fullscreen', isFullscreen());
  document.addEventListener('fullscreenchange', sync);
  sync();
}

function storage(key, value) {
  try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch { return null; }
  return null;
}

// The title rug uses the game's own procedural painter, then a baked crust layer on a copy.
function paintTitleRug(clean, dirty) {
  const w = clean.width, h = clean.height;
  const job = createCareerRugDefinition(0x7ab1e5, 2);
  const cleanCtx = clean.getContext('2d', { willReadFrequently: true });
  paintPattern(cleanCtx, w, h, job);
  finishTextile(cleanCtx, w, h, job.seed, job);
  const ctx = dirty.getContext('2d');
  ctx.drawImage(clean, 0, 0);
  ctx.fillStyle = 'rgba(84,63,42,.9)'; ctx.fillRect(0, 0, w, h);
  const random = seededRandom(91);
  for (let n = 0; n < 14; n++) { // soft blotches and a coffee ring or two
    const x = random() * w, y = random() * h, r = 40 + random() * 110;
    const g = ctx.createRadialGradient(x, y, r * .1, x, y, r);
    const ring = n < 2;
    g.addColorStop(0, ring ? 'rgba(52,32,18,0)' : `rgba(48,32,20,${.28 + random() * .22})`);
    g.addColorStop(ring ? .82 : .6, ring ? 'rgba(52,32,18,.12)' : 'rgba(48,32,20,.14)');
    g.addColorStop(ring ? .92 : 1, ring ? 'rgba(46,28,14,.5)' : 'rgba(48,32,20,0)');
    if (ring) g.addColorStop(1, 'rgba(46,28,14,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let n = 0; n < 1800; n++) { // matted fibers: short strokes, mostly along the pile
    const x = random() * w, y = random() * h, len = 2 + random() * 6, a = Math.PI / 2 + (random() - .5) * .9;
    const tone = 60 + random() * 90;
    ctx.strokeStyle = `rgba(${tone + 34},${tone + 18},${tone},${.18 + random() * .3})`;
    ctx.lineWidth = .6 + random() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  const grain = ctx.getImageData(0, 0, w, h), d = grain.data; // fine sand grain
  for (let i = 0; i < d.length; i += 4) { const k = (random() - .5) * 26; d[i] += k; d[i + 1] += k * .9; d[i + 2] += k * .75; }
  ctx.putImageData(grain, 0, 0);
}

export function showTitleScreen() {
  const params = new URLSearchParams(location.search);
  const visitPreview = params.get('art-door');
  if (visitPreview && params.has('case') && params.has('play')) {
    window.addEventListener('ruglab:ready', () => {
      import('./DoorArtPreview.js').then(({ showDoorArtPreview }) => {
        showDoorArtPreview(visitPreview, window.__RUG_LAB__?.scene.getScene('Workshop')?.job);
      });
    }, { once: true });
  }
  const quick = storage(INTRO_SEEN) === '1';
  let career = null;
  try { career = JSON.parse(storage(CAREER_KEY) || 'null'); } catch { /* fresh profile */ }
  const returning = (career?.jobs || 0) > 0;
  const screenEl = document.createElement('section');
  screenEl.className = 'title-screen is-idle' + (quick ? ' is-quick' : '');
  screenEl.setAttribute('aria-label', 'RUG LAB');
  screenEl.innerHTML = `
    <div class="title-lamp" aria-hidden="true"></div>
    <div class="title-stage" aria-hidden="true">
      <div class="title-rug">
        <canvas class="title-rug-dirty" width="720" height="460"></canvas>
        <canvas class="title-rug-clean" width="720" height="460"></canvas>
        <div class="title-blade"><i></i></div>
      </div>
    </div>
    <div class="title-dust" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
    <header class="title-head">
      <p class="title-kicker">Oficina de restauração</p>
      <h1 class="title-logo"><span>RUG</span><span>LAB</span></h1>
    </header>
    <footer class="title-foot">
      <p class="title-tagline">Lave. Esfregue. Seque. Revele.</p>
      <button class="title-play" type="button" disabled>Carregando…</button>
      <p class="title-hint">${returning ? 'Sua oficina está esperando' : 'Mouse ou toque · Tela cheia'}</p>
    </footer>
    <nav class="title-tapes" aria-label="Menu">
      <button type="button" class="title-tape-item" data-tape="new"><span>Nova fita</span><small>recomeçar a campanha</small></button>
      <button type="button" class="title-tape-item" data-tape="sound"><span></span><small>música e efeitos</small></button>
      <button type="button" class="title-tape-item" data-tape="vhs"><span></span><small>filtro de câmera</small></button>
    </nav>
    <aside class="title-slip" aria-label="Situação da oficina"></aside>
    <div class="title-wipe" aria-hidden="true">${'<i></i>'.repeat(18)}</div>
    <div class="title-tape" aria-hidden="true"><i></i><span>PLAY ▶</span></div>
    <button class="title-insert" type="button"><span class="title-insert-slot" aria-hidden="true"></span><b>INSIRA A FITA</b><small>clique ou pressione qualquer tecla</small></button>`;
  document.body.append(screenEl);
  loadArt('title').then((image) => {
    if (image && screenEl.isConnected) {
      screenEl.style.setProperty('--vhs-title-art', `url("${image.src}")`);
      screenEl.classList.add('has-vhs-art');
    }
  });
  paintTitleRug(screenEl.querySelector('.title-rug-clean'), screenEl.querySelector('.title-rug-dirty'));
  setupTitleTapes(screenEl, career, returning);
  screenEl.querySelectorAll('.title-dust i').forEach((dot, n) => {
    const r = seededRandom(n + 3);
    dot.style.cssText = `left:${30 + r() * 40}%;top:${10 + r() * 60}%;animation-delay:${-r() * 6}s;animation-duration:${5 + r() * 5}s;--size:${2 + r() * 3}px`;
  });
  screenEl.querySelectorAll('.title-wipe i').forEach((bubble, n) => {
    const r = seededRandom(n + 40);
    bubble.style.cssText = `left:${r() * 100}%;top:${r() * 100}%;--size:${30 + r() * 40}vmax;animation-delay:${r() * .25}s`;
  });

  // Snow for the tape boot reuses the footage grain tile when present.
  const grain = document.querySelector('.footage-grain')?.style.backgroundImage;
  if (grain) screenEl.querySelector('.title-tape i').style.backgroundImage = grain;
  // 1%: now and then, for a few frames, the tagline says something else.
  const tagline = screenEl.querySelector('.title-tagline');
  const ghost = setInterval(() => {
    if (!tagline.isConnected) { clearInterval(ghost); return; }
    if (screenEl.classList.contains('is-idle') || Math.random() > .12 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const original = tagline.textContent;
    tagline.innerHTML = 'Lave. Esfregue. Seque. <span class="ghost">Esqueça.</span>';
    window.__RUG_FOOTAGE__?.anomaly?.();
    setTimeout(() => { tagline.textContent = original; }, 140);
  }, 4000);
  const play = screenEl.querySelector('.title-play');
  let resolveStart, ready = false;
  const started = new Promise((resolve) => { resolveStart = resolve; });
  // ?play skips the title (automation / quick dev reloads).
  if (new URLSearchParams(location.search).has('play')) { screenEl.remove(); resolveStart(); return { ready() {}, failed() {}, started }; }

  const revealMs = quick ? 1200 : 3800;
  const reveal = () => screenEl.classList.add('is-revealed');
  let timer = 0;
  // Audio needs a gesture: the intro waits on a black screen until the tape goes in.
  const insert = () => {
    if (!screenEl.classList.contains('is-idle')) return;
    music.unlock();
    screenEl.classList.remove('is-idle');
    tapeSfx.insert();
    setTimeout(() => tapeSfx.snow(.85), 1050);
    setTimeout(() => music.play('title'), 1900);
    timer = setTimeout(reveal, revealMs + 1900);
    removeEventListener('keydown', insertKey);
  };
  const insertKey = (event) => { if (!event.repeat) { event.preventDefault(); event.tapeInsert = true; insert(); } };
  addEventListener('keydown', insertKey);
  screenEl.querySelector('.title-insert').onclick = insert;
  play.addEventListener('pointerenter', () => tapeSfx.hover());
  // A tap during the reveal completes it; it never starts the game by accident.
  screenEl.addEventListener('pointerdown', (event) => {
    if (!screenEl.classList.contains('is-idle') && !screenEl.classList.contains('is-revealed') && !event.target.closest('.title-play:not(:disabled)')) { clearTimeout(timer); reveal(); }
  });
  const go = () => {
    if (!ready || screenEl.classList.contains('is-leaving')) return;
    enterFullscreen(); // first, synchronously, inside the gesture
    tapeSfx.press();
    storage(INTRO_SEEN, '1');
    reveal();
    screenEl.classList.add('is-leaving');
    resolveStart();
    setTimeout(() => screenEl.remove(), 1100);
  };
  play.onclick = go;
  window.addEventListener('keydown', function onKey(event) {
    if (!document.body.contains(screenEl)) { window.removeEventListener('keydown', onKey); return; }
    if (event.tapeInsert || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    if (!screenEl.classList.contains('is-revealed')) { clearTimeout(timer); reveal(); } else go();
  });
  return {
    ready() { ready = true; play.disabled = false; play.textContent = returning ? 'CONTINUAR' : 'JOGAR'; play.focus({ preventScroll: true }); },
    failed(message) { play.textContent = message; },
    started,
  };
}

// Title menu: VHS cassettes on the counter, each with a handwritten label, plus a slip of paper
// with where the campaign stands (day, Benny's next installment, endings already seen).
function setupTitleTapes(screenEl, career, returning) {
  const money = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
  const slip = screenEl.querySelector('.title-slip');
  const campaign = career?.campaign;
  const lines = [];
  if (returning && campaign) {
    lines.push(`Dia ${campaign.day || 1} · ${campaign.shift === 'night' ? 'noite' : 'dia'}`);
    const next = debtStatus(campaign);
    lines.push(next ? `Benny: ${money(next.amount)} até o dia ${next.due}` : 'Dívida quitada');
    lines.push(`Caixa: ${money(career.money || 0)}`);
  } else lines.push('Seu tio deixou a oficina.', 'E uma dívida com o Benny:', 'R$ 3.600 em 3 parcelas.');
  if (career?.endings?.length) lines.push('Finais: ' + career.endings.length + ' de 5');
  slip.replaceChildren(...lines.map((text) => { const p = document.createElement('p'); p.textContent = text; return p; }));
  const sound = screenEl.querySelector('[data-tape="sound"] span');
  const vhs = screenEl.querySelector('[data-tape="vhs"] span');
  const vhsOn = new URLSearchParams(location.search).get('vhs') !== '0';
  const paintLabels = () => { sound.textContent = music.muted ? 'Som: desligado' : 'Som: ligado'; vhs.textContent = vhsOn ? 'VHS: ligado' : 'VHS: desligado'; };
  paintLabels();
  screenEl.querySelector('.title-tapes').addEventListener('pointerdown', (event) => event.stopPropagation());
  screenEl.querySelector('[data-tape="sound"]').onclick = () => {
    music.setMuted(!music.muted);
    try { localStorage.setItem('rug-lab-muted', String(music.muted)); } catch { /* private mode */ }
    tapeSfx.press(); paintLabels();
  };
  screenEl.querySelector('[data-tape="vhs"]').onclick = () => {
    const url = new URL(location.href);
    if (vhsOn) url.searchParams.set('vhs', '0'); else url.searchParams.delete('vhs');
    location.replace(url);
  };
  screenEl.querySelector('[data-tape="new"]').onclick = () => {
    if (!confirm('Recomeçar a campanha?\n\nO dinheiro, as melhorias e a galeria ficam. Dia, decisões e a dívida voltam ao começo.')) return;
    try {
      const saved = JSON.parse(localStorage.getItem(CAREER_KEY) || 'null');
      if (saved) { saved.campaign = null; saved.flags = []; saved.cases = []; saved.suspicion = 0; localStorage.setItem(CAREER_KEY, JSON.stringify(saved)); }
    } catch { /* nothing saved yet */ }
    location.reload();
  };
}
