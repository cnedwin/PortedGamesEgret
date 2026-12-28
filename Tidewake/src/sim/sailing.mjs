// Plans belong to the fleet. A cut of cloth stays with its hull, even in dry dock.
import { capacity, hulls, occupied, power, tonnage } from './career.mjs';
import { hullStats } from './naval.mjs';

// Game tonnes per lot, in the same order as the market. One slot can always
// take the heaviest lot, so the existing capacity check still protects the load line.
import { weights, rigFactor } from './overseas.mjs';
export const cargoWeights = weights;
const slotWeight = Math.max(...cargoWeights);
export const sails = [
  {
    name: ['平纹帆', 'Plain weave'],
    detail: ['航速与舵效均衡', 'Standard speed and helm'],
    unlock: ['自带图纸', 'Standard plan'],
    price: 0,
    speed: 0,
    drag: 1,
    helm: 0,
    available: () => true,
  },
  {
    name: ['轻燕帆', 'Swallow'],
    detail: ['空载快 10% · 载重减速多 60% · 舵效 −6%', 'Speed +10% · load drag +60% · helm −6%'],
    unlock: ['各港有售', 'Available in every port'],
    price: 72,
    speed: 0.1,
    drag: 1.6,
    helm: -0.06,
    available: () => true,
  },
  {
    name: ['丰载帆', 'Freighter'],
    detail: ['空载慢 4% · 载重减速少 55% · 舵效 −10%', 'Speed −4% · load drag −55% · helm −10%'],
    unlock: ['完成 1 次航行', 'Finish one voyage'],
    price: 116,
    speed: -0.04,
    drag: 0.45,
    helm: -0.1,
    available: (c) => c.day >= 1,
  },
  {
    name: ['回旋帆', 'Tacking sail'],
    detail: ['航速 −3% · 舵效 +20%', 'Speed −3% · helm +20%'],
    unlock: ['勘察 2 处奇观', 'Survey two landmarks'],
    price: 144,
    speed: -0.03,
    drag: 1,
    helm: 0.2,
    available: (c) => c.found.filter(Boolean).length >= 2,
  },
];

export function freshRig() {
  return { plans: sails.map((_, id) => id === 0), fitted: Array(hulls.length).fill(0) };
}
const isSail = (id) => Number.isInteger(id) && id >= 0 && id < sails.length;
export function validRig(c) {
  const r = c?.rig;
  if (!Array.isArray(r?.plans) || r.plans.length !== sails.length || !r.plans[0]) return false;
  if (!Array.isArray(r.fitted) || r.fitted.length !== hulls.length) return false;
  return (
    Array.from(r.plans).every((own, id) => typeof own === 'boolean' && (!own || sailUnlocked(c, id))) &&
    Array.from(r.fitted).every((id, hull) => isSail(id) && r.plans[id] && (!id || c.owned.includes(hull)))
  );
}
export function sailUnlocked(c, id) {
  return isSail(id) && sails[id].available(c);
}
export function canBuySail(c, id) {
  return sailUnlocked(c, id) && !c.rig.plans[id] && c.gold >= sails[id].price;
}
export function buySail(c, id) {
  if (!canBuySail(c, id)) return false;
  c.gold -= sails[id].price;
  c.rig.plans[id] = true;
  return true;
}
export function equipSail(c, hullIndex, sailId) {
  if (!c.owned.includes(hullIndex) || !isSail(sailId) || !c.rig.plans[sailId]) return false;
  c.rig.fitted[hullIndex] = sailId;
  return true;
}

// Full-load speed loss and extra immersion in metres for each keel. A
// broad cargo hull tolerates freight better than a light dispatch boat.
const resistance = [0.33, 0.3, 0.22, 0.27, 0.28, 0.24, 0.21];
const immersion = [0.24, 0.28, 0.34, 0.31, 0.33, 0.26, 0.39];
// Additional equipment above the stock sail and hold, in module order.
const fittingDrag = [0, 0.035, 0.01, 0.06, 0, 0.005, 0.02, 0.03];

export function speedReport(c, hullIndex, sailId = c.rig.fitted[hullIndex]) {
  const i = hullIndex;
  if (!Number.isInteger(i) || !hulls[i] || !isSail(sailId)) throw new RangeError('Unknown hull or sail');
  const v = c.fleet[i],
    cloth = sails[sailId];
  const base = hullStats(hulls[i]).speed;
  // Match makeShip's canvas factor and commission's tier + station factor.
  const canvas = v.deck === 0 ? 1.12 * (1 + 0.035 * (power(c, i, 0) - 1)) : 1;
  const drag = (m) => fittingDrag[m] * (1 + 0.2 * v.tier[m]);
  const equipment = drag(v.deck) + drag(v.room);
  const outfitted = base * canvas * (1 - equipment) * rigFactor(c, i);
  const slots = tonnage[i] + (v.room === 4 ? 2 * power(c, i, 4) : 0);
  const share = c.line.includes(i) ? slots / capacity(c) : 0;
  const weight = share * c.cargo.reduce((sum, n, g) => sum + n * cargoWeights[g], 0);
  const loadLine = slots * slotWeight;
  const load = Math.min(1, weight / loadLine);
  const loss = resistance[i] * load * (0.7 + 0.3 * load);
  const empty = outfitted * (1 + cloth.speed);
  const topSpeed = empty * (1 - loss * cloth.drag);
  const fitted = sails[c.rig.fitted[i]];
  const current = outfitted * (1 + fitted.speed) * (1 - loss * fitted.drag);
  return {
    base,
    sailId,
    sail: empty - outfitted,
    fit: outfitted - base,
    helm: cloth.helm,
    capacity: slots,
    units: share * occupied(c),
    weight,
    loadLine,
    load,
    draft: immersion[i] * (load + equipment),
    empty,
    topSpeed,
    delta: topSpeed - base,
    change: topSpeed - current,
  };
}

// After commission, before captain orders or a companion's departure bonus.
// Use the report directly so the canvas bonus cannot be applied twice.
export function applySailing(c, ships) {
  c.line.forEach((i, k) => {
    const s = ships[k],
      r = speedReport(c, i);
    s.helm *= (1 + r.helm) / (1 + (sails[s.sailId]?.helm ?? 0));
    s.topSpeed = r.topSpeed;
    s.draft = r.draft;
    s.sailId = r.sailId;
  });
}
