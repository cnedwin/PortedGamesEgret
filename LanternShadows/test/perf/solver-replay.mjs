// Node-only parity check against the actual act-one rules, without a browser or GPU.
// node test/perf/solver-replay.mjs /path/to/EgretEngine > replay.json
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createAct, stepAct} from '../../src/rules/act.mjs';
import {cloneAnimation, out} from '../../src/rules/clones.mjs';
import {readLevel} from '../../src/rules/level.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
if (!process.argv[2]) throw Error('Expected an Egret Engine repository path');
const base = resolve(process.argv[2], 'Wing/public');
const bonesPath = resolve(base, 'runtime/egret-bones.mjs');
const core = resolve(base, 'vendor/spine/spine-core-4.3.13.min.mjs');
const {createBonesRig, createBonesPlayer} = await import(pathToFileURL(bonesPath));
const adapter = read('./solver-spine.mjs').replace("'lantern-spine-core'", JSON.stringify(pathToFileURL(core).href));
const {createSpineFactory} = await import('data:text/javascript;base64,' + Buffer.from(adapter).toString('base64'));
const json = JSON.parse(read('../../assets/files/wukong.json')), atlas = read('../../assets/files/wukong.atlas');
const rig = createBonesRig(json, atlas);
const act = createAct(readLevel(JSON.parse(read('../../assets/levels/act1.tmj'))));
act.hero.safe = 12;
const dt = 1/60, casts = [];
let started = false;
for (let frame = 0; frame < 550; frame++) {
  const special = !started && act.time >= 1.2;
  if (special) { act.hairs = 30; started = true; }
  stepAct(act, {move: 0, special}, dt / 2);
  stepAct(act, {move: 0}, dt / 2);
  if (act.clones.length)
    casts.push({age:7-act.crowd.left, steps:act.clones.filter(out).map(c => ({id:c.id, ...cloneAnimation(c)}))});
}
if (Math.abs(casts.length - 420) > 1) throw Error('Expected a 7 second cast at 60Hz, got ' + casts.length);
function replay(mix, freezeOutgoing, alignLoops = false) {
  const factory = createSpineFactory(json, atlas, {slotOutput:true, freezeOutgoing, alignLoops});
  const actors = Array.from({length:100}, () => ({bones:createBonesPlayer(rig), spine:factory()}));
  let poses = 0, maxXY = 0, maxUV = 0, events = 0, switches = 0, interrupted = 0, mismatches = 0;
  let rendererExact = true, markersExact = true, topologyExact = true;
  const examples = [], perTransition = {}, dense = {poses:0, mismatches:0, maxXY:0, events:0};
  for (const [frame, {age, steps}] of casts.entries()) for (const {id, name, loop, key} of steps) {
    const pair = actors[id], {bones, spine} = pair;
    if (name !== bones.clip || key !== pair.key) {
      if (bones.clip) switches++;
      if (frame - pair.start < mix / dt) interrupted++;
      pair.start = frame;
      pair.key = key;
      pair.transition = (bones.clip ?? 'start') + '->' + name;
      bones.play(name, {loop, mix, restart:true});
      spine.play(name, {loop, mix, restart:true});
    }
    const a = bones.update(dt), b = spine.update(dt);
    markersExact &&= JSON.stringify(a) === JSON.stringify(b);
    events += a.length;
    const left = bones.pose().draws, right = spine.pose().draws, command = spine.render();
    let worst = 0;
    for (let i = 0; i < left.length; i++) {
      const l = left[i], r = right[i];
      topologyExact &&= l.slot === r.slot && l.attachment === r.attachment && l.page === r.page &&
        l.blend === r.blend && l.color.every((v,k) => v === r.color[k]) &&
        l.triangles.every((v,k) => v === r.triangles[k]);
      for (let j = 0; j < 8; j++) {
        worst = Math.max(worst, Math.abs(l.positions[j] - r.positions[j]));
        maxUV = Math.max(maxUV, Math.abs(l.uvs[j] - r.uvs[j]));
        rendererExact &&= r.positions[j] === command.positions[i*8+j] && r.uvs[j] === command.uvs[i*8+j];
      }
    }
    maxXY = Math.max(worst, maxXY);
    poses++;
    if (age >= 1 && age < 6.5) {
      dense.poses++;
      dense.maxXY = Math.max(dense.maxXY, worst);
      if (worst > 0.001) dense.mismatches++;
      dense.events += a.length;
    }
    if (worst > 0.001) {
      if (examples.length < 5) examples.push({id, frame, transition:pair.transition, offset:frame - pair.start, worst});
      perTransition[pair.transition] = (perTransition[pair.transition] ?? 0) + 1;
      mismatches++;
    }
  }
  for (const {bones, spine} of actors) { bones.dispose(); spine.dispose(); }
  const corrections = actors.reduce((sum, pair) => sum + pair.spine.corrections, 0);
  return {mix, freezeOutgoing, alignLoops, corrections, dense, poses, events, switches, interrupted, rendererExact, markersExact, topologyExact,
    maxXY, maxUV, mismatches, perTransition, examples};
}
const result = {
  inputs:{bones:sha(bonesPath), pose:sha(resolve(base,'runtime/motionforge/pose.mjs')), core:sha(core),
    adapter:sha(new URL('./solver-spine.mjs', import.meta.url))},
  frames:casts.length, dt, trackSha256:createHash('sha256').update(JSON.stringify(casts)).digest('hex'),
  cut:replay(0, false), strictCut:replay(0, false, true), alignedMix:replay(0.05, true),
  strictMix:replay(0.05, true, true), nativeMix:replay(0.05, false)
};
console.log(JSON.stringify(result,null,2));
for (const run of [result.cut, result.strictCut, result.alignedMix, result.strictMix, result.nativeMix]) {
  if (!run.markersExact || !run.rendererExact || !run.topologyExact || run.maxUV > 1e-6 ||
      run.events !== result.cut.events || run.dense.poses !== 33000) process.exitCode = 1;
}
if (!(result.strictCut.maxXY <= 0.001)) process.exitCode = 1;
