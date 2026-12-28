// The model faces local +Z. A committed cut stops tracking its target,
// leaving a sidestep or a timed guard available after the tell.
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const facing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

function fencer(x, z) {
  return {
    x,
    z,
    yaw: 0,
    guard: false,
    guardTime: 0,
    attackCount: 0,
    windup: 0,
    duration: 0,
    recover: 0,
    recoveryTime: 0,
    stun: 0,
    hurt: 0,
    dodge: 0,
    walk: 0,
    stride: 0,
    heavy: false,
  };
}

export function createDuel(advantage = 0) {
  const player = fencer(-1.55, 0.45),
    enemy = fencer(1.55, -0.45);
  player.yaw = facing(player, enemy);
  enemy.yaw = facing(enemy, player);
  return {
    t: 0,
    hp: 100,
    enemyHp: 100 - Math.round(clamp(advantage) * 30),
    status: 'fighting',
    player,
    enemy,
    dodgeCd: 0,
    riposte: 0,
    events: [],
    impact: null,
  };
}

function move(f, x, z, dt) {
  f.x += x * dt;
  f.z += z * dt;
  const speed = Math.hypot(x, z);
  f.walk += speed * dt * 5.6;
  f.stride = Math.min(1, speed * 0.56);
}

function constrain(a, b) {
  const theta = facing(a, b);
  const push = Math.max(0, 1.16 - distance(a, b)) * 0.5;
  a.x -= Math.sin(theta) * push;
  a.z -= Math.cos(theta) * push;
  b.x += Math.sin(theta) * push;
  b.z += Math.cos(theta) * push;
  for (const f of [a, b]) {
    f.x = clamp(f.x, -3.85, 3.85);
    f.z = clamp(f.z, -1.94, 1.94);
  }
}

function drawBlade(d, f) {
  const enemy = f === d.enemy;
  f.attackCount++;
  f.heavy = enemy ? f.attackCount % 3 === 2 : d.riposte > 0;
  f.duration = enemy ? (f.heavy ? 0.91 : 0.64) : f.heavy ? 0.15 : 0.23;
  f.windup = f.duration;
  f.recoveryTime = enemy ? (f.heavy ? 1.09 : 0.82) : 0.53;
  d.events.push({ type: 'swing', enemy });
}

function contact(d, type, enemy, damage) {
  const { player, enemy: foe } = d;
  const k = type === 'hit' ? (enemy ? 0.2 : 0.8) : 0.5;
  d.impact = { type, enemy, damage, t: d.t, x: player.x + k * (foe.x - player.x), z: player.z + k * (foe.z - player.z) };
  d.events.push(d.impact);
}

function strike(d, attacker, target) {
  const enemy = attacker === d.enemy;
  attacker.recover = attacker.recoveryTime;
  const reach = enemy ? (attacker.heavy ? 1.99 : 1.78) : 1.76;
  if (
    distance(attacker, target) > reach ||
    Math.cos(facing(attacker, target) - attacker.yaw) < 0.54 ||
    target.dodge > 0.06
  ) {
    d.events.push({ type: 'miss', enemy });
    return;
  }
  if (target.guard && target.guardTime <= 0.22) {
    attacker.stun = 1.05;
    attacker.x -= Math.sin(attacker.yaw) * 0.14;
    attacker.z -= Math.cos(attacker.yaw) * 0.14;
    d.riposte = 1;
    contact(d, 'parry', false, 0);
    return;
  }
  const power = enemy ? (attacker.heavy ? 28 : 18) : attacker.heavy ? 32 : 13;
  const damage = target.guard ? Math.round(power * 0.21) : power;
  if (enemy) d.hp = Math.max(0, d.hp - damage);
  else d.enemyHp = Math.max(0, d.enemyHp - damage);
  if (!target.guard) {
    target.hurt = 0.23;
    const push = attacker.heavy ? 0.32 : 0.13;
    target.x += Math.sin(attacker.yaw) * push;
    target.z += Math.cos(attacker.yaw) * push;
    if (!enemy && attacker.heavy) d.riposte = 0;
  }
  contact(d, target.guard ? 'block' : 'hit', target.guard ? false : enemy, damage);
  if (!d.enemyHp || !d.hp) d.status = d.hp ? 'won' : 'lost';
}

function control(d, input, dt) {
  const { player: p, enemy: e } = d;
  let x = input.x || 0,
    z = input.z || 0;
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  p.guard = !!input.guard && !p.windup && !p.dodge && p.recover < 0.25;
  p.guardTime = p.guard ? p.guardTime + dt : 0;
  if (input.dodge && !d.dodgeCd && !p.windup) {
    d.dodgeCd = 1.2;
    p.dodge = 0.34;
    p.guard = false;
    p.dx = len > 0.1 ? (input.x || 0) / len : -Math.sin(p.yaw);
    p.dz = len > 0.1 ? (input.z || 0) / len : -Math.cos(p.yaw);
    d.events.push({ type: 'dodge', enemy: false });
  }
  if (p.dodge) {
    move(p, p.dx * 5.4, p.dz * 5.4, dt);
    return;
  }
  if (!p.windup) p.yaw = facing(p, e);
  if (input.attack && !p.guard && !p.windup && !p.recover) {
    if (distance(p, e) <= 1.67) drawBlade(d, p);
    else if (len < 0.1) {
      x = Math.sin(p.yaw);
      z = Math.cos(p.yaw);
    }
  }
  const pace = p.guard ? 1.27 : p.windup ? 0.61 : 2.55;
  move(p, x * pace, z * pace, dt);
}

function opponent(d, dt) {
  const { player: p, enemy: e } = d;
  if (e.stun || e.windup) return;
  e.yaw = facing(e, p);
  const gap = distance(e, p);
  if (gap < 1.58 && !e.recover) drawBlade(d, e);
  else if (gap > 1.28) {
    const speed = e.recover ? 0.57 : 1.78;
    move(e, Math.sin(e.yaw) * speed, Math.cos(e.yaw) * speed, dt);
  }
}

function swing(d, f, other, dt) {
  if (d.status !== 'fighting' || !f.windup) return;
  f.windup = Math.max(0, f.windup - dt);
  if (f.windup < 0.13) {
    f.x += Math.sin(f.yaw) * dt * 1.3;
    f.z += Math.cos(f.yaw) * dt * 1.3;
  }
  if (!f.windup) strike(d, f, other);
}

/** One tick. A missed strike consumes the same recovery as a landed cut. */
export function stepDuel(d, input = {}, dt = 1 / 60) {
  d.events.length = 0;
  if (d.status !== 'fighting') return d;
  d.t += dt;
  d.riposte = Math.max(0, d.riposte - dt);
  d.dodgeCd = Math.max(0, d.dodgeCd - dt);
  for (const f of [d.player, d.enemy]) {
    f.stride = 0;
    for (const key of ['recover', 'stun', 'hurt', 'dodge']) f[key] = Math.max(0, f[key] - dt);
  }
  control(d, input, dt);
  opponent(d, dt);
  constrain(d.player, d.enemy);
  swing(d, d.player, d.enemy, dt);
  swing(d, d.enemy, d.player, dt);
  constrain(d.player, d.enemy);
  return d;
}
