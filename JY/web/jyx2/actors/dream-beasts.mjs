import { python } from './dream-beast-python.mjs';
import { yeti } from './dream-beast-yeti.mjs';
import { crocodile } from './dream-beast-crocodile.mjs';
import { spider } from './dream-beast-spider.mjs';
import { toad } from './dream-beast-toad.mjs';

const models = new Map([
  ['actors/troop-98', python],
  ['actors/troop-99', yeti],
  ['actors/troop-100', crocodile],
  ['actors/troop-101', spider],
  ['actors/troop-102', toad],
]);

// Each load owns its geometry and material. Native actor clones borrow
// those two resources and rebind the skin to their own bone hierarchy.
export async function createDreamBeast(key) {
  const build = models.get(key);
  if (!build) throw new RangeError('Unknown dream beast: ' + key);
  return build();
}
