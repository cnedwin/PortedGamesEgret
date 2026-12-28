import { unpackMap } from './kys-navigation.mjs';
import { applyScenePatch } from './game-events.mjs';

// A location can be replaced freely. Saves and scene state belong to the
// journey, never to the canvas, the renderer or a preview of another slot.
export function initialProgress(initial) {
  return {
    location: { id: initial.sceneId, x: initial.x, y: initial.y, facing: initial.base?.facing ?? 1 },
    mainX: initial.base.mainX,
    mainY: initial.base.mainY,
    inventory: Object.entries(initial.inventory).map(([id, count]) => [Number(id), count]),
    roleState: [],
    party: initial.base.party.filter(id => id >= 0),
    scenePatches: [],
    openingDone: false,
    openingEvents: [],
  };
}

export function restoreJourney({ initial, baseline, slotIdentity, autoSave, save, catalog, visualStyle, preferences }) {
  return {
    initial, baseline, slotIdentity, autoSave, save, catalog, visualStyle, sound: preferences.sound, language: preferences.language,
    programs: new Map(), sceneStates: new Map(), openingDone: save?.openingDone ?? false,
    mainX: save?.mainX ?? initial.base.mainX, mainY: save?.mainY ?? initial.base.mainY,
    inventory: new Map(save?.inventory ?? baseline.inventory),
    roleState: save?.roleState ?? [],
    party: save?.party ?? baseline.party,
    scenePatches: new Map(save?.scenePatches ?? []),
  };
}

export async function sceneFor(json, game, id) {
  if (!game.sceneStates.has(id)) {
    const scene = unpackMap(await json(`/api/scene/${id}`));
    if (id === game.initial.sceneId) game.save?.openingEvents.forEach((event, index) => Object.assign(scene.events[index], event));
    applyScenePatch(scene, game.scenePatches.get(id));
    game.sceneStates.set(id, scene);
  }
  return game.sceneStates.get(id);
}

export function captureJourney(game, location, {
  inventory = game.inventory, roleState = game.roleState, party = game.party,
  scenePatches = game.scenePatches, flags = game.save?.flags, lastBattle = game.save?.lastBattle,
  openingDone = game.openingDone,
} = {}) {
  const openingScene = game.sceneStates.get(game.initial.sceneId);
  const world = location.id === 'world';
  return {
    inventory: [...inventory], roleState, party, scenePatches: [...scenePatches], lastBattle, flags,
    nativeTemplate: game.save?.nativeTemplate,
    location: { ...location }, mainX: world ? location.x : game.mainX, mainY: world ? location.y : game.mainY,
    openingDone, openingEvents: openingScene?.events.slice(0, 2) ?? game.save?.openingEvents ?? [],
  };
}

// Do not publish a reward or advance an opening flag before the slot accepts it.
export async function storeJourney(game, snapshot, changes) {
  game.save = await game.autoSave.write(snapshot);
  for (const key of ['inventory', 'roleState', 'party', 'scenePatches', 'openingDone']) {
    if (Object.hasOwn(changes, key)) game[key] = changes[key];
  }
}
