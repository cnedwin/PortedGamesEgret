// Both hosts dispatch the same actor keys. Story IDs and shared troop IDs
// come from the data pack and keep their existing appearance assignments.
const beasts = new Set(['actors/troop-98', 'actors/troop-99', 'actors/troop-100', 'actors/troop-101', 'actors/troop-102']);

export function dreamActorKey(source) {
  const path = new URL(source, import.meta.url).pathname;
  const key = /\/jyx2\/((?:home3d-actors|inn3d-actors|actors)\/[a-z0-9-]+)\.glb$/.exec(path)?.[1];
  if (!key) throw new TypeError('Unknown actor source');
  return key;
}

export async function loadDreamActor(source, fallback) {
  const key = dreamActorKey(source);
  try {
    const asset = beasts.has(key)
      ? await (await import('./dream-beasts.mjs')).createDreamBeast(key)
      : await (await import('./dream-cast.mjs')).createDreamActor(key);
    if (!asset?.scene || !asset.animations?.length || typeof asset.dispose !== 'function') {
      asset?.dispose?.();
      throw Error('Incomplete actor ' + key);
    }
    return asset;
  } catch (error) {
    // A partially cached deployment may still have the previous, rigged
    // actor. Never cache a rejected construction, or claim it as new art.
    if (!fallback) throw error;
    console.warn('Actor fallback', key, error);
    return fallback(source);
  }
}
