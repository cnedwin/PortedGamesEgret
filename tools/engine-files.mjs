import { createHash, randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { link, lstat, mkdir, open, readFile, readdir, rename, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const ENGINE_PACKAGES = ['contracts', 'egret', 'engine', 'robust-predicates', 'runtime'];
const REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));
const INVENTORY = 'engine-files.json';
const RECEIPT = '.egret-restored.json';
const GAME_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;
const REVISION = /^[0-9a-f]{40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const SAFE_PART = /^[A-Za-z0-9_.-]+$/;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function gameName(game) {
  if (typeof game !== 'string' || !GAME_NAME.test(game)) throw new Error('Expected a game folder directly under the repository');
  return game;
}

function validateFiles(files) {
  if (!Array.isArray(files) || !files.length) throw new Error('Missing engine file inventory');
  const seen = new Set();
  for (const file of files) {
    const parts = typeof file === 'string' ? file.split('/') : [];
    if (parts.length < 2 || !ENGINE_PACKAGES.includes(parts[0]) ||
        parts.some(part => !SAFE_PART.test(part) || part.endsWith('.'))) {
      throw new Error('Invalid engine path: ' + JSON.stringify(file));
    }
    const key = file.toLowerCase();
    if (seen.has(key)) throw new Error('Duplicate engine path: ' + file);
    seen.add(key);
  }
  if (files.some((file, index) => index > 0 && file < files[index - 1])) {
    throw new Error('Engine file inventory must be sorted');
  }
}

async function directory(base, parts, checked, create = false) {
  let path = base;
  for (const part of parts) {
    path = join(path, part);
    if (checked.has(path)) continue;
    if (create) {
      await mkdir(path).catch(error => {
        if (error.code !== 'EEXIST') throw error;
      });
    }
    if (!(await lstat(path)).isDirectory()) throw new Error('Not a regular directory: ' + path);
    checked.add(path);
  }
  return path;
}

async function regularFile(path) {
  if (!(await lstat(path)).isFile()) throw new Error('Not a regular file: ' + path);
  return readFile(path);
}

async function optional(read) {
  try {
    return await read();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function readMetadata(path, validate) {
  const bytes = await optional(() => regularFile(path));
  if (!bytes) return undefined;
  try {
    const data = JSON.parse(bytes);
    if (!data || typeof data.revision !== 'string' || !REVISION.test(data.revision) ||
        Object.keys(data).length !== 2) throw new Error('Expected an engine revision and file inventory');
    validate(data.files);
    return data;
  } catch (error) {
    throw new Error(path + ': ' + error.message, { cause: error });
  }
}

function readInventory(folder) {
  return readMetadata(join(folder, INVENTORY), validateFiles);
}

function readReceipt(folder) {
  return readMetadata(join(folder, RECEIPT), files => {
    if (!files || typeof files !== 'object' || Array.isArray(files)) throw new Error('Expected restored file hashes');
    validateFiles(Object.keys(files));
    for (const hash of Object.values(files)) {
      if (typeof hash !== 'string' || !SHA256.test(hash)) throw new Error('Invalid restored file hash');
    }
  });
}

async function vendorRevision(vendor) {
  const source = (await regularFile(join(vendor, 'SOURCE.md'))).toString('utf8');
  const revision = /commit `([0-9a-f]{40})`/.exec(source)?.[1];
  if (!revision) throw new Error('Missing full engine commit in ' + join(vendor, 'SOURCE.md'));
  return revision;
}

async function writeAtomic(file, bytes, exclusive = false) {
  const temporary = join(dirname(file), '.engine-file-' + randomUUID());
  const handle = await open(temporary, 'wx');
  try {
    try {
      await handle.writeFile(bytes);
    } finally {
      await handle.close();
    }
    if (exclusive) await link(temporary, file);
    else await rename(temporary, file);
  } finally {
    await unlink(temporary).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

async function unchangedStaleFile(path, hash) {
  const bytes = await optional(() => regularFile(path));
  if (!bytes) return false;
  if (sha256(bytes) !== hash) throw new Error('Locally modified stale engine file: ' + path + '. Move it outside vendor before retrying.');
  return true;
}

export async function hydrateEngineFiles({ root = REPO_ROOT, sourceRoot = root, game } = {}) {
  root = resolve(root);
  sourceRoot = resolve(sourceRoot);
  const local = root === sourceRoot;
  const names = game === undefined
    ? (await readdir(root, { withFileTypes: true }))
      .filter(entry => entry.isDirectory() && GAME_NAME.test(entry.name)).map(entry => entry.name).sort()
    : [gameName(game)];
  const checked = new Set();
  const loaded = new Map();
  const restores = [];
  const stale = [];
  const receipts = [];
  let games = 0;
  for (const name of names) {
    const folder = await directory(root, [name], checked);
    const inventory = await readInventory(folder);
    if (!inventory) continue;
    const vendor = await directory(folder, ['vendor'], checked);
    const revision = await vendorRevision(vendor);
    if (revision !== inventory.revision) throw new Error(name + ': engine inventory revision does not match vendor/SOURCE.md');
    games++;
    const previous = local ? await readReceipt(folder) : undefined;
    const files = {};
    // Read and validate every source before writing any destination.
    for (const file of inventory.files) {
      const parts = file.split('/');
      const filename = parts.pop();
      const shared = await directory(sourceRoot, ['shared', 'egret', revision, ...parts], checked);
      const source = join(shared, filename);
      if (!loaded.has(source)) {
        const bytes = await regularFile(source);
        loaded.set(source, { bytes, hash: local ? sha256(bytes) : undefined });
      }
      const { bytes, hash } = loaded.get(source);
      if (local) files[file] = hash;
      restores.push({ vendor, parts, filename, bytes });
    }
    if (local) receipts.push({ folder, previous, current: { revision, files } });
    for (const [file, hash] of Object.entries(previous?.files ?? {})) {
      if (Object.hasOwn(files, file)) continue;
      const parts = file.split('/');
      const filename = parts.pop();
      const parent = await optional(() => directory(vendor, parts, checked));
      if (!parent) continue;
      const path = join(parent, filename);
      if (await unchangedStaleFile(path, hash)) stale.push({ path, hash });
    }
  }
  for (const { path, hash } of stale) {
    if (await unchangedStaleFile(path, hash)) await optional(() => unlink(path));
  }
  for (const { vendor, parts, filename, bytes } of restores) {
    const parent = await directory(vendor, parts, checked, true);
    const file = join(parent, filename);
    const existing = await optional(() => regularFile(file));
    if (!existing?.equals(bytes)) await writeAtomic(file, bytes);
  }
  for (const { folder, previous, current } of receipts) {
    if (JSON.stringify(previous) !== JSON.stringify(current)) {
      await writeAtomic(join(folder, RECEIPT), JSON.stringify(current, null, 2) + '\n');
    }
  }
  return { games, files: restores.length };
}

async function packageFiles(vendor) {
  const files = [];
  async function walk(parts) {
    const path = join(vendor, ...parts);
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const child = [...parts, entry.name];
      if (entry.isDirectory()) await walk(child);
      else if (entry.isFile()) files.push(child.join('/'));
      else throw new Error('Not a regular file: ' + join(vendor, ...child));
    }
  }
  for (const name of ENGINE_PACKAGES) {
    const packagePath = join(vendor, name);
    const state = await optional(() => lstat(packagePath));
    if (!state) continue;
    if (!state.isDirectory()) throw new Error('Not a regular directory: ' + packagePath);
    await walk([name]);
  }
  files.sort();
  validateFiles(files);
  return files;
}

async function writeEngineIgnores(folder) {
  const target = join(folder, '.gitignore');
  const previous = (await optional(() => regularFile(target)))?.toString('utf8') ?? '';
  const lines = new Set(previous.split(/\r?\n/));
  const rules = ENGINE_PACKAGES.map(name => '/vendor/' + name + '/').filter(rule => !lines.has(rule));
  if (rules.length) {
    const separator = previous && !previous.endsWith('\n') ? '\n' : '';
    await writeAtomic(target, previous + separator + rules.join('\n') + '\n');
  }
}

export async function recordEngineFiles({ root = REPO_ROOT, game } = {}) {
  root = resolve(root);
  const checked = new Set();
  const folder = await directory(root, [gameName(game)], checked);
  const vendor = await directory(folder, ['vendor'], checked);
  await readInventory(folder);
  const revision = await vendorRevision(vendor);
  const files = await packageFiles(vendor);
  const missing = [];
  for (const file of files) {
    const parts = file.split('/');
    const filename = parts.pop();
    const bytes = await regularFile(join(vendor, ...parts, filename));
    const shared = ['shared', 'egret', revision, ...parts];
    const existing = await optional(async () => {
      const parent = await directory(root, shared, checked);
      return regularFile(join(parent, filename));
    });
    if (existing) {
      if (!existing.equals(bytes)) throw new Error('Conflicting bytes for ' + revision + '/' + file);
    } else {
      missing.push({ shared, filename, bytes, file });
    }
  }
  // A concurrent record can add the same path, but cannot replace bytes for an existing pin.
  for (const { shared, filename, bytes, file } of missing) {
    const parent = await directory(root, shared, checked, true);
    const target = join(parent, filename);
    try {
      await writeAtomic(target, bytes, true);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (!(await regularFile(target)).equals(bytes)) throw new Error('Conflicting bytes for ' + revision + '/' + file);
    }
  }
  await writeEngineIgnores(folder);
  await writeAtomic(join(folder, INVENTORY), JSON.stringify({ revision, files }, null, 2) + '\n');
  return { game, revision, files: files.length };
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

if (invokedDirectly()) {
  const [command, ...args] = process.argv.slice(2);
  const { values, positionals } = parseArgs({
    args,
    options: { root: { type: 'string' }, source: { type: 'string' }, game: { type: 'string' } },
    allowPositionals: true,
  });
  if (command === 'hydrate' && !positionals.length) {
    const { games, files } = await hydrateEngineFiles({ root: values.root, sourceRoot: values.source, game: values.game });
    console.log('Restored ' + files + ' engine files in ' + games + ' games.');
  } else if (command === 'record' && positionals.length === 1 && values.game === undefined && values.source === undefined) {
    const { game, revision, files } = await recordEngineFiles({ root: values.root, game: positionals[0] });
    console.log('Recorded ' + files + ' engine files for ' + game + ' at ' + revision + '.');
  } else {
    throw new Error('Use hydrate [--root <dir>] [--source <dir>] [--game <folder>] or record <game> [--root <dir>]');
  }
}
