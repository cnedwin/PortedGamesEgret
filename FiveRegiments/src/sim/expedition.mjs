// The original fields require a clear road. Beacon Orders uses the same combat and gates with alternate objectives.
const sentry = (regiment, x, z, wakeZ) => ({ regiment, at: [x, z], wakeZ, rank: 'troop', health: 0.27, power: 0.62 });
const captain = (regiment, titleKey, at, wakeZ, health, power, hardHealth, skills, phaseSkills) =>
  ({ regiment, titleKey, at, wakeZ, health, power, hardHealth, skills, phaseSkills, rank: 'boss' });

const stages = [
  {
    place: 'pass', level: 0.29, hardLevel: 0.36, sentryHealth: 0.18, sentryPower: 0.45,
    units: [sentry('yulin', 1.2, -0.6, 8), sentry('tiger', -1.3, -4.4, -0.5), sentry('archer', 0.5, -11, -5.5)]
  },
  {
    // Split the depot watch across the aisle. A sentry holds the flank
    // while a comrade fights, unless the player closes in or strikes first.
    place: 'depot', level: 0.38, hardLevel: 0.53, sentryHealth: 0.15, sentryPower: 0.38, hardPower: 0.78,
    units: [
      { ...sentry('vanguard', -1, 2.4, 8), health: 0.23 },
      { ...sentry('plume', 4.6, -5.6, -2.4), supportRadius: 2.4 },
      { ...sentry('archer', -4.8, -9, -7.8), health: 0.23, supportRadius: 2.4, skills: ['gale', 'blast'] },
      { ...captain('yulin', 'expeditionCaptain', [0, -16.8], -13.6, 0.45, 0.59, 0.7, ['charge', 'counter'], ['bull', 'moon']), supportRadius: 2.4 }]
  },
  {
    place: 'citadel', level: 0.53, hardLevel: 0.68, sentryHealth: 0.18, sentryPower: 0.40, hardPower: 0.83,
    units: [sentry('yulin', -1.7, 2, 8), sentry('tiger', 1.2, -3.8, -2),
      captain('vanguard', 'expeditionWarden', [0, -14.8], -10.4, 0.82, 0.61, 1.04, ['down', 'wave'], ['whirl', 'leap'])]
  }
];

// Build orders anew: stage data can be persisted, and a retry starts with no progress.
function frontier(veteran) {
  const relay = 'frontierRuiQing', hold = 'frontierHanLie', hunt = 'frontierWeiHeng';
  return [
    {
      place: 'pass', level: .32, hardLevel: .51, sentryHealth: .17, sentryPower: .37,
      mission: {
        kind: 'relay', titleKey: 'frontierRelay', briefKey: 'frontierRelayBrief', commanderKey: relay,
        limit: veteran ? 23 : 38,
        points: [{ x: -3.7, z: 4, r: 2.25 }, { x: 3.6, z: -3, r: 2.25 }, { x: -3.1, z: -10.6, r: 2.25 }]
      },
      units: [
        sentry('tiger', -2, 0, 8),
        captain('archer', relay, [2, -9], 4.5, .47, .45, .78, ['web', 'fan'], ['blast', 'backStep']),
        sentry('yulin', -1, -14, -6)
      ]
    },
    {
      place: 'depot', level: .37, hardLevel: .55, sentryHealth: .17, sentryPower: .41, hardPower: .73,
      mission: {
        kind: 'hold', titleKey: 'frontierHold', briefKey: 'frontierHoldBrief', commanderKey: hold,
        limit: veteran ? 44 : 60, duration: veteran ? 18 : 14, zone: { x: 0, z: -1, r: 5.4 }
      },
      units: [
        { ...sentry('plume', 2.1, 0, 8), health: .22, power: .5 },
        { ...sentry('tiger', -5.2, -7.8), health: .22, power: .5, reserve: .25 },
        { ...captain('vanguard', hold, [1, -14], undefined, .5, .56, .82, ['wave', 'leap'], ['whirl', 'down']), reserve: .5 }
      ]
    },
    {
      place: 'citadel', level: .4, hardLevel: .57, sentryHealth: .14, sentryPower: .33, hardPower: .67,
      mission: {
        kind: 'hunt', titleKey: 'frontierHunt', briefKey: 'frontierHuntBrief', commanderKey: hunt,
        limit: veteran ? 80 : 110
      },
      units: [
        { ...sentry('tiger', 2, 1, 8), health: .19, power: .46 },
        captain('tiger', hunt, [-1, -8.4], 0, .76, .48, .9, ['mist', 'swing'], ['spin', 'swing']),
        { ...sentry('plume', 3.5, -13), health: .19, power: .46, reserve: 'phase' }
      ]
    }
  ];
}

export function planExpedition({ veteran = false, campaign } = {}) {
  const route = campaign === 'frontier' ? frontier(veteran) : stages;
  return route.map((stage, index) => ({
    place: stage.place,
    ...(stage.mission && { mission: stage.mission }),
    level: veteran ? stage.hardLevel : stage.level,
    veteran,
    index,
    foes: stage.units.map(unit => unit.regiment),
    units: stage.units.map(unit => ({
      ...unit, at: [...unit.at], skills: unit.skills && [...unit.skills], phaseSkills: unit.phaseSkills && [...unit.phaseSkills],
      health: unit.rank === 'troop' ? (veteran ? unit.health : stage.sentryHealth) : (veteran ? unit.hardHealth : unit.health),
      power: unit.rank === 'troop' ? (veteran ? unit.power : stage.sentryPower) : (veteran ? stage.hardPower ?? 1 : unit.power)
    })),
    expedition: true
  }));
}

export function atExpeditionGate(hero, gate) {
  return Math.hypot(hero.x - gate.x, hero.z - gate.z) <= gate.r;
}

export function startMission(order) {
  return { ...order, held: 0, interruptedUntil: 0, lit: 0, complete: false, failed: null };
}

const commander = game => game.men.find(man => man.titleKey === game.mission.commanderKey);

/** One world-space target for the rings, compass and autopilot. */
export function missionTarget(game) {
  const m = game.mission;
  if (!m || m.complete) return game.exit;
  if (m.kind === 'relay') return m.points[m.lit];
  if (m.kind === 'hold') return m.zone;
  return commander(game);
}

export function expeditionReady(unit, hero, game) {
  // A defender attacked before the signal always fights back.
  if (unit.hp < unit.maxHp) return true;
  if (game?.mission && unit.reserve) {
    if (unit.reserve === 'phase') return commander(game)?.phase === 2;
    return game.mission.held >= unit.reserve * game.mission.duration;
  }
  if (unit.wakeZ === undefined) return true;
  if (hero.z > unit.wakeZ) return false;
  if (unit.supportRadius && game && Math.hypot(unit.x - hero.x, unit.z - hero.z) > unit.supportRadius) {
    return !game.men.some(m => m !== unit && m.side === unit.side && m.alive && !m.waiting);
  }
  return true;
}

/** Called after combat and collision resolution. The deadline includes the run to the gate. */
export function advanceMission(game, dt, emit) {
  const { mission: m, hero, exit } = game;
  const left = m.limit - game.time;
  // Let a fighter on the threshold finish on the last tick. Outside
  // it, resolve the timeout before granting stamina or playing the gong.
  if (left < -1e-8 || (left <= 1e-8 && !atExpeditionGate(hero, exit))) {
    m.failed = 'timeout';
    return;
  }
  if (!m.complete) {
    const target = missionTarget(game);
    if (m.kind === 'hunt') m.complete = !target.alive;
    else if (atExpeditionGate(hero, target)) {
      if (m.kind === 'relay') {
        m.complete = ++m.lit === m.points.length;
        if (!m.complete) emit(game, 'missionProgress', { lit: m.lit });
      } else {
        // Guarding or stepping clear keeps the clock running. Only direct
        // damage interrupts the hold, and earned time is never taken away.
        if (game.events.some(e => e.type === 'hit' && e.who === hero.id && !e.quiet)) m.interruptedUntil = game.time + .65;
        if (game.time >= m.interruptedUntil) m.held = Math.min(m.duration, m.held + dt);
        m.complete = m.held >= m.duration - 1e-8;
      }
    }
    if (m.complete) {
      hero.st = hero.maxSt;
      if (hero.mounted) hero.horse.st = 100;
      emit(game, 'missionComplete', {});
    }
  }
  if (left <= 1e-8 && !m.complete) m.failed = 'timeout';
}

/** A captain changes stance between actions, retaining cooldowns for any skill kept in its new stance. */
export function changeExpeditionPhase(unit) {
  if (!unit.alive || !unit.phaseSkills || unit.phase !== 1 || unit.hp > unit.maxHp * 0.58 || unit.act) return false;
  const cooldowns = new Map(unit.skills.map((id, slot) => [id, unit.cool[slot]]));
  unit.skills = [...unit.phaseSkills];
  unit.cool = unit.skills.map(id => Math.max(0.9, cooldowns.get(id) ?? 0));
  unit.phase = 2;
  return true;
}

// One choice carries into the next pass. Re-entering the pass builds a fresh
// actor, so retries cannot stack supplies or affect later campaigns.
export const SUPPLIES = ['bandage', 'spirit', 'tempo'];
export function issueSupplies(game, choice) {
  if (!game.exit || game.time !== 0 || game.supplies || !SUPPLIES.includes(choice)) return;
  game.supplies = choice;
  const hero = game.hero;
  if (choice === 'bandage') hero.dressings += 1;
  if (choice === 'spirit') hero.rage = hero.rageMax * .4;
  if (choice === 'tempo') hero.quickSkills = [true, true];
}

export function missionObjective(game, t) {
  const m = game.mission;
  if (m.failed) return t('frontierTimeout');
  if (game.over) return '';
  const target = missionTarget(game);
  const values = {
    m: Math.ceil(Math.hypot(game.hero.x - target.x, game.hero.z - target.z)),
    s: Math.max(0, Math.ceil(m.limit - game.time))
  };
  if (m.complete) return t('frontierExit', values);
  if (m.kind === 'relay') return t('frontierRelayGoal', { ...values, n: m.lit, total: m.points.length });
  if (m.kind === 'hold') {
    const key = !atExpeditionGate(game.hero, target) ? 'frontierReturn' :
      game.time < m.interruptedUntil ? 'frontierInterrupted' : 'frontierHoldGoal';
    return t(key, { ...values, n: Math.floor(m.held), total: m.duration });
  }
  return t('frontierHuntGoal', values);
}
