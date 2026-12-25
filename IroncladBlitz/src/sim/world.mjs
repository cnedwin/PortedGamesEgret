// 《钢铁狂潮：重装战区》确定性 3D 坦克模拟世界（固定步长 1/60s，零 DOM 依赖，Node 纯逻辑可跑通全部战役与 Boss 战）。
// Deterministic 3D Tank Battle simulation world: 360° chassis + turret, 2nd-order spring suspension, geometric wall ricochets,
// 2x2x2 sub-block masonry destruction, chain-exploding fuel barrels, 6 classic power-ups, and multi-part Landcruiser Anvil Boss.

import { computeAlliedBotCommand, computeEnemyAiCommand, predictAimPath } from './ai.mjs';
import { beginMission, trackMission } from './campaign.mjs';
import { ENEMY_ARCHETYPES, HERO_TANKS, POWERUP_KINDS, POWERUPS, effectiveWeaponStats, shellDamage, TWIN_OFFSET, SHELL_RADIUS } from './catalog.mjs';
import {
  HALF_H,
  HALF_W,
  carveExplosionOnGrid,
  createBattleGrid,
  resolveTankGridCollision,
  sampleSurfaceAt,
  setHqFortified,
  traceRayVsGrid
} from './destructible.mjs';
import { computeStateChecksum, createFrameCommand } from './protocol.mjs';
import { FIXED_DT, clamp, createRng, dist, lerpAngle, wrapAngle } from './rng.mjs';
import { BIOMES, CAMPAIGN_STAGES, TRIAL_STAGES, VERSUS_STAGE } from './stages.mjs';

const ENEMY_SPAWNS = Object.freeze([
  { x: -13.0, z: -10.5 },
  { x: 0.0, z: -10.5 },
  { x: 13.0, z: -10.5 }
]);

const ALLY_SPAWNS = Object.freeze([
  { x: -4.2, z: 10.2 },
  { x: 4.2, z: 10.2 }
]);

/** Create a deterministic battle world for any mode: 'campaign' | 'boss' | 'coop' | 'versus' | 'endless' | 'trial'. */
export function createWorld(options = {}) {
  const mode = options.mode ?? 'campaign';
  const seed = Number(options.seed ?? 1) || 1;
  const rng = createRng(seed);
  const stageIndex = clamp((options.stage ?? 1) - 1, 0, CAMPAIGN_STAGES.length - 1);

  let stageDef;
  if (mode === 'boss') {
    stageDef = CAMPAIGN_STAGES[CAMPAIGN_STAGES.length - 1];
  } else if (mode === 'trial') {
    const tIdx = clamp((options.trial ?? 1) - 1, 0, TRIAL_STAGES.length - 1);
    stageDef = TRIAL_STAGES[tIdx];
  } else if (mode === 'versus') {
    stageDef = VERSUS_STAGE;
  } else {
    stageDef = CAMPAIGN_STAGES[stageIndex];
  }

  const grid = createBattleGrid(stageDef.rows);
  const biome = BIOMES[stageDef.biome] ?? BIOMES.refinery;
  let nextNumId = 1;

  const world = {
    mode,
    seed,
    rng,
    tick: 0,
    time: 0,
    biome: biome.id,
    biomeTheme: biome,
    stageNumber: stageDef.id,
    mission: mode === 'campaign' || mode === 'coop' ? beginMission(stageDef.id) : null,
    stageNameKey: stageDef.nameKey,
    isBossStage: Boolean(stageDef.isBossStage || mode === 'boss'),
    grid,
    hq: grid.initialHq ? { ...grid.initialHq } : null,
    barrels: grid.initialBarrels.map((b) => ({ ...b })),
    tanks: [],
    shells: [],
    mines: [],
    firePools: [],
    powerups: [],
    events: [],
    spawnQueue: mode === 'versus' || mode === 'trial' ? [] : [...(stageDef.roster ?? [])],
    maxActiveEnemies: stageDef.maxActive ?? 4,
    spawnCooldown: 0.35,
    spawnCursor: 0,
    wave: 1,
    score: 0,
    kills: 0,
    ricochetHits: 0,
    bricksDestroyed: 0,
    playerLives: mode === 'coop' ? 4 : 2,
    ammoLeft: mode === 'trial' ? stageDef.ammoLimit ?? 3 : Infinity,
    chronoTimer: 0,
    outcome: 'playing', // 'playing' | 'victory' | 'defeat'
    winnerSlot: null,
    autoBotP1: Boolean(options.autoBot)
  };

  Object.defineProperty(world, 'remainingSpawns', {
    enumerable: true,
    get() {
      return world.spawnQueue.length;
    }
  });

  const makeTank = ({ id, team, chassis, archetype, x, z, angle }) => {
    const spec = team === 'ally' ? HERO_TANKS[chassis] ?? HERO_TANKS.bulldog : ENEMY_ARCHETYPES[archetype] ?? ENEMY_ARCHETYPES.scout;
    const isBoss = Boolean(spec.isBoss);
    const t = {
      id,
      numId: nextNumId++,
      team,
      chassis: team === 'ally' ? spec.id : null,
      archetype: team === 'enemy' ? spec.id : null,
      isBoss,
      x,
      z,
      vx: 0,
      vz: 0,
      speed: 0,
      hullAngle: angle,
      turretAngle: angle,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      radius: spec.radius,
      color: spec.color,
      accent: spec.accent,
      glow: spec.glow,
      stars: 1,
      overdrive: 0,
      overclockTimer: 0,
      shieldTimer: team === 'ally' ? 2.2 : 0.8,
      empTimer: 0,
      dashTimer: 0,
      ramTimer: 0,
      reloadLeft: 0,
      subCooldownLeft: 0,
      hitFlash: 0,
      // 2nd-order physical spring suspension state for AAA visual weight
      pitch: 0,
      roll: 0,
      pitchVel: 0,
      rollVel: 0,
      barrelRecoil: 0,
      trackPhase: 0,
      concealed: false,
      onIce: false,
      stuckTimer: 0,
      aiBankAngle: null,
      plates: spec.plates ?? 0,
      maxPlates: spec.plates ?? 0,
      // Multi-part Boss sub-components
      sponsonL: isBoss ? { alive: true, hp: spec.turretHp, maxHp: spec.turretHp } : null,
      sponsonR: isBoss ? { alive: true, hp: spec.turretHp, maxHp: spec.turretHp } : null,
      bossCycle: 0,
      ventOpen: false,
      ventTimer: 0,
      alive: true
    };
    world.tanks.push(t);
    return t;
  };

  // Spawn Player 1
  const p1Chassis = options.chassis ?? 'bulldog';
  const p1Start =
    mode === 'trial'
      ? stageDef.playerStart ?? { x: 0, z: 7 }
      : mode === 'versus'
        ? { x: -11, z: 8.5 }
        : ALLY_SPAWNS[0];
  const hero = makeTank({
    id: 'p1',
    team: 'ally',
    chassis: p1Chassis,
    x: p1Start.x,
    z: p1Start.z,
    angle: -Math.PI / 2
  });
  if (stageDef.startStars) hero.stars = stageDef.startStars;
  world.hero = hero;

  // Spawn Player 2 in Co-op or Versus mode
  if (mode === 'coop' || mode === 'versus') {
    const p2Chassis = options.p2Chassis ?? (p1Chassis === 'mammoth' ? 'phantom' : 'mammoth');
    const p2Start = mode === 'versus' ? { x: 11, z: -8.5 } : ALLY_SPAWNS[1];
    world.player2 = makeTank({
      id: 'p2',
      team: mode === 'versus' ? 'enemy' : 'ally',
      chassis: p2Chassis,
      archetype: mode === 'versus' ? 'ricochet' : undefined,
      x: p2Start.x,
      z: p2Start.z,
      angle: mode === 'versus' ? Math.PI / 2 : -Math.PI / 2
    });
    if (mode === 'versus') {
      // Versus P2 uses its chosen Hero Tank stats & color!
      const h2 = HERO_TANKS[p2Chassis] ?? HERO_TANKS.mammoth;
      Object.assign(world.player2, {
        chassis: h2.id,
        archetype: null,
        hp: h2.maxHp,
        maxHp: h2.maxHp,
        radius: h2.radius,
        color: 0xe53935,
        accent: h2.accent,
        glow: 0xff5252,
        isHumanVersus: true
      });
    }
  }

  // Spawn initial wave immediately so action begins within frame 1!
  spawnWaveUpToCap(world, makeTank);
  world._makeTank = makeTank;
  return world;
}

function spawnWaveUpToCap(world, makeTank = world._makeTank) {
  if (!makeTank) return;
  while (world.spawnQueue.length > 0) {
    const activeEnemies = world.tanks.filter((t) => t.alive && t.team === 'enemy').length;
    if (activeEnemies >= world.maxActiveEnemies) break;
    const nextKind = world.spawnQueue.shift();
    const isBoss = nextKind === 'anvil';
    const spot = isBoss ? { x: 0, z: -8.6 } : ENEMY_SPAWNS[world.spawnCursor % ENEMY_SPAWNS.length];
    world.spawnCursor++;
    // Offset slightly if occupied
    let sx = spot.x;
    let sz = spot.z;
    for (const t of world.tanks) {
      if (t.alive && dist(sx, sz, t.x, t.z) < t.radius + 1.2) {
        sx = clamp(sx + (world.rng.next() - 0.5) * 3.2, -HALF_W + 2, HALF_W - 2);
      }
    }
    const spawned = makeTank({
      id: `e${world.tick}-${world.spawnCursor}`,
      team: 'enemy',
      archetype: nextKind,
      x: sx,
      z: sz,
      angle: Math.PI / 2
    });
    world.events.push({ kind: isBoss ? 'bossSpawn' : 'enemySpawn', x: spawned.x, z: spawned.z, tankId: spawned.id });
    if (isBoss) break;
  }
}

/** Step the simulation by `seconds` (subdivided into deterministic FIXED_DT ticks) with optional commands map/list. */
export function stepWorld(world, seconds = FIXED_DT, commandInput = {}) {
  world.events.length = 0;
  if (world.outcome !== 'playing') return world.events;

  const steps = Math.max(1, Math.min(6, Math.round(seconds / FIXED_DT)));
  const dt = seconds / steps;
  for (let s = 0; s < steps; s++) {
    const from = world.events.length;
    stepFixedTick(world, dt, commandInput);
    if (world.mission) trackMission(world, from);
    if (world.outcome !== 'playing') break;
  }
  return world.events;
}

function resolveCommandForTank(world, tank, commandInput) {
  if (Array.isArray(commandInput)) {
    const found = commandInput.find((c) => c.slot === tank.id);
    if (found) return createFrameCommand({ ...found, tick: world.tick });
  } else if (commandInput && commandInput[tank.id]) {
    return createFrameCommand({ ...commandInput[tank.id], tick: world.tick, slot: tank.id });
  }
  if (tank.id === 'p1' && world.autoBotP1) {
    return computeAlliedBotCommand(world, tank);
  }
  if (tank.team === 'enemy' && !tank.isHumanVersus) {
    return computeEnemyAiCommand(world, tank);
  }
  if (tank.id === 'p2' && world.autoBotP1 && world.mode === 'coop') {
    return computeAlliedBotCommand(world, tank);
  }
  return createFrameCommand({ tick: world.tick, slot: tank.id });
}

function stepFixedTick(world, dt, commandInput) {
  world.tick++;
  world.time += dt;

  // Global timers (HQ steel fortify & Chrono time-freeze)
  if (world.chronoTimer > 0) world.chronoTimer = Math.max(0, world.chronoTimer - dt);
  if (world.hq && world.hq.alive && world.hq.fortifyTimer > 0) {
    world.hq.fortifyTimer -= dt;
    if (world.hq.fortifyTimer <= 0) {
      world.hq.fortifyTimer = 0;
      setHqFortified(world.grid, false);
    }
  }

  // Spawn reinforcements
  if (world.spawnQueue.length > 0) {
    world.spawnCooldown -= dt;
    if (world.spawnCooldown <= 0) {
      const activeEnemies = world.tanks.filter((t) => t.alive && t.team === 'enemy').length;
      if (activeEnemies < world.maxActiveEnemies) {
        spawnWaveUpToCap(world);
        world.spawnCooldown = 2.4;
      }
    }
  } else if (world.mode === 'endless') {
    const activeEnemies = world.tanks.filter((t) => t.alive && t.team === 'enemy').length;
    if (activeEnemies === 0) {
      world.wave++;
      const count = Math.min(14, 5 + world.wave * 2);
      const pool = ['scout', 'ricochet', 'siege', 'demo', 'stealth', 'juggernaut'];
      if (world.wave % 4 === 0) world.spawnQueue.push('anvil');
      for (let i = 0; i < count; i++) {
        const maxTier = Math.min(pool.length - 1, 1 + Math.floor(world.wave * 0.9));
        world.spawnQueue.push(pool[world.rng.int(0, maxTier)]);
      }
      world.maxActiveEnemies = Math.min(6, 3 + Math.floor(world.wave / 2));
      world.events.push({ kind: 'waveAdvance', wave: world.wave });
      spawnWaveUpToCap(world);
    }
  }

  // Step tanks
  for (const tank of world.tanks) {
    if (!tank.alive) continue;
    const cmd = resolveCommandForTank(world, tank, commandInput);
    updateTank(world, tank, cmd, dt);
  }

  // Tank-vs-Tank body separation & Mammoth Ram collision damage
  for (let i = 0; i < world.tanks.length; i++) {
    const a = world.tanks[i];
    if (!a.alive) continue;
    for (let j = i + 1; a.alive && j < world.tanks.length; j++) {
      const b = world.tanks[j];
      if (!b.alive) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minD = a.radius + b.radius;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        const nx = d > 1e-5 ? dx / d : 1;
        const nz = d > 1e-5 ? dz / d : 0;
        const overlap = (minD - d) * 0.5;
        const aWeight = a.isBoss ? 0.15 : 0.5;
        const bWeight = b.isBoss ? 0.15 : 0.5;
        a.x -= nx * overlap * (1 - aWeight);
        a.z -= nz * overlap * (1 - aWeight);
        b.x += nx * overlap * (1 - bWeight);
        b.z += nz * overlap * (1 - bWeight);
        if (a.ramTimer > 0 && a.team !== b.team) {
          applyDamageToTank(world, b, 46, a, { x: b.x, z: b.z, dirX: nx, dirZ: nz, isRam: true });
          a.ramTimer = 0;
        } else if (b.ramTimer > 0 && a.team !== b.team) {
          applyDamageToTank(world, a, 46, b, { x: a.x, z: a.z, dirX: -nx, dirZ: -nz, isRam: true });
          b.ramTimer = 0;
        }
        // A ram can have already killed the carrier. Only a live carrier
        // detonates on contact, through the same one-shot destruction path.
        const carrier = a.team === 'ally' ? b : b.team === 'ally' ? a : null;
        if (carrier?.alive && carrier.archetype === 'demo') {
          carrier.hp = 0;
          handleTankDestroyed(world, carrier, carrier);
        }
      }
    }
  }

  // A single, non-blocking lesson per match. Use the same obstruction test
  // as the sight, including upgrades that now punch through steel.
  if (world.mission && world.stageNumber === 1 && !world.bankHintUntil && !world.autoBotP1 &&
      world.hero.alive && HERO_TANKS[world.hero.chassis].bounces) {
    const [hit, rebound] = predictAimPath(world, world.hero);
    if (hit.hitKind === 'steel' && rebound) {
      world.bankHintUntil = world.time + 2.6;
      world.events.push({kind:'bankHint', x:hit.x1, z:hit.z1});
    }
  }

  // Step shells (with continuous collision & geometric wall ricochets!)
  updateShells(world, dt);

  // Step tactical proximity mines & napalm fire pools & powerups
  updateMinesAndPools(world, dt);
  updatePowerups(world, dt);

  // Evaluate victory / defeat conditions
  evaluateMatchOutcome(world);
}

function updateTank(world, tank, cmd, dt) {
  const spec =
    tank.chassis !== null ? HERO_TANKS[tank.chassis] ?? HERO_TANKS.bulldog : ENEMY_ARCHETYPES[tank.archetype] ?? ENEMY_ARCHETYPES.scout;

  if (tank.reloadLeft > 0) tank.reloadLeft = Math.max(0, tank.reloadLeft - dt);
  if (tank.subCooldownLeft > 0) tank.subCooldownLeft = Math.max(0, tank.subCooldownLeft - dt);
  if (tank.overclockTimer > 0) tank.overclockTimer = Math.max(0, tank.overclockTimer - dt);
  if (tank.shieldTimer > 0) tank.shieldTimer = Math.max(0, tank.shieldTimer - dt);
  if (tank.empTimer > 0) tank.empTimer = Math.max(0, tank.empTimer - dt);
  if (tank.dashTimer > 0) tank.dashTimer = Math.max(0, tank.dashTimer - dt);
  if (tank.ramTimer > 0) tank.ramTimer = Math.max(0, tank.ramTimer - dt);
  if (tank.hitFlash > 0) tank.hitFlash = Math.max(0, tank.hitFlash - dt * 4.5);
  if (tank.barrelRecoil > 0) tank.barrelRecoil = Math.max(0, tank.barrelRecoil - dt * 3.8);

  // Boss overheat cycle: every 8.5s opens glowing dorsal/rear furnace core for 3.2s!
  if (tank.isBoss) {
    tank.bossCycle += dt;
    if (!tank.ventOpen && tank.bossCycle >= 8.5) {
      tank.ventOpen = true;
      tank.ventTimer = 3.2;
      tank.bossCycle = 0;
      world.events.push({ kind: 'bossVentOpen', x: tank.x, z: tank.z, tankId: tank.id });
    } else if (tank.ventOpen) {
      tank.ventTimer -= dt;
      if (tank.ventTimer <= 0) {
        tank.ventOpen = false;
      }
    }
  }

  const frozen = (tank.team === 'enemy' && !tank.isHumanVersus && world.chronoTimer > 0) || tank.empTimer > 0;
  const surface = sampleSurfaceAt(world.grid, tank.x, tank.z);
  tank.onIce = surface.onIce;
  const baseStealth = Boolean(spec.cloaked);
  tank.concealed = surface.inForest || (baseStealth && tank.reloadLeft <= 0.6);

  const prevVx = tank.vx;
  const prevVz = tank.vz;
  const prevX = tank.x;
  const prevZ = tank.z;

  if (!frozen) {
    const inputMag = Math.min(1, Math.hypot(cmd.moveX, cmd.moveZ));
    let topSpeed = spec.speed * (tank.overclockTimer > 0 ? 1.32 : 1) * (tank.ramTimer > 0 ? 1.75 : 1) * (tank.dashTimer > 0 ? 2.4 : 1);
    if (inputMag > 0.06) {
      const desiredHull = Math.atan2(cmd.moveZ, cmd.moveX);
      const diff = wrapAngle(desiredHull - tank.hullAngle);
      // Allow crisp reverse if pulling nearly opposite (> 125 deg) for nimble arcade feel!
      if (Math.abs(diff) > 2.2 && tank.dashTimer <= 0 && tank.ramTimer <= 0) {
        tank.hullAngle = lerpAngle(tank.hullAngle, wrapAngle(desiredHull + Math.PI), spec.turnRate * dt);
        topSpeed *= -0.78;
      } else {
        tank.hullAngle = lerpAngle(tank.hullAngle, desiredHull, spec.turnRate * (surface.onIce ? 0.68 : 1) * dt);
      }
      const targetVx = Math.cos(tank.hullAngle) * topSpeed * inputMag;
      const targetVz = Math.sin(tank.hullAngle) * topSpeed * inputMag;
      const grip = surface.onIce ? 2.4 : 11.5;
      tank.vx += (targetVx - tank.vx) * Math.min(1, grip * dt);
      tank.vz += (targetVz - tank.vz) * Math.min(1, grip * dt);
    } else {
      const drag = surface.onIce ? 1.4 : 10.5;
      tank.vx *= Math.max(0, 1 - drag * dt);
      tank.vz *= Math.max(0, 1 - drag * dt);
    }

    // Independent 360° turret rotation
    if (cmd.aimAngle !== null) {
      tank.turretAngle = lerpAngle(tank.turretAngle, cmd.aimAngle, spec.turretRate * dt);
    } else if (Math.abs(cmd.turretTurn) > 0.02) {
      tank.turretAngle = wrapAngle(tank.turretAngle + cmd.turretTurn * spec.turretRate * 0.75 * dt);
    } else if (inputMag > 0.08) {
      tank.turretAngle = lerpAngle(tank.turretAngle, tank.hullAngle, spec.turretRate * 0.65 * dt);
    }
  } else {
    tank.vx *= Math.max(0, 1 - 8 * dt);
    tank.vz *= Math.max(0, 1 - 8 * dt);
  }

  tank.x += tank.vx * dt;
  tank.z += tank.vz * dt;
  const crushBrick = tank.ramTimer > 0 || tank.isBoss;
  const col = resolveTankGridCollision(world.grid, tank, tank.radius, { crushBrick });
  if (col.crushed.length > 0) {
    world.bricksDestroyed += col.crushed.length;
    world.events.push({ kind: 'brickShatter', x: tank.x, z: tank.z, blocks: col.crushed });
  }
  const movedDist = Math.hypot(tank.x - prevX, tank.z - prevZ);
  tank.speed = movedDist / dt;
  if (!frozen && Math.hypot(cmd.moveX, cmd.moveZ) > 0.25 && movedDist < dt * 0.7) {
    tank.stuckTimer += dt;
  } else {
    tank.stuckTimer = 0;
  }
  tank.trackPhase += movedDist * 1.6;

  // 2nd-order spring suspension (pitch & roll from chassis acceleration + recoil impulses!)
  const fwdX = Math.cos(tank.hullAngle);
  const fwdZ = Math.sin(tank.hullAngle);
  const rightX = -fwdZ;
  const rightZ = fwdX;
  const ax = (tank.vx - prevVx) / dt;
  const az = (tank.vz - prevVz) / dt;
  const accelFwd = clamp((ax * fwdX + az * fwdZ) * 0.0045, -0.14, 0.14);
  const accelLat = clamp((ax * rightX + az * rightZ) * 0.005, -0.16, 0.16);
  tank.pitchVel += (-accelFwd - tank.pitch * 36 - tank.pitchVel * 9.5) * dt;
  tank.rollVel += (accelLat - tank.roll * 38 - tank.rollVel * 9.5) * dt;
  tank.pitch = clamp(tank.pitch + tank.pitchVel * dt, -0.32, 0.32);
  tank.roll = clamp(tank.roll + tank.rollVel * dt, -0.28, 0.28);

  if (frozen) return;

  // Fire Main Cannon
  if (cmd.fireMain && tank.reloadLeft <= 0 && (tank.team !== 'ally' || world.ammoLeft > 0)) {
    fireMainWeapon(world, tank);
  }
  // Fire Tactical Sub-Weapon
  if (cmd.fireSub && tank.subCooldownLeft <= 0) {
    fireSubWeapon(world, tank, spec);
  }
  // Cast Overdrive Ultimate
  if (cmd.fireUlt && tank.overdrive >= 100) {
    castOverdriveUltimate(world, tank, spec);
  }
}

function fireMainWeapon(world, tank) {
  const stats = effectiveWeaponStats(tank);
  tank.reloadLeft = stats.reload;
  tank.barrelRecoil = 1.0;
  if (tank.team === 'ally' && Number.isFinite(world.ammoLeft)) {
    world.ammoLeft = Math.max(0, world.ammoLeft - 1);
  }

  // Kick suspension backward along turret firing vector!
  const recoilAlignFwd = Math.cos(tank.turretAngle - tank.hullAngle);
  const recoilAlignSide = Math.sin(tank.turretAngle - tank.hullAngle);
  tank.pitchVel -= recoilAlignFwd * (tank.chassis === 'mammoth' || tank.isBoss ? 2.4 : 1.45);
  tank.rollVel -= recoilAlignSide * 1.1;

  if (tank.isBoss) {
    // Boss fires center heavy plasma shell + active left/right sponson turrets!
    spawnShell(world, tank, tank.turretAngle, 0, stats);
    if (tank.sponsonL?.alive) spawnShell(world, tank, tank.turretAngle - 0.14, -1.05, { ...stats, damage: 22, splash: 0.7 });
    if (tank.sponsonR?.alive) spawnShell(world, tank, tank.turretAngle + 0.14, 1.05, { ...stats, damage: 22, splash: 0.7 });
    return;
  }

  if (stats.twinShot) {
    spawnShell(world, tank, tank.turretAngle, -TWIN_OFFSET, { ...stats, damage: shellDamage(stats) });
    spawnShell(world, tank, tank.turretAngle, TWIN_OFFSET, { ...stats, damage: shellDamage(stats) });
  } else {
    spawnShell(world, tank, tank.turretAngle, 0, stats);
  }
}

function spawnShell(world, tank, angle, lateralOffset, stats, overrides = {}) {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const rx = -dz;
  const rz = dx;
  const muzzle = tank.radius + 0.35;
  const sx = tank.x + dx * muzzle + rx * lateralOffset;
  const sz = tank.z + dz * muzzle + rz * lateralOffset;
  const shell = {
    id: `s${world.tick}-${world.shells.length + 1}`,
    ownerId: tank.id,
    team: tank.team,
    chassis: tank.chassis ?? tank.archetype,
    originX: tank.x,
    originZ: tank.z,
    moving: tank.speed > 1,
    ice: tank.onIce,
    x: sx,
    z: sz,
    vx: dx * stats.shellSpeed,
    vz: dz * stats.shellSpeed,
    damage: stats.damage,
    bouncesLeft: stats.bounces,
    bouncedCount: 0,
    splash: stats.splash,
    armorBreak: stats.armorBreak,
    pierceLeft: stats.pierce ?? 0,
    firePool: stats.firePool,
    hitIds: new Set(),
    color: tank.glow ?? 0xffb74d,
    ttl: 3.2,
    alive: true,
    ...overrides
  };
  world.shells.push(shell);
  world.events.push({
    kind: 'fire',
    x: sx,
    z: sz,
    angle,
    chassis: shell.chassis,
    team: tank.team,
    color: shell.color
  });
  return shell;
}

function fireSubWeapon(world, tank, spec) {
  tank.subCooldownLeft = spec.subCooldown ?? 4.5;
  if (tank.isBoss) {
    // Boss radial plasma ring burst
    for (let i = 0; i < 6; i++) {
      const a = tank.turretAngle - 0.55 + (i / 5) * 1.1;
      spawnShell(world, tank, a, 0, {
        shellSpeed: 16,
        damage: 20,
        bounces: 1,
        splash: 0.6,
        armorBreak: 1,
        pierce: 0,
        firePool: false
      });
    }
    return;
  }

  if (spec.subKind === 'mine') {
    world.mines.push({
      id: `mine-${world.tick}`,
      ownerId: tank.id,
      team: tank.team,
      x: tank.x - Math.cos(tank.hullAngle) * 0.65,
      z: tank.z - Math.sin(tank.hullAngle) * 0.65,
      armTimer: 0.65,
      ttl: 14.0,
      radius: 1.5,
      damage: 78,
      alive: true
    });
    world.events.push({ kind: 'mineDrop', x: tank.x, z: tank.z, team: tank.team });
  } else if (spec.subKind === 'ram') {
    tank.ramTimer = 0.58;
    tank.vx = Math.cos(tank.hullAngle) * spec.speed * 2.1;
    tank.vz = Math.sin(tank.hullAngle) * spec.speed * 2.1;
    world.events.push({ kind: 'ramBoost', x: tank.x, z: tank.z, angle: tank.hullAngle });
  } else if (spec.subKind === 'dash') {
    tank.dashTimer = 0.28;
    tank.shieldTimer = Math.max(tank.shieldTimer, 0.35);
    const dashAngle = Math.hypot(tank.vx, tank.vz) > 0.5 ? Math.atan2(tank.vz, tank.vx) : tank.hullAngle;
    tank.vx = Math.cos(dashAngle) * spec.speed * 2.5;
    tank.vz = Math.sin(dashAngle) * spec.speed * 2.5;
    world.events.push({ kind: 'phaseDash', x: tank.x, z: tank.z, angle: dashAngle });
  } else if (spec.subKind === 'barrel') {
    world.barrels.push({
      id: `barrel-dyn-${world.tick}`,
      x: clamp(tank.x + Math.cos(tank.turretAngle) * 1.65, -HALF_W + 1, HALF_W - 1),
      z: clamp(tank.z + Math.sin(tank.turretAngle) * 1.65, -HALF_H + 1, HALF_H - 1),
      hp: 20,
      radius: 0.62,
      alive: true
    });
    world.events.push({ kind: 'barrelDeploy', x: tank.x, z: tank.z });
  }
}

function castOverdriveUltimate(world, tank, spec) {
  tank.overdrive = 0;
  world.events.push({ kind: 'ultCast', x: tank.x, z: tank.z, ultKind: spec.ultKind, tankId: tank.id, color: tank.glow });

  if (spec.ultKind === 'overclock') {
    tank.overclockTimer = spec.ultDuration;
    tank.shieldTimer = Math.max(tank.shieldTimer, 4.0);
  } else if (spec.ultKind === 'cluster') {
    for (let i = -2; i <= 2; i++) {
      const a = tank.turretAngle + i * 0.16;
      spawnShell(world, tank, a, i * 0.14, {
        shellSpeed: 20,
        damage: 66,
        bounces: 0,
        splash: 2.1,
        armorBreak: 2,
        pierce: 0,
        firePool: false
      });
    }
  } else if (spec.ultKind === 'emp') {
    // Arena-wide EMP wave paralyzes enemies + orbital lightning strikes top 3 nearest threats!
    const targets = world.tanks
      .filter((t) => t.alive && t.team !== tank.team)
      .sort((a, b) => dist(tank.x, tank.z, a.x, a.z) - dist(tank.x, tank.z, b.x, b.z));
    for (const e of targets) {
      e.empTimer = Math.max(e.empTimer, e.isBoss ? 2.6 : 4.5);
    }
    for (const e of targets.slice(0, 3)) {
      applyDamageToTank(world, e, 74, tank, { x: e.x, z: e.z, dirX: 0, dirZ: 1, orbital: true });
      world.events.push({ kind: 'orbitalStrike', x: e.x, z: e.z });
    }
    world.events.push({ kind: 'shockwave', x: tank.x, z: tank.z, strength: 0.9, radius: 14 });
  } else if (spec.ultKind === 'hellfire') {
    for (let i = 0; i < 7; i++) {
      const a = tank.turretAngle - 0.48 + (i / 6) * 0.96;
      spawnShell(world, tank, a, 0, {
        shellSpeed: 22 - Math.abs(i - 3) * 0.8,
        damage: 44,
        bounces: 0,
        splash: 1.55,
        armorBreak: 2,
        pierce: 0,
        firePool: true
      });
    }
  }
}

function updateShells(world, dt) {
  for (const s of world.shells) {
    if (!s.alive) continue;
    s.ttl -= dt;
    if (s.ttl <= 0) {
      s.alive = false;
      continue;
    }

    const stepX = s.vx * dt;
    const stepZ = s.vz * dt;
    const travel = Math.hypot(stepX, stepZ);
    if (travel < 1e-6) continue;
    const dx = stepX / travel;
    const dz = stepZ / travel;

    // 1. Check grid / border collision along segment
    const gridHit = traceRayVsGrid(world.grid, s.x, s.z, dx, dz, travel, 0.09);
    const maxEntityDist = gridHit ? gridHit.t : travel;

    // 2. Check barrel collision
    let barrelHit = null;
    let bestBarrelT = maxEntityDist;
    for (const b of world.barrels) {
      if (!b.alive) continue;
      const t = segmentCircleHit(s.x, s.z, dx, dz, bestBarrelT, b.x, b.z, b.radius + SHELL_RADIUS);
      if (t !== null && t < bestBarrelT) {
        bestBarrelT = t;
        barrelHit = b;
      }
    }

    // 3. Check tank collision
    let tankHit = null;
    let bestTankT = bestBarrelT;
    for (const t of world.tanks) {
      if (!t.alive || t.id === s.ownerId && s.bouncedCount === 0) continue;
      if (t.team === s.team) continue; // No friendly fire so 2P Co-op feels joyful!
      if (s.hitIds.has(t.id)) continue;
      const hitT = segmentCircleHit(s.x, s.z, dx, dz, bestTankT, t.x, t.z, t.radius + SHELL_RADIUS);
      if (hitT !== null && hitT < bestTankT) {
        bestTankT = hitT;
        tankHit = t;
      }
    }

    if (tankHit) {
      const hx = s.x + dx * bestTankT;
      const hz = s.z + dz * bestTankT;
      s.x = hx;
      s.z = hz;

      // Boss Frontal Center Dozer Shield ricochet check (wing sponsons at |sideProj| >= 0.78 remain hittable!)
      if (tankHit.isBoss) {
        const bossFwdX = Math.cos(tankHit.hullAngle);
        const bossFwdZ = Math.sin(tankHit.hullAngle);
        const bossRightX = -bossFwdZ;
        const bossRightZ = bossFwdX;
        const sideProj = (hx - tankHit.x) * bossRightX + (hz - tankHit.z) * bossRightZ;
        const frontal = -(dx * bossFwdX + dz * bossFwdZ);
        if (frontal > 0.58 && Math.abs(sideProj) < 0.78 && !tankHit.ventOpen) {
          applyDamageToTank(world, tankHit, Math.max(5, Math.round(s.damage * 0.2)), findOwner(world, s.ownerId), {
            x: hx,
            z: hz,
            dirX: dx,
            dirZ: dz,
            shielded: true
          });
          s.pierceLeft = 0;
          if (s.bouncesLeft > 0) {
            const dot = s.vx * bossFwdX + s.vz * bossFwdZ;
            s.vx -= 2 * dot * bossFwdX;
            s.vz -= 2 * dot * bossFwdZ;
            s.x += bossFwdX * 0.18;
            s.z += bossFwdZ * 0.18;
            s.bouncesLeft--;
            s.bouncedCount++;
            world.events.push({ kind: 'ricochet', x: hx, z: hz, nx: bossFwdX, nz: bossFwdZ, bossShield: true });
          } else {
            s.alive = false;
            world.events.push({ kind: 'ricochet', x: hx, z: hz, nx: bossFwdX, nz: bossFwdZ, bossShield: true });
          }
          continue;
        }
      }

      if (s.bouncedCount > 0 && s.team === 'ally') world.ricochetHits++;
      const owner = findOwner(world, s.ownerId);
      applyDamageToTank(world, tankHit, s.damage, owner, {
        x: hx,
        z: hz,
        dirX: dx,
        dirZ: dz,
        shot: world.mission && s.team === 'ally' ? {
          team: s.team, moving: s.moving, ice: s.ice,
          range: Math.hypot(tankHit.x - s.originX, tankHit.z - s.originZ)
        } : null,
        bankShot: s.bouncedCount > 0
      });
      if (s.splash >= 0.9) {
        triggerExplosion(world, hx, hz, s.splash, Math.round(s.damage * 0.45), s.armorBreak, owner, tankHit.id);
      }
      if (s.firePool) spawnFirePool(world, hx, hz, s.team, owner);

      if (s.pierceLeft > 0) {
        s.pierceLeft--;
        s.hitIds.add(tankHit.id);
        s.damage = Math.max(14, Math.round(s.damage * 0.78));
      } else {
        s.alive = false;
      }
      continue;
    }

    if (barrelHit) {
      s.x += dx * bestBarrelT;
      s.z += dz * bestBarrelT;
      s.alive = false;
      detonateBarrel(world, barrelHit, findOwner(world, s.ownerId));
      continue;
    }

    if (gridHit) {
      s.x = gridHit.x;
      s.z = gridHit.z;
      const owner = findOwner(world, s.ownerId);

      if (gridHit.kind === 'hq') {
        s.alive = false;
        if (world.hq && world.hq.alive && s.team === 'enemy') {
          world.hq.hp = Math.max(0, world.hq.hp - s.damage);
          world.events.push({ kind: 'hqHit', x: gridHit.x, z: gridHit.z, hp: world.hq.hp });
          if (world.hq.hp <= 0) {
            world.hq.alive = false;
            triggerExplosion(world, world.hq.x, world.hq.z, 2.8, 0, 2, null);
          }
        } else {
          // Allied shells bounce harmlessly or fizzle on allied HQ shield
          world.events.push({ kind: 'ricochet', x: gridHit.x, z: gridHit.z, nx: gridHit.nx, nz: gridHit.nz });
        }
        continue;
      }

      const isHardSurface = gridHit.kind === 'border' || (gridHit.kind === 'steel' && s.armorBreak < 2);
      if (isHardSurface) {
        if (s.bouncesLeft > 0) {
          const dot = s.vx * gridHit.nx + s.vz * gridHit.nz;
          s.vx -= 2 * dot * gridHit.nx;
          s.vz -= 2 * dot * gridHit.nz;
          const rem = Math.max(0, travel - gridHit.t);
          const sp = Math.hypot(s.vx, s.vz) || 1;
          s.x = gridHit.x + gridHit.nx * 0.015 + (s.vx / sp) * rem;
          s.z = gridHit.z + gridHit.nz * 0.015 + (s.vz / sp) * rem;
          s.bouncesLeft--;
          s.bouncedCount++;
          world.events.push({
            kind: 'ricochet',
            x: gridHit.x,
            z: gridHit.z,
            nx: gridHit.nx,
            nz: gridHit.nz,
            bounce: s.bouncedCount
          });
        } else {
          s.alive = false;
          if (s.splash >= 1.1) triggerExplosion(world, gridHit.x, gridHit.z, s.splash, Math.round(s.damage * 0.5), s.armorBreak, owner);
          else world.events.push({ kind: 'ricochet', x: gridHit.x, z: gridHit.z, nx: gridHit.nx, nz: gridHit.nz, fizzle: true });
          if (s.firePool) spawnFirePool(world, gridHit.x, gridHit.z, s.team, owner);
        }
        continue;
      }

      // Destructible Brick (or Steel vs armorBreak >= 2)!
      const carveX = gridHit.x - gridHit.nx * 0.38;
      const carveZ = gridHit.z - gridHit.nz * 0.38;
      const shattered = carveExplosionOnGrid(world.grid, carveX, carveZ, Math.max(0.58, s.splash), s.armorBreak);
      if (shattered.length > 0) {
        world.bricksDestroyed += shattered.length;
        world.events.push({
          kind: gridHit.kind === 'steel' ? 'steelBreak' : 'brickShatter',
          x: gridHit.x,
          z: gridHit.z,
          blocks: shattered
        });
      }
      if (s.splash >= 1.0) {
        triggerExplosion(world, gridHit.x, gridHit.z, s.splash, Math.round(s.damage * 0.5), s.armorBreak, owner);
      }
      if (s.firePool) spawnFirePool(world, gridHit.x, gridHit.z, s.team, owner);
      if (s.pierceLeft > 0 && gridHit.kind === 'brick') {
        s.pierceLeft--;
        s.x += dx * 0.25;
        s.z += dz * 0.25;
      } else {
        s.alive = false;
      }
      continue;
    }

    s.x += stepX;
    s.z += stepZ;
  }

  world.shells = world.shells.filter((s) => s.alive);
}

function segmentCircleHit(ox, oz, dx, dz, maxDist, cx, cz, r) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = fx * dx + fz * dz;
  const c = fx * fx + fz * fz - r * r;
  if (c <= 0) return 0;
  if (b > 0) return null;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t >= 0 && t <= maxDist ? t : null;
}

function findOwner(world, id) {
  return world.tanks.find((t) => t.id === id) ?? null;
}

function detonateBarrel(world, barrel, attacker) {
  if (!barrel.alive) return;
  barrel.alive = false;
  world.events.push({ kind: 'barrelExplode', x: barrel.x, z: barrel.z, team: attacker?.team });
  triggerExplosion(world, barrel.x, barrel.z, 2.65, 85, 2, attacker);
}

function triggerExplosion(world, x, z, radius, damage, armorBreak = 1, attacker = null, skipTankId = null) {
  const shattered = carveExplosionOnGrid(world.grid, x, z, radius, armorBreak);
  if (shattered.length > 0) {
    world.bricksDestroyed += shattered.length;
    world.events.push({ kind: 'brickShatter', x, z, blocks: shattered });
  }
  world.events.push({
    kind: 'explosion',
    x,
    z,
    radius,
    shockwave: radius >= 1.45
  });

  // Chain-detonate nearby fuel barrels!
  for (const b of world.barrels) {
    if (!b.alive) continue;
    if (dist(x, z, b.x, b.z) <= radius + b.radius) {
      detonateBarrel(world, b, attacker);
    }
  }

  if (damage > 0) {
    for (const t of world.tanks) {
      if (!t.alive || t.id === skipTankId) continue;
      if (attacker && t.team === attacker.team && world.mode !== 'versus') continue;
      const d = dist(x, z, t.x, t.z);
      if (d <= radius + t.radius) {
        const falloff = clamp(1 - d / (radius + t.radius + 0.6), 0.35, 1);
        applyDamageToTank(world, t, Math.round(damage * falloff), attacker, {
          x: t.x,
          z: t.z,
          dirX: (t.x - x) / (d || 1),
          dirZ: (t.z - z) / (d || 1),
          aoe: true
        });
      }
    }
  }
}

function applyDamageToTank(world, victim, rawDamage, attacker, info = {}) {
  if (!victim.alive) return;
  if (victim.shieldTimer > 0) {
    world.events.push({ kind: 'shieldBlock', x: victim.x, z: victim.z, tankId: victim.id });
    return;
  }

  let dmg = Math.max(1, rawDamage);
  let crit = false;

  // Boss multi-part weakpoint & sponson turret damage routing!
  if (victim.isBoss) {
    const bossFwdX = Math.cos(victim.hullAngle);
    const bossFwdZ = Math.sin(victim.hullAngle);
    const bossRightX = -bossFwdZ;
    const bossRightZ = bossFwdX;
    const relX = (info.x ?? victim.x) - victim.x;
    const relZ = (info.z ?? victim.z) - victim.z;
    const sideProj = relX * bossRightX + relZ * bossRightZ;
    const fwdProj = relX * bossFwdX + relZ * bossFwdZ;

    if (sideProj < -0.78 && victim.sponsonL?.alive && !info.orbital && !victim.ventOpen) {
      victim.sponsonL.hp = Math.max(0, victim.sponsonL.hp - dmg);
      victim.hitFlash = 1;
      world.events.push({ kind: 'tankHit', x: info.x ?? victim.x, z: info.z ?? victim.z, damage: dmg, part: 'sponsonL' });
      if (victim.sponsonL.hp <= 0) {
        victim.sponsonL.alive = false;
        victim.hp = Math.max(1, victim.hp - 120);
        world.events.push({ kind: 'bossPartBreak', x: victim.x + bossRightX * -1.1, z: victim.z + bossRightZ * -1.1, part: 'sponsonL' });
        world.events.push({ kind: 'shockwave', x: victim.x, z: victim.z, strength: 0.75, radius: 7 });
      }
      if (attacker && attacker.team === 'ally') attacker.overdrive = clamp(attacker.overdrive + 12, 0, 100);
      return;
    }
    if (sideProj > 0.78 && victim.sponsonR?.alive && !info.orbital && !victim.ventOpen) {
      victim.sponsonR.hp = Math.max(0, victim.sponsonR.hp - dmg);
      victim.hitFlash = 1;
      world.events.push({ kind: 'tankHit', x: info.x ?? victim.x, z: info.z ?? victim.z, damage: dmg, part: 'sponsonR' });
      if (victim.sponsonR.hp <= 0) {
        victim.sponsonR.alive = false;
        victim.hp = Math.max(1, victim.hp - 120);
        world.events.push({ kind: 'bossPartBreak', x: victim.x + bossRightX * 1.1, z: victim.z + bossRightZ * 1.1, part: 'sponsonR' });
        world.events.push({ kind: 'shockwave', x: victim.x, z: victim.z, strength: 0.75, radius: 7 });
      }
      if (attacker && attacker.team === 'ally') attacker.overdrive = clamp(attacker.overdrive + 12, 0, 100);
      return;
    }
    if (victim.ventOpen || fwdProj < -0.55) {
      dmg = Math.round(dmg * 2.3);
      crit = true;
    }
  } else if (info.bankShot) {
    dmg = Math.round(dmg * 1.25);
    crit = true;
  }

  victim.hp = Math.max(0, victim.hp - dmg);
  victim.hitFlash = 1.0;
  victim.pitchVel += (info.dirX ? Math.cos(victim.hullAngle) * info.dirX + Math.sin(victim.hullAngle) * info.dirZ : 0.4) * 1.2;

  // Classic 4-tier Juggernaut ERA Reactive Armor Plate pop!
  if (victim.maxPlates > 0 && victim.hp > 0) {
    const remainingPlates = Math.ceil((victim.hp / victim.maxHp) * victim.maxPlates);
    while (victim.plates > remainingPlates) {
      victim.plates--;
      const tiers = ENEMY_ARCHETYPES.juggernaut.tierColors;
      if (!victim.isBoss && tiers) {
        victim.accent = tiers[clamp(victim.plates, 0, tiers.length - 1)];
      }
      world.events.push({ kind: 'armorPop', x: victim.x, z: victim.z, tankId: victim.id, platesLeft: victim.plates });
    }
  }

  if (attacker && attacker.team === 'ally') {
    attacker.overdrive = clamp(attacker.overdrive + (crit ? 22 : 14), 0, 100);
  }
  if (victim.team === 'ally') {
    victim.overdrive = clamp(victim.overdrive + 18, 0, 100);
  }

  world.events.push({
    kind: 'tankHit',
    x: info.x ?? victim.x,
    z: info.z ?? victim.z,
    damage: dmg,
    crit,
    shot: info.shot,
    bankShot: Boolean(info.bankShot),
    tankId: victim.id
  });

  if (victim.hp <= 0) {
    handleTankDestroyed(world, victim, attacker);
  }
}

function handleTankDestroyed(world, victim, attacker) {
  victim.alive = false;
  world.events.push({
    kind: victim.isBoss ? 'bossDestroy' : 'tankDestroy',
    x: victim.x,
    z: victim.z,
    color: victim.color,
    isBoss: victim.isBoss,
    team: victim.team,
    byAlly: attacker?.team === 'ally',
    tankId: victim.id
  });
  world.events.push({
    kind: 'shockwave',
    x: victim.x,
    z: victim.z,
    strength: victim.isBoss ? 1.0 : 0.45,
    radius: victim.isBoss ? 14 : 4.5
  });

  if (victim.archetype === 'demo') {
    triggerExplosion(world, victim.x, victim.z, 2.2, attacker === victim ? 42 : 40, 2, attacker, victim.id);
  }

  if (victim.team === 'enemy' && !victim.isHumanVersus) {
    const spec = ENEMY_ARCHETYPES[victim.archetype] ?? ENEMY_ARCHETYPES.scout;
    world.score += spec.score;
    world.kills++;
    if (attacker && attacker.team === 'ally') {
      attacker.overdrive = clamp(attacker.overdrive + 24, 0, 100);
    }
    // Drop one of the 6 classic Battle City power-ups on Juggernaut, Stealth, Siege or every 3rd kill!
    if (victim.archetype === 'juggernaut' || world.kills % 3 === 0 || world.rng.chance(0.28)) {
      const kind = world.rng.pick(POWERUP_KINDS);
      spawnPowerup(world, victim.x, victim.z, kind);
    }
  } else if (victim.team === 'ally' && world.mode !== 'versus' && world.playerLives > 0) {
    world.playerLives--;
    // Instant tactical reinforcement respawn at base!
    const spot = victim.id === 'p2' ? ALLY_SPAWNS[1] : ALLY_SPAWNS[0];
    victim.alive = true;
    victim.hp = victim.maxHp;
    victim.x = spot.x;
    victim.z = spot.z;
    victim.vx = 0;
    victim.vz = 0;
    victim.hullAngle = -Math.PI / 2;
    victim.turretAngle = -Math.PI / 2;
    victim.stars = Math.max(1, victim.stars - 1);
    victim.shieldTimer = 3.0;
    world.events.push({ kind: 'allyRespawn', x: victim.x, z: victim.z, tankId: victim.id, livesLeft: world.playerLives });
  }
}

export function spawnPowerup(world, x, z, kind = 'star') {
  const def = POWERUPS[kind] ?? POWERUPS.star;
  const p = {
    id: `pow-${world.tick}-${world.powerups.length}`,
    kind: def.id,
    color: def.color,
    x: clamp(x, -HALF_W + 1.5, HALF_W - 1.5),
    z: clamp(z, -HALF_H + 1.5, HALF_H - 1.5),
    ttl: 16.0,
    alive: true
  };
  world.powerups.push(p);
  world.events.push({ kind: 'powerupSpawn', x: p.x, z: p.z, powerKind: p.kind });
  return p;
}

function spawnFirePool(world, x, z, team, owner) {
  world.firePools.push({
    x,
    z,
    radius: 1.75,
    team,
    ownerId: owner?.id ?? null,
    ttl: 4.2,
    tickAcc: 0
  });
  world.events.push({ kind: 'firePool', x, z });
}

function updateMinesAndPools(world, dt) {
  for (const m of world.mines) {
    if (!m.alive) continue;
    m.ttl -= dt;
    if (m.armTimer > 0) {
      m.armTimer -= dt;
      continue;
    }
    if (m.ttl <= 0) {
      m.alive = false;
      triggerExplosion(world, m.x, m.z, m.radius, m.damage, 2, findOwner(world, m.ownerId));
      continue;
    }
    for (const t of world.tanks) {
      if (!t.alive || t.team === m.team) continue;
      if (dist(m.x, m.z, t.x, t.z) <= t.radius + 1.15) {
        m.alive = false;
        triggerExplosion(world, m.x, m.z, m.radius + 0.35, m.damage, 2, findOwner(world, m.ownerId));
        break;
      }
    }
  }
  world.mines = world.mines.filter((m) => m.alive);

  for (const pool of world.firePools) {
    pool.ttl -= dt;
    pool.tickAcc += dt;
    if (pool.tickAcc >= 0.45) {
      pool.tickAcc = 0;
      const owner = findOwner(world, pool.ownerId);
      for (const t of world.tanks) {
        if (!t.alive || t.team === pool.team) continue;
        if (dist(pool.x, pool.z, t.x, t.z) <= pool.radius + t.radius * 0.6) {
          applyDamageToTank(world, t, 11, owner, { x: t.x, z: t.z, burn: true });
        }
      }
    }
  }
  world.firePools = world.firePools.filter((p) => p.ttl > 0);
}

function updatePowerups(world, dt) {
  const allies = world.tanks.filter((t) => t.alive && (t.team === 'ally' || t.isHumanVersus));
  for (const p of world.powerups) {
    if (!p.alive) continue;
    p.ttl -= dt;
    if (p.ttl <= 0) {
      p.alive = false;
      continue;
    }
    for (const hero of allies) {
      if (dist(hero.x, hero.z, p.x, p.z) <= hero.radius + 0.85) {
        p.alive = false;
        applyPowerup(world, hero, p.kind);
        break;
      }
    }
  }
  world.powerups = world.powerups.filter((p) => p.alive);
}

export function applyPowerup(world, hero, kind) {
  world.score += 150;
  const event = { kind: 'powerupPickup', x: hero.x, z: hero.z, powerKind: kind, tankId: hero.id };
  world.events.push(event);

  if (kind === 'star') {
    event.capped = hero.stars >= 3;
    hero.stars = Math.min(3, hero.stars + 1);
    const stats = effectiveWeaponStats(hero);
    // Use the actual cannon and overclock state, not a nominal percentage.
    event.stars = hero.stars;
    event.twinShot = stats.twinShot;
    event.perShell = shellDamage(stats);
    event.reload = Number(stats.reload.toFixed(2));
    event.steel = stats.armorBreak >= 2;
    event.charge = Math.min(25, Math.max(0, 100 - hero.overdrive));
    hero.overdrive = clamp(hero.overdrive + 25, 0, 100);
  } else if (kind === 'aegis') {
    hero.shieldTimer = Math.max(hero.shieldTimer, POWERUPS.aegis.duration);
  } else if (kind === 'repair') {
    hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.65));
    hero.overdrive = clamp(hero.overdrive + 35, 0, 100);
    if (world.hq && world.hq.alive) {
      world.hq.hp = Math.min(world.hq.maxHp, world.hq.hp + 90);
    }
  } else if (kind === 'chrono') {
    world.chronoTimer = Math.max(world.chronoTimer, POWERUPS.chrono.duration);
  } else if (kind === 'fortify') {
    if (world.hq && world.hq.alive) {
      world.hq.fortifyTimer = POWERUPS.fortify.duration;
      world.hq.hp = Math.min(world.hq.maxHp, world.hq.hp + 80);
      setHqFortified(world.grid, true);
    } else {
      hero.shieldTimer = Math.max(hero.shieldTimer, 7.0);
    }
  } else if (kind === 'nuke') {
    world.events.push({ kind: 'shockwave', x: hero.x, z: hero.z, strength: 1.0, radius: 22 });
    const enemies = world.tanks.filter((t) => t.alive && t.team !== hero.team);
    for (const e of enemies) {
      applyDamageToTank(world, e, e.isBoss ? 190 : 999, hero, { x: e.x, z: e.z, nuke: true });
    }
  }
}

function evaluateMatchOutcome(world) {
  if (world.mode === 'trial') {
    const remainingBarrels = world.barrels.filter((b) => b.alive).length;
    if (remainingBarrels === 0) {
      world.outcome = 'victory';
      world.winnerSlot = 'p1';
      world.events.push({ kind: 'stageClear' });
    } else if (world.ammoLeft <= 0 && world.shells.length === 0 && world.firePools.length === 0) {
      world.outcome = 'defeat';
      world.events.push({ kind: 'gameOver', reason: 'ammo' });
    }
    return;
  }

  if (world.mode === 'versus') {
    const p1Alive = world.hero?.alive;
    const p2Alive = world.player2?.alive;
    if (!p2Alive && p1Alive) {
      world.outcome = 'victory';
      world.winnerSlot = 'p1';
      world.events.push({ kind: 'stageClear', winner: 'p1' });
    } else if (!p1Alive) {
      world.outcome = 'defeat';
      world.winnerSlot = 'p2';
      world.events.push({ kind: 'gameOver', winner: 'p2' });
    }
    return;
  }

  // HQ destroyed => instant defeat!
  if (world.hq && !world.hq.alive) {
    world.outcome = 'defeat';
    world.events.push({ kind: 'gameOver', reason: 'hq' });
    return;
  }

  const anyAllyAlive = world.tanks.some((t) => t.alive && t.team === 'ally');
  if (!anyAllyAlive) {
    world.outcome = 'defeat';
    world.events.push({ kind: 'gameOver', reason: 'wiped' });
    return;
  }

  if (world.mode !== 'endless') {
    const anyEnemyAlive = world.tanks.some((t) => t.alive && t.team === 'enemy');
    if (!anyEnemyAlive && world.spawnQueue.length === 0) {
      world.outcome = 'victory';
      world.winnerSlot = 'p1';
      world.events.push({ kind: 'stageClear' });
    }
  }
}

export { predictAimPath, computeStateChecksum };
