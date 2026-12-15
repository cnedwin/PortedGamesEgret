// How a man fights when the keys are not his: one brain per man, reading the fight and answering with the same
// input a player gives. Each regiment keeps its own distance and habits; `level` (0 easy … 1 hard) sets how soon
// he sees a blow coming, how often he reads its line, how often he feints and how cleverly he uses his skills.
//
// A brain sees a blow only after its reaction time has passed since the other man began it, and then guards the
// right line with the chance its level gives. Two brains on the same side share a turn to press in, so that two
// against one come in one after the other, the second circling or shooting meanwhile.
//
// A rider fights in passes: he rides at a point just beside his man, sweeps the ji at the side he is on, rides on,
// wheels round and comes again; with his rage full he couches the ji and passes with his man on the horse's right,
// where the couched point is. When his horse is nearly spent he gets down and fights on foot. A man on foot
// sidesteps a charge and keeps close to a rider, inside the sweep.

import { ARTS, REGIMENTS, SKILLS } from './regiments.mjs';
import { BODY, TICK, aimAt, enemiesOf, facing, recoveryGuardWindow } from './fight.mjs';
import { missionTarget } from './expedition.mjs';
import { createDrillRival } from './drill-rival.mjs';
import { incomingAttack, OPPONENT_WIND } from './combat-tells.mjs';
import { groundDetour, mountedDetour, uphillRoute } from './terrain-navigation.mjs';

const HABITS = {
  yulin: { range: 1.75, press: 0.7, guard: 1.1, kick: 0.5, heavy: 0.2, step: 0.15 },
  tiger: { range: 1.55, press: 0.95, guard: 0.8, kick: 0.25, heavy: 0.15, step: 0.45 },
  vanguard: { range: 2.25, press: 0.8, guard: 0.75, kick: 0.35, heavy: 0.45, step: 0.15 },
  plume: { range: 2.75, press: 0.7, guard: 0.85, kick: 0.3, heavy: 0.25, step: 0.35 },
  archer: { range: 10, press: 0.4, guard: 0.6, kick: 0.6, heavy: 0, step: 0.5 }
};

// Measured from the foot animation tracks. Keep a stride of space between
// settling into a stance and starting the next swing. These are AI decisions
// only: the actual contact test still uses the swept path.
const FOOTWORK = {
  yulin: { stand: 1.55, start: 2.01 },
  tiger: { stand: 1.36, start: 1.85 },
  vanguard: { stand: 1.85, start: 2.3 },
  plume: { stand: 2.16, start: 2.65 },
  archer: { stand: 1.11, start: 1.39 }
};

// A briefly legible commitment to the pose the player just withdrew. No
// instantaneous course correction, free dodge or change to normal movement.
const REPLIES = {
  yulin:    { cue:'brace',  forward:.12, side:.08, hold:.21 },
  tiger:    { cue:'slip',   forward:-.2, side:.93, hold:.24 },
  vanguard: { cue:'press',  forward:.72, side:.16, hold:.19 },
  plume:    { cue:'reset',  forward:-.42, side:.35, hold:.22 },
  archer:   { cue:'retire', forward:-.77, side:.5, hold:.26 }
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createBrain(man, { level = 0.5, rng = Math.random } = {}) {
  const habit = HABITS[man.regiment];
  const brain = {
    level,
    react: 0.42 - 0.24 * level,
    read: 0.45 + 0.45 * level,
    feint: 0.04 + 0.14 * level,
    side: rng() < 0.5 ? 1 : -1,
    sideTime: 0,
    pressing: 0,
    seen: null,
    guardUntil: 0,
    swingHold: 0,
    swingOn: false,
    feintAt: -1,
    punish: 0,
    lastEvents: 0,
    think
  };
  let shieldPattern, memory;

  function threatFrom(game, target, drill) {
    const act = target.act;
    if (!act) return null;
    if (man.mounted && brain.level >= 0.5 && act.kind === 'skill' && act.id === 'bull') {
      const bull = SKILLS.bull, toward = bearing(man, target);
      // The rendered wind-up starts during the lead. Look for the rush late enough to deflect it.
      const elapsed = act.t + (act.leadTotal ?? 0) - (act.lead ?? 0);
      if (elapsed < Math.min(brain.react, 0.28) || act.met || act.t >= bull.wind + bull.run ||
          Math.abs(wrap(toward - man.face)) > 1.3 || Math.abs(wrap(toward + Math.PI - target.face)) > 0.56) return null;
      const approach = Math.sin(toward) * man.vx + Math.cos(toward) * man.vz;
      const gap = Math.max(0, dist(man, target) - 1.05 - man.body);
      const contact = (act.lead ?? 0) + Math.max(0, bull.wind - act.t) + gap / Math.max(1, bull.range / bull.run + approach);
      return contact <= 0.16 ? { line: 'T', act, skill: 'bull' } : null;
    }
    if (act.kind === 'swing' && !act.struck) {
      if (drill) {
        // Charge poses stop advancing their animation before release. Time the
        // visible pose instead. A late turn is unknown until it settles.
        if (brain.watching !== act) {
          brain.watching = act;
          brain.hesitation = (rng() - .5) * .09;
          brain.prediction = drill.expected && rng() < .38 + .42 * level ? drill.expected : null;
        }
        const direction = brain.prediction ?? drill.visible;
        if (!direction) return null;
        const line = direction.at(-1);
        const blow = (target.mounted ? target.r.mounted : target.r.blows)[line];
        const reaction = Math.max(.17, brain.react * (.67 + .33 * blow.wind / OPPONENT_WIND)
          + brain.hesitation - (brain.prediction ? .057 : 0));
        // step() advances the new pose once before the next think().
        if (drill.elapsed + TICK < reaction || dist(man, target) > blow.reach + BODY + .4) return null;
        return { act, line, direction };
      }
      const reach = act.reach + BODY + 0.4;
      // After two contacts on the same line, a lone shield fighter can start his usual
      // defence a little earlier. He still waits for the player to commit to that line.
      const repeated = !act.awaitingRelease && act.line !== 'O' && shieldPattern?.line === act.line &&
        shieldPattern.count >= 2 && game.time - shieldPattern.time < 2;
      let reaction = brain.react;
      if (game.sparring && act.precision) {
        // Vary once per observed preparation. Short actions need a readable
        // cue before contact. Longer actions leave room for a late change.
        if (brain.watching !== act) {
          brain.watching = act;
          brain.hesitation = (rng() - .5) * .09;
        }
        reaction = Math.max(.16, .67*reaction + .33*reaction*act.wind/OPPONENT_WIND + brain.hesitation);
      }
      if (repeated) reaction = Math.min(reaction, Math.max(0.2, act.wind - 3 * TICK));
      if (brain.level >= 0.5 && man.r.bow && !man.knife && !act.awaitingRelease) {
        reaction = Math.min(reaction, Math.max(0.22, act.wind - 3 * TICK));
      }
      if (act.t >= reaction && dist(man, target) <= reach) return { line: act.line, act, soon: act.wind - act.t };
    }
    if (act.kind === 'kick' && act.t >= brain.react * 0.8 && dist(man, target) < 1.8) return { kick: true, act };
    if (act.kind === 'lance' && act.t >= brain.react * 0.6 && dist(man, target) < 9) {
      const off = Math.abs(wrap(bearing(target, man) - target.horse.face));
      if (off < 1.2) return { lance: true, act };
    }
    if (drill && act.kind === 'skill') {
      // Wait for the visible tell. As soon as its last beat has passed,
      // stop treating recovery as a new threat.
      if (drill.elapsed < Math.max(.18, .82 * brain.react)) return null;
      const tell = incomingAttack({hero: man, men: [target]});
      return tell?.kind === 'skill' && tell.line ? {line: facing(tell.line), act, skill: act.id} : null;
    }
    if (act.kind === 'skill' && act.t >= brain.react && dist(man, target) < 3.6 && !['shout', 'mist', 'web', 'gale', 'fan', 'blast', 'backStep'].includes(act.id))
      return { line: ['flowers', 'boar', 'bull', 'charge'].includes(act.id) ? 'T' : ['down', 'leap', 'drop'].includes(act.id) ? 'O' : 'R', act, skill: act.id };
    return null;
  }

  /** Which skill slot is worth using now, or -1. */
  function chooseSkill(game, target, d, threat, defending, pressureStep, guarded) {
    for (let slot = 0; slot < man.skills.length; slot++) {
      if (man.cool[slot] > 0) continue;
      const id = man.skills[slot],
        s = SKILLS[id];
      if (defending && id !== 'counter') continue;
      if (pressureStep && brain.level >= 0.5 && id !== 'backStep') continue;
      if (man.st < s.cost * 0.6) continue;
      const others = enemiesOf(game, man).filter((t) => !t.waiting && dist(man, t) < 2.6).length;
      const open = target.stun > 0 || target.daze > 0 || target.act?.kind === 'recover' || (target.act?.kind === 'swing' && target.act.struck);
      const chance = 0.35 + 0.5 * brain.level;
      let want = false;
      switch (id) {
        case 'charge': want = d > 3 && d < 6.5; break;
        case 'counter': want = threat?.line && !threat.kick && d < 3; break;
        case 'bull': want = d > 3.5 && d < 7.5 && (target.mounted || !guarded || rng() < 0.3); break;
        case 'turning': want = others >= 2 || (d < 2.3 && open); break;
        case 'moon': want = d < 2.7 && (open || !guarded); break;
        case 'swing': want = d < 2.0 && (open || !guarded); break;
        case 'spin': want = d < 2.3 && (others >= 2 || open || !guarded); break;
        case 'mist': want = d < 3.6; break;
        case 'whirl': want = d < 2.4 && (others >= 2 || !guarded); break;
        case 'wave': want = d > 4.5 && d < 12; break;
        case 'down': want = d < 2.6 && (open || target.st < 35); break;
        case 'leap': want = d > 3.6 && d < 7; break;
        case 'shout': want = man.hp < man.maxHp * 0.7; break;
        case 'returnSpear': {
          const closing = ((man.x - target.x) * target.vx + (man.z - target.z) * target.vz) / Math.max(0.1, d);
          want = (brain.level >= 0.5 || man.rank === 'troop') && d > 1.1 && d < s.reach && (open || closing > 0.65);
          break;
        }
        case 'stepCut': want = d > 2.0 && d < 4.4 && (open || !guarded); break;
        case 'flowers': want = d > 1.8 && d < 3.3 && !guarded; break;
        case 'boar': want = d > 3.8 && d < 8; break;
        case 'drop': want = d > 1.5 && d < 4.4 && (target.moving > 1.6 || open); break;
        case 'gale': want = d > 6; break;
        // The spread hits hardest close in.
        case 'fan': want = d < 9; break;
        case 'backStep': want = pressureStep; break;
        case 'blast': want = d > 4.5 && d < 16; break;
        case 'web': want = d < 7.5 && target.moving > 1.2 && !target.slow.length; break;
      }
      if (want && rng() < chance * 0.12) return slot;
    }
    return -1;
  }

  /** Which weapon art (X `main` or Z `off`) is worth it now, if any. */
  function chooseArt(game, target, d, guarded) {
    const open = target.stun > 0 || target.daze > 0 || target.act?.kind === 'recover';
    for (const [which, id] of [['main', man.r.art], ['off', man.r.offArt]]) {
      const a = ARTS[id];
      if (!a || a.mounted || (man.artCool[id] ?? 0) > 0 || man.rage < a.rage) continue;
      let want = false;
      switch (id) {
        case 'finisher': want = d < 2.6 && (open || target.hp < target.maxHp * 0.3 || !guarded); break;
        case 'shieldSlam': want = d < 1.9; break;
        case 'axeSmash':
        case 'poleAxeSmash': want = d < a.reach + 0.3 && (open || !guarded); break;
        case 'volley': want = d > 3.5 && !man.draw; break;
      }
      if (want && rng() < (0.35 + 0.5 * brain.level) * 0.1) return which;
    }
    return null;
  }

  /** Steering a horse at a point: where to put the stick. */
  function steer(at) {
    const dx = at[0] - man.x,
      dz = at[1] - man.z,
      l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  }

  /** A rider's feet and blows: passes at his man, the couched charge, and getting down when the horse is spent. */
  function ride(game, dt, input, target, d, toward, kit) {
    const h = man.horse;
    if ((target.floor ?? 0) > .7 && d < 11 && man.stun <= 0 && (!man.act || man.act.kind === 'recover')) {
      input.mount = !man.prev.mount;
      return;
    }
    if (h.hp < h.maxHp * 0.3 && (!man.act || man.act.kind === 'recover') && d > 4) {
      input.mount = !man.prev.mount;
      return;
    }
    const pass = (brain.pass ??= { phase: 'in', t: 0, side: rng() < 0.5 ? 1 : -1, out: 1.2,
      progress: game.time, lastTarget: target.id, lastHp: target.hp });
    // A new opponent usually has a different health total. That change
    // alone cannot count as progress on an otherwise empty pass.
    if (pass.lastTarget === target.id && pass.lastHp !== target.hp) pass.progress = game.time;
    pass.lastTarget = target.id;
    pass.lastHp = target.hp;
    // Get out of an unproductive chase. Suppress immediate remounting until
    // the foot fighter has had time to close the gap.
    if (game.time - pass.progress > 9 && !man.act && man.stun <= 0 && d > 3) {
      input.mount = !man.prev.mount;
      brain.remountAt = game.time + 10;
      return;
    }
    pass.t += dt;
    const off = wrap(toward - h.face);
    // With the ji couched (or rage full to couch it), pass with him on the right, where the point is.
    const art = ARTS[man.r.mountedArt];
    const couching = man.act?.kind === 'lance' || (kit && art && man.rage >= art.rage && (man.artCool[man.r.mountedArt] ?? 0) <= 0);
    if (couching && pass.phase === 'in') pass.side = 1;
    // Two riders closing at full speed used to miss in lockstep, then spend
    // most of the match at opposite ends of the arena. Shorten the return
    // turn and brake early enough to let the same contact rules resolve.
    const shortPass = target.mounted || (game.tracked && target.regiment !== 'archer');
    if (pass.phase === 'in' && (d < 1.9 || (Math.abs(off) > 1.5 && d < 6) || pass.t > 9)) {
      const out = shortPass ? .38 + rng() * .44 : 1 + rng() * .9;
      Object.assign(pass, { phase: 'out', t: 0, out });
    } else if (pass.phase === 'out' && pass.t > pass.out && (d > (shortPass ? 4.5 : 7) || pass.t > pass.out + 2.5)) {
      Object.assign(pass, { phase: 'in', t: 0, side: rng() < .6 ? -pass.side : pass.side });
    }
    let at;
    if (pass.phase === 'in') {
      // A point beside him, so the ji passes over him and the horse does not run into him.
      const lateral = (couching ? 1.7 : Math.min(1.6, d * 0.25)) * pass.side;
      at = [target.x + Math.cos(toward) * lateral, target.z - Math.sin(toward) * lateral];
    } else at = [man.x + Math.sin(h.face) * 6, man.z + Math.cos(h.face) * 6];
    // Wheel away from the edge of the field.
    const r = Math.hypot(man.x, man.z),
      room = game.place.radius - 4;
    if (r > room) at = [at[0] - (man.x / r) * 8, at[1] - (man.z / r) * 8];
    input.move = steer(mountedDetour(game.place, man, at));
    const turn = wrap(Math.atan2(input.move[0], input.move[1]) - h.face);
    // Brake into a wheel. A movement vector aimed directly behind a slow horse requests reverse and never turns it.
    input.reins = { turn: Math.max(-1, Math.min(1, turn * 1.7)), throttle: Math.abs(turn) > 1.16 ? 0 : Math.abs(turn) > 0.72 ? 0.55 : 1 };
    input.sprint = h.st > 18 && Math.abs(turn) < 0.78 && ((pass.phase === 'in' && d > 4) || (pass.phase === 'out' && pass.t < 0.5));
    if (target.mounted && pass.phase === 'in' && d < 11 && !couching) {
      input.sprint = false;
      input.reins.throttle = Math.min(.48, input.reins.throttle);
    }
    // Keep a shorter stride at close quarters when the opponent moves slowly.
    if (shortPass && d < 4 && pass.phase === 'in' && !couching && Math.abs(off) < 1.3) {
      input.sprint = false;
      input.reins.throttle = Math.min(.4, input.reins.throttle);
    }
    input.face = toward;
    // The couched ji (X), when his rage is full and he is lined up and moving.
    if (couching && !input.guard && !man.act && pass.phase === 'in' && d > 4.5 && d < 15 && Math.abs(off) < 0.45 && h.speed > ARTS[man.r.mountedArt].run && rng() < 0.06 + 0.1 * brain.level) {
      input.art = !man.prev.art;
      return;
    }
    if (man.act?.kind === 'lance') return;
    // Start the broad cut before passing the target. A late full charge can leave the target behind by contact.
    const blow = man.r.mounted.R;
    const reach = blow.reach + (target.body ?? BODY);
    const lead = blow.wind * (shortPass && !couching ? .84 : 1);
    const dx = target.x - man.x + (target.vx - man.vx) * lead;
    const dz = target.z - man.z + (target.vz - man.vz) * lead;
    const ahead = wrap(Math.atan2(dx, dz) - man.face);
    const crossing = d < reach + (target.mounted ? 5 : 3) && Math.hypot(dx, dz) < reach * 0.94 && Math.abs(ahead) < blow.arc * 0.88;
    if ((!man.act || man.act.kind === 'recover') && man.stun <= 0 && !input.guard && crossing && man.st > 14 && rng() < 0.17 + 0.24 * brain.level) {
      const side = wrap(Math.atan2(dx, dz) - h.face);
      input.line = Math.abs(side) < 0.12 ? pass.side > 0 ? 'L' : 'R' : side > 0 ? 'L' : 'R';
      input.attack = true;
      if (target.guard && target.r.shield && Math.abs(ahead) < .2 && rng() < brain.read) input.line = 'O';
      brain.swingHold = 0;
    }
  }

  // Expedition autopilot uses the same movement limits as a human. Between
  // groups, follow the clear centre aisle rather than aiming at sleeping
  // enemies through a wall. Clear the side of a ramp before crossing it.
  function followRoute(game, input, z, x = game.exit.x) {
    const goal = [x, z];
    const route = mountedDetour(game.place, man, goal);
    input.move = steer(route);
    input.face = Math.atan2(...input.move);
    if (man.mounted) {
      const turn = wrap(input.face - man.horse.face);
      input.reins = { turn: Math.max(-1, Math.min(1, turn * 1.8)),
        throttle: Math.abs(turn) > 1 ? 0 : Math.abs(turn) > .5 ? .4 : .75 };
    } else input.sprint = man.st > 35 && Math.hypot(goal[0] - man.x, z - man.z) > 5;
    return input;
  }

  function think(game, dt) {
    const input = { move: [0, 0], face: man.face, sprint: false, attack: false, guard: false, kick: false, step: false,
      skill: -1, art: false, line: man.line, swap: false, mount: false, readableAttack: man.side === 'foe' };
    if (!man.alive || man.waiting) return input;
    const enemies = enemiesOf(game, man);
    const foes = game.exit ? enemies.filter(t => !t.waiting) : enemies;
    const order = man === game.hero && game.mission;
    if (order) {
      const goal = missionTarget(game);
      // The beacon run and the escape do not require defeating the pursuit.
      if (order.complete || order.kind === 'relay') return followRoute(game, input, goal.z, goal.x);
      if (order.kind === 'hold') {
        if (dist(man, goal) > goal.r * .86) return followRoute(game, input, goal.z, goal.x);
        if (!foes.length) return input;
      }
    }
    const patrol = man === game.hero && game.exit && !order;
    const reserve = patrol && enemies.length > foes.length;
    // A mounted pass can wake an entire column before the first guard is
    // even in reach. Fight on foot when another post is just behind him.
    if (reserve && man.mounted && foes.length &&
        enemies.some(foe => foe.waiting && man.z - foe.wakeZ < man.r.horse.gallop * 1.5)) {
      input.mount = !man.prev.mount;
      return input;
    }
    if (!foes.length) {
      if (!game.exit || man !== game.hero) return input;
      if (reserve && man.act?.kind === 'mend') return input;
      if (enemies.length && !man.act && !man.mounted && !man.draw && man.dressings > 0 && man.hp < man.maxHp * (patrol ? .8 : .72)) {
        input.heal = !man.prev.heal;
        return input;
      }
      // Rest after a close fight. Leave enough stamina for the next
      // exchange, with distinct thresholds for starting and stopping a run.
      if (reserve && man.st < 60) return input;
      followRoute(game, input, game.exit.z);
      if (reserve) {
        brain.marchSprint = man.st >= 90 || (brain.marchSprint && man.st > 70);
        if (!brain.marchSprint) input.sprint = false;
      }
      return input;
    }
    // The nearest, though a brain keeps to its man unless another comes much closer.
    let target = foes.find((t) => t.id === brain.target);
    const nearest = foes.reduce((a, b) => (dist(man, a) <= dist(man, b) ? a : b));
    if (!target || dist(man, nearest) < dist(man, target) - 2) target = nearest;
    if (order?.kind === 'hunt') {
      const boss = missionTarget(game);
      // A rider needs a stable line for the whole pass, even when a
      // reserve crosses closer. On foot, answer an immediate threat first.
      if (!boss.waiting && (man.mounted || dist(man, boss) <= dist(man, nearest) + 2)) target = boss;
    }
    // While a rider is out on his pass, go for the bowman instead.
    const bowman = foes.find((t) => t.regiment === 'archer' && !t.knife);
    if (target.mounted && bowman && dist(man, target) > 5 && dist(man, bowman) < 16 && !man.mounted) target = bowman;
    if (target.id !== brain.target) {
      memory = shieldPattern = null;
      brain.corneredAt = undefined;
      brain.repositionUntil = 0;
      brain.lastContact = game.time;
      brain.guardUntil = brain.punish = 0;
      brain.target = target.id;
    }
    const d = dist(man, target);
    const toward = bearing(man, target);
    input.face = toward;
    const bow = man.regiment === 'archer';
    const kit = !game.sparring || game.fullKit;
    const practice = game.tracked && man.side === 'foe' && target === game.hero;
    const drill = practice ? (memory ??= createDrillRival()) : null;
    if (drill) {
      brain.decision = null;
      drill.observe(game, man, target);
    }
    if (!drill && man.regiment === 'yulin' && man.side === 'foe' && level >= 0.5 && game.men.length === 2 && target === game.hero) {
      const contact = game.events.find(e => e.by === target.id && e.who === man.id && e.line &&
        !e.skill && !e.kick && !e.arrow && (e.type === 'hit' || e.type === 'block' || e.type === 'deflect'));
      if (contact && contact.time !== shieldPattern?.time) {
        const continues = shieldPattern?.line === contact.line && contact.time - shieldPattern.time < 2;
        shieldPattern = { line: contact.line, time: contact.time, count: continues ? shieldPattern.count + 1 : 1 };
      }
    }
    const threat = threatFrom(game, target, drill);
    if (!man.mounted && game.events.some(e => (e.by === man.id || e.who === man.id) &&
        (e.type === 'hit' || e.type === 'block' || e.type === 'deflect'))) {
      brain.lastContact = game.time;
      brain.repositionUntil = 0;
    }
    if (game.exit && !man.mounted) {
      // A ranged rival can orbit a post forever with every shot obstructed.
      // If the exchange goes quiet, try another lane without cancelling
      // a committed action, a defence, or an approach up a ramp.
      if (!threat && !man.draw && !man.act && man.stun <= 0 && (target.floor ?? 0) < .2) {
        if (game.time - brain.lastContact > 1.1) {
          const route = groundDetour(game.place,man,target);
          if (route) {
            input.move = steer(route);
            input.face = Math.atan2(...input.move);
            input.sprint = man.st > 30;
            return input;
          }
        }
        if (game.time - brain.lastContact > 7 && Math.abs(man.x) > 4) {
          brain.repositionUntil = game.time + 1.5;
          brain.lastContact = game.time;
          brain.side *= -1;
        }
        if (game.time < brain.repositionUntil) return followRoute(game, input, target.z);
      }
    }

    // Shared turns: on a side with two, only the one holding the turn presses in; the other circles.
    const allies = game.men.filter((m) => m.alive && !m.waiting && m.side === man.side && m !== man && m.regiment !== 'archer');
    if (allies.length && !bow) {
      if (!game.token || !game.men.find((m) => m.id === game.token && m.alive) || game.time - game.tokenTime > 5 + rng() * 2.5) {
        const pool = [man, ...allies];
        game.token = pool[Math.floor(rng() * pool.length)].id;
        game.tokenTime = game.time;
      }
      // A partner being chased should not keep retreating while the lead
      // trails far behind. Hand off only if the lead has no committed action.
      if (game.tracked && game.time - game.tokenTime > 2.7 && d < 2.7 && !man.act && !man.mounted) {
        const lead = allies.find(other => other.id === game.token);
        if (lead && !lead.act && !lead.mounted && dist(lead,target) > d + .2) {
          game.token = man.id;
          game.tokenTime = game.time;
        }
      }
    }
    const holding = !allies.length || bow || game.token === man.id;
    let range = HABITS[man.regiment].range;
    // Against a longer weapon, get inside it rather than trade at its length.
    if (!bow && target.regiment !== 'archer') range = Math.min(range, HABITS[target.regiment].range - 0.5);
    // The measured sweeps have less reach than the legacy sector.
    const foot = game.tracked && !man.mounted && (!bow || man.knife) ? FOOTWORK[man.regiment] : null;
    if (foot && holding) range = foot.stand;
    if (!holding) range = 4.8;
    // Against a rider, keep inside the sweep of his ji, close to the horse.
    if (target.mounted && !bow && holding) range = foot?.stand ?? 1.6;
    if (bow && man.knife && !foot) range = 1.4;

    if (drill?.withdrawal && !man.mounted && !man.act && !man.draw && man.stun <= 0 && man.daze <= 0 &&
        d < 3.5 && !threat && game.time >= brain.repositionUntil) {
      const profile = REPLIES[man.regiment];
      const age = game.time - drill.withdrawal.time;
      const delay = brain.react * .66;
      if (age >= delay && age < delay + profile.hold) {
        if (brain.lastReply !== drill.withdrawal.time) {
          brain.lastReply = drill.withdrawal.time;
          brain.decision = profile.cue;
        }
        const side = profile.side * brain.side;
        input.move = [Math.sin(toward)*profile.forward + Math.cos(toward)*side,
          Math.cos(toward)*profile.forward - Math.sin(toward)*side];
        if (man.r.shield) {
          input.guard = true;
          input.guardDirection = facing(drill.withdrawal.line);
          input.line = input.guardDirection.at(-1);
        }
        return input;
      }
    }

    // Only try to get back into the saddle when there is time for the ordinary mount animation.
    const horse = man.horse;
    if (!reserve && brain.level >= 0.5 && game.time >= (brain.remountAt ?? 0) && horse?.alive && horse.hp > horse.maxHp * 0.42 && !man.mounted && (target.floor ?? 0) <= .7 &&
        !man.act && man.stun <= 0 && man.daze <= 0 && !threat && dist(man, nearest) > 6.5 && !foes.some(foe => foe.draw)) {
      if (dist(man, horse) <= man.r.horse.near) {
        input.mount = !man.prev.mount;
      } else {
        input.call = !horse.called && !man.prev.call;
        input.move = steer([horse.x, horse.z]);
      }
      return input;
    }

    // ---- the archer: keep away and shoot; draw the knife only when cornered --------------------------
    let makeSpace = false, pressureStep = false;
    if (bow) {
      const room = Math.hypot(man.x - Math.sin(toward) * 2, man.z - Math.cos(toward) * 2) < game.place.radius - 0.4;
      const canEscape = kit && room && man.skills.some((id, i) => id === 'backStep' && man.cool[i] <= 0 && man.st >= SKILLS[id].cost);
      const cornered = d < 2.4;
      // Break the dead band where a rival can match our speed while
      // neither close enough to switch nor far enough to start a draw.
      if (!cornered || man.knife || d < 1.95) brain.corneredAt = undefined;
      else brain.corneredAt ??= game.time;
      const stalled = game.tracked && !man.draw && brain.corneredAt != null &&
        game.time - Math.max(brain.corneredAt,brain.lastContact) > 2.75;
      // Swap is an edge input. Sending it during recovery loses the press and
      // leaves the close-range fighter waiting for an unavailable escape.
      if (!man.act && !man.prev.swap && man.stun <= 0 && man.daze <= 0) {
        if (!man.knife && !canEscape) {
          if (stalled || (brain.level >= .5 ? d < 1.95 : d < 2 && rng() < .03 + .04 * brain.level)) input.swap = true;
        }
        if (man.knife && d > 4.5) input.swap = true;
      }
      if (input.swap) return input;
      if (!man.knife) {
        const closing = -Math.sin(toward) * target.vx - Math.cos(toward) * target.vz;
        const gapClosing = closing + Math.sin(toward) * man.vx + Math.cos(toward) * man.vz;
        const retreat = man.skills.indexOf('backStep');
        const open = recoveryGuardWindow(target);
        pressureStep = canEscape && retreat >= 0 && man.cool[retreat] <= 0 && man.st >= SKILLS.backStep.cost && !man.draw &&
          room && !open && target.stun <= 0 && target.daze <= 0 && d < 2.8 && (d < 1.55 || gapClosing > 0.65 || stalled);
        makeSpace = brain.level >= 0.5 && !man.draw && !cornered && d < 3.6 && man.st > 32 && closing > 2.4 && !open;
        const speed = man.r.bow.speed;
        const aim = aimAt(man, target, speed);
        const err = (1 - brain.level) * 0.06 + 0.03;
        input.aim = { yaw: aim.yaw + (rng() - 0.5) * err, pitch: aim.pitch + (rng() - 0.5) * err * 0.4 };
        input.face = aim.yaw;
        if (man.draw) {
          const ready = man.r.bow.draw * (0.9 + 0.2 * brain.level);
          input.attack = man.draw.t < ready;
        } else {
          // Between arrows he breathes and looks; with a friend at the man already, he waits longer.
          // With a friend in the fight he shoots less often (a man alone against two must have a chance), less again
          // when the friend is at the man already.
          const friends = game.men.filter((m) => m.alive && !m.waiting && m.side === man.side && m !== man);
          const friendClose = friends.some((m) => Math.hypot(m.x - target.x, m.z - target.z) < 2.6);
          if (game.time >= (brain.nextShot ?? 0) && d > 2.2 && !cornered && !makeSpace && !pressureStep && man.st > 15) {
            input.attack = true;
            brain.nextShot = game.time + (friendClose ? 2.6 + rng() * 2 : friends.length ? 1.6 + rng() * 1.4 : 0.5 + rng() * 0.9) * (1.2 - brain.level * 0.4);
          }
        }
      }
    }

    // A successful guard creates a short opening. Keep the guard for the next beat
    // of a multi-hit move, then let it go when that attack is finished.
    for (const e of game.events) {
      if ((e.type === 'block' || e.type === 'deflect') && e.who === man.id) {
        brain.punish = 0.45;
        if (brain.level >= 0.5 && !threat && !man.mounted) {
          brain.guardUntil = Math.min(brain.guardUntil, game.time + 0.08);
        }
      }
      if (e.type === 'break' && e.by === man.id) brain.punish = 0.6;
    }
    brain.punish = Math.max(0, brain.punish - dt);

    // ---- guarding what is coming -------------------------------------------------------------------------
    if (threat && !(bow && !man.knife)) {
      if (brain.seen !== threat.act) {
        brain.seen = threat.act;
        const habit = HABITS[man.regiment];
        const rolled = rng();
        brain.answer = 'guard';
        if (threat.kick) brain.answer = rng() < 0.35 * brain.level ? 'step' : 'none';
        else if (threat.lance) brain.answer = rng() < 0.45 + 0.45 * brain.level ? 'step' : 'guard';
        else if (rolled < habit.step * 0.35 * (0.5 + brain.level)) brain.answer = 'step';
        else if (rolled > Math.min(0.97, brain.read * habit.guard + 0.05)) brain.answer = 'wrong';
        if ((drill ? drill.elapsed > .55 : target.act?.held > 0.2) && rng() < 0.4) brain.answer = 'step';
        if (man.mounted && brain.answer === 'step') brain.answer = 'guard';
        if (drill && brain.answer === 'step') {
          if (man.st < 24) brain.answer = 'guard';
          else {
            brain.stepUntil = game.time + .15;
            brain.stepSide = rng() < .5 ? 1 : -1;
          }
        }
        brain.guardLine = threat.lance ? 'T' : brain.answer === 'wrong' ? ['L', 'R', 'O', 'T'].filter((l) => l !== facing(threat.line))[Math.floor(rng() * 3)] : facing(threat.line);
        // Remember the direction at the read, not the one the player might choose later.
        const direction = drill ? threat.direction : threat.act?.direction;
        brain.guardDirection = direction && brain.answer === 'guard' ? facing(direction) : brain.guardLine;
        if (drill) {
          brain.readAt = game.time;
          brain.decision = brain.answer === 'step' ? 'evade' : brain.prediction ? 'predict' : 'respond';
        }
      } else if (drill && brain.answer === 'guard' && drill.visible && drill.steady >= .26 &&
          game.time - brain.readAt >= .42 && brain.guardDirection !== facing(drill.visible)) {
        // A brief redirect can fool a committed guard. A new pose held for a
        // long time should not leave the rival frozen facing the previous one.
        brain.guardDirection = facing(drill.visible);
        brain.guardLine = brain.guardDirection.at(-1);
        brain.readAt = game.time;
        brain.decision = 'adjust';
      }
      // One dodge per preparation. Allow a short handoff from recovery, then
      // keep moving instead of spending stamina on the same stationary pose.
      if (drill && brain.answer === 'step' && (man.act?.kind === 'step' || game.time > brain.stepUntil))
        brain.answer = 'none';
      if (brain.answer === 'guard' || brain.answer === 'wrong') {
        input.guard = true;
        input.line = brain.guardLine;
        if(game.tracked)input.guardDirection=brain.guardDirection;
        brain.guardUntil = game.time + 0.35;
      } else if (brain.answer === 'step') {
        // Out of the way of a charge sideways; back and aside from a blow.
        const wait = threat.lance && dist(man, target) > 4.5;
        input.step = !wait && !man.prev.step && (!drill || !man.act || man.act.kind === 'recover');
        const away = threat.lance ? wrap(toward + Math.PI / 2 * (brain.side || 1)) : wrap(toward + Math.PI + (drill ? brain.stepSide * .9 : rng() < .5 ? .9 : -.9));
        input.move = [Math.sin(away), Math.cos(away)];
      }
    } else if (threat && bow && (target.mounted || brain.level >= 0.5 && d < 3.1)) {
      // A drawn bow cannot guard. Step out of the arc occasionally, spending the normal dodge stamina.
      if (brain.seen !== threat.act) {
        brain.seen = threat.act;
        brain.answer = rng() < (target.mounted ? 0.3 + 0.45 * brain.level : 0.1 + 0.14 * brain.level) ? 'step' : 'none';
      }
      if (brain.answer === 'step' && man.st > 12) {
        input.step = !man.prev.step;
        const away = wrap(toward + (target.mounted ? Math.PI / 2 : Math.PI * 0.7) * brain.side);
        input.move = [Math.sin(away), Math.cos(away)];
        brain.answer = 'none';
      }
    } else if (game.time < brain.guardUntil && !drill?.press) {
      input.guard = true;
      input.line = brain.guardLine ?? man.line;
      if(game.tracked)input.guardDirection=brain.guardDirection;
    }
    // Against an archer, a shield is carried up while walking in, and kept up while the arrow flies.
    if (game.events.some((e) => e.type === 'loose' && e.who === target.id)) brain.shieldUntil = game.time + 0.5;
    if (man.r.offhand === 'shield' && (target.draw || game.time < (brain.shieldUntil ?? 0)) && d > 3) {
      input.guard = true;
      input.line = 'T';
    }

    // Dazed, he cannot guard: get out of reach until it passes.
    if (man.daze > 0 && !man.mounted) {
      input.guard = false;
      const away = wrap(toward + Math.PI + 0.7 * brain.side);
      input.move = [Math.sin(away), Math.cos(away)];
      input.sprint = man.st > 10;
      return input;
    }

    if ((!bow || man.knife) && man.stun <= 0 && !input.step) {
      const climb = uphillRoute(game.place, man, target);
      if (climb) {
        input.move = steer(climb);
        input.sprint = !input.guard && man.st > 10 && d > 4;
        return input;
      }
    }

    // ---- skills --------------------------------------------------------------------------------------------
    const free = !man.act || man.act.kind === 'recover';
    if (kit && free && man.stun <= 0 && !man.draw && !man.mounted && !input.step) {
      const defending = brain.level >= 0.5 && input.guard && Boolean(threat);
      const guarded = drill ? !!drill.cover : target.guard;
      const slot = chooseSkill(game, target, d, threat, defending, pressureStep, guarded);
      if (slot >= 0 && (holding || bow)) {
        input.skill = slot;
        input.guard = false;
      } else if (!defending && (holding || bow)) {
        const which = chooseArt(game, target, d, guarded);
        if (which === 'main' && !man.prev.art) input.art = true;
        if (which === 'off' && !man.prev.offArt) input.offArt = true;
        if (which) input.guard = false;
      }
    }

    // ---- blows ---------------------------------------------------------------------------------------------
    const habit = HABITS[man.regiment];
    const swing = man.act?.kind === 'swing' ? man.act : null;
    const melee = !bow || man.knife;
    if (man.mounted) {
      ride(game, dt, input, target, d, toward, kit);
      if (swing && !swing.struck) input.attack = swing.held < brain.swingHold;
      input.skill = -1;
      return input;
    }
    brain.pass = null;
    if (melee && swing) {
      // Holding for a heavy blow, or letting go; a feint now and then.
      if (!swing.struck && swing.t < swing.wind * 0.6 && brain.feintAt === swing && !input.guard) {
        if (swing.t > swing.wind * 0.35) input.guard = true;
      } else if (!swing.struck) input.attack = swing.held < brain.swingHold;
    } else if (melee && free && man.stun <= 0 && input.skill < 0 && !input.guard && !input.step && holding) {
      // A rider closes fast: strike where he will be when the blade comes down.
      const closing = target.mounted ? Math.max(0, -((target.x - man.x) * target.vx + (target.z - man.z) * target.vz) / Math.max(d, 0.1)) : 0;
      const body = target.body ?? BODY;
      let lines = Object.keys(man.r.blows).filter(line => {
        const blow = man.r.blows[line];
        const wind = input.readableAttack ? Math.max(OPPONENT_WIND, blow.wind) : blow.wind;
        return foot ? d < foot.start + Math.min(1.6, closing * wind) : d - closing * wind < (blow.reach + body) * 0.98;
      });
      const opening = drill?.press || brain.punish > 0 || target.stun > 0 || target.daze > 0 || target.act?.kind === 'recover' ||
        (brain.level >= 0.5 && recoveryGuardWindow(target));
      const keen = opening || target.mounted;
      const appetite = (keen ? 0.5 : drill?.probe ? .28 : 0.06 + 0.1 * habit.press) * (man.st > 22 ? 1 : 0.15);
      if (lines.length && rng() < appetite) {
        // Pick a line he is not guarding, if the guard is read.
        const cover = drill ? drill.cover?.at(-1) : target.guard && target.guardLine;
        if (cover && rng() < brain.read) {
          const covered = new Set([cover, ...(target.r.shield?.lines ?? [])]);
          const open = lines.filter(l => !covered.has(facing(l)));
          // The drill only supports normal exchanges. Never spend a decision
          // on an unavailable action or fall idle when the guard covers all lines.
          if (open.length || kit) lines = open;
          if (kit && target.r.shield && rng() < habit.kick) lines = [];
        }
        if (kit && (!lines.length || (cover && game.time - target.guardAt > 0.45 && rng() < habit.kick * 0.5))) {
          if (d < 1.5) input.kick = true;
          else input.move = [Math.sin(toward), Math.cos(toward)];
        } else {
          input.line = lines[Math.floor(rng() * lines.length)];
          if(game.tracked && (input.line==='R'||input.line==='L')){
            const angle=rng();
            input.direction=(angle<.33?'U':angle<.66?'D':'')+input.line;
          }
          input.attack = true;
          brain.swingHold = brain.level >= 0.5 && opening ? 0
            : keen && rng() < habit.heavy * 1.6 ? 0.4 + rng() * 0.4 : rng() < habit.heavy * 0.4 ? 0.3 : 0;
          brain.feintAt = null;
          if (drill?.press) brain.decision = 'close';
          if (!keen && drill?.probe && man.st >= 32) {
            // A patient guard invites a change of tempo. Either response
            // spends a real action, with a cooldown even if interrupted.
            drill.bait(game.time);
            brain.side *= -1;
            brain.sideTime = .7;
            if (rng() < (man.regiment === 'tiger' ? .32 : .18)) brain.feintAt = 'next';
            else brain.swingHold = .32 + rng() * .18;
            brain.decision = brain.feintAt ? 'bait' : 'delay';
          } else if (!keen && rng() < brain.feint) brain.feintAt = 'next';
        }
      }
    }
    if (brain.feintAt === 'next' && man.act?.kind === 'swing') brain.feintAt = man.act;

    // ---- feet: keep his distance, circle, back off to breathe ----------------------------------------------
    if (!input.step && man.stun <= 0) {
      brain.sideTime -= dt;
      if (brain.sideTime <= 0) {
        brain.side = rng() < 0.5 ? 1 : -1;
        brain.sideTime = 1.2 + rng() * 2;
      }
      // Tired, he backs off to get his breath, though not from a bow: there is no breathing room from arrows.
      const tired = man.st < 22 && !bow && !(target.regiment === 'archer' && !target.knife);
      const want = tired ? range + 2.2 : range;
      const gap = d - want;
      let ahead = Math.max(-1, Math.min(1, gap * 0.9));
      if (bow && !man.knife && d < want) ahead = -1;
      let strafe = (holding ? 0.45 : 0.9) * brain.side;
      if (drill && !tired) {
        if (drill.press && d > range) {
          ahead = Math.max(ahead, .8);
          strafe *= .28;
        } else if (drill.probe && d < 2.3) {
          strafe *= man.regiment === 'tiger' ? 1.55 : 1.18;
        }
      }
      if(game.tracked && swing && !swing.struck)strafe*=.38;
      // Walking in on a bow: zigzag, and throw in a side step as the string comes back.
      if (!bow && target.draw && d > 3) {
        if (brain.sideTime > 0.9) brain.sideTime = 0.5 + rng() * 0.5;
        strafe = (d > 5.5 ? 1.0 : 0.35) * brain.side;
        ahead = 1;
        const full = target.draw.t > target.r.bow.draw * 0.8;
        if (full && !brain.dodged && !input.guard && rng() < 0.05 + 0.1 * brain.level && man.st > 30) {
          brain.dodged = true;
          input.step = true;
          input.move = [Math.cos(toward) * brain.side, -Math.sin(toward) * brain.side];
        }
      } else brain.dodged = false;
      // Against a rider: no running after a horse; stand, let him come, and get off his line when he comes fast.
      if (target.mounted) {
        // Close on a rider who slows down rather than orbiting just beyond
        // the reach of both contestants. Do not run after an outgoing pass.
        ahead = target.horse.speed < 3.8 ? ahead : d > 5 ? .25 : d < 2 ? -.3 : 0;
        strafe *= 0.4;
        if (target.horse.speed > 4 && d < 9 && Math.abs(wrap(bearing(target, man) - target.horse.face)) < 0.5) strafe = brain.side;
      }
      const dir = [Math.sin(toward) * ahead + Math.cos(toward) * strafe, Math.cos(toward) * ahead - Math.sin(toward) * strafe];
      // Stay off the edge of the field.
      const r = Math.hypot(man.x, man.z),
        edge = game.place.radius - 1.6;
      if (r > edge) {
        dir[0] -= (man.x / r) * 1.4;
        dir[1] -= (man.z / r) * 1.4;
      }
      const len = Math.hypot(dir[0], dir[1]);
      if (len > 0.05 && !(input.move[0] || input.move[1])) input.move = [dir[0] / Math.max(1, len), dir[1] / Math.max(1, len)];
      input.sprint = (gap > 4.5 || (target.regiment === 'archer' && !target.knife && gap > 0.3)) && man.st > 8 && !bow && !input.guard && !target.mounted;
      // Turn and run with the bow down. A charging skill or a close riding pass still takes priority.
      if (makeSpace && !target.mounted && input.skill < 0 && !input.art && !input.step && len > 0.5) {
        input.face = Math.atan2(input.move[0], input.move[1]);
        input.sprint = true;
      }
    }
    return input;
  }

  return brain;
}

/** Brains for every man on the field but the hero (or for him too, for trials). */
export function createBrains(game, { level = 0.5, hero = false, heroLevel = level, rng = game.rng } = {}) {
  const brains = {};
  for (const man of game.men) {
    if (man.side === 'hero' && !hero) continue;
    brains[man.id] = createBrain(man, { level: man.side === 'hero' ? heroLevel : level, rng });
  }
  return brains;
}

export { REGIMENTS };
