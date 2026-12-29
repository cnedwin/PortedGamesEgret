import { Mesh3D, Object3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { loft } from './ship.mjs';
import { MUZZLE_OVERHANG, SHORE_WARNING } from '../sim/shore-gun.mjs';

const { sin, cos, PI } = Math;
const iron = 0x333138, brass = 0xe6ad55, red = 0xb84028, ember = 0xff4526, gold = 0xffdc71;

// Local -Z faces down the firing line. The reef's lantern remains on its
// crown, with a traversing gun and armoured carriage at the seaward rim.
function battery() {
  const b = loft();
  const cylinder = (y, top, r, radius, color) =>
    b.beam([0, y, 0.94], [0, top, 0.94], r, color, radius, 12, true);
  cylinder(-0.32, 0.69, 1.09, 0.95, 0x625551);
  cylinder(0.69, 0.79, 1, 1, 0xc9af82);
  cylinder(0.79, 0.93, 0.76, 0.76, iron);
  cylinder(0.93, 0.99, 0.77, 0.77, brass);
  for (const side of [-1, 1]) {
    const x = side * 0.33;
    b.block([x, 1.15, 0.92], 0.16, 0.43, 1.32, red);
    b.block([x, 1.47, 0.94], 0.17, 0.26, 0.64, 0x783522);
    b.beam([x, 1.34, 0.86], [x * 1.42, 1.34, 0.86], 0.097, brass, 0.11, 8, true);
    for (const z of [0.5, 1.37]) {
      b.beam([x, 1.09, z], [x * 1.51, 1.09, z], 0.18, iron, 0.18, 8, true);
    }
  }
  const at = z => [0, 1.3, z];
  b.oval(at(1.51), 0.33, 0.33, 0.34, iron);
  b.beam(at(1.56), at(0.01), 0.34, iron, 0.205, 12);
  for (const z of [1.51, 1.29, 0.98, 0.28, 0.11]) {
    const r = 0.228 + 0.09 * z;
    b.beam(at(z), at(z - 0.064), r, brass, r, 12);
  }
  b.beam(at(0.06), at(-0.02), 0.254, 0x8b6c44, 0.26, 12);
  b.beam(at(0.04), at(-0.025), 0.158, 0x0c0b12, 0.16, 12, true);
  return b.build();
}

function warningShapes() {
  const path = loft(), mark = loft();
  // Stretch only the lane. The impact ring traces the locked point even
  // when the captain turns away, and contracts as the fuse burns down.
  for (const sign of [-1, 1]) {
    const edge = sign * 0.22;
    path.panel([0, 0, 0], [edge, 0, 0], [edge, 0, -1], [0, 0, -1], ember);
  }
  for (let i = 0; i < 12; i++) {
    const z = -i / 12;
    path.panel([-0.079, 0, z], [0.079, 0, z], [0.079, 0, z - 0.048], [-0.079, 0, z - 0.048], gold);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    mark.sheet(12, 1, (u, v) => {
      const r = 0.88 + 0.14 * v, angle = a + 0.12 + u * (PI / 2 - 0.24);
      return [r * sin(angle), 0, r * cos(angle)];
    }, ember);
    const point = (x, z) => mark.point([x * cos(a) + z * sin(a), 0, z * cos(a) - x * sin(a)], gold);
    mark.triangle(point(-0.14, 1.17), point(0.14, 1.17), point(0, 0.61));
  }
  return [path.build(), mark.build()];
}

export function createShoreGun(root, sea) {
  let group, cannon, lane, ring;
  return (v, t) => {
    const rock = v?.strait?.style === 2 && v.reefs?.[3];
    if (!rock) {
      if (group) group.visible = false;
      return;
    }
    if (!group) {
      group = root.addChild(new Object3D());
      group.name = 'Strait | shore gun';
      const body = createStandardMaterial3D({ vertexColors: true, side: 'double', metallic: 0.28, roughness: 0.64 });
      const light = createUnlitMaterial3D({
        vertexColors: true, side: 'double', alphaMode: 'blend', opacity: 0.92, depthWrite: false, fog: false,
      });
      light.depthTest = false;
      const [path, mark] = warningShapes();
      cannon = group.addChild(new Mesh3D(battery(), body));
      lane = group.addChild(new Mesh3D(path, light));
      ring = group.addChild(new Mesh3D(mark, light));
      cannon.name = 'Reef battery';
      lane.name = 'Shore gun | locked line';
      ring.name = 'Shore gun | landing';
      for (const mesh of [cannon, lane, ring]) mesh.pickable = false;
      for (const mesh of [lane, ring]) {
        mesh.castShadow = mesh.receiveShadow = false;
        mesh.renderOrder = 33;
      }
    }
    group.visible = true;
    const gun = v.strait.gun, yaw = gun?.yaw ?? PI;
    const radius = rock.r + MUZZLE_OVERHANG;
    cannon.setPosition(rock.x + radius * sin(yaw), 0, rock.z - radius * cos(yaw)).setRotation(0, -yaw, 0);
    ring.visible = lane.visible = gun?.warning > 0 && v.status === 'sailing';
    if (!ring.visible) return;
    const { x, z, targetX, targetZ, warning } = gun;
    const height = (sea?.heightAt?.(targetX, targetZ) ?? 0) + 0.22;
    lane.setPosition(x, height, z).setRotation(0, -yaw, 0).setScale(1, 1, Math.hypot(targetX - x, targetZ - z));
    ring.setPosition(targetX, height + 0.01, targetZ).setScale(1.46 + 0.87 * warning / SHORE_WARNING);
  };
}
