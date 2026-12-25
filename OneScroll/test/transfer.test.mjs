import test from 'node:test';
import assert from 'node:assert/strict';
import { retryTransfer } from '../src/transfer.mjs';

test('a broken audio or texture stream reopens only the interrupted asset', async () => {
  const cause = new TypeError('interrupted');
  const wrapped = Object.assign(new Error('cloth', { cause }), { code: 'WORLD3D_RESOURCE_FAILED' });
  for (const failure of [cause, wrapped]) {
    let calls = 0;
    const bytes = new Uint8Array([7, 5]);
    assert.equal(await retryTransfer(async () => {
      if (!calls++) throw failure;
      return bytes;
    }), bytes);
    assert.equal(calls, 2);
  }
});

test('a persistent disconnect stops after one retry, permanent failures do not retry', async () => {
  for (const [failure, expected] of [
    [new TypeError('connection lost'), 2],
    [new DOMException('cancelled', 'AbortError'), 1],
    [Object.assign(new Error('HTTP 404'), { code: 'WORLD3D_RESOURCE_FAILED' }), 1],
    [Object.assign(new Error('size'), { code: 'WORLD3D_BUDGET' }), 1],
    [new Error('decoder unavailable'), 1]
  ]) {
    let calls = 0;
    await assert.rejects(retryTransfer(async () => { calls++; throw failure; }), e => e === failure);
    assert.equal(calls, expected);
  }
});
