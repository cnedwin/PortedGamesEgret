// Isolated CPU benchmark. No GPU, game loop, pose sharing, baked frames, mesh
// submission, resource decode or output-format conversion in the measured pair.
import { createBonesRig, createBonesPlayer } from 'lantern-bones';
import { createBonesRig as createTimedRig, phase } from 'lantern-profile-pose';
import { createSpineFactory } from './solver-spine.mjs';
import wukong from '../../assets/files/wukong.json';
import atlas from '../../assets/files/wukong.atlas';

const dt = 1 / 60;
const plan = [
  // Base clip, steps, loop, optional staff layer change.
  ['run', 37, true, 'held'],
  ['attack1', 21, false],
  ['attack2', 22, false, 'bare'],
  ['attack3', 34, false],
  ['dash', 9, false],
  ['run', 25, true, 'held'],
  ['idle', 20, true]
];
const frames = plan.flatMap(([clip, length, loop, layer]) =>
  Array.from({length}, (_, frame) => ({clip, loop, frame, layer})));
const requireMatch = (ok, message) => { if (!ok) throw Error(message); };
const now = () => performance.now();
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const median = values => {
  const sorted = values.slice().sort((a, b) => a - b), n = sorted.length;
  return (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2;
};

function change(actor, step, test) {
  actor.play(step.clip, {loop: step.loop, mix: test.mix, restart: true});
  if (test.layers && step.layer)
    requireMatch(actor.setLayers([{animation: step.layer}]), 'Cannot apply staff layer');
}

// Test every frame of the timed sequence outside the timed loop. Both emit
// four corners per slot in the same order, in skeleton space (y up).
function verify(rig, factory, test) {
  const bones = createBonesPlayer(rig), spine = factory();
  const events = [], differing = [];
  let world = 0, xy = 0, uv = 0, sum2 = 0, samples = 0;
  let bonesSum = 0, spineSum = 0;
  const slots = rig.slots.length, epsilon = 0.001;
  for (let f = 0; f < frames.length; f++) {
    const step = frames[f];
    if (!step.frame) { change(bones, step, test); change(spine, step, test); }
    const left = bones.update(dt), right = spine.update(dt);
    requireMatch(bones.clip === spine.clip && Math.abs(bones.time - spine.time) < 1e-6, 'Clip clock at ' + f);
    requireMatch(JSON.stringify(left) === JSON.stringify(right), 'Marker mismatch at ' + f);
    for (const marker of left) events.push({frame: f + 1, ...marker});
    const pose = bones.pose(), cmd = spine.render(), skeleton = spine.skeleton;
    const regions = test.slotOutput ? spine.pose().draws : null;
    requireMatch(pose.bones.length === skeleton.bones.length && pose.draws.length === slots &&
      cmd && !cmd.next && cmd.numVertices === slots * 4 && cmd.numIndices === slots * 6 &&
      cmd.blendMode === 0, 'Unexpected topology at ' + f);
    let frameMax = 0;
    for (let i = 0; i < pose.bones.length; i++) {
      const b = pose.bones[i], s = skeleton.bones[i];
      requireMatch(b.name === s.data.name, 'Unexpected bone order');
      for (const key of ['a', 'b', 'c', 'd', 'worldX', 'worldY'])
        world = Math.max(world, Math.abs(b[key] - s.appliedPose[key]));
    }
    for (let i = 0; i < slots; i++) {
      const draw = pose.draws[i], slot = skeleton.drawOrder.appliedPose[i];
      requireMatch(draw.slot === slot.data.name && draw.attachment === slot.appliedPose.attachment.name &&
        draw.blend === 'normal' && draw.vertexCount === 4 && draw.page === 0 &&
        draw.color.every(c => c === 1), 'Unexpected region at ' + f);
      if (regions) {
        const region = regions[i];
        requireMatch(region.slot === draw.slot && region.attachment === draw.attachment &&
          region.color.every(c => c === 1) && region.page === draw.page && region.blend === draw.blend &&
          region.positions.every((v, j) => v === cmd.positions[i*8+j]) &&
          region.uvs.every((v, j) => v === cmd.uvs[i*8+j]) &&
          region.triangles.every((v, j) => v + i*4 === cmd.indices[i*6+j]), 'Spine region vs renderer at ' + f);
      }
      for (let j = 0; j < 4; j++)
        requireMatch(cmd.colors[4*i+j] === 0xffffffff && cmd.darkColors[4*i+j] === 0, 'Unexpected tint');
      for (let j = 0; j < 6; j++)
        requireMatch(draw.triangles[j] + i*4 === cmd.indices[i*6+j], 'Unexpected indices');
      for (let j = 0; j < 8; j++) {
        const error = Math.abs(draw.positions[j] - cmd.positions[i*8+j]);
        uv = Math.max(uv, Math.abs(draw.uvs[j] - cmd.uvs[i*8+j]));
        frameMax = Math.max(frameMax, error);
        sum2 += error * error;
        samples++;
      }
    }
    xy = Math.max(xy, frameMax);
    if (frameMax > epsilon) differing.push({frame: f + 1, clip: step.clip, maxXY: frameMax});
    bonesSum += pose.draws[f % slots].positions[f % 8];
    spineSum += cmd.positions[(f % slots)*8 + f%8];
  }
  bones.dispose();
  spine.dispose();
  requireMatch(events.length === 3 && events.every((e, i) =>
    e.name === 'hit' && e.clip === 'attack' + (i + 1)), 'Expected all three hit markers');
  const equivalent = xy <= epsilon && world <= epsilon && uv <= 1e-6;
  return {equivalent, epsilon, maxWorld: world, maxXY: xy, rmsXY: Math.sqrt(sum2 / samples),
    maxUV: uv, samples, differing, events, checksum: {bones: bonesSum, spine: spineSum}};
}

function batch(side, make, count, test, reference, diagnostic) {
  const actors = Array.from({length: count}, () => make());
  const isBones = side === 'bones', usePose = isBones || test.slotOutput, slots = wukong.slots.length;
  let total = 0, events = 0, animate = 0, world = 0, vertices = 0;
  const start = now();
  for (let f = 0; f < frames.length; f++) {
    const step = frames[f], index = f % slots, corner = f % 8;
    for (const actor of actors) {
      if (!diagnostic) {
        if (!step.frame) change(actor, step, test);
        events += actor.update(dt).length;
        total += usePose ? actor.pose().draws[index].positions[corner] : actor.render().positions[index*8+corner];
        continue;
      }
      // The phase clocks only run in separate diagnostic passes. Egret's pose
      // method fuses the stages, so this pass uses a second in-memory module.
      const t = now();
      if (!step.frame) change(actor, step, test);
      let a, b;
      if (isBones) {
        events += actor.update(dt).length;
        total += actor.pose().draws[index].positions[corner];
        a = phase.world;
        b = phase.vertices;
      } else {
        events += actor.animate(dt).length;
        a = now();
        actor.world();
        b = now();
        total += usePose ? actor.pose().draws[index].positions[corner] : actor.render().positions[index*8+corner];
      }
      animate += a - t;
      world += b - a;
      vertices += now() - b;
    }
  }
  const ms = now() - start;
  for (const actor of actors) actor.dispose();
  requireMatch(events === reference.events.length * count, 'Timed event count mismatch');
  requireMatch(Math.abs(total / count - reference.checksum[side]) < 1e-5, 'Timed pose checksum mismatch');
  requireMatch(ms > 0, 'Batch too short for this timer, increase actor count');
  const us = 1000 / (frames.length * count);
  return {ms, usPerPose: ms * us, events, checksum: total,
    ...(diagnostic && {stageUs: {animation: animate * us, world: world * us, vertices: vertices * us}})};
}

function summary(rows, diagnosis) {
  function side(name) {
    const values = rows.map(row => row[name].usPerPose);
    const result = {medianUs: median(values), minUs: Math.min(...values), maxUs: Math.max(...values)};
    if (diagnosis.length) {
      result.stageMedianUs = {};
      for (const key of ['animation', 'world', 'vertices'])
        result.stageMedianUs[key] = median(diagnosis.map(row => row[name].stageUs[key]));
    }
    return result;
  }
  const ratios = rows.map(row => row.bones.ms / row.spine.ms);
  return {bones: side('bones'), spine: side('spine'), pairedBonesOverSpine: median(ratios),
    bonesFasterPairs: ratios.filter(v => v < 1).length};
}

async function measure({actors = 100, rounds = 6, warmup = 2, stages = 2, layers = false, spineFirst = false, slotOutput = true} = {}) {
  for (const n of [actors, rounds, warmup, stages])
    requireMatch(Number.isSafeInteger(n) && n >= 0, 'Counts must be non-negative integers');
  requireMatch(actors && rounds && warmup, 'Use at least one actor, pair and warmup');
  const rig = createBonesRig(wukong, atlas), spine = createSpineFactory(wukong, atlas, {slotOutput});
  const timed = stages ? createTimedRig(wukong, atlas) : null;
  const clips = spine.data.animations.map(({name, duration}) => ({name, duration}));
  requireMatch(JSON.stringify(clips) === JSON.stringify(rig.animations), 'Animation durations differ');
  const results = {
    protocol: 'lantern-wukong-solver/2', inputs: SOLVER_INPUTS,
    platform: globalThis.navigator?.userAgent ?? 'unknown',
    settings: {actors, rounds, warmup, stages, layers, spineFirst, slotOutput, dt, plan, frames: frames.length},
    rig: {bones: rig.bones.length, slots: rig.slots.length, vertices: rig.slots.length * 4, clips},
    nativeMix: verify(rig, createSpineFactory(wukong, atlas, {freezeOutgoing: false, slotOutput}), {mix: 0.05, layers, slotOutput})
  };
  for (const name of ['cut', 'mix']) {
    const test = {mix: name === 'cut' ? 0 : 0.05, layers, slotOutput};
    const parity = verify(rig, spine, test);
    requireMatch(parity.equivalent, name + ' failed parity: ' + JSON.stringify(parity));
    const rows = [], diagnosis = [];
    for (const diagnostic of [false, true]) {
      if (diagnostic && !stages) continue;
      const factory = {bones: () => createBonesPlayer(diagnostic ? timed : rig), spine};
      for (let i = -(diagnostic ? 1 : warmup); i < (diagnostic ? stages : rounds); i++) {
        const reverse = Boolean((i + Number(spineFirst) + Number(name === 'mix')) & 1);
        const order = reverse ? ['spine', 'bones'] : ['bones', 'spine'];
        const row = {order};
        for (const side of order) {
          globalThis.lanternSolverStatus = {name, diagnostic, pair: i + 1, side};
          await pause();
          row[side] = batch(side, factory[side], actors, test, parity, diagnostic);
        }
        if (i >= 0) (diagnostic ? diagnosis : rows).push(row);
      }
    }
    results[name] = {parity, summary: summary(rows, diagnosis), rows, diagnosis};
  }
  return results;
}

let running = false;
globalThis.runLanternSolver = async options => {
  if (running) throw Error('A solver run is already active');
  running = true;
  try {
    const result = await measure(options);
    globalThis.lanternSolverStatus = {done: true};
    return result;
  } catch (error) {
    globalThis.lanternSolverStatus = {error: String(error)};
    throw error;
  } finally {
    running = false;
  }
};
