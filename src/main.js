import Phaser from 'phaser';
import '@fontsource/lilita-one/400.css';
import '@fontsource-variable/nunito/wght.css';
import '@fontsource/vt323/400.css';
import '@fontsource/anton/400.css';
import '@fontsource/caveat/600.css';
import '@fontsource/caveat/700.css';
import '@fontsource/permanent-marker/400.css';
import '@fontsource/special-elite/400.css';
import './styles.css';
import './styles-retro.css';
import './styles-diegetic.css';
import './styles-door.css';
import './styles-objects.css';
import { WorkshopScene } from './scenes/WorkshopScene.js';
import { keepFullscreen, showTitleScreen } from './ui/AppShell.js';
import { music } from './audio/music/MusicEngine.js';
import { tapeSfx } from './audio/TapeSfx.js';
import { FootageOverlay } from './ui/FootageOverlay.js';
import { VhsPipeline } from './fx/VhsPipeline.js';
import { GAME_CONFIG } from './core/GameConfig.js';

const footage = GAME_CONFIG.render.vhs.enabled ? new FootageOverlay() : null;
window.__RUG_FOOTAGE__ = footage;
const title = showTitleScreen();
keepFullscreen();
window.addEventListener('ruglab:ready', () => title.ready(), { once: true });
window.addEventListener('ruglab:failed', (event) => title.failed(event.detail), { once: true });
title.started.then(() => {
  window.__RUG_STARTED__ = true;
  music.play('work'); // the campaign switches to the door / night score right after
  window.__RUG_LAB__?.scene.getScene('Workshop')?.startCampaign?.();
  footage?.setMode('work');
  window.__RUG_LAB__?.scene.getScene('Workshop')?.workshopAudio?.start?.();
});
// Music: the title theme plays from the first touch/key (browsers need a gesture to start audio).
// The title theme starts when the tape is inserted (AppShell); ?play goes straight to work.
if (new URLSearchParams(location.search).has('play')) music.play('work');
if (new URLSearchParams(location.search).has('play')) footage?.setMode('work');
footage?.onGlitch((strange) => { music.warble(strange ? 1 : .5); tapeSfx.glitch(strange); });
const unlockMusic = () => music.unlock();
window.addEventListener('pointerdown', unlockMusic, { capture: true });
window.addEventListener('keydown', unlockMusic, { capture: true });

// Canvas text uses the game fonts, so wait for them before Phaser draws anything.
Promise.race([
  Promise.all([document.fonts.load('32px "Lilita One"'), document.fonts.load('700 16px "Nunito Variable"')]),
  new Promise((resolve) => setTimeout(resolve, 1500)),
]).finally(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1a120e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
      powerPreference: 'high-performance', // ask for the discrete GPU on dual-GPU machines
    },
    pipeline: { VhsPipeline },
    scene: [WorkshopScene],
  });
  window.__RUG_LAB__ = game;
});
