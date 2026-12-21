// 《天穹轰炸：奥术铁砧》完整确定性对局状态机（Match Session）：
// 管理 CT 延迟回合队列、体力消耗、坡度仰角扇区、上回合力度记忆游标、五大游戏模式胜负星级评定，
// 并通过 applyTurnCommand 与 createCommandBridge 完整保留帧同步联机扩展能力。

import {
  ARENA_THEMES,
  CAMPAIGN_STAGES,
  TRICK_TRIALS,
  buildArenaTerrain
} from './arenas.mjs';
import {
  FIXED_DT,
  computeLaunchVelocity,
  muzzleOriginForActor,
  simulatePreviewTrajectory,
  spawnProjectileFromSpec,
  stepActorsPhysics,
  stepProjectiles
} from './ballistics.mjs';
import {
  HEROES,
  MAX_STAMINA,
  MECHA_DRAKE_BOSS,
  TACTICAL_MODS
} from './heroes.mjs';
import {
  COMMAND_TYPES,
  computeMatchChecksum,
  createCommandBridge,
  createTurnCommand,
  validateTurnCommand
} from './protocol.mjs';
import { createRng } from './rng.mjs';
import { buildBossTurnVolleys, planAiTurnCommands } from './tactical-ai.mjs';
import {
  computeTerrainDigest,
  coolCraters,
  findSurfaceY,
  isSolidAt,
  sampleNormal
} from './terrain-sdf.mjs';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makeActor({
  id,
  heroId,
  team,
  controller, // 'human' | 'hotseat' | 'ai' | 'remote'
  aiDifficulty = 'veteran',
  x,
  terrain,
  facing,
  hpScale = 1.0,
  shield = false,
  initialCt = 0
}) {
  const hero = HEROES[heroId] ?? HEROES.buck;
  const surfaceY = findSurfaceY(terrain, x, terrain.maxY - 0.5) ?? 2.0;
  const maxHp = Math.round(hero.maxHp * hpScale);
  return {
    id,
    heroId: hero.id,
    team,
    controller,
    aiDifficulty,
    alive: true,
    x,
    y: surfaceY + 0.04,
    vx: 0,
    vy: 0,
    radius: 0.85,
    grounded: true,
    facing,
    aimAngle: hero.defaultAngle,
    lastAngle: hero.defaultAngle,
    lastPower: null, // 《弹弹堂》经典上回合力度记忆游标
    hp: maxHp,
    maxHp,
    armor: hero.armor,
    rage: 25,
    relayFrom: null,
    stamina: MAX_STAMINA,
    maxStamina: MAX_STAMINA,
    ct: initialCt,
    activeMods: [],
    shieldTurns: shield ? 1 : 0,
    chilledTurns: 0,
    frozenTurns: 0,
    cooldowns: { shield: 0, heal: 0 }
  };
}

function makeBoss(terrain) {
  const def = MECHA_DRAKE_BOSS;
  const parts = {};
  for (const [k, p] of Object.entries(def.parts)) {
    parts[k] = {
      hp: p.maxHp ?? def.maxHp,
      maxHp: p.maxHp ?? def.maxHp,
      broken: false
    };
  }
  const sy = findSurfaceY(terrain, def.anchorX, 6.0) ?? def.anchorY;
  return {
    id: def.id,
    isBoss: true,
    team: 1,
    controller: 'boss_ai',
    alive: true,
    x: def.anchorX,
    y: sy,
    hp: def.maxHp,
    maxHp: def.maxHp,
    armor: def.armor,
    ct: 65,
    coreExposed: false,
    enraged: false,
    intent: 'mortar',
    targetZone: 'low',
    staggerAccum: 0,
    turnCounter: 0,
    parts
  };
}

/**
 * 创建一局完整战斗，支持五大模式：
 * - mode: 'campaign' (stageId: 'stage-1'..'stage-6')
 * - mode: 'boss' (独立直达熔炉机械巨龙突袭)
 * - mode: 'skirmish' (1v1 / 2v2 高智商 AI 自由对抗)
 * - mode: 'hotseat' (同屏双人热座对战)
 * - mode: 'range' (trialId: 'trial-high-arc' 等神射特训靶场)
 */
export function createMatch(options = {}) {
  const seed = Number(options.seed ?? 101);
  const rng = createRng(seed);
  const mode = options.mode ?? 'campaign';
  let arenaId = options.arenaId ?? 'skyship_dock';
  let aiDifficulty = options.aiDifficulty ?? 'veteran';
  let windScale = 1.0;
  let fixedWind = null;
  let shotLimit = null;
  let stageMeta = null;
  let trialMeta = null;

  if (mode === 'campaign') {
    stageMeta = CAMPAIGN_STAGES.find((s) => s.id === options.stageId) ?? CAMPAIGN_STAGES[0];
    arenaId = stageMeta.arenaId;
    aiDifficulty = stageMeta.aiDifficulty;
    windScale = stageMeta.windScale ?? 1.0;
  } else if (mode === 'boss') {
    stageMeta = CAMPAIGN_STAGES[5];
    arenaId = 'drake_citadel';
    aiDifficulty = options.aiDifficulty ?? 'grandmaster';
    windScale = 0.95;
  } else if (mode === 'range') {
    trialMeta = TRICK_TRIALS.find((t) => t.id === options.trialId) ?? TRICK_TRIALS[0];
    arenaId = trialMeta.arenaId;
    fixedWind = trialMeta.fixedWind;
    shotLimit = trialMeta.shotLimit;
  }

  const built = buildArenaTerrain(arenaId);
  const { terrain, props, theme } = built;

  if (trialMeta) {
    props.length = 0;
    for (const target of trialMeta.targets) {
      const clone = { ...target };
      if (!clone.floating) {
        const sy = findSurfaceY(terrain, clone.x, clone.y + 4);
        if (sy !== null) clone.y = sy + clone.radius * 0.85;
      }
      props.push(clone);
    }
  }

  const actors = [];
  let boss = null;

  if (mode === 'range' && trialMeta) {
    const heroId = options.playerHeroes?.[0] ?? trialMeta.heroId;
    actors.push(
      makeActor({
        id: 'p1',
        heroId,
        team: 0,
        controller: 'human',
        x: trialMeta.spawnX,
        terrain,
        facing: 1,
        initialCt: 10
      })
    );
  } else if (mode === 'boss' || stageMeta?.isBossStage) {
    const heroes = options.playerHeroes?.length ? options.playerHeroes : ['buck', 'vex'];
    const spawns = [-11.4, -17.8];
    heroes.slice(0, 2).forEach((heroId, idx) => {
      actors.push(
        makeActor({
          id: `p${idx + 1}`,
          heroId,
          team: 0,
          controller: 'human',
          x: spawns[idx] ?? -12 - idx * 5,
          terrain,
          facing: 1,
          initialCt: 18 + idx * 24
        })
      );
    });
    boss = makeBoss(terrain);
  } else if (mode === 'campaign' && stageMeta) {
    const pHeroes = options.playerHeroes?.length ? options.playerHeroes : stageMeta.playerHeroes;
    pHeroes.forEach((heroId, idx) => {
      actors.push(
        makeActor({
          id: `p${idx + 1}`,
          heroId,
          team: 0,
          controller: 'human',
          x: stageMeta.playerSpawns[idx] ?? (-13.5 - idx * 4.5),
          terrain,
          facing: 1,
          initialCt: 15 + idx * 25
        })
      );
    });
    stageMeta.enemyTeam.forEach((enemy, idx) => {
      actors.push(
        makeActor({
          id: `e${idx + 1}`,
          heroId: enemy.heroId,
          team: 1,
          controller: 'ai',
          aiDifficulty,
          x: enemy.x,
          terrain,
          facing: -1,
          hpScale: enemy.hpScale ?? 1.0,
          shield: enemy.shield,
          initialCt: 32 + idx * 26
        })
      );
    });
  } else {
    // skirmish (1v1 / 2v2 AI) 或 hotseat (同屏双人热座)
    const teamSize = options.teamSize === 2 ? 2 : 1;
    const pHeroes = options.playerHeroes?.length ? options.playerHeroes : ['buck', 'vex'];
    const eHeroes = options.enemyHeroes?.length ? options.enemyHeroes : ['rex', 'fizz'];
    const leftSpawns = arenaId === 'tempest_crystals' ? [-14.0, -18.8] : [-12.6, -18.0];
    const rightSpawns = arenaId === 'tempest_crystals' ? [14.0, 18.8] : [12.6, 18.0];

    for (let i = 0; i < teamSize; i++) {
      actors.push(
        makeActor({
          id: `p${i + 1}`,
          heroId: pHeroes[i % pHeroes.length],
          team: 0,
          controller: 'human',
          x: leftSpawns[i],
          terrain,
          facing: 1,
          initialCt: 15 + i * 24
        })
      );
    }
    for (let i = 0; i < teamSize; i++) {
      actors.push(
        makeActor({
          id: `e${i + 1}`,
          heroId: eHeroes[i % eHeroes.length],
          team: 1,
          controller: mode === 'hotseat' ? 'hotseat' : (options.remoteTeam1 ? 'remote' : 'ai'),
          aiDifficulty,
          x: rightSpawns[i],
          terrain,
          facing: -1,
          initialCt: 28 + i * 24
        })
      );
    }
  }

  const initialWind = fixedWind !== null
    ? fixedWind
    : Math.round(rng.range(theme.windRange[0], theme.windRange[1]) * windScale * 10) / 10;

  const match = {
    id: options.matchId ?? `skyforge-${mode}-${seed}`,
    seed,
    rng,
    mode,
    arenaId,
    theme: ARENA_THEMES[arenaId] ?? ARENA_THEMES.skyship_dock,
    stageId: stageMeta?.id ?? null,
    trialId: trialMeta?.id ?? null,
    aiDifficulty,
    windScale,
    fixedWind,
    wind: initialWind,
    shotLimit,
    shotsFiredByPlayer: 0,
    terrain,
    props,
    actors,
    boss,
    projectiles: [],
    pendingVolleys: [],
    events: [],
    phase: 'aim', // 'aim' | 'firing' | 'settling' | 'ended'
    turnIndex: 0,
    activeUnitId: null,
    turnDelayAccum: 0,
    settleTimer: 0,
    accumulator: 0,
    elapsed: 0,
    nextEntityId: 1,
    commandSeq: 0,
    outcome: null, // 'victory' | 'defeat' | 'draw'
    winnerTeam: null,
    stars: 0,
    hotseatBannerPending: false,
    bridge: createCommandBridge({ transport: options.transport ?? null }),
    stats: {
      shotsFired: 0,
      shotsHit: 0,
      precisionHits: 0,
      highArcHits: 0,
      kegHits: 0,
      relayHits: 0,
      turretsBroken: 0,
      damageDealt: 0,
      kills: 0,
      pitfallKos: 0,
      targetsCleared: 0,
      turnsPlayed: 0
    }
  };

  advanceToNextTurn(match, true);
  return match;
}

// The cost of walking and instant support is already incurred. Only the
// ammunition still in the barrel is conditional on actually taking the shot.
export function turnDelay(match, action = COMMAND_TYPES.FIRE, heldMod = null) {
  const actor = getActiveActor(match);
  if (!actor) return 0;
  const base = HEROES[actor.heroId].baseDelay;
  const loaded = actor.activeMods.reduce((sum, id) => sum + TACTICAL_MODS[id].delay, 0);
  let spent = match.turnDelayAccum - loaded;
  let ammo = loaded;
  const mod = TACTICAL_MODS[heldMod];
  if (mod?.kind === 'support') spent += mod.delay;
  else if (mod) {
    if (actor.activeMods.includes(mod.id)) ammo -= mod.delay;
    else {
      ammo += mod.delay;
      for (const id of mod.exclusiveWith ?? []) {
        if (actor.activeMods.includes(id)) ammo -= TACTICAL_MODS[id].delay;
      }
    }
  }
  return action === COMMAND_TYPES.SKIP ? Math.round(base * 0.72) + spent : base + spent + ammo;
}

export function predictTurnOrder(match, count = 6, action = COMMAND_TYPES.FIRE, heldMod = null) {
  const pool = [];
  for (const a of match.actors) {
    if (a.alive) pool.push({ id: a.id, heroId: a.heroId, team: a.team, isBoss: false, ct: a.ct, baseDelay: HEROES[a.heroId]?.baseDelay ?? 100 });
  }
  if (match.boss && match.boss.alive) {
    pool.push({ id: match.boss.id, heroId: 'mecha_drake', team: 1, isBoss: true, ct: match.boss.ct, baseDelay: MECHA_DRAKE_BOSS.baseDelay });
  }
  if (!pool.length) return [];

  const order = [];
  if (match.activeUnitId) {
    const active = pool.find((u) => u.id === match.activeUnitId);
    if (active) order.push({ id: active.id, heroId: active.heroId, team: active.team, isBoss: active.isBoss, active: true });
  }

  const simPool = pool.map((u) => ({
    ...u,
    ct: match.phase === 'aim' && u.id === match.activeUnitId ? u.ct + turnDelay(match, action, heldMod) : u.ct
  }));

  while (order.length < count && simPool.length) {
    simPool.sort((a, b) => (a.ct - b.ct) || a.id.localeCompare(b.id));
    const next = simPool[0];
    const sub = next.ct;
    for (const u of simPool) u.ct -= sub;
    order.push({ id: next.id, heroId: next.heroId, team: next.team, isBoss: next.isBoss, active: false });
    next.ct += next.baseDelay;
  }
  return order;
}

export function getActiveActor(match) {
  if (!match.activeUnitId) return null;
  if (match.boss && match.boss.id === match.activeUnitId) return null;
  return match.actors.find((a) => a.id === match.activeUnitId && a.alive) ?? null;
}

/**
 * 计算角色受脚下地形法线倾斜影响后的真实允许世界仰角范围（原汁原味《弹弹堂》斜坡卡角度机制）。
 */
export function getActorAngleBounds(match, actor) {
  const hero = HEROES[actor.heroId] ?? HEROES.buck;
  const n = sampleNormal(match.terrain, actor.x, actor.y);
  // 地面切线沿朝向的坡度角（上坡抬高仰角扇区，下坡压低仰角扇区，限制在 ±22° 内防极端锁死）
  const tangentX = actor.facing >= 0 ? n.y : -n.y;
  const tangentY = actor.facing >= 0 ? -n.x : n.x;
  const slopeDeg = clamp((Math.atan2(tangentY, Math.max(0.25, Math.abs(tangentX))) * 180) / Math.PI, -22, 22);
  return {
    minAngle: clamp(Math.round(hero.minAngle + slopeDeg), -15, 75),
    maxAngle: clamp(Math.round(hero.maxAngle + slopeDeg), 25, 89),
    slopeDeg
  };
}

/**
 * 执行一条标准回合动作指令（玩家本地输入、AI 决策与未来远程帧同步均走此唯一入口）。
 */
export function applyTurnCommand(match, rawCommand) {
  if (match.phase !== 'aim') {
    return { ok: false, reason: 'not-in-aim-phase' };
  }
  const cmd = typeof rawCommand.v === 'number'
    ? rawCommand
    : createTurnCommand({
        matchId: match.id,
        seq: match.commandSeq,
        turnIndex: match.turnIndex,
        ...rawCommand
      });

  const valid = validateTurnCommand(cmd);
  if (!valid.ok) return valid;
  if (cmd.actorId !== match.activeUnitId) {
    return { ok: false, reason: 'not-active-actor' };
  }

  const actor = getActiveActor(match);
  if (!actor) return { ok: false, reason: 'actor-unavailable' };

  match.commandSeq = Math.max(match.commandSeq + 1, cmd.seq + 1);
  const hero = HEROES[actor.heroId] ?? HEROES.buck;

  if (cmd.type === COMMAND_TYPES.MOVE) {
    if (actor.frozenTurns > 0) return { ok: false, reason: 'actor-frozen' };
    const dir = cmd.payload.dir >= 0 ? 1 : -1;
    const maxDur = Math.min(cmd.payload.duration, 1.5);
    const chillScale = actor.chilledTurns > 0 ? 0.55 : 1.0;
    const cost = hero.moveStaminaPerSec * maxDur;
    if (actor.stamina <= 1) return { ok: false, reason: 'no-stamina' };
    const ratio = Math.min(1, actor.stamina / Math.max(1, cost));
    const actualDur = maxDur * ratio;

    actor.facing = dir;
    moveActorAlongTerrain(match.terrain, actor, dir, hero.moveSpeed * chillScale * actualDur);
    actor.stamina = Math.max(0, actor.stamina - cost * ratio);
    match.turnDelayAccum += Math.round(actualDur * 14);

    const bounds = getActorAngleBounds(match, actor);
    actor.aimAngle = clamp(actor.aimAngle, bounds.minAngle, bounds.maxAngle);
  } else if (cmd.type === COMMAND_TYPES.AIM) {
    if (cmd.payload.facing === 1 || cmd.payload.facing === -1) {
      actor.facing = cmd.payload.facing;
    }
    const bounds = getActorAngleBounds(match, actor);
    actor.aimAngle = clamp(cmd.payload.angle, bounds.minAngle, bounds.maxAngle);
  } else if (cmd.type === COMMAND_TYPES.TOGGLE_MOD) {
    const mod = TACTICAL_MODS[cmd.payload.modId];
    if (!mod || mod.kind !== 'toggle') return { ok: false, reason: 'invalid-toggle-mod' };

    const idx = actor.activeMods.indexOf(mod.id);
    if (idx >= 0) {
      actor.activeMods.splice(idx, 1);
      actor.stamina = Math.min(actor.maxStamina, actor.stamina + mod.stamina);
      match.turnDelayAccum = Math.max(0, match.turnDelayAccum - mod.delay);
    } else {
      if (mod.rageCost && actor.rage < mod.rageCost) {
        return { ok: false, reason: 'insufficient-rage' };
      }
      // 先退还互斥道具的体力与延迟
      let refundStamina = 0;
      let refundDelay = 0;
      for (const ex of mod.exclusiveWith ?? []) {
        if (actor.activeMods.includes(ex)) {
          refundStamina += TACTICAL_MODS[ex].stamina;
          refundDelay += TACTICAL_MODS[ex].delay;
        }
      }
      if (actor.stamina + refundStamina < mod.stamina) {
        return { ok: false, reason: 'insufficient-stamina' };
      }
      actor.activeMods = actor.activeMods.filter((id) => !(mod.exclusiveWith ?? []).includes(id));
      actor.stamina = actor.stamina + refundStamina - mod.stamina;
      match.turnDelayAccum = Math.max(0, match.turnDelayAccum - refundDelay) + mod.delay;
      actor.activeMods.push(mod.id);
    }
  } else if (cmd.type === COMMAND_TYPES.USE_SUPPORT) {
    const mod = TACTICAL_MODS[cmd.payload.modId];
    if (!mod || mod.kind !== 'support') return { ok: false, reason: 'invalid-support-mod' };
    if ((actor.cooldowns[mod.id] ?? 0) > 0) return { ok: false, reason: 'on-cooldown' };
    if (mod.id === 'heal' && actor.hp >= actor.maxHp) return { ok: false, reason: 'full-health' };
    if (actor.stamina < mod.stamina) return { ok: false, reason: 'insufficient-stamina' };

    actor.stamina -= mod.stamina;
    match.turnDelayAccum += mod.delay;
    actor.cooldowns[mod.id] = mod.cooldown ?? 2;

    if (mod.id === 'shield') {
      actor.shieldTurns = 1;
      match.events.push({ kind: 'support_used', actorId: actor.id, modId: 'shield', x: actor.x, y: actor.y + 1 });
    } else if (mod.id === 'heal') {
      const before = actor.hp;
      actor.hp = Math.min(actor.maxHp, actor.hp + mod.healAmount);
      match.events.push({
        kind: 'support_used',
        actorId: actor.id,
        modId: 'heal',
        amount: actor.hp - before,
        x: actor.x,
        y: actor.y + 1
      });
    }
  } else if (cmd.type === COMMAND_TYPES.FIRE) {
    actor.facing = cmd.payload.facing >= 0 ? 1 : -1;
    const bounds = getActorAngleBounds(match, actor);
    const angle = clamp(cmd.payload.angle, bounds.minAngle, bounds.maxAngle);
    const power = clamp(cmd.payload.power, 1, 100);
    actor.aimAngle = angle;
    actor.lastAngle = angle;
    actor.lastPower = power;

    const delay = turnDelay(match);
    launchActorVolley(match, actor, angle, power);
    actor.ct += delay;
    match.phase = 'firing';
    match.settleTimer = 0.35;
  } else if (cmd.type === COMMAND_TYPES.SKIP) {
    const delay = turnDelay(match, COMMAND_TYPES.SKIP);
    match.turnDelayAccum = delay - Math.round(hero.baseDelay * 0.72);
    actor.activeMods = [];
    actor.ct += delay;
    match.phase = 'settling';
    match.settleTimer = 0.15;
  }

  const checksum = computeMatchChecksum(exportMatchSnapshot(match));
  match.bridge.recordOutgoing(cmd, checksum);
  return { ok: true, checksum };
}

function moveActorAlongTerrain(terrain, actor, dir, distance) {
  const stepSize = 0.12;
  const steps = Math.max(1, Math.ceil(distance / stepSize));
  const dx = (distance / steps) * dir;

  for (let i = 0; i < steps; i++) {
    const nx = clamp(actor.x + dx, terrain.minX + 1.0, terrain.maxX - 1.0);
    // 允许爬上最多 0.55m 的台阶/斜坡
    let climbed = false;
    for (let lift = -0.35; lift <= 0.55; lift += 0.1) {
      const testY = actor.y + lift;
      if (!isSolidAt(terrain, nx, testY + 0.25) && !isSolidAt(terrain, nx, testY + 1.1)) {
        const foot = findSurfaceY(terrain, nx, testY + 0.35);
        if (foot !== null && Math.abs(foot - actor.y) <= 0.65) {
          actor.x = nx;
          actor.y = foot + 0.04;
          climbed = true;
          break;
        }
      }
    }
    if (!climbed) {
      // 走到悬崖边踏空则启动重力滑落
      if (!isSolidAt(terrain, nx, actor.y + 0.2)) {
        actor.x = nx;
        actor.grounded = false;
      }
      break;
    }
  }
}

function launchActorVolley(match, actor, angleDeg, power) {
  const hero = HEROES[actor.heroId] ?? HEROES.buck;
  const mods = new Set(actor.activeMods);
  actor.activeMods = [];

  const isBlink = mods.has('blink');
  const isPow = !isBlink && mods.has('pow') && actor.rage >= 100;
  const relay = isPow && Boolean(actor.relayFrom);
  if (isPow) {
    actor.rage = 0;
    actor.relayFrom = null;
  }

  const waves = isBlink ? 1 : mods.has('plus2') ? 3 : mods.has('plus1') ? 2 : 1;
  const isTrident = !isBlink && mods.has('trident');
  const isOvercharge = !isBlink && mods.has('overcharge');

  const spread = isTrident
    ? TACTICAL_MODS.trident.spreadAngles
    : (isPow && hero.powId === 'zero_blizzard' ? [-4.2, 0, 4.2] : [0]);

  let damage = hero.baseDamage;
  let blastRadius = hero.blastRadius;
  let craterRadius = hero.craterRadius;

  if (isTrident) {
    damage *= TACTICAL_MODS.trident.damageScale;
    craterRadius *= TACTICAL_MODS.trident.craterScale;
  }
  if (isPow && hero.powId === 'zero_blizzard') {
    damage *= 0.64; // 3 枚冰暴总伤 ~1.92x
  }
  if (isOvercharge) {
    damage *= TACTICAL_MODS.overcharge.damageScale;
    blastRadius *= TACTICAL_MODS.overcharge.blastScale;
  }

  const element = isBlink
    ? 'blink'
    : actor.heroId === 'vex'
      ? 'plasma'
      : actor.heroId === 'fizz'
        ? 'cryo'
        : actor.heroId === 'rex'
          ? 'singularity'
          : 'fire';

  const origin = muzzleOriginForActor(actor);
  if (actor.team === 0) {
    match.shotsFiredByPlayer++;
    match.stats.shotsFired++;
  }

  for (let w = 0; w < waves; w++) {
    const waveDelay = w * 0.24;
    // Trident salvos walk across the ground. The first fan is the aimed
    // shot, then shorter and longer fans cover both sides of that crater.
    const sweep = isTrident && w > 0;
    const velocityScale = !sweep ? 1 : w === 1 ? 0.88 : 1.12;
    for (let s = 0; s < spread.length; s++) {
      const subAngle = clamp(angleDeg + spread[s], -25, 89);
      const { vx, vy } = computeLaunchVelocity({
        heroId: actor.heroId,
        angleDeg: subAngle,
        power,
        facing: actor.facing
      });
      const spec = {
        ownerId: actor.id,
        ownerTeam: actor.team,
        heroId: actor.heroId,
        x: origin.x,
        y: origin.y,
        vx: vx * velocityScale,
        vy: vy * velocityScale,
        relay: relay && w === 0,
        precision: !isBlink && !isPow && waves === 1 && !isTrident,
        angleDeg: subAngle,
        windFactor: isBlink ? hero.windFactor * 0.6 : hero.windFactor,
        damage: sweep ? damage * 0.6 : damage,
        blastRadius,
        craterRadius,
        craterAspectY: hero.craterAspectY,
        // A fan splits the shell's impulse. Repeated grazing hits can
        // strip a ledge, but do not stack nine full cannon shoves.
        knockback: hero.knockback * (isTrident && waves > 1 ? 0.38 : 1),
        critChance: hero.critChance,
        critMultiplier: hero.critMultiplier,
        airtimeScaleMax: hero.airtimeScaleMax ?? 0,
        chillsOnHit: Boolean(hero.chillsOnHit),
        isBlink,
        isTrident,
        powId: isPow && w === 0 ? hero.powId : null,
        element
      };
      if (waveDelay <= 0) {
        spawnProjectileFromSpec(match, spec);
      } else {
        match.pendingVolleys.push({ delayLeft: waveDelay, spec });
      }
    }
  }
}

function advanceToNextTurn(match, initial = false) {
  if (checkMatchEnd(match)) return;

  const candidates = [];
  for (const a of match.actors) {
    if (a.alive) candidates.push(a);
  }
  if (match.boss && match.boss.alive) {
    candidates.push(match.boss);
  }
  if (!candidates.length) return;

  candidates.sort((a, b) => (a.ct - b.ct) || a.id.localeCompare(b.id));
  const next = candidates[0];
  const shift = next.ct;
  for (const c of candidates) c.ct = Math.max(0, c.ct - shift);

  const prevActor = match.actors.find((a) => a.id === match.activeUnitId);
  match.activeUnitId = next.id;
  match.turnDelayAccum = 0;

  if (!initial) {
    match.turnIndex++;
    match.stats.turnsPlayed++;
    // 回合切换时风向动态微变（靶场固定风力除外）
    if (match.fixedWind === null) {
      const drift = match.rng.range(-1.6, 1.6) * match.windScale;
      const [lo, hi] = match.theme.windRange;
      match.wind = Math.round(clamp(match.wind * 0.68 + drift, lo, hi) * 10) / 10;
    }
    coolCraters(match.terrain, 1.6);
  }

  if (next.isBoss) {
    // Boss 回合：直接发射巨龙多阶段弹幕
    const volleys = buildBossTurnVolleys(match);
    next.ct += MECHA_DRAKE_BOSS.baseDelay;
    match.events.push({ kind: 'turn_started', actorId: next.id, isBoss: true, turnIndex: match.turnIndex, wind: match.wind });
    if (volleys.length) {
      for (const v of volleys) {
        if (v.delay <= 0) spawnProjectileFromSpec(match, v.spec);
        else match.pendingVolleys.push({ delayLeft: v.delay, spec: v.spec });
      }
      match.phase = 'firing';
      match.settleTimer = 0.45;
    } else {
      match.phase = 'settling';
      match.settleTimer = 0.35;
    }
    return;
  }

  // 普通英雄回合开始：恢复满体力、递减冷却与状态回合
  next.stamina = next.maxStamina;
  next.activeMods = [];
  if (next.shieldTurns > 0) next.shieldTurns--;

  for (const k of Object.keys(next.cooldowns)) {
    if (next.cooldowns[k] > 0) next.cooldowns[k]--;
  }

  const bounds = getActorAngleBounds(match, next);
  next.aimAngle = clamp(next.aimAngle, bounds.minAngle, bounds.maxAngle);

  if (match.mode === 'hotseat' && !initial && prevActor && prevActor.team !== next.team) {
    match.hotseatBannerPending = true;
  }

  match.phase = 'aim';
  match.events.push({
    kind: 'turn_started',
    actorId: next.id,
    isBoss: false,
    team: next.team,
    controller: next.controller,
    turnIndex: match.turnIndex,
    wind: match.wind
  });
}

function checkMatchEnd(match) {
  if (match.phase === 'ended') return true;

  if (match.mode === 'range') {
    const remainingTargets = match.props.filter((p) => p.kind === 'target' && p.alive).length;
    const playerAlive = match.actors.some((a) => a.team === 0 && a.alive);
    if (!playerAlive) {
      finishMatch(match, 'defeat', 1, 0);
      return true;
    }
    if (remainingTargets === 0) {
      const spare = Math.max(0, (match.shotLimit ?? 4) - match.shotsFiredByPlayer);
      const stars = spare >= 2 ? 3 : spare >= 1 ? 2 : 1;
      finishMatch(match, 'victory', 0, stars);
      return true;
    }
    if (match.shotLimit !== null && match.shotsFiredByPlayer >= match.shotLimit) {
      finishMatch(match, 'defeat', 1, 0);
      return true;
    }
    return false;
  }

  const team0Alive = match.actors.filter((a) => a.team === 0 && a.alive);
  const team1Alive = match.actors.filter((a) => a.team === 1 && a.alive);
  const bossAlive = Boolean(match.boss && match.boss.alive);
  const enemyAliveCount = team1Alive.length + (bossAlive ? 1 : 0);

  if (team0Alive.length === 0 && enemyAliveCount === 0) {
    finishMatch(match, 'draw', null, 1);
    return true;
  }
  if (enemyAliveCount === 0) {
    const totalTeam0 = match.actors.filter((a) => a.team === 0).length;
    const avgHp = team0Alive.reduce((s, a) => s + a.hp / a.maxHp, 0) / Math.max(1, totalTeam0);
    const stars = team0Alive.length === totalTeam0 && avgHp >= 0.55 ? 3 : team0Alive.length >= 1 && avgHp >= 0.25 ? 2 : 1;
    finishMatch(match, 'victory', 0, stars);
    return true;
  }
  if (team0Alive.length === 0) {
    finishMatch(match, 'defeat', 1, 0);
    return true;
  }
  return false;
}

function finishMatch(match, outcome, winnerTeam, stars) {
  match.phase = 'ended';
  match.outcome = outcome;
  match.winnerTeam = winnerTeam;
  match.stars = stars;
  match.events.push({ kind: 'match_ended', outcome, winnerTeam, stars });
}

/**
 * 推进确定性战斗时钟（表现层每帧传入 deltaSeconds；单元测试可循环快进）。
 */
export function stepMatch(match, deltaSeconds) {
  if (match.phase === 'ended') return;
  const clamped = Math.min(Math.max(0, deltaSeconds), 0.1);
  match.accumulator += clamped;

  while (match.accumulator >= FIXED_DT) {
    match.accumulator -= FIXED_DT;
    match.elapsed += FIXED_DT;

    stepProjectiles(match);
    const actorsMoving = stepActorsPhysics(match);

    if (match.phase === 'firing') {
      if (match.projectiles.length === 0 && match.pendingVolleys.length === 0) {
        match.phase = 'settling';
        match.settleTimer = Math.max(match.settleTimer, 0.28);
      }
    } else if (match.phase === 'settling') {
      if (!actorsMoving) {
        match.settleTimer -= FIXED_DT;
      }
      if (match.settleTimer <= 0 && !actorsMoving) {
        // 冻结回合在自己回合结束时解除
        const prev = getActiveActor(match);
        if (prev && prev.frozenTurns > 0) prev.frozenTurns--;
        if (prev && prev.chilledTurns > 0) prev.chilledTurns--;
        advanceToNextTurn(match, false);
      }
    } else if (match.phase === 'aim') {
      // A gunner can walk off the edge while aiming. A surviving partner
      // still gets a turn, even though nobody can fire the missing gun.
      if (!checkMatchEnd(match) && !getActiveActor(match)) {
        match.phase = 'settling';
        match.settleTimer = 0.28;
      }
    }

    if (match.phase === 'ended') break;
  }
}

/**
 * 如果当前轮到 AI 控制的英雄，执行其高智商弹道推演并提交标准指令序列。
 */
export function executeActiveAiTurn(match) {
  if (match.phase !== 'aim') return false;
  const actor = getActiveActor(match);
  if (!actor || actor.controller !== 'ai') return false;
  const cmds = planAiTurnCommands(match, actor);
  for (const cmd of cmds) {
    applyTurnCommand(match, cmd);
    if (match.phase !== 'aim') break;
  }
  return true;
}

/**
 * 获取当前瞄准英雄的前段渐隐拉弓弹道预览点集（短程 0.85s 清晰、远端保留算风高抛悬念）。
 */
export function getAimPreviewPoints(match, { angleDeg, power, facing } = {}) {
  const actor = getActiveActor(match);
  if (!actor) return [];
  const f = facing ?? actor.facing;
  const a = angleDeg ?? actor.aimAngle;
  const p = power ?? (actor.lastPower ?? 62);
  const origin = {
    x: actor.x + (f >= 0 ? 0.65 : -0.65),
    y: actor.y + 1.05
  };
  const sim = simulatePreviewTrajectory({
    terrain: match.terrain,
    heroId: actor.heroId,
    originX: origin.x,
    originY: origin.y,
    angleDeg: a,
    power: p,
    facing: f,
    wind: match.wind,
    blink: actor.activeMods.includes('blink'),
    maxTime: 0.92,
    sampleEvery: 3,
    actors: match.actors,
    shooterId: actor.id,
    boss: match.boss,
    props: match.props
  });
  return sim.points;
}

export function exportMatchSnapshot(match) {
  return {
    id: match.id,
    mode: match.mode,
    arenaId: match.arenaId,
    phase: match.phase,
    turnIndex: match.turnIndex,
    activeUnitId: match.activeUnitId,
    wind: match.wind,
    rngState: match.rng.getState(),
    terrainDigest: computeTerrainDigest(match.terrain),
    actors: match.actors.map((a) => ({
      id: a.id,
      heroId: a.heroId,
      team: a.team,
      alive: a.alive,
      x: a.x,
      y: a.y,
      hp: a.hp,
      maxHp: a.maxHp,
      rage: a.rage,
      relayFrom: a.relayFrom ?? null,
      stamina: a.stamina,
      ct: a.ct,
      facing: a.facing,
      aimAngle: a.aimAngle,
      activeMods: a.activeMods.slice()
    })),
    bossParts: match.boss
      ? Object.fromEntries(
          Object.entries(match.boss.parts).map(([k, v]) => [k, { hp: v.hp, broken: v.broken }])
        )
      : null,
    bossHp: match.boss ? match.boss.hp : null
  };
}
