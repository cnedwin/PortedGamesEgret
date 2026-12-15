// 规则：守闸的一局。水寇沿运河和纤道进城，塔射击、溅射、点火、敲锣减速，水闸可以把船拦住几秒。
// 这里不碰页面也不碰引擎，在 Node 里用固定种子就能跑完一局；画面只读这里的状态和 `step` 返回的事件。
//
// The rules: one game of the Canal Watch. Raiders come down the canal and along the towpath; towers shoot, crush,
// set alight and slow them with gongs, and a sluice gate can hold the boats for a few seconds. Nothing here touches
// the page or the engine, so a whole game runs in Node from a seed; the view only reads this state and the events
// `step` returns.
import {
  BREAK,
  DIFFICULTY,
  EARLY_BONUS,
  GATE,
  GATES,
  GROWTH,
  PATHS,
  PLOTS,
  RAIDERS,
  REFUND,
  TOWERS,
  WAVES,
  WAVE_BONUS,
  stars
} from './data.mjs';
import { campaignStars, defenceRate, dryBank, marchRate, settlePatrol, setupCampaign, startPatrol, stepCampaign, toggleGate } from './campaign.mjs';
import { INTERCEPT_PACING, INTERCEPT_WAVES } from './intercept.mjs';

/** A small seeded random source (mulberry32), so the same seed gives the same game. */
export function seeded(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A path made walkable: its points, the length of each leg, and the point and heading at a distance along it. */
export function makePath(points) {
  const legs = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      size = Math.hypot(bx - ax, by - ay);
    legs.push({ ax, ay, bx, by, size, from: length, angle: Math.atan2(by-ay,bx-ax) });
    length += size;
  }
  return {
    points,
    length,
    /** The point `s` units along, and the way it faces there. */
    at(s, out = {}) {
      const d = Math.max(0, Math.min(length, s));
      let i = 0;
      while (i < legs.length - 1 && d > legs[i].from + legs[i].size) i++;
      const leg = legs[i];
      const t = leg.size ? (d - leg.from) / leg.size : 0;
      out.x = leg.ax + (leg.bx - leg.ax) * t;
      out.y = leg.ay + (leg.by - leg.ay) * t;
      out.angle = leg.angle;
      return out;
    },
    /** The distance along the path of the point on it nearest to (x, y), and how far that point is. */
    nearest(x, y) {
      let best = { s: 0, distance: Infinity };
      for (const l of legs) {
        const dx = l.bx - l.ax,
          dy = l.by - l.ay,
          t = l.size ? Math.max(0, Math.min(1, ((x - l.ax) * dx + (y - l.ay) * dy) / (l.size * l.size))) : 0,
          px = l.ax + dx * t,
          py = l.ay + dy * t,
          distance = Math.hypot(x - px, y - py);
        if (distance < best.distance) best = { s: l.from + l.size * t, distance };
      }
      return best;
    }
  };
}

export const WAYS = { water: makePath(PATHS.water), road: makePath(PATHS.road) };

/** The nearest point on the towpath to a boat's current position, before crew spread out. */
export function landingPoint(raider, world) {
  const road = world?.ways.road ?? WAYS.road;
  const nearest = road.nearest(raider.x, raider.y);
  const s = world?.campaign ? dryBank(world.campaign, nearest.s) : nearest.s;
  const point = road.at(s);
  const distance = s === nearest.s ? nearest.distance : Math.hypot(point.x-raider.x, point.y-raider.y);
  return { ...point, s, distance };
}

/** Seconds a stone, an arrow and a fire arrow take to cross 100 units. */
const FLIGHT = { pierce: 100 / 560, blast: 100 / 280, fire: 100 / 400 };

/** A new game. `difficulty` is `normal` or `hard`. */
export function createWorld(seed = 1, difficulty = 'normal', options = {}) {
  const { mode = 'standard' } = options;
  const rules = DIFFICULTY[difficulty] ?? DIFFICULTY.normal,
    intercept = mode === 'intercept';
  const world = {
    paths: PATHS, ways: WAYS, plots: PLOTS,
    seed,
    difficulty: DIFFICULTY[difficulty] ? difficulty : 'normal',
    mode: intercept ? 'intercept' : 'standard',
    waves: intercept ? INTERCEPT_WAVES : WAVES,
    ...(intercept && { intercept: { held: GATES.map(() => 0), landed: 0, crewStopped: 0, crewLeaked: 0 } }),
    random: seeded(seed),
    time: 0,
    silver: rules.silver,
    lives: rules.lives,
    livesAtStart: rules.lives,
    hpScale: rules.hp,
    /** `ready` before the first wave, then `wave` while one is coming, `break` between, and `won` or `lost`. */
    state: 'ready',
    wave: -1,
    breakLeft: intercept ? INTERCEPT_PACING.ready : BREAK * 2.5,
    queue: [],
    towers: PLOTS.map(() => null),
    raiders: [],
    shots: [],
    gates: GATES.map((gate) => ({ ...gate, shutLeft: 0, cooldownLeft: 0 })),
    nextId: 1,
    kills: 0,
    leaked: 0,
    spent: 0
  };
  return mode === 'campaign' ? setupCampaign(world, options, makePath) : world;
}

/** What it costs to build `kind`, or to raise the tower on `plot` a level; null when it cannot be. */
export function priceOf(world, plot, kind) {
  const tower = world.towers[plot];
  if (!tower) return TOWERS[kind] ? TOWERS[kind].levels[0].cost : null;
  const next = TOWERS[tower.kind].levels[tower.level + 1];
  return next ? next.cost : null;
}

/** Build a tower of `kind` on an empty plot. Returns `{ ok, why }`. */
export function build(world, plot, kind) {
  if (!TOWERS[kind]) return { ok: false, why: 'kind' };
  if (!Number.isInteger(plot) || plot < 0 || plot >= world.plots.length) return { ok: false, why: 'plot' };
  if (world.towers[plot]) return { ok: false, why: 'taken' };
  if (world.state === 'won' || world.state === 'lost') return { ok: false, why: 'over' };
  if (world.campaign?.event) return { ok: false, why: 'event' };
  const cost = TOWERS[kind].levels[0].cost;
  if (world.silver < cost) return { ok: false, why: 'silver' };
  world.silver -= cost;
  world.spent += cost;
  const [x, y] = world.plots[plot];
  world.towers[plot] = { plot, kind, level: 0, x, y, cooldown: 0, paid: cost, angle: 0 };
  return { ok: true };
}

/** Raise the tower on `plot` a level. */
export function upgrade(world, plot) {
  const tower = world.towers[plot];
  if (!tower) return { ok: false, why: 'empty' };
  if (world.state === 'won' || world.state === 'lost') return { ok: false, why: 'over' };
  if (world.campaign?.event) return { ok: false, why: 'event' };
  const next = TOWERS[tower.kind].levels[tower.level + 1];
  if (!next) return { ok: false, why: 'top' };
  if (world.silver < next.cost) return { ok: false, why: 'silver' };
  world.silver -= next.cost;
  world.spent += next.cost;
  tower.level++;
  tower.paid += next.cost;
  return { ok: true };
}

/** Pull the tower on `plot` down for part of what it cost. */
export function sell(world, plot) {
  const tower = world.towers[plot];
  if (!tower) return { ok: false, why: 'empty' };
  if (world.state === 'won' || world.state === 'lost') return { ok: false, why: 'over' };
  if (world.campaign?.event) return { ok: false, why: 'event' };
  const back = Math.floor(tower.paid * REFUND);
  world.silver += back;
  world.towers[plot] = null;
  return { ok: true, silver: back };
}

/** Shut a sluice gate: boats above it are held for `GATE.shut` seconds. */
export function shutGate(world, index) {
  const gate = world.gates[index];
  if (!gate) return { ok: false, why: 'gate' };
  if (gate.shutLeft > 0 || gate.cooldownLeft > 0) return { ok: false, why: 'cooling' };
  if (world.state === 'won' || world.state === 'lost') return { ok: false, why: 'over' };
  if (world.campaign?.event) return { ok: false, why: 'event' };
  if (world.campaign) return toggleGate(world,index);
  gate.shutLeft = GATE.shut;
  gate.cooldownLeft = GATE.shut + GATE.cooldown;
  return { ok: true };
}

/** Bring the next wave now; each second of the break left gives `EARLY_BONUS` silver. */
export function callWave(world) {
  if (world.state !== 'ready' && world.state !== 'break') return { ok: false, why: 'busy' };
  if (world.campaign?.event) return { ok: false, why: 'event' };
  const bonus = Math.floor(Math.max(0, world.breakLeft) * EARLY_BONUS);
  world.silver += bonus;
  startWave(world);
  return { ok: true, silver: bonus };
}

function startWave(world) {
  world.wave++;
  world.state = 'wave';
  world.breakLeft = 0;
  if (world.campaign) startPatrol(world);
  world.silver += WAVE_BONUS.base + WAVE_BONUS.per * world.wave;
  for (const group of world.waves[world.wave])
    for (let i = 0; i < group.count; i++) world.queue.push({ kind: group.kind, at: world.time + (group.delay ?? 0) + i * group.gap });
  world.queue.sort((a, b) => a.at - b.at);
}

function spawn(world, kind, way = RAIDERS[kind].way, s = 0) {
  const spec = RAIDERS[kind],
    hp = Math.round(spec.hp * world.hpScale * (1 + GROWTH * Math.max(0, world.wave)));
  const raider = { id: world.nextId++, kind, way, s, hp, max: hp, slow: 0, burnLeft: 0, burn: 0, lane: world.random() * 2 - 1, x: 0, y: 0, angle: 0 };
  place(world, raider);
  world.raiders.push(raider);
  return raider;
}

function place(world, raider) {
  const p = world.ways[raider.way].at(raider.s, raider);
  // Raiders keep to a lane of their own across the way, so a crowd does not stack on one line.
  const side = raider.way === 'water' ? 13 : 7;
  raider.x = p.x - Math.sin(p.angle) * raider.lane * side;
  raider.y = p.y + Math.cos(p.angle) * raider.lane * side;
  raider.angle = p.angle;
}

const isBoat = (raider) => raider.way === 'water';

/** The damage a hit of `kind` does to `raider`, armour and boats counted. */
export function damageTo(raider, tower, amount) {
  const spec = RAIDERS[raider.kind],
    type = TOWERS[tower].kind;
  let hit = amount;
  if (type === 'pierce' && spec.armor) hit *= 1 - spec.armor;
  if (isBoat(raider) && TOWERS[tower].vsBoat) hit *= TOWERS[tower].vsBoat;
  return hit;
}

function hurt(world, raider, amount, events, by) {
  if (raider.hp <= 0) return;
  raider.hp -= raider.pinned ? amount * 1.5 : amount;
  if (raider.hp > 0) return;
  const spec = RAIDERS[raider.kind];
  world.silver += spec.bounty;
  world.kills++;
  if (world.intercept && raider.crewFrom !== undefined) world.intercept.crewStopped++;
  events.push({ type: 'kill', id: raider.id, kind: raider.kind, x: raider.x, y: raider.y, bounty: spec.bounty, by });
  // A sinking boat's crew jump ashore and go on along the towpath from the nearest point of it.
  if (spec.crew) {
    const ashore = landingPoint(raider, world);
    for (let i = 0; i < spec.crew; i++) {
      const man = spawn(world, 'raider', 'road', Math.max(0, ashore.s - 10 + i * 12));
      if (world.intercept) {
        man.crewFrom = raider.id;
        world.intercept.landed++;
      }
      events.push({ type: 'ashore', id: man.id, x: man.x, y: man.y, from: raider.id });
    }
  }
}

/** The haste the gongs around a tower give it: the strongest one counts. */
function hasteAt(world, tower) {
  let haste = 0;
  for (const other of world.towers) {
    if (!other || other.kind !== 'gong' || other === tower) continue;
    const level = TOWERS.gong.levels[other.level];
    if (Math.hypot(other.x - tower.x, other.y - tower.y) <= level.aura) haste = Math.max(haste, level.haste);
  }
  return haste;
}

/** The raider a tower aims at: the one furthest along its way, within range. */
export function targetOf(world, tower) {
  const level = TOWERS[tower.kind].levels[tower.level];
  let best = null,
    bestProgress = -1;
  for (const raider of world.raiders) {
    if (raider.hp <= 0) continue;
    const distance = Math.hypot(raider.x - tower.x, raider.y - tower.y);
    if (distance > level.range || distance < (level.minRange ?? 0)) continue;
    const progress = raider.s / world.ways[raider.way].length;
    if (progress > bestProgress) {
      bestProgress = progress;
      best = raider;
    }
  }
  return best;
}

/**
 * One step of `seconds`. Returns what happened, for the view and the sound: `wave`, `spawn`, `shot`, `hit`, `kill`,
 * `ashore`, `leak`, `gate`, `won` and `lost` events.
 */
export function step(world, seconds, events = []) {
  if (world.state === 'won' || world.state === 'lost' || world.campaign?.event) return events;
  const dt = Math.min(seconds, 0.1);
  world.time += dt;

  // The break between waves runs down; the next wave comes by itself when it is over.
  if (world.state === 'ready' || world.state === 'break') {
    world.breakLeft -= dt;
    if (world.breakLeft <= 0) {
      startWave(world);
      events.push({ type: 'wave', wave: world.wave });
    }
  }
  while (world.queue.length && world.queue[0].at <= world.time) {
    const raider = spawn(world, world.queue.shift().kind);
    events.push({ type: 'spawn', id: raider.id, kind: raider.kind });
  }
  if (!world.campaign && world.state === 'wave' && !world.queue.length && world.wave < world.waves.length - 1) {
    world.state = 'break';
    world.breakLeft = world.intercept ? INTERCEPT_PACING.break : BREAK;
  }

  // Gates.
  for (const [index, gate] of world.gates.entries()) {
    const wasShut = gate.shutLeft > 0;
    gate.shutLeft = Math.max(0, gate.shutLeft - dt);
    gate.cooldownLeft = Math.max(0, gate.cooldownLeft - dt);
    if (wasShut && gate.shutLeft === 0) events.push({ type: 'gate', gate: index, open: true });
  }

  if (world.campaign) stepCampaign(world,dt,events);

  // Gongs slow what is in their reach; the strongest gong counts.
  for (const raider of world.raiders) raider.slow = 0;
  for (const tower of world.towers) {
    if (!tower || tower.kind !== 'gong') continue;
    const level = TOWERS.gong.levels[tower.level];
    for (const raider of world.raiders) if (Math.hypot(raider.x - tower.x, raider.y - tower.y) <= level.range) raider.slow = Math.max(raider.slow, level.slow);
  }

  // Raiders move, burn and reach the wall. A boat stops behind a shut gate, and the boats behind it stop in a queue.
  const held = world.gates.some(gate => gate.shutLeft > 0) ? new Map() : undefined,
    gateFor = held && (world.intercept || world.campaign) ? new Map() : undefined,
    touchingGate = gateFor && new Set();
  if (held) for (const raider of world.raiders.filter(isBoat).sort((a, b) => b.s - a.s)) {
    const index = world.gates.findIndex((gate) => gate.shutLeft > 0 && raider.s <= gate.at);
    if (index === -1) continue;
    const gate = world.gates[index];
    const first = held.get(gate),
      behind = first ?? gate.at - 14,
      { radius, speed } = RAIDERS[raider.kind];
    held.set(gate, Math.min(behind, raider.s + radius) - radius * 2 - 4);
    raider.limit = Math.min(behind - radius, gate.at - 14);
    if (touchingGate) {
      // The existing spacing also separates ships travelling far upstream. A counted queue must extend to the gate.
      const reached = raider.s + speed * (1 - raider.slow) * (world.campaign ? marchRate(world.campaign,raider) : 1) * dt > raider.limit;
      if (reached && (first === undefined || touchingGate.has(gate))) {
        touchingGate.add(gate);
        gateFor.set(raider, index);
      } else touchingGate.delete(gate);
    }
  }
  for (const raider of world.raiders) {
    const spec = RAIDERS[raider.kind];
    const path = world.ways[raider.way];
    const free = raider.s + spec.speed * (1 - raider.slow) * (world.campaign ? marchRate(world.campaign,raider) : 1) * dt;
    let next = free;
    if (raider.limit !== undefined && isBoat(raider)) next = Math.max(raider.s, Math.min(next, raider.limit));
    raider.limit = undefined;
    raider.s = next;
    if (world.campaign) raider.pinned = next < free && gateFor?.has(raider);
    place(world, raider);
    if (raider.burnLeft > 0) {
      raider.burnLeft -= dt;
      hurt(world, raider, raider.burn * dt, events, 'fire');
    }
    // The queue also sets limits for approaching boats. Only count a surviving boat once its motion is clipped.
    if (gateFor && raider.hp > 0 && next < free) {
      const index = gateFor.get(raider);
      if (index !== undefined && !((raider.heldAt ?? 0) & (1 << index))) {
        raider.heldAt = (raider.heldAt ?? 0) | (1 << index);
        if (world.intercept) world.intercept.held[index]++;
        if (world.campaign) {
          world.campaign.held++;
          events.push({type:'held',gate:index,id:raider.id});
        }
      }
    }
    if (raider.hp > 0 && raider.s >= path.length) {
      raider.hp = 0;
      raider.leaked = true;
      world.lives -= spec.leak;
      world.leaked++;
      if (world.campaign && raider.kind === 'flagship') world.campaign.flagshipPassed = true;
      if (world.intercept && raider.crewFrom !== undefined) world.intercept.crewLeaked++;
      events.push({ type: 'leak', id: raider.id, kind: raider.kind, lives: spec.leak });
    }
  }

  // Towers aim and shoot.
  for (const tower of world.towers) {
    if (!tower || tower.kind === 'gong') continue;
    tower.cooldown -= dt * (1 + hasteAt(world, tower)) * (world.campaign ? defenceRate(world.campaign) : 1);
    const target = targetOf(world, tower);
    if (target) tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    if (tower.cooldown > 0 || !target) continue;
    const level = TOWERS[tower.kind].levels[tower.level],
      type = TOWERS[tower.kind].kind;
    tower.cooldown = 1 / level.rate;
    const distance = Math.hypot(target.x - tower.x, target.y - tower.y);
    const shot = {
      id: world.nextId++,
      tower: tower.kind,
      level: tower.level,
      type,
      from: tower.plot,
      x0: tower.x,
      y0: tower.y,
      x: target.x,
      y: target.y,
      target: target.id,
      t: 0,
      flight: Math.max(0.12, (distance / 100) * FLIGHT[type])
    };
    world.shots.push(shot);
    events.push({ type: 'shot', id: shot.id, tower: tower.kind, from: tower.plot, x: target.x, y: target.y });
  }

  // Shots land. Arrows and fire arrows follow their mark; a stone lands where it was thrown.
  for (const shot of world.shots) {
    shot.t += dt;
    const target = world.raiders.find((r) => r.id === shot.target && r.hp > 0);
    if (target && shot.type !== 'blast') {
      shot.x = target.x;
      shot.y = target.y;
    }
    if (shot.t < shot.flight) continue;
    shot.done = true;
    const level = TOWERS[shot.tower].levels[shot.level];
    if (shot.type === 'blast') {
      for (const raider of world.raiders) {
        if (raider.hp <= 0) continue;
        const d = Math.hypot(raider.x - shot.x, raider.y - shot.y);
        if (d <= level.splash + RAIDERS[raider.kind].radius) hurt(world, raider, damageTo(raider, shot.tower, level.damage * (d < level.splash * 0.4 ? 1 : 0.6)), events, shot.tower);
      }
      events.push({ type: 'hit', tower: shot.tower, level: shot.level, from: shot.from, x: shot.x, y: shot.y, splash: level.splash });
    } else if (target) {
      hurt(world, target, damageTo(target, shot.tower, level.damage), events, shot.tower);
      if (shot.type === 'fire') {
        target.burn = Math.max(target.burn, level.burn * (isBoat(target) ? TOWERS.fire.vsBoat : 1));
        target.burnLeft = Math.max(target.burnLeft, level.burnFor);
      }
      events.push({ type: 'hit', tower: shot.tower, level: shot.level, from: shot.from, x: shot.x, y: shot.y, id: target.id });
    }
  }
  if (world.shots.some(shot => shot.done)) world.shots = world.shots.filter(shot => !shot.done);
  if (world.raiders.some(raider => raider.hp <= 0)) world.raiders = world.raiders.filter(raider => raider.hp > 0);

  if (world.campaign) {
    settlePatrol(world,events);
  } else if (world.lives <= 0) {
    world.lives = 0;
    world.state = 'lost';
    events.push({ type: 'lost', wave: world.wave });
  } else if (world.wave === world.waves.length - 1 && !world.queue.length && !world.raiders.length) {
    world.state = 'won';
    events.push({ type: 'won', stars: stars(world.lives, world.livesAtStart) });
  }
  return events;
}

/** The stars a finished game earned. */
export const starsOf = (world) => world.campaign ? campaignStars(world) : (world.state === 'won' ? stars(world.lives, world.livesAtStart) : 0);
