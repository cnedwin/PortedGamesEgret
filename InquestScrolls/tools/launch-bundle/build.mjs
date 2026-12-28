// One web entry. The readable game files and the vendored import map remain authoritative.
import { build, version } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { isAbsolute, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const owned = name => {
  const file = resolve(root, name), local = relative(root, file);
  if (isAbsolute(local) || local.split(sep)[0] === '..') throw Error('Input outside the game');
  return file;
};
const read = name => readFileSync(owned(name));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if (version !== '0.28.2') throw Error('Restore the locked esbuild version');
const { imports } = JSON.parse(read('vendor/importmap.json'));
const engine = read('vendor/SOURCE.md').toString().match(/commit .([a-f0-9]{40})./)?.[1];
if (!engine) throw Error('Missing engine commit');
const buildResult = await build({
  absWorkingDir: root,
  entryPoints: ['src/main.mjs'],
  outfile: 'bundle/main.mjs',
  platform: 'browser', format: 'esm', target: 'es2022', charset: 'utf8',
  banner: { js: '// The Inquest Scrolls and Egret. Licences and attribution in vendor/LICENSE and vendor/NOTICE.' },
  write: false, metafile: true, legalComments: 'inline', minify: true, bundle: true,
  plugins: [{
    name: 'game-imports',
    setup(ctx) {
      ctx.onResolve({ filter: /^[^./]/ }, ({ path, kind }) => {
        if (kind === 'entry-point') return;
        if (!path.startsWith('@egret/') || !Object.hasOwn(imports, path)) throw Error('Missing import: ' + path);
        owned(imports[path]);
        return { path, external: true };
      });
    }
  }]
});
if (buildResult.outputFiles.length !== 1) throw Error('Unexpected split output');
const bytes = buildResult.outputFiles[0].contents;
const external = [...new Set(buildResult.metafile.outputs['bundle/main.mjs'].imports.map(item => {
  if (!item.external || !Object.hasOwn(imports, item.path)) throw Error('Unexpected dependency ' + item.path);
  return item.path;
}))].sort();
const sources = Object.keys(buildResult.metafile.inputs).concat(external.map(name => imports[name].slice(2)), 'vendor/egret-copy.json', 'vendor/importmap.json', 'vendor/SOURCE.md', 'tools/launch-bundle/build.mjs', 'index.html');
const inputs = Object.fromEntries(sources.sort().map(name => [name, sha(read(name))]));
mkdirSync(owned('bundle'), { recursive: true });
writeFileSync(owned('bundle/main.mjs'), bytes);
writeFileSync(owned('bundle/manifest.json'), JSON.stringify({ engine, esbuild: version, external, inputs, entry: sha(bytes) }, null, 2) + '\n');
console.log(sources.length, 'inputs,', bytes.length, 'bytes');
