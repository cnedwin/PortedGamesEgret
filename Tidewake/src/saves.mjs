import { freshTimes } from './sim/regatta.mjs';
import { freshDiscoveries } from './sim/discoveries.mjs';
import { freshRig } from './sim/sailing.mjs';
import { freshWorld } from './sim/world.mjs';
import { freshLegacy } from './sim/legacy.mjs';
import { freshTales } from './sim/tales.mjs';
import { freshTraining } from './sim/training.mjs';
import { createSaveStore, shapeOf } from '@egret/engine/kit';
import { newLog, validLog } from './sim/career.mjs';
const schema = shapeOf(newLog);
import { expandLedger } from './sim/overseas.mjs';
const migrations = {
  5: (old) => expandLedger(old, newLog()),
  4: (old) => ({ ...old, world: freshWorld(), discoveries: freshDiscoveries(), rig: freshRig(), times: freshTimes() }),
  3: (old) => ({ ...old, legacy: freshLegacy(old.day) }),
  1: (old) => ({ ...old, tales: freshTales(), story: 0 }),
  2: (old) => ({ ...old, training: freshTraining(old.tales?.replies) }),
};
export function openSave(storage, onProblem) {
  return createSaveStore({
    storage,
    key: 'tidewake-logbook',
    version: 6,
    defaults: newLog,
    migrations,
    validate: (value) => validLog(value) && schema.validate(value),
    onProblem,
  });
}
