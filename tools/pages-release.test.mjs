import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import {
  checkSiteSize, createRelease, pagesBudget, recoverDeployment, siteArchiveArgs, verifyRelease, VERSION_FILE, VERIFIED_FILES,
} from './pages-release.mjs';

const commit = 'a'.repeat(40);
const publicUrl = 'https://cnedwin.github.io/PortedGamesEgret/';

async function site(t) {
  const root = await mkdtemp(join(tmpdir(), 'egret-pages-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'showcase'));
  for (const path of VERIFIED_FILES) await writeFile(join(root, path), 'checked ' + path);
  return root;
}

test('the Pages archive omits test captures and keeps playable assets and scripts', async t => {
  const root = await site(t);
  const included = [
    'SnowTemple/index.html', 'SnowTemple/engine-files.json', 'SnowTemple/assets/title.webp', 'SnowTemple/test/bot.mjs',
    'SnowTemple/test/evidence/metrics.json', 'SnowTemple/test/fixtures/sample.png',
    'SnowTemple/test/fixtures/sample.mp4', 'TeaHorseRoad/media/ending.mp4',
    'MechanismCity/media/intro.webm', 'docs/first-creation-study/A.mp4',
    'showcase/media/snowtemple/cover.webp',
    'JY/data/full-game.json', 'JY/data/groups/core-abc012.jyg', 'JY/data/offline-client.json',
  ];
  const excluded = [
    'SnowTemple/test/baseline/title.png', 'SnowTemple/test/evidence/device.jpg',
    'Other/test/visual-comparison/detail.webp', 'Other/test/native-battle-evidence/battle.jpeg',
    'Other/test/evidence/safari/recording.MOV', 'Other/test/evidence/gesture.gif',
    'Other/test/visual-comparison/replay.webm', 'Other/test/native-shell-evidence/launch.mp4',
    'shared/egret/revision/engine/dist/host.js',
  ];
  for (const path of [...included, ...excluded]) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), path);
  }
  const git = (...args) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'Fixture');
  const sha = git('rev-parse', 'HEAD').toString().trim();
  const archive = git(...siteArchiveArgs(sha));
  const contents = new Set(execFileSync('tar', ['-tf', '-'], { input: archive }).toString().trim().split(/\r?\n/));
  for (const path of included) assert.ok(contents.has(path), path);
  for (const path of excluded) assert.ok(!contents.has(path), path);
});

test('the Pages limit checks the total file bytes in the staged archive', async t => {
  const root = await mkdtemp(join(tmpdir(), 'egret-pages-size-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'game'));
  await writeFile(join(root, 'index.html'), 'abc');
  await writeFile(join(root, 'game', 'model.bin'), Buffer.alloc(5));
  assert.equal(await checkSiteSize(root, 8), 8);
  const reports = [];
  await assert.rejects(checkSiteSize(root, 7, bytes => reports.push(bytes)), /8 bytes.*7 bytes/);
  assert.deepEqual(reports, [8]);
});

test('capacity warnings use decimal thresholds and only exceeding 1 GB blocks publishing', () => {
  for (const [bytes, status, type] of [
    [849_999_999, 'OK', null],
    [850_000_000, 'Warning', 'warning'],
    [899_999_999, 'Warning', 'warning'],
    [900_000_000, 'Critical', 'warning'],
    [1_000_000_000, 'Critical', 'warning'],
    [1_000_000_001, 'Blocked', 'error'],
  ]) {
    const { log, summary } = pagesBudget(bytes, true);
    assert.ok(summary.startsWith('### Pages capacity · ' + status + '\n'));
    assert.equal(log.startsWith('::'), Boolean(type));
    if (type) assert.ok(log.startsWith(`::${type} title=Pages capacity (${status})::`));
    assert.ok(pagesBudget(bytes).log.startsWith('[' + status + ']'));
    assert.ok(!summary.includes('::'));
  }
  assert.match(pagesBudget(1_000_000_001).summary, /1 byte .* over the 1 GB limit/);
});

test('capacity planning reserves room for updates and counts only whole example games', () => {
  const roomForThree = 1_000_000_000 - 200 * 2 ** 20;
  const { summary } = pagesBudget(roomForThree);
  assert.match(summary, /209,715,200 bytes \(200.00 MiB\) remaining/);
  assert.match(summary, /50 MiB update reserve.*150.00 MiB.*up to 3 at 50 MiB each/);
  assert.match(pagesBudget(roomForThree + 1).log, /up to 2 at 50 MiB/);
  assert.match(pagesBudget(999_999_999).log, /up to 0 at 50 MiB/);
  assert.doesNotMatch(pagesBudget(1_000_000_001).log, /available for new games/);
});

test('the staged manifest binds a full commit to actual public bytes', async t => {
  const root = await site(t);
  const expected = await createRelease(root, commit);
  assert.equal(expected.commit, commit);
  assert.deepEqual(JSON.parse(await readFile(join(root, VERSION_FILE), 'utf8')), expected);
  assert.deepEqual(Object.keys(expected.files), VERIFIED_FILES);
  await assert.rejects(createRelease(root, 'abcdef0'), /full commit SHA/);
});

test('mirror inventory tracks exact public paths, changes and removals without recursive receipts', async t => {
  const root = await site(t);
  await mkdir(join(root, 'Demo 甲'));
  await writeFile(join(root, '.do-not-serve'), 'private');
  const file = join(root, 'Demo 甲', 'a.bin.pack');
  await writeFile(file, Buffer.from([0, 255, 10]));
  const a = await createRelease(root, commit);
  const rows = JSON.parse(await readFile(join(root, 'demo-files.json'))).entries;
  assert.equal(rows.length, VERIFIED_FILES.length + 1);
  assert.deepEqual(rows[0].slice(0, 2), ['Demo 甲/a.bin.pack', 3]);
  assert.deepEqual(await createRelease(root, commit), a);
  await writeFile(file, Buffer.from([1, 255, 10]));
  assert.notEqual((await createRelease(root, commit)).mirror, a.mirror);
  await rm(file);
  await createRelease(root, commit);
  assert.equal(JSON.parse(await readFile(join(root, 'demo-files.json'))).entries.length, VERIFIED_FILES.length);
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
    'demo-files.json': 'stale inventory',
  })), /mirror inventory/);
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
