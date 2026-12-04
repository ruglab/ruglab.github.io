import { identityOf, defaultCampaign } from '../campaign/Campaign.js';
import { content } from '../content/ContentRegistry.js';
import { DoorUI } from './DoorUI.js';

export function showDoorArtPreview(visitId, job) {
  const visitor = content.get('visitors', visitId);
  if (!visitor || !job) return;
  const state = defaultCampaign(false);
  state.lab = 2;
  const door = new DoorUI({
    state,
    identity: identityOf,
    quote: () => null,
    clippings: () => content.all('clippings').filter((clip) => clip.id.startsWith('porta_indice_')),
    save() {},
    caption: { setPortraitOverride() {}, hide() {} },
  });
  door.open({ visitor: visitId, night: job.night, job }, 'reception', null, { artworkPreview: true })
    .finally(() => door.element.remove());
}
