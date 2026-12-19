// 确定性弹道物理与爆炸结算核心（固定步长 FIXED_DT = 1/120）：
// 精准还原《弹弹堂》65°/高抛/半抛风偏手感（约 1 风偏 ≈ 2~2.5° 仰角修正），
// 同时支持三叉戟、连发波次、跃迁飞梭、四大英雄 POW 必杀、火药桶连锁引爆与机械巨龙多部位弱点判定。

import { HEROES, MECHA_DRAKE_BOSS } from './heroes.mjs';
import { carveCrater, findSurfaceY, isSolidAt, sampleSdf } from './terrain-sdf.mjs';

export const FIXED_DT = 1 / 120;
export const GRAVITY = 22.0;
export const WIND_ACCEL = 1.85;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function computeLaunchVelocity({ heroId, angleDeg, power, facing, speedOverride = null }) {
  const hero = HEROES[heroId] ?? HEROES.buck;
  const maxSpeed = speedOverride ?? hero.muzzleSpeed;
  const p = clamp(power, 1, 100) / 100;
  // 非线性低段微调曲线，使近距与远距都具备细腻的力度分辨率
  const speed = maxSpeed * (0.14 + 0.86 * Math.pow(p, 0.94));
  const rad = (angleDeg * Math.PI) / 180;
  const dir = facing >= 0 ? 1 : -1;
  return {
    vx: Math.cos(rad) * speed * dir,
    vy: Math.sin(rad) * speed
  };
}

export function muzzleOriginForActor(actor) {
  return {
    x: actor.x + (actor.facing >= 0 ? 0.65 : -0.65),
    y: actor.y + 1.05
  };
}

/**
 * 轻量级确定性弹道预测器：
 * 1) 供玩家拉弓瞄准绘制前段渐隐预测弧线（maxTime 较短，保留远端算风乐趣）；
 * 2) 供高智商战术 AI 完整推演落点、是否撞墙及直击距离（maxTime = 6.0s）。
 */
export function simulatePreviewTrajectory({
  terrain,
  heroId = 'buck',
  originX,
  originY,
  angleDeg,
  power,
  facing,
  wind = 0,
  blink = false,
  maxTime = 5.5,
  sampleEvery = 4,
  actors = [],
  shooterId = null,
  boss = null,
  props = []
}) {
  const hero = HEROES[heroId] ?? HEROES.buck;
  let { vx, vy } = computeLaunchVelocity({ heroId, angleDeg, power, facing });
  let x = originX;
  let y = originY;
  const ax = wind * WIND_ACCEL * hero.windFactor * (blink ? 0.6 : 1);
  const points = [{ x, y, t: 0 }];
  const steps = Math.floor(maxTime / FIXED_DT);

  for (let i = 1; i <= steps; i++) {
    vx += ax * FIXED_DT;
    vy -= GRAVITY * FIXED_DT;
    x += vx * FIXED_DT;
    y += vy * FIXED_DT;
    const t = i * FIXED_DT;

    if (i % sampleEvery === 0) {
      points.push({ x, y, t });
    }

    if (x < terrain.minX - 6 || x > terrain.maxX + 6 || y < terrain.killY - 2) {
      return { points, hitKind: 'out', hitX: x, hitY: y, flightTime: t, hitTargetId: null };
    }

    if (t > 0.07 && !blink) {
      // 检测英雄碰撞
      for (const a of actors) {
        if (!a.alive || (a.id === shooterId && t < 0.32)) continue;
        if (Math.hypot(x - a.x, y - (a.y + 0.85)) <= (a.radius ?? 0.85)) {
          points.push({ x, y, t });
          return { points, hitKind: 'actor', hitX: x, hitY: y, flightTime: t, hitTargetId: a.id };
        }
      }
      // 检测 Boss 多部位碰撞
      if (boss && boss.alive) {
        const partHit = hitTestBossParts(boss, x, y);
        if (partHit) {
          points.push({ x, y, t });
          return { points, hitKind: 'boss', hitX: x, hitY: y, flightTime: t, hitTargetId: boss.id, partId: partHit.id };
        }
      }
      // 检测交互机关/标靶
      for (const p of props) {
        if (!p.alive) continue;
        if (Math.hypot(x - p.x, y - p.y) <= p.radius + 0.25) {
          points.push({ x, y, t });
          return { points, hitKind: 'prop', hitX: x, hitY: y, flightTime: t, hitTargetId: p.id };
        }
      }
    }

    if (isSolidAt(terrain, x, y)) {
      points.push({ x, y, t });
      return { points, hitKind: 'terrain', hitX: x, hitY: y, flightTime: t, hitTargetId: null };
    }
  }

  return { points, hitKind: 'timeout', hitX: x, hitY: y, flightTime: maxTime, hitTargetId: null };
}

export function hitTestBossParts(boss, x, y) {
  if (!boss || !boss.alive) return null;
  // 优先测试弱点熔炉核心、背部火炮与头部，最后测试主躯干
  const order = ['furnace_core', 'dorsal_turrets', 'drake_head', 'armored_hull'];
  for (const key of order) {
    const def = MECHA_DRAKE_BOSS.parts[key];
    const state = boss.parts[key];
    if (!def || (def.breakable && state?.broken)) continue;
    const px = boss.x + def.offsetX;
    const py = boss.y + def.offsetY;
    if (Math.hypot(x - px, y - py) <= def.radius) {
      return { id: key, def, state, x: px, y: py };
    }
  }
  return null;
}

/**
 * 推进所有在空中的炮弹与延迟齐射队列一个固定物理步（FIXED_DT）。
 */
export function stepProjectiles(match) {
  const { terrain, projectiles, pendingVolleys } = match;

  // 触发排队的连发（+1 / +2）或 Boss 弹幕波次
  for (let i = pendingVolleys.length - 1; i >= 0; i--) {
    const item = pendingVolleys[i];
    item.delayLeft -= FIXED_DT;
    if (item.delayLeft <= 0) {
      pendingVolleys.splice(i, 1);
      spawnProjectileFromSpec(match, item.spec);
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    proj.age += FIXED_DT;
    proj.vx += match.wind * WIND_ACCEL * proj.windFactor * FIXED_DT;
    proj.vy -= GRAVITY * FIXED_DT;
    proj.x += proj.vx * FIXED_DT;
    proj.y += proj.vy * FIXED_DT;

    // 巴克 POW「末日集束核弹」：越过最高点开始下落时分裂为 5 枚集束重弹！
    if (proj.powId === 'cluster_nuke' && !proj.splitDone && proj.age > 0.16 && proj.vy <= -0.4) {
      proj.splitDone = true;
      projectiles.splice(i, 1);
      match.events.push({ kind: 'cluster_split', x: proj.x, y: proj.y, count: 5, actorId: proj.ownerId });
      const offsets = [-6.2, -3.1, 0, 3.1, 6.2];
      for (let k = 0; k < offsets.length; k++) {
        projectiles.push({
          ...proj,
          id: `${proj.id}-sub-${k}`,
          vx: proj.vx + offsets[k],
          vy: proj.vy + (k === 2 ? 1.2 : 0.4),
          damage: proj.damage * 0.56,
          blastRadius: proj.blastRadius * 0.88,
          craterRadius: proj.craterRadius * 0.86,
          powId: 'cluster_child',
          splitDone: true
        });
      }
      continue;
    }

    // 飞出战场边界
    if (proj.x < terrain.minX - 7 || proj.x > terrain.maxX + 7 || proj.y < terrain.killY - 2.5) {
      projectiles.splice(i, 1);
      match.events.push({ kind: 'projectile_out', id: proj.id, x: proj.x, y: proj.y });
      continue;
    }

    // 碰撞检测：角色 / Boss / 交互机关 / 地形
    let impacted = false;
    let directBossPart = null;
    let directTarget = null;

    if (proj.age > 0.07 && !proj.isBlink) {
      for (const actor of match.actors) {
        if (!actor.alive) continue;
        if (actor.id === proj.ownerId && proj.age < 0.32) continue;
        if (proj.fromBoss && actor.isBoss) continue;
        if (Math.hypot(proj.x - actor.x, proj.y - (actor.y + 0.85)) <= (actor.radius ?? 0.85)) {
          directTarget = actor;
          impacted = true;
          break;
        }
      }

      if (!impacted && match.boss && match.boss.alive && !proj.fromBoss) {
        directBossPart = hitTestBossParts(match.boss, proj.x, proj.y);
        if (directBossPart) impacted = true;
      }

      if (!impacted) {
        for (const prop of match.props) {
          if (!prop.alive) continue;
          if (Math.hypot(proj.x - prop.x, proj.y - prop.y) <= prop.radius + 0.25) {
            impacted = true;
            break;
          }
        }
      }
    }

    if (!impacted && isSolidAt(terrain, proj.x, proj.y)) {
      impacted = true;
    }

    if (impacted) {
      projectiles.splice(i, 1);
      // Only a physical collision can prime an ultimate. Splash, a POW
      // round, a volley, a split warhead and friendly fire never qualify.
      if (proj.precision && (directBossPart || (directTarget && directTarget.team !== proj.ownerTeam))) {
        const ally = match.actors.find(a => a.team === proj.ownerTeam && a.id !== proj.ownerId && a.alive);
        const recipient = ally ?? match.actors.find(a => a.id === proj.ownerId && a.alive);
        if (recipient) {
          recipient.rage = 100;
          if (ally) ally.relayFrom = proj.ownerId;
          proj.chargedId = recipient.id;
          if (proj.ownerTeam === 0) {
            match.stats.precisionHits++;
            if (proj.angleDeg >= 60) match.stats.highArcHits++;
          }
        }
      }
      resolveProjectileImpact(match, proj, directBossPart, directTarget);
    }
  }
}

export function spawnProjectileFromSpec(match, spec) {
  const proj = {
    id: `proj-${++match.nextEntityId}`,
    ownerId: spec.ownerId,
    ownerTeam: spec.ownerTeam,
    heroId: spec.heroId,
    x: spec.x,
    y: spec.y,
    vx: spec.vx,
    vy: spec.vy,
    age: 0,
    windFactor: spec.windFactor,
    damage: spec.damage,
    blastRadius: spec.blastRadius,
    craterRadius: spec.craterRadius,
    craterAspectY: spec.craterAspectY ?? 1.0,
    knockback: spec.knockback ?? 5.5,
    critChance: spec.critChance ?? 0.15,
    critMultiplier: spec.critMultiplier ?? 1.45,
    airtimeScaleMax: spec.airtimeScaleMax ?? 0,
    chillsOnHit: Boolean(spec.chillsOnHit),
    isBlink: Boolean(spec.isBlink),
    precision: Boolean(spec.precision),
    relay: Boolean(spec.relay),
    angleDeg: spec.angleDeg,
    isTrident: Boolean(spec.isTrident),
    powId: spec.powId ?? null,
    fromBoss: Boolean(spec.fromBoss),
    element: spec.element ?? 'fire',
    splitDone: false
  };
  match.projectiles.push(proj);
  match.events.push({
    kind: 'shot_fired',
    id: proj.id,
    actorId: proj.ownerId,
    heroId: proj.heroId,
    x: proj.x,
    y: proj.y,
    vx: proj.vx,
    vy: proj.vy,
    element: proj.element,
    isPow: Boolean(proj.powId),
    isTrident: proj.isTrident,
    isBlink: proj.isBlink
  });
  return proj;
}

function resolveProjectileImpact(match, proj, directBossPart, directTarget) {
  const { terrain } = match;

  // 1) 跃迁飞梭（纸飞机传送）：零伤害，安全落点瞬移
  if (proj.isBlink) {
    const owner = match.actors.find((a) => a.id === proj.ownerId);
    if (owner && owner.alive) {
      const clampedX = clamp(proj.x, terrain.minX + 1.5, terrain.maxX - 1.5);
      const surfaceY = findSurfaceY(terrain, clampedX, Math.min(terrain.maxY - 0.5, proj.y + 3.2));
      const destY = surfaceY !== null ? surfaceY + 0.08 : Math.max(terrain.killY + 1.5, proj.y + 0.4);
      const fromX = owner.x;
      const fromY = owner.y;
      owner.x = clampedX;
      owner.y = destY;
      owner.vx = 0;
      owner.vy = 0;
      owner.grounded = surfaceY !== null;
      match.events.push({
        kind: 'blink_landed',
        actorId: owner.id,
        fromX,
        fromY,
        toX: owner.x,
        toY: owner.y
      });
    }
    return;
  }

  // 2) 雷克斯「高抛陀螺滞空增幅」计算
  const airtimeFactor = proj.airtimeScaleMax > 0
    ? 1 + proj.airtimeScaleMax * clamp((proj.age - 1.1) / 2.1, 0, 1)
    : 1;

  // 3) 特殊 POW 必杀效果预处理
  let effectiveDamage = proj.damage * airtimeFactor;
  let blastRadius = proj.blastRadius;
  let craterRx = proj.craterRadius;
  let craterRy = proj.craterRadius * proj.craterAspectY;
  let glazeIce = proj.chillsOnHit;

  if (proj.powId === 'orbital_lance') {
    // 薇拉必杀：天基轨道雷击——贯穿天地的电浆光柱 + 深纵向穿甲弹坑
    effectiveDamage *= 1.62;
    blastRadius *= 1.38;
    craterRx *= 1.15;
    craterRy *= 2.35;
    match.events.push({ kind: 'orbital_lance', x: proj.x, y: proj.y, actorId: proj.ownerId });
  } else if (proj.powId === 'zero_blizzard') {
    // 菲兹必杀：极寒零度风暴——大范围冰封冻结
    effectiveDamage *= 1.55;
    blastRadius *= 1.5;
    craterRx *= 1.25;
    glazeIce = true;
  } else if (proj.powId === 'gravity_singularity') {
    // 雷克斯必杀：奇点引力黑洞——先强行把周围敌人与机关向视界中心拉扯聚拢！
    const pullRadius = 6.6;
    const pulled = [];
    for (const actor of match.actors) {
      if (!actor.alive || actor.id === proj.ownerId) continue;
      const dist = Math.hypot(actor.x - proj.x, (actor.y + 0.8) - proj.y);
      if (dist <= pullRadius && dist > 0.15) {
        const pull = 0.62 * (1 - dist / pullRadius);
        actor.x += (proj.x - actor.x) * pull;
        actor.y += (proj.y - actor.y) * (pull * 0.55) + 0.35;
        actor.grounded = false;
        pulled.push(actor.id);
      }
    }
    effectiveDamage *= 1.58;
    blastRadius *= 1.48;
    craterRx *= 1.42;
    craterRy *= 1.42;
    match.events.push({
      kind: 'singularity_pull',
      x: proj.x,
      y: proj.y,
      radius: pullRadius,
      victims: pulled
    });
  }

  applyExplosion(match, {
    x: proj.x,
    y: proj.y,
    damage: effectiveDamage,
    blastRadius,
    craterRx,
    craterRy,
    knockback: proj.knockback * (airtimeFactor > 1.05 ? 1.2 : 1),
    critChance: proj.critChance,
    critMultiplier: proj.critMultiplier,
    airtimeBonus: airtimeFactor - 1,
    glazeIce,
    freezeTarget: proj.powId === 'zero_blizzard',
    element: proj.powId === 'gravity_singularity'
      ? 'singularity'
      : glazeIce
        ? 'cryo'
        : proj.element,
    isPow: Boolean(proj.powId),
    ownerId: proj.ownerId,
    ownerTeam: proj.ownerTeam,
    directBossPart,
    directId: directTarget?.id ?? match.boss?.id,
    chargedId: proj.chargedId,
    relay: proj.relay
  });
}

export function applyExplosion(match, {
  x,
  y,
  damage,
  blastRadius,
  craterRx,
  craterRy = craterRx,
  knockback = 5.5,
  critChance = 0.15,
  critMultiplier = 1.45,
  airtimeBonus = 0,
  glazeIce = false,
  freezeTarget = false,
  element = 'fire',
  isPow = false,
  ownerId = null,
  ownerTeam = null,
  directBossPart = null,
  directId = null,
  chargedId = null,
  relay = false,
  chainDepth = 0
}) {
  const { terrain, rng } = match;

  // 1) 雕刻 2D SDF 地形弹坑并记录炽热熔岩焦痕
  if (craterRx > 0.1) {
    carveCrater(terrain, {
      x,
      y,
      rx: craterRx,
      ry: craterRy,
      glazeIce,
      scorchHeat: isPow ? 1.35 : 1.0
    });
  }

  match.events.push({
    kind: 'explosion',
    x,
    y,
    radius: blastRadius,
    craterRx,
    craterRy,
    element,
    isPow,
    shockwaveStrength: isPow ? 1.0 : clamp(blastRadius / 3.6, 0.35, 0.8)
  });

  const shooter = ownerId ? match.actors.find((a) => a.id === ownerId) : null;

  // 2) 对场上所有英雄结算范围衰减伤害、暴击、冰封、击退与怒气累积
  for (const actor of match.actors) {
    if (!actor.alive) continue;
    const centerY = actor.y + 0.85;
    const dist = Math.hypot(actor.x - x, centerY - y);
    if (dist > blastRadius + (actor.radius ?? 0.85)) continue;

    const falloff = clamp(1 - dist / (blastRadius + 0.95), 0.22, 1.0);
    // 友军/自伤在非热座娱乐下适度保护（60%），但依然完整吃地形破坏与击退！
    const friendlyScale = ownerTeam !== null && actor.team === ownerTeam && actor.id !== ownerId ? 0.55 : 1.0;
    const isCrit = rng.next() < critChance && falloff > 0.65;
    const armorMitigation = 100 / (100 + (actor.armor ?? 10));
    const shieldScale = actor.shieldTurns > 0 ? 0.5 : 1.0;

    const finalDamage = Math.max(
      8,
      Math.round(damage * falloff * friendlyScale * (isCrit ? critMultiplier : 1) * armorMitigation * shieldScale)
    );

    const dealt = Math.min(actor.hp, finalDamage);
    actor.hp -= dealt;
    // 受击者与命中者双向积攒 POW 怒气（经典《弹弹堂》反杀怒气机制）
    actor.rage = clamp(actor.rage + Math.round(finalDamage * 0.11), 0, 100);
    if (shooter && shooter.team !== actor.team) {
      shooter.rage = clamp(shooter.rage + Math.round(finalDamage * 0.13), 0, 100);
      if (shooter.team === 0) {
        match.stats.damageDealt += dealt;
        match.stats.shotsHit++;
        if (relay) match.stats.relayHits++;
        if (element === 'barrel') match.stats.kegHits++;
      }
    }

    if (freezeTarget) {
      actor.frozenTurns = Math.max(actor.frozenTurns, 1);
    } else if (glazeIce && falloff > 0.45) {
      actor.chilledTurns = Math.max(actor.chilledTurns, 1);
    }

    // 爆炸冲击波击退（配合脚下弹坑直接把边缘对手掀下万丈深渊！）
    const pushDirX = actor.x === x ? (actor.facing >= 0 ? -1 : 1) : (actor.x - x) / Math.max(0.25, dist);
    const impulse = knockback * (actor.shieldTurns > 0 ? 0.2 : 1) * falloff * (actor.chilledTurns > 0 ? 1.32 : 1.0);
    actor.vx += pushDirX * impulse;
    actor.vy = Math.max(actor.vy, 2.6 + impulse * 0.52);
    actor.grounded = false;

    const killed = actor.hp <= 0;
    if (killed) {
      actor.alive = false;
      if (shooter?.team === 0 && actor.team !== 0) match.stats.kills++;
    }

    match.events.push({
      kind: 'damage',
      targetId: actor.id,
      partId: null,
      x: actor.x,
      y: actor.y + 1.2,
      amount: dealt,
      chargedId: actor.id === directId ? chargedId : null,
      crit: isCrit,
      airtimeBonus: Math.round(airtimeBonus * 100),
      weakPoint: false,
      killed
    });
  }

  // 3) 巨型机械熔岩龙 Boss 多部位伤害与破甲结算
  if (match.boss && match.boss.alive && ownerTeam === 0) {
    let bestHit = directBossPart;
    let bestFalloff = 1.0;

    if (!bestHit) {
      for (const [partId, def] of Object.entries(MECHA_DRAKE_BOSS.parts)) {
        const pState = match.boss.parts[partId];
        if (def.breakable && pState?.broken) continue;
        const px = match.boss.x + def.offsetX;
        const py = match.boss.y + def.offsetY;
        const d = Math.hypot(px - x, py - y);
        if (d <= blastRadius + def.radius) {
          const f = clamp(1 - d / (blastRadius + def.radius + 0.8), 0.28, 1.0);
          const score = f * def.damageMultiplier;
          if (!bestHit || score > bestFalloff * bestHit.def.damageMultiplier) {
            bestHit = { id: partId, def, state: pState, x: px, y: py };
            bestFalloff = f;
          }
        }
      }
    }

    if (bestHit) {
      const isWeakPoint = bestHit.id === 'furnace_core';
      const partMult = isWeakPoint && match.boss.coreExposed
        ? bestHit.def.exposedMultiplier
        : bestHit.def.damageMultiplier;
      const isCrit = isWeakPoint || rng.next() < critChance;
      const armorScale = isWeakPoint ? 1.0 : 100 / (100 + match.boss.armor);
      let bossDmg = Math.max(
        14,
        Math.round(damage * bestFalloff * partMult * (isCrit && !isWeakPoint ? critMultiplier : 1) * armorScale)
      );

      const previousHp = match.boss.hp;
      match.boss.hp = Math.max(0, previousHp - bossDmg);
      if (shooter) {
        shooter.rage = clamp(shooter.rage + Math.round(bossDmg * 0.09), 0, 100);
        if (relay) match.stats.relayHits++;
        match.stats.shotsHit++;
      }

      // 胸腔熔炉蓄力期间遭受重创可触发「破招硬直（Stagger）」取消毁灭吐息！
      if (isWeakPoint && match.boss.coreExposed) {
        match.boss.staggerAccum += bossDmg;
        if (match.boss.staggerAccum >= 460) {
          match.boss.coreExposed = false;
          match.boss.intent = 'staggered';
          match.boss.staggerAccum = 0;
          match.events.push({ kind: 'boss_staggered', x: bestHit.x, y: bestHit.y });
        }
      }

      // 可破坏背部四联装火炮阵列（Dorsal Turrets）破损判定
      if (bestHit.def.breakable && bestHit.state && !bestHit.state.broken) {
        bestHit.state.hp = Math.max(0, bestHit.state.hp - bossDmg);
        if (bestHit.state.hp <= 0) {
          bestHit.state.broken = true;
          match.stats.turretsBroken++;
          const bonus = bestHit.def.shatterBonusDamage ?? 450;
          match.boss.hp = Math.max(0, match.boss.hp - bonus);
          bossDmg += bonus;
          match.events.push({
            kind: 'boss_part_shattered',
            partId: bestHit.id,
            x: bestHit.x,
            y: bestHit.y,
            bonusDamage: bonus
          });
        }
      }

      if (match.boss.hp <= match.boss.maxHp * 0.5 && !match.boss.enraged) {
        match.boss.enraged = true;
        match.events.push({ kind: 'boss_enraged', x: match.boss.x, y: match.boss.y + 2.5 });
      }

      bossDmg = previousHp - match.boss.hp;
      if (shooter) match.stats.damageDealt += bossDmg;
      const killed = match.boss.hp <= 0;
      if (killed) {
        match.boss.alive = false;
        match.stats.kills++;
      }

      match.events.push({
        kind: 'damage',
        targetId: match.boss.id,
        partId: bestHit.id,
        x: bestHit.x,
        y: bestHit.y,
        amount: bossDmg,
        chargedId,
        crit: isCrit,
        airtimeBonus: Math.round(airtimeBonus * 100),
        weakPoint: isWeakPoint,
        killed
      });
    }
  }

  // 4) 交互机关（高能火药桶连锁引爆 / 奥术水晶 / 神射悬浮标靶）
  if (chainDepth < 3) {
    for (const prop of match.props) {
      if (!prop.alive) continue;
      const dist = Math.hypot(prop.x - x, prop.y - y);
      if (dist > blastRadius + prop.radius) continue;

      if (prop.kind === 'target') {
        prop.alive = false;
        match.stats.targetsCleared++;
        match.events.push({ kind: 'target_hit', propId: prop.id, x: prop.x, y: prop.y });
      } else {
        const dealt = Math.round(damage * clamp(1 - dist / (blastRadius + 1.0), 0.35, 1));
        prop.hp -= dealt;
        if (prop.hp <= 0) {
          prop.alive = false;
          applyExplosion(match, {
            x: prop.x,
            y: prop.y,
            damage: prop.blastDamage ?? 220,
            blastRadius: prop.blastRadius ?? 3.4,
            craterRx: (prop.blastRadius ?? 3.4) * 0.78,
            craterRy: (prop.blastRadius ?? 3.4) * 0.78,
            knockback: 6.2,
            element: prop.kind === 'crystal' ? 'plasma' : 'barrel',
            isPow: false,
            ownerId,
            ownerTeam,
            chainDepth: chainDepth + 1
          });
        }
      }
    }
  }
}

/**
 * 推进所有角色的重力沉降、击退滑行与悬崖/熔岩海坠落秒杀（Pitfall K.O.）。
 */
export function stepActorsPhysics(match) {
  const { terrain } = match;
  let anyMoving = false;

  for (const actor of match.actors) {
    if (!actor.alive) continue;

    const footSdf = sampleSdf(terrain, actor.x, actor.y);
    if (!actor.grounded || footSdf > 0.06 || Math.abs(actor.vx) > 0.05 || Math.abs(actor.vy) > 0.05) {
      anyMoving = true;
      actor.vy -= GRAVITY * FIXED_DT;
      actor.vx *= actor.grounded ? 0.82 : 0.985;

      const nextX = clamp(actor.x + actor.vx * FIXED_DT, terrain.minX + 0.8, terrain.maxX - 0.8);
      if (!isSolidAt(terrain, nextX, actor.y + 0.55)) {
        actor.x = nextX;
      } else {
        actor.vx = 0;
      }

      const nextY = actor.y + actor.vy * FIXED_DT;
      if (actor.vy <= 0 && isSolidAt(terrain, actor.x, nextY)) {
        // 落地贴合零等值面
        let lo = nextY;
        let hi = actor.y + 0.25;
        for (let k = 0; k < 5; k++) {
          const mid = (lo + hi) * 0.5;
          if (isSolidAt(terrain, actor.x, mid)) lo = mid;
          else hi = mid;
        }
        actor.y = hi;
        actor.vy = 0;
        if (Math.abs(actor.vx) < 0.18) {
          actor.vx = 0;
          actor.grounded = true;
        }
      } else if (actor.vy > 0 && isSolidAt(terrain, actor.x, nextY + 1.2)) {
        actor.vy = -0.5;
      } else {
        actor.y = nextY;
        actor.grounded = false;
      }

      // 万丈深渊 / 滚烫熔岩海地形秒杀判定（Pitfall K.O.）
      if (actor.y <= terrain.killY) {
        actor.alive = false;
        actor.hp = 0;
        if (actor.team !== 0) {
          match.stats.kills++;
          match.stats.pitfallKos++;
        }
        match.events.push({
          kind: 'pitfall_ko',
          actorId: actor.id,
          team: actor.team,
          x: actor.x,
          y: terrain.killY
        });
      }
    }
  }

  return anyMoving;
}
