import { dreamRole } from './dream-roles.mjs';
import { reserveActor } from './dream-reserve.mjs';

const beastKeys = new Set([98,99,100,101,102].map(n => 'actors/troop-' + n));
const known = key => key === 'home3d-actors/doll' || beastKeys.has(key) || dreamRole(key);

// Retain the old URL contract for cached scene modules and user bookmarks.
// An URL is just a legacy identity: it must never cause a model fetch.
export function dreamActorKey(source) {
  if (typeof source === 'string' && known(source)) return source;
  const path = new URL(source, import.meta.url).pathname;
  const key = /\/jyx2\/((?:home3d-actors|inn3d-actors|actors)\/[a-z0-9-]+)\.glb$/.exec(path)?.[1];
  if (!known(key)) throw new TypeError('Unknown actor source: ' + path);
  return key;
}

async function sculpt(key) {
  return beastKeys.has(key)
    ? (await import('./dream-beasts.mjs')).createDreamBeast(key)
    : (await import('./dream-cast.mjs')).createDreamActor(key);
}

// Concurrent scene transitions may need the same cast. Hold immutable buffers
// and clips only while there are live users. Each lease owns a cloned rig.
// Rejected builds and reserve skins never become the preferred cached version.
export function createActorLoader(build = sculpt, warn = console.warn) {
  const live = new Map();
  return async function load(source) {
    const key = dreamActorKey(source);
    const id = dreamRole(key)?.key ?? key;
    let record = live.get(id);
    if (!record) {
      record = { users: 0, asset: Promise.resolve().then(() => build(id)).then(asset => {
        if (asset?.scene?.clone && asset.animations?.length && typeof asset.dispose === 'function') return asset;
        asset?.dispose?.();
        throw Error('Incomplete actor ' + id);
      }).catch(error => {
        live.delete(id);
        warn('Actor reserve skin', id, error);
        return { ...reserveActor(id), reserve: true };
      }) };
      live.set(id, record);
    }
    record.users++;
    const asset = await record.asset;
    let released = false;
    function dispose() {
      if (released) return;
      released = true;
      if (--record.users === 0) {
        if (live.get(id) === record) live.delete(id);
        asset.dispose();
      }
    }
    try {
      return { key, scene:asset.scene.clone(), animations:asset.animations, reserve:!!asset.reserve, dispose };
    } catch (error) { dispose(); throw error; }
  };
}

export const loadDreamActor = createActorLoader();
