import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { createMotion } from '../src/view/motion.mjs';
import { dot, len, lerp3, sub } from '../src/view/rig.mjs';
const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { createFigure } = await import('../src/view/figure.mjs');
const read = file => readFileSync(new URL('../assets/' + file, import.meta.url));

// Use the flexed mesh, including the inside of the curve. Both ends can
// miss the character while the middle of the limb goes through her skirt.
function legClearance({ rig, held }) {
  const at = name => rig.bone(name).getWorldPosition();
  const legs = ['l', 'r'].map(side => {
    const hip = at('thigh_' + side), knee = at('calf_' + side);
    const axis = sub(knee, hip);
    return { hip, knee, axis, length2: dot(axis, axis) };
  });
  let minimum = Infinity;
  for (const mesh of held.bow.node.children) {
    const points = mesh.geometry.getAttribute('position').data;
    for (let i = 0; i < points.length; i += 3) {
      if (points[i + 1] >= 0) continue;
      const point = mesh.localToWorld([0, 0, 0], points.subarray(i, i + 3));
      for (const { hip, knee, axis, length2 } of legs) {
        const t = Math.min(1, Math.max(0, dot(sub(point, hip), axis) / length2));
        const radius = .15 - .04 * t;
        minimum = Math.min(minimum, len(sub(point, lerp3(hip, knee, t))) - radius);
      }
    }
  }
  assert.ok(Number.isFinite(minimum));
  return minimum;
}

for (const level of ['high', 'mid', 'low']) {
  test('Archer ' + level + ' lower bow limb stays outside the skirt and legs', async () => {
    const body = await loadGltf3D(read('characters/archer-' + level + '.glb'), {
      decodeImage: async () => ({ data: new Uint8Array(4), width: 1, height: 1 })
    });
    const data = read('motion/archer.bin');
    const motion = createMotion(JSON.parse(read('motion/archer.json')),
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
    const figure = createFigure({ regiment: 'archer', body, motion, height: 1.76, world: new Scene3D() });
    const game = createFight({ hero: { regiment: 'archer' }, foes: [{ regiment: 'tiger' }], precision: true });
    try {
      for (let i = 0; i < 370; i++) {
        const move = i >= 45 && i < 146 ? [Math.sin(i / 14), Math.cos(i / 14)] : [0, 0];
        const pitch = .04 - .69 * Math.min(1, Math.max(0, (i - 168) / 28));
        step(game, { hero: { move, step: i === 78, sprint: true, face: Math.PI,
          attack: (i >= 150 && i < 212) || (i >= 283 && i < 342), aim: { yaw: Math.PI, pitch } } });
        figure.update(game.hero, game, TICK);
        figure.holder.updateWorldMatrices(true);
        if (i === 93) assert.ok(game.hero.act?.air > 0);
        if (i === 205 || i === 338) assert.ok(game.hero.draw);
        const gap = legClearance(figure);
        assert.ok(gap > 0, 'tick ' + (i + 1) + ', gap ' + gap);
      }
    } finally { figure.dispose(); }
  });
}
