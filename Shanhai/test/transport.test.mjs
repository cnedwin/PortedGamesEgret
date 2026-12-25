import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = page.match(/<script id="transport">([\s\S]*?)<\/script>/)[1];
const flush = () => new Promise(done => setImmediate(done));

function start(t, { chapter = false, packed = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const window = {}, requests = [];
  let xhr;
  runInNewContext(script, {
    Date, window, AbortController, URLSearchParams, Response, TransformStream, DecompressionStream,
    setTimeout, clearTimeout, location: { search: chapter ? '' : '?source' },
    localStorage: { getItem: () => '2' },
    pagesAssets: packed ? { locate: () => ({ length: 2 }) } : undefined,
    XMLHttpRequest: class {
      open(method, file) { assert.equal(method, 'GET'); this.file = file; }
      send() { xhr = this; }
      abort() { this.onabort({ type: 'abort' }); }
    },
    fetch(file, { signal }) {
      return new Response(new ReadableStream({
        start(stream) { requests.push({ file, signal, stream }); }
      }));
    },
  });
  return { game: window.egretGame, xhr, requests };
}

test('payload bytes extend both startup deadlines, duplicate progress does not', async t => {
  const { game, xhr, requests } = start(t, { chapter: true });
  assert.match(requests[0].file, /chapter\.gz/);
  assert.equal(xhr.timeout, 30000);
  for (const loaded of [1, 2, 3]) {
    t.mock.timers.tick(14000);
    requests[0].stream.enqueue(Uint8Array.of(loaded));
    xhr.onprogress({ loaded });
    await flush();
    assert.equal(xhr.timeout, 30000 + loaded * 14000);
    assert.equal(requests[0].signal.aborted, false);
  }
  t.mock.timers.tick(1000);
  xhr.onprogress({ loaded: 3 });
  assert.equal(xhr.timeout, 72000);
  xhr.status = 200;
  xhr.response = new Blob(['glb']);
  xhr.onload();
  requests[0].stream.close();
  assert.equal((await game.warrior).blob.size, 3);
  assert.equal((await game.chapter).size, 3);
  assert.equal(requests.length, 1);
});

test('a stalled chapter releases the standard import, a broken packed hero retries the selected file', async t => {
  const { game, xhr, requests } = start(t, { chapter: true, packed: true });
  await flush();
  t.mock.timers.tick(20001);
  assert.equal(requests[0].signal.aborted, true);
  assert.equal(await game.chapter, null);
  xhr.onerror({ type: 'error' });
  assert.equal(requests[1].file, './assets/heroes/fangshi.glb');
  for (const value of [3, 4]) {
    t.mock.timers.tick(18000);
    requests[1].stream.enqueue(Uint8Array.of(value));
    await flush();
  }
  requests[1].stream.close();
  const result = await game.warrior;
  assert.ifError(result.error);
  assert.deepEqual([...new Uint8Array(await result.blob.arrayBuffer())], [3, 4]);
  assert.equal(game.transfer.done, true);
  assert.equal(game.receivingHero, undefined);
  assert.equal(requests.length, 2);
});

test('oversized heroes abort immediately without a recovery download', async t => {
  const { game, xhr, requests } = start(t, { packed: true });
  xhr.onprogress({ loaded: 3 * 1024 * 1024 + 1 });
  assert.match((await game.warrior).error.message, /abort/);
  assert.equal(requests.length, 0);
});
