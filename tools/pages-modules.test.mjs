import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundlePagesModules } from './pages-modules.mjs';

const revision = 'cb6e72e1a232a1fc286035f053b1d065e3c8ed68';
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
  assert.equal(read(join(root, original, 'engine/dist/index.js')), read(join(repository, original, 'engine/dist/index.js')));
  const map = JSON.parse(read(first).match(/importmap">([^<]+)</)[1]).imports;
  assert.equal(map['robust-predicates'], '../' + original + 'robust-predicates/index.js');
  const entry = key => new URL(map[key], pathToFileURL(first));
  const engine = await import(entry('@egret/engine'));
  const runtime = await import(entry('@egret/runtime'));
  assert.equal(typeof engine.Bitmap, 'function');
  assert.equal(engine.Bitmap, runtime.Bitmap);
  assert.match(read(entry('@egret/engine/shader2d')), /import\("\.\//);
  await assert.rejects(bundlePagesModules(root), /unstamped/);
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
