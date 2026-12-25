import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes } from 'node:crypto';
import { packAsset } from './pages-assets.mjs';
import { assetTransport, recoverPacks, routePictures } from './pages-transport.mjs';

const base = 'https://egret.com/Demo/FiveRegiments/';
const key = 'assets/characters/horse-low.glb';
const asset = base + key + '?private=keep-here';
const model = randomBytes(96 * 1024);
const { packed, entry } = packAsset(model);
const env = { location: new URL(base), AbortSignal, ReadableStream, Request };

test('only known public pictures retry on the same host without private parameters', async () => {
  const calls = [];
  const local = base + 'assets/cover.png';
  const table = { 'assets/cover.png': [packed.length, entry[3]] };
  const fetcher = routePictures(recoverPacks(async (input, init) => {
    calls.push(new Request(input, init));
    if (calls.length === 1) throw new TypeError('interrupted');
    return new Response(packed);
  }, 'FiveRegiments/', env), 'FiveRegiments', table, env);
  const loaded = await fetcher(local + '?invite=private');
  assert.deepEqual(Buffer.from(await loaded.arrayBuffer()), packed);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].integrity, entry[3]);
  assert.equal(calls[1].integrity, entry[3]);
  assert.equal(calls[1].credentials, 'omit');
  assert.ok(calls[1].url.startsWith(local + '?v='));
  assert.equal(calls[1].cache, 'reload');
  assert.equal(calls[1].mode, 'same-origin');
  assert.ok(!calls[1].url.includes('private'));
  const direct = routePictures((...args) => args, 'FiveRegiments', table, env);
  assert.equal(direct(local, { method: 'POST' })[0], local);
  assert.equal(direct(local, { headers: { Range: 'bytes=0-3' } })[0], local);
  for (const url of [base + 'assets/missing.png', local.replace('egret.com','other.example')]) {
    assert.equal(direct(url)[0], url);
  }
});
const output = async r => Buffer.from(await r.arrayBuffer());
function loader(request, context = env) {
  return assetTransport(base, { [key]: entry }, recoverPacks(request, 'FiveRegiments/', context));
}

test('only the official page can recover an indexed pack read, never a regular request', async () => {
  const raw = async () => new Response('local');
  for (const context of [
    { ...env, location: new URL('https://cnedwin.github.io/PortedGamesEgret/FiveRegiments/') },
    { ...env, location: new URL('https://egret.com/Demo/OtherGame/') },
    { ...env, navigator: { connection: { saveData: true } } },
    { ...env, Request: class {} }, { ...env, AbortSignal: {} },
  ]) assert.equal(recoverPacks(raw, 'FiveRegiments/', context), raw);
  let calls = 0;
  const api = loader(async (input, init) => {
    assert.equal(init?.integrity, undefined);
    calls++;
    return new Response(null, { status: 404 });
  });
  const paths = [base + key + '.pack', base + 'other.glb', base + 'img.jpg', asset.replace('egret.com', 'example.org')];
  for (const path of paths) assert.equal((await api.fetchAsset(path)).status, 404);
  await api.fetchAsset(asset, { method: 'HEAD' });
  await api.fetchAsset(asset, { method: 'POST' });
  assert.equal(calls, paths.length + 2);
});

test('healthy local bytes flow through before EOF, without a second request or a duplicate body', async () => {
  let local, calls = 0;
  const api = loader(async () => {
    calls++;
    const response = new Response(new ReadableStream({ start(c) { local = c; } }));
    response.clone = () => assert.fail('cloned the local response');
    return response;
  });
  const response = await api.fetchAsset(asset);
  const reader = response.body.getReader();
  local.enqueue(packed.subarray(0, 32768));
  const first = (await reader.read()).value;
  assert.deepEqual(Buffer.from(first), model.subarray(0, first.length));
  local.enqueue(packed.subarray(32768));
  local.close();
  const chunks = [first];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  assert.deepEqual(Buffer.concat(chunks), model);
  assert.equal(calls, 1);
});

test('an active slow model stream never starts a redundant request', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let stream, calls = 0;
  const api = loader(async () => {
    calls++;
    return new Response(new ReadableStream({ start(c) { stream = c; } }));
  });
  const body = output(await api.fetchAsset(asset));
  for (let offset = 0; offset < packed.length; offset += 16384) {
    t.mock.timers.tick(5000);
    stream.enqueue(packed.subarray(offset, offset + 16384));
    await new Promise(resolve => setImmediate(resolve));
  }
  stream.close();
  assert.deepEqual(await body, model);
  assert.equal(calls, 1);
});

test('recover an interrupted 200 or early EOF from anonymous, digest-pinned packed bytes', async () => {
  for (const interrupted of [false, true]) {
    let calls = 0;
    const api = loader(async (url, options) => {
      calls++;
      if (url instanceof Request) {
        assert.equal(options.headers.get('X-Local'), 'only');
        let sent = false;
        return new Response(new ReadableStream({ pull(c) {
          if (!sent) { c.enqueue(packed.subarray(0, 17114)); sent = true; }
          else if (interrupted) c.error(new TypeError('stream reset'));
          else c.close();
        }}));
      }
      assert.equal(url.origin, env.location.origin);
      assert.equal(url.pathname, '/Demo/FiveRegiments/' + key + '.pack');
      assert.deepEqual([...url.searchParams], [['v', entry[3].slice(7, 23)]]);
      assert.equal(options.integrity, entry[3]);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.referrerPolicy, 'no-referrer');
      assert.equal(options.redirect, 'error');
      assert.equal(options.mode, 'same-origin');
      assert.equal(options.cache, 'reload');
      assert.equal(options.headers, undefined);
      return new Response(new ReadableStream({ start(c) {
        c.enqueue(packed.subarray(0, 600));
        c.enqueue(packed.subarray(600, 8700));
        c.enqueue(packed.subarray(8700));
        c.close();
      }}));
    });
    const response = await api.fetchAsset(asset, { headers: { 'X-Local': 'only' } });
    assert.deepEqual(await output(response), model);
    assert.equal(calls, 2);
  }
});

test('a stalled stream is replaced only after same-site verification, otherwise it can still finish', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const stale of [false, true]) {
    let local, localSignal, attempts = 0;
    const api = loader(async (input, init) => {
      if (input instanceof Request) {
        localSignal = init.signal;
        return new Response(new ReadableStream({ start(c) {
          local = c;
          c.enqueue(packed.subarray(0, 21832));
          localSignal.addEventListener('abort', () => c.error(localSignal.reason));
        }}));
      }
      attempts++;
      if (stale) throw new TypeError('integrity mismatch');
      return new Response(packed);
    });
    const data = output(await api.fetchAsset(asset));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(attempts, 0);
    t.mock.timers.tick(12100);
    await new Promise(resolve => setImmediate(resolve));
    if (stale) {
      local.enqueue(packed.subarray(21832));
      local.close();
    }
    assert.deepEqual(await data, model);
    assert.equal(attempts, 1);
    assert.equal(localSignal.aborted, !stale);
  }
});

test('local header failures recover once, caller cancellation never triggers a backup', async () => {
  for (const failure of ['network', 'http', 'abort']) {
    const caller = new AbortController();
    let attempts = 0;
    const api = loader(async input => {
      if (input instanceof Request) {
        if (failure === 'http') return new Response(null, { status: 503 });
        if (failure === 'abort') caller.abort();
        throw new TypeError('offline');
      }
      attempts++;
      return new Response(packed);
    });
    const result = api.fetchAsset(asset, { signal: caller.signal });
    if (failure === 'abort') {
      await assert.rejects(result, { name: 'AbortError' });
      assert.equal(attempts, 0);
    } else {
      assert.deepEqual(await output(await result), model);
      assert.equal(attempts, 1);
    }
  }
});

test('the JY worker reads indexed files under web/ from its enclosing game folder', async () => {
  const root = 'https://egret.com/Demo/JY/';
  const route = recoverPacks(async input => {
    if (input instanceof Request) throw new TypeError('offline');
    assert.equal(input.origin, env.location.origin);
    assert.equal(input.pathname, '/Demo/JY/web/jyx2/scene.bin.pack');
    return new Response(packed);
  }, 'JY/', { ...env, location: new URL(root + 'browser-sw.mjs') });
  const worker = assetTransport(root + 'web/', { 'jyx2/scene.bin': entry }, route);
  assert.deepEqual(await output(await worker.fetchAsset(root + 'web/jyx2/scene.bin')), model);
});

test('aborting while both requests are in flight cancels both, with no retries', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const caller = new AbortController();
  const signals = [];
  const api = loader((input, init) => new Promise((resolve, reject) => {
    signals.push(init.signal);
    init.signal.addEventListener('abort', () => reject(init.signal.reason));
  }));
  const result = api.fetchAsset(asset, { signal: caller.signal });
  t.mock.timers.tick(12100);
  caller.abort();
  await assert.rejects(result, { name: 'AbortError' });
  assert.equal(signals.length, 2);
  assert.ok(signals.every(s => s.aborted));
});
