import { Mesh3D, Object3D } from '@egret/engine/world3d';
import { batchModels } from './asset-models.mjs?v=20261128-tripo-scene';
import { createBuilder, rgb } from './build.mjs';

// The generator, cabinet and bunks are visible through doorways from spawn.
// Keep those, and the server that shares cabinet art, on the initial path.
export const ROOM_ROLES = Object.freeze([
  'console', 'desk', 'pipe-rack', 'sofa', 'workbench', 'worker-locker', 'desktop-set', 'archive-shelf',
]);

export function roomBoxSlots(b, model) {
  const y = b.y - b.h / 2;
  const slot = (x, width, depth, yaw = 0) => ({
    at: [x, y, b.z], slot: [-width / 2, 0, -depth / 2, width / 2, b.h, depth / 2], yaw,
  });
  if (b.kind === 'console') {
    const bounds = model.bounds, unit = (bounds[3] - bounds[0]) * b.h / (bounds[4] - bounds[1]);
    const count = Math.max(1, Math.floor(b.w / unit));
    return Array.from({ length: count }, (_, index) => {
      const x = count === 1 ? b.x : b.x - (b.w - unit) / 2 + index * (b.w - unit) / (count - 1);
      return { ...slot(x, unit, b.d), fit: 'height' };
    });
  }
  return [b.kind === 'desk' && b.d > b.w ? slot(b.x, b.d, b.w, Math.PI / 2) : slot(b.x, b.w, b.d)];
}

// Use the existing procedural furniture for both model-free diagnostics and
// slow connections. In staged rooms desktop-set already provides the screen.
export function drawRoomBox(b, { metal, plain, wood, glow }, staged = false) {
  switch (b.kind) {
    case 'console':
      metal.box(b.x, b.y, b.z, b.w, b.h, b.d, { tile: 2, tint: rgb(0x7a8488) });
      for (let i = -2; i <= 2; i++)
        if (i !== 0)
          glow.box(b.x + i * 0.9, 1.5, b.z + 0.1, 0.7, 0.45, 0.04, { tint: i % 2 ? [0.02, 0.09, 0.12] : [0.02, 0.08, 0.04] });
      break;
    case 'pipe-rack':
      for (const [dy, r] of [[0.5, 0.22], [1.1, 0.16], [1.7, 0.22]])
        metal.cylinder(b.x, dy, b.z, r, b.d, { axis: 'z', sides: 10, tile: 1.5, tint: rgb(0x8a6a2c) });
      for (const dz of [-1.2, 1.2]) plain.box(b.x, 1.1, b.z + dz, b.w, 2.2, 0.1, { tint: rgb(0x24272a) });
      break;
    case 'desk': {
      const top = b.y + b.h / 2;
      wood.box(b.x, top - 0.03, b.z, b.w, 0.06, b.d, { tile: 1.4, tint: [0.8, 0.8, 0.8] });
      plain.box(b.x, (top - 0.06) / 2, b.z, b.w - 0.1, top - 0.06, b.d - 0.1, { tint: rgb(0x3a3d40) });
      if (!staged)
        glow.box(b.x, top + 0.2, b.z, b.w > b.d ? 0.5 : 0.03, 0.3, b.w > b.d ? 0.03 : 0.5, { tint: [0.1, 0.25, 0.35] });
      break;
    }
    case 'sofa':
      plain.box(b.x, 0.25, b.z, b.w, 0.5, b.d, { tint: rgb(0x55402f) });
      plain.box(b.x, 0.6, b.z + b.d / 2 - 0.12, b.w, 0.5, 0.24, { tint: rgb(0x4a3828) });
      break;
  }
}

function stagedProp(scene, role, fallback, slots) {
  // Only the small procedural geometry is owned here. Its material is borrowed
  // from the station. The GLB and its texture lifetime stay with the art bundle.
  function dispose() {
    if (!fallback) return;
    fallback.removeFromParent();
    fallback.geometry.dispose();
    fallback = undefined;
    // A disposed job may remain in the lifetime scope. Drop its placement
    // closures so they cannot retain the station's construction context.
    slots.length = 0;
  }
  function mountPrepared(model, prepare) {
    if (!fallback || !model?.meshes?.length || model.name !== role) return [];
    // Stage in a detached group. An invalid or partly built model leaves the
    // visible furniture intact, including the silhouette of every solid box.
    const group = new Object3D();
    batchModels(group, model, slots.flatMap(makeSlots => makeSlots(model)));
    const nodes = group.children.slice();
    if (!nodes.length) return [];
    function commit() {
      if (!fallback) return [];
      try {
        for (const node of nodes) scene.addChild(node);
      } catch (error) {
        for (const node of nodes) node.removeFromParent();
        throw error;
      }
      dispose();
      return nodes;
    }
    return prepare ? prepare(group, commit) : commit();
  }
  const box = fallback.geometry.boundingBox;
  const center = { x: (box[0]+box[3])/2, z: (box[2]+box[5])/2 };
  return { role, center, mount: model => mountPrepared(model), mountPrepared, dispose };
}

/** One replaceable mesh per deferred role, sharing the station's vertex-colour material. */
export function createRoomStaging(scene, rooms) {
  const pending = new Map();
  return {
    add(role, makeSlots, draw) {
      if (!pending.has(role)) pending.set(role, { builder: createBuilder(), slots: [] });
      const { builder, slots } = pending.get(role);
      slots.push(makeSlots);
      draw({ plain: builder, metal: builder, glow: builder, wood: builder });
    },
    finish(material) {
      for (const [role, { builder, slots }] of pending) {
        const mesh = new Mesh3D(builder.finish({ tangents: false }), material);
        mesh.name = 'Room preview / ' + role;
        mesh.castShadow = mesh.receiveShadow = true;
        // Beyond the room's longest side a crude preview can protrude through
        // a distant window. Cull it and its temporary shadow together; all
        // solid furniture remains drawn from the entrances and the interior.
        mesh.cullDistance = 28;
        scene.addChild(mesh);
        rooms.push(stagedProp(scene, role, mesh, slots));
      }
      pending.clear();
    },
  };
}
