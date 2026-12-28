// Exercise the public CLI from a fresh clone with neither hydrated previews
// nor a sibling engine checkout. Only the disposable clone is changed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MANAGEMENT_TEMPLATE, TEMPLATE, vendorFolder } from '../tools/check-standard.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));

test('both template previews share the snapshot and scaffold independent games without an engine checkout', t => {
  const temp = mkdtempSync(join(tmpdir(), 'egret-starters-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'gallery');
  const copy = path => cpSync(join(repository, path), join(root, path), { recursive: true });
  for (const file of ['create-game', 'engine-files', 'check-standard', 'engine-notes']) copy('tools/' + file + '.mjs');
  for (const language of ['Cns', 'en']) copy('docs/' + language + '/management-first-playable.md');
  copy('shared/egret');
  // Child suites are independent runners, not nested node:test workers.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = (...args) => execFileSync(process.execPath, args, { cwd: root, env, encoding: 'utf8' });

  for (const [preset, template, name] of [
    ['standard', TEMPLATE, 'NewLamp'], ['management', MANAGEMENT_TEMPLATE, 'NewVillage']
  ]) {
    const vendor = vendorFolder(template);
    const preview = join(template, vendor);
    assert.ok(!existsSync(join(repository, template, 'vendor')), 'the preview should not ship an engine copy');
    copy(template);
    copy(join(preview, '..', 'engine-files.json'));
    for (const entry of readdirSync(join(repository, preview), { withFileTypes: true })) {
      if (entry.isFile()) copy(join(preview, entry.name));
    }
    run('tools/create-game.mjs', name, '--template', preset, '--title', '测试 · Test');
    assert.ok(!existsSync(join(root, preview, 'engine')), 'scaffolding should leave the preview untouched');
    const target = join(root, name);
    const read = path => readFileSync(join(target, path), 'utf8');
    const { revision, files } = JSON.parse(read('engine-files.json'));
    assert.ok(read('README.md').includes(revision));
    assert.ok(!read('README.md').includes(vendor));
    assert.ok(!existsSync(join(target, 'test/baseline')));
    const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(read('index.html'))[1]);
    assert.deepEqual(map, JSON.parse(read('vendor/importmap.json')));
    for (const url of Object.values(map.imports)) assert.ok(url.startsWith('./vendor/'));
    for (const file of files) {
      const expected = readFileSync(join(root, 'shared/egret', revision, file));
      assert.ok(readFileSync(join(target, 'vendor', file)).equals(expected), file);
    }
    const tests = readdirSync(join(target, 'test')).filter(file => file.endsWith('.test.mjs'));
    const report = run('--test', '--test-reporter=tap', ...tests.map(file => join(name, 'test', file)));
    assert.match(report, /# pass [1-9]/);
  }
});
