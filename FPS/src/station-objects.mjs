import { box3Empty, box3ExpandByPoint, box3Transform, box3Union, frustumIntersectsBox,
  mat4Multiply } from '@egret/engine/world3d';
import { createObjectShadowTest } from './shadow-volumes.mjs';
import { createStationOcclusion, isGroundReflection } from './static-batches.mjs';

// The same validated, immutable weight streams serve all actors of a type.
// Include a vertex in the box of *every* contributing bone. A normalized,
// non-negative blend must stay inside the union's world-space AABB.
const influences = new WeakMap();
function poseBounds(mesh) {
  const {geometry, skeleton} = mesh;
  let boxes = influences.get(geometry);
  if (!boxes) {
    const position = geometry.getAttribute('position').data;
    const joints = geometry.getAttribute('joints').data, weights = geometry.getAttribute('weights').data;
    boxes = [];
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] <= 0) continue;
      const box = boxes[joints[i]] ??= box3Empty(new Float32Array(6));
      const j = (i >> 2) * 3;
      box3ExpandByPoint(box, position[j], position[j+1], position[j+2]);
    }
    influences.set(geometry, boxes);
  }
  // Bind transforms are per actor. Its live bone matrices, unlike the
  // skeleton's cached palette, are current even before RenderList3D.addMesh.
  const parts = [], bind = new Float32Array(16), posed = new Float32Array(6);
  boxes.forEach((box, i) => {
    mat4Multiply(bind, skeleton.inverseBindMatrices.subarray(i * 16), mesh.bindMatrix);
    parts.push({bone:skeleton.bones[i], local:box3Transform(new Float32Array(6), box, bind)});
  });
  return out => {
    box3Empty(out);
    for (const part of parts) {
      box3Transform(posed, part.local, part.bone.matrixWorld);
      box3Union(out, out, posed);
    }
  };
}

// A temporarily hidden prop still needs its distance indices on a late
// download or restart. Avoid mistaking a layer-zero depth proxy for a prop.
const registered = new WeakSet();
export function isStationColourMesh(mesh) {
  return Boolean(mesh.layers) || registered.has(mesh);
}

export function createStationObjectCuller(main, boxes, sun, towers = []) {
  const occluded = createStationOcclusion(boxes);
  const touches = sun && createObjectShadowTest(main, sun, towers, occluded);
  function attach(mesh) {
    if (mesh.kind !== 'mesh' || mesh.isInstanced || !mesh.layers || mesh.beforeRender ||
        !mesh.frustumCulled || mesh.geometry.morphTargets.length ||
        Array.isArray(mesh.material) || mesh.material.isTransparent) return;
    const layers = mesh.layers, box = new Float32Array(6);
    const pose = mesh.skeleton && poseBounds(mesh);
    const local = mesh.geometry.boundingBox;
    const caster = touches && (mesh.castShadow ? mesh :
      mesh.children.find(n => n.castShadow && n.kind === 'mesh' && !n.layers));
    let version = -1;
    registered.add(mesh);
    mesh.beforeRender = camera => {
      // Colour and shadow lists are independent. The mirror has its own
      // oblique projection and does not reuse the main camera's selection.
      mesh.layers = layers;
      if (caster) caster.castShadow = true;
      const primary = camera === main && !camera.customProjection;
      if (!primary && !isGroundReflection(camera)) return;
      if (pose || version !== mesh.worldVersion) {
        if (pose) pose(box);
        else box3Transform(box, local, mesh.matrixWorld);
        version = mesh.worldVersion;
        for (let k = 0; k < 3; k++) { box[k] -= .025; box[k+3] += .025; }
      }
      if (!frustumIntersectsBox(camera.frustum, box) || occluded(camera, box)) {
        mesh.layers = 0;
        if (primary && caster) caster.castShadow = touches(box);
      }
    };
  }
  return root => root.traverse(attach);
}
