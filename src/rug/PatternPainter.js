import { seededRandom } from './RugDefinition.js';
import { paintProceduralPattern } from './ProceduralPatterns.js';
import { paintTextilePattern } from './TextilePatterns.js';
import { paintTextilePatternV4 } from './TextilePatternV4.js';

export function paintPattern(ctx, width, height, job) {
  if(job.patternVersion===4)return paintTextilePatternV4(ctx,width,height,job);
  if(job.patternVersion===3 && job.design)return paintTextilePattern(ctx,width,height,job);
  if(job.patternVersion===2 && job.design)return paintProceduralPattern(ctx,width,height,job);
  const c = job.palette, random = seededRandom(job.seed);
  ctx.save();
  ctx.scale(width / 760, height / 480);
  ctx.fillStyle = c[0]; ctx.fillRect(0, 0, 760, 480);
  const diamond = (x, y, rx, ry, color) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y);
    ctx.closePath(); ctx.fill();
  };
  if (job.patternType === 'medallions') {
    for (let y = 66; y < 430; y += 39) for (let x = 65; x < 710; x += 39) {
      diamond(x, y, 6, 10, c[(Math.floor(x / 39 + y / 39) % 5) + 1]);
    }
    for (let m = 0; m < job.motifCount; m++) {
      const x = 85 + (m + 0.5) * 590 / job.motifCount;
      for (let layer = 0; layer < 6; layer++) {
        diamond(x, 240, (290 / job.motifCount) * (1 - layer * 0.13),
          174 * (1 - layer * 0.14), c[(m + layer + 2) % 7]);
      }
      diamond(x, 240, 8, 13, c[6]);
    }
  } else if (job.patternType === 'garden') {
    for (let y = 98; y < 425; y += 82) for (let x = 94; x < 710; x += 91) {
      ctx.strokeStyle = c[5]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.quadraticCurveTo(x + 25, y, x, y + 43); ctx.stroke();
      const color = Math.floor(random() * 5) + 1;
      for (let a = 0; a < 8; a++) {
        const angle = a * Math.PI / 4 + job.rotation;
        ctx.fillStyle = c[color]; ctx.beginPath();
        ctx.ellipse(x + Math.cos(angle) * 17, y + Math.sin(angle) * 17, 14, 7, angle, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c[7]; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (job.patternType === 'mosaic') {
    for (let y = 52, row = 0; y < 428; y += 47, row++) for (let x = 52, col = 0; x < 708; x += 47, col++) {
      ctx.fillStyle = c[(row * 3 + col + 1) % 6]; ctx.fillRect(x + 1, y + 1, 45, 45);
      diamond(x + 23, y + 23, 20, 20, c[(row + col + 3) % 7]);
      diamond(x + 23, y + 23, 8, 8, c[6]);
    }
  } else {
    for (let y = 48, row = 0; y < 430; y += 57, row++) {
      ctx.fillStyle = c[(row + 1) % 6]; ctx.fillRect(48, y, 664, 57);
      for (let x = 72; x < 706; x += 70) {
        diamond(x, y + 28, 31, 26, c[(row + 3) % 6]);
        diamond(x, y + 28, 20, 17, c[7]);
        diamond(x, y + 28, 10, 9, c[2]);
      }
    }
  }
  ctx.strokeStyle = c[7]; ctx.lineWidth = 34; ctx.strokeRect(26, 26, 708, 428);
  ctx.strokeStyle = c[2]; ctx.lineWidth = 3; ctx.strokeRect(10, 10, 740, 460);
  ctx.strokeStyle = c[6]; ctx.lineWidth = 2; ctx.strokeRect(45, 45, 670, 390);
  for (let x = 30, n = 0; x < 742; x += 23, n++) {
    diamond(x, 27, 9, 12, c[n % 6]); diamond(x, 453, 9, 12, c[(n + 2) % 6]);
    diamond(x, 27, 3, 5, c[6]); diamond(x, 453, 3, 5, c[6]);
  }
  for (let y = 57, n = 0; y < 438; y += 23, n++) {
    diamond(27, y, 12, 9, c[n % 6]); diamond(733, y, 12, 9, c[(n + 3) % 6]);
  }
  ctx.restore();
}
