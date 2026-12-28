const directions = [
  { dx: 0, dy: -1, facing: 0 },
  { dx: 1, dy: 0, facing: 1 },
  { dx: -1, dy: 0, facing: 2 },
  { dx: 0, dy: 1, facing: 3 },
];
const tileKey = (x, y) => `${x},${y}`;

/** Invert the KYS 18-by-9 isometric projection from the tile (0, 0) origin. */
export function screenToTile(screenX, screenY, originX, originY, scale = 1) {
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('Tile scale must be positive.');
  const difference = (screenX - originX) / (18 * scale);
  const sum = (screenY - originY) / (9 * scale);
  return { x: Math.floor((sum + difference) / 2 + 0.5), y: Math.floor((sum - difference) / 2 + 0.5) };
}

/** Return the steps after start to the nearest reachable target, or null. */
export function findTilePath(start, targets, canWalk, { maxVisited = 4096 } = {}) {
  if (!Number.isSafeInteger(maxVisited) || maxVisited < 1) throw new RangeError('maxVisited must be a positive integer.');
  const goals = new Set(targets.map(({ x, y }) => tileKey(x, y)));
  if (!goals.size) return null;
  const first = tileKey(start.x, start.y);
  if (goals.has(first)) return [];
  const queue = [{ x: start.x, y: start.y, parent: null }];
  const visited = new Set([first]);

  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const { dx, dy, facing } of directions) {
      const x = current.x + dx;
      const y = current.y + dy;
      const key = tileKey(x, y);
      if (visited.has(key) || !canWalk(x, y)) continue;
      if (visited.size >= maxVisited) return null;
      visited.add(key);
      const next = { x, y, facing, parent: current };
      if (goals.has(key)) {
        const path = [];
        for (let tile = next; tile.parent; tile = tile.parent) path.push({ x: tile.x, y: tile.y, facing: tile.facing });
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}

// Travel owns the distinction between a reachable tile and a destination which
// can only be approached. The live patch table is consulted at every crossing.
export const moves = new Map([
  ['ArrowUp', [0, -1, 0]], ['KeyW', [0, -1, 0]],
  ['ArrowRight', [1, 0, 1]], ['KeyD', [1, 0, 1]],
  ['ArrowLeft', [-1, 0, 2]], ['KeyA', [-1, 0, 2]],
  ['ArrowDown', [0, 1, 3]], ['KeyS', [0, 1, 3]],
]);
export const facingOffsets = [[0, -1], [1, 0], [-1, 0], [0, 1]];
export const facingKeys = ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown'];
const water = new Set([179, 180, 181, 261, 511, 662, 663, 664, 665, 674]);
export const pictureId = raw => Math.trunc(raw / 2);
const isWorldWater = id => id === 419 || id >= 179 && id <= 181 || id >= 253 && id <= 335 || id >= 508 && id <= 511;
export const fits = (map, x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height;
const samePoint = (point, x, y) => point?.[0] === x && point?.[1] === y;

const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
export function unpackMap(map) {
  if (map.encoding !== 'i16le-base64') throw new Error('未知的地图编码');
  const count = map.width * map.height;
  const layers = Object.fromEntries(Object.entries(map.layers).map(([name, encoded]) => {
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(encoded)
      : Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    if (bytes.byteLength !== count * 2) throw new Error(`图层长度不符：${name}`);
    if (littleEndian) return [name, new Int16Array(bytes.buffer, bytes.byteOffset, count)];
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return [name, Int16Array.from({ length: count }, (_, index) => view.getInt16(index * 2, true))];
  }));
  return { ...map, layers };
}

export function createTravelRules({ scene, scenes, isWorld, game, config, catalog, available }) {
  const indexOf = (x, y) => x + y * scene.width;
  const eventAt = (x, y) => scene.events?.[scene.layers.eventIndex[indexOf(x, y)]];
  function face(x, y, facing, field = 'event1') {
    const [dx, dy] = facingOffsets[facing];
    if (isWorld || !fits(scene, x + dx, y + dy)) return undefined;
    const slot = scene.layers.eventIndex[indexOf(x + dx, y + dy)];
    const id = scene.events[slot]?.[field];
    if (config.useScript && catalog.eventIds.has(id) && id > 0) return { id, slot };
  }
  const elevationAt = (x, y) => isWorld ? 0 : scene.layers.buildingHeight[indexOf(x, y)];
  function canEnter(entry) {
    const condition = game.scenePatches.get(entry.id)?.entranceCondition ?? entry.entranceCondition;
    const fast = condition === 2 && game.party.some(id => (game.roleState.find(role => role.id === id)?.speed ?? catalog.roles[id].speed) >= 70);
    return condition === 0 || fast;
  }
  const entranceAt = (tx, ty) => scenes.find(entry => canEnter(entry) && entry.worldEntrances.some(point => samePoint(point, tx, ty)));
  function canWalk(tx, ty) {
    if (!fits(scene, tx, ty)) return false;
    const index = indexOf(tx, ty);
    if (isWorld) {
      const bx = scene.layers.buildx[index], by = scene.layers.buildy[index];
      if (!fits(scene, bx, by)) return true;
      const tile = pictureId(scene.layers.building[indexOf(bx, by)]);
      return tile <= 0 || !available.has(tile);
    }
    const tile = scene.layers.building[index];
    return !(tile > 0 && tile < 9999) && !water.has(pictureId(scene.layers.earth[index])) && !eventAt(tx, ty)?.cannotWalk;
  }

  const sailingAt = (x, y) => isWorld && isWorldWater(pictureId(scene.layers.earth[indexOf(x, y)]));
  function plan(from, target) {
    if (!target || !fits(scene, target.x, target.y)) return;
    const event = eventAt(target.x, target.y)?.event1;
    const talk = event > 0 && config.useScript && catalog.eventIds.has(event);
    const entrance = isWorld ? entranceAt(target.x, target.y) : undefined;
    const approach = talk || entrance;
    const goals = approach ? facingOffsets.map(([dx, dy]) => ({ x: target.x - dx, y: target.y - dy })) : [target];
    return { path: findTilePath(from, goals, canWalk), target: approach ? target : undefined, entrance };
  }
  // Resolve only on an explicit request. Use the same discovery radius as
  // the 3D nameplates and the same routes as a tap, including the final turn.
  function nearby(from) {
    const results = [];
    if (!isWorld) return results;
    for (const place of scenes) {
      if (!canEnter(place) || !place.name) continue;
      let best;
      for (const [x,y] of place.worldEntrances) {
        if ((!x && !y) || !fits(scene,x,y) || Math.hypot(x-from.x,y-from.y) >= 20) continue;
        const target = { x,y };
        const route = plan(from,target);
        const steps = route.path?.length;
        if (steps === undefined || route.entrance !== place || (best && steps >= best.steps)) continue;
        // afterStep enters an open gate on contact, even during a route.
        if (route.path.some(step => entranceAt(step.x,step.y))) continue;
        best = { name:place.name, target, steps };
      }
      if (best) results.push(best);
    }
    return results.sort((a,b) => a.steps-b.steps);
  }
  function enter(entrance, x, y, facing) {
    game.mainX = x;
    game.mainY = y;
    return { id: entrance.id, x: entrance.entrance[0], y: entrance.entrance[1], facing };
  }
  function portal(x, y, facing) {
    if (scene.exits?.some(point => samePoint(point, x, y))) {
      game.worldMusic = game.save?.flags?.mainMusic ?? scene.exitMusic;
      return { id: 'world', x: game.mainX, y: game.mainY, facing };
    }
    if (scene.jumpTo >= 0 && samePoint(scene.jump, x, y)) {
      const target = scenes.find(entry => entry.id === scene.jumpTo);
      const [tx, ty] = scene.worldEntrances[0][0] !== 0 ? target.entrance : target.jumpReturn;
      return { id: target.id, x: tx, y: ty, facing };
    }
  }
  function step(x, y, direction) {
    const [dx, dy] = facingOffsets[direction];
    const tx = x + dx, ty = y + dy;
    const blocked = !canWalk(tx, ty);
    return { x: tx, y: ty, blocked, entrance: blocked && isWorld ? entranceAt(tx, ty) : undefined };
  }
  function turn(x, y, target) {
    return facingOffsets.findIndex(([dx, dy]) => x + dx === target.x && y + dy === target.y);
  }
  function triggerAt(x, y) {
    const id = eventAt(x, y)?.event3;
    if (config.useScript && id > 0 && catalog.eventIds.has(id)) return { id, slot: scene.layers.eventIndex[indexOf(x, y)] };
  }
  return { indexOf, canWalk, canEnter, entranceAt, face, eventAt, elevationAt, sailingAt, plan, nearby, enter, portal, step, turn, triggerAt };
}
