// node tools/sync-bones.mjs /path/to/clean/Egret_rebuild
// Wing ships the native player as ESM outside the npm package closure.
// Use the very same revision and read committed blobs, even in a dirty checkout.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

const [, revision] = readFileSync(new URL('../vendor/SOURCE.md', import.meta.url), 'utf8').match(/commit `([a-f0-9]{40})`/);
const root = new URL('../src/bones-runtime/', import.meta.url);
if (!process.argv[2]) throw Error('Pass the Egret_rebuild checkout as the argument.');
const files = ['egret-bones.mjs', 'motionforge/pose.mjs', 'motionforge/atlas.mjs'];
const sources = files.map(file => execFileSync('git', ['-C', process.argv[2], 'show', revision + ':Wing/public/runtime/' + file]));
mkdirSync(new URL('motionforge/', root), { recursive: true });
files.forEach((file, i) => writeFileSync(new URL(file, root), sources[i]));
