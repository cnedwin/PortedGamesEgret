import { signOrders } from '../src/sim/commissions.mjs';
// Run from Tidewake with node tools/strait-drill.mjs [--json].
// No saves, filesystem writes or browser. Every run starts with a new voyage.
import assert from 'node:assert/strict';
import { newLog, hulls, manifests, commission, offer, settle, validLog } from '../src/sim/career.mjs';
import { planFinds, updateFinds } from '../src/sim/discoveries.mjs';
import { commandFleet } from '../src/sim/legacy.mjs';
import { aim, createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { commissionLocal } from '../src/sim/overseas.mjs';
import { fraction, setPassage } from '../src/sim/passage.mjs';
import { applySailing } from '../src/sim/sailing.mjs';
import { salvagePilot } from '../src/sim/salvage-pilot.mjs';
import { clearChannel } from '../src/sim/seamanship.mjs';
import { muster } from '../src/sim/strait.mjs';
import { focus, trigger } from '../src/sim/talents.mjs';
import { beginTraffic, sailTraffic } from '../src/sim/traffic.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { nearestWreck, recoverWreck, RECOVER_RADIUS, spoils } from '../src/sim/wrecks.mjs';

const seeds = Array.from({ length: 12 }, (_, i) => i + 1);
const hz = 60, limit = 125;
const plans = {
  solid: 'Full sail, fire solid on the first available beam, starboard first.',
  initial: 'Solid with the initial sail setting unchanged.',
  chain: 'Chain for the first 3 s, then solid.',
  grape: 'Grape for the first 3 s, then solid.',
  heavy: 'Heavy fitting and heavy rounds only.',
  manual: 'Lob solid at the sighted target, leading its current heading by distance / 24 s.',
  unled: 'Lob solid at the current position of a sighted target without leading it.',
  paced: 'Solid with at least 4 s between salvos across both batteries.',
  slow: 'Solid with at least 5 s between salvos across both batteries.',
  heave: 'Reef for the first 10 s, then full sail. Fire solid throughout.',
  blind: 'Fire each battery whenever loaded, even without a target in sight.',
  passive: 'Full sail, no fire.',
  salvage: 'Solid. Recover reachable wrecks. If still empty after clearing, hold docking and seek a crate for up to 42 s.',
};
const suites = {
  bare: Object.keys(plans).filter((name) => name !== 'salvage'),
  career: ['solid', 'chain', 'grape', 'manual', 'unled', 'paced', 'blind', 'salvage', 'passive'],
};
const conditions = {
  style: 0, seeds, hz, limitSeconds: limit, weather: 'fair', hulls: ['sloop', 'brig'], suites, plans,
  helm: 'Single ship. Steer for the goal at full sail unless specified. No boarding. No simulated input latency.',
  bare: 'Unmodified makeShip stats except the heavy fitting in heavy. No career or silver.',
  career: 'Fresh Quanzhou to Hoi An escort. Grant the test hull, default fittings, first captain, empty cargo. ' +
    'Sweep voyage/weather seeds only. Same first-day contract. Dock with choice 0. No purchases or discoveries claimed.',
  hits: 'Hit salvos / all fired salvos, including any in flight at the end. Count a grape fan once if any pellet hits.',
  means: 'All starts including losses and timeouts. winSeconds averages wins only. Percentages use 0-100. Null = N/A.',
  silver: 'Mean change in gold including recovered cargo. No settlement for defeat or timeout. Salvaged counts crates picked up.',
  damage: 'Dealt and received are mean hull HP lost per start. sailHp is a fraction of intact sail.',
  contractSeed: offer(newLog(), 3, 2).seed,
};

function launch(suite, kind, seed, plan) {
  let c, o;
  let fleet = [{ kind, mods: plan === 'heavy' ? ['heavy'] : [] }];
  if (suite === 'career') {
    c = newLog();
    const id = hulls.indexOf(kind);
    if (!c.owned.includes(id)) c.owned.push(id);
    c.line = [id];
    assert.ok(validLog(c));
    fleet = manifests(c, hulls);
    o = offer(c, 3, 2);
    o.strait = true;
    beginTraffic(c, o);
  }
  const v = createVoyage(fleet, seed, 'escort');
  v.weather = createWeather(seed, 'fair');
  if (c) {
    setPassage(v, c.port, o.dest);
    v.waitForSalvage = true;
  }
  muster(v, 'en', 0);
  if (c) {
    commission(c, v.ships);
    applySailing(c, v.ships);
    commissionLocal(c, v.ships);
    commandFleet(c, v);
    o.talent = focus(c, 0);
    o.finds = planFinds(c, o.dest, o.route, o.talent.id);
    trigger(o.talent, 'depart', { voyage: v, charted: c.found[o.dest], spice: false });
  }
  return { c, o, v };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clip = (n) => Math.max(-1, Math.min(1, n));

function orders(v, plan, log, o) {
  const seek = plan === 'salvage' && !o.salvaged && (log.clearedAt == null || v.t - log.clearedAt < 42);
  const s = v.ships[v.active];
  const err = Math.atan2(v.goal.x - s.x, s.z - v.goal.z) - s.yaw;
  const order = {
    steer: clip(2.3 * Math.atan2(Math.sin(err), Math.cos(err)) - 0.75 * s.turnRate),
    sail: plan === 'initial' ? 0 : plan === 'heave' && v.t < 10 ? -1 : 1,
    dock: !seek && distance(s, v.goal) <= v.goal.radius,
  };
  if (seek && log.clearedAt != null) {
    const wreck = nearestWreck(v);
    if (wreck) return clearChannel(v, s, salvagePilot(v, wreck));
  }
  if (plan === 'passive' || v.t < log.nextFire) return order;
  const ammo = plan === 'heavy' || (v.t < 3 && (plan === 'chain' || plan === 'grape')) ? plan : 'solid';
  for (const side of [1, -1]) {
    if (side > 0 ? s.right : s.left) continue;
    const { target } = aim(v, side, ammo);
    if (!target && plan !== 'blind') continue;
    if (plan === 'manual' || plan === 'unled') {
      const lead = plan === 'unled' ? 0 : target.speed * distance(s, target) / 24;
      order.manualShot = {
        shipIndex: s.index, ammo,
        x: target.x + Math.sin(target.yaw) * lead,
        z: target.z - Math.cos(target.yaw) * lead,
      };
    } else {
      order.fire = side;
      order.ammo = ammo;
    }
    break;
  }
  return order;
}

function trial(suite, kind, seed, plan) {
  const { c, o, v } = launch(suite, kind, seed, plan);
  const before = c?.gold;
  const log = {
    suite, kind, seed, plan, salvos: 0, hits: 0, impacts: 0, damage: 0, received: 0,
    enemies: { hunter: 0, line: 0, guard: 0 }, kills: 0, clearedAt: null, nextFire: 0,
  };
  // One ship, independent banks. Reload is longer than maximum flight time.
  const hit = new Set();
  for (let i = 0; i < hz * limit && v.status === 'sailing'; i++) {
    if (plan === 'salvage') {
      const crate = nearestWreck(v, RECOVER_RADIUS);
      if (crate) assert.ok(recoverWreck(v, o, crate));
    }
    stepVoyage(v, orders(v, plan, log, o), 1 / hz);
    if (c) {
      sailTraffic(c, o, v);
      updateFinds(o.finds, fraction(v));
      trigger(o.talent, 'damage', v.ships[v.active]);
    }
    for (const e of v.events) {
      if (e.type === 'fire') {
        if (e.enemy) log.enemies[v.ships[e.shipIndex].role]++;
        else {
          hit.delete(e.side);
          log.salvos++;
          log.nextFire = v.t + (plan === 'paced' ? 4 : plan === 'slow' ? 5 : 0);
        }
      }
      if (e.type === 'hit' && e.enemy) {
        if (!hit.has(e.side)) log.hits++;
        hit.add(e.side);
        log.impacts++;
        log.damage += e.damage;
      }
      if (e.type === 'hit' && !e.enemy) log.received += e.damage;
      if (e.type === 'sink' && e.enemy) {
        log.kills++;
        if (o) { o.kills++; o.escortDefeats++; }
        if (log.kills === 3) log.clearedAt = v.t;
      }
    }
  }
  delete log.nextFire;
  assert.equal(log.salvos, v.strait.salvos);
  assert.equal(log.impacts, v.strait.hits);
  assert.ok(log.hits <= log.salvos);
  const s = v.ships[0];
  assert.equal(log.received, s.maxHp - s.hp);
  if (v.status === 'won') {
    assert.equal(log.kills, 3);
    if (c) {
      signOrders(v, o);
      const result = settle(c, o, 0);
      assert.ok(result && o.paid && validLog(c));
      assert.equal(c.gold - before, result.purse);
    }
  }
  return {
    ...log, result: v.status === 'sailing' ? 'timeout' : v.status, seconds: v.t,
    hp: s.hp, sailHp: s.sailHp, salvaged: o?.salvaged ?? 0, manual: v.strait.manual, rakes: v.strait.rakes,
    silver: c ? c.gold - before : null, salvageSilver: o ? (o.paid ? spoils(o) : 0) : null,
  };
}

const round = (n) => Math.round(n * 100) / 100;
function summarize(group) {
  const { suite, kind, plan } = group[0];
  const wins = group.filter((r) => r.result === 'won');
  const total = (key, data = group) => data.reduce((sum, r) => sum + r[key], 0);
  const mean = (key, data = group) => data.length ? round(total(key, data) / data.length) : null;
  const salvos = total('salvos'), hits = total('hits');
  return {
    suite, kind, plan, n: group.length, wins: wins.length, winPct: round(100 * wins.length / group.length),
    timeouts: group.filter((r) => r.result === 'timeout').length,
    salvos, hits, hitPct: salvos ? round(100 * hits / salvos) : null,
    dealt: mean('damage'), received: mean('received'), seconds: mean('seconds'), winSeconds: mean('seconds', wins),
    silver: suite === 'career' ? mean('silver') : null, salvaged: total('salvaged'),
  };
}

const summary = [], runs = [];
for (const [suite, tactics] of Object.entries(suites)) {
  for (const kind of conditions.hulls) {
    for (const plan of tactics) {
      const group = seeds.map((seed) => trial(suite, kind, seed, plan));
      summary.push(summarize(group));
      runs.push(...group);
    }
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify({ conditions, summary, runs }));
else {
  console.log(JSON.stringify(conditions, null, 2));
  console.table(summary);
  console.log(runs.length + ' trials. Use --json for individual runs, enemy fire and settlement details.');
}
