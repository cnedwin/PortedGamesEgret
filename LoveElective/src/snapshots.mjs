// Store a reproducible camera setup in the term save, never a base64 screenshot.
// Clothing is detached and display-only. Replaying a photo cannot award items.
import { HEROINE_IDS } from './data/cast.mjs';
import { PLACES } from './data/places.mjs';
import { stops, trips } from './data/trips.mjs';
import { cleanLook } from './lookbook.mjs';

export const PHOTO_LIMIT = 12;
export const PHOTO_OPTIONS = {
  cast: ['pair', 'girl', 'hero'],
  pose: ['idle', 'pose', 'greet', 'walk'],
  filter: ['clear', 'sun', 'rose', 'night'],
  frame: ['full', 'close', 'wide'],
};
export const PHOTO_PLACES = {
  ...Object.fromEntries(Object.values(PLACES).map(place => [place.scene, place.name])),
  pool: ['校園泳池', 'Campus pool'], lounge: ['公共休息室', 'Lounge'],
  'bath-lounge': ['浴場茶室', 'Tea lounge'], festival: ['星空祭', 'Star Festival'],
  ...Object.fromEntries(stops.map(id => [id, trips[id].name])),
};

export function photoRecord(raw) {
  if (!HEROINE_IDS.includes(raw?.girl) || typeof raw.scene !== 'string' || !Object.hasOwn(PHOTO_PLACES, raw.scene)) return null;
  const record = {
    girl: raw.girl, scene: raw.scene,
    day: Number.isSafeInteger(raw.day) && raw.day > 0 && raw.day <= 999 ? raw.day : 1,
    light: ['day', 'dusk', 'night'].includes(raw.light) ? raw.light : 'day',
  };
  for (const [key, values] of Object.entries(PHOTO_OPTIONS)) record[key] = values.includes(raw[key]) ? raw[key] : values[0];
  if (record.cast !== 'girl') {
    record.hero = cleanLook(raw.hero, true);
    if (!record.hero) return null;
  }
  if (record.cast !== 'hero') {
    record.lead = cleanLook(raw.lead, false);
    if (!record.lead) return null;
  }
  return record;
}

export function normalizeSnapshots(state) {
  if (!Object.hasOwn(state, 'snapshots')) return state;
  const list = Array.isArray(state.snapshots) ? state.snapshots.slice(0, PHOTO_LIMIT).map(photoRecord).filter(Boolean) : [];
  if (list.length) state.snapshots = list;
  else delete state.snapshots;
  return state;
}

export function keepPhoto(state, source) {
  if ((state.snapshots?.length ?? 0) >= PHOTO_LIMIT) return false;
  const photo = photoRecord(source);
  if (!photo) return false;
  (state.snapshots ??= []).unshift(photo);
  return true;
}

export function removePhoto(state, index) {
  if (!Number.isInteger(index) || index < 0 || !state.snapshots?.[index]) return false;
  state.snapshots.splice(index, 1);
  if (!state.snapshots.length) delete state.snapshots;
  return true;
}
