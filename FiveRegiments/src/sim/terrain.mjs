const inside = (area, x, z) => x >= area.minX && x <= area.maxX && z >= area.minZ && z <= area.maxZ;
const clamp01 = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);

export function floorAt(place, x, z) {
  let height = 0;
  for (const platform of place?.platforms ?? []) {
    if (inside(platform, x, z)) height = Math.max(height, platform.height);
    if (platform.ramp && inside(platform.ramp, x, z)) {
      const { minZ, maxZ } = platform.ramp;
      height = Math.max(height, platform.height * clamp01((maxZ - z) / (maxZ - minZ)));
    }
  }
  return height;
}

/** Find a low lip directly ahead. The movement comes after the upward phase of the vault. */
export function mantleTarget(place, man, dx, dz) {
  if (man.mounted || !place?.platforms?.length) return null;
  const floor = man.floor ?? 0;
  for (const range of [0.45, 0.65, 0.85, 1.05, 1.22]) {
    const x = man.x + dx * range, z = man.z + dz * range;
    const platform = place.platforms.find(area => inside(area, x, z));
    if (!platform || platform.height - floor <= 0.35 || platform.height - floor > 1.58) continue;
    const to = [x + dx * 0.24, z + dz * 0.24];
    if (inside(platform, ...to)) return { x: to[0], z: to[1], floor: platform.height };
  }
  return null;
}

export function mantlePose(action) {
  const time = clamp01(action.t / action.duration);
  const horizontal = ease(clamp01((time - 0.46) / 0.54));
  const vertical = ease(clamp01(time / 0.72));
  return {
    x: action.from.x + (action.to.x - action.from.x) * horizontal,
    z: action.from.z + (action.to.z - action.from.z) * horizontal,
    floor: action.from.floor + (action.to.floor - action.from.floor) * vertical
  };
}

// Static obstacles need the reach of the nose and the moving hind feet.
// This does not enlarge the combat / actor separation radius. A circular
// footprint also allows turning in place without moving the rider's centre.
const MOUNT_CLEARANCE = 1.35;

function outside(box, man) {
  const edgeX = Math.max(box.minX, Math.min(box.maxX, man.x));
  const edgeZ = Math.max(box.minZ, Math.min(box.maxZ, man.z));
  const dx = man.x - edgeX, dz = man.z - edgeZ;
  const distance = Math.hypot(dx, dz);
  if (distance >= MOUNT_CLEARANCE - 1e-8) return false;
  if (distance > 1e-8) {
    man.x = edgeX + dx / distance * MOUNT_CLEARANCE;
    man.z = edgeZ + dz / distance * MOUNT_CLEARANCE;
  } else {
    // Remount or displacement inside a footprint. Exit by its nearest edge.
    const nearest = Math.min(man.x - box.minX, box.maxX - man.x, man.z - box.minZ, box.maxZ - man.z);
    if (nearest === man.x - box.minX) man.x = box.minX - MOUNT_CLEARANCE;
    else if (nearest === box.maxX - man.x) man.x = box.maxX + MOUNT_CLEARANCE;
    else if (nearest === man.z - box.minZ) man.z = box.minZ - MOUNT_CLEARANCE;
    else man.z = box.maxZ + MOUNT_CLEARANCE;
  }
  return true;
}

export function settleMountTerrain(place, man) {
  let blocked = false;
  for (const deck of place.platforms) {
    if (outside(deck, man)) blocked = true;
    if (deck.ramp && outside(deck.ramp, man)) blocked = true;
  }
  return blocked;
}

/** Ramps are shared by foot fighters. Walls catch ordinary movement and horses stay on level terrain. */
export function settleFooting(place, man, oldX, oldZ, dt) {
  if (!place?.platforms?.length || man.act?.kind === 'mantle') return;
  if (man.mounted && man.horse) {
    man.floor = 0;
    return settleMountTerrain(place, man);
  }
  const from = floorAt(place, oldX, oldZ);
  let to = floorAt(place, man.x, man.z);
  const blocks = height => man.mounted ? height > 0.04 : height - from > 0.18;
  if (blocks(to)) {
    if (!blocks(floorAt(place, oldX, man.z))) {
      man.x = oldX;
      man.vx = 0;
    } else if (!blocks(floorAt(place, man.x, oldZ))) {
      man.z = oldZ;
      man.vz = 0;
    } else {
      man.x = oldX;
      man.z = oldZ;
      man.vx = man.vz = 0;
    }
    to = floorAt(place, man.x, man.z);
  }
  man.floor = man.mounted ? 0 : Math.max(to, (man.floor ?? 0) - dt * 6.8);
}
