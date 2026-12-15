// Keep the album inside the current term. Branch saves and replays therefore
// take their own copies, including the dye channels as they were on that day.
import { setFinish } from './art/avatar-finishes.mjs';
import { HEROINE_IDS } from './data/cast.mjs';
import { CLOTHES, HAIRSTYLES } from './data/items.mjs';

export const LOOK_SLOTS = 3;
const owners = ['hero', ...HEROINE_IDS];
const garmentSlots = ['top', 'bottom', 'dress', 'outer', 'shoes', 'legs'];
const validColour = c => typeof c === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
const channels = list => Array.isArray(list)
  ? list.slice(0, 2).map(c => validColour(c) ? c : null) : [];
const actorFor = (state, who) => who === 'hero' ? state.hero : state.girls[who];
const validIndex = index => Number.isInteger(index) && index >= 0 && index < LOOK_SLOTS;

// A memory keeps even an unequipped dye for a date-specific preset. Do
// not resolve it against today's wardrobe when the player replays a scene.
export function rememberLook({ wear, dyes, hair, finish }) {
  const snapshot = structuredClone({ wear, dyes, ...(hair && { hair }) });
  setFinish(snapshot, finish);
  return snapshot;
}

export function cleanLook(source, hero) {
  const raw = source?.wear;
  if (!raw?.shoes || (raw.dress ? raw.top || raw.bottom : !raw.top || !raw.bottom)) return null;
  const wear = { acc: [] }, dyes = {}, zones = new Set();
  function insert(piece, slot) {
    const id = piece?.id, def = typeof id === 'string' && Object.hasOwn(CLOTHES, id) && CLOTHES[id];
    if (!def || def.slot !== slot || (hero && def.only === 'f')) return false;
    const c = channels(piece.c);
    const copy = c.some(Boolean) ? { id, c } : { id };
    if (slot === 'acc') {
      if (zones.has(def.zone)) return false;
      zones.add(def.zone);
      wear.acc.push(copy);
    } else wear[slot] = copy;
    const ink = channels(source.dyes?.[id]).slice(0, def.singleDye ? 1 : 2);
    if (ink.some(Boolean)) dyes[id] = ink;
    return true;
  }
  for (const key of garmentSlots) if (raw[key] && !insert(raw[key], key)) return null;
  if (raw.acc != null && (!Array.isArray(raw.acc) || !raw.acc.every(item => insert(item, 'acc')))) return null;
  const result = { wear, dyes };
  setFinish(result, source.finish);
  if (hero) {
    const { bangs, color } = source.hair ?? {};
    if (typeof bangs !== 'string' || !Object.hasOwn(HAIRSTYLES, bangs) || !validColour(color)) return null;
    result.hair = { bangs, color };
  }
  return result;
}

/** Validate optional data independently. One corrupt slot cannot erase another. */
export function normalizeLookbook(state) {
  for (const who of owners) {
    const actor = who === 'hero' ? state.hero : state.girls?.[who];
    if (actor && typeof actor === 'object' && Object.hasOwn(actor, 'finish')) setFinish(actor, actor.finish);
  }
  if (!Object.hasOwn(state, 'lookbook')) return state;
  const book = {};
  for (const who of owners) {
    const row = state.lookbook?.[who];
    if (!Array.isArray(row?.slots)) continue;
    const slots = Array.from({ length: LOOK_SLOTS }, (_, i) => cleanLook(row.slots[i], who === 'hero'));
    if (!slots.some(Boolean)) continue;
    const star = validIndex(row.star) && slots[row.star] ? row.star : null;
    book[who] = { slots, star };
  }
  if (Object.keys(book).length) state.lookbook = book;
  else delete state.lookbook;
  return state;
}

export function saveLook(state, who, index) {
  if (!owners.includes(who) || !validIndex(index)) return false;
  const entry = cleanLook(actorFor(state, who), who === 'hero');
  if (!entry) return false;
  const book = (state.lookbook ??= {});
  const row = (book[who] ??= { slots: Array(LOOK_SLOTS).fill(null), star: null });
  row.slots[index] = entry;
  return true;
}

export function starLook(state, who, index) {
  const row = state.lookbook?.[who];
  if (!owners.includes(who) || !validIndex(index) || !row?.slots[index]) return false;
  row.star = row.star === index ? null : index;
  return true;
}

export function loadLook(state, who, index, closet) {
  if (!owners.includes(who) || !validIndex(index)) return false;
  const entry = cleanLook(state.lookbook?.[who]?.slots[index], who === 'hero');
  if (!entry) return false;
  const actor = actorFor(state, who);
  const pieces = [...garmentSlots.map(k => entry.wear[k]).filter(Boolean), ...entry.wear.acc];
  // A gift may be borrowed for a scene. Never grant it via the album.
  if (!pieces.every(piece => closet.includes(piece.id))) return false;
  if (entry.hair && !actor.hairs?.[entry.hair.bangs]) return false;
  actor.wear = entry.wear;
  setFinish(actor, entry.finish);
  if (entry.hair) Object.assign(actor.hair, entry.hair);
  actor.dyes ??= {};
  for (const piece of pieces) {
    if (entry.dyes[piece.id]) actor.dyes[piece.id] = entry.dyes[piece.id];
    else delete actor.dyes[piece.id];
  }
  return true;
}
