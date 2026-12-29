import { obscured } from './seamanship.mjs';

// Captains see the same hulls, wind and rounds as the player. They only ask for
// rudder, canvas and ammunition; naval.mjs still owns movement and the guns.
const PI = Math.PI;
const clamp = (n, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n));
const angle = (yaw) => Math.atan2(Math.sin(yaw), Math.cos(yaw));
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function load(ship, target, distance, fast) {
  if (ship.boss) return ship.phase2 ? 'heavy' : ship.salvos % 3 === 0 ? 'chain' : 'solid';
  if (distance < 25 && ship.mods.includes('heavy')) return 'heavy';
  if (target.sailHp > 0.55 && target.speed > 1.6) {
    if (ship.privateer && distance < 16) return 'grape';
    if (distance < 32 && (fast || ship.elite)) return 'chain';
  }
  return 'solid';
}

// Wait for a round to clear the guns. A turn takes time, so a close shot
// can still land. Ignore rounds already past, out of reach, or well wide.
function incoming(v, ship) {
  for (const shot of v.shots) {
    if (shot.enemy || shot.traveled < (ship.elite ? 5 : 7)) continue;
    const dx = ship.x - shot.x, dz = ship.z - shot.z;
    const sin = Math.sin(shot.yaw), cos = Math.cos(shot.yaw);
    const along = dx * sin - dz * cos;
    if (along <= 0 || along > shot.range - shot.traveled + ship.beam) continue;
    // Estimate where the current course crosses the visible trajectory.
    // Lobbed rounds travel more slowly than flat shots.
    const through = Math.sin(ship.yaw - shot.yaw);
    const cross = dx * cos + dz * sin + through * ship.speed * along / (shot.muzzle ? 24 : 34);
    if (Math.abs(cross) >= ship.length / 2 + 1.5) continue;
    // End-on presents less wood. Let a shot pass ahead or race past it astern.
    const heading = shot.yaw + (Math.cos(shot.yaw - ship.yaw) < 0 ? PI : 0);
    return { heading, canvas: cross * through > 0 ? 1 : 0.15 };
  }
}

// Keep the entire bow clear. Prefer the nearer tangent unless it would
// point upwind or run the ship into the channel wall.
function detour(v, ship, heading) {
  let nearest = Infinity, turn;
  for (const rock of v.reefs ?? v.roam?.blocks ?? []) {
    const radius = rock.r ?? rock.radius;
    if (!radius) continue;
    const clear = radius + ship.length / 2 + 2.2;
    const d = range(ship, rock);
    if (d > clear + 6 + ship.speed * 2.5 || d >= nearest) continue;
    const bearing = Math.atan2(rock.x - ship.x, ship.z - rock.z);
    const arc = d <= clear ? 1.85 : Math.asin(clear / d) + 0.18;
    if (Math.abs(angle(heading - bearing)) > arc && Math.abs(angle(ship.yaw - bearing)) > arc) continue;
    const cost = (yaw) => {
      const x = ship.x + 12 * Math.sin(yaw);
      const wall = v.roam ? 0 : Math.max(0, Math.abs(x) - 24);
      const luff = Math.max(0, -0.45 - Math.cos(v.wind - yaw));
      return Math.abs(angle(yaw - heading)) + Math.abs(angle(yaw - ship.yaw)) * 0.8 + wall + 5 * luff;
    };
    const tangent = (side) => {
      const yaw = bearing + side * arc;
      const off = angle(yaw - v.wind - PI);
      return Math.abs(off) < 0.92 ? v.wind + PI + side * 1.15 : yaw;
    };
    const port = tangent(-1), starboard = tangent(1);
    turn = cost(port) < cost(starboard) ? port : starboard;
    nearest = d;
  }
  return turn;
}

/** One order per active hostile per tick. The encounter controls when to wake each ship. */
export function enemyOrders(v, ship) {
  const target = v.ships[v.active];
  const d = range(ship, target);
  if (v.roam && d > 78) return { steer: 0, sail: -1, ammo: 'solid', hold: true, mode: 'break' };

  const heavy = ship.role === 'line' || ship.boss || ship.kind === 'galleon' || ship.kind === 'spanish';
  const leader = v.ships.find((s) => s !== ship && s.enemy && s.hp > 0 && (s.role === 'line' || s.boss || s.raider));
  const guard = leader && (ship.role === 'guard' || (!ship.role && ship.flank < 0));
  const fast = !guard && !heavy && (ship.role === 'hunter' || ship.kind === 'sloop' || ship.privateer);
  // Give the player a first exchange before the hunter can cut the rig.
  const ammo = v.strait && ship.role === 'hunter' && v.t < 7 ? 'solid' : load(ship, target, d, fast);
  const bearing = Math.atan2(target.x - ship.x, ship.z - target.z);
  const bank = Math.sin(bearing - ship.yaw) < 0 ? -1 : 1;
  const reload = bank < 0 ? ship.left : ship.right;
  let broadside = bearing - bank * PI / 2;
  if (Math.cos(v.wind - broadside) < -0.64) broadside += PI;
  const sin = Math.sin(target.yaw), cos = Math.cos(target.yaw);
  const ahead = (ship.x - target.x) * sin - (ship.z - target.z) * cos;
  const abeam = (ship.x - target.x) * cos + (ship.z - target.z) * sin;
  const rage = ship.boss && ship.phase2;
  const cover = guard && leader.hp < leader.maxHp * 0.45 && range(leader, target) < 36;
  // Hunters run down the exposed quarter. A guard takes the opposite beam,
  // then cuts in front of a damaged flagship while it makes sea room.
  const flank = guard ? -leader.flank : ship.flank;
  const beam = rage ? 13 : heavy ? 23 : guard ? 19 : fast ? 15 : 20;
  const aft = fast ? (ship.privateer ? 12 : 8) : guard ? 4 : 0;
  const upwind = fast || ship.elite ? 4 : 0;
  let x = target.x + flank * beam * cos - aft * sin - Math.sin(v.wind) * upwind;
  let z = target.z + flank * beam * sin + aft * cos + Math.cos(v.wind) * upwind;
  if (cover) {
    x = target.x + (leader.x - target.x) * 0.56;
    z = target.z + (leader.z - target.z) * 0.56;
  }
  if (!v.roam) {
    x = clamp(x, -23, 23);
    z = clamp(z, v.goal.z - 6, 26);
  }
  const forward = (x - ship.x) * sin - (z - ship.z) * cos;
  const cross = (x - ship.x) * cos + (z - ship.z) * sin;
  let heading = target.yaw + Math.atan2(cross, Math.max(8, forward));
  let canvas = clamp((target.speed + 0.18 * forward) / (ship.topSpeed * Math.max(0.35, ship.windFactor)), 0.2, 1);
  let mode = rage ? 'rage' : guard ? 'screen' : fast ? 'flank' : 'line';
  if (d > 35 || ahead > 17 || Math.abs(cross) > 15) {
    heading = d > 35 ? bearing : Math.atan2(x - ship.x, ship.z - z);
    canvas = 1;
    if (d > 35) mode = 'chase';
  }

  const blocked = d <= 35 && obscured(v, ship.x, ship.z, target.x, target.z);
  const shot = incoming(v, ship);
  if (shot) {
    mode = 'evade';
    heading = shot.heading;
    canvas = shot.canvas;
  } else if (!rage && d < 24 && reload > 1 && ship.hp < ship.maxHp * 0.38) {
    mode = 'withdraw';
    heading = bearing + PI;
    canvas = 1;
  } else if (blocked) {
    // Go around the rock first. Turning broadside too soon leaves both
    // batteries trained on the same patch of stone.
    mode = 'reef';
    heading = bearing;
    canvas = 1;
  } else if (d <= 35 && reload < 0.95) {
    // Present the battery just before loading finishes, then resume the run.
    heading = broadside;
  } else if ((fast || ship.elite) && d < 33 && Math.abs(abeam) > d * 0.8 && reload > 1.2) {
    mode = 'feint';
    const easing = reload > ship.reload * 0.65;
    canvas = easing ? 0.16 : 1;
    heading = broadside + (easing ? 0.35 : -0.28) * flank;
  } else if (d < 10) {
    heading = bearing + PI;
    canvas = 1;
  }

  // Hold a tack through small wind shifts. At the channel wall take the inward leg.
  const tack = angle(heading - v.wind - PI);
  if (Math.abs(tack) < 0.94 && ship.kind !== 'turtle') {
    let side = Math.sign(Math.abs(tack) < 0.36 ? Math.sin(ship.yaw - v.wind - PI) : tack);
    if (!v.roam && Math.abs(ship.x) > 16) side = Math.sign(ship.x);
    heading = v.wind + PI + (side || flank) * 1.1;
  }
  if (!v.roam && Math.abs(ship.x) > 21 && Math.sin(heading) * ship.x > 0) {
    heading = v.wind + PI + Math.sign(ship.x) * 1.25;
  }
  const turn = detour(v, ship, heading);
  if (turn !== undefined) {
    heading = turn;
    canvas = Math.abs(angle(heading - ship.yaw)) > 0.9 ? 0.4 : 0.9;
    mode = 'reef';
  }
  if (ship.exposure > 0.005) canvas = Math.min(0.5, canvas);
  // Space friendly broadsides rather than dumping every loaded gun together.
  const hold = v.ships.some(
    (s) => s !== ship && s.enemy && s.hp > 0 && range(s, target) < 41 && Math.max(s.left, s.right) > s.reload - 0.85,
  );
  const steer = clamp(angle(heading - ship.yaw) * 2.3 - ship.turnRate * 0.75);
  const sail = clamp((canvas - ship.sail) * 4);
  return { steer, sail, ammo, hold, mode };
}
