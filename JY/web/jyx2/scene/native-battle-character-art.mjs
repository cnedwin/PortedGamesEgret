import { Mesh3D, Object3D, createBoneSocket3D, createGeometry3D, setColor3D } from '@egret/engine/world3d';
import { surfaceMaterial, releaseSurface } from '../actors/dream-surfaces.mjs';
import { weaponDesign } from '../actors/dream-weapons.mjs';

function swordGeometry({ length, width, fitting, grip, curve = 0, dark = false }) {
  const positions = [], colors = [];
  const color = new Float32Array(3);
  const face = (vertices, tint) => {
    setColor3D(color, tint);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...vertices[i]);
      colors.push(...color);
    }
  };
  // Each section is a beveled cross section. Separate faces retain the blade's ridge.
  const ring = (z, halfWidth, depth) => {
    const x = curve * (Math.max(0, -.11 - z) / (length - .11)) ** 2;
    return [[x, depth, z], [x + halfWidth, 0, z], [x, -depth, z], [x - halfWidth, 0, z]];
  };
  const span = (from, to, tints) => {
    for (let i = 0; i < from.length; i++) {
      const next = (i + 1) % from.length;
      face([from[i], to[i], to[next], from[next]], tints[i % tints.length]);
    }
  };
  const steel = dark ? [0x656269, 0x343137, 0x535258, 0x8e8a8c] : [0xd8e4e7, 0x808d94, 0xa6b7bf, 0xe3eaec];
  const shoulder = ring(-.11, width, .009);
  const taper = ring(-length * .82, width * .76, .0055);
  span(shoulder, taper, steel);
  span(taper, ring(-length, .0005, .0005), steel);
  const steelCount = positions.length / 3;
  const guard = ring(-.08, width * 1.63, .017);
  span(ring(-.065, width * 1.32, .012), guard, [fitting]);
  span(guard, shoulder, [fitting]);
  span(ring(.103, .005, .006), ring(.083, .022, .02), [fitting]);
  span(ring(.083, .022, .02), ring(.068, .014, .014), [fitting]);
  for (let i = 0; i < 4; i++) {
    const start = -.061+i*.04;
    span(ring(start+.005, .016, .016), ring(start, .016, .016), [fitting]);
  }
  const woodStart = positions.length / 3;
  span(ring(.074, .015, .015), ring(-.065, .015, .015), [grip]);
  const geometry = createGeometry3D({ positions, colors });
  geometry.addGroup(0,steelCount,0);
  geometry.addGroup(steelCount,woodStart-steelCount,1);
  geometry.addGroup(woodStart,geometry.vertexCount-woodStart,2);
  return geometry;
}

export function createBattleCharacterArt() {
  const geometries = new Map();
  let materials;

  function equip(actor, role) {
    const design = weaponDesign(role);
    if (!design) return;
    const left = design.hand === 'left';
    const hand = left ? 'LeftHand' : 'RightHand';
    let skin;
    actor.traverse(node => { if (node.skeleton) skin = node.skeleton; });
    if (!skin?.bones.some(bone => bone.name === hand)) return;
    const socket = createBoneSocket3D(skin, hand);
    socket.name = 'Grip';
    // The knuckles fold around the hilt. The grip is specified relative to
    // the wrist, in metres, before any terrain or arena scale is applied.
    socket.setPosition(left ? -.028 : .028, -.074, 0).setRotation(.64,Math.PI,0);
    if (!geometries.has(design)) geometries.set(design, swordGeometry(design));
    materials ??= ['steel','bronze','wood'].map(surfaceMaterial);
    const blade = socket.addChild(new Mesh3D(geometries.get(design), materials));
    blade.name = 'Battle sword';
    const tip = socket.addChild(new Object3D()).setPosition(design.curve ?? 0, 0, -design.length);
    tip.name = 'BladeTip';
    return { socket, blade, tip };
  }

  // A previously cached battle-view calls this on the loaded skin. Existing
  // painted GLBs may use the older sampler. Never mutate the new dye maps.
  function finishMaterials(scene) {
    scene.traverse(node => {
      if (!node.skeleton || Array.isArray(node.material)) return;
      const map = node.material.map;
      if (map && !node.material.name.startsWith('dream.')) map.anisotropy = Math.max(map.anisotropy,2);
    });
  }

  return { equip, finishMaterials, dispose() {
    materials?.forEach(releaseSurface);
    for (const geometry of geometries.values()) geometry.dispose();
    geometries.clear();
  } };
}
