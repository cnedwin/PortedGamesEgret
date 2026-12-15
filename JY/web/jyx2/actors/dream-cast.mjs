import { dreamRole } from './dream-roles.mjs';
import { loom } from './dream-loom.mjs';
import { sculptHead } from './dream-head.mjs';
import { tailor } from './dream-robes.mjs';
import { motions, rig } from './dream-motion.mjs';
import { makeDoll } from './dream-doll.mjs';

// One independently owned template per request. Native scene and battle clones
// share its immutable geometry/material and rebind their own joint hierarchy.
export async function createDreamActor(key) {
  if (key === 'home3d-actors/doll') return makeDoll();
  const role=dreamRole(key);
  if (!role) return undefined;
  const g=loom(role.name,role.height/17200);
  rig(g,role);
  tailor(g,role);
  sculptHead(g,role);
  return g.finish(motions(g,role));
}
