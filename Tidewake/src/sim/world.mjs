// Off-screen traffic shares the player's routes and clock. Only receipts on
// arrival commit a world. Everything needed to resume a day lives in this log.
import { count, prices as base, premium, regionOf } from './overseas.mjs';
import { culture } from './cultures.mjs';
import { ports, route, locate, neighbors } from './routes.mjs';
import { makePassage } from './passage.mjs';
import { words } from '../i18n.mjs';

const zh = words('zh'),
  en = words('en');
const names = [
  ['素月商行', 'Moonwake'],
  ['千帆社', 'Thousand Sails'],
  ['金桐行', 'Golden Paulownia'],
  ['飞燕船团', 'Swifts'],
  ['墨鸢舰队', 'Ink Kites'],
];
// Patrols move along the same coast-checked sea lanes as merchantmen.
const patrols = [
  ['赤礁帮', 'Red Reef', 0, 2, 0.1, 0.27],
  ['雾鳗众', 'Mist Eels', 3, 0, 0.1, 0.26],
  ['断桅盟', 'Broken Masts', 1, 3, 0.1, 0.27],
];
for (let p = 4; p < count; p += 2) patrols.push([culture(p).pirate, culture(p, 'en').pirate, p, p + 1, 0.12, 0.3]);
export const shipyardCosts = Object.freeze([0, 240, 310, 490, 640, 740, 970]);
const berth = [0, -1, -1, 2, 1, 3, 0],
  requirements = [0, 1, 1, 2, 2, 2, 3],
  favour = [0, 1, 1, 2, 3, 3, 4];
const tonnage = [4, 5, 11, 7, 6, 4, 14];
const force = [10, 14, 12, 19, 24, 22, 21];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const matrix = () => names.map(() => names.map(() => 0));
const limit = 1e9;
const angles = Math.PI / 180;
const ledgerLimit = 16;
export function distanceNM(a, b) {
  const h =
    Math.sin(((a[1] - b[1]) * angles) / 2) ** 2 +
    Math.cos(a[1] * angles) * Math.cos(b[1] * angles) * Math.sin(((a[0] - b[0]) * angles) / 2) ** 2;
  return 6880.139 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function stance(n) {
  return n >= 40 ? 'ally' : n <= -40 ? 'enemy' : 'neutral';
}
export function position(f) {
  return locate(route(f.port, f.to), f.progress);
}
const distanceLevel = (f) =>
  f.id < 3
    ? Math.min(6, Math.floor(distanceNM(ports[0], position(f)) / 255))
    : Math.min(6, 2 + Math.floor(distanceNM(ports[0], position(f)) / 1700));
export function strength(f) {
  if (f.pirate) return 8 + distanceLevel(f) * 7;
  return Math.max(1, f.line.reduce((n, id) => n + force[id], 0) + f.level * 3 - f.damage);
}
export function fleetCapacity(f) {
  return f.line.reduce((n, id) => n + tonnage[id] + 2, 0);
}
const occupied = (f) => f.cargo.reduce((n, q) => n + q, 0);

export function freshWorld() {
  const fleets = names.map(([zh, en], id) => ({
    id,
    zh,
    en,
    pirate: false,
    port: 0,
    to: 0,
    progress: 0,
    gold: 165,
    owned: [0],
    line: [0],
    cargo: Array(count).fill(0),
    yards: Array(count).fill(1),
    reputation: [1, ...Array(count - 1).fill(0)],
    level: 0,
    visits: 0,
    affinity: 0,
    damage: 0,
    wins: 0,
    losses: 0,
    deals: 0,
  }));
  const pirates = patrols.map(([zh, en, port, to, lo, hi], id) => {
    const f = { id, zh, en, pirate: true, port, to, progress: (lo + hi) / 2, level: 0, affinity: -100, disabled: 0 };
    f.level = distanceLevel(f);
    return f;
  });
  return {
    day: 0,
    seed: 1749781,
    fleets,
    pirates,
    news: [],
    relations: matrix(),
    pressure: Array(count * count).fill(0),
    meetings: matrix(),
  };
}

const int = (v, hi = limit, lo = 0) => Number.isInteger(v) && v >= lo && v <= hi;
const validList = (a, n, fn) => Array.isArray(a) && a.length === n && Array.from(a).every(fn);
const uniqueShips = (list, max) =>
  Array.isArray(list) &&
  list.length > 0 &&
  list.length <= max &&
  new Set(list).size === list.length &&
  Array.from(list).every((i) => int(i, 6));
const proportion = (n) => Number.isFinite(n) && n >= 0 && n < 1;
const compact = (t) => typeof t === 'string' && t.length > 0 && t.length <= 200;
const validRelation = (n) => int(n, 100, -100);
function validFleet(f, i) {
  return (
    !!f &&
    f.id === i &&
    f.zh === names[i][0] &&
    f.en === names[i][1] &&
    f.pirate === false &&
    int(f.port, count - 1) &&
    int(f.to, count - 1) &&
    proportion(f.progress) &&
    (f.to !== f.port || f.progress === 0) &&
    int(f.gold) &&
    uniqueShips(f.owned, 7) &&
    f.owned.includes(0) &&
    uniqueShips(f.line, 3) &&
    f.line.every((h) => f.owned.includes(h)) &&
    validList(f.cargo, count, (k) => int(k, 40)) &&
    occupied(f) <= fleetCapacity(f) &&
    validList(f.yards, count, (k) => int(k, 3, 1)) &&
    validList(f.reputation, count, (k) => int(k)) &&
    int(f.level, 6) &&
    validRelation(f.affinity) &&
    int(f.damage, 9) &&
    [f.visits, f.wins, f.losses, f.deals].every((k) => int(k))
  );
}
function validRaider(f, i) {
  const [zh, en, port, to, lo, hi] = patrols[i];
  return (
    !!f &&
    f.pirate === true &&
    f.id === i &&
    f.zh === zh &&
    f.en === en &&
    f.port === port &&
    f.to === to &&
    proportion(f.progress) &&
    f.progress >= lo - 1e-8 &&
    f.progress <= hi + 1e-8 &&
    f.level === distanceLevel(f) &&
    f.affinity === -100 &&
    int(f.disabled)
  );
}
export function validWorld(w) {
  return (
    !!w &&
    int(w.day) &&
    int(w.seed, 0xffffffff) &&
    validList(w.fleets, names.length, validFleet) &&
    validList(w.pirates, patrols.length, validRaider) &&
    validList(w.pressure, count * count, (n) => int(n, 6, -6)) &&
    [w.relations, w.meetings].every((m, k) =>
      validList(m, names.length, (row, i) =>
        validList(
          row,
          names.length,
          (n, j) => (k === 0 ? validRelation(n) : int(n, w.day)) && (i === j ? n === 0 : n === m[j]?.[i]),
        ),
      ),
    ) &&
    Array.isArray(w.news) &&
    w.news.length <= ledgerLimit &&
    Array.from(w.news).every(
      (story, i) =>
        !!story &&
        int(story.day, w.day) &&
        (!i || story.day >= w.news[i - 1].day) &&
        compact(story.zh) &&
        compact(story.en) &&
        compact(story.kind),
    )
  );
}

// The nearest point is measured on the drawn line. Bracket it by sampling
// the whole route, then refine inside that interval at strait scale.
const tracks = new Map();
export function nearestOnRoute(path, point, radius) {
  if (!path.nm) return null;
  let stops = tracks.get(path);
  if (!stops) {
    const n = Math.ceil(path.nm / 12);
    stops = Array.from({ length: n + 1 }, (_, i) => locate(path, i / n));
    // Paths stay in the routing cache. Keep only recent fine-grained
    // searches, rather than retaining thousands of samples per port pair.
    if (tracks.size >= 8) tracks.delete(tracks.keys().next().value);
    tracks.set(path, stops);
  }
  let best = Infinity,
    index = 0;
  for (let i = 0; i < stops.length; i++) {
    const d = distanceNM(stops[i], point);
    if (d < best) {
      best = d;
      index = i;
    }
  }
  // A sample can be up to six nautical miles from the closest point.
  if (best > radius + 7) return null;
  const n = stops.length - 1;
  let left = Math.max(0, (index - 1) / n),
    right = Math.min(1, (index + 1) / n);
  for (let i = 0; i < 19; i++) {
    const a = (2 * left + right) / 3,
      b = (left + 2 * right) / 3;
    if (distanceNM(locate(path, a), point) < distanceNM(locate(path, b), point)) right = b;
    else left = a;
  }
  const fraction = (left + right) / 2;
  const distance = distanceNM(locate(path, fraction), point);
  return distance <= radius ? { fraction, distance } : null;
}
export function pirateRisk(w, from, to) {
  if (from === to) return null;
  const path = route(from, to);
  if (from >= 4 || to >= 4) {
    const patrol = w.pirates[3 + regionOf(to >= 4 ? to : from)];
    if (patrol.disabled) return null;
    const contact = nearestOnRoute(path, position(patrol), 36);
    return { id: patrol.id, strength: strength(patrol), ...(contact ?? { contract: true, fraction: to >= 4 ? 0.8 : 0.2 }) };
  }
  let first = null;
  for (const p of w.pirates) {
    if (p.disabled || p.id >= 3) continue;
    const hit = nearestOnRoute(path, position(p), 36);
    if (hit && (!first || hit.fraction < first.fraction)) first = { id: p.id, strength: strength(p), ...hit };
  }
  return first;
}

function random(w) {
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}
function report(w, kind, zh, en) {
  if (w.news.length >= ledgerLimit) w.news.shift();
  w.news.push({ day: w.day, kind, zh, en });
}
function revenue(f, amount) {
  f.gold = Math.min(limit, f.gold + amount);
}
function price(w, p, g, sell) {
  const tide = ((w.day * 11 + g * 13 + p * 7) % 11) + ((w.day * (3 + g) + 5 * p) % 9) - 9;
  const q = base[g] + premium(p, g) + Math.round(tide * 0.65) + w.pressure[p * count + g];
  return sell ? Math.max(3, q - 8) : Math.max(7, q);
}
function balance(w, p, g, delta) {
  const key = p * count + g;
  w.pressure[key] = clamp(w.pressure[key] + delta, -6, 6);
}
function destination(w, f) {
  // Each house has an opening contract. After that, compare margin per day,
  // missing yard access and demand for a hull from a particular home port.
  if (!f.visits) return [3, 2, 1, 3, 1][f.id];
  let result = 0,
    best = -Infinity;
  for (const p of neighbors(f.port)) {
    if (f.port === p) continue;
    const plan = makePassage(f.port, p);
    const profit = price(w, p, f.port, true) - price(w, f.port, f.port, false) + plan.freight;
    const need = berth.some((v, k) => v === p && !f.owned.includes(k));
    const score =
      (profit / plan.days) * 1.44 + random(w) * 4 + (need ? 1.4 : 0) + (f.visits % 4 === 2 ? 13 : 3) / (1 + f.reputation[p]);
    if (score > best) {
      result = p;
      best = score;
    }
  }
  return result;
}
function equip(w, f) {
  const p = f.port;
  // Keep some working capital so an upgrade cannot permanently end trading.
  const spare = f.gold - 100;
  const order = f.id % 2 ? [1, 2, 4, 3, 5, 6] : [2, 1, 3, 5, 4, 6];
  const i = order.find(
    (k) =>
      !f.owned.includes(k) &&
      (berth[k] < 0 || berth[k] === p) &&
      f.yards[p] >= requirements[k] &&
      f.reputation[p] >= favour[k] &&
      spare >= shipyardCosts[k],
  );
  if (i !== undefined) {
    f.gold -= shipyardCosts[i];
    f.owned.push(i);
    f.line = [i, ...f.line].slice(0, 3);
    report(
      w,
      'ship',
      f.zh + '在' + zh.ports[p] + '造了' + zh.ships[i],
      f.en + ' built a ' + en.ships[i] + ' at ' + en.ports[p],
    );
  } else if (
    ((f.owned.length >= 2 && f.level >= 3) || (f.owned.length >= 2 && !f.yards.some((k) => k > 1))) &&
    f.yards[p] < 3 &&
    spare >= f.yards[p] * 100
  ) {
    f.gold -= 100 * f.yards[p];
    f.yards[p]++;
    report(
      w,
      'yard',
      f.zh + '投资' + zh.ports[p] + '船厂至 ' + f.yards[p] + ' 级',
      f.en + ' expanded ' + en.ports[p] + ' yard to ' + f.yards[p],
    );
  } else if (f.visits >= 2 && f.level < 6 && spare >= 60 * (f.level + 1)) {
    f.gold -= 60 * (f.level + 1);
    f.level++;
    report(w, 'upgrade', f.zh + '改装舰队至 ' + f.level + ' 级', f.en + ' refitted its fleet to level ' + f.level);
  }
}
function depart(w, f) {
  f.to = destination(w, f);
  const g = f.port;
  // Leave one berth for buying goods from another ship at sea.
  const free = fleetCapacity(f) - 1;
  while (occupied(f) < free) {
    const cost = price(w, g, g, false);
    if (f.gold < cost + 25) break;
    f.gold -= cost;
    f.cargo[g]++;
    balance(w, g, g, 1);
  }
}
function arrive(w, f) {
  const p = f.to,
    plan = makePassage(f.port, p);
  const cash = 48 + plan.freight * f.cargo[f.port];
  revenue(f, cash);
  for (let g = 0; g < count; g++) {
    while (f.cargo[g] > 0) {
      revenue(f, price(w, p, g, true));
      f.cargo[g]--;
      balance(w, p, g, -1);
    }
  }
  f.visits = Math.min(limit, f.visits + 1);
  f.reputation[p] = Math.min(limit, f.reputation[p] + 1);
  f.port = p;
  f.progress = 0;
  const cost = Math.min(f.damage * 3, f.gold);
  f.gold -= cost;
  f.damage -= Math.floor(cost / 3);
  // A trading house distributes a dividend out of excess working capital.
  // This limits mature fleets' reserves without a hard ceiling on earnings.
  f.gold -= Math.floor(Math.max(0, f.gold - 1450) * 0.08);
  equip(w, f);
}
function diplomatic(w, a, b, delta) {
  const previous = w.relations[a.id][b.id];
  const next = clamp(previous + delta, -100, 100);
  w.relations[b.id][a.id] = w.relations[a.id][b.id] = next;
  if (stance(previous) === stance(next)) return;
  const pair = a.zh + '与' + b.zh,
    duo = a.en + ' & ' + b.en;
  if (next >= 40) report(w, 'ally', pair + '缔结同盟', duo + ' formed an alliance');
  else if (next <= -40) report(w, 'enemy', pair + '宣战', duo + ' declared war');
  else
    report(
      w,
      'peace',
      pair + (previous < 0 ? '达成停战' : '解除同盟'),
      duo + (previous < 0 ? ' signed a truce' : ' parted ways'),
    );
}
function barter(w, a, b) {
  // Transfer one actual cargo unit at a negotiated price. A convoy may
  // resell it at its next port, but the transaction never creates goods.
  for (const [seller, buyer] of [
    [a, b],
    [b, a],
  ]) {
    if (occupied(buyer) >= fleetCapacity(buyer)) continue;
    const g = seller.cargo.findIndex((n, g) => n > 0 && g !== buyer.to);
    if (g < 0) continue;
    const coins = base[g];
    if (buyer.gold < coins) continue;
    buyer.gold -= coins;
    revenue(seller, coins);
    seller.cargo[g]--;
    buyer.cargo[g]++;
    seller.deals = Math.min(limit, seller.deals + 1);
    buyer.deals = Math.min(limit, buyer.deals + 1);
    report(
      w,
      'trade',
      seller.zh + '向' + buyer.zh + '出售' + zh.goods[g] + '  ' + coins + ' 银',
      seller.en + ' sold ' + en.goods[g] + ' to ' + buyer.en + ' for ' + coins + ' S',
    );
    return true;
  }
  return false;
}
function outcome(w, who, other) {
  const loss = Math.min(who.gold, Math.ceil(who.gold * 0.12), 70);
  who.gold -= loss;
  who.damage = Math.min(9, who.damage + 3);
  who.losses = Math.min(limit, who.losses + 1);
  if (!other.pirate) {
    revenue(other, loss);
    other.wins = Math.min(limit, other.wins + 1);
  }
  report(
    w,
    'battle',
    other.zh + '击退' + who.zh + '，夺银 ' + loss,
    other.en + ' defeated ' + who.en + ' for ' + loss + ' S',
  );
}
// One nearby ally can escort each side. A distant ally, or a third ship
// allied with both parties to a fight, does not affect this engagement.
function supported(w, a, b, nearby) {
  let escort = 0;
  for (const f of w.fleets) {
    if (f === a || f === b || w.relations[a.id][f.id] < 40) continue;
    if (!b.pirate && w.relations[b.id][f.id] >= 40) continue;
    if (distanceNM(nearby[a.id], nearby[f.id]) <= 40) escort = Math.max(escort, strength(f));
  }
  return strength(a) + escort * 0.25;
}
function meet(w, a, b, nearby) {
  const i = a.id,
    j = b.id,
    score = w.relations[i][j];
  w.meetings[i][j] = w.meetings[j][i] = w.day;
  const rival = i === 4 || j === 4;
  // Established rivals with stale feuds can broker a commercial truce.
  if (
    a.visits &&
    b.visits &&
    (a.deals < Math.floor(a.visits / 12) || b.deals < Math.floor(b.visits / 12)) &&
    (score > -40 || random(w) < 0.5)
  ) {
    if (score <= -40) diplomatic(w, a, b, 65);
    if (barter(w, a, b)) {
      diplomatic(w, a, b, 30);
      return;
    }
  }
  if (score <= -40 && random(w) < 0.19) {
    diplomatic(w, a, b, 65);
    return;
  }
  if (score >= 40 && random(w) < 0.11) {
    diplomatic(w, a, b, -64);
    return;
  }
  if (score <= -40 || (score < 40 && random(w) < (rival ? (a.visits && b.visits ? 0.38 : 0.73) : 0.21))) {
    const aWins =
      supported(w, a, b, nearby) * (0.75 + random(w) * 0.5) >= supported(w, b, a, nearby) * (0.75 + random(w) * 0.5);
    outcome(w, aWins ? b : a, aWins ? a : b);
    diplomatic(w, a, b, -52);
  } else {
    const traded = barter(w, a, b);
    // After first port calls the partners can also buy a return consignment.
    if (traded && a.visits && b.visits) barter(w, b, a);
    diplomatic(w, a, b, traded ? 44 : 15);
  }
}

// Compare the separation at the same time within the day, including ships
// moving in opposite directions which may have swapped places by sundown.
function crossing(a, b, c, d) {
  const scale = Math.cos((a[1] + b[1] + c[1] + d[1]) * angles * 0.25);
  const arc = (angle) => ((angle + 900) % 360) - 180;
  const x = arc(a[0] - c[0]) * scale,
    y = a[1] - c[1];
  const vx = arc(b[0] - a[0] - (d[0] - c[0])) * scale,
    vy = b[1] - d[1] - y;
  const t = clamp(-(x * vx + y * vy) / (vx * vx + vy * vy || 1), 0, 1);
  return Math.hypot(x + t * vx, y + t * vy) * 60;
}
// Split the day into quarters so a turn around the Malay peninsula is
// represented on both paths. Never infer a meeting from route IDs alone.
function transit(f, from) {
  const path = route(f.port, f.to),
    delta = f.progress - from;
  return [0, 0.25, 0.5, 0.75, 1].map((t) => locate(path, from + delta * t));
}
function approach(a, b, radius) {
  for (let n = 1; n < a.length; n++) if (crossing(a[n - 1], a[n], b[n - 1], b[n]) <= radius) return n;
  return 0;
}
function tick(w) {
  w.day++;
  for (let i = 0; i < w.pressure.length; i++) w.pressure[i] -= Math.sign(w.pressure[i]);
  const raiders = [];
  for (const p of w.pirates) {
    const from = p.progress;
    const [, , , , lo, hi] = patrols[p.id];
    p.progress = lo + (hi - lo) * (0.5 + 0.5 * Math.sin(w.day * (0.47 + p.id * 0.08)));
    raiders.push(transit(p, from));
    p.level = distanceLevel(p);
    if (p.disabled) p.disabled--;
  }
  const paths = [];
  for (const f of w.fleets) {
    if (f.port === f.to) depart(w, f);
    const from = f.progress;
    const trip = makePassage(f.port, f.to);
    f.progress = Math.min(1, f.progress + 1 / trip.days);
    paths.push(transit(f, from));
  }

  for (const a of w.fleets) {
    const i = a.id;
    for (let j = i + 1; j < w.fleets.length; j++) {
      const last = w.meetings[i][j];
      if (last && w.day - last < 6) continue;
      const b = w.fleets[j];
      if (a.port === b.port && a.to !== b.to && distanceNM(paths[i][0], paths[j][0]) < 40) continue;
      const moment = approach(paths[i], paths[j], 30);
      if (moment)
        meet(
          w,
          a,
          b,
          paths.map((path) => path[moment]),
        );
    }
    for (const p of w.pirates) {
      if (p.disabled) continue;
      const moment = approach(paths[i], raiders[p.id], 27);
      if (!moment) continue;
      if (
        supported(
          w,
          a,
          p,
          paths.map((path) => path[moment]),
        ) *
          (0.7 + random(w) * 0.56) >=
        strength(p)
      ) {
        a.wins = Math.min(limit, a.wins + 1);
        p.disabled = 5;
        revenue(a, 32);
        report(w, 'victory', a.zh + '击退' + p.zh, a.en + ' repelled ' + p.en);
      } else {
        outcome(w, a, p);
        p.disabled = 2;
      }
    }
  }
  for (const f of w.fleets) if (f.progress > 1 - 1e-9) arrive(w, f);
}
export function advanceWorld(w, days) {
  if (!int(days, limit - w.day)) throw new RangeError('Invalid world clock advance');
  for (let i = 0; i < days; i++) tick(w);
  return w;
}
