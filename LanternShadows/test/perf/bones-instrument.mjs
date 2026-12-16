// The isolated diagnostic build changes only in-memory source strings.
import fs from 'node:fs';
import path from 'node:path';
import {targets, profileTarget, transformSource as baseTransform} from './engine-instrument.mjs';

function one(source, before, after) {
  const i = source.indexOf(before);
  if (i < 0 || i !== source.lastIndexOf(before)) throw Error('Expected one anchor: ' + before.slice(0, 200));
  return source.slice(0, i) + after + source.slice(i + before.length);
}

// Serialized into the browser build. Reference equality detects actual shared
// pose objects without changing playback or sampling the same actor twice.
export function createBonesProbe(profile) {
  let seen, frame;
  const round = (_, n) => typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 1e6) / 1e6 : n;
  function digest(h, value, replacer) {
    const text = JSON.stringify(value, replacer);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function time(name, fn) {
    if (!frame) return fn();
    const start = performance.now();
    try { return fn(); }
    finally {
      frame.timings[name] = (frame.timings[name] ?? 0) + (performance.now() - start);
      frame.timingCounts[name] = (frame.timingCounts[name] ?? 0) + 1;
    }
  }
  return {
    time,
    begin() {
      if (!profile.active) return;
      seen = new Set();
      frame = {
        checkpoint:profile.checkpoint, samples:0, sharedPoses:0, sharedMeshes:0,
        events:0, eventDigest:2166136261, eventRoundedDigest:2166136261,
        semanticDigest:2166136261, semanticRoundedDigest:2166136261, semanticTickSum:0, semanticInstances:0,
        timings:{}, timingCounts:{}
      };
    },
    update(actor, dt) {
      const events = time('bones.player.update', () => actor.update(dt));
      if (frame && events.length) {
        frame.events += events.length;
        const record = [frame.timingCounts['bones.player.update'], events];
        frame.eventDigest = digest(frame.eventDigest, record);
        frame.eventRoundedDigest = digest(frame.eventRoundedDigest, record, round);
      }
      return events;
    },
    pose(actor, tickId) {
      const pose = time('bones.player.pose', () => actor.pose());
      if (!frame) return pose;
      frame.samples++;
      if (seen.has(pose)) frame.sharedPoses++;
      seen.add(pose);
      if (frame.checkpoint) time('bones.checkpoint.digest', () => {
        const record = [actor.clip, actor.time, pose.bones, pose.draws];
        frame.semanticDigest = digest(frame.semanticDigest, record);
        frame.semanticRoundedDigest = digest(frame.semanticRoundedDigest, record, round);
        frame.semanticTickSum += tickId;
        frame.semanticInstances++;
      });
      return pose;
    },
    meshHit() { if (frame) frame.sharedMeshes++; },
    end() {
      if (frame) profile.bonesProfile(frame);
      frame = seen = null;
    }
  };
}

function deepLoop(s) {
  const running = "    if (state !== 'running')\n            return;";
  s = one(s, running, running + '\n        __lanternBonesQA.begin();');
  const close = '}finally{if(__lpT_engine_frame_cpu!==undefined)';
  s = one(s, close, '}finally{__lanternBonesQA.end();if(__lpT_engine_frame_cpu!==undefined)');
  return 'const __lanternBonesQA=globalThis.__lanternBonesQA=(' + createBonesProbe.toString() + ')(globalThis.__lanternDenseProfile);\n' + s;
}

function deepPuppets(s) {
  // "unshared" bypasses this game's per-tick sample cache. All other paths,
  // including layers, transitions, event windows and geometry, stay in use.
  s = one(s, 'sample(rig, options) {',
    'sample(rig, options) { if (globalThis.__lanternDenseProfile.mode === "unshared") return rig.pose(options);');
  s = one(s, 'const events = actor.update(dt);',
    'const qa = globalThis.__lanternBonesQA; const events = qa.update(actor, dt);');
  s = one(s, 'if (meshes.has(pose)) return meshes.get(pose);',
    'if (meshes.has(pose)) { globalThis.__lanternBonesQA.meshHit(); return meshes.get(pose); }');
  s = one(s, 'const data = mesh(actor.pose());',
    'const sample = qa.pose(actor, tick.tickId); const data = qa.time("bones.mesh.geometry", () => mesh(sample));');
  s = one(s, 'if (binding) binding.prepare(lease, data).commit();',
    'if (binding) { const prepared = qa.time("bones.mesh.prepare", () => binding.prepare(lease, data)); qa.time("bones.mesh.commit", () => prepared.commit()); }');
  return one(s, 'binding = Mesh2D.createBinding(lease, data);',
    'binding = qa.time("bones.mesh.create", () => Mesh2D.createBinding(lease, data));');
}

export function transformSource(relative, input, {compact=false}={}) {
  const source = baseTransform(relative, input, {compact, backpressure:true});
  if (profileTarget(relative) === targets[0]) return deepLoop(source);
  if (relative === 'src/puppets.mjs') return deepPuppets(source);
  return source;
}

export function instrumentEnginePlugin({root, compact=false}) {
  const absolute = path.resolve(root);
  return { name:'lantern-isolated-bones-profiler', setup(build) {
    build.onLoad({filter:/\.(js|mjs)$/}, args => {
      const relative = path.relative(absolute,args.path).replaceAll('\\','/');
      if (!targets.includes(profileTarget(relative))) return;
      return {contents:transformSource(relative,fs.readFileSync(args.path,'utf8'),{compact}),loader:'js',resolveDir:path.dirname(args.path)};
    });
  }};
}
