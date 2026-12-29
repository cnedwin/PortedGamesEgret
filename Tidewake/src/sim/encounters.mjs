import { patchSystems } from './ship-systems.mjs';
import { mendHull } from './damage.mjs';
import { makeShip } from './naval.mjs';
import { near } from './roaming.mjs';

const tau = 2 * Math.PI;

// Reserve the full turning circle, including room for the bow, before
// launching a patrol. Neither a reef nor another circuit can cut across it.
function clear(r, x, z, radius) {
  const margin = radius + 8;
  for (const b of r.blocks) {
    const dx = Math.abs(x - b.x),
      dz = Math.abs(z - b.z);
    if (b.radius ? Math.hypot(dx, dz) < margin + b.radius : dx < b.halfWidth + margin && dz < b.halfDepth + margin)
      return false;
  }
  for (const { patrol: p } of r.contacts) if (Math.hypot(x - p.x, z - p.z) < margin + p.radius + 8) return false;
  return true;
}

function position(npc) {
  const p = npc.patrol;
  npc.x = p.x + p.radius * Math.cos(p.angle);
  npc.z = p.z + p.radius * Math.sin(p.angle);
  npc.yaw = p.angle + (p.direction > 0 ? Math.PI : 0);
  npc.turnRate = (p.direction * npc.speed) / p.radius;
  npc.sail = (0.68 * npc.speed) / p.pace;
}

// Contacts have no gun targets or fleet slots until the encounter turns
// hostile. Each one carries its own once-per-passage interaction flags.
export function populate(v) {
  const r = v.roam;
  if (!r || r.contacts?.length) return;
  r.contacts ??= [];
  r.silver ??= 0;
  r.infamy ??= 0;
  const length = -v.goal.z;
  function add(x, z, radius, pace, kind, merchant, name, zh, angle) {
    const i = r.contacts.length;
    // Slide an obstructed circuit seawards, keeping its station along the route.
    const side = Math.sign(x);
    while (!clear(r, x, z, radius)) x += 12 * side;
    const npc = makeShip({ kind, name }, 0, 1);
    const patrol = { x, z, radius, pace, direction: i % 3 === 2 ? 1 : -1, angle: angle ?? v.phase + 2.4 * i };
    Object.assign(npc, {
      index: -1 - i,
      zh,
      merchant,
      enemy: !merchant,
      hailed: false,
      traded: false,
      taken: false,
      speed: pace,
      patrol,
    });
    position(npc);
    r.contacts.push(npc);
  }
  // The first trader approaches off the starboard bow. Only the first
  // pirate's circuit comes within striking distance of a straight passage.
  add(24, -41, 12, 1.35, 'fluyt', true, 'Tea Rose', '茶香号', Math.PI);
  add(-53, -142, 20, 1.23, 'sloop', false, 'Black Kite', '黑鸢号', Math.PI / 2);
  add(115, -0.34 * length, 19, 1.9, 'brig', false, 'Storm Petrel', '海燕号');
  add(-26, -0.47 * length, 15, 1.5, 'brig', true, 'Amber', '琥珀号');
  add(-139, -0.6 * length, 17, 1.7, 'fluyt', true, 'White Gull', '白鸥号');
  add(-100, -0.78 * length, 21, 2.1, 'sloop', false, 'Red Fin', '赤鳍号');
  add(25, -0.85 * length, 14, 1.4, 'fluyt', true, 'Clove', '丁香号');
  if (length >= 720) add(26, -0.27 * length, 15, 1.6, 'brig', true, 'Celadon', '青瓷号');
  // Two flanking approaches for captains who leave the central trade lane.
  add(-160, -70, 17, 1.65, 'brig', false, 'Red Shoal', '赤滩号');
  add(168, -96, 15, 1.3, 'sloop', true, 'Swift', '雨燕号');
  add(-284, -length * 0.53, 20, 1.85, 'brig', true, 'Palm', '椰风号');
  add(281, -length * 0.44, 18, 1.6, 'brig', false, 'Ashen Gale', '灰风号');
  if (length >= 960) add(128, -0.69 * length, 23, 2, 'brig', false, 'Sea Wolf', '海狼号');
}

function engage(v, npc) {
  const s = v.ships[v.active];
  const side = (npc.x - s.x) * Math.cos(s.yaw) + (npc.z - s.z) * Math.sin(s.yaw);
  npc.taken = npc.privateer = npc.enemy = true;
  npc.flank = side < 0 ? -1 : 1;
  npc.index = v.ships.length;
  v.ships.push(npc);
  if (v.roam.target === npc) v.roam.target = null;
}

export function cruise(v, dt) {
  if (!v.roam?.contacts || v.status !== 'sailing') return;
  for (const npc of v.roam.contacts) {
    if (npc.taken) continue;
    if (!npc.merchant && near(v, npc, 35)) {
      engage(v, npc);
      continue;
    }
    const p = npc.patrol;
    const pace = npc.merchant && near(v, npc, 30) ? 0 : p.pace;
    npc.speed += (pace - npc.speed) * (1 - Math.exp(-2.5 * dt));
    if (!pace && npc.speed < 0.01) npc.speed = 0;
    p.angle = (p.angle + (p.direction * npc.speed * dt) / p.radius) % tau;
    position(npc);
    if (!npc.merchant && near(v, npc, 35)) engage(v, npc);
  }
}

export function hail(v, npc, action) {
  const r = v.roam;
  if (v.status !== 'sailing' || !npc?.merchant || npc.taken || !r?.contacts?.includes(npc) || !near(v, npc, 30))
    return false;
  const s = v.ships[v.active];
  if (s.hp <= 0 || npc.hp <= 0) return false;
  if (action === 'greet' && !npc.hailed) {
    npc.hailed = true;
    r.silver += 12;
  } else if (action === 'supply' && !npc.traded && r.silver >= 10 && (s.hp < s.maxHp || s.sailHp < 1)) {
    npc.traded = true;
    r.silver -= 10;
    mendHull(s, 30);
    patchSystems(s);
    s.sailHp = Math.min(1, s.sailHp + 0.35);
  } else if (action === 'raid') {
    r.infamy++;
    engage(v, npc);
  } else return false;
  return true;
}
