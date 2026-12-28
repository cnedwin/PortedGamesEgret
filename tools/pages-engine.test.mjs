import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { hydrateEngineFiles } from './engine-files.mjs';
import { compactPagesEngine, inspectSnapshot } from './pages-engine.mjs';
import { finalizeJyClient } from './pages-jy.mjs';
import { engineIdentityFiles } from '../JY/src/browser-imports.mjs';
import { checkSiteSize } from './pages-release.mjs';

const revision = 'a'.repeat(40);
const entry = 'engine/dist/index.js';
const state = 'engine/dist/nested/state.js';
const guide = 'egret/guide/index.txt';
const license = 'robust-predicates/LICENSE';
const files = {
  [entry]: "export { token } from './nested/state.js'; export const load = () => import('./nested/state.js');",
  [state]: 'export const token = {};',
  [guide]: 'Node guide',
  [license]: 'License text',
  'egret/third-party/pngjs/LICENSE': 'pngjs license',
};
const imports = {
  '@egret/engine': './vendor/' + entry,
  '#egret-state': './vendor/' + state,
  '@egret/spine': './vendor/spine/dist/index.js',
};
const html = '<script type="importmap">' + JSON.stringify({ imports }, null, 2) +
  '</script>\n<script type="module" src="./vendor/' + entry + '"></script>';
const shared = 'shared/egret/' + revision + '/';
const read = path => readFileSync(path, 'utf8');

function put(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

async function site(t, names = ['First', 'Second']) {
  const source = mkdtempSync(join(tmpdir(), 'pages-engine-'));
  t.after(() => rmSync(source, { recursive: true, force: true }));
  const root = join(source, 'site');
  for (const [name, bytes] of Object.entries(files)) put(join(source, shared, name), bytes);
  const pins = new Map([[revision, inspectSnapshot(source, revision).fingerprint]]);
  for (const game of names) {
    const folder = join(root, game);
    put(join(folder, 'engine-files.json'), JSON.stringify({ revision, files: Object.keys(files).sort() }));
    put(join(folder, 'vendor/SOURCE.md'), 'commit `' + revision + '`');
    put(join(folder, 'vendor/LICENSE'), 'Apache');
    put(join(folder, 'vendor/NOTICE'), 'Notice');
    put(join(folder, 'vendor/importmap.json'), JSON.stringify({ imports }));
    put(join(folder, 'vendor/spine/dist/index.js'), 'export default 1;');
    put(join(folder, 'index.html'), html);
  }
  await hydrateEngineFiles({ root, sourceRoot: source });
  return { source, root, compact: () => compactPagesEngine(root, source, pins) };
}

test('the reviewed Blob worker cannot authorize a new module, a changed URL or a different revision', async t => {
  const pin = 'ebe0a1984fa517f1a98365ffd75a57297c5d5c45';
  const file = 'engine/dist/web/ktx2/BrowserKtx2.js';
  const original = read(new URL('../shared/egret/' + pin + '/' + file, import.meta.url));
  const { source } = await site(t);
  const path = join(source, 'shared/egret', pin);
  put(join(path, file), original);
  assert.deepEqual(inspectSnapshot(source, pin).unsupported, []);
  put(join(path, file), original.replace('new Worker(script,', "new Worker('./worker.js',"));
  assert.deepEqual(inspectSnapshot(source, pin).unsupported, [file]);
  put(join(path, file), original);
  put(join(path, entry), original);
  assert.deepEqual(inspectSnapshot(source, pin).unsupported, [entry]);
  put(join(source, 'shared/egret', revision, file), original);
  assert.deepEqual(inspectSnapshot(source, revision).unsupported, [file]);
});

test('only import map targets change, with one module instance across old and new URLs', async t => {
  const { root, source, compact } = await site(t);
  const before = await checkSiteSize(root);
  const result = compact();
  assert.deepEqual(result, { games: 2, forwards: 4, shared: 5, saved: before - await checkSiteSize(root), skipped: {} });
  const expected = html.replace('./vendor/' + entry, '../' + shared + entry)
    .replace('./vendor/' + state, '../' + shared + state);
  const canonical = await import(pathToFileURL(join(root, shared, entry)));
  for (const game of ['First', 'Second']) {
    const vendor = join(root, game, 'vendor');
    assert.equal(read(join(root, game, 'index.html')), expected);
    assert.equal(read(join(vendor, 'importmap.json')), JSON.stringify({ imports }));
    assert.equal(read(join(vendor, 'spine/dist/index.js')), 'export default 1;');
    assert.equal(read(join(vendor, 'egret/third-party/pngjs/LICENSE')), 'pngjs license');
    assert.equal(read(join(vendor, license)), files[license]);
    assert.equal(existsSync(join(vendor, guide)), false);
    const old = await import(pathToFileURL(join(vendor, entry)));
    assert.equal(old.token, canonical.token);
    assert.equal((await canonical.load()).token, (await import(pathToFileURL(join(vendor, state)))).token);
    for (const name of [entry, state]) {
      const forward = read(join(vendor, name)).match(/^export \* from '([^']+)';/)[1];
      const base = 'https://example.org/repo/';
      assert.equal(new URL(forward, base + game + '/vendor/' + name).href, base + shared + name);
      assert.equal(read(join(root, shared, name)), files[name]);
      assert.equal(read(join(source, shared, name)), files[name]);
    }
  }
  assert.equal(read(join(root, shared, 'LICENSE')), 'Apache');
  assert.equal(read(join(root, shared, 'NOTICE')), 'Notice');
  assert.equal(read(join(root, shared, license)), files[license]);
  assert.throws(compact, /fresh Pages/);
});

test('shares the game with bundled workers and preserves unsupported pages and unreviewed pins', async t => {
  const games = ['JY', 'Base', 'Loader', 'Other', 'Modified', 'Ordinary', 'TeaHorseRoad'];
  const { root, compact } = await site(t, games);
  put(join(root, 'Base/index.html'), '<base href="../">' + html);
  put(join(root, 'Loader/index.html'), '<script src="vendor/importmap.js"></script>');
  put(join(root, 'Other/engine-files.json'), JSON.stringify({ revision: 'b'.repeat(40), files: [entry] }));
  put(join(root, 'Modified/vendor', state), 'export const token = 42;');
  const result = compact();
  assert.equal(result.games, 2);
  assert.ok(read(join(root, 'TeaHorseRoad/index.html')).includes('../shared/'));
  assert.deepEqual(Object.keys(result.skipped).sort(), games.slice(0, -2).sort());
  for (const game of Object.keys(result.skipped)) {
    assert.equal(read(join(root, game, 'vendor', entry)), files[entry]);
    assert.equal(read(join(root, game, 'index.html')).includes('../shared/'), false);
  }
  assert.equal(read(join(root, 'Modified/vendor', state)), 'export const token = 42;');
  assert.equal(read(join(root, 'Other/vendor', guide)), files[guide]);
});

test('a change to the reviewed snapshot preserves all local files', async t => {
  const { root, source, compact } = await site(t);
  put(join(source, shared, 'engine/dist/new.js'), 'export const added = 1;');
  assert.equal(compact().games, 0);
  assert.equal(read(join(root, 'First/vendor', guide)), files[guide]);
  for (const text of ['export default 1;', 'export { foo as default };', 'new Worker(url)', 'import.meta.url']) {
    put(join(source, shared, entry), text);
    assert.deepEqual(inspectSnapshot(source, revision).unsupported, [entry]);
  }
  put(join(source, shared, entry), files[entry]);
  put(join(source, shared, 'engine/dist/data.bin'), 'binary');
  assert.deepEqual(inspectSnapshot(source, revision).unsupported, ['engine/dist/data.bin']);
});

test('refuses checkouts and links before touching staged modules', async t => {
  const { source, root, compact } = await site(t);
  assert.throws(() => compactPagesEngine(source), /fresh Pages/);
  symlinkSync(source, join(root, 'link'), 'junction');
  assert.throws(compact, /symbolic link/);
  assert.equal(read(join(root, 'First/vendor', entry)), files[entry]);
});

async function jySite(t) {
  const { root, compact } = await site(t, ['JY']);
  const file = path => join(root, 'JY', path);
  const page = '<script src="./vendor/importmap.js"></script>';
  const map = { '@egret/engine': './vendor/' + entry };
  const loader = read(new URL('../JY/vendor/importmap.js', import.meta.url))
    .replace(/const imports = (\{[\s\S]*?\});/, 'const imports = {"@egret/engine":"./' + entry + '"};');
  put(file('index.html'), page);
  put(file('cast.html'), page);
  put(file('vendor/importmap.json'), JSON.stringify({ imports: map }));
  put(file('vendor/importmap.js'), loader);
  put(file('src/browser-imports.mjs'), read(new URL('../JY/src/browser-imports.mjs', import.meta.url)));
  put(file('src/browser-startup-modules.mjs'), '');
  put(file('web/main.mjs'), "import { token } from '@egret/engine';");
  put(file('web/jyx2/scene/native-home-view.mjs'), "import './cast.mjs';");
  put(file('web/jyx2/scene/cast.mjs'), "import { token } from '@egret/engine';");
  put(file('web/jyx2/home3d/scene.json'), '{"modulePreloads":[]}');
  put(file('data/offline-client.json'), '[]');
  put(file('browser/offline-generation.mjs'), '');
  mkdirSync(file('third-party'));
  return { root, compact, file };
}

test('JY classic maps, virtual play, lazy dependencies and offline hashes follow the same Pages graph', async t => {
  const { root, file, compact } = await jySite(t);
  const before = await checkSiteSize(root);
  const result = compact();
  assert.equal(result.games, 1);
  assert.equal(result.saved, before - await checkSiteSize(root));
  const prefix = '../' + shared;
  const loader = read(file('vendor/importmap.js'));
  const imports = JSON.parse(/const imports = (\{[\s\S]*?\});/.exec(loader)[1]);
  for (const base of ['https://egret.com/Demo/', 'https://example.org/PortedGamesEgret/']) {
    const src = base + 'JY/vendor/importmap.js';
    assert.equal(new URL(imports['@egret/engine'], src).href, base + shared + entry);
  }
  assert.ok(read(file('src/browser-imports.mjs')).includes("'" + prefix + "'"));
  const hints = () => read(file('src/browser-startup-modules.mjs'));
  assert.ok(hints().includes(prefix + state));
  assert.ok(!hints().includes('vendor/'));
  assert.deepEqual(JSON.parse(read(file('web/jyx2/home3d/scene.json'))).modulePreloads,
    ['play/jyx2/scene/cast.mjs']);

  // Replace the source module with a bundled entry, one static chunk and
  // a lazy one. Neither the old internal path nor unused chunks are needed.
  const chunk = 'chunks/current.js', lazy = 'chunks/lazy.js', other = 'chunks/other.js';
  const graph = new Map();
  for (const path of [...Object.values(engineIdentityFiles), 'engine/dist/web/webgpu.js', chunk, lazy, other]) {
    put(join(root, shared, path), 'export const token = {};');
    graph.set(path, { static: [], dynamic: [] });
  }
  put(join(root, shared, entry), "export { token } from '../../chunks/current.js'; export const load = () => import('../../chunks/lazy.js');");
  graph.set(entry, { static: [chunk], dynamic: [lazy] });
  const prebundle = await checkSiteSize(root);
  const saved = finalizeJyClient(root, revision, graph);
  assert.equal(saved, prebundle - await checkSiteSize(root));
  assert.ok(hints().includes(prefix + chunk));
  assert.ok(!hints().includes(lazy) && !hints().includes(state));
  const index = read(file('data/offline-client.json'));
  const client = new Map(JSON.parse(index));
  assert.ok(client.has(prefix + lazy) && client.has(prefix + chunk));
  assert.ok(!client.has(prefix + state) && !client.has(prefix + other) && !client.has('vendor/' + entry));
  const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
  for (const [path, digest] of client) assert.equal(sha256(read(file(path)).replaceAll('\r\n', '\n')), digest, path);
  assert.ok(read(file('browser/offline-generation.mjs')).includes(sha256(index)));
  graph.get(entry).dynamic.push('../foreign.js');
  assert.throws(() => finalizeJyClient(root, revision, graph), /invalid JY engine dependency/);
});

test('JY keeps the original offline kit and loader when the gallery has an unexpected base', async t => {
  const { compact, file } = await jySite(t);
  put(file('cast.html'), '<base href="../">' + read(file('cast.html')));
  assert.equal(compact().games, 0);
  assert.equal(read(file('vendor/' + entry)), files[entry]);
  assert.equal(read(file('data/offline-client.json')), '[]');
  assert.ok(!read(file('vendor/importmap.js')).includes('../shared/'));
});

test('JY refuses a modified classic loader even if its import map literal still matches', async t => {
  const { compact, file } = await jySite(t);
  const loader = file('vendor/importmap.js');
  put(loader, read(loader).replace('document.currentScript.src', 'document.baseURI'));
  assert.equal(compact().games, 0);
  assert.equal(read(file('vendor/' + entry)), files[entry]);
  assert.equal(read(file('data/offline-client.json')), '[]');
});
