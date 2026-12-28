import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { gunzipSync } from 'node:zlib';
import { gunzipSync as fallbackGunzip } from '../JY/third-party/fflate/index.js';
import { adaptHero, adaptWorker, packAsset, packSite } from './pages-assets.mjs';
import { checkSiteSize } from './pages-release.mjs';
import { assetTransport } from './pages-transport.mjs';

const base = 'https://example.org/repo/SnowTemple/';
const model = Buffer.from(Array.from({ length: 4096 }, (_, i) => i % 256));
const { packed, entry } = packAsset(model);
const table = { 'models/hero.glb': entry, 'data.bin': entry };
const api = { URL, Request, Response, Headers, Uint8Array };
const html = '<script type="module" src="main.js"></script>';
const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

function site(t) {
  const root = mkdtempSync(join(tmpdir(), 'pages-assets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(name, content) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  put('showcase/games.js', 'export const GAMES = [];');
  for (const path of ['JY/third-party/fflate/index.js', 'JY/third-party/fflate/LICENSE']) put(path, source(path));
  return { root, put, read: name => readFileSync(join(root, name), 'utf8') };
}

test('picture-only games keep the local image and pin only reviewed files in the entry', t => {
  const { root, put, read } = site(t);
  const image = Buffer.from([137, 80, 78, 71]);
  put('SkyboundPress/index.html', html);
  put('SkyboundPress/assets/press/title.png', image);
  put('SkyboundPress/test/other.png', image);
  packSite(root);
  const page = read('SkyboundPress/index.html');
  assert.ok(page.includes('assets/press/title.png'));
  assert.ok(page.includes('sha256-' + createHash('sha256').update(image).digest('base64')));
  assert.ok(!page.includes('other.png'));
  assert.deepEqual(readFileSync(join(root, 'SkyboundPress/assets/press/title.png')), image);
});

test('entry points pin the packed bytes, keeping the specialized Snow route and tools local', t => {
  const { root, put, read } = site(t);
  const data = randomBytes(300 * 1024);
  for (const game of ['SnowTemple', 'FPS']) {
    put(game + '/index.html', html);
    put(game + '/assets/models.bin', Buffer.concat([data, data]));
  }
  put('SnowTemple/tools/look.html', html);
  put('SnowTemple/assets/characters/index.json', '{}');
  put('SnowTemple/assets/models-stock-characters.json', '{}');
  packSite(root);
  const pack = readFileSync(join(root, 'SnowTemple/assets/models.bin.pack'));
  const token = 'sha256-' + createHash('sha256').update(pack).digest('base64');
  const entry = read('SnowTemple/index.html');
  assert.ok(entry.includes('snowAssetRoute'));
  assert.ok(entry.includes('assets/characters/index.json'));
  assert.ok(entry.includes('assets/models-stock-characters.json'));
  assert.ok(entry.includes(pack.length + ',"' + token + '"'));
  assert.ok(!read('SnowTemple/tools/look.html').includes(token));
  assert.ok(read('FPS/index.html').includes(token));
  assert.equal(read('SnowTemple/index.html').split(token).length, 2);
  assert.ok(!read('FPS/index.html').includes('snowAssetRoute'));
});

test('the export replaces only reviewed assets, counts actual savings and preserves the JY worker routes', async t => {
  const { root, put, read } = site(t);
  const files = ['JY/web/jyx2/scene/submap-kit.glb', 'JY/web/jyx2/home3d/scene.glb', 'SnowTemple/models.bin'];
  for (const file of files) put(file, model);
  put('JY/browser-sw.mjs', source('JY/browser-sw.mjs'));
  put('SnowTemple/index.html', html);
  put('SnowTemple/tools/viewer/index.html', html);
  put('SnowTemple/cover.png', 'untouched');
  put('NextGame/models.bin', 'unreviewed');
  const before = await checkSiteSize(root);
  const warn = t.mock.method(console, 'warn', () => {});
  const result = packSite(root);
  assert.match(warn.mock.calls[0].arguments[0], /Unreviewed transport.*NextGame/);
  assert.deepEqual(result.games, { JY: 2, SnowTemple: 1 });
  assert.equal(result.count, files.length);
  assert.equal(result.raw - result.packed - result.overhead, before - await checkSiteSize(root));
  for (const file of files) {
    assert.ok(!existsSync(join(root, file)));
    assert.deepEqual(gunzipSync(readFileSync(join(root, file + '.pack'))), model);
  }
  for (const file of ['index.js', 'LICENSE']) {
    assert.equal(read('shared/asset-codec/' + file), read('JY/third-party/fflate/' + file));
  }
  assert.equal(read('NextGame/models.bin'), 'unreviewed');
  assert.equal(read('SnowTemple/cover.png'), 'untouched');
  assert.match(read('SnowTemple/tools/viewer/index.html'), /\.\.\/\.\.\/\.\.\/shared\/asset-codec\/index\.js/);
  const worker = read('JY/browser-sw.mjs');
  assert.ok(worker.includes('new URL("./web/", import.meta.url)'));
  assert.ok(worker.includes('"jyx2/scene/submap-kit.glb":' + JSON.stringify(entry)));
  assert.ok(worker.includes('pagesAssets.fetchAsset(new URL(shippedGameFile(path), root),'));
  assert.ok(worker.includes("from './third-party/fflate/index.js'"));
});

test('JY export refuses retired downloads before packing any assets', t => {
  for (const file of ['data/jy-original.7z', 'web/jyx2/actors/story-1.glb', 'web/jyx2/home3d-actors/doll.glb',
    'web/jyx2/inn3d-actors/0.glb.pack', 'web/jyx2/scene/world-ship.glb', 'web/title-art/jianghu-script.png',
    'web/jyx2/ui/native/command-bridge.mjs']) {
    const {root,put}=site(t);
    put('JY/'+file,model);
    put('JY/web/jyx2/scene/submap-kit.glb',model);
    assert.throws(()=>packSite(root),/Retired JY asset/,file);
    assert.ok(existsSync(join(root,'JY/web/jyx2/scene/submap-kit.glb')));
  }
});

test('JY verifies startup files in each loading context without relaying private data', async t => {
  const {root, put, read} = site(t);
  const title = 'web/title-art/jianghu-script.webp', sql = 'third-party/sql.js/sql-wasm-browser.wasm';
  const wasm = 'browser/vendor/sevenzip-wasm/sevenzip-wasm.wasm';
  for (const file of ['index.html', 'browser-sw.mjs', 'browser/sevenzip-worker.js']) put('JY/'+file,source('JY/'+file));
  for (const file of [title,sql,wasm,'web/title-art/private.png']) put('JY/'+file,model);
  packSite(root);
  for (const [file, end, assets] of [['index.html','</script>',[title,sql]],['browser-sw.mjs','const pagesAssets =',[sql,title]],
      ['browser/sevenzip-worker.js','/* global SevenZipWasm */',[wasm]]]) {
    const text = read('JY/'+file), start = text.indexOf('self.fetch = ');
    assert.ok(start >= 0);
    const env = {...api,location:new URL('https://egret.com/Demo/JY/'+file),AbortSignal,AbortController,
      ReadableStream,setTimeout,clearTimeout};
    const calls = [];
    env.self=env;
    env.fetch=async (input,options)=>{
      const url = new URL(input.url ?? input,env.location);
      calls.push(url.href);
      assert.equal(url.origin, env.location.origin);
      if (!url.searchParams.has('v')) throw Error('primary lost');
      assert.equal(options.mode, 'same-origin');
      assert.equal(options.redirect, 'error');
      assert.equal(options.integrity,'sha256-'+createHash('sha256').update(model).digest('base64'));
      return new Response(model);
    };
    runInNewContext(text.slice(start,text.indexOf(end,start)), env);
    for (const name of assets) {
      const data=await env.fetch(new URL('/Demo/JY/'+name,env.location));
      assert.deepEqual(Buffer.from(await data.arrayBuffer()),model);
    }
    for (const name of ['data/jy-original.7z','web/title-art/private.png','play/api/save']) {
      await assert.rejects(env.fetch(new URL('/Demo/JY/'+name,env.location)),/primary lost/);
    }
    assert.ok(calls.every(url=>new URL(url).origin===env.location.origin));
    assert.deepEqual(calls.filter(url=>new URL(url).searchParams.has('v')).map(url=>new URL(url).pathname),
      assets.map(name=>'/Demo/JY/'+name));
  }
});

test('the CLI records the net saving in the Actions summary', t => {
  const { root, put } = site(t);
  put('FPS/index.html', html);
  put('FPS/assets/hero.glb', Buffer.alloc(300_000));
  const summary = join(root, 'test-summary.md');
  const tool = fileURLToPath(new URL('./pages-assets.mjs', import.meta.url));
  const log = execFileSync(process.execPath, [tool, root], {
    encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: summary },
  });
  assert.match(log, /1 verified GLB\/BIN/);
  assert.ok(log.startsWith(readFileSync(summary, 'utf8').trim()));
});

test('the staged Shanhai preload keeps one hero request, progress and the original bytes', async t => {
  const { root, put, read } = site(t);
  put('Shanhai/index.html', source('Shanhai/index.html'));
  put('Shanhai/assets/heroes/youxia.glb', model);
  packSite(root);
  const [loader, hero] = [...read('Shanhai/index.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const calls = [];
  const window = {};
  const context = createContext({
    ...api, URLSearchParams, DecompressionStream, window, location: new URL('https://example.org/repo/Shanhai/?source'),
    localStorage: { getItem: () => '1' }, fetch: () => assert.fail('unexpected second fetch'),
    XMLHttpRequest: class {
      open(method, url) { calls.push([method, String(url)]); }
      send() {
        this.status = 200;
        this.response = new Blob([packed]);
        this.onprogress({ loaded: packed.length, total: packed.length, lengthComputable: true });
        this.onload();
      }
    },
  });
  runInContext(loader[1], context);
  runInContext(hero[1], context);
  const game = window.egretGame;
  const result = await game.warrior;
  assert.ifError(result.error);
  assert.deepEqual(calls, [['GET', 'https://example.org/repo/Shanhai/assets/heroes/youxia.glb.pack?pg=' + entry[1]]]);
  assert.equal(game.transfer.loaded, packed.length);
  assert.equal(game.transfer.done, true);
  assert.deepEqual(Buffer.from(await result.blob.arrayBuffer()), model);
});

test('official Shanhai starts the selected hero through one recoverable pack, with decoded progress', async t => {
  const { root, put, read } = site(t);
  put('Shanhai/index.html', source('Shanhai/index.html'));
  put('Shanhai/assets/heroes/youxia.glb', model);
  packSite(root);
  const [loader, hero] = [...read('Shanhai/index.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const location = new URL('https://egret.com/Demo/Shanhai/?source');
  const calls = [], window = {};
  const context = createContext({
    ...api, location, window, URLSearchParams, TransformStream, DecompressionStream, ReadableStream,
    AbortController, AbortSignal, setTimeout, clearTimeout, localStorage: { getItem: () => '1' },
    Request: class extends Request {
      constructor(input, init) { super(typeof input === 'string' ? new URL(input,location) : input, init); }
    },
    XMLHttpRequest: class { open() { calls.push('unexpected XHR'); } },
    async fetch(input, options) {
      const url = new URL(input.url ?? input);
      calls.push(url.href);
      assert.equal(url.origin, location.origin);
      if (!url.searchParams.has('v')) {
        // A slow connection emits a valid prefix but never finishes.
        return new Response(new ReadableStream({ start(stream) {
          stream.enqueue(packed.subarray(0, 32));
          options.signal.addEventListener('abort', () => stream.error(options.signal.reason), {once:true});
        } }));
      }
      assert.equal(options.integrity, entry[3]);
      return new Response(packed);
    },
  });
  runInContext(loader[1], context);
  runInContext(hero[1], context);
  const game = window.egretGame;
  const result = await game.warrior;
  assert.ifError(result.error);
  assert.deepEqual(calls.map(u=>new URL(u).pathname), Array(2).fill('/Demo/Shanhai/assets/heroes/youxia.glb.pack'));
  assert.ok(new URL(calls[1]).searchParams.has('v'));
  assert.equal(game.transfer.loaded, model.length);
  assert.equal(game.transfer.done, true);
  assert.deepEqual(Buffer.from(await result.blob.arrayBuffer()), model);
});

test('missing or ambiguous source anchors and non-disposable roots are rejected', t => {
  const hero = source('Shanhai/index.html');
  const worker = source('JY/browser-sw.mjs');
  assert.throws(() => adaptHero(hero.replace('transfer.done=true;', '')), /Review Pages asset/);
  assert.throws(() => adaptHero(hero + hero), /Review Pages asset/);
  assert.throws(() => adaptWorker(worker + worker, {}), /Review Pages asset/);
  for (const marker of ['.git', 'pages-version.json']) {
    const { root, put } = site(t);
    put(marker, '');
    put('FPS/models.bin', model);
    assert.throws(() => packSite(root), /disposable Pages export/);
    assert.deepEqual(readFileSync(join(root, 'FPS/models.bin')), model);
  }
});

test('only exact same-origin file entries and read methods are packed', async () => {
  const transport = assetTransport(base, table, (input, init) => [input, init]);
  for (const input of [
    'https://other.example/repo/SnowTemple/data.bin', base + '../FPS/data.bin',
    base + 'Data.bin', base + 'missing.glb', base + 'data.bin.pack', base + 'info.json?v=a.bin',
    new Request(base + 'data.bin', { method: 'POST', body: 'unchanged' }),
  ]) {
    const init = { cache: 'no-store' };
    const [actual, options] = await transport.fetchAsset(input, init);
    assert.equal(actual, input);
    assert.equal(options, init);
    if (input instanceof Request) assert.equal(await actual.text(), 'unchanged');
  }
});

test('scene ranges request one full packed object and receive the complete 200 with decoded headers', async () => {
  const transport = assetTransport(base, table, (input, init) => {
    const req = new Request(input, init);
    assert.equal(req.url, base + 'data.bin.pack?v=2&pg=' + entry[1]);
    assert.equal(req.cache, 'reload');
    assert.equal(req.headers.get('X-Asset'), 'scene');
    assert.ok(!req.headers.has('Range') && !req.headers.has('If-Range'));
    return new Response(packed, { headers: {
      'Content-Range': 'bytes 0-2/4', 'Content-Encoding': 'gzip', 'Content-Length': packed.length,
      'Accept-Ranges': 'bytes', 'ETag': '"compressed"', 'Content-Digest': 'compressed',
    } });
  });
  const response = await transport.fetchAsset(new Request(base + 'data.bin?v=2', {
    headers: { Range: 'bytes=0-9', 'If-Range': 'tag', 'X-Asset': 'scene' }, cache: 'reload',
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-length'), String(model.length));
  assert.equal(response.headers.get('content-type'), 'application/octet-stream');
  for (const k of ['Accept-Ranges', 'Content-Range', 'Content-Encoding', 'ETag', 'Content-Digest']) {
    assert.equal(response.headers.get(k), null);
  }
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), model);
});

test('HEAD returns decoded metadata without inflation, HTTP failures and cancellation propagate', async () => {
  const url = new URL('models/hero.glb', base);
  const error = new Response('missing', { status: 404 });
  const transport = assetTransport(base, table, request => {
    request.signal.throwIfAborted();
    return request.method === 'HEAD' ? new Response(null) : error;
  });
  const head = await transport.fetchAsset(url, { method: 'HEAD' });
  assert.equal(head.headers.get('content-type'), 'model/gltf-binary');
  assert.equal(head.headers.get('content-length'), String(model.length));
  assert.equal(head.body, null);
  assert.equal(await transport.fetchAsset(url), error);
  await assert.rejects(transport.fetchAsset(url, { signal: AbortSignal.abort() }), { name: 'AbortError' });
});

test('without DecompressionStream the shipped decoder runs lazily and rejects wrong decoded lengths', async () => {
  const legacy = runInNewContext('(' + assetTransport + ')', api);
  let loads = 0;
  const transport = legacy(base, table, () => new Response(packed), async () => {
    loads++;
    return fallbackGunzip;
  });
  assert.equal(loads, 0);
  const response = await transport.fetchAsset(base + 'models/hero.glb');
  assert.equal(loads, 1);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), model);
  await assert.rejects(transport.unpack(new Response(packed), { type: 'model/gltf-binary', length: 1 }), /length/);
});

test('truncated gzip fails on consumption, aborting during a codec download stops decoding', async () => {
  const url = base + 'data.bin';
  const truncated = assetTransport(base, table, () => new Response(packed.subarray(0, -6)));
  await assert.rejects(async () => (await truncated.fetchAsset(url)).arrayBuffer());
  const legacy = runInNewContext('(' + assetTransport + ')', { ...api });
  const controller = new AbortController();
  const transport = legacy(base, table, () => new Response(packed), async () => {
    controller.abort();
    return () => assert.fail('aborted download reached the decoder');
  });
  await assert.rejects(transport.fetchAsset(url, { signal: controller.signal }), { name: 'AbortError' });
});
