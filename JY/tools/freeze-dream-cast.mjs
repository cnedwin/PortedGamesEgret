// Recreate the independent compatibility fixture without restoring 80 MB of GLBs.
// Run at any revision with the original objects available in this repository.
import '../vendor/node-register.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const { loadGltf3D, AnimationMixer3D } = await import('@egret/engine/world3d');
const revision = '824fa1c8a1944153644c6c0b9b93bdcccb80211f';
const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 4_000_000 });
const keys = git('ls-tree', '-r', '--name-only', revision, 'web/jyx2').toString().trim().split('\n')
  .filter(file => /^web\/jyx2\/(?:home3d-actors|inn3d-actors|actors)\/.+\.glb$/.test(file));
assert.equal(keys.length, 100);
const models = {};
for (const file of keys) {
  const key = file.slice('web/jyx2/'.length, -4);
  const data = git('show', revision + ':JY/' + file);
  assert.equal(data.toString('ascii', 0, 4), 'glTF');
  const doc = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
  assert.ok(doc.skins.some(skin => skin.joints.length > 1));
  const clips = {};
  for (const clip of doc.animations) {
    assert.ok(clip.channels.length);
    const duration = Math.max(...clip.samplers.map(s => doc.accessors[s.input].max[0]));
    assert.ok(duration > 0);
    clips[clip.name] = duration;
  }
  const model = models[key] = { bytes: data.byteLength, sha256: createHash('sha256').update(data).digest('hex'),
    joints: doc.skins.map(s => s.joints.length), clips };
  if (/^actors\/troop-(98|99|100|101|102)$/.test(key)) {
    const asset = await loadGltf3D(data, { decodeImage: () =>
      ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }) });
    try {
      const mixer = new AnimationMixer3D(asset.scene);
      mixer.clipAction(asset.animations.find(clip => clip.name === 'idle')).play();
      mixer.update(0);
      asset.scene.updateWorldMatrices(true);
      let mesh;
      asset.scene.traverse(node => { if (node.skeleton) mesh = node; });
      mesh.skeleton.update(1);
      const attr = name => mesh.geometry.getAttribute(name).data;
      const pos = attr('position'), joints = attr('joints'), weights = attr('weights');
      const matrices = mesh.skeleton.boneMatrices;
      model.idleSize = [0,1,2].map(axis => {
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < pos.length / 3; i++) {
          let value = 0;
          for (let j = 4*i; j < 4*i+4; j++) {
            const k = 16*joints[j]+axis;
            value += weights[j]*(matrices[k]*pos[i*3]+matrices[k+4]*pos[i*3+1]+matrices[k+8]*pos[i*3+2]+matrices[k+12]);
          }
          lo = Math.min(lo,value);
          hi = Math.max(hi,value);
        }
        return hi-lo;
      });
    } finally { asset.dispose(); }
  }
}
const output = JSON.stringify({ revision, models }, null, 2) + '\n';
console.log(keys.length, 'models', Object.values(models).reduce((n, m) => n + m.bytes, 0), 'bytes');
if (process.argv.includes('--write')) await writeFile(new URL('../test/baseline/dream-cast.json', import.meta.url), output);
else process.stdout.write(output);
