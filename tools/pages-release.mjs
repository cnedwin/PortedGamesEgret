import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

export const VERSION_FILE = 'pages-version.json';
export const MIRROR_INDEX = 'demo-files.json';
export const VERIFIED_FILES = [
  'index.html',
  'capabilities.html',
  'showcase/site.js',
  'showcase/admin-url.js',
  'showcase/matrix.js',
  'showcase/games.js',
  'showcase/capabilities.js',
];

const DEPLOY_TIMEOUT = 600_000;
const PAGES_LIMIT_BYTES = 1_000_000_000;
const MIB = 2 ** 20;
const PLANNING_RESERVE = 50 * MIB;
const EXAMPLE_GAME_SIZE = 50 * MIB;
export const TEST_CAPTURE_DIRECTORIES = [
  'baseline',
  'engine-refresh-7fb371ac',
  'evidence',
  'native-battle-evidence',
  'native-engine-gap-evidence',
  'native-performance-evidence',
  'native-realm-evidence',
  'native-shell-evidence',
  'visual-comparison',
];
export const TEST_CAPTURE_EXTENSIONS = [
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'mp4', 'webm', 'mov', 'm4v',
];
const CANCELLABLE = new Set(['', 'deployment_queued', 'deployment_in_progress', 'syncing_files', 'updating_status']);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function checkCommit(commit) {
  if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error('A full commit SHA is required');
  }
}

export function siteArchiveArgs(commit) {
  checkCommit(commit);
  // Preserve other test paths because browsers can load test scripts and fixtures.
  const captures = TEST_CAPTURE_DIRECTORIES.flatMap(directory =>
    TEST_CAPTURE_EXTENSIONS.map(ext => `:(exclude,glob,icase)**/test/${directory}/**/*.${ext}`));
  // The workflow restores the game-local files from the checked-out snapshot.
  return ['archive', '--format=tar', commit, '--', '.', ':(exclude,glob)shared/egret/**', ...captures];
}

export async function checkSiteSize(directory, limit = PAGES_LIMIT_BYTES, report) {
  let bytes = 0;
  for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) bytes += (await stat(join(entry.parentPath, entry.name))).size;
  }
  // Report even a rejected build so its summary shows how many bytes to remove.
  await report?.(bytes);
  if (bytes > limit) throw new Error(`Pages content is ${bytes} bytes, exceeding the limit of ${limit} bytes`);
  return bytes;
}

export function pagesBudget(bytes, actions = false) {
  const remaining = PAGES_LIMIT_BYTES - bytes;
  const format = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'byte' : 'bytes'} (${(n / MIB).toFixed(2)} MiB)`;
  const available = Math.max(0, remaining - PLANNING_RESERVE);
  const status = remaining < 0 ? 'Blocked' : bytes >= 900_000_000 ? 'Critical' : bytes >= 850_000_000 ? 'Warning' : 'OK';
  const space = remaining < 0 ? `${format(-remaining)} over the 1 GB limit.`
    : `${format(remaining)} remaining before the 1 GB limit.`;
  const note = `Pages payload: ${format(bytes)}. ${space}`;
  const plan = remaining < 0 ? 'Reduce the staged files before publishing.'
    : `With a ${PLANNING_RESERVE / MIB} MiB update reserve, ${format(available)} available for new games` +
      ` (up to ${Math.floor(available / EXAMPLE_GAME_SIZE)} at ${EXAMPLE_GAME_SIZE / MIB} MiB each including screenshots and dependencies).`;
  const severity = remaining < 0 ? 'error' : 'warning';
  const prefix = actions && status !== 'OK' ? `::${severity} title=Pages capacity (${status})::` : '';
  return {
    log: `${prefix}[${status}] ${note}\n${plan}`,
    summary: `### Pages capacity · ${status}\n\n${note}\n\n${plan}\n`,
  };
}

// Inventory the compacted public tree, including engine shims and packed assets.
// Hidden paths are omitted by upload-pages-artifact. Never hash the two receipts
// into themselves, even when re-stamping a previous staging directory.
async function mirrorInventory(directory, commit) {
  const paths = [];
  for (const item of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (item.isSymbolicLink()) throw new Error('Unexpected link in Pages inventory');
    if (!item.isFile()) continue;
    const path = relative(directory, join(item.parentPath, item.name)).split(sep).join('/');
    if (path === VERSION_FILE || path === MIRROR_INDEX || path.split('/').some(p => p.startsWith('.'))) continue;
    paths.push(path);
  }
  paths.sort();
  const entries = [];
  for (let start = 0; start < paths.length; start += 12) {
    const batch = paths.slice(start, start + 12);
    entries.push(...await Promise.all(batch.map(async path => {
      const bytes = await readFile(join(directory, path));
      return [path, bytes.length, digest(bytes)];
    })));
  }
  return JSON.stringify({ schema: 1, commit, entries }) + '\n';
}

export async function createRelease(directory, commit) {
  checkCommit(commit);
  const files = {};
  for (const path of VERIFIED_FILES) files[path] = digest(await readFile(join(directory, path)));
  const index = await mirrorInventory(directory, commit);
  await writeFile(join(directory, MIRROR_INDEX), index);
  const release = { commit, files, mirror: digest(index) };
  await writeFile(join(directory, VERSION_FILE), JSON.stringify(release) + '\n');
  return release;
}

export async function verifyRelease(site, expected, request = fetch) {
  checkCommit(expected.commit);
  const base = new URL(site);
  if (!base.pathname.endsWith('/')) base.pathname += '/';

  async function read(path) {
    const response = await request(new URL(path, base), {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status !== 200) throw new Error(`${path || 'Home page'} returned HTTP ${response.status}`);
    return response;
  }

  const versionUrl = `${VERSION_FILE}?rev=${expected.commit}`;
  const deployed = await (await read(versionUrl)).json();
  if (deployed.commit !== expected.commit) {
    throw new Error(`Expected ${expected.commit}, public commit is ${deployed.commit ?? 'missing'}`);
  }
  if (!deployed.files || Object.keys(deployed.files).length !== VERIFIED_FILES.length ||
    VERIFIED_FILES.some(path => deployed.files[path] !== expected.files[path])) {
    throw new Error('The public version record contains different file hashes');
  }
  if (expected.mirror) {
    const index = await read(MIRROR_INDEX + '?rev=' + expected.commit);
    if (deployed.mirror !== expected.mirror || digest(Buffer.from(await index.arrayBuffer())) !== expected.mirror) {
      throw new Error('The public mirror inventory differs from the release artifact');
    }
  }
  await Promise.all(VERIFIED_FILES.map(async path => {
    // Verify the actual homepage route and the canonical asset URLs that a visitor loads.
    const response = await read(path === 'index.html' ? '' : path);
    if (digest(Buffer.from(await response.arrayBuffer())) !== expected.files[path]) {
      throw new Error(`${path} content differs from the release artifact`);
    }
  }));
}

export async function recoverDeployment({ accepted, elapsed, isCurrent, isPublic, getStatus, cancel, settle }) {
  if (!(await isCurrent())) return 'superseded';
  if (!accepted) throw new Error('Pages did not accept the first deployment. See its action log.');
  if (await isPublic()) return 'verify';

  const status = await getStatus();
  if (status === 'succeed') return 'verify';
  let cancellationConfirmed = false;
  if (status !== 'deployment_failed') {
    if (!(elapsed >= DEPLOY_TIMEOUT)) throw new Error(`Pages stopped before its timeout with status ${JSON.stringify(status)}`);
    if (status !== 'deployment_cancelled') {
      if (!CANCELLABLE.has(status)) throw new Error(`Pages status ${JSON.stringify(status)} is not safe to retry`);
      // Pages sometimes returns an empty status after a timeout. Require an accepted cancellation.
      await cancel();
      cancellationConfirmed = true;
    }
  }
  await settle();

  if (!(await isCurrent())) return 'superseded';
  if (await isPublic()) return 'verify';
  const settled = await getStatus();
  if (settled === 'succeed') return 'verify';
  const terminal = ['deployment_cancelled', 'deployment_failed'].includes(settled);
  if (!terminal && !(cancellationConfirmed && settled === '')) {
    throw new Error(`Pages did not confirm a terminal state after cancellation: ${JSON.stringify(settled)}`);
  }
  return await isCurrent() ? 'retry' : 'superseded';
}

async function api(path, method = 'GET') {
  const { GH_TOKEN, GITHUB_API_URL, GITHUB_REPOSITORY } = process.env;
  if (!GH_TOKEN || !GITHUB_API_URL || !GITHUB_REPOSITORY) throw new Error('GitHub Actions API settings are required');
  const response = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub ${method} ${path} returned HTTP ${response.status}`);
  return response;
}

async function mainIs(commit) {
  const ref = await (await api('git/ref/heads/main')).json();
  checkCommit(ref.object?.sha);
  return ref.object.sha === commit;
}

async function output(key, value) {
  await appendFile(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

async function usesActionsPublishing() {
  const pages = await (await api('pages')).json();
  return pages.build_type === 'workflow';
}

async function gate(commit) {
  if (!(await mainIs(commit))) {
    console.log(`Superseded by a newer main commit; skipped ${commit}`);
    await output('deploy', 'false');
    return;
  }
  if (!(await usesActionsPublishing())) {
    console.log('Pages is still owned by branch publishing; skipped the Actions deployment.');
    await output('deploy', 'false');
    return;
  }
  await output('deploy', 'true');
  await output('started', Date.now());
}

async function recover(site, expected) {
  const path = `pages/deployments/${expected.commit}`;
  const decision = await recoverDeployment({
    accepted: Boolean(process.env.FIRST_PAGE_URL),
    elapsed: Date.now() - Number(process.env.FIRST_STARTED),
    isCurrent: async () => await mainIs(expected.commit) && await usesActionsPublishing(),
    isPublic: async () => {
      try {
        await verifyRelease(site, expected);
        return true;
      } catch {
        return false;
      }
    },
    getStatus: async () => (await (await api(path)).json()).status,
    cancel: async () => {
      const response = await api(`${path}/cancel`, 'POST');
      if (response.status !== 204) throw new Error(`Unexpected Pages cancellation response: ${response.status}`);
      console.log('Pages confirmed cancellation of the timed-out deployment.');
    },
    settle: () => sleep(20_000),
  });
  console.log(`Deployment recovery decision: ${decision}`);
  await output('decision', decision);
}

async function waitForPublic(site, expected) {
  const deadline = Date.now() + 10 * 60_000;
  do {
    try {
      await verifyRelease(site, expected);
      const note = `Public Pages verified at \`${expected.commit}\` ([showcase](${site})).\n`;
      console.log(note.trim());
      if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, note);
      return;
    } catch (error) {
      console.log(error.message);
    }
    await sleep(25_000);
  } while (Date.now() < deadline);
  throw new Error(`Could not verify public Pages for ${expected.commit} within ten minutes`);
}

async function main() {
  const [command, directory, revision] = process.argv.slice(2);
  if (command === 'archive') {
    const result = spawnSync('git', siteArchiveArgs(directory), { stdio: ['ignore', 'inherit', 'inherit'] });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error('Could not create the Pages archive');
    return;
  }
  if (command === 'stamp') {
    console.log(JSON.stringify(await createRelease(directory, revision)));
    return;
  }
  if (command === 'check-size') {
    return checkSiteSize(directory, PAGES_LIMIT_BYTES, async bytes => {
      const { log, summary } = pagesBudget(bytes, process.env.GITHUB_ACTIONS === 'true');
      console.log(log);
      if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
    });
  }
  const expected = JSON.parse(process.env.PAGES_EXPECTED);
  checkCommit(expected.commit);
  if (process.env.GITHUB_SHA && expected.commit !== process.env.GITHUB_SHA) {
    throw new Error('The release artifact and workflow commit do not match');
  }
  if (command === 'gate') await gate(expected.commit);
  else if (command === 'recover') await recover(process.env.PAGES_SITE, expected);
  else if (command === 'verify') await waitForPublic(process.env.PAGES_SITE, expected);
  else throw new Error('Expected archive, stamp, check-size, gate, recover or verify');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
