import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readHostedFont } from '../src/view/hosted-font.mjs';

const bytes = Uint8Array.of(23, 42, 56);
const sha256 = createHash('sha256').update(bytes).digest('hex');
const artifact = { sha256, byteLength: bytes.length, path: 'build/blobs/sha256/' + sha256 };
const base = new URL('https://egret.com/Demo/InquestScrolls/assets/fonts/');
const response = { status: 200, url: new URL(artifact.path, base).href, arrayBuffer: async () => bytes.buffer };

test('a verified worker response can arrive after the 30-second font deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const result = readHostedFont(base, artifact, new AbortController().signal, (url, options) => {
    assert.equal(url.href, response.url);
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.redirect, 'error');
    return new Promise(resolve => setTimeout(() => resolve(response), 62000));
  });
  t.mock.timers.tick(62000);
  assert.deepEqual(await result, bytes);
});

test('reject a changed, partial, or redirected font, even after a worker retry', async () => {
  const signal = new AbortController().signal;
  for (const mutation of [
    { redirected: true }, { url: 'https://example.org/other' }, { status: 206 },
    { arrayBuffer: () => new ArrayBuffer(1) }, { arrayBuffer: () => new ArrayBuffer(3) }
  ]) {
    await assert.rejects(readHostedFont(base, artifact, signal, () => ({...response, ...mutation})), /INQUEST_FONT_/);
  }
  await assert.rejects(readHostedFont(base, {...artifact, path: '//example.org'}, signal, assert.fail), /INQUEST_FONT_PATH/);
});

test('closing the scene still cancels an in-flight font', async () => {
  const owner = new AbortController();
  const result = readHostedFont(base, artifact, owner.signal, (url, {signal}) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), {once: true});
  }));
  owner.abort();
  await assert.rejects(result, { name: 'AbortError' });
});
