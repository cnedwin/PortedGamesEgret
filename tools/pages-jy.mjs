// JY uses the classic generated map for its title and gallery, then a service
// worker builds /play/'s map from vendor/importmap.json. Keep the latter as
// local metadata so older workers can still read it during an upgrade.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { engineIdentityFiles } from '../JY/src/browser-imports.mjs';
import { offlineClient } from '../JY/tools/build-offline-client.mjs';

// The current generated classic loader resolves its map against currentScript.
// A change to that behavior needs review independently of the entry list.
const loaderTemplate = '7814e4e63e341aad91ea5775eca766cc5c3b6edff8ee2e735ccec8f4aa48202e';

export function planJyClient(folder, revision, modules) {
  const prefix = '../shared/egret/' + revision + '/';
  const read = file => readFileSync(join(folder, file), 'utf8');
  for (const file of ['index.html', 'cast.html']) {
    if (!existsSync(join(folder, file))) return;
    const html = read(file);
    if (/<base\b|\btype=["']importmap["']/i.test(html) ||
        html.split('<script src="./vendor/importmap.js"></script>').length !== 2) return;
  }
  const { imports } = JSON.parse(read('vendor/importmap.json'));
  if (!imports?.['@egret/engine']) return;
  const local = {}, shared = {};
  for (const [key, url] of Object.entries(imports)) {
    if (!url.startsWith('./vendor/')) return;
    const name = url.slice('./vendor/'.length);
    if (!modules.has(name)) return;
    local[key] = './' + name;
    // The loader resolves against document.currentScript, one directory deeper.
    shared[key] = '../' + prefix + name;
  }
  const loader = read('vendor/importmap.js');
  const literal = /const imports = (\{[\s\S]*?\});/.exec(loader)?.[1];
  if (!literal || !isDeepStrictEqual(JSON.parse(literal), local)) return;
  const template = loader.replace(literal, '{}').replaceAll('\r\n', '\n');
  if (createHash('sha256').update(template).digest('hex') !== loaderTemplate) return;
  const resolver = read('src/browser-imports.mjs');
  const anchor = "export const browserEngineRoot = 'vendor/';";
  if (resolver.split(anchor).length !== 2) return;

  return () => {
    const updated = loader.replace(literal, () => JSON.stringify(shared, null, 2));
    const changed = resolver.replace(anchor, "export const browserEngineRoot = '" + prefix + "';");
    writeFileSync(join(folder, 'vendor/importmap.js'), updated);
    writeFileSync(join(folder, 'src/browser-imports.mjs'), changed);
    return Buffer.byteLength(loader) + Buffer.byteLength(resolver)
      - Buffer.byteLength(updated) - Buffer.byteLength(changed)
      + rebuildClient(folder, revision, modules);
  };
}

// Rebuild before GLB packing: offline checks verify the decompressed body.
// Account for every changed byte in the Pages size summary.
function rebuildClient(folder, revision, modules) {
  const size = () => ['src/browser-startup-modules.mjs', 'web/jyx2/home3d/scene.json',
    'data/offline-client.json', 'browser/offline-generation.mjs']
    .reduce((total, file) => total + statSync(join(folder, file)).size, 0);
  const before = size();
  const generator = fileURLToPath(new URL('../JY/tools/generate-startup-preloads.mjs', import.meta.url));
  execFileSync(process.execPath, ['--experimental-vm-modules', generator, '--pages', folder, revision]);
  const client = offlineClient(folder, '../shared/egret/' + revision + '/', modules);
  for (const [file, body] of client.output) writeFileSync(join(folder, file), body);
  return before - size();
}

// Once the shared engine has been bundled, the opt-in offline kit needs all
// reachable lazy backends too, but none of the unused compatibility paths.
export function finalizeJyClient(root, revision, graph) {
  const folder = join(root, 'JY');
  if (!existsSync(join(folder, 'engine-files.json'))) return 0;
  const read = file => readFileSync(join(folder, file), 'utf8');
  const prefix = '../shared/egret/' + revision + '/';
  if (!/^[a-f0-9]{40}$/.test(revision) || JSON.parse(read('engine-files.json')).revision !== revision ||
      !read('src/browser-imports.mjs').includes("export const browserEngineRoot = '" + prefix + "';")) {
    throw Error('Expected a JY Pages export using the shared engine');
  }
  const { imports } = JSON.parse(read('vendor/importmap.json'));
  const modules = new Set([...Object.values(engineIdentityFiles), 'engine/dist/web/webgpu.js']);
  for (const [key, path] of Object.entries(imports)) {
    if (!key.startsWith('#')) modules.add(path.slice('./vendor/'.length));
  }
  for (const name of modules) {
    if (!/^(?:contracts|engine|runtime|robust-predicates|chunks)\/[a-zA-Z0-9_./-]+\.js$/.test(name) ||
        name.split('/').includes('..') || !graph.has(name)) {
      throw Error('Missing or invalid JY engine dependency: ' + name);
    }
    const edges = graph.get(name);
    for (const path of [...edges.static, ...edges.dynamic]) modules.add(path);
  }
  return rebuildClient(folder, revision, modules);
}
