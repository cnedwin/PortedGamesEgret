import test from 'node:test';
import { brotliDecompressSync, gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { pagesEngine } from './pages-engine.mjs';
import { bundlePagesModules } from './pages-modules.mjs';
import { engineTransport, protectStatic, stageRecovery } from './pages-static.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const shared = 'shared/egret/' + pagesEngine.revision;
const origin = 'https://egret.com';
const site = origin + '/Demo/';
const read = file => readFileSync(file, 'utf8');

test('Tidewake keeps Egret external and delivers every launch module at its original URL', async t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-voyage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'showcase'));
  writeFileSync(join(root, 'showcase/games.js'), '');
  for (const name of [shared, 'Tidewake/src', 'Tidewake/vendor/importmap.json', 'Tidewake/engine-files.json']) {
    cpSync(join(repo, name), join(root, name), { recursive: true });
  }
  const dir = join(root, 'Tidewake');
  const page = join(dir, 'index.html');
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  writeFileSync(page, read(join(repo, 'Tidewake/index.html')).replaceAll('./vendor/', '../' + shared + '/'));
  const { games } = await bundlePagesModules(root);
  assert.deepEqual(games, ['Tidewake']);
  const html = read(page);
  const entry = html.match(/<script type="module" src="(src\/launch-[a-f0-9]{20}\.mjs)">/)[1];
  const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(Object.keys(map.scopes), ['./' + entry]);
  const scoped = map.scopes['./' + entry];
  assert.deepEqual(Object.keys(scoped).sort(), ['@egret/engine/kit', '@egret/engine/ui', '@egret/engine/web/kit',
    '@egret/engine/webgl2/world3d', '@egret/engine/world3d']);
  for (const [name, target] of Object.entries(scoped)) {
    assert.ok(target.startsWith('../' + shared + '/'));
    assert.notEqual(target, map.imports[name]);
    const slim = await import(pathToFileURL(join(dir, target)));
    const original = await import(pathToFileURL(join(dir, map.imports[name])));
    assert.ok(Object.keys(slim).length > 0 && Object.keys(slim).length < Object.keys(original).length);
    for (const key of Object.keys(slim)) assert.equal(slim[key], original[key], name + '.' + key);
  }
  const { gameViewRuntime } = await import(pathToFileURL(join(dir, map.imports['@egret/engine/ui'])));
  const geometry = await import(pathToFileURL(join(root, shared, 'engine/dist/ui/gameViewGeometry.js')));
  const adapter = await import(pathToFileURL(join(root, shared, 'engine/dist/web/screen/screenClipGeometry.js')));
  for (const key of ['rectanglePolygon', 'polygonBounds', 'intersectClipPolygons', 'clippedDisplayRect']) {
    assert.equal(typeof geometry[key], 'function');
    assert.equal(geometry[key], gameViewRuntime[key]);
    assert.equal(geometry[key], adapter[key]);
  }
  const bundle = read(join(dir, entry));
  assert.match(bundle, /from["']@egret\/engine\/world3d["']/);
  assert.doesNotMatch(bundle, /\.\.\/\.\.\/assets\/|from["']\.\.?\//);
  for (const type of ['walls', 'craft']) {
    assert.ok(bundle.includes('../assets/harbour-' + type + '.webp'));
  }
  assert.deepEqual(stageRecovery(root), ['Tidewake']);
  assert.ok(read(page).includes('await import("./' + entry + '")'));
  const staged = read(page);
  const hooks = [...staged.matchAll(/<script>(globalThis\.demoStaticReady=[\s\S]+?)<\/script>/g)];
  assert.equal(hooks.length, 2);
  assert.ok(hooks[0].index < staged.indexOf('<script type="importmap">'));
  assert.ok(staged.lastIndexOf('data-demo-hint="modulepreload"') < hooks[1].index);
  const link = { dataset: { demoHint: 'modulepreload' }, removeAttribute() {} };
  const tab = { location: { origin, href: site + 'Tidewake/' }, navigator: {}, document: { querySelectorAll: () => [link] }, setTimeout, clearTimeout };
  runInNewContext(hooks[0][1], tab);
  await tab.demoStaticReady;
  assert.equal(link.rel, undefined, 'the import graph is not parsed yet');
  runInNewContext(hooks[1][1], tab);
  await tab.demoStaticReady;
  assert.equal(link.rel, 'modulepreload');
  const worker = read(join(dir, 'demo-static.js'));
  const pack = JSON.parse(worker.match(/\(self,(\{"name":"Tidewake\/engine-.+?\})\)\);/)[1]);
  const bytes = readFileSync(join(root, pack.name));
  assert.deepEqual(brotliDecompressSync(readFileSync(join(dir, entry + '.br'))), readFileSync(join(dir, entry)));
  const source = brotliDecompressSync(readFileSync(join(root, pack.name + '.br')));
  assert.equal(source.length, pack.length);
  t.diagnostic(`Tidewake startup: ${Object.keys(pack.offsets).length} modules, ${source.length} bytes, ${bytes.length} gzip bytes`);
  assert.ok(bytes.length < 520000, 'startup unexpectedly includes the full engine');
  for (const [name, target] of Object.entries(scoped)) {
    assert.ok(Object.hasOwn(pack.offsets, target.slice(3)));
    assert.ok(!Object.hasOwn(pack.offsets, map.imports[name].slice(3)), 'unscoped preload: ' + name);
  }
  assert.equal('sha256-' + createHash('sha256').update(bytes).digest('base64'), pack.integrity);
  const names = Object.keys(pack.offsets);
  for (const module of ['webgl2', 'text', 'input/BrowserHoverInput']) {
    assert.ok(names.includes(shared + '/engine/dist/web/' + module + '.js'));
  }
  let calls = 0;
  const scope = { location: { origin }, fetch(url, options) {
    ++calls;
    assert.equal(url.href, site + pack.name);
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.redirect, 'error');
    return new Response(bytes);
  }};
  const transport = engineTransport(scope, pack);
  await Promise.all(names.map(async name => {
    const file = readFileSync(join(root, name));
    const response = await transport(new Request(site + name), name, [file.length, '', 'text/javascript']);
    assert.equal(response.headers.get('content-type'), 'text/javascript');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), file);
  }));
  assert.equal(calls, 1);
  const plain = (body, metadata = pack) => engineTransport({
    location: { origin },
    fetch(url, opts) {
      assert.equal(opts.headers.Accept, 'application/vnd.egret.modules, application/octet-stream');
      return new Response(body, { headers: { 'Content-Type': 'application/vnd.egret.modules' } });
    },
  }, metadata);
  const transfer = plain(source);
  for (const name of names) {
    const file = readFileSync(join(root, name));
    const response = await transfer(new Request(site + name), name, [file.length]);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), file);
  }
  for (const refused of [plain(source.subarray(1)), plain(source, { ...pack, sourceIntegrity: 'wrong' })]) {
    assert.equal(await refused(new Request(site + names[0]), names[0], [1]), undefined);
  }
});

test('Tidewake falls back to full entries for new imports without narrowing the public map', async t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-voyage-drift-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'showcase'));
  writeFileSync(join(root, 'showcase/games.js'), '');
  for (const name of [shared, 'Tidewake/src', 'Tidewake/vendor/importmap.json', 'Tidewake/engine-files.json']) {
    cpSync(join(repo, name), join(root, name), { recursive: true });
  }
  const page = join(root, 'Tidewake/index.html');
  writeFileSync(page, read(join(repo, 'Tidewake/index.html')).replaceAll('./vendor/', '../' + shared + '/'));
  const main = join(root, 'Tidewake/src/main.mjs');
  writeFileSync(main, read(main) + '\nimport * as world from "@egret/engine/world3d"; globalThis.diagnostic = world;');
  await bundlePagesModules(root);
  const map = JSON.parse(read(page).match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  assert.equal(map.scopes, undefined);
  assert.ok(read(page).includes('href="' + map.imports['@egret/engine/world3d'] + '"'));
});

test('unavailable or invalid transport falls back once to protected local modules and ignores query URLs', async () => {
  const path = shared + '/engine/dist/index.js';
  const pack = { name: 'Tidewake/engine-test.pack', offsets: { [path]: 0 }, length: 9, integrity: 'test' };
  for (const broken of [() => new Response('bad gzip'), () => { throw Error('integrity'); }]) {
    let transfers = 0, reads = 0, receive;
    const scope = {
      location: { origin }, navigator: {},
      addEventListener(type, handler) { if (type === 'fetch') receive = handler; },
      async fetch(req) {
        if (req instanceof URL) { transfers++; return broken(); }
        assert.ok(req.url.startsWith(site + path));
        reads++;
        return new Response('export {}');
      },
    };
    protectStatic(scope, { [path]: [9, 'test', 'text/javascript'] }, engineTransport(scope, pack));
    async function load(suffix) {
      let job;
      receive({request: new Request(site + path + suffix), respondWith(p) { job = p; }});
      assert.equal(await (await job).text(), 'export {}');
    }
    await load('?bypass=1');
    assert.equal(transfers, 0);
    await Promise.all([load(''), load('')]);
    assert.equal(transfers, 1);
    assert.equal(reads, 3);
  }
});

test('progress beyond five seconds is kept, but a wrong digest never supplies code', async t => {
  const data = Buffer.from('export const live = true;');
  const packed = gzipSync(data);
  const path = 'shared/module.js';
  const pack = {
    name: 'Tidewake/engine-test.pack', offsets: { [path]: 0 }, length: data.length,
    size: packed.length, integrity: 'sha256-' + createHash('sha256').update(packed).digest('base64'),
  };
  const req = new Request(site + path);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let aborted = false;
  const scope = { location: { origin }, async fetch(url, {signal}) {
    signal.addEventListener('abort', () => { aborted = true; });
    let part = 0;
    return new Response(new ReadableStream({
      pull(c) {
        if (part === packed.length) { c.close(); return; }
        t.mock.timers.tick(3000);
        c.enqueue(packed.subarray(part, part + 12));
        part = Math.min(part + 12, packed.length);
      },
    }));
  }};
  const get = plan => engineTransport(scope, plan)(req, path, [data.length, '', 'text/javascript']);
  const result = await get(pack);
  assert.equal(aborted, false);
  assert.equal(await result.text(), data.toString());
  assert.equal(await get({ ...pack, integrity: 'sha256-wrong' }), undefined);
});

test('only the first Tidewake install with an open game warms one verified pack without delaying activation', async () => {
  const home = site + 'Tidewake/';
  const path = shared + '/engine/dist/index.js';
  const code = Buffer.from('export const ready = true;');
  const body = gzipSync(code);
  const pack = {
    name: 'Tidewake/engine-test.pack', offsets: { [path]: 0 }, length: code.length,
    integrity: 'sha256-' + createHash('sha256').update(body).digest('base64'), size: body.length,
  };
  for (const [active, saveData, url, shouldStart] of [
    [true, false, home, false], [false, true, home, false], [false, false, site + 'JY/', false],
    [false, false, home + '?lang=en', true],
  ]) {
    const requests = [];
    let install, respond;
    const scope = {
      location: { origin }, registration: { scope: home, active }, navigator: { connection: { saveData } },
      clients: { matchAll: async () => [{ url }] },
      addEventListener(type, fn) { if (type === 'install') install = fn; },
      fetch(url, options) {
        requests.push([url.href, options.priority]);
        return new Promise(resolve => { respond = resolve; });
      },
    };
    const get = engineTransport(scope, pack);
    let pending;
    install({ waitUntil(promise) { pending = promise; } });
    await pending;
    if (!shouldStart) {
      assert.deepEqual(requests, []);
      continue;
    }
    assert.deepEqual(requests, [[site + pack.name, 'high']]);
    const module = get(new Request(site + path), path, [code.length, '', 'text/javascript']);
    respond(new Response(body));
    assert.equal(await (await module).text(), code.toString());
    assert.equal(requests.length, 1);
  }
});
