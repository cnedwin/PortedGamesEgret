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
        if (!Object.hasOwn(imports, path)) throw Error('Missing import: ' + path);
        return { path: owned(imports[path]) };
      });
    }
  }]
});
if (buildResult.outputFiles.length !== 1) throw Error('Unexpected split output');
const bytes = buildResult.outputFiles[0].contents;
const sources = Object.keys(buildResult.metafile.inputs).concat('vendor/importmap.json', 'vendor/SOURCE.md', 'tools/launch-bundle/build.mjs', 'index.html');
const inputs = Object.fromEntries(sources.sort().map(name => [name, sha(read(name))]));
mkdirSync(owned('bundle'), { recursive: true });
writeFileSync(owned('bundle/main.mjs'), bytes);
writeFileSync(owned('bundle/manifest.json'), JSON.stringify({ engine, esbuild: version, inputs, entry: sha(bytes) }, null, 2) + '\n');
console.log(sources.length, 'inputs,', bytes.length, 'bytes');
