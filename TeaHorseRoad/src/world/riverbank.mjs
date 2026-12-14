import { InstancedMesh3D, Lod3D, Object3D, Texture3D, createIcosahedronGeometry3D, createStandardMaterial3D, quatFromEuler } from '@egret/engine/world3d';
import { cliffGeometry, stoneGeometry } from '../models/plants.mjs';
import { sedges } from '../models/sedges.mjs';
import { noise2, seeded } from './noise.mjs';
import { BRIDGE, FORD, RIVER, geography, nearestRoad, pointAt } from './route.mjs';

// Ground anchors sampled from the 2 m streamed terrain grid. Put the closest
// silhouettes first so Low and Medium keep recognizable banks at both waters.
const RIVER_ROCKS = [
  [222, 62.7, -2231.524, 1.20, 1],
  [302, 63.0, -2252.293, 1.23, -1],
  [203, 62.6, -2266.903, 1.00, -1],
  [318, 63.2, -2222.959, 0.86, 1],
  [340, 62.8, -2259.126, 1.14, -1],
  [195, 62.9, -2237.743, 0.96, 1],
  [184, 65.2, -2238.859, 1.28, 1],
  [330, 64.35, -2257.465, 1.00, -1],
  [352, 62.92, -2232.189, 1.06, 1],
  [360, 65.6, -2233.948, 1.25, 1],
  [177, 63.1, -2272.043, 1.04, -1],
  [208, 65.3, -2233.679, 0.97, 1]
];
const FORD_ROCKS = [
  [54, 30.549, -749.520, 0.49, 1],
  [91, 30.278, -766.315, 0.48, -1],
  [48, 30.681, -766.194, 0.46, -1],
  [99, 30.418, -752.497, 0.42, 1],
  [42, 31.586, -748.872, 0.34, 1],
  [105, 30.522, -769.687, 0.39, -1],
  [30, 31.584, -769.206, 0.41, -1],
  [113, 31.209, -754.483, 0.46, 1]
];

const BUDGET = { low: [6, 4], medium: [8, 6], high: [12, 8] };
const oldStone = createStandardMaterial3D({ vertexColors: true, roughness: 0.92, metallic: 0 });

/** Shoreline silhouettes. The land and water continue to own contact and wetness. */
export function createRiverbank(scene, model, { quality = 'medium' } = {}) {
  const geometry = model?.geometry ?? stoneGeometry(0);
  const material = model?.material ?? oldStone;
  const minY = geometry.boundingBox[1];
  const stockFit = model ? [1, 1, 1] : [4.4, 2.2, 2.5].map((width, axis) =>
    width / (geometry.boundingBox[axis + 3] - geometry.boundingBox[axis]));
  const [riverCount, fordCount] = BUDGET[quality] ?? BUDGET.medium;
  const [fordX] = pointAt(FORD.s);
  const quaternion = new Float32Array(4);

  function place(name, body, origin, list, count, clearance, distance) {
    const positions = list.slice(0, count).filter(([x, , z]) => nearestRoad(x, z, {}).d >= clearance);
    const rocks = new InstancedMesh3D(geometry, material, positions.length);
    rocks.name = name + ' rocks';
    rocks.castShadow = quality !== 'low';
    for (let i = 0; i < positions.length; i++) {
      const [x, grade, z, size, side] = positions[i];
      const yaw = -Math.atan2(body.z(x + 1) - body.z(x - 1), 2) + (i % 3 - 1) * 0.16;
      quatFromEuler(quaternion, -side * 0.17, yaw + (i % 2) * Math.PI, (i % 3 - 1) * 0.055);
      const scale = stockFit.map(factor => factor * size);
      rocks.setTransformAt(i, [x - origin[0], grade - origin[1] - size * 0.52 - minY * scale[1], z - origin[2]], quaternion, scale);
    }
    // Put every extra inside the same near LOD as the original shore. Neither
    // a distant lake nor the tea garden should submit a river draw or shadow.
    if (body === RIVER) addCliffs(rocks, origin, quality);
    else addReeds(rocks, origin, quality);
    const lod = new Lod3D().setPosition(...origin);
    lod.name = name;
    lod.addLevel(rocks, 0);
    lod.addLevel(new Object3D(), distance);
    scene.addChild(lod);
    return lod;
  }

  return {
    river: place('Gorge riverbank', RIVER, [260, RIVER.y, RIVER.z(260)], RIVER_ROCKS, riverCount, 36, 340),
    ford: place('Tea hills ford bank', FORD, [fordX, FORD.y, FORD.z(fordX)], FORD_ROCKS, fordCount, 14, 230)
  };
}

// Shared grey schist, ochre weathering and fine fissures. Offset the
// seams with an independent noise field to break up vertical tiling.
let schist;
function schistMaterial() {
  if (schist) return schist;
  const size = 128, data = new Uint8Array(size * size * 4);
  const random = seeded(767);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const warp = 2.5 * noise2(x * 0.1, y * 0.12, 31) + 0.76 * noise2(x * 0.47, y * 0.48, 84);
    const u = x + warp, v = y + 0.25 * x + warp * 0.74;
    const a = noise2(u * 0.12, v * 0.06, 95);
    const b = noise2(u * 0.1, v * 0.35, 64);
    const crack = Math.min(Math.abs(a), Math.abs(b) * 1.86);
    const l = 86 + 39 * a + 24 * b - 52 * Math.max(0, 1 - crack * 7) + 26 * random();
    const rust = 16 * noise2(u * 0.043, v * 0.049, 921);
    const k = (y * size + x) * 4;
    data[k] = Math.max(16, l + 0.9 * rust);
    data[k + 1] = Math.max(16, l - 5);
    data[k + 2] = Math.max(16, l - 7 - rust);
    data[k + 3] = 255;
  }
  const map = new Texture3D({ width: size, height: size, data }, { wrapS: 'repeat', wrapT: 'repeat', mipmaps: true });
  schist = createStandardMaterial3D({ map, color: 0x938d89, roughness: 1 });
  return schist;
}

function addCliffs(parent, [x0, y0, z0], quality) {
  const random = seeded(638), faces = [];
  const spacing = quality === 'low' ? 14 : 10.4;
  for (const side of [-1, 1]) for (let x = x0 - 190; x < x0 + 190; x += spacing) {
    const reach = 34 + random() * 12;
    const z = RIVER.z(x) + side * reach;
    const grade = geography.heightAt(x, z);
    const height = grade - y0 + 10 + 13 * random();
    // Keep clear of the deck, including the lean of the rock above the river.
    const radius = Math.min(spacing * (1.02 + random() * 0.78), (Math.abs(x - BRIDGE.x) - 6) * 0.67);
    if (radius < 4.2) continue;
    const angle = new Float32Array(4);
    quatFromEuler(angle, side * (0.021 + 0.08 * random()), random() * 5, (random() - 0.5) * 0.075);
    faces.push({ p: [x - x0, -7, z - z0], angle, size: [radius, height, radius * 0.83] });
    if (Math.abs(x - x0) < 89) {
      const q = new Float32Array(4);
      quatFromEuler(q, side * 0.23, random() * 5, -0.08);
      const h = height * (0.54 + random() * 0.36);
      faces.push({ p: [x - x0, -4, z - z0 - side * 16], angle: q, size: [radius * 0.77, h, radius * 0.56] });
    }
  }
  const mesh = new InstancedMesh3D(cliffGeometry(), schistMaterial(), faces.length);
  mesh.name = 'Jinsha layered crags';
  mesh.castShadow = false;
  faces.forEach(({ p, angle, size }, i) => mesh.setTransformAt(i, p, angle, size));
  parent.addChild(mesh);
}

const cobble = createStandardMaterial3D({ roughness: 0.64 });
function addReeds(parent, [x0, y0, z0], quality) {
  gravelBars(parent, [x0, y0, z0], quality);
  const random = seeded(303), bank = [], reeds = [];
  const count = quality === 'low' ? 57 : 93;
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const x = x0 + (random() - 0.5) * 107;
    const off = 5.95 + random() * 2.75, z = FORD.z(x) + side * off;
    if (nearestRoad(x, z, {}).d < 7.5) continue;
    const yaw = random() * Math.PI, scale = 0.46 + 1.28 * random();
    const h = geography.heightAt(x, z);
    const p = [x - x0, h - y0, z - z0], q = [0, Math.sin(yaw), 0, Math.cos(yaw)];
    if (random() < 0.42) {
      p[1] -= scale * 0.24;
      bank.push([p, q, [scale, scale * 0.54, scale * 0.7]]);
    } else {
      p[1] -= 0.11;
      reeds.push([p, q, [scale * 1.06, scale * 1.64, scale * 1.05]]);
    }
  }
  const grass = sedges();
  for (const [kind, list, geo, mat] of [['bank', bank, stoneGeometry(0), oldStone], ['reed', reeds, grass.geometry, grass.material]]) {
    const mesh = new InstancedMesh3D(geo, mat, list.length);
    mesh.name = 'Tea stream ' + kind;
    mesh.castShadow = false;
    for (const [i, [p, q, size]] of list.entries()) {
      mesh.setTransformAt(i, p, q, size);
      const f = 0.56 + random() * 0.39;
      mesh.setColorAt(i, f, f * 0.92, f * 0.8);
    }
    parent.addChild(mesh);
  }
}

// Rounded cobbles build up on the inside of the two bends. Instances share one
// draw. Larger stones stay outside the drivable channel, with low gravel under
// the surface where it shows through the refracted light.
function gravelBars(parent, [x0, y0, z0], quality) {
  const rng = seeded(4715), pile = [];
  const put = (x, z, size, scaleY, tint) => {
    const y = geography.heightAt(x, z);
    const road = nearestRoad(x, z, {});
    if (road.d < 5.8 + size && (size > 0.2 || y > FORD.y - 0.21)) return;
    const angle = rng() * Math.PI;
    pile.push({
      location: [x - x0, y - y0 - size * 0.035, z - z0],
      rotation: [0, Math.sin(angle), 0, Math.cos(angle)],
      scale: [size * (1 + 0.28 * rng()), size * scaleY, size * (0.62 + 0.35 * rng())],
      tint
    });
  };
  // The cross-current edge is ragged. Several small gravel tongues run
  // upstream from each rocky outcrop, leaving open pools in between.
  for (const [dx, side, reach] of [[-34,-1,3.8],[-19,1,4],[-13,-1,3.6],[-9,1,2.3],[8,-1,3.6],[16,1,3],[29,-1,3.7],[37,1,2.5]]) {
    const cx = x0 + dx;
    for (let i = 0; i < (quality === 'low' ? 29 : 46); i++) {
      const t = rng(), x = cx + (rng() + rng() - 1) * 7.6 - t * 1.6;
      const inset = 0.32 + t * reach * Math.max(0.23, 1 - Math.abs(x-cx) * 0.136);
      const z = FORD.z(x) + side * (7.65 - inset);
      const size = (0.15 + 0.92 * rng() ** 2) * (1 - 0.24 * t);
      put(x, z, size, 0.57 + rng() * 0.46, rng());
    }
  }
  for (let i = 0; i < (quality === 'low' ? 113 : 225); i++) {
    const x = x0 + (rng() - 0.5) * 28, z = FORD.z(x) + (rng() - 0.5) * 13.75;
    put(x, z, 0.06 + rng() ** 2 * 0.38, 0.44 + rng() * 0.42, rng());
  }
  const mesh = new InstancedMesh3D(createIcosahedronGeometry3D({ detail: 0, radius: 1, smooth: true }), cobble, pile.length);
  mesh.name = 'Ford cobbles';
  mesh.castShadow = false;
  mesh.cullDistance = 118;
  pile.forEach(({ location, rotation, scale, tint }, i) => {
    mesh.setTransformAt(i, location, rotation, scale);
    const light = 0.032 + 0.18 * tint ** 2;
    mesh.setColorAt(i, light * (0.88 + tint * 0.38), light, light * (1.12 - 0.49 * tint));
  });
  parent.addChild(mesh);
}
