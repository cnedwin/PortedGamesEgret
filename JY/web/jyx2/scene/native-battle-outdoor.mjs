import {
  InstancedMesh3D, Mesh3D, computeObjectBounds3D, createBoxGeometry3D, createCustomShader3D,
  mat4Compose, mat4Multiply, quatFromEuler,
} from '@egret/engine/world3d';
import { addBattleGround, battleCellSeed, battleGrid, battlePartBatches, ridgeRock } from './native-battle-terrain.mjs';
import { makePracticeCourt, makeRoofStrip, courtyardTrim } from './dream-courtyard.mjs';
import { createDrift } from './dream-drift.mjs';
import { plantWindVertex } from './native-plant-wind.mjs';

const wallIds = new Set([872, 873, 874, 875, 879, 880, 881, 884]);
const grassIds = new Set([32, 35, 76]);
const treeNames = new Map([
  [1396, 'Pine'], [1397, 'Pine'], [1398, 'Maple'], [1399, 'Cedar'],
  [1400, 'Maple'], [1401, 'Maple'], [1402, 'Pine'], [1403, 'Cedar'], [1404, 'Maple'], [1622, 'Maple'],
  [1787, 'Pine'], [1788, 'Cedar'], [1789, 'Pine'],
]);
const fence = id => id >= 1505 && id <= 1522;

function addTrees(scene, library, placements, own) {
  const shaders = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rotation = new Float32Array(4), matrix = new Float32Array(16), transform = new Float32Array(16);
  let batches = 0, instances = 0, treeCount = 0;
  library.updateWorldMatrices();
  for (const [name, entries] of placements) {
    const source = library.children.find(node => node.name === name);
    if (!source) throw Error('Missing original battle tree model ' + name);
    const [minX, minY, minZ, maxX, maxY, maxZ] = computeObjectBounds3D(source);
    const treeHeight = Math.max(.01, maxY - minY);
    const centerX = (minX + maxX) * .5, centerZ = (minZ + maxZ) * .5;
    const [bend, flutter] = name === 'Maple' ? [.105, .027] : [.082, .020];
    source.traverse(node => {
      if (!(node instanceof Mesh3D)) return;
      const localMinY = node.geometry.boundingBox[1];
      const windMaterial = material => {
        const result = own(material.clone());
        // All materials on a tree move together, including its trunk and shadow pass.
        result.shader = createCustomShader3D({ key: 'kys-battle-tree-wind', glslVertex: plantWindVertex,
          uniforms: [0, bend, flutter, 1 / treeHeight, 3.85, Number(!reducedMotion.matches), Math.min(minY, localMinY)] });
        result.touch();
        shaders.push(result.shader);
        return result;
      };
      const materials = Array.isArray(node.material) ? node.material.map(windMaterial) : windMaterial(node.material);
      const mesh = scene.addChild(new InstancedMesh3D(node.geometry, materials, entries.length));
      mesh.name = name;
      entries.forEach(([x, y, seed], index) => {
        const size = (3.35 + seed % 16 * .09) / treeHeight;
        const yaw = seed % 28 * .23;
        const cos = Math.cos(yaw), sin = Math.sin(yaw);
        quatFromEuler(rotation, 0, yaw, 0);
        mat4Compose(matrix, [x - size * (cos * centerX + sin * centerZ), -size * minY,
          y - size * (cos * centerZ - sin * centerX)], rotation, [size, size, size]);
        mesh.setMatrixAt(index, mat4Multiply(transform, matrix, node.matrixWorld));
      });
      batches++;
      instances += entries.length;
    });
    treeCount += entries.length;
  }
  return {
    batches, instances, treeCount,
    tick(time) {
      const enabled = Number(!reducedMotion.matches);
      for (const shader of shaders) {
        shader.uniforms[0] = time;
        shader.uniforms[5] = enabled;
      }
    },
  };
}

export function addNativeOutdoorBattle(scene, spec, [stone, wood, grass, treeAsset], own) {
  const grid = battleGrid(spec);
  const { width, height, groundAt, propAt } = grid;
  const snow = spec.battlefieldId === 0;
  const gate = snow && width === 64 && height === 64 && propAt(27, 16) > 0 && propAt(24, 16) > 0;
  const groundTiles = addBattleGround(scene, grid, {
    map: snow ? undefined : grass, baseColor: snow ? 0xffffff : 0xfff9ee, snow,
    tones: snow ? [0xe1ebf2, 0xe1ebf2] : [0x9acaac, 0xf2d6ad], repeat: 6,
    accent: (x, y) => groundAt(x, y) > 0 && !grassIds.has(groundAt(x, y)),
  }, own);

  const bases = [], walls = [], roofs = [], rocks = [], fences = [];
  const trees = new Map();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const id = propAt(x, y);
    if (!id) continue;
    const seed = battleCellSeed(x, y);
    // The new gate occupies this stretch of the north bank. Move only
    // the decorative geometry behind the wall. Collision stays unchanged.
    const ridgeZ = gate && x >= 23 && x <= 31 && y >= 15 && y <= 16 ? y - 3.1 : y;
    if (wallIds.has(id)) {
      const across = wallIds.has(propAt(x - 1, y)) || wallIds.has(propAt(x + 1, y));
      const yaw = across ? 0 : Math.PI / 2;
      bases.push([x, .13, y, 1.02, .26, .33, yaw]);
      walls.push([x, .82, y, 1.025, 1.18, .26, yaw]);
      roofs.push([x, 1.479, y, yaw]);
    } else if (treeNames.has(id)) {
      const name = treeNames.get(id);
      if (!trees.has(name)) trees.set(name, []);
      trees.get(name).push([x, ridgeZ, seed]);
    } else if (fence(id)) {
      const yaw = fence(propAt(x - 1, y)) || fence(propAt(x + 1, y)) ? 0 : Math.PI / 2;
      const h = id <= 1511 ? 1.18 : .83;
      const dx = Math.cos(yaw), dz = -Math.sin(yaw);
      for (const rail of [.28, .74]) fences.push([x, h*rail, y, 1.005, .096, .108, yaw]);
      for (const [j, offset] of [-.34, 0, .34].entries()) {
        const size = h * (.93 + ((seed >>> (j*3)) & 7)*.018);
        fences.push([x + dx*offset + dz*.064, size*.5, y + dz*offset - dx*.064,
          .125 + (seed%8)*.004, size, .085, yaw]);
      }
    } else if (id >= 1480 && id <= 1502 || snow && id >= 1775 && id <= 1797) {
      const rise = .34 + (seed % 15)*.032;
      rocks.push([x, rise*.23, ridgeZ, .92, rise, .72, seed % 24 * .26],
        [x + .26, .052, ridgeZ - .21, .52, rise*.51, .39, seed % 17 * .26]);
    }
  }
  const parts = battlePartBatches(scene, own);
  const box = own(createBoxGeometry3D());
  parts.add(bases, box, 0x8e9175, stone);
  parts.add(walls, box, 0xd4cfb9);
  if (roofs.length) {
    const roof = makeRoofStrip(snow);
    const batch = scene.addChild(new InstancedMesh3D(own(roof.geometry),own(roof.material),roofs.length));
    const matrix = new Float32Array(16), rotation = new Float32Array(4);
    roofs.forEach(([x,y,z,yaw],i) => {
      quatFromEuler(rotation,0,yaw,0);
      batch.setMatrixAt(i,mat4Compose(matrix,[x,y,z],rotation,[1.001,1,1]));
    });
    batch.name = roof.name;
    batch.pickable = false;
  }
  const practice = spec.battlefieldId === 5;
  for (const mesh of [courtyardTrim(grid,walls,practice),practice && makePracticeCourt(grid,stone)]) {
    if (!mesh) continue;
    own(mesh.geometry);
    own(mesh.material);
    scene.addChild(mesh);
  }
  const pales = parts.add(fences, box, 0xffc98f, wood);
  if (pales) {
    pales.material.shader = createCustomShader3D({ key: 'jianghu-weathered-rail', glsl: `
      vec4 customFragment(vec4 c, vec3 p, vec3 n, vec2 uv) {
        float rise = smoothstep(.03,.38,p.y);
        float lip = smoothstep(.43,.49,abs(uv.x-.5));
        c.rgb *= mix(vec3(.55,.65,.47), vec3(1.28,1.09,.89), rise) * (1.+lip*.41);
        return c;
      }` });
    pales.material.touch();
  }
  if (rocks.length) parts.add(rocks, own(ridgeRock(snow)), 0xffffff, undefined, true);
  const plants = addTrees(scene, treeAsset.scene, trees, own);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const drift = createDrift(spec,snow,(x,y) => groundAt(x,y)>0 && !propAt(x,y),() => 0);
  if (drift) scene.addChild(own(drift).mesh);
  return {
    groundTiles, treeCount: plants.treeCount, wallCount: walls.length,
    tick(time) { plants.tick(time); drift?.update(time,motion.matches); },
    instances: parts.stats.instances + plants.instances + roofs.length,
    batches: parts.stats.batches + plants.batches + Number(roofs.length > 0),
  };
}
