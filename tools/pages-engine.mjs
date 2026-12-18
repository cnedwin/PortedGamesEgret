// Pages only. Run after hydrate and check-engine-copies, while the original bundle
// input hashes, import maps, game-local files and preloads can still be checked.
import { createHash } from 'node:crypto';
import {
  appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const repository = fileURLToPath(new URL('../', import.meta.url));
const reviewed = new Map([
  // Only enable a snapshot after checking its dependency graph and the source-mode games.
  ['f5c9d44c8b0ce01ba0e9a89b00d5eb9a3835b639', 'f33325063d8666cd5147b2a9630f90f310437da9c632828c0f13d7d60e2b9253'],
  ['ae9cdef4c91847a6694d1d07277a66910f3e0c0b', 'aedc58f82bb539d55ea2cd1c4913646bb1fd49274bfd7dfbb9b9bd2a9cbe0a98'],
  ['8335e0d4f3101576ac2642fe7428a27a67121666', 'a37a9eff355398486b6de1f5967be3c0078c9b354252627f83a8620ba338049a'],
  ['78a87ea3df23bc607fb483bd08fbf842ba49afab', '1e33aaf1d3e141f826c95cf5edfd47bf24ecf07da053639dfbed3f5e5f1685c0'],
]);
const nodeLauncherHash = '2fe5b1ecc55ce86bf582056fdaabf89c90cd89f8b9bc40feb9d7fcdf055af1fd';
const localOnly = new Map([
  ['JY', 'game-local preload lists and custom loader'],
  ['TeaHorseRoad', 'direct imports in terrain workers'],
]);
const read = path => readFileSync(path, 'utf8');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Include paths as well as content. A newly added helper, even under the same
// upstream pin, requires review before any part of a game can move.
export function inspectSnapshot(root, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Expected a full engine commit');
  const base = join(root, 'shared', 'egret', revision);
  const files = new Map();
  const unsupported = [];
  for (const entry of readdirSync(base, { withFileTypes: true, recursive: true })) {
    if (entry.isDirectory()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = relative(base, path).split(sep).join('/');
    if (!entry.isFile() || !/^[a-zA-Z0-9_./-]+$/.test(name)) throw new Error('Unexpected snapshot entry ' + name);
    const bytes = readFileSync(path);
    if (!name.startsWith('egret/') && name !== 'robust-predicates/LICENSE') {
      if (!/^(contracts|engine|runtime|robust-predicates)\/.+\.js$/.test(name) ||
          /\bimport\s*\.\s*meta\b|\b(?:export|as)\s+default\b|\bexport\s*\{[^}]*\bdefault\b|\bnew\s+(Shared)?Worker\s*\(/.test(bytes)) {
        unsupported.push(name);
      }
    }
    files.set(name, bytes);
  }
  const fingerprint = sha256([...files.keys()].sort().map(name => name + '\0' + sha256(files.get(name))).join('\n'));
  return { files, fingerprint, unsupported };
}

function rewriteMap(html, vendor, revision, modules) {
  if (/<base\b/i.test(html)) return;
  const maps = [...html.matchAll(/<script\s+type=["']importmap["']\s*>([\s\S]*?)<\/script>/gi)];
  if (maps.length !== 1) return;
  const raw = maps[0][1];
  const map = JSON.parse(raw);
  if (!map.imports || Object.keys(map).length !== 1 ||
      !isDeepStrictEqual(map.imports, JSON.parse(read(join(vendor, 'importmap.json'))).imports)) return;
  const prefix = '../shared/egret/' + revision + '/';
  const expected = {};
  for (const [key, target] of Object.entries(map.imports)) {
    if (!target.startsWith('./vendor/')) return;
    const name = target.slice('./vendor/'.length);
    if (modules.has(name)) expected[key] = prefix + name;
    else if (/^(contracts|runtime|engine|robust-predicates|egret)\//.test(name)) return;
    else expected[key] = target; // Game-specific packages, e.g. Spine, stay local.
  }
  if (!expected['@egret/engine']?.startsWith(prefix)) return;
  const after = raw.replace(/(:\s*")\.\/vendor\/([^"]+)"/g,
    (original, start, name) => modules.has(name) ? start + prefix + name + '"' : original);
  if (!isDeepStrictEqual(JSON.parse(after), { imports: expected })) return;
  const at = maps[0].index + maps[0][0].indexOf('>') + 1;
  return html.slice(0, at) + after + html.slice(at + raw.length);
}

// The reviewed egret/ tree serves only the Node CLI, guide and pngjs verifier.
// Keep every license. Leave unrecognized launchers and their files intact.
function omitNodeTools(vendor, files) {
  const launcher = join(vendor, 'egret.mjs');
  const remove = files.filter(name => name.startsWith('egret/') && !name.endsWith('/LICENSE'));
  if (existsSync(launcher)) {
    if (sha256(readFileSync(launcher)) !== nodeLauncherHash) return 0;
    remove.push('egret.mjs');
  }
  let saved = 0;
  for (const name of remove) {
    const path = join(vendor, name);
    saved += readFileSync(path).length;
    rmSync(path);
  }
  return saved;
}

export function compactPagesEngine(directory, source = repository, pins = reviewed) {
  const root = realpathSync(directory);
  if (existsSync(join(root, '.git')) || existsSync(join(root, 'shared/egret')) || root === realpathSync(source)) {
    throw new Error('Expected a fresh Pages staging directory, never a checkout');
  }
  const entries = readdirSync(root, { withFileTypes: true, recursive: true });
  if (entries.some(entry => entry.isSymbolicLink())) throw new Error('Unexpected symbolic link in Pages stage');
  const snapshots = new Map();
  const shared = new Map();
  const skipped = {};
  let games = 0, forwards = 0, saved = 0;
  for (const entry of entries) {
    if (entry.parentPath !== root || !entry.isDirectory()) continue;
    const game = entry.name;
    const folder = join(root, game);
    const inventory = join(folder, 'engine-files.json');
    if (!existsSync(inventory)) continue;
    const { revision, files } = JSON.parse(read(inventory));
    if (!pins.has(revision)) {
      skipped[game] = 'unreviewed revision ' + revision;
      continue;
    }
    if (!snapshots.has(revision)) snapshots.set(revision, inspectSnapshot(source, revision));
    const snapshot = snapshots.get(revision);
    if (snapshot.unsupported.length || snapshot.fingerprint !== pins.get(revision)) {
      skipped[game] = 'snapshot changed at ' + revision;
      continue;
    }
    const vendor = join(folder, 'vendor');
    if (!read(join(vendor, 'SOURCE.md')).includes('commit `' + revision + '`') ||
        !files.every(name => snapshot.files.has(name) && readFileSync(join(vendor, name)).equals(snapshot.files.get(name)))) {
      skipped[game] = 'inventory or restored bytes differ from the pinned snapshot';
      continue;
    }
    const modules = new Set(files.filter(name => !name.startsWith('egret/') && name.endsWith('.js')));
    const index = join(folder, 'index.html');
    const html = read(index);
    const updated = !localOnly.has(game) && rewriteMap(html, vendor, revision, modules);
    if (!updated && !localOnly.has(game)) {
      skipped[game] = 'unsupported page base, loader or import map';
      continue;
    }
    saved += omitNodeTools(vendor, files);
    if (localOnly.has(game)) {
      skipped[game] = localOnly.get(game);
      continue;
    }
    const dest = 'shared/egret/' + revision + '/';
    for (const name of [...modules, 'LICENSE', 'NOTICE', 'robust-predicates/LICENSE']) {
      const path = join(vendor, name);
      const target = dest + name;
      const bytes = snapshot.files.get(name) ?? readFileSync(path);
      if (!shared.has(target)) {
        const file = join(root, target);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, bytes, { flag: 'wx' });
        if (!readFileSync(file).equals(bytes)) throw new Error('Shared engine byte mismatch: ' + target);
        shared.set(target, bytes);
        saved -= bytes.length;
      } else if (!shared.get(target).equals(bytes)) throw new Error('Conflicting bytes at ' + target);
      if (!modules.has(name)) continue;
      // Old pages, editor tools and templates may use any previous module URL.
      // Forward every binding to the same revision URL used by the import map.
      const url = posix.relative(posix.dirname(game + '/vendor/' + name), target);
      const forward = "export * from '" + url + "';\n";
      writeFileSync(path, forward);
      saved += bytes.length - Buffer.byteLength(forward);
      forwards++;
    }
    writeFileSync(index, updated);
    saved += Buffer.byteLength(html) - Buffer.byteLength(updated);
    games++;
  }
  return { games, forwards, shared: shared.size, saved, skipped };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [directory, revision] = process.argv.slice(2);
  if (directory === 'review') {
    const { files, fingerprint, unsupported } = inspectSnapshot(repository, revision);
    if (unsupported.length) throw new Error('Review module location, exports or assets: ' + unsupported.join(', '));
    console.log('Review ' + files.size + ' files and check the game imports before adding this entry:');
    console.log("  ['" + revision + "', '" + fingerprint + "'],");
  } else {
    if (!directory || revision) throw new Error('Expected a fresh Pages staging directory');
    const { games, forwards, shared, saved, skipped } = compactPagesEngine(directory);
    const summary = `Pages engine: ${games} shared games, ${Object.keys(skipped).length} local, ${shared} shared files, ` +
      `${forwards} compatibility paths, ${saved.toLocaleString('en-US')} bytes saved.`;
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
    for (const [game, reason] of Object.entries(skipped)) {
      const warning = localOnly.get(game) === reason ? '' : '::warning::';
      console.log(warning + 'Kept local: ' + game + ' (' + reason + ')');
    }
  }
}
