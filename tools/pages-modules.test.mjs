import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundlePagesModules } from './pages-modules.mjs';
import { pagesEngine } from './pages-engine.mjs';

const { revision } = pagesEngine;
const original = 'shared/egret/' + revision + '/';
const repository = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(path, 'utf8');
function put(file, bytes) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
}

function stage(t) {
  const root = mkdtempSync(join(tmpdir(), 'pages-modules-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  put(join(root, 'package.json'), '{"type":"module"}');
  put(join(root, 'showcase/games.js'), '');
  return root;
}

function page(root, name, pin = revision) {
  const folder = join(root, name);
  const aliases = {
    '@egret/engine': 'engine/dist/index.js', '@egret/runtime': 'runtime/dist/index.js',
    '@egret/contracts': 'contracts/dist/index.js', '@egret/contracts/resources': 'contracts/dist/resources/index.js',
    'robust-predicates': 'robust-predicates/index.js', '#egret-textured-frame-state': 'engine/dist/internal/texturedFrameState.js',
    '@egret/engine/shader2d': 'engine/dist/web/shader2d.js',
  };
  const map = prefix => JSON.stringify({ imports: Object.fromEntries(
    Object.entries(aliases).map(([k, path]) => [k, prefix + path])) });
  put(join(folder, 'engine-files.json'), JSON.stringify({ revision: pin }));
  put(join(folder, 'vendor/importmap.json'), map('./vendor/'));
  const file = join(folder, 'index.html');
  put(file, '<script type="importmap">' + map('../' + original) + '</script><script src="./src/main.mjs"></script>');
  return file;
}

test('share the reviewed ESM graph, retain dynamic imports, import aliases and old URLs', async t => {
  const root = stage(t);
  const first = page(root, 'NightWardens'), second = page(root, 'OperaDrums');
  const other = page(root, 'JY'), older = page(root, 'PeachCreek', '1'.repeat(40));
  const untouched = [other, older, join(root, 'NightWardens/vendor/importmap.json')];
  const before = untouched.map(read);
  cpSync(join(repository, original), join(root, original), { recursive: true });
  const result = await bundlePagesModules(root);
  assert.deepEqual(result.games, ['NightWardens', 'OperaDrums']);
  assert.ok(result.chunks < result.modules && result.bytes > 0);
  assert.equal(read(first), read(second));
  assert.deepEqual(untouched.map(read), before);
  assert.match(read(first), /src="\.\/src\/main\.mjs"/);
  assert.notEqual(read(join(root, original, 'engine/dist/index.js')), read(join(repository, original, 'engine/dist/index.js')));
  const map = JSON.parse(read(first).match(/importmap">([^<]+)</)[1]).imports;
  assert.equal(map['robust-predicates'], '../' + original + 'robust-predicates/index.js');
  const entry = key => new URL(map[key], pathToFileURL(first));
  const engine = await import(entry('@egret/engine'));
  const runtime = await import(entry('@egret/runtime'));
  assert.equal(typeof engine.Bitmap, 'function');
  assert.equal(engine.Bitmap, runtime.Bitmap);
  // The compiler stays lazy even if the import moves into a shared chunk.
  const chunks = join(root, original, 'chunks');
  const sources = readdirSync(chunks).map(path => read(join(chunks, path)));
  assert.ok(sources.some(text => /import\(["']\.\.\/engine\/dist\/web\/shader2d\/shaderCompiler.js/.test(text)));
  const legacy = await import(pathToFileURL(join(root, original, 'runtime/dist/Bitmap.js')));
  assert.equal(legacy.Bitmap, engine.Bitmap);
  assert.ok(!existsSync(join(root, 'shared/modules')));
  await assert.rejects(bundlePagesModules(root), /unstamped/);
});

test('Shanhai warms its verified chapter and title glyphs behind the recovery barrier', async t => {
  const { stageRecovery } = await import('./pages-static.mjs');
  const root = stage(t);
  cpSync(join(repository, original), join(root, original), { recursive: true });
  const dir = join(root, 'Shanhai');
  for (const name of ['vendor/importmap.json', 'engine-files.json', 'bundle/chapter.mjs',
    'bundle/manifest.json', 'bundle/chapter.gz', 'src/main.mjs', 'style.css']) {
    cpSync(join(repository, 'Shanhai', name), join(dir, name));
  }
  const file = join(dir, 'index.html');
  put(file, read(join(repository, 'Shanhai/index.html')).replaceAll('./vendor/', '../' + original));
  await bundlePagesModules(root);
  assert.deepEqual(stageRecovery(root), ['Shanhai']);
  const html = read(file);
  assert.ok(html.includes('<style>' + read(join(dir, 'style.css')) + '</style>'));
  assert.doesNotMatch(html, /<link rel="(?:stylesheet|modulepreload)"/);
  assert.match(html, /await globalThis.demoStaticReady;/);
  assert.match(html, /chapterBlob\('\.\/bundle\/chapter\.gz\?v=/);
  assert.match(html, /import\('\.\/bundle\/chapter\.mjs\?v=/);
  const hints = [...html.matchAll(/<link data-demo-hint="modulepreload" href="([^"]+)"([^>]*)>/g)];
  const urls = new Map(hints.map(([, href, attrs]) => [href, attrs]));
  assert.equal(urls.size, hints.length);
  for (const href of urls.keys()) {
    assert.ok(href.startsWith('../' + original) && existsSync(join(dir, href)), href);
    assert.doesNotMatch(href, /webgpu|hover|compat/i);
  }
  const imports = JSON.parse(read(join(dir, 'vendor/importmap.json'))).imports;
  for (const name of ['@egret/engine', '@egret/engine/bitmapfont', '@egret/engine/web/audio']) {
    assert.equal(urls.get(imports[name].replace('./vendor/', '../' + original)), '', name);
  }
  for (const name of ['webgl2', 'game/browserGameGlyphFont', 'text']) {
    assert.match(urls.get('../' + original + 'engine/dist/web/' + name + '.js'), /fetchpriority="low"/);
  }
});

test('unreviewed revisions and unsupported maps stay on their original module paths', async t => {
  const root = stage(t);
  const old = page(root, 'FengshenChronicle', 'f'.repeat(40));
  const extra = page(root, 'SandScroll');
  put(extra, '<base href="/">' + read(extra));
  const html = [old, extra].map(read);
  const result = await bundlePagesModules(root);
  assert.deepEqual(result.games, []);
  assert.deepEqual([old, extra].map(read), html);
  assert.ok(!existsSync(join(root, 'shared/modules')));
});

test('reject checkouts, stamped releases and a changed shared entry before rewriting the page', async t => {
  await assert.rejects(bundlePagesModules(repository), /unstamped/);
  const stamped = stage(t);
  put(join(stamped, 'pages-version.json'), '{}');
  await assert.rejects(bundlePagesModules(stamped), /unstamped/);
  const root = stage(t);
  const file = page(root, 'TaiwanMahjong');
  const html = read(file);
  cpSync(join(repository, original), join(root, original), { recursive: true });
  put(join(root, original, 'engine/dist/index.js'), 'export const fake = 1;');
  await assert.rejects(bundlePagesModules(root), /Unreviewed module/);
  assert.equal(read(file), html);
  assert.ok(!existsSync(join(root, 'shared/modules')));
});

test('workers use the shared projection entry only after their hashes have been verified', async t => {
  const { createHash } = await import('node:crypto');
  const root = stage(t);
  cpSync(join(repository, original), join(root, original), { recursive: true });
  const helper = 'worker-world3d.mjs';
  const content = 'export const projection = true;';
  const digest = createHash('sha256').update(content).digest('hex');
  for (const game of ['FPS', 'TeaHorseRoad']) {
    page(root, game);
    put(join(root, game, 'bundle', helper), content);
    put(join(root, game, 'bundle/manifest.json'), JSON.stringify({ engine: revision, outputs: { [helper]: digest } }));
  }
  for (const name of ['egret-game', 'management-game']) {
    const file = 'templates/' + name + '/index.html';
    put(join(root, file), read(join(repository, file)));
  }
  const first = join(root, 'FPS/bundle', helper);
  const second = join(root, 'TeaHorseRoad/bundle', helper);
  put(second, content + ' ');
  await assert.rejects(bundlePagesModules(root), /Unreviewed worker helper in TeaHorseRoad/);
  assert.equal(read(first), content);
  put(second, content);
  await bundlePagesModules(root);
  assert.equal(read(first), read(second));
  for (const file of [first, second]) {
    const manifest = JSON.parse(read(join(dirname(file), 'manifest.json')));
    assert.equal(manifest.outputs[helper], createHash('sha256').update(read(file)).digest('hex'));
  }
  for (const name of ['egret-game', 'management-game']) {
    const html = read(join(root, 'templates', name, 'index.html'));
    const { imports } = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
    assert(Object.values(imports).every(url => url.startsWith('../../' + original)));
  }
  const entry = JSON.parse(read(join(repository, 'FPS/vendor/importmap.json'))).imports['@egret/engine/world3d'];
  assert.equal(read(first), "export * from '../../" + original + entry.slice('./vendor/'.length) + "';\n");
});

test('a complete gallery fails closed on a missing or stale engine inventory', async t => {
  const { GAMES } = await import('../showcase/games.js');
  const root = stage(t);
  for (const { folder } of GAMES) page(root, folder);
  rmSync(join(root, 'LubanBridge/engine-files.json'));
  page(root, 'FivePhases', 'a'.repeat(40));
  await assert.rejects(bundlePagesModules(root), /Unshared game: .*FivePhases.*LubanBridge/);
});
