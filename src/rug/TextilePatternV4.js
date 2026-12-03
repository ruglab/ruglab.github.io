import { seededRandom } from './RugDefinition.js';
import { rugOutline } from './RugShape.js';

const TAU = Math.PI * 2;
const PI = Math.PI;

export function drawWovenSignature(ctx, x, y, palette, seed) {
  const [, main, companion, brass, , , linen, ink] = palette;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-156, 0);
  ctx.quadraticCurveTo(-137, -33, -103, -33);
  ctx.lineTo(103, -33);
  ctx.quadraticCurveTo(137, -33, 156, 0);
  ctx.quadraticCurveTo(137, 33, 103, 33);
  ctx.lineTo(-103, 33);
  ctx.quadraticCurveTo(-137, 33, -156, 0);
  ctx.closePath();
  ctx.globalAlpha = .88;
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.globalAlpha = .66;
  ctx.strokeStyle = brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Four octolobed flowers carry all 32 bits. Each stitch has two distinct
  // orientations as well as two dyes, within a position fixed by its petal.
  for (let flower = 0; flower < 4; flower++) {
    const center = (flower - 1.5) * 64;
    for (let petal = 0; petal < 8; petal++) {
      const one = (seed >>> (flower * 8 + petal)) & 1;
      const angle = petal * TAU / 8 + (one ? .18 : -.18);
      ctx.beginPath();
      ctx.ellipse(center + Math.cos(angle) * 15, Math.sin(angle) * 15, 10, 3.4, angle, 0, TAU);
      ctx.fillStyle = one ? linen : companion;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(center, 0, 5, 0, TAU);
    ctx.fillStyle = flower % 2 ? main : brass;
    ctx.fill();
  }
  ctx.restore();
}

export function paintTextilePatternV4(ctx, width, height, job) {
  const h = 1000;
  const w = h * job.width / job.height;
  const rawTier = Number.isFinite(job.designTier) ? job.designTier : 1;
  const tier = Math.max(1, Math.min(6, Math.round(rawTier)));
  const colors = job.palette;
  const [ground, main, companion, brass, shadow, leafColor, linen, ink] = colors;
  const random = seededRandom(job.seed ^ 0x671c8a2f);
  const outline = rugOutline(job.shape);
  const variation = job.design?.layout ?? Math.floor(random() * 3);
  const border = job.design?.border ?? Math.floor(random() * 4);
  const petals = Math.max(6, Math.min(18, job.design?.petals ?? (6 + 2 * Math.floor(random() * 3))));
  const phase = random() * TAU;
  const density = job.design?.density ?? 5;
  const pitch = 220 - tier * 17 + (5 - density) * 2 + random() * 12;
  const bandVariation = (job.design?.bands ?? 7) % 3 - 1;
  const innerEdge = 80 + tier * 3;

  function contour(inset) {
    return outline.map(({ x, y }) => [inset + x * (w - 2 * inset), inset + y * (h - 2 * inset)]);
  }

  function path(points, closed = true) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (closed) ctx.closePath();
  }

  function fill(color) {
    ctx.fillStyle = color;
    ctx.fill();
  }

  function stroke(color, weight) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function rect(x, y, rw, rh, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, rw, rh);
  }

  function oval(x, y, rx, ry, angle, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    fill(color);
  }

  function star(x, y, rx, ry, arms, inner, angle, color) {
    ctx.beginPath();
    for (let i = 0; i < 2 * arms; i++) {
      const a = angle + i * PI / arms;
      const ratio = i % 2 ? inner : 1;
      const px = x + Math.cos(a) * rx * ratio;
      const py = y + Math.sin(a) * ry * ratio;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    fill(color);
  }

  function frond(x, y, r, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * .3, -r * .05, r * .52, -r * .46, r, -r * .17);
    ctx.bezierCurveTo(r * .82, r * .32, r * .38, r * .26, 0, 0);
    fill(color);
    if (tier >= 3 && r > 15) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * .47, r * .11, r * .82, -r * .075);
      stroke(linen, Math.max(.8, r * .022));
    }
    ctx.restore();
  }

  function flower(x, y, r, color, count = petals) {
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count;
      const px = x + Math.cos(a) * r * .52;
      const py = y + Math.sin(a) * r * .52;
      oval(px, py, r * .49, r * .22, a, ink);
      oval(px, py, r * .4, r * .155, a, color);
    }
    oval(x, y, r * .23, r * .23, 0, brass);
    oval(x, y, r * .095, r * .095, 0, linen);
  }

  function knot(x, y, r, color = linen) {
    star(x, y, r, r, 4, .54, 0, color);
    if (r > 9) star(x, y, r * .4, r * .4, 4, .54, 0, ink);
  }

  function weaveGrid(sx, sy, draw, offset = false) {
    const cols = Math.ceil((w - 2 * innerEdge) / sx);
    const rows = Math.ceil((h - 2 * innerEdge) / sy);
    for (let row = 0; row < rows; row++) {
      const y = h / 2 + (row - (rows - 1) / 2) * sy;
      for (let col = -1; col <= cols; col++) {
        const x = w / 2 + (col - (cols - 1) / 2 + (offset && row % 2 ? .5 : 0)) * sx;
        if (x >= innerEdge - sx / 2 && x <= w - innerEdge + sx / 2) draw(x, y, row, col + 1);
      }
    }
  }

  function medallion(x, y, rx, ry) {
    const sides = variation % 2 ? 8 : 12;
    const notch = variation % 2 ? .72 : .88;
    const rotation = PI / sides / 2;
    [linen, ink, main, brass, ground].forEach((color, i) => {
      const scale = [1, .97, .87, .69, .65][i];
      star(x, y, rx * scale, ry * scale, sides, notch, rotation, color);
    });
    const radius = Math.min(rx, ry);
    const orbit = 6 + 2 * tier;
    for (let i = 0; i < orbit; i++) {
      const a = i * TAU / orbit;
      const px = x + Math.cos(a) * rx * .52;
      const py = y + Math.sin(a) * ry * .52;
      knot(px, py, radius * .058, linen);
      if (tier > 2) frond(px, py, radius * .15, a + PI * .57, leafColor);
    }
    flower(x, y, radius * .34, companion);
  }

  function vine(x, y, r, angle, dyed = main) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.bezierCurveTo(-r * .5, -r * .55, r * .5, r * .55, r, 0);
    stroke(brass, Math.max(1.4, r * .043));
    frond(-r * .4, -r * .16, r * .56, -.85, leafColor);
    frond(r * .18, r * .04, r * .66, 1.04, companion);
    flower(r * .04, -r * .035, r * .29, dyed, 6);
    if (tier >= 4) {
      knot(-r * .73, r * .23, r * .085);
      knot(r * .71, -r * .26, r * .085);
    }
    ctx.restore();
  }

  function paisley(x, y, r, mirror) {
    ctx.save();
    ctx.translate(x, y);
    if (mirror) ctx.scale(-1, 1);
    function silhouette(scale, color) {
      const s = r * scale;
      ctx.beginPath();
      ctx.moveTo(-s * .37, -s * .32);
      ctx.bezierCurveTo(-s * .26, -s * .77, s * .34, -s * .67, s * .47, -s);
      ctx.bezierCurveTo(s * .39, -s * .47, s * .76, s * .07, s * .37, s * .46);
      ctx.bezierCurveTo(s * .04, s * .77, -s * .58, s * .55, -s * .37, -s * .32);
      fill(color);
    }
    silhouette(1, linen);
    silhouette(.88, ink);
    silhouette(.79, main);
    silhouette(.66, ground);
    flower(0, r * .08, r * .26, companion, 6);
    if (tier >= 3) {
      frond(0, -r * .09, r * .49, -PI / 2, brass);
      knot(-r * .14, r * .32, r * .072);
    }
    ctx.restore();
  }

  function tile(x, y, r, color) {
    [ink, brass, color, ground, linen].forEach((dye, i) => {
      const scale = [1, .94, .87, .57, .32][i];
      star(x, y, r * scale, r * scale, 8, .65, PI / 8, dye);
    });
    knot(x, y, r * .17, color);
    if (tier >= 4) {
      for (let i = 0; i < 8; i++) {
        const a = PI / 8 + i * TAU / 8;
        oval(x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, r * .09, r * .033, a, linen);
      }
    }
  }

  function weaveStep(x, y, rx, ry, color) {
    const steps = 4 + Math.floor(tier / 2);
    const unit = 1 / steps;
    const points = [[0, -ry]];
    for (let i = 0; i < steps; i++) {
      points.push([(i + 1) * rx * unit, (i * unit - 1) * ry]);
      points.push([(i + 1) * rx * unit, ((i + 1) * unit - 1) * ry]);
    }
    for (let q = 1; q < 4; q++) {
      const quarter = points.slice(0, 1 + 2 * steps);
      for (const [px, py] of quarter.slice(1)) {
        points.push(q === 1 ? [-py * rx / ry, px * ry / rx] : q === 2 ? [-px, -py] : [py * rx / ry, -px * ry / rx]);
      }
    }
    path(points.map(([px, py]) => [x + px, y + py]));
    fill(color);
  }

  ctx.save();
  ctx.scale(width / w, height / h);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  rect(0, 0, w, h, ink);
  path(contour(innerEdge - 3));
  fill(ground);
  ctx.save();
  path(contour(innerEdge));
  ctx.clip();

  const cx = w / 2;
  const cy = h / 2;
  switch (job.patternType) {
    case 'medallions': {
      weaveGrid(pitch * .7, pitch * .65, (x, y, row) => vine(x, y, pitch * .27, row % 2 ? -.32 : .32));
      const count = w > h * 2 ? 3 : w > h * 1.3 && variation === 2 ? 2 : 1;
      const slot = (w - 2 * innerEdge) / count;
      for (let i = 0; i < count; i++) {
        medallion(innerEdge + (i + .5) * slot, cy, Math.min(340, slot * .46), count > 1 ? 280 : 332);
      }
      if (w < h * 2) {
        for (const x of [innerEdge, w - innerEdge]) {
          for (const y of [innerEdge, h - innerEdge]) medallion(x, y, 150, 147);
        }
      }
      break;
    }
    case 'garden': {
      if (tier >= 3) {
        const spread = pitch * 1.04;
        const cols = Math.ceil((w - 2 * innerEdge) / spread);
        for (let col = -1; col <= cols; col++) {
          const x = cx + (col - (cols - 1) / 2 + .26) * spread;
          const amplitude = spread * (variation === 2 ? .39 : .32);
          ctx.beginPath();
          ctx.moveTo(x, innerEdge - 2);
          for (let y = innerEdge; y < h - innerEdge; y += pitch * 1.32) {
            ctx.bezierCurveTo(x - amplitude, y + pitch * .27, x + amplitude, y + pitch * .92, x, y + pitch * 1.32);
          }
          stroke(ink, 6.5);
          stroke(tier >= 5 ? leafColor : shadow, 3.5);
          if (tier >= 5) {
            for (let y = innerEdge + pitch * .4; y < h - innerEdge; y += pitch * 1.32) {
              frond(x - spread * .07, y, pitch * .24, -2.2, leafColor);
              frond(x + spread * .09, y + pitch * .49, pitch * .26, .52, leafColor);
              flower(x + spread * .22, y + pitch * .54, pitch * .075, brass, 6);
            }
          }
        }
      }
      weaveGrid(pitch * 1.04, pitch * 1.32, (x, y, row, col) => {
        const r = pitch * .49;
        vine(x, y, r, col % 2 ? -PI * .42 : PI * .42, row % 2 ? brass : main);
        frond(x, y, r * .72, -PI / 2, leafColor);
        if (tier >= 3) frond(x, y, r * .54, PI / 2, main);
      }, true);
      break;
    }
    case 'mosaic':
      weaveGrid(pitch, pitch, (x, y, row, col) => {
        tile(x, y, pitch * .64, (row + col) % 2 ? main : companion);
        knot(x + pitch * .5, y + pitch * .5, pitch * .115, brass);
      });
      break;
    case 'kilim': {
      const rows = 5 + tier * 2 + bandVariation;
      const step = (h - 2 * innerEdge) / rows;
      const field = w - innerEdge * 2;
      for (let row = 0; row < rows; row++) {
        const y = innerEdge + row * step;
        const dyed = [ink, main, companion, shadow][(row + variation) % 4];
        rect(innerEdge, y, field, step, dyed);
        rect(innerEdge, y + step * .11, field, Math.max(3, step * .056), brass);
        rect(innerEdge, y + step * .88, field, Math.max(2, step * .027), linen);
        for (let x = innerEdge + step * .48; x < w - innerEdge + step; x += step * 1.48) {
          weaveStep(x, y + step * .52, step * .63, step * .32, linen);
          weaveStep(x, y + step * .52, step * .48, step * .23, ground);
          knot(x, y + step * .52, step * .1, row % 2 ? brass : leafColor);
        }
      }
      break;
    }
    case 'mandala': {
      weaveGrid(pitch * .73, pitch * .73, (x, y) => knot(x, y, 6, brass), true);
      const radius = Math.min(w * .33, h * .356);
      const rings = 3 + tier;
      for (let ring = rings; ring > 0; ring--) {
        const r = (ring / rings) * radius;
        const count = 8 + ring * 2;
        oval(cx, cy, r, r, 0, ink);
        oval(cx, cy, r * .977, r * .977, 0, [main, companion, shadow][ring % 3]);
        for (let i = 0; i < count; i++) {
          const a = i * TAU / count + (ring % 2) * PI / count;
          frond(cx + Math.cos(a) * r * .91, cy + Math.sin(a) * r * .91,
            radius / rings * .65, a + PI * .54, ring % 2 ? linen : brass);
        }
      }
      flower(cx, cy, radius * .19, linen);
      break;
    }
    case 'damask':
      weaveGrid(pitch, pitch * 1.39, (x, y, row) => {
        const r = pitch * .67;
        for (const sign of [-1, 1]) {
          frond(x, y + r * .16, r * .7, -PI / 2 + sign * .8, row % 2 ? brass : companion);
          frond(x, y + r * .32, r * .65, -PI / 2 + sign * 1.28, main);
          frond(x, y + r * .16, r * .47, PI / 2 + sign * .64, leafColor);
        }
        flower(x, y - r * .19, r * .22, linen, 6);
        knot(x, y + r * .63, r * .1, brass);
      }, true);
      break;
    case 'waves': {
      const rows = 7 + tier * 2 + bandVariation;
      const step = h / rows;
      const wave = (x, row) => row * step + Math.sin(phase + x / (62 + variation * 21) + row * .57) * step * .24;
      for (let row = 0; row <= rows; row++) {
        ctx.beginPath();
        ctx.moveTo(0, wave(0, row));
        for (let x = 9; x < w + 9; x += 9) ctx.lineTo(x, wave(x, row));
        stroke(ink, step * .73);
        stroke([companion, shadow, main][row % 3], step * .58);
        stroke(linen, step * .036);
        for (let x = innerEdge; x < w - innerEdge; x += pitch * .42) {
          knot(x, wave(x, row), step * .14, row % 2 ? linen : brass);
        }
      }
      break;
    }
    case 'topography':
      weaveGrid(pitch, pitch * .86, (x, y, row, col) => {
        const r = pitch * .57;
        star(x, y, r, r * .92, 4, .69, 0, (row + col) % 2 ? companion : brass);
        star(x, y, r * .92, r * .85, 4, .69, 0, ground);
        flower(x, y, r * .28, main, 6);
        for (let n = 0; n < 4; n++) {
          const a = n * PI / 2;
          frond(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .56, r * .63, a + PI * .62, leafColor);
        }
      });
      break;
    case 'terrazzo':
      weaveGrid(pitch, pitch * 1.34, (x, y, row) => {
        paisley(x, y + pitch * .18, pitch * .74, row % 2);
        if (tier > 2) knot(x + pitch * .5, y + pitch * .45, pitch * .05, brass);
      }, true);
      break;
    case 'deco':
      weaveGrid(pitch * 1.04, pitch * .75, (x, y, row, col) => {
        const r = pitch * .54;
        const centerY = y + r * .44;
        ctx.beginPath();
        ctx.moveTo(x, centerY);
        ctx.arc(x, centerY, r, PI * 1.12, PI * 1.88);
        ctx.closePath();
        fill((row + col) % 2 ? main : companion);
        for (let n = 1; n < 3 + tier; n++) {
          ctx.beginPath();
          ctx.arc(x, centerY, r * n / (3 + tier), PI * 1.12, PI * 1.88);
          stroke(n % 2 ? brass : ink, 3);
        }
        knot(x, centerY - r * .29, r * .115);
      }, true);
      break;
    case 'sunburst': {
      const radius = h * .36;
      weaveGrid(pitch * .73, pitch * .76, (x, y) => knot(x, y, 7, leafColor), true);
      const rays = 12 + tier * 4;
      for (let i = 0; i < rays; i++) {
        const a = i * TAU / rays;
        const tip = i % 2 === 0 ? radius : radius * .86;
        star(cx + Math.cos(a) * tip * .66, cy + Math.sin(a) * tip * .66,
          tip * .31, tip * .31, 2, .15, a, i % 2 ? main : brass);
        knot(cx + Math.cos(a) * tip * 1.035, cy + Math.sin(a) * tip * 1.035, tip * .025, linen);
      }
      oval(cx, cy, radius * .39, radius * .39, 0, ink);
      oval(cx, cy, radius * .37, radius * .37, 0, brass);
      oval(cx, cy, radius * .34, radius * .34, 0, ground);
      flower(cx, cy, radius * .28, linen);
      break;
    }
    case 'patchwork': {
      const cols = Math.round((w - innerEdge * 2) / (pitch * 1.25));
      const rows = 3 + Math.floor(tier / 2);
      const dx = (w - innerEdge * 2) / cols;
      const dy = (h - innerEdge * 2) / rows;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = innerEdge + col * dx;
          const y = innerEdge + row * dy;
          const r = Math.min(dx, dy) * .47;
          const dye = (row + col + variation) % 4;
          rect(x, y, dx, dy, ink);
          rect(x + 2, y + 2, dx - 4, dy - 4, [ground, main, shadow, companion][dye]);
          if (dye % 2) vine(x + dx / 2, y + dy / 2, r, PI / 4, linen);
          else tile(x + dx / 2, y + dy / 2, r, dye ? companion : main);
          if (tier >= 3) {
            ctx.strokeStyle = brass;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 6, y + 6, dx - 12, dy - 12);
          }
        }
      }
      break;
    }
  }
  drawWovenSignature(ctx, cx, h * .82, colors, job.seed);
  ctx.restore();

  const trim = innerEdge * .48;
  path(contour(trim));
  stroke(ink, innerEdge * .76);
  stroke(border % 2 ? companion : main, innerEdge * .55);

  for (const [inset, color, weight] of [
    [8, linen, 2], [15, brass, 3], [innerEdge - 14, brass, 3], [innerEdge - 7, linen, 2],
  ]) {
    path(contour(inset));
    stroke(color, weight);
  }
  if (tier >= 3) {
    const guards = [21, innerEdge - 21];
    ctx.setLineDash([3, 5]);
    for (const inset of guards) {
      path(contour(inset));
      stroke(linen, 1.8);
    }
    ctx.setLineDash([]);
  }

  const guide = contour(trim);
  const lengths = guide.map(([x, y], i) => {
    const [qx, qy] = guide[(i + 1) % guide.length];
    return Math.hypot(qx - x, qy - y);
  });
  const perimeter = lengths.reduce((sum, length) => sum + length, 0);
  const repeats = Math.round(perimeter / (83 - 4 * tier));
  const interval = perimeter / repeats;
  let segment = 0;
  let offset = 0;
  for (let n = 0; n < repeats; n++) {
    const distance = (n + .5) * interval;
    while (segment + 1 < lengths.length && offset + lengths[segment] < distance) offset += lengths[segment++];
    const [x, y] = guide[segment];
    const [qx, qy] = guide[(segment + 1) % guide.length];
    const t = (distance - offset) / Math.max(.001, lengths[segment]);
    const angle = Math.atan2(qy - y, qx - x);
    ctx.save();
    ctx.translate(x + (qx - x) * t, y + (qy - y) * t);
    ctx.rotate(angle);
    if (border < 2) {
      vine(0, 0, interval * .45, n % 2 ? .15 : -.15, n % 2 ? linen : brass);
    } else {
      star(0, 0, interval * .33, trim * .44, 4, .52, 0, linen);
      star(0, 0, interval * .24, trim * .31, 4, .52, 0, ink);
      knot(0, 0, 7, brass);
    }
    ctx.restore();
  }

  ctx.save();
  path(contour(2));
  ctx.clip();
  ctx.globalAlpha = .07;
  for (let n = 0; n < 20 + tier * 11; n++) {
    const y = random() * h;
    path([[0, y], [w * .53, y + random() * 2], [w, y + random() * 2]], false);
    stroke(n % 2 ? linen : ink, .8 + random());
  }
  ctx.restore();
  ctx.restore();
}
