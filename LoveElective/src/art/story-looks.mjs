import { cleanFinish } from './avatar-finishes.mjs';
import { HERO, HEROINES } from '../data/cast.mjs';

const activityLooks = {
  linxia: [{ name: 'pool', slot: 'dress', garment: 'swim-onepiece' }],
  tangmi: [{ name: 'pajama', slot: 'top', garment: 'pajama-top' }],
  bailu: [
    { name: 'lounge', slot: 'outer', garment: 'lounge-robe' },
    { name: 'stargazing', slot: 'outer', garment: 'cardigan' },
  ],
};
const slots = ['dress', 'outer', 'top', 'bottom', 'legs', 'shoes'];
const visiblePieces = [['dress', 9], ['outer', 7], ['top', 5], ['bottom', 2]];

function coloredPiece(piece, dyes) {
  const colors = dyes?.[piece.id];
  const c = [0, 1].map(channel => typeof colors?.[channel] === 'string' ? colors[channel] : piece.c?.[channel]);
  return c.some(Boolean) ? { id: piece.id, c } : { id: piece.id };
}

function dressed(wear, dyes) {
  const result = {};
  for (const slot of slots) if (wear[slot]) result[slot] = coloredPiece(wear[slot], dyes);
  result.acc = (wear.acc ?? []).map(piece => coloredPiece(piece, dyes));
  return result;
}

/** Detached display data. Older saves can carry colour only on the item,
 * newer ones also remember it in the owner's dye book. Never borrow another
 * actor's palette or look up a replay against today's inventory. */
export function characterSpec(id, expr = 'normal', state) {
  const hero = id === 'hero';
  const profile = hero ? HERO : HEROINES[id];
  if (!profile) return { id, expr };
  const actor = hero ? state?.hero : state?.girls?.[id];
  const defaults = hero ? HERO.wear : profile.outfits.uniform;
  return {
    ...profile.look, id, expr, finish: cleanFinish(actor?.finish),
    hair: { ...profile.look.hair, ...actor?.hair },
    wear: dressed(actor?.wear ?? defaults, actor?.dyes),
  };
}

/** A story may reserve a costume for two people. An explicit fitting wins
 * over the suggested date outfit, including an otherwise unchanged uniform
 * with one accessory or dye. The suggested outfit stays local to the scene. */
export function sceneSpec(spec, { snapshot, occasion, dyes } = {}) {
  if (snapshot?.wear) spec = {
    ...spec,
    hair: { ...spec.hair, ...snapshot.hair },
    wear: dressed(snapshot.wear, snapshot.dyes),
    finish: cleanFinish(snapshot.finish),
  };
  const presets = HEROINES[spec.id]?.outfits;
  if (occasion === 'date' && presets && JSON.stringify(spec.wear) === JSON.stringify(dressed(presets.uniform))) {
    return { ...spec, wear: dressed(presets.date, snapshot?.wear ? snapshot.dyes : dyes) };
  }
  return spec;
}

/** Key only visible properties. Unequipped dyes, affinity and other
 * simulation data must not cause another texture upload. */
export function avatarKey(spec) {
  return JSON.stringify([spec.id, spec.sex, spec.skin, spec.eye, spec.hair, spec.wear, spec.expr, spec.finish]);
}

export function storyLook({ id, wear }) {
  const outfits = HEROINES[id]?.outfits;
  if (!wear || !outfits) return { name: id };

  const activity = activityLooks[id]?.find(look => wear[look.slot]?.id === look.garment);
  if (activity) return { name: `${id}-${activity.name}`, colors: wear[activity.slot].c };

  // A full dress takes precedence over the jacket shared by multiple sets.
  // Mixed outfits select a painted upper-body silhouette, never a mannequin.
  let best = 'uniform';
  let weight = 0;
  for (const name of ['uniform', 'casual', 'date']) {
    const outfit = outfits[name];
    const score = visiblePieces.reduce((sum, [slot, points]) =>
      sum + (outfit[slot]?.id && outfit[slot].id === wear[slot]?.id ? points : 0), 0);
    if (score > weight) {
      best = name;
      weight = score;
    }
  }
  return { name: best === 'uniform' ? id : `${id}-${best}` };
}
