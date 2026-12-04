const actors = {
  ventura: 'victor-vance',
  harvey_reed: 'harvey-reed',
  ellis_rook: 'ellis-rook',
  nora_pike: 'nora-pike',
};
const aliases = {
  hugh_fen: 'green-tie',
  walter_kern: 'grey-glasses',
  clara_voss: 'cream-glasses',
};
const assets = new Map();
const root = `${import.meta.env?.BASE_URL ?? '/'}art/game/`;

export function artEnabled() {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('art') !== 'classic';
}

export function artUrl(key) {
  return `${root}${key}.webp`;
}

export function loadArt(key) {
  if (!artEnabled()) return Promise.resolve(null);
  if (!assets.has(key)) {
    const image = new Image();
    const ready = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
    });
    assets.set(key, { image, ready });
    image.src = artUrl(key);
  }
  return assets.get(key).ready;
}

function loadedArt(key) {
  const image = artEnabled() && assets.get(key)?.image;
  return image?.naturalWidth ? image : null;
}

export function warmDoorArt(id) {
  const name = actors[id];
  const keys = name ? ['porch', `${name}-bust`, `${name}-figure`] : ['porch'];
  return Promise.all(keys.map(loadArt)).then((images) => images.some(Boolean));
}

export function paintDoorBackdrop(ctx, width, height, night) {
  const image = night && loadedArt('porch');
  if (!image) return false;
  const widthToUse = image.height * width / height;
  ctx.drawImage(image, (image.width - widthToUse) / 2, 0, widthToUse, image.height, 0, 0, width, height);
  return true;
}

export function paintVisitorArt(ctx, spec, kind, width, height) {
  const image = loadedArt(`${actors[spec.id]}-${kind}`);
  if (!image) return false;
  const bust = kind === 'bust';
  // A cue we cannot place on the authored sprite stays on the procedural model.
  if (spec.signs?.some((sign) => sign !== 'punho_molhado')) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (spec.mood === 'tense') ctx.filter = 'contrast(1.12) brightness(.88)';
  if (spec.mood === 'threat') ctx.filter = 'contrast(1.2) brightness(.79)';
  ctx.drawImage(image, 0, 0, width, height);
  ctx.filter = 'none';
  const detail = aliases[spec.variant];
  if (bust && detail?.endsWith('glasses')) {
    ctx.strokeStyle = detail === 'grey-glasses' ? '#999d99' : '#c8ba9d';
    ctx.lineWidth = width * .018;
    ctx.strokeRect(width * .28, height * .32, width * .18, height * .092);
    ctx.strokeRect(width * .54, height * .32, width * .18, height * .092);
    ctx.beginPath(); ctx.moveTo(width * .46, height * .35); ctx.lineTo(width * .54, height * .35); ctx.stroke();
  }
  if (detail === 'green-tie') {
    ctx.fillStyle = '#506453';
    ctx.beginPath(); ctx.moveTo(width * .48, height * (bust ? .75 : .18));
    ctx.lineTo(width * .53, height * (bust ? .75 : .18)); ctx.lineTo(width * .52, height * (bust ? .99 : .38));
    ctx.lineTo(width * .46, height * (bust ? .99 : .38)); ctx.closePath(); ctx.fill();
  }
  if (!bust && spec.signs?.includes('punho_molhado')) {
    ctx.fillStyle = '#35494cb0';
    ctx.fillRect(width * .72, height * .51, width * .085, Math.max(1, height * .027));
  }
  ctx.restore();
  return true;
}
