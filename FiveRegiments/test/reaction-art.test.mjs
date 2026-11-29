import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createMotion } from '../src/view/motion.mjs';
import { REACTION_CLIPS, selectReactionAnimation, sourceBoneForTarget } from '../tools/import-reaction-art.mjs';
import { parseGlbJson } from '../tools/import-stylized-motion.mjs';

const roles = ['yulin', 'tiger', 'vanguard', 'plume', 'archer'];
const read = relative => readFileSync(new URL('../' + relative, import.meta.url));
const json = relative => JSON.parse(read(relative));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const directory = 'assets/motion/reaction-art/';
const sourceHash = 'a0d64d555e0d492026b72d58bf8e16c5e86779295f9093e376dcc001915c2c95';
const licenseHash = '52fec1c484df708c16b4c27b2bf0d7f0d3994105c57adc4b9e6f95bcfd9de65f';
const similarity = (a, b) => Math.abs(a.reduce((sum, v, i) => sum + v * b[i], 0)) / (Math.hypot(...a) * Math.hypot(...b));

test('only the unique approved cartoon emotion descriptor may be selected', () => {
  assert.deepEqual(REACTION_CLIPS, ['Dizzy']);
  assert(Object.isFrozen(REACTION_CLIPS));
  const chosen = { name: 'Dizzy' };
  const unrelated = { name: 'UnapprovedClip' };
  assert.equal(selectReactionAnimation([unrelated, chosen]), chosen);
  assert.throws(() => selectReactionAnimation([unrelated]), /missing/i);
  assert.throws(() => selectReactionAnimation([chosen, chosen]), /duplicate/i);
  assert.equal(sourceBoneForTarget('root'), null);
  assert.equal(sourceBoneForTarget('spine_05'), null);
  assert.equal(sourceBoneForTarget('pelvis'), 'pelvis');
});

test('all five roles use their own compatible 22-bone neutral index and verified output bytes', () => {
  for (const role of roles) {
    const base = json('assets/motion/' + role + '.json');
    const index = json(directory + role + '.json');
    const bytes = read(directory + role + '.bin');
    assert.deepEqual(index.bones, base.bones);
    assert.deepEqual(index.rest, base.rest);
    assert.equal(index.bones.length, 22);
    assert.equal(index.bones.filter(name => sourceBoneForTarget(name) !== null).length, 21);
    assert.equal(index.source.mappedBones, 21);
    assert.equal(index.source.baseIndexSha256, digest(Buffer.from(JSON.stringify(base))));
    assert.equal(index.source.sourceSha256, sourceHash);
    assert.equal(index.source.binSha256, digest(bytes));
    assert.equal(bytes.length, index.quatBytes + index.hipBytes);
    assert.equal(index.source.targetSha256, digest(read('assets/characters/' + role + '-low.glb')));
    assert.equal(index.source.rootTranslation, 'constant-target-rest');
    for (const tier of ['low', 'mid', 'high']) {
      const model = parseGlbJson(read('assets/characters/' + role + '-' + tier + '.glb'));
      for (const name of index.bones) {
        const matches = model.nodes.filter(n => n.name === name);
        assert.equal(matches.length, 1, role + '/' + tier + '/' + name);
        assert(similarity(matches[0].rotation ?? [0, 0, 0, 1], index.rest[name]) > 0.99999);
      }
      const pelvis = model.nodes.find(n => n.name === 'pelvis');
      assert.deepEqual(index.source.pelvisRest, pelvis.translation ?? [0, 0, 0]);
    }
  }
});

test('Dizzy is a nonlooping authored full-body emotion, without imported translation', () => {
  for (const role of roles) {
    const index = json(directory + role + '.json'), bytes = read(directory + role + '.bin');
    assert.deepEqual(index.clips, [{name:'Dizzy',start:0,frames:58,fps:24,loop:false}]);
    const clip = index.clips[0];
    assert.equal(index.quatBytes, clip.frames * 22 * 8);
    assert.equal(index.hipBytes, clip.frames * 12);
    const motion = createMotion(index, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.byteLength));
    const first = motion.pose(), pose = motion.pose(), final = motion.pose(), held = motion.pose();
    const changed = new Set();
    motion.sample('Dizzy', 0, first);
    for (let f = 0; f < clip.frames; f++) {
      motion.sample('Dizzy', f / clip.fps, pose);
      for (const [i, name] of index.bones.entries()) {
        const a = first.subarray(i*4, i*4+4), b = pose.subarray(i*4, i*4+4);
        assert(b.every(Number.isFinite));
        assert(Math.abs(Math.hypot(...b) - 1) < 0.0001);
        if (1 - similarity(a,b) > 1e-5) changed.add(name);
        if (sourceBoneForTarget(name) === null) assert(1-similarity(index.rest[name], b) < 1e-7);
      }
      assert.deepEqual([...pose.subarray(22*4)], index.source.pelvisRest.map(Math.fround));
    }
    // Distinct authored variation must be present in both upper and lower body.
    assert(['head','spine_01','spine_03','upperarm_l','upperarm_r'].filter(name=>changed.has(name)).length>=3,role+' upper');
    assert(['thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r'].filter(name=>changed.has(name)).length>=2,role+' lower');
    assert.equal(motion.duration('Dizzy'), (clip.frames-1)/clip.fps);
    motion.sample('Dizzy', motion.duration('Dizzy'), final);
    motion.sample('Dizzy', motion.duration('Dizzy')+10, held);
    assert.deepEqual(held,final);
  }
});

test('CC0 license and source provenance are pinned with the original clip clock and all outputs', () => {
  const source = json(directory + 'SOURCE.json');
  assert.equal(source.license, 'CC0-1.0');
  assert.equal(source.sourceCommit, '2d3d1ff03247d9e7e830d1ae375653da4e2146e2');
  assert(source.sourceUrl.includes('/' + source.sourceCommit + '/'));
  assert(source.originalLicenseUrl.includes('/' + source.sourceCommit + '/'));
  assert.equal(source.sourceSha256, sourceHash);
  assert.equal(source.licenseSha256, licenseHash);
  assert.equal(digest(read(directory + 'LICENSE-CC0.MD')), licenseHash);
  assert.deepEqual(source.clips,['Dizzy']);
  assert.equal(source.fps,24);
  assert.equal(source.rootRotation,'not-imported');
  assert.equal(source.rootTranslation,'constant-target-rest');
  assert.equal(source.sourceStartFrame,1);
  assert.equal(source.sourceEndFrame,58);
  assert.deepEqual(source.targets.map(t=>t.role),roles);
  for(const t of source.targets){
    const bytes=read(directory+t.role+'.bin');
    assert.equal(t.outputSha256,digest(bytes));
    assert.equal(t.bytes,bytes.length);
  }
});
