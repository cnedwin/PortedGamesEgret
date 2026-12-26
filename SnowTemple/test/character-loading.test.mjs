import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createSnowWebAssets } from '../src/web-assets.mjs';

// The engine is found under the names the page uses: the vendored copy brings its own Node loader.
const { createEngine } = await import('@egret/engine');
const { createWorld3DHost } = await import('@egret/engine/webgl2/world3d');
const { loadCharacterGroup, loadOpeningCharacter } = await import('../src/view/characters.mjs');
const { loadStockCharacters } = await import('../src/view/models.mjs');
const { loadPropAtlas } = await import('../src/view/prop-atlas.mjs');
const hero = await readFile(new URL('../assets/characters/hero-low.glb', import.meta.url));

async function setup(t, fetchAsset, decode) {
  const assets = createSnowWebAssets({ fetch: fetchAsset, createImageBitmap: decode, Blob });
  const engine = await createEngine({ host: createWorld3DHost({}) });
  t.after(() => engine.dispose());
  return { assets, engine, scope: engine.createScope() };
}

test('a missing optional role does not reject a healthy member of the asset group', async t => {
  let opened = 0, closed = 0;
  const { assets, engine, scope } = await setup(t, async url => {
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'], lu: ['low'], bow: ['high'] });
    if (url.pathname.endsWith('hero-low.glb')) return new Response(hero);
    return new Response(null, { status: 503 });
  }, async () => {
    opened++;
    return { width: 1, height: 1, close() { closed++; } };
  });
  const { group, roles } = await loadCharacterGroup(assets, engine, scope, 'low');
  assert.deepEqual(roles, ['hero', 'lu']);
  const members = await group.ready;
  assert.equal(group.state, 'ready');
  const body = members[0].value;
  const { mesh, geometry, material } = body.parts[0];
  const wrap = body.parts.find(part => part.material.name === 'winter-wrap');
  assert.ok(wrap && wrap.geometry.drawCount / 3 <= 600);
  assert.equal(body.kind, 'hero');
  assert.equal(mesh.geometry, geometry);
  assert.equal(mesh.material, material);
  assert.deepEqual(members[1].value, { kind: 'lu', error: 'Character HTTP 503' });
  assert.ok(opened > 0);
  assert.equal(closed, 0);

  scope.dispose();
  assert.equal(group.state, 'disposed');
  assert.equal(geometry.isDisposed, true);
  assert.ok(wrap.geometry.isDisposed && wrap.material.isDisposed);
  assert.equal(closed, opened);
});

test('page cancellation retires pending acquisition and closes a bitmap returned after abort', { timeout: 5000 }, async t => {
  const decoderStarted = Promise.withResolvers(),
    allowDecode = Promise.withResolvers(),
    bitmapClosed = Promise.withResolvers();
  const { assets, engine, scope } = await setup(t, async url => {
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'] });
    return new Response(hero);
  }, async () => {
    decoderStarted.resolve();
    await allowDecode.promise;
    return { width: 1, height: 1, close() { bitmapClosed.resolve(); } };
  });
  const page = new AbortController();
  const { group } = await loadCharacterGroup(assets, engine, scope, 'low', page.signal);
  await decoderStarted.promise;
  page.abort();
  await assert.rejects(group.ready, { code: 'ASSET_GROUP_DISPOSED' });
  assert.equal(group.state, 'disposed');

  allowDecode.resolve();
  await bitmapClosed.promise;
});

test('a failed availability index rejects before requesting optional bodies', async t => {
  const urls = [];
  const { assets, engine, scope } = await setup(t, async url => {
    urls.push(url.pathname);
    return new Response(null, { status: 503 });
  }, () => assert.fail('No bitmap should be decoded'));
  await assert.rejects(loadCharacterGroup(assets, engine, scope, 'low'), /Character index HTTP 503/);
  assert.equal(urls.length, 1);
  assert.ok(urls[0].endsWith('index.json'));
});

test('the opening loads the hero alone and shares availability with deferred roles', async t => {
  const files = [];
  const { assets, engine, scope } = await setup(t, async url => {
    const file = url.pathname.split('/').at(-1);
    files.push(file);
    if (file === 'index.json') return Response.json({ hero: ['low'], lu: ['low'] });
    if (file === 'hero-low.glb') return new Response(hero);
    return new Response(null, { status: 503 });
  }, async () => ({ width: 1, height: 1, close() {} }));
  const first = await loadOpeningCharacter(assets, engine, scope, 'low');
  assert.equal(first.hero.kind, 'hero');
  assert.ok(first.hero.parts.length > 0);
  assert.deepEqual(files, ['index.json', 'hero-low.glb']);
  const { group } = await loadCharacterGroup(assets, engine, scope, 'low', undefined, { requested: ['lu'], available: first.available });
  assert.deepEqual((await group.ready).map(({ value }) => value), [{ kind: 'lu', error: 'Character HTTP 503' }]);
  assert.deepEqual(files, ['index.json', 'hero-low.glb', 'lu-low.glb']);
});

test('a slow opening request yields a stable fallback and cancels its hero load', async t => {
  const stopped = Promise.withResolvers();
  const { assets, engine, scope } = await setup(t, async (url, { signal }) => {
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'], lu: ['low'] });
    assert.ok(url.pathname.endsWith('hero-low.glb'));
    return new Promise((_, reject) => signal.addEventListener('abort', () => {
      stopped.resolve();
      reject(signal.reason);
    }, { once: true }));
  }, () => assert.fail('A cancelled request should not decode any texture'));
  const first = await loadOpeningCharacter(assets, engine, scope, 'low', undefined, 150);
  assert.deepEqual(first.available, { hero: ['low'], lu: ['low'] });
  assert.deepEqual(first.hero, { error: 'Character request timed out' });
  await stopped.promise;
});

// Advance only the loading timers. Real streams, the asset group, the GLB
// parser and the decoder callbacks all run between the simulated network ticks.
function steppedClock(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return async ms => {
    t.mock.timers.tick(ms);
    await new Promise(resolve => setImmediate(resolve));
  };
}

test('slow first bytes and a long active transfer keep the selected hero', async t => {
  const advance = steppedClock(t);
  let stream, signal;
  const { assets, engine, scope } = await setup(t, async (url, options) => {
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'] });
    signal = options.signal;
    return new Response(new ReadableStream({ start(c) { stream = c; } }));
  }, async () => ({ width: 1, height: 1, close() {} }));
  const opening = loadOpeningCharacter(assets, engine, scope, 'low');
  await advance(0);
  await advance(11000);
  for (let offset = 0; offset < hero.length; offset += 220000) {
    assert.equal(signal.aborted, false);
    stream.enqueue(hero.subarray(offset, offset + 220000));
    await advance(0);
    await advance(5000);
  }
  stream.close();
  const first = await opening;
  assert.ok(first.hero.parts.length > 0);
  assert.equal(signal.aborted, false);
  assert.ok(assets.lastTransfer > 0);
});

test('a stalled hero stream falls back, empty chunks cannot keep it alive', async t => {
  const advance = steppedClock(t);
  let stream, cancelled;
  const { assets, engine, scope } = await setup(t, async url => {
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'] });
    return new Response(new ReadableStream({
      start(c) { stream = c; c.enqueue(hero.subarray(0, 256)); },
      cancel(reason) { cancelled = reason; }
    }));
  }, () => assert.fail('A partial GLB must not be decoded'));
  const opening = loadOpeningCharacter(assets, engine, scope, 'low');
  await advance(0);
  await advance(5000);
  stream.enqueue(new Uint8Array());
  await advance(0);
  await advance(1501);
  assert.deepEqual((await opening).hero, { error: 'Character request timed out' });
  assert.equal(cancelled.name, 'TimeoutError');
});

test('stock bodies finish on a slow connection even when the external hero is unavailable', async t => {
  const advance = steppedClock(t);
  const stock = await readFile(new URL('../assets/models-stock-characters.bin', import.meta.url));
  const index = await readFile(new URL('../assets/models-stock-characters.json', import.meta.url));
  let stream;
  const assets = createSnowWebAssets({ fetch: async url => url.pathname.endsWith('.json')
    ? new Response(index) : new Response(new ReadableStream({ start(c) { stream = c; } })) });
  const pending = loadStockCharacters(assets);
  await advance(0);
  for (const data of [stock.subarray(0, 256), stock.subarray(256, 4096), stock.subarray(4096)]) {
    await advance(16000);
    stream.enqueue(data);
    await advance(0);
  }
  stream.close();
  const models = await pending;
  assert.ok(models.hero && models.lu && models.bow);
});

function publishedAssets(fetch, extras) {
  return createSnowWebAssets({ demoStaticReady: Promise.resolve(), fetch, ...extras },
    new URL('https://egret.com/Demo/SnowTemple/assets/'));
}

test('a delayed verified response retains the hero and all three prop maps', async t => {
  const advance = steppedClock(t);
  const gate = Promise.withResolvers();
  const engine = await createEngine({ host: createWorld3DHost({}) });
  t.after(() => engine.dispose());
  const assets = publishedAssets(async (url, { signal }) => {
    await gate.promise;
    signal.throwIfAborted();
    if (url.pathname.endsWith('index.json')) return Response.json({ hero: ['low'] });
    return new Response(url.pathname.endsWith('.glb') ? hero : Uint8Array.of(1));
  }, { Blob, createImageBitmap: async () => ({ width: 1, height: 1, close() {} }) });
  const opening = loadOpeningCharacter(assets, engine, engine.createScope(), 'low');
  const props = loadPropAtlas(assets, 'high');
  await advance(42000);
  gate.resolve();
  assert.ok((await opening).hero.parts.length > 0);
  const atlas = await props;
  assert.equal(Object.keys(atlas.maps).length, 3);
  atlas.dispose();
});

test('the stock pack tolerates a queued start and a stalled transfer recovered after integrity checks', async t => {
  const advance = steppedClock(t);
  const stock = await readFile(new URL('../assets/models-stock-characters.bin', import.meta.url));
  const index = await readFile(new URL('../assets/models-stock-characters.json', import.meta.url));
  let stream;
  const assets = publishedAssets(async url => url.pathname.endsWith('.json')
    ? new Response(index) : new Response(new ReadableStream({ start(c) { stream = c; } })));
  const pending = loadStockCharacters(assets);
  await advance(0);
  for (const bytes of [stock.subarray(0, 512), stock.subarray(512)]) {
    await advance(90000);
    stream.enqueue(bytes);
    await advance(0);
  }
  stream.close();
  const models = await pending;
  assert.ok(models.hero && models.lu && models.bow);
});

test('unresponsive stock requests still expire, empty chunks and page cancellation stay distinct', async t => {
  const advance = steppedClock(t);
  const index = await readFile(new URL('../assets/models-stock-characters.json', import.meta.url));
  let stream;
  const assets = publishedAssets(async url => url.pathname.endsWith('.json')
    ? new Response(index) : new Response(new ReadableStream({ start(c) { stream = c; } })));
  const hanging = assert.rejects(loadStockCharacters(assets), { name: 'TimeoutError', message: 'Stock character request timed out' });
  await advance(0);
  await advance(120000);
  stream.enqueue(new Uint8Array());
  await advance(0);
  await advance(35001);
  await hanging;
  const page = new AbortController();
  const stopped = assert.rejects(loadStockCharacters(assets, page.signal), { name: 'AbortError' });
  await advance(0);
  page.abort();
  await stopped;
});

test('only the published Demo loader without Save-Data needs a verified retry window', () => {
  const base = new URL('https://egret.com/Demo/SnowTemple/assets/');
  assert.equal(createSnowWebAssets({}, base).recoveryIdleMs, undefined);
  assert.equal(publishedAssets(null, { navigator: { connection: { saveData: true } } }).recoveryIdleMs, undefined);
  assert.equal(createSnowWebAssets({ demoStaticReady: Promise.resolve() },
    new URL('https://example.org/PortedGamesEgret/SnowTemple/assets/')).recoveryIdleMs, undefined);
});

test('atlas files have independent idle windows and release completed images on a partial stall', async t => {
  const advance = steppedClock(t);
  const streams = [], cancelled = [];
  let closed = 0;
  const assets = createSnowWebAssets({
    fetch: async url => new Response(new ReadableStream({
      start(c) { streams.push(c); c.enqueue(Uint8Array.of(1)); },
      cancel() { cancelled.push(url.pathname.split('/').at(-1)); }
    })),
    Blob, createImageBitmap: async () => ({ width: 1, height: 1, close() { closed++; } })
  });
  const atlas = loadPropAtlas(assets, 'high');
  await advance(0);
  await advance(6000);
  for (const s of streams.slice(1)) s.enqueue(Uint8Array.of(2));
  await advance(0);
  await advance(2500);
  assert.deepEqual(cancelled, ['high-color.png']);
  for (const s of streams.slice(1)) s.close();
  assert.equal(await atlas, null);
  assert.equal(closed, 2);
});
