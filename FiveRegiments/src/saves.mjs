// 存档：设置和每营最好的评等。由引擎的存档库读写：有版本号，读不懂的旧档另存一份再重新开始，浏览器拒绝写入（隐私
// 模式、空间满）也不报错，只把问题告诉页面。
// The save: the settings and the best mark of each regiment. Kept by the engine's save store: versioned, an unreadable
// save set aside before starting again, and a write the browser refuses (a private window, a full disk) never throws;
// the page is told of the problem.
import { createSaveStore } from '@egret/engine/kit';
import { ORDER } from './sim/regiments.mjs';

export const SAVE_KEY = 'five-regiments';
/** The marks of a whole road, best first. */
export const MARKS = ['jia', 'yi', 'bing', 'ding'];
export const SETTINGS = Object.freeze({ quality: 'auto', control: 'directional', assist: true, blood: true, sound: true, invertY: false, sensitivity: 1, buffer: 100, stroke: 9, language: null });

/** What someone who has never played has. */
export const freshSave = () => ({ settings: { ...SETTINGS }, marks: {}, plays: 0 });

const validSettings = (s) =>
  Boolean(s) &&
  typeof s === 'object' &&
  (s.language == null || s.language === 'zh' || s.language === 'en') &&
  (s.sensitivity === undefined || (typeof s.sensitivity === 'number' && s.sensitivity > 0 && s.sensitivity < 5)) &&
  ['assist', 'blood', 'sound', 'invertY'].every((k) => s[k] === undefined || typeof s[k] === 'boolean');

/** Whether `data` is a save this build can read. */
export const validSave = (data) =>
  Boolean(data) &&
  typeof data === 'object' &&
  validSettings(data.settings) &&
  Boolean(data.marks) &&
  typeof data.marks === 'object' &&
  Object.entries(data.marks).every(([regiment, mark]) => ORDER.includes(regiment) && MARKS.includes(mark)) &&
  Number.isInteger(data.plays) &&
  data.plays >= 0;

/**
 * Open the save in `storage`: the page's (`browserSaveStorage()`), or one in memory for tests. `onProblem` hears of a
 * save that could not be read (it starts again, the old text kept aside) or written.
 */
export function openSave(storage, onProblem = () => {}) {
  return createSaveStore({ key: SAVE_KEY, version: 1, storage, onProblem, defaults: freshSave, validate: validSave });
}

/** The settings to play with: the defaults, with whatever the save holds over them. */
export function settingsOf(data) {
  const s = { ...SETTINGS, ...data.settings };
  if (![6,9,14].includes(s.stroke)) s.stroke = SETTINGS.stroke;
  if (![80,100,120].includes(s.buffer)) s.buffer = SETTINGS.buffer;
  return s;
}

/** A whole road finished with `mark` by `regiment`: counted, and kept when it beats the best. Returns whether it did. */
export function recordRun(data, regiment, mark) {
  if (!ORDER.includes(regiment) || !MARKS.includes(mark)) throw Error(`No mark ${mark} for ${regiment}`);
  data.plays++;
  const was = data.marks[regiment];
  if (was && MARKS.indexOf(was) <= MARKS.indexOf(mark)) return false;
  data.marks[regiment] = mark;
  return true;
}

// Ring entries are optional in version 1. Ignore a damaged entry instead of
// discarding unrelated settings, road grades and the other four regiments.
export function ringRecord(data, regiment) {
  const r = data.ringBest?.[regiment];
  return ORDER.includes(regiment) && Number.isInteger(r?.wins) && r.wins > 0 && r.wins <= 5 &&
    Number.isSafeInteger(r.score) && r.score >= 0 ? {wins:r.wins,score:r.score} : null;
}

export function recordRing(data, regiment, run) {
  const entry = ringRecord({ringBest:{[regiment]:run}},regiment);
  if (!entry) return false;
  const best = ringRecord(data,regiment);
  if (best && (best.wins > entry.wins || best.wins === entry.wins && best.score >= entry.score)) return false;
  const scores = data.ringBest;
  data.ringBest = {...(scores && typeof scores==='object' && !Array.isArray(scores) ? scores : {}), [regiment]:entry};
  return true;
}

// Keep the engine's versioning, backup and quota behaviour. Read the latest
// envelope before applying small edits so a stale menu cannot undo another
// tab's progress. Failed writes remain playable in this tab.
export function campaignSave(storage, onProblem) {
  let seen;
  const tracked = {
    getItem(key) {
      const text = storage.getItem(key);
      if (key === SAVE_KEY) seen = text;
      return text;
    },
    setItem(key, text) {
      storage.setItem(key, text);
      if (key === SAVE_KEY) seen = text;
    }
  };
  let store = openSave(tracked, onProblem);
  function refresh() {
    let text;
    try { text = storage.getItem(SAVE_KEY); } catch { return; }
    if (text !== seen) store = openSave(tracked, onProblem);
  }
  return {
    refresh,
    get data() { return store.data; },
    update(change) { refresh(); return store.update(change); }
  };
}
