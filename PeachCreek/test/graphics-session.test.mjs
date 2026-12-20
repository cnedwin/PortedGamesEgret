import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGraphics, observeDevice, resumeSlot } from '../src/graphics-session.mjs';

const failed = { code: 'ENGINE_START_FAILED', cause: { code: 'WEBGPU_START_FAILED', cause: new TypeError('Device limit') } };
test('only a WebGPU startup error retries once with a fresh WebGL2 surface', async () => {
  const attempts = [];
  const options = { transparent: true };
  const game = await openGraphics(async o => {
    attempts.push(o);
    if (attempts.length === 1) throw failed;
    return 42;
  }, options);
  assert.equal(game, 42);
  assert.deepEqual(attempts, [options, { ...options, backend: 'webgl2' }]);
  for (const error of [new Error('Device limit'), {code: 'ENGINE_START_FAILED', cause: {code:'WEBGL2_START_FAILED'}}, failed]) {
    let calls = 0;
    await assert.rejects(openGraphics(async () => { calls++; throw error; }, error === failed ? { backend: 'webgl2' } : {}), e => e === error);
    assert.equal(calls, 1);
  }
  let calls = 0;
  await assert.rejects(openGraphics(async () => { calls++; throw failed; }, {}), e => e === failed);
  assert.equal(calls, 2);
});

test('transient loss stays in the same game and final loss switches only once', async () => {
  let status = { state: 'lost', generationFailure: { code: 'WEBGPU_DEVICE_LOST' } };
  let reject, notices = 0;
  const host = { getSessionStatus: () => status, whenReady: () => new Promise((_, fail) => { reject = fail; }) };
  const handle = observeDevice(() => ({ backend: 'webgpu', host }), () => { notices++; });
  assert.equal(handle(), true);
  status = { state: 'ready' };
  reject(new Error('stale episode'));
  await Promise.resolve();
  assert.equal(notices, 0);
  assert.equal(handle(), false);
  status = { state: 'restoring' };
  handle();
  status = { state: 'lost', generationFailure: { code: 'WEBGPU_RECOVERY_FAILED' } };
  reject(new Error('failed'));
  await Promise.resolve();
  assert.equal(notices, 1);
  handle();
  assert.equal(notices, 1);
});

test('resume only a valid existing slot after switching to compatibility rendering', () => {
  const slots = [{ data: { county: null } }, { data: { county: { day: 40 } } }];
  for (const id of ['0', '', '-1', '1.0', '01', '2', 'NaN']) assert.equal(resumeSlot(id, slots), null);
  assert.equal(resumeSlot('1', slots), 1);
});
