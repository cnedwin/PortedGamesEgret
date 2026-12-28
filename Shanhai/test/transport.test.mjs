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
  let xhr, chapterRequest;
  runInNewContext(script, {
    Date, window, AbortController, URLSearchParams, Response, TransformStream, DecompressionStream,
    setTimeout, clearTimeout, location: { search: chapter ? '' : '?source' },
    localStorage: { getItem: () => '2' },
    pagesAssets: packed ? { locate: () => ({ length: 2 }) } : undefined,
    XMLHttpRequest: class {
      open(method, file) { assert.equal(method, 'GET'); this.file = file; }
      send() {
        if (this.file.includes('chapter.gz')) {
          chapterRequest = this;
          this.started = Date.now();
          this.timeout = this.timeout;
        } else xhr = this;
      }
      set timeout(ms) {
        this.limit = ms;
        if (this.started === undefined) return;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.ontimeout({ type: 'timeout' }), ms - Date.now() + this.started);
      }
      get timeout() { return this.limit; }
      abort() { this.aborted = true; this.onabort({ type: 'abort' }); }
    },
    fetch(file, { signal }) {
      return new Response(new ReadableStream({
        start(stream) { requests.push({ file, signal, stream }); }
      }));
    },
  });
  return { game: window.egretGame, xhr, chapterRequest, requests };
}

test('payload bytes extend both startup deadlines, duplicate progress does not', async t => {
  const { game, xhr, chapterRequest, requests } = start(t, { chapter: true });
  assert.match(chapterRequest.file, /chapter\.gz/);
  assert.equal(chapterRequest.responseType, 'blob');
  assert.equal(chapterRequest.timeout, 20000);
  assert.equal(xhr.timeout, 30000);
  for (const loaded of [1, 2, 3]) {
    t.mock.timers.tick(14000);
    chapterRequest.onprogress({ loaded });
    xhr.onprogress({ loaded });
    await flush();
    assert.equal(xhr.timeout, 30000 + loaded * 14000);
    assert.equal(chapterRequest.timeout, 20000 + loaded * 14000);
  }
  t.mock.timers.tick(1000);
  xhr.onprogress({ loaded: 3 });
  chapterRequest.onprogress({ loaded: 3 });
  assert.equal(chapterRequest.timeout, 62000);
  assert.equal(xhr.timeout, 72000);
  xhr.status = 200;
  xhr.response = new Blob(['glb']);
  xhr.onload();
  chapterRequest.status = 200;
  chapterRequest.response = new Blob(['zip']);
  chapterRequest.onload();
  assert.equal((await game.warrior).blob.size, 3);
  assert.equal((await game.chapter).size, 3);
  assert.equal(requests.length, 0);
});

test('a stalled chapter releases the standard import, a broken packed hero retries the selected file', async t => {
  const { game, xhr, chapterRequest, requests } = start(t, { chapter: true, packed: true });
  await flush();
  t.mock.timers.tick(20001);
  assert.equal(chapterRequest.timeout, 20000);
  assert.equal(await game.chapter, null);
  xhr.onerror({ type: 'error' });
  assert.equal(requests[0].file, './assets/heroes/fangshi.glb');
  for (const value of [3, 4]) {
    t.mock.timers.tick(18000);
    requests[0].stream.enqueue(Uint8Array.of(value));
    await flush();
  }
  requests[0].stream.close();
  const result = await game.warrior;
  assert.ifError(result.error);
  assert.deepEqual([...new Uint8Array(await result.blob.arrayBuffer())], [3, 4]);
  assert.equal(game.transfer.done, true);
  assert.equal(game.receivingHero, undefined);
  assert.equal(requests.length, 1);
});

test('oversized heroes abort immediately without a recovery download', async t => {
  const { game, xhr, requests } = start(t, { packed: true });
  xhr.onprogress({ loaded: 3 * 1024 * 1024 + 1 });
  assert.match((await game.warrior).error.message, /abort/);
  assert.equal(requests.length, 0);
});

for (const failure of ['headers','progress','body','http','empty']) {
  test('chapter falls back without a second transfer on invalid '+failure, async t => {
    const { game, chapterRequest: req, requests } = start(t, { chapter: true });
    const tooLarge = 8 * 1024 * 1024 + 1;
    if (failure === 'headers') {
      req.readyState = 2;
      req.getResponseHeader = () => String(tooLarge);
      req.onreadystatechange();
      assert.equal(req.aborted, true);
    } else if (failure === 'progress') {
      req.onprogress({ loaded: tooLarge });
      assert.equal(req.aborted, true);
    } else {
      req.status = failure === 'http' ? 503 : 200;
      req.response = { size: failure === 'body' ? tooLarge : failure === 'empty' ? 0 : 1 };
      req.onload();
    }
    assert.equal(await game.chapter, null);
    assert.equal(requests.length, 0);
  });
}
