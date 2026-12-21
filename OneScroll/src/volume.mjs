import { earnedSeals } from './expedition.mjs';

export const VOLUME_KEY = 'egret.onescroll.volume.v1';
const steps = ['observed', 'steleRubbed', 'inked', 'foodShared', 'foodPerfect',
  'hasVermilion', 'printed', 'vermilionPrinted', 'archStudied', 'manuscriptCollated'];
// Only reached leaves are saved. Never persist a live panel, pointer, pose or arbitrary coordinates.
const leaves = {
  observed: ['river', -3.5, 2.6, '水影入卷'],
  steleRubbed: ['river', 3.5, 2.6, '古碑已拓'],
  inked: ['river', 0, 2.2, '落墨成桥'],
  huizhou: ['huizhou', 0, 6, '已渡信安江'],
  foodShared: ['huizhou', -3.6, 3, '毛豆腐已分食'],
  hasVermilion: ['huizhou', 2.7, .8, '辰砂研成'],
  key: ['huizhou', 0, -2, '墨版已印'],
  printed: ['huizhou', 0, -2, '花青已合'],
  vermilionPrinted: ['huizhou', 0, -2, '朱砂已印'],
  archStudied: ['huizhou', -2, -6, '石坊辨纹'],
  passage: ['huizhou', 0, -9.6, '已过石坊'],
  temple: ['temple', 0, 6, '抵达南孔'],
  manuscriptCollated: ['temple', -2.4, -2, '三句校毕'],
};
export const leafTitle = volume => volume ? leaves[volume.leaf][3] : '';

export function recordVolume(s, previous, lastSeal, passage = false) {
  let leaf = previous?.leaf;
  if (s.district !== previous?.district && s.district !== 'river') leaf = s.district;
  if (s.printPass !== 'key' && !previous?.key) leaf = 'key';
  for (const id of steps) if (s[id] && !previous?.[id] && id !== 'foodPerfect') leaf = id;
  if (passage) leaf = 'passage';
  if (!leaf || (!passage && leaf === previous?.leaf)) return previous;
  return {
    version: 1, leaf, district: s.district, lastSeal, key: s.printPass !== 'key',
    ...Object.fromEntries(steps.map(id => [id, s[id]])),
    printAttempts: s.printed ? s.printAttempts : 0,
    vermilionAttempts: s.vermilionPrinted ? s.vermilionAttempts : 0,
  };
}

function valid(v) {
  if (v?.version !== 1 || !Object.hasOwn(leaves, v.leaf) || v.district !== leaves[v.leaf][0]) return false;
  if (![...steps,'key'].every(k => typeof v[k] === 'boolean')) return false;
  if ((steps.includes(v.leaf) || v.leaf === 'key') && !v[v.leaf]) return false;
  if (v.district === 'river' && (v.key || v.foodShared || v.hasVermilion || v.archStudied)) return false;
  if (v.district !== 'river' && !v.inked) return false;
  if (v.foodPerfect && !v.foodShared || v.printed && !v.key || v.vermilionPrinted && !(v.printed && v.hasVermilion)) return false;
  if ((v.district === 'temple' || v.leaf === 'passage') && !v.printed) return false;
  if (v.manuscriptCollated && v.district !== 'temple') return false;
  if (v.lastSeal !== null && !earnedSeals(v).includes(v.lastSeal)) return false;
  return [['printAttempts','printed'],['vermilionAttempts','vermilionPrinted']].every(([k, flag]) =>
    Number.isSafeInteger(v[k]) && (v[flag] ? v[k] > 0 : v[k] === 0));
}

export function restoreVolume(expedition, v) {
  if (!valid(v)) return false;
  expedition.restart();
  const [district, x, z] = leaves[v.leaf];
  const s = expedition.state;
  for (const id of steps) s[id] = v[id];
  Object.assign(s, {
    district, x, z, bridgeProgress: +s.inked, hasStamp: district !== 'river',
    printPass: s.printed && s.hasVermilion ? 'vermilion' : v.key ? 'color' : 'key',
    printProgress: +s.printed, printAttempts: v.printAttempts, vermilionAttempts: v.vermilionAttempts,
    steleWet: s.steleRubbed, steleParts: Array(3).fill(s.steleRubbed),
    pigmentGrind: s.hasVermilion ? 3 : 0, archStep: s.archStudied ? 2 : 0,
    collateStep: s.manuscriptCollated ? 3 : 0,
  });
  return true;
}

export function volumeStore(storage) {
  let available = Boolean(storage);
  let current = null;
  try {
    const raw = storage.getItem(VOLUME_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (valid(parsed)) current = parsed;
      } catch { /* Ignore damaged data without touching the album. */ }
    }
  } catch { available = false; }
  return {
    get available() { return available; },
    get current() { return current; },
    save(volume) {
      if (current === volume) return;
      current = volume;
      try {
        if (current) storage.setItem(VOLUME_KEY, JSON.stringify(current));
        else storage.removeItem(VOLUME_KEY);
      } catch { available = false; }
    }
  };
}
