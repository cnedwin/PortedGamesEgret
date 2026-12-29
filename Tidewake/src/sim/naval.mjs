import { liftCrew, rescueTarget } from './commissions.mjs';
import { stepShoreGun } from './shore-gun.mjs';
import { recordSystemHit, stepSystems, helmFactor, batteryFactor, trimResponse } from './ship-systems.mjs';
import { recordImpact, tornCloth, sailPower, mendHull } from './damage.mjs';
import { enemyOrders } from './captains.mjs';
import { rake, obscured, clearChannel } from './seamanship.mjs';
import { keepClear } from './roaming.mjs';
import { sinkShip, expireWrecks } from './wrecks.mjs';
import { stepWeather } from './weather.mjs';
import { preferredAngle, stepTrim, trimFactor } from './trim.mjs';

// Metres, seconds and radians. A positive turn brings the bow from -Z towards +X.
// All state lives in the voyage, including the fleet order and rounds in flight.
const HULLS = {
  //          hull  speed  helm   volley  reload  length  beam (shipyard waterline)
  sloop: [92, 4.25, 0.98, 23, 3.2, 7.6, 2.35],
  brig: [116, 4.0, 0.83, 27, 3.5, 10.0, 3.1],
  fluyt: [122, 3.3, 0.66, 18, 3.8, 10.8, 3.88],
  galleon: [156, 3.55, 0.68, 33, 3.9, 12.0, 3.55],
  spanish: [168, 3.25, 0.58, 43, 4.3, 13.5, 4.1],
  turtle: [180, 3.05, 0.77, 35, 3.6, 10.0, 3.75],
  treasure: [188, 3.15, 0.53, 29, 4.1, 14.0, 5.1],
};
export function hullStats(kind) {
  const [hp, speed, helm, volley, reload] = HULLS[kind];
  return { hp, speed, helm, volley, reload };
}
const ROUNDS = {
  solid: { range: 39, speed: 38, lobSpeed: 24, damage: 1, rig: 0, reload: 1 },
  chain: { range: 35, speed: 32, lobSpeed: 22, damage: 0.24, rig: 0.52, reload: 1 },
  heavy: { range: 27, speed: 29, lobSpeed: 19, damage: 1.8, rig: 0, reload: 1.24 },
  grape: { range: 28, speed: 34, lobSpeed: 28, damage: 0, rig: 0.16, reload: 1, spread: 0.18, pellets: 5 },
};
// Read-only figures for the fitting card, before ship and crew bonuses.
export const heavyRound = Object.freeze({
  damage: ROUNDS.heavy.damage, range: ROUNDS.heavy.range, reload: ROUNDS.heavy.reload,
});
const PI = Math.PI;
const clamp = (value, low = -1, high = 1) => Math.max(low, Math.min(high, value));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const alive = (ship) => ship.hp > 0;
const readySide = (side) => (side < 0 ? 'left' : 'right');
const station = [0, -1, 1];

// The survey needs a stop. A boarding run needs steerage to cross the
// five metres between the reefing mark and grappling distance.
export function assistSail(ship, mode, distance, reef = 1) {
  if (mode === 'survey' && distance < 16) return -1;
  const target = mode === 'pursuit' && distance < 16 ? Math.min(0.46, reef) : reef;
  return clamp((target - ship.sail) * 6);
}

export function makeShip({ kind, name, mods = [], crew = [] }, index, flank = 0) {
  const [hull, speed, helm, volley, reload, length, beam] = HULLS[kind];
  const enemy = flank !== 0;
  const has = (id) => mods.includes(id) || crew.includes(id);
  const maxHp = enemy ? 66 : hull + (has('armor') ? 34 : 0) + (has('clinic') ? 16 : 0) + (has('doctor') ? 12 : 0);
  return {
    index,
    kind,
    name,
    length,
    beam,
    mods: [...mods],
    crew: [...crew],
    enemy,
    flank,
    x: enemy ? flank * 22 : station[index] * 9,
    z: enemy ? (flank > 0 ? -17 : -48) : index ? 9 : 0,
    yaw: 0,
    speed: enemy ? 1 : 1.6,
    sail: enemy ? 0.3 : 0.73,
    sailAngle: 0,
    trimManual: false,
    rudder: 0,
    turnRate: 0,
    windFactor: 1,
    hp: maxHp,
    maxHp,
    sailHp: 1,
    impacts: [],
    impactSerial: 0,
    left: enemy ? 4 : 0,
    right: enemy ? 4 : 0,
    topSpeed: speed * (has('canvas') ? 1.12 : 1),
    helm: helm * (has('pilot') ? 1.2 : 1),
    volley: enemy ? 12 : volley,
    reload: enemy ? 4.7 : reload * (has('gunner') ? 0.78 : 1),
    rangeBonus: (has('lookout') ? 6 : 0) + (has('scout') ? 4 : 0) - (kind === 'turtle' ? 7 : 0),
    assist: enemy ? 0.48 : 0.6 + (has('chart') ? 0.14 : 0),
    repair: (has('pump') ? 0.42 : 0) + (has('carpenter') ? 0.52 : 0),
  };
}

export function createVoyage(fleet, seed = 7, mission = 'escort') {
  if (fleet.length < 1 || fleet.length > 3) throw new RangeError('A fleet needs one to three ships');
  const ships = fleet.map((spec, index) => makeShip(spec, index));
  if (mission === 'escort') {
    ships.push(makeShip({ kind: 'sloop', name: 'Kite' }, ships.length, 1));
    if (fleet.length > 1) ships.push(makeShip({ kind: 'brig', name: 'Kestrel' }, ships.length, -1));
  }
  const phase = ((Math.imul(seed, 2654435761) >>> 0) / 4294967296) * 2 * PI;
  const wind = 0.87 * Math.cos(phase);
  for (const ship of ships) ship.sailAngle = preferredAngle({ wind }, ship);
  return {
    ships,
    active: 0,
    t: 0,
    seed,
    phase,
    mission,
    wind,
    goal: { x: 0, z: -180, radius: 12 },
    requireClear: mission === 'escort',
    status: 'sailing',
    shots: [],
    wrecks: [],
    events: [],
  };
}

// Escort is the player's choice to engage a patrol along the passage.
// Encounter distance is compressed to the local tactical scene.
import { plans, yardTypes } from './overseas.mjs';
export function patrol(v, risk, name) {
  const i = v.ships.findIndex((s) => s.enemy);
  if (i < 0 || v.t !== 0 || !risk) return;
  const tier = Math.min(6, Math.max(0, Math.round((risk.strength - 8) / 7)));
  const local = risk.id - 3,
    plan = plans[local];
  const ship = makeShip(
    {
      kind: plan
        ? ['sloop', 'brig', 'fluyt', 'galleon', 'spanish'][yardTypes[local]]
        : tier < 2
          ? 'sloop'
          : tier < 4
            ? 'brig'
            : 'galleon',
      name,
    },
    i,
    1,
  );
  if (plan) {
    ship.livery = local;
    ship.helm *= 1 + plan[1] / 100;
    ship.topSpeed *= 1 + plan[0] / 100;
    ship.rangeBonus += plan[4];
  }
  const hp = 66 + tier * 10 + Math.round((plan?.[2] ?? 0) * 0.45);
  Object.assign(ship, {
    raider: true,
    elite: tier >= 4,
    hp,
    maxHp: hp,
    volley: 12 + tier + Math.round((plan?.[3] ?? 0) * 0.5),
    reload: 4.7 - 0.12 * tier,
    assist: 0.48 + 0.03 * tier,
  });
  v.ships[i] = ship;
  if (tier >= 4 && !v.ships[i + 1]) v.ships.push(makeShip({ kind: 'sloop', name: 'Vane' }, i + 1, -1));
}

// A single named warship and, for larger fleets, one flanking brig.
export function challenge(v, victories = 0) {
  const i = v.ships.findIndex((s) => s.enemy);
  if (i < 0 || v.t !== 0 || v.ships[i].boss) return false;
  const enemy = makeShip({ kind: 'spanish', name: 'Black Sail', mods: ['heavy', 'armor'] }, i, 1);
  const hp = 124 + 32 * (i - 1) + 12 * Math.min(victories, 4);
  Object.assign(enemy, {
    boss: true,
    breached: false,
    phase2: false,
    salvos: 0,
    hp,
    maxHp: hp,
    volley: 16,
    helm: 0.91,
    reload: 4.6,
    assist: 0.67,
  });
  v.ships[i] = enemy;
  v.requireClear = true;
  return true;
}

function event(v, type, ship, fields) {
  v.events.push({ type, shipIndex: ship.index, enemy: ship.enemy, x: ship.x, z: ship.z, yaw: ship.yaw, ...fields });
}

function loadRound(ship, requested) {
  return requested === 'chain' || requested === 'grape' || (requested === 'heavy' && ship.mods.includes('heavy'))
    ? requested
    : 'solid';
}

// Distance from midships to the firing port at this traverse.
const muzzleAt = (ship, yaw) => ship.beam / (2 * Math.abs(Math.sin(yaw - ship.yaw)));

// Deck height at the muzzle, sea level at the marked landing. The sight and
// live projectiles sample this same arc from the muzzle (not the hull centre).
export function flightHeight(ammo, progress) {
  return (1 - progress) * (1.3 + (ammo === 'grape' ? 14 : 10) * progress);
}

// An unaided lob to a point on the sea. No target lookup, even on release.
export function manualAim(v, requested, point) {
  const ship = v.ships[v.active];
  const ammo = loadRound(ship, requested);
  const round = ROUNDS[ammo];
  const dx = point?.x - ship.x,
    dz = point?.z - ship.z;
  const length = Math.hypot(dx, dz);
  const finite = Number.isFinite(length);
  const bearing = finite ? angle(Math.atan2(dx, -dz) - ship.yaw) : 0;
  const side = bearing < 0 ? -1 : 1;
  const offset = bearing - (side * PI) / 2;
  const yaw = ship.yaw + (side * PI) / 2 + clamp(offset, -ship.assist, ship.assist);
  const range = round.range + ship.rangeBonus;
  const muzzle = muzzleAt(ship, yaw);
  const spread = round.spread ?? 0;
  const minRange = Math.max(muzzleAt(ship, yaw + spread), muzzleAt(ship, yaw - spread)) + 0.1;
  const distance = finite ? clamp(length, minRange, range) : minRange;
  const reload = ship[readySide(side)];
  return {
    side,
    yaw,
    ammo,
    range,
    muzzle,
    distance,
    spread,
    flightTime: (distance - muzzle) / round.lobSpeed,
    valid:
      finite && length >= minRange && Math.abs(offset) <= ship.assist + 1e-9 && alive(ship) && v.status === 'sailing',
    blocked: finite && obscured(v, ship.x,ship.z,ship.x+Math.sin(yaw)*distance,ship.z-Math.cos(yaw)*distance),
    inRange: finite && length >= minRange && length <= range,
    ready: reload <= 0,
    reload,
  };
}

// Assisted direct fire leads the target before checking the gun ports'
// limited traverse. No homing correction after release.
function sight(v, ship, side, requested) {
  const ammo = loadRound(ship, requested);
  const { range, speed } = ROUNDS[ammo];
  const broadside = ship.yaw + (side * PI) / 2;
  const result = { yaw: broadside, range: range + ship.rangeBonus, target: null, ammo };
  let closest = result.range;
  for (const other of v.ships) {
    if (other.enemy === ship.enemy || !alive(other)) continue;
    const dx = other.x - ship.x,
      dz = other.z - ship.z;
    const vx = Math.sin(other.yaw) * other.speed + (v.weather ? (other.currentX ?? 0) : 0);
    const vz = -Math.cos(other.yaw) * other.speed + (v.weather ? (other.currentZ ?? 0) : 0);
    let d = Math.hypot(dx, dz);
    let yaw;
    for (let i = 0; i < 3; i++) {
      const time = Math.max(0, d - ship.beam / 2) / speed;
      const x = dx + vx * time,
        z = dz + vz * time;
      yaw = Math.atan2(x, -z);
      d = Math.hypot(x, z);
    }
    if (d > closest || Math.abs(angle(yaw - broadside)) > ship.assist) continue;
    if (obscured(v, ship.x,ship.z,ship.x+Math.sin(yaw)*d,ship.z-Math.cos(yaw)*d)) continue;
    result.yaw = yaw;
    result.target = other;
    closest = d;
  }
  return result;
}

export function aim(v, side, ammo = 'solid') {
  return sight(v, v.ships[v.active], side, ammo);
}

function fire(v, ship, side, requested, auto, lob) {
  const timer = readySide(side);
  if (ship[timer] > 0) return;
  let line = lob ?? sight(v, ship, side, requested);
  if (auto && !line.target && requested === 'heavy') line = sight(v, ship, side, 'solid');
  if (auto && !line.target) return;
  const { yaw, ammo } = line;
  const range = lob ? lob.distance : line.range;
  const round = ROUNDS[ammo];
  // One charge, one reload and one muzzle flash. Each pellet can strike a
  // different sail (or miss entirely) as the fan opens towards its edge.
  const count = round.pellets ?? 1;
  for (let i = 0; i < count; i++) {
    const ray = count > 1 ? yaw + round.spread * ((2 * i) / (count - 1) - 1) : yaw;
    const traveled = muzzleAt(ship, ray);
    const x = ship.x + Math.sin(ray) * traveled,
      z = ship.z - Math.cos(ray) * traveled;
    v.shots.push({
      x,
      z,
      y: 1.3,
      yaw: ray,
      range,
      traveled,
      ammo,
      side,
      manual: !auto,
      enemy: ship.enemy,
      shipIndex: ship.index,
      muzzle: lob ? traveled : 0,
    });
    if (i === (count - 1) / 2) event(v, 'fire', ship, { x, z, yaw, ammo, side });
  }
  ship[timer] = ship.reload * round.reload;
  ship.broadside = {t:v.t,side,weight:ammo === 'heavy' ? 1.42 : ammo === 'grape' ? 0.68 : 1};
  if (!auto && v.strait) {
    v.strait.salvos++;
    if(lob) v.strait.manual++;
  }
}

// A capsule approximates the waterline from stem to stern.
// At 60 Hz even the fastest round advances less than half a beam per step.
function overlaps(shot, ship) {
  // Long lobs can clear a nearer deck. Rigging rounds also hit canvas above it.
  if (shot.muzzle && !ROUNDS[shot.ammo].rig && shot.y > 1.15 + ship.beam * 0.32) return false;
  const dx = shot.x - ship.x,
    dz = shot.z - ship.z;
  const half = (ship.length - ship.beam) / 2;
  const along = clamp(dx * Math.sin(ship.yaw) - dz * Math.cos(ship.yaw), -half, half);
  return Math.hypot(dx - along * Math.sin(ship.yaw), dz + along * Math.cos(ship.yaw)) <= ship.beam / 2 + 0.1;
}

function advanceShots(v, dt) {
  for (let i = v.shots.length - 1; i >= 0; i--) {
    const shot = v.shots[i],
      round = ROUNDS[shot.ammo];
    const speed = shot.muzzle ? round.lobSpeed : round.speed;
    const step = Math.min(speed * dt, shot.range - shot.traveled);
    const prevX=shot.x,prevZ=shot.z;
    shot.traveled += step;
    shot.x += step * Math.sin(shot.yaw);
    shot.z -= step * Math.cos(shot.yaw);
    const progress = shot.muzzle
      ? (shot.traveled - shot.muzzle) / (shot.range - shot.muzzle)
      : shot.traveled / shot.range;
    shot.y = shot.muzzle || shot.ammo === 'grape'
      ? flightHeight(shot.ammo, progress)
      : (1 - progress) * (1.3 + 5.5 * progress);
    const source = v.ships[shot.shipIndex];
    if (obscured(v,prevX,prevZ,shot.x,shot.z)) {
      event(v,'splash',source,{x:shot.x,z:shot.z,yaw:shot.yaw,ammo:shot.ammo,side:shot.side,rock:true});
      v.shots.splice(i,1);
      continue;
    }
    const victim = v.ships.find((other) => other.enemy !== shot.enemy && alive(other) && overlaps(shot, other));
    if (victim) {
      // Escort guns expose the flagship's reinforced citadel. Only a shot
      // fired by the player or a boarding party can open it. Use provenance
      // at release so switching control mid-flight cannot change the result.
      if (victim.boss && shot.manual && round.damage > 0 && !victim.breached) {
        victim.breached = true;
        event(v, 'breach', victim);
      }
      const protectedHp = victim.boss && !victim.breached ? Math.floor(victim.maxHp * 0.45) : 0;
      const stern = rake(shot,victim);
      const damage = Math.min(Math.max(0, victim.hp - protectedHp), Math.round(source.volley * round.damage * (stern ? 1.22 : 1)));
      if (shot.manual && v.strait) {
        v.strait.hits++;
        if (shot.muzzle) v.strait.manualHits = (v.strait.manualHits ?? 0) + 1;
        if (stern) v.strait.rakes++;
      }
      const sailDamage = tornCloth(victim, shot.ammo, damage, round.rig);
      victim.sailHp -= sailDamage;
      victim.hp -= damage;
      if (damage > 0) recordImpact(victim, shot, damage, v.t, sailDamage);
      const system = recordSystemHit(v, victim, shot, damage, sailDamage);
      event(v, 'hit', victim, {
        stern, system,
        x: shot.x,
        z: shot.z,
        yaw: shot.yaw,
        ammo: shot.ammo,
        side: shot.side,
        sourceIndex: shot.shipIndex,
        damage,
        sailDamage,
      });
      if (!alive(victim)) {
        sinkShip(v, victim);
        event(v, 'sink', victim);
      }
    } else if (shot.traveled >= shot.range) {
      event(v, 'splash', source, { x: shot.x, z: shot.z, yaw: shot.yaw, ammo: shot.ammo, side: shot.side });
    } else continue;
    v.shots.splice(i, 1);
  }
}

// Form up relative to the flagship. Raiders try to hold an intercept abeam
// instead of ramming the bow. Match speed when in station and reef when ahead.
function autopilot(v, ship) {
  const lead = v.ships[v.active];
  // A fast ship can break contact and resume exploration.
  if (v.roam && ship.enemy && distance(ship, lead) > 78) return { steer: 0, sail: -1 };
  const side = ship.enemy ? ship.flank : station[(ship.index - lead.index + 3) % 3];
  const lateral = side * (ship.boss ? (ship.phase2 ? 13 : 23) : ship.enemy ? 21 : 9);
  const aft = ship.enemy ? 0 : 9;
  const sin = Math.sin(lead.yaw),
    cos = Math.cos(lead.yaw);
  const dx = lead.x + cos * lateral - sin * aft - ship.x;
  const dz = lead.z + sin * lateral + cos * aft - ship.z;
  const along = dx * sin - dz * cos;
  const cross = dx * cos + dz * sin;
  let heading = lead.yaw + Math.atan2(cross, Math.max(10, along));
  let speed = clamp(lead.speed + along * 0.17, 0, ship.topSpeed);
  if ((along < -12 && lead.speed < 0.6) || Math.abs(cross) > 14) {
    heading = Math.atan2(dx, -dz);
    speed = ship.topSpeed;
  }
  if (ship.enemy && lead.speed < 0.6 && distance(ship, lead) < 33) {
    const bearing = Math.atan2(lead.x - ship.x, ship.z - lead.z);
    const bank = Math.sin(bearing - ship.yaw) < 0 ? -1 : 1;
    return { steer: clamp(2 * angle(bearing - (bank * PI) / 2 - ship.yaw) - ship.turnRate * 0.7), sail: -1 };
  }
  // Tack towards a station that lies inside the no-go cone.
  const fromUpwind = angle(heading - v.wind - PI);
  if (Math.abs(fromUpwind) < 0.9 && ship.kind !== 'turtle') {
    heading = v.wind + PI + (fromUpwind < 0 ? -1.18 : 1.18);
  }
  const fullSpeed = ship.topSpeed * Math.max(0.3, ship.windFactor) * (v.weather ? ship.windScale : 1);
  const sail = v.weather && ship.exposure > 0.005 ? Math.min(speed / fullSpeed, 0.5) : speed / fullSpeed;
  return { steer: clamp(angle(heading - ship.yaw) * 2.3 - ship.turnRate * 0.75), sail: clamp((sail - ship.sail) * 4) };
}

function navigate(v, ship, orders, dt) {
  const { x, z } = ship;
  let steer = clamp(orders.steer || 0);
  // A soft helm assist pulls the bow towards open water at the edges of the chart.
  const nx = clamp(x, -25, 25) - x,
    nz = clamp(z, v.goal.z - 9, 29) - z;
  if (!v.roam && (nx || nz)) {
    const bend = clamp(Math.hypot(nx, nz) / 6, 0, 1);
    const back = angle(Math.atan2(nx, -nz) - ship.yaw);
    steer += (clamp(2 * back) - steer) * bend;
  }
  ship.rudder += (steer - ship.rudder) * (1 - Math.exp(-7 * dt));
  ship.sail = clamp(ship.sail + clamp(orders.sail || 0) * dt * 0.43, 0, 1);
  const way = clamp(ship.speed / ship.topSpeed, 0, 1);
  const rate = helmFactor(ship) * ship.helm * ship.rudder * (0.48 + 0.65 * Math.sqrt(way)) * (1 - 0.22 * ship.sail);
  ship.turnRate += (rate - ship.turnRate) * (1 - Math.exp(-4.8 * dt));
  ship.yaw += ship.turnRate * dt;
  const player = ship.index === v.active && !ship.enemy && (v.braceOwner == null || v.braceOwner === ship.index);
  stepTrim(v, ship, player ? orders : null, dt * trimResponse(ship));
  const wind = Math.cos(v.wind - ship.yaw);
  // Best pace on a broad reach. The last 35 degrees into the wind luff the sails.
  ship.windFactor = clamp((wind + 0.82) * 1.23, 0, 1) * (1 - 0.13 * (wind - 0.35) ** 2);
  const pull = sailPower(ship.sailHp) * ship.windFactor * trimFactor(v, ship);
  const drive = ship.kind === 'turtle' ? Math.max(0.48, pull) : pull;
  const surge = !ship.enemy && (v.race?.burstUntil > v.t || v.roam?.boostUntil > v.t) ? 1.36 : 1;
  const target =
    ship.topSpeed * surge * drive * ship.sail * (1 - 0.23 * Math.abs(ship.rudder)) * (v.weather ? ship.windScale : 1);
  // Preserve normal voyage timings. A loaded vessel loses way more slowly in a fight.
  const contact = ship.broadside && v.t-ship.broadside.t < 9;
  const mass = contact ? Math.sqrt(7.6/ship.length) : 1;
  ship.speed += (target - ship.speed) * (1 - Math.exp(-dt * mass * (target > ship.speed ? 0.47 : 0.66)));
  ship.x += Math.sin(ship.yaw) * ship.speed * dt;
  ship.z -= Math.cos(ship.yaw) * ship.speed * dt;
  if (v.weather) {
    ship.x += ship.currentX * dt;
    ship.z += ship.currentZ * dt;
  }
  if (v.roam?.anchored && ship.index === v.active) {
    ship.x = x;
    ship.z = z;
    ship.rudder = ship.speed = ship.turnRate = ship.sail = 0;
  }
  ship.left = Math.max(0, ship.left - dt * batteryFactor(ship, -1));
  ship.right = Math.max(0, ship.right - dt * batteryFactor(ship, 1));
  stepSystems(v, ship, dt);
  if (ship.repair > 0 && ship.hp < ship.maxHp) mendHull(ship, ship.repair * dt);
}

// Keep adjacent hulls apart, including two ships meeting bow-on. Push equally
// along the axis needing least clearance, avoiding a heading or velocity reset.
function separate(a, b, fixed = false) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  if (dx * dx + dz * dz > 225) return;
  const sinA = Math.sin(a.yaw),
    cosA = Math.cos(a.yaw);
  const sinB = Math.sin(b.yaw),
    cosB = Math.cos(b.yaw);
  let depth = Infinity,
    nx = 0,
    nz = 0;
  for (const [x, z] of [
    [sinA, -cosA],
    [cosA, sinA],
    [sinB, -cosB],
    [cosB, sinB],
  ]) {
    const gap = dx * x + dz * z;
    const spanA = a.length * Math.abs(sinA * x - cosA * z) + a.beam * Math.abs(cosA * x + sinA * z);
    const spanB = b.length * Math.abs(sinB * x - cosB * z) + b.beam * Math.abs(cosB * x + sinB * z);
    const overlap = (spanA + spanB) / 2 - Math.abs(gap);
    if (overlap <= 0) return;
    if (overlap < depth) {
      depth = overlap;
      nx = gap < 0 ? -x : x;
      nz = gap < 0 ? -z : z;
    }
  }
  if (fixed) {
    a.x -= depth * nx;
    a.z -= depth * nz;
    return;
  }
  a.x -= (depth * nx) / 2;
  a.z -= (depth * nz) / 2;
  b.x += (depth * nx) / 2;
  b.z += (depth * nz) / 2;
}

function onWatch(v,s) {
  if (s.alert || !s.role || s.role==='hunter') return true;
  const d=s.role==='guard'?31:43;
  if(s.hp < s.maxHp || s.sailHp < 1 || v.t>(s.role==='guard'?51:28) ||
     v.ships.some(q=>!q.enemy && q.hp>0 && Math.hypot(q.x-s.x,q.z-s.z)<d)) {
    s.alert=true;
    return true;
  }
  return false;
}

function transfer(v, index) {
  const ship = v.ships[index];
  if (!Number.isInteger(index) || index === v.active || !ship || ship.enemy || !alive(ship)) return;
  v.ships[v.active].trimManual = false;
  if (v.braceOwner != null) v.braceOwner = -1;
  v.active = index;
  event(v, 'switch', ship);
}

/** Advance by one fixed tick. Consume events before the next call. */
export function stepVoyage(v, input = {}, dt = 1 / 60) {
  v.events.length = 0;
  if (v.status !== 'sailing') return v;
  if (!v.weather) v.wind += 0.019 * Math.cos(v.phase + v.t * 0.15) * dt;
  v.t += dt;
  if (v.wrecks.length) expireWrecks(v);
  // A held line belongs to the helm that took it. A manual transfer or
  // a sinking releases it until the player lifts and presses again.
  if ((Number.isFinite(input.brace) && input.brace !== 0) || input.lockTrim) {
    v.braceOwner ??= v.active;
  } else if (v.braceOwner != null) delete v.braceOwner;
  transfer(v, input.switchTo);
  if (v.weather) stepWeather(v, dt);
  const live = v.ships.filter(alive);
  const plans = [];
  for (const ship of live) {
    if (ship.index === v.active) {
      if (input.manualShot) {
        // A release belongs to the ship that began aiming, even if another
        // hull took command in the meantime. Never fall through to auto-aim.
        if (input.manualShot.shipIndex === ship.index) {
          const lob = manualAim(v, input.manualShot.ammo, input.manualShot);
          if (lob.valid) fire(v, ship, lob.side, lob.ammo, false, lob);
        }
      } else if (input.fire === -1 || input.fire === 1) fire(v, ship, input.fire, input.ammo, false);
    } else {
      if (v.strait && ship.enemy && !onWatch(v,ship)) {
        ship.mode = 'wait';
        plans[ship.index]={steer:0,sail:-1};
        continue;
      }
      if (ship.boss && !ship.phase2 && ship.hp <= ship.maxHp * 0.5) {
        ship.phase2 = true;
        ship.reload = 4;
        ship.left = Math.max(ship.left, 2);
        ship.right = Math.max(ship.right, 2);
        event(v, 'rage', ship);
      }
      // An opening chain volley, then alternate round shot and a heavy close pass.
      const round = ship.boss ? (ship.phase2 ? 'heavy' : ship.salvos % 3 === 0 ? 'chain' : 'solid') : 'heavy';
      // Keep the first exchange of the introductory passage predictable.
      const tactical = ship.enemy && (v.strait || ship.privateer || ship.elite ||
        (v.t >= 7 && (ship.raider || ship.boss || v.roam)) || v.t >= 18);
      const plan = tactical ? enemyOrders(v,ship) : null;
      if (plan) {
        ship.mode = plan.mode;
        plans[ship.index] = plan;
        if(plan.hold) continue;
      }
      const count = v.shots.length;
      fire(v, ship, -1, plan?.ammo ?? round, true);
      fire(v, ship, 1, plan?.ammo ?? round, true);
      if (ship.boss && v.shots.length > count) ship.salvos++;
    }
  }
  // Sample helm orders together so a transfer never lets one hull move twice.
  const orders = live.map((ship) => (ship.index === v.active ? input : plans[ship.index] ?? clearChannel(v,ship,autopilot(v, ship))));
  for (const [i, ship] of live.entries()) navigate(v, ship, orders[i], dt);
  if (v.roam?.contacts) {
    for (const ship of v.roam.contacts) if (!ship.taken) stepTrim(v, ship, null, dt);
  }
  for (let i = 0; i < live.length; i++) {
    for (let j = 0; j < i; j++) separate(live[i], live[j]);
  }
  for (const ship of live) {
    if (v.roam) {
      for (const other of v.roam.contacts ?? []) if (!other.taken && other.merchant) separate(ship, other, true);
      keepClear(v.roam, ship);
      continue;
    }
    if (v.reefs) keepClear(v,ship);
    ship.x = clamp(ship.x, -33, 33);
    ship.z = clamp(ship.z, v.goal.z - 17, 40);
  }
  stepShoreGun(v, dt);
  advanceShots(v, dt);
  if (!alive(v.ships[v.active])) {
    const next = v.ships.find((ship) => !ship.enemy && alive(ship));
    if (next) transfer(v, next.index);
    else v.status = 'lost';
  }
  const flagship = v.ships[v.active];
  if (v.strait && alive(flagship)) liftCrew(v, dt);
  if (
    !rescueTarget(v) &&
    (input.dock || (!v.roam && !(v.waitForSalvage && v.wrecks.length))) &&
    alive(flagship) &&
    distance(flagship, v.goal) <= v.goal.radius &&
    (!v.requireClear || !v.ships.some((ship) => ship.enemy && alive(ship)))
  ) {
    if (v.roam) v.roam.docked = true;
    v.status = 'won';
    event(v, 'arrive', flagship);
  }
  return v;
}
