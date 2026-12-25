// The rules of a race: how karts drive, drift, bump and jump, how rivals
// steer, what the items do, and who is in which place. Nothing here touches
// the page or the renderer, so a whole race can run in Node (see
// tools/headless.mjs). The view and the sound read the kart fields and the
// `events` list after each update.
import { CLASSES, DRIVE, ITEMS, ITEM_KEYS, RACERS, racerTuning } from './data.mjs';
import { cleanExit, findApexes } from './sim-apex.mjs';
import { driftWheel, steerKart, suspension, tyreGrip } from './steering-model.mjs';
import { wrapAngle } from './track.mjs';
import { beginTrial } from './trial.mjs';

const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
const sign = (v) => (v < 0 ? -1 : 1);
const HZ = 120;

/** A small repeatable random source, so a seed replays the same race. */
function randomSource(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Controls with nothing pressed. `steer` is -1 (left) to 1 (right). */
export const idleControls = () => ({ throttle: 0, brake: 0, steer: 0, drift: false, item: false });

/**
 * Start a race on `track`. `entries` lists the karts in grid order as
 * `{ racer, human }` where `racer` indexes RACERS; at most one is human.
 * `klass` indexes CLASSES. Call `startCountdown()` when the intro is over and
 * `update(dt, controls)` every frame with the human's controls.
 */
export function createRace({ track, entries, klass = 1, laps = 3, seed = 1, trial = false }) {
  if (trial) {
    if (entries.length !== 1 || !entries[0].human) throw new RangeError('A time trial needs exactly one driver');
    laps = 1;
  }
  const random = randomSource(seed);
  const rules = CLASSES[klass] ?? CLASSES[1];
  const lapLength = track.length;
  const bends = findApexes(track);
  const race = {
    track,
    laps,
    trial,
    klass: rules,
    /** 'grid' before the countdown, then 'countdown', 'race' and 'done'. */
    state: 'grid',
    time: 0, // seconds since GO
    countdown: DRIVE.countdown,
    karts: [],
    /** Firecrackers, balls, kites and rockets in play. */
    things: [],
    boxes: trial ? [] : track.boxes.map((box, index) => ({ ...box, index, timer: 0 })),
    coins: track.coins.map((coin, index) => ({ ...coin, index, timer: 0 })),
    /** Rolling drums; `offset` is where each one is across the road right now. */
    drums: track.drums.map((drum, index) => ({ ...drum, index, offset: 0, roll: 0 })),
    /** Seconds since the race was created; it runs through the countdown too and moves the drums. */
    clock: 0,
    /** What happened in the last update; the caller empties it. */
    events: [],
    human: undefined,
    finishedCount: 0,
  };
  const emit = (type, more) => race.events.push({ type, ...more });
  let thunderWait = 0,
    rocketWait = 0,
    endTimer = 0,
    lastCount = 0;

  // ---- karts ----------------------------------------------------------------------
  entries.forEach((entry, index) => {
    // The same starting distance as the human in a full field.
    const slot = track.gridSlot(trial ? RACERS.length - 1 : index),
      racer = RACERS[entry.racer];
    const kart = {
      index,
      racer: entry.racer,
      human: Boolean(entry.human),
      tuning: racerTuning(racer),
      // Where it is and how it moves. Forward is (sin heading, cos heading).
      x: slot.x,
      y: slot.y,
      z: slot.z,
      vx: 0,
      vy: 0,
      vz: 0,
      heading: slot.heading,
      speed: 0, // along the heading; negative in reverse
      slip: 0, // sideways speed, positive to the right
      airborne: false,
      // Where that is on the track.
      station: -1,
      s: 0,
      lateral: 0,
      ground: slot.y,
      slope: 0, // how steeply the road climbs in the direction of travel
      grass: false,
      /** Metres driven since the start line; negative on the grid. */
      total: 0,
      lap: 0,
      place: index + 1,
      finished: false,
      finishTime: 0,
      lapStart: 0,
      bestLap: 0,
      wrongWay: false,
      // Driving state.
      steer: 0, // actual wheel travel, -1 left to +1 right
      yawRate: 0, // radians per second, positive when turning right
      roll: 0, // normalised lateral load, positive on right turns
      pitch: 0, // normalised longitudinal load, positive when accelerating
      assisting: false,
      assistTime: 0,
      apexes: 0,
      apexEntry: undefined,
      nextApex: 0,
      throttle: 0,
      drifting: false,
      driftDir: 1, // 1 drifts right, -1 left
      driftBlend: 0,
      counterSteer: 0,
      driftCharge: 0,
      driftLevel: 0,
      hop: 0, // seconds left of the little hop that starts a drift
      boost: 0,
      boostDuration: 0,
      boostStrength: 1,
      bell: 0,
      shrink: 0,
      spin: 0,
      spinTotal: 1,
      spinKind: '',
      safe: 0, // seconds during which nothing can hit it
      stall: 0,
      rev: 0, // how long the accelerator has been held in the countdown
      fromRamp: false,
      trick: false,
      // Items.
      item: undefined,
      itemCount: 0,
      roulette: 0,
      // Bookkeeping.
      pace: 1,
      padWait: 0,
      rampWait: 0,
      wallWait: 0,
      bumpWait: 0,
      wrongTime: 0,
      // Coins, slipstream, hazards and the newer items.
      coins: 0,
      draft: 0, // seconds spent in another kart's tow
      mud: false,
      inked: 0,
      cloud: 0,
      jade: 0,
      gateWait: 0,
      thudWait: 0,
      stuck: 0,
      driftHeld: false,
      driftReady: false,
      itemHeld: false,
      driftPress: 0,
      itemPress: 0,
      controls: idleControls(),
      ai: {
        lane: (random() * 2 - 1) * 0.5,
        laneTimer: random() * 3,
        target: slot.lateral,
        reverse: 0,
        braking: false,
        driftRest: 0,
        itemDelay: 0,
        itemAge: 0,
        driftTime: 0,
        temper: 0.97 + random() * 0.06, // each rival is a touch faster or slower
        nerve: random(), // compared with the class's skill: decides rocket starts and drifting
      },
    };
    const at = track.locate(kart.x, kart.z, -1, {});
    kart.station = at.index;
    kart.s = at.s;
    kart.lateral = at.lateral;
    kart.total = track.delta(0, at.s);
    kart.ai.progress = kart.total;
    race.karts.push(kart);
    if (kart.human) race.human = kart;
  });
  const stopwatch = trial ? beginTrial(race, bends, HZ) : undefined;

  // ---- boosts and hits -------------------------------------------------------------
  function boost(kart, seconds, strength, source) {
    kart.boostStrength = kart.boost > 0 ? Math.max(kart.boostStrength, strength) : strength;
    kart.boost = Math.max(kart.boost, seconds);
    kart.boostDuration = kart.boost;
    kart.speed += 5 * strength;
    emit('boost', { kart: kart.index, source });
  }

  function endDrift(kart, fire) {
    if (!kart.drifting) return;
    const level = kart.driftLevel;
    kart.drifting = false;
    kart.driftLevel = 0;
    kart.driftCharge = 0;
    if (fire && level > 0) {
      emit('turbo', { kart: kart.index, level });
      boost(kart, DRIVE.turboSeconds[level - 1], DRIVE.turboStrength[level - 1], 'turbo');
    }
  }

  /** Hit a kart: 'spin', 'tumble' or 'shrink'. Returns whether it took effect. */
  function hit(kart, kind) {
    if (kart.bell > 0 || kart.cloud > 0 || kart.finished) return false;
    // A jade charm takes the blow and breaks.
    if (kart.jade > 0) {
      kart.jade = 0;
      kart.safe = Math.max(kart.safe, 1.2);
      emit('blocked', { kart: kart.index });
      return false;
    }
    if (kind === 'shrink') {
      kart.shrink = DRIVE.shrinkSeconds;
      kart.item = undefined;
      kart.itemCount = 0;
      kart.roulette = 0;
      if (kart.safe <= 0) {
        endDrift(kart, false);
        kart.boost = 0;
        spinOut(kart, 'spin', 0.8, 0.55);
      }
      emit('hit', { kart: kart.index, kind });
      return true;
    }
    if (kart.safe > 0) return false;
    endDrift(kart, false);
    kart.boost = 0;
    if (kind === 'tumble') spinOut(kart, 'tumble', DRIVE.tumbleSeconds, 0.12);
    else spinOut(kart, 'spin', DRIVE.spinSeconds, 0.45);
    // A knock spills a few coins.
    const lost = Math.min(3, kart.coins);
    kart.coins -= lost;
    emit('hit', { kart: kart.index, kind, lost });
    return true;
  }
  function spinOut(kart, kind, seconds, keep) {
    kart.spinKind = kind;
    kart.spin = kart.spinTotal = seconds;
    kart.safe = Math.max(kart.safe, seconds + 1.4);
    kart.speed *= keep;
    kart.slip *= keep;
  }

  /** Put a kart back on the centre line, facing the right way. */
  function rescue(kart) {
    // Beside the centre line if a stone lion stands on it just here.
    const blocked = track.lions.some((lion) => Math.abs(track.delta(kart.s, lion.s)) < 14 && Math.abs(lion.lateral) < 3);
    const at = track.sample(kart.s, blocked ? 4.5 : 0, {});
    kart.x = at.x;
    kart.z = at.z;
    kart.y = at.y;
    kart.heading = at.heading;
    kart.speed = kart.slip = kart.vy = 0;
    kart.vx = kart.vz = kart.steer = kart.driftBlend = 0;
    kart.apexEntry = undefined;
    kart.airborne = false;
    kart.stuck = 0;
    kart.ai.reverse = 0;
    kart.ai.progress = kart.total;
    kart.safe = Math.max(kart.safe, 1.5);
    endDrift(kart, false);
    emit('rescue', { kart: kart.index });
  }

  // ---- items -----------------------------------------------------------------------
  function rollItem(kart) {
    const column = clamp(kart.place, 1, 8) - 1;
    let sum = 0;
    const weights = ITEM_KEYS.map((key) => {
      let weight = ITEMS[key].chances[column];
      // One storm or rocket at a time is plenty.
      if (key === 'thunder' && thunderWait > 0) weight = 0;
      if (key === 'rocket' && rocketWait > 0) weight = 0;
      sum += weight;
      return weight;
    });
    let pick = random() * sum,
      chosen = 'chili';
    for (let i = 0; i < ITEM_KEYS.length; i++) {
      pick -= weights[i];
      if (pick < 0) {
        chosen = ITEM_KEYS[i];
        break;
      }
    }
    if (chosen === 'thunder') thunderWait = 30;
    if (chosen === 'rocket') rocketWait = 15;
    kart.item = chosen;
    kart.itemCount = ITEMS[chosen].count ?? 1;
    kart.ai.itemDelay = 0.8 + random() * 2.5;
    kart.ai.itemAge = 0;
    emit('item', { kart: kart.index, item: chosen });
  }

  function useItem(kart) {
    const item = kart.item;
    if (!item || kart.roulette > 0 || kart.spin > 0) return;
    const fx = Math.sin(kart.heading),
      fz = Math.cos(kart.heading);
    kart.itemCount--;
    if (kart.itemCount <= 0) kart.item = undefined;
    emit('use', { kart: kart.index, item });
    if (item === 'chili' || item === 'chili3') boost(kart, DRIVE.chiliSeconds, 1, 'chili');
    else if (item === 'firecracker') {
      // This hazard stays put. Locate it once with the owner's station hint.
      const x = kart.x - fx * 2.8, z = kart.z - fz * 2.8;
      const { s, lateral } = track.locate(x, z, kart.station, {});
      race.things.push({
        kind: 'firecracker',
        owner: kart.index,
        s, lateral, x, z,
        y: kart.ground,
        life: 60,
        arm: 0.5,
        age: 0,
      });
    } else if (item === 'cuju') {
      const pace = Math.max(kart.speed, 18) + 26;
      race.things.push({
        kind: 'cuju',
        owner: kart.index,
        x: kart.x + fx * 2.8,
        y: kart.ground,
        z: kart.z + fz * 2.8,
        vx: fx * pace,
        vz: fz * pace,
        station: kart.station,
        bounces: 6,
        life: 9,
        arm: 0.4,
        age: 0,
      });
    } else if (item === 'kite') {
      // Chases whoever is one place ahead.
      const target = race.karts.find((other) => other.place === kart.place - 1);
      race.things.push({
        kind: 'kite',
        owner: kart.index,
        target: target?.index ?? -1,
        s: kart.s + 3,
        lateral: kart.lateral,
        x: kart.x,
        y: kart.ground,
        z: kart.z,
        heading: kart.heading,
        life: 10,
        arm: 0.5,
        age: 0,
      });
    } else if (item === 'rocket')
      race.things.push({
        kind: 'rocket',
        owner: kart.index,
        s: kart.s + 3,
        lateral: kart.lateral,
        x: kart.x,
        y: kart.ground,
        z: kart.z,
        heading: kart.heading,
        height: 0,
        dive: 0,
        life: 25,
        age: 0,
      });
    else if (item === 'bell') {
      kart.bell = DRIVE.bellSeconds;
      kart.shrink = 0;
      if (kart.spin > 0) kart.spin = 0;
    } else if (item === 'thunder') {
      emit('thunder', { kart: kart.index });
      for (const other of race.karts) if (other !== kart) hit(other, 'shrink');
    } else if (item === 'jade') kart.jade = DRIVE.jadeSeconds;
    else if (item === 'gong') {
      // A ring of sound: spins nearby karts, clears nearby items and gives a push.
      emit('gong', { kart: kart.index, x: kart.x, y: kart.y, z: kart.z });
      for (const other of race.karts)
        if (other !== kart && Math.hypot(other.x - kart.x, other.z - kart.z) < DRIVE.gongRadius) hit(other, 'spin');
      for (const thing of race.things) if (Math.hypot(thing.x - kart.x, thing.z - kart.z) < DRIVE.gongRadius) thing.life = 0;
      boost(kart, 0.6, 0.7, 'gong');
    } else if (item === 'ink') {
      // Everyone ahead gets ink in the face.
      const targets = race.karts.filter(
        (other) => other.place < kart.place && !other.finished && other.bell <= 0 && other.cloud <= 0,
      );
      for (const other of targets) other.inked = DRIVE.inkSeconds;
      emit('ink', { kart: kart.index, targets: targets.map((other) => other.index) });
    } else if (item === 'cloud') {
      kart.cloud = DRIVE.cloudSeconds;
      kart.shrink = kart.spin = kart.inked = 0;
      endDrift(kart, false);
    }
  }

  const spot = {},
    here = {};
  function updateThings(dt) {
    for (const thing of race.things) {
      thing.age += dt;
      thing.life -= dt;
      if (thing.arm > 0) thing.arm -= dt;
      if (thing.kind === 'cuju') {
        thing.x += thing.vx * dt;
        thing.z += thing.vz * dt;
        const at = track.locate(thing.x, thing.z, thing.station, here);
        thing.station = at.index;
        thing.y = at.y;
        // Bounce off the walls: mirror the speed across the track's direction.
        const reach = at.limit - 0.6;
        if (Math.abs(at.lateral) > reach) {
          const rx = -Math.cos(at.heading),
            rz = Math.sin(at.heading),
            side = sign(at.lateral),
            out = thing.vx * rx + thing.vz * rz;
          thing.x -= rx * side * (Math.abs(at.lateral) - reach);
          thing.z -= rz * side * (Math.abs(at.lateral) - reach);
          if (out * side > 0) {
            thing.vx -= 2 * out * rx;
            thing.vz -= 2 * out * rz;
            thing.bounces--;
            emit('bounce', { x: thing.x, y: thing.y, z: thing.z });
          }
          if (thing.bounces < 0) thing.life = 0;
        }
      } else if (thing.kind === 'kite') {
        const target = race.karts[thing.target];
        thing.s += 58 * dt;
        // Line up with the target once it is close; otherwise hold the middle of the road.
        let aim = 0;
        if (target && !target.finished) {
          const gap = track.delta(thing.s, target.s);
          if (gap > -4 && gap < 50) aim = target.lateral;
        }
        thing.lateral += clamp(aim - thing.lateral, -10 * dt, 10 * dt);
        const at = track.sample(thing.s, thing.lateral, spot);
        thing.x = at.x;
        thing.y = at.y;
        thing.z = at.z;
        thing.heading = at.heading;
      } else if (thing.kind === 'rocket') {
        const leader = race.karts.find((kart) => kart.place === 1 && !kart.finished) ?? race.karts.find((kart) => !kart.finished);
        if (!leader) thing.life = 0;
        else if (thing.dive > 0 || Math.abs(track.delta(thing.s, leader.s)) < 12) {
          // Over the leader: drop on it and go off.
          thing.dive += dt;
          const k = clamp(thing.dive / 0.45, 0, 1);
          thing.x += (leader.x - thing.x) * k;
          thing.z += (leader.z - thing.z) * k;
          thing.y = leader.y + thing.height * (1 - k);
          if (k >= 1) {
            emit('explosion', { x: thing.x, y: leader.y, z: thing.z });
            for (const kart of race.karts) if (Math.hypot(kart.x - thing.x, kart.z - thing.z) < 8) hit(kart, 'tumble');
            thing.life = 0;
            thing.silent = true;
          }
        } else {
          thing.s += 95 * dt;
          thing.height = Math.min(9, thing.height + 14 * dt);
          thing.lateral *= Math.max(0, 1 - dt * 2);
          const at = track.sample(thing.s, thing.lateral, spot);
          thing.x = at.x;
          thing.y = at.y + thing.height;
          thing.z = at.z;
          thing.heading = at.heading;
        }
      }
      // Anything on the road hits the first kart it touches.
      if (thing.kind !== 'rocket' && thing.life > 0) {
        for (const kart of race.karts) {
          if (kart.finished || (thing.arm > 0 && kart.index === thing.owner)) continue;
          if (kart.airborne && kart.y - kart.ground > 1.6) continue;
          if (Math.hypot(kart.x - thing.x, kart.z - thing.z) > DRIVE.radius + 0.7) continue;
          hit(kart, thing.kind === 'firecracker' ? 'spin' : 'tumble');
          thing.life = 0;
          break;
        }
      }
      if (thing.life <= 0 && !thing.silent) emit('pop', { kind: thing.kind, x: thing.x, y: thing.y, z: thing.z });
    }
    race.things = race.things.filter((thing) => thing.life > 0);
  }

  // ---- rivals ----------------------------------------------------------------------
  const between = (value, low, high) => value > low && value < high;
  const aim = {};
  /** Fill `controls` for a kart the game drives. */
  function drive(kart, dt, controls) {
    const ai = kart.ai,
      skill = rules.skill,
      speed = Math.abs(kart.speed);
    const stationAt = (metres) => (kart.station + Math.round(metres / track.step) + track.count) % track.count;

    // How sharply the road turns just ahead, and the slowest corner within braking distance.
    let near = 0, maxSpeed2 = Infinity;
    const turn = kart.tuning.turnRate * (0.64 + 0.22 * skill);
    for (let d = 3; d <= 75; d += track.step) {
      const k = track.curvature[stationAt(d)];
      if (d <= 26) near += k;
      const cornerSpeed = turn / Math.max(Math.abs(k), 1e-4);
      maxSpeed2 = Math.min(maxSpeed2, cornerSpeed * cornerSpeed + 2 * 30 * d);
    }
    // A small hysteresis band prevents rapid brake taps at the threshold.
    const brake = (ai.braking = speed > Math.sqrt(maxSpeed2) + (ai.braking ? -1.3 : 0.5));
    near /= Math.floor(23 / track.step) + 1;

    // Where across the road to aim: a lane of its own on straights, the inside of corners.
    ai.laneTimer -= dt;
    if (ai.laneTimer <= 0) {
      ai.laneTimer = 2 + random() * 4;
      ai.lane = (random() * 2 - 1) * 0.55;
    }
    const half = track.halfWidth[kart.station] - 1.6,
      corner = Math.min(1, Math.abs(near) * 28);
    let lateral = ai.lane * half * (1 - corner) + -sign(near) * half * 0.6 * corner;
    // Without an item, steer for the next row of boxes; with room, take a boost pad.
    if (!kart.item && kart.roulette <= 0) {
      for (const box of race.boxes) {
        const gap = track.delta(kart.s, box.s);
        if (box.timer <= 0 && gap > 4 && gap < 45 && Math.abs(box.lateral - lateral) < 3.2) lateral = box.lateral;
      }
    }
    for (const pad of track.pads) {
      const gap = track.delta(kart.s, pad.s);
      if (gap > 4 && gap < 40 && Math.abs(pad.lateral - lateral) < 4 * skill) lateral = pad.lateral;
    }
    // Cloud gates and, until the purse is full, coins are worth a small detour.
    for (const gate of track.gates) {
      const gap = track.delta(kart.s, gate.s);
      if (gap > 4 && gap < 42 && Math.abs(gate.lateral - lateral) < 4.5 * skill) lateral = gate.lateral;
    }
    if (kart.coins < DRIVE.coinLimit)
      for (const coin of race.coins) {
        const gap = track.delta(kart.s, coin.s);
        if (coin.timer <= 0 && gap > 3 && gap < 20 && Math.abs(coin.lateral - lateral) < 2.2) lateral = coin.lateral;
      }
    // Give slower traffic a lane when there is room to pass. Road hazards
    // below have priority, so an overtake cannot aim directly at a lion.
    let traffic, nearest = 15;
    for (const other of race.karts) {
      if (other === kart || other.finished !== kart.finished) continue;
      const gap = track.delta(kart.s, other.s);
      if (gap > -1 && gap < nearest && (gap < 4 || speed > other.speed + 0.4) && Math.abs(other.lateral - kart.lateral) < 4.5) {
        nearest = gap;
        traffic = other;
      }
    }
    if (traffic) {
      const side = sign(kart.lateral - traffic.lateral);
      if ((lateral - traffic.lateral) * side < 3.4) lateral = traffic.lateral + side * 3.4;
    }
    // Keep the current passing side where possible. Constrain travel to
    // the usable side when an obstacle is already close to the verge.
    const dodge = (gap, offset, room) => {
      if (gap < -2 || gap > 24 + speed * 0.55) return;
      if (Math.abs(offset - lateral) >= room && Math.abs(offset - kart.lateral) >= room) return;
      // Reversing away from a head-on hit can put us a few centimetres
      // either side of the obstacle. Keep the chosen side through recovery.
      const from = Math.abs(kart.lateral - offset) < 1.25 ? ai.target : kart.lateral;
      const side = Math.abs(offset) + room > half ? -sign(offset) : sign(from - offset);
      lateral = offset + side * room;
    };
    if (ai.nerve < 0.35 + skill * 0.65) {
      for (const mud of track.mud) dodge(track.delta(kart.s, mud.s), mud.lateral, mud.radius + 1.3);
      for (const drum of race.drums) {
        const gap = track.delta(kart.s, drum.s);
        if (gap < -2 || gap > 40) continue;
        const arrival = race.clock + Math.max(0, gap) / Math.max(15, speed);
        dodge(gap, Math.sin(arrival * Math.PI / drum.period + drum.phase) * drum.reach, drum.radius + 2.3);
      }
    }
    // Go around firecrackers.
    for (const thing of race.things) {
      if (thing.kind !== 'firecracker') continue;
      const gap = track.delta(kart.s, thing.s);
      if (gap > 0 && gap < 30 && Math.abs(thing.lateral - lateral) < 2.8 && ai.nerve < 0.5 + skill * 0.5)
        lateral = thing.lateral + (lateral >= thing.lateral ? 3.2 : -3.2);
    }
    for (const lion of track.lions) dodge(track.delta(kart.s, lion.s), lion.lateral, lion.radius + 3);
    lateral = clamp(lateral, -half, half);
    ai.target += clamp(lateral - ai.target, -16 * dt, 16 * dt);

    const point = track.sample(kart.s + 8 + speed * 0.44, ai.target, aim),
      wanted = Math.atan2(point.x - kart.x, point.z - kart.z),
      off = wrapAngle(wanted - kart.heading);
    // A larger heading is a turn to the left, and positive steering turns right.
    controls.steer = clamp(-off * 2.8, -1, 1);
    // Ink in the eyes: the line wanders.
    if (kart.inked > 0) controls.steer = clamp(controls.steer + Math.sin(race.clock * 6 + kart.index * 2) * 0.4, -1, 1);
    controls.throttle = brake ? 0 : 1;
    controls.brake = brake ? 1 : 0;
    // Back away from an obstruction using normal brake/reverse input.
    if (ai.reverse > 0 || (Math.abs(off) > 2 && speed < 6)) {
      ai.reverse = Math.max(0, ai.reverse - dt);
      controls.throttle = 0;
      controls.brake = 1;
      controls.steer = -controls.steer;
    }

    // Drift through long corners and let go on the way out.
    const here = track.curvature[kart.station];
    ai.driftRest = Math.max(0, ai.driftRest - dt);
    if (kart.drifting) {
      ai.driftTime += dt;
      const turning = Math.abs(near) > 1 / 80 && sign(near) === -kart.driftDir;
      const wide = controls.steer * kart.driftDir < -0.32 || Math.abs(kart.lateral) > half;
      controls.drift = !wide && (turning || (kart.driftLevel === 0 && ai.driftTime < 1.1));
      if (controls.drift) controls.steer = driftWheel(controls.steer, kart.driftDir);
      else ai.driftRest = 0.45;
    } else {
      ai.driftTime = 0;
      controls.drift =
        !brake &&
        !ai.driftRest &&
        !kart.airborne &&
        speed > 18 &&
        Math.abs(near) > 1 / 48 &&
        Math.abs(here) > 1 / 90 &&
        sign(near) === sign(here) &&
        Math.abs(controls.steer) > 0.3 &&
        sign(controls.steer) === -sign(near) &&
        ai.nerve < skill;
    }

    // Items.
    controls.item = false;
    if (kart.item) {
      ai.itemAge += dt;
      if (ai.itemAge > ai.itemDelay) {
        const straight = Math.abs(near) < 1 / 120;
        let use = false;
        if (kart.item === 'chili' || kart.item === 'chili3') use = straight && kart.boost <= 0 && !kart.grass;
        else if (kart.item === 'firecracker')
          use = ai.itemAge > 9 || race.karts.some((other) => other !== kart && between(track.delta(other.s, kart.s), 2, 14));
        else if (kart.item === 'cuju')
          use =
            ai.itemAge > 10 ||
            (straight &&
              race.karts.some(
                (other) =>
                  other !== kart && between(track.delta(kart.s, other.s), 4, 36) && Math.abs(other.lateral - kart.lateral) < 4,
              ));
        else if (kart.item === 'kite' || kart.item === 'rocket' || kart.item === 'thunder')
          use = kart.place > 1 || ai.itemAge > 12;
        else if (kart.item === 'ink') use = kart.place > 1 || ai.itemAge > 10;
        else if (kart.item === 'cloud') use = kart.place > 2 || ai.itemAge > 6;
        else if (kart.item === 'gong')
          use =
            ai.itemAge > 8 || race.karts.some((other) => other !== kart && Math.hypot(other.x - kart.x, other.z - kart.z) < 11);
        else use = true;
        if (use) {
          controls.item = true;
          ai.itemAge = ai.itemDelay - 0.6; // a breath between uses of a triple
        }
      }
    }
  }

  // ---- one kart, one step ----------------------------------------------------------
  const at = {};
  let lastLion;
  function stepKart(kart, controls, dt) {
    const tuning = kart.tuning,
      racing = race.state === 'race';
    if (trial && !racing) {
      if (race.state === 'countdown') kart.rev = controls.throttle > 0.5 ? kart.rev + dt : 0;
      return;
    }
    const riding = kart.cloud > 0;
    for (const key of [
      'boost',
      'bell',
      'shrink',
      'spin',
      'safe',
      'stall',
      'hop',
      'padWait',
      'rampWait',
      'wallWait',
      'bumpWait',
      'inked',
      'cloud',
      'jade',
      'gateWait',
      'thudWait',
    ])
      if (kart[key] > 0) kart[key] = Math.max(0, kart[key] - dt);
    if (kart.roulette > 0) {
      kart.roulette -= dt;
      if (kart.roulette <= 0) rollItem(kart);
    }

    if (riding && kart.cloud <= 0) boost(kart, 0.7, 0.8, 'cloud'); // stepping off the cloud
    const free = racing && kart.spin <= 0 && kart.stall <= 0 && !riding;
    const throttle = free ? controls.throttle : 0,
      brake = free ? controls.brake : 0,
      steer = free ? controls.steer : 0;
    kart.throttle = racing ? controls.throttle : 0;
    // Revving on the grid decides the start.
    if (race.state === 'countdown') kart.rev = controls.throttle > 0.5 ? kart.rev + dt : 0;

    // Using an item and starting a drift happen on the press, not while held.
    const itemPress = controls.itemPress ?? 0;
    const driftPress = controls.driftPress ?? 0;
    // A new touch ID also survives a display frame shorter than one tick.
    if (!trial && free && ((controls.item && !kart.itemHeld) || (itemPress > 0 && itemPress !== kart.itemPress))) useItem(kart);
    kart.itemHeld = controls.item;
    kart.itemPress = itemPress;
    const driftPressed = free && ((controls.drift && !kart.driftHeld) || (driftPress > 0 && driftPress !== kart.driftPress));
    kart.driftHeld = controls.drift;
    kart.driftPress = driftPress;
    // Apply the release impulse before integrating longitudinal speed.
    if (kart.drifting && (!controls.drift || !free || driftPressed)) endDrift(kart, free);

    // ---- speed along the heading ----
    let top = tuning.topSpeed * rules.speed * kart.pace;
    if (kart.shrink > 0) top *= DRIVE.shrinkSpeed;
    top *= 1 + DRIVE.coinSpeed * kart.coins;
    if (kart.inked > 0 && !kart.human) top *= 0.92;
    const pushed = kart.boost > 0 || kart.bell > 0 || riding;
    if (kart.grass && !pushed) top *= DRIVE.grassFactor;
    if (kart.mud && !pushed) top *= DRIVE.mudFactor;
    if (riding) top = Math.max(top, DRIVE.cloudSpeed);
    if (kart.bell > 0) top += DRIVE.bellBonus;
    if (kart.boost > 0) top += DRIVE.boostBonus * kart.boostStrength;
    let speed = kart.speed;
    if (!kart.airborne) {
      // A boost lifts the speed ceiling but never defeats a brake command.
      if (kart.boost > 0 && speed < top) speed = Math.min(top, speed + DRIVE.boostPush * (1 - brake) * dt);
      else if (throttle > 0 && speed < top)
        // Pick-up fades toward the top speed.
        speed = Math.min(top, speed + tuning.acceleration * throttle * (1 - brake) * (1 - 0.55 * clamp(speed / top, 0, 1) ** 2) * dt);
      if (brake > 0) {
        if (speed > 0.5) speed = Math.max(0, speed - DRIVE.braking * brake * dt);
        else if (throttle <= 0) speed = Math.max(-DRIVE.reverseSpeed, speed - tuning.acceleration * 0.7 * brake * dt);
      }
      if (throttle <= 0 && brake <= 0 && kart.boost <= 0) speed -= sign(speed) * Math.min(Math.abs(speed), DRIVE.coasting * dt);
      // Grass and mud drag a fast kart down hard; on tarmac extra speed bleeds off gently.
      if (speed > top) speed -= Math.min(speed - top, ((kart.grass || kart.mud) && !pushed ? 48 : 16) * dt);
      // Hills: slower up, faster down.
      speed -= kart.slope * DRIVE.gravity * 0.35 * dt;
    }

    // Human players can hold before turning, even after the little hop
    // has landed. One press arms one slide and never repeats the hop.
    if (!controls.drift || !free || kart.airborne) kart.driftReady = false;
    else if (driftPressed && kart.human) kart.driftReady = true;
    // ---- hop and drift ----
    if (driftPressed) {
      if (kart.airborne) {
        if (kart.fromRamp && !kart.trick) emit('trick', { kart: kart.index });
        kart.trick = kart.fromRamp;
      } else {
        kart.hop = 0.28;
        emit('hop', { kart: kart.index });
      }
    }
    if (
      !kart.drifting &&
      controls.drift &&
      free &&
      !kart.airborne &&
      (kart.human ? kart.driftReady : kart.hop > 0) &&
      Math.abs(steer) > 0.3 &&
      speed > DRIVE.driftMinSpeed
    ) {
      kart.driftReady = false;
      kart.drifting = true;
      kart.driftDir = sign(steer);
      kart.driftCharge = 0;
      kart.driftLevel = 0;
      emit('drift', { kart: kart.index });
    }
    if (kart.drifting) {
      if (speed < 8) endDrift(kart, false);
      else {
        // Steering into the slide charges fastest; opening the arc can
        // still hold a charge. A jump carries the level until landing.
        if (!kart.airborne && !kart.grass && !kart.mud)
          kart.driftCharge += dt * tuning.driftCharge * (0.85 + 0.4 * Math.max(0, steer * kart.driftDir));
        const level = DRIVE.driftLevels.filter((seconds) => kart.driftCharge >= seconds).length;
        if (level > kart.driftLevel) {
          kart.driftLevel = level;
          emit('driftLevel', { kart: kart.index, level });
        }
      }
    }

    // ---- turning ----
    let yaw = steerKart(kart, track, controls, speed, free, dt);
    // On the somersault cloud the kart flies itself down the middle of the road.
    if (riding) {
      const point = track.sample(kart.s + 16, kart.lateral * 0.6, at);
      yaw = clamp(-wrapAngle(Math.atan2(point.x - kart.x, point.z - kart.z) - kart.heading) * 8, -4, 4);
      speed = Math.min(DRIVE.cloudSpeed, speed + 70 * dt);
    }
    kart.yawRate = yaw;
    // World velocity before the turn, measured again along the new heading.
    let fx = Math.sin(kart.heading),
      fz = Math.cos(kart.heading);
    const vx = fx * speed - fz * kart.slip,
      vz = fz * speed + fx * kart.slip;
    kart.heading = wrapAngle(kart.heading - yaw * dt);
    fx = Math.sin(kart.heading);
    fz = Math.cos(kart.heading);
    speed = vx * fx + vz * fz;
    let slip = vx * -fz + vz * fx;
    // Grip kills the sideways part; most of that speed carries into the new direction.
    const before = Math.hypot(speed, slip), grip = tyreGrip(kart, riding);
    slip *= Math.exp(-grip * dt);
    const after = Math.hypot(speed, slip);
    if (after > 0.01 && !kart.airborne) {
      const kept = after + (before - after) * 0.85;
      speed = sign(speed) * Math.sqrt(Math.max(0, kept * kept - slip * slip));
    }

    // ---- move, then ask the track where that is ----
    kart.x += (fx * speed - fz * slip) * dt;
    kart.z += (fz * speed + fx * slip) * dt;
    const previous = kart.s;
    track.locate(kart.x, kart.z, kart.station, at);
    kart.station = at.index;

    // Walls: slide along, lose a little speed, bounce off a little.
    const reach = at.limit - DRIVE.radius;
    if (Math.abs(at.lateral) > reach) {
      const rx = -Math.cos(at.heading),
        rz = Math.sin(at.heading),
        side = sign(at.lateral),
        over = Math.abs(at.lateral) - reach;
      kart.x -= rx * side * over;
      kart.z -= rz * side * over;
      at.lateral = side * reach;
      let wx = fx * speed - fz * slip,
        wz = fz * speed + fx * slip;
      const into = (wx * rx + wz * rz) * side;
      if (into > 0) {
        wx -= 1.35 * into * side * rx;
        wz -= 1.35 * into * side * rz;
        const drag = 1 - Math.min(0.5, into * 0.03);
        speed = (wx * fx + wz * fz) * drag;
        slip = (wx * -fz + wz * fx) * drag;
        if (into > 5 && kart.wallWait <= 0) {
          kart.wallWait = 0.4;
          emit('wall', { kart: kart.index, hard: into > 12 });
          if (kart.drifting) endDrift(kart, false);
        }
      }
    }
    kart.s = at.s;
    kart.lateral = at.lateral;
    kart.ground = at.y;
    kart.slope = at.slope * Math.cos(wrapAngle(kart.heading - at.heading));
    kart.grass = !at.bridge && Math.abs(at.lateral) > at.halfWidth + 0.7;
    kart.speed = speed;
    kart.slip = slip;
    const prevX = kart.vx, prevZ = kart.vz;
    kart.vx = fx * speed - fz * slip;
    kart.vz = fz * speed + fx * slip;
    suspension(kart, prevX, prevZ, fx, fz, dt);

    // ---- up and down ----
    if (kart.airborne) {
      kart.vy -= DRIVE.gravity * dt;
      kart.y += kart.vy * dt;
      if (kart.y <= kart.ground) {
        kart.y = kart.ground;
        kart.airborne = false;
        emit('land', { kart: kart.index, ramp: kart.fromRamp });
        if (kart.fromRamp && kart.trick) boost(kart, 0.9, 0.85, 'trick');
        kart.fromRamp = kart.trick = false;
      }
    } else kart.y = kart.ground;

    // ---- ramps and boost pads ----
    if (!kart.airborne) {
      if (kart.rampWait <= 0 && speed > 12)
        for (const ramp of track.ramps)
          if (Math.abs(track.delta(ramp.s, kart.s)) < ramp.halfLength && Math.abs(kart.lateral - ramp.lateral) < ramp.halfWidth) {
            kart.airborne = true;
            kart.fromRamp = true;
            kart.trick = false;
            kart.vy = 9 + 0.16 * speed;
            kart.rampWait = 1.5;
            emit('jump', { kart: kart.index });
            break;
          }
      if (kart.padWait <= 0)
        for (const pad of track.pads)
          if (Math.abs(track.delta(pad.s, kart.s)) < pad.halfLength && Math.abs(kart.lateral - pad.lateral) < pad.halfWidth) {
            kart.padWait = 1;
            boost(kart, DRIVE.padSeconds, 1, 'pad');
            break;
          }
    }

    // ---- cloud gates, coins, mud, stone lions and drums ----
    if (kart.gateWait <= 0)
      for (const gate of track.gates)
        if (
          track.delta(previous, gate.s) > 0 &&
          track.delta(kart.s, gate.s) <= 0 &&
          Math.abs(kart.lateral - gate.lateral) < gate.halfWidth
        ) {
          kart.gateWait = 1;
          boost(kart, 0.9, 0.85, 'gate');
          break;
        }
    for (const coin of race.coins) {
      if (
        coin.timer > 0 ||
        Math.abs(kart.x - coin.x) > 2 ||
        Math.hypot(kart.x - coin.x, kart.z - coin.z) > 2 ||
        kart.y - kart.ground > 2.5
      )
        continue;
      coin.timer = 9;
      if (kart.coins < DRIVE.coinLimit) kart.coins++;
      emit('coin', { kart: kart.index, coin: coin.index, full: kart.coins === DRIVE.coinLimit });
    }
    const inMud = !kart.airborne && track.mud.some((mud) => Math.hypot(kart.x - mud.x, kart.z - mud.z) < mud.radius);
    if (inMud && !kart.mud && Math.abs(kart.speed) > 8) emit('mud', { kart: kart.index });
    kart.mud = inMud;
    const driving = kart.human && controls !== kart.controls && !kart.finished && !kart.airborne &&
      throttle > 0 && !brake && kart.speed > 0;
    let contact;
    for (const lion of track.lions) {
      if (bounceOff(kart, lion.x, lion.z, lion.radius, false, driving && lion === lastLion)) contact = lion;
    }
    if (kart.human) lastLion = contact;
    for (const drum of race.drums) if (bounceOff(kart, drum.x, drum.z, drum.radius, true) && !riding) hit(kart, 'spin');

    // ---- item boxes ----
    for (const box of race.boxes) {
      if (box.timer > 0 || Math.hypot(kart.x - box.x, kart.z - box.z) > 2.4 || kart.y - kart.ground > 2.5) continue;
      box.timer = 4;
      emit('box', { kart: kart.index, box: box.index });
      if (!kart.item && kart.roulette <= 0 && !kart.finished) kart.roulette = kart.human ? 1.7 : 1.1;
    }

    // ---- progress around the lap ----
    kart.total += clamp(track.delta(previous, kart.s), -25, 25);
    if (racing && !kart.finished) {
      const awarded = cleanExit(kart, at, previous, controls, track, bends);
      if (awarded) {
        emit('apex', { kart: kart.index });
        boost(kart, 0.36, 0.4, 'apex');
      }
      stopwatch?.sample(at, controls, awarded);
      const lap = Math.floor(kart.total / lapLength) + 1;
      if (lap > kart.lap) {
        if (kart.lap >= 1) {
          const lapTime = race.time - kart.lapStart;
          if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
        }
        kart.lapStart = race.time;
        kart.lap = lap;
        if (lap > laps) {
          kart.finished = true;
          kart.finishTime = race.time;
          if (trial) kart.bestLap = race.time;
          kart.lap = laps;
          kart.place = ++race.finishedCount;
          endDrift(kart, false);
          emit('finish', { kart: kart.index, place: kart.place });
        } else if (lap > 1) emit('lap', { kart: kart.index, lap, final: lap === laps });
      }
      // Driving against the flow for a moment shows the warning.
      const against = Math.cos(wrapAngle(kart.heading - at.heading)) < -0.3 && speed > 4;
      kart.wrongTime = against ? kart.wrongTime + dt : 0;
      kart.wrongWay = kart.wrongTime > 1;
      // Measure net progress so a rival rocking against a lion cannot
      // reset its recovery timer just by going backwards and forwards.
      if (!kart.human) {
        const ai = kart.ai;
        if (kart.total > ai.progress + 2 || kart.spin > 0) {
          ai.progress = kart.total;
          kart.stuck = 0;
        } else {
          if (kart.stuck < 0.65 && kart.stuck + dt >= 0.65 && Math.abs(speed) < 3) ai.reverse = 0.48;
          kart.stuck += dt;
        }
        if (kart.stuck > 2.5 || kart.wrongTime > 2.5) rescue(kart);
      }
    }
  }

  /**
   * Keep a kart out of a round obstacle at (x, z). Returns whether they touched.
   * A stone lion costs most of the kart's speed; a `soft` one (a drum) only shoves it aside.
   */
  function bounceOff(kart, x, z, radius, soft, sliding = false) {
    const dx = kart.x - x,
      dz = kart.z - z,
      distance = Math.hypot(dx, dz),
      reach = radius + DRIVE.radius * 0.85;
    if (distance >= reach || distance < 1e-4 || kart.y - kart.ground > 2.2) return false;
    const nx = dx / distance,
      nz = dz / distance;
    kart.x += nx * (reach - distance);
    kart.z += nz * (reach - distance);
    const into = -(kart.vx * nx + kart.vz * nz);
    if (into > 0) {
      // The first impact has already taken its toll. Under steady throttle
      // remove only the small inward velocity on subsequent contact ticks.
      // Applying the impact loss at 120 Hz would erase all tangential motion.
      if (sliding && into < 1.5) {
        shove(kart, nx * into, nz * into);
        return true;
      }
      shove(kart, nx * into * 1.5, nz * into * 1.5);
      if (!soft) {
        kart.speed *= 0.6;
        kart.slip *= 0.6;
        if (kart.drifting) endDrift(kart, false);
      }
      if (into > 4 && kart.thudWait <= 0) {
        kart.thudWait = 0.4;
        emit('thud', { kart: kart.index, hard: into > 12, drum: soft });
      }
    }
    return true;
  }

  /** Push overlapping karts apart; the heavier one gives way less. */
  function collide() {
    const karts = race.karts;
    for (let i = 0; i < karts.length; i++)
      for (let j = i + 1; j < karts.length; j++) {
        const a = karts[i],
          b = karts[j],
          dx = b.x - a.x,
          dz = b.z - a.z,
          distance = Math.hypot(dx, dz),
          reach = DRIVE.radius * 2;
        if (distance >= reach || distance < 1e-4 || Math.abs(a.y - b.y) > 1.5) continue;
        const nx = dx / distance,
          nz = dz / distance,
          massA = a.tuning.mass * (a.bell > 0 ? 25 : a.shrink > 0 ? 0.35 : 1),
          massB = b.tuning.mass * (b.bell > 0 ? 25 : b.shrink > 0 ? 0.35 : 1),
          shareA = massB / (massA + massB),
          overlap = reach - distance;
        a.x -= nx * overlap * shareA;
        a.z -= nz * overlap * shareA;
        b.x += nx * overlap * (1 - shareA);
        b.z += nz * overlap * (1 - shareA);
        const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (closing > 0) {
          const push = closing * 1.3;
          shove(a, -nx * push * shareA, -nz * push * shareA);
          shove(b, nx * push * (1 - shareA), nz * push * (1 - shareA));
          if (closing > 3 && a.bumpWait <= 0) {
            a.bumpWait = b.bumpWait = 0.3;
            emit('bump', { kart: a.index, other: b.index });
          }
        }
        // A golden bell knocks others spinning, and a full-size kart flattens a shrunken one.
        // The somersault cloud bowls others over.
        if (a.cloud > 0 && b.cloud <= 0) hit(b, 'tumble');
        else if (b.cloud > 0 && a.cloud <= 0) hit(a, 'tumble');
        else if (a.bell > 0 && b.bell <= 0) hit(b, 'spin');
        else if (b.bell > 0 && a.bell <= 0) hit(a, 'spin');
        else if (a.shrink > 0 && b.shrink <= 0) hit(a, 'spin');
        else if (b.shrink > 0 && a.shrink <= 0) hit(b, 'spin');
      }
  }
  /** Add a world-space push to a kart's speed. */
  function shove(kart, dvx, dvz) {
    const fx = Math.sin(kart.heading),
      fz = Math.cos(kart.heading);
    kart.vx += dvx;
    kart.vz += dvz;
    kart.speed = kart.vx * fx + kart.vz * fz;
    kart.slip = kart.vx * -fz + kart.vz * fx;
  }

  function rank() {
    const order = race.karts.filter((kart) => !kart.finished).sort((a, b) => b.total - a.total);
    order.forEach((kart, index) => {
      const place = race.finishedCount + index + 1;
      // Tell the player when they move up.
      if (kart.human && place < kart.place && race.time > 2) emit('overtake', { kart: kart.index, place });
      kart.place = place;
    });
  }

  /** Tucking in behind another kart builds a tow that turns into a boost. */
  function slipstream(dt) {
    for (const kart of race.karts) {
      const towed =
        !kart.airborne &&
        kart.speed > 22 &&
        kart.boost <= 0 &&
        race.karts.some((other) => {
          if (other === kart || other.finished !== kart.finished) return false;
          const gap = track.delta(kart.s, other.s);
          return gap > 3 && gap < 16 && Math.abs(other.lateral - kart.lateral) < 2.4;
        });
      kart.draft = towed ? kart.draft + dt : Math.max(0, kart.draft - dt * 2);
      if (kart.draft >= DRIVE.draftSeconds) {
        kart.draft = 0;
        boost(kart, 1.1, 0.7, 'draft');
      }
    }
  }

  function step(dt, humanControls) {
    stopwatch?.check();
    if (race.state === 'countdown') {
      race.countdown = Math.max(0, Math.round(race.countdown * HZ) - 1) / HZ;
      const count = Math.ceil(race.countdown);
      if (count !== lastCount && count > 0) emit('count', { n: count });
      lastCount = count;
      if (race.countdown <= 0) {
        race.state = 'race';
        emit('go', {});
        for (const kart of race.karts) {
          // Pressing the accelerator late in the countdown gives a rocket start; too early stalls.
          const held = kart.human ? kart.rev : kart.ai.nerve < rules.skill * 0.7 ? 0.5 : 0;
          if (held >= 0.2 && held <= 0.95) boost(kart, 1.2, 1, 'start');
          else if (held > 0.95 && held <= 1.4) boost(kart, 0.5, 0.7, 'start');
          else if (held > 1.4) {
            kart.stall = 0.9;
            emit('stall', { kart: kart.index });
          }
        }
      }
    } else if (race.state === 'race') race.time = trial ? stopwatch.nextTime() : race.time + dt;
    race.clock += dt;
    // Identical moving hazards at GO regardless of intro duration or seed.
    const drumTime = trial ? DRIVE.countdown - race.countdown + race.time : race.clock;
    // Drums roll from one side of the road to the other and back.
    for (const drum of race.drums) {
      const swing = (drumTime / drum.period) * Math.PI + drum.phase,
        offset = Math.sin(swing) * drum.reach,
        at = track.sample(drum.s, offset, spot);
      drum.roll += (offset - drum.offset) / drum.radius;
      drum.offset = offset;
      drum.x = at.x;
      drum.z = at.z;
    }
    if (thunderWait > 0) thunderWait -= dt;
    if (rocketWait > 0) rocketWait -= dt;

    const human = race.human;
    if (trial) {
      // An absent input sample cannot call the rival driver in a time trial.
      stepKart(human, humanControls ?? human.controls, dt);
      for (const coin of race.coins) if (coin.timer > 0) coin.timer -= dt;
      if (human.finished) race.state = 'done';
      return;
    }
    for (const kart of race.karts) {
      // Rivals keep close to the player: quicker when behind, easing off when far ahead.
      if (!kart.human)
        kart.pace =
          rules.rivals * kart.ai.temper * (human ? 1 + rules.catchUp * clamp((human.total - kart.total) / 90, -1, 1) : 1);
      let controls = humanControls;
      if (!kart.human || kart.finished || !humanControls) {
        controls = kart.controls;
        drive(kart, dt, controls);
        // After the flag a kart cruises on.
        if (kart.finished) {
          controls.throttle *= 0.6;
          controls.item = false;
          controls.drift = false;
        }
      }
      stepKart(kart, controls, dt);
    }
    collide();
    updateThings(dt);
    if (race.state === 'race') slipstream(dt);
    for (const box of race.boxes) if (box.timer > 0) box.timer -= dt;
    for (const coin of race.coins) if (coin.timer > 0) coin.timer -= dt;
    if (race.state === 'race') {
      rank();
      // The race ends when everyone is home, or a while after the player is.
      if (human?.finished) endTimer += dt;
      if (race.finishedCount === race.karts.length || endTimer > 30) race.state = 'done';
    }
  }

  /** Begin the 3-2-1. */
  race.startCountdown = () => {
    if (race.state !== 'grid') return;
    race.state = 'countdown';
    race.countdown = DRIVE.countdown;
    lastCount = 0;
  };

  // Keep the fractional tick across display frames. Dividing each frame
  // independently changes contacts, drift timing and the race's random
  // sequence when the same session runs at 30 Hz instead of 60 Hz.
  let pendingTicks = 0;
  /** Advance the race. `controls` drives the human kart; leave it out to let the game drive every kart. */
  race.update = (dt, controls) => {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    pendingTicks += dt * HZ;
    const steps = Math.floor(pendingTicks + 1e-9);
    pendingTicks -= steps;
    for (let i = 0; i < steps; i++) {
      if (trial && race.state === 'done') break;
      step(1 / HZ, controls);
    }
  };

  /** Finishing order with times. Karts still out are placed by distance, with `time` undefined. */
  race.results = () =>
    [...race.karts]
      .sort((a, b) => a.place - b.place)
      .map((kart) => ({
        kart,
        place: kart.place,
        time: kart.finished ? kart.finishTime : undefined,
        bestLap: kart.bestLap || undefined,
      }));

  /** Hit a kart from outside the rules: for tests and for trying things in the browser console. */
  race.hit = trial ? () => false : hit;
  /** Hand a kart an item, likewise. */
  race.give = (kart, item) => {
    if (trial) return;
    kart.item = item;
    kart.itemCount = ITEMS[item].count ?? 1;
  };
  rank();
  return race;
}
