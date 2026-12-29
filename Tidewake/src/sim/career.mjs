import { commissionSilver } from './commissions.mjs';
import { freshTimes, validTimes, awardTime } from './regatta.mjs';
import { spoils } from './wrecks.mjs';
import { freshDiscoveries, validDiscoveries, settleFinds } from './discoveries.mjs';
import { freshWorld, validWorld } from './world.mjs';
import { freshRig, validRig } from './sailing.mjs';
import { landTraffic, underwriting } from './traffic.mjs';
import { makePassage } from './passage.mjs';
import { freshLegacy, validLegacy, islandReward, canSettleFinal, closeLedger, legacyLine } from './legacy.mjs';
import { freshTraining, validTraining, creditPassage } from './training.mjs';
import { freshTales, validTales, letter, resolveStory } from './tales.mjs';
// Persistent inventory uses indices. A hull keeps its own refits even while in dry dock.
export const hulls = ['sloop', 'brig', 'fluyt', 'galleon', 'spanish', 'turtle', 'treasure'];
export const modules = ['canvas', 'heavy', 'lookout', 'armor', 'hold', 'chart', 'pump', 'clinic'];
export const roles = ['scout', 'pilot', 'gunner', 'merchant', 'carpenter', 'scout', 'doctor', 'pilot'];
export const home = [0, 1, 2, 3, 2, 3, 1, 0];
export const station = [5, 0, 1, 4, 6, 2, 7, 3];
export const price = [0, 240, 310, 490, 640, 740, 970];
export const berth = [0, -1, -1, 2, 1, 3, 0];
export const requirements = [0, 1, 1, 2, 2, 2, 3];
export const favour = [0, 1, 1, 2, 3, 3, 4];
export const tonnage = [4, 5, 11, 7, 6, 4, 14];
import { count, prices, premium as demand, vesselName, freshSeas, validSeas, visit, extraFreight } from './overseas.mjs';
export const base = prices;
const row = (n, x) => Array.from({ length: n }, () => x);
const vessel = () => ({ deck: 0, room: 4, tier: row(8, 0), staff: row(8, -1) });
export function newLog() {
  return {
    seas: freshSeas(),
    tales: freshTales(),
    legacy: freshLegacy(),
    world: freshWorld(),
    discoveries: freshDiscoveries(),
    rig: freshRig(),
    times: freshTimes(),
    training: freshTraining(),
    port: 0,
    day: 0,
    gold: 165,
    owned: [0],
    line: [0],
    fleet: hulls.map(vessel),
    reputation: [1, ...row(count - 1, 0)],
    yards: row(count, 1),
    xp: [0, -1, -1, -1, -1, -1, -1, -1],
    learned: [true, false, false, false, true, false, false, false],
    found: row(count, false),
    cargo: row(count, 0),
    pressure: row(count * count, 0),
    history: [],
    pact: 0,
    prizes: 0,
    last: -1,
    sound: true,
    lang: 'zh',
    story: 0,
  };
}
export function validLog(c) {
  const int = (n, hi = 1e9, lo = 0) => Number.isInteger(n) && n >= lo && n <= hi;
  const list = (a, n, fn) => Array.isArray(a) && a.length === n && Array.from(a).every(fn);
  const unique = (a) => Array.isArray(a) && a.length > 0 && new Set(a).size === a.length;
  const seats = new Set();
  return (
    !!c &&
    validTales(c.tales) &&
    int(c.day) &&
    validWorld(c.world) &&
    validDiscoveries(c.discoveries) &&
    c.discoveries.last < c.day &&
    int(c.gold) &&
    int(c.port, count - 1) &&
    int(c.last, 7, -1) &&
    int(c.pact, 2) &&
    int(c.story, 4) &&
    int(c.prizes) &&
    ['zh', 'en'].includes(c.lang) &&
    typeof c.sound === 'boolean' &&
    unique(c.owned) &&
    c.owned.every((i) => int(i, 6)) &&
    unique(c.line) &&
    c.line.length <= 3 &&
    c.line.every((i) => c.owned.includes(i)) &&
    list(c.xp, 8, (x) => int(x, 1e8, -1)) &&
    list(c.yards, count, (x) => int(x, 3, 1)) &&
    list(c.reputation, count, (x) => int(x)) &&
    list(c.learned, 8, (x) => typeof x === 'boolean') &&
    list(c.found, count, (x) => typeof x === 'boolean') &&
    list(c.cargo, count, (x) => int(x, 150)) &&
    list(c.pressure, count * count, (x) => int(x, 20, -20)) &&
    Array.isArray(c.history) &&
    c.history.length <= 8 &&
    c.history.every((x) => typeof x === 'string' && x.length < 180) &&
    list(
      c.fleet,
      7,
      (v, i) =>
        v &&
        int(v.deck, 3) &&
        int(v.room, 7, 4) &&
        c.learned[v.deck] &&
        c.learned[v.room] &&
        list(v.tier, 8, (x) => int(x, 2)) &&
        list(
          v.staff,
          8,
          (x, m) =>
            x === -1 ||
            (int(x, 7) &&
              c.xp[x] >= 0 &&
              c.owned.includes(i) &&
              (m === v.deck || m === v.room) &&
              !seats.has(x) &&
              !!seats.add(x)),
        ),
    ) &&
    validTraining(c) &&
    validLegacy(c) &&
    validSeas(c) &&
    validRig(c) &&
    validTimes(c.times) &&
    occupied(c) <= capacity(c)
  );
}
export function power(c, i, m) {
  const s = c.fleet[i],
    id = s.staff[m];
  return 1 + s.tier[m] + (id < 0 ? 0 : (station[id] === m ? 2 : 1) + Math.min(2, Math.floor(c.xp[id] / 3)));
}
export const occupied = (c) => c.cargo.reduce((a, b) => a + b, 0);
export function capacity(c) {
  return c.line.reduce((a, i) => a + tonnage[i] + (c.fleet[i].room === 4 ? power(c, i, 4) * 2 : 0), 0);
}
export function quote(c, p, g, sell = false) {
  const tide = ((c.day * 11 + g * 13 + p * 7) % 11) + ((c.day * (3 + g) + 5 * p) % 9) - 9;
  const q = base[g] + demand(p, g) + Math.round(tide * 0.65) + c.pressure[p * count + g] + c.world.pressure[p * count + g];
  const merchant = c.line.some((i) => c.fleet[i].staff.includes(3));
  // A transaction moves the quote by two. Keep the spread wider even with both benefits.
  const buy = Math.max(7, q - (c.pact === 1 ? 2 : 0));
  // Even a guild merchant may not profit from reselling into their own +2 tick.
  return sell ? Math.max(3, Math.min(buy - 2, q - (merchant ? 5 : 8) + (c.legacy.ending === 1 ? 2 : 0))) : buy;
}
export function exchange(c, g, sell) {
  if (!Number.isInteger(g) || g < 0 || g >= count) return false;
  const q = quote(c, c.port, g, sell),
    k = c.port * count + g;
  if (sell ? c.cargo[g] < 1 : c.gold < q || occupied(c) >= capacity(c)) return false;
  c.gold += sell ? q : -q;
  c.cargo[g] += sell ? -1 : 1;
  c.pressure[k] = Math.max(-14, Math.min(14, c.pressure[k] + (sell ? -2 : 2)));
  return true;
}
export function buildable(c, i) {
  return (
    !c.owned.includes(i) &&
    (berth[i] < 0 || berth[i] === c.port) &&
    c.yards[c.port] >= requirements[i] &&
    c.reputation[c.port] >= favour[i] &&
    c.gold >= price[i]
  );
}
export function build(c, i) {
  if (!buildable(c, i)) return false;
  c.owned.push(i);
  c.gold -= price[i];
  if (c.line.length < 3) c.line.push(i);
  return true;
}
export function promote(c, i) {
  if (!c.owned.includes(i)) return false;
  const old = c.line;
  c.line = [i, ...old.filter((j) => j !== i)].slice(0, 3);
  if (capacity(c) < occupied(c)) {
    c.line = old;
    return false;
  }
  return true;
}
export function drydock(c, i) {
  const old = c.line;
  if (old.length === 1 || !old.includes(i)) return false;
  c.line = old.filter((j) => j !== i);
  if (capacity(c) < occupied(c)) {
    c.line = old;
    return false;
  }
  return true;
}
export function invest(c) {
  const p = c.port,
    cost = c.yards[p] * 100;
  if (c.gold < cost || c.yards[p] >= 3) return false;
  c.gold -= cost;
  c.yards[p]++;
  return true;
}
export function hire(c, id) {
  if (c.xp[id] >= 0 || c.port !== home[id] || c.gold < 50 || c.day < (id < 4 ? 0 : 2)) return false;
  c.gold -= 50;
  c.xp[id] = 0;
  return true;
}
export function assign(c, i, m, id) {
  const s = c.fleet[i];
  if (
    !c.owned.includes(i) ||
    (m !== s.deck && m !== s.room) ||
    !Number.isInteger(id) ||
    id < -1 ||
    id > 7 ||
    (id >= 0 && id === c.training.away) ||
    c.xp[id] < 0
  )
    return false;
  const before = c.fleet.map((v) => v.staff.slice());
  for (const v of c.fleet) v.staff = v.staff.map((k) => (k === id ? -1 : k));
  s.staff[m] = id;
  if (capacity(c) < occupied(c)) {
    c.fleet.forEach((v, j) => (v.staff = before[j]));
    return false;
  }
  return true;
}
export function refit(c, i, m) {
  const v = c.fleet[i],
    slot = m < 4 ? 'deck' : 'room',
    old = v[slot];
  if (!c.owned.includes(i) || !c.learned[m]) return false;
  if (old === m) {
    const fee = 60 + v.tier[m] * 60;
    if (c.gold < fee || v.tier[m] >= 2) return false;
    c.gold -= fee;
    v.tier[m]++;
    return true;
  }
  if (c.gold < 25) return false;
  v[slot] = m;
  if (occupied(c) > capacity(c)) {
    v[slot] = old;
    return false;
  }
  v.staff[old] = -1;
  c.gold -= 25;
  return true;
}
export function manifests(c, names) {
  return c.line.map((i) => {
    const v = c.fleet[i];
    return {
      kind: hulls[i],
      name: vesselName(c, i, names),
      mods: [modules[v.deck], modules[v.room]],
      crew: v.staff.filter((id) => id >= 0).map((id) => roles[id]),
    };
  });
}
// The engine manoeuvres use the same installed station power that the dock quotes.
export function commission(c, ships) {
  c.line.forEach((i, k) => {
    const ship = ships[k],
      v = c.fleet[i];
    for (const m of [v.deck, v.room]) {
      const n = power(c, i, m) - 1;
      switch (m) {
        case 0:
          ship.topSpeed *= 1 + 0.035 * n;
          break;
        case 1:
          ship.volley += 2 * n;
          break;
        case 2:
          ship.rangeBonus += 1.5 * n;
          break;
        case 3:
        case 7:
          ship.maxHp += n * 7;
          ship.hp = ship.maxHp;
          break;
        case 5:
          ship.assist += 0.04 * n;
          break;
        case 6:
          ship.repair += 0.16 * n;
          break;
      }
    }
  });
}
// An unresolved offer is ephemeral. No credits, cargo or flags change until accepted.
export function offer(c, dest, route) {
  let key = (Math.imul(c.day + 1, 2654435761) ^ Math.imul(1 + dest, 1597334677) ^ Math.imul(1 + route, 7919)) >>> 0;
  key = (key ^ (key >>> 16)) >>> 0;
  let event = key % 8;
  if (event === c.last) event = (event + 3) % 8;
  return { dest, route, event, seed: (key % 997) + 7, discovery: false, prizes: 0, kills: 0, salvaged: 0 };
}
export const passageFare = (route) => [48, 55, 55][route];

export function settle(c, o, choice) {
  if (!o || !canSettleFinal(c, o) || o.dest === c.port || o.paid || (choice !== 0 && choice !== 1)) return false;
  const { route, dest: p, event } = o;
  // A hull is either sunk or captured. Only sunken hulls leave salvage.
  // The strait can end before all three opponents go down.
  const { kills, prizes, salvaged = 0, escortDefeats = 0 } = o;
  if (![kills, prizes, salvaged, escortDefeats].every((n) => Number.isSafeInteger(n) && n >= 0)) return false;
  if (salvaged > kills || escortDefeats > kills + prizes) return false;
  if (o.strait && (route !== 2 || o.roam || o.finale || o.raid?.defeated)) return false;
  const limit = route !== 2 ? 0 : o.strait ? 3 : 2;
  if (!o.roam && kills + prizes > limit) return false;
  if (
    !Number.isInteger(p) ||
    p < 0 ||
    p >= count ||
    !Number.isInteger(route) ||
    route < 0 ||
    route > 2 ||
    !Number.isInteger(event) ||
    event < 0 ||
    event > 7
  )
    return false;
  if (o.finds && (o.finds.dest !== p || o.finds.mode !== route || (o.finds.landed && !o.island))) return false;
  if (
    o.roam &&
    (o.roam.docked !== true ||
      !Array.isArray(o.roam.contacts) ||
      !Array.isArray(o.roam.sites) ||
      !o.legs ||
      typeof o.legs !== 'object' ||
      Array.isArray(o.legs) ||
      !o.finds ||
      Object.entries(o.legs).some(
        ([k, l]) =>
          !l?.finds ||
          k !== String(l.finds.dest) ||
          l.finds.dest === p ||
          l.finds.mode !== route ||
          (l.finds.landed && !l.island),
      ) ||
      kills + prizes > o.roam.contacts.length + 2 ||
      o.roam.silver > o.roam.sites.length * 45 + o.roam.contacts.length * 12 ||
      o.roam.infamy > o.roam.contacts.length ||
      o.roam.day !== c.day ||
      o.roam.from !== c.port ||
      o.roam.to !== p ||
      !Number.isSafeInteger(o.roam.silver) ||
      o.roam.silver < 0 ||
      !Number.isSafeInteger(o.roam.infamy) ||
      o.roam.infamy < 0)
  )
    return false;
  const plan = makePassage(c.port, p);
  const freight = route === 0 ? (plan.freight + underwriting(c, p) + extraFreight(c)) * c.cargo[c.port] : 0;
  const boarded = o.prizes > 0,
    first = o.discovery && !c.found[p];
  // A verdict at this port affects only the next voyage.
  const passage =
    passageFare(route) +
    spoils(o) +
    commissionSilver(o) +
    (o.discovery ? 50 : 0) +
    (first ? 48 : 0) +
    (choice || (o.finale && !c.legacy.ending) ? 0 : 32) +
    islandReward(c, o) +
    (o.finale ? (c.legacy.ending ? 80 : 260) : 0) +
    (route === 1 && c.legacy.ending === 2 ? 28 : 0) +
    (c.pact === 2 && route === 1 ? 20 : 0);
  const tale = letter(c, o, c.lang),
    replied = c.tales.replies[tale.id];
  closeLedger(c, o, choice);
  const local = visit(c, o, choice);
  const result = p >= 4 ? local.result : o.finale ? legacyLine(c) : resolveStory(c, o, choice);
  if (!replied && c.tales.replies[tale.id]) c.training.relic[tale.id] = true;
  const { silver, trust } = creditPassage(c, o.talent);
  const bounty = landTraffic(c, o, plan.days);
  const finds = o.finds
    ? settleFinds(c, o.finds, o.roam ? Object.values(o.legs).map((l) => l.finds) : [])
    : { silver: 0, ids: [], blueprints: [] };
  const premium = awardTime(c, o);
  const purse = local.reward + passage + silver + freight + bounty + finds.silver + premium + (o.roam?.silver ?? 0);
  c.gold += purse;
  c.reputation[p] = Math.max(0, c.reputation[p] + 1 + choice + trust - 2 * (o.roam?.infamy ?? 0));
  c.day++;
  c.pressure = c.pressure.map((x) => Math.trunc(x * Math.pow(0.52, plan.days / 10)) || 0);
  const market = count * p + (p >= 4 ? p : event % 4);
  c.pressure[market] = Math.min(14, Math.max(-14, c.pressure[market] + (choice ? 4 : -3)));
  if (p > 0 && p < 4 && !c.pact) c.pact = choice ? 2 : 1;
  if (o.discovery) c.found[p] = true;
  const blueprint = boarded || o.kills ? 1 : route === 1 && o.discovery ? 2 : 5;
  const candidates = [
    blueprint,
    ...(o.discovery ? [6, 7, 3] : []),
    ...(o.kills || boarded ? [3, 6] : []),
    ...(c.day >= 3 ? [7, 2, 6, 3] : []),
    ...(c.day >= 6 ? [1] : []),
  ];
  const learned = candidates.find((m) => !c.learned[m]);
  if (learned !== undefined) c.learned[learned] = true;
  const partner = choice && p < 4 && !o.finale ? tale.id : -1;
  if (choice && partner >= 0 && c.xp[partner] < 0) c.xp[partner] = 0;
  c.prizes += o.prizes;
  c.port = p;
  c.last = event;
  c.story = c.tales.clues.filter(Boolean).length + Number(!!c.tales.ending);
  o.paid = true;
  return { local, purse, first, learned, partner, result, freight, bounty, finds, premium };
}
