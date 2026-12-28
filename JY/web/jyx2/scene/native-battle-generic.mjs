import { InstancedMesh3D, vec3Normalize } from '@egret/engine/world3d';
import { battleRelief, finishBattleSurface, finishBattleWater, roundBattleShore } from './battle-surfaces.mjs';
import { battleCellSeed, battlePartBatches, ridgeRock } from './native-battle-terrain.mjs';
import { createNativeSceneSprites } from './native-scene-sprites.mjs';

export async function addNativeGenericBattle(scene, spec, camera, units, outdoor, artwork, own) {
  const { loadNativeSubmapScenery } = await import('./native-submap-scenery.mjs');
  const { loadArt, json } = artwork;
  const originalIds = [...new Set(Array.from(spec.layers.building, raw => Math.trunc(raw / 2)))].filter(id => id > 0);
  const available = originalIds.length ? new Set(await json('/api/art/smap')) : new Set();
  const ids = originalIds.filter(id => available.has(id));
  const art = ids.length ? await loadArt('smap', ids) : new Map();
  const sprites = own(createNativeSceneSprites(art, units));
  const toward = vec3Normalize(new Float32Array(3), camera.position);
  // A combat map has no exploration event slots. Zero is a real slot,
  // and a war number must never inherit the decor of a house with that ID.
  const flat = new Int16Array(spec.width * spec.height), crags = [];
  const layers = { ...spec.layers, eventIndex: new Int16Array(flat.length).fill(-1), decoration: flat, buildingHeight: flat, decorationHeight: flat };
  const scenery = own(await loadNativeSubmapScenery({ ...spec, id: -1, name: outdoor ? '' : '洞', layers, blendOutdoorGround: true }, {
    storyTile(id, x, z, y, left) {
      const landmark = artwork.battleTile?.(id, x, z, y, left);
      if (landmark) return landmark;
      if (id !== 1195 && !(id >= 1389 && id <= 1391) && !(id >= 1486 && id <= 1502)) return;
      const seed = battleCellSeed(x, z);
      crags.push([x, y+.19, z, .87, .58+(seed%9)*.047, .64, seed%23*.29],
        [x+.22, y+.06, z+.19, .54, .41, .45, seed%19*.32]);
      return true;
    },
    sprite(id, x, z, y, rank) {
      const mesh = sprites.create(id);
      if (!mesh) return;
      const offset = rank * .006;
      return mesh.setPosition(x + toward[0] * offset, y + toward[1] * offset, z + toward[2] * offset)
        .setQuaternion(...camera.quaternion);
    },
  }));
  if (crags.length) {
    battlePartBatches(scenery.root, own).add(crags, own(ridgeRock(false)), 0xd6d8bf, undefined, true);
  }
  const relief = battleRelief(own), paving = new Set();
  // The border quad shares its material with the corresponding floor.
  for (const mesh of scenery.floor.children) {
    if (!mesh.name.startsWith('submap-floor-')) continue;
    const kind = mesh.name.slice('submap-floor-'.length);
    if (kind === 'water' || kind === 'swamp') {
      finishBattleWater(mesh, spec, relief);
      continue;
    }
    if (kind === 'stone') paving.add(mesh.material);
    finishBattleSurface(mesh.material, spec.battlefieldId, kind, relief);
  }
  // Only the private floor UVs change. The same source texture is also
  // fitted to pillars, walls and stairs, which keep their original scale.
  for (const mesh of scenery.floor.children) {
    if (!paving.has(mesh.material)) continue;
    const uv = mesh.geometry.getAttribute('uv');
    for (let i = 0; i < uv.data.length; i++) uv.data[i] *= .44;
    uv.touch();
  }
  if (scenery.floor.children.some(mesh => mesh.name === 'submap-floor-water')) {
    roundBattleShore(scenery.floor.children, spec);
  }
  scene.addChild(scenery.root);
  let instances = 0, batches = 0;
  scenery.root.traverse(node => {
    if (!(node instanceof InstancedMesh3D)) return;
    batches++;
    instances += node.count;
  });
  return {
    instances, batches, groundTiles: scenery.floorCells, treeCount: scenery.vegetationInstances,
    modeledTerrain: scenery.modeled, originalProps: scenery.retained, omittedTerrain: scenery.omitted,
    maskCells: scenery.maskCells, tick(seconds) { scenery.updateWind(seconds * 1000); },
  };
}
