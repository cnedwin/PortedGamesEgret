import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { snowAssetRoute } from './pages-snow-route.mjs';
import { recoverPacks } from './pages-transport.mjs';

const origin = 'https://egret.com';
const root = origin + '/Demo/SnowTemple/';
const file = 'assets/models-high.bin.pack';
const pack = { url: new URL(root + file), compressed: 300 * 1024,
  integrity: 'sha256-' + createHash('sha256').update('packed').digest('base64') };
const input = new Request(root + file + '?test=local', { headers: { 'X-Local': 'only' } });
function environment(duration = 3000, transferSize = 540000) {
  return { location: new URL(root), Request, AbortSignal, ReadableStream, performance: { getEntriesByType: () =>
    [{ name: root + 'bundle/start.mjs?v=123', transferSize, duration }] } };
}

function loader(request, env = environment()) {
  const send = snowAssetRoute(recoverPacks(request, 'SnowTemple/', env), env);
  return (req, init) => send(init ? new Request(req, init) : req, undefined, pack);
}

test('only a measured slow official load selects the shorter stall timeout', async () => {
  const request = async r => r;
  assert.equal(snowAssetRoute(request, { location: { origin: 'https://cnedwin.github.io' } }), request);
  assert.equal(snowAssetRoute(request, { ...environment(), navigator: {connection:{saveData:true}} }), request);
  const flag = (_req, _init, file) => file.early;
  assert.equal(snowAssetRoute(flag, environment(100))(input, undefined, pack), undefined);
  assert.equal(snowAssetRoute(flag, environment(1600, 0))(input, undefined, pack), true);
  for (const other of [new Request(root + 'bundle/start.mjs'), new Request(root + file, { method:'HEAD' }),
    new Request('https://example.com/Demo/SnowTemple/' + file)]) {
    assert.equal(await snowAssetRoute(request, environment())(other), other);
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
  const result = await loader(request)(input);
  assert.equal(await result.text(), 'packed');
  assert.equal(target.origin, origin);
  assert.equal(target.pathname, '/Demo/SnowTemple/' + file);
  assert.equal(opts.mode, 'same-origin');
  assert.equal(opts.cache, 'reload');
  assert.equal(target.searchParams.has('test'), false);
  assert.equal(opts.credentials, 'omit');
  assert.equal(opts.referrerPolicy, 'no-referrer');
  assert.equal(opts.headers, undefined);
  assert.equal(opts.integrity, pack.integrity);
  assert.equal(opts.redirect, 'error');
  assert.equal(local.aborted, true);
});

test('failure after a fast first module still uses the verified backup', async () => {
  const result = await loader(async (source, opts) => {
    if (source === input) throw Error('body lost');
    assert.equal(opts.integrity, pack.integrity);
    return new Response('packed');
  }, environment(50))(input);
  assert.equal(await result.text(), 'packed');
});

test('the local stream remains usable when the backup cannot deliver the expected version', async () => {
  let end;
  const body = new ReadableStream({start(c){ end = () => { c.enqueue(new Uint8Array(pack.compressed)); c.close(); }; }});
  const request = async req => {
    if (req === input) return new Response(body);
    end();
    throw new TypeError('backup unavailable or integrity mismatch');
  };
  const response = await loader(request)(input);
  assert.equal((await response.arrayBuffer()).byteLength, pack.compressed);
});

test('a fast local file or navigation cancellation does not start a second transfer', async () => {
  let calls = 0;
  const route = loader(async (req, init) => {
    calls++;
    init.signal.throwIfAborted();
    return new Response(new Uint8Array(pack.compressed));
  });
  assert.equal((await (await route(input)).arrayBuffer()).byteLength, pack.compressed);
  await assert.rejects(route(input, {signal:AbortSignal.abort()}), {name:'AbortError'});
  // A cancelled request is rejected before it can reach either host.
  assert.equal(calls, 1);
});
