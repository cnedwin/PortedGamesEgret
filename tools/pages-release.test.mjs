import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createRelease, recoverDeployment, verifyRelease, VERSION_FILE, VERIFIED_FILES } from './pages-release.mjs';

const commit = 'a'.repeat(40);
const publicUrl = 'https://cnedwin.github.io/PortedGamesEgret/';

async function site(t) {
  const root = await mkdtemp(join(tmpdir(), 'egret-pages-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'showcase'));
  for (const path of VERIFIED_FILES) await writeFile(join(root, path), 'checked ' + path);
  return root;
}

test('the staged manifest binds a full commit to actual public bytes', async t => {
  const root = await site(t);
  const expected = await createRelease(root, commit);
  assert.equal(expected.commit, commit);
  assert.deepEqual(JSON.parse(await readFile(join(root, VERSION_FILE), 'utf8')), expected);
  assert.deepEqual(Object.keys(expected.files), VERIFIED_FILES);
  await assert.rejects(createRelease(root, 'abcdef0'), /full commit SHA/);
});

test('public verification rejects an old manifest or a stale file even if HTTP succeeds', async t => {
  const root = await site(t);
  const expected = await createRelease(root, commit);
  const requests = [];
  function request(overrides = {}) {
    return async (url, options) => {
      const path = new URL(url).pathname.slice('/PortedGamesEgret/'.length) || 'index.html';
      requests.push({path, cache: options.cache});
      return new Response(overrides[path] ?? await readFile(join(root, path)));
    };
  }
  await verifyRelease(publicUrl, expected, request());
  assert.ok(requests.every(item => item.cache === 'no-store'));
  assert.ok(requests.some(item => item.path === 'index.html'));
  await assert.rejects(verifyRelease(publicUrl, expected, request({
    [VERSION_FILE]: JSON.stringify({ ...expected, commit: 'b'.repeat(40) }),
  })), /public commit/);
  await assert.rejects(verifyRelease(publicUrl, expected, request({
    [VERSION_FILE]: JSON.stringify({ commit, files: {} }),
  })), /different file hashes/);
  await assert.rejects(verifyRelease(publicUrl, expected, request({
    'showcase/games.js': 'previous catalog',
  })), /showcase\/games.js content/);
});

test('public verification rejects a rate limit without confusing it with a deployment failure', async t => {
  const root = await site(t);
  const expected = await createRelease(root, commit);
  await assert.rejects(verifyRelease(publicUrl, expected, async () => new Response('', {
    status: 429,
  })), /HTTP 429/);
});

function control(overrides = {}) {
  const calls = [];
  return [calls, {
    accepted: true,
    elapsed: 610_000,
    isCurrent: async () => true,
    isPublic: async () => false,
    getStatus: async () => '',
    cancel: async () => calls.push('cancel'),
    settle: async () => calls.push('settle'),
    ...overrides,
  }];
}

test('a timeout with blank Pages status can retry after a confirmed cancellation', async () => {
  const [calls, checks] = control();
  assert.equal(await recoverDeployment(checks), 'retry');
  assert.deepEqual(calls, ['cancel', 'settle']);
});

test('known cancelled timeout can retry without sending another cancellation', async () => {
  const [calls, checks] = control({ getStatus: async () => 'deployment_cancelled' });
  assert.equal(await recoverDeployment(checks), 'retry');
  assert.deepEqual(calls, ['settle']);
});

test('confirmation can catch a release which finished while the action was timing out', async () => {
  let requests = 0;
  const [calls, checks] = control({ isPublic: async () => ++requests === 2 });
  assert.equal(await recoverDeployment(checks), 'verify');
  assert.deepEqual(calls, ['cancel', 'settle']);
});

test('a late GitHub success still goes through public verification', async () => {
  const [calls, checks] = control({ getStatus: async () => 'succeed' });
  assert.equal(await recoverDeployment(checks), 'verify');
  assert.deepEqual(calls, []);
});

test('a superseded run never republishes, including when main changed during recovery', async () => {
  let checksOfMain = 0;
  const [calls, checks] = control({ isCurrent: async () => ++checksOfMain === 1 });
  assert.equal(await recoverDeployment(checks), 'superseded');
  assert.deepEqual(calls, ['cancel', 'settle']);
  const [earlyCalls, early] = control({ isCurrent: async () => false });
  assert.equal(await recoverDeployment(early), 'superseded');
  assert.deepEqual(earlyCalls, []);
});

test('permanent, early or unconfirmed failures do not start another deployment', async () => {
  for (const overrides of [
    { accepted: false },
    { elapsed: 8_000 },
    { getStatus: async () => 'deployment_content_failed' },
    { getStatus: async () => 'syncing_files' },
    { getStatus: (() => { const statuses = ['deployment_cancelled', '']; return async () => statuses.shift(); })() },
    { cancel: async () => { throw new Error('cancel refused'); } },
  ]) {
    const [, checks] = control(overrides);
    await assert.rejects(recoverDeployment(checks));
  }
});
