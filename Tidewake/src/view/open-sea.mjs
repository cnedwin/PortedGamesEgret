import { Object3D, createStandardMaterial3D, disposeSubtree3D } from '@egret/engine/world3d';
import { buildIslet } from './sea-coasts.mjs';
import { buildContact } from './islets.mjs';

const pitch = [1, 0, 0],
  roll = [0, 0, 1];
// Let the near edge of the largest island vanish in the fog before culling its centre.
const range = 185 + 12;
function inRange(ship, point) {
  return (ship.x - point.x) ** 2 + (ship.z - point.z) ** 2 <= range * range;
}

// Clones share geometry and materials, including any cutout foliage. Keep
// all instances under one voyage root so shared resources are released once.
function instance(group, pool) {
  let mesh = pool.nodes[pool.used];
  if (!mesh) {
    mesh = pool.nodes[0].clone();
    mesh.pickable = false;
    for (const child of mesh.children) child.pickable = false;
    group.addChild(mesh);
    pool.nodes.push(mesh);
  }
  pool.used++;
  mesh.visible = true;
  return mesh;
}

export function createOpenSea(root, sea) {
  const { quay, leaf } = sea.materials;
  const islands = [],
    merchants = new Map(),
    raiders = new Map(),
    pools = [];
  let group, voyage, port, paint;
  function register(model) {
    const pool = { used: 0, nodes: [group.addChild(model)] };
    pools.push(pool);
    return pool;
  }
  return function update(v, portIndex, tick, nearRange = 0) {
    const r = v?.roam;
    if (group && (r !== voyage || portIndex !== port)) {
      disposeSubtree3D(group, { keep: [quay, leaf] });
      islands.length = pools.length = 0;
      merchants.clear();
      raiders.clear();
      group = voyage = paint = null;
    }
    if (!r) return;
    if (!group) {
      group = root.addChild(new Object3D());
      group.name = 'Open sea';
      voyage = r;
      port = portIndex;
    }
    const ship = v.ships[v.active];
    for (let i = 0; i < pools.length; i++) pools[i].used = 0;
    // Surveyed islands still block the channel. Face each cove towards its approach.
    for (let i = 0; i < r.sites.length; i++) {
      const block = r.blocks[i];
      if (!inRange(ship, block)) continue;
      const site = r.sites[i];
      const pool = (islands[site.kind] ??= register(buildIslet(site.kind, port, quay, leaf)));
      instance(group, pool)
        .setPosition(block.x, 0, block.z)
        .setRotation(0, Math.atan2(site.x - block.x, site.z - block.z), 0);
    }
    for (let i = 0; i < r.contacts?.length; i++) {
      const c = r.contacts[i];
      if (c.taken || !inRange(ship, c) || Math.hypot(c.x - ship.x, c.z - ship.z) <= nearRange) continue;
      const types = c.merchant ? merchants : raiders;
      let pool = types.get(c.kind);
      if (!pool) {
        paint ??= createStandardMaterial3D({ vertexColors: true, side: 'double' });
        pool = register(buildContact(c.kind, c.merchant, paint));
        types.set(c.kind, pool);
      }
      const dx = Math.sin(c.yaw) * 2.5,
        dz = -Math.cos(c.yaw) * 2.5;
      const bow = sea.heightAt(c.x + dx, c.z + dz);
      const stern = sea.heightAt(c.x - dx, c.z - dz);
      instance(group, pool)
        .setPosition(c.x, (bow + stern) / 2, c.z)
        .setRotation(0, -c.yaw, 0)
        .rotateOnAxis(pitch, (bow - stern) / 5)
        .rotateOnAxis(roll, 0.024 * Math.sin(1.7 * tick + i));
    }
    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      for (let j = p.used; j < p.nodes.length; j++) p.nodes[j].visible = false;
    }
  };
}
