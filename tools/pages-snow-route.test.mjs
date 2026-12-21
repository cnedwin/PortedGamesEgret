import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { snowAssetRoute } from './pages-snow-route.mjs';

const origin = 'https://egret.com';
const root = origin + '/Demo/SnowTemple/';
const file = 'assets/models-high.bin.pack';
const hashes = { [file]: 'sha256-' + createHash('sha256').update('packed').digest('base64') };
const input = new Request(root + file + '?test=local', { headers: { 'X-Local': 'only' } });
function environment(duration = 3000) {
  return { location: { origin }, Request, AbortSignal, performance: { getEntriesByType: () =>
    [{ name: root + 'bundle/start.mjs?v=123', transferSize: 540000, duration }] } };
}

test('only a measured slow official load can use the published fallback', async () => {
  const request = async r => r;
  assert.equal(snowAssetRoute(request, hashes, { location: { origin: 'https://cnedwin.github.io' } }), request);
  assert.equal(snowAssetRoute(request, hashes, { ...environment(), navigator: {connection:{saveData:true}} }), request);
  assert.equal(await snowAssetRoute(request, hashes, environment(100))(input), input);
  for (const other of [new Request(root + 'bundle/start.mjs'), new Request(root + file, { method:'HEAD' }),
    new Request('https://example.com/Demo/SnowTemple/' + file)]) {
    assert.equal(await snowAssetRoute(request, hashes, environment())(other), other);
  }
});

test('only a static, anonymous, integrity-pinned copy can win and cancel the local transfer', async () => {
  let local, target, opts;
  const request = async (req, init) => {
    if (req === input) {
      local = init.signal;
      return new Promise((_, fail) => local.addEventListener('abort', () => fail(local.reason)));
    }
    target = req;
    opts = init;
    return new Response('packed');
  };
  const result = await snowAssetRoute(request, hashes, environment())(input);
  assert.equal(await result.text(), 'packed');
  assert.equal(target.origin, 'https://cnedwin.github.io');
  assert.equal(target.pathname, '/PortedGamesEgret/SnowTemple/' + file);
  assert.equal(target.searchParams.has('test'), false);
  assert.equal(opts.credentials, 'omit');
  assert.equal(opts.referrerPolicy, 'no-referrer');
  assert.equal(opts.headers, undefined);
  assert.equal(opts.integrity, hashes[file]);
  assert.equal(opts.redirect, 'error');
  assert.equal(local.aborted, true);
});

test('the local stream remains usable when the backup cannot deliver the expected version', async () => {
  let end;
  const body = new ReadableStream({start(c){ end = () => { c.enqueue(new Uint8Array([7])); c.close(); }; }});
  const request = async req => {
    if (req === input) return new Response(body);
    throw new TypeError('backup unavailable or integrity mismatch');
  };
  const response = await snowAssetRoute(request, hashes, environment())(input);
  end();
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [7]);
});

test('a fast local file or navigation cancellation does not start a second transfer', async () => {
  let calls = 0;
  const route = snowAssetRoute(async (req, init) => {
    calls++;
    init.signal.throwIfAborted();
    return new Response('local');
  }, hashes, environment());
  assert.equal(await (await route(input)).text(), 'local');
  await assert.rejects(route(input, {signal:AbortSignal.abort()}), {name:'AbortError'});
  assert.equal(calls, 2);
});
