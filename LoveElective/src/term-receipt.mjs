import { diary, direction } from './partners.mjs';
import { rememberLook } from './lookbook.mjs';
import { recordTerm } from './sim.mjs';

// The single active slot and the album are written independently. Keep the
// receipt in the album so that even an interrupted clear cannot count twice.
export function alreadyRecorded(state, memories) {
  return !!state?.receipt && state.receipt === memories.lastReceipt;
}

export function finishTerm(game, girl, result, required) {
  const { state, memories } = game;
  if (alreadyRecorded(state, memories)) {
    game.clearSave();
    return { endings: [], achievements: [], perks: [] };
  }
  if (!state.receipt) {
    state.receipt = globalThis.crypto?.randomUUID?.() ?? (Date.now() + '-' + Math.random());
  }
  if (!game.save() || !game.memoryScenes.importCompleted(state)) return null;
  for (const id of required) if (!game.memoryScenes.unlock(id, state)) return null;
  const album = structuredClone(memories);
  const fresh = recordTerm(album, state, girl, result);
  album.photos = structuredClone(state.snapshots ?? []);
  if(result==='love' && girl && diary(state,girl).length===6){
    album.postcard={id:girl,room:direction(diary(state,girl)),
      hero:rememberLook(state.hero),[girl]:rememberLook(state.girls[girl])};
  }
  album.lastReceipt = state.receipt;
  if (!game.saveMemories(album)) return null;
  game.memories = album;
  game.clearSave();
  return fresh;
}
