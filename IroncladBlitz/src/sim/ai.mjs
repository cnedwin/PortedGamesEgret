// 高智商战术 AI 与「铁砧号」陆地巡洋舰多阶段首领决策器（同时提供供自动化测试与 ?auto=1 演示使用的盟军战术 Bot）。
// High-IQ Tactical Enemy AI, multi-phase Landcruiser Anvil Boss controller, 1-bounce ricochet bank-shot solver, and Allied Test Bot.

import { effectiveWeaponStats, SHELL_RADIUS } from './catalog.mjs';
import { traceRayVsGrid } from './destructible.mjs';
import { createFrameCommand } from './protocol.mjs';
import { clamp, dist, wrapAngle } from './rng.mjs';

/** Compute primary aim ray + 1st-bounce geometric ricochet preview for both 3D laser sight HUD and AI bank-shot checks. */
export function predictAimPath(world, tank, angle = tank.turretAngle, maxLen = 40, offset = 0) {
  const stats = effectiveWeaponStats(tank);
  const muzzle = tank.radius + 0.35;
  const dx0 = Math.cos(angle);
  const dz0 = Math.sin(angle);
  const sx = tank.x + dx0 * muzzle - dz0 * offset;
  const sz = tank.z + dz0 * muzzle + dx0 * offset;

  const hit1 = traceFirstObstacle(world, tank, sx, sz, dx0, dz0, maxLen);
  const segments = [
    {
      x0: sx,
      z0: sz,
      x1: hit1.x,
      z1: hit1.z,
      hitKind: hit1.kind,
      targetId: hit1.targetId ?? null
    }
  ];

  const canBounceSurface = hit1.kind === 'border' || (hit1.kind === 'steel' && stats.armorBreak < 2);
  if (stats.bounces > 0 && canBounceSurface && hit1.nx !== undefined) {
    const dot = dx0 * hit1.nx + dz0 * hit1.nz;
    const rdx = dx0 - 2 * dot * hit1.nx;
    const rdz = dz0 - 2 * dot * hit1.nz;
    const ox2 = hit1.x + hit1.nx * 0.015;
    const oz2 = hit1.z + hit1.nz * 0.015;
    const remain = Math.max(8, maxLen - hit1.t);
    const hit2 = traceFirstObstacle(world, tank, ox2, oz2, rdx, rdz, remain);
    segments.push({
      x0: ox2,
      z0: oz2,
      x1: hit2.x,
      z1: hit2.z,
      hitKind: hit2.kind,
      targetId: hit2.targetId ?? null
    });
  }
  return segments;
}

function traceFirstObstacle(world, shooter, ox, oz, dx, dz, maxDist) {
  const gridHit = traceRayVsGrid(world.grid, ox, oz, dx, dz, maxDist, 0.09);
  let bestT = gridHit ? gridHit.t : maxDist;
  let result = gridHit
    ? { ...gridHit }
    : { t: maxDist, x: ox + dx * maxDist, z: oz + dz * maxDist, kind: 'none' };

  for (const other of world.tanks) {
    // Allied shots pass through friendly hulls. Keep hostile AI's existing
    // reluctance to fire past its own squad instead of increasing its DPS.
    if (!other.alive || other.id === shooter.id || (shooter.chassis && other.team === shooter.team)) continue;
    // Concealed forest tanks are invisible to distant enemy sight rays (> 7.5m)
    if (shooter.team !== other.team && other.concealed && dist(ox, oz, other.x, other.z) > 7.5) continue;
    const hitT = rayVsCircle(ox, oz, dx, dz, other.x, other.z, other.radius + (shooter.chassis ? SHELL_RADIUS : .12));
    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
      result = {
        t: hitT,
        x: ox + dx * hitT,
        z: oz + dz * hitT,
        kind: other.team === shooter.team ? 'ally' : 'enemy',
        targetId: other.id
      };
    }
  }

  for (const barrel of world.barrels) {
    if (!barrel.alive) continue;
    const hitT = rayVsCircle(ox, oz, dx, dz, barrel.x, barrel.z, barrel.radius + (shooter.chassis ? SHELL_RADIUS : .10));
    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
      result = { t: hitT, x: ox + dx * hitT, z: oz + dz * hitT, kind: 'barrel', targetId: barrel.id };
    }
  }
  return result;
}

function rayVsCircle(ox, oz, dx, dz, cx, cz, r) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = fx * dx + fz * dz;
  const c = fx * fx + fz * fz - r * r;
  if (c > 0 && b > 0) return null;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t >= 0 ? t : 0;
}

/** Search 16 candidate bank-shot angles around walls to see if a 1-bounce ricochet hits a hostile target! */
function findRicochetAngle(world, tank) {
  const samples = 16;
  const offset = ((world.tick + tank.numId * 3) % 4) * (Math.PI / (samples * 2));
  for (let i = 0; i < samples; i++) {
    const angle = wrapAngle(-Math.PI + (i / samples) * Math.PI * 2 + offset);
    const segs = predictAimPath(world, tank, angle, 38);
    if (segs.length >= 2 && segs[1].hitKind === 'enemy') {
      return angle;
    }
  }
  return null;
}

/** Choose per-tick command for an Enemy AI tank (including Landcruiser Anvil Boss). */
export function computeEnemyAiCommand(world, tank) {
  if (!tank.alive || world.chronoTimer > 0 || tank.empTimer > 0) {
    return createFrameCommand({ tick: world.tick, slot: tank.id });
  }

  const players = world.tanks.filter((t) => t.alive && t.team === 'ally');
  let target = null;
  let bestScore = Infinity;
  for (const p of players) {
    if (p.concealed && dist(tank.x, tank.z, p.x, p.z) > 7.5) continue;
    const d = dist(tank.x, tank.z, p.x, p.z);
    if (d < bestScore) {
      bestScore = d;
      target = p;
    }
  }

  const hq = world.hq?.alive ? world.hq : null;
  // Scouts & Siege units prioritize HQ if closer or on alternating tactical roles
  const focusHq =
    hq &&
    (!target ||
      ((tank.archetype === 'siege' || (tank.archetype === 'scout' && tank.numId % 2 === 1)) &&
        dist(tank.x, tank.z, hq.x, hq.z) < bestScore * 1.15));
  const goal = focusHq ? hq : target ?? hq;

  if (!goal) {
    return createFrameCommand({ tick: world.tick, slot: tank.id });
  }

  // Boss Landcruiser Anvil multi-phase logic
  if (tank.isBoss) {
    return computeBossCommand(world, tank, goal, target);
  }

  const dx = goal.x - tank.x;
  const dz = goal.z - tank.z;
  const dGoal = Math.hypot(dx, dz) || 1;
  // Lead moving player slightly
  const leadX = goal.x + (goal.vx ?? 0) * clamp(dGoal / 20, 0, 0.45);
  const leadZ = goal.z + (goal.vz ?? 0) * clamp(dGoal / 20, 0, 0.45);
  let aimAngle = Math.atan2(leadZ - tank.z, leadX - tank.x);
  let shouldFire = false;

  const directPath = predictAimPath(world, tank, aimAngle, 24);
  const firstHit = directPath[0]?.hitKind;
  if (firstHit === 'enemy' || (focusHq && firstHit === 'hq') || (firstHit === 'brick' && dGoal < 16)) {
    shouldFire = Math.abs(wrapAngle(aimAngle - tank.turretAngle)) < 0.24;
  } else if (tank.archetype === 'ricochet' || tank.archetype === 'juggernaut' || tank.archetype === 'stealth') {
    if (tank.aiBankAngle !== null && (world.tick + tank.numId) % 15 !== 0) {
      aimAngle = tank.aiBankAngle;
      shouldFire = Math.abs(wrapAngle(aimAngle - tank.turretAngle)) < 0.16;
    } else if ((world.tick + tank.numId) % 15 === 0) {
      const bank = findRicochetAngle(world, tank);
      tank.aiBankAngle = bank;
      if (bank !== null) {
        aimAngle = bank;
        shouldFire = Math.abs(wrapAngle(aimAngle - tank.turretAngle)) < 0.16;
      }
    }
  }

  // Movement vector: dodge incoming shells, strafe or advance, unstick when blocked by steel/water
  let moveX = dx / dGoal;
  let moveZ = dz / dGoal;

  if (tank.stuckTimer > 0.35) {
    const side = tank.numId % 2 === 0 ? 1 : -1;
    moveX = (-dz / dGoal) * side;
    moveZ = (dx / dGoal) * side;
  } else if (tank.archetype === 'ricochet' && dGoal < 9.5) {
    // Keep medium sniper range and strafe
    const side = Math.sin(world.time * 1.4 + tank.numId) >= 0 ? 1 : -1;
    moveX = (-dz / dGoal) * side * 0.85 - (dx / dGoal) * 0.35;
    moveZ = (dx / dGoal) * side * 0.85 - (dz / dGoal) * 0.35;
  } else if (tank.archetype !== 'demo' && dGoal < 4.5) {
    const side = tank.numId % 2 === 0 ? 1 : -1;
    moveX = (-dz / dGoal) * side;
    moveZ = (dx / dGoal) * side;
  }

  // Dodge imminent enemy shell
  for (const s of world.shells) {
    if (s.team === tank.team) continue;
    const toTankX = tank.x - s.x;
    const toTankZ = tank.z - s.z;
    const distShell = Math.hypot(toTankX, toTankZ);
    if (distShell < 6.5) {
      const sp = Math.hypot(s.vx, s.vz) || 1;
      const dot = (toTankX * s.vx + toTankZ * s.vz) / (distShell * sp);
      if (dot > 0.82) {
        moveX = -s.vz / sp;
        moveZ = s.vx / sp;
        break;
      }
    }
  }

  return createFrameCommand({
    tick: world.tick,
    slot: tank.id,
    moveX,
    moveZ,
    aimAngle,
    fireMain: shouldFire
  });
}

function computeBossCommand(world, boss, goal, playerTarget) {
  const target = playerTarget ?? goal;
  const dx = target.x - boss.x;
  const dz = target.z - boss.z;
  const d = Math.hypot(dx, dz) || 1;
  const aimAngle = Math.atan2(dz, dx);

  // Patrol horizontally across upper-mid battlefield while angling frontal dozer shield toward threat
  let moveX = 0;
  let moveZ = 0;
  if (!boss.ventOpen) {
    const desiredZ = clamp(target.z - 7.5, -9.5, 2.5);
    const patrolX = Math.sin(world.time * 0.55) * 8.5;
    const vx = patrolX - boss.x;
    const vz = desiredZ - boss.z;
    const vd = Math.hypot(vx, vz) || 1;
    moveX = vx / vd;
    moveZ = vz / vd;
  }

  const aligned = Math.abs(wrapAngle(aimAngle - boss.turretAngle)) < 0.35;
  return createFrameCommand({
    tick: world.tick,
    slot: boss.id,
    moveX,
    moveZ,
    aimAngle,
    fireMain: aligned && !boss.ventOpen,
    fireSub: !boss.ventOpen && boss.subCooldownLeft <= 0 && d < 18
  });
}

/**
 * Automated tactical player bot (used by Node unit tests to verify every stage/boss is winnable,
 * and by `?auto=1` showcase demo mode). Knows how to flank the Boss's frontal shield, pick up power-ups, and use Overdrive!
 */
export function computeAlliedBotCommand(world, hero) {
  if (!hero || !hero.alive) return createFrameCommand({ tick: world.tick, slot: hero?.id ?? 'p1' });

  // Priority 1: grab nearby powerup
  let moveGoal = null;
  if (world.powerups.length > 0) {
    let nearest = null;
    let bestD = 12;
    for (const p of world.powerups) {
      const d = dist(hero.x, hero.z, p.x, p.z);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (nearest) moveGoal = { x: nearest.x, z: nearest.z };
  }

  // Priority 2: pick highest-threat enemy (or barrel in Trick-Shot Trial mode!)
  let target = null;
  let bestThreat = Infinity;
  for (const e of world.tanks) {
    if (!e.alive || e.team === hero.team) continue;
    const hqDist = world.hq?.alive ? dist(e.x, e.z, world.hq.x, world.hq.z) : 20;
    const selfDist = dist(e.x, e.z, hero.x, hero.z);
    const threat = Math.min(hqDist * 0.75, selfDist);
    if (threat < bestThreat) {
      bestThreat = threat;
      target = e;
    }
  }

  if (!target && world.mode === 'trial') {
    for (const b of world.barrels) {
      if (!b.alive) continue;
      target = b;
      break;
    }
  }

  if (!target) {
    return createFrameCommand({ tick: world.tick, slot: hero.id });
  }

  let aimAngle = Math.atan2(target.z - hero.z, target.x - hero.x);
  if (world.mode === 'trial') {
    const bank = findBarrelBankAngle(world, hero);
    if (bank !== null) aimAngle = bank;
  } else {
    const segs = predictAimPath(world, hero, aimAngle, 25);
    if (segs[0]?.hitKind === 'steel') {
      const bank = findRicochetAngle(world, hero);
      if (bank !== null) aimAngle = bank;
    }
  }

  let moveX = 0;
  let moveZ = 0;
  if (moveGoal) {
    const md = dist(hero.x, hero.z, moveGoal.x, moveGoal.z) || 1;
    moveX = (moveGoal.x - hero.x) / md;
    moveZ = (moveGoal.z - hero.z) / md;
  } else if (target.isBoss) {
    // Circle around the Boss's flank/rear so we bypass its frontal bulldozer shield!
    const bossFwdX = Math.cos(target.hullAngle);
    const bossFwdZ = Math.sin(target.hullAngle);
    const flankX = target.x - bossFwdZ * 6.8 - bossFwdX * 3.5;
    const flankZ = target.z + bossFwdX * 6.8 - bossFwdZ * 3.5;
    const fd = dist(hero.x, hero.z, flankX, flankZ) || 1;
    moveX = (flankX - hero.x) / fd;
    moveZ = (flankZ - hero.z) / fd;
  } else if (world.mode !== 'trial') {
    const dx = target.x - hero.x;
    const dz = target.z - hero.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d > 8.5) {
      moveX = dx / d;
      moveZ = dz / d;
    } else {
      const side = Math.sin(world.time * 1.8) >= 0 ? 1 : -1;
      moveX = (-dz / d) * side;
      moveZ = (dx / d) * side;
    }
  }

  if (hero.stuckTimer > 0.3) {
    moveX = -moveZ;
    moveZ = 0.6;
  }

  const isBankAim = world.mode === 'trial';
  const aligned = Math.abs(wrapAngle(aimAngle - hero.turretAngle)) < (isBankAim ? 0.012 : 0.14);
  return createFrameCommand({
    tick: world.tick,
    slot: hero.id,
    moveX,
    moveZ,
    aimAngle,
    fireMain: aligned,
    fireSub: world.mode !== 'trial' && hero.subCooldownLeft <= 0 && dist(hero.x, hero.z, target.x, target.z) < 9,
    fireUlt: hero.overdrive >= 100
  });
}

function findBarrelBankAngle(world, tank) {
  const samples = 360;
  for (let i = 0; i < samples; i++) {
    const angle = wrapAngle(-Math.PI + (i / samples) * Math.PI * 2);
    const segs = predictAimPath(world, tank, angle, 40);
    if (segs.some((s) => s.hitKind === 'barrel')) return angle;
  }
  return null;
}
