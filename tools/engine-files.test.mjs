import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ENGINE_PACKAGES, hydrateEngineFiles, recordEngineFiles } from './engine-files.mjs';

const revision = 'a'.repeat(40);
const runtime = 'engine/dist/index.js';
const guide = 'egret/guide/hello.txt';

async function checkout(t) {
  const root = await mkdtemp(join(tmpdir(), 'ported-engine-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

async function write(root, path, bytes) {
  const file = join(root, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, bytes);
}

async function manifest(root, game, files, pin = revision) {
  await write(root, game + '/vendor/SOURCE.md', '# Vendored engine\ncommit `' + pin + '`\n');
  await write(root, game + '/engine-files.json', JSON.stringify({ revision: pin, files }));
}

test('hydrates only the exact pinned inventory at the existing game vendor paths', async t => {
  const root = await checkout(t);
  const sourceRoot = await checkout(t);
  await manifest(root, 'Case', [runtime]);
  await write(sourceRoot, 'shared/egret/' + revision + '/' + runtime, Buffer.from([0, 255, 9]));
  await write(sourceRoot, 'shared/egret/' + revision + '/' + guide, 'unselected');
  await write(root, 'Case/vendor/importmap.json', '{}');
  await write(root, 'Legacy/vendor/' + runtime, 'legacy');
  assert.deepEqual(await hydrateEngineFiles({ root, sourceRoot }), { games: 1, files: 1 });
  assert.deepEqual(await readFile(join(root, 'Case/vendor', runtime)), Buffer.from([0, 255, 9]));
  await assert.rejects(readFile(join(root, 'Case/vendor', guide)), { code: 'ENOENT' });
  assert.equal(await readFile(join(root, 'Case/vendor/importmap.json'), 'utf8'), '{}');
  assert.equal(await readFile(join(root, 'Legacy/vendor', runtime), 'utf8'), 'legacy');
  await assert.rejects(readFile(join(root, 'Case/.egret-restored.json')), { code: 'ENOENT' });
  assert.deepEqual(await hydrateEngineFiles({ root, sourceRoot, game: 'Case' }), { games: 1, files: 1 });
});

test('an engine upgrade removes stale restored files and preserves local edits', async t => {
  const root = await checkout(t);
  const nextRevision = 'b'.repeat(40);
  const otherStale = 'contracts/dist/legacy.js';
  const unrelated = 'engine/dist/local-note.txt';
  const vendor = file => 'Case/vendor/' + file;
  await manifest(root, 'Case', [otherStale, guide, runtime]);
  await write(root, 'shared/egret/' + revision + '/' + runtime, 'old runtime');
  await write(root, 'shared/egret/' + revision + '/' + guide, 'old guide');
  await write(root, 'shared/egret/' + revision + '/' + otherStale, 'old contract');
  await write(root, vendor(unrelated), 'local note');
  await hydrateEngineFiles({ root });

  await rm(join(root, 'shared/egret', revision), { recursive: true });
  await manifest(root, 'Case', [runtime], nextRevision);
  await write(root, 'shared/egret/' + nextRevision + '/' + runtime, 'new runtime');
  await write(root, vendor(guide), 'local edit');
  await assert.rejects(hydrateEngineFiles({ root }), /locally modified stale engine file/i);
  assert.equal(await readFile(join(root, vendor(guide)), 'utf8'), 'local edit');
  assert.equal(await readFile(join(root, vendor(otherStale)), 'utf8'), 'old contract');
  assert.equal(await readFile(join(root, vendor(runtime)), 'utf8'), 'old runtime');

  await write(root, vendor(guide), 'old guide');
  await hydrateEngineFiles({ root });
  await assert.rejects(readFile(join(root, vendor(guide))), { code: 'ENOENT' });
  await assert.rejects(readFile(join(root, vendor(otherStale))), { code: 'ENOENT' });
  assert.equal(await readFile(join(root, vendor(runtime)), 'utf8'), 'new runtime');
  assert.equal(await readFile(join(root, vendor(unrelated)), 'utf8'), 'local note');
  assert.equal(JSON.parse(await readFile(join(root, 'Case/.egret-restored.json'), 'utf8')).revision, nextRevision);
});

test('the CLI can be invoked through a linked directory', async t => {
  const root = await checkout(t);
  const tools = fileURLToPath(new URL('.', import.meta.url));
  await symlink(tools, join(root, 'cli'), 'junction');
  await manifest(root, 'Case', [runtime]);
  await write(root, 'shared/egret/' + revision + '/' + runtime, 'engine bytes');
  const output = execFileSync(process.execPath, [
    join(root, 'cli', 'engine-files.mjs'), 'hydrate', '--root', root,
  ], { encoding: 'utf8' });
  assert.match(output, /Restored 1 engine files in 1 games/);
  assert.equal(await readFile(join(root, 'Case/vendor', runtime), 'utf8'), 'engine bytes');
});

test('missing and invalid files fail before any game files are hydrated', async t => {
  const root = await checkout(t);
  await manifest(root, 'Case', [guide, runtime]);
  await write(root, 'shared/egret/' + revision + '/' + guide, 'guide');
  await assert.rejects(hydrateEngineFiles({ root }), { code: 'ENOENT' });
  await assert.rejects(readFile(join(root, 'Case/vendor', guide)), { code: 'ENOENT' });
  await manifest(root, 'Case', ['engine/../../keep.txt']);
  await assert.rejects(hydrateEngineFiles({ root }), /invalid engine path/i);
  await manifest(root, 'Case', [runtime, runtime]);
  await assert.rejects(hydrateEngineFiles({ root }), /duplicate engine path/i);
  await manifest(root, 'Case', [runtime]);
  await write(root, 'Case/vendor/SOURCE.md', 'commit `' + 'b'.repeat(40) + '`');
  await assert.rejects(hydrateEngineFiles({ root }), /revision does not match/i);
});

test('restore refuses linked package paths', async t => {
  const root = await checkout(t);
  const external = await checkout(t);
  await manifest(root, 'Case', [runtime]);
  await write(root, 'shared/egret/' + revision + '/' + runtime, 'source');
  await symlink(external, join(root, 'Case/vendor/engine'), 'junction');
  await assert.rejects(hydrateEngineFiles({ root }), /not a regular directory/i);
  await assert.rejects(readFile(join(external, 'dist/index.js')), { code: 'ENOENT' });
});

test('records generated files, preserves unrelated ignore rules, and refuses conflicting bytes', async t => {
  const root = await checkout(t);
  await write(root, 'Case/vendor/SOURCE.md', '# Vendored engine\ncommit `' + revision + '`\n');
  await write(root, 'Case/vendor/' + runtime, 'first');
  await write(root, 'Case/.gitignore', '/test-output/');
  assert.deepEqual(await recordEngineFiles({ root, game: 'Case' }), { game: 'Case', revision, files: 1 });
  assert.equal(await readFile(join(root, 'shared/egret', revision, runtime), 'utf8'), 'first');
  const expected = { revision, files: [runtime] };
  const inventory = join(root, 'Case/engine-files.json');
  assert.equal(await readFile(inventory, 'utf8'), JSON.stringify(expected, null, 2) + '\n');
  assert.equal(await readFile(join(root, 'Case/.gitignore'), 'utf8'),
    ['/test-output/', ...ENGINE_PACKAGES.map(name => '/vendor/' + name + '/'), ''].join('\n'));

  await write(root, 'Case/vendor/' + runtime, 'modified');
  await write(root, 'Case/vendor/' + guide, 'new guide');
  await assert.rejects(recordEngineFiles({ root, game: 'Case' }), /conflicting bytes/i);
  assert.equal(await readFile(join(root, 'shared/egret', revision, runtime), 'utf8'), 'first');
  assert.equal(await readFile(inventory, 'utf8'), JSON.stringify(expected, null, 2) + '\n');
  await assert.rejects(readFile(join(root, 'shared/egret', revision, guide)), { code: 'ENOENT' });
});
