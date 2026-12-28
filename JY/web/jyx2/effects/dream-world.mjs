import { Attribute3D, Geometry3D, Mesh3D, createUnlitMaterial3D, vec3TransformQuat } from '@egret/engine/world3d';
import { Brush } from './dream-brush.mjs';
import { drawGesture } from './dream-gestures.mjs';
import { technique } from './dream-techniques.mjs';

const units = 18 * Math.SQRT2;
const viewUp = [0, 1, 0];

export function washBatch(group, wash, additive) {
  const geometry = new Geometry3D();
  const material = createUnlitMaterial3D({ side: 'double', vertexColors: true, depthWrite: false,
    alphaMode: 'blend', blending: additive ? 'additive' : 'normal', toneMapped: false, fog: false });
  // A material array tells World3D to draw only the active index range.
  const mesh = group.addChild(new Mesh3D(geometry, [material]));
  mesh.name = additive ? 'Combat rim light' : 'Combat ink';
  mesh.castShadow = mesh.receiveShadow = mesh.pickable = mesh.frustumCulled = false;
  mesh.renderOrder = additive ? 4 : 3;
  let positions, colors;

  return {
    mesh,
    update() {
      mesh.visible = wash.count > 0;
      if (!mesh.visible) return;
      if (positions?.data !== wash.positions) {
        positions = new Attribute3D(wash.positions, 3);
        colors = new Attribute3D(wash.colors, 4);
        geometry.setAttribute('position', positions).setAttribute('color', colors).setIndex(wash.indices);
        positions.dynamic = colors.dynamic = geometry.index.dynamic = true;
      } else {
        positions.touch();
        colors.touch();
        geometry.index.touch();
        geometry.invalidateBounds();
      }
      if (geometry.groups[0]?.count !== wash.count) geometry.clearGroups().addGroup(0, wash.count);
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

// Invert the same orthographic basis that projects the roles. The ribbons
// carry their own depth, so a coil can pass behind a torso and emerge again.
function project(wash, start, cue, right, up, toward, height) {
  const { x, y, angle, sx, sy } = cue;
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const scaleX = sx / units, scaleY = (c < 0 ? -sy : sy) / units;
  // The camera is 30 degrees above the grid. A long downward stroke
  // advances along the board at chest height instead of piercing the floor.
  const slope = cue.phase === 'trail' ? Math.sqrt(3) * s : 0;
  const p = wash.positions;
  for (let i = start * 3; i < wash.vertices * 3; i += 3) {
    const u = p[i] * scaleX, v = p[i + 1] * scaleY, z = p[i + 2] / units + u * slope;
    const across = u * c - v * s, rise = -u * s - v * c;
    p[i] = x + across * right[0] + rise * up[0] + z * toward[0];
    p[i + 1] = height + across * right[1] + rise * up[1] + z * toward[1];
    p[i + 2] = y + across * right[2] + rise * up[2] + z * toward[2];
  }
}

export function createDreamWorld(group, boardUnits) {
  const brush = new Brush();
  const ink = washBatch(group, brush.ink, false), light = washBatch(group, brush.light, true);
  const up = new Float32Array(3);
  return {
    begin(facing) {
      vec3TransformQuat(up, viewUp, facing);
      brush.reset();
    },
    add(frame, right, toward) {
      const cue = frame.dream;
      const i = brush.ink.vertices, j = brush.light.vertices;
      const style = technique(cue.magicId);
      // Palm strikes overlap the fist, trailing ribbon and contact flare.
      // Leave the hand readable and preserve the velocity of the outer arc.
      const opacity = style.form !== 'palm' || cue.phase === 'gather' ? 1
        : cue.phase === 'hit' ? .54 : .68;
      drawGesture(brush, style, cue.phase, cue.t, frame.alpha * opacity, cue.compact);
      const height = frame.z / (boardUnits * Math.sqrt(.75));
      project(brush.ink, i, cue, right, up, toward, height);
      project(brush.light, j, cue, right, up, toward, height);
    },
    end() {
      ink.update();
      light.update();
    },
    dispose() {
      ink.dispose();
      light.dispose();
    },
  };
}
