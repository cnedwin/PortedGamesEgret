import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { createMotion } from '../src/view/motion.mjs';
import { dot, len, qinv, qrot, sub, unit } from '../src/view/rig.mjs';
const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { createFigure } = await import('../src/view/figure.mjs');

const dirs = ['R', 'UR', 'O', 'UL', 'L', 'DL', 'T', 'DR'];
const read = name => readFileSync(new URL('../assets/' + name, import.meta.url));

async function fixture(regiment, lod = 'high') {
  const body = await loadGltf3D(read('characters/' + regiment + '-' + lod + '.glb'), {
    decodeImage: async () => ({ data: new Uint8Array(4), width: 1, height: 1 })
  });
  const data = read('motion/' + regiment + '.bin');
  const motion = createMotion(JSON.parse(read('motion/' + regiment + '.json')),
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  const figure = createFigure({ regiment, body, motion, world: new Scene3D(), height: regiment === 'yulin' ? 1.8 : 1.77 });
  const game = createFight({ hero: { regiment }, foes: [{ regiment: 'tiger' }], precision: true });
  const man = game.hero;
  Object.assign(man, { x: 0, z: 0, face: 0 });
  Object.assign(game.men[1], { x: 0, z: 9 });
  const { rig } = figure;
  const forward = qrot(qinv(rig.world('head').r), rig.dirToRig([0, 0, 1]));
  const gaze = () => rig.dirToBody(qrot(rig.world('head').r, forward));
  const at = name => Array.from(rig.bone(name).getWorldPosition());
  const tick = (input = {}) => {
    step(game, { hero: { face: 0, ...input } });
    figure.update(man, game, TICK);
    figure.holder.updateWorldMatrices(true);
  };
  for (let i = 0; i < 25; i++) tick();
  return { man, figure, at, tick, gaze };
}

for (const regiment of ['yulin', 'tiger']) {
  test(regiment + ' reads all eight motions from the first tick, crosses centre and stays planted', async () => {
    const { figure, man, at, tick } = await fixture(regiment);
    const { rig, held } = figure;
    try {
      const loaded = [];
      const contacts = [];
      const model = held[man.r.weapon];
      for (const direction of dirs) {
        const label = regiment + ' ' + direction;
        const line = direction.at(-1);
        const start = [at('ball_l'), at('ball_r')];
        let wrist = at('hand_r'), elbow = at('lowerarm_r');
        for (let i = 0; i < 92; i++) {
          tick({ line, meleeLine: line, meleeDirection: direction, meleeRelease: true, meleeDown: i === 0, meleeUp: i === 23 });
          if (!i) {
            assert.equal(man.act?.direction, direction);
            assert.ok(len(sub(at('hand_r'), wrist)) > .008, label + ' first motion');
          }
          if (i === 22) {
            assert.equal(man.act?.awaitingRelease, true);
            loaded.push(figure.blade()[1]);
          }
          if (man.act?.struck && man.act.t === man.act.strikeAt) {
            const [base, tip] = figure.blade();
            assert.ok(Math.abs(tip[0]) < .12, label + ' crossing centred');
            assert.ok(dot(unit(sub(tip, base)), [0, 0, 1]) > .85, label + ' crossing direction');
            contacts.push(tip);
          }
          const grip = model.node.localToWorld([0, 0, 0], model.grip ?? [0, 0, 0]);
          const palm = rig.bone('hand_r').localToWorld([0, 0, 0], rig.hands.r.grip);
          assert.ok(len(sub(grip, palm)) < .004, label + ' grip');
          assert.ok(len(sub(at('ball_l'), start[0])) < .008 && len(sub(at('ball_r'), start[1])) < .008, label + ' foot slip');
          const w = at('hand_r'), e = at('lowerarm_r');
          assert.ok(len(sub(w, wrist)) < .22 && len(sub(e, elbow)) < .21, label + ' arm continuity');
          wrist = w;
          elbow = e;
        }
        assert.equal(man.act, null, label + ' recovered');
      }
      assert.equal(contacts.length, dirs.length);
      for (let i = 0; i < loaded.length; i++) {
        for (let j = 0; j < i; j++) assert.ok(len(sub(loaded[i], loaded[j])) > .38, dirs[i] + '/' + dirs[j] + ' overlap');
      }
      for (const side of ['L', 'R']) {
        const atLoad = d => loaded[dirs.indexOf(d)][1];
        const atCross = d => contacts[dirs.indexOf(d)][1];
        assert.ok(atLoad('U' + side) > atLoad(side) + .35 && atLoad('D' + side) < atLoad(side) - .35);
        assert.ok(atCross('U' + side) < atCross(side) - .09 && atCross('D' + side) > atCross(side) + .09);
      }
    } finally { figure.dispose(); }
  });

  test(regiment + ' low LOD keeps gaze level, holds each guard distinctly and releases a planted step', async () => {
    const { figure, at, tick, gaze, man } = await fixture(regiment, 'low');
    try {
      for (let i = 0; i < 180; i++) {
        tick();
        assert.ok(gaze()[2] > .975, 'looking away from the duel');
        for (const side of ['l', 'r']) assert.ok(Math.abs(at('ball_' + side)[1] - .022) < .004, 'floating toe');
      }
      const positions = [];
      for (const direction of dirs) {
        const line = direction.at(-1);
        for (let i = 0; i < 16; i++) tick({ guard: true, guardDirection: direction, guardLine: line, line });
        const wrist = at(regiment === 'yulin' ? 'hand_l' : 'hand_r');
        for (const other of positions) assert.ok(len(sub(wrist, other)) > .10, direction + ' guard indistinct');
        positions.push(wrist);
      }
      let previous = at('ball_l'), planted = 0, stride = 0;
      for (let i = 0; i < 180; i++) {
        tick({ move: [0, 1.33 / man.r.speed] });
        const foot = at('ball_l');
        const displacement = len(sub(foot, previous));
        if (displacement < .004 && foot[1] < .06) planted++;
        if (displacement > .035) stride++;
        previous = foot;
      }
      assert.ok(planted > 10 && stride > 10, 'the support foot should plant, then travel');
      for (let i = 0; i < 35; i++) tick();
      assert.ok(Math.abs(at('ball_l')[1] - .022) < .004 && Math.abs(at('ball_r')[1] - .022) < .004);
    } finally { figure.dispose(); }
  });
}
