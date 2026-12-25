import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { hydrateEngineFiles } from './engine-files.mjs';
import { compactPagesEngine, inspectSnapshot } from './pages-engine.mjs';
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
  const pin = 'cb6e72e1a232a1fc286035f053b1d065e3c8ed68';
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

test('shares the game with bundled workers and preserves custom preloads, unsupported pages and unreviewed pins', async t => {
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
