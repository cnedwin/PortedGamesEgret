import { Mesh3D, Object3D, createBoxGeometry3D, createGeometryBuilder3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { HEX_H, HEX_W } from '../sim/hexgrid.mjs';

// The battle hex selects a wall. That hex can be a full cell to one side of
// the actual gatehouse, which is centred on the wall in city-wards.mjs.
export function portalFrame(city, hex) {
  const halfX = (city.a - 0.25) * HEX_W,
    halfZ = city.b * HEX_H;
  const dx = hex.x - city.x,
    dz = hex.z - city.z;
  const end = Math.abs(dx) / halfX > Math.abs(dz) / halfZ;
  const side = (end ? dx : dz) < 0 ? -1 : 1;
  return {
    x: city.x + (end ? side * (halfX + 0.648) : 0),
    z: city.z + (end ? 0 : side * (halfZ + 0.648)),
    y: (city.level ?? hex.y) + 0.16,
    yaw: end ? (side * Math.PI) / 2 : side > 0 ? 0 : Math.PI,
    height: (city.a >= 3 ? 1.45 : 1.15) * 0.72 - 0.14
  };
}

// The rear of the dark portal masks the baked city doors as the two leaves
// open. No city geometry is edited, and the command grid stays immutable.
export function createPortal(scene, frame) {
  const root = new Object3D('group');
  root.name = 'battle-siege-gate';
  root.setPosition(frame.x, frame.y, frame.z);
  root.setRotation(0, frame.yaw, 0);
  const mat = createStandardMaterial3D({ vertexColors: true, roughness: 0.84 });
  const cube = createBoxGeometry3D();
  const h = frame.height;
  const leaves = [];
  for (const side of [-1, 1]) {
    const b = createGeometryBuilder3D();
    const panel = (color, x, y, z, w, dy, depth) => b.add(cube, { color, position: [side * (x + 0.23), y, z], scale: [w, dy, depth] });
    panel(0x792a23, -0.23, h * 0.5, 0, 0.456, h, 0.078);
    for (const v of [0.15, 0.59, 0.88]) {
      panel(0x251e20, -0.23, h * v, 0.045, 0.456, 0.052, 0.019);
      for (const u of [-0.381, -0.071]) panel(0xc8964d, u, h * v, 0.061, 0.026, 0.026, 0.018);
    }
    panel(0xf1bc62, -0.365, h * 0.44, 0.061, 0.064, 0.075, 0.038);
    const leaf = new Mesh3D(b.build(), mat);
    leaf.setPosition(side * 0.23, 0, 0);
    leaf.pickable = false;
    leaf.castShadow = true;
    root.addChild(leaf);
    leaves.push(leaf);
  }
  const recess = new Mesh3D(cube, createStandardMaterial3D({ color: 0x1e181a, roughness: 1 }));
  recess.setPosition(0, h * 0.5, -0.087);
  recess.setScale(0.956, h + 0.01, 0.035);
  recess.pickable = false;
  root.addChild(recess);
  scene.addChild(root);
  return {
    pose(fall, impact) {
      for (let i = 0; i < 2; i++) {
        leaves[i].setRotation(fall * Math.PI * 0.485, (i ? 1 : -1) * impact * 0.16, 0);
      }
    },
    destroy() {
      scene.removeChild(root);
      cube.dispose();
      for (const leaf of leaves) leaf.geometry.dispose();
      mat.dispose();
      recess.material.dispose();
    }
  };
}
