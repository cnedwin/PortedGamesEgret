import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {createBonesPlayer,createBonesRig} from '../src/bones-runtime/egret-bones.mjs';
import {instrumentEnginePlugin as engine} from './perf/engine-instrument.mjs';
import {instrumentEnginePlugin as bones} from './perf/bones-instrument.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const targets = {
  'vendor/engine/dist/web/platform/BrowserFrameLoop.js': ['engine.frame.cpu', 'engine.frame.render', 'backpressure?.('],
  'vendor/engine/dist/web/play/BrowserPlay.js': ['engine.ui.views', 'engine.ui.labels'],
  'vendor/engine/dist/web/platform/BrowserSemantics.js': ['engine.ui.semantics.projection'],
  'vendor/engine/dist/core/Engine.js': ['engine.frame.capture'],
  'vendor/engine/dist/web/webgl2/WebGL2Host.js': ['engine.webgl2.prepare.geometry', 'engine.webgl2.prepare.batch', 'engine.webgl2.prepare.texture', 'engine.webgl2.upload', 'engine.webgl2.draw'],
  'src/main.mjs': ['demo.frame.update', 'demo.bones.advance'],
  'src/puppets.mjs': ['sampledPose']
};
for (const [name, plugin] of [['engine', engine], ['bones', bones]]) {
  test(name+' profiler instruments the checked-in engine modules and game', () => {
    let load;
    plugin({root, backpressure:true}).setup({onLoad({filter}, callback) {
      load = path => filter.test(path) && callback({path});
    }});
    const expected = {...targets};
    if (plugin === bones) {
      expected['src/puppets.mjs'] = ['sampledPose','bones.mesh.geometry','bones.mesh.commit'];
      expected['vendor/engine/dist/web/platform/BrowserFrameLoop.js'] = [...expected['vendor/engine/dist/web/platform/BrowserFrameLoop.js'], '__lanternBonesQA.begin()'];
    }
    for (const [path, labels] of Object.entries(expected)) {
      const result = load(root+path);
      for (const label of labels) assert.ok(result?.contents.includes(label), path+' missing '+label);
    }
  });
}

test('the probe sees actual hit events and distinguishes equal instances from shared poses', async () => {
  const {createBonesProbe} = await import('./perf/bones-instrument.mjs');
  const frames = [];
  const qa = createBonesProbe({active:true, checkpoint:true, bonesProfile:row => frames.push(row)});
  const rig = createBonesRig(JSON.parse(readFileSync(root+'assets/sources/wukong.json')), readFileSync(root+'assets/sources/wukong.atlas', 'utf8'));
  const actor = createBonesPlayer(rig);
  actor.play('attack1', {loop:false});
  qa.begin();
  assert.deepEqual(qa.update(actor, 0.12).map(event => event.name), ['hit']);
  const first = qa.pose(actor, 12);
  assert.ok(first.draws.length);
  assert.notEqual(qa.pose(actor, 12), first);
  const shared = createBonesPlayer(rig, {samplePose:() => first});
  assert.equal(qa.pose(shared, 12), first);
  qa.end();
  assert.equal(frames[0].events, 1);
  assert.equal(frames[0].sharedPoses, 1);
  assert.equal(frames[0].timingCounts['bones.player.pose'], 3);
  qa.begin();
  assert.equal(qa.update(actor, 0.1).length, 0);
  qa.pose(actor, 13);
  qa.end();
  assert.equal(frames[1].sharedPoses, 0);
  assert.notEqual(frames[0].semanticDigest, frames[1].semanticDigest);
});

test('ordinary and detailed fixtures identify their own protocol and keep bone counts numeric', async () => {
  const {runInNewContext} = await import('node:vm');
  const clients = [await import('./perf/dense-harness.mjs'), await import('./perf/dense-bones-harness.mjs')];
  for (const [i, client] of clients.entries()) {
    const callbacks = [];
    const act = {state:'play', time:0, hero:{}, foes:[], posts:[], clones:[], crowd:{casts:0}};
    const env = {
      requestAnimationFrame:f=>callbacks.push(f), performance, URL, location:{href:'http://localhost/?clones=100'},
      document:{querySelector:()=>null}, innerWidth:960, innerHeight:540, devicePixelRatio:1,
      __lantern:{act,playing:true,backend:'webgl2',crowd:()=>({made:100}),camera:()=>null,again(){},begin(){},pause(){}}
    };
    runInNewContext(client.denseClientSource, env);
    const profile = env.__lanternDenseProfile;
    if (i) {
      assert.throws(() => profile.start(), /liveClones/);
      env.location.href += '&liveClones';
    }
    profile.start();
    callbacks.shift()(0);
    const visible = {}, cached = {};
    profile.sampledPose?.(visible);
    profile.cachedPose?.(cached);
    profile.frame({bones:2100}, [visible, cached]);
    profile.bonesProfile?.({sharedPoses:0, samples:1, timingCounts:{'bones.mesh.commit':1}});
    callbacks.shift()(16);
    profile.stop();
    const data = profile.result();
    assert.equal(data.protocol, 'lantern-dense-bones/' + (i+1));
    assert.equal(data.rows[0].bones, 2100);
    assert.equal(data.rows[0].posedClones, 1);
    assert.equal(data.rows[0].cachedClones, 1);
    if (i) assert.equal(data.rows[0].bonesProfile.samples, 1);
    assert.equal(data.status.issues.length, 0);
  }
});

test('an unsupported profiling flag cannot silently produce an ordinary build', async () => {
  const {spawnSync} = await import('node:child_process');
  const cli = fileURLToPath(new URL('./perf/build-profile.mjs', import.meta.url));
  const command = spawnSync(process.execPath,[cli, '--help', '--unknown-detail'],{encoding:'utf8'});
  assert.notEqual(command.status,0);
  assert.match(command.stderr,/--unknown-detail/);
});
