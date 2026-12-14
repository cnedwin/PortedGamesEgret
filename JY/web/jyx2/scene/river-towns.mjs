import { workshop } from './river-town-craft.mjs';
import { tower, inn, manor, temple } from './river-town-halls.mjs';
import { fence, gate, terrace, pond, bridge } from './river-town-stone.mjs';

const builders = new Map([
  ['house',tower], ['house-red',inn], ['house-white',manor], ['pavilion',temple],
  ['fence',fence], ['gate',gate], ['terrace',terrace], ['pond',pond], ['bridge',bridge],
]);

// One source per scenery template. Instances share its geometry. Ownership
// of the source material and geometry remains with the calling library.
export function createTownMesh(name, bounds) {
  const build = builders.get(name);
  if (!build) return undefined;
  const b = workshop();
  build(b);
  return b.finish(name,bounds);
}
