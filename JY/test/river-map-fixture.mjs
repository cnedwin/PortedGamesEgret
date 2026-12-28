import { openHostedStore } from '../tools/hosted-store.mjs';
import { decodeWorldLayers } from '../src/kys-formats.mjs';

export async function originalMap() {
  const store = await openHostedStore();
  const layers = ['earth', 'surface', 'building', 'buildx', 'buildy'];
  return decodeWorldLayers(Object.fromEntries(await Promise.all(layers.map(async name =>
    [name, await store.read('resource/' + name + '.002')]))));
}
