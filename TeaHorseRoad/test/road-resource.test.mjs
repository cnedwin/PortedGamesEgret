import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRoadResource } from '../src/road-resource.mjs';
import '../vendor/node-register.mjs';
const { World3DError } = await import('@egret/engine/world3d');

test('a transient engine failure gets one new attempt with a fresh signal', async () => {
  const signals = [];
  const value = await loadRoadResource(async signal => {
    signals.push(signal);
    if (signals.length === 1) throw new World3DError('WORLD3D_RESOURCE_FAILED', 'hall.glb', new TypeError('fetch failed'));
    return 'hall';
  });
  assert.equal(value, 'hall');
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  assert.ok(!signals[1].aborted);
});

test('repeated timeouts are bounded and the final cause reaches the normal fallback', async () => {
  let attempts = 0;
  const failure = new DOMException('stall', 'TimeoutError');
  await assert.rejects(loadRoadResource(async () => {
    attempts++;
    throw failure;
  }), error => error === failure);
  assert.equal(attempts, 2);
});

test('missing, rate-limited, malformed or oversized art never causes a retry', async () => {
  for (const failure of [
    new World3DError('WORLD3D_RESOURCE_FAILED', 'absent.glb (HTTP 404)'),
    new World3DError('WORLD3D_RESOURCE_FAILED', 'busy.webp (HTTP 429)'),
    new World3DError('WORLD3D_RESOURCE_FAILED', 'image decode: texture', new TypeError('invalid image')),
    new World3DError('WORLD3D_BUDGET', 'large.glb'),
    new Error('invalid relief'),
  ]) {
    let attempts = 0;
    await assert.rejects(loadRoadResource(async () => {
      attempts++;
      throw failure;
    }), error => error === failure);
    assert.equal(attempts, 1);
  }
});

test('owner cancellation wins, including a late decoded model that must be disposed', async () => {
  const owner = new AbortController();
  let attempts = 0, disposed = 0;
  const load = async () => {
    attempts++;
    owner.abort();
    return {dispose() { disposed++; }};
  };
  await assert.rejects(loadRoadResource(load, owner.signal), {name:'AbortError'});
  await assert.rejects(loadRoadResource(load, owner.signal), {name:'AbortError'});
  assert.deepEqual([attempts,disposed],[1,1]);
});
