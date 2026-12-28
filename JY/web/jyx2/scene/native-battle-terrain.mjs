import {
  Attribute3D, InstancedMesh3D, Mesh3D, createGeometry3D, createIcosahedronGeometry3D,
  createStandardMaterial3D, mat4Compose, quatFromEuler, setColor3D,
} from '@egret/engine/world3d';

import { battleRelief, finishBattleSurface } from './battle-surfaces.mjs';

export const battleCellSeed = (x, y) => (Math.imul(x + 17, 2224571) ^ Math.imul(y + 41, 645229)) >>> 0;
const vertexCorners = [[0, 0], [-1, 0], [0, -1], [-1, -1]];

export function battleGrid({ width, height, layers, battlefieldId }) {
  const valid = (x, y) => x >= 0 && x < width && y >= 0 && y < height;
  return {
    width, height, valid, battlefieldId,
    groundAt: (x, y) => valid(x, y) ? layers.earth[y * width + x] / 2 : 0,
    propAt: (x, y) => valid(x, y) ? layers.building[y * width + x] / 2 : 0,
  };
}

export function addBattleGround(scene, grid, { map, baseColor, tones, repeat, accent, extraGround, snow = false }, own) {
  const { width, height, valid, groundAt } = grid;
  const [floorTone, accentTone] = tones.map(color => setColor3D(new Float32Array(3), color));
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const stride = width + 1;
  for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) {
    let count = 0, accents = 0, contacts = 0;
    for (const [dx, dy] of vertexCorners) {
      if (!valid(x + dx, y + dy)) continue;
      count++;
      if (accent(x + dx, y + dy)) accents++;
      if (grid.propAt(x + dx, y + dy)) contacts++;
    }
    const amount = accents / count;
    const variation = (.94 + battleCellSeed(x, y) % 13 * .009) * (1 - .115 * contacts);
    positions.push(x - .5, 0, y - .5);
    normals.push(0, 1, 0);
    uvs.push((x - .5) / repeat, (y - .5) / repeat);
    for (let i = 0; i < 3; i++) colors.push((floorTone[i] * (1 - amount) + accentTone[i] * amount) * variation);
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (groundAt(x, y) <= 0 && !extraGround?.(x, y)) continue;
    const a = y * stride + x;
    indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
  }
  const geometry = own(createGeometry3D({ positions, normals, uvs, colors, indices }));
  const material = own(createStandardMaterial3D({ color: baseColor, map, vertexColors: true, roughness: .88 }));
  finishBattleSurface(material, grid.battlefieldId,
    snow ? 'snow' : grid.battlefieldId === 25 ? 'cave' : 'grass', battleRelief(own));
  const floor = scene.addChild(new Mesh3D(geometry, material));
  floor.castShadow = false;
  floor.name = 'Duel floor';
  return indices.length / 6;
}

// Reuse one irregular granite outcrop at two scales. Coordinates shared
// between adjacent facets must receive the same deformation and snowline.
export function ridgeRock(snow) {
  const geometry = createIcosahedronGeometry3D({ radius: .54, detail: 1 });
  const positions = geometry.getAttribute('position').data.slice();
  const colors = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i+1], z = positions[i+2];
    const vein = Math.sin(17*x+7*z+13*y);
    const size = 1 + .13*vein;
    positions.set([x*size+.14*y, Math.min(.414+y*.09, y*size), z*size-.17*x],i);
    const crown = Math.max(0, Math.min(1, (y-.035+.066*vein)*6));
    const rock = .14+.13*y+.055*vein;
    const cap = crown * (snow ? .69 : .12);
    colors.set([rock+cap, rock*1.14+cap*1.07, rock*1.19+cap*1.22], i);
  }
  geometry.setAttribute('position', new Attribute3D(positions,3));
  geometry.setAttribute('color', new Attribute3D(colors,3));
  geometry.computeNormals();
  return geometry;
}

export function battlePartBatches(scene, own) {
  const matrix = new Float32Array(16), rotation = new Float32Array(4);
  let instances = 0, batches = 0;
  return {
    add(parts, geometry, color, map, vertexColors = false) {
      if (!parts.length) return;
      const material = own(createStandardMaterial3D({ color, map, vertexColors, roughness: .88 }));
      const mesh = scene.addChild(new InstancedMesh3D(geometry, material, parts.length));
      parts.forEach(([x, y, z, w, h, d, yaw = 0, tilt = 0], index) => {
        quatFromEuler(rotation, tilt, yaw, 0);
        mesh.setMatrixAt(index, mat4Compose(matrix, [x, y, z], rotation, [w, h, d]));
      });
      instances += parts.length;
      batches++;
      return mesh;
    },
    get stats() { return { instances, batches }; },
  };
}
