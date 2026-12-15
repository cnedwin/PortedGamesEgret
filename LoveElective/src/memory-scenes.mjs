import { earned, filmId, parseFilm, conditions } from './cinema.mjs';
import { previousReadLine } from './story/read-aliases.mjs';
import { deserialize, serialize, bailuZeroStatus } from './sim.mjs';
import { firstEveningStatus } from './first-evening.mjs';
import { KEEPSAKES, dateProgress } from './story/keepsake-dates.mjs';
import { HEROINE_IDS } from './data/cast.mjs';

const SCENES_KEY = 'love-elective-memory-scenes-v1';
const READ_KEY = 'love-elective-read-lines-v1';

export const MEMORY_SCENES = [
  { id: 'qingge-review', girl: 'qingge', name: ['藍筆預算表', 'The budget in blue'],
    open: ['回看藍筆預算表', 'Replay the budget in blue'], detail: ['星空祭尾聲 · 逐項核對預算', 'Star Festival epilogue · Budget review'] },
  { id: 'qingge-rehearsal', girl: 'qingge', name: ['留白的講稿', 'Room in the speech'],
    open: ['回看留白的講稿', 'Replay room in the speech'], detail: ['星空祭尾聲 · 練習聽完意見', 'Star Festival epilogue · Rehearsal'] },
  { id: 'bailu-zero', girl: 'bailu', name: ['第零名社員的回信', 'Letters from Member Zero'],
    open: ['回看白露特別篇', 'Replay Bai Lu’s interlude'], detail: ['特別篇 · 從第一封信開始', 'Full interlude · From the first letter'] },
  { id: 'linxia-first-evening', girl: 'linxia', name: ['櫻花道的計時員', 'The timekeeper'],
    open: ['回看林夏首約', 'Replay Lin Xia’s first meeting'], detail: ['初次邀約 · 開學第一晚', 'First meeting · A walk after dark'] },
];

const SCENE_IDS = new Set([...MEMORY_SCENES, ...KEEPSAKES].map(scene => scene.id));
for (const girl of HEROINE_IDS) {
  SCENE_IDS.add('future-' + girl);
  conditions.forEach((_,i)=>SCENE_IDS.add(filmId(girl,i)));
}

function readJson(value) {
  try { return JSON.parse(value); } catch { return null; }
}

/** Gallery entries keep the cast and wardrobe from the moment each scene was earned. */
export function createMemoryScenes(readStorage, writeStorage) {
  const saved = readJson(readStorage(SCENES_KEY));
  const snapshots = Object.fromEntries([...SCENE_IDS]
    .filter(id => typeof saved?.[id] === 'string' && (!parseFilm(id)||deserialize(saved[id])))
    .map(id => [id, saved[id]]));
  // Earlier graduations already earned the last two frames.
  for(const id of HEROINE_IDS) {
    const before=snapshots['future-'+id];
    if(before && deserialize(before)) {
      snapshots[filmId(id,6)] ??= before;
      snapshots[filmId(id,7)] ??= before;
    }
  }
  const seen = readJson(readStorage(READ_KEY));
  const lines = new Set(Array.isArray(seen) ? seen.filter(line => typeof line === 'string') : []);

  // A film needs only its cast and wardrobe, never the full photo album.
  function frame(state) {
    return serialize({...state, snapshots:[], pendingStory:undefined, receipt:undefined, electives:undefined});
  }
  function collect(state) {
    if(!state)return true;
    const ids=HEROINE_IDS.flatMap(girl=>earned(state,girl)).filter(key=>!snapshots[key]);
    if(!ids.length)return true;
    const snapshot=frame(state);
    const additions=Object.fromEntries(ids.map(key=>[key,snapshot]));
    if(!writeStorage(SCENES_KEY,JSON.stringify({...snapshots,...additions})))return false;
    Object.assign(snapshots,additions);
    return true;
  }
  function unlock(id, state) {
    if (!SCENE_IDS.has(id)) return false;
    if (deserialize(snapshots[id])) return true;
    const snapshot = parseFilm(id) ? frame(state) : serialize(state);
    if (!writeStorage(SCENES_KEY, JSON.stringify({ ...snapshots, [id]: snapshot }))) return false;
    snapshots[id] = snapshot;
    return true;
  }

  return {
    unlock, collect,
    contains: id => !!snapshots[id],
    read: id => deserialize(snapshots[id]),
    importCompleted(state) {
      if (!state) return false;
      let complete = collect(state);
      for (const girl of HEROINE_IDS) {
        const progress = dateProgress(state, girl);
        if (progress.step === 'complete' && !unlock(progress.scene.id, state)) complete = false;
      }
      if (bailuZeroStatus(state).complete && !unlock('bailu-zero', state)) complete = false;
      if (firstEveningStatus(state)?.phase === 'completed' && !unlock('linxia-first-evening', state)) complete = false;
      return complete;
    },
    track(scope) {
      const entry = (key, text) => JSON.stringify([scope, key, text]);
      return {
        has(key, text) {
          if (lines.has(entry(key, text))) return true;
          const old = previousReadLine(scope, text);
          return old !== undefined && lines.has(entry(key, old));
        },
        mark(key, text) {
          const line = entry(key, text);
          if (lines.has(line)) return;
          lines.add(line);
          writeStorage(READ_KEY, JSON.stringify([...lines]));
        },
      };
    },
  };
}
