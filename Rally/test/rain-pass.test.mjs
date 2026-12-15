import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { loadRainPass, requestHorizon, sceneryWindow } = await import('../src/rain-pass.mjs');

test('Only the current panorama loads at startup. A failed paving layer has an independent fallback', async () => {
  const fetched = [], owned = [];
  const maps = await loadRainPass(async (url, options) => {
    const file = url.pathname.split('/').pop();
    fetched.push(file);
    if (file === 'wet.jpg') throw Error('missing layer');
    return { file, space: options.colorSpace };
  }, { use: texture => { owned.push(texture); return texture; } });
  assert.deepEqual(fetched.sort(), ['after-rain.jpg', 'cut.jpg', 'slate.jpg', 'wet.jpg']);
  assert.equal(owned.length, 3);
  assert.equal(maps.cut.space, 'linear');
  assert.equal(maps.slate.space, 'srgb');
  assert.equal(maps.wet, undefined);
});

test('Rapid selections share pending skies, resolve independently and allow a failed request to retry', async () => {
  const pending = [], maps = {};
  const request = requestHorizon(() => new Promise((resolve, reject) => pending.push({ resolve, reject })),
    { use: texture => texture }, maps);
  const night = request('qiantang');
  assert.equal(request('qiantang'), night);
  const hills = request('longjing');
  assert.equal(pending.length, 2);
  pending[1].resolve('autumn');
  assert.equal(await hills, 'autumn');
  pending[0].reject(Error('offline'));
  await assert.rejects(night, /offline/);
  const retry = request('qiantang');
  pending[2].resolve('lights');
  assert.equal(await retry, 'lights');
  assert.equal(await request('longjing'), 'autumn');
  assert.equal(pending.length, 3);
  assert.deepEqual(maps, { harvest: 'autumn', tide: 'lights' });
});

test('Turning the camera restores compacted matrices and their original colours, retaining nearby casters', () => {
  const batch = { isInstanced: true, geometry: {}, count: 4, instanceVersion: 0,
    instanceMatrices: new Float32Array(64), instanceColorSize: 3,
    instanceColors: new Float32Array([1,0,0, 0,1,0, 0,0,1, 1,1,1]) };
  [-150, 130, -10, 650].forEach((z,i) => { batch.instanceMatrices[16*i+14] = z; });
  const camera = { position: [0,0,0], matrixWorld: new Float32Array(16), aspect: 1.6, fov: 60 };
  const update = sceneryWindow({ children: [batch] });
  for (const dir of [1, -1, 1]) {
    camera.matrixWorld[10] = dir;
    update(camera);
    assert.equal(batch.count, 2);
    assert.equal(batch.instanceMatrices[14], dir === 1 ? -150 : 130);
    assert.equal(batch.instanceMatrices[30], -10);
    assert.deepEqual([...batch.instanceColors.slice(0,6)], dir === 1 ? [1,0,0, 0,0,1] : [0,1,0, 0,0,1]);
    const version = batch.instanceVersion;
    update(camera);
    assert.equal(batch.instanceVersion, version);
  }
});

test('a crossed cloud arch clears the chase view and restores on look-back even within the culling guard band', () => {
  const make = () => ({ isInstanced: true, geometry: {}, count: 2, instanceVersion: 0,
    instanceMatrices: new Float32Array(32) });
  const gate = make(), trim = make(), trees = make();
  for (const group of [gate, trim, trees]) group.instanceMatrices[30] = 58;
  const gates = [0, 58].map(z => ({ x: 0, y: 0, z, heading: 0, halfWidth: 2.7 }));
  const camera = { position: [3, 2.72, -5], matrixWorld: new Float32Array(16), aspect: .56, fov: 78 };
  camera.matrixWorld[10] = -1;
  const update = sceneryWindow({ children: [trees, gate, trim] }, gates, new Set([gate, trim]));
  const driver = { x: 3, y: 0, z: -1 };
  update(camera, driver);
  assert.deepEqual([gate.count, trim.count, trees.count], [2, 2, 2]);
  driver.z = 2;
  update(camera, driver);
  assert.deepEqual([gate.count, trim.count, trees.count], [1, 1, 2]);
  assert.equal(gate.instanceMatrices[14], 58);
  camera.position[2] = 8;
  camera.matrixWorld[10] = 1;
  update(camera, driver);
  assert.deepEqual([gate.count, trim.count, trees.count], [2, 2, 2]);
  assert.equal(gate.instanceMatrices[14], 0);
  driver.z = -1;
  update(camera, driver);
  assert.equal(gate.count, 1);
  update(camera);
  assert.equal(gate.count, 2);
});
