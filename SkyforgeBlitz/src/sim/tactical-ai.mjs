// 高智商战术弹道 AI（新兵 / 精英 / 宗师三档）与熔炉机械巨龙 Boss 多阶段战斗决策器：
// 内置逆向风偏积分弹道求解器，能够：
// 1) 同时评估平射与 65°~82° 高抛越障弹道（触发雷克斯滞空加成、跨越水晶石拱桥）；
// 2) 检测自身是否身陷深坑悬崖，主动发射「跃迁飞梭（纸飞机）」跳上安全高台；
// 3) 检测敌方脚下岩层厚度，对薄崖边缘目标开启「三叉戟 + 连发」实施挖坑秒埋（Pitfall K.O.）；
// 4) 集火残血/高威胁目标并在满怒气时释放英雄专属 POW 必杀。

import { HEROES, TACTICAL_MODS } from './heroes.mjs';
import { COMMAND_TYPES, createTurnCommand } from './protocol.mjs';
import { muzzleOriginForActor, simulatePreviewTrajectory } from './ballistics.mjs';
import { findSurfaceY, measureFootingThickness } from './terrain-sdf.mjs';

const DIFFICULTY_PROFILE = Object.freeze({
  rookie: {
    angleStep: 5,
    powerStep: 6,
    angleJitter: 3.8,
    powerJitter: 6.5,
    useSmartMods: false,
    useBlinkEscape: false,
    usePitfallTactic: false
  },
  veteran: {
    angleStep: 3,
    powerStep: 4,
    angleJitter: 1.35,
    powerJitter: 2.4,
    useSmartMods: true,
    useBlinkEscape: true,
    usePitfallTactic: true
  },
  grandmaster: {
    angleStep: 2,
    powerStep: 2.5,
    angleJitter: 0.4,
    powerJitter: 0.85,
    useSmartMods: true,
    useBlinkEscape: true,
    usePitfallTactic: true
  }
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * 为当前行动的 AI 英雄规划完整的一套确定性 TurnCommand 列表。
 */
export function planAiTurnCommands(match, actor) {
  const difficulty = actor.aiDifficulty ?? match.aiDifficulty ?? 'veteran';
  const profile = DIFFICULTY_PROFILE[difficulty] ?? DIFFICULTY_PROFILE.veteran;
  const hero = HEROES[actor.heroId] ?? HEROES.buck;
  const commands = [];
  let seq = match.commandSeq;
  let staminaLeft = actor.stamina;

  const pushCmd = (type, payload) => {
    const cmd = createTurnCommand({
      matchId: match.id,
      seq: seq++,
      turnIndex: match.turnIndex,
      actorId: actor.id,
      type,
      payload
    });
    commands.push(cmd);
  };

  const enemies = match.actors.filter((a) => a.alive && a.team !== actor.team);
  if (!enemies.length) {
    pushCmd(COMMAND_TYPES.SKIP, {});
    return commands;
  }

  // 1) 残血自保：优先判断急救包或相位护盾
  if (profile.useSmartMods) {
    const hpRatio = actor.hp / actor.maxHp;
    if (hpRatio < 0.42 && (actor.cooldowns.heal ?? 0) <= 0 && staminaLeft >= TACTICAL_MODS.heal.stamina + 40) {
      pushCmd(COMMAND_TYPES.USE_SUPPORT, { modId: 'heal' });
      staminaLeft -= TACTICAL_MODS.heal.stamina;
    } else if (hpRatio < 0.6 && (actor.cooldowns.shield ?? 0) <= 0 && staminaLeft >= TACTICAL_MODS.shield.stamina + 60) {
      pushCmd(COMMAND_TYPES.USE_SUPPORT, { modId: 'shield' });
      staminaLeft -= TACTICAL_MODS.shield.stamina;
    }
  }

  // 2) 绝境脱困检测：若脚下紧贴死亡线或深陷弹坑两侧皆撞墙，使用「跃迁飞梭」跳上高台
  const nearAbyss = actor.y < match.terrain.killY + 3.1;
  if (profile.useBlinkEscape && nearAbyss && staminaLeft >= TACTICAL_MODS.blink.stamina) {
    const escape = solveBlinkPerch(match, actor, hero);
    if (escape) {
      pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'blink' });
      pushCmd(COMMAND_TYPES.FIRE, {
        angle: escape.angle,
        power: escape.power,
        facing: escape.facing
      });
      return commands;
    }
  }

  // 3) 多目标逆向弹道搜索：同时搜索低伸直击与高抛绕障弹道
  let bestSolution = null;
  const origin = muzzleOriginForActor(actor);

  for (const target of enemies) {
    const targetFootThickness = measureFootingThickness(match.terrain, target.x, target.y);
    const pitfallVulnerable = targetFootThickness > 0 && targetFootThickness < 3.6;
    const lowHpBonus = (1 - target.hp / target.maxHp) * 28;
    const preferredFacing = target.x >= actor.x ? 1 : -1;

    // 测试正向（以及大顺风反抛时的反向）
    for (const facing of [preferredFacing]) {
      const originForFacing = {
        x: actor.x + (facing >= 0 ? 0.65 : -0.65),
        y: origin.y
      };
      for (let angle = Math.max(12, hero.minAngle); angle <= hero.maxAngle; angle += profile.angleStep) {
        for (let power = 18; power <= 98; power += profile.powerStep) {
          const sim = simulatePreviewTrajectory({
            terrain: match.terrain,
            heroId: actor.heroId,
            originX: originForFacing.x,
            originY: originForFacing.y,
            angleDeg: angle,
            power,
            facing,
            wind: match.wind,
            maxTime: 5.2,
            sampleEvery: 12,
            actors: match.actors,
            shooterId: actor.id,
            props: match.props
          });

          if (sim.hitKind === 'out' || sim.hitKind === 'timeout') continue;
          const selfDist = Math.hypot(sim.hitX - actor.x, sim.hitY - actor.y);
          if (selfDist < hero.blastRadius + 1.1) continue; // 严禁贴脸炸自己

          const distToTarget = Math.hypot(sim.hitX - target.x, sim.hitY - (target.y + 0.85));
          if (distToTarget > hero.blastRadius + 1.6) continue;

          // 评分函数：命中精度 + 残血收割 + 雷克斯高抛加成 + 薄崖挖坑价值 + 引爆敌旁火药桶
          let score = 120 - distToTarget * 34 + lowHpBonus;
          if (sim.hitTargetId === target.id) score += 25;
          if (actor.heroId === 'rex' && angle >= 60) score += Math.min(24, sim.flightTime * 8);
          if (pitfallVulnerable) score += 18;

          for (const prop of match.props) {
            if (prop.alive && prop.kind !== 'target') {
              const barrelToEnemy = Math.hypot(prop.x - target.x, prop.y - target.y);
              const shotToBarrel = Math.hypot(sim.hitX - prop.x, sim.hitY - prop.y);
              if (barrelToEnemy < 3.8 && shotToBarrel < 2.2) score += 26;
            }
          }

          if (!bestSolution || score > bestSolution.score) {
            bestSolution = {
              target,
              facing,
              angle,
              power,
              score,
              distToTarget,
              pitfallVulnerable
            };
          }
        }
      }
    }
  }

  // 若当前位置完全被深坑岩壁挡死，先尝试小幅爬坡走位或跃迁飞梭换位
  if (!bestSolution && actor.frozenTurns <= 0 && staminaLeft >= 50) {
    if (profile.useBlinkEscape && staminaLeft >= TACTICAL_MODS.blink.stamina) {
      const escape = solveBlinkPerch(match, actor, hero);
      if (escape) {
        pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'blink' });
        pushCmd(COMMAND_TYPES.FIRE, { angle: escape.angle, power: escape.power, facing: escape.facing });
        return commands;
      }
    }
    const primary = enemies[0];
    const dir = primary.x >= actor.x ? 1 : -1;
    pushCmd(COMMAND_TYPES.MOVE, { dir, duration: 0.45 });
    staminaLeft -= hero.moveStaminaPerSec * 0.45;
  }

  const fallbackTarget = enemies[0];
  const facing = bestSolution ? bestSolution.facing : (fallbackTarget.x >= actor.x ? 1 : -1);
  const rawAngle = bestSolution ? bestSolution.angle : clamp(52, hero.minAngle, hero.maxAngle);
  const rawPower = bestSolution
    ? bestSolution.power
    : clamp(Math.abs(fallbackTarget.x - actor.x) * 2.4, 30, 88);

  // 4) 战术增幅组合决策（POW / 三叉戟挖坑 / 连发 +1/+2 / 过载）
  if (actor.rage >= 100 && staminaLeft >= TACTICAL_MODS.pow.stamina) {
    pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'pow' });
    staminaLeft -= TACTICAL_MODS.pow.stamina;
  } else if (profile.useSmartMods && bestSolution && bestSolution.distToTarget < 2.2) {
    if (
      profile.usePitfallTactic &&
      (bestSolution.pitfallVulnerable || Math.abs(bestSolution.target.x - actor.x) < 7.5) &&
      staminaLeft >= TACTICAL_MODS.trident.stamina
    ) {
      pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'trident' });
      staminaLeft -= TACTICAL_MODS.trident.stamina;
    }
    if (staminaLeft >= TACTICAL_MODS.plus2.stamina && difficulty === 'grandmaster' && bestSolution.target.hp > 420) {
      pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'plus2' });
      staminaLeft -= TACTICAL_MODS.plus2.stamina;
    } else if (staminaLeft >= TACTICAL_MODS.plus1.stamina) {
      pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'plus1' });
      staminaLeft -= TACTICAL_MODS.plus1.stamina;
    } else if (staminaLeft >= TACTICAL_MODS.overcharge.stamina) {
      pushCmd(COMMAND_TYPES.TOGGLE_MOD, { modId: 'overcharge' });
      staminaLeft -= TACTICAL_MODS.overcharge.stamina;
    }
  }

  // 5) 注入符合难度档位的拟人误差并发射
  const finalAngle = clamp(
    rawAngle + match.rng.range(-profile.angleJitter, profile.angleJitter),
    hero.minAngle,
    hero.maxAngle
  );
  const finalPower = clamp(
    rawPower + match.rng.range(-profile.powerJitter, profile.powerJitter),
    8,
    100
  );

  pushCmd(COMMAND_TYPES.AIM, { angle: finalAngle, facing });
  pushCmd(COMMAND_TYPES.FIRE, { angle: finalAngle, power: finalPower, facing });
  return commands;
}

function solveBlinkPerch(match, actor, hero) {
  let best = null;
  for (const facing of [-1, 1]) {
    const ox = actor.x + facing * 0.65;
    const oy = actor.y + 1.05;
    for (let angle = 45; angle <= 78; angle += 9) {
      for (let power = 32; power <= 82; power += 12) {
        const sim = simulatePreviewTrajectory({
          terrain: match.terrain,
          heroId: actor.heroId,
          originX: ox,
          originY: oy,
          angleDeg: angle,
          power,
          facing,
          wind: match.wind,
          blink: true,
          maxTime: 4.5,
          sampleEvery: 16
        });
        if (sim.hitKind !== 'terrain') continue;
        if (sim.hitX < match.terrain.minX + 2.5 || sim.hitX > match.terrain.maxX - 2.5) continue;
        const surfaceY = findSurfaceY(match.terrain, sim.hitX, sim.hitY + 2.5);
        if (surfaceY === null || surfaceY < match.terrain.killY + 3.8) continue;
        const thickness = measureFootingThickness(match.terrain, sim.hitX, surfaceY);
        const score = surfaceY * 8 + thickness * 5;
        if (!best || score > best.score) {
          best = { facing, angle, power, score };
        }
      }
    }
  }
  return best;
}

/**
 * 巨型机械熔岩龙 Boss 回合行动器：
 * 具备清晰的预告循环——「背部四联迫击炮齐射」→「敞开胸腔熔炉蓄力预告」→「毁灭烈焰扫台吐息」+ 狂暴天降熔岩雨！
 */
export function buildBossTurnVolleys(match) {
  const boss = match.boss;
  const targets = match.actors.filter((a) => a.alive && a.team === 0);
  if (!boss || !boss.alive || !targets.length) return [];

  // 若上一回合被玩家打爆熔炉弱点触发破招硬直，本回合眩晕恢复
  if (boss.intent === 'staggered') {
    boss.intent = 'mortar';
    boss.coreExposed = false;
    match.events.push({ kind: 'boss_recover', x: boss.x, y: boss.y + 2 });
    return [];
  }

  const volleys = [];

  if (boss.intent === 'breath_release' && boss.coreExposed) {
    // 释放预告过的阶梯平台毁灭烈焰吐息！
    boss.coreExposed = false;
    boss.intent = 'mortar';
    const zoneY = boss.targetZone === 'high' ? 5.2 : 1.2;
    match.events.push({ kind: 'boss_breath_fire', targetZone: boss.targetZone, y: zoneY });
    for (let k = 0; k < 3; k++) {
      const targetX = -9.5 - k * 4.2;
      volleys.push({
        delay: k * 0.16,
        spec: {
          ownerId: boss.id,
          ownerTeam: 1,
          heroId: 'buck',
          fromBoss: true,
          x: boss.x - 3.8,
          y: boss.y + 3.6,
          vx: (targetX - (boss.x - 3.8)) * 1.35,
          vy: (zoneY - (boss.y + 3.6)) * 1.35 + 6.5,
          windFactor: 0.2,
          damage: boss.enraged ? 245 : 205,
          blastRadius: 3.1,
          craterRadius: 1.9,
          knockback: 6.5,
          critChance: 0.1,
          element: 'fire'
        }
      });
    }
    return volleys;
  }

  // 每隔两轮进入一次「胸腔熔炉敞开蓄力（高倍弱点暴露 + 预告吐息层）」
  boss.turnCounter++;
  if (boss.turnCounter % 2 === 0) {
    const highestTarget = targets.reduce((best, a) => (a.y > best.y ? a : best), targets[0]);
    boss.coreExposed = true;
    boss.staggerAccum = 0;
    boss.targetZone = highestTarget.y > 3.2 ? 'high' : 'low';
    boss.intent = 'breath_release';
    match.events.push({
      kind: 'boss_telegraph',
      attackKind: 'hellfire_breath',
      targetZone: boss.targetZone
    });
  } else {
    boss.intent = 'mortar';
  }

  // 背部火炮阵列齐射（若玩家已击碎背部火炮阵列，弹量从 4 发永久削减至 2 发！）
  const turretsBroken = boss.parts.dorsal_turrets?.broken;
  const shellCount = turretsBroken ? 2 : (boss.enraged ? 4 : 3);
  for (let i = 0; i < shellCount; i++) {
    const pick = targets[i % targets.length];
    const spreadX = match.rng.range(-1.9, 1.9);
    const destX = clamp(pick.x + spreadX, match.terrain.minX + 2, -5.0);
    const originX = boss.x + 0.2;
    const originY = boss.y + 4.8;
    const flightT = 1.85 + i * 0.12;
    const dx = destX - originX;
    const dy = (pick.y + 0.6) - originY;
    const ax = match.wind * 1.85 * 0.45;
    const vx = (dx - 0.5 * ax * flightT * flightT) / flightT;
    const vy = (dy + 0.5 * 22.0 * flightT * flightT) / flightT;

    volleys.push({
      delay: i * 0.24,
      spec: {
        ownerId: boss.id,
        ownerTeam: 1,
        heroId: 'buck',
        fromBoss: true,
        x: originX,
        y: originY,
        vx,
        vy,
        windFactor: 0.45,
        damage: turretsBroken ? 135 : 165,
        blastRadius: 2.55,
        craterRadius: 1.75,
        knockback: 4.8,
        critChance: 0.08,
        element: 'fire'
      }
    });
  }

  return volleys;
}
