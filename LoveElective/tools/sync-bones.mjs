// Copy the four unmodified Wing runtime modules beside the static game.
// Run after vendor-game so the engine and the player have one source revision.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = fileURLToPath(new URL('..', import.meta.url));
if (!process.argv[2]) throw new Error('Use node tools/sync-bones.mjs <Egret_rebuild checkout>');
const cwd = resolve(process.argv[2]);
const source = await readFile(join(game, 'vendor/SOURCE.md'), 'utf8');
const revision = /commit `([a-f0-9]{40})`/.exec(source)?.[1];
const git = (...args) => execFileSync('git', args, { cwd, windowsHide: true });
if (git('rev-parse', 'HEAD').toString().trim() !== revision) throw new Error('Build and vendor this checkout first');
const files = {};
for (const id of ['bones-player.mjs', 'egret-bones.mjs', 'motionforge/pose.mjs', 'motionforge/atlas.mjs']) {
  const path = 'Wing/public/runtime/' + id;
  const bytes = git('show', revision + ':' + path);
  const target = join(game, 'lib/egret-bones', id);
  await mkdir(dirname(target), {recursive:true});
  await writeFile(target, bytes);
  files[path] = createHash('sha256').update(bytes).digest('hex');
}
const record = { repository: 'https://github.com/cnedwin/Egret_rebuild', revision, license:'Apache-2.0', files };
await writeFile(join(game, 'lib/egret-bones/source.json'), JSON.stringify(record,null,2)+'\n');
const index = join(game, 'index.html');
const page = await readFile(index, 'utf8');
const imports = JSON.parse(await readFile(join(game, 'vendor/importmap.json'), 'utf8'));
const map = JSON.stringify(imports, null, 2).split('\n').map(line => '    ' + line).join('\n');
await writeFile(index, page.replace(/(<script type="importmap">)[\s\S]*?(<\/script>)/, '$1\n' + map + '\n  $2'));
console.log('Egret Bones runtime and import map', revision);
