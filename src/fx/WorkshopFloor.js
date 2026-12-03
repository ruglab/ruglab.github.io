import { seededRandom } from '../rug/RugDefinition.js';
import { bakeFloorTile } from './Props.js';

// Lit porcelain tiles (height-field baked). The old flat painter stays as a fallback.
export function createWorkshopFloor() {
  try { return bakeFloorTile(512); } catch { return createFlatFloor(); }
}

function createFlatFloor() {
  const canvas = document.createElement('canvas');
  const size = 768;
  const tile = size / 4;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const random = seededRandom(4719);
  ctx.fillStyle = '#343635';
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tile;
      const y = row * tile;
      const shade = 89 + Math.floor(random() * 15);
      const stone = ctx.createLinearGradient(x, y, x + tile, y + tile);
      stone.addColorStop(0, `rgb(${shade + 8},${shade + 9},${shade + 7})`);
      stone.addColorStop(.5, `rgb(${shade + 3},${shade + 3},${shade + 1})`);
      stone.addColorStop(1, `rgb(${shade - 2},${shade - 2},${shade - 5})`);
      ctx.fillStyle = stone;
      ctx.fillRect(x + 2, y + 2, tile - 3, tile - 3);

      for (let stain = 0; stain < 8; stain++) {
        const sx = x + random() * tile;
        const sy = y + random() * tile;
        const radius = 13 + random() * 65;
        const stainColor = stain % 3 === 0 ? '133,107,73' : '29,33,33';
        const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
        gradient.addColorStop(0, `rgba(${stainColor},${.05 + random() * .19})`);
        gradient.addColorStop(1, `rgba(${stainColor},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 2, y + 2, tile - 3, tile - 3);
      }

      ctx.fillStyle = '#d6cfad20';
      ctx.fillRect(x + 3, y + 2, tile - 5, 1);
      ctx.fillRect(x + 2, y + 3, 1, tile - 5);
      ctx.fillStyle = '#13161544';
      ctx.fillRect(x + 3, y + tile - 2, tile - 4, 1);
      ctx.fillRect(x + tile - 2, y + 3, 1, tile - 4);

      if ((row + col * 2) % 5 === 0) {
        const length = 9 + random() * 13;
        ctx.fillStyle = '#595348';
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 2);
        ctx.lineTo(x + length, y + 2);
        ctx.lineTo(x + 8, y + length * .7);
        ctx.lineTo(x + 2, y + length + 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#302e2899';
        ctx.lineWidth = .8;
        let px = x + 8, py = y + length * .7;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let branch = 0; branch < 4; branch++) {
          px += 3 + random() * 8;
          py += 3 + random() * 12;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  }

  const pixels = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const rowGrain = Math.sin(y * Math.PI * 10 / size) * 2;
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const grain = (random() - .5) * 16 + rowGrain * Math.sin(x * Math.PI * 16 / size);
      pixels.data[i] += grain;
      pixels.data[i + 1] += grain;
      pixels.data[i + 2] += grain;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.fillStyle = '#1b1e1d52';
  for (let n = 0; n < 1300; n++) {
    ctx.fillRect(random() * size, random() * size, .4 + random() * 1.7, .65);
  }
  return canvas;
}
