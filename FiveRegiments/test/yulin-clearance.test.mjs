import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { createMotion } from '../src/view/motion.mjs';
import { dot, len, lerp3, sub, unit, cross } from '../src/view/rig.mjs';

const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { createFigure } = await import('../src/view/figure.mjs');
const read = file => readFileSync(new URL('../assets/' + file, import.meta.url));
const directions = ['R', 'UR', 'O', 'UL', 'L', 'DL', 'T', 'DR'];

async function fixture(level, precision) {
  const body = await loadGltf3D(read('characters/yulin-' + level + '.glb'), {
    decodeImage: async () => ({ data: new Uint8Array(4), width: 1, height: 1 })
  });
  const data = read('motion/yulin.bin');
  const motion = createMotion(JSON.parse(read('motion/yulin.json')),
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  const figure = createFigure({ regiment: 'yulin', body, motion, world: new Scene3D() });
  const game = createFight({ hero: { regiment: 'yulin' }, foes: [{ regiment: 'tiger' }], precision });
  const tick = (input = {}) => {
    step(game, { hero: { face: 0, ...input } });
    figure.update(game.hero, game, TICK);
    figure.holder.updateWorldMatrices(true);
    return clearance(figure.held);
  };
  return { figure, game, tick };
}

// Sample the full prop from the hand to its tip in the rendered shield's
// frame. The trail begins 35% along the prop and misses the original clip.
function clearance({ sabre, shield }) {
  const point = (obj, y) => obj.node.localToWorld([0, 0, 0], [0, y, 0]);
  const origin = point(shield, 0), normal = unit(sub(point(shield, 1), origin));
  const base = sub(point(sabre, 0), origin), tip = sub(point(sabre, sabre.length), origin);
  let minimum = Infinity;
  for (let i = 0; i <= 96; i++) {
    const p = lerp3(base, tip, i / 96);
    const r = len(cross(p, normal)), y = dot(p, normal);
    // Convex cap plus rim, with a separate allowance for the raised centre.
    const cap = r < .08 ? .145 : Math.max(.04, .032 + .07 * Math.cos(Math.min(.4, r) * Math.PI / .8));
    minimum = Math.min(minimum, Math.max(r - .412, -y, y - cap));
  }
  return minimum;
}

for (const level of ['high', 'mid', 'low']) {
  test('Yulin ' + level + ' ready pose clears the shield from the first frame through locomotion', async () => {
    for (const precision of [true, false]) {
      const { figure, tick } = await fixture(level, precision);
      try {
        for (let i = 0; i < 120; i++) {
          const gap = tick(i < 45 ? {} : { move: [Math.sin(i / 16), Math.cos(i / 16)] });
          assert.ok(gap > .025, 'tick ' + (i + 1) + ', precision ' + precision + ', gap ' + gap);
        }
      } finally { figure.dispose(); }
    }
  });
}

test('Yulin clears the shield as each guard and cut settles back into ready', async () => {
  const { figure, game, tick } = await fixture('mid', true);
  try {
    for (const direction of directions) {
      const line = direction.at(-1);
      for (let i = 0; i < 42; i++) {
        const gap = tick(i < 19 ? { guard: true, guardDirection: direction, guardLine: line, line } : {});
        if (i === 13) assert.equal(game.hero.guard, true);
        assert.ok(gap > .025, direction + ' guard tick ' + i + ', gap ' + gap);
      }
      for (let i = 0; i < 78; i++) {
        const gap = tick({ line, meleeLine: line, meleeDirection: direction, meleeRelease: true, meleeDown: i === 0, meleeUp: i === 23 });
        if (i === 12) assert.equal(game.hero.act?.direction, direction);
        assert.ok(gap > .025, direction + ' cut tick ' + i + ', gap ' + gap);
      }
    }
  } finally { figure.dispose(); }
});

test('Yulin keeps the moving right swing outside the shield during follow-through', async () => {
  for (const precision of [true, false]) {
    const { figure, game, tick } = await fixture('low', precision);
    try {
      for (const direction of precision ? ['R', 'UR'] : ['R']) {
        for (let i = -30; i < 70; i++) {
          const gap = tick({ move: [0, 1], line: 'R', meleeLine: 'R', meleeDirection: direction,
            meleeRelease: true, meleeDown: i === 0, meleeUp: i === 23 });
          if (i === 12) assert.equal(game.hero.act?.kind, 'swing');
          assert.ok(gap > .025, direction + ' moving tick ' + i + ', gap ' + gap);
        }
      }
    } finally { figure.dispose(); }
  }
});

test('Yulin charge keeps the shield clear of the right hand prop after a guard', async () => {
  const { figure, game, tick } = await fixture('high', true);
  try {
    for (let frame = 1; frame <= 90; frame++) {
      const gap = tick({ guard: frame >= 9 && frame < 24, skill: frame === 28 ? 0 : -1 });
      if (frame === 39) assert.equal(game.hero.act?.id, 'charge');
      assert.ok(gap > .025, 'frame ' + frame + ', gap ' + gap);
    }
  } finally { figure.dispose(); }
});
