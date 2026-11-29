import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createMotion } from '../src/view/motion.mjs';
import { createClosedLocomotionSampler, createLocomotionBlend, GAIT_NAMES } from '../src/view/locomotion-blend.mjs';

const TICK = 1 / 60;
const loadMotion = id => {
  const bytes = readFileSync(new URL(`../assets/motion/${id}.bin`, import.meta.url));
  const index = JSON.parse(readFileSync(new URL(`../assets/motion/${id}.json`, import.meta.url)));
  return createMotion(index, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
};
const moving = (blend, amount, dt = TICK, ordinary = true) =>
  blend.update(amount > 0 ? 1 : 0, 0, 0, 0, 0, amount, dt, ordinary);
const angularGap = (motion, a, b) => {
  const maxima = { upper: 0, lower: 0 };
  for (let i = 0; i < motion.bones.length; i++) {
    let dot = 0, aa = 0, bb = 0;
    for (let j = 0; j < 4; j++) {
      const x = a[i * 4 + j], y = b[i * 4 + j];
      dot += x * y; aa += x * x; bb += y * y;
    }
    const angle = 2 * Math.acos(Math.min(1, Math.abs(dot / Math.sqrt(aa * bb)))) * 180 / Math.PI;
    const group = /pelvis|thigh|calf|foot|ball/.test(motion.bones[i]) ? 'lower' : 'upper';
    maxima[group] = Math.max(maxima[group], angle);
  }
  return maxima;
};
const mergeMax = (a, b) => {
  a.upper = Math.max(a.upper, b.upper); a.lower = Math.max(a.lower, b.lower);
};

test('ordinary stopping starts more gently across every existing full-body neutral capture and settles on the authored idle', t => {
  for (const id of ['yulin', 'tiger', 'vanguard', 'plume', 'archer']) {
    const motion = loadMotion(id), sample = createClosedLocomotionSampler(motion);
    const gait = motion.pose(), idle = motion.pose();
    const rawPeak = { upper: 0, lower: 0 }, nextPeak = { upper: 0, lower: 0 };
    const rawFirst = { upper: 0, lower: 0 }, nextFirst = { upper: 0, lower: 0 };
    const makePose = (out, idleTime, weight) => {
      sample('idle', idleTime, out);
      motion.blend(out, gait, weight);
    };
    let oldHip = 0, nextHip = 0;
    for (const name of GAIT_NAMES) for (let phase = 0; phase < 20; phase++) {
      sample(name, phase / 20 * motion.duration(name), gait);
      const state = createLocomotionBlend();
      const original = moving(state, 1);
      const weights = original.weights;
      const raw = motion.pose(), next = motion.pose(), prevRaw = motion.pose(), prevNext = motion.pose();
      makePose(prevRaw, .43, 1); prevNext.set(prevRaw);
      for (let i = 1; i <= 30; i++) {
        const result = moving(state, 0);
        assert.strictEqual(result, original);
        assert.strictEqual(result.weights, weights, 'ordinary settling must not allocate a new pose or weights per frame');
        const time = .43 + i * TICK * .9;
        makePose(raw, time, Math.exp(-22 * i * TICK));
        makePose(next, time, result.moving);
        const a = angularGap(motion, prevRaw, raw), b = angularGap(motion, prevNext, next);
        if (i === 1) { mergeMax(rawFirst, a); mergeMax(nextFirst, b); }
        mergeMax(rawPeak, a); mergeMax(nextPeak, b);
        const h = motion.bones.length * 4;
        const step = (p, q) => Math.hypot(p[h] - q[h], p[h + 1] - q[h + 1], p[h + 2] - q[h + 2]);
        oldHip = Math.max(oldHip, step(raw, prevRaw));
        nextHip = Math.max(nextHip, step(next, prevNext));
        prevRaw.set(raw); prevNext.set(next);
      }
      assert.equal(original.moving, 0, `${id}/${name}: the settling tail did not finish`);
      sample('idle', .43 + 30 * TICK * .9, idle);
      assert.deepEqual(next, idle, `${id}/${name}: final sampled pose changed`);
    }
    for (const group of ['upper', 'lower']) {
      assert(nextFirst[group] < rawFirst[group] * .65, `${id}/${group}: first frame ${rawFirst[group]} -> ${nextFirst[group]}`);
      assert(nextPeak[group] < rawPeak[group] * .9, `${id}/${group}: later maximum moved rather than improved`);
    }
    assert(nextHip < oldHip * .9, `${id}: hip interpolation peak increased`);
    t.diagnostic(`${id}: first upper ${rawFirst.upper.toFixed(2)}° -> ${nextFirst.upper.toFixed(2)}°, lower ${rawFirst.lower.toFixed(2)}° -> ${nextFirst.lower.toFixed(2)}°; whole transition maxima upper ${rawPeak.upper.toFixed(2)}° -> ${nextPeak.upper.toFixed(2)}°, lower ${rawPeak.lower.toFixed(2)}° -> ${nextPeak.lower.toFixed(2)}°; sampled hip delta ${oldHip.toFixed(4)} -> ${nextHip.toFixed(4)}`);
  }
});

test('settling is stable under frame subdivision and zero time, keeps the earlier settling duration', () => {
  const a = createLocomotionBlend(), b = createLocomotionBlend();
  const original = moving(a, 1); moving(b, 1);
  const first = moving(a, 0).moving;
  assert(first > Math.exp(-22 * TICK) + .1, 'the first neutral stop frame remains abrupt');
  assert.equal(moving(a, 0, 0).moving, first);
  for (let i = 0; i < 5; i++) moving(a, 0);
  for (let i = 0; i < 3; i++) moving(b, 0, 1 / 30);
  assert(Math.abs(original.moving - moving(b, 0, 0).moving) < 1e-12);
  assert(original.moving >= .07 && original.moving <= .14, 'settling has lost the earlier approximate 90% duration');
  for (let i = 0; i < 24; i++) moving(a, 0);
  for (let i = 0; i < 12; i++) moving(b, 0, 1 / 30);
  assert.equal(original.moving, 0); assert.equal(moving(b, 0, 0).moving, 0);
});

test('ordinary starts, direction mixing, first neutral reentry and every bypass retain the earlier calculation', () => {
  const blend = createLocomotionBlend();
  moving(blend, 0);
  const first = moving(blend, .7).moving;
  assert.equal(first, .7 * (1 - Math.exp(-20 * TICK)));
  // A non-neutral caller is never mixed with an earlier display pose.
  const raw = blend.update(.2, .1, .3, .4, .6, .87, TICK, false);
  assert.equal(raw.moving, .87);
  assert.deepEqual([...raw.weights], [.2 * (1 - .6), .2 * .6, .1, .3, .4]);
  const reentry = moving(blend, 0);
  assert.equal(reentry.moving, .87 + (0 - .87) * (1 - Math.exp(-22 * TICK)));
  moving(blend, 0); // now use the dedicated stop envelope
  const stopped = raw.moving;
  const restarted = moving(blend, .95);
  assert.equal(restarted.moving, stopped + (.95 - stopped) * (1 - Math.exp(-20 * TICK)));
  const existing = [...restarted.weights];
  const turned = blend.update(0, 0, .8, 0, 0, .95, TICK, true);
  const mix = 1 - Math.exp(-18 * TICK);
  assert.deepEqual([...turned.weights], existing.map((v, i) => v + ((i === 3 ? .8 : 0) - v) * mix));
  assert.equal(moving(blend, .3, TICK, false).moving, .3);
});
