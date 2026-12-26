// One optional way-side consignment per leg. The itinerary is a function of
// the departure seed, never of frame count, retries or the ambient RNG.
import { random2 } from '../world/noise.mjs';
import { ROAD_HALF_WIDTH, spurOffset } from '../world/geography.mjs';

// Bounds leave the horn relay, bridge entrance and wolf ambush unobstructed.
// Each local product has its own handling and dispatch requirements.
const LEGS = [
  { open: 282, start: 430, end: 735, products: [
    ['鲜茶青', 'Tea shoots', 35, 30], ['山花蜜', 'Wild honey', 31, 32]
  ] },
  { open: 2090, start: 2250, end: 2728, products: [
    ['金沙陶罐', 'Clay jars', 30, 49], ['茶盐包', 'Salt packs', 36, 46]
  ] },
  { open: 3150, start: 3300, end: 3622, products: [
    ['梅里松茸', 'Matsutake', 32, 35], ['牧场酥油', 'Yak butter', 29, 37]
  ] }
];
export const PAY = { gentle: 10, rush: 16 };
export const HANDOFF = 36;
export const DROP_SPEED = 28;
export const COAST_METRES = 6;
export const REQUIRED = .75;

export function planHaul(station, seed = 0) {
  const leg = LEGS[station];
  if (!leg) return null;
  const key = Number.isFinite(seed) ? seed >>> 0 : 0;
  const kind = random2(key, station, 7) < .5 ? 0 : 1;
  const [, , cap, limit] = leg.products[kind];
  return {
    station, seed: key, kind, cap, limit,
    open: leg.open + Math.floor(24 * random2(key, station, 17)),
    start: leg.start, end: leg.end + Math.floor(16 * random2(key, station, 31)), coast: 0,
    phase: 'waiting', mode: null, peak: 0, elapsed: 0, good: 0,
    cue: '', choiceAt: null, reason: null
  };
}

export function product(o, english) {
  return LEGS[o.station].products[o.kind][english ? 1 : 0];
}
export function chooseHaul(o, mode) {
  if (o?.phase !== 'offer' || !Object.hasOwn(PAY, mode)) return false;
  o.mode = mode;
  o.choiceAt = Math.floor(o.peak);
  o.phase = 'loaded';
  return true;
}

function finish(o, reason = null) {
  o.reason = reason;
  o.phase = reason ? 'missed' : 'won';
  return o.phase;
}

// Progress only counts once. A pause never calls this function. Waiting for
// the loading gate costs no express seconds but still uses the main contract's
// clock. Neither strategy changes vehicle handling or the existing road seals.
export function driveHaul(o, seconds, { s, kmh, offset, slip }) {
  if (!o || o.phase === 'won' || o.phase === 'missed' || o.phase === 'skipped') return;
  const previous = o.peak;
  o.peak = Math.max(s, previous);
  if (o.phase === 'waiting' && s >= o.open) o.phase = 'offer';
  if (o.phase === 'offer' && s >= o.start) o.phase = 'skipped';
  if (o.phase === 'loaded' && s >= o.start) o.phase = 'running';
  if (o.phase !== 'running') return;
  const fresh = s > previous;
  const gap = Math.min(Math.abs(offset), Math.abs(offset - spurOffset(s)));
  const road = gap <= ROAD_HALF_WIDTH && slip <= .56;
  o.elapsed += seconds;
  if (o.mode === 'gentle') {
    o.cue = !road ? 'road' : kmh > o.cap ? 'brake' : 'steady';
    if (fresh && o.cue === 'steady') {
      const gain = Math.min(s, o.end) - Math.max(previous, o.start);
      o.good += Math.max(0, Math.min(gain, kmh / 3.6 * seconds + .12));
    }
    if (s >= o.end) return finish(o, o.good >= (o.end-o.start) * REQUIRED ? null : 'rough');
  } else {
    if (o.elapsed > o.limit) return finish(o, 'late');
    const remaining = o.end - s;
    o.cue = remaining > 98 ? 'race' : !road ? 'road' : kmh > DROP_SPEED ? 'brake' : 'coast';
    // Count only fresh road inside the final stretch. One low-speed sample
    // or reversing across the line must never complete a delivery.
    if (o.cue === 'coast' && kmh >= 4 && fresh && remaining <= HANDOFF) {
      const gain = Math.min(o.end,s) - Math.max(previous,o.end-HANDOFF);
      o.coast += Math.max(0,Math.min(gain, kmh / 3.6 * seconds + .12));
      o.cue = 'handoff';
      if (o.coast >= COAST_METRES) return finish(o);
    } else if (s < previous || o.cue !== 'coast' || kmh < 4) o.coast = 0;
    if (remaining <= 0) return finish(o, 'overshot');
  }
}

// Only the last journey's three compact receipts stay on the device. No
// input histories, profiles, network telemetry or extra per-frame writes.
export function receipt(o, cargo = 72) {
  if (!o || o.phase === 'waiting') return null;
  return {
    station:o.station, kind:o.kind, seed:o.seed, mode:o.mode, outcome:o.phase,
    choiceAt:o.choiceAt, seconds:Math.round(o.elapsed*10)/10, steady:Math.floor(o.good),
    reason:o.reason, reward:o.phase === 'won' && cargo > 0 ? PAY[o.mode] : 0
  };
}

export function haulLine(r, en) {
  if (!Object.hasOwn(PAY, r?.mode) || !LEGS[r.station]?.products?.[r.kind]) return '';
  const text = en ? (r.mode === 'rush' ? 'Express' : 'Steady') : (r.mode === 'rush' ? '快送' : '稳送');
  const outcome = r.reward ? '+' + r.reward + (en ? ' vouchers' : ' 茶票') :
    en ? 'no bonus' : '无加赏';
  return product(r, en) + ' · ' + text + ' ' + outcome;
}
